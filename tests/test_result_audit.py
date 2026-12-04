"""Checks for known historical name/certificate cases and safe scheduling."""

import json
from datetime import date
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import result_mail as mail
from result_audit import differences, make_findings, due_day, scheduled, check
from result_sources import Review


class AuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.snapshot = json.loads(
            subprocess.check_output(
                [
                    "node",
                    ROOT / "scripts/audit_snapshot.mjs",
                    ROOT / "docs/hr-results-fallback.json",
                ]
            )
        )

    def test_pihac(self):
        rides = [
            (g, r)
            for g in self.snapshot["home"]
            for r in g["riders"]
            if r["hom"] in ("647337", "1052958")
        ]
        self.assertEqual({r["hom"] for g, r in rides}, {"647337", "1052958"})
        self.assertEqual(sum(g["km"] for g, r in rides), 400)
        for g, r in rides:
            self.assertEqual(r["name"], "Goran Pihač")
            self.assertEqual(
                differences(
                    dict(c="HR", type="brm"),
                    [r],
                    [dict(r, name="Goran Pihać")],
                    self.snapshot["aliases"],
                    g["url"],
                ),
                [],
            )

    def test_4cc(self):
        record = next(
            r
            for g in self.snapshot["home"]
            if g["date"] == "2019-06-24"
            for r in g["riders"]
            if r["hom"] == "13425" and r["name"] == "Vjekoslav Vondrouš"
        )
        ev = dict(id="4cc", type="lrm", c="HR", date="2019-06-24", t="Ilok", k=1400)
        ds = differences(
            ev, [record], [dict(record, hom="13435")], self.snapshot["aliases"], ""
        )
        self.assertEqual(
            [(d["reason"], d["old"], d["new"]) for d in ds],
            [("Različit broj homologacije", "13425", "13435")],
        )
        self.assertEqual(record["hom"], "13425")

    def test_spelling_without_accents_requires_one_matching_number(self):
        e = dict(c="SI", type="brm")
        saved = [dict(name="Jana Babić", hom="0012")]
        published = [dict(name="Jana Babic", hom="0012", country="HR")]
        self.assertEqual(differences(e, saved, published, {}, ""), [])
        for change in [dict(hom="0013"), dict(name="Jana Babiš")]:
            self.assertTrue(differences(e, saved, [dict(published[0], **change)], {}, ""))
        self.assertTrue(differences(e, saved+[dict(name="Jana Babič", hom="0012")], published, {}, ""))

    def test_dates(self):
        e = dict(
            id="hr", c="HR", date="2026-12-01", endDate="2026-12-03", t="Zagreb", k=600
        )
        states = {}
        self.assertEqual(list(scheduled([e], states, date(2026, 12, 9), {})), [])
        self.assertEqual(len(list(scheduled([e], states, date(2026, 12, 10), {}))), 1)
        self.assertEqual(due_day(e, date(2026, 12, 10)), date(2026, 12, 13))
        states["hr"]["status"] = "complete"
        self.assertFalse(list(scheduled([e], states, date(2027, 1, 1), {})))
        e["c"] = "BA"
        self.assertEqual(due_day(e), date(2026, 12, 5))

    def test_one_notice_and_private_batch(self):
        e = dict(id="example", date="2026-12-03", c="BA", type="brm", t="Orašje", k=200)
        rec = {}
        state = {"outbox": {}}

        class ImageList:
            def foreign(self, e):
                raise Review(
                    "Objavljena slikovna lista.", "https://example.org/results"
                )

        with patch.dict(
            os.environ,
            {
                "BRM_MAIL_USER": "editor@example.org",
                "BRM_MAIL_PASSWORD": "local-test-only",
            },
        ):
            args = (e, rec, ImageList(), {}, {}, date(2026, 12, 5), "2026-12-05")
            a = check(*args, {})
            self.assertEqual(len(a), 1)
            self.assertEqual(check(*args, {}), [])
            self.assertEqual(rec["status"], "review")
            mail.queue(state, a)
            mail.queue(state, a)
            self.assertEqual(len(state["outbox"]), 1)
            self.assertNotIn("Orašje", json.dumps(state, ensure_ascii=False))
            key, packed = next(iter(state["outbox"].items()))
            report = mail.message(
                json.loads(mail.cipher().decrypt(packed.encode())),
                key,
                "editor@example.org",
                "editor@example.org",
            )
            self.assertEqual(len(list(report.iter_attachments())), 1)
            check(*args, {"accepted": [a[0]["id"]]})
            self.assertEqual(rec["status"], "complete")

    def test_duplicate_and_unknown_country(self):
        e = {"c": "BA", "type": "brm"}
        r = {"name": "Ivo Test", "hom": "10", "country": "HR"}
        other = {"name": "Ana Test", "hom": "11", "country": "BA"}
        ds = differences(e, [], [r, r, other, dict(other, country="")], {}, "")
        self.assertTrue(any("Dvostruki" in d["reason"] for d in ds))
        self.assertTrue(any("državu" in d["reason"] for d in ds))
        self.assertFalse(any(d.get("name") == "Ana Test" for d in ds))


if __name__ == "__main__":
    unittest.main()
