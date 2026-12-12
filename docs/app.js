'use strict';
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'dj'), safe=u=>{try{let x=new URL(u);return ['http:','https:'].includes(x.protocol)?x.href:''}catch{return''}}, read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=iso(new Date()), year=new Date().getFullYear()+(new Date().getMonth()>=10?1:0), key='brm2027v2';
const defaults={records:{},extra:[],eventSnapshots:{},prefs:{lang:'hr',dark:false,statisticsRider:'',rcStart:today.slice(0,4)+'-01',srYear:new Date().getFullYear(),r5Start:`${year-3}-01-01`,r10Start:`${year-5}-01-01`}};
let stored=read(key,null), state=stored?{...defaults,...stored,prefs:{...defaults.prefs,...stored.prefs}}:JSON.parse(JSON.stringify(defaults));
if(!state.migratedV4){let old=[...new Set([...(Array.isArray(read('brm2027plan',[]))?read('brm2027plan',[]):[]),...(Array.isArray(read('brm2027.pages.standard.plan',[]))?read('brm2027.pages.standard.plan',[]):[])])];if(Array.isArray(old))old.forEach(id=>{if(typeof id==='string'&&!state.records[id])state.records[id]={status:'planned'}});state.migratedV4=true;}
state.eventSnapshots=validSnapshots(state.eventSnapshots);
delete state.prefs.awardCandidate;
let saveError = false;
function save() {
  try {
    rememberEvents();
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    saveError = true;
    return false;
  }
  saveError = false;
  try {
    const plan = Object.keys(state.records).filter(id => ['planned','registered'].includes(state.records[id].status));
    localStorage.setItem('brm2027plan', JSON.stringify(plan));
  } catch { /* The full record has already been saved. */ }
  return true;
}
const t=(hr,en)=>state.prefs.lang==='en'?en:hr, countryEn={HR:'Croatia',SI:'Slovenia',RS:'Serbia',BA:'Bosnia & Herzegovina',MK:'North Macedonia',HU:'Hungary',AT:'Austria'}, country=c=>meta[c]?t(meta[c][0],countryEn[c]):(ISO_COUNTRIES[c]?new Intl.DisplayNames([state.prefs.lang],{type:'region',fallback:'code'}).of(c):c), fmt=n=>Number(n).toLocaleString(state.prefs.lang==='en'?'en-GB':'hr-HR'), short=()=>t(['sij','velj','ožu','tra','svi','lip','srp','kol','ruj','lis','stu','pro'],['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']), months=()=>t(['siječanj','veljača','ožujak','travanj','svibanj','lipanj','srpanj','kolovoz','rujan','listopad','studeni','prosinac'],['January','February','March','April','May','June','July','August','September','October','November','December']), days=()=>t(['ned','pon','uto','sri','čet','pet','sub'],['Sun','Mon','Tue','Wed','Thu','Fri','Sat']), monthName=m=>months()[+m.slice(5,7)-1]+' '+m.slice(0,4), dateFmt=d=>t(`${+d.slice(8)}. ${short()[+d.slice(5,7)-1]}.`,`${+d.slice(8)} ${short()[+d.slice(5,7)-1]}`), fullDate=d=>new Date(d+'T12:00:00').toLocaleDateString(t('hr-HR','en-GB'));
const official=raw.split('\n').flatMap(l=>{let [c,place,p,v]=l.split('|');return v.trim().split(/\s+/).map(x=>{let [d,k]=x.split(':'),date='20'+d.slice(0,2)+'-'+d.slice(2,4)+'-'+d.slice(4);return {c,t:place==='Pluzine'?'Plužine':place,p,date,k:+k,id:[c,date,k,place,p].join('|'),type:+k===360?'fleche':+k>=1200?'lrm':'brm',surface:place.includes('Gravel')?'gravel':'unknown'}})}).sort((a,b)=>a.date.localeCompare(b.date)||a.c.localeCompare(b.c)||a.k-b.k||a.t.localeCompare(b.t));
// Per-event metadata, never guessed. Null means not supplied or not verified.
const details={
'HR|2026-12-19|200|Rajsavac':{page:'https://randonneurscroatie.hr/brm/brm-200-km-pozega-najduza-noc-2026/',reg:'https://forms.gle/GGCc4tRrJ8VnX7at8',route:'https://randonneurscroatie.hr/brm/brm-200-km-pozega-najduza-noc-2026/',routeKind:'page',time:'16:00',end:'2026-12-20T05:30',actual:214,surface:'road'},
'HR|2027-01-02|200|Čakovec':{page:'https://randonneurscroatie.hr/brm/brm-200-km-cakovec-2/'},'HR|2027-01-23|200|Zagreb':{page:'https://randonneurscroatie.hr/brm/brm-200-km-zagreb-3/'},'HR|2027-03-13|200|Zadar':{page:'https://randonneurscroatie.hr/brm/brm-200-km-zadar/'},'HR|2027-03-20|200|Sesvete':{page:'https://randonneurscroatie.hr/brm/brm-200-km-sesvete/'},'HR|2027-04-03|200|Ivanić Grad':{page:'https://randonneurscroatie.hr/brm/brm-200-km-ivaic-grad/'},'HR|2027-04-10|300|Lupoglav':{page:'https://randonneurscroatie.hr/brm/brm-300-km-lupoglav/'},'HR|2027-04-17|200|Zaprešić':{page:'https://randonneurscroatie.hr/brm/brm-200-km-zapresic-2/'},'HR|2027-04-17|300|Zaprešić':{page:'https://randonneurscroatie.hr/brm/brm-300-km-zapresic/'},'HR|2027-04-24|360|Toplice Sv. Martin':{page:'https://randonneurscroatie.hr/brm/brm-360-km-toplice-sv-martin/'},
'HU|2027-04-10|200|Mosonmagyaróvár':{elev:829,elevSource:'Excel / ACP (24.11.2026.)'},
'AT|2027-04-03|200|Haid':{note:'full'},'AT|2027-04-25|200|St. Georgen im Attergau':{page:'https://randonneurs-austria.at/brevet-200-km-st-georgen',route:'https://randonneurs-austria.at/brevet-200-km-st-georgen',routeKind:'page',time:'07:30'},'AT|2027-04-24|300|St. Georgen im Attergau':{page:'https://randonneurs-austria.at/brevet-300-km-st-georgen',route:'https://randonneurs-austria.at/brevet-300-km-st-georgen',routeKind:'page'},'AT|2027-06-05|600|Haid':{page:'https://randonneurs-austria.at/600km-brevet',route:'https://randonneurs-austria.at/600km-brevet',routeKind:'page'},'AT|2027-06-12|600|Haid':{page:'https://randonneurs-austria.at/600-km-kaernten',route:'https://randonneurs-austria.at/600-km-kaernten',routeKind:'page'},
'BA|2027-06-10|1200|Banja Luka (B-HARD)':{page:'https://www.bhardultrarace.com/',route:'https://www.bhardultrarace.com/cp/route-synopsis/',routeKind:'page',reg:'https://my.bhardultrarace.com/',elev:16500,elevSource:'B-HARD: nominal route / okvirno',time:'05:00',actual:1215,surface:'road'}
};
official.forEach(e=>{Object.assign(e,details[[e.c,e.date,e.k,e.t].join('|')]||{});if(e.c==='AT'&&e.note!=='full'&&e.reg)e.regKind='shared'});
const townLabels={BA:{samac:'Šamac',orasje:'Orašje',laktasi:'Laktaši',gradiska:'Gradiška',tesanj:'Tešanj',obudovac:'Obudovac',pluzine:'Plužine'},RS:{indjija:'Inđija'},MK:{skopje:'Skoplje'}};
function displayTown(e){return homeAliases.get(e.c+'|'+townKey(e.t))||townLabels[e.c]?.[norm(e.t)]||e.t}
function normalizeTowns(){for(const e of [...official,...Object.values(state.eventSnapshots||{}),...(state.extra||[])])e.t=displayTown(e)}
function snapshotEvent(e){if(!e||!e.id||e.id.startsWith('own:'))return;state.eventSnapshots[e.id]={...e};}
function rememberEvents(){for(const e of official){let r=state.records[e.id];if(r?.status&&(!state.eventSnapshots[e.id]||r.status!=='done'))snapshotEvent(e);}}
const all=()=>{const m=new Map(official.map(e=>[e.id,e]));for(const [id,e] of Object.entries(state.eventSnapshots||{})){if(state.records[id]?.status&&(!m.has(id)||state.records[id].status==='done'))m.set(id,{...e,archived:!official.some(x=>x.id===id)});}for(const e of state.extra)m.set(e.id,e);return [...m.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.k-b.k||a.t.localeCompare(b.t));};
const rec=e=>state.records[e.id]||{}, status=e=>rec(e).status||'', isOwn=e=>e.id.startsWith('own:'), club=e=>e.clubName||(e.t.includes('B-HARD')?'B-HARD':meta[e.c]?.[2]||calendarContact(e)||t('Vlastiti unos','Personal entry')), org=e=>e.page||(e.c==='MK'?meta.MK[3]:e.clubWeb)||(e.c==='HR'?'https://randonneurscroatie.hr/kalendar/':meta[e.c]?.[3]||''), typeName=ty=>({brm:'BRM',lrm:'LRM',fleche:'Flèche',pbp:'PBP',perm:'Permanent',br:'BR',ultra:t('Ultra vožnja','Ultra ride'),other:t('Ostalo','Other')})[ty]||ty, dm=e=>e.timedStarts?.length?typeName('ultra')+' · '+e.timedStarts.map(start=>start.hours).sort((a,b)=>a-b).join(' / ')+' h':e.type==='ultra'?t('Ultra vožnja','Ultra ride')+' · '+fmt(e.k)+' km':e.type==='fleche'?'Flèche':e.type==='pbp'?'PBP '+e.k+' km':e.type==='lrm'?'LRM '+e.k+' km':(e.type==='perm'?'Permanent ':e.type==='br'?'BR ':'')+e.k+' km';
const sts=()=>[['',t('Bez statusa','No status')],['planned',t('Planiran','Planned')],['registered',t('Prijavljen','Registered')],['done',t('Odvožen','Completed')],['cancelled',t('Odustao','Withdrawn')]], statusName=s=>sts().find(a=>a[0]===s)?.[1]||'';const sum=a=>a.reduce((s,e)=>s+Number(e.k),0), planned=()=>all().filter(e=>['planned','registered'].includes(status(e))), completed=()=>all().filter(e=>status(e)==='done');
const sectionParams=new URLSearchParams(location.search);
const initialSection=new Map([['medunarodne','international'],['karta','map'],['postavke','settings'],['rezultati','results'],['novosti','news'],['permanenti','permanents']]).get(sectionParams.get('odjeljak')) || 'calendar';
let tab=sharedEventId()?'shared':readAwardsLink(sectionParams)?'awards':initialSection, countries=new Set(), distances=new Set(), month='', past=false, query='', maxElev='', surface='', sort='date', onlyChanges=false, onlyOpen=false;
const link=(u,label)=>safe(u)?`<a class="link" href="${esc(safe(u))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:'';
const actionIcons={
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2"/>',
  switch:'<path d="M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4"/>',
  form:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6M8 13h8m-8 4h6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  chart:'<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5 5.5-5.5"/>',
  trophy:'<path d="M7 4h10v6a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-4 0h8"/>',
  medal:'<circle cx="12" cy="15.5" r="5.5"/><path d="M8 11 5 3h4l3 7m4 1 3-8h-4l-3 7m0 4v3"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  route:'<circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h8a3.5 3.5 0 0 1 0 7h-8a3.5 3.5 0 0 0 0 7h8"/>',
  external:'<path d="M13 4h7v7m0-7-9 9m-1-8H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/>'
};
function actionLabel(icon,label) {
  return `<svg class="ui-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${actionIcons[icon]}</svg><span>${esc(label)}</span>`;
}
function actionButton(id,label,icon,primary=false) {
  return `<button id="${id}" type="button" class="ui-action${primary?' ui-action-primary':''}">${actionLabel(icon,label)}</button>`;
}
function actionLink(url,label,icon) {
  const href=safe(url);
  return href?`<a class="ui-action" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${actionLabel(icon,label)}</a>`:'';
}
const opt=(v,n,s)=>`<option value="${esc(v)}" ${String(v)===String(s)?'selected':''}>${esc(n)}</option>`, sel=(id,choices,v)=>`<select id="${id}" class="select">${choices.map(([k,n])=>opt(k,n,v)).join('')}</select>`, field=(label,body)=>`<label class="field">${esc(label)}${body}</label>`, input=(id,v,type='text',attrs='')=>`<input id="${id}" type="${type}" value="${esc(v??'')}" ${attrs}>`, btn=(id,label,cls='tool')=>`<button id="${id}" class="${cls}" type="button">${esc(label)}</button>`, chip=(kind,k,name,on)=>`<button class="chip ${on?'active':''}" data-${kind}="${esc(k)}" aria-pressed="${on}">${esc(name)}</button>`;
let selectedYear=year, internationalScope='europe', ecrStart=Math.max(2023,2023+4*Math.floor((year-2023)/4)), statYear='all', calendarMode='list';
if (sectionParams.get('pregled') === 'filtri') {
  selectedYear = 2027;
  month = '2027-05';
  countries.add('RS');
  distances.add('400');
}
const inSeason=(e,y)=>e.date>=`${y-1}-11-01`&&e.date<=`${y}-10-31`;
function isRegionalRide(e){return REGION.has(e.c) && !e.internationalOnly}
function base(){return official.filter(e=>isRegionalRide(e)&&inSeason(e,selectedYear)&&(past||e.date>=today))}
function matchesBrevetSearch(e,query,fields){
  let text=norm(String(query??'').trim());
  const source=fields.join(' ');
  const hay=townKey(source);
  const date=String(e.date||'');
  const [year,month,day]=date.split('-').map(Number);
  let valid=true;
  // ISO dates or day/month[/year] with optional spaces and trailing period.
  text=text.replace(/(^|\s)(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[./]\s*(\d{1,2})(?:[./]\s*(\d{4}|\d{2}))?\.?)(?=\s|$)/g,
    (whole,space,iy,im,id,ld,lm,ly)=>{
      const y=iy||ly, m=im||lm, d=id||ld;
      if(Number(d)!==day||Number(m)!==month||(y&&Number(y)!==(y.length===2?year%100:year)))valid=false;
      return space;
    });
  const needle=townKey(text);
  return valid && (hay.includes(needle) || (/[đĐ]/.test(source) && townKey(source.replace(/đ/gi,'d')).includes(needle)));
}
function filtered(){return base().filter(e=>(!countries.size||countries.has(e.c))&&(!distances.size||distances.has(e.type==='fleche'?'fleche':e.type==='lrm'?'lrm':String(e.k)))&&(!month||e.date.startsWith(month))&&(!maxElev||(e.elev!=null&&e.elev<=+maxElev))&&(!surface||e.surface===surface)&&(!onlyOpen||registrationState(e)==='open')&&(!onlyChanges||BRMChanges.kind(e))&&matchesBrevetSearch(e,query,[e.t,e.eventName,e.startLocation,calendarContact(e),e.p,club(e),country(e.c)])).sort((a,b)=>sort==='elev'?(a.elev??Infinity)-(b.elev??Infinity)||a.date.localeCompare(b.date):sort==='distance'?b.k-a.k||a.date.localeCompare(b.date):a.date.localeCompare(b.date)||a.k-b.k)}
function metrics(a){return `<div class="smallgrid">${a.map(([v,l])=>`<div class="metric"><b>${esc(v)}</b><span class="muted">${esc(l)}</span></div>`).join('')}</div>`}
function renderNav(){if(official.some(e=>isRegionalRide(e)&&e.date<today)) void hrLoad();$('headerSettings').setAttribute('aria-label',t('Postavke','Settings'));
  $('headerSettings').title=t('Postavke','Settings');
  $('headerSettings').setAttribute('aria-pressed',String(tab==='settings'));
  document.documentElement.lang=state.prefs.lang;document.body.classList.toggle('dark',state.prefs.dark);$('brand').textContent=t('Randonneur Kalendar','Randonneur Calendar');document.title=t('Randonneur Kalendar','Randonneur Calendar');$('headerGuide').title=t('Korisničke upute','User guide');$('headerGuide').setAttribute('aria-label',$('headerGuide').title);$('langHR').setAttribute('aria-pressed',String(state.prefs.lang==='hr'));$('langEN').setAttribute('aria-pressed',String(state.prefs.lang==='en'));$('themeToggle').textContent=state.prefs.dark?'☀':'☾';$('themeToggle').setAttribute('aria-label',t('Promijeni temu','Toggle theme'));let sections=[['calendar',t('Kalendar','Calendar')],['international',t('Međunarodne','International')],['map',t('Karta','Map')],['news',newsNavLabel()],['plan',t('Moj plan','My plan')],['results',t('Rezultati','Results')],['statistics',t('Statistika','Statistics')],['awards',t('Priznanja i rekordi','Awards and records')],['permanents',t('Permanenti','Permanents')]];if(tab==='shared')sections.push(['shared',t('Podaci o brevetu','Brevet details')]);$('nav').innerHTML=`<label class="mobile-section"><span>${t('Odjeljak','Section')}</span>${sel('mobileNav',tab==='settings' ? [...sections,['settings',t('Postavke','Settings')]] : sections,tab)}</label>`+sections.map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'active':''}" aria-current="${tab===k?'page':'false'}">${v}</button>`).join('');let bar=$('nav'),active=bar.querySelector('.active');if(active&&bar.scrollWidth>bar.clientWidth){let a=active.getBoundingClientRect(),b=bar.getBoundingClientRect();if(a.right>b.right)bar.scrollLeft+=a.right-b.right+8;else if(a.left<b.left)bar.scrollLeft-=b.left-a.left+8;}}
function nextBrevetStat(events) {
  let firstDate='';
  const rides=[];
  for (const event of events) {
    if (event.date<today || BRMChanges.kind(event)==='cancelled') continue;
    if (!firstDate || event.date<firstDate) {
      firstDate=event.date;
      rides.length=0;
    }
    if (event.date===firstDate) rides.push(event);
  }
  if (!rides.length) return '<div class="stat"><b>—</b><span>'+t('nema budućih termina','no upcoming events')+'</span></div>';
  const labels=rides.map(event=>displayTown(event)+' · '+dm(event));
  const items=rides.map((event,i)=>{
    const detail=labels.indexOf(labels[i])!==labels.lastIndexOf(labels[i]) ? (event.eventName || event.lrmName || club(event)) : '';
    return '<li>'+esc(labels[i]+(detail?' · '+detail:''))+'</li>';
  });
  const caption=rides.length===1 ? t('Sljedeći brevet','Next brevet') : t('Sljedeći breveti','Next brevets');
  return '<div class="stat next-brevets"><b>'+esc(dateFmt(firstDate))+'</b><span>'+caption+'</span><ul>'+items.join('')+'</ul></div>';
}
function renderCalendar(){
  $('season-dates').textContent=t(
    `Sezona ACP-a ${selectedYear}. traje od 1. studenoga ${selectedYear-1}. do 31. listopada ${selectedYear}. Za Super Randonneur računaju se vožnje od 1. siječnja do 31. prosinca iste kalendarske godine.`,
    `The ${selectedYear} ACP season runs from 1 November ${selectedYear-1} to 31 October ${selectedYear}. Super Randonneur counts rides from 1 January to 31 December of the same calendar year.`
  );
  const b=base(),f=filtered();
  homeCalendarHeader();
  renderActiveFilters();
  $('openFilter').textContent=t('Prijave otvorene','Entries open');
  $('openFilter').setAttribute('aria-pressed',String(onlyOpen));
  $('eyebrow').textContent=t('BRM / LRM · SEZONA ','BRM / LRM · SEASON ')+(selectedYear-1)+'/'+String(selectedYear).slice(-2);
  $('heading').textContent=t('Kalendar breveta','Brevet calendar');
  $('stats').innerHTML=nextBrevetStat(b);
  homeChart(b,f,month);
  $('search').placeholder=t('Traži datum, mjesto, organizatora ili klub','Search date, town, organiser or club');$('search').title=t('Npr. 5.12.2026., 5.12. ili 5.12.2026. Beograd','E.g. 2026-12-05, 5/12 or 2026-12-05 Beograd');$('search').value=query;$('countryFilters').innerHTML=chip('c','all',t('Sve države','All countries'),!countries.size)+Object.keys(meta).filter(c=>REGION.has(c)).map(c=>chip('c',c,country(c),countries.has(c))).join('');$('distFilters').innerHTML=chip('d','all',t('Sve duljine','All distances'),!distances.size)+['200','300','400','600','1000','lrm','fleche'].map(d=>chip('d',d,d==='lrm'?'LRM 1200+':d==='fleche'?'Flèche':d+' km',distances.has(d))).join('');$('extraFilters').innerHTML=field(t('BRM sezona','BRM season'),sel('seasonYear',Array.from(new Set([year-1,year,year+1,year+2,year+3,...official.map(e=>+e.date.slice(0,4)+(e.date.slice(5,7)>='11'?1:0))])).sort((a,b)=>a-b).map(y=>[y,`${y-1}/${y}`]),selectedYear))+field(t('Najviše uspona (m)','Max elevation gain (m)'),sel('maxElev',[['',t('Sve (i nepoznato)','All (including unknown)')],...[1000,2000,3000,5000,8000,12000].map(n=>[String(n),fmt(n)+' m'])],maxElev))+field(t('Podloga','Surface'),sel('surface',[['',t('Sve (i nepoznato)','All (including unknown)')],['road',t('Cesta – potvrđeno','Road – confirmed')],['gravel','Gravel'],['unknown',t('Nije navedeno','Not specified')]],surface))+field(t('Sortiranje','Sort'),sel('sort',[['date',t('Datum','Date')],['elev',t('Uspon ↑','Elevation ↑')],['distance',t('Duljina ↓','Distance ↓')]],sort));$('seasonYear').setAttribute('aria-describedby','season-dates');$('controls').innerHTML=`<label><input type="checkbox" id="past" ${past?'checked':''}> ${t('Prikaži protekle','Show past events')}</label>${btn('reset',t('Poništi filtre','Reset filters'),'reset')}${btn('csvFilter',t('Izvoz prikaza u CSV','Export view to CSV'))}${btn('icsFilter',t('Izvoz prikaza .ics','Export view .ics'))}`;$('controls').insertAdjacentHTML('beforeend',`<label class="brm-change-filter"><input type="checkbox" id="onlyChanges" ${onlyChanges?'checked':''}> ${t('Samo novi, izmijenjeni i otkazani','Only new, changed and cancelled')}</label>`);$('count').textContent=`${f.length} ${t('od','of')} ${b.length} ${t('događaja','events')}`+(month?' · '+monthName(month):'');$('planSummary').textContent=t('Moj plan: ','My plan: ')+planned().length+' · '+fmt(sum(planned()))+' km';$('controls').insertAdjacentHTML('beforeend',`<label><input type=checkbox id=annualMode ${calendarMode==='annual'?'checked':''}> ${t('Godišnji kalendar','Year grid')}</label>`);$('events').innerHTML=calendarMode==='annual'?annualGrid(f):homeList(f);seasonCompareBar();}
function eventList(a){if(!a.length)return `<div class="empty">${t('Nema događaja za odabrane kriterije.','No matching events.')}</div>`;if(tab==='calendar'&&sort!=='date')return `<div class="cards">${a.map(e=>card(e)).join('')}</div>`;return [...new Set(a.map(e=>e.date.slice(0,7)))].map(m=>{let x=a.filter(e=>e.date.startsWith(m));return `<section><div class="month"><h2>${esc(monthName(m))}</h2><span class="muted">${x.length} ${t('događaja','events')}</span></div><div class="cards">${x.map(e=>card(e)).join('')}</div></section>`}).join('')}
function card(e, showNewsBadges=true){const contact=calendarContact(e), followControl=followEventButton(e), regional=tab==='calendar', foldActions=!regional && tab!=='shared' && Boolean(followControl), publicView=regional||tab==='shared', open=registrationState(e)==='open', startLabel=publicView?startCountryLabel(e):'';let d=new Date(e.date+'T12:00:00'),r=rec(e),notes=[];if(e.unknownTown)notes.push(t('Mjesto starta nije navedeno.','Start town not specified.'));if(e.c==='BA' && calendarStartCountry(e)==='ME')notes.push(t('Start u Crnoj Gori · organizator BiH','Start in Montenegro · Bosnia & Herzegovina organiser'));if(e.note==='full')notes.push(t('Popunjeno prema organizatoru','Fully booked per organiser'));if(e.actual)notes.push(t('Trasa oko ','Route approx. ')+fmt(e.actual)+' km');if(e.eventName)notes.push(e.eventName);if(e.alternateStart)notes.push(t('Dodatni start','Alternative start')+' · '+e.alternateStart.place+' · '+fullDate(e.alternateStart.date));if(e.timedStarts)notes.push(...e.timedStarts.map(start=>start.hours+' h · '+fullDate(start.date)+' '+start.time));if(e.time)notes.push(t('Start ','Start ')+e.time);if(e.startLocation)notes.push(e.startLocation);if(e.endDate)notes.push(t('Završetak: ','End: ')+fullDate(e.endDate));if(e.lrmTimeLimit||e.timeLimit)notes.push(t('Limit: ','Time limit: ')+(e.lrmTimeLimit||e.timeLimit)+' h');if(e.fee)notes.push(t('Kotizacija: ','Entry fee: ')+e.fee);if(e.date<today)notes.push(t('Protekli termin','Past event'));return `<article class="event ${r.status==='done'?'done':''}" style="--country:${meta[e.c]?.[1]||'#64748b'}"><div class="date"><b>${d.getDate()}</b><span>${short()[d.getMonth()]}</span><small>${regional?d.getFullYear():days()[d.getDay()]}</small></div><div class="details">${regional?'':'<span class="tag">'+esc(dm(e))+'</span>'}<span class="tag country">${esc(country(e.c))}</span>${e.surface==='gravel'?'<span class="pill">Gravel</span>':''}${isOwn(e)?`<span class="pill">${t('Vlastiti unos','Personal')}</span>`:''}${e.organizerAnnounced?`<span class="pill">${t('Najava organizatora · ACP/LRM nepotvrđeno','Organiser announcement · ACP/LRM unconfirmed')}</span>`:''}${e.archived?`<span class="pill">${t('Arhivirani zapis','Archived record')}</span>`:''}${isOwn(e)||!showNewsBadges?'':BRMChanges.badge(e,state.prefs.lang==='en')}${showNewsBadges&&open?`<span class="brm-change reg-open">${t('PRIJAVE OTVORENE','ENTRIES OPEN')}</span>`:''}<h3>${esc(e.lrmName&&e.lrmName!==e.t?e.lrmName+" · "+e.t:e.t)}${regional?' · '+esc(dm(e))+(calendarStartCountry(e)&&calendarStartCountry(e)!==e.c?' ('+esc(startLabel)+')':''):startLabel?' ('+esc(startLabel)+')':''}</h3>${regional?'<div class="ride-actions">'+calendarEntryAction(e,open,false)+homePlanButton(e)+'</div>':tab==='international'?'<div class="ride-actions">'+homePlanButton(e)+'</div>':publicView?eventResultCard(e)+calendarEntryAction(e,open):''}${regional?`<details class="ride-more"><summary>${t('Pojedinosti','Details')}</summary>${eventResultCard(e)}${registrationListMarkup(e)}`:''}<p>${esc(club(e))}${contact&&norm(contact)!==norm(club(e))?' · '+esc(contact):''}</p><p>${e.elev!=null?`↑ <b>${fmt(e.elev)} m</b> <span class="subtle">${esc(e.elevSource||'')}</span>`:t('↑ Uspon nije potvrđen','↑ Elevation not confirmed')}</p>${notes.length?`<p>${esc(notes.join(' · '))}</p>`:''}${r.status==='done'?`<p class="oktext">✓ ${t('Odvožen','Completed')}${r.duration?' · '+esc(r.duration):''}${r.hom?' · '+esc(r.hom):''}</p>${r.activity?link(r.activity,t('Aktivnost','Activity')):''}`:''}${foldActions?'<details class="ride-more"><summary>'+t('Pojedinosti','Details')+'</summary>':''}<div class="actions">${link(org(e),e.serbiaId&&e.pageVerified?t('Najava i kontrole','Announcement and checkpoints'):eventDetails(e)?t('Detalji događaja','Event details'):t('Organizator','Organiser'))}${e.c==='MK'&&e.page&&e.page!==meta.MK[3]?link(meta.MK[3],t('Organizator','Organiser')):''}${e.route?link(e.route,e.routeKind==='page'?t('Opis / GPX na stranici','Route / GPX on page'):t('Trasa','Route')):`<span class="subtle">${t('Trasa nije potvrđena','Route not confirmed')}</span>`}${e.garminRoute?link(e.garminRoute,t('Garmin trasa','Garmin course')):''}${e.rulesUrl?link(e.rulesUrl,t('Pravila vožnje','Ride rules')):''}${registrationMarkup(e,!publicView)}${publicView&&open?'':registrationLinks(e)}${btnFor(e,'gcal',t('Google kalendar','Google Calendar'))}${calendarExtras(e)}${followControl}</div><div class="actions"><select aria-label="${t('Moj status','My status')}" class="status" data-status="${esc(e.id)}">${sts().map(([k,n])=>opt(k,n,r.status||'')).join('')}</select>${btnFor(e,'edit',t('Uredi moj zapis','Edit my record'))}${['calendar','international'].includes(tab)?seasonComparePick(e):''}</div>${regional||foldActions?'</details>':''}</div></article>`}
function btnFor(e,action,label){return `<button class="tool" data-${action}="${esc(e.id)}">${esc(label)}</button>`}
function renderOther(){let p=planned(),r=completed(),o=$('other');if(tab==='plan'){let planFilter=seasonPlanFilter(p);p=seasonPlannedRides(p);o.innerHTML=`<h2>${t('Moj plan','My plan')}</h2>${planFilter}${metrics([[p.length,t('Planiranih / prijavljenih','Planned / registered')],[fmt(sum(p))+' km',t('Planirana kilometraža','Planned distance')],[p.filter(e=>status(e)==='registered').length,t('Prijavljenih','Registered')]])}<div class="row">${actionButton('addOwn',t('Dodaj vlastiti događaj','Add personal event'),'plus',true)}${actionButton('icsPlan',t('Izvoz plana .ics','Export plan .ics'),'calendar')}${actionButton('csvPlan',t('Izvoz plana CSV','Export plan CSV'),'download')}</div>${planNews(p)}${eventList(p)}`;}
else if(tab==='results'){renderResultsSection();}
else if(tab==='news')renderNews();else if(tab==='shared')renderShared();else if(tab==='international')renderInternational();else if(tab==='map')renderMap();else if(tab==='statistics')renderStatistics();else if(tab==='awards')renderAwardsSection();else if(tab==='permanents')renderPermanents();else renderSettings();}
function valid(e){return status(e)==='done'&&!!String(rec(e).hom||'').trim()&&e.date<=today}
function awardKm(e){return e.type==='pbp'?1200:e.type==='fleche'?Number(rec(e).actual||e.k):e.k}
function period(start,years){let d=new Date(start+'T12:00:00');d.setFullYear(d.getFullYear()+years);return iso(d)}
const progress=(n,total)=>`<div class="progress"><i style="width:${Math.min(100,n/total*100)}%"></i></div>`, check=(label,n,need)=>`<div class="checkline"><span>${esc(label)}</span><b class="${n>=need?'oktext':''}">${n>=need?'✓ ':''}${Math.min(n,need)} / ${need}</b></div>`;
function periodMonths(start){let [y,m]=start.split('-').map(Number);return Array.from({length:12},(_,i)=>{let d=new Date(y,m-1+i,1);return iso(d).slice(0,7)})}
// Optional route details from the organiser which are absent from the catalogue cards.
const hrPermanentDetails={
  'permanent-200-km-antivalentinovo':{actual:221.29,elev:1800,limit:'13:30',fee:'10 €',place:'Požega – Birc, Osječka 19'},
  'permanent-200-km-kondric':{actual:203.91,elev:1453,limit:'13:30',fee:'10 €',place:'Caffe bar Breza, Kardinala Alojzija Stepinca 11, Kondrić'},
  'permanent-200-km-novi-zagreb':{actual:206,elev:1600,limit:'13:30',fee:'10 €',place:'Dugave, pivnica „Kaj god”, Hribarov prilaz 6'},
  'permanent-200-km-osijek_baranjski_zmaj':{actual:203.7,elev:807,limit:'13:30',fee:'10 €',place:'Trg bana Josipa Jelačića 8, Donji grad, Osijek'},
  'permanent-400-km-saborski-medo':{fee:'10 €'},
  'croatian-super-randonnee':{fee:'15 €',limit:'60:00',special:true}
};
function croatianPermanent(route) {
  const details=hrPermanentDetails[new URL(route.url).pathname.split('/').filter(Boolean).pop()]||{};
  return {...route,...details,t:route.title,k:route.km,page:route.url,type:details.special?'other':'perm',
    limit:route.limit||details.limit,fee:route.fee||details.fee};
}
function rc12PreviousMonth(date) {
  return /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(date || '') ? seriesMonth(date.slice(0,7),-1) : '';
}
function rc12RideMonth(date, type, original, creditMonth) {
  const actual=(date || '').slice(0,7);
  if (!actual || !['brm','lrm','pbp'].includes(type)) return actual;
  if (original && /^\d{4}-\d{2}-\d{2}$/.test(original) && original<=date &&
      Number.isFinite(Date.parse(original)) && new Date(original).toISOString().slice(0,10)===original) return original.slice(0,7);
  return creditMonth && creditMonth===rc12PreviousMonth(date) ? creditMonth : actual;
}
function rcMonth(e) {
  const r=rec(e);
  return rc12RideMonth(e.date,e.type,r.originalDate ?? e.originalDate,r.rc12Month ?? e.rc12Month);
}
function rcCalendar(m){let hr=official.filter(e=>e.c==='HR'&&e.date.startsWith(m)&&['brm','lrm'].includes(e.type)&&e.k>=200&&!e.cancelled&&!['cancelled','canceled'].includes(e.status));let complete=m>=`${year-1}-11`&&m<=`${year}-10`&&String(window.BRM_SYNC?.data?.season)===String(year)&&window.BRM_SYNC?.status==='online'&&Date.now()-Date.parse(window.BRM_SYNC?.data?.checkedAt)<7*86400000&&Date.now()-Date.parse(window.BRM_SYNC?.data?.lrmCheckedAt)<7*86400000;return {hr,complete}}
function rc12StartPicker(id, start) {
  const [yearText, month] = start.split('-');
  const currentYear = Number(yearText);
  const firstYear = 2024, lastYear = 2099;
  const years = Array.from({length: lastYear - firstYear + 1}, (_, index) => firstYear + index);
  if (!years.includes(currentYear)) years.push(currentYear);
  years.sort((a, b) => a - b);
  const monthOptions = months().map((name, i) => [String(i + 1).padStart(2, '0'), name]);
  return `<fieldset class="rc12-start-picker"><legend>${t('Početak serije', 'Series start')}</legend>
    ${field(t('Mjesec', 'Month'), sel(id+'Month', monthOptions, month))}
    ${field(t('Godina', 'Year'), sel(id+'Year', years.map(y => [y,y]), currentYear))}
  </fieldset>`;
}
function rc12SelectedStart(id) {
  return $(id+'Year').value+'-'+$(id+'Month').value;
}
function monthAward(title) {
  const published=seasonUsingPublic(), rider=published?publishedPersonalRider():null;
  const history=rc12AwardHistory(published?state.prefs.statisticsRider:'');
  const months=rc12MonthlyFinishes(published?(rider?.rides||[]):rc12LogRides());
  const period=rc12SuggestedPeriod(months,history);
  const manual=state.prefs.rcStartContext===rc12ProgressContext();
  const start=manual?state.prefs.rcStart:period.start;
  const series=rc12Series({name:rider?.name,months},start,history);
  const tiles=series.slots.map((m,i)=>{
    const entry=series.months[i], status=history.used.has(m)?'used':entry.status, credited=rc12Counts(status);
    const ride=entry.ride?'<small>'+esc(fullDate(entry.ride.date)+' · '+entry.ride.title)+'</small>':'';
    const suggestion=!credited && status!=='used' && m>=today.slice(0,7)?seasonMissingButton('rc12',m,monthName(m)):'';
    return `<div class="monthtile ${credited?'ok':''}" data-rc12-month="${m}" data-rc12-status="${status}">
      ${credited?'✓':'○'} ${esc(short()[+m.slice(5)-1])} ${m.slice(2,4)}<br>
      <small>${esc(rc12StatusLabel(status))}</small>${ride}${suggestion}</div>`;
  }).join('');
  const open=published?'data-rc12-published="'+esc(state.prefs.statisticsRider)+'"':'data-rc12-open';
  return `<div class="panel" id="rc12"><div class="medal-progress-head"><h3>${title}</h3>${medalGallery.thumbnail('rc12')}</div>
    ${rc12StartPicker('rcStart',start)}
    <div class="rc12-range">${esc(rc12PeriodText(period,start))}${manual?' <button type="button" class="tool" id="rc12Auto">'+t('Odredi automatski','Choose automatically')+'</button>':''}</div>
    ${history.unknown.length?'<p>'+esc(rc12HistoryNotice(history))+'</p>':''}
    <p><b>${series.count} / 12</b> ${t('mjeseci','months')}</p>${progress(series.count,12)}<div class="monthgrid">${tiles}</div>
    <p class="subtle">${t('Za RC12 se računa jedan BRM ili LRM sa službenim brojem homologacije u svakom od 12 uzastopnih mjeseci. Permanent od najmanje 200 km traži broj homologacije i potvrdu RC-a za mjesec bez organiziranog breveta. Za tu iznimku aplikacija provjerava hrvatske termine.','RC12 counts one BRM or LRM with an official homologation number in each of 12 consecutive months. A permanent of at least 200 km needs a homologation number and RC confirmation for a month with no organised brevet. For this exception, the app checks Croatian dates.')}</p>
    <button class="primary" ${open}>${t('Popuni RC12 zahtjev (Word)','Fill RC12 application (Word)')}</button>
    ${btn('goPerm',t('Pogledaj permanente','Browse permanents'))}${link('https://randonneurscroatie.hr/titule/',t('Službena pravila','Official rules'))}</div>`;
}
let permanentCountry=sectionParams.get('drzava')?.toUpperCase()==='SI'?'SI':'HR';
let renderedPermanentGroup;
function permanentResults(route) {
  const rows=route.results;
  const empty=t('Organizator na stranici ove rute još nije objavio potvrđene završetke.',
    'The organiser has not yet published confirmed finishes on this route page.');
  return '<details class="permanent-results" data-results-url="'+esc(route.url)+'"><summary>'+t('Pojedinosti','Details')+' · '+t('Potvrđeni završeci','Confirmed finishes')+
    ' · '+fmt(rows.length)+'</summary>'+followButton('permanent',route.url)+(rows.length?
      hrTable([t('Datum','Date'),t('Vozač','Rider'),t('Vrijeme vožnje','Ride time')],
        [...rows].reverse().map(([day,name,time])=>[esc(fullDate(day)),esc(name),esc(time||'—')])):
      '<p>'+empty+'</p>')+'</details>';
}
function renderPermanents(){
  const heading='<h2>'+t('Permanent breveti','Permanent rides')+'</h2>'+
    '<div class="hr-switch" role="group" aria-label="'+t('Država organizatora','Organiser country')+'">'+
    ['HR','SI'].map(code=>'<button class="ui-action" type="button" data-permanent-country="'+code+'" aria-pressed="'+
      (code===permanentCountry)+'">'+actionLabel('route',rcCountry(code))+'</button>').join('')+'</div>';
  const group=hrStats.feed?.permanents?.[permanentCountry];
  renderedPermanentGroup=group;
  void hrLoad();
  if (!group) {
    $('other').innerHTML=heading+'<p>'+t('Učitavanje kataloga permanenata…','Loading permanent rides…')+'</p>';
    return;
  }
  if (permanentCountry==='SI') {

    const cards=group.routes.map(route=>'<article class="panel"><h3>'+esc(route.title)+' · '+fmt(route.actual)+' km</h3>'+
      (route.place?'<p>'+esc(route.place)+'</p>':'')+actionLink(route.url,
          t('Detalji i prijava','Details and registration'),'external')+permanentResults(route)+'</article>').join('');
    $('other').innerHTML=heading+
      '<p>'+t('Rute svih duljina iz kataloga Randonneurs Slovenija. Na stranici rute provjeri uvjete i način prijave.',
        'Routes of all distances from the Randonneurs Slovenija catalogue. Check the route page for its entry instructions.')+'</p>'+
      '<div class="awardgrid">'+cards+'</div>';
    return;
  }
  const form='https://randonneurscroatie.hr/o-nama/prijavi-permanent-brevet/';
  const subject=t('Upit o permanent brevetu','Permanent brevet enquiry');
  const cards=group.routes.map(croatianPermanent).map(p=>`<div class="panel">
    <h3>${esc(p.t)} · ${p.k} km</h3><p>${esc(p.place)}</p>${p.startAddress && !p.place?.toLowerCase().includes(p.startAddress.toLowerCase())?'<p>'+esc(p.startAddress)+'</p>':''}
    ${p.actual?`<p>${t('Stvarna duljina','Actual distance')}: ${fmt(p.actual)} km</p>`:''}
    ${p.elev?`<p>↑ ${fmt(p.elev)} m</p>`:''}
    ${p.limit?`<p>${t('Vremenski limit','Time limit')}: ${esc(p.limit)} h</p>`:''}
    ${p.fee?`<p>${t('Kotizacija','Entry fee')}: ${esc(p.fee)}</p>`:''}
    ${p.noteHR?`<p>${esc(t(p.noteHR,p.noteEN))}</p>`:''}
    <p class="subtle">${p.special?t('Posebna permanentna vožnja, nije BRM; ne ulazi automatski u RC12.','Special permanent ride, not a BRM; not automatically eligible for RC12.'):t('Moguće za RC12 uz ispunjene uvjete.','Potential RC12 eligibility subject to rules.')}</p>
    <div class="actions">${actionLink(p.page,t('Detalji i trasa','Details and route'),'external')}
      <button type="button" class="ui-action ui-action-primary" data-perm="${esc(p.page)}">${actionLabel('plus',t('Dodaj u moj plan','Add to my plan'))}</button>
    </div>${permanentResults(p)}</div>`).join('');
  $('other').innerHTML=`${heading}
    <p>${t('Odaberi rutu i datum vožnje. Prijavi se za vožnju putem službenog obrasca Randonneurs Croatie.','Choose a route and a date, then register using the official Randonneurs Croatie form. If you have a question about Croatian permanents, email the organiser.')}</p>
    <div class="row permanent-actions">
      <a class="ui-action ui-action-primary" href="${form}" target="_blank" rel="noopener noreferrer">${actionLabel('external',t('Prijavi se za vožnju','Register for a ride'))}</a>
      <a class="ui-action" href="mailto:permanent@randonneurscroatie.hr?subject=${encodeURIComponent(subject)}">${actionLabel('mail',t('Pošalji upit','Email the organiser'))}</a>
    </div>
    <div class="awardgrid">${cards}</div>
    <p>${actionLink('https://randonneurscroatie.hr/permanent-breveti/',t('Službeni popis permanenata','Official permanent list'),'external')}</p>`;
}
document.addEventListener('click',event=>{
  const choice=event.target.closest('[data-permanent-country]');
  if (!choice) return;
  permanentCountry=choice.dataset.permanentCountry;
  renderPermanents();
  document.querySelector('[data-permanent-country][aria-pressed="true"]')?.focus({preventScroll:true});
});
function renderAwardProgress(){const longRides=longAwardSource();let yr=state.prefs.srYear,r=seasonAwardResults().filter(e=>e.date.startsWith(String(yr))&&e.type==='brm');let n=seriesDistances.filter(k=>r.some(e=>e.k===k)).length;$('other').insertAdjacentHTML('beforeend',`<p class="notice">${t('Odaberi „Pronađi” uz nedostajuću duljinu ili mjesec. Vožnju iz ponuđenih termina možeš dodati u Moj plan. Za ispunjenje uvjeta računa se odvoženi brevet s homologacijom. Osobne vožnje dodaješ pod Rezultati.','Choose Find for a missing distance or month and add a matching ride to My plan. Completed rides with a homologation count towards qualification. Enter your own rides in Results.')}</p><div class="awardgrid"><div class="panel" id="sr"><div class="medal-progress-head"><h3>Super Randonneur (RC)</h3>${medalGallery.thumbnail('sr')}</div>${field(t('Kalendarska godina','Calendar year'),sel('srYear',Array.from({length:101},(_,i)=>[2000+i,2000+i]),yr))}<p><b>${n} / 4</b></p>${progress(n,4)}${[200,300,400,600].map(k=>check('BRM '+k+' km',r.some(e=>e.k===k)?1:0,1)+(r.some(e=>e.k===k)?'':seasonMissingButton('sr',k,k+' km'))).join('')}<p class="subtle">${t('Točne duljine; 1.1.–31.12., bez zamjene dužim brevetom (RC).','Exact distances; 1 Jan–31 Dec, no substitution (RC).')}</p>${seasonUsingPublic() && n===seriesDistances.length ? btn('sr-progress-request',srRequestLabel(),'primary') : ''}${link('https://randonneurscroatie.hr/titule/',t('Pravila RC','RC rules'))}</div>${monthAward('RC12')}${longAward(5000,state.prefs.r5Start,4,longRides)}${longAward(10000,state.prefs.r10Start,6,longRides)}</div>`)}


// Move the existing signature along the viewport edge until it reaches its footer slot.
const bikeMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let bikeFrame = 0;
function positionAuthorBike() {
  bikeFrame = 0;
  const slot = document.getElementById('author-bike-slot');
  if (!slot) return;

  const bike = slot.firstElementChild;
  const bounds = slot.getBoundingClientRect();
  const edge = 4;
  const viewportHeight = document.documentElement.clientHeight;
  const scrollY = Math.max(0, window.scrollY);
  const remaining = bounds.bottom - (viewportHeight - edge);
  const pageFits = document.documentElement.scrollHeight <= viewportHeight;
  if (bikeMotionPreference.matches || pageFits || remaining <= 0) {
    bike.classList.remove('riding');
    bike.style.removeProperty('--bike-x');
    return;
  }

  const progress = scrollY / (scrollY + remaining);
  const x = edge + (bounds.left - edge) * progress;
  bike.style.setProperty('--bike-x', x.toFixed(2) + 'px');
  bike.classList.add('riding');
}

function scheduleAuthorBike() {
  if (!bikeFrame) bikeFrame = requestAnimationFrame(positionAuthorBike);
}
window.addEventListener('scroll', scheduleAuthorBike, {passive: true});
window.addEventListener('resize', scheduleAuthorBike);
window.addEventListener('pageshow', scheduleAuthorBike);
bikeMotionPreference.addEventListener('change', scheduleAuthorBike);
if ('ResizeObserver' in window) {
  new ResizeObserver(scheduleAuthorBike).observe(document.body);
}

function renderFooter(){
  $('footer').innerHTML=`<div><b>${t('Izvori i napomene','Sources and notes')}</b>
  <div class="footer-organisers footer-international">
    <span class="footer-international-label" id="footer-international-label">${actionLabel('globe',t('Međunarodni kalendari','International calendars'))}</span>
    <div class="footer-organiser-links" role="group" aria-labelledby="footer-international-label">
      <a class="link" href="https://www.audax-club-parisien.com/en/our-organizations/brm-world/" target="_blank" rel="noopener noreferrer" title="Audax Club Parisien" aria-label="ACP · Audax Club Parisien">ACP</a>
      <a class="link" href="https://www.randonneursmondiaux.org/" target="_blank" rel="noopener noreferrer" title="Les Randonneurs Mondiaux" aria-label="LRM · Les Randonneurs Mondiaux">LRM</a>
    </div>
  </div>
  <div class="footer-organisers"><span id="footer-organiser-label">${t('Nacionalni organizatori','National organisers')}</span>
    <div class="footer-organiser-links" id="footer-organisers" role="group" aria-labelledby="footer-organiser-label"></div></div>
  <p>${t('Podaci se mogu promijeniti. Provjeri kod organizatora prije prijave i putovanja. Osobna evidencija nije javna; pohranjena je lokalno u pregledniku.','Dates and details may change. Verify with the organiser before registration and travel. Personal records are not public; stored locally in your browser.')}</p></div><div class="sync-meta"><div class="author-signature">
    <a class="link footer-contact" id="kontakt" href="#kontakt" aria-haspopup="dialog" aria-controls="contact-dialog">${t('Kontakt','Contact')}</a>
    ${link("https://www.cloudflare.com/privacypolicy/",t("Privatnost analitike","Analytics privacy"))}
    <span id="author-bike-slot"><img src="autorski-znak.webp" width="360" height="240" alt="${t('Autorski znak – cestovni bicikl','Author’s mark – road bicycle')}"></span>
  </div></div>`;
  $('footer-organisers').append($('footer-organiser-links').content.cloneNode(true));
  renderBRMSync(state.prefs.lang==='en');
  scheduleAuthorBike();
}
function render(){if(tab!=='awards'||awardsView!=='forms'){awardForms.resetCandidate();$('other').querySelector('.regional-forms')?.remove();}if(tab!=='news'){newsCountry='';newsSession.clear()}if(tab!=='map')disposeMap();renderNav();let c=tab==='calendar';$('hero').hidden=!c;$('filters').hidden=!c;$('events').hidden=!c;$('other').hidden=c;if(c)renderCalendar();else renderOther();seasonCompareBar();renderFooter()}
function edit(e){let r=e?rec(e):{},own=!e||isOwn(e),st=r.status||(tab==='results'?'done':'planned'),dlg=$('editor');dlg.innerHTML=`<form id="editForm"><h2>${t('Osobni zapis','Personal record')}</h2>${own?field(t('Mjesto / naziv','Town / name'),input('eTown',e?.t,'text','required maxlength="200"'))+field(t('Datum','Date'),input('eDate',e?.date||today,'date','required'))+field(t('Država organizatora','Organising country'),sel('eCountry',Object.keys(ISO_COUNTRIES).sort((a,b)=>country(a).localeCompare(country(b))).map(c=>[c,country(c)]),e?.c||'HR'))+field(t('Vrsta','Type'),sel('eType',['brm','lrm','fleche','pbp','perm','br','ultra','other'].map(k=>[k,typeName(k)]),e?.type||'brm'))+field(t('Duljina (km)','Distance (km)'),input('eKm',e?.k||200,'number','required min="1" max="20000"')): `<p><b>${esc(e.t)} · ${esc(dm(e))}</b> · ${fullDate(e.date)}</p>`}${field(t('Status','Status'),sel('eStatus',sts(),st))}${field(t('Homologacijski broj (ACP / LRM / RCP)','Homologation number (ACP / LRM / RCP)'),input('eHom',r.hom,'text','maxlength="100"'))}${field(t('Vrijeme (hh:mm)','Elapsed time (hh:mm)'),input('eDuration',r.duration,'text','placeholder="37:12" pattern="[0-9]{1,4}:[0-5][0-9](:[0-5][0-9])?" maxlength="10"'))}${field(t('Vrijeme vožnje (hh:mm)','Moving time (hh:mm)'),input('eMoving',r.moving,'text','placeholder="30:45" pattern="[0-9]{1,4}:[0-5][0-9](:[0-5][0-9])?" maxlength="10"'))}<p id="timeSummary" class="subtle"></p>${field(t('Poveznica aktivnosti (Garmin / Strava)','Activity link (Garmin / Strava)'),input('eActivity',r.activity,'url','maxlength="1000"'))}${field(t('Stvarna udaljenost (km)','Actual distance (km)'),input('eActual',r.actual,'number','min="1" max="20000" step="0.01"'))}${field(t('Ostvareni uspon (m)','Actual elevation (m)'),input('eElev',r.elev,'number','min="0" max="200000"'))}<label><input type=checkbox id=eISR ${r.isrUsed?'checked':''}> ${t('Već iskorišten za ISR priznanje','Previously claimed for ISR')}</label>${field(t('Napomena','Notes'),`<textarea id="eNotes" maxlength="3000">${esc(r.notes||'')}</textarea>`)}<label><input id="eRc" type="checkbox" ${r.rcConfirmed?'checked':''}> ${t('RC je potvrdio prihvatljivost permanenta za RC12 (nema organiziranog breveta)','RC confirmed permanent eligibility for RC12 (no organised brevet)')}</label><p id="rcHint" class="subtle"></p><details id="eRcDelay"><summary>${t('Odgoda za RC12','Postponed ride for RC12')}</summary><label><input id="eRcPrevious" type="checkbox"> <span id="eRcMonthLabel"></span></label></details><div class="row editor-actions">${btn('closeEditor',t('Odustani','Cancel'))}${e&&state.extra.some(x=>x.id===e.id)?btn('deleteOwn',t('Obriši vlastiti unos','Delete personal entry'),'reset'):''}<button class="primary" type="submit">${t('Spremi','Save')}</button></div></form>`;dlg.showModal();for(const k of ['eDuration','eMoving','eActual'])$(k).addEventListener('input',editorTimeSummary);editorTimeSummary();
const original=r.originalDate ?? e?.originalDate;
const savedDate=e?.date||'', actualMonth=savedDate.slice(0,7);
const savedMonth=rc12RideMonth(savedDate,e?.type,original,r.rc12Month ?? e?.rc12Month);
const delay=$('eRcDelay'), previous=$('eRcPrevious');
previous.checked=!!savedMonth && savedMonth!==actualMonth;
delay.open=previous.checked;
function editorCreditMonth(date){
  return date===savedDate && savedMonth && savedMonth!==actualMonth ? savedMonth : rc12PreviousMonth(date);
}
const rcHint=()=>{let ty=own?$('eType').value:e.type,dt=own?$('eDate').value:e.date,cal=rcCalendar(dt.slice(0,7));const month=editorCreditMonth(dt);
delay.hidden=!['brm','lrm','pbp'].includes(ty)||!month||month<'2024-01';
if (delay.hidden) previous.checked=false;
$('eRcMonthLabel').textContent=month ? t('Računaj za ','Count towards ')+seriesLabel(month) : '';
$('eRc').closest('label').hidden=ty!=='perm';$('rcHint').textContent=ty!=='perm'?'':cal.hr.length?t('U hrvatskom kalendaru postoji organizirani BRM/LRM u tom mjesecu; permanent se ne računa.','Croatian calendar has an organised BRM/LRM that month; permanent does not count.'):cal.complete?t('Nema hrvatskog BRM/LRM termina u učitanoj bazi. Potrebna potvrda RC.','No Croatian BRM/LRM listed. RC confirmation required.'):t('Kalendar nije potpun ili svjež za taj mjesec. Potrebna potvrda RC.','Calendar incomplete or stale for that month. RC confirmation required.')};rcHint();if(own){$('eType').onchange=rcHint;$('eDate').onchange=()=>{previous.checked=false;rcHint()};}$('closeEditor').onclick=()=>dlg.close();if($('deleteOwn'))$('deleteOwn').onclick=()=>{if(confirm(t('Obrisati ovaj zapis?','Delete this entry?'))){state.extra=state.extra.filter(x=>x.id!==e.id);delete state.records[e.id];save();dlg.close();render()}};$('editForm').onsubmit=ev=>{ev.preventDefault();if(!validEditorTimes())return;let id=e?.id;if(own){let x={...(e||{}),id:id||'own:'+crypto.randomUUID(),t:$('eTown').value.trim(),date:$('eDate').value,c:$('eCountry').value,k:+$('eKm').value,type:$('eType').value,p:'',surface:'unknown'};if(!x.t)return;id=x.id;state.extra=state.extra.filter(z=>z.id!==id).concat(x)}let val=k=>$(k).value.trim();if(!own&&val('eStatus')==='done'&&state.records[id]?.status!=='done')snapshotEvent(e);state.records[id]={...(state.records[id]||{}),status:val('eStatus'),hom:val('eHom'),duration:val('eDuration'),moving:val('eMoving'),activity:safe(val('eActivity')),isrUsed:$('eISR').checked,actual:val('eActual')?+val('eActual'):null,elev:val('eElev')?+val('eElev'):null,notes:val('eNotes'),rcConfirmed:$('eRc').checked,originalDate:(!delay.hidden && (!own||val('eDate')===savedDate) && (previous.checked ? original?.slice(0,7)===editorCreditMonth(own?val('eDate'):e.date) : savedMonth===actualMonth)) ? (original||'') : '',rc12Month:previous.checked && !delay.hidden ? editorCreditMonth(own?val('eDate'):e.date) : ''};save();dlg.close();render()}}
function download(name,content,type){let url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const csvCell=x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';function csv(a){let rows=[t(['Datum','Država organizatora','Mjesto','Vrsta','km','Uspon (m)','Klub','Kontakt','Status','Homologacija','Vrijeme','Stvarni km','Ostvareni uspon','Napomena','Organizator / detalji','Trasa','Prijava','Vrijeme vožnje','Aktivnost','ISO država','Vrsta kod','Status kod','ID','Prvotni datum','RC potvrda','ISR iskorišten','Mjesec za RC12'],['Date','Organising country','Town','Type','km','Elevation (m)','Club','Contact','Status','Homologation','Elapsed time','Actual km','Actual elevation','Notes','Organiser / details','Route','Registration','Moving time','Activity','ISO country','Type code','Status code','ID','Original date','RC confirmation','ISR claimed','RC12 month']),...a.map(e=>[e.date,country(e.c),e.t,typeName(e.type),e.k,e.elev,club(e),calendarContact(e),statusName(status(e)),rec(e).hom,rec(e).duration,rec(e).actual,rec(e).elev,rec(e).notes,org(e),e.route,e.reg,rec(e).moving,rec(e).activity,e.c,e.type,status(e),e.id,rec(e).originalDate,rec(e).rcConfirmed?'1':'0',rec(e).isrUsed?'1':'0',rcMonth(e)!==e.date.slice(0,7)?rcMonth(e):''])];download('Randonneur_'+tab+'.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8')}
function nextDay(d){let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return iso(x)}function calendarEnd(e){let d=String(e.endDate||e.end||'').slice(0,10);if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=e.date)return nextDay(d);let start=timeSeconds(e.time),limit=timeSeconds(e.lrmTimeLimit||e.timeLimit);if(start!==null&&limit!==null&&start<86400&&limit>0){let x=new Date(e.date+'T12:00:00');x.setDate(x.getDate()+Math.floor((start+limit-1)/86400));return nextDay(iso(x));}return nextDay(e.date)}const ical=s=>String(s??'').replaceAll('\\','\\\\').replaceAll('\r','').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,'), compact=d=>d.replaceAll('-',''), titleEvent=e=>`${dm(e)} · ${e.t}`, desc=e=>`${country(e.c)} · ${club(e)}\n${e.time?'Start: '+e.time+'\n':''}${org(e)}${e.route?'\n'+e.route:''}`;
function ics(a){let stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Randonneur//Calendar//HR','CALSCALE:GREGORIAN'];a.forEach(e=>{lines.push('BEGIN:VEVENT','UID:'+encodeURIComponent(e.id)+'@brm-kalendar.github.io','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+compact(e.date),'DTEND;VALUE=DATE:'+compact(calendarEnd(e)),'SUMMARY:'+ical(titleEvent(e)),'DESCRIPTION:'+ical(desc(e)),'LOCATION:'+ical(e.t),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+ical(t('Podsjetnik na brevet','Brevet reminder')),'END:VALARM','END:VEVENT')});lines.push('END:VCALENDAR');download('Randonneur_'+tab+'.ics',lines.join('\r\n')+'\r\n','text/calendar;charset=utf-8')}
function google(e){let p=new URLSearchParams({action:'TEMPLATE',text:titleEvent(e),dates:compact(e.date)+'/'+compact(calendarEnd(e)),details:desc(e),location:e.t});window.open('https://calendar.google.com/calendar/render?'+p,'_blank','noopener,noreferrer')}
function reset(){countries.clear();distances.clear();month='';query='';maxElev='';surface='';sort='date';past=false;onlyChanges=false;onlyOpen=false;render()}
function toggle(set,k){if(k==='all')set.clear();else if(set.has(k))set.delete(k);else set.add(k)}
document.addEventListener('click',ev=>{let b=ev.target.closest('button');if(!b||b.closest('#editor'))return;let d=b.dataset;if(d.perm!==undefined){let p=hrStats.feed?.permanents?.HR?.routes.find(route=>route.url===d.perm);if(p)edit({...croatianPermanent(p),id:'own:'+crypto.randomUUID(),c:'HR',date:today,p:'',clubName:'Randonneurs Croatie',surface:'unknown'});return}if(d.tab){if(d.tab!=='shared')clearSharedEvent();tab=d.tab;render();window.scrollTo(0,0);return}if(d.c){toggle(countries,d.c);renderCalendar();return}if(d.d){toggle(distances,d.d);renderCalendar();return}if(d.jumpmonth){month=d.jumpmonth;calendarMode='list';renderCalendar();return}if(d.m){month=month===d.m?'':d.m;renderCalendar();$('bars').querySelector('[data-m="'+d.m+'"]')?.focus({preventScroll:true});return}
if(b.id==='rc12Auto'){
  delete state.prefs.rcStartContext;
  save();render();$('rcStartMonth')?.focus({preventScroll:true});return;
}
if(d.homePlan){
  const e=official.find(ride=>ride.id===d.homePlan);
  if(!e || ['planned','registered','done'].includes(status(e)))return;
  state.records[e.id]={...rec(e),status:'planned'};
  save();render();
  if(tab!=='calendar')return;
  $('homeFeedback').textContent=saveError?t('Odabir nije spremljen u pregledniku.','The browser could not save the selection.'):
    t('Dodano u Moj plan','Added to my plan')+' · '+fullDate(e.date)+' · '+displayTown(e)+' · '+dm(e);
  return;
}
if(b.id==='homeMore'){homeLimit+=8;renderCalendar();return}if(d.share||d.deadline||d.reminder){let e=official.find(x=>x.id===(d.share||d.deadline||d.reminder))||all().find(x=>x.id===(d.share||d.deadline||d.reminder));if(e){if(d.share)shareBrevet(e);else if(d.deadline)googleDeadline(e);else ics([e]);}return}if(d.edit||d.gcal){let e=all().find(x=>x.id===(d.edit||d.gcal));if(e)d.edit?edit(e):google(e);return}switch(b.id){case'openFilter':
  onlyOpen=!onlyOpen;
  renderCalendar();
  if (onlyOpen && matchMedia('(max-width: 690px)').matches) {
    $('events').setAttribute('tabindex','-1');
    $('events').focus({preventScroll:true});
    $('events').scrollIntoView({block:'start'});
  }
  break;case'newsRead':markNewsRead();break;case'goPerm':tab='permanents';render();window.scrollTo(0,0);break;case'reset':reset();break;case'addOwn':edit();break;case'csvFilter':csv(filtered());break;case'csvPlan':csv(seasonPlannedRides(planned()));break;case'csvResults':csv(filterResults(completed()));break;case'importCSV':$('csvFile').click();break;case'csvStats':csv(statSelection());break;case'refreshData':refreshData(true);break;case'suggestR5':case'suggestR10':suggestLongPeriod(b.id==='suggestR5'?4:6);break;case'langHR':case'langEN':state.prefs.lang=b.id==='langHR'?'hr':'en';save();render();break;case'themeToggle':state.prefs.dark=!state.prefs.dark;save();render();break;case'icsFilter':ics(filtered());break;case'icsPlan':ics(seasonPlannedRides(planned()));break;case'backup':download('Randonneur_backup.json',JSON.stringify({schema:2,...state},null,2),'application/json');break;case'import':$('importFile').click();break}});
document.addEventListener('change',ev=>{if(ev.target.id==='onlyChanges'){onlyChanges=ev.target.checked;renderCalendar()}});
$('search').addEventListener('input',ev=>{query=ev.target.value;renderCalendar()});
document.addEventListener('change',ev=>{let x=ev.target;if(x.closest('#editor'))return;if(x.dataset.status){let id=x.dataset.status;let e=all().find(e=>e.id===id);if(x.value==='done'&&state.records[id]?.status!=='done')snapshotEvent(e);state.records[id]={...(state.records[id]||{}),status:x.value};save();render();return}switch(x.id){case'homeMonth':month=x.value;renderCalendar();return;case'mobileNav':if(x.value!=='shared')clearSharedEvent();tab=x.value;render();window.scrollTo(0,0);return;case'seasonYear':selectedYear=+x.value;past=selectedYear<year;month='';renderCalendar();return;case'annualMode':calendarMode=x.checked?'annual':'list';renderCalendar();return;case'intKind':intKind=x.value;intCountry='all';renderOther();return;
case'intEcr':intEcr=x.checked;intKind='all';intDistance='all';intCountry='all';intYear='all';intReg='all';intQuery='';renderOther();return;
case'internationalScope':internationalScope=x.value;intEcr=false;intKind='all';intDistance='all';intCountry='all';renderOther();return;case'intYear':intYear=x.value;renderOther();return;case'intPast':intPast=x.checked;renderOther();return;case'intDistance':intDistance=x.value;renderOther();return;case'intReg':intReg=x.value;renderOther();return;case'resYear':case'resCountry':case'resDistance':case'resQuery':resultFilter[x.id]=x.value;renderOther();return;case'mapArea':mapPrefs.mapCountry=mapPrefs.mapYear=mapPrefs.mapKind=mapPrefs.mapDistance='all';case'mapKind':case'mapYear':case'mapDistance':case'mapCountry':case'mapPast':mapPrefs[x.id]=x.type==='checkbox'?x.checked:x.value;renderOther();return;case'ecrStart':ecrStart=+x.value;renderOther();return;case'statYear':statYear=x.value;renderOther();return;case'past':past=x.checked;month='';renderCalendar();return;case'maxElev':maxElev=x.value;renderCalendar();return;case'surface':surface=x.value;renderCalendar();return;case'sort':sort=x.value;renderCalendar();return;case'lang':state.prefs.lang=x.value;break;case'dark':state.prefs.dark=x.checked;break;case'srYear':if(!x.value||!x.checkValidity())return;state.prefs.srYear=+x.value;break;case'rcStartMonth':case'rcStartYear':state.prefs.rcStart=rc12SelectedStart('rcStart');state.prefs.rcStartContext=rc12ProgressContext();save();render();$(x.id)?.focus({preventScroll:true});return;case'r5Start':case'r10Start':if(!x.value||!x.checkValidity())return;setLongAwardStart(x.id==='r5Start'?5000:10000,x.value);renderOther();return;default:return}save();render()});
document.addEventListener('change', event => {
  if (event.target.id === 'restore-prefs') restorePreferenceChoice = event.target.checked;
});
$('importFile').addEventListener('change', async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    const restorePrefs = $('restore-prefs')?.checked ?? usesFreshSettings();
    const {next, summary} = prepareBackupImport(backup, restorePrefs);
    if (!confirm(backupSummaryText(summary) + '\n\n' + t('Spojiti kopiju s evidencijom na ovom uređaju?', 'Merge this backup with the records on this device?'))) return;
    const previous = state;
    state = next;
    normalizeTowns();
    if (save()) {
      importSummary = summary;
      restorePreferenceChoice = null;
    } else {
      state = previous;
      importSummary = null;
      alert(t('Uvoz nije spremljen. Provjeri slobodan prostor ili dozvolu za pohranu.', 'Import could not be saved. Check available storage and browser permissions.'));
    }
    render();
  } catch {
    alert(t('Neispravna sigurnosna kopija.', 'Invalid backup file.'));
  } finally {
    input.value = '';
  }
});
let intKind=sectionParams.get('vrsta')==='brm'?'brm':'all',intEcr=false,intLimit=24,intListKey='',intYear='all',intQuery='',intCountry='all',intPast=false,intDistance='all',intReg='all';
const majorKind=e=>e.major||(/paris.?brest.?paris|\bpbp\b/i.test(e.t+' '+(e.lrmName||''))?'pbp':/1001\s*miglia/i.test(e.t+' '+(e.lrmName||''))?'miglia':/london.?edinburgh.?london|\blel\b/i.test(e.t+' '+(e.lrmName||''))?'lel':'');
function registrationMarkup(e, showDeadline=true) {
  const close=showDeadline && e.regClose ? '<span class="subtle">'+esc(entryDeadlineText(e))+'</span>' : '';
  if(brevetStarted(e)) return close;
  const info=e.registrationInfo?link(e.registrationInfo,t('Informacije o prijavama','Registration information')):'';
  const dates=[e.preOpen&&t('Pretprijave / rane prijave: ','Pre/early entry: ')+e.preOpen,
    e.regOpen&&t('Otvaranje: ','Opening: ')+e.regOpen].filter(Boolean);
  const label={
    closed:t('Prijave zatvorene','Entries closed'),
    full:t('Popunjeno','Full'),
    announced:t('Najavljene prijave','Entry announced'),
    deadline:t('Rok prijave istekao','Entry deadline passed'),
    link:t('Izravna poveznica','Direct link'),
    shared:t('Zajednički obrazac','Shared form')
  }[registrationState(e)];
  return info+(label?'<span class="registration-state">'+esc(label)+'</span>':'')+close+
    (dates.length?'<span class="subtle">'+esc(dates.join(' · '))+'</span>':'')+
    (!e.registrationList&&e.regCheckedAt?'<span class="subtle">'+t('Prijava provjerena','Registration checked')+' · '+formatSync(e.regCheckedAt)+'</span>':'')+
    (showDeadline?registrationListMarkup(e):'');
}

function registrationListMarkup(e) {
  const list=e.registrationList;
  if (!list) return '';
  return '<div class="calendar-registration-list"><strong>'+t('Prijavljenih','Registered riders')+' · '+fmt(list.count)+'</strong>'+
    '<span class="subtle">'+t('Provjereno','Checked')+' · <time datetime="'+esc(list.checkedAt)+'">'+esc(formatSync(list.checkedAt))+'</time></span>'+
    link(list.source,t('Popis prijavljenih','Registration list'))+'</div>';
}
// Calendar country codes refer to the displayed start town.
function calendarStartCountry(e) {
  if (e.startCountry) return e.startCountry;
  const town = norm(e.t).trim();
  if (town === 'multistart') return '';
  if (e.c === 'BA' && ['herceg novi','pluzine','scepan polje'].includes(town)) return 'ME';
  return e.c || '';
}

function startCountryLabel(e) {
  const code = calendarStartCountry(e);
  const label = {BA:t('BiH','BIH'),SI:'SLO',RS:'SRB',MK:'MKD',HU:'HUN',AT:'AUT',ME:t('CG','MNE')}[code] || code;
  return label;
}

function calendarEntryAction(e, open, showList=true) {
  const close = e.regClose ? entryDeadlineText(e) :
    open ? t('Rok prijave nije objavljen', 'No deadline published') : '';
  const list=showList?registrationListMarkup(e):'';
  if (!close && !open && !list) return '';
  const label = registrationKind(e)==='shared'
    ? t('Prijavi se · odaberi brevet', 'Register · select brevet') : t('Prijavi se', 'Register');
  const button = open ? '<a class="calendar-register" data-register-id="'+esc(e.id)+'" href="'+esc(safe(e.reg))+'" target="_blank" rel="noopener noreferrer" aria-label="'+
    esc(label+' · '+displayTown(e)+' · '+fullDate(e.date))+'">'+esc(label)+'</a>' : '';
  return '<div class="calendar-entry">'+(close ? '<span>'+esc(close)+'</span>' : '')+button+list+'</div>';
}

function annualEventRow(e) {
  const label = startCountryLabel(e);
  const town = esc(displayTown(e)) + (label ? '&nbsp;('+esc(label)+')' : '');
  return '<a class="year-event" data-event-detail href="'+esc(eventShareURL(e))+'"><b>'+esc(dateFmt(e.date))+'</b> '+town+
    ' · '+esc(dm(e))+'</a>'+calendarEntryAction(e,registrationState(e)==='open')+seasonComparePick(e);
}

function annualGrid(f){if (!f.length) return eventList(f);return `<div class="year-grid">${Array.from({length:12},(_,i)=>{let dt=new Date(selectedYear-1,10+i,1),m=iso(dt).slice(0,7),a=f.filter(e=>e.date.startsWith(m));if(onlyOpen&&!a.length)return '';return `<section class="panel"><h3>${esc(monthName(m))} · ${a.length}</h3>${a.map(annualEventRow).join('')||'<span class="muted">—</span>'}<button class="tool" data-jumpmonth="${m}">${t('Otvori mjesec','Open month')}</button></section>`}).join('')}</div>`}
function isInternationalRide(event) {
  return (event.type==='brm' && EUROPE.has(event.c) && !REGION.has(event.c)) || ['lrm','pbp','ultra'].includes(event.type) || Boolean(event.major);
}
function inInternationalArea(event) {
  if (internationalScope === 'outside') return !EUROPE.has(event.c);
  if (!EUROPE.has(event.c)) return false;
  if (!intEcr) return true;
  const edition = Number(event.date.slice(0,4));
  const eligible = ['pbp','lel','miglia'].includes(majorKind(event)) ||
    (event.type === 'lrm' && !['FR','IT','GB'].includes(event.c) && (event.actual || event.k) > 1200);
  return eligible && edition >= ecrStart && edition <= ecrStart + 3;
}
function renderInternational() {
  if(internationalScope==='europe' && !euroFeed.data && !euroFeed.failed)void loadEuropeanCalendar();
  const scoped=official.filter(e=>isInternationalRide(e)&&inInternationalArea(e)&&(intKind==='all'||e.type===intKind));
  const years = [...new Set(scoped.map(e => e.date.slice(0,4)))].sort();
  if (!years.includes(intYear)) intYear='all';
  const season = scoped.filter(e => intYear === 'all' || e.date.startsWith(intYear));
  const countries = [...new Set(season.map(e => e.c))].sort((a,b) => country(a).localeCompare(country(b),state.prefs.lang));
  if (!countries.includes(intCountry)) intCountry='all';
  const rides = season.filter(e => (intCountry === 'all' || e.c === intCountry) &&
    (intPast || e.date >= today) && distanceMatches(e,intDistance) &&
    (intReg === 'all' || (intReg === 'link' && directRegistration(e)) || (intReg === 'shared' && sharedRegistration(e)) ||
      (intReg === 'open' && registrationState(e) === 'open')) && matchesBrevetSearch(e,intQuery,[e.t,e.lrmName,calendarContact(e),e.p,e.clubName,country(e.c)].filter(Boolean)));
  const all = ['all',t('Sve','All')];
  const filters = [
    field(t('Područje','Area'),sel('internationalScope',[
      ['europe',t('Europa','Europe')],['outside',t('Izvan Europe','Outside Europe')]],internationalScope)),
    rideKindField('intKind',intKind,internationalScope==='europe'?(intEcr?['lrm','pbp']:['brm','lrm','pbp','ultra']):['lrm','ultra']),
    field(t('Godina','Year'),sel('intYear',[all,...years.map(y=>[y,y])],intYear)),
    field(t('Država starta','Start country'),sel('intCountry',[all,...countries.map(c=>[c,country(c)])],intCountry)),
    field(t('Pretraži','Search'),input('intQuery',intQuery,'search','placeholder="'+t('Mjesto, klub ili naziv','Town, club or name')+'"')),
    field(t('Duljina','Distance'),sel('intDistance',distanceOptions(internationalScope==='europe'&&!intEcr),intDistance)),
    field(t('Prijave','Registration'),sel('intReg',[all,['link',t('S izravnom poveznicom','Direct link available')],['shared',t('Zajednički obrazac','Shared form')],['open',t('Potvrđeno otvorene','Confirmed open')]],intReg))
  ];
  const listKey=JSON.stringify([internationalScope,intEcr,intKind,intYear,intCountry,intQuery,intDistance,intReg,intPast]);
  if(intListKey!==listKey){intListKey=listKey;intLimit=24;}
  $('other').innerHTML=`<h2>${t('Međunarodne vožnje','International rides')}</h2><div class="formgrid">${filters.join('')}</div>
    <div class="row eu-toggles"><label><input type="checkbox" id="intPast" ${intPast?'checked':''}> ${t('Prikaži protekle','Show past events')}</label>
    ${internationalScope==='europe'?`<label><input type="checkbox" id="intEcr" ${intEcr?'checked':''}> ${t('Prikaži samo vožnje za ECR','Show only ECR rides')} ${ecrStart}–${ecrStart+3}</label>`:''}</div>
    ${intEcr?`<p class="notice">${t('PBP, LEL, 1001 Miglia Italia i dodatni europski LRM dulji od 1.200 km izvan Francuske, Italije i Engleske.','PBP, LEL, 1001 Miglia Italia and one other European LRM over 1,200 km outside France, Italy and England.')} ${link('https://1001migliaitalia.it/e-c-r/',t('Pravila ECR-a','ECR rules'))}</p>`:''}
    ${internationalScope==='europe'?europeStatus():''}
    <p class="muted" role="status" id="intCount">${t('Broj vožnji','Rides')} · <b>${fmt(rides.length)}</b> · ${t('Prikazano','Showing')} ${fmt(Math.min(rides.length,intLimit))}</p>
    ${staleExtras()}${eventList(rides.sort((a,b)=>a.date.localeCompare(b.date)).slice(0,intLimit))}
    ${rides.length>intLimit?btn('intMore',t('Prikaži još vožnji','Show more rides')):''}`;
  if($('intMore'))$('intMore').onclick=()=>{intLimit+=24;renderInternational();};
}
const extraStatus={};
function verifiedRegistrationList(list) {
  if (!Number.isSafeInteger(list?.count) || list.count<0 || typeof list.checkedAt!=='string' ||
      !Number.isFinite(Date.parse(list.checkedAt))) return null;
  const source=safe(list.source);
  return source ? {count:list.count,checkedAt:list.checkedAt,source} : null;
}

function mergeRegistrationLists(feed, bundled) {
  if (!feed || !bundled || feed===bundled) return feed;
  const entries={...feed.entries};
  for (const [id,entry] of Object.entries(bundled.entries)) {
    const list=verifiedRegistrationList(entry?.registrationList);
    const current=verifiedRegistrationList(entries[id]?.registrationList);
    if (list && (!current || Date.parse(list.checkedAt)>Date.parse(current.checkedAt))) {
      entries[id]={...entries[id],registrationList:list};
    }
  }
  return {...feed,entries};
}

async function extraFeed(name,fallback) {
  const flag=name==='international'?'worldFailed':'regFailed';extraStatus[flag]=false;
  const cache='randonneur.v4.'+name;
  const valid=z=>z&&z.schema===1&&(name==='international'
    ? Array.isArray(z.events)&&z.events.every(e=>typeof e.id==='string'&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&
      typeof e.t==='string'&&typeof e.p==='string'&&ISO_COUNTRIES[e.c]&&Number.isFinite(e.k))
    : z.entries&&typeof z.entries==='object');
  const readBundled=async()=>{
    if (!fallback) return null;
    try {
      const response=await fetch(fallback);
      const data=response.ok ? await response.json() : null;
      return valid(data) ? data : null;
    } catch { return null; }
  };
  const registrations=name==='registrations' ? readBundled() : null;
  try {
    const url=window.BRM_FEED_URL.replace(/calendar\.json$/,name+'.json');
    const response=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error();
    const data=await response.json();
    if (!valid(data)) throw Error();
    try { localStorage.setItem(cache,JSON.stringify(data)); } catch {}
    return registrations ? mergeRegistrationLists(data,await registrations) : data;
  } catch {
    extraStatus[flag]=true;let cached=null;
    try {
      const data=JSON.parse(localStorage.getItem(cache));
      if (valid(data)) cached=data;
    } catch {}
    const bundled=await (registrations || readBundled());
    if (bundled && (!cached || (Date.parse(bundled.checkedAt)||0)>(Date.parse(cached.checkedAt)||0))) {
      return registrations ? mergeRegistrationLists(bundled,cached) : bundled;
    }
    return registrations ? mergeRegistrationLists(cached,bundled) : cached;
  }
}
async function loadExtras(){let [w,g]=await Promise.all([extraFeed('international','international-fallback.json'),extraFeed('registrations','registrations-fallback.json')]);{if(w)extraStatus.world=w.checkedAt;const entries=new Map(FEATURED_ULTRAS.map(e=>[e.id,e]));for(const e of (w?.events||[]))entries.set(e.id,e);for(let e of entries.values()){if(e.changedAt&&window.BRM_SYNC.data){let ch=window.BRM_SYNC.data.changes||(window.BRM_SYNC.data.changes={});ch[e.id]={kind:'changed',at:e.changedAt,fields:['date'],before:{date:e.previousDate||null},after:{date:e.date}}}let existing=official.find(x=>x.id===e.id);if(!existing&&e.major)existing=official.find(x=>majorKind(x)===e.major&&x.date.slice(0,4)===e.date.slice(0,4));if(!existing){let matches=official.filter(x=>x.c===e.c&&x.date===e.date&&x.type==='lrm'&&(x.k===e.k||x.actual===e.k||e.actual===x.k)&&(norm(x.lrmName||x.t)===norm(e.lrmName||e.t)||norm(x.t)===norm(e.t)));if(matches.length===1)existing=matches[0];}if(existing){let id=existing.id;if(e.id!==id&&state.records[e.id]){if(!state.records[id]||state.records[e.id].status==='done'&&state.records[id].status!=='done'){if(state.records[id])(state.aliasArchive??={})[id]=state.records[id];state.records[id]=state.records[e.id];if(state.eventSnapshots[e.id])state.eventSnapshots[id]={...state.eventSnapshots[e.id],id};}else (state.aliasArchive??={})[e.id]=state.records[e.id];delete state.records[e.id];delete state.eventSnapshots[e.id];}Object.assign(existing,{...e,...existing,id,lrmConfirmed:e.lrmConfirmed||existing.lrmConfirmed,lrmSource:e.lrmSource||existing.lrmSource});}else official.push(e);}}if(g){extraStatus.reg=g.checkedAt;extraStatus.monitor={scanned:g.scanned||0,review:(g.review||[]).length,changed:g.changed||0,found:g.found||0,shared:g.shared||0,status:g.status};for(let e of (g.events||[])){if(e.organizerAnnounced&&ISO_COUNTRIES[e.c]&&typeof e.id==='string'&&typeof e.t==='string'&&typeof e.p==='string'&&/^20\d\d-\d\d-\d\d$/.test(e.date)&&Number.isFinite(e.k)&&!official.some(x=>x.id===e.id||x.c===e.c&&x.date===e.date&&x.k===e.k&&norm(x.t)===norm(e.t))){official.push(e);if(window.BRM_SYNC.data){let ch=window.BRM_SYNC.data.changes||(window.BRM_SYNC.data.changes={});ch[e.id]={kind:e.cancelled?'cancelled':'new',at:e.announcedAt,fields:[]}}}}for(let e of official){delete e.organizerChange;applyOrganizerCorrection(e);let z=g.entries[e.id];const list=verifiedRegistrationList(z?.registrationList);if(list&&stamp43(list.checkedAt)>=stamp43(e.registrationList?.checkedAt))e.registrationList=list;if(!z||!acceptRegistrationObservation(e,z))continue;applyRegistration(e,z);if(z.changedAt)e.regChangedAt=z.changedAt;const news=registrationNews43(z);if(news.at&&news.fields.length)e.organizerChange={kind:'changed',at:news.at,fields:news.fields,before:z.newsBefore,after:z.newsAfter};}}if(!g)official.forEach(applyOrganizerCorrection);normalizeTowns();official.sort((a,b)=>a.date.localeCompare(b.date)||a.k-b.k);save();render()}
function statsKm(e){return Number(rec(e).actual||e.k)||0}function statsElev(e){let v=rec(e).elev;return v!==null&&v!==undefined&&v!==''&&Number.isFinite(+v)?+v:null}
function bars4(items,unit){let max=Math.max(1,...items.map(x=>x[1]));return items.map(([name,value])=>`<div class="statbar"><span>${esc(name)}</span><div><i style="width:${value/max*100}%"></i></div><b>${fmt(value)} ${esc(unit)}</b></div>`).join('')||'<p>—</p>'}
function renderStatistics(){renderPublicStatistics()}
function renderLogStatistics(){let r=completed(),ys=[...new Set(r.map(e=>e.date.slice(0,4)))].sort(),a=r.filter(e=>statYear==='all'||e.date.startsWith(statYear)),sumA=a.reduce((s,e)=>s+statsKm(e),0),ev=a.filter(e=>statsElev(e)!==null),by=(list,fn)=>[...new Set(list.map(fn))].map(k=>[k,list.filter(e=>fn(e)===k).length]);return `${field(t('Kalendarska godina','Calendar year'),sel('statYear',[['all',t('Sve','All')],...ys.map(y=>[y,y])],statYear))}${btn('csvStats',t('Izvezi godišnje izvješće CSV','Export annual report CSV'))} ${seasonReportButton('log')}${metrics([[a.length,t('Odvoženih','Completed')],[fmt(Math.round(sumA*100)/100)+' km',t('Stvarni / nominalni km','Actual / nominal km')],[fmt(ev.reduce((s,e)=>s+statsElev(e),0))+' m',t('Upisani ostvareni uspon','Recorded elevation')],[ev.length+' / '+a.length,t('S upisanim usponom','With recorded elevation')]])}<div class="time-metrics">${timeMetrics(a)}</div><div class="awardgrid"><div class="panel"><h3>${t('Kilometri po godinama','Distance by year')}</h3>${bars4(ys.map(y=>[y,Math.round(r.filter(e=>e.date.startsWith(y)).reduce((s,e)=>s+statsKm(e),0)*100)/100]),'km')}</div><div class="panel"><h3>${t('Uspon po godinama (upisani)','Elevation by year (recorded)')}</h3>${bars4(ys.map(y=>[y,r.filter(e=>e.date.startsWith(y)).reduce((s,e)=>s+(statsElev(e)||0),0)]),'m')}</div><div class="panel"><h3>${t('Po državama','By country')}</h3>${bars4(by(a,e=>country(e.c)),'')}</div><div class="panel"><h3>${t('Po duljinama','By distance')}</h3>${bars4(by(a,e=>e.k>=1200?'1200+':String(e.k)),'')}</div></div>`}
function distinctMatch(r,thresholds){let best=0;function go(i,used){best=Math.max(best,i);if(i===thresholds.length)return;for(let e of r)if(e.k>=thresholds[i]&&!used.has(e.c)&&e.c!=='XX'){let n=new Set(used);n.add(e.c);go(i+1,n);if(best===thresholds.length)return}}go(0,new Set());return best}
function renderExtraAwards(){renderPbp();let r=completed().filter(valid),cy=r.filter(e=>+e.date.slice(0,4)>=ecrStart&&+e.date.slice(0,4)<=ecrStart+3),req=[['PBP',cy.some(e=>majorKind(e)==='pbp')],['1001 Miglia',cy.some(e=>majorKind(e)==='miglia')],['LEL',cy.some(e=>majorKind(e)==='lel')],[t('Dodatni LRM >1200 km','Additional LRM >1200 km'),cy.some(e=>e.type==='lrm'&&EUROPE.has(e.c)&&!['FR','IT','GB'].includes(e.c)&&(rec(e).actual||e.actual||e.k)>1200)]],n=req.filter(x=>x[1]).length,eligible=r.filter(e=>['brm','lrm','pbp'].includes(e.type)&&!rec(e).isrUsed),leps=[];for(let y=2019;y<=new Date().getFullYear();y++){let a=Array.from({length:4},(_,i)=>r.filter(e=>['lrm','pbp'].includes(e.type)&&e.k>=1200&&e.date.startsWith(String(y+i))));if(a.every(x=>x.length)&&new Set(a.flat().map(e=>e.c).filter(c=>c!=='XX')).size>=2&&a.every(x=>x.some(e=>e.c!=='XX')))leps.push(`${y}–${y+3}`)}$('other').insertAdjacentHTML('beforeend',`<h2>${t('Međunarodna priznanja','International awards')}</h2><p class="notice">${t('Orijentacijska procjena na temelju upisanih homologacija, ne službena potvrda. ECR se računa prema objavljenim općim pravilima; posebne uvjete novog ciklusa provjeriti. Za ISR označi ranije iskorištene brevete u osobnom zapisu.','Indicative estimate from entered homologations, not official validation. ECR uses published general rules; check new cycle conditions. Mark previously claimed ISR rides in the personal record.')}</p><div class="awardgrid"><div class="panel"><h3>ECR</h3>${field(t('Početak ciklusa','Cycle start'),sel('ecrStart',Array.from(new Set([...Array.from({length:Math.max(1,Math.floor((year+8-2015)/4)+1)},(_,i)=>2015+i*4),ecrStart])).sort((a,b)=>a-b).map(y=>[y,`${y}–${y+3}`]),ecrStart))}<p><b>${n} / 4</b> · ${ecrStart}–${ecrStart+3}</p>${progress(n,4)}${req.map(([l,v])=>check(l,v?1:0,1)).join('')}${link('https://1001migliaitalia.it/e-c-r/',t('Pravila ECR','ECR rules'))}</div>${[['ISR',[600,400,300,200]],['ISR 600',[600,600,600,600]],['ISR 1000',[1000,1000,1000,1000]],['ISR 1200',[1200,1200,1200,1200]]].map(([l,th])=>`<div class="panel"><h3>${l}</h3>${check(t('Različite države','Distinct countries'),distinctMatch(eligible,th),4)}${isrContinentMarkup(eligible,th)}${link('https://www.randonneursmondiaux.org/63-Recompenses_Internationales.html?langue=EN','LRM')}</div>`).join('')}<div class="panel"><h3>Challenge Lepertel</h3><p>${leps.length?esc(leps.join(', ')):t('Nema evidentiranog potpunog ciklusa','No complete cycle recorded')}</p>${lepertelMarkup(r)}${link('https://www.randonneursmondiaux.org/50-Challenge_Lepertel.html?langue=EN','LRM')}</div></div>`)}
// Approximate city centres, never presented as actual start addresses.
const townCoords={'zagreb':[45.815,15.982],'novi zagreb':[45.77,15.98],'osijek':[45.56,18.68],'vinkovci':[45.29,18.80],'djakovo':[45.31,18.41],'đakovo':[45.31,18.41],'ilok':[45.22,19.38],'zadar':[44.12,15.23],'karlovac':[45.49,15.55],'varazdin':[46.31,16.34],'cakovec':[46.39,16.43],'slavonski brod':[45.16,18.02],'pozega':[45.33,17.68],'samobor':[45.80,15.71],'zapresic':[45.86,15.80],'sesvete':[45.83,16.11],'kutina':[45.48,16.78],'krizevci':[46.02,16.54],'zupanja':[45.08,18.70],'otocac':[44.87,15.23],'novi vinodolski':[45.13,14.79],'benkovac':[44.03,15.61],'ljubljana':[46.05,14.51],'nova gorica':[45.96,13.65],'novo mesto':[45.80,15.17],'ajdovscina':[45.89,13.91],'murska sobota':[46.66,16.16],'velenje':[46.36,15.11],'skofja loka':[46.17,14.31],'beograd':[44.82,20.46],'novi sad':[45.25,19.84],'nis':[43.32,21.90],'vrsac':[45.12,21.30],'kragujevac':[44.01,20.92],'valjevo':[44.27,19.89],'sombor':[45.77,19.12],'banja luka':[44.77,17.19],'mostar':[43.34,17.81],'bijeljina':[44.76,19.21],'samac':[45.06,18.47],'trebinje':[42.71,18.34],'derventa':[44.98,17.91],'gradiska':[45.14,17.25],'skoplje':[42.00,21.43],'ohrid':[41.12,20.80],'bitola':[41.03,21.34],'veles':[41.72,21.78],'stip':[41.74,22.19],'mosonmagyarovar':[47.87,17.27],'esztergom':[47.79,18.74],'szekszard':[46.35,18.70],'kaposvar':[46.36,17.79],'szombathely':[47.23,16.62],'nagykanizsa':[46.46,16.99],'haid':[48.20,14.25],'st. georgen im attergau':[47.94,13.48]};
const BRM_CONTINENTS={"FJ":"Oceania","TZ":"Africa","EH":"Africa","CA":"North America","US":"North America","KZ":"Asia","UZ":"Asia","PG":"Oceania","ID":"Asia","AR":"South America","CL":"South America","CD":"Africa","SO":"Africa","KE":"Africa","SD":"Africa","TD":"Africa","HT":"North America","DO":"North America","RU":"Europe","BS":"North America","FK":"South America","NO":"Europe","GL":"North America","TF":"Seven seas (open ocean)","TL":"Asia","ZA":"Africa","LS":"Africa","MX":"North America","UY":"South America","BR":"South America","BO":"South America","PE":"South America","CO":"South America","PA":"North America","CR":"North America","NI":"North America","HN":"North America","SV":"North America","GT":"North America","BZ":"North America","VE":"South America","GY":"South America","SR":"South America","FR":"Europe","EC":"South America","PR":"North America","JM":"North America","CU":"North America","ZW":"Africa","BW":"Africa","NA":"Africa","SN":"Africa","ML":"Africa","MR":"Africa","BJ":"Africa","NE":"Africa","NG":"Africa","CM":"Africa","TG":"Africa","GH":"Africa","CI":"Africa","GN":"Africa","GW":"Africa","LR":"Africa","SL":"Africa","BF":"Africa","CF":"Africa","CG":"Africa","GA":"Africa","GQ":"Africa","ZM":"Africa","MW":"Africa","MZ":"Africa","SZ":"Africa","AO":"Africa","BI":"Africa","IL":"Asia","LB":"Asia","MG":"Africa","PS":"Asia","GM":"Africa","TN":"Africa","DZ":"Africa","JO":"Asia","AE":"Asia","QA":"Asia","KW":"Asia","IQ":"Asia","OM":"Asia","VU":"Oceania","KH":"Asia","TH":"Asia","LA":"Asia","MM":"Asia","VN":"Asia","KP":"Asia","KR":"Asia","MN":"Asia","IN":"Asia","BD":"Asia","BT":"Asia","NP":"Asia","PK":"Asia","AF":"Asia","TJ":"Asia","KG":"Asia","TM":"Asia","IR":"Asia","SY":"Asia","AM":"Asia","SE":"Europe","BY":"Europe","UA":"Europe","PL":"Europe","AT":"Europe","HU":"Europe","MD":"Europe","RO":"Europe","LT":"Europe","LV":"Europe","EE":"Europe","DE":"Europe","BG":"Europe","GR":"Europe","TR":"Asia","AL":"Europe","HR":"Europe","CH":"Europe","LU":"Europe","BE":"Europe","NL":"Europe","PT":"Europe","ES":"Europe","IE":"Europe","NC":"Oceania","SB":"Oceania","NZ":"Oceania","AU":"Oceania","LK":"Asia","CN":"Asia","TW":"Asia","IT":"Europe","DK":"Europe","GB":"Europe","IS":"Europe","AZ":"Asia","GE":"Asia","PH":"Asia","MY":"Asia","BN":"Asia","SI":"Europe","FI":"Europe","SK":"Europe","CZ":"Europe","ER":"Africa","JP":"Asia","PY":"South America","YE":"Asia","SA":"Asia","AQ":"Antarctica","CY":"Asia","MA":"Africa","EG":"Africa","LY":"Africa","ET":"Africa","DJ":"Africa","UG":"Africa","RW":"Africa","BA":"Europe","MK":"Europe","RS":"Europe","ME":"Europe","TT":"North America","SS":"Africa"};

let mapDataLoading;
async function renderMap() {
  if (typeof BRM_GEOGRAPHY !== 'undefined') return renderGeoMap();
  $('other').textContent = t('Učitavanje karte…','Loading map…');
  if (!mapDataLoading) {
    mapDataLoading = new Promise((resolve,reject) => {
      const file = document.createElement('script');
      file.src = 'geography.js';
      file.onload = resolve;
      file.onerror = () => { file.remove(); reject(new Error('geography')); };
      document.head.appendChild(file);
    });
  }
  try {
    await mapDataLoading;
  } catch {
    mapDataLoading = null;
    if (tab==='map') $('other').innerHTML = '<button data-tab="map">'+t('Ponovno učitaj kartu','Reload map')+'</button>';
    return;
  }
  if (tab==='map') renderGeoMap();
}
document.addEventListener('change',ev=>{if(ev.target.id==='intCountry'){intCountry=ev.target.value;renderOther()}if(ev.target.id==='intQuery'&&intQuery!==ev.target.value){intQuery=ev.target.value;renderOther()}});

let searchDebounce;
document.addEventListener('input',event=>{
  if(event.target.id!=='intQuery')return;
  clearTimeout(searchDebounce);
  const el=event.target;
  searchDebounce=setTimeout(()=>{
    if(tab!=='international'||!el.isConnected||intQuery===el.value)return;
    const pos=el.selectionStart,focus=document.activeElement===el;
    intQuery=el.value;renderInternational();
    if(focus){$('intQuery').focus({preventScroll:true});$('intQuery').setSelectionRange(pos,pos);}
  },220);
});
// v4.2: archives, registration provenance, personal analysis and map.
const formatSync=v=>{let d=new Date(v);return v&&Number.isFinite(+d)?d.toLocaleString(t('hr-HR','en-GB'),{timeZone:'Europe/Zagreb',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'—'};
function validSnapshotDistance(e){
  if(e.timedStarts===undefined)return Number.isFinite(e.k) && e.k>0;
  return e.type==='ultra' && e.k===0 && Array.isArray(e.timedStarts) && e.timedStarts.length>0 &&
    e.timedStarts.every(start=>Number.isSafeInteger(start?.hours) && start.hours>0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(start.date) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start.time));
}
function validSnapshots(z){const out=Object.create(null);for(const [id,e] of Object.entries(z||{}))if(e&&e.id===id&&typeof e.t==='string'&&typeof e.p==='string'&&ISO_COUNTRIES[e.c]&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&validSnapshotDistance(e)&&['brm','lrm','pbp','fleche','perm','br','ultra','other'].includes(e.type)&&id!=='__proto__')out[id]={...e};return out}
const freshCheck=v=>!!v&&Number.isFinite(Date.parse(v))&&Date.now()-Date.parse(v)<=7*86400000&&Date.now()-Date.parse(v)>=-3600000;
function registrationKind(e){if(e.regKind)return e.regKind;try{let u=new URL(e.reg),h=u.hostname.replace(/^www\./,'');if(h==='randonneurs-austria.at'&&u.pathname.replace(/\/$/,'')==='/anmeldung'||h==='my.bhardultrarace.com'||h==='randonneurs-serbia.rs')return 'shared'}catch{}return 'unknown'}
function usableRegistration(e){return !isCancelled43(e)&&!brevetStarted(e)&&e.note!=='full'&&e.regState!=='closed'&&!registrationDeadlinePassed(e)&&safe(e.reg)}
function directRegistration(e){return usableRegistration(e)&&registrationKind(e)==='direct'&&e.regVerified&&freshCheck(e.regVerifiedAt||e.regCheckedAt)?e.reg:''}
function sharedRegistration(e){return usableRegistration(e)&&registrationKind(e)==='shared'&&e.regState!=='unconfirmed'?e.reg:''}
function eventDetails(e){if(!safe(e.page))return '';let u=new URL(e.page),h=u.hostname.replace(/^www\./,''),p=u.pathname.replace(/^\/|\/$/g,'');if(e.pageVerified||e.major)return e.page;if(h==='randonneurscroatie.hr'&&/^brm\/[^/]+$/.test(p)||h==='randonneurs.si'&&p==='brevet-detail'&&u.searchParams.get('slug')||h==='brmhungary.hu'&&/^rendezvenyek\/[^/]+$/.test(p)||h==='bhardultrarace.com'&&p==='cp/about-bhard'||h==='randonneurs-austria.at'&&/^(?:brevet-\d|\d{3,4}-?km)/.test(p)||h==='randonneurs-srpska-bih.com'&&/^najava[-/]/.test(p))return e.page;return ''}
function applyRegistration(e,z){if(!z)return e;
if(z.serbiaId&&e.c==='RS'){
  e.serbiaId=z.serbiaId;
  e.eventName=z.eventName;
  e.startLocation=z.startLocation;
  e.garminRoute=safe(z.garminRoute);
  e.rulesUrl=safe(z.rulesUrl);
  e.pageVerified=!!z.pageVerified;
  if(!z.reg){delete e.reg;e.regVerified=false;delete e.regVerifiedAt;}
  const measured=window.BRM_ORGANIZER_OVERRIDES?.verifiedRoutes?.[z.route];
  if(measured){
    if(!e.serbiaMeasureBase)e.serbiaMeasureBase={actual:e.actual,elev:e.elev,elevSource:e.elevSource};
    Object.assign(e,measured,{elevSource:'Ride with GPS'});
  }else if(e.serbiaMeasureBase){
    Object.assign(e,e.serbiaMeasureBase);delete e.serbiaMeasureBase;
  }
}
let old=e.reg;if(safe(z.page)){if(z.page!==e.page)e.pageVerified=false;if(z.pageVerified)e.pageVerified=true;e.page=z.page;}if(z.checkedAt)e.regCheckedAt=z.checkedAt;for(const k of ['registrationInfo','regSource','regOpenedAt','regOpenTime','regOpenTimezone','regCloseTime','regCloseTimezone','regOpen','regClose','startLocation','time','timeLimit','fee','endDate','actual','elev','elevSource','route','routeKind','detailSource'])if(z[k]!==undefined&&z[k]!==null)e[k]=z[k];if(z.regState==='closed'){delete e.reg;e.regVerified=false;e.regState='closed';}else if(safe(z.reg)){e.reg=z.reg;e.regKind=z.regKind||registrationKind(e);e.regState=['missing','ambiguous','unconfirmed'].includes(z.regState)?'unconfirmed':(z.regState||'link');e.regVerifiedAt=z.regVerifiedAt||((!['missing','ambiguous','unconfirmed'].includes(z.regState))?z.checkedAt:null);e.regVerified=!!e.regVerifiedAt&&e.regState!=='unconfirmed';}else if(['missing','ambiguous','unconfirmed'].includes(z.regState)){e.regState='unconfirmed';e.regVerified=false;if(!old&&safe(z.previousReg))e.reg=z.previousReg;}else if(z.regState)e.regState=z.regState;if(z.cancelled===true)e.cancelled=true;return e;}
function registrationState(e){if(isCancelled43(e)||brevetStarted(e))return 'closed';if(e.note==='full')return 'full';if(e.regState==='closed')return 'closed';if(registrationDeadlinePassed(e))return 'deadline';if(e.regOpen&&registrationMoment(e,'regOpen')>zonedNow(e.regOpenTimezone||zoneFor(e)))return 'announced';if(e.date>=iso(new Date())&&e.regState==='open'&&(directRegistration(e)||sharedRegistration(e)&&e.regVerified&&freshCheck(e.regVerifiedAt||e.regCheckedAt)))return 'open';return directRegistration(e)?'link':sharedRegistration(e)?'shared':'unknown';}
function registrationLinks(e){if(brevetStarted(e))return '';let r=directRegistration(e),s=sharedRegistration(e);if(r)return link(r,t('Izravna prijava','Direct registration'));if(s)return link(s,t('Zajednički prijavni obrazac (odaberi brevet)','Shared entry form (select brevet)'));if(usableRegistration(e))return link(e.reg,t('Ranije objavljena prijava (provjeriti)','Previously published entry link (verify)'));return `<span class="subtle">${t('Izravna prijava nije potvrđena','Direct registration not confirmed')}</span>`;}
function staleExtras(){let a=[['LRM '+t('svijet','world'),extraStatus.world],[t('Robot prijava','Registration robot'),extraStatus.reg]].filter(([n,d])=>!freshCheck(d)).map(([n])=>n);return a.length?`<p class="notice">${t('Nema potvrđenog osvježenja u posljednjih 7 dana: ','No confirmed refresh in the last 7 days: ')}${esc(a.join(' · '))}</p>`:''}
function timeSeconds(v){let m=/^(\d{1,4}):([0-5]\d)(?::([0-5]\d))?$/.exec(String(v||'').trim());return m?+m[1]*3600+ +m[2]*60+ +(m[3]||0):null}
function timeLabel(s){if(s===null||!Number.isFinite(s))return '—';s=Math.round(s);return `${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,'0')}${s%60?':'+String(s%60).padStart(2,'0'):''} h`}
function editorTimeSummary(){$('eDuration').setCustomValidity('');$('eMoving').setCustomValidity('');let a=timeSeconds($('eDuration').value),b=timeSeconds($('eMoving').value),k=Number($('eActual').value)||0;let parts=[];if(a!==null&&b!==null){if(b>a)parts.push(t('Vrijeme vožnje ne smije biti dulje od ukupnog vremena.','Moving time cannot exceed elapsed time.'));else parts.push(t('Odmor i zaustavljanja: ','Stops and rest: ')+timeLabel(a-b))}if(k>0&&a>0)parts.push(t('Ukupni prosjek: ','Overall avg: ')+fmt(Math.round(k/a*36000)/10)+' km/h');if(k>0&&b>0)parts.push(t('Prosjek u vožnji: ','Moving avg: ')+fmt(Math.round(k/b*36000)/10)+' km/h');$('timeSummary').textContent=parts.join(' · ')}
function validEditorTimes(){let a=$('eDuration'),b=$('eMoving'),x=timeSeconds(a.value),y=timeSeconds(b.value);a.setCustomValidity(a.value&&(!x||x<=0)?t('Unesi ukupno vrijeme u formatu h:mm, npr. 37:12.','Enter elapsed time as h:mm, e.g. 37:12.'): '');b.setCustomValidity(b.value&&(!y||y<=0)?t('Unesi vrijeme vožnje u formatu h:mm.','Enter moving time as h:mm.'):x!==null&&y!==null&&y>x?t('Vrijeme vožnje je dulje od ukupnog.','Moving time exceeds elapsed time.'): '');let ok=a.checkValidity()&&b.checkValidity();if(!ok)$('editForm').reportValidity();return ok}
const resultFilter={resYear:'all',resCountry:'all',resDistance:'all',resQuery:''};
function filterResults(a){return a.filter(e=>(resultFilter.resYear==='all'||e.date.startsWith(resultFilter.resYear))&&(resultFilter.resCountry==='all'||e.c===resultFilter.resCountry)&&(resultFilter.resDistance==='all'||(resultFilter.resDistance==='1200'?e.k>=1200:e.k===+resultFilter.resDistance))&&matchesBrevetSearch(e,resultFilter.resQuery,[e.t,country(e.c),rec(e).hom||'',rec(e).notes||'']))}
function resultFilters(a){return `<div class="formgrid">${field(t('Godina','Year'),sel('resYear',[['all',t('Sve','All')],...[...new Set(a.map(e=>e.date.slice(0,4)))].sort().reverse().map(y=>[y,y])],resultFilter.resYear))}${field(t('Država','Country'),sel('resCountry',[['all',t('Sve','All')],...[...new Set(a.map(e=>e.c))].sort().map(c=>[c,country(c)])],resultFilter.resCountry))}${field(t('Duljina','Distance'),sel('resDistance',[['all',t('Sve','All')],...[...new Set(a.map(e=>e.k>=1200?1200:e.k))].sort((a,b)=>a-b).map(k=>[k,k===1200?'1200+ km':k+' km'])],resultFilter.resDistance))}${field(t('Naziv ili homologacija','Name or homologation'),input('resQuery',resultFilter.resQuery,'search'))}</div>`}
function statSelection(){return completed().filter(e=>statYear==='all'||e.date.startsWith(statYear))}
function timeMetrics(a){let x=a.filter(e=>timeSeconds(rec(e).duration)>0),m=a.filter(e=>timeSeconds(rec(e).moving)>0),paired=a.filter(e=>timeSeconds(rec(e).duration)>0&&timeSeconds(rec(e).moving)>0&&timeSeconds(rec(e).moving)<=timeSeconds(rec(e).duration)),seconds=(z,k)=>z.reduce((s,e)=>s+timeSeconds(rec(e)[k]),0),speed=(z,k)=>{let q=z.filter(e=>Number(rec(e).actual)>0),v=seconds(q,k);return v?fmt(Math.round(q.reduce((s,e)=>s+Number(rec(e).actual),0)/v*36000)/10)+' km/h':'—'},elev=a.map(statsElev).filter(v=>v!==null);return metrics([[x.length?timeLabel(seconds(x,'duration')):'—',t(`Ukupno vrijeme (${x.length}/${a.length})`,`Elapsed (${x.length}/${a.length})`)],[m.length?timeLabel(seconds(m,'moving')):'—',t(`Vrijeme vožnje (${m.length}/${a.length})`,`Moving (${m.length}/${a.length})`)],[paired.length?timeLabel(seconds(paired,'duration')-seconds(paired,'moving')):'—',t(`Odmor / stajanja (${paired.length}/${a.length})`,`Stops (${paired.length}/${a.length})`)],[speed(m,'moving'),t('Prosjek u vožnji (stvarni km)','Moving avg (actual km)')],[speed(x,'duration'),t('Ukupni prosjek (stvarni km)','Overall avg (actual km)')],[a.length?fmt(Math.max(...a.map(statsKm)))+' km':'—',t('Najdulji brevet','Longest brevet')],[elev.length?fmt(Math.max(...elev))+' m':'—',t('Najveći upisani uspon','Highest recorded ascent')],[a.filter(valid).length,t('S homologacijom','With homologation')]])}
function parseCsv(text){text=String(text).replace(/^\uFEFF/,'');const first=text.split(/\r?\n/)[0],sep=first.includes(';')?';':',';let rows=[],row=[],v='',q=false;for(let i=0;i<text.length;i++){let c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}else if(c==='"'&&!v)q=true;else if(c===sep){row.push(v);v=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);if(row.some(Boolean))rows.push(row);row=[];v='';}else v+=c;}if(q)throw Error('Unclosed quote');if(row.length||v){row.push(v);if(row.some(Boolean))rows.push(row)}return rows}
function csvDate(v){let s=String(v||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s)){let d=new Date(s+'T12:00:00');return Number.isFinite(+d)&&iso(d)===s?s:''}let m=/^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d{4})\.?$/.exec(s);return m?csvDate(`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`):''}
function csvImport(text){let rows=parseCsv(text);if(rows.length<2)throw Error('Empty CSV');let h=rows.shift().map(x=>norm(x.trim()));let idx=(...names)=>h.findIndex(x=>names.map(norm).includes(x)),g=(r,...names)=>String(r[idx(...names)]||'').trim();let countryLookup=Object.fromEntries(Object.keys(ISO_COUNTRIES).flatMap(c=>[[norm(c),c],[norm(ISO_COUNTRIES[c]),c],[norm(new Intl.DisplayNames(['hr'],{type:'region'}).of(c)),c],[norm(new Intl.DisplayNames(['en'],{type:'region'}).of(c)),c]]));let result=[],errors=0,duplicates=0;const used=new Set(all().filter(e=>status(e)==='done').map(e=>[e.date,e.c,e.k,norm(e.t),norm(rec(e).hom||'')].join('|'))),homUsed=new Set(completed().filter(e=>rec(e).hom).map(e=>`${e.type}|${norm(rec(e).hom)}`));const num=v=>v===''?null:Number(v.replace(',','.'));for(let row of rows){let date=csvDate(g(row,'Datum','Date')),c=countryLookup[norm(g(row,'ISO država','ISO country','Organising country','Država organizatora','Država','Country'))],name=g(row,'Mjesto','Naziv','Town','Name'),type=norm(g(row,'Vrsta kod','Type code','Vrsta','Type')||'brm'),k=num(g(row,'km','Duljina','Distance','Nominal km')),hom=g(row,'Homologacija','Homologacijski broj','Homologation'),duration=g(row,'Vrijeme','Elapsed time'),moving=g(row,'Vrijeme vožnje','Moving time'),actual=num(g(row,'Stvarni km','Actual km')),elev=num(g(row,'Ostvareni uspon','Actual elevation')),st=norm(g(row,'Status kod','Status code','Status')||'done');type=({'flèche':'fleche','permanent':'perm','ostalo':'other'})[type]||type;if(!['done','odvozen','completed','homologiran','homologated'].includes(st)) {errors++;continue}if(!date||!c||!name||!(k>0&&k<=20000)||!['brm','lrm','pbp','fleche','perm','br','ultra','other'].includes(type)||duration&&!(timeSeconds(duration)>0)||moving&&!(timeSeconds(moving)>0)||duration&&moving&&timeSeconds(moving)>timeSeconds(duration)||actual!==null&&!(actual>0&&actual<=20000)||elev!==null&&!(elev>=0&&elev<=200000)){errors++;continue}let sig=[date,c,k,norm(name),norm(hom)].join('|'),hs=`${type}|${norm(hom)}`;if(used.has(sig)||hom&&homUsed.has(hs)){duplicates++;continue}used.add(sig);if(hom)homUsed.add(hs);let match=official.filter(e=>e.date===date&&e.c===c&&e.k===k&&norm(e.t)===norm(name)&&e.type===type),id=match.length===1?match[0].id:'own:'+crypto.randomUUID();if(state.records[id]?.status==='done'||result.some(x=>x.e.id===id)){duplicates++;continue}let e=match.length===1?match[0]:{id,date,c,t:name.slice(0,200),type,k,p:'',surface:'unknown'};result.push({e,r:{status:'done',hom:hom.slice(0,100),duration,moving,actual,elev,notes:g(row,'Napomena','Notes').slice(0,3000),activity:safe(g(row,'Aktivnost','Activity')),originalDate:csvDate(g(row,'Prvotni datum','Original date')),rc12Month:g(row,'Mjesec za RC12','RC12 month'),rcConfirmed:g(row,'RC potvrda','RC confirmation','RC confirmed')==='1',isrUsed:g(row,'ISR iskorišten','ISR claimed','ISR claimed')==='1'}})}return {result,errors,duplicates}}
$('csvFile').addEventListener('change',async ev=>{let f=ev.target.files[0];if(!f)return;try{if(f.size>10*1024*1024)throw Error('Large file');let z=csvImport(await f.text());if(confirm(t(`Uvesti ${z.result.length} rezultata? Preskočeni duplikati: ${z.duplicates}. Neispravni ili nepotpuni retci: ${z.errors}. Postojeći odvoženi zapisi neće biti prepisani.`,`Import ${z.result.length} results? Duplicates: ${z.duplicates}. Invalid/incomplete rows: ${z.errors}. Completed entries will not be overwritten.`))){for(let {e,r} of z.result){if(e.id.startsWith('own:'))state.extra.push(e);else snapshotEvent(e);state.records[e.id]={...state.records[e.id],...r}}save();render()}}catch{alert(t('Neispravan CSV. Koristi izvoz rezultata kao predložak.','Invalid CSV. Use the results export as a template.'))}finally{ev.target.value=''}});
function qualifySeries(a,thresholds=[600,400,300,200]){let rides=[...a].sort((x,y)=>x.k-y.k),used=[];for(const k of [...thresholds].sort((x,y)=>y-x)){let i=rides.findIndex(e=>e.k>=k);used.push(i>=0?rides.splice(i,1)[0]:null)}return used}
function pbpEdition(){let candidates=official.filter(e=>majorKind(e)==='pbp'&&e.c==='FR'&&(e.endDate||e.date)>=today).sort((a,b)=>a.date.localeCompare(b.date));return candidates[0]||null}
const PBP_RULES={2027:{qualFrom:'2026-11-01',qualTo:'2027-06-30',preFrom:'2025-11-01',preTo:'2026-10-31',pre:[[1000,'2027-01-16'],[600,'2027-01-30'],[400,'2027-02-13'],[300,'2027-02-27'],[200,'2027-03-13'],[0,'2027-03-27']],entry:'2027-05-29',release:'2027-06-12',deadline:'2027-07-04'}};
function pbpRideDetails(ride) {
  const name = ride.title || ride.eventName || ride.lrmName || ride.t;
  const hom = ride.hom || (ride.id && rec(ride).hom);
  const fields = [fullDate(ride.date), name, hom && t('Homologacija ', 'Homologation ')+hom];
  return '<span class="pbp-ride">'+fields.filter(Boolean).map(esc).join(' · ')+'</span>';
}

function renderPbp() {
  const year = seasonPbpYear(), editions = seasonPbpYears(), rules = PBP_RULES[year];
  const picker = editions.length>1 ? field(t('Izdanje PBP-a','PBP edition'),
    sel('season-pbp-year',editions.map(y => [y,y]),year)) : '';
  const heading = '<div class="medal-progress-head"><h3>Paris–Brest–Paris '+esc(year)+'</h3>'+
    medalGallery.thumbnail('pbp')+'</div>'+picker;
  const links = link('https://www.paris-brest-paris.org/en/get-ready/',t('Službeni kvalifikacijski uvjeti','Official qualification rules'))+
    ' '+link('https://www.paris-brest-paris.org/en/registration/',t('Prijave','Registration'));
  const panel = $('other');
  if (!rules) {
    panel.insertAdjacentHTML('beforeend','<section class="panel pbp-panel" id="pbp">'+heading+'<p>'+
      t('Čekaju se službeni uvjeti ovog izdanja.','Awaiting the official rules for this edition.')+'</p>'+links+'</section>');
    return;
  }
  const rides = seasonAwardResults();
  const prior = rides.filter(r => r.date>=rules.preFrom && r.date<=rules.preTo &&
    ((r.type==='brm' && r.k>=200) || (r.type==='lrm' && r.k>=1200)));
  const longest = prior.reduce((best,r) => !best || r.k>best.k ? r : best, null);
  const priorityKm = longest?.type==='lrm' ? 1000 : longest?.k || 0;
  const opening = rules.pre.find(([km]) => priorityKm>=km)[1];
  const distances = [600,400,300,200];
  const slots = qualifySeries(rides.filter(r => r.type==='brm' && r.date>=rules.qualFrom && r.date<=rules.qualTo),distances);
  const count = slots.filter(Boolean).length;
  const slotList = distances.map((km,i) => {
    const ride = slots[i];
    return '<li><b>BRM ≥ '+km+' km</b> '+(ride ?
      '<span class="oktext">✓ '+fmt(ride.k)+' km</span>'+pbpRideDetails(ride) :
      seasonMissingButton('pbp',km,'≥ '+km+' km'))+'</li>';
  }).reverse().join('');
  const ridePeriod = (from,to) => '<p class="pbp-period">'+t('Razdoblje vožnji','Ride period')+
    ' · <strong><time datetime="'+from+'">'+fullDate(from)+'</time> – <time datetime="'+to+'">'+fullDate(to)+'</time></strong></p>';
  panel.insertAdjacentHTML('beforeend',`<section class="panel pbp-panel" id="pbp">${heading}
    <div class="pbp-stages"><section aria-labelledby="pbp-pre"><h4 id="pbp-pre">${t('Pretprijava','Pre-registration')}</h4>
    ${ridePeriod(rules.preFrom,rules.preTo)}
    <p>${t('Najdulji homologirani BRM određuje kada možeš izabrati startni val. LRM od 1.200 km ili više vrijedi kao BRM 1.000 km.',
      'Your longest homologated BRM determines when you can choose a start wave. An LRM of 1,200 km or more counts as a 1,000 km BRM.')}</p>
    <p>${longest ? t('Najdulja evidentirana vožnja','Longest recorded ride')+' · <b>'+typeName(longest.type)+' '+fmt(longest.k)+' km</b>'+pbpRideDetails(longest) :
      t('U ovom razdoblju nema evidentirane vožnje za raniju pretprijavu.','No ride for earlier pre-registration is recorded in this period.')}</p>
    <p>${t('Najraniji datum pretprijave','Earliest pre-registration date')} · <strong><time datetime="${opening}">${fullDate(opening)}</time></strong></p></section>
    <section aria-labelledby="pbp-qual"><h4 id="pbp-qual">${t('Kvalifikacija za start','Qualification to start')}</h4>
    ${ridePeriod(rules.qualFrom,rules.qualTo)}
    <p><b>${count} / 4</b> · ${t('Kvalifikacijska serija BRM','Qualifying BRM series')}</p>${progress(count,4)}
    <p>${t('Dulji BRM može zamijeniti kraći. Svaka se vožnja računa jednom.',
      'A longer BRM can replace a shorter one. Each ride counts once.')}</p>
    <ul class="pbp-slots">${slotList}</ul></section></div>
    <p class="subtle">${t('Konačna prijava od ','Final registration opens on ')}${fullDate(rules.entry)}${t(' uz najmanje tri kvalifikacijska BRM-a. Rezervacije bez konačne prijave oslobađaju se ',' with at least three qualifying BRMs. Unconfirmed reservations are released on ')}${fullDate(rules.release)}${t(' Krajnji rok prijave i potvrde četvrte kvalifikacije je ',' The deadline for registration and validation of the fourth qualifier is ')}${fullDate(rules.deadline)}</p>
    ${links}</section>`);
}

let refreshing=false;
async function refreshData(manual=false){if(refreshing)return;refreshing=true;followCalendarReady=false;if($('refreshStatus'))$('refreshStatus').textContent=t('Osvježavanje…','Refreshing…');try{rememberEvents();let x=await loadBRMFeed();if(x.data){let aliases=x.data.idAliases||{};for(const [oldId,newId] of Object.entries(aliases)){if(oldId===newId||!state.records[oldId])continue;let a=state.records[oldId],b=state.records[newId],snap=state.eventSnapshots[oldId];if(!b||a.status==='done'&&b.status!=='done'){if(b)(state.aliasArchive??={})[newId]=b;state.records[newId]={...a};if(snap)state.eventSnapshots[newId]={...snap,id:newId};}else{(state.aliasArchive??={})[oldId]={...a,snapshot:snap};}delete state.records[oldId];delete state.eventSnapshots[oldId];}official.splice(0,official.length,...x.data.events,...MAJOR_SEED);official.forEach(applyOrganizerCorrection);normalizeTowns();save();}if(manual){await Promise.allSettled([loadEuropeanCalendar(true),hrLoad(true)]);}
else if(euroFeed.data)mergeEuropeanCalendar();await loadExtras();followCalendarReady=true;updateFollowed();if(followed.items.length){void hrLoad();}save();render();if($('refreshStatus'))$('refreshStatus').textContent=window.BRM_SYNC.status==='online'?t('Učitana posljednja objavljena baza.','Latest published feed loaded.'):t('Mrežni izvor nedostupan; zadržani spremljeni podaci.','Online source unavailable; saved data retained.')}catch(e){console.warn('Refresh',e);render();if($('refreshStatus'))$('refreshStatus').textContent=t('Osvježavanje nije uspjelo; postojeći zapisi su sačuvani.','Refresh failed; existing records retained.')}finally{refreshing=false}}
// Natural Earth (public domain) low-resolution boundaries available offline.
const mapPrefs={mapArea:sectionParams.get('podrucje')==='europa'?'europe':'region',mapKind:'all',mapYear:'all',mapDistance:'all',mapCountry:'all',mapPast:false};let leafletMap=null,leafletLoading=null,mapSerial=0;
function disposeMap(){mapSerial++;if(leafletMap){leafletMap.remove();leafletMap=null}}
// Approximate settlement centres checked 2026-11-29. Not exact event start addresses.
// RS|mali zvornik: https://www.geonames.org/3195591/mali-zvornik.html
// RS|indjija: https://www.geonames.org/790015
// RS|lazarevac: https://www.geonames.org/788771
// RS|negotin: https://www.geodatos.net/en/coordinates/serbia/negotin
// RS|jagodina: https://mapcarta.com/13925524
// RS|bezdan: https://www.geonames.org/3204249
// RS|kladovo: https://mapcarta.com/13924648
// BA|laktasi: https://ba.geoview.info/laktasi%2C5371126343n
// BA|obudovac: https://mapcarta.com/18856840
// BA|srbac: https://mapcarta.com/18726022
// BA|zvornik: https://mapcarta.com/18718170
// BA|tesanj: https://mapcarta.com/18723970
// BA|orasje: https://www.geonames.org/3194035/orasje.html
// SI|kostanjevica na krki: https://mapcarta.com/18740840
// SI|semic: https://mapcarta.com/18727822
// HU|fonyod: https://mapcarta.com/Fony%C3%B3d
// HU|matrafured: https://mapcarta.com/18442272
// HU|ajka: https://mapcarta.com/18458392
// HU|dorog: https://mapcarta.com/18452802
// HR|laktec: https://www.wikidata.org/wiki/Q744847
// HR|gracac: https://mapcarta.com/18745258
// HR|sv. rok: https://en.wikipedia.org/wiki/Sveti_Rok
// HR|jurovcak: https://mapcarta.com/36746530
// HR|lipik: https://mapcarta.com/Lipik
// HR|severin na kupi: https://mapcarta.com/18727588
// HR|luka: https://mapcarta.com/N11847388025 ; https://randonneurscroatie.hr/brm/brm-200-km-luka/
// HR|grabovac: https://mapcarta.com/18745308 ; https://randonneurscroatie.hr/brm/200-km-plitvicke-doline-2024/
// RS|pozega: https://mapcarta.com/13919326
const extraCoords={'SI|prvacina':[45.890,13.718],'SI|hodos':[46.828,16.324],'FR|rambouillet':[48.644,1.83],'GB|london':[51.507,-0.128],'IT|nerviano':[45.555,8.98],'HR|rajsavac':[45.37,17.79],'HR|lupoglav':[45.80,16.30],'HR|ivanic grad':[45.71,16.39],'SI|lucija':[45.50,13.60],'HR|toplice sv. martin':[46.50,16.31],'BA|herceg novi':[42.45,18.53],'BA|pluzine':[43.15,18.84],'IN|hyderabad':[17.385,78.487],'JP|kawasaki':[35.53,139.70],"RS|mali zvornik":[44.373, 19.107],"RS|indjija":[45.048, 20.082],"RS|lazarevac":[44.385, 20.256],"RS|negotin":[44.226, 22.531],"RS|jagodina":[43.979, 21.261],"RS|bezdan":[45.849, 18.924],"RS|kladovo":[44.611, 22.61],"BA|laktasi":[44.907, 17.302],"BA|obudovac":[44.969, 18.601],"BA|srbac":[45.095, 17.52],"BA|zvornik":[44.385, 19.103],"BA|tesanj":[44.613, 17.986],"BA|orasje":[45.034, 18.693],"SI|kostanjevica na krki":[45.846, 15.42],"SI|semic":[45.652, 15.184],"HU|fonyod":[46.747, 17.55],"HU|matrafured":[47.83, 19.969],"HU|ajka":[47.106, 17.559],"HU|dorog":[47.722, 18.731],"HR|laktec":[45.86, 16.231],"HR|gracac":[44.299, 15.847],"HR|sv. rok":[44.361, 15.654],"HR|jurovcak":[46.501, 16.326],"HR|lipik":[45.413, 17.163],"HR|severin na kupi":[45.42, 15.172],"HR|luka":[45.959, 15.82],"HR|grabovac":[44.972, 15.648],"RS|pozega":[43.846, 20.036]};
function coordsFor(e){if(e.unknownTown)return null;if(Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&Math.abs(e.lat)<=90&&Math.abs(e.lon)<=180)return [e.lat,e.lon];let n=townKey(e.t).replace(/\s*\(.*\)/,'').trim();if(e.major==='pbp'&&e.c==='FR')return extraCoords['FR|rambouillet'];if(e.major==='lel'&&e.c==='GB')return extraCoords['GB|london'];if(e.major==='miglia'&&e.c==='IT')return null;let a=extraCoords[e.c+'|'+n];if(a)return a;if(REGION.has(e.c)||['AT','HU'].includes(e.c))return townCoords[n];if(e.c==='IN'&&n.startsWith('hyderabad,'))return extraCoords['IN|hyderabad'];return null}
function mapColor(c){return meta[c]?.[1]||'#6b4baa'}
function renderGeoMap(){if(mapPrefs.mapArea==='europe'&&!euroFeed.data&&!euroFeed.failed)void loadEuropeanCalendar();disposeMap();let seq=mapSerial;let allMap=official.filter(e=>mapPrefs.mapArea==='region'?isRegionalRide(e):mapPrefs.mapArea==='europe'?EUROPE.has(e.c)&&isInternationalRide(e):['lrm','pbp'].includes(e.type)).filter(e=>mapPrefs.mapKind==='all'||mapPrefs.mapKind===e.type),years=[...new Set(allMap.map(e=>e.date.slice(0,4)))].sort(),cs=[...new Set(allMap.map(e=>e.c))].sort();if(!years.includes(mapPrefs.mapYear))mapPrefs.mapYear='all';if(mapPrefs.mapCountry!=='all'&&!cs.includes(mapPrefs.mapCountry))mapPrefs.mapCountry='all';let a=allMap.filter(e=>(mapPrefs.mapPast||e.date>=today)&&(mapPrefs.mapYear==='all'||e.date.startsWith(mapPrefs.mapYear))&&(mapPrefs.mapCountry==='all'||e.c===mapPrefs.mapCountry)&&distanceMatches(e,mapPrefs.mapDistance));let groups=new Map(),missing=[];for(let e of a){let pos=coordsFor(e);if(!pos){missing.push(e);continue}let id=e.c+'|'+pos.map(x=>x.toFixed(3)).join(',');if(!groups.has(id))groups.set(id,{pos,c:e.c,name:e.t,events:[]});groups.get(id).events.push(e)}let points=[...groups.values()];$('other').innerHTML=`<h2>${t('Karta startnih mjesta','Start locations')}</h2><p class="notice">${t('Približna središta poznatih gradova. Poveznice vode na organizatora ili pretraživanje karte; točne adrese startova provjeri kod organizatora.','Approximate centres of known towns. Links lead to organisers or map search; verify exact start addresses.')}</p><div class="formgrid">${field(t('Područje','Area'),sel('mapArea',[['region',t('Regija','Region')],['europe',t('Europa','Europe')],['world',t('Svijet – LRM','World – LRM')]],mapPrefs.mapArea))}${rideKindField('mapKind',mapPrefs.mapKind,mapPrefs.mapArea==='region'?['brm','lrm','fleche']:mapPrefs.mapArea==='europe'?['brm','lrm','pbp','ultra']:['lrm','pbp'])}${field(t('Godina','Year'),sel('mapYear',[['all',t('Sve','All')],...years.map(y=>[y,y])],mapPrefs.mapYear))}${field(t('Država','Country'),sel('mapCountry',[['all',t('Sve','All')],...cs.map(c=>[c,country(c)])],mapPrefs.mapCountry))}${field(t('Duljina','Distance'),sel('mapDistance',distanceOptions(mapPrefs.mapArea!=='world'),mapPrefs.mapDistance))}</div><div class="row"><label><input type=checkbox id=mapPast ${mapPrefs.mapPast?'checked':''}> ${t('Prikaži protekle','Show past events')}</label>${btn('openStreetMap',t('Detaljna karta (internet)','Detailed map (online)'))}${btn('offlineMap',t('Osnovna karta','Base map'))}</div><p class="muted">${a.length} ${t('breveta','brevets')} · ${points.length} ${t('označenih gradova','mapped towns')} · ${missing.length} ${t('breveta bez koordinata','brevets without coordinates')}</p>${mapPrefs.mapArea==='europe'?europeStatus():''}<div id="mapCanvas"  class="map-canvas"></div><div class="map-legend">${Object.keys(meta).filter(c=>cs.includes(c)).map(c=>`<span><i class="dot" style="background:${mapColor(c)}"></i>${esc(country(c))}</span>`).join('')}<span><i class="dot" style="background:#6b4baa"></i>${t('Ostali','Other')}</span></div><div id="mapNote" class="subtle" role="status"></div><div id="mapSelection" class="panel">${t('Odaberi grad na karti','Select a town on the map')}</div>${startDirectory(a)}`;const choose=g=>{if($('mapSelection')){$('mapSelection').innerHTML=`<h3>${esc(g.name)} · ${esc(country(g.c))}</h3>${eventList(g.events)}`;$('mapSelection').scrollIntoView({block:'nearest'});}};bindStartDirectory(a,choose);drawVectorMap(points,choose);$('offlineMap').onclick=()=>{if(leafletMap){leafletMap.remove();leafletMap=null}drawVectorMap(points,choose)};$('openStreetMap').onclick=async()=>{if(!navigator.onLine){$('mapNote').textContent=t('Detaljna karta zahtijeva internet.','Detailed map requires internet.');return}try{await loadLeaflet();if(seq!==mapSerial||tab!=='map')return;if(leafletMap)leafletMap.remove();$('mapCanvas').innerHTML='';let container=document.createElement('div');container.className='leaflet-map';$('mapCanvas').appendChild(container);let L=window.L;leafletMap=L.map(container,{scrollWheelZoom:false,worldCopyJump:true}).setView(mapPrefs.mapArea==='region'?[45,17]:[25,0],mapPrefs.mapArea==='region'?5:2);let tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(leafletMap);tiles.on('tileerror',()=>{if($('mapNote'))$('mapNote').textContent=t('Dio detaljne podloge nije dostupan; osnovna karta radi bez interneta.','Some map tiles unavailable; the base map works offline.')});if(mapPrefs.mapArea==='europe'){drawEuropeanLeaflet(L,leafletMap,points,choose);return;}let markers=[];for(let g of points){let mark=L.circleMarker(g.pos,{radius:7+Math.min(8,g.events.length),color:'#fff',weight:2,fillColor:mapColor(g.c),fillOpacity:.9}).addTo(leafletMap);let text=document.createElement('span');text.textContent=g.name+' · '+g.events.length;mark.bindTooltip(text);mark.on('click',()=>choose(g));markers.push(mark)}if(markers.length)leafletMap.fitBounds(L.featureGroup(markers).getBounds().pad(.12),{maxZoom:8});$('mapNote').textContent=t('OpenStreetMap · približne lokacije, detaljna podloga dostupna samo online.','OpenStreetMap · approximate locations, detailed tiles online only.')}catch{if(seq===mapSerial&&$('mapNote'))$('mapNote').textContent=t('Detaljna karta nije dostupna. Koristi osnovnu kartu.','Detailed map unavailable. Use the base map.')}};}
function loadLeaflet(){if(window.L)return Promise.resolve();if(leafletLoading)return leafletLoading;leafletLoading=new Promise((resolve,reject)=>{let css=document.createElement('link');css.rel='stylesheet';css.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';css.crossOrigin='anonymous';let js=document.createElement('script');js.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';js.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';js.crossOrigin='anonymous';let a=false,b=false;const ready=()=>{if(a&&b){clearTimeout(timer);resolve()}};const fail=()=>{clearTimeout(timer);css.remove();js.remove();reject(Error('Leaflet unavailable'))};css.onload=()=>{a=true;ready()};js.onload=()=>{b=true;ready()};css.onerror=js.onerror=fail;let timer=setTimeout(fail,8000);document.head.append(css,js)}).catch(e=>{leafletLoading=null;throw e});return leafletLoading}
function drawVectorMap(points,choose){const proj=(lat,lon)=>[lon+180,90-lat],area=mapPrefs.mapArea,initial=area==='region'?[190,39,17,13]:area==='europe'?[165,20,65,45]:[0,0,360,180];if(area==='europe'&&mapPrefs.mapCountry!=='all'&&points.length){
 const xs=points.map(p=>p.pos[1]+180),ys=points.map(p=>90-p.pos[0]);
 const w=Math.min(120,Math.max(4,(Math.max(...xs)-Math.min(...xs))*1.28,(Math.max(...ys)-Math.min(...ys))*2));
 initial.splice(0,4,(Math.max(...xs)+Math.min(...xs)-w)/2,(Math.max(...ys)+Math.min(...ys)-w*.68)/2,w,w*.68);
}
let box=initial.slice(),canvas=$('mapCanvas');canvas.innerHTML=`<div class="vector-tools"><button type=button id=mapPlus aria-label="${t('Povećaj','Zoom in')}">+</button><button type=button id=mapMinus aria-label="${t('Smanji','Zoom out')}">−</button><button type=button id=mapReset>${t('Vrati','Reset')}</button></div><svg id=vectorMap class="vector-map" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${t('Geografska karta','Geographic map')}" viewBox="${box.join(' ')}"><rect width="360" height="180" fill="#dce9f0"/>${BRM_GEOGRAPHY.map(c=>`<path d="${c.d}" fill="${REGION.has(c.c)?'#e5e8d8':'#eeeae2'}" stroke="#a1aaa5" stroke-width=".65" vector-effect="non-scaling-stroke"/>`).join('')}<g id=geoLabels></g><g id=geoPoints></g></svg>`;let visible=points;let svg=$('vectorMap'),drag=null,moved=false;function update(){svg.setAttribute('viewBox',box.join(' '));let unit=box[2]/700;let regional=box[2]<75;$('geoLabels').innerHTML=BRM_GEOGRAPHY.filter(c=>c.c&&c.c!=='AQ'&&c.label&&((regional&&EUROPE.has(c.c))||(!regional&&c.big))).map(c=>{let [x,y]=c.label;if(x<box[0]||x>box[0]+box[2]||y<box[1]||y>box[1]+box[3])return '';return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${unit*11}" fill="#59656e" pointer-events="none">${esc(regional?country(c.c):c.c)}</text>`}).join('');visible=area==='europe'?groupPlaces(points,unit*24):points;$('geoPoints').innerHTML=visible.map((g,i)=>{let [x,y]=proj(...g.pos),r=(5+Math.min(7,Math.sqrt(g.events.length)*2))*unit;return `<g role="button" tabindex="0" data-marker="${i}" aria-label="${esc(g.name)} ${g.events.length}" class="map-marker"><title>${esc(g.name)} · ${g.events.length}</title><circle cx="${x}" cy="${y}" r="${r}" fill="${mapColor(g.c)}" stroke="white" stroke-width="${unit*1.5}"/><text x="${x}" y="${y+unit*3}" text-anchor="middle" fill="white" font-size="${unit*9}" font-weight="700" pointer-events="none">${g.events.length}</text>${box[2]<8?`<text x="${x+r+unit*2}" y="${y-r}" font-size="${unit*10}" fill="#162c40" stroke="#fff" stroke-width="${unit*2}" paint-order="stroke" pointer-events="none">${esc(g.name.replace(/\s*\(.*\)/,''))}</text>`:''}</g>`}).join('')}
function zoom(f){let w=Math.max(1,Math.min(360,box[2]*f)),h=box[3]*w/box[2];box=[box[0]+(box[2]-w)/2,box[1]+(box[3]-h)/2,w,h];update()}
$('mapPlus').onclick=()=>zoom(.68);$('mapMinus').onclick=()=>zoom(1.47);$('mapReset').onclick=()=>{box=initial.slice();update()};function pickPoint(g){if(!g.members){choose(g);return;}const [x,y]=proj(...g.pos),w=box[2]/3,h=box[3]/3;box=[x-w/2,y-h/2,w,h];update();}
svg.addEventListener('click',ev=>{let m=ev.target.closest('[data-marker]');if(m&&!moved)pickPoint(visible[+m.dataset.marker])});svg.addEventListener('keydown',ev=>{let m=ev.target.closest('[data-marker]');if(m&&['Enter',' '].includes(ev.key)){ev.preventDefault();pickPoint(visible[+m.dataset.marker])}});svg.addEventListener('pointerdown',ev=>{moved=false;if(ev.target.closest('[data-marker]'))return;drag={x:ev.clientX,y:ev.clientY,b:box.slice()};moved=false;svg.setPointerCapture(ev.pointerId)});svg.addEventListener('pointermove',ev=>{if(!drag)return;let scale=box[2]/svg.getBoundingClientRect().width;let dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;moved=Math.abs(dx)+Math.abs(dy)>4;box=[drag.b[0]-dx*scale,drag.b[1]-dy*scale,drag.b[2],drag.b[3]];update()});svg.addEventListener('pointerup',()=>{drag=null;setTimeout(()=>moved=false,0)});svg.addEventListener('pointercancel',()=>{drag=null;moved=false});update();$('mapNote').textContent=t('Natural Earth · osnovna geografska podloga, dostupna izvan mreže.','Natural Earth · base geographic map, available offline.');}

function isrContinentMarkup(r,th){let groups=new Map();for(const e of r){if(e.c==='XX'||!BRM_CONTINENTS[e.c])continue;groups.set(e.c,Math.max(groups.get(e.c)||0,e.k));}let buckets={};for(const [c,k] of groups){let ct=BRM_CONTINENTS[c];(buckets[ct]??=[]).push(k)}let options=[];for(const [c,ds] of Object.entries(buckets)){let top=ds.sort((a,b)=>b-a).slice(0,4);for(let k of top)options.push({c,k})}let best=0;function search(i,used,cts){if(i===th.length){best=Math.max(best,cts.size);return;}for(let j=0;j<options.length;j++){if(used.has(j)||options[j].k<th[i])continue;let u=new Set(used);u.add(j);let cs=new Set(cts);cs.add(options[j].c);search(i+1,u,cs);if(best===4)return}}if(distinctMatch(r,th)===4)search(0,new Set(),new Set());return `<p class="subtle">${t('Kontinenti u jednoj prihvatljivoj seriji','Continents in one qualifying series')}: ${best?best+(best>1?'C':''):'—'}</p>`}
function lepertelMarkup(r){let start=Math.max(2019,new Date().getFullYear()-3),cy=Array.from({length:4},(_,i)=>start+i),rides=r.filter(e=>['lrm','pbp'].includes(e.type)&&e.k>=1200);return `<div class="rc-month-grid">${cy.map(y=>{let a=rides.filter(e=>e.date.startsWith(String(y)));return `<span class="${a.length?'oktext':'subtle'}">${y} · ${a.length?'✓':'○'}</span>`}).join(' ')}</div><p class="subtle">${t('Četiri uzastopne godine, najmanje dvije države. Posebna iznimka 2019.–2022. i ranije iskorišteni ciklusi provjeravaju se ručno.','Four consecutive years, at least two countries. Check the 2019–2022 exception and previously claimed cycles manually.')}</p>`}
official.push(...MAJOR_SEED);official.forEach(applyOrganizerCorrection);normalizeTowns();save();render();

refreshData();
if(sharedEventId().startsWith('eu:')||Object.keys(state.records).some(id=>id.startsWith('eu:')))void loadEuropeanCalendar();
