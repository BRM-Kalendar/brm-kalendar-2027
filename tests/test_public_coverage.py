import json
from pathlib import Path
import unittest

from scripts.public_coverage import public_event


class PublicCoverageTests(unittest.TestCase):
    def test_published_events_contain_only_totals(self):
        path = Path(__file__).resolve().parents[1] / "docs" / "homologacije.json"
        report = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(set(report), {"date", "events"})
        self.assertEqual({e["organizer"] for e in report["events"]}, {"HR", "SI", "BA", "RS", "MK"})
        fields = {"date", "organizer", "title", "km", "finishes", "recorded", "sr", "status", "review"}
        for event in report["events"]:
            self.assertEqual(set(event), fields)
            for field in ("finishes", "recorded", "sr"):
                self.assertTrue(event[field] is None or type(event[field]) is int)
            self.assertIsInstance(event["review"], bool)

    def test_missing_list_and_zero_starters_are_distinct(self):
        source = dict(organizer="BA", title="Orašje", date="2026-12-05", km=200,
                      eligible=True, condition="Čeka se lista", finishes=0, recorded=0,
                      loadable=0, needsReview=True, riders=[{"name":"Private","number":"private"}])
        published = public_event(source)
        self.assertNotIn("riders", published)
        self.assertIsNone(published["finishes"])
        self.assertIsNone(published["sr"])
        zero = public_event(dict(source, condition="Nitko nije startao", needsReview=False))
        self.assertEqual((zero["finishes"], zero["recorded"], zero["sr"]), (0, 0, 0))
        other = public_event(dict(source, condition="", eligible=False, km=1200, finishes=9))
        self.assertIsNone(other["sr"])
