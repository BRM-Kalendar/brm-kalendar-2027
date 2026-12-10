"""Public, conservative organizer monitor; no sign-in, no form submission.
Publishes sidecar snapshots, never replaces ACP data. Only a unique date/town/distance
match on a trusted organizer page can attach a registration link automatically.
"""
import argparse,base64,binascii,csv,datetime as dt,hashlib,io,json,re,unicodedata,time,urllib.robotparser
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urlparse,urljoin,urldefrag,parse_qs,unquote
import requests,pycountry
import serbia
from bs4 import BeautifulSoup
from organizer_overrides import correction, apply as apply_override
ROOT=Path(__file__).parent
LRM='https://www.randonneursmondiaux.org/59-Calendar.html?langue=EN'
CSV='https://docs.google.com/spreadsheets/d/e/2PACX-1vRU8adejamxip0ue6pMMGgRjPDNrboJp6SWYlf_k7HmhLyXSjEIMqOetBS5MSiRHZ96r9K7nzgtU9uc/pub?gid=1480200001&single=true&output=csv'
SOURCES={'HR':['https://randonneurscroatie.hr/kalendar/','https://randonneurscroatie.hr/'],'SI':['https://www.randonneurs.si/brevets/','https://www.randonneurs.si/'],'RS':['https://www.randonneurs-serbia.rs/'],'BA':['https://www.randonneurs-srpska-bih.com/kalendar','https://www.randonneurs-srpska-bih.com/','https://www.bhardultrarace.com/'],'MK':['https://web.facebook.com/RandonneursMacedonia'],'HU':['https://www.brmhungary.hu/rendezvenyek/','https://www.brmhungary.hu/'],'AT':['https://randonneurs-austria.at/'],'FR':['https://www.paris-brest-paris.org/en/','https://www.paris-brest-paris.org/en/registration/','https://www.paris-brest-paris.org/en/get-ready/'],'IT':['https://1001migliaitalia.it/1001-miglia-2028/'],'GB':['https://londonedinburghlondon.com/enter']}
MAJOR=json.loads((ROOT/'major-events.json').read_text())
REGION=set('HR SI RS BA MK HU AT'.split()); UA='BRMCalendarMonitor/4.3 (public event links only)'; S=requests.Session();S.headers['User-Agent']=UA
now=lambda:dt.datetime.now(dt.timezone.utc).isoformat()
def norm(x):return ' '.join(re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFKD',str(x).casefold()) if not unicodedata.combining(c))).split())
def host(u):return (urlparse(u).hostname or '').removeprefix('www.')
def safe(u):
 try:return isinstance(u,str) and urlparse(u).scheme=='https' and bool(host(u)) and not urlparse(u).username and not urlparse(u).password and urlparse(u).port in (None,443)
 except (ValueError,TypeError):return False
def parse_date(x):
 for fmt in ('%Y-%m-%d','%d/%m/%Y','%d.%m.%Y','%d-%m-%Y','%d/%b/%Y','%d-%b-%Y','%d %b %Y','%d %B %Y','%m/%d/%Y'):
  try:return dt.datetime.strptime(x.strip(),fmt).date().isoformat()
  except ValueError:pass
 return None
CODES={norm(v):c.alpha_2 for c in pycountry.countries for v in (c.name,c.alpha_2,c.alpha_3,getattr(c,'official_name',c.name),getattr(c,'common_name',c.name))};CODES.update({'uk':'GB','england':'GB','scotland':'GB','wales':'GB','usa':'US','south korea':'KR','taiwan':'TW','russia':'RU','macedonia':'MK','bih':'BA','bosnia herzegovina':'BA','vietnam':'VN','czech republic':'CZ','hong kong':'HK','slo':'SI','cro':'HR','iran':'IR','bolivia':'BO','venezuela':'VE','tanzania':'TZ','moldova':'MD'})
ALIASES={'c':{'country','pays','nation'},'date':{'date','start date','event date','start','date of event'},'k':{'distance','distance km','km','length','length km','distance in km'},'name':{'event','event name','name','brevet','brevet name','ride name','name of event','ride','event title'},'t':{'town','city','start location','location','start town','start city','place','venue','starting town','starting city','starting place','starting location','start from','start'},'p':{'organizer','organiser','contact','contact person','organizer name','organiser name','club','organizer contact','organiser contact','contact name'},'page':{'website','web site','event website','event link','url','web','link'},'route':{'route','roadmap','gpx','route link'},'reg':{'registration','registration link','entry link'},'elev':{'elevation','elevation gain','denivele','climbing','ascent','elevation m','elevation gain m','climbing m','ascent m','total ascent','total elevation gain','total ascent m','vertical gain','vertical gain m'}}
def parse_lrm(text):
 rows=list(csv.reader(io.StringIO(text.lstrip('\ufeff'))));out=[];review=[]
 for i,r in enumerate(rows[:25]):
  ix={k:j for k,vs in ALIASES.items() for j,h in enumerate(r) if norm(h) in vs}
  if {'c','date','k','name'}<=ix.keys():break
 else:raise ValueError('Unrecognized LRM CSV header')
 for row in rows[i+1:]:
  get=lambda k:row[ix[k]].strip() if k in ix and ix[k]<len(row) else ''
  if not get('c') or not get('date'):continue
  c=CODES.get(norm(get('c')));d=parse_date(get('date'));m=re.fullmatch(r'(\d{3,5})(?:\.0+)?(?:km)?',re.sub(r'[,\s]','',get('k')),re.I);k=int(m[1]) if m else 0
  if not c or not d or not get('name') or not 1200<=k<=20000:
   review.append({'country':get('c'),'date':get('date'),'name':get('name'),'reason':'unrecognized or incomplete row'});continue
  n=get('name');town=get('t') or n;eid='world:'+hashlib.sha256(repr((c,d,norm(n),norm(town),k)).encode()).hexdigest()[:24]
  e={'id':eid,'c':c,'date':d,'k':k,'t':town,'p':get('p') or n,'lrmName':n,'type':'lrm','surface':'unknown','source':'LRM','lrmConfirmed':True,'lrmSource':LRM}
  for f in ('page','route','reg'):
   if safe(get(f)):e[f]=get(f)
  if e.get('reg'):e['registrationInfo']=e.pop('reg') # LRM link may be general; don't assert direct form
  v=get('elev');
  if re.fullmatch(r'[\d,\s]+(?:\s*m)?',v):e['elev']=int(re.sub(r'\D','',v));e['elevSource']='LRM'
  out.append(e)
 if not out:raise ValueError('No usable LRM rows')
 return out,review

def merge_world(old,rows):
 result={e['id']:e for e in old.get('events',[])}
 for e in MAJOR:result[e['id']]={**result.get(e['id'],{}),**e}
 for e in rows:
  n=norm(e.get('lrmName',''));major=next((m for m in MAJOR if m['c']==e['c'] and m['date'][:4]==e['date'][:4] and ((m['major']=='pbp' and 'paris brest paris' in n) or (m['major']=='lel' and 'london edinburgh london' in n) or (m['major']=='miglia' and '1001 miglia' in n))),None)
  if major:
   result[major['id']].update(lrmConfirmed=True,lrmSource=LRM);continue
  similar=[x for x in result.values() if x.get('source')=='LRM' and x['c']==e['c'] and x['date'][:4]==e['date'][:4] and norm(x.get('lrmName',''))==n and norm(x['t'])==norm(e['t'])]
  if len(similar)==1 and (similar[0]['date']==e['date'] or (e.get('page') and e['page']==similar[0].get('page') and len(urlparse(e['page']).path.strip('/').split('/'))>=2 and len([z for z in rows if z.get('page')==e['page']])==1)):
   e['id']=similar[0]['id']
   if similar[0]['date']!=e['date']:e['previousDate']=similar[0]['date'];e['changedAt']=now()
  result[e['id']]={**result.get(e['id'],{}),**e}
 return sorted(result.values(),key=lambda e:(e['date'],e['id']))
ROBOTS={}
def robots_allow(u):
 if host(u) not in ROBOTS:
  try:
   root=f'https://{urlparse(u).netloc}/robots.txt';rr=S.get(root,timeout=8,allow_redirects=False);rp=urllib.robotparser.RobotFileParser();rp.parse(rr.text.splitlines() if rr.status_code==200 else []);ROBOTS[host(u)]=rp if rr.status_code in (200,404,410) else False
  except requests.RequestException:ROBOTS[host(u)]=False
 rp=ROBOTS[host(u)]
 return rp is not False and rp.can_fetch(UA,u)

def croatian_list_count(soup, page):
 if host(page)!='randonneurscroatie.hr':return None
 tables=[]
 for heading in soup.select('.et_pb_toggle_title'):
  if norm(heading.get_text(' ',strip=True))=='popis prijavljenih':
   tables.extend(heading.parent.select('table.ninja_footable[data-footable_id][data-ninja_table_instance]'))
 if len(tables)!=1:return None
 table=tables[0];table_id=table['data-footable_id'];instance=table['data-ninja_table_instance']
 if not table_id.isdigit() or not re.fullmatch(r'ninja_table_instance_\d+',instance):return None
 for script in soup.find_all('script'):
  raw=script.string or ''
  src=script.get('src','')
  if src.startswith('data:text/javascript;base64,'):
   try:raw=base64.b64decode(src.split(',',1)[1],validate=True).decode('utf-8')
   except (ValueError,binascii.Error):continue
  block=re.search(r'window\.'+re.escape(instance)+r'\s*=\s*(\{[^;]*?)(?:;|$)',raw)
  if not block:continue
  match=re.search(r'"data_request_url"\s*:\s*("(?:[^"\\]|\\.)*")',block[1])
  if not match:continue
  try:url=json.loads(match[1])
  except ValueError:continue
  parsed=urlparse(url);query=parse_qs(parsed.query)
  if not safe(url) or parsed.netloc!=urlparse(page).netloc or parsed.path!='/wp-admin/admin-ajax.php':continue
  if any(query.get(k)!=[v] for k,v in {'action':'wp_ajax_ninja_tables_public_action','target_action':'get-all-data',
                                          'table_id':table_id,'skip_rows':'0','limit_rows':'0'}.items()):continue
  if not robots_allow(url):
   # WordPress permits this specific public AJAX URL inside its disallowed admin directory.
   # urllib.robotparser uses the first match; respect the most specific applicable rule here.
   rp=ROBOTS.get(host(url))
   if not rp:return None
   group=next((x for x in rp.entries if x.applies_to(UA)),rp.default_entry)
   rules=[r for r in group.rulelines if r.applies_to(parsed.path+'?'+parsed.query)] if group else []
   if not rules or not max(rules,key=lambda r:(len(r.path),r.allowance)).allowance:return None
  try:
   with S.get(url,timeout=12,allow_redirects=False,stream=True) as response:
    if response.status_code!=200:return None
    content=bytearray()
    for chunk in response.iter_content(65536):
     content.extend(chunk)
     if len(content)>2_000_000:return None
    rows=json.loads(content)
  except (requests.RequestException,ValueError):return None
  if not isinstance(rows,list):return None
  numbers=set()
  for row in rows:
   if not isinstance(row,dict):return None
   marker=str(row.get('rbr','')).strip()
   if not marker.isdigit() or not row.get('ime') or not row.get('prezime') or marker in numbers:return None
   numbers.add(marker)
  return len(numbers)
 return None

def fetch(u,allowed):
 if not safe(u) or host(u) not in allowed or not robots_allow(u):return None
 try:
  time.sleep(.35);r=S.get(u,timeout=12,allow_redirects=False,stream=True)
  if r.is_redirect:
   loc=urljoin(u,r.headers.get('Location',''));r.close();return None if host(loc)!=host(u) or not safe(loc) else fetch_one(loc)
  if r.status_code!=200:r.close();return None
  return read_html(r)
 except requests.RequestException:return None

def read_html(r):
 with r:
  if 'html' not in r.headers.get('Content-Type','').lower():return None
  b=bytearray()
  for chunk in r.iter_content(65536):
   b.extend(chunk)
   if len(b)>2_000_000:return None
  return BeautifulSoup(bytes(b),'html.parser')
def fetch_one(u):
 try:return read_html(S.get(u,timeout=12,allow_redirects=False,stream=True))
 except requests.RequestException:return None

# Full numeric or local-language written dates. Require exact distance and town.
MONTHS=[
 'january jan sijecanj sijecnja sij januar januara januarja januarja januarja januarij januari janner jaenner janv gennaio gennaioja januar januari januarjanuari januar januarja januarius januar januara januarja januarjanuar janar',
 'february feb veljaca veljace velj februar februara februarja febbraio fevrier februarij februar februarius februar februarja februari',
 'march mar ozujak ozujka ozu mart marta marec marca marz maerz marzo mars marcius',
 'april apr travanj travnja tra april aprila aprile avril aprilis',
 'may maj maja svibanj svibnja svi mai maggio majus',
 'june jun lipanj lipnja lip jun juna junij junija juni juin giugno junius',
 'july jul srpanj srpnja srp jul jula julij julija juli juillet luglio julius',
 'august aug kolovoz kolovoza kol avgust avgusta august augusta agosto aout augusztus',
 'september sep rujan rujna ruj septembar septembra september septembra settembre septembre szeptember',
 'october oct listopad listopada lis oktobar oktobra oktober oktobra ottobre octobre oktober',
 'november nov studeni studenoga studenog stu novembar novembra november novembra novembre',
 'december dec prosinac prosinca pro decembar decembra december decembra dicembre decembre']
# Hungarian month names and transliterated Macedonian are also accepted.
for i,x in enumerate(['januar januari','februar','marcius','aprilis','majus','junius','julius','augusztus','szeptember','oktober','november','december']):MONTHS[i]+=' '+x
for i,x in enumerate(['јануари','февруари','март','април','мај','јуни','јули','август','септември','октомври','ноември','декември']):MONTHS[i]+=' '+x

MONTHS[0]+=' januar'; MONTHS[1]+=' februar'; MONTHS[2]+=' marec'; MONTHS[5]+=' junij'; MONTHS[6]+=' julij'; MONTHS[7]+=' avgust'; MONTHS[11]+=' december'; MONTHS[3]+=' apr'; MONTHS[4]+=' maj'; MONTHS[5]+=' jun'; MONTHS[6]+=' jul'; MONTHS[7]+=' augusztus'; MONTHS[8]+=' szept'; MONTHS[9]+=' okt'; MONTHS[10]+=' nov'; MONTHS[11]+=' dec'

def has_date(d,text):
 raw=unicodedata.normalize('NFKD',text.casefold());raw=''.join(c for c in raw if not unicodedata.combining(c))
 y,m,day=d.year,d.month,d.day
 if re.search(r'(?<!\d)'+str(y)+r'[-./]\s*0?'+str(m)+r'[-./]\s*0?'+str(day)+r'(?!\d)',raw):return True
 if re.search(r'(?<!\d)0?'+str(day)+r'\s*[./-]\s*0?'+str(m)+r'\s*[./-]\s*'+str(y)+r'(?!\d)',raw):return True
 names='|'.join(re.escape(x) for x in set(MONTHS[m-1].split()))
 return bool(re.search(r'(?<!\d)0?'+str(day)+r'\.?\s+(?:'+names+r')\.?\s+'+str(y)+r'(?!\d)',raw) or re.search(r'(?<!\d)'+str(y)+r'\.?\s+(?:'+names+r')\.?\s+0?'+str(day)+r'(?!\d)',raw) or re.search(r'\b(?:'+names+r')\.?\s+0?'+str(day)+r',?\s+'+str(y)+r'(?!\d)',raw))

def matches(e,text):
 d=dt.date.fromisoformat(e['date']);town=norm(re.sub(r'\s*\(.*\)','',e['t']));n=norm(text)
 if len(town)<3 or not re.search(r'\b'+re.escape(town)+r'\b',n) or not has_date(d,text):return False
 distances={float(e['k'])}
 actual=e.get('actual')
 if isinstance(actual,(int,float)) and actual>0:distances.add(float(actual))
 for m in re.finditer(r'(?<![\d.,])(\d{2,5}(?:[.,]\d+)?)\s*(?:km\b|kilomet\w*)',text,re.I):
  try:
   if float(m[1].replace(',','.')) in distances:return True
  except ValueError:pass
 return any(float(m[1]) in distances for m in re.finditer(r'\b(?:BRM|LRM)\s*[- ]?\s*(\d{2,5})(?![\d.,])',text,re.I))
REG=re.compile(r'\b(prijav\w*|registr\w*|anmeld\w*|inscri\w*|iscri\w*|nevez\w*|register|entry form|enter now)\b',re.I)
def registration_candidates(soup,page):
 out=set()
 for a in soup.select('a[href], iframe[src]'):
  label=' '.join([a.get_text(' ',strip=True),a.get('title',''),a.get('aria-label','')]);u=urldefrag(urljoin(page,a.get('href') or a.get('src') or ''))[0];p=urlparse(u)
  if not safe(u):continue
  path=p.path.strip('/')
  isform=(host(u)=='forms.gle' and len(path)>5 or host(u)=='docs.google.com' and '/forms/' in p.path and '/viewform' in p.path or host(u) in {'form.jotform.com','forms.office.com'} and len(path)>5)
  specific=(host(u)==host(page) and len(path.split('/'))>=2 and re.search(r'registr|prijav|entry|anmeld|iscri|nevez',path,re.I))
  if not (isform or specific):continue
  # A generic label (e.g. LINKA) on a form is acceptable only in a short
  # registration-specific text block. Never infer it from the whole page.
  block=a.find_parent(['p','li','label','td'])
  context=block.get_text(' ',strip=True) if block else ''
  if len(context)>450:context=''
  evidence=label if REG.search(label) else context if isform else ''
  if not REG.search(evidence) or re.search(r'newsletter|mailing list|alert|notifi|login|log in|rules|regulations|pravila|upute|informacij|izjav|waiver|anket|survey|feedback',label+' '+context,re.I):continue
  out.add(u)
 return sorted(out)

def registration(soup,page):
 out=registration_candidates(soup,page);return out[0] if len(out)==1 else None

def registration_state(soup,page):
 n=norm(soup.get_text(' ',strip=True));out=registration_candidates(soup,page)
 # Only explicit current statements on a uniquely matched event page.
 closed=r'\b(?:prijave su zatvorene|prijave zatvorene|prijave so zaprte|prijave zaprte|registracija je zatvorena|registration (?:is )?closed|entries (?:are )?closed|entry closed|anmeldung geschlossen|anmeldungen geschlossen|iscrizioni chiuse|inscriptions fermees|nevezes lezart)\b'
 opened=r'\b(?:prijave su otvorene|prijave otvorene|prijave so odprte|prijave odprte|registration (?:is )?open|entries (?:are )?open|anmeldung geoffnet|iscrizioni aperte|inscriptions ouvertes|nevezes nyitva)\b'
 if re.search(closed,n):return 'closed',None
 if len(out)>1:return 'ambiguous',None
 if not out:return 'missing',None
 return ('open' if re.search(opened,n) else 'link'),out[0]

def update_entry(old,page,stamp,soup):
 status,r=registration_state(soup,page);new={**old,'page':page,'source':page,'checkedAt':stamp,'regState':status}
 if r:new['reg']=r
 else:
  if old.get('reg'):new['previousReg']=old['reg']
  new.pop('reg',None)
 if (old.get('page'),old.get('reg'),old.get('regState'))!=(new.get('page'),new.get('reg'),new.get('regState')):new['changedAt']=stamp
 return new

def announced(soup,url,c):
 # Accept structured, dated, explicitly labelled brevet announcements only.
 # Unstructured listings remain a review queue, not invented calendar rows.
 out=[]
 for script in soup.select('script[type="application/ld+json"]'):
  try:z=json.loads(script.string or script.get_text())
  except (ValueError,TypeError):continue
  queue=z if isinstance(z,list) else [z]
  for x in list(queue):
   if isinstance(x,dict) and isinstance(x.get('@graph'),list):queue+=x['@graph']
  for x in queue:
   if not isinstance(x,dict):continue
   ty=x.get('@type',[]);ty=[ty] if isinstance(ty,str) else ty
   if not any(str(v).endswith('Event') for v in ty):continue
   name=str(x.get('name','')); d=parse_date(str(x.get('startDate',''))[:10]);loc=x.get('location',{});loc=loc if isinstance(loc,dict) else {};addr=loc.get('address',{});addr=addr if isinstance(addr,dict) else {};town=addr.get('addressLocality') or loc.get('name');org=x.get('organizer',{});org=org if isinstance(org,dict) else {};contact=org.get('name') or host(url)
   m=re.search(r'(?<!\d)(200|300|400|600|1000|1[2-9]\d{2}|2\d{3})\s*km\b',name,re.I)
   if not (d and d>=dt.date.today().isoformat() and isinstance(town,str) and len(town)>2 and m and re.search(r'\b(brm|brevet|lrm|randonn)',name,re.I)):continue
   k=int(m[1]);eid='org:'+hashlib.sha256(repr((c,d,k,norm(town),norm(name))).encode()).hexdigest()[:24]
   e={'id':eid,'c':c,'date':d,'k':k,'t':town,'p':str(contact),'name':name,'type':'lrm' if k>=1200 else 'brm','surface':'unknown','source':'organizer','organizerAnnounced':True,'page':url}
   if 'EventCancelled' in str(x.get('eventStatus','')):e['cancelled']=True
   out.append(e)
 return out

def page_key(u):
 p=urlparse(u);return (host(u),unicodedata.normalize('NFC',unquote(p.path)).rstrip('/') or '/',p.query)
def is_archive(u,label,today):
 path=urlparse(u).path.lower()
 # Calendar month archives, historical year links, results and participant lists.
 if re.search(r'/20\d{2}(?:/(?:0[1-9]|1[0-2]))?/?$',path):return True
 n=norm(path+' '+label)
 if re.search(r'\b(?:starterlisten?\w*|finisher\w*|ergebnisse|results|resultati|rezultati|rezultat\w*|homologacije|arhiv\w*|archive\w*|galerij\w*|permanent\w*|newsletter|ruckblick|bericht\w*)\b',n):return True
 years=[int(x) for x in re.findall(r'(?<!\d)(20\d{2})(?!\d)',unquote(u)+' '+label)]
 if years and max(years)<today.year:return True
 # Slovenian detail slugs identify individual editions; old-year pages in
 # a previous year's calendar may still contain future December events, so
 # only reject older explicit years here. Known future URLs are exempt.
 # Explicit past date in URL slug; avoid treating publication dates in paths as event dates.
 slug=path.rstrip('/').split('/')[-1]
 for m in re.finditer(r'(?<!\d)(\d{1,2})[.-](\d{1,2})[.-](20\d{2})(?!\d)',slug):
  try:
   if dt.date(int(m[3]),int(m[2]),int(m[1]))<today:return True
  except ValueError:pass
 return False

def event_url(u,c):
 # Explicit adapters for known organiser website structures.  Unknown pages
 # do not become event detail pages merely because the URL contains "brevet".
 if not safe(u):return False
 h=host(u);p=unquote(urlparse(u).path).strip('/').lower();q=parse_qs(urlparse(u).query)
 if c=='HR' and h=='randonneurscroatie.hr':return bool(re.fullmatch(r'brm/[^/]+',p))
 if c=='SI' and h=='randonneurs.si':return p=='brevet-detail' and bool(q.get('slug',[''])[0])
 if c=='HU' and h=='brmhungary.hu':return bool(re.fullmatch(r'rendezvenyek/[^/]+',p))
 if c=='BA' and h=='randonneurs-srpska-bih.com':return bool(re.match(r'najava[-/]',p))
 if c=='BA' and h=='bhardultrarace.com':return p=='cp/about-bhard'
 if c=='AT' and h=='randonneurs-austria.at':
  return bool(re.fullmatch(r'(?:brevet-\d{3,4}-?km(?:-[a-z0-9-]+)?|\d{3,4}-?km-(?:brevet|kaernten)(?:-[a-z0-9-]+)?)',p)) and not re.search(r'jubilaeum|finisher|starter|ehrungen|abschlussbrevet|20[012]\d|\d{1,2}-\d{1,2}-\d{2,4}',p)
 # No generic news, FAQ, rules, result lists or login pages. Major events
 # retain their curated official information links; individual forms require
 # a separately verified source. Serbia uses a dynamic registration UI.
 return False

def fair_batch(pages,checks,limit=60):
 # Known event-specific links first. Give each country a turn in each phase.
 # Then inspect discovered detail pages, oldest/unseen first. No arbitrary
 # per-country filler to consume the full budget.
 result=[]
 for rank in (0,1):
  buckets={}
  for u,m in pages.items():
   if m['rank']==rank:buckets.setdefault(m['c'],[]).append(u)
  for c,us in buckets.items():
   us.sort(key=lambda u:(pages[u].get('date','9999') if rank==0 else '',checks.get(u,''),u))
  while len(result)<limit and any(buckets.values()):
   for c in sorted(buckets):
    if buckets[c] and len(result)<limit:result.append(buckets[c].pop(0))
 return result

def event_body(soup):
 # Copy the DOM: keep the event content, remove navigation/related sections
 # but do not accidentally cut the form from the main event page.
 body=BeautifulSoup(str(soup.body or soup),'html.parser')
 for el in list(body.select('nav, footer, aside, style, script, .related-posts, .related-events, .wp-block-latest-posts, .et_pb_menu, .wp-block-navigation, .menu, #main-header, #main-footer')):
  if el.parent is not None:el.decompose()
 for h in list(body.select('h1,h2,h3,h4,h5,h6')):
  if h.parent is None:continue
  if norm(h.get_text(' ',strip=True)) in {'sljedeci breveti','prihodnji breveti','upcoming brevets','related events','related posts','next brevets','weitere brevets','ahnliche beitrage'}:
   # Related events are normally last in the event content. Remove the
   # containing widget only when it is a dedicated widget; otherwise
   # remove subsequent siblings at the heading's own level.
   for sib in list(h.next_siblings):
    if getattr(sib,'name',None):sib.decompose()
    else:sib.extract()
   h.decompose()
 return body

def distance_matches(e,text):
 distances={float(e['k'])}
 if isinstance(e.get('actual'),(float,int)):distances.add(float(e['actual']))
 vals=[]
 for m in re.finditer(r'(?<![\d.,])(\d{2,5}(?:[.,]\d+)?)\s*(?:[- ]?km?\b|kilomet\w*)|\b(?:BRM|LRM)\s*[- ]?(\d{2,5})(?![\d.,])',text,re.I):
  try:vals.append(float((m[1] or m[2]).replace(',','.')))
  except ValueError:pass
 return any(x in distances for x in vals)

def town_matches(e,text):
 t=norm(re.sub(r'\s*\(.*\)','',e['t']));n=norm(text)
 aliases={('AT','st georgen im attergau'):['st georgen','sankt georgen'],('AT','haid'):['haid'],('HR','toplice sv martin'):['toplice sv martin','sveti martin','sv martin'],('HR','ivanic grad'):['ivanic grad'],('BA','samac'):['samac']}
 return any(len(v)>=3 and re.search(r'\b'+re.escape(v)+r'\b',n) for v in [t]+aliases.get((e['c'],t),[]))

def page_has_identity(e,body,known=False):
 # The complete event page can mention places along the route. Require the
 # event title and a date/distance/town in the introductory area for newly
 # discovered pages. For an exact URL in the authoritative calendar, permit
 # evidence from the whole event body (town/organiser may be in a later box).
 txt=body.get_text(' ',strip=True);head=' '.join(h.get_text(' ',strip=True) for h in body.select('h1,h2')[:3]); intro=txt[:2600]
 if not known and not (re.search(r'brevet|brm|lrm|randonn|b-hard|fl.che',head,re.I) or distance_matches(e,head)):return False
 d=dt.date.fromisoformat(e['date'])
 if known:
  return has_date(d,txt) and distance_matches(e,txt) and (town_matches(e,txt) or (len(norm(e.get('p','')))>5 and norm(e['p']) in norm(txt)))
 return has_date(d,intro) and distance_matches(e,head+' '+intro) and town_matches(e,intro)

def verified_reg(body,page,e):
 # The calendar already carries an exact event/form pairing from a previous
 # enrichment. Confirm that the exact form URL is present on the official
 # event page; do not accept an unrelated existing URL or generic link.
 existing=e.get('reg','');candidates=set(registration_candidates(body,page))
 x=correction(e)
 if x:candidates.discard(x['fields'].get('registrationInfo'))
 for el in body.select('a[href],iframe[src]'):
  u=urldefrag(urljoin(page,el.get('href') or el.get('src') or ''))[0]
  if not safe(u):continue
  p=urlparse(u);form=(host(u)=='forms.gle' and len(p.path.strip('/'))>5 or host(u)=='docs.google.com' and '/forms/' in p.path and ('/viewform' in p.path or '/formResponse' not in p.path and 'embedded=true' in p.query) or host(u) in {'form.jotform.com','forms.office.com'} and len(p.path.strip('/'))>5)
  label=el.get_text(' ',strip=True)
  if not form:continue
  ctx=[]
  for par in list(el.parents)[:4]:
   if not getattr(par,'name',None):continue
   x=par.get_text(' ',strip=True)
   if len(x)<=800:ctx.append(x)
  # A link labelled LINKA may be in a div beneath a separate heading.
  evidence=' '.join([label]+ctx)
  if re.search(r'newsletter|waiver|survey|anket|feedback|izjav[aeu]|anketa',label,re.I):continue
  if u==existing or REG.search(evidence):candidates.add(u)
 # Do not accept an arbitrary form if several different forms are present.
 n=norm(body.get_text(' ',strip=True))
 if re.search(r'\b(?:prijave su zatvorene|prijave zatvorene|prijave so zaprte|prijave zaprte|registration (?:is )?closed|entries (?:are )?closed|anmeldung geschlossen|nevezes lezart)\b',n):return 'closed',None
 if len(candidates)>1:return 'ambiguous',None
 if not candidates:return 'missing',None
 r=next(iter(candidates))
 return ('open' if host(r) in {'forms.gle','docs.google.com','form.jotform.com','forms.office.com'} and re.search(r'\b(?:prijave su otvorene|prijave otvorene|prijave so odprte|prijave odprte|registration (?:is )?open|entries (?:are )?open)\b',n) else 'link'),r

def croatian_registration_window(body,page,form,event_date,checked_at):
 # Dates in the route description and start-control hours are unrelated to entry.
 if host(page)!='randonneurscroatie.hr' or not form:return {}
 for link in body.select('a[href]'):
  if urldefrag(urljoin(page,link['href']))[0]!=form:continue
  block=link.find_parent(['p','li','td'])
  if not block:continue
  text=block.get_text(' ',strip=True)
  match=re.search(r'\b(?:prijaviti se možete|možete se prijaviti|prijave su (?:otvorene|moguće)|otvorene su prijave)\s+do\s+(?:(?:ponedjeljka|utorka|srijede|četvrtka|petka|subote|nedjelje)\s*,?\s*)?(\d{1,2})\.\s*(\d{1,2})\.\s*(20\d\d)\.?(?:\s+(?:do\s+|u\s+)?(\d{1,2}):(\d{2}))?',text,re.I)
  if not match or re.search(r'\b(?:ne možete|nije moguće|nisu otvorene|moći ćete|otvaraju se|odgođene)\b',text,re.I):continue
  day,month,year,hour,minute=match.groups()
  try:
   deadline=dt.datetime(int(year),int(month),int(day),int(hour or 23),int(minute or 59),tzinfo=ZoneInfo('Europe/Zagreb'))
  except ValueError:continue
  if deadline.date()>dt.date.fromisoformat(event_date):continue
  active=dt.datetime.fromisoformat(checked_at.replace('Z','+00:00')) < deadline+dt.timedelta(minutes=1)
  fields={'regClose':deadline.date().isoformat(),'regCloseTimezone':'Europe/Zagreb','regState':'open' if active else 'closed'}
  if hour is not None:fields['regCloseTime']=deadline.strftime('%H:%M')
  return fields
 return {}

def form_identity(u):
 p=urlparse(u); m=re.fullmatch(r'/forms/d/(?:e/)?([^/]+)/(?:viewform|formResponse)/?',p.path)
 if host(u)=='docs.google.com' and m:return ('google',m[1])
 return ('url',urldefrag(u)[0]) if safe(u) else None

def follow_confirmed_registration(e,body,page,allowed):
 """Only the exact confirmed organizer info page and exact embedded form.
 Verify the published form without submitting a registration.
 """
 x=correction(e)
 if not x:return None
 info=x['fields'].get('registrationInfo'); expected=x['registration'].get('reg')
 if not info or not expected or host(info)!=host(page) or page_key(page)!=page_key(x['fields']['page']):return None
 if not any(page_key(urljoin(page,a['href']))==page_key(info) for a in body.select('a[href]')):return None
 status,_=registration_state(body,page)
 if status=='closed':return ('closed',None,info)
 soup=fetch(info,allowed)
 if soup is None:return ('unavailable',None,info)
 b=event_body(soup); status,_=registration_state(b,info)
 if status=='closed':return ('closed',None,info)
 matches=set(); others=set()
 for el in b.select('a[href],iframe[src]'):
  u=urljoin(info,el.get('href') or el.get('src') or '')
  if host(u) not in {'docs.google.com','forms.gle','form.jotform.com','forms.office.com'}:continue
  if form_identity(u)==form_identity(expected):matches.add(u)
  elif host(u)!='docs.google.com' or '/forms/' in urlparse(u).path:others.add(u)
 if not matches or others:return ('unconfirmed',None,info)
 n=norm(b.get_text(' ',strip=True))+' '+norm(body.get_text(' ',strip=True))
 opened=bool(re.search(r'\b(?:prijave su otvorene|prijave otvorene|prijave so odprte|prijave odprte|registration (?:is )?open|entries (?:are )?open)\b',n))
 if form_identity(expected)[0]=='google':
  form_page=fetch(expected,{'docs.google.com'})
  if form_page is None and not opened:return ('unavailable',None,info)
  if form_page is not None:
   text=form_page.get_text(' ',strip=True)
   if re.search(r'no longer accepting responses|ne prihva[ćč]a više odgovore|više ne (?:prima|prihvaća) odgovore',text,re.I):
    return ('closed',None,info)
   form=next((f for f in form_page.select('form[action]') if form_identity(urljoin(expected,f['action']))==form_identity(expected)),None)
   if form is not None:
    text=form.get_text(' ',strip=True)
    enabled=any((el.get('type')=='submit' or norm(el.get_text(' ',strip=True)) in {'submit','posalji','oddaj','send'}) and not el.has_attr('disabled') and el.get('aria-disabled')!='true' for el in form.select('input[type=submit],button,[role=button]'))
    choices=form.select('[role=radio][data-value],[role=option][data-value],option')
    # Google renders its initial form controls disabled until its viewer starts.
    # An event offered by the live viewer must also appear in its published form configuration.
    config=next((x.get_text() for x in form_page.select('script') if 'var FB_PUBLIC_LOAD_DATA_ =' in x.get_text()),'')
    labels=[]
    for el in choices:
     label=el.get('data-value') or el.get_text(' ',strip=True)
     initialized=el.get('aria-disabled')!='true' or (el.has_attr('jscontroller') and json.dumps(label,ensure_ascii=False) in config)
     if initialized and not el.has_attr('disabled'):labels.append(label)
    # Match the town, date and distance in the same option.
    if enabled and any(has_date(dt.date.fromisoformat(e['date']),label) and town_matches(e,label) and distance_matches(e,label) for label in (labels if choices else [text])):
     return ('open',expected,info)
 return ('open' if opened else 'link',expected,info)

def save_entry(old,page,stamp,status,r=None,kind=None):
 # checkedAt is an attempt; regVerifiedAt is evidence for the last positive match.
 new={**old,'page':page,'source':page,'checkedAt':stamp,'pageVerified':True}
 if r:
  new.update(reg=r,regKind=kind or 'direct',regState=status,regVerifiedAt=stamp)
 elif status=='closed':
  if old.get('reg'):new['previousReg']=old['reg']
  new.pop('reg',None);new.pop('regKind',None);new.pop('regVerifiedAt',None);new['regState']='closed'
 else:
  # Missing or ambiguous markup is not evidence of withdrawal. Preserve a
  # previous link, but explicitly mark it unconfirmed, never as freshly open.
  if old.get('reg') and not old.get('regVerifiedAt') and old.get('regState') in ('link','open'):
   new['regVerifiedAt']=old.get('checkedAt')
  if old.get('regState')!='closed':new['regState']='unconfirmed'
  new['lastObservation']=status
 if r or status=='closed':new.pop('lastObservation',None)
 if any(old.get(k)!=new.get(k) for k in ('page','reg','regState','regKind')):new['changedAt']=stamp
 return new

def update_registration_news(previous, entry, stamp):
 # Preserve the first confirmed opening when later checks close the form.
 opened=(previous.get('regOpenedAt')
         or (previous.get('regState')=='open' and previous.get('regVerifiedAt'))
         or (entry.get('regState')=='open' and entry.get('regVerifiedAt')))
 if opened:entry['regOpenedAt']=opened
 fields=[k for k in ('time','startLocation','actual','elev','route','fee','regOpen','regOpenTime','regClose','regCloseTime','endDate','cancelled')
         if entry.get(k) not in (None,'') and entry[k]!=previous.get(k)]
 if entry.get('regState')=='closed' and previous.get('regState') in ('open','link'):
  fields.append('regState')
 if fields:
  entry.update(newsAt=stamp,newsFields=fields,
               newsBefore={k:previous.get(k) for k in fields},newsAfter={k:entry.get(k) for k in fields})
 else:
  for k in ('newsAt','newsFields','newsBefore','newsAfter'):
   if k in previous:entry[k]=previous[k]

def slovenia_fields(body,page,e):
 # Read only the event page after identity is confirmed. Dates use labels,
 # not arbitrary dates in long route descriptions or related-event lists.
 if host(page)!='randonneurs.si':return {}
 txt=body.get_text(' ',strip=True); out={}
 def labelled_date(labels):
  m=re.search(labels+r'\s*:?\s*(\d{1,2})\.\s*([\wčšž]+)\.?\s*(20\d{2})(?:\s+(\d{1,2}:\d{2}))?',txt,re.I)
  if not m:return None,None
  word=norm(m[2]); months=[i for i,x in enumerate(MONTHS,1) if word in x.split()]
  if len(months)!=1:return None,None
  try:return dt.date(int(m[3]),months[0],int(m[1])).isoformat(),m[4]
  except ValueError:return None,None
 for key,labels in [('regOpen',r'Odprtje prijav'),('regClose',r'Zaključek prijav'),('endDate',r'Zaključek(?!\s+prijav)')]:
  d,tm=labelled_date(labels)
  if d:
   out[key]=d
   if key in ('regOpen','regClose') and tm:
    out[key+'Time']=tm.zfill(5);out[key+'Timezone']='Europe/Ljubljana'
 d,tm=labelled_date(r'Štart')
 if d==e['date'] and tm:out['time']=tm
 m=re.search(r'Razdalja\s+(\d{2,5}(?:[.,]\d+)?)\s*km',txt,re.I)
 if m:
  val=float(m[1].replace(',','.'))
  if e['k']<=val<=e['k']*1.25:out['actual']=val
 m=re.search(r'Višinska razlika\s+([\d .\u00a0]+)\s*m\b',txt,re.I)
 if m:
  val=int(re.sub(r'\D','',m[1]))
  if 0<val<40000:out.update(elev=val,elevSource='Randonneurs Slovenija')
 m=re.search(r'Časovna omejitev\s+(\d{1,3})h\s*(\d{1,2})m',txt,re.I)
 if m and int(m[2])<60:out['timeLimit']=f'{int(m[1])}:{int(m[2]):02d}'
 m=re.search(r'Cena breveta:\s*(\d+(?:[.,]\d{1,2})?)\s*€',txt,re.I)
 if m:out['fee']=m[1]+' €'
 routes=set()
 for a in body.select('a[href]'):
  u=urljoin(page,a['href']); p=urlparse(u)
  if safe(u) and host(u)=='ridewithgps.com' and re.fullmatch(r'/routes/\d+/?',p.path):routes.add('https://ridewithgps.com'+p.path.rstrip('/'))
 if len(routes)==1:out.update(route=next(iter(routes)),routeKind='direct')
 return out

AT_FORM='https://randonneurs-austria.at/anmeldung'
def austria_rows(soup):
 # Extract small, row-local matches from the official shared form; never
 # combine a date from one option with the distance of a different one.
 # Text extraction works on labels and on a compact form-line in a div.
 lines=[]
 for el in soup.select('label, option, li, p, span, div, tr'):
  t=el.get_text(' ',strip=True)
  if 12<=len(t)<=180 and re.search(r'\bbrevet\s+\d{3,4}\s*km',t,re.I) and re.search(r'\d{1,2}\.\d{1,2}\.20\d{2}',t):lines.append(t)
 for t in soup.get_text('\n',strip=True).splitlines():
  if 12<=len(t)<=180 and re.search(r'\bbrevet\s+\d{3,4}\s*km',t,re.I):lines.append(t)
 return list(dict.fromkeys(lines))

def austria_match(e,rows):
 if e['c']!='AT':return None
 d=dt.date.fromisoformat(e['date']);k=int(e['k']);town=norm(e['t']);matched=[]
 for row in rows:
  dates=re.findall(r'(?<!\d)\d{1,2}\.\d{1,2}\.20\d{2}(?!\d)',row)
  ds=re.findall(r'\bbrevet\s+(\d{3,4})\s*km',row,re.I)
  if len(dates)!=1 or len(ds)!=1 or int(ds[0])!=k or not has_date(d,row):continue
  n=norm(row);town_ok=town_matches(e,row) or (town=='haid' and 'abschlussbrevet muhl4tel' in n)
  if town_ok:matched.append(row)
 if not matched:return None
 # Nested elements can repeat the same option text. A sold-out indication
 # in any of the same exact event's rows takes precedence.
 if any(re.search(r'ausgebucht|geschlossen|sold out',x,re.I) for x in matched):return 'closed'
 return 'link'

def clean_prior(entries,events):
 # Drop previously misattached FAQ/PBP/news etc. An absent event is kept
 # untouched (historical personal records are independent of this sidecar).
 byid={e['id']:e for e in events}
 for eid,z in list(entries.items()):
  e=byid.get(eid)
  if not e:continue
  if e['c']=='RS' and z.get('serbiaId'):continue
  u=z.get('page','')
  if u and not event_url(u,e['c']) and not (e['c']=='AT' and page_key(u)==page_key(AT_FORM)):
   entries.pop(eid,None)

def main():
 a=argparse.ArgumentParser();a.add_argument('--calendar',required=True);a.add_argument('--directory',required=True);a.add_argument('--lrm-fixture');a.add_argument('--no-web',action='store_true');args=a.parse_args();d=Path(args.directory);d.mkdir(parents=True,exist_ok=True)
 load=lambda f,default:json.loads((d/f).read_text()) if (d/f).exists() else default
 world=load('international.json',{'schema':1,'events':MAJOR});reg=load('registrations.json',{'schema':1,'entries':{}});calendar=json.loads(Path(args.calendar).read_text());stamp=now()
 try:
  text=Path(args.lrm_fixture).read_text() if args.lrm_fixture else None
  if text is None and not args.no_web:
   r=S.get(CSV,timeout=25);r.raise_for_status();text=r.text
  if text is not None:
   rows,review=parse_lrm(text);world.update(events=merge_world(world,rows),checkedAt=stamp,review=review,status='success');print('Worldwide LRM',len(rows),'review',len(review))
 except Exception as exc:world.update(status='failed',lastError=str(exc)[:300]);print('LRM retained',exc)
 world['events']=merge_world(world,[])
 if not args.no_web:
  allowed={host(u) for urls in SOURCES.values() for u in urls}
  today=dt.date.today();events=[apply_override(dict(e)) for e in calendar['events']+world['events'] if e['date']>=today.isoformat()]
  pages={};review=[];entries=reg['entries'];ann={x['id']:x for x in reg.get('events',[])}
  previous_entries={eid:dict(row) for eid,row in entries.items()}
  clean_prior(entries,events)
  roots={page_key(u) for urls in SOURCES.values() for u in urls};seen_keys={};known={};skipped=0;excluded=0;root_checks={}
  def add_page(u,c,rank,date='9999'):
   if not safe(u) or host(u) not in allowed or page_key(u) in roots or not event_url(u,c):return
   u=urldefrag(u)[0];key=page_key(u);old=seen_keys.get(key)
   if old:
    if rank<pages[old]['rank']:pages[old]['rank']=rank;pages[old]['date']=date
    return
   seen_keys[key]=u;pages[u]={'c':c,'rank':rank,'date':date}
  for e in events:
   old=entries.get(e['id'],{}); urls=list(dict.fromkeys([e.get('page',''),old.get('page','')]))
   for u in urls:
    if safe(u) and host(u) in allowed and event_url(u,e['c']):
     bucket=known.setdefault(page_key(u),[])
     if not any(x['id']==e['id'] for x in bucket):bucket.append(e)
     add_page(u,e['c'],0,e['date'])
  for c,urls in SOURCES.items():
   for u in urls:
    if 'facebook.com' in host(u):root_checks[u]='manual social network';review.append({'page':u,'reason':'manual review: social network'});continue
    soup=fetch(u,allowed);root_checks[u]='ok' if soup is not None else 'unavailable or robots policy'
    if soup is None:review.append({'page':u,'reason':'source unavailable or robots policy'});continue
    if c=='RS':continue  # Najave is populated by the public announcements feed.
    for candidate in announced(soup,u,c):
     similar=[e for e in events if e['c']==candidate['c'] and e['date']==candidate['date'] and e['k']==candidate['k'] and norm(e['t'])==norm(candidate['t'])]
     if similar:continue
     candidate.pop('page',None);candidate['clubWeb']=u;old=ann.get(candidate['id'],{});candidate['announcedAt']=old.get('announcedAt',stamp);ann[candidate['id']]=candidate
    for el in soup.select('a[href]'):
     link=urldefrag(urljoin(u,el['href']))[0];txt=el.get_text(' ',strip=True)
     if not safe(link) or host(link)!=host(u):continue
     if page_key(link) not in known and is_archive(link,txt,today):skipped+=1;continue
     if not event_url(link,c):excluded+=1;continue
     add_page(link,c,1)
  checks=reg.get('pageChecks',{});checks=checks if isinstance(checks,dict) else {};checks={u:v for u,v in checks.items() if u in pages and isinstance(v,str)}
  batch=fair_batch(pages,checks,59);success=0;found=0;shared=0;matched=0;per_country={};confirmed=set();checked_ids=set()
  for u in batch:
   c=pages[u]['c'];per_country[c]=per_country.get(c,0)+1;checks[u]=stamp
   soup=fetch(u,allowed)
   if soup is None:review.append({'page':u,'reason':'event page unavailable; previous data retained'});continue
   success+=1;body=event_body(soup);own=known.get(page_key(u),[])
   # Known exact URLs are stronger than broad full-page term matches, but
   # still require evidence of the correct event. Unknown detail pages must
   # have a unique match in their introductory content, not the whole site.
   pool=own if own else [e for e in events if e['c']==c]
   hits=[e for e in pool if page_has_identity(e,body,bool(own))]
   # Some organizer announcements put the start date in the page title.
   if not hits and len(own)==1 and correction(own[0]) and soup.title:
    title=soup.title.get_text(' ',strip=True)
    if town_matches(own[0],title) and has_date(dt.date.fromisoformat(own[0]['date']),title) and distance_matches(own[0],body.get_text(' ',strip=True)):
     hits=own
   if len(hits)!=1:
    candidates=announced(soup,u,c)
    for candidate in candidates:
     similar=[e for e in events if e['c']==candidate['c'] and e['date']==candidate['date'] and e['k']==candidate['k'] and norm(e['t'])==norm(candidate['t'])]
     if similar:continue
     if len(candidates)!=1:candidate.pop('page',None);candidate['clubWeb']=u
     old=ann.get(candidate['id'],{});candidate['announcedAt']=old.get('announcedAt',stamp);ann[candidate['id']]=candidate
     if len(candidates)==1 and page_has_identity(candidate,body):hits=[candidate]
   if len(hits)!=1:
    review.append({'page':u,'reason':'event identity not confirmed in event content','candidateIds':[e['id'] for e in own]});continue
   e=hits[0];eid=e['id'];matched+=1;old=entries.get(eid,{})
   if not old.get('reg') and old.get('regState')!='closed' and safe(e.get('reg')):old={**old,'reg':e['reg']}
   if eid in checked_ids:continue
   checked_ids.add(eid)
   if c=='AT':
    # The route detail page is distinct from Austria's common registration.
    # Do not erase a shared form merely because the detail page lacks it.
    if old.get('regKind')=='shared':new={**old,'page':u}
    else:new=save_entry(old,u,stamp,'missing')
   else:
    status,r=verified_reg(body,u,e)
    follow=follow_confirmed_registration(e,body,u,allowed)
    if follow:
     status,r,reg_source=follow
     if status=='unavailable':
      review.append({'page':reg_source,'reason':'registration form unavailable; previous verification retained'})
      continue
    if c=='SI' and status in ('missing','ambiguous'):
     # Match an existing official form URL if it is the unique labelled registration link.
     exact=[]
     for a in soup.select('a[href],iframe[src]'):
      link=urldefrag(urljoin(u,a.get('href') or a.get('src') or ''))[0]
      if safe(link) and link==e.get('reg') and host(link) in {'forms.gle','docs.google.com'} and REG.search(a.get_text(' ',strip=True)+' '+a.get('aria-label','')+' '+a.get('title','')):exact.append(link)
     if exact and status=='missing':status,r='link',exact[0]
    # B-HARD portal covers different event categories; a shared portal
    # does not qualify as a specific direct form.
    window=croatian_registration_window(body,u,r,e['date'],stamp) if c=='HR' and r else {}
    if window:
     status=window['regState']
     if status=='closed':r=None
    new=save_entry(old,u,stamp,status,r)
    if window:
     new.update(window)
     if 'regCloseTime' not in window:new.pop('regCloseTime',None)
    if follow:
     new.update(regSource=reg_source,registrationInfo=reg_source)
     for f in ('regClose','regCloseTime','regCloseTimezone'):
      if e.get(f):new[f]=e[f]
    if c=='HR':
     count=croatian_list_count(soup,u)
     if count is not None:new['registrationList']={'count':count,'checkedAt':stamp,'source':u}
    if c=='SI':new.update(slovenia_fields(soup,u,e))
    if r:confirmed.add(eid)
   entries[eid]=new
  # Separate Austria shared-form adapter: only exact per-option matches.
  per_country['AT']=per_country.get('AT',0)+1
  form=fetch(AT_FORM,allowed)
  if form is not None:
   success+=1;rows=austria_rows(form)
   for e in events:
    status=austria_match(e,rows)
    if not status:continue
    eid=e['id'];old=entries.get(eid,{});detail=old.get('page') or e.get('page')
    if not detail or not event_url(detail,'AT'):detail=AT_FORM
    new=save_entry(old,detail,stamp,status,AT_FORM if status=='link' else None,'shared');new['source']=AT_FORM;new['pageVerified']=detail!=AT_FORM
    entries[eid]=new;shared+=int(status=='link')
  else:review.append({'page':AT_FORM,'reason':'shared form unavailable; previous data retained'})
  if root_checks.get(serbia.HOME)=='ok':
   per_country['RS']=1
   try:
    if not robots_allow(serbia.LIST_URL):raise ValueError('robots policy or unavailable')
    response=S.get(serbia.LIST_URL,timeout=12,allow_redirects=False)
    if response.status_code!=200:raise ValueError(f'HTTP {response.status_code}')
    bundled=json.loads((ROOT/'organizer_overrides.json').read_text())['serbiaAnnouncements']
    prior={**bundled,**entries}
    updates,skipped_rs=serbia.read_listing(response.json(),[e for e in events if e['c']=='RS'],prior,stamp)
   except (requests.RequestException,ValueError,TypeError,KeyError,AttributeError) as exc:
    root_checks[serbia.HOME]='Najave unavailable'
    review.append({'page':serbia.HOME,'reason':'Public announcements unavailable; previous data retained: '+str(exc)[:120]})
   else:
    review.extend(skipped_rs)
    for eid,entry in updates.items():
     if entry['regState']=='open':confirmed.add(eid);matched+=1
    entries.update(updates);success+=1;root_checks[serbia.HOME]='Najave checked'
  for eid,entry in entries.items():
   if entry.get('checkedAt')==stamp:
    update_registration_news(previous_entries.get(eid,{}),entry,stamp)
  changed=sum(1 for entry in entries.values() if entry.get('newsAt')==stamp and entry.get('newsFields'))
  found=len(confirmed)
  reg['events']=list(ann.values());reg.update(cursor=0,pageChecks=checks,byCountry=per_country,archiveSkipped=skipped,excludedPages=excluded,eligiblePages=len(pages),sourceChecks=root_checks,attemptedAt=stamp,status='success' if success else 'failed',review=review,scanned=success,changed=changed,found=found,shared=shared,matched=matched,attempted=len(batch)+1+int('RS' in per_country),monitorVersion='4.3');print('Organiser pages',success,'/',reg['attempted'],'direct links',found,'shared form events',shared,'matched pages',matched,'changes',changed,'review',len(review));print('Eligible pages',len(pages),'archive links skipped',skipped,'non-event links skipped',excluded,'by country',json.dumps(per_country,sort_keys=True));print('Source checks',json.dumps(root_checks,ensure_ascii=False))
  if success:reg['checkedAt']=stamp
 for name,z in [('international.json',world),('registrations.json',reg)]: (d/name).write_text(json.dumps(z,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
