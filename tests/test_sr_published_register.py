"""Exercise the SR form against a local registry fixture. Never query real certificate numbers in CI."""
import re
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import sync_playwright
from release_calendar import DOCS, Handler, install_feeds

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


def selection_for(name):
    # Use the same country, date and distance combinations as the published sheets.
    # All identifiers and certificate numbers in this fixture are synthetic.
    expected = []
    for i, (country, date, km) in enumerate(CASES[name], 1):
        ride = {"country": country, "organizerCountry": country, "date": date, "km": km,
                "ride": format(i, "024x"), "title": f"Test BRM {country} {km} km {i}",
                "sourceSlug": None, "numberReview": False}
        expected.append((ride, str(910000 + i)))
    return [ride for ride, _ in expected], expected


class PublishedSRForm(unittest.TestCase):
    def test_selected_registry_rides_fill_the_form(self):
        cases = {name: selection_for(name) for name in CASES}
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
            # install_feeds blocks outbound traffic. Only these in-memory replies can supply SR numbers.
            def registry(route):
                query = route.request.post_data_json
                self.assertEqual((query["rider"], query["year"], query["confirmed"]), (name, "2026", True))
                if route.request.url == SERVICE + "voznje":
                    value = {"rides": rides}
                else:
                    self.assertEqual(route.request.url, SERVICE + "broj")
                    self.assertIn(query["ride"], lookup)
                    value = {"number": lookup[query["ride"]]}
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
                # Check that switching rides updates the certificate field for that distance.
                field = f"dialog[open] [name=cert{slot}]"
                page.wait_for_function(
                    "([selector, expected]) => document.querySelector(selector)?.value === expected",
                    arg=[field, number], timeout=10000)
        finally:
            ctx.close()
