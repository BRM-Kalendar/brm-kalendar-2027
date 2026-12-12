import unittest
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from datetime import datetime
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from croultra import ZONE, update, validate, refresh, SEED


class EntriesTest(unittest.TestCase):
    def setUp(self):
        self.rows = [dict(number=i, category='SOLO – 6 HOURS', country='HR',
                          name=f'Vozač {i}', year=1980, age_group='50−', team='', sex='M') for i in range(1, 6)]

    def test_official_age_group(self):
        rows = [dict(self.rows[0], year=1977, age_group='50−'),
                dict(self.rows[1], year=1977, age_group='50+', sex='F')]
        self.assertEqual([r['ageGroup'] for r in validate({'rows': rows})], ['M50-', 'F50+'])
        with self.assertRaises(ValueError):
            validate({'rows': [dict(self.rows[0], age_group='')]})

    def test_incomplete(self):
        for rows in [[], self.rows[1:], self.rows + [self.rows[0]],
                     [dict(self.rows[0], category='TEAM of 4 – 24 HOURS', team='Test')]]:
            with self.assertRaises(ValueError):
                validate({'rows': rows})

    def test_changed_counts(self):
        rows = validate({'rows': self.rows})
        self.assertNotIn('year', rows[0])
        def at(day, hour):
            return datetime(2027, 5, day, hour, tzinfo=ZONE)
        first = update({}, rows, at(1, 19))
        morning = update(first, rows[:4], at(2, 7))
        evening = update(morning, rows, at(2, 19))
        self.assertEqual(len(evening['history']), 2)
        summary = evening['history']['2027-05-02']
        self.assertEqual((summary['added'], summary['removed'], summary['total']), (1, 1, 5))
        self.assertEqual(update(evening, rows, at(3, 7))['history'], evening['history'])
        with self.assertRaises(ValueError):
            update(evening, rows, at(1, 7))

    def test_keep_snapshot(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        before = json.dumps(update({},validate({'rows':self.rows}),datetime(2026,1,1,tzinfo=ZONE))).encode()
        destination = Path(directory.name) / SEED.name
        destination.write_bytes(before)
        with patch('croultra.download', side_effect=OSError('unavailable')):
            with self.assertRaises(OSError):
                refresh(destination)
        with patch('croultra.download', side_effect=[self.rows[:1], self.rows[:2]]):
            with self.assertRaises(ValueError):
                refresh(destination)
        self.assertEqual(destination.read_bytes(), before)


if __name__ == '__main__':
    unittest.main()
