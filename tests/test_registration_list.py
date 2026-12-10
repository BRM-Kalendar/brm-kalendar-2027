import base64
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch, MagicMock
from bs4 import BeautifulSoup
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from monitor import croatian_list_count

class CroatianRegistrationListTest(unittest.TestCase):
    def count(self,rows,heading='Popis prijavljenih'):
        page='https://randonneurscroatie.hr/brm/test/'
        endpoint=page.split('/brm/')[0]+'/wp-admin/admin-ajax.php?action=wp_ajax_ninja_tables_public_action&target_action=get-all-data&table_id=123&skip_rows=0&limit_rows=0'
        config='window.ninja_table_instance_0='+json.dumps({'data_request_url':endpoint})+';'
        script=base64.b64encode(config.encode()).decode()
        soup=BeautifulSoup(f'<div class="et_pb_toggle"><h4 class="et_pb_toggle_title">{heading}</h4>'
              '<table class="ninja_footable" data-footable_id="123" data-ninja_table_instance="ninja_table_instance_0"></table>'
              f'</div><script src="data:text/javascript;base64,{script}"></script>','html.parser')
        with patch('monitor.robots_allow',return_value=True),patch('monitor.S.get') as fetch:
            result=MagicMock(status_code=200)
            result.iter_content.return_value=[json.dumps(rows).encode()]
            fetch.return_value.__enter__.return_value=result
            return croatian_list_count(soup,page)

    def test_counts_only_the_labelled_list(self):
        row={'rbr':1,'ime':'A','prezime':'B'}
        self.assertEqual(self.count([row]),1)
        self.assertEqual(self.count([]),0)
        self.assertIsNone(self.count([row],'Rezultati'))
        self.assertIsNone(self.count([row,row]))
        self.assertIsNone(self.count({'error':'unavailable'}))
