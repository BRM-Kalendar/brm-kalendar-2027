import contextlib
import datetime as dt
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import sync
from changes import compare


class DailyCalendarTest(unittest.TestCase):
    def due(self, checked, moment):
        return sync.sources_due(checked, dt.datetime.fromisoformat(moment))

    def test_local_day_and_delayed_start(self):
        for day, opening in [('2026-12-06', 6), ('2026-06-06', 5)]:
            with self.subTest(day=day):
                before = f'{day}T{opening - 1:02}:59:59Z'
                on_time = f'{day}T{opening:02}:15:00Z'
                self.assertEqual(self.due({}, before), set())
                self.assertEqual(self.due({'checkedAt': before}, on_time), {'ACP', 'LRM'})
                self.assertEqual(self.due({'checkedAt': on_time}, f'{day}T19:00:00Z'), {'LRM'})
                self.assertEqual(self.due({'checkedAt': on_time, 'lrmCheckedAt': on_time},
                                          f'{day}T19:00:00Z'), set())
        previous = {'checkedAt': '2026-12-05T22:59:59Z', 'lrmCheckedAt': None}
        self.assertEqual(self.due(previous, '2026-12-06T15:00:00Z'), {'ACP', 'LRM'})

    def test_comparison_history_and_reordering(self):
        result = {'sourceHistory': {}}
        rows = [{'c': 'HR', 'date': '2027-01-02'}, {'c': 'SI', 'date': '2027-01-03'}]
        for when, data, expected, last in [
            ('first', rows, 'baseline', None), ('second', rows[::-1], 'unchanged', None),
            ('third', rows[:1], 'changed', 'third'), ('fourth', rows[:1], 'unchanged', 'third')
        ]:
            sync.record_source_check(result, 'ACP', data, when)
            status = result['sourceHistory']['ACP']
            self.assertEqual((status['comparison'], status['changedAt']), (expected, last))
        sync.record_source_check(result, 'LRM', rows, 'fourth')
        self.assertIsNone(result['sourceHistory']['LRM']['changedAt'])

    def test_lrm_succeeds_when_acp_is_unavailable(self):
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work)
            before, after, lrm = (folder / name for name in ('old.json', 'new.json', 'lrm.csv'))
            old = {'checkedAt': '2026-11-30T06:09:00Z', 'events': [],
                   'sourceHistory': {'ACP': {'fingerprint': 'previous'}}}
            before.write_text(json.dumps(old))
            lrm.write_text('Country,Date,Distance,Event name,Town,Organizer\n'
                           f'Croatia,{sync.SEASON}-05-01,1200,Test brevet,Zagreb,RC\n')
            args = ['sync.py', '--input', str(before), '--output', str(after), '--lrm-fixture', str(lrm)]
            with patch.object(sys, 'argv', args), patch.object(sync, 'read_acp', side_effect=OSError()), \
                    contextlib.redirect_stdout(io.StringIO()):
                sync.main()
            new = json.loads(after.read_text())
            self.assertEqual((new['acpStatus'], new['lrmStatus']), ('failed', 'success'))
            self.assertEqual(new['checkedAt'], old['checkedAt'])
            self.assertEqual(new['sourceHistory']['ACP'], old['sourceHistory']['ACP'])
            changes = compare(old, new)['changes']
            self.assertEqual(changes[new['events'][0]['id']]['at'], new['lrmCheckedAt'])

    def test_lrm_failure_preserves_its_last_success(self):
        old = {'events': [], 'lrmCheckedAt': '2026-11-30T06:09:00Z',
               'sourceHistory': {'LRM': {'fingerprint': 'previous'}}}
        with tempfile.NamedTemporaryFile() as invalid_csv, contextlib.redirect_stdout(io.StringIO()):
            new = sync.run_lrm(dict(old), old, invalid_csv.name)
        self.assertEqual(new['lrmStatus'], 'failed')
        self.assertEqual(new['lrmCheckedAt'], old['lrmCheckedAt'])
        self.assertEqual(new['sourceHistory'], old['sourceHistory'])
