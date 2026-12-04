"""Schedule individual homologation checks; keep aggregate publication and email delivery retryable."""

import argparse
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
import json
import re
from pathlib import Path
import subprocess
import time
from zoneinfo import ZoneInfo

from playwright.sync_api import Error as BrowserError, sync_playwright
from hr_results import merge_seed, simple
from result_sources import (
    Sources,
    Waiting,
    Review,
    matching_home,
    same_place,
    COUNTRY_HR,
)
import result_mail as mail

ROOT = Path(__file__).resolve().parents[1]
REGION = {"HR", "BA", "SI", "RS", "HU", "AT", "MK"}


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    tmp.replace(path)


def due_day(event, today=None):
    finish = date.fromisoformat(event["date"])
    end = event.get("endDate") or event.get("end")
    if end:
        finish = max(finish, date.fromisoformat(end[:10]))
    else:
        start = re.fullmatch(
            r"(\d{1,2}):([0-5]\d)(?::[0-5]\d)?", event.get("time") or ""
        )
        limit = re.fullmatch(
            r"(\d{1,3}):([0-5]\d)(?::[0-5]\d)?",
            event.get("lrmTimeLimit") or event.get("timeLimit") or "",
        )
        if start and limit:
            minutes = sum(int(m[1]) * 60 + int(m[2]) for m in (start, limit))
            finish += timedelta(days=max(0, minutes - 1) // 1440)
    steps = (7, 10, 14) if event["c"] == "HR" else (2, 4, 7)
    for days in steps:
        day = finish + timedelta(days=days)
        if today is None or day > today:
            return day
    return today + timedelta(days=7)


def event_rows(snapshot, e, url):
    if e["c"] == "HR":
        groups = [
            g
            for g in snapshot["home"]
            if matching_home(e, g)
            and (
                g["url"] == url
                or same_place(e, g["place"])
                or (not g["place"] and e.get("uniqueSlot"))
            )
        ]
        return [r for g in groups for r in g["riders"]]
    return [
        r
        for r in snapshot["abroad"]
        if e["c"] in (r["country"], r.get("organizerCountry"))
        and r["kind"] == e["type"]
        and r["date"] == e["date"]
        and r["km"] == e["k"]
        and (
            e.get("uniqueSlot")
            or same_place(e, r.get("title", ""))
            or r.get("resultSource") == url
        )
    ]


def differences(event, existing, source, aliases, url):
    def key(name):
        name = " ".join(name.split()).lower()
        return aliases.get(name, name).lower()

    known = defaultdict(list)
    by_number = defaultdict(set)
    for r in existing:
        name = key(r["name"])
        hom = str(r.get("hom") or "")
        known[name].append(hom)
        if hom:
            by_number[hom].add(name)
    regional_only = {key(r["name"]) for r in existing if r.get("regionalOnly")}
    findings = []
    seen = set()
    numbers = {}
    unknown = False

    def add(reason, name="", old="", new=""):
        findings.append(dict(reason=reason, name=name, old=old, new=new))

    for r in source:
        name = key(r["name"])
        hom = str(r.get("hom") or "")
        # Bind a spelling without accents only to one rider with this exact number at this event.
        candidates = by_number.get(hom, set())
        if name not in known and len(candidates) == 1:
            same_number = next(iter(candidates))
            if simple(name) == simple(same_number):
                name = same_number
        country = simple(r.get("country"))
        if (
            event["c"] != "HR"
            and country not in COUNTRY_HR
            and name not in known
            and hom not in by_number
        ):
            if r.get("hrClub"):
                add(
                    "Provjeriti pripadnost vozača iz hrvatskog kluba",
                    r["name"],
                    "",
                    hom,
                )
            elif not country:
                unknown = True
            continue
        if (
            event["c"] != "HR"
            and country
            and country not in COUNTRY_HR
            and name not in regional_only
            and (name in known or hom in by_number)
        ):
            add("U izvoru se razlikuje država vozača", r["name"], "HR", r["country"])
        pair = (name, hom)
        if pair in seen or (
            hom
            and hom in numbers
            and numbers[hom] != name
            and event["type"] != "fleche"
        ):
            add("Dvostruki zapis u završnoj listi", r["name"], "", hom)
        seen.add(pair)
        numbers[hom] = name
        if len(known.get(name, [])) > 1:
            add(
                "Više zapisa istog vozača u aplikaciji",
                r["name"],
                ", ".join(known[name]),
                hom,
            )
        if (
            hom
            and by_number[hom]
            and name not in by_number[hom]
            and event["type"] != "fleche"
        ):
            add(
                "Broj pripada drugom profilu",
                r["name"],
                ", ".join(sorted(by_number[hom])),
                hom,
            )
        elif name not in known:
            add("Nedostaje završetak u aplikaciji", r["name"], "", hom)
        elif hom not in known[name]:
            add("Različit broj homologacije", r["name"], ", ".join(known[name]), hom)
    present = {name for name, _ in seen}
    for name in sorted(known.keys() - present):
        add(
            "Zapis aplikacije nedostaje u završnoj listi",
            name,
            ", ".join(known[name]),
            "",
        )
    if unknown:
        add("Lista ne navodi državu za dio završitelja. Provjeri hrvatske sudionike.")
    return findings


def make_findings(e, url, raw):
    results = {}
    for row in raw:
        fingerprint = mail.digest(
            [
                e["id"],
                row["reason"],
                row.get("name", "").casefold(),
                row.get("old", ""),
                row.get("new", ""),
            ]
        )
        results[fingerprint] = dict(
            row,
            id=fingerprint,
            eventId=e["id"],
            event=f"{e['date']} · {e['t']} ({e['c']}) · {e['k']} km",
            url=url,
        )
    return list(results.values())


def publish_home(feed, publication, now):
    post, group = publication
    current = next((p for p in feed["posts"] if p["url"] == post["url"]), None)
    if current is None:
        current = {**post, "events": []}
        feed["posts"].append(current)
    # Other distances and starts in a shared results article have independent due dates.
    current["events"] = [
        g
        for g in current["events"]
        if (g["date"], g["kind"], g["km"], g["place"])
        != (group["date"], group["kind"], group["km"], group["place"])
    ] + [group]
    current.update(verifiedAt=now, pending=False)


def check(e, record, source, snapshot, feed, today, now, config):
    url = ""
    try:
        url, rows, publication = source.home(e) if e["c"] == "HR" else source.foreign(e)
        current = event_rows(snapshot, e, url)
        diff = differences(e, current, rows, snapshot["aliases"], url)
        baseline = record.get("mailBaseline", current)
        notices = make_findings(
            e, url, differences(e, baseline, rows, snapshot["aliases"], url)
        )
        if publication and all(
            f["reason"] == "Nedostaje završetak u aplikaciji" for f in diff
        ):
            publish_home(feed, publication, now)
            if diff and not mail.configured():
                record.setdefault(
                    "mailBaseline",
                    [{"name": r["name"], "hom": r.get("hom", "")} for r in current],
                )
            diff = []
    except Review as err:
        url = err.url
        diff = [dict(reason=str(err))]
        notices = make_findings(e, url, diff)
    except (Waiting, BrowserError, ValueError, KeyError, IndexError) as err:
        record["status"] = "waiting"
        record["note"] = (
            str(err).split("\n")[0][:140]
            if isinstance(err, Waiting)
            else "Izvor nedostupan ili format još nije prepoznat"
        )
        return []
    record.pop("note", None)
    # An editor may acknowledge a particular discrepancy without suppressing a later change.
    accepted = set(config.get("accepted", []))
    known = set(record.get("sent", []))
    fresh = [f for f in notices if f["id"] not in (accepted | known)]
    open_ids = {f["id"] for f in make_findings(e, url, diff)} if diff else set()
    record["status"] = "review" if open_ids - accepted else "complete"
    if not fresh or mail.configured():
        record.pop("mailBaseline", None)
    if fresh:
        if mail.configured():
            record["sent"] = sorted(known | {f["id"] for f in fresh})
        else:
            record["status"] = "mail_pending"
    return fresh


def scheduled(events, states, day, config):
    slots = Counter((e["date"], e["c"], e["k"], e.get("type", "brm")) for e in events)
    for event in events:
        e = dict(event)
        eid = e["id"]
        patch = config.get(eid, {})
        if (
            e["c"] not in REGION
            or e.get("cancelled")
            or e.get("status") in ("cancelled", "canceled")
            or e.get("type", "brm") not in ("brm", "lrm", "fleche", "pbp")
        ):
            continue
        e.setdefault("type", "brm")
        e["uniqueSlot"] = slots[e["date"], e["c"], e["k"], e["type"]] == 1
        if patch.get("url"):
            e["resultUrl"] = patch["url"]
        signature = mail.digest(
            [
                e["date"],
                e.get("endDate") or e.get("end"),
                e.get("time"),
                e.get("timeLimit"),
                e.get("lrmTimeLimit"),
                e["k"],
                e["c"],
                e.get("resultUrl"),
                patch.get("accepted", []),
            ]
        )
        record = states.setdefault(eid, {})
        if record.get("signature") != signature:
            record.update(
                signature=signature, status="scheduled", next=due_day(e).isoformat()
            )
        if record["status"] != "complete" and date.fromisoformat(record["next"]) <= day:
            yield e, record, patch


def run(args):
    statepath = args.feed / "result-audit.json"
    state = (
        load(statepath)
        if statepath.exists()
        else {"schema": 1, "events": {}, "outbox": {}}
    )
    if args.deliver:
        if state["outbox"]:
            mail.deliver(state)
            save(statepath, state)
        return
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    today = (
        date.fromisoformat(args.today)
        if args.today
        else datetime.now(ZoneInfo("Europe/Zagreb")).date()
    )
    path = args.feed / "hr-results.json"
    seed = load(ROOT / "docs/hr-results-fallback.json")
    feed = merge_seed(seed, load(path)) if path.exists() else seed
    temp = args.work / "audit-input.json"
    save(temp, feed)
    snapshot = json.loads(
        subprocess.check_output(["node", ROOT / "scripts/audit_snapshot.mjs", temp])
    )
    calendar = load(args.calendar / "calendar.json")
    regs = load(args.calendar / "registrations.json")
    config = load(ROOT / "data/result-sources.json")
    events = {e["id"]: dict(e) for e in calendar["events"]}
    for e in regs.get("events", []):
        events.setdefault(e["id"], e)
    for eid, e in events.items():
        details = regs.get("entries", {}).get(eid, {})
        for k in ("serbiaId", "page", "detailSource", "eventName"):
            if details.get(k):
                e[k] = details[k]
    # Coalesced calendar IDs retain their check and notification history.
    for old, new in calendar.get("idAliases", {}).items():
        if (
            isinstance(new, str)
            and old in state["events"]
            and new not in state["events"]
        ):
            state["events"][new] = state["events"].pop(old)
    findings = []
    due = list(scheduled(events.values(), state["events"], today, config))
    print(f"Dospjeli breveti: {len(due)}")
    due.sort(key=lambda item: item[1]["next"])
    checked_home = False
    cutoff = time.monotonic() + 40 * 60
    if due:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=args.browser)
            page = browser.new_page(locale="hr-HR")
            source = Sources(page, feed)
            for e, rec, patch in due:
                if time.monotonic() >= cutoff:
                    break
                checked_home |= e["c"] == "HR"
                findings.extend(
                    check(e, rec, source, snapshot, feed, today, now, patch)
                )
                rec["last"] = today.isoformat()
                rec["next"] = due_day(e, today).isoformat()
            browser.close()
    if mail.configured():
        mail.queue(state, findings)
    elif findings:
        print("Slanje čeka postavljanje pošte. Razlike ostaju otvorene.")
    active = [
        (e, state["events"][e["id"]])
        for e in events.values()
        if e["id"] in state["events"]
        and not e.get("cancelled")
        and e.get("status") not in ("cancelled", "canceled")
    ]
    feed["audit"] = {
        "checked": today.isoformat(),
        "events": [
            dict(
                id=e["id"],
                date=e["date"],
                place=e["t"],
                km=e["k"],
                country=e["c"],
                status=r["status"],
                last=r.get("last"),
                next=r["next"] if r["status"] != "complete" else None,
            )
            for e, r in active
        ],
    }
    if checked_home:
        feed["checkedAt"] = now
    save(path, feed)
    save(statepath, state)
    print(f"Novih nalaza: {len(findings)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--feed", type=Path, required=True)
    ap.add_argument("--calendar", type=Path)
    ap.add_argument("--work", type=Path, default=Path("/tmp"))
    ap.add_argument("--today")
    ap.add_argument("--browser")
    ap.add_argument("--deliver", action="store_true")
    run(ap.parse_args())
