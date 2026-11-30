"""Administrator-confirmed corrections. Preserve event IDs and newer registration observations."""
import json, re, unicodedata
from pathlib import Path
from datetime import datetime, timezone
DB=Path(__file__).with_name('organizer_overrides.json')
OVERRIDES=json.loads(DB.read_text(encoding='utf-8'))['overrides']
def norm(s):return ' '.join(re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFKD',str(s).casefold()) if not unicodedata.combining(c))).split())
def correction(e):
 for x in OVERRIDES:
  m=x['match']
  if all(e.get(k, 'brm' if k=='type' else None)==m[k] for k in ('c','date','k','type')) and norm(e.get('p',''))==norm(m['p']) and norm(e.get('t','')) in {norm(t) for t in m['towns']}:return x
 return None
def stamp(v):
 try:
  x=datetime.fromisoformat(str(v).replace('Z','+00:00'));return x.replace(tzinfo=timezone.utc) if x.tzinfo is None else x
 except (ValueError,TypeError):return datetime.min.replace(tzinfo=timezone.utc)
def apply(e):
 x=correction(e)
 if not x:return e
 # Correct town and verified organizer information; never overwrite the public ID.
 e.update(x['fields'])
 if max(stamp(e.get('regVerifiedAt')),stamp(e.get('regCheckedAt'))) < stamp(x['confirmedAt']) or not e.get('regState'):
  e.update(x['registration'])
 return e
if __name__=='__main__':
 db=json.loads(DB.read_text(encoding='utf-8'))
 (DB.parent.parent/'docs'/'organizer-overrides.js').write_text('/* Generated from scripts/organizer_overrides.json; do not edit separately. */\nwindow.BRM_ORGANIZER_OVERRIDES='+json.dumps(db,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
