"""Rebuild the independent season feed. python scripts/europe.py CACHE_DIR [--refresh]
Requires requests and beautifulsoup4. Coordinates from GeoNames cities500 (CC BY 4.0).
"""
from pathlib import Path
import collections,datetime as dt,hashlib,html,json,re,sys,unicodedata,zipfile
from urllib.parse import urljoin,urlsplit
import requests
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1]);cache.mkdir(parents=True,exist_ok=True)
target=root/'docs/europe.json'
source='https://brevets.audax-club-parisien.com/controleur/api/brm_calendar.php'
it='https://www.audaxitalia.it/index.php?pg=calendario_brm_acp'
codes=dict(zip('allemagne austria belgium bulgaria czech_republic denmark estonia finland france greece hungary ireland italy latvia lithuania moldova poland portugal romania slovakia spain sweden switzerland the_netherlands ukraine united_kingdom'.split(),'DE AT BE BG CZ DK EE FI FR GR HU IE IT LV LT MD PL PT RO SK ES SE CH NL UA GB'.split()))
def clean(s):return ' '.join(html.unescape(s or '').split())
def norm(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s.casefold()).encode('ascii','ignore').decode())
def link(s):
 s=clean(s)
 if not s:return ''
 if '://' not in s:s='https://'+s
 try:
  u=urlsplit(s)
  if u.scheme in ['http','https'] and '.' in u.hostname and not re.search(r'[\s@]',u.netloc):return s
 except Exception:pass
 return ''
if '--refresh' in sys.argv:
 r=requests.post(source,data=dict(region='',distance='',departement='',startdate='2026-11-01',enddate='2027-10-31',pays='',action='search'),timeout=75)
 r.raise_for_status()
 if len(r.json())<3000:raise ValueError('Partial ACP season')
 (cache/'acp.json').write_bytes(r.content)
 for offset in ['',27,54,81]:
  try:
   r=requests.get(it+('&lim_brevetto='+str(offset) if offset else ''),timeout=30);r.raise_for_status()
   (cache/f'it{offset}.html').write_bytes(r.content)
  except requests.RequestException:pass
 if not (cache/'cities.zip').exists():
  r=requests.get('https://download.geonames.org/export/dump/cities500.zip',timeout=120);r.raise_for_status()
  (cache/'cities.zip').write_bytes(r.content)
italy=collections.defaultdict(list)
for path in cache.glob('it*.html'):
 for item in BeautifulSoup(path.read_bytes(),'html.parser').select('.br_cl0'):
  try:
   day,mo,yr=item.select_one('.br_data1').text.split()[:3]
   month='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split().index(mo.lower())+1
   key=(f'{day.zfill(2)}/{month:02}/20{yr[-2:]}',int(item.select_one('.br_km1').text.split()[0]))
   italy[key].append((norm(item.select_one('.br_org').text),clean(item.select_one('.br_comune').text),urljoin(it,item.select_one('a')['href'])))
  except (AttributeError,ValueError,TypeError):continue
base={(e['c'],e['date'],e['k']):e for e in json.loads((root/'docs/calendar-fallback.json').read_text())['events'] if e['c'] in ('AT','HU')}
raw=cache/'acp.json'
events=[];ids=collections.Counter()
for r in json.loads(raw.read_text()):
 c=codes.get(r['Pays'].lower().replace(' ','_'))
 if not c:continue
 date=dt.datetime.strptime(r['Date'],'%d/%m/%Y').date().isoformat()
 k=int(r['Distance']);club=clean(r['NomClub']);town=clean(r['Ville']);page=''
 if town.lower() in ('unknown','enter a start description'):town=''
 if c=='IT':
  aliases=dict(acmillenium='millenniumac',cicloamatorisommacampagna='cicloamatoriavissommacampagna',ciclisticabarreseepietrina='ciclisticabarreseasd',teamlabronicabike='labronicabiketeam',passolentour='passolentorovellasca',scbustogarolfo='bustogarolfoasd',wiroor='witoorsportasd',usnervianese='nervianese1919',ciclisticaisoladelliri='ciclisticaisolalirileoneteam',atlheticmerano='athleticclubmerano')
  name=aliases.get(norm(club),norm(club))
  found=[a for a in italy[r['Date'],k] if name and a[0] and (name in a[0] or a[0] in name)]
  if len(found)==1:_,town,page=found[0]
 if c=='AT':town={'Haid-Ansfelden':'Haid','St.Georgen i.A.':'St. Georgen im Attergau'}.get(town,town)
 legacy=base.get((c,date,k),{})
 key='eu:'+hashlib.sha256('|'.join([c,date,str(k),town,club]).encode()).hexdigest()[:20]
 ids[key]+=1
 e=dict(id=legacy.get('id',key+(':'+str(ids[key]) if ids[key]>1 else '')),c=c,t=town or club or c,p=clean(r['Contact']),date=date,k=k,type='brm',clubName=club,surface='unknown',source='ACP',internationalOnly=True)
 if not town:e['unknownTown']=True
 if link(r['SiteWeb']):e['clubWeb']=link(r['SiteWeb'])
 if link(r['RoadMap']):e['route']=link(r['RoadMap'])
 if page:e.update(page=page,pageVerified=True)
 if r['Denivele'] and 0<int(r['Denivele'])<35000:e.update(elev=int(r['Denivele']),elevSource='ACP')
 events.append(e)
def townkey(t):
 name=re.split(r'[,(/]',t)[0].strip()
 aliases={'Вараш':'Varash','Camrils':'Cambrils','Bucuresti':'Bucharest','DUNKERQUE':'Dunkirk',
   'München':'Munich','Ouistreham-Riva-Bella':'Ouistreham','Brussel':'Brussels','Antwerpen':'Antwerp',
   'Roma':'Rome','Barkarby':'Barkarby','Stuttgart Vaihingen':'Vaihingen','Buch SH':'Buch',
   'Haymarket Railway Station Edinburgh':'Edinburgh','Chalfont St Peter Community Centre':'Chalfont St Peter',
   'VESOUL Lac de Vaivre':'Vesoul','Bray Village Hall':'Bray','Cambridge central railway station':'Cambridge',
   'Cambridge central train station':'Cambridge','Upcycle Cafe':'Chepstow','Upcycle Café':'Chepstow',
   'Northallerton Scout & Guide Centre':'Northallerton','Alfreton House Rodgers Lane':'Alfreton',
   'Basingstoke Station':'Basingstoke','Chieveley Village Hall':'Chieveley','Gravesend Cyclopark Gravesend DA11 7NP':'Gravesend',
   'Poole Train Station':'Poole','Tewkesbury-High Street':'Tewkesbury','Wareham Scout Hut':'Wareham','Forres CC HQ Forres':'Forres'}
 return norm(aliases.get(name,name))
need={(e['c'],townkey(e['t'])) for e in events if not e.get('unknownTown')}
geo=collections.defaultdict(dict)
with zipfile.ZipFile(cache/'cities.zip') as f:
 for line in f.open('cities500.txt'):
  row=line.decode().split('\t');c=row[8]
  if c not in codes.values():continue
  for s in set(row[1:3]+row[3].split(',')[:12]):
   key=c,norm(s)
   if key in need:geo[key][row[0]]=(int(row[14]),float(row[4]),float(row[5]))
for e in events:
 matches=sorted(geo[e['c'],townkey(e['t'])].values(),reverse=True)
 if e['c'] in ('AT','HU') or e['t'] in ['Stuttgart Vaihingen','Buch SH'] or not matches or e.get('unknownTown'):continue
 if len(matches)>1 and matches[0][0]<5*matches[1][0]:
  if e['t'] not in ['Bucuresti','München','Salamanca','Roma (RM)','Antwerpen','Brussel','DUNKERQUE'] or matches[0][0]<100000:continue
 _,lat,lon=matches[0]
 e.update(lat=round(lat,4),lon=round(lon,4))
previous=json.loads(target.read_text()) if target.exists() else {}
old=collections.defaultdict(list);new=collections.defaultdict(list)
for e in previous.get('events',[]):old[e['c']].append(e)
for e in events:new[e['c']].append(e)
retained=[]
for c,rows in old.items():
 if len(new[c])<len(rows)*.75:
  new[c]=rows;retained.append(c)
events=sorted([e for rows in new.values() for e in rows],key=lambda e:(e['date'],e['c'],e['k'],e['t']))
assert len(new)==26 and len({e['id'] for e in events})==len(events) and len(events)>1800
out=dict(schema=1,season=2027,checkedAt=dt.datetime.fromtimestamp(raw.stat().st_mtime,dt.timezone.utc).isoformat(),retained=retained,events=events)
tmp=target.with_suffix('.tmp');tmp.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')));tmp.replace(target)
print(len(events),len(new),collections.Counter(e['c'] for e in events if e.get('unknownTown')),sum('lat' in e for e in events))
print(sorted(set(e['c']+':'+e['t'] for e in events if 'lat' not in e and not e.get('unknownTown')))[:110])
