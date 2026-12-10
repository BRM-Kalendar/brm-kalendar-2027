"""Collect public Croatian brevet results from Randonneurs Croatie."""
import argparse
import hashlib
import html
import json
import re
import unicodedata
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode, urlsplit

from playwright.sync_api import Error as PlaywrightError, sync_playwright

HOME = 'https://randonneurscroatie.hr'
CATEGORY = HOME + '/kategorija/homologacije/'
START = '2024-01-01'
LIMIT = 18
HOSTS = {'randonneurscroatie.hr', 'www.randonneurscroatie.hr'}
BONK_2024 = HOME + '/zagreb-200-km-2024-homologacije/'


def clean(value):
    return ' '.join(str(value or '').replace('\ufeff', '').split())


def simple(value):
    text = unicodedata.normalize('NFKD', clean(value).casefold().replace('đ', 'dj'))
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in text if not unicodedata.combining(c))).strip()


def public_post(url):
    u = urlsplit(url)
    return u.scheme == 'https' and u.hostname in HOSTS and bool(re.fullmatch(r'/[^/]+/?', u.path))


def event_kind(title):
    words = simple(title).split()
    return next((v for v in ['brm', 'lrm', 'fleche'] if v in words), None)


def date_value(s):
    value = clean(s).strip('.')
    if re.fullmatch(r'\d{8}', value):
        value = f'{value[:2]}.{value[2:4]}.{value[4:]}'
    for template in ('%Y-%m-%d', '%d.%m.%Y', '%d. %m. %Y', '%d/%m/%Y'):
        try:
            return datetime.strptime(value, template).date().isoformat()
        except ValueError:
            pass
    return ''


def json_get(request, path, **params):
    response = request.get(HOME + '/wp-json/wp/v2/' + path + '?' + urlencode(params), timeout=20000)
    if not response.ok:
        raise ValueError('WordPress HTTP ' + str(response.status))
    return response.json(), response.headers


def rest_index(context):
    cats, _ = json_get(context.request, 'categories', slug='homologacije')
    current, results = 1, {}
    while True:
        rows, headers = json_get(context.request, 'posts', categories=cats[0]['id'], after=START+'T00:00:00',
                                 per_page=100, page=current, orderby='date', _fields='link,title,date,modified')
        for p in rows:
            url, title = p['link'], clean(html.unescape(p['title']['rendered']))
            if public_post(url) and event_kind(title):
                results[url] = dict(title=title, date=p['date'][:10], modified=p['modified'])
        if current >= int(headers.get('x-wp-totalpages', 1)):
            return results
        current += 1


def html_index(page):
    results = {}
    page.goto(CATEGORY, wait_until='domcontentloaded', timeout=40000)
    cards = page.locator('h3 a, article h2 a')
    while True:
        cards.first.wait_for(state='attached', timeout=15000)
        links = cards.evaluate_all('(items) => items.map(a=>[a.href,a.textContent.trim()])')
        older = False
        for url, title in links:
            if not public_post(url) or not event_kind(title):
                continue
            year = re.search(r'\b(20\d{2})\b', title)
            if year and year[1] < START[:4]:
                older = True
                continue
            results[url] = dict(title=title, date='', modified='')
        if older:
            return results
        more = page.get_by_role('link',name=re.compile('UČITAJ JOŠ', re.I)).first
        if not more.count() or not more.is_visible():
            return results
        count = cards.count()
        more.click(timeout=12000)
        cards.nth(count).wait_for(state='attached',timeout=20000)


# Read ordinary HTML tables, Google Sheets frames and the client-side rows
# of public DataTables widgets. Server-paginated data must be complete.
TABLES = """() => Array.from(document.querySelectorAll('table')).map(t => {
  const cellText = c => (c.textContent || '').trim();
  const rows = node => Array.from(node.rows || [], r => Array.from(r.cells, cellText));
  const $ = window.jQuery;
  if ($?.fn?.dataTable?.isDataTable(t)) {
    const api = $(t).DataTable(), info = api.page.info();
    const vals = api.rows({search:'none'}).nodes().toArray().map(r=>Array.from(r.cells,cellText));
    return {rows:[...rows(t.tHead||{}), ...vals], complete:vals.length===info.recordsTotal};
  }
  if (!t.querySelector('td[rowspan], th[rowspan], td[colspan], th[colspan]')) {
    return {rows:rows(t),complete:true};
  }
  // Croatian Flèche results often print the team and its distance only once.
  const expanded = [];
  for (const section of [t.tHead, ...t.tBodies, t.tFoot].filter(Boolean)) {
    const grid = Array.from(section.rows, () => []);
    Array.from(section.rows).forEach((row, i) => {
      let col = 0;
      for (const cell of row.cells) {
        while (grid[i][col] !== undefined) col++;
        const last = cell.rowSpan ? Math.min(i + cell.rowSpan, grid.length) : grid.length;
        for (let at = i; at < last; at++) {
          for (let offset = 0; offset < cell.colSpan; offset++) grid[at][col + offset] = cellText(cell);
        }
        col += cell.colSpan;
      }
    });
    expanded.push(...grid);
  }
  return {rows:expanded, complete:true};
})"""
COLS = {'date': ('datum breveta', 'datum', 'date'), 'place': ('lokacija', 'mjesto', 'location', 'town'),
        'km': ('km', 'distanca', 'distance', 'udaljenost', 'udaljenost km', 'prijavljena trasa km', 'ostvarena udaljenost km', 'distance km'),
        'first': ('ime', 'first name', 'prenom'), 'last': ('prezime', 'last name', 'surname', 'nom'),
        'name': ('ime i prezime', 'name', 'randonneur'), 'time': ('vrijeme voznje', 'vrijeme', 'time', 'elapsed time'),
        'hom': ('homologacija', 'homologacije', 'homologation', 'homologacijski broj', 'broj homologacije', 'homologation number'),
        'team': ('ekipa', 'team'), 'country': ('organising country', 'drzava organizatora')}


def parse_tables(tables, post):
    kind = event_kind(post['title'])
    km_match = re.search(r'\b(\d{3,4})\s*(?:_|km)', post['title'], re.I)
    default_km = int(km_match[1]) if km_match else 0
    groups = {}
    for table in tables:
        records = table['rows']
        for pos, header in enumerate(records[:12]):
            labels = [simple(v) for v in header]
            cols = {key: next((i for i, v in enumerate(labels) if v in aliases), -1) for key, aliases in COLS.items()}
            if cols['hom'] < 0 or (cols['name'] < 0 and min(cols['first'], cols['last']) < 0):
                continue
            if not table['complete']:
                raise ValueError('Result table is paginated or incomplete')
            for row in records[pos+1:]:
                if not any(map(clean, row)) or [simple(v) for v in row] == labels:
                    continue
                def get(key):
                    idx = cols[key]
                    return clean(row[idx]) if 0 <= idx < len(row) else ''
                name = get('name') or clean(get('first')+' '+get('last'))
                hom = get('hom')
                if simple(hom) in ('dns','dnf','dnq','otl','dsq') or any(simple(c) in ('dnf','dns','otl','dnq','dsq') for c in row):
                    continue
                # Google Sheets may append pre-formatted empty rows or a row number.
                if not hom and not name:
                    continue
                if get('country') and simple(get('country')) not in ('hr','hrv','hrvatska','croatia','croatie'):
                    continue
                if not name or not re.fullmatch(r'(?=.*\d)[A-Za-z0-9./_-]{1,45}',hom):
                    raise ValueError('Incomplete homologation row')
                when = date_value(get('date')) if cols['date'] >= 0 else (post['date'] if post['date'] >= '2026-01-01' else '')
                if kind == 'fleche' and cols['date'] < 0:
                    dates = {e['date'] for e in post.get('events', []) if e['kind'] == 'fleche'}
                    when = dates.pop() if len(dates) == 1 else ''
                # The sheet retains 20 January. The organiser confirms the start
                # on 27 January at https://randonneurscroatie.hr/brm/200-km-zagreb-2024/
                if post.get('url', '').rstrip('/') == BONK_2024.rstrip('/') and when == '2024-01-20':
                    when = '2024-01-27'
                # The Bonk 2025 results sheet repeats the preceding year in its date
                # column. The dated event and its 20250125 table filename agree.
                if (post.get('url', '').rstrip('/').endswith('/brm-200-km-zagreb-bonk-2025')
                        and when == '2024-01-25' and post.get('date') == '2025-01-25'):
                    when = post['date']
                if not when or not date_value(when):
                    raise ValueError('Missing event date')
                if when < START:
                    continue
                if when > date.today().isoformat():
                    raise ValueError('Unexpected future event')
                dist = get('km').lower().removesuffix('km').strip()
                km = int(dist) if dist.isdigit() else default_km if not dist else 0
                if not (1 <= km <= 9999):
                    raise ValueError('Missing distance')
                clock = get('time')
                if clock and not re.fullmatch(r'\d{1,3}:[0-5]\d(?::[0-5]\d)?',clock):
                    raise ValueError('Unrecognised ride time')
                place = get('place')
                key = (when, kind, place, km if kind != 'fleche' else 0)
                group = groups.setdefault(key, {})
                rider = {'name':name, 'time':clock, 'hom':hom, 'km':km}
                if kind == 'fleche' and get('team'):
                    rider['team'] = get('team')
                identity = (hom, name) if kind == 'fleche' else hom
                if identity in group and group[identity] != rider:
                    raise ValueError('Conflicting homologation rows')
                group[identity] = rider
            break
    return [dict(date=when, kind=kind, place=place, km=km, riders=list(riders.values()))
            for (when,kind,place,km),riders in groups.items()]


def full_tables(frame):
    tables = frame.evaluate(TABLES)
    for idx, table in enumerate(tables):
        widget = frame.locator('table').nth(idx)
        numbered = widget.locator('tfoot li.footable-page')
        if not numbered.count():
            continue
        data = []
        visited = set()
        page_no = 1
        while True:
            label = f'page {page_no}'
            active = widget.locator(f'tfoot li.active[aria-label="{label}"]')
            if not active.count():
                widget.get_by_role('button', name=label, exact=True).press('Enter', timeout=5000)
                active.wait_for(state='attached', timeout=5000)
            rows = widget.locator('tbody tr').evaluate_all(
                '(rs)=>rs.map(r=>Array.from(r.cells,c=>c.textContent.trim()))')
            signature = tuple(tuple(r) for r in rows)
            if not rows or signature in visited:
                raise ValueError('Repeated or empty result page')
            visited.add(signature)
            data.extend(rows)
            nxt = widget.locator('tfoot li[aria-label="next"]')
            if not nxt.count():
                raise ValueError('Cannot verify last result page')
            if 'disabled' in (nxt.get_attribute('class') or '').split():
                break
            page_no += 1
        head = widget.locator('thead tr').evaluate_all(
            '(rs)=>rs.map(r=>Array.from(r.cells,c=>c.textContent.trim()))')
        tables[idx] = dict(rows=head+data, complete=True)
    return tables


def merge_seed(seed, live):
    posts = {p['url']: p for p in seed['posts']}
    for p in live['posts']:
        old = posts.get(p['url'])
        if not old or not old.get('events') or (p.get('events') and
                (p.get('verifiedAt') or '') >= (old.get('verifiedAt') or '')):
            posts[p['url']] = p
    statuses = dict(seed.get('eventResults', {}))
    for eid, result in live.get('eventResults', {}).items():
        if result['checked'] >= statuses.get(eid, {}).get('checked', ''):
            statuses[eid] = result
    sources = {key: live[key] for key in ('serbia', 'macedoniaFacebook', 'permanents') if key in live}
    return dict(schema=1,checkedAt=live.get('checkedAt'),posts=list(posts.values()),eventResults=statuses,
                **sources)


def remove_republished_rows(posts):
    # Some tables append a second brevet's entire results. Prefer its own dated post.
    def identity(e, r):
        return (e['date'], e['kind'], r['km'], r['hom'], r['name'])
    dated = {identity(e, r) for p in posts for e in p['events']
             if p['date'] == e['date'] for r in e['riders']}
    for p in posts:
        for e in p['events']:
            if e['date'] != p['date']:
                e['riders'] = [r for r in e['riders'] if identity(e,r) not in dated]
        p['events'] = [e for e in p['events'] if e['riders']]


def read_post(page, url, post):
    response = page.goto(url,wait_until='domcontentloaded',timeout=25000)
    if response and not response.ok:
        raise ValueError('Post HTTP ' + str(response.status))
    # This historical widget serves an empty HTML table until its rows load.
    # Read its public, unpaginated dataset before trying the rendered table.
    if url.rstrip('/') == BONK_2024.rstrip('/') and page.locator('table#footable_357957').count():
        params = dict(action='wp_ajax_ninja_tables_public_action', table_id='357957',
                      target_action='get-all-data', default_sorting='old_first')
        try:
            data = page.request.get(HOME + '/wp-admin/admin-ajax.php', params=params, timeout=20000)
            records = data.json() if data.ok and 'json' in data.headers.get('content-type', '') else []
        except (PlaywrightError, ValueError):
            records = []
        if isinstance(records, list) and records:
            keys = ('datumbreveta', 'lokacija', 'km', 'imeiprezime', 'vrijemevonje', 'homologacija')
            header = ['Datum breveta', 'Lokacija', 'km', 'Ime i prezime', 'Vrijeme vožnje', 'Homologacija']
            rows = [[record['value'][key] for key in keys] for record in records]
            groups = parse_tables([dict(rows=[header, *rows], complete=True)], post)
            if groups:
                return groups
    page.locator('iframe[loading="lazy"]').evaluate_all('(els) => els.forEach(e => e.loading="eager")')
    for _ in range(10):
        tables = []
        for frame in page.frames:
            try:
                tables.extend(full_tables(frame))
            except Exception:
                if frame == page.main_frame:
                    raise
        groups = parse_tables(tables, post)
        if groups:
            return groups
        page.wait_for_timeout(800)
    raise ValueError('A complete homologation table is not available yet')


def update_entry(item, events, now):
    # A temporarily shortened table can look valid. Require an identical
    # second reading before accepting a removal.
    old = sum(len(e['riders']) for e in item.get('events',[]))
    new = sum(len(e['riders']) for e in events)
    digest = hashlib.sha256(json.dumps(events,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    if new < old and item.get('candidate') != digest:
        item.update(candidate=digest, pending=True)
        return
    item.pop('candidate',None)
    item.update(events=events, verifiedAt=now, pending=False)


def sync(feed, context, now):
    page = context.new_page()
    try:
        index = rest_index(context)
    except Exception:
        index = html_index(page)
    if not index:
        raise ValueError('Public category could not be verified')
    posts = {p['url']:p for p in feed['posts']}
    # If a category page is temporarily incomplete, also retry past discoveries.
    for url, post in posts.items():
        if public_post(url) and url not in index:
            index[url] = {key: post.get(key,'') for key in ('title','date','modified')}
    due = []
    for url, meta in index.items():
        item = posts.setdefault(url, dict(url=url, events=[]))
        changed = meta['modified'] and meta['modified'] != item.get('modified')
        if not meta['date']:
            meta['date'] = item.get('date','')
        if not meta['modified']:
            meta['modified'] = item.get('modified','')
        item.update(meta)
        if not item.get('verifiedAt') or changed or item.get('pending') or item['verifiedAt'] < (datetime.fromisoformat(now)-timedelta(days=7)).isoformat():
            # Prioritise new/edited articles, then the least recently attempted.
            # Never let one unsupported article block the historical backfill.
            if changed:
                item['pending'] = True
            due.append((not changed, item.get('attemptedAt',''), -int(meta['date'].replace('-','') or '0'),url))
    for *_,url in sorted(due)[:LIMIT]:
        item = posts[url]
        item['attemptedAt'] = now
        try:
            update_entry(item,read_post(page,url,item),now)
        except Exception as err:
            item['pending'] = True
            print('Pending:', url, str(err).splitlines()[0][:170])
    remove_republished_rows(posts.values())
    return {**feed, 'schema':1, 'checkedAt':now, 'posts':sorted(posts.values(),key=lambda p:p['url'])}


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--input', required=True, type=Path)
    ap.add_argument('--output', required=True, type=Path)
    args = ap.parse_args()
    seed = Path(__file__).resolve().parents[1] / 'docs/hr-results-fallback.json'
    feed = merge_seed(json.loads(seed.read_text()), json.loads(args.input.read_text()))
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        context = browser.new_context(locale='hr-HR')
        result = sync(feed, context, datetime.now(timezone.utc).isoformat(timespec='seconds'))
        browser.close()
    from permanents import update as update_permanents
    seed_permanents = json.loads(seed.read_text()).get('permanents', {})
    result['permanents'] = update_permanents(seed_permanents, feed.get('permanents', {}),
                                             datetime.now(timezone.utc).isoformat(timespec='seconds'))
    out = args.output.with_suffix('.tmp')
    out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    out.replace(args.output)

