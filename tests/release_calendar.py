"""Release smoke test. Run with Python Playwright and its Chromium browser installed."""
import json
import os
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

DOCS = Path(__file__).resolve().parents[1] / 'docs'
STAMP = '2026-12-04T20:00:00+01:00'
FORM = 'https://forms.gle/GGCc4tRrJ8VnX7at8'
RIDE = 'HR|2026-12-19|200|Rajsavac|Petar Gerstman'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def read(name):
    return json.loads((DOCS / name).read_text())


def install_feeds(ctx):
    # Keep the season stable even when the bundled calendar moves to a later year.
    def ride(country, town, day, organiser):
        return {'c':country,'t':town,'date':day,'k':200,'p':organiser,'type':'brm',
                'id':f'{country}|{day}|200|{town}|{organiser}'}
    rajsavac=ride('HR','Rajsavac','2026-12-19','Petar Gerstman')
    orasje=ride('BA','Šamac','2026-12-05','Zivkovic Jovan')
    other=[ride(c,t,'2027-01-20','Org') for c,t in
           [('SI','Koper'),('RS','Niš'),('MK','Skoplje'),('AT','Graz'),('HU','Pécs')]]
    plain=other[0]
    calendar={'schema':1,'events':[rajsavac,orasje,*other],'checkedAt':STAMP,
              'changes':{plain['id']:{'kind':'new','at':STAMP,'fields':[]}}}
    entry={'time':'08:00','newsAt':STAMP,'newsFields':['time'],'newsBefore':{'time':'07:00'},
           'newsAfter':{'time':'08:00'},'regState':'open','reg':FORM,'regKind':'direct',
           'regClose':'2026-12-17','regCloseTime':'23:59','regCloseTimezone':'Europe/Zagreb',
           'checkedAt':STAMP,'regVerifiedAt':STAMP}
    registration={'schema':1,'checkedAt':STAMP,'entries':{RIDE:entry}}
    feeds={'calendar.json':calendar,'registrations.json':registration,
           'international.json':{'schema':1,'events':[],'checkedAt':STAMP},
           'hr-results.json':read('hr-results-fallback.json')}

    def dispatch(route):
        url = urlparse(route.request.url)
        if url.hostname == '127.0.0.1':
            return route.continue_()
        if url.hostname == 'raw.githubusercontent.com' and Path(url.path).name in feeds:
            return route.fulfill(json=feeds[Path(url.path).name],headers={'Access-Control-Allow-Origin':'*'})
        if route.request.url == FORM:
            return route.fulfill(content_type='text/html',body='<title>Organizer form</title>')
        return route.abort()
    ctx.route('**/*',dispatch)
    return plain['id']


def navigate(page, tab):
    mobile = page.locator('#mobileNav')
    if mobile.is_visible():
        mobile.select_option(tab)
    else:
        page.locator('#nav [data-tab="'+tab+'"]').click()


def release_check(browser, url, directory):
    def device(width):
        ctx = browser.new_context(viewport={'width': width, 'height': 850}, service_workers='block',
                                  timezone_id='Europe/Zagreb',locale='hr-HR',accept_downloads=True)
        plain_id = install_feeds(ctx)
        page = ctx.new_page()
        page.clock.set_fixed_time(datetime.fromisoformat(STAMP))
        page.goto(url)
        page.wait_for_function("document.querySelector('#openFilter') && typeof extraStatus!=='undefined' && extraStatus.reg")
        return ctx, page, plain_id

    mobile, page, plain_id = device(390)
    page.locator('#openFilter').click()
    expect(page.locator('#openFilter')).to_have_attribute('aria-pressed','true')
    page.locator('#search').fill('Rajsavac')
    card = page.locator('#events article').first
    expect(card.locator('.brm-change.reg-open')).to_be_visible()
    expect(card.locator('h3')).to_contain_text('Rajsavac (HR)')
    expect(card.locator('.calendar-entry')).to_contain_text('23:59')
    expect(card.locator('.calendar-register')).to_have_attribute('href',FORM)
    with page.expect_popup() as popup:
        card.locator('.calendar-register').click()
    expect(popup.value).to_have_url(FORM)
    popup.value.close()
    card.locator('.ride-more summary').click()
    card.locator('select.status').select_option('planned')

    page.locator('#annualMode').check()
    page.locator('#events a.year-event').first.click()
    expect(page.locator('#other h2')).to_have_text('Podaci o brevetu')
    expect(page.locator('#editor')).not_to_be_visible()
    expect(page.locator('#other .calendar-register')).to_have_attribute('href',FORM)
    expect(page.get_by_role('button',name='Uredi moj zapis')).to_be_visible()
    page.get_by_role('button',name='Povratak u kalendar').click()
    expect(page.locator('#annualMode')).to_be_checked()
    page.locator('#search').fill('Orašje')
    expect(page.locator('#events .empty')).to_be_visible()
    page.locator('#openFilter').click()
    page.locator('#events a.year-event').first.click()
    expect(page.locator('#other h3')).to_contain_text('Orašje (BiH)')
    expect(page.locator('#other .details')).to_contain_text('14:00')
    expect(page.locator('#other .calendar-entry')).to_contain_text('23:59')
    expect(page.locator('#other .calendar-register')).to_have_count(0)
    expect(page.locator('#other .actions a[href*="ridewithgps.com"]')).to_be_visible()
    page.go_back()
    expect(page.locator('#events a.year-event').first).to_contain_text('Orašje')
    page.locator('#reset').click()
    page.locator('#annualMode').uncheck()
    assert not page.evaluate("(id)=>newsItems().some(i=>i.e.id===id)",plain_id)
    navigate(page,'news')
    expect(page.locator('.news-line').filter(has_text='Rajsavac')).to_contain_text('Start pomaknut s 07:00 na 08:00')
    page.locator('.news-line a').filter(has_text='Rajsavac').click()
    expect(page.locator('#other h2')).to_have_text('Podaci o brevetu')
    page.get_by_role('button',name='Povratak u Novosti').click()
    expect(page.locator('#other h2')).to_have_text('Novosti')
    navigate(page,'plan')
    expect(page.locator('.plan-news')).to_contain_text('Start pomaknut s 07:00 na 08:00')
    navigate(page,'statistics')
    page.locator('[data-hr-scope="certificates"]').click()
    page.locator('#hr-certificate').fill('1067502')
    expect(page.locator('#hr-certificates')).to_contain_text('Mensur Krdžalić')
    expect(page.locator('#hr-certificates')).not_to_contain_text('Tunjo Dominković')
    action = page.locator('#hr-certificates button[data-result-fix]')
    action.click()
    dialog = page.get_by_role('dialog', name='Prijavi ispravak')
    expect(dialog).to_contain_text('Mensur Krdžalić')
    expect(dialog).to_contain_text('1067502')
    expect(dialog).to_contain_text('BRM 200 km Orašje')
    dialog.locator('[data-copy]').click()
    assert not dialog.locator('[name=proposal]').evaluate('x => x.validity.valid')
    dialog.get_by_label('Što treba ispraviti?').fill('Provjeri broj i vrijeme & usporedi s listom.')
    dialog.locator('[name=evidence]').fill('https://example.org/lista?a=1&b=2')
    from urllib.parse import parse_qs, urlsplit
    mail = urlsplit(dialog.locator('[data-mail]').get_attribute('href'))
    body = parse_qs(mail.query)['body'][0]
    assert mail.scheme == 'mailto' and '1067502' in body and 'a=1&b=2' in body and '& usporedi' in body
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText: async t => {window.copiedReport=t}}})")
    dialog.locator('[data-copy]').click()
    expect(dialog.get_by_role('status')).to_have_text('Prijava je kopirana.')
    assert body in page.evaluate('copiedReport')
    page.keyboard.press('Escape')
    expect(action).to_be_focused()
    page.locator('#hr-certificate').fill('1067503')
    expect(page.locator('#hr-certificates tbody tr')).to_have_count(1)
    expect(page.locator('#hr-certificates tbody')).to_contain_text('Tunjo Dominković')
    page.locator('#hr-certificate').fill('SLO 16 0683')
    expect(page.locator('#hr-certificates tbody tr')).to_have_count(1)
    expect(page.locator('#hr-certificates tbody')).to_contain_text('Roberto Setnik')
    expect(page.locator('#hr-certificates tbody')).to_contain_text('593')
    page.locator('[data-hr-scope="combined"]').click()
    page.locator('#rider-year').select_option('2016')
    page.locator('#rider-choice').select_option(label='Roberto Setnik')
    rank_row = page.locator('#rider-summary tr').filter(has_text='SLO 16 0683')
    expect(rank_row).to_have_count(1)
    expect(rank_row).to_contain_text('593')
    rank_row.locator('[data-result-fix]').click()
    expect(dialog).to_contain_text('Roberto Setnik')
    expect(dialog).to_contain_text('SLO 16 0683')
    dialog.get_by_role('button',name='Zatvori').click()
    navigate(page,'settings')
    with page.expect_download() as downloading:
        page.locator('#backup').click()
    backup=Path(directory)/'plan.json'
    downloading.value.save_as(backup)
    assert json.loads(backup.read_text())['records'][RIDE]['status']=='planned'
    desktop, fresh, _ = device(1280)
    navigate(fresh,'settings')
    fresh.once('dialog',lambda dialog:dialog.accept())
    fresh.locator('#importFile').set_input_files(backup)
    fresh.wait_for_function("state.records["+json.dumps(RIDE)+"]?.status==='planned'")
    fresh.reload()
    navigate(fresh,'plan')
    expect(fresh.locator('#other article h3').filter(has_text='Rajsavac')).to_be_visible()
    mobile.close()
    desktop.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(DOCS))) as site:
        Thread(target=site.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw, TemporaryDirectory() as work:
                browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                release_check(browser,'http://127.0.0.1:'+str(site.server_port)+'/',work)
                browser.close()
        finally:
            site.shutdown()
    print('Calendar, registration, news, rider lookup and backup transfer passed.')
