"""Public Serbian finish sheets shared by the calendar, rider lists and rankings."""
from collections import defaultdict
from datetime import datetime
import json
import re
from unicodedata import normalize
from zoneinfo import ZoneInfo

from result_sources import NON_FINISH, RS_SITE, Waiting, repair_serbian_name, same_place

RESULTS_URL = RS_SITE + "?goto=rezultati"


def bundled_sheets(path):
    # The offline archive is a single JSON object assigned to a JS constant.
    data = path.read_text().removeprefix("const regionalArchive = ").strip().removesuffix(";")
    return json.loads(data)["events"]["RS"]


def outcome(row):
    status = row["status"].lower()
    if status in NON_FINISH:
        return status.upper()
    if status != "finisher":
        raise Waiting("Nepoznat ishod u srpskom registru")
    raw_time = row.get("elapsed_time_formatted") or ""
    if not raw_time or raw_time in ("00:00", "0:00"):
        return "FIN"
    match = re.fullmatch(r"(\d+):([0-5]\d)", raw_time)
    if not match:
        raise Waiting("Neprepoznat zapis vremena u srpskom registru")
    return f"{int(match[1])}:{match[2]}"


def rider_outcome(values, curated):
    if len(values) == 1:
        return next(iter(values))
    times = {value for value in values if ":" in value}
    if len(times) == 1:
        return next(iter(times))
    if times or "FIN" in values:
        return curated if curated in times else "FIN"
    return "Bez potvrde"


def public_sheets(groups, archive, aliases=None):
    if not groups:
        raise Waiting("Srpski registar trenutačno je prazan")
    aliases = aliases or {}
    spellings = {}
    curated = {}
    for sheet in archive:
        for name, result, *_ in sheet["riders"]:
            name = aliases.get(name.lower(), name)
            spellings[name.casefold()] = name
            curated[sheet["date"], sheet["km"], sheet["town"], name] = result

    sheets = []
    ids = set()
    for group in groups:
        event = group["brevet"]
        km = event["distanca_km"]
        if not isinstance(km, int) or km <= 0:
            raise ValueError("Neispravna duljina breveta")
        if km < 200 or not group["rezultati"]:
            continue
        event_id = event["id"]
        if not isinstance(event_id, str) or not event_id or event_id in ids:
            raise ValueError("Nejednoznačna oznaka breveta")
        ids.add(event_id)
        date = datetime.fromisoformat(event["datum"]).astimezone(ZoneInfo("Europe/Belgrade")).date().isoformat()
        town = event["naziv"].strip()
        riders = defaultdict(set)
        homologated = set()
        checked = True
        for row in group["rezultati"]:
            name = normalize("NFC", " ".join(repair_serbian_name(row["full_name"]).split()))
            if not name or not town:
                raise ValueError("Nedostaje ime vozača ili naziv breveta")
            name = aliases.get(name.lower()) or spellings.get(name.casefold()) or " ".join(
                word.capitalize() if word.isupper() or word.islower() else word for word in name.split()
            )
            riders[name].add(outcome(row))
            if row["status"].lower() == "finisher":
                checked = checked and "homologation_number" in row
                number = str(row.get("homologation_number") or "").strip()
                if re.fullmatch(r"[0-9]+", number) and number.strip("0"):
                    homologated.add(name)
        entries = [[name, rider_outcome(values, curated.get((date, km, town, name)))]
                   for name, values in riders.items()]
        sheets.append(dict(id=event_id, date=date, town=town, country="RS", km=km,
                           source=RESULTS_URL, riders=entries, homologationsChecked=checked,
                           homologatedRiders=sorted(homologated)))
    if not sheets:
        raise Waiting("U srpskom registru nema završnih lista breveta")
    return sorted(sheets, key=lambda e: (e["date"], e["id"]), reverse=True)


def sheet_status(event, sheets, day):
    reference = event.get("serbiaId")
    dated = [s for s in sheets if s["date"] == event["date"] and s["km"] == event["k"]]
    if reference:
        matches = [s for s in dated if s["id"] == reference]
    else:
        matches = [s for s in dated if same_place(event, s["town"])]
        if not matches and len(dated) == 1 and event.get("uniqueSlot"):
            matches = dated
    if len(matches) > 1 or (not matches and dated and not reference):
        return None
    if not matches:
        return dict(status="waiting", checked=day)
    sheet = matches[0]
    finishes = sum(":" in value or value == "FIN" for _, value in sheet["riders"])
    no_starters = bool(sheet["riders"]) and all(value == "DNS" for _, value in sheet["riders"])
    started = finishes > 0 or any(value in ("DNF", "OTL") for _, value in sheet["riders"])
    return dict(status="not_held" if no_starters else "entered", checked=day,
                url=sheet["source"], finishers=finishes, started=started)
