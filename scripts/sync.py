"""Conservative public-calendar adapter. No account, private data or bypass.
A successful full scan of all seven countries is required before publishing.
"""
import argparse, collections, copy, datetime as dt, hashlib, json, re, unicodedata
from pathlib import Path
from urllib.parse import urlparse, urljoin
from organizer_overrides import apply as apply_override
ACP='https://www.audax-club-parisien.com/en/our-organizations/brm-world/'
COUNTRIES={'HR':['croatia','croatie','hrvatska'],'SI':['slovenia','slovenie','slovenija'],'RS':['serbia','serbie','srbija'],'BA':['bosnia and herzegovina','bosnia & herzegovina','bosnie herzegovine','bosnia-herzegovina','bosnia herzegovina','bosnia','bosna i hercegovina'],'MK':['north macedonia','macedonia','macedoine du nord','macedoine','macedonia north'],'HU':['hungary','hongrie','magyarorszag'],'AT':['austria','autriche','osterreich']}
from zoneinfo import ZoneInfo
TODAY=dt.datetime.now(ZoneInfo('Europe/Zagreb')).date()
SEASON=TODAY.year+(TODAY.month>=11)
START,END=f'{SEASON-1}-11-01',f'{SEASON}-11-06'
DISTS={200,300,400,600,1000}
def norm(x):
 s=''.join(c for c in unicodedata.normalize('NFKD',str(x).casefold()) if not unicodedata.combining(c));return ' '.join(re.sub(r'[^a-z0-9]+',' ',s).split())
def country(x):
 n=norm(x);iso3={'cro':'HR','hrv':'HR','svn':'SI','slo':'SI','srb':'RS','bih':'BA','mkd':'MK','hun':'HU','aut':'AT'}
 return iso3.get(n) or next((c for c,labels in COUNTRIES.items() if n in {norm(y) for y in labels}|{c.lower()}),None)
def date(x):
 x=x.strip().split(' ')[0]
 for f in ('%Y-%m-%d','%d/%m/%Y','%d.%m.%Y','%d-%m-%Y','%d/%b/%Y','%d/%B/%Y','%d-%b-%Y','%d-%B-%Y'):
  try:return dt.datetime.strptime(x,f).date().isoformat()
  except ValueError:pass
 raise ValueError('Unrecognized date '+x)
def url(x):
 try:return x if urlparse(x).scheme in ('http','https') and urlparse(x).netloc else None
 except:return None
def header_indices(headers):
 synonyms={'date':['date'],'k':['distance','km'],'t':['town','city','ville','localite'],'p':['contact','contact person','organizer','organisateur'],'club':['club'],'c':['country','pays'],'elev':['denivele','elevation','denivelation','climbing'],'web':['site web','website','web'],'route':['roadmap','route','parcours','lien parcours']}
 result={}
 for key,names in synonyms.items():
  for i,h in enumerate(headers):
   if norm(h) in names:result[key]=i;break
 if not all(k in result for k in ['date','k','t','c','p']):return None
 return result
def parse_table(table,expected):
 ix=header_indices(table['headers'])
 if not ix:return None
 result=[]
 for r in table['rows']:
  cells=r['cells']; get=lambda k:cells[ix[k]]['text'].strip() if k in ix and ix[k]<len(cells) else ''
  if len(cells)<max(ix.values())+1:continue
  if country(get('c'))!=expected:raise ValueError(f'Unexpected country {get("c")} for {expected}')
  d=date(get('date')); k=int(re.sub(r'[^0-9]','',get('k')) or 0)
  if not START<=d<=END or k not in DISTS:continue
  if not get('t') or not get('p'):raise ValueError('Incomplete source row')
  e={'c':expected,'date':d,'k':k,'t':get('t'),'p':get('p'),'clubName':get('club'),'type':'brm','surface':'gravel' if 'gravel' in norm(get('t')) else 'unknown'}
  if 'elev' in ix and re.fullmatch(r'[\d ,.\u00a0]+(?:\s*m)?',get('elev')):
   v=int(re.sub(r'\D','',get('elev')) or 0)
   if 0<v<30000:e.update(elev=v,elevSource='ACP')
  for field,key in [('web','page'),('route','route')]:
   if field in ix:
    links=cells[ix[field]]['links'];u=next((url(s) for s in links if url(s) and s.rstrip('/')!=ACP.rstrip('/')),None)
    if u:
     if field=='web':e['clubWeb']=clean_url(u)
     else:
      host=urlparse(u).netloc.lower(); path=urlparse(u).path.strip('/')
      if path and not host.endswith('audax-club-parisien.com'):e.update(route=u,routeKind='direct')
  # Only use an explicit row identifier if provided by ACP markup; never infer from position.
  if r.get('sourceId'):e['acpId']=r['sourceId']
  result.append(e)
 return result
TABLES="""() => [...document.querySelectorAll('table')].map(t=>({headers:[...t.querySelectorAll('thead tr:last-child th, thead tr:last-child td')].map(c=>c.innerText.trim()),rows:[...t.querySelectorAll('tbody tr')].map(r=>({sourceId:r.getAttribute('data-event-id')||r.getAttribute('data-brevet-id')||null,cells:[...r.querySelectorAll('td')].map(c=>({text:c.innerText.trim(),links:[...c.querySelectorAll('a[href]')].map(a=>a.href)}))}))})).filter(t=>t.headers.length)"""
def find_country(page,code):
 # Country lists can be populated asynchronously after DOMContentLoaded.
 # Match the public labels or exact ISO codes, never a substring of a country name.
 import time
 deadline=time.monotonic()+35
 snapshot=[]
 while time.monotonic()<deadline:
  snapshot=[]
  for frame in page.frames:
   for sel in frame.locator('select#select_pays, select[name=pays]').all():
    try:
     info=sel.evaluate("s=>({id:s.id,name:s.name,disabled:s.disabled,options:[...s.options].map(o=>({label:o.textContent.trim(),value:o.value,disabled:o.disabled}))})",timeout=3000)
    except Exception:continue
    snapshot.append(info)
    if info['disabled']:continue
    matches=[o for o in info['options'] if not o['disabled'] and (country(o['label'])==code or o['value'].strip().upper()==code or any(norm(o['label']) in (norm(y+' '+code),norm(code+' '+y)) for y in COUNTRIES[code]))]
    if len(matches)==1:return frame,sel,matches[0]['value']
  page.wait_for_timeout(750)
 print('ACP page:',page.url,'title:',page.title(),flush=True)
 print('ACP select diagnostics:',json.dumps(snapshot,ensure_ascii=False)[:16000],flush=True)
 print('ACP date input diagnostics:',page.locator('input:not([type=hidden])').evaluate_all("xs=>xs.map(x=>({id:x.id,name:x.name,type:x.type,placeholder:x.placeholder,readOnly:x.readOnly}))"),flush=True)
 print('ACP visible text:',page.locator('body').inner_text(timeout=5000)[:1200],flush=True)
 raise RuntimeError('Country selector not found after waiting: '+code)

def calendar_scope(s):
 form=s.locator('xpath=ancestor::form[1]')
 return form if form.count() else s.locator('xpath=ancestor::*[.//button[normalize-space(.)="Search" or normalize-space(.)="Rechercher"] or .//input[@type="submit"]][1]')

def initialize_dates(page):
 # The country options depend on the date range. Set both dates before
 # waiting for the country list, and trigger normal field change events.
 for frame in page.frames:
  selector=frame.locator('select#select_pays, select[name=pays]')
  if not selector.count():continue
  s=selector.first; scope=calendar_scope(s)
  if not scope.count():raise RuntimeError('Calendar form not found before setting dates')
  fields=scope.locator('input:not([type=hidden])')
  infos=fields.evaluate_all("""xs=>xs.map((x,i)=>({i,id:x.id,name:x.name,type:x.type,placeholder:x.placeholder,readOnly:x.readOnly,value:x.value,labels:[...(x.labels||[])].map(l=>l.innerText),visible:!!x.getClientRects().length,format:x.getAttribute('data-date-format')||''}))""")
  candidates=[x for x in infos if x['visible'] and x['type'] in ('text','date') and (x['type']=='date' or re.search(r'date|from|start|end|\bto\b|debut|\bfin\b|\bdu\b|\bau\b|dd[/.-]mm|yyyy', ' '.join([x['name'],x['id'],x['placeholder'],*x['labels']]),re.I))]
  if len(candidates)!=2:
   print('ACP date input diagnostics:',json.dumps(infos,ensure_ascii=False),flush=True)
   raise RuntimeError('Cannot safely identify exactly two date inputs')
  def end_field(x):
   return bool(re.search(r'(^|[^a-z])(to|end|fin|au)([^a-z]|$)|date_?(fin|end|to)|(?:end|fin|to)_?date', ' '.join([x['name'],x['id'],*x['labels']]).lower()))
  if end_field(candidates[0]) and not end_field(candidates[1]):candidates.reverse()
  for x,d in zip(candidates,[START,END]):
   el=fields.nth(x['i']); el.scroll_into_view_if_needed()
   # Prefer the public datepicker's configured format where available.
   info=el.evaluate("""e=>{let j=window.jQuery;return {jquery:!!(j&&j.fn.datepicker&&j(e).hasClass('hasDatepicker')),flat:!!e._flatpickr}}""")
   if info['flat']:
    el.evaluate("(e,d)=>e._flatpickr.setDate(d,true,'Y-m-d')",d)
   elif info['jquery']:
    el.evaluate("""(e,d)=>{let j=window.jQuery,q=j(e),a=d.split('-').map(Number),v=new Date(a[0],a[1]-1,a[2]);q.datepicker('setDate',v);let cb=q.datepicker('option','onSelect');if(typeof cb==='function')cb.call(e,e.value,j.datepicker._getInst(e));e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}""",d)
   else:
    fmt=(x['format'] or x['placeholder'] or x['value']).lower()
    day=dt.date.fromisoformat(d)
    if x['type']=='date' or 'yyyy-mm-dd' in fmt or re.match(r'^\d{4}-\d{2}-\d{2}$',fmt):value=d
    elif 'mm/dd/yyyy' in fmt or 'mm/dd/yy' in fmt:value=day.strftime('%m/%d/%Y')
    elif 'dd.mm' in fmt or re.match(r'^\d{2}\.\d{2}\.',fmt):value=day.strftime('%d.%m.%Y')
    elif 'dd-mm' in fmt or re.match(r'^\d{2}-\d{2}-',fmt):value=day.strftime('%d-%m-%Y')
    else:value=day.strftime('%d/%m/%Y')
    if x['readOnly']:raise RuntimeError('Read-only date field without recognized datepicker: '+x['id'])
    el.fill(value);el.dispatch_event('change');el.press('Tab')
   actual=el.input_value()
   if not actual:raise RuntimeError('Date input remained empty: '+x['id'])
   print('ACP date set:',x['id'] or x['name'],actual,flush=True)
  return
 raise RuntimeError('ACP calendar country field not found before date initialization')

def collect(page,code):
 response=page.goto(ACP,wait_until='load',timeout=60000)
 print('ACP HTTP:',response.status if response else 'unknown','country:',code,flush=True)
 if response and response.status>=400:raise RuntimeError('ACP HTTP '+str(response.status))
 initialize_dates(page)
 frame,s,value=find_country(page,code)
 scope=calendar_scope(s)
 if not scope.count():raise RuntimeError('Calendar form not found')
 s.select_option(value=value)
 print('Country selected:',code,value,flush=True)
 buttons=scope.locator('button,input[type=submit]'); submit=None
 for b in buttons.all():
  if norm(b.inner_text() or b.get_attribute('value') or '') in ('search','rechercher'):submit=b;break
 if submit is None:raise RuntimeError('Search button not found')
 submit.click();page.wait_for_timeout(1600)
 result=[];seen=set()
 for _ in range(30):
  data=None
  for i in range(20):
   for table in frame.evaluate(TABLES):
    try:parsed=parse_table(table,code)
    except ValueError:continue
    if parsed:data=parsed;break
   if data:break
   page.wait_for_timeout(750)
  if not data:raise RuntimeError('No verifiable calendar rows for '+code)
  sig=json.dumps(data,ensure_ascii=False,sort_keys=True)
  if sig in seen:raise RuntimeError('Repeated page; pagination incomplete')
  seen.add(sig);result+=data
  # Standard DataTables or accessible next pagination. If no next control, scan complete.
  nxt=frame.locator('.paginate_button.next:not(.disabled), .dt-paging-button.next:not(.disabled), [aria-label="Next page"]:not([disabled]), [rel="next"]').filter(visible=True)
  if not nxt.count():break
  if nxt.count()!=1:raise RuntimeError('Ambiguous next page')
  nxt.click();page.wait_for_timeout(1200)
 else:raise RuntimeError('Too many pages')
 # Refuse unexpectedly small/incomplete results before merge.
 return result


# Event-specific correction: organizer's announcement supplied by administrator
# on 2026-11-29. Keep the original public ID and reconcile either ACP spelling.
ORASJE_2026_PAGE='https://www.randonneurs-srpska-bih.com/najava-5-decembar-2026-ora%C5%A1je'
def is_orasje_2026(e):
 return (e.get('c')=='BA' and e.get('date')=='2026-12-05' and e.get('k')==200
         and e.get('type','brm')=='brm' and norm(e.get('p',''))=='zivkovic jovan'
         and norm(e.get('t','')) in ('samac','orasje'))
def place(e):
 n=norm(e['t'])
 if is_orasje_2026(e):return 'orasje'
 aliases={'MK':{'skopje':'skoplje'},'HR':{'ivaic grad':'ivanic grad'},
          'AT':{'haid ansfelden':'haid','st georgen i a':'st georgen im attergau'}}
 return aliases.get(e['c'],{}).get(n,n)
def person(e):
 n=norm(e['p'])
 if e['c']=='MK' and n=='igortalevski':return 'igor talevski'
 return n
def key(e):return e['c'],e['date'],e['k'],place(e),person(e)
def clean_url(u):
 if not isinstance(u,str):return u
 prefix=ACP
 if u.startswith(prefix+'www.'):
  tail=u[len(prefix):]
  if urlparse('https://'+tail).hostname in {'www.randonneurs-serbia.rs','www.randonneurs-srpska-bih.com','www.brmhungary.hu','www.randonneurs-austria.at'}:
   return 'https://'+tail
 return u
def clean_links(e):
 for f in ('page','clubWeb','route','reg'):
  if e.get(f):e[f]=clean_url(e[f])
 # ACP's general calendar is not a route.
 if e.get('route','').rstrip('/')==ACP.rstrip('/'):
  e.pop('route',None);e.pop('routeKind',None)
 return e
def apply_acp(x,e,shared=False):
 fields=('clubName','clubWeb','page') if shared else ('clubName','clubWeb','page','elev','elevSource','route','routeKind','acpId')
 e=clean_links(dict(e))
 replace_orasje_page_route=(is_orasje_2026(x) and x.get('routeKind')=='page' and e.get('routeKind')=='direct' and bool(e.get('route')))
 for f in fields:
  if e.get(f) in ('',None):continue
  if f=='page' and x.get('page') and x['page']!=e[f]:
   # retain specific organiser pages; a general club page is not an event page.
   x.setdefault('clubWeb',e[f]);continue
  if f in ('elev','elevSource','route','routeKind') and x.get('detailSource') and x.get(f) and not (replace_orasje_page_route and f in ('route','routeKind')):continue
  x[f]=e[f]
 if not shared:x['source']='ACP'
 if shared:x['acpListed']=True
 return x
def reconcile_previous(old):
 out=dict(old); events=[clean_links(dict(x)) for x in old['events']]
 aliases=dict(old.get('idAliases',{})); history=[]
 for x in list(events):
  if not (x['c']=='MK' and x['id'].startswith('acp:') and place(x)=='skoplje'):continue
  matches=[y for y in events if not y['id'].startswith('acp:') and y.get('type')=='brm' and key(y)==key(x)]
  if len(matches)==1:
   y=matches[0];apply_acp(y,x);aliases[x['id']]=y['id'];events.remove(x)
   history.append({'reason':'confirmed spelling duplicate','removedId':x['id'],'retainedId':y['id']})
 out.update(events=events,idAliases=aliases)
 return out,history
def known_surface_pair(events,rows):
 if len(rows)!=2 or rows[0]!=rows[1]:return []
 e=rows[0]
 allowed={('HR','2027-07-10',200,'osijek'),('HR','2027-07-10',300,'osijek'),('HR','2027-09-11',200,'zupanja')}
 if (e['c'],e['date'],e['k'],place(e)) not in allowed:return []
 base=[x for x in events if key(x)==key(e)]
 gravel=[x for x in events if x.get('surface')=='gravel' and x['c']==e['c'] and x['date']==e['date'] and x['k']==e['k'] and person(x)==person(e) and norm(x['t'])==place(e)+' gravel']
 return base+gravel if len(base)==len(gravel)==1 else []

def partition_source(incoming):
 # Do not assume equal date/distance/place/contact means the same ride.
 # Keep all rows in the review record; do not delete existing rides or
 # guess which of two indistinguishable ACP rows belongs to an old ID.
 groups=collections.defaultdict(list)
 stable_groups=collections.defaultdict(list)
 for i,e in enumerate(incoming):
  groups[key(e)].append(i)
  if e.get('acpId'):stable_groups[(e['c'],e['acpId'])].append(i)
 blocked=set(); review=[]
 for reason,buckets in [('source key collision',groups),('source ID collision',stable_groups)]:
  for k,indices in buckets.items():
   if len(indices)<2:continue
   blocked.update(indices)
   rows=[incoming[i] for i in indices]
   review.append({'reason':reason,'rows':rows})
   print('ACP REVIEW:',reason,json.dumps(rows,ensure_ascii=False),flush=True)
 return [e for i,e in enumerate(incoming) if i not in blocked],review

def merge(old,incoming):
 old,resolved=reconcile_previous(old)
 events=[dict(e) for e in old['events']]
 incoming,review=partition_source(incoming);matched=set();additions=0
 pending=[]
 for item in review:
  pair=known_surface_pair(events,item.get('rows',[])) if item['reason']=='source key collision' else []
  if pair:
   for x in pair:apply_acp(x,item['rows'][0],shared=True);matched.add(x['id'])
   resolved.append({'reason':'road/gravel pair preserved; ACP rows indistinguishable','existingIds':[x['id'] for x in pair]})
  else:pending.append(item)
 review=pending
 for e in incoming:
  exact=[x for x in events if x.get('type','brm')=='brm' and key(x)==key(e)]
  stable=[x for x in events if e.get('acpId') and x.get('acpId')==e['acpId'] and x['c']==e['c']]
  near=[x for x in events if x.get('type','brm')=='brm' and x['c']==e['c'] and x['date']==e['date'] and x['k']==e['k'] and (person(x)==person(e) or place(x)==place(e))]
  candidates=stable or exact or near
  if len(candidates)==1 and (stable or exact):
   x=candidates[0]
   if x['id'] in matched:
    review.append({'reason':'existing ID already matched','source':e,'existingIds':[x['id']]});continue
   matched.add(x['id']);apply_acp(x,e)
   if stable:x['date']=e['date'];x['k']=e['k']
   continue
  if candidates:
   review.append({'reason':'ambiguous or differing city/contact','source':e,'existingIds':[x['id'] for x in candidates]});continue
  similar=[x for x in events if x['c']==e['c'] and x['k']==e['k'] and place(x)==place(e) and person(x)==person(e) and abs((dt.date.fromisoformat(x['date'])-dt.date.fromisoformat(e['date'])).days)<=30]
  if similar:
   review.append({'reason':'possible date change or additional event','source':e,'existingIds':[x['id'] for x in similar]});continue
  eid='acp:'+hashlib.sha256(repr(key(e)).encode()).hexdigest()[:24]
  events.append(clean_links(dict(e,id=eid,source='ACP')));matched.add(eid);additions+=1
 missing=[x['id'] for x in events if x.get('source')=='ACP' and START<=x['date']<=END and x['id'] not in matched]
 events.sort(key=lambda x:(x['date'],x['c'],x['k'],x['t'],x['id']))
 return {'schema':1,'season':str(SEASON),'checkedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'source':'ACP + existing organizer/LRM entries','events':events,'review':review,'resolvedReview':old.get('resolvedReview',[])+[x for x in resolved if x not in old.get('resolvedReview',[])],'idAliases':old.get('idAliases',{}),'missingFromACP':missing,'added':additions}
# LRM and verified organiser supplement (2026-11-28).
LRM_PAGE='https://www.randonneursmondiaux.org/59-Calendar.html?langue=EN'
LRM_CSV='https://docs.google.com/spreadsheets/d/e/2PACX-1vRU8adejamxip0ue6pMMGgRjPDNrboJp6SWYlf_k7HmhLyXSjEIMqOetBS5MSiRHZ96r9K7nzgtU9uc/pub?gid=1480200001&single=true&output=csv'

def parse_lrm_csv(text):
 import csv,io
 rows=list(csv.reader(io.StringIO(text.lstrip('\ufeff'))))
 aliases={'c':{'country','pays','nation'},'date':{'date','start date','event date','start','date of event'},'k':{'distance','distance km','km','length','length km','distance in km'},'name':{'event','event name','name','brevet','brevet name','ride name','name of event','ride','event title'},'t':{'town','city','start location','location','start town','start city','place','venue','starting town','starting city','start place','starting place','starting location','start from','start'},'p':{'organizer','organiser','contact','contact person','organizer name','organiser name','club','organizer contact','organiser contact','contact name'},'page':{'website','web site','event website','event link','url','web','link'},'route':{'route','roadmap','gpx','route link'},'reg':{'registration','registration link','entry link'},'elev':{'elevation','elevation gain','denivele','climbing','ascent','elevation m','elevation gain m','denivele m','climbing m','ascent m','total ascent','total elevation gain','total ascent m','vertical gain','vertical gain m'},'limit':{'time limit','time limit h','time limit hours','time limit hh mm','time limit h mm','duration','duration h','duration hours','max time','maximum time','limit','limit h','time','time h','time allowed','time allowed h'}}
 for i,r in enumerate(rows[:25]):
  ix={k:j for k,v in aliases.items() for j,h in enumerate(r) if norm(h) in v}
  if {'c','date','k','name'}<=ix.keys():break
 else:raise ValueError('LRM header not recognized: '+repr(rows[:8])[:2000])
 result=[]; worldwide=0
 for row in rows[i+1:]:
  get=lambda k:row[ix[k]].strip() if k in ix and ix[k]<len(row) else ''
  if not get('c') or not get('date'):continue
  # Do not infer a country from the route.
  cc=country(get('c'))
  try:
   d=date(get('date')); n=re.sub(r'[,\s]','',get('k')); m=re.fullmatch(r'(\d{3,4})(?:\.0+)?(?:km)?',n,re.I); k=int(m[1]) if m else 0
  except ValueError:
   if cc:raise ValueError('LRM regional date unrecognized: '+repr(row))
   continue
  if not (START<=d<=END and 1200<=k<=3000):continue
  worldwide+=1
  if not cc:continue
  e={'c':cc,'date':d,'k':k,'name':get('name'),'t':get('t'),'p':get('p'),'type':'lrm','surface':'unknown'}
  for f in ('page','route','reg'):
   if url(get(f)):e[f]=get(f)
  limit=get('limit')
  if re.fullmatch(r'\d{1,3}:[0-5]\d',limit):e['lrmTimeLimit']=limit
  v=get('elev')
  if re.fullmatch(r'[\d,\s]+(?:\s*m)?',v):
   val=int(re.sub(r'\D','',v) or 0)
   if 0<val<40000:e.update(elev=val,elevSource='LRM')
  result.append(e)
 if worldwide<1:raise ValueError('No valid seasonal LRM events in published sheet; keeping old LRM data')
 return result,worldwide

def merge_lrm(out, rows):
 events=out['events']; review=[];added=0
 # Match only same date, country and distance with corroborating start or name.
 # Preserve nominal distance and local IDs, including B-HARD 1200 vs actual 1220.
 for e in rows:
  same=[x for x in events if x.get('type')=='lrm' and x['c']==e['c'] and x['date']==e['date']]
  def corroborated(x):
   name=norm(e.get('name','')); town=norm(e.get('t','')); oldtown=norm(x['t']); oldname=norm(x.get('lrmName') or x.get('name',''))
   contact=norm(e.get('p','')); oldcontact=norm(x.get('p',''))
   delta=abs(x['k']-e['k']); known_name=bool(name and name==oldname)
   # Nominal brevet category and published route length are not identical.
   # Use stronger evidence for a difference greater than 50 km.
   if town and town==oldtown and contact and contact==oldcontact and delta<=min(100,max(50,x['k']*.1)):return True
   if known_name and delta<=100:return True
   if delta<=50 and ((town and town==oldtown) or ('b hard' in name and 'b hard' in oldtown)):return True
   return False
  matches=[x for x in same if corroborated(x)]
  if len(matches)==1:
   x=matches[0]; x['lrmConfirmed']=True; x['lrmName']=e['name']; x['lrmSource']=LRM_PAGE
   x['lrmDistance']=e['k']; x['actual']=e['k']
   if e.get('lrmTimeLimit'):x['lrmTimeLimit']=e['lrmTimeLimit']
   if e.get('elev'):
    x['lrmElev']=e['elev']; x['elev']=e['elev']; x['elevSource']='LRM'
   for f in ('page','route','reg'):
    if e.get(f) and not x.get(f):x[f]=e[f]
  elif same or not all(e.get(k) for k in ('name','t','p')) or any(x.get('type')=='lrm' and x['c']==e['c'] and x['date'][:4]==e['date'][:4] and (norm(x['t'])==norm(e['t']) or norm(x.get('lrmName',''))==norm(e['name'])) for x in events):
   review.append({'reason':'LRM identity or incomplete row','source':e,'existingIds':[x['id'] for x in same]})
  else:
   eid='lrm:'+hashlib.sha256(repr((e['c'],e['date'],e['k'],norm(e['name']),norm(e['t']))).encode()).hexdigest()[:24]
   if any(x['id']==eid for x in events):continue
   events.append(dict(e,id=eid,source='LRM',lrmConfirmed=True,lrmSource=LRM_PAGE,lrmName=e['name'],lrmDistance=e['k'],actual=e['k']));added+=1
 out['lrmReview']=review;out['lrmAdded']=added
 return out

def supplement(out):
 # Exact event identity, not merely country/date. No inferred elevation.
 si='https://www.randonneurs.si/brevet-detail/?slug='
 bh='https://www.bhardultrarace.com/cp/about-bhard/'
 entries=[
 ('SI','2026-12-19',200,'Nova Gorica','Andrej Zaman',dict(elev=1450,elevSource='Randonneurs Slovenija',actual=200.4,time='10:00',page=si+'nocna-za-najdaljso-noc-2026',route='https://ridewithgps.com/routes/57640457',routeKind='direct',reg='https://forms.gle/WzxmW57GJeiadDrw9',detailSource=si+'nocna-za-najdaljso-noc-2026')),
 ('SI','2027-01-02',200,'Nova Gorica','Andrej Zaman',dict(elev=1300,elevSource='Randonneurs Slovenija',actual=203.5,time='08:00',page=si+'novoletna-2027',detailSource='https://www.randonneurs.si/')),
 ('SI','2027-01-16',200,'Lucija','Matej Činkole',dict(time='08:00',page=si+'istra-200-2027',detailSource='https://www.randonneurs.si/')),
 ('HR','2027-09-25',600,'Otočac','Siniša Babić',dict(elev=8267,elevSource='Francky Mobile – prijepis ACP, provjera kod organizatora',route='https://www.openrunner.com/en/route-details/24166237',routeKind='direct',detailSource='https://franckymobile.com/brm-audax/randonneurs-croatia-2027-09-25-600-8267/')),
 ('BA','2027-06-10',1200,'Banja Luka (B-HARD)','Center for Better Quality of Life',dict(actual=1220,time='05:00',reg='https://my.bhardultrarace.com/',page=bh,route='https://www.bhardultrarace.com/cp/route-synopsis/',routeKind='page',elev=16500,elevSource='B-HARD – nominalni uspon, okvirno',detailSource=bh))]
 for d,k,t,tm in [('2027-04-03',200,'Haid','08:00'),('2027-04-24',300,'St. Georgen im Attergau','07:00'),('2027-04-25',200,'St. Georgen im Attergau','07:30'),('2027-05-01',200,'Haid','08:30'),('2027-05-01',300,'Haid','07:00'),('2027-05-15',400,'Haid','06:00'),('2027-05-22',400,'Haid','06:00'),('2027-06-05',600,'Haid','06:00'),('2027-06-12',600,'Haid','06:00'),('2027-09-11',200,'Haid','08:00')]:
  fields=dict(time=tm,detailSource='https://randonneurs-austria.at/')
  if d!='2027-04-03':fields['reg']='https://randonneurs-austria.at/anmeldung'
  else:fields['note']='full'
  entries.append(('AT',d,k,t,'Ferdinand Jung',fields))
 count=0
 for c,d,k,t,p,fields in entries:
  matches=[x for x in out['events'] if key(x)==(c,d,k,norm(t),norm(p)) or x['id']=='|'.join(map(str,(c,d,k,t,p)))]
  if len(matches)!=1:continue
  x=matches[0]
  # Prefer existing ACP elevation over a secondary mirror, if present.
  if x.get('elevSource')=='ACP' and fields.get('elevSource','').startswith('Francky'):fields={k:v for k,v in fields.items() if k not in ('elev','elevSource')}
  if fields.get('page') and x.get('page') and x['page']!=fields['page']:x.setdefault('clubWeb',x['page'])
  # Keep confirmed LRM distance and ascent rather than an older organiser estimate.
  if x.get('lrmConfirmed') and x.get('lrmDistance'):fields={k:v for k,v in fields.items() if k!='actual'}
  if x.get('lrmConfirmed') and x.get('lrmElev'):fields={k:v for k,v in fields.items() if k not in ('elev','elevSource')}
  # Orašje 2026: organizer's published route, ascent and schedule supplied
  # by administrator. The event-specific supplement has priority over ACP.
  x.update(fields);count+=1
 # B-600 is explicitly announced as homologated. Do not add a second copy if
 # ACP lists a matching/nearby candidate; report for human review instead.
 e={'c':'BA','date':'2027-06-10','k':600,'t':'Banja Luka (B-HARD)','p':'Center for Better Quality of Life','type':'brm','surface':'road','actual':620,'time':'05:00','page':bh,'reg':'https://my.bhardultrarace.com/','detailSource':bh,'source':'organizer'}
 candidates=[x for x in out['events'] if x['c']=='BA' and x['k']==600 and 'banja luka' in norm(x['t']) and abs((dt.date.fromisoformat(x['date'])-dt.date.fromisoformat(e['date'])).days)<=3]
 exact=[x for x in candidates if x['date']==e['date'] and ('b hard' in norm(x['t']) or norm(x['p'])==norm(e['p']))]
 if len(exact)==1:exact[0].update({k:v for k,v in e.items() if k not in ('t','p','source')})
 else:out['organizerReview']=[{'reason':'B-HARD B-600 confirmed by organizer; reconcile ACP identity before adding','source':e,'existingIds':[x['id'] for x in candidates]}]
 for x in out['events']:
  before=dict(x);apply_override(x);count+=int(x!=before)
 out['organizerEnriched']=count
 return out

# Track each regional source independently, even when both were checked in one job.
# Sorting the selected fields keeps table order and technical IDs out of the comparison.
SOURCE_FIELDS = ('c', 'date', 'k', 't', 'p', 'name', 'clubName', 'clubWeb', 'type', 'surface',
                 'elev', 'page', 'route', 'reg', 'lrmTimeLimit')

def record_source_check(out, source, rows, checked_at):
 previous = out['sourceHistory'].get(source, {})
 content = [json.dumps({key: row[key] for key in SOURCE_FIELDS if row.get(key) not in ('', None)},
                       ensure_ascii=False, sort_keys=True) for row in rows]
 digest = hashlib.sha256(json.dumps(sorted(content), ensure_ascii=False).encode()).hexdigest()
 last_change = previous.get('changedAt')
 comparison = 'baseline'
 if previous.get('fingerprint'):
  comparison = 'unchanged' if previous['fingerprint'] == digest else 'changed'
  if comparison == 'changed':
   last_change = checked_at
 out['sourceHistory'][source] = {'fingerprint': digest, 'changedAt': last_change, 'comparison': comparison}

def run_lrm(out, old, fixture=None):
 from urllib.request import urlopen,Request
 out['lrmCheckedAt']=old.get('lrmCheckedAt')
 out['lrmReview']=old.get('lrmReview',[])
 try:
  if fixture: text=Path(fixture).read_text(encoding='utf-8-sig')
  else:
   with urlopen(Request(LRM_CSV,headers={'User-Agent':'BRM calendar (public LRM spreadsheet)'}),timeout=30) as r:text=r.read(3_000_001).decode('utf-8-sig')
  if len(text)>3_000_000:raise ValueError('Unexpectedly large LRM file')
  rows,n=parse_lrm_csv(text); print('LRM worldwide:',n,'regional:',len(rows),flush=True)
  if not rows:raise ValueError('No regional LRM rows; verify sheet format and country names')
 except Exception as exc:
  out['lrmStatus']='failed';print('LRM retained previous data:',repr(exc),flush=True)
 else:
  merge_lrm(out,rows);print('LRM regional results:',json.dumps({'rows':len(rows),'confirmed':sum(bool(x.get('lrmConfirmed')) for x in out['events']),'added':out['lrmAdded'],'review':len(out['lrmReview'])},ensure_ascii=False),flush=True)
  for item in out['lrmReview']:print('LRM REVIEW DETAIL:',json.dumps(item,ensure_ascii=False),flush=True)
  out['lrmCheckedAt']=dt.datetime.now(dt.timezone.utc).isoformat();out['lrmStatus']='success';out['lrmSource']=LRM_PAGE
  record_source_check(out, 'LRM', rows, out['lrmCheckedAt'])
 return out


def read_acp(old):
 from playwright.sync_api import sync_playwright
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  page=browser.new_page(locale='en-GB',viewport={'width':1280,'height':900})
  # Keep the ordinary Chromium user agent and record public resource failures.
  def safe_location(raw):
   u=urlparse(raw);return f'{u.scheme}://{u.netloc}{u.path}'
  def log_response(r):
   if r.request.resource_type in ('xhr','fetch') or (r.status>=400 and r.request.resource_type in ('script','document')):
    print('ACP network:',r.status,r.request.resource_type,safe_location(r.url),flush=True)
  page.on('response',log_response)
  page.on('requestfailed',lambda r: print('ACP request failed:',r.resource_type,safe_location(r.url),r.failure,flush=True) if r.resource_type in ('xhr','fetch','script','document') else None)
  page.on('pageerror',lambda error: print('ACP JavaScript error:',str(error)[:500],flush=True))
  page.on('console',lambda message: print('ACP browser console:',message.type,message.text[:500],flush=True) if message.type in ('error','warning') else None)
  incoming=[]
  for c in COUNTRIES:
   r=collect(page,c);base=sum(x['c']==c and x['k'] in DISTS and START<=x['date']<=END for x in old['events']);print(c,len(r),flush=True)
   if len(r)<max(1,int(base*.65)):raise RuntimeError(f'Incomplete scan for {c}: {len(r)} vs {base}')
   incoming+=r
  browser.close()
 return incoming

def sources_due(old, now):
 local = now.astimezone(ZoneInfo('Europe/Zagreb'))
 if local.hour < 7:
  return set()
 due = set()
 for name, field in [('ACP','checkedAt'), ('LRM','lrmCheckedAt')]:
  try:
   stamp = dt.datetime.fromisoformat(old[field])
   if stamp.tzinfo is not None:
    last = stamp.astimezone(local.tzinfo)
    if last.date() == local.date() and last.hour >= 7:
     continue
  except (KeyError, TypeError, ValueError):
   pass
  due.add(name)
 return due

def main():
 p=argparse.ArgumentParser()
 p.add_argument('--input',required=True)
 p.add_argument('--output',required=True)
 p.add_argument('--fixture')
 p.add_argument('--lrm-fixture')
 p.add_argument('--skip-lrm',action='store_true')
 p.add_argument('--daily',action='store_true',help='Only check sources still due today in Zagreb')
 a=p.parse_args()
 old=json.loads(Path(a.input).read_text())
 due=sources_due(old,dt.datetime.now(dt.timezone.utc)) if a.daily else {'ACP','LRM'}
 if not due:
  print('No daily check due in Zagreb.',flush=True)
  Path(a.output).write_bytes(Path(a.input).read_bytes())
  return
 out=copy.deepcopy(old)
 out.setdefault('sourceHistory',{})
 if 'ACP' in due:
  try:
   incoming=json.loads(Path(a.fixture).read_text()) if a.fixture else read_acp(old)
   if set(x['c'] for x in incoming)!=set(COUNTRIES):raise RuntimeError('Seven-country scan required')
  except Exception as exc:
   if a.fixture:raise
   out['acpStatus']='failed'
   print('ACP retained previous data:',repr(exc),flush=True)
  else:
   out.update(merge(old,incoming))
   if not a.fixture:
    out['acpStatus']='success'
    record_source_check(out,'ACP',incoming,out['checkedAt'])
 if 'LRM' in due and not a.skip_lrm and (not a.fixture or a.lrm_fixture):
  run_lrm(out,old,a.lrm_fixture)
 if a.fixture or out.get('checkedAt')!=old.get('checkedAt') or out.get('lrmCheckedAt')!=old.get('lrmCheckedAt'):
  supplement(out)
 out['events'].sort(key=lambda x:(x['date'],x['c'],x['k'],x['t'],x['id']))
 for item in out.get('review',[]):print('ACP REVIEW DETAIL:',json.dumps(item,ensure_ascii=False),flush=True)
 print('Coverage:',json.dumps({f:sum(bool(x.get(f)) for x in out['events']) for f in ('elev','route','reg')},ensure_ascii=False),flush=True)
 ids=[x['id'] for x in out['events']]
 aliases=out.get('idAliases',{})
 if len(ids)!=len(set(ids)) or not {aliases.get(x['id'],x['id']) for x in old['events']}.issubset(ids) or not set(aliases.values()).issubset(ids):raise RuntimeError('Identity validation failed; refusing to publish')
 if a.fixture:out['checkedAt']=old.get('checkedAt')
 Path(a.output).write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('Events:',len(out['events']),'added:',out.get('added',0),'review:',len(out.get('review',[])))
if __name__=='__main__':main()
