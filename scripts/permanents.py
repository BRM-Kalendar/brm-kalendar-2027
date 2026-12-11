"""Read the two organisers' route catalogues and confirmed, public finishes."""
import csv
import io
import re
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

CATALOGUES = {
    'HR': 'https://randonneurscroatie.hr/permanent-breveti/',
    'SI': 'https://www.randonneurs.si/permanent-brevets/',
}
SI_MONTHS = 'januar februar marec april maj junij julij avgust september oktober november december'.split()


def read_url(url):
    for attempt in range(3):
        try:
            request = Request(url, headers={'User-Agent': 'BRM-Kalendar/1.0 (public permanent catalogue)'})
            with urlopen(request, timeout=16) as response:
                return response.read().decode('utf-8-sig')
        except OSError:
            if attempt == 2:
                raise
            time.sleep(attempt + 1)


def text(node):
    return ' '.join(node.stripped_strings) if node else ''


def key(value):
    decomposed = unicodedata.normalize('NFKD', value.casefold().replace('đ', 'dj'))
    plain = ''.join(c for c in decomposed if not unicodedata.combining(c))
    return ' '.join(re.findall('[a-z0-9]+', plain))


def route_url(country, href):
    url = urljoin(CATALOGUES[country], href)
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc != urlsplit(CATALOGUES[country]).netloc:
        raise ValueError('Unexpected route link')
    return url


def catalogue(country, soup):
    routes = {}
    if country == 'HR':
        for card in soup.select('.decm-events-details'):
            link = card.select_one('h4 a[href]')
            title = re.fullmatch(r'Permanent\s*[-–—]\s*(\d+)\s*km\s+(.+)', text(link), re.I)
            if not title:
                raise ValueError('Unrecognised Croatian route card')
            url = route_url(country, link['href'])
            routes[url] = dict(url=url, title=title[2], km=int(title[1]), place=text(card.select_one('.decm_venue')))
    else:
        for card in soup.select('.rando-permanent-card'):
            link = card.select_one('h3 a[href]')
            nominal = re.search(r'\brando-distance--d(\d+)\b', ' '.join(card['class']))
            distance = re.search(r'(\d+(?:[.,]\d+)?)\s*km', text(card.select_one('.rando-distance')))
            badge = re.fullmatch(r'(🏁|👤)\s*(\d+)', text(card.select_one('.rando-registered')))
            if not link or not nominal or not distance or not badge:
                raise ValueError('Incomplete Slovenian route card')
            url = route_url(country, link['href'])
            routes[url] = dict(url=url, title=text(link), km=int(nominal[1]),
                               actual=float(distance[1].replace(',', '.')),
                               place=text(card.select_one('.rando-location')).removeprefix('📌').strip(),
                               expected=int(badge[2]) if badge[1] == '🏁' else 0)
        total = re.search(r'Najdenih\s+(\d+)\s+permanent', soup.get_text(' ', strip=True), re.I)
        if not total or len(routes) != int(total[1]):
            raise ValueError('Incomplete Slovenian catalogue')
    if not routes:
        raise ValueError('Empty permanent catalogue')
    return routes


def si_finishes(soup, route):
    heading = soup.select_one('h1')
    if text(heading) != route['title']:
        raise ValueError('Unexpected Slovenian detail page')
    table = soup.select_one('#homologations-table')
    expected = route.pop('expected')
    results = []
    identifiers = set()
    for tr in table.select('tbody tr') if table else []:
        if 'status-completed' not in tr.get('class', []):
            continue
        cells = tr.find_all('td', recursive=False)
        day, month, year = text(cells[0]).rstrip('.').split()
        iso = date(int(year), SI_MONTHS.index(month.lower()) + 1, int(day.rstrip('.'))).isoformat()
        rider = tr['data-rider'].strip()
        minutes = int(tr['data-time'])
        identifier = tr['data-status']
        if not rider or not identifier or identifier in identifiers or not text(cells[2]).startswith(str(route['km'])+' '):
            raise ValueError('Invalid confirmed Slovenian finish')
        identifiers.add(identifier)
        results.append([iso, rider, f'{minutes//60}:{minutes%60:02}'])
    if len(results) != expected:
        raise ValueError(f'Expected {expected} confirmed finishes, found {len(results)}')
    return sorted(results)


def hr_day(raw):
    value = raw.strip().rstrip('.')
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        return date.fromisoformat(value).isoformat()
    match = re.fullmatch(r'(\d{1,2})\s*[./]\s*(\d{1,2})\s*[./]\s*(\d{4})', value)
    if not match:
        raise ValueError('Missing date in Croatian finish')
    return date(int(match[3]), int(match[2]), int(match[1])).isoformat()


def hr_table(rows):
    for index, row in enumerate(rows[:12]):
        header = [key(v) for v in row]
        def column(*names):
            return next((i for i, name in enumerate(header) if name in names), None)
        day = column('datum', 'datum voznje', 'datum breveta', 'date')
        name = column('ime i prezime', 'vozac', 'randonneur', 'name')
        first, last = column('ime', 'first name'), column('prezime', 'surname', 'last name')
        clock = column('vrijeme', 'vrijeme voznje', 'time')
        homologation = column('homologacija', 'homologacije', 'broj homologacije', 'homologacijski broj', 'homologation')
        status = column('status', 'ishod')
        if day is not None and (name is not None or (first is not None and last is not None)):
            break
    else:
        raise ValueError('Unrecognised Croatian homologation table')
    results = []
    for row in rows[index+1:]:
        if not any(row):
            continue
        if status is not None and key(row[status]) not in {'potvrdjeno','potvrdjen','potvrdjena','potvrdeno','potvrden','zavrsio','zavrsila','zavrsen','homologirano','finished','confirmed','ok'}:
            continue
        if homologation is not None and (key(row[homologation]) in ('', 'ne', 'dns', 'dnf', 'dsq', 'ceka') or 'ceka' in key(row[homologation])):
            continue
        if any(key(value) in ('dns','dnf','dsq','odustao','odustala','diskvalificiran') for value in row):
            continue
        rider = row[name].strip() if name is not None else (row[first]+' '+row[last]).strip()
        if not rider or not row[day].strip():
            raise ValueError('Incomplete Croatian finish')
        results.append([hr_day(row[day]), rider, row[clock].strip() if clock is not None else ''])
    return results


def table_rows(table):
    for tr in table.select('tr'):
        # Google published sheets add a row-number th to each body row.
        cells = [c for c in tr.find_all(['td','th'], recursive=False) if 'row-headers-background' not in c.get('class',[])]
        yield [text(c) for c in cells]


def hr_finishes(soup, route, fetch):
    if not text(soup.select_one('h1')).lower().startswith('permanent'):
        raise ValueError('Unexpected Croatian detail page')
    heading = next((h for h in soup.select('h2,h3,h4') if key(text(h)) in ('homologacije','potvrdeni zavrseci')), None)
    if heading is None:
        if urlsplit(route['url']).path == '/brm/croatian-super-randonnee/':
            return []
        raise ValueError('Missing homologation section')
    section = heading.parent.select_one('.et_pb_toggle_content')
    if section is None:
        raise ValueError('Unrecognised homologation section')
    tables = list(section.select('table'))
    results = []
    urls = {node.get('data-src') or node.get('src') or node.get('href') for node in section.select('a[href],iframe')}
    for href in urls:
        target = urljoin(route['url'], href or '')
        parsed = urlsplit(target)
        if parsed.scheme != 'https' or parsed.netloc not in ('randonneurscroatie.hr','www.randonneurscroatie.hr','docs.google.com'):
            raise ValueError('Unrecognised homologation source')
        if parsed.netloc == 'docs.google.com' and not parsed.path.startswith('/spreadsheets/'):
            raise ValueError('Unsupported linked results format')
        content = fetch(target)
        if parsed.path.endswith('.csv') or 'output=csv' in parsed.query:
            results.extend(hr_table(list(csv.reader(io.StringIO(content)))))
        else:
            linked = BeautifulSoup(content, 'html.parser').select('table')
            if not linked:
                raise ValueError('Linked homologation table unavailable')
            tables.extend(linked)
    if not tables and not urls and (section.find(['img','object','embed','script']) or key(text(section)) not in ('','nema homologacija','nema rezultata','jos nema homologacija')):
        raise ValueError('Unrecognised content in homologation section')
    for table in tables:
        results.extend(hr_table(list(table_rows(table))))
    return [list(row) for row in sorted({tuple(r) for r in results})]


def route_terms(country, soup):
    """Read only labelled prices, addresses and limits on an organiser's route page."""
    if country == 'HR':
        def detail(selector):
            node = soup.select_one(selector)
            if not node:
                return ''
            label = text(node.select_one('.ecs-detail-label'))
            return text(node).removeprefix(label).strip(' :,')
        address = detail('.ecs-location')
        price = detail('.ecs-price')
        limit = re.search(
            r'vremen\w*\s+(?:ogranič\w*|limit\w*)\s*(?:(?:od|iznosi|je)\s+)?[:–]?\s*'
            r'(\d{1,3})(?:\s*:\s*([0-5]\d)|\s*(?:sat\w*|h)\b(?:\s*(?:i\s*)?([0-5]?\d)\s*(?:min\w*|m)\b)?)',
            soup.get_text(' ', strip=True), re.I)
    else:
        def labelled(label_class, label, value_class):
            for node in soup.select(label_class):
                if text(node).rstrip(':').strip() == label:
                    values = (text(v) for v in node.parent.select(value_class))
                    return ' · '.join(dict.fromkeys(v for v in values if v))
            return ''
        address = labelled('.rando-brevet-info-label-small', 'Lokacija', '.rando-brevet-info-value-small')
        price = labelled('.rando-brevet-price-label', 'Cena breveta', '.rando-brevet-price-value')
        duration = labelled('.rando-brevet-meta-label', 'Časovna omejitev', '.rando-brevet-meta-value')
        limit = re.fullmatch(r'(\d{1,3})\s*h(?:\s*([0-5]?\d)\s*m)?', duration, re.I)
    terms = {}
    if address:
        terms['startAddress'] = address
    amount = re.fullmatch(r'(?:€\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*€)', price)
    if amount:
        value = (amount[1] or amount[2]).replace('.', ',').removesuffix(',00')
        terms['fee'] = value + ' €'
    if limit:
        hours, *minutes = limit.groups()
        terms['limit'] = f"{int(hours):02}:{int(next((m for m in minutes if m), '0')):02}"
    return terms


def verified_terms(route, observed, previous, now):
    stamps = {}
    for field in ('startAddress', 'fee', 'limit'):
        if observed.get(field):
            route[field], stamps[field] = observed[field], now
        elif previous.get(field):
            route[field] = previous[field]
            if field in previous.get('termsAt', {}):
                stamps[field] = previous['termsAt'][field]
    if stamps:
        route['termsAt'] = stamps


def refresh(country, previous, now, fetch=read_url):
    def load(url):
        return BeautifulSoup(fetch(url), 'html.parser')
    routes = catalogue(country, load(CATALOGUES[country]))
    old = {r['url']: r for r in previous.get('routes', [])}
    if old.keys() - routes.keys():
        raise ValueError('Previously verified route missing from catalogue')
    def detail(route):
        try:
            soup = load(route['url'])
            rows = si_finishes(soup, route) if country == 'SI' else hr_finishes(soup, route, fetch)
            before = Counter(tuple(r[:2]) for r in old.get(route['url'], {}).get('results', []))
            if before - Counter(tuple(r[:2]) for r in rows):
                raise ValueError('Previously confirmed finishes missing')
            verified_terms(route, route_terms(country, soup), old.get(route['url'], {}), now)
            return dict(route, results=rows)
        except Exception as error:
            raise ValueError(f"{route['url']} {error}") from error
    with ThreadPoolExecutor(max_workers=4) as worker:
        verified = list(worker.map(detail, routes.values()))
    return dict(checkedAt=now, routes=verified)


def update(seed, previous, now):
    output = {}
    for country in CATALOGUES:
        saved = max([seed.get(country, {}), previous.get(country, {})], key=lambda s:s.get('checkedAt',''))
        try:
            output[country] = refresh(country, saved, now)
            print(f"Permanenti {country}: {len(output[country]['routes'])} ruta, provjereno {now}")
        except Exception as error:
            print(f'::warning::Permanenti {country}: {error}. Zadržani su posljednji provjereni podaci.')
            if saved:
                output[country] = dict(saved, failedAt=now)
    return output
