"""Refresh only the verified 2027 start list. Run from the calendar repository."""
import json
import re
import time
import unicodedata
from argparse import ArgumentParser
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

URL = 'https://croultra.com/wp-json/croultra/v1/riders-2027'
SEED = Path(__file__).resolve().parents[1] / 'docs' / 'croultra-2027.json'
ZONE = ZoneInfo('Europe/Zagreb')
CATEGORIES = {'SOLO 6 HOURS': '6', 'SOLO 12 HOURS': '12', 'SOLO 24 HOURS': '24',
              'TEAM OF 2 24 HOURS': 'team2', 'TEAM OF 4 24 HOURS': 'team4', 'PARA': 'para'}


def clean(value):
    return ' '.join(unicodedata.normalize('NFC', value).split())


def validate(payload):
    rows = payload['rows']
    if not isinstance(rows, list) or not rows or payload.get('total', len(rows)) != len(rows):
        raise ValueError('Missing or truncated rider list')
    riders, identities, numbers = [], set(), set()
    teams = Counter()
    for row in rows:
        number = int(row['number'])
        name = clean(row['name'])
        identity = (name.casefold(), str(row['year']).strip())
        category = CATEGORIES[re.sub(r'[\s–—-]+', ' ', clean(row['category']).upper())]
        team = clean(row['team'] or '')
        country = clean(row['country']).upper()
        sex = clean(row['sex']).upper()
        age = clean(row['age_group']).replace('−', '-').replace('–', '-')
        if age not in {'50-', '50+'}:
            raise ValueError('Unrecognized official age group')
        if (not name or identity in identities or not identity[1] or number in numbers
                or not re.fullmatch('[A-Z]{2}', country) or sex not in {'M', 'F'}):
            raise ValueError('Incomplete or duplicate rider')
        numbers.add(number)
        identities.add(identity)
        if category.startswith('team'):
            if not team:
                raise ValueError('Missing team')
            teams[category, team.casefold()] += 1
        riders.append(dict(name=name, country=country, category=category, sex=sex, ageGroup=sex+age, team=team))
    if numbers != set(range(1, len(rows) + 1)):
        raise ValueError('Missing start-list rows')
    if any(n % int(category[-1]) for (category, team), n in teams.items()):
        raise ValueError('Incomplete team')
    return riders


def download():
    for attempt in range(3):
        try:
            # Use the same freshness parameter as the official start list.
            url = f'{URL}?_cu={time.time_ns() // 1_000_000}'
            request = Request(url, headers={
                'User-Agent': 'BRM-Kalendar/4.15.0 (+https://brm-kalendar.github.io/brm-kalendar-2027/)',
                'Accept': 'application/json',
                'Cache-Control': 'no-cache',
            })
            with urlopen(request, timeout=30) as response:
                if response.status != 200:
                    raise ValueError('Incomplete response')
                return validate(json.load(response))
        except HTTPError as exc:
            if exc.code in (401, 403):
                server = exc.headers.get('Server', 'unknown')
                kind = exc.headers.get_content_type()
                raise RuntimeError(f'CroULTRA HTTP {exc.code} ({server}, {kind}). Keeping previous list.') from exc
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))
        except (OSError, KeyError, TypeError, ValueError):
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def update(old, riders, now):
    stamp = now.astimezone(timezone.utc).isoformat(timespec='seconds')
    if old and stamp <= old['checkedAt']:
        raise ValueError('Stale observation')
    day = now.astimezone(ZONE).date().isoformat()
    history = dict(old.get('history', {}))
    count = len(riders)
    before = len(old.get('riders', []))
    if before != count:
        item = history.get(day, {'from': before, 'added': 0, 'removed': 0})
        if before:
            item['added'] += max(count - before, 0)
            item['removed'] += max(before - count, 0)
        history[day] = dict(item, total=count, at=stamp)
    return dict(checkedAt=stamp, riders=riders, history=history)


def refresh(destination):
    old = json.loads((destination if destination.exists() else SEED).read_text())
    riders = download()
    if old and len(riders) < len(old['riders']):
        if riders != download():
            raise ValueError('Decrease not confirmed by second reading')
        if len(riders) < len(old['riders']) * 0.8:
            raise ValueError('Large drop, verify official list before accepting')
    data = update(old, riders, datetime.now(timezone.utc))
    temp = destination.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    temp.replace(destination)
    print(data['checkedAt'], len(riders), Counter(x['category'] for x in riders))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    refresh(parser.parse_args().destination)
