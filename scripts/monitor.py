"""Public, conservative organizer monitor; no sign-in, no form submission.
Publishes sidecar snapshots, never replaces ACP data. Only a unique date/town/distance
match on a trusted organizer page can attach a registration link automatically.
"""
import argparse,csv,datetime as dt,hashlib,io,json,re,unicodedata,time,urllib.robotparser
from pathlib import Path
from urllib.parse import urlparse,urljoin
import requests,pycountry
from bs4 import BeautifulSoup
ROOT=Path(__file__).parent
LRM='https://www.randonneursmondiaux.org/59-Calendar.html?langue=EN'
CSV='https://docs.google.com/spreadsheets/d/e/2PACX-1vRU8adejamxip0ue6pMMGgRjPDNrboJp6SWYlf_k7HmhLyXSjEIMqOetBS5MSiRHZ96r9K7nzgtU9uc/pub?gid=1480200001&single=true&output=csv'
SOURCES={'HR':['https://randonneurscroatie.hr/kalendar/','https://randonneurscroatie.hr/brm/'],'SI':['https://www.randonneurs.si/brevets/','https://www.randonneurs.si/'],'RS':['https://www.randonneurs-serbia.rs/'],'BA':['https://www.randonneurs-srpska-bih.com/','https://www.bhardultrarace.com/'],'MK':['https://web.facebook.com/RandonneursMacedonia'],'HU':['https://www.brmhungary.hu/'],'AT':['https://randonneurs-austria.at/'],'FR':['https://www.paris-brest-paris.org/en/','https://www.paris-brest-paris.org/en/registration/','https://www.paris-brest-paris.org/en/get-ready/'],'IT':['https://1001migliaitalia.it/1001-miglia-2028/'],'GB':['https://londonedinburghlondon.com/enter']}
MAJOR=json.loads((ROOT/'major-events.json').read_text())
REGION=set('HR SI RS BA MK HU AT'.split()); UA='BRMCalendarMonitor/4.1 (public event links only)'; S=requests.Session();S.headers['User-Agent']=UA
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
def fetch(u,allowed):
 if not safe(u) or host(u) not in allowed:return None
 if host(u) not in ROBOTS:
  try:
   root=f'https://{urlparse(u).netloc}/robots.txt';rr=S.get(root,timeout=8,allow_redirects=False);rp=urllib.robotparser.RobotFileParser();rp.parse(rr.text.splitlines() if rr.status_code==200 else []);ROBOTS[host(u)]=rp if rr.status_code in (200,404,410) else False
  except requests.RequestException:ROBOTS[host(u)]=False
 rp=ROBOTS[host(u)]
 if rp is False or not rp.can_fetch(UA,u):return None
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

def has_date(d,text):
 raw=unicodedata.normalize('NFKD',text.casefold());raw=''.join(c for c in raw if not unicodedata.combining(c))
 y,m,day=d.year,d.month,d.day
 if re.search(r'(?<!\d)'+str(y)+r'[-./]\s*0?'+str(m)+r'[-./]\s*0?'+str(day)+r'(?!\d)',raw):return True
 if re.search(r'(?<!\d)0?'+str(day)+r'\s*[./-]\s*0?'+str(m)+r'\s*[./-]\s*'+str(y)+r'(?!\d)',raw):return True
 names='|'.join(re.escape(x) for x in set(MONTHS[m-1].split()))
 return bool(re.search(r'(?<!\d)0?'+str(day)+r'\.?\s+(?:'+names+r')\.?\s+'+str(y)+r'(?!\d)',raw) or re.search(r'(?<!\d)'+str(y)+r'\.?\s+(?:'+names+r')\.?\s+0?'+str(day)+r'(?!\d)',raw) or re.search(r'\b(?:'+names+r')\.?\s+0?'+str(day)+r',?\s+'+str(y)+r'(?!\d)',raw))

def matches(e,text):
 d=dt.date.fromisoformat(e['date']);town=norm(re.sub(r'\s*\(.*\)','',e['t']));n=norm(text)
 # Distance may be the verified actual distance; do not use a tolerance.
 distances={str(e['k'])};actual=e.get('actual')
 if isinstance(actual,(int,float)) and actual==int(actual):distances.add(str(int(actual)))
 return len(town)>=3 and re.search(r'\b'+re.escape(town)+r'\b',n) and has_date(d,text) and bool(re.search(r'(?<!\d)(?:'+'|'.join(distances)+r')\s*(?:km|kilomet)',text,re.I))
REG=re.compile(r'\b(prijav\w*|registr\w*|anmeld\w*|inscri\w*|iscri\w*|nevez\w*|register|entry form|enter now)\b',re.I)
def registration_candidates(soup,page):
 out=set()
 for a in soup.select('a[href], iframe[src]'):
  label=' '.join([a.get_text(' ',strip=True),a.get('title',''),a.get('aria-label','')]);u=urljoin(page,a.get('href') or a.get('src') or '');p=urlparse(u)
  if not safe(u) or not REG.search(label) or re.search(r'newsletter|mailing list|alert|notifi|login|log in|rules|regulations|pravila|upute|informacij',label,re.I):continue
  path=p.path.strip('/')
  isform=(host(u)=='forms.gle' and len(path)>5 or host(u)=='docs.google.com' and '/forms/' in p.path and '/viewform' in p.path or host(u) in {'form.jotform.com','forms.office.com'} and len(path)>5)
  specific=(host(u)==host(page) and len(path.split('/'))>=2 and re.search(r'registr|prijav|entry|anmeld|iscri|nevez',path,re.I))
  if isform or specific:out.add(u)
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
  allowed={host(u) for urls in SOURCES.values() for u in urls};events=[e for e in calendar['events']+world['events'] if e['date']>=dt.date.today().isoformat()];pages={};review=[];entries=reg['entries'];ann={x['id']:x for x in reg.get('events',[])}
  # Scan trusted calendar listings for likely event pages and already known exact pages.
  for c,urls in SOURCES.items():
   for u in urls:
    if 'facebook.com' in host(u):review.append({'page':u,'reason':'manual review: social network'});continue
    soup=fetch(u,allowed)
    if soup is None:review.append({'page':u,'reason':'unavailable or robots policy'});continue
    for el in soup.select('a[href]'):
     link=urljoin(u,el['href']);txt=el.get_text(' ',strip=True)
     if safe(link) and host(link)==host(u) and len(urlparse(link).path.strip('/'))>5 and re.search(r'brm|brevet|randonn|miglia|\b\d{3,4}\s*km',txt+' '+link,re.I):pages.setdefault(link,c)
  for e in events:
   u=e.get('page','');
   if safe(u) and host(u) in allowed:pages[u]=e['c']
  # bounded rotating batch, priority for events with no known direct form
  urls=sorted(pages);start=int(reg.get('cursor',0))%max(1,len(urls));batch=(urls[start:]+urls[:start])[:60];success=0;changed=0;found=0
  for u in batch:
   soup=fetch(u,allowed)
   if soup is None:review.append({'page':u,'reason':'event page unavailable; previous data retained'});continue
   success+=1;main=soup.select_one('main, article') or soup;txt=main.get_text(' ',strip=True);hits=[e for e in events if e['c']==pages[u] and matches(e,txt)]
   # same event must match uniquely; generic calendar/listing pages never assigned
   if len(hits)!=1 or u in {v for urls in SOURCES.values() for v in urls}:
    candidates=announced(soup,u,pages[u])
    listing=u in {v for urls in SOURCES.values() for v in urls}
    for candidate in candidates:
     similar=[e for e in events if e['c']==candidate['c'] and e['date']==candidate['date'] and e['k']==candidate['k'] and norm(e['t'])==norm(candidate['t'])]
     if len(similar)==1:continue
     if similar:review.append({'page':u,'reason':'ambiguous event identity'});continue
     if listing or len(candidates)!=1:
      candidate.pop('page',None);candidate['clubWeb']=u
     old=ann.get(candidate['id'],{});candidate['announcedAt']=old.get('announcedAt',stamp);ann[candidate['id']]=candidate
     if not listing and len(candidates)==1 and matches(candidate,txt):
      prior=entries.get(candidate['id'],{});new=update_entry(prior,u,stamp,main);entries[candidate['id']]=new;changed+=int(new.get('changedAt')==stamp);found+=int(bool(new.get('reg')))
    if not hits:review.append({'page':u,'reason':'no unique date / distance / town match; manual review if needed'})
    continue
   e=hits[0];old=entries.get(e['id'],{});new=update_entry(old,u,stamp,main);entries[e['id']]=new;changed+=int(new.get('changedAt')==stamp);found+=int(bool(new.get('reg')))
  reg['events']=list(ann.values());reg.update(cursor=(start+len(batch))%max(1,len(urls)),attemptedAt=stamp,status='success' if success else 'failed',review=review,scanned=success,changed=changed,found=found,attempted=len(batch));print('Organiser pages',success,'/',len(batch),'direct links',found,'changes',changed,'review',len(review))
  if success:reg['checkedAt']=stamp
 for name,z in [('international.json',world),('registrations.json',reg)]: (d/name).write_text(json.dumps(z,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
