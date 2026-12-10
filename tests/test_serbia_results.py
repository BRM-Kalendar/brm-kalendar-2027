import copy
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from event_results import update
from hr_results import merge_seed
from result_sources import Waiting, repair_serbian_name
from serbia_results import public_sheets, sheet_status


class SerbiaResultsTest(unittest.TestCase):
    def setUp(self):
        self.day = "2026-12-08"
        self.event = dict(id="RS-test", c="RS", date="2026-12-05", k=200, t="Beograd", serbiaId="ice")
        self.feed = dict(posts=[], checkedAt=self.day + "T06:41:00Z")
        self.group = dict(brevet=dict(id="ice", naziv="Icebreaker Beograd",
                          datum="2026-12-05T05:00:00Z", distanca_km=200), rezultati=[])
        self.source = Mock()

    def row(self, name, status, time=None):
        return dict(full_name=name, status=status, elapsed_time_formatted=time,
                    email="test@example.invalid", homologation_number="private")

    def refresh(self):
        self.source.rs_groups.return_value = [self.group]
        with patch("event_results.bundled_sheets", return_value=[]):
            update(self.feed, {"events": [self.event]}, self.source, {}, self.day, {})
        return self.feed["eventResults"][self.event["id"]]

    def test_published_dns_then_finish_correction_withdrawal_and_retry(self):
        self.group["rezultati"] = [self.row("Vozač Test", "dns")]
        first = self.refresh()
        self.assertEqual((first["status"], first["finishers"]), ("not_held", 0))
        self.group["rezultati"] = [self.row("Vozač Test", "finisher", "10:40")] * 2
        status = self.refresh()
        self.assertEqual((status["status"], status["finishers"]), ("entered", 1))
        self.group["rezultati"][0]["elapsed_time_formatted"] = "10:30"
        self.assertEqual(self.refresh()["finishers"], 1)
        self.assertEqual(self.feed["serbia"]["events"][0]["riders"], [["Vozač Test", "10:30"]])
        self.assertTrue(self.feed["serbia"]["namesRepaired"])
        self.assertNotIn("private", str(self.feed))
        self.assertNotIn("@", str(self.feed))
        saved = copy.deepcopy(self.feed)
        self.refresh()
        self.assertEqual(self.feed, saved)
        self.source.rs_groups.side_effect = Waiting()
        self.refresh()
        self.assertEqual(self.feed, saved)
        self.assertEqual(merge_seed({"posts":[]}, self.feed)["serbia"], self.feed["serbia"])
        self.source.rs_groups.side_effect = None
        self.group["rezultati"] = [self.row("Vozač Test", "dnf", "10:30")]
        last = self.refresh()
        self.assertEqual((last["status"], last["finishers"]), ("entered", 0))
        self.assertEqual(last["publishedOn"], first["publishedOn"])
        self.assertEqual(self.feed["serbia"]["events"][0]["riders"], [["Vozač Test", "DNF"]])

    def test_same_day_two_events_and_short_non_brevet(self):
        self.group["rezultati"] = [self.row("Prvi Vozač", "finisher", "10:40")]
        other = copy.deepcopy(self.group)
        other["brevet"]["id"] = "ice-2"
        short = copy.deepcopy(self.group)
        short["brevet"].update(id="short", distanca_km=100)
        sheets = public_sheets([self.group, other, short], [])
        self.assertEqual(len(sheets), 2)
        self.assertEqual(sheet_status(self.event, sheets, self.day)["finishers"], 1)
        event = dict(self.event)
        del event["serbiaId"]
        self.assertIsNone(sheet_status(event, sheets, self.day))
        self.day = self.event["date"]
        self.assertEqual(self.refresh()["finishers"], 1)

    def test_import_keeps_confirmation_without_publishing_certificate(self):
        self.group["rezultati"] = [
            dict(self.row("Ivo Ivić", "finisher", "08:45"), homologation_number="301234567"),
            dict(self.row("Jana Test", "finisher", "09:00"), homologation_number=None),
            dict(self.row("Oto Test", "dns"), homologation_number="308765432"),
        ]
        sheet, = public_sheets([self.group], [])
        self.assertTrue(sheet["homologationsChecked"])
        self.assertEqual(sheet["homologatedRiders"], ["Ivo Ivić"])
        self.assertEqual(sheet["riders"], [["Ivo Ivić", "8:45"], ["Jana Test", "9:00"], ["Oto Test", "DNS"]])
        self.assertNotIn("301234567", str(sheet))
        self.assertNotIn("308765432", str(sheet))
        self.assertNotIn("@", str(sheet))

        del self.group["rezultati"][1]["homologation_number"]
        legacy, = public_sheets([self.group], [])
        self.assertFalse(legacy["homologationsChecked"])
        self.assertEqual(legacy["homologatedRiders"], ["Ivo Ivić"])

    def test_historical_name_encoding_and_aliases_count_one_finish(self):
        self.assertEqual(repair_serbian_name("Ä\x90uriÄ‡ MILOÅ"), "Miloš Đurić")
        self.assertEqual(repair_serbian_name("MiloŠ Trajković"), "MiloŠ Trajković")
        self.assertEqual(repair_serbian_name("ÄŒUBRILO MILOÅ\xa0"), "ČUBRILO MILOŠ")
        self.group["rezultati"] = [
            self.row("Jovan Å½IVKOVIÄ†", "finisher", "9:45"),
            self.row("Živković Jovan", "finisher", "9:45"),
            self.row("Jovan ŽIVKOVIĆ", "finisher", "9:45"),
            self.row("Ivan Matić", "finisher", "9:40"),
            self.row("Ivan Malić", "finisher", "10:00"),
        ]
        aliases = {"živković jovan": "Jovan Živković"}
        sheets = public_sheets([self.group], [], aliases)
        self.assertEqual(sheets[0]["riders"], [
            ["Jovan Živković", "9:45"], ["Ivan Matić", "9:40"], ["Ivan Malić", "10:00"]
        ])
        self.assertEqual(sheet_status(self.event, sheets, self.day)["finishers"], 3)
