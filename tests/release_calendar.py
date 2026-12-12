"""Release smoke test. Run with Python Playwright and its Chromium browser installed."""
import base64
import csv
import hashlib
import json
import os
import re
import subprocess
from email import policy
from email.parser import BytesParser
from xml.etree import ElementTree as ET
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import parse_qs, urlparse, urlsplit
from zipfile import ZipFile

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


def install_feeds(ctx, include_zagreb=False, extra_events=()):
    # Keep the season stable even when the bundled calendar moves to a later year.
    def ride(country, town, day, organiser):
        return {'c':country,'t':town,'date':day,'k':200,'p':organiser,'type':'brm',
                'id':f'{country}|{day}|200|{town}|{organiser}'}
    rajsavac=ride('HR','Rajsavac','2026-12-19','Petar Gerstman')
    orasje=ride('BA','Šamac','2026-12-05','Zivkovic Jovan')
    other=[ride(c,t,'2027-01-20','Org') for c,t in
           [('SI','Koper'),('RS','Niš'),('MK','Skoplje'),('AT','Graz'),('HU','Pécs')]]
    plain=other[0]
    calendar={'schema':1,'events':[rajsavac,orasje,*other,*extra_events],'checkedAt':STAMP,
              'changes':{plain['id']:{'kind':'new','at':STAMP,'fields':[]}}}
    if include_zagreb:
        calendar['events'].extend(e for e in read('calendar-fallback.json')['events']
                                  if (e['date'],e['c'],e['t']) in {
                                      ('2026-11-07','HR','Zagreb'),('2026-12-19','SI','Nova Gorica')})
    entry={'time':'08:00','newsAt':STAMP,'newsFields':['time'],'newsBefore':{'time':'07:00'},
           'newsAfter':{'time':'08:00'},'regState':'open','reg':FORM,'regKind':'direct',
           'regClose':'2026-12-17','regCloseTime':'23:59','regCloseTimezone':'Europe/Zagreb',
           'checkedAt':STAMP,'regVerifiedAt':STAMP}
    registration={'schema':1,'checkedAt':STAMP,'entries':{RIDE:entry}}
    if include_zagreb:
        si='SI|2026-12-19|200|Nova Gorica|Andrej Zaman'
        registration['entries'][si]=read('registrations-fallback.json')['entries'][si]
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
    if tab == 'settings':
        page.locator('#headerSettings').click()
        return
    mobile = page.locator('#mobileNav')
    if mobile.is_visible():
        mobile.select_option(tab)
    else:
        page.locator('#nav [data-tab="'+tab+'"]').click()


def open_croatian_stats(page, view):
    navigate(page, 'statistics')
    page.locator('[data-hr-scope="countries"]').click()
    page.locator('#stats-country').select_option('hr')
    page.locator('#stats-hr-view').select_option(view)


def check_calendar_labels(browser, url):
    """Use actual organizer records, then reload them to catch overwrites."""
    for width in (390,1280):
        ctx=browser.new_context(viewport={'width':width,'height':880},service_workers='block',timezone_id='Europe/Zagreb')
        feeds={name:read(name.replace('.json','-fallback.json')) for name in
               ['calendar.json','international.json','registrations.json','hr-results.json']}
        def dispatch(route):
            uri=urlparse(route.request.url)
            if uri.hostname=='127.0.0.1':return route.continue_()
            if uri.hostname=='raw.githubusercontent.com' and Path(uri.path).name in feeds:
                return route.fulfill(json=feeds[Path(uri.path).name],headers={'Access-Control-Allow-Origin':'*'})
            return route.abort()
        ctx.route('**/*',dispatch)
        page=ctx.new_page()
        page.clock.set_fixed_time(datetime.fromisoformat('2026-12-12T10:00:00+01:00'))
        page.goto(url)
        page.wait_for_function("typeof extraStatus!=='undefined' && extraStatus.reg && !refreshing")
        for query,town,contact in [('Dominkovic Tunjo','Plužine','Tunjo Dominković'),
                                   ('Branka Bobic','Herceg Novi','Branka Bobić'),
                                   ('laktasi','Laktaši','Branka Bobić'),
                                   ('Indjija','Inđija','Zoran Kačavenda')]:
            page.locator('#search').fill(query)
            card=page.locator('#events article').filter(has_text=town).first
            expect(card).to_be_visible()
            card.locator('summary').first.click()
            expect(card).to_contain_text(contact)
        assert page.evaluate("""() => {
            const rides=official.filter(e=>e.c==='BA' && /Pluzine|Herceg Novi/.test(e.id));
            return rides.length===2 && rides.every(e=>calendarStartCountry(e)==='ME' && coordsFor(e))
              && official.some(e=>e.t==='Orašje' && e.id.includes('Šamac') && calendarContact(e)==='Jovan Živković')
              && calendarContact({c:'BA',p:'Center for Better Quality of Life'})==='Center for Better Quality of Life'
              && calendarContact({c:'RS',p:'Unknown Contact'})==='Unknown Contact'
              && calendarContact({c:'BA',p:'Bobić, Branka'})==='Branka Bobić'
              && calendarContact({c:'BA',p:'Bobic Branka',id:'own:1'})==='Bobic Branka';
        }"""
        )
        navigate(page,'settings')
        page.wait_for_function('euroFeed.data && !euroFeed.pending')
        page.locator('#calendar-updates summary').click()
        expect(page.locator('#calendar-updates dt')).to_have_count(6)
        expect(page.locator('#syncACP')).to_contain_text('Posljednja zabilježena promjena')
        expect(page.locator('#syncLRM')).to_contain_text('Bez promjena')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#refreshData').click()
        expect(page.locator('#refreshStatus')).to_contain_text('Učitana posljednja objavljena baza')
        assert page.evaluate("""() => official.some(e=>e.t==='Plužine' && calendarContact(e)==='Tunjo Dominković') &&
            official.some(e=>e.t==='Herceg Novi' && calendarContact(e)==='Branka Bobić') &&
            official.some(e=>e.t==='Štúrovo' && calendarContact(e)==='Štefan Polák') &&
            official.some(e=>e.c==='BE' && calendarContact(e)==='Luc Thienpont') &&
            official.some(e=>e.c==='FR' && calendarContact(e)==='Stéphane Gibon') &&
            official.some(e=>e.c==='RS' && calendarContact(e)==='Miloš Milunović')""")
        page.locator('#langEN').click()
        expect(page.locator('#syncACP')).to_contain_text('Last detected change')
        ctx.close()


def check_followed_ride(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    install_feeds(context)
    feed = read('hr-results-fallback.json')
    group = feed['permanents']['HR']
    route = next(r for r in group['routes'] if r['title'] == 'Novi Zagreb')
    def publish(day, fee):
        stamp = f'2028-01-{day:02d}T12:00:00Z'
        feed['checkedAt'] = group['checkedAt'] = stamp
        route['fee'] = fee
        route.setdefault('termsAt', {})['fee'] = stamp
    publish(1, '10 €')
    context.route('**/hr-results/hr-results.json', lambda req: req.fulfill(
        json=feed, headers={'Access-Control-Allow-Origin': '*'}))
    page = context.new_page()
    page.goto(url + '?odjeljak=permanenti&drzava=HR')
    page.wait_for_function("hrStats.source==='live'")
    card = page.locator('.awardgrid .panel').filter(has=page.get_by_role('heading', name='Novi Zagreb · 200 km'))
    follow = card.get_by_role('button', name='Prati vožnju', exact=True)
    expect(follow).to_have_count(0)
    card.locator('summary').click()
    follow.click()
    expect(card.get_by_role('button', name='Prestani pratiti')).to_be_visible()
    publish(2, '12 €')
    route['results'].append(['2028-01-02', 'Test Vozač', '10:00'])
    def open_news():
        page.reload()
        page.wait_for_function("hrStats.source==='live' && !hrStats.loading")
        navigate(page, 'news')
    entries = page.locator('.news-line[data-follow-notice]')
    for _ in range(2):
        open_news()
        expect(entries).to_have_count(1)
        expect(entries).to_contain_text('Objavljena prva službena završna lista.')
        expect(entries).to_contain_text('Kotizacija · 10 € → 12 €')
    page.get_by_text('Vožnje koje pratim (1)', exact=True).click()
    page.get_by_role('button', name='Prestani pratiti', exact=True).click()
    expect(page.get_by_text('Vožnje koje pratim (0)', exact=True)).to_be_visible()
    publish(3, '15 €')
    open_news()
    expect(entries).to_have_count(1)
    expect(entries).not_to_contain_text('15 €')
    context.close()


def check_country_sections(browser, url):
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    install_feeds(context)
    page=context.new_page()
    page.goto(url+'?statistika=bih&godina=2026')
    expect(page.locator('[data-hr-scope]')).to_have_count(4)
    expect(page.locator('#stats-country')).to_have_value('bih')
    assert page.evaluate("""() => riderCountryDecision(personalPublishedDirectory().riders.get('đuro benković'))""")=={
        'code':'BA','status':'confirmed'
    }
    oras=page.locator('#bih-events details').filter(has_text='05. 12. 2026. · Orašje')
    expect(oras.locator('summary')).to_contain_text('Završili 5')
    oras.locator('summary').click()
    source=oras.get_by_role('link',name='Izvor',exact=True)
    expect(source).to_have_attribute('class',re.compile(r'\bui-action-primary\b'))
    expect(source.locator('svg')).to_be_visible()
    expect(source).to_have_attribute('href',re.compile(r'randonneurs-srpska-bih.com/rezultati'))
    assert source.evaluate("a=>getComputedStyle(a).textDecorationLine")== 'none'
    expect(page.get_by_role('link', name='Pošalji podatke', exact=True)).to_have_count(0)
    expect(page.locator('#other')).not_to_contain_text('Za 2026. uključene su i vožnje koje čekaju rezultate.')
    page.locator('#bih-year').select_option('')
    expect(page.locator('#bih-totals')).to_contain_text('Završene vožnje 2461 · 683.300 km')
    page.locator('#stats-country').select_option('mkd')
    expect(page.get_by_role('link',name='Pošalji podatke',exact=True)).to_have_count(0)
    expect(page.get_by_role('link',name='Predloži promjene')).to_be_visible()
    open_croatian_stats(page,'abroad')
    expect(page.locator('#abroad-country')).to_be_visible()
    for query in ('?statistika=homologacija','?rezultati=homologacija'):
        page.goto(url+query)
        expect(page.locator('#mobileNav')).to_have_value('results')
        expect(page.get_by_role('button',name='Provjeri homologaciju')).to_have_attribute('aria-pressed','true')
        field=page.get_by_role('searchbox',name='Broj ili oznaka homologacije')
        expect(field).to_be_visible()
        page.wait_for_function("""() => {
            const el = document.getElementById('hr-certificate');
            if (!el) return false;
            const panel = el.closest('.panel'), style = getComputedStyle(panel);
            const available = panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            return el.offsetHeight >= 44 && Math.abs(el.offsetWidth - available) <= 1;
        }""")
        field.fill('TEST-NEPOZNATA-OZNAKA')
        expect(page.locator('#hr-certificates')).to_contain_text('nema zapisa')
        page.evaluate('hrRedraw()')
        expect(field).to_be_focused()
        expect(field).to_have_value('TEST-NEPOZNATA-OZNAKA')
        expect(page.locator('#other')).to_contain_text('Super Randonneur (SR), RC12, Randonneur 5000 i Randonneur 10000')
        page.get_by_role('button',name='Moji rezultati',exact=True).click()
        expect(page.get_by_role('heading',name='Moji rezultati',exact=True)).to_be_visible()
        expect(page.locator('#hr-certificate')).to_have_count(0)
    page.goto(url+'?priznanja=titule&drzava=SI')
    expect(page.locator('#records-country')).to_have_value('SI')
    expect(page.locator('.rc-records')).to_contain_text('Andrej Zaman')
    expect(page.locator('#records-title')).to_have_count(0)
    page.locator('[data-awards-view="records"]').click()
    page.locator('#records-country').select_option('BA')
    expect(page.locator('.rc-records')).to_contain_text('Poredak prema dostupnim rezultatima')
    expect(page.locator('.rc-records tbody tr').first).to_be_visible()
    page.locator('#records-country').select_option('HR')
    expect(page.locator('#records-board')).to_be_visible()
    page.goto(url+'?odjeljak=permanenti&drzava=SI')
    expect(page.locator('[data-permanent-country="SI"]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('.awardgrid a')).to_have_count(38)
    short=page.locator('.awardgrid article').filter(has_text='Okoli Košenjaka')
    short.locator('summary').click()
    expect(short.locator('tbody tr')).to_have_count(2)
    crnjanka=page.locator('.awardgrid article').filter(has_text='Črnjanka')
    crnjanka.locator('summary').click()
    expect(crnjanka.locator('tbody tr')).to_have_count(24)
    # Permanents use current route sheets. Open Statistics before inspecting the full rider index.
    assert not page.evaluate('archivesReady')
    navigate(page,'statistics')
    page.wait_for_function('archivesReady')
    navigate(page,'permanents')
    assert page.evaluate("""() => {
        const rides=[...personalPublishedDirectory().riders.values()].flatMap(r=>r.rides)
            .filter(r=>r.country==='SI' && r.kind==='perm');
        return [rides.length, rides.filter(r=>r.finishRef && r.homologated && !r.hom).length,
            Math.min(...rides.map(r=>r.km))];
    }""")==[761,650,100]
    page.locator('[data-permanent-country="HR"]').click()
    expect(page.locator('[data-perm]')).to_have_count(7)
    novi=page.locator('.awardgrid .panel').filter(has_text='Novi Zagreb')
    novi.locator('summary').click()
    expect(novi).to_contain_text('Organizator na stranici ove rute još nije objavio')
    expect(novi.locator('tbody tr')).to_have_count(0)
    expect(page.locator('.awardgrid')).to_contain_text('Osijek – Baranjski zmaj')
    # Exercise the first official result without adding a sample rider to published data.
    page.evaluate("""() => {
        const route=hrStats.feed.permanents.HR.routes.find(r=>r.title==='Novi Zagreb');
        route.results=[['2026-12-10','Probni Vozač','9:14']];
        renderPermanents();
    }""")
    novi.locator('summary').click()
    expect(novi.locator('tbody tr')).to_contain_text('Probni Vozač')
    assert page.evaluate("""() => hrPublicEvents().filter(e=>e.kind==='perm').flatMap(e=>e.riders)
        .filter(r=>r.name==='Probni Vozač' && r.km===200 && r.homologated).length""")==1
    context.close()


def certificate(page, rider, day, field='hom'):
    return page.evaluate("""([name,date,field]) => {
        const ride=hrNumberedRides().find(r=>r.name===name && r.date===date && r[field]);
        if (!ride) throw new Error('Missing fixture for '+name+' on '+date);
        return ride[field];
    }""",[rider,day,field])


def check_sources(page):
    finishes = {
        certificate(page, 'Dario Abičić', '2025-06-13'): 'https://www.bhardultrarace.com/2025-b-hard-results/',
        certificate(page, 'Dario Abičić', '2026-07-25'): 'https://www.randonneurs-srpska-bih.com/rezultati#h.i1fziomfji9i_l'
    }
    def check_link(row, target):
        source = row.locator('td').last
        expect(source.locator('a')).to_have_count(1)
        expect(source.get_by_role('link', name='Rezultat ↗', exact=True)).to_have_attribute('href',target)
        expect(source).not_to_contain_text('RC 2025')
    for cert, target in finishes.items():
        page.locator('#hr-certificate').fill(cert)
        row = page.locator('#hr-certificates tbody tr').filter(has=page.locator('a[href="'+target+'"]'))
        expect(row).not_to_contain_text('Dario Abičić')
        expect(row).to_contain_text('Homologirano')
        expect(row).not_to_contain_text(cert)
    open_croatian_stats(page, 'combined')
    for year, cert in [('2025',certificate(page, 'Dario Abičić', '2025-06-13')),('2026',certificate(page, 'Dario Abičić', '2026-07-25'))]:
        page.locator('#rider-year').select_option(year)
        page.locator('#rider-choice').select_option(label='Dario Abičić')
        row = page.locator('.hr-rider-cards tbody tr').filter(has=page.locator('a[href="'+finishes[cert]+'"]')).first
        check_link(row,finishes[cert])
    open_croatian_stats(page, 'abroad')
    page.locator('#abroad-rider').fill('Dario Abičić')
    for cert, target in finishes.items():
        check_link(page.locator('#abroad-list > .hr-table tbody tr').filter(has=page.locator('a[href="'+target+'"]')).first,target)
    for query in ('Kruno Petričko', 'Krunoslav Petričko'):
        page.locator('#abroad-rider').fill(query)
        paris = page.locator('#abroad-list > .hr-table tbody tr').filter(has_text='G333')
        expect(paris).to_have_count(1)
        expect(paris).to_contain_text('Kruno Petričko')
    page.locator('#abroad-rider').fill('BRM 200 km Trn')
    trn = page.locator('#abroad-list > .hr-table tbody tr').filter(has_text='Petar Gerstman')
    expect(trn).to_contain_text('Homologirano')
    check_link(trn, re.compile(r'/rezultati/BRM_2025-08-02_Trn_200\.webp$'))
    book = page.evaluate("rcRideSource({year:2025, bookYear:2025, bookPage:29})")
    assert book['kind'] == 'yearbook' and book['reference'] == 'RC 2025, str. 29'
    navigate(page, 'results')
    page.get_by_role('button', name='Provjeri homologaciju', exact=True).click()


def check_croultra_release(browser,url):
    context=browser.new_context()
    install_feeds(context)
    page=context.new_page()
    page.goto(url+'?statistika=croultra')
    expect(page.get_by_role('heading',name='CroULTRA · Oriovac')).to_be_visible()
    expect(page.get_by_text('Svi rezultati (222)')).to_be_visible()
    expect(page.locator('a[href$=".xlsx"]')).to_have_count(0)
    expect(page.locator('#other')).not_to_contain_text('Završne liste')
    expect(page.locator('#other a[href$=".pdf"]')).to_have_count(0)
    for year in ('2023','2024','2025','2026',''):
        page.locator('#croultra-year').select_option(year)
        expect(page.locator('#other a[href$=".pdf"]')).to_have_count(0)
        expect(page.locator('#other table').first).to_be_visible()
    page.locator('#croultra-age').select_option('M50+')
    expect(page.get_by_text('Pobjednici kategorije · M 50+')).to_be_visible()
    expect(page.locator('[data-cu-view], .hr-cu-riders')).to_have_count(0)
    page.goto(url+'?statistika=croultra&prijave=2027')
    expect(page.get_by_text('Svi rezultati (222)')).to_be_visible()
    expect(page.locator('#other')).not_to_contain_text('Prijave 2027')
    assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('croultra-2027.json'))")
    page.set_viewport_size({'width':360,'height':800})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size({'width':1280,'height':800})
    page.goto(url+'?priznanja=rekordi&poredak=fastest')
    expect(page.get_by_role('heading',name='Najbrže završene vožnje')).to_be_visible()
    for km in ('200','300','400','600','1000'):
        page.locator('#records-distance').select_option(km)
        expect(page.locator('.rc-records tbody tr').first).to_be_visible()
    navigate(page,'international')
    page.locator('#internationalScope').select_option('europe')
    page.locator('#intCountry').select_option('HR')
    entry=page.locator('article.event').filter(has_text='CroULTRA24 · Oriovac')
    expect(entry).to_have_count(1)
    for clock in ('18:00','06:00','12:00'):
        expect(entry).to_contain_text(clock)
    expect(entry).not_to_contain_text('0 km')
    expect(entry).not_to_contain_text('Prijavljeni vozači')
    expect(entry.locator('.hr-cu-riders')).to_have_count(0)
    assert page.evaluate("official.some(e=>e.id==='ultra:croultra:2027') && !base().some(e=>e.id==='ultra:croultra:2027')")
    context.close()


def check_result_widths(page, selector):
    row = page.locator(selector).filter(has_text='Ob Krki, Savi in Sotli')
    expect(row).to_have_count(1)
    for width in (320, 390, 1037, 1058, 1440):
        page.set_viewport_size({'width':width, 'height':850})
        sizes = row.evaluate("""row => {
            const box = row.closest('.hr-ride-table');
            const actions = [...row.querySelectorAll('a,button')];
            const within = el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1;
            };
            return [getComputedStyle(row).display, box.scrollWidth - box.clientWidth, actions.every(within)];
        }""")
        assert sizes[1] <= 1 and sizes[2], (selector, width, sizes)
        if width <= 390:
            assert sizes[0] == 'grid', sizes
        if width == 1440:
            assert sizes[0] == 'table-row', sizes
    page.set_viewport_size({'width':390, 'height':850})
    expect(row.locator('[data-result-fix]')).to_have_count(0)
    expect(page.locator('#dopune-rezultata a[href*="&body="]')).to_have_count(1)


def import_file(page, path, *, accept=True):
    messages = []
    def answer(dialog):
        messages.append(dialog.message)
        if accept:
            dialog.accept()
        else:
            dialog.dismiss()
    page.once('dialog',answer)
    if not page.locator('#import').is_visible():
        page.locator('#personal-transfer summary').click()
    page.locator('#importFile').set_input_files(path)
    page.wait_for_function("document.getElementById('importFile').value === ''")
    assert len(messages) == 1
    return messages[0]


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
    expect(card.locator('h3')).to_have_text('Rajsavac · 200 km')
    expect(card.locator('.tag.country')).to_have_text('Hrvatska')
    expect(card.locator('.ride-more summary')).to_have_text('Pojedinosti')
    remove_open = page.get_by_role('button', name='Ukloni filtar Prijave otvorene')
    expect(remove_open).to_be_visible()
    remove_open.click()
    expect(page.locator('#openFilter')).to_have_attribute('aria-pressed','false')
    expect(page.locator('#activeFilters')).to_be_hidden()
    page.locator('#openFilter').click()
    expect(card.locator('.calendar-entry')).to_contain_text('23:59')
    expect(card.locator('.calendar-register')).to_have_attribute('href',FORM)
    with page.expect_popup() as popup:
        card.locator('.calendar-register').click()
    expect(popup.value).to_have_url(FORM)
    popup.value.close()
    card.locator('.ride-more summary').click()
    card.locator('select.status').select_option('planned')

    page.locator('#homeFilters > summary').click()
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
    changed = page.locator('.news-line').filter(has_text='Start pomaknut s 07:00 na 08:00')
    expect(changed).to_contain_text('Rajsavac')
    previous_url=page.url
    changed.locator('summary').click()
    expect(changed).to_have_attribute('open','')
    expect(page.locator('#other h2')).to_have_text('Novosti')
    assert page.url==previous_url
    navigate(page,'plan')
    expect(page.locator('.plan-news')).to_contain_text('Start pomaknut s 07:00 na 08:00')
    navigate(page,'statistics')
    open_croatian_stats(page, 'hr')
    expect(page.locator('.hr-results-check')).to_contain_text('Posljednja provjera')
    expect(page.locator('.hr-results-check')).not_to_contain_text('Zbroj obuhvaća')
    assert not re.search(r'\d\d:\d\d:\d\d',page.locator('.hr-results-check').inner_text())
    for width in (320,390,768,1280,1440):
        page.set_viewport_size({'width':width,'height':850})
        container=page.locator('.hr-results-filters').bounding_box()
        year,search,refresh=[page.locator(sel).bounding_box() for sel in ('#hr-year','#hr-query','#hr-refresh')]
        for box in (year,search,refresh):
            assert abs(box['height']-46)<1, (width,box)
            assert box['x']+box['width']<=width+1, (width,box)
            if width<760: assert abs(box['width']-container['width'])<1,(width,box,container)
        if width>=760:
            assert abs(year['y']-refresh['y'])<1 and abs(search['y']-refresh['y'])<1
        if width>=1280: assert 2.9<=search['width']/year['width']<=3.1
    page.set_viewport_size({'width':390,'height':850})
    page.locator('#hr-year').select_option('2026')
    race = page.locator('details.hr-event').filter(has=page.locator('summary b',has_text='BRM 300 km Zagreb-Vukovar 2026'))
    race.locator('summary').click()
    expect(race.locator('summary')).to_contain_text('(39)')
    expect(race.locator('th').first).to_have_text('R. br.')
    assert race.locator('tbody tr td:first-child').all_text_contents() == [f'{n}.' for n in range(1,40)]
    page.locator('#hr-query').fill('Đuro Benković')
    expect(race.locator('summary')).to_contain_text('(1 od 39)')
    expect(race.locator('tbody tr td:first-child')).to_have_text('1.')
    page.locator('#hr-query').fill('')
    navigate(page, 'results')
    page.get_by_role('button', name='Provjeri homologaciju', exact=True).click()
    check_sources(page)
    postponed = page.evaluate("""() => hrPublicEvents().filter(e => e.resultSheetDate === '2026-02-21')
        .map(e => [e.date, e.riders.length, new Set(e.riders.map(r => r.hom)).size])""")
    assert postponed == [['2026-02-28', 87, 87]]
    for cert, name in [(certificate(page, 'Borislav Manojlović', '2025-09-27'), 'Borislav Manojlović'), (certificate(page, 'Matej Lemut', '2026-02-28'), 'Matej Lemut'),
                       (certificate(page, 'Matko Topolovec', '2026-02-28'), 'Matko Topolovec'), (certificate(page, 'Kruno Petričko', '2025-01-25'), 'Kruno Petričko'), (certificate(page, 'Kruno Petričko', '2023-05-24'), 'Kruno Petričko'),
                       (certificate(page, 'Damir Žibret', '2025-06-28'), 'Damir Žibret'), (certificate(page, 'Damir Žibret', '2025-11-08'), 'Damir Žibret'),
                       (certificate(page, 'Damir Žibret', '2025-09-20'), 'Damir Žibret'), (certificate(page, 'Josip Lešić', '2025-09-20'), 'Josip Lešić')]:
        page.locator('#hr-certificate').fill(cert)
        expect(page.locator('#hr-certificates tbody tr').first).to_be_visible()
        expect(page.locator('#hr-certificates tbody')).not_to_contain_text(name)
    profiles = page.evaluate("""() => {
        const season = riderSeason(hrPublicEvents(), RC_ABROAD, '2025');
        return ['kruno petričko', 'krunoslav petričko', 'damir žibret', 'damir žibert'].map(key => {
            const rider = season.get(key);
            return rider ? [rider.count, rider.km] : null;
        });
    }""")
    assert profiles == [[5, 1100], None, [11, 2500], None], profiles
    page.locator('#hr-certificate').fill(certificate(page, 'Mensur Krdžalić', '2026-07-25'))
    expect(page.locator('#hr-certificates')).not_to_contain_text('Mensur Krdžalić')
    expect(page.locator('#hr-certificates')).not_to_contain_text('Tunjo Dominković')
    expect(page.locator('[data-result-fix]')).to_have_count(0)
    link = page.locator('#dopune-rezultata a[href*="&body="]')
    expect(link).to_have_count(1)
    mail = urlsplit(link.get_attribute('href'))
    assert mail.scheme == 'mailto' and mail.path == 'randonneur.kalendar@gmail.com'
    assert parse_qs(mail.query)['subject'][0].isascii()
    assert 'Vrijeme vožnje' in parse_qs(mail.query)['body'][0]
    expect(link).to_have_text('Predloži promjene')
    page.locator('#hr-certificate').fill(certificate(page, 'Tunjo Dominković', '2026-07-25'))
    expect(page.locator('#hr-certificates tbody tr')).to_have_count(1)
    expect(page.locator('#hr-certificates tbody')).not_to_contain_text('Tunjo Dominković')
    page.locator('#hr-certificate').fill(certificate(page, 'Roberto Setnik', '2016-04-08'))
    expect(page.locator('#hr-certificates tbody tr')).to_have_count(1)
    expect(page.locator('#hr-certificates tbody')).not_to_contain_text('Roberto Setnik')
    expect(page.locator('#hr-certificates tbody')).to_contain_text('593')
    page.locator('#hr-certificate').fill(certificate(page, 'Ares Buršić', '2017-07-08'))
    duplicate_rows = page.locator('#hr-certificates tbody tr')
    assert duplicate_rows.count() >= 2
    expect(duplicate_rows.locator('[data-result-fix]')).to_have_count(0)
    page.locator('#hr-certificate').fill(certificate(page, 'Mario Greč', '2024-04-27', 'acpHom'))
    acp_row = page.locator('#hr-certificates tbody tr').filter(has_text='2024').first
    expect(acp_row).not_to_contain_text('Mario Greč')
    expect(acp_row).to_contain_text('Homologirano')
    expect(acp_row).not_to_contain_text(certificate(page, 'Mario Greč', '2024-04-27'))
    expect(acp_row.locator('td').last).to_be_visible()
    page.locator('#hr-certificate').fill(certificate(page, 'Dario Abičić', '2026-09-05'))
    expect(page.locator('#hr-certificates tbody')).not_to_contain_text('Dario Abičić')
    check_result_widths(page,'#hr-certificates tbody tr')
    open_croatian_stats(page, 'combined')
    page.locator('#rider-year').select_option('2026')
    page.locator('#rider-choice').select_option(label='Dario Abičić')
    check_result_widths(page,'#rider-summary .hr-rider-cards tbody tr')
    page.locator('#rider-year').select_option('')
    page.locator('#rider-choice').select_option(label='Ares Buršić')
    for width in (390, 1037, 1440):
        page.set_viewport_size({'width':width, 'height':850})
        distances = page.locator('#rider-summary .hr-rider-cards table').evaluate("""table => {
            const index = [...table.tHead.rows[0].cells].findIndex(cell => cell.textContent === 'km');
            return [...table.tBodies[0].rows].map(tr => {
                const cell = tr.cells[index];
                // The last child is the number, after the mobile label.
                const range = document.createRange();
                range.selectNodeContents(cell.lastChild);
                const rects = [...range.getClientRects()];
                const box = cell.getBoundingClientRect();
                const fits = rects.length === 1 && rects[0].left >= box.left - 1 && rects[0].right <= box.right + 1;
                return [cell.lastChild.textContent, fits];
            });
        }""")
        assert {'200', '400', '1.200'}.issubset({value for value, _ in distances})
        assert all(fits for _, fits in distances), (width, distances)
    page.set_viewport_size({'width':390, 'height':850})
    page.locator('#rider-year').select_option('2016')
    page.locator('#rider-choice').select_option(label='Roberto Setnik')
    rank_row = page.locator('#rider-summary tr').filter(has_text='Flèche Slovenija')
    expect(rank_row).to_have_count(1)
    expect(rank_row).to_contain_text('593')
    expect(rank_row.locator('[data-result-fix]')).to_have_count(0)
    expect(page.locator('#dopune-rezultata')).to_have_count(1)
    navigate(page,'settings')
    expect(page.locator('#release-version')).to_have_text(page.evaluate('BRM_RELEASE.version'))
    expect(page.locator('#headerSettings')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#other a[href*="urednistvo"], #other #release-build')).to_have_count(0)
    expect(page.locator('#refreshData')).to_be_hidden()
    page.locator('#calendar-updates summary').click()
    expect(page.locator('#refreshData')).to_be_visible()
    expect(page.locator('#calendar-updates')).not_to_contain_text('Permanenti')
    expect(page.locator('#source-history, #syncHeading')).to_have_count(0)
    expect(page.locator('#calendar-updates #syncACP')).to_be_visible()
    expect(page.locator('#calendar-updates #syncLRM')).to_be_visible()
    page.locator('#calendar-updates summary').click()
    expect(page.locator('#syncACP')).to_be_hidden()
    expect(page.locator('#syncLRM')).to_be_hidden()
    page.locator('#langEN').click()
    page.locator('#themeToggle').click()
    expect(page.locator('#backup')).to_be_hidden()
    page.locator('#personal-transfer summary').click()
    with page.expect_download() as downloading:
        page.locator('#backup').click()
    backup=Path(directory)/'plan.json'
    downloading.value.save_as(backup)
    assert json.loads(backup.read_text())['records'][RIDE]['status']=='planned'
    desktop, fresh, _ = device(1280)
    navigate(fresh,'settings')
    expect(fresh.locator('#restore-prefs')).to_be_checked()
    assert 'Nove vožnje: 1' in import_file(fresh,backup)
    expect(fresh.locator('#backup-summary')).to_contain_text('New rides: 1. Already recorded: 0. Conflicting: 0.')
    assert fresh.evaluate("state.prefs.lang === 'en' && state.prefs.dark === true")
    fresh.reload()
    navigate(fresh,'plan')
    expect(fresh.locator('#other article h3').filter(has_text='Rajsavac')).to_be_visible()
    navigate(fresh,'settings')
    fresh.locator('#langHR').click()
    expect(fresh.locator('#restore-prefs')).not_to_be_checked()
    import_file(fresh,backup)
    expect(fresh.locator('#backup-summary')).to_contain_text('Nove vožnje: 0. Već evidentirane: 1. Sa sukobom: 0.')
    original = json.loads(backup.read_text())
    original['records'][RIDE]['status'] = 'done'
    original['records'][RIDE]['note'] = 'Provjeren završetak'
    changed = Path(directory)/'changed.json'
    changed.write_text(json.dumps(original))
    assert 'Sa sukobom: 1' in import_file(fresh,changed,accept=False)
    assert fresh.evaluate('(id)=>state.records[id].status',RIDE) == 'planned'
    import_file(fresh,changed)
    expect(fresh.locator('#backup-summary')).to_contain_text('Nove vožnje: 0. Već evidentirane: 0. Sa sukobom: 1.')
    assert fresh.evaluate('(id)=>state.importConflicts[id].status',RIDE) == 'planned'
    assert fresh.evaluate('(id)=>state.records[id].status',RIDE) == 'done'
    fresh.locator('#restore-prefs').check()
    import_file(fresh,changed)
    expect(fresh.locator('#backup-summary')).to_contain_text('Already recorded: 1')
    changed.write_text('{"schema":2,"records":[]}')
    assert import_file(fresh,changed) == 'Invalid backup file.'
    assert fresh.evaluate('(id)=>state.records[id].status',RIDE) == 'done'
    # Transfer a schema-2 file with an extra ride, award periods and an earlier conflict.
    manual = 'own:backup-check'
    original['extra'] = [{'id':manual, 'c':'HR', 'date':'2026-09-06', 'k':200,
                          't':'Test', 'p':'', 'type':'brm'}]
    original['records'][manual] = {'status':'done', 'note':'A'}
    original['prefs'].update(statisticsRider='Dario Abičić', seasonSource='published', srYear=2027,
                             rcStart='2025-11', r5Start='2021-01-01', r10Start='2018-01-01')
    original['importConflicts'] = {RIDE:{'status':'cancelled'}}
    changed.write_text(json.dumps(original))
    fresh.locator('#restore-prefs').check()
    import_file(fresh,changed)
    expect(fresh.locator('#backup-summary')).to_contain_text('New rides: 1. Already recorded: 1. Conflicting: 0.')
    fresh.reload()
    navigate(fresh,'settings')
    expect(fresh.locator('html')).to_have_attribute('lang','en')
    assert fresh.locator('body').evaluate("e => e.classList.contains('dark')")
    # Object field order and repeated imports must not create spurious conflicts.
    original['records'][manual] = {'note':'A', 'status':'done'}
    changed.write_text(json.dumps(original))
    import_file(fresh,changed)
    expect(fresh.locator('#backup-summary')).to_contain_text('Already recorded: 2. Conflicting: 0.')
    original['extra'][0]['k'] = 300
    changed.write_text(json.dumps(original))
    import_file(fresh,changed)
    expect(fresh.locator('#backup-summary')).to_contain_text('Already recorded: 1. Conflicting: 1.')
    with fresh.expect_download() as downloading:
        fresh.locator('#backup').click()
    exported = Path(directory)/'roundtrip.json'
    downloading.value.save_as(exported)
    restored = json.loads(exported.read_text())
    assert restored['extra'][0]['k'] == 200 and restored['importConflicts'][manual]['event']['k'] == 300
    assert {v['status'] for v in restored['importConflicts'][RIDE]} == {'planned','cancelled'}
    assert restored['prefs'] == original['prefs']
    mobile.close()
    desktop.close()


def check_long_award_evidence(page):
    rides = [
        {'kind':'brm','km':600,'elev':8100,'hom':'A'},
        {'kind':'brm','km':600,'hom':'B'},
        {'kind':'fleche','km':None,'hom':'C'},
        {'kind':'pbp','km':1230,'pbpPlate':'R001','time':'87:53','resultSource':'https://example.org/results'},
        {'kind':'pbp','km':1200,'pbpPlate':'R002'},
        {'kind':'pbp','km':1200,'pbpPlate':'R003','time':'DNF'},
        {'kind':'brm','km':200,'hom':'D','date':'2016-01-02'},
        {'kind':'brm','km':400,'hom':'E','date':'2014-01-01'},
        {'kind':'brm','km':200,'hom':'F','nonAcpSource':'https://example.org/correction'},
    ]
    for ride in rides:
        ride.setdefault('date','2012-01-01')
    result = page.evaluate("""rides => {
        const small = longAwardAssessment(rides,5000,'2012-01-01',4);
        const large = longAwardAssessment(rides,10000,'2012-01-01',6);
        return [small.km,large.km,large.included.length,large.pending.length,
                large.included.find(row=>row.kind==='fleche').km,
                large.requirements.find(req=>req.label==='BRM 600 km').count,
                large.requirements.at(-1).count];
    }""", rides)
    assert result == [2800,3000,6,1,None,1,1], result


def check_rider_standings_links(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    install_feeds(context)
    page = context.new_page()
    for country in ('bih', 'srb', 'slo', 'mkd'):
        page.goto(url + '?statistika=' + country + '&godina=sve')
        page.wait_for_function('hrStats.feed && !hrStats.loading')
        ranking = page.locator('#bih-ranking')
        ranking.locator('summary').first.click()
        for year, distance in [('', ''), ('2026', '200')]:
            page.locator('#bih-year').select_option(year)
            page.locator('#bih-km').select_option(distance)
            name = ranking.locator('button[data-regional-rider]').first
            if name.get_attribute('aria-expanded') != 'true':
                name.click()
            row = name.locator('xpath=ancestor::tr')
            count_column = 4 if country == 'slo' else 2
            count = int(row.locator('td').nth(count_column).inner_text())
            km = int(row.locator('td').nth(count_column + 1).inner_text().replace('.', ''))
            log = ranking.locator('.hr-rider-log')
            rides = log.locator('tbody > tr')
            expect(rides).to_have_count(count)
            distances = [int(value.replace('.', '')) for value in rides.locator('td:nth-child(4)').all_text_contents()]
            assert sum(distances) == km
            if distance:
                assert set(distances) == {int(distance)}
            assert name.evaluate("""el => getComputedStyle(el).textDecorationLine.includes('underline')
                && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'
                && getComputedStyle(el, '::before').content === 'none'""")
        forms = log.get_by_role('link', name='Obrasci za priznanja')
        expect(forms.locator('svg')).to_have_count(1)
        rider = name.inner_text()
        forms.click()
        expect(page.locator('.award-applicant')).to_contain_text(rider)
        choose = page.get_by_role('button', name='Promijeni vozača')
        expect(choose.locator('svg')).to_have_count(1)
        choose.click()
        expect(page.locator('#award-search')).to_be_visible()
    context.close()


def check_applicant_from_statistics(browser,url):
    context=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
    context.route('https://**/*',lambda route:route.abort())
    page=context.new_page()
    page.goto(url+'?statistika=osobna&odabir=vozac')
    page.locator('#personal-rider-search').fill('Ivan Galović')
    page.locator('button[data-personal-rider="ivan galović"]').click()
    page.locator('#personal-change').click()
    search = page.locator('#personal-rider-search')
    search.click()
    assert search.evaluate("""el => {
        const style = getComputedStyle(el);
        const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        const actions = document.querySelector('.personal-profile .profile-actions');
        return el.matches(':focus-visible') && ring > 0 &&
            actions.getBoundingClientRect().top - el.getBoundingClientRect().bottom >= ring;
    }""")
    page.locator('#personal-cancel').click()
    page.locator('a[data-award-candidate]').click()
    chooser=page.locator('.regional-forms')
    expect(chooser).to_contain_text('Ivan Galović')
    expect(chooser.locator('[name=useApplicant]')).not_to_be_checked()
    chooser.locator('[name=useApplicant]').check()
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    chooser.locator('[name=repCountry]').select_option('HR')
    for country in ('SI','HR'):
        chooser.locator('[name=repCountry]').select_option(country)
        option=chooser.locator('[name=award] option[value=rc12]')
        expect(option).to_be_enabled()
        expect(option).to_have_text('RC12 · Hrvatska')
    chooser.locator('[name=award]').select_option('rc12')
    expect(chooser.locator('.award-route')).to_be_hidden()
    for source in ('published','log'):
        chooser.locator('[name=rc12Source]').select_option(source)
        chooser.locator('[type=submit]').click()
        rc12=page.locator('#rc12_dialog[open]')
        expect(rc12.locator(':scope > fieldset.rc12-month')).to_have_count(12)
        if source=='published':
            expect(rc12.locator('h2')).to_contain_text('Ivan Galović')
        else:
            expect(rc12.locator('h2')).not_to_contain_text('Ivan Galović')
        rc12.locator('#rc12_close').click()
    for target in ['sr','5000','10000']:
        chooser.locator('[name=award]').select_option(target)
        if target=='sr': chooser.locator('[name=awardYear]').fill('2026')
        else: chooser.locator('[name=awardStart]').fill('2024-01-01')
        chooser.locator('[type=submit]').click()
        dialog=page.locator('dialog[open]')
        expect(dialog.locator('[name=first]')).to_have_value('Ivan')
        expect(dialog.locator('[name=last]')).to_have_value('Galović')
        expect(dialog.locator('[name=club]')).to_have_value('Randonneurs Croatie')
        expect(dialog.locator('[name=code]')).to_have_value('230000')
        if target=='sr':
            # Compare the selected brevet with the source record for this rider.
            records=page.evaluate("""personalPublishedDirectory().riders.get('ivan galović').rides
                .filter(r=>r.kind==='brm' && r.date.startsWith('2026')).map(r=>[fullDate(r.date)+' · '+r.title,srCertificate(r)])""")
            selected=[]
            for index in range(4):
                picker=dialog.locator(f'[name=ride{index}]')
                cert=dialog.locator(f'[name=cert{index}]')
                options=picker.locator('option')
                assert options.count()>=1 and 'manual' not in options.evaluate_all('(opts)=>opts.map(o=>o.value)')
                for option in options.all():
                    picker.select_option(option.get_attribute('value'))
                    title=option.text_content()
                    expected=next(number for name,number in records if name==title)
                    expect(cert).to_have_value(expected)
                    assert expected.isdigit() and cert.get_attribute('readonly') is not None
                if index==1: assert options.count()>=2
                selected.append(cert.input_value())
            with page.expect_download() as downloaded:
                dialog.locator('[data-download]').click()
            with ZipFile(downloaded.value.path()) as document:
                xml=document.read('word/document.xml').decode()
                assert all(number in xml for number in selected)
            result=page.evaluate("""() => {
              const rides=['111','222','333'].map((hom,i)=>({kind:'brm',date:'2026-04-0'+(i+1),km:300,title:'Test '+i,hom}));
              return [...srApplicationSeries({name:'Test',rides},'2026','HR').alternatives.get(300).values()].map(row=>row.result.hom);
            }""")
            assert result==['111','222','333']
            dialog.locator('[name=city]').fill('Testno mjesto')
            dialog.locator('[name=remember]').check()
        else:
            assert '(0)' not in dialog.locator('[data-total]').inner_text()
            expect(dialog.locator('[name=city]')).to_have_value('Testno mjesto')
        dialog.locator('[name=repCountry]').select_option('SI')
        expect(dialog.locator('[name=code]')).to_have_value('225001')
        dialog.locator('[name=repCountry]').select_option('HR')
        expect(dialog.locator('[name=code]')).to_have_value('230000')
        dialog.locator('[data-close]').click()

    page.goto(url+'?statistika=vozac&godina=sve')
    page.locator('#rider-choice').select_option('vjekoslav ditrih')
    page.goto(url+'?priznanja=obrasci')
    # Viewing someone else's ranking must not change the stored rider.
    expect(chooser).to_contain_text('Ivan Galović')
    chooser.locator('[data-pick-rider]').click()
    chooser.locator('#award-search').fill('Vjekoslav Ditrih')
    chooser.locator('[data-rider-list] button').filter(has_text='Vjekoslav Ditrih').click()
    expect(chooser).to_contain_text('Vjekoslav Ditrih')
    expect(chooser.locator('[name=useApplicant]')).not_to_be_checked()
    chooser.locator('[name=useApplicant]').check()
    chooser.locator('[type=submit]').click()
    dialog=page.locator('dialog[open]')
    expect(dialog.locator('[name=first]')).to_have_value('Vjekoslav')
    expect(dialog.locator('[name=city]')).to_have_value('')
    dialog.locator('[name=code]').fill('000123')
    dialog.locator('[name=club]').fill('Moj klub')
    dialog.locator('[name=repCountry]').select_option('SI')
    expect(dialog.locator('[name=code]')).to_have_value('000123')
    expect(dialog.locator('[name=club]')).to_have_value('Moj klub')
    dialog.locator('[data-close]').click()
    page.goto(url+'?priznanja=obrasci&titula=rc12')
    expect(chooser).to_contain_text('Ivan Galović')
    expect(chooser.locator('[name=award]')).to_have_value('rc12')
    context.close()


def check_sr_regional_lookup(browser,url):
    context=browser.new_context(service_workers='block',viewport={'width':390,'height':844})
    install_feeds(context)
    distances=[200,300,400,600,300]
    options=[{'ride':format(i+1,'024x'),'date':f'2026-03-{i+1:02d}','km':km,
              'title':f'Test BRM {i+1}','country':country,'organizerCountry':country,
              'sourceSlug':None,'numberReview':False}
             for i,(km,country) in enumerate(zip(distances,['HR','BA','SI','RS','MK']))]
    requests=[]
    def lookup(route):
        path=urlparse(route.request.url).path
        query=route.request.post_data_json
        assert query['rider']=='Andrej Zaman' and query['year']=='2026' and query['confirmed'] is True
        requests.append(path)
        if path=='/sr/voznje': data={'rides':options}
        else:
            assert path=='/sr/broj'
            match=next(i for i,row in enumerate(options) if row['ride']==query['ride'])
            data={'number':str(50000+match)}
        route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
    context.route('https://brm-sr-homologacije.successfuldogwood1.chatgpt.site/sr/*',lookup)
    page=context.new_page()
    page.goto(url+'?statistika=osobna&odabir=vozac')
    page.locator('#personal-rider-search').fill('Andrej Zaman')
    page.get_by_role('button',name='Andrej Zaman',exact=True).click()
    page.locator('a[data-award-candidate]').click()
    assert not requests
    form=page.locator('.regional-forms')
    form.locator('[name=useApplicant]').check()
    form.locator('[name=awardYear]').fill('2026')
    form.locator('[type=submit]').click()
    dialog=page.locator('dialog[open]')
    for i,km in enumerate(distances):
        index=[200,300,400,600].index(km)
        select=dialog.locator(f'[name=ride{index}]')
        option=select.locator('option').filter(has_text=options[i]['title'])
        select.select_option(value=option.get_attribute('value'))
        expect(dialog.locator(f'[name=cert{index}]')).to_have_value(str(50000+i))
    assert requests.count('/sr/voznje')==1
    context.close()


def check_award_actions(page, dialog):
    viewport = page.viewport_size
    actions = dialog.locator('.rc12-submit').locator('a, button')
    expect(actions).to_have_count(3)
    for width in (1050, 390, 320):
        page.set_viewport_size({**viewport, 'width': width})
        boxes = actions.evaluate_all('items => items.map(item => item.getBoundingClientRect().toJSON())')
        for box in boxes:
            assert box['height'] >= 44, boxes
            assert abs(box['height']-boxes[0]['height']) < 1, boxes
            assert abs(box['width']-boxes[0]['width']) < 1, boxes
            assert abs(box['y']-boxes[0]['y']) < 1, boxes
    page.set_viewport_size(viewport)


def check_regional_forms(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
    page = context.new_page()
    page.goto(url+'?priznanja=obrasci')
    chooser = page.locator('.regional-forms')
    cases = {'HR': 'acp-predstavnik@randonneurscroatie.hr', 'BA': 'dr.jovan.epi@gmail.com',
             'SI': 'randonneurs.slovenija@gmail.com', 'RS': 'zahirovic.amir@gmail.com', 'MK': 'cyclinginceleste@gmail.com'}
    for award in ['sr','5000','10000']:
        chooser.locator('[name=award]').select_option(award)
        portal = chooser.locator('[data-direct] a')
        if award=='sr':
            expect(portal).to_have_count(0)
        else:
            expect(portal).to_have_attribute('href','https://myaccount.audax-club-parisien.com/')
        for country, address in cases.items():
            chooser.locator('[name=repCountry]').select_option(country)
            if country=='BA':
                page.evaluate('render()')  # Background calendar refresh while choosing a representative.
                expect(chooser.locator('[name=award]')).to_have_value(award)
                expect(chooser.locator('[name=repCountry]')).to_have_value(country)
            expect(chooser.locator('[data-contact]')).to_have_count(0)
            assert address not in chooser.inner_text()
            chooser.locator('[type=submit]').click()
            dialog = page.locator('dialog[open]')
            expect(dialog.locator('[data-contact]')).to_contain_text(address)
            assert dialog.inner_text().count(address) == 1
            expect(dialog.locator('[name=repCountry]')).to_have_value(country)
            if country=='HR':
                check_award_actions(page,dialog)
            if award!='sr':
                expect(dialog.locator('[data-mailto]')).to_have_attribute('href',re.compile('^mailto:'+re.escape(address)))
            assert dialog.evaluate('d => d.scrollWidth <= d.clientWidth + 1')
            dialog.locator('[data-close]').click()

    chooser.locator('[name=award]').select_option('sr')
    chooser.locator('[name=awardYear]').fill('2025')
    expect(chooser.locator('[name=repCountry] option[value=other]')).to_have_count(0)
    chooser.locator('[name=repCountry]').select_option('')
    expect(chooser.locator('[name=repEmail]')).to_have_count(0)
    chooser.locator('[type=submit]').click()
    dialog = page.locator('dialog[open]')
    expect(dialog.locator('[name=repCountry]')).to_have_value('')
    expect(dialog.locator('[name=repEmail]')).to_be_hidden()
    person = dict(first='Ana', last='Test', birth='1985-01-03', address='Test 1', postal='10000', city='Test', country='Srbija')
    for key, value in person.items():
        dialog.locator(f'[name={key}]').fill(value)
    for i, km in enumerate((200,300,400,600)):
        dialog.locator(f'[name=date{i}]').fill(f'2025-0{i+2}-15')
        dialog.locator(f'[name=title{i}]').fill(f'BRM test {km}')
        dialog.locator(f'[name=hom{i}]').fill('9000'+str(i))
    expect(dialog.locator('[data-send]')).to_be_disabled()
    expect(dialog.locator('[data-contact]')).to_be_hidden()
    dialog.locator('[name=repCountry]').select_option('MK')
    expect(dialog.locator('[data-send]')).to_be_enabled()
    with page.expect_download() as downloaded:
        dialog.locator('[data-send]').click()
    message = BytesParser(policy=policy.default).parsebytes(Path(downloaded.value.path()).read_bytes())
    assert message['To']==cases['MK']
    from io import BytesIO
    with ZipFile(BytesIO(next(message.iter_attachments()).get_payload(decode=True))) as doc:
        xml = doc.read('word/document.xml').decode()
        assert all('9000'+str(i) in xml for i in range(4))
    dialog.locator('[data-close]').click()
    chooser.locator('[name=award]').select_option('10000')
    chooser.locator('[name=awardStart]').fill('2023-01-01')
    chooser.locator('[type=submit]').click()
    dialog=page.locator('dialog[open]')
    dialog.locator('[data-manual-rides] summary').click()
    for key,value in dict(rideDate='2025-05-01',rideTitle='Test 600',rideHom='TEST-600',rideKm='600',rideElev='8100').items():
        dialog.locator(f'[name={key}]').fill(value)
    dialog.locator('[data-add]').click()
    expect(dialog.locator('[data-total]')).to_contain_text('600 km')
    with page.expect_download() as downloaded:
        dialog.locator('[data-download]').click()
    with ZipFile(downloaded.value.path()) as doc:
        assert 'TEST-600' in doc.read('word/document.xml').decode()
    dialog.locator('[data-remove]').click()
    expect(dialog.locator('[data-total]')).to_contain_text('(0)')
    context.close()


def check_long_medal_documents(browser, url, work):
    context = browser.new_context(viewport={'width':390,'height':844},locale='hr-HR',service_workers='block')
    install_feeds(context)
    page = context.new_page()
    page.goto(url+'?priznanja=napredak')
    page.evaluate("""() => {
        const types = [...[200,300,400,600,1000,200,300,400,600,1000].map(k=>['brm',k]),
          ['pbp',1200],['lrm',1400],['fleche',430],['brm',600],...Array.from({length:12},()=>['brm',200])];
        types.forEach(([type,k],index)=>{
          const id='own:award-'+index, date='2024-06-'+String(index+1).padStart(2,'0');
          state.extra.push({id,date,type,k,c:'HR',t:'Vožnja Č & Ž '+index,p:'Test',elev:index===13?8100:null});
          state.records[id]={status:'done',hom:'TEST-'+index};
        });
        state.prefs.r5Start=state.prefs.r10Start='2024-01-01';
        renderOther();
    }""")
    for target in (5000,10000):
        page.locator(f'[data-medal-request="{target}"]').click()
        dialog = page.get_by_role('dialog',name=f'Zahtjev za medalju · Randonneur {target}')
        expect(dialog.locator('[data-send]')).to_be_disabled()
        expect(dialog.get_by_text('Izvorni prazan obrazac ACP-a (.doc)')).to_have_attribute('href',f'obrasci/R{target}_formulaire_EN.doc')
        for key,value in dict(first='Ivo',last='Žić',birth='1980-03-04',address='Test 1',zip='10000',city='Zagreb',country='HR').items():
            dialog.locator(f'[name={key}]').fill(value)
        dialog.locator('[name=repCountry]').select_option('HR')
        expect(dialog.locator('[data-send]')).to_be_enabled()
        with page.expect_download() as downloaded:
            dialog.locator('[data-download]').click()
        path = Path(work)/downloaded.value.suggested_filename
        downloaded.value.save_as(path)
        with ZipFile(path) as archive:
            xml = ET.fromstring(archive.read('word/document.xml'))
        ns = {'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        values = [node.text for node in xml.findall('.//w:t',ns) if node.text]
        assert all(any(value in text for text in values) for value in ['ŽIĆ','04/03/1980','RANDONNEURS CROATIE','230000','Vožnja Č & Ž'])
        numbers = [item for item in values if item.startswith('TEST-')]
        assert len(numbers)==len(set(numbers)) and len(numbers)>=7
        assert 'TEST-10' in numbers and 'TEST-12' in numbers
        if target==10000:
            assert 'TEST-13' in numbers and 'BRM 600 km / 8,000 m+' in values
            assert len(numbers)>18  # Balancing BRMs overflow the five printed rows.
        assert not any('{{' in item for item in values)
        assert dialog.locator('[data-mailto]').get_attribute('href').startswith('mailto:acp-predstavnik@randonneurscroatie.hr?')
        with page.expect_download() as downloaded:
            dialog.locator('[data-send]').click()
        message = BytesParser(policy=policy.default).parsebytes(Path(downloaded.value.path()).read_bytes())
        assert message['To']=='acp-predstavnik@randonneurscroatie.hr'
        attached, = message.iter_attachments()
        assert attached.get_payload(decode=True)==path.read_bytes()
        assert attached.get_filename()==path.name
        dialog.locator('[data-close]').click()
    context.close()


def check_bih_personal_results(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True,
                                  has_touch=True, service_workers='block')
    install_feeds(context)
    page = context.new_page()
    page.goto(url + '?odjeljak=rezultati')
    page.wait_for_function('hrStats.feed && !hrStats.loading')

    from check_bih_profiles import audit
    audit(page)
    for name, count, km, seasons in [('Đuro Benković', 17, 5800, [5, 5, 4, 3]),
                                      ('Josip Lešić', 6, 2500, [1, 2, 1, 2])]:
        page.locator('#personal-rider-search').fill(name)
        page.get_by_role('button', name=name, exact=True).click()
        if name == 'Đuro Benković':
            for width in (320, 1050):
                page.set_viewport_size({'width':width,'height':844})
                boxes = page.locator('.personal-report-actions :is(select,button)').evaluate_all(
                    '(controls) => controls.map(control => control.getBoundingClientRect().toJSON())')
                assert len(boxes) == 3, boxes
                if width == 1050:
                    assert all(abs(box['top']-boxes[0]['top']) < 1 and
                               abs(box['height']-boxes[0]['height']) < 1 for box in boxes), boxes
                else:
                    assert all(abs(box['left']-boxes[0]['left']) < 1 and
                               abs(box['right']-boxes[0]['right']) < 1 for box in boxes), boxes
            page.set_viewport_size({'width':390,'height':844})
        countries = page.locator('.rider-countries')
        expect(countries).to_have_attribute('open','')
        expect(page.locator('[data-result-fix]')).to_have_count(0)
        panel = page.locator('#dopune-rezultata')
        expect(panel.locator('a, button, summary, textarea')).to_have_count(1)
        report = panel.get_by_role('link', name='Predloži promjene', exact=True)
        expect(report).to_be_visible()
        draft = urlsplit(report.get_attribute('href'))
        assert draft.scheme == 'mailto' and draft.path == 'randonneur.kalendar@gmail.com'
        fields = parse_qs(draft.query, strict_parsing=True)
        assert fields['subject'] == ['Randonneur Kalendar - dopune i ispravci rezultata']
        body, = fields['body']
        assert body.splitlines()[0] == 'Ime i prezime vozača: ' + name
        assert all(label in body for label in ('Vožnje za dopunu', 'Država', 'Vrijeme vožnje', 'Što treba'))
        cells = countries.get_by_role('row').filter(has_text='Bosna i Hercegovina').get_by_role('cell')
        expect(cells.nth(1)).to_have_text(str(count))
        expect(cells.nth(2)).to_have_text(page.evaluate('km=>fmt(km)', km))
        confirmed = page.locator('.hr-rider-cards tr').filter(has_text='Bosna i Hercegovina').first
        assert confirmed.locator('td').nth(6).evaluate('cell => cell.lastChild.textContent') == 'DA'
        with page.expect_download() as downloaded:
            page.locator('#personal-report-csv').click()
        with downloaded.value.path().open(encoding='utf-8-sig', newline='') as stream:
            rides = [r for r in csv.DictReader(stream, delimiter=';') if r['Država'] == 'BA']
        assert len(rides) == count and sum(int(r['km']) for r in rides) == km
        assert all(r['Vrijeme'] and r['Homologacija'] == 'Homologirano' for r in rides)
        assert len({(r['Start'], r['km']) for r in rides}) == count
        for year, expected in zip(range(2023, 2027), seasons):
            page.locator('#personal-stat-year').select_option(str(year))
            expect(countries).to_have_attribute('open','')
            expect(cells.nth(1)).to_have_text(str(expected))
        page.locator('#personal-change').click()

    page.locator('#personal-rider-search').fill('Ahmet Alibabić')
    page.get_by_role('button', name='Ahmet Alibabić', exact=True).click()
    expect(page.locator('.rider-summary')).to_contain_text('BRM 200 km Bihać')
    page.locator('#personal-change').click()
    page.locator('#personal-rider-search').fill('Ivan Rogić')
    page.get_by_role('button', name='Ivan Rogić', exact=True).click()
    page.locator('#personal-stat-year').select_option('2014')
    cards = page.locator('.hr-rider-cards')
    expect(cards.get_by_role('columnheader', name='Startni broj')).to_have_count(0)
    finish = cards.get_by_role('row').filter(has_text='Banja Luka')
    expect(finish.locator('td').nth(6)).to_contain_text('Str. br.')
    expect(finish.locator('td').nth(6).locator('[title]')).to_have_attribute('title','Startni broj 3')
    expect(page.locator('.rider-summary')).to_contain_text('Potvrđen završetak')
    assert not page.evaluate("""rcAbroadAwardEvents().some(e=>e.date==='2014-07-26'
        && e.riders.some(r=>r.name==='Ivan Rogić') && e.countryLabel===rcCountry('BA'))""")
    page.goto(url+'?statistika=regija')
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    assert page.locator('[data-hr-scope]').all_text_contents() == [
        'Osobna statistika','Po državama','Regija','CroULTRA'
    ]
    page.locator('#region-search').fill('Tunjo Dominković')
    row = page.locator('#region-ranking tbody tr')
    expect(row.locator('td').last).to_have_text('72')
    row.locator('summary').click()
    expect(row).to_contain_text('Bosna i Hercegovina · 57')
    expect(row).not_to_contain_text('Crna Gora')
    rank = row.locator('td').first.inner_text()
    page.locator('#region-search').fill('Tunjo')
    expect(page.locator('#region-ranking tr').filter(has_text='Tunjo Dominković').locator('td').first).to_have_text(rank)
    page.locator('#region-year').select_option('2026')
    assert int(page.locator('#region-ranking tr').filter(has_text='Tunjo Dominković').locator('td').last.inner_text()) < 72
    page.locator('#region-year').select_option('')
    page.locator('#region-search').fill('Zivkovic Jovan')
    expect(row).to_have_count(1)
    expect(row.locator('summary')).to_have_text('Jovan Živković BiH')
    expect(row.locator('td').last).to_have_text('169')
    row.locator('summary').click()
    expect(row).to_contain_text('Bosna i Hercegovina · 147')
    expect(row).to_contain_text('Srbija · 11')
    for query, name, count in [('Bojan Trajkovic', 'Bojan Trajković', 36),
                               ('David Černetić', 'David Černetič', 89)]:
        page.locator('#region-search').fill(query)
        expect(row).to_have_count(1)
        expect(row.locator('summary')).to_have_text(name + ' SLO')
        expect(row.locator('td').last).to_have_text(str(count))
    for query, name, count in [('Sead Hadzic', 'Sead Hadžić', 4),
                               ('Sead Hadzić', 'Sead Hadžić', 4),
                               ('Janosevic Aleksandar', 'Aleksandar Janošević', 93),
                               ('Ivan Maricic', 'Ivan Maričić', 31)]:
        page.locator('#region-search').fill(query)
        expect(row).to_have_count(1)
        expect(row.locator('summary')).to_contain_text(name)
        expect(row.locator('td').last).to_have_text(str(count))
    assert page.evaluate("""() => {
        const rider=personalPublishedDirectory().riders.get('ivan maričić');
        return rider.rides.filter(ride=>ride.country==='SI' && ride.date==='2026-01-17' && ride.km===200).length===1
            && personalPublishedDirectory().riders.has('ivan malić')
            && personalPublishedDirectory().riders.has('ivan matić');
    }""")
    for name, abroad in [('Goran Zec', 'Mađarska · 2'), ('Siniša Babić', 'Australija · 1')]:
        page.locator('#region-search').fill(name)
        expect(row.locator('td').last).to_have_text('207')
        row.locator('summary').click()
        expect(row).to_contain_text(abroad)
    page.locator('#region-search').fill('Stephen Kenny')
    expect(row).to_have_count(0)
    context.close()


def check_slovenian_rider_counts(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True,
                                  has_touch=True, service_workers='block')
    install_feeds(context)
    page = context.new_page()
    query = '&godina=2026&pojam=Pezelj'
    page.goto(url + '?statistika=slo' + query)
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    expect(page.locator('#bih-totals')).to_contain_text('Breveti bez permanenata 5 · Permanenti 15 · Ukupno 20 · 5.100 km')
    page.locator('#bih-ranking > summary').click()
    row = page.locator('#bih-ranking tbody tr').filter(has_text='Hrvoje Pezelj')
    assert row.locator('td').all_text_contents()[2:6] == ['5', '15', '20', '5.100']
    permanent = page.get_by_text('Završeni permanenti', exact=True)
    permanent.click()
    expect(permanent.locator('../..').locator('tbody tr')).to_have_count(15)
    page.locator('#bih-km').select_option('600')
    expect(page.locator('#bih-totals')).to_contain_text('Breveti bez permanenata 1 · Permanenti 0 · Ukupno 1 · 600 km')
    page.locator('#bih-km').select_option('')
    page.locator('#bih-search').fill('Srečko Likar')
    expect(page.locator('#bih-totals')).to_contain_text('Breveti bez permanenata 9 · Permanenti 7 · Ukupno 16')
    expect(page.locator('#bih-events summary').filter(has_text='Flèche Slovenija')).to_have_count(1)

    for distance, count in [('100',2),('150',1)]:
        page.locator('#bih-km').select_option(distance)
        expect(page.locator('#bih-totals')).to_contain_text(f'Permanenti {count} · Ukupno {count} · {count*int(distance)} km')
        ranking=page.locator('#bih-ranking')
        if not ranking.locator('tbody').first.is_visible():
            ranking.locator('summary').first.click()
        rider=ranking.get_by_role('button',name='Srečko Likar',exact=True)
        if rider.get_attribute('aria-expanded')!='true':
            rider.click()
        expect(ranking.locator('.hr-rider-log tbody tr')).to_have_count(count)

    page.goto(url + '?statistika=inozemstvo&drzava=SI&vrsta=brevets' + query)
    summary = page.locator('#abroad-list > p').first
    expect(summary).to_contain_text('Završeci · 20')
    expect(summary).to_contain_text('Breveti bez permanenata · 5 · Permanenti · 15 · 5.100 km')
    expect(page.locator('#abroad-list > .hr-table tbody tr').filter(has_text='Sprostitvena')).to_have_count(2)
    page.locator('#abroad-kind').select_option('perm')
    expect(summary).to_contain_text('Završeci · 15')

    page.goto(url + '?odjeljak=rezultati')
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    page.locator('#personal-rider-search').fill('Pezelj')
    page.get_by_role('button', name='Hrvoje Pezelj', exact=True).click()
    page.locator('#personal-stat-year').select_option('2026')
    row = page.locator('.rider-countries tbody tr').filter(has_text='Slovenija')
    assert row.locator('td').all_text_contents() == ['Slovenija', '20', '5.100', '5', '15']
    assert page.evaluate("""() => {
        const index = personalPublishedDirectory();
        return [...index.riders.values()].flatMap(r => r.rides).filter(r =>
            r.date === '2026-04-17' && r.kind === 'fleche' && r.country === 'SI').length === 11;
    }""")
    context.close()


def check_serbia_sync(browser, url):
    from urllib.parse import urlencode

    context = browser.new_context(viewport={"width":390, "height":844}, is_mobile=True,
                                  has_touch=True, service_workers="block")
    ride = dict(id="RS-sync", k=200, c="RS", t="Beograd", date="2026-12-05", type="brm", p="Test")
    unchecked = dict(id="RS-unchecked", k=300, c="RS", t="Niš", date="2026-12-06", type="brm", p="Test")
    install_feeds(context, extra_events=[ride,unchecked])
    sheet = dict(id="test-event", date=ride["date"], km=200, country="RS", town="Icebreaker Beograd",
                 source="https://www.randonneurs-serbia.rs/?goto=rezultati", riders=[["Test Vozač","DNS"]])
    feed = read("hr-results-fallback.json")
    feed["serbia"] = dict(checkedAt="2026-12-08T06:41:00Z", namesRepaired=True, events=[sheet])
    result = dict(status="entered", finishers=0, checked="2026-12-08", url=sheet["source"])
    feed["eventResults"][ride["id"]] = result
    headers = {"Access-Control-Allow-Origin":"*"}
    context.route("**/hr-results/hr-results.json*", lambda r:r.fulfill(json=feed, headers=headers))
    page = context.new_page()
    page.clock.set_fixed_time(datetime(2026,12,8,12))
    page.goto(url + "?" + urlencode({"event":ride["id"]}))
    status = page.locator('#other [data-result-for]')
    expect(status).to_contain_text("Brevet nije održan · Nitko nije startao (DNS).")
    page.goto(url + '?odjeljak=novosti')
    page.locator('#news-country').select_option('RS')
    news = page.locator('.news-line')
    expect(news).to_have_count(1)
    expect(news).to_contain_text('Brevet nije održan')
    expect(news).to_contain_text('Prema završnoj listi nitko nije startao (DNS).')
    news.locator('summary').click()
    expect(news.get_by_role('link', name='Završna lista')).to_have_attribute('href', sheet['source'])
    sheet['riders'] = [['Test Vozač','DNF']]
    page.evaluate('hrLoad(true)')
    expect(news).to_have_count(1)
    expect(news.filter(has_text='Završna lista objavljena')).to_contain_text('Bez evidentiranih završetaka')
    expect(news.filter(has_text='Brevet je završio')).to_have_count(0)
    page.goto(url + "?statistika=srb&godina=2026")
    page.wait_for_function("hrStats.source==='live' && !hrStats.loading")
    expect(page.locator("#bih-events")).to_contain_text("Icebreaker Beograd")
    expect(page.locator("#bih-totals")).to_contain_text("Završene vožnje 0")
    expect(page.locator("#bih-ranking")).to_have_count(0)
    sheet["riders"] = [["Test Vozač","9:11"],["Drugi Vozač","DNF"]]
    sheet.update(homologationsChecked=True, homologatedRiders=["Test Vozač"])
    result["finishers"] = 1
    feed["serbia"]["checkedAt"] = "2026-12-08T12:41:00Z"
    page.evaluate("hrLoad(true)")
    expect(page.locator("#bih-totals")).to_contain_text("Završene vožnje 1 · 200 km")
    expect(page.locator("#bih-ranking")).to_contain_text("Test Vozač")
    expect(page.locator("#bih-ranking")).not_to_contain_text("Drugi Vozač")
    expect(page.locator("#bih-events")).to_contain_text("9:11")
    assert page.evaluate("""() => {
      const rider = personalPublishedDirectory().riders.get('test vozač');
      const ride = rider.rides.find(r => r.country === 'RS');
      return homologationConfirmed(ride) && ride.homologationsChecked === true && !ride.hom;
    }""")
    page.goto(url + "?" + urlencode({"event":ride["id"]}))
    expect(status).to_contain_text("Broj završetaka 1")
    context.close()


def check_event_results(browser, url):
    from urllib.parse import urlencode

    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, service_workers="block")
    install_feeds(context, include_zagreb=True)
    page = context.new_page()
    page.clock.set_fixed_time(datetime(2026, 12, 8, 12))
    eid = 'BA|2026-12-05|200|Šamac|Zivkovic Jovan'
    page.goto(url + '?' + urlencode({'event': eid}))
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    published = page.locator('#other [data-result-for]')
    expect(published).to_contain_text('Broj završetaka 5')
    expect(published.get_by_role('link')).to_have_attribute('href',re.compile('randonneurs-srpska-bih.com/rezultati'))
    page.evaluate("id=>{hrStats.feed.eventResults[id]={status:'waiting',checked:'2026-12-08',changedOn:'2026-12-06'};hrRedraw()}",eid)
    status = page.locator('#other [data-result-for]')
    expect(status).to_contain_text('Čeka se završna lista')
    expect(status).to_contain_text('8. 12. 2026.')
    expect(status.get_by_role('link')).to_have_count(0)
    orasje=page.locator('#other article.event')
    expect(orasje).to_contain_text('Rok prijave bio je · 03. 12. 2026. · 23:59')
    expect(orasje).to_contain_text('Start 14:00')
    expect(orasje).not_to_contain_text('Posljednji pregled prijave')
    expect(orasje).not_to_contain_text('Prijava provjerena')
    expect(orasje).not_to_contain_text('OBJAVLJENI ROK PROŠAO')
    navigate(page, 'calendar')
    page.locator('#homeFilters > summary').click()
    page.locator('#past').check()
    card = page.locator('#events [data-result-for]').filter(has_text='Čeka se završna lista')
    result_details = page.locator('#events details.ride-more').filter(has=page.locator('[data-result-for="' + eid + '"]'))
    result_details.locator('summary').click()
    expect(card).to_be_visible()
    assert card.get_attribute('data-result-for') == eid
    expect(page.locator('#events [data-result-for="' + RIDE + '"]')).to_have_count(0)
    page.goto(url + '?' + urlencode({'event': eid}))
    result_url = 'https://www.randonneurs-srpska-bih.com/rezultati#test'
    for value, label in [('published', 'Rezultati objavljeni'), ('entered', 'Rezultati uneseni')]:
        page.wait_for_function('hrStats.feed !== null && !hrStats.loading')
        page.evaluate('''([id,status,url]) => {hrStats.feed.eventResults[id]={status,url,checked:'2026-12-08'}; hrRedraw();}''',
                      [eid, value, result_url])
        expect(status).to_contain_text(label)
        expect(status.get_by_role('link', name='Završna lista')).to_have_attribute('href', result_url)
    # Open News first, with no past-event filter or event detail visit.
    page.goto(url + '?odjeljak=novosti')
    expect(page.get_by_role('heading', name='Novosti', exact=True)).to_be_visible()
    all_orasje = page.locator('.news-line').filter(has_text='Orašje')
    news = all_orasje.filter(has_text='Čeka se objava rezultata')
    expect(news.locator('.news-amber')).to_have_text('Čeka se objava rezultata')
    expect(news).to_contain_text('Prvi brevet sezone 2027. u BiH')
    expect(news).to_contain_text('Provjereno')
    expect(page.get_by_role('heading',name='Nove obavijesti')).to_be_visible()
    expect(page.locator('.news-new')).to_have_count(page.evaluate('unreadCount()'))
    before = page.evaluate('unreadCount()')
    country_filter=page.get_by_role('combobox',name='Država organizatora')
    assert country_filter.locator('option').all_text_contents() == ['Sve države','HR','SLO','MKD','BiH','SRB']
    read_all=page.get_by_role('button',name='Označi sve pročitanim')
    for width in (320, 390, 1050):
        page.set_viewport_size({'width':width,'height':844})
        select_box=country_filter.bounding_box()
        button_box=read_all.bounding_box()
        assert abs(select_box['y']-button_box['y']) < 1, (width, select_box, button_box)
        assert abs(select_box['height']-button_box['height']) < 1, (width, select_box, button_box)
    page.set_viewport_size({'width':390,'height':844})
    country_filter.select_option('SI')
    expect(page.locator('.news-line')).to_have_count(1)
    slo=page.locator('.news-line')
    expect(slo).to_contain_text('Nova Gorica')
    expect(slo).to_contain_text('Datum otvaranja · 28. 10. 2026. u 19:00')
    slo.locator('summary').click()
    expect(slo.get_by_role('link',name='Objava o otvaranju prijava')).to_be_visible()
    expect(slo.locator('.news-new')).to_have_count(0)
    expect(page.locator('#news-count')).to_have_text(f'Nepročitano · {before-1}')
    country_filter.select_option('MK')
    expect(page.locator('.news-line')).to_have_count(1)
    mk=page.locator('.news-line').filter(has_text='Broj završetaka · 13')
    expect(mk).to_contain_text('Skopje – Polog')
    mk.locator('summary').click()
    expect(mk.locator('tbody tr')).to_have_count(13)
    facebook_url='https://www.facebook.com/RandonneursMacedonia/posts/456'
    page.wait_for_function('hrStats.feed !== null && !hrStats.loading')
    page.evaluate("""url=>{hrStats.feed.macedoniaFacebook={posts:[
        {id:'123_456',date:'2026-12-07',url},
        {id:'123_457',date:'2026-12-07',url:'https://example.invalid/'}
    ]}; hrRedraw()}""",facebook_url)
    expect(page.locator('.news-line')).to_have_count(2)
    facebook=page.locator('.news-line').filter(has_text='Objava na Facebooku.')
    facebook.locator('summary').click()
    expect(facebook.get_by_role('link',name='Otvori izvornu objavu')).to_have_attribute('href',facebook_url)
    expect(facebook.get_by_role('link',name='Otvori izvornu objavu')).to_have_attribute('target','_blank')
    country_filter.select_option('BA')
    expect(all_orasje).to_have_count(1)
    news.locator('summary').click()
    expect(news).to_have_attribute('open','')
    expect(page.get_by_role('heading', name='Novosti', exact=True)).to_be_visible()
    country_filter.select_option('')
    page.get_by_role('button',name='Označi sve pročitanim').click()
    expect(news).not_to_contain_text('NOVO')
    page.wait_for_function('hrStats.feed !== null && !hrStats.loading')
    page.clock.set_fixed_time(datetime(2026, 12, 9, 12))
    page.evaluate("id=>{hrStats.feed.eventResults[id].checked='2026-12-09'; hrRedraw()}",eid)
    expect(news).not_to_contain_text('NOVO')
    page.evaluate("""([id,url])=>{hrStats.feed.eventResults[id]={status:'published',url,
        changedOn:'2026-12-09',checked:'2026-12-09'}; hrRedraw()}""",[eid,result_url])
    expect(all_orasje).to_have_count(1)
    final = all_orasje.filter(has_text='Rezultati objavljeni').first
    expect(final).to_contain_text('NOVO')
    expect(page.locator('.news-line').first).to_contain_text('Rezultati objavljeni')
    expect(final).to_contain_text('Prvi brevet sezone 2027. u BiH')
    expect(final.locator('summary strong')).not_to_contain_text('Prvi brevet')
    expect(final.locator('.news-green')).to_have_text('Rezultati objavljeni')
    expect(final.locator('.news-sources a')).to_be_visible()
    expect(final.locator('.news-checked')).to_have_text('Provjereno 09. 12. 2026.')
    expect(page.locator('#other')).not_to_contain_text('Evidentirano ·')
    expect(page.locator('#other')).not_to_contain_text('Rezultati uneseni')
    final.locator('summary').click()
    expect(final.get_by_role('link',name='Završna lista')).to_have_attribute('href',result_url)
    expect(final.get_by_role('link',name='Završna lista')).to_have_attribute('target','_blank')
    page.clock.set_fixed_time(datetime(2026, 12, 23, 12))
    page.evaluate('hrRedraw()')
    expect(final).to_contain_text('Rezultati objavljeni')
    recap=page.locator('.news-line').filter(has_text='Broj završetaka · 300 km')
    expect(recap).to_have_count(1)
    expect(recap.locator('.news-sources a:visible')).to_have_count(2)
    expect(recap.locator('.news-checked')).to_have_count(1)
    expect(recap).to_contain_text('Prvi breveti sezone 2027. u Hrvatskoj.')
    expect(recap).to_contain_text('300 km – 39 · 600 km – 32 · Ukupno 71')
    recap.locator('summary').click()
    for km in (300,600):
        expect(recap.get_by_role('link',name=f'Završna lista · {km} km')).to_have_attribute(
            'href', f'https://randonneurscroatie.hr/brm-{km}-km-zagreb-vukovar-2026/')
    expect(recap).not_to_contain_text('NOVO')
    actual = read('hr-results-fallback.json')['eventResults'][eid]
    page.clock.set_fixed_time(datetime(2026, 12, 12, 12))
    page.evaluate("([id,result])=>{hrStats.feed.eventResults[id]=result;hrRedraw()}",[eid,actual])
    expect(all_orasje).to_have_count(1)
    expect(all_orasje.locator('.news-finishes')).to_have_text('Broj završetaka · 5')
    expect(all_orasje.locator('.news-sources a')).to_be_visible()
    expect(all_orasje.locator('.news-sources a')).to_have_attribute('href',actual['url'])
    expect(all_orasje).not_to_contain_text('Rezultati uneseni')
    expect(all_orasje).not_to_contain_text('Evidentirano')
    context.close()


def check_pbp_card(browser, url):
    context = browser.new_context(viewport={'width':360,'height':800},locale='hr-HR',service_workers='block')
    install_feeds(context)
    page = context.new_page()
    page.clock.set_fixed_time(datetime(2027,7,5,12))
    page.goto(url+'?priznanja=napredak#pbp')
    card = page.locator('#pbp')
    pre = card.get_by_role('region',name='Pretprijava',exact=True)
    qual = card.get_by_role('region',name='Kvalifikacija za start',exact=True)
    expect(card.locator('h3')).to_have_text('Paris–Brest–Paris 2027')
    thumbnail = card.locator('.medal-progress-head [data-medal-photo="pbp"]')
    expect(thumbnail).to_be_in_viewport()
    thumbnail.click()
    dialog = page.get_by_role('dialog',name='Paris–Brest–Paris (PBP)')
    expect(dialog.locator('img')).to_have_attribute('src','medalje/pbp.webp')
    dialog.get_by_role('button',name='Zatvori').click()
    expect(thumbnail).to_be_focused()
    expect(card.locator('select')).to_have_count(0)
    expect(pre.locator('time[datetime="2027-03-27"]')).to_be_visible()
    expect(qual).to_contain_text('0 / 4')
    assert pre.bounding_box()['y'] < qual.bounding_box()['y']
    events = [
        ('before','2025-10-31',1600,'lrm'), ('first','2025-11-01',600,'brm'),
        ('priority','2026-10-31',1400,'lrm'), ('one','2026-11-01',300,'brm'),
        ('two','2027-06-30',400,'brm'), ('other','2027-04-04',400,'brm'), ('after','2027-07-01',600,'brm')
    ]
    page.evaluate("""events => {
        for(const [name,date,k,type] of events) {
            const id='own:'+name;
            state.extra.push({id,t:name,c:'HR',p:'Test',date,k,type});
            state.records[id]={status:'done',hom:'TEST-'+name};
        }
        save();
    }""",events)
    page.reload()
    expect(pre).to_contain_text('TEST-priority')
    expect(pre.locator('time[datetime="2027-01-16"]')).to_be_visible()
    expect(qual).to_contain_text('3 / 4')
    expect(qual).to_contain_text('TEST-one')
    expect(qual).to_contain_text('TEST-two')
    expect(card).not_to_contain_text('TEST-after')
    expect(card).not_to_contain_text('TEST-before')
    expect(qual).not_to_contain_text('TEST-priority')
    expect(qual.locator('li').first).to_contain_text('400 km')
    expect(qual.locator('[data-season-kind="pbp"]')).to_have_count(1)
    page.evaluate("delete state.records['own:priority'];save();renderOther()")
    expect(pre).to_contain_text('TEST-first')
    expect(pre.locator('time[datetime="2027-01-30"]')).to_be_visible()
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.evaluate("official.push({id:'future-pbp',t:'PBP',c:'FR',date:'2031-08-20',major:'pbp'});renderOther()")
    picker = card.locator('#season-pbp-year')
    expect(picker.locator('option')).to_have_text(['2027','2031'])
    picker.select_option('2031')
    expect(card).to_contain_text('Čekaju se službeni uvjeti')
    expect(card.locator('#pbp-qual')).to_have_count(0)
    picker.select_option('2027')
    expect(qual).to_contain_text('3 / 4')
    context.close()


def check_archive_retry(browser, url):
    # Fail one script deterministically. Browser offline emulation may not stop a worker's own requests.
    context = browser.new_context(service_workers='block', locale='hr-HR')
    install_feeds(context)
    page = context.new_page()
    failed = []
    def unavailable(route):
        failed.append(route.request.url)
        route.abort('internetdisconnected')
    page.route('**/rc-abroad.js', unavailable)
    page.goto(url)
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    navigate(page,'statistics')
    expect(page.locator('#archive-retry')).to_be_visible()
    assert failed and not page.evaluate('archivesReady')
    page.unroute('**/rc-abroad.js', unavailable)
    page.locator('#archive-retry').click()
    page.wait_for_function('archivesReady')
    expect(page.locator('#archive-retry')).to_have_count(0)
    expect(page.locator('[data-hr-scope]')).to_have_count(4)
    assert page.evaluate('RC_ABROAD.length>0 && RC_ARCHIVE.length>0')
    context.close()


def check_offline_build(browser, url):
    context = browser.new_context()
    install_feeds(context)
    page = context.new_page()
    page.goto(url)
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    expected = page.evaluate('BRM_RELEASE')
    deferred=['rc-archive.js','rc-abroad.js','regional-archive.js','bih-archive-data.js',
              'sr-template.js','rc12-template.js','BRM_2027_Korisnicke_upute.pdf']
    assert page.evaluate('''async paths=>{
        const cached=(await Promise.all((await caches.keys()).map(async k=>(await caches.open(k)).keys()))).flat();
        const startup=performance.getEntriesByType('resource').map(e=>e.name).concat(cached.map(r=>r.url));
        return paths.every(path=>!startup.some(u=>new URL(u).pathname.endsWith('/'+path)));
    }''',deferred)
    navigate(page,'settings')
    expect(page.locator('#headerGuide')).to_have_count(0)
    page.locator('#help-guide summary').click()
    expect(page.locator('#brm-install')).to_be_visible()
    page.locator('#settings-contact').click()
    expect(page.locator('#contact-dialog')).to_be_visible()
    page.keyboard.press('Escape')
    assert page.locator('#settings-guide').evaluate('async a=>(await fetch(a.href)).ok')
    navigate(page,'statistics')
    page.wait_for_function('archivesReady')
    assert page.evaluate('''async paths=>{
        const cached=(await Promise.all((await caches.keys()).map(async k=>(await caches.open(k)).keys()))).flat();
        return paths.every(path=>cached.some(r=>new URL(r.url).pathname.endsWith('/'+path)));
    }''',deferred[:4]+[deferred[-1]])
    navigate(page,'calendar')
    context.set_offline(True)
    page.reload()
    navigate(page,'settings')
    expect(page.locator('#release-version')).to_have_text(expected['version'])
    assert page.evaluate('BRM_RELEASE.build') == expected['build']
    expect(page.locator('#release-build')).to_have_count(0)
    worldwide = page.get_by_role('group', name='Međunarodni kalendari')
    expect(page.locator('#footer-international-label svg')).to_be_visible()
    expect(worldwide.get_by_role('link')).to_have_text(['ACP', 'LRM'])
    expect(worldwide.get_by_role('link', name='LRM · Les Randonneurs Mondiaux')).to_have_attribute(
        'href', 'https://www.randonneursmondiaux.org/')
    organisers = page.get_by_role('group', name='Nacionalni organizatori')
    links = organisers.get_by_role('link')
    expect(links).to_have_text(['HR', 'SLO', 'BiH', 'SRB', 'MKD'])
    expect(organisers.get_by_role('link', name='BiH · Randonneurs Srpska / BiH')).to_have_attribute(
        'href', 'https://www.randonneurs-srpska-bih.com/')
    page.wait_for_function("""() => {
        const flags = [...document.querySelectorAll('#footer-organisers img')];
        return flags.length === 5 && flags.every(img => img.src.endsWith('.svg') && img.complete && img.naturalWidth);
    }""")
    viewport = page.viewport_size
    for width in (320, 390, 1050):
        page.set_viewport_size({**viewport, 'width': width})
        assert links.evaluate_all('''items => items.every(link => {
            const r = link.getBoundingClientRect();
            const img = link.querySelector('img');
            const css = getComputedStyle(img);
            return r.x >= 0 && r.right <= innerWidth && r.height >= 44 &&
                img.width === img.height && img.width === 30 && css.borderRadius === '50%' &&
                css.objectFit === 'contain';
        })'''), width
    page.set_viewport_size(viewport)
    expect(page.locator('#restore-prefs')).to_be_hidden()
    page.get_by_text('Prijenos osobnog plana i postavki',exact=True).click()
    expect(page.locator('#restore-prefs')).to_be_visible()
    page.locator('#help-guide summary').click()
    guide = page.get_by_role('link', name='Korisničke upute (PDF)', exact=True)
    expect(guide).to_be_visible()
    expect(page.locator('.header-tools > #langHR:first-child')).to_have_count(1)
    expect(guide).to_have_attribute('href', 'BRM_2027_Korisnicke_upute.pdf')
    pdf = guide.evaluate("""async link => {
        const response = await fetch(link.href);
        if (!response.ok) throw Error('Could not open the offline guide');
        return new TextDecoder('latin1').decode(await response.arrayBuffer());
    }""")
    assert pdf.startswith('%PDF-')
    for section in ('titule', 'rekordi', 'napredak', 'medalje', 'obrasci'):
        assert '?priznanja=' + section in pdf, ('Missing guide link', section)
    for query, scope in [('vozac&godina=sve', 'combined'), ('osobna', 'personal'), ('inozemstvo', 'abroad')]:
        assert '?statistika=' + query in pdf, ('Missing guide link', query)
        page.goto(url + '?statistika=' + query)
        group = 'personal' if scope == 'personal' else 'countries'
        expect(page.locator(f'[data-hr-scope="{group}"]')).to_have_attribute('aria-pressed', 'true')
        if group == 'countries':
            expect(page.locator('#stats-hr-view')).to_have_value(scope)
    navigate(page,'statistics')
    expect(page.locator('[data-hr-scope="titles"]')).to_have_count(0)
    navigate(page,'awards')
    expect(page.locator('#nav [data-tab="awards"]')).to_have_text('Priznanja i rekordi')
    expect(page.locator('[data-awards-view]')).to_have_text(['Titule','Rekordi','Moj napredak','Medalje','Obrasci'])
    page.locator('[data-awards-view="medals"]').click()
    expect(page.locator('.medals > section > h3')).to_have_text([
        'Medalje po udaljenosti','Medalje za titule i priznanja','Medalje za PBP i LRM'])
    expect(page.locator('.medal-distances figcaption')).to_have_text(
        ['BRM 200 km','BRM 300 km','BRM 400 km','BRM 600 km','BRM 1.000 km'])
    for distance in (200,300,400,600,1000):
        page.locator(f'[data-medal-photo="brm-{distance}"]').click()
        dialog = page.locator('.medal-dialog[open]')
        image = dialog.locator('img')
        assert image.evaluate('img=>img.decode().then(()=>img.naturalWidth>=400)')
        expect(dialog).to_contain_text('Za homologirani završetak')
        page.keyboard.press('Escape')
    for file, name in [('pbp','Paris–Brest–Paris'),('lrm','Les Randonneurs Mondiaux')]:
        page.locator(f'[data-medal-photo="{file}"]').click()
        dialog = page.locator('.medal-dialog[open]')
        expect(dialog.locator('h2')).to_contain_text(name)
        assert dialog.locator('img').evaluate('img=>img.decode().then(()=>img.naturalWidth>0)')
        expect(dialog.get_by_role('link')).to_have_attribute('href','https://audax.ie/learn/audax/medals')
        page.keyboard.press('Escape')
    page.goto(url+'?priznanja=medalje')
    expect(page.locator('[data-awards-view="medals"]')).to_have_attribute('aria-pressed','true')
    page.goto(url+'?priznanja=permanent-medalje')
    expect(page.locator('[data-awards-view="medals"]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('[data-awards-view="permanent"], [data-medal-photo^="permanent-prijedlog"]')).to_have_count(0)
    assert '?priznanja=permanent-medalje' not in pdf
    page.locator('.medal-description a[href$="#r10000"]').click()
    expect(page.locator('#r10000')).to_be_in_viewport()
    page.locator('#r10000 [data-medal-photo]').click()
    expect(page.locator('.medal-dialog[open] h2')).to_have_text('Randonneur 10000')
    page.locator('.medal-dialog button').click()
    page.locator('[data-awards-view="titles"]').click()
    year = page.locator('#records-year')
    rows = page.locator('.rc-records tbody tr')
    for title in ['sr','rc12','r5000','r10000']:
        page.locator('#records-title').select_option(title)
        expect(year).to_have_value('')
        all_years = set(rows.locator('td:nth-child(2)').all_text_contents())
        assert len(all_years) > 1, title
        selected = max(all_years)
        year.select_option(selected)
        assert set(rows.locator('td:nth-child(2)').all_text_contents()) == {selected}
    page.locator('[data-awards-view="records"]').click()
    for board in ['kmMen','kmWomen']:
        page.locator('#records-board').select_option(board)
        expect(year).to_have_value('')
        assert len(set(rows.locator('td:first-child').all_text_contents())) > 1
        year.select_option('2025')
        assert set(rows.locator('td:first-child').all_text_contents()) == {'2025'}
    expect(rows.first).to_contain_text('4.021')
    page.locator('#records-board').select_option('eventAttendance')
    expect(year).to_have_count(0)
    expect(rows).to_have_count(19)
    expect(rows.first).to_contain_text('Velika Gorica')
    expect(rows.first.locator('td').nth(1)).to_have_text('262')
    expect(rows.filter(has_text='Sv. Nedjelja').locator('td:nth-child(2)')).to_have_text(['18','18'])
    page.locator('#records-board').select_option('participationFrequency')
    expect(rows).to_have_count(14)
    expect(page.locator('.rc-records')).to_contain_text('1.736')
    expect(page.locator('.rc-records')).to_contain_text('1.014')
    expect(rows.nth(1).locator('td')).to_have_text(['300 km','371','186'])
    expect(rows.last.locator('td')).to_have_text(['PSR (Permanent Super Randonneur)','29','6'])
    page.locator('#records-board').select_option('finishMen')
    expect(page.locator('.rc-records tbody tr')).to_have_count(10)
    expect(page.locator('.rc-records tbody tr').first).to_contain_text('190')
    page.locator('[data-awards-view="progress"]').click()
    expect(page.locator('[data-awards-view="progress"]')).to_have_attribute('aria-pressed','true')
    # An existing RC12 draft keeps its start until the rider chooses a new period.
    draft_key = 'brm2027.rc12.form.v1'
    page.evaluate('(key) => localStorage.setItem(key, JSON.stringify({start:"2024-06",rows:{}}))', draft_key)
    page.goto(url+'?priznanja=napredak')
    page.locator('[data-rc12-open]').click()
    expect(page.locator('#rc12StartMonth')).to_have_value('06')
    expect(page.locator('#rc12StartYear')).to_have_value('2024')
    page.locator('#rc12_close').click()
    page.locator('#rcStartYear').select_option('2025')
    page.locator('#rcStartMonth').select_option('11')
    page.reload()
    expect(page.locator('#rcStartMonth')).to_have_value('11')
    expect(page.locator('#rcStartYear')).to_have_value('2025')
    tiles = page.locator('.monthgrid .monthtile')
    expect(tiles).to_have_count(12)
    expect(tiles.first).to_contain_text('stu 25')
    expect(tiles.last).to_contain_text('lis 26')
    page.locator('[data-rc12-open]').click()
    legends = page.locator('.rc12-month:has(details[id^="rc12_edit_"]) > legend')
    expect(legends).to_have_count(12)
    expect(legends.first).to_contain_text('studeni 2025')
    expect(legends.last).to_contain_text('listopad 2026')
    page.locator('#rc12StartMonth').select_option('12')
    page.locator('#rc12StartYear').select_option('2024')
    expect(legends.first).to_contain_text('prosinac 2024')
    expect(legends.last).to_contain_text('studeni 2025')
    page.locator('#rc12_save').click()
    page.locator('#rc12_close').click()
    page.reload()
    page.locator('[data-rc12-open]').click()
    expect(page.locator('#rc12StartMonth')).to_have_value('12')
    expect(page.locator('#rc12StartYear')).to_have_value('2024')
    page.locator('#rc12_close').click()
    page.locator('#season-source').select_option('published')
    page.locator('#personal-rider-search').fill('Igor Filla')
    page.get_by_role('button',name='Igor Filla',exact=True).click()
    page.locator('#srYear').select_option('2025')
    request = page.locator('#sr-progress-request')
    request.click()
    chooser=page.locator('.regional-forms')
    expect(chooser.locator('[name=awardYear]')).to_have_value('2025')
    chooser.locator('[name=useApplicant]').check()
    chooser.locator('[type=submit]').click()
    dialog = page.get_by_role('dialog',name='Zahtjev za medalju Super Randonneur · 2025')
    expect(dialog.locator('[name=first]')).to_have_value('Igor')
    expect(dialog.locator('[name=last]')).to_have_value('Filla')
    check_award_actions(page,dialog)
    numbers = ['994744','349126','224737','175170']
    for i, number in enumerate(numbers):
        rides = dialog.locator(f'[name=ride{i}]')
        for option in rides.locator('option').all():
            rides.select_option(value=option.get_attribute('value'))
            if dialog.locator(f'[name=cert{i}]').input_value()==number:
                break
        expect(dialog.locator(f'[name=cert{i}]')).to_have_value(number)
    with page.expect_download() as downloaded:
        dialog.get_by_role('link',name='Preuzmi obrazac').click()
    assert downloaded.value.suggested_filename == 'Super-Randonneur-2025-Igor-Filla.docx'
    with ZipFile(downloaded.value.path()) as document:
        xml = document.read('word/document.xml').decode()
        assert all(text in xml for text in ['IGOR','FILLA',*numbers])
    dialog.get_by_role('button',name='Zatvori').click()
    page.get_by_role('button',name='Moj napredak',exact=True).click()
    page.locator('#srYear').select_option('2000')
    expect(request).to_have_count(0)
    page.locator('#srYear').select_option('2025')
    expect(request).to_be_visible()
    for target, start_id in [(5000,'r5Start'),(10000,'r10Start')]:
        card = page.locator(f'[data-long-award="{target}"]')
        page.locator('#'+start_id).fill('2025-01-01')
        expect(card).to_contain_text('Igor Filla')
        card.get_by_text('Uračunate vožnje',exact=False).first.click()
        expect(card.locator('tbody').first).to_contain_text('Homologirano')
        assert not card.locator('[data-award-km]').inner_text().startswith('0 /')
        card.get_by_role('button',name='Ispuni zahtjev za medalju').click()
        medal = page.get_by_role('dialog',name=f'Zahtjev za medalju · Randonneur {target}')
        expect(medal.locator('[name=first]')).to_have_value('Igor')
        expect(medal.locator('[name=last]')).to_have_value('Filla')
        expect(medal.locator('[data-send]')).to_be_disabled()
        medal.locator('[data-close]').click()
    card_5000 = page.locator('[data-long-award="5000"]')
    page.locator('#r5Start').fill('1990-01-01')
    expect(card_5000.locator('[data-award-km]')).to_have_text('0 / 5.000 km')
    expect(page.locator('#r10Start')).to_have_value('2025-01-01')
    page.locator('#suggestR5').click()
    assert not card_5000.locator('[data-award-km]').inner_text().startswith('0 /')
    page.locator('#personal-change').click()
    page.locator('#personal-rider-search').fill('Darko Geld')
    page.get_by_role('button',name='Darko Geld',exact=True).click()
    page.locator('#r5Start').fill('2023-08-20')
    expect(card_5000).to_contain_text('Darko Geld')
    expect(card_5000).not_to_contain_text('349126')
    pbp = card_5000.locator('tr').filter(has_text='Paris–Brest–Paris')
    expect(pbp).to_contain_text('1.200')
    expect(pbp).to_contain_text('Potvrđen završetak')
    page.reload()
    expect(page.locator('#r5Start')).to_have_value('2023-08-20')
    page.locator('#season-source').select_option('log')
    expect(card_5000.locator('[data-award-km]')).to_have_text('0 / 5.000 km')
    page.locator('#season-source').select_option('published')
    expect(page.locator('#r5Start')).to_have_value('2023-08-20')
    page.locator('#personal-clear').click()
    expect(request).to_have_count(0)
    expect(card_5000).to_have_count(0)
    check_long_award_evidence(page)
    page.goto(url+'?statistika=titule&poredak=kmWomen&godina=2014')
    expect(page.locator('[data-awards-view="records"]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#records-board')).to_have_value('kmWomen')
    expect(page.locator('.rc-records tbody tr')).to_have_count(2)
    page.goto(url+'?priznanja=rc12&pregled=ispunjeni&godina=2026')
    page.wait_for_function('hrStats.feed && !hrStats.loading')
    expect(page.get_by_role('combobox',name='Godina završetka')).to_have_value('2026')
    ditrih=page.locator('[data-rc12-qualified="Vjekoslav Ditrih"]')
    expect(ditrih.locator('summary')).to_contain_text('studeni 2025. – listopad 2026. · 12/12')
    ditrih.locator('summary').click()
    expect(ditrih.locator('tbody tr')).to_have_count(12)
    expect(ditrih.get_by_role('button',name='Popuni obrazac RC12')).to_be_visible()
    page.goto(url+'?priznanja=rc12&godina=2025')
    expect(page.locator('#records-title')).to_have_value('rc12')
    expect(page.locator('#records-year')).to_have_value('2025')
    expect(page.locator('#series-search')).to_be_visible()
    expect(page.locator('#series-start')).to_have_value('')
    expect(page.locator('#series-list')).to_contain_text('Odaberi početni mjesec')
    expect(page.locator('[data-series-rider]')).to_have_count(0)
    expect(page.locator('.rc-records table:visible')).to_have_count(0)
    page.get_by_role('button',name='Službeni dobitnici').click()
    expect(page.locator('.rc-records tbody tr')).to_have_count(2)
    expect(page.locator('#series-search')).to_have_count(0)
    zlatko=page.locator('.rc-records tbody tr').filter(has_text='Zlatko Adžijević')
    expect(zlatko.locator('.rc12-award-period')).to_contain_text('rujan 2024. – kolovoz 2025.')
    expect(zlatko.locator('select')).to_have_count(0)
    correction=zlatko.get_by_role('link',name='Pošalji ispravak · Zlatko Adžijević · 2025')
    mail=urlsplit(correction.get_attribute('href'))
    assert mail.scheme=='mailto' and mail.path=='randonneur.kalendar@gmail.com'
    body=parse_qs(mail.query)['body'][0]
    assert 'Zlatko Adžijević' in body and 'rujan 2024. – kolovoz 2025.' in body
    assert 'Ispravno razdoblje' in body
    page.locator('#records-year').select_option('')
    expect(page.locator('.rc12-award-period')).to_have_count(7)
    periods=page.locator('.rc12-award-period > span').all_text_contents()
    assert periods.count('siječanj 2024. – prosinac 2024.')==5
    assert 'veljača 2024. – siječanj 2025.' in periods
    page.evaluate("""() => {
        state.prefs.rc12AwardStarts = {'2025|zlatko adžijević|1':'2024-01'};
        renderAwardsSection();
    }""")
    expect(zlatko.locator('.rc12-award-period')).to_contain_text('rujan 2024. – kolovoz 2025.')
    assert page.evaluate("""() => [...rc12AwardHistory('Zlatko Adžijević').used]""")==[
        *(f'2024-{m:02}' for m in range(9,13)), *(f'2025-{m:02}' for m in range(1,9))]
    page.locator('#records-year').select_option('2025')
    # Use a fictitious award and monthly finishes in this browser context only.
    page.evaluate("""() => {
        rcPublishedTitles.rc12.push(['2025','Test RC12']);
        const rides = Array.from({length:24}, (_,i) => ({
            kind:'brm', date:seriesMonth('2024-12',i)+'-01', title:'Test',
            riders:[{name:'Test RC12',km:200,hom:'TEST'+i},
                    {name:'Dvije RC12 serije',km:200,hom:'DOUBLE'+i},
                    ...(i>=1 && i<=13 ? [{name:'RC12 s alternativom',km:200,hom:'ALT'+i}] : [])]
        }));
        hrPublicEvents=()=>rides;
        rcAbroadAwardEvents=()=>[];
        personalView.index=null;
        publishedIndex=null;
        renderAwardsSection();
    }""")
    check_period=page.get_by_role('button',name='Provjeri razdoblje')
    check_period.click()
    page.locator('#series-start').select_option('01')
    rider=page.locator('[data-series-rider="Test RC12"]')
    expect(rider.locator('summary')).to_contain_text('12/12')
    expect(rider.locator('summary')).to_contain_text('Potrebna provjera')
    page.get_by_role('button',name='Službeni dobitnici').click()
    unrecorded=page.locator('.rc-records tbody tr').filter(has_text='Test RC12')
    expect(unrecorded).to_contain_text('Potrebna provjera')
    expect(unrecorded.get_by_role('link',name='Pošalji ispravak · Test RC12 · 2025')).to_be_visible()
    page.evaluate("""() => {
        rcPublishedTitles.rc12.at(-1)[2]='2024-12';
        renderAwardsSection();
    }""")
    check_period.click()
    page.locator('#series-start').select_option('01')
    expect(rider.locator('summary')).to_contain_text('1/12')
    expect(rider.locator('summary')).to_contain_text('Preklapanje')
    rider.locator('summary').click()
    expect(rider.locator('tr').filter(has_text='Mjesec iskorišten')).to_have_count(11)
    expect(rider).to_contain_text('Računa se · BRM/LRM')
    expect(rider).not_to_contain_text('TEST1')
    rider.locator('[data-series-form]').click()
    expect(page.locator('#rc12_2025-12_hom')).to_have_value('TEST12')
    expect(page.locator('#rc12StartMonth')).to_have_value('01')
    expect(page.locator('#rc12StartYear')).to_have_value('2025')
    expect(page.locator('#rc12_msg_2025-01')).to_contain_text('Mjesec iskorišten')
    expect(page.locator('#rc12_send')).to_be_disabled()
    page.locator('#rc12_close').click()
    page.locator('#series-start').select_option('12')
    expect(rider.locator('summary')).to_contain_text('12/12')
    expect(rider.locator('summary')).not_to_contain_text('Preklapanje')
    expect(rider.locator('summary')).not_to_contain_text('Potrebna provjera')
    page.get_by_role('button',name='Tko je ispunio uvjete?').click()
    page.locator('#records-year').select_option('')
    page.locator('#rc12-overview-search').fill('Dvije RC12 serije')
    both=page.locator('[data-rc12-qualified="Dvije RC12 serije"]')
    expect(both).to_have_count(2)
    assert set(both.locator('summary').all_text_contents()) == {
        'Dvije RC12 serije · prosinac 2024. – studeni 2025. · 12/12',
        'Dvije RC12 serije · prosinac 2025. – studeni 2026. · 12/12',
    }
    page.locator('#records-year').select_option('2026')
    expect(both).to_have_count(1)
    page.locator('#rc12-overview-search').fill('RC12 s alternativom')
    alternative=page.locator('[data-rc12-qualified="RC12 s alternativom"]')
    expect(alternative.locator('summary')).to_contain_text('Alternativno razdoblje')
    page.locator('#rc12-overview-search').fill('Test RC12')
    new_series=page.locator('[data-rc12-qualified="Test RC12"]')
    expect(new_series).to_have_count(1)
    expect(new_series.locator('summary')).to_contain_text('prosinac 2025. – studeni 2026. · 12/12')
    check_period.click()
    page.locator('#records-year').select_option('2024')
    expect(page.locator('[data-series-rider]')).to_have_count(0)
    navigate(page,'calendar')
    page.locator('#homeFilters > summary').click()
    page.locator('#seasonYear').select_option('2027')
    expect(page.locator('#season-dates')).to_contain_text('1. studenoga 2026. do 31. listopada 2027.')
    page.locator('#seasonYear').select_option('2026')
    expect(page.locator('#season-dates')).to_contain_text('1. studenoga 2025. do 31. listopada 2026.')
    context.close()


def check_rc12_period(browser,url):
    context=browser.new_context(viewport={'width':390,'height':844},service_workers='block',timezone_id='Europe/Zagreb')
    install_feeds(context)
    page=context.new_page()
    page.clock.set_fixed_time(datetime.fromisoformat('2026-12-12T11:00:00+01:00'))
    page.goto(url+'?priznanja=napredak#rc12',wait_until='networkidle')
    def suggest(start,n,as_of='2026-12-12',missing=None,used=(),status='brm'):
        return page.evaluate("""({start,n,as_of,missing,used,status})=>{
          const months=new Map(Array.from({length:n},(_,i)=>[seriesMonth(start,i),{status}]));
          months.delete(missing);
          return rc12SuggestedPeriod(months,{used:new Set(used),unknown:[]},as_of);
        }""",dict(start=start,n=n,as_of=as_of,missing=missing,used=used,status=status))
    assert suggest('2026-01',11)==dict(start='2026-01',kind='active')
    assert suggest('2026-01',12)==dict(start='2026-01',kind='complete')
    assert suggest('2025-12',12)==dict(start='2025-12',kind='complete')
    assert suggest('2025-12',13)==dict(start='2025-12',kind='complete')
    assert suggest('2025-02',12)==dict(start='2025-02',kind='complete')
    assert suggest('2025-01',12)==dict(start='2026-01',kind='year')
    assert suggest('2025-01',24)==dict(start='2026-01',kind='complete')
    assert suggest('2026-01',11,missing='2026-07')==dict(start='2026-08',kind='active')
    assert suggest('2026-01',11,used=['2026-04'])==dict(start='2026-05',kind='active')
    assert suggest('2026-03',10,'2027-01-03')==dict(start='2026-03',kind='active')
    assert suggest('2026-01',12,'2027-01-03')==dict(start='2027-01',kind='year')
    assert suggest('2026-01',12,status='number')==dict(start='2026-01',kind='review')
    assert suggest('2026-01',0)==dict(start='2026-01',kind='year')
    page.evaluate("""() => {
      for(let i=0;i<12;i++){
        const id='own:period-'+i, date=seriesMonth('2025-10',i)+'-01';
        state.extra.push({id,date,c:'HR',type:'brm',t:'Primjer',k:200,p:''});
        state.records[id]={status:'done',hom:'RC-PERIOD-'+i};
      }
      state.prefs.rcStart='2026-11';
      save(); renderAwardsSection();
    }""")
    expect(page.locator('#rcStartYear')).to_have_value('2025')
    expect(page.locator('#rcStartMonth')).to_have_value('10')
    expect(page.locator('#rc12 > p b')).to_have_text('12 / 12')
    page.locator('[data-rc12-open]').click()
    expect(page.locator('#rc12_progress')).to_contain_text('12 / 12')
    expect(page.locator('#rc12_dialog .rc12-range')).to_contain_text('Dovršeni niz')
    page.locator('#rc12StartMonth').select_option('06')
    page.locator('#rc12_suggest').click()
    expect(page.locator('#rc12StartMonth')).to_have_value('10')
    page.locator('#rc12_close').click()
    page.locator('#rcStartMonth').select_option('03')
    page.locator('#rc12Auto').click()
    expect(page.locator('#rcStartMonth')).to_have_value('10')
    page.locator('#rcStartMonth').select_option('04')
    page.evaluate("""() => {
      state.prefs.seasonSource='published';state.prefs.statisticsRider='Ivan Galović';save();renderAwardsSection();
    }""")
    expect(page.locator('#rcStartMonth')).to_have_value('01')
    expect(page.locator('#rcStartYear')).to_have_value('2026')
    expect(page.locator('#rc12 > p b')).to_have_text('11 / 12')
    page.goto(url+'?priznanja=obrasci&titula=rc12',wait_until='networkidle')
    chooser=page.locator('.regional-forms')
    for source,start,year,count in [('log','10','2025',12),('published','01','2026',11)]:
        chooser.locator('[name=rc12Source]').select_option(source)
        chooser.locator('[type=submit]').click()
        expect(page.locator('#rc12StartMonth')).to_have_value(start)
        expect(page.locator('#rc12StartYear')).to_have_value(year)
        expect(page.locator('#rc12_progress')).to_contain_text(str(count)+' / 12')
        assert page.locator('#rc12_dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
        if source=='published':
            expect(page.locator('#rc12_2026-12_date')).to_have_value('')
            expect(page.locator('#rc12_dialog .rc12-range')).to_contain_text('siječanj 2026. – prosinac 2026.')
        page.locator('#rc12_close').click()
    context.close()


def check_rc12_evidence(browser, url):
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,
                                has_touch=True,service_workers='block')
    install_feeds(context)
    page=context.new_page()
    page.clock.set_fixed_time(datetime(2026,12,9,12))
    page.goto(url+'?priznanja=napredak#rc12')
    page.evaluate("""() => {
        const name = 'Probni vozač RC12';
        const sheet=(date, town, homologated) => ({
            date,town,homologated,km:200,country:'RS',riders:[[name,'9:25']]
        });
        regionalArchive.events.RS.push(
            sheet('2025-02-23','Objavljena homologacija bez broja',true),
            sheet('2025-03-30','Evidentiran završetak',false)
        );
        const ride=(date,kind,title,details={}) => ({
            date,kind,title,name,km:200,year:2025,country:'SI',...details
        });
        RC_ABROAD.push(
            ride('2025-02-09','brm','Odgođeni BRM',{originalDate:'2025-01-30',hom:'RC12-TEST-1'}),
            ride('2025-04-04','perm','Permanent za provjeru',{hom:'RC12-TEST-2'}),
            ride('2025-05-04','perm','Potvrđeni permanent',{hom:'RC12-TEST-3',rcConfirmed:true})
        );
        rcPublishedTitles.rc12.push(['2024', name, '2024-01']);
        state.prefs.statisticsRider=name;
        state.prefs.seasonSource='published';
        state.prefs.rcStart='2024-12';
        state.prefs.rcStartContext=rc12ProgressContext();
        personalView.index=null;
        publishedIndex=null;
        renderAwardsSection();
    }""")
    expect(page.locator('#rc12 > p b')).to_have_text('2 / 12')
    statuses={
        '2024-12':('used','Mjesec iskorišten za ranije priznanje'),
        '2025-01':('brm','Računa se · BRM/LRM'),
        '2025-02':('number','Homologacija potvrđena · potreban broj'),
        '2025-03':('pending','Čeka potvrdu homologacije'),
        '2025-04':('permanent','Permanent čeka potvrdu RC-a'),
        '2025-05':('perm','Računa se · permanent'),
        '2025-06':('missing','Nedostaje završetak'),
    }
    for month,(status,label) in statuses.items():
        tile=page.locator(f'[data-rc12-month="{month}"]')
        expect(tile).to_have_attribute('data-rc12-status',status)
        expect(tile).to_contain_text(label)
    expect(page.locator('[data-rc12-month="2025-02"]')).to_contain_text('Objavljena homologacija bez broja')
    page.locator('[data-rc12-published]').click()
    dialog=page.locator('#rc12_dialog')
    check_award_actions(page,dialog)
    assert dialog.inner_text().count('info@randonneurscroatie.hr') == 1
    expect(page.locator('#rc12_progress')).to_contain_text('2 / 12')
    for month,(_,label) in statuses.items():
        expect(page.locator(f'#rc12_msg_{month}')).to_have_text(label)
    expect(page.locator('#rc12_2025-01_date')).to_have_value('2025-02-09')
    expect(page.locator('#rc12_2025-02_hom')).to_have_value('')
    expect(page.locator('#rc12_send')).to_be_disabled()
    with page.expect_download() as downloaded:
        page.locator('#rc12_docx').click()
    assert downloaded.value.suggested_filename == 'RC12-Nacrt-2024-12.docx'
    page.locator('#rc12_edit_2025-02 summary').click()
    page.locator('#rc12_2025-02_hom').fill('RC12-TEST-4')
    expect(page.locator('#rc12_msg_2025-02')).to_have_text('Računa se · BRM/LRM')
    expect(page.locator('#rc12_progress')).to_contain_text('3 / 12')
    page.locator('#rc12_close').click()
    expect(page.locator('#rc12 > p b')).to_have_text('2 / 12')
    context.close()


def check_release_update(browser):
    assets=(DOCS/'release-assets.js').read_text(encoding='utf-8')
    manifest=json.loads(assets.split(' = ',1)[1].strip().removesuffix(';'))
    release=(DOCS/'release.js').read_text(encoding='utf-8')
    records=(DOCS/'title-records-data.js').read_bytes()
    key="'2025|zlatko adžijević|1': '2024-09'".encode()
    assert key in records
    old_records=records.replace(key,key.replace(b'2024-09',b'2024-08'))
    old_version='v4.13.34'
    old_build='2026.12.09.21'
    old_release=re.sub(r"version: '[^']+'",f"version: '{old_version}'",release).replace(manifest['build'],old_build).encode()
    old_manifest=dict(manifest,build=old_build,integrity=dict(manifest['integrity']))
    for path,data in [('release.js',old_release),('title-records-data.js',old_records)]:
        old_manifest['integrity'][path]='sha256-'+base64.b64encode(hashlib.sha256(data).digest()).decode()
    old_assets=('const BRM_RELEASE_ASSETS = '+json.dumps(old_manifest)+';').encode()
    state={'release':'old'}

    class UpgradeHandler(Handler):
        def do_GET(self):
            name=urlparse(self.path).path
            data=None
            phase=state['release']
            if phase=='old':
                data={'/release.js':old_release,'/release-assets.js':old_assets,'/title-records-data.js':old_records}.get(name)
            elif phase=='mixed' and name=='/title-records-data.js':
                data=old_records
            if data is None:
                return super().do_GET()
            self.send_response(200)
            self.send_header('Content-Type','application/javascript')
            self.send_header('Cache-Control','no-store')
            self.end_headers()
            self.wfile.write(data)

    with ThreadingHTTPServer(('127.0.0.1',0),partial(UpgradeHandler,directory=str(DOCS))) as site:
        Thread(target=site.serve_forever,daemon=True).start()
        try:
            url=f'http://127.0.0.1:{site.server_port}/?priznanja=titule&titula=rc12'
            context=browser.new_context(viewport={'width':390,'height':844})
            install_feeds(context)
            page=context.new_page()
            page.goto(url)
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            old_page=context.new_page()
            old_page.goto(url)
            row=page.locator('.rc-records tr').filter(has_text='Zlatko Adžijević')
            expect(row).to_contain_text('kolovoz 2024. – srpanj 2025.')
            assert page.evaluate('BRM_RELEASE.version')==old_version

            def update(expected):
                return page.evaluate("""async expected => {
                    const reg = await navigator.serviceWorker.getRegistration();
                    const attempt = new Promise((resolve,reject) => {
                        const deadline = setTimeout(()=>reject(new Error('Update did not settle')),20000);
                        reg.addEventListener('updatefound',()=>{
                            const worker=reg.installing;
                            const check=()=>{
                                if (worker.state===expected || ['installed','redundant'].includes(worker.state)) {
                                    clearTimeout(deadline);
                                    resolve(worker.state);
                                }
                            };
                            worker.addEventListener('statechange',check);
                            check();
                        },{once:true});
                    });
                    await reg.update();
                    return attempt;
                }""",expected)

            state['release']='mixed'
            assert update('redundant')=='redundant'
            expect(page.locator('#brm-update')).to_be_hidden()
            expect(row).to_contain_text('kolovoz 2024. – srpanj 2025.')
            context.set_offline(True)
            page.reload()
            expect(row).to_contain_text('kolovoz 2024. – srpanj 2025.')
            context.set_offline(False)

            state['release']='new'
            assert update('installed')=='installed'
            expect(page.locator('#brm-update')).to_be_visible()
            page.locator('#brm-update').click()
            expect(row).to_contain_text('rujan 2024. – kolovoz 2025.')
            assert page.evaluate('BRM_RELEASE.build')==manifest['build']
            expect(old_page.locator('#brm-update')).to_be_visible()
            expect(old_page.locator('.rc-records tr').filter(has_text='Zlatko Adžijević')).to_contain_text('kolovoz 2024.')
            old_page.locator('#brm-update').click()
            expect(old_page.locator('.rc-records tr').filter(has_text='Zlatko Adžijević')).to_contain_text('rujan 2024.')
            context.set_offline(True)
            page.reload()
            expect(row).to_contain_text('rujan 2024. – kolovoz 2025.')
            context.close()
        finally:
            site.shutdown()


if __name__ == '__main__':
    for check in ('test-follow-rides.mjs','test-certificate-owner.mjs','test-fastest-finishes.mjs'):
        subprocess.run(['node', str(DOCS.parent / 'tests' / check)], check=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(DOCS))) as site:
        Thread(target=site.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw, TemporaryDirectory() as work:
                browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                check_calendar_labels(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                release_check(browser,'http://127.0.0.1:'+str(site.server_port)+'/',work)
                check_archive_retry(browser, 'http://127.0.0.1:'+str(site.server_port)+'/')
                check_offline_build(browser, 'http://127.0.0.1:'+str(site.server_port)+'/')
                check_release_update(browser)
                check_rc12_period(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_rc12_evidence(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_serbia_sync(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_event_results(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_bih_personal_results(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_slovenian_rider_counts(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_pbp_card(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_long_medal_documents(browser,'http://127.0.0.1:'+str(site.server_port)+'/',work)
                check_rider_standings_links(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_applicant_from_statistics(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_regional_forms(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_sr_regional_lookup(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_followed_ride(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_croultra_release(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                check_country_sections(browser,'http://127.0.0.1:'+str(site.server_port)+'/')
                browser.close()
        finally:
            site.shutdown()
    print('Calendar, entry, news, responsive results, backup round-trip and offline build passed.')
