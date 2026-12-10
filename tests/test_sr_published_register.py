"""Pre-release check of the calendar form against the regional SR service."""
import json
import re
import unittest
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.request import Request, urlopen

from playwright.sync_api import sync_playwright
from release_calendar import DOCS, Handler, install_feeds

ORIGIN = "https://brm-kalendar.github.io"
SERVICE = "https://brm-sr-homologacije.successfuldogwood1.chatgpt.site/sr/"
# Fixed completed rides allow the current year's dataset to grow.
CASES = {
    "Andrej Zaman": [("SI", "2026-03-14", 300), ("SI", "2026-06-13", 300),
                     ("SI", "2026-05-01", 600), ("SI", "2026-09-12", 600)],
    "Jovan Živković": [("BA", "2026-04-25", 300), ("BA", "2026-09-12", 400),
                       ("RS", "2026-07-04", 600)],
    "Bojan Kostov": [("MK", "2026-07-18", 600)],
    "Đuro Benković": [("HR", "2026-11-07", 300)],
}


def fetch_service(path, payload):
    req = Request(SERVICE + path, data=json.dumps(payload).encode(),
                  headers={"Origin": ORIGIN, "Content-Type": "application/json"})
    with urlopen(req, timeout=30) as reply:
        if reply.headers.get("Access-Control-Allow-Origin") != ORIGIN:
            raise AssertionError("SR service does not allow the public calendar origin")
        return json.load(reply)


def selection_for(name):
    query = {"rider": name, "confirmed": True, "year": "2026"}
    rides = fetch_service("voznje", query)["rides"]
    expected = []
    for country, date, km in CASES[name]:
        matches = [r for r in rides if (r["organizerCountry"], r["date"], r["km"]) == (country, date, km)]
        if len(matches) != 1 or matches[0]["numberReview"]:
            raise AssertionError(f"Missing or ambiguous SR option for {name}, {date}, {km}")
        r = matches[0]
        expected.append((r, fetch_service("broj", {**query, "ride": r["ride"]})["number"]))
    return rides, expected


class PublishedSRForm(unittest.TestCase):
    def test_selected_registry_rides_fill_the_form(self):
        names = list(CASES)
        with ThreadPoolExecutor(max_workers=len(names)) as workers:
            cases = dict(zip(names, workers.map(selection_for, names)))
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(DOCS))) as site:
            Thread(target=site.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as pw:
                    browser = pw.chromium.launch()
                    for name, (rides, expected) in cases.items():
                        with self.subTest(rider=name):
                            self.check_form(browser, site.server_port, name, rides, expected)
                    browser.close()
            finally:
                site.shutdown()

    def check_form(self, browser, port, name, rides, expected):
        ctx = browser.new_context(service_workers="block", locale="hr-HR")
        try:
            install_feeds(ctx)
            lookup = {r["ride"]: number for r, number in expected}
            # The form also preloads its default option for other distances.
            def registry(route):
                query = route.request.post_data_json
                self.assertEqual((query["rider"], query["year"], query["confirmed"]), (name, "2026", True))
                if route.request.url == SERVICE + "voznje":
                    value = {"rides": rides}
                elif query["ride"] in lookup:
                    value = {"number": lookup[query["ride"]]}
                else:
                    value = fetch_service("broj", query)
                route.fulfill(json=value, headers={"Access-Control-Allow-Origin": "*"})

            ctx.route(SERVICE + "*", registry)
            page = ctx.new_page()
            page.clock.set_fixed_time("2026-12-10T12:00:00Z")
            page.goto(f"http://127.0.0.1:{port}/?statistika=osobna&odabir=vozac")
            page.locator("#personal-rider-search").fill(name)
            page.get_by_role("button", name=name, exact=True).click()
            page.locator("a[data-award-candidate]").click()
            form = page.locator(".regional-forms")
            form.locator("[name=useApplicant]").check()
            form.locator("[name=awardYear]").fill("2026")
            form.locator("[type=submit]").click()
            dialog = page.locator("dialog[open]")
            for ride, number in expected:
                self.assertTrue(isinstance(number, str) and bool(re.fullmatch(r"[0-9]+", number)),
                                "Invalid number returned by the register")
                slot = [200, 300, 400, 600].index(ride["km"])
                select = dialog.locator(f"[name=ride{slot}]")
                day = re.compile(r"\s*\.\s*".join(reversed(ride["date"].split("-"))) + r"\.")
                option = select.locator("option").filter(has_text=ride["title"]).filter(has_text=day)
                select.select_option(value=option.get_attribute("value"))
                # Avoid writing a private number to CI logs on a failed assertion.
                field = f"dialog[open] [name=cert{slot}]"
                page.wait_for_function(
                    "([selector, expected]) => document.querySelector(selector)?.value === expected",
                    arg=[field, number], timeout=10000)
        finally:
            ctx.close()
