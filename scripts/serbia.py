"""Public announcements displayed in the Najave section of Randonneurs Serbia."""
from collections import defaultdict
from datetime import datetime
import math
import re
import unicodedata
from urllib.parse import urlparse
from uuid import UUID
from zoneinfo import ZoneInfo

HOME = 'https://www.randonneurs-serbia.rs/'
LIST_URL = 'https://func-randonneurs-serbia-prod.azurewebsites.net/api/v1/brevets?status=registration_open'
ZONE = ZoneInfo('Europe/Belgrade')


def words(text):
    text = unicodedata.normalize('NFKD', str(text or '').casefold().replace('đ', 'dj'))
    return ' '.join(re.findall('[a-z0-9]+', ''.join(c for c in text if not unicodedata.combining(c))))


def local_time(value):
    stamp = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if stamp.tzinfo is None:
        raise ValueError('missing time zone')
    return stamp.astimezone(ZONE)


def public_url(value):
    if not isinstance(value, str):
        return ''
    parsed = urlparse(value)
    return value if parsed.scheme == 'https' and parsed.hostname and not parsed.username and not parsed.password else ''


def match_event(row, events, date):
    place = ' ' + words(row.get('start_location')) + ' '
    candidates = [e for e in events if e['date'] == date and e['k'] == row['distance_km']
                  and e.get('type', 'brm') == 'brm' and ' ' + words(e['t']) + ' ' in place]
    if len(candidates) > 1:
        candidates = [e for e in candidates if words(e.get('p')) == words(row.get('organizer_name'))]
    return candidates[0] if len(candidates) == 1 else None


def read_listing(payload, events, previous, stamp):
    rows = payload['breveti']
    if not isinstance(rows, list) or payload.get('ukupno') != len(rows):
        raise ValueError('incomplete Serbian announcements listing')
    active_ids = set()
    matched = defaultdict(list)
    review = []
    for row in rows:
        key = str(UUID(row['id']))
        if row.get('status') != 'registration_open' or key in active_ids:
            raise ValueError('unexpected or repeated public announcement')
        active_ids.add(key)
        page = HOME + '?goto=najava&brevet=' + key
        start = local_time(row['start_datetime'])
        event = match_event(row, events, start.date().isoformat())
        if not event:
            review.append({'page': page, 'reason': 'No unique Serbian calendar match'})
            continue
        entry = dict(serbiaId=key, page=page, source=page, pageVerified=True,
                     reg=HOME+'?goto=prijava&brevet='+key, regKind='direct', regState='open',
                     checkedAt=stamp, regVerifiedAt=stamp, eventName=row.get('short_name') or row['name'],
                     time=start.strftime('%H:%M'), startLocation=row.get('start_location') or '',
                     route=public_url(row.get('route_url')), garminRoute=public_url(row.get('garmin_route_url')),
                     rulesUrl=public_url(row.get('rules_url')), routeKind='direct', fee='',
                     regClose='', regCloseTime='', regCloseTimezone=ZONE.key)
        fee = row.get('entry_fee')
        if type(fee) in (float, int) and math.isfinite(fee) and fee >= 0:
            entry['fee'] = f'{fee:g} RSD'
        if row.get('registration_closes_at'):
            close = local_time(row['registration_closes_at'])
            entry.update(regClose=close.date().isoformat(), regCloseTime=close.strftime('%H:%M'))
        matched[event['id']].append(entry)
    updates = {}
    for eid, options in matched.items():
        if len(options) == 1:
            updates[eid] = options[0]
        else:
            review.append({'page': HOME, 'reason': 'Multiple Serbian announcements for one event', 'candidateIds': [eid]})
    for e in events:
        eid = e['id']
        old = previous.get(eid, {})
        if eid not in matched and old.get('serbiaId') and old['serbiaId'] not in active_ids:
            updates[eid] = dict(old, checkedAt=stamp, page=HOME, pageVerified=False, reg='',
                                regVerifiedAt=None, regState='unconfirmed')
    ignored = {'changedAt', 'checkedAt', 'regVerifiedAt'}
    for eid, new in updates.items():
        prior = previous.get(eid, {})
        changed = any(new[k] != prior.get(k) for k in new.keys() - ignored)
        if changed or prior.get('changedAt'):
            new['changedAt'] = stamp if changed else prior['changedAt']
    return updates, review
