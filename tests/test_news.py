import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from changes import compare
from monitor import update_registration_news


class NewsTest(unittest.TestCase):
    def test_calendar_keeps_start_times_across_id_change(self):
        old={'events':[{'id':'old','time':'07:00'}]}
        new={'events':[{'id':'new','time':'08:00'}],'idAliases':{'old':'new'},
             'checkedAt':'2026-12-04T06:00:00Z'}
        item=compare(old,new)['changes']['new']
        self.assertEqual((item['kind'],item['before']['time'],item['after']['time']),
                         ('changed','07:00','08:00'))

    def test_registration_check_keeps_last_time_change(self):
        old={'time':'07:00','regState':'link'}
        changed={'time':'08:00','regState':'open'}
        update_registration_news(old,changed,'first')
        self.assertEqual(changed['newsBefore'],{'time':'07:00'})
        self.assertEqual(changed['newsAfter'],{'time':'08:00'})
        repeat={'time':'08:00','regState':'open'}
        update_registration_news(changed,repeat,'second')
        self.assertEqual(repeat['newsAt'],'first')
        self.assertEqual(repeat['newsFields'],['time'])
