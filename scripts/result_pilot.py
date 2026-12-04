"""Read-only comparison of one regional finish list with a local app snapshot."""
import argparse
from datetime import date
import json
import os
from pathlib import Path
import subprocess
from urllib.request import getproxies
from urllib.parse import unquote, urlsplit

from playwright.sync_api import Error as BrowserError, sync_playwright
from result_audit import ROOT, differences, event_rows
from result_sources import Sources, Waiting, Review


def pilot_rows(snapshot, event, url):
    rows = event_rows(snapshot, event, url)
    regional = event_rows({"abroad": snapshot["regional"]}, event, url)
    for row in regional:
        # A regional record can override a misprint without becoming an RC finish.
        matched = [i for i, current in enumerate(rows) if current["name"] == row["name"]]
        if len(matched) == 1:
            rows[matched[0]] = row
        elif not matched:
            rows.append(dict(row, regionalOnly=True))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--country", choices=["SI", "RS", "BA", "AT", "HU", "MK"], required=True)
    parser.add_argument("--date", type=date.fromisoformat, required=True)
    parser.add_argument("--km", type=int, required=True)
    parser.add_argument("--town", required=True, help="Event title or start town")
    parser.add_argument("--source", help="Official event-specific final results URL")
    parser.add_argument("--feed", type=Path, default=ROOT / "docs/hr-results-fallback.json")
    args = parser.parse_args()
    event = dict(c=args.country, date=args.date.isoformat(), t=args.town, k=args.km, type="brm")
    if args.source:
        if not args.source.startswith("https://"):
            parser.error("--source requires an HTTPS URL")
        event["resultUrl"] = args.source
    snapshot = json.loads(subprocess.check_output(
        ["node", str(ROOT / "scripts/audit_snapshot.mjs"), str(args.feed), "--regional"]))
    report = {"event": event}
    with sync_playwright() as pw:
        options = {"executable_path": os.environ.get("CHROMIUM_PATH")}
        proxy = getproxies().get("https")
        if proxy:
            address = urlsplit(proxy)
            options["proxy"] = {"server": address.scheme + "://" + address.netloc.rsplit("@", 1)[-1]}
            if address.username:
                options["proxy"].update(username=unquote(address.username), password=unquote(address.password or ""))
        browser = pw.chromium.launch(**options)
        try:
            static_list = ((args.country == "SI" and urlsplit(args.source or "").hostname in
                            {"randonneurs.si", "www.randonneurs.si"}) or (args.country == "BA" and not args.source))
            page = browser.new_page(java_script_enabled=not static_list)
            if static_list:
                # These organisers publish server-rendered tables or images. Compare the HTML as served.
                def fetch_document(route):
                    if route.request.resource_type != "document":
                        return route.abort()
                    try:
                        response = route.fetch(timeout=20000)
                        route.fulfill(response=response)
                    except BrowserError:
                        route.abort()
                page.route("**/*", fetch_document)
            url, published, _ = Sources(page, {}).foreign(event)
            stored = pilot_rows(snapshot, event, url)
            report.update(status="compared", source=url, published=len(published), stored=len(stored),
                          findings=differences(event, stored, published, snapshot["aliases"], url))
        except Review as error:
            report.update(status="manual_review", source=error.url, reason=str(error))
        except (Waiting, BrowserError) as error:
            report.update(status="unavailable", reason=str(error).splitlines()[0])
        finally:
            browser.close()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return int(report["status"] == "unavailable")


if __name__ == "__main__":
    raise SystemExit(main())
