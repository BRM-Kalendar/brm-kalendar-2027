"""Conservative public-calendar adapter. No account, private data or bypass.
A successful full scan of all seven countries is required before publishing.
"""
import argparse, collections, datetime as dt, hashlib, json, re, unicodedata
from pathlib import Path
from urllib.parse import urlparse, urljoin
from playwright.sync_api import sync_playwright
ACP='https://www.audax-club-parisien.com/en/our-organizations/brm-world/'
COUNTRIES={'HR':['croatia','croatie','hrvatska'],'SI':['slovenia','slovenie','slovenija'],'RS':['serbia','serbie','srbija'],'BA':['bosnia and herzegovina','bosnia & herzegovina','bosnie herzegovine','bosnia-herzegovina','bosnia herzegovina','bosnia','bosna i hercegovina'],'MK':['north macedonia','macedonia','macedoine du nord','macedoine','macedonia north'],'HU':['hungary','hongrie','magyarorszag'],'AT':['austria','autriche','osterreich']}
START,END='2026-11-01','2027-11-06'
DISTS={200,300,400,600,1000}
def norm(x):
 s=''.join(c for c in unicodedata.normalize('NFKD',str(x).casefold()) if not unicodedata.combining(c));return ' '.join(re.sub(r'[^a-z0-9]+',' ',s).split())
def country(x):
 n=norm(x);return next((c for c,labels in COUNTRIES.items() if n in {norm(y) for y in labels}|{c.lower()}),None)
def date(x):
 x=x.strip().split(' ')[0]
 for f in ('%Y-%m-%d','%d/%m/%Y','%d.%m.%Y','%d-%m-%Y'):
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
    if u:e[key]=u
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
   for sel in frame.locator('select').all():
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

def collect(page,code):
 response=page.goto(ACP,wait_until='load',timeout=60000)
 print('ACP HTTP:',response.status if response else 'unknown','country:',code,flush=True)
 if response and response.status>=400:raise RuntimeError('ACP HTTP '+str(response.status))
 frame,s,value=find_country(page,code)
 # Use the containing form if available, otherwise the closest search panel.
 form=s.locator('xpath=ancestor::form[1]')
 scope=form if form.count() else s.locator('xpath=ancestor::*[.//button[normalize-space(.)="Search" or normalize-space(.)="Rechercher"] or .//input[@type="submit"]][1]')
 if not scope.count():raise RuntimeError('Calendar form not found')
 s.select_option(value=value)
 print('Country selected:',code,value,flush=True)
 dates=scope.locator('input[type=date]')
 if dates.count()==2:
  dates.nth(0).fill(START);dates.nth(1).fill(END)
 else:
  # For datepicker inputs, set only if two clearly identifiable date fields exist.
  fields=scope.locator('input').evaluate_all("xs=>xs.map(x=>({name:x.name,id:x.id,type:x.type,placeholder:x.placeholder}))")
  candidates=[x for x in fields if re.search(r'date|from|start|end|\bdu\b|\bau\b', ' '.join([x['name'],x['id'],x['placeholder']]),re.I) and x['type'] in ('text','date')]
  if len(candidates)!=2:raise RuntimeError('Cannot safely identify date inputs')
  for x,d in zip(candidates,[START,END]):
   el=scope.locator('input[name='+json.dumps(x['name'])+']') if x['name'] else scope.locator('input[id='+json.dumps(x['id'])+']')
   if el.count()!=1:raise RuntimeError('Ambiguous date input')
   sample=el.get_attribute('placeholder') or el.input_value(); value=dt.date.fromisoformat(d).strftime('%d/%m/%Y') if '/' in sample else d
   el.fill(value)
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

def key(e):return e['c'],e['date'],e['k'],norm(e['t']),norm(e['p'])
def merge(old,incoming):
 events=[dict(e) for e in old['events']];review=[]; matched=set(); additions=0
 for e in incoming:
  exact=[x for x in events if key(x)==key(e)]
  stable=[x for x in events if e.get('acpId') and x.get('acpId')==e['acpId'] and x['c']==e['c']]
  near=[x for x in events if x['c']==e['c'] and x['date']==e['date'] and x['k']==e['k'] and (norm(x['p'])==norm(e['p']) or norm(x['t'])==norm(e['t']))]
  candidates=stable or exact or near
  if len(candidates)==1 and (stable or exact):
   x=candidates[0];matched.add(x['id']);x.update({k:v for k,v in e.items() if v not in ('',None) and k not in ('id','surface')});x['source']='ACP';continue
  if candidates:
   review.append({'reason':'ambiguous or differing city/contact','source':e,'existingIds':[x['id'] for x in candidates]});continue
  similar=[x for x in events if x['c']==e['c'] and x['k']==e['k'] and norm(x['t'])==norm(e['t']) and norm(x['p'])==norm(e['p']) and abs((dt.date.fromisoformat(x['date'])-dt.date.fromisoformat(e['date'])).days)<=30]
  if similar:
   review.append({'reason':'possible date change or additional event','source':e,'existingIds':[x['id'] for x in similar]});continue
  eid='acp:'+hashlib.sha256(repr(key(e)).encode()).hexdigest()[:24]
  events.append(dict(e,id=eid,source='ACP'));matched.add(eid);additions+=1
 # Missing entries are not deletions; organizer data, Flèche and LRM remain intact.
 missing=[x['id'] for x in events if x.get('source')=='ACP' and x['id'] not in matched]
 events.sort(key=lambda x:(x['date'],x['c'],x['k'],x['t'],x['id']))
 return {'schema':1,'season':'2027','checkedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'source':'ACP + existing organizer/LRM entries','events':events,'review':review,'missingFromACP':missing,'added':additions}
def main():
 p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--output',required=True);p.add_argument('--fixture');a=p.parse_args();old=json.loads(Path(a.input).read_text())
 if a.fixture:incoming=json.loads(Path(a.fixture).read_text())
 else:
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
    r=collect(page,c);base=sum(x['c']==c and x['k'] in DISTS for x in old['events']);print(c,len(r),flush=True)
    if len(r)<max(1,int(base*.65)):raise RuntimeError(f'Incomplete scan for {c}: {len(r)} vs {base}')
    incoming+=r
   browser.close()
 if set(x['c'] for x in incoming)!=set(COUNTRIES):raise RuntimeError('Seven-country scan required')
 if len({key(x) for x in incoming})!=len(incoming):raise RuntimeError('Source duplicates: review before publishing')
 out=merge(old,incoming);Path(a.output).write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('Events:',len(out['events']),'added:',out['added'],'review:',len(out['review']))
if __name__=='__main__':main()
