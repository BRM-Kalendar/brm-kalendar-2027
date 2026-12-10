import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from permanents import CATALOGUES, refresh, update


class PermanentTests(unittest.TestCase):
    url = 'https://randonneurscroatie.hr/brm/permanent-200-km-proba/'
    checked = '2026-12-10T12:41:00Z'

    def fetch(self, content):
        listing = f'<div class="decm-events-details"><h4><a href="{self.url}">Permanent – 200 km Proba</a></h4></div>'
        detail = f'<h1>Permanent – 200 km Proba</h1><div><h4>Homologacije</h4><div class="et_pb_toggle_content">{content}</div></div>'
        return {CATALOGUES['HR']:listing, self.url:detail}.__getitem__

    def test_empty_then_confirmed(self):
        empty = refresh('HR', {}, self.checked, self.fetch(''))
        self.assertEqual(empty['routes'][0]['results'], [])
        table = ('<table><tr><th>Ime i prezime</th><th>Datum</th><th>Vrijeme</th><th>Status</th></tr>'
                 '<tr><td>Vozač Test</td><td>10.12.2026.</td><td>10:23</td><td>Potvrđeno</td></tr>'
                 '<tr><td>Drugi Vozač</td><td>10.12.2026.</td><td></td><td>DNF</td></tr></table>')
        live = refresh('HR', empty, self.checked, self.fetch(table))
        self.assertEqual(list(map(list, live['routes'][0]['results'])), [['2026-12-10','Vozač Test','10:23']])
        with self.assertRaisesRegex(ValueError, 'Previously confirmed'):
            refresh('HR', live, self.checked, self.fetch(''))
        with self.assertRaisesRegex(ValueError, 'Unrecognised'):
            refresh('HR', live, self.checked, self.fetch('<img src="rezultati.png">'))

    def test_incomplete_slovenian_index(self):
        with self.assertRaisesRegex(ValueError, 'Incomplete Slovenian catalogue'):
            refresh('SI', {}, self.checked, lambda _: 'Najdenih 38 permanentnih brevetov')

    def test_failed_country_keeps_its_success_time(self):
        old = {'checkedAt':self.checked, 'routes':[{'url':self.url,'results':[]}]}
        new = {'checkedAt':'2026-12-10T18:41:00Z','routes':[]}
        with patch('permanents.refresh', side_effect=[ValueError('incomplete'), new]):
            result = update({'HR':old}, {}, new['checkedAt'])
        self.assertEqual(result['HR'], {**old, 'failedAt':new['checkedAt']})
        self.assertEqual(result['SI'], new)
