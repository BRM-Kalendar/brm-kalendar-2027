"""Publish event-level result status, dates and source links for the regional calendar."""
import argparse
from collections import Counter
from datetime import datetime
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from playwright.sync_api import Error as BrowserError, sync_playwright
from result_audit import differences, event_rows, load, save
from serbia_results import bundled_sheets, public_sheets, sheet_status
from result_sources import NoFinalList, PublishedList, Review, Sources, Waiting, matching_home, same_place

ROOT = Path(__file__).resolve().parents[1]
FINAL_STATUSES = {"entered", "published", "no_hr", "not_held"}


def home_status(event, posts):
    matches = [
        post for post in posts if post.get("verifiedAt") and not post.get("pending")
        and any(matching_home(event, group) and group["riders"]
                and (same_place(event, group["place"]) or same_place(event, post["title"]))
                for group in post["events"])
    ]
    if len(matches) == 1:
        post = matches[0]
        return dict(status="entered", checked=post["verifiedAt"][:10], url=post["url"])


def bosnia_sheet_status(event, url, names, snapshot, day):
    result = dict(status="published", checked=day, url=url)
    if not names or not all(isinstance(n, str) and n.strip() for n in names):
        return result

    def normalized(name):
        key = " ".join(name.lower().split())
        return snapshot["aliases"].get(key, key).lower()

    expected = Counter(normalized(name) for name in names)
    recorded = event_rows({"abroad": snapshot["publicFinishes"]}, event, url)
    actual = Counter(normalized(row["name"]) for row in recorded)
    if all(n == 1 for n in expected.values()) and expected == actual:
        result.update(status="entered", finishers=len(expected))
    return result


def foreign_status(event, source, snapshot, day, entered_list):
    try:
        url, rows, _ = source.foreign(event)
    except NoFinalList:
        return dict(status="waiting", checked=day)
    except PublishedList as result:
        # Image-only lists require an editor to confirm the imported finishes.
        entered = entered_list.get("url") == result.url and event["date"] <= entered_list.get("checked", "") <= day
        if event["c"] == "BA":
            names = entered_list.get("finishers", []) if entered else []
            return bosnia_sheet_status(event, result.url, names, snapshot, day)
        return dict(status="entered" if entered else "published", checked=day, url=result.url)
    except (Waiting, Review, BrowserError, ValueError, KeyError, IndexError):
        return None

    if event["c"] == "BA":
        return bosnia_sheet_status(event, url, [row["name"] for row in rows], snapshot, day)
    if event["c"] == "SI":
        return dict(status="published", checked=day, url=url, finishers=len(rows))
    existing = event_rows(snapshot, event, url)
    diff = differences(event, existing, rows, snapshot["aliases"], url)
    status = "published" if diff else ("entered" if existing else "no_hr")
    return dict(status=status, checked=day, url=url)


def update(feed, calendar, source, snapshot, day, config):
    statuses = feed.setdefault("eventResults", {})
    try:
        sheets = public_sheets(source.rs_groups(), bundled_sheets(ROOT / "docs/regional-archive.js"),
                               snapshot.get("aliases"))
    except (Waiting, BrowserError, ValueError, TypeError, KeyError, AttributeError) as error:
        print(f"Srpski registar nije osvježen ({type(error).__name__}).")
        sheets = None
    else:
        feed["serbia"] = dict(checkedAt=feed.get("checkedAt") or day, namesRepaired=True, events=sheets)
    events = calendar["events"]
    slots = Counter((e["date"], e["c"], e["k"], e.get("type", "brm")) for e in events)
    for event in events:
        end = max(event["date"], event.get("endDate") or event["date"])
        if end > day or (end == day and event["c"] != "RS"):
            continue
        if event.get("cancelled") or event.get("status") in ("cancelled", "canceled"):
            continue
        e = {"type": "brm", **event}
        unique = slots[e["date"], e["c"], e["k"], e["type"]] == 1
        e["uniqueSlot"] = unique
        previous = statuses.get(e["id"], {})
        explicit = config.get(e["id"], {}).get("url")
        if explicit:
            e["resultUrl"] = explicit
        club = urlsplit(e.get("clubWeb") or e.get("page") or "").hostname
        page = urlsplit(e.get("page") or "")
        slovenia = (e["c"] == "SI" and e["date"] >= "2026-11-07" and page.scheme == "https"
                    and page.hostname in ("www.randonneurs.si", "randonneurs.si")
                    and page.path.rstrip("/") == "/brevet-detail" and page.query)
        if slovenia and not explicit:
            e["detailSource"] = e["page"]
        supported = explicit or e["c"] == "RS" or slovenia or (
            e["c"] == "BA" and club in ("www.randonneurs-srpska-bih.com", "randonneurs-srpska-bih.com")
        )
        if e["c"] == "HR" and unique:
            new = home_status(e, feed["posts"])
        elif e["c"] == "RS":
            if sheets is None or e["k"] < 200 or e["type"] not in ("brm", "lrm"):
                continue
            new = sheet_status(e, sheets, day)
            if new:
                new["registryCheckedAt"] = feed["serbia"]["checkedAt"]
        elif e["c"] != "HR" and supported and (previous.get("checked", "") < day or
                (e["c"] == "BA" and previous.get("status") == "waiting")):
            new = foreign_status(e, source, snapshot, day, config.get(e["id"], {}).get("enteredList", {}))
        else:
            continue
        if new and new["checked"] >= previous.get("checked", ""):
            if new["status"] == "waiting" and previous.get("url") and e["c"] != "RS":
                continue
            if new["status"] in FINAL_STATUSES:
                new["publishedOn"] = previous.get("publishedOn") or (
                    previous.get("changedOn") if previous.get("status") in FINAL_STATUSES
                    else None
                ) or new["checked"]
            if previous.get("status") == new["status"] and previous.get("finishers") == new.get("finishers"):
                new["changedOn"] = previous.get("changedOn") or e.get("endDate") or e["date"]
            else:
                new["changedOn"] = new["checked"]
            statuses[e["id"]] = new


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--feed", type=Path, required=True)
    parser.add_argument("--calendar", type=Path, required=True)
    parser.add_argument("--browser")
    args = parser.parse_args()
    feed = load(args.feed)
    snapshot = json.loads(subprocess.check_output(
        ["node", ROOT / "scripts/audit_snapshot.mjs", args.feed, "--profiles"]))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser)
        update(feed, load(args.calendar), Sources(browser.new_page(), feed), snapshot,
               datetime.now(ZoneInfo("Europe/Zagreb")).date().isoformat(),
               load(ROOT / "data/result-sources.json"))
        browser.close()
    save(args.feed, feed)
