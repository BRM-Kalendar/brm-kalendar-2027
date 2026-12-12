/* Public results are independent of the rider's private log. */
const hrStats = {scope:'personal', view:'events', year:null, query:'', event:'', feed:null, loading:false, tried:0, source:''};
const hrClasses = [200,300,400,600,1000];
const hrCache = 'randonneur.public.hr-results.v1';

function hrTrusted(url, hosts) {
  try { const u=new URL(url);return u.protocol==='https:' && hosts.includes(u.hostname); } catch { return false; }
}
function hrValid(feed) {
  const isoDay=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  return feed?.schema===1 && Array.isArray(feed.posts) && feed.posts.length>0 &&
    feed.posts.every(p=>p && hrTrusted(p.url,['randonneurscroatie.hr','www.randonneurscroatie.hr']) &&
      typeof p.title==='string' && Array.isArray(p.events) && p.events.every(e=>e &&
        isoDay(e.date) && ['brm','lrm','fleche'].includes(e.kind) && Number.isInteger(e.km) &&
        Array.isArray(e.riders) && e.riders.length>0 && e.riders.every(r=>r &&
          typeof r.name==='string' && typeof r.hom==='string' && typeof r.time==='string' && Number.isInteger(r.km) && r.km>0)));
}
async function hrFetch(url) {
  const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(12000)});
  if (!r.ok) throw Error('HTTP '+r.status);
  const feed=await r.json();
  if (!hrValid(feed)) throw Error('Invalid public results');
  return feed;
}
function hrMerge(base, incoming) {
  if (!hrValid(base)) return incoming;
  const byUrl=new Map(base.posts.map(p=>[p.url,p]));
  for (const post of incoming.posts) {
    const previous=byUrl.get(post.url);
    if (!previous || !previous.events.length ||
        (post.events.length && Date.parse(post.verifiedAt||0)>=Date.parse(previous.verifiedAt||0))) {
      byUrl.set(post.url,post);
    }
  }
  const checkedAt=[base.checkedAt,incoming.checkedAt].filter(Boolean)
    .sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
  const audit = [incoming.audit,base.audit].filter(a=>a && Array.isArray(a.events)).sort((a,b)=>String(b.checked).localeCompare(String(a.checked)))[0];
  const eventResults={...calendarIndex.serbianEventResults};
  for (const source of [base,incoming]) {
    for (const [id,result] of Object.entries(source.eventResults||{})) {
      const old=eventResults[id];
      if (old?.registryCheckedAt && (!result?.registryCheckedAt || old.registryCheckedAt>result.registryCheckedAt)) continue;
      if (id.startsWith('BA|') && old?.url && (result?.status==='waiting' ||
          (old.status==='entered' && result?.status==='published' && old.url===result.url && old.checked===result.checked))) continue;
      if (result?.checked && result.checked >= (old?.checked||'')) eventResults[id]=result;
    }
  }
  const serbia=[incoming.serbia,base.serbia].filter(data=>Array.isArray(data?.events) && data.events.length && data.checkedAt)
    .sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0];
  const macedoniaFacebook=[incoming.macedoniaFacebook,base.macedoniaFacebook]
    .filter(data=>Array.isArray(data?.posts) && Number.isFinite(Date.parse(data.checkedAt)))
    .sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0];
  const permanents={};
  for (const code of ['HR','SI']) {
    const host=code==='HR'?'randonneurscroatie.hr':'www.randonneurs.si';
    const sections=[incoming.permanents?.[code],base.permanents?.[code]].filter(group=>
      group?.routes?.length && Number.isFinite(Date.parse(group.checkedAt)) && group.routes.every(route=>
        hrTrusted(route.url,[host]) && typeof route.title==='string' && Number.isInteger(route.km) && route.km>0 &&
        Array.isArray(route.results) && route.results.every(row=>Array.isArray(row) && row.length===3 &&
          row.every(v=>typeof v==='string') && /^\d{4}-\d{2}-\d{2}$/.test(row[0]))));
    sections.sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt) ||
      Date.parse(b.failedAt||b.checkedAt)-Date.parse(a.failedAt||a.checkedAt));
    if (sections.length) {
      const current=sections[0], older=new Map((sections[1]?.routes||[]).map(r=>[r.url,r]));
      const routes=current.routes.map(route=>{
        const prior=older.get(route.url), merged={...route,termsAt:{...route.termsAt}};
        for(const field of ['startAddress','fee','limit']){
          if(route[field]) merged.termsAt[field] ||= current.checkedAt;
          if(prior?.[field] && (!route[field] ||
              Date.parse(prior.termsAt?.[field]||sections[1].checkedAt)>Date.parse(merged.termsAt[field]))){
            merged[field]=prior[field];
            merged.termsAt[field]=prior.termsAt?.[field]||sections[1].checkedAt;
          }
        }
        return merged;
      });
      permanents[code]={...current,routes};
    }
  }
  return {schema:1,checkedAt,audit,eventResults,serbia,macedoniaFacebook,permanents,posts:[...byUrl.values()]};
}
function eventResultLabel(status, finishers) {
  const labels={
    waiting:t('Čeka se završna lista','Awaiting final results'),
    published:t('Rezultati objavljeni','Results published'),
    entered:t('Rezultati uneseni','Results recorded'),
    no_hr:t('Nema hrvatskih završetaka','No Croatian finishers'),
    not_held:t('Brevet nije održan · Nitko nije startao (DNS).','Brevet not held · All riders listed as DNS.')
  };
  if (['entered','published'].includes(status) && finishers===0) return t('Završna lista objavljena · Bez evidentiranih završetaka','Final results published · No recorded finishes');
  if (['entered','published'].includes(status) && Number.isInteger(finishers) && finishers>0) return labels[status]+' · '+t('Broj završetaka','Finishes')+' '+fmt(finishers);
  return Object.hasOwn(labels,status)?labels[status]:'';
}
function resolvedEventResult(id, event) {
  const result=hrStats.feed?.eventResults?.[id];
  if (result?.status!=='entered' || result.finishers!==0) {
    return result;
  }
  const e=event||official.find(e=>e.id===id);
  if (!e || e.c!=='RS') return result;
  const sheets=countrySheets('RS').filter(sheet=>sheet.date===e.date && sheet.km===e.k &&
    (!e.serbiaId || sheet.id===e.serbiaId));
  const uniqueSlot=e.serbiaId||official.filter(other=>other.c==='RS' && other.date===e.date && other.k===e.k).length===1;
  // Older result feeds recorded zero finishes for both DNS-only lists and rides with starters.
  const riders=uniqueSlot && sheets.length===1 && sheets[0].riders;
  if (!riders?.length) return result;
  if (riders.every(([,value])=>value==='DNS')) return {...result,status:'not_held'};
  if (riders.some(([,value])=>['DNF','OTL'].includes(value))) return {...result,started:true};
  return result;
}
function eventResultContent(id) {
  const result=resolvedEventResult(id);
  const label=eventResultLabel(result?.status,result?.finishers);
  if (!label || !/^\d{4}-\d{2}-\d{2}$/.test(result.checked)) {
    return hrStats.feed?t('Rezultati još nisu provjereni','Results have not been checked yet'):'';
  }
  const sheet=result.status==='waiting'?'':link(result.url,t('Završna lista','Final results'));
  return '<strong>'+label+'</strong> · '+t('Provjereno','Checked')+' '+esc(fullDate(result.checked))+
    (sheet?' '+sheet:'');
}

function resultShownOnEventDate(id) {
  return ['entered','not_held'].includes(hrStats.feed?.eventResults?.[id]?.status);
}
function eventResultCard(e) {
  const end=e.endDate||e.date;
  if (isOwn(e) || isCancelled43(e) || !isRegionalRide(e) || end>today || (end===today && e.c!=='RS')) return '';
  hrLoad();
  const sameDay=end===today;
  const hidden=sameDay && !resultShownOnEventDate(e.id);
  return '<p class="ride-result" data-result-for="'+esc(e.id)+'"'+(sameDay?' data-same-day':'')+(hidden?' hidden':'')+'>'+eventResultContent(e.id)+'</p>';
}

function hrRedraw() {
  if(tab==='settings')renderSettings();
  updateFollowed();
  const label=newsNavLabel();
  for (const el of document.querySelectorAll('#nav [data-tab="news"], #mobileNav option[value="news"]')) {
    if (el.textContent!==label) el.textContent=label;
  }
  if (tab==='news') renderNews();
  if (tab==='permanents' && renderedPermanentGroup!==hrStats.feed?.permanents?.[permanentCountry]) {
    const expanded=new Set([...document.querySelectorAll('.permanent-results[open]')].map(el=>el.dataset.resultsUrl));
    renderPermanents();
    for (const el of document.querySelectorAll('.permanent-results')) el.open=expanded.has(el.dataset.resultsUrl);
  }
  if (tab==='plan') renderOther();
  if (tab==='calendar' || tab==='shared') {
    for (const el of document.querySelectorAll('[data-result-for]')) {
      const id=el.dataset.resultFor;
      if (el.hasAttribute('data-same-day')) el.hidden=!resultShownOnEventDate(id);
      el.innerHTML=eventResultContent(id);
    }
  }
  if (tab==='results' && resultsView==='certificate' && $('hr-certificates')) {
    $('hr-certificates').innerHTML=hrCertificateList();
  } else if ((tab==='awards' && awardResultsNeeded()) || tab==='results') {
    const active=document.activeElement, inputId=active?.id;
    const search=['series-search','rc12-overview-search','personal-rider-search'].includes(inputId);
    const caret=search?[active.selectionStart,active.selectionEnd]:null;
    const expanded=new Set([...document.querySelectorAll('[data-series-rider][open]')].map(el=>el.dataset.seriesRider));
    const rc12Key=el=>el.dataset.rc12Qualified+'|'+el.dataset.rc12Period;
    const expandedRC12=new Set([...document.querySelectorAll('[data-rc12-qualified][open]')].map(rc12Key));
    redrawPersonalView();
    for (const el of document.querySelectorAll('[data-series-rider]')) el.open=expanded.has(el.dataset.seriesRider);
    for (const el of document.querySelectorAll('[data-rc12-qualified]')) el.open=expandedRC12.has(rc12Key(el));
    if (search && $(inputId)) {
      $(inputId).focus({preventScroll:true}); $(inputId).setSelectionRange(...caret);
    }
  }
  if (tab==='statistics' && Object.hasOwn(regionalScopes,hrStats.scope) && $('bih-events')) {
    if(['srb','slo'].includes(hrStats.scope)) {
      const archive=regionalEvents().concat(regionalPermanents()), view=regionalView();
      $('bih-year').innerHTML=bihOptions(regionalYears(archive),view.year,t('Sve godine','All years'));
      $('bih-km').innerHTML=bihOptions(regionalDistances(archive),view.km,t('Sve duljine','All distances'));
    }
    bihResults();
  }
  if (tab==='statistics' && (['hr','combined','regija'].includes(hrStats.scope) || (hrStats.scope==='personal' && personalSource()==='published'))) renderStatistics();
}
let hrPending=null;
function hrLoad(force=false) {
  if(hrPending)return hrPending;
  if(!force && Date.now()-hrStats.tried<300000)return Promise.resolve();
  hrPending=Promise.all([loadHrResults(),typeof approvedFinishes==='undefined'?null:approvedFinishes.load()]).then(()=>hrRedraw()).finally(()=>{hrPending=null;});
  return hrPending;
}
async function loadHrResults() {
  hrStats.loading=true; hrStats.tried=Date.now();
  try {
    if (!hrStats.feed) {
      const previous=read(hrCache,null);
      if (hrValid(previous)) { hrStats.feed=previous; hrStats.source='cached'; }
      try {
        const bundled=await hrFetch('hr-results-fallback.json');
        hrStats.feed=hrMerge(bundled,hrStats.feed||bundled);
        if (!previous || hrStats.feed.checkedAt===bundled.checkedAt) hrStats.source='seed';
      } catch {}
      hrRedraw();
    }
    const url=new URL(window.BRM_FEED_URL);
    if (!url.pathname.endsWith('/calendar-data/calendar.json')) throw Error('Unknown feed location');
    url.pathname=url.pathname.replace(/\/calendar-data\/calendar\.json$/,'/hr-results/hr-results.json');
    const fresh=await hrFetch(url.href);
    hrStats.feed=hrMerge(hrStats.feed,fresh);hrStats.source='live';
    try {localStorage.setItem(hrCache,JSON.stringify(hrStats.feed));} catch {}
  } catch {
    if (hrStats.source==='live') hrStats.source='cached';
  } finally {hrStats.loading=false;hrRedraw();}
}
const croatianStatsViews=['hr','abroad','combined'];
let lastCountryScope='hr';

function hrSwitcher() {
  const scope=hrStats.scope;
  const croatian=croatianStatsViews.includes(scope);
  const byCountry=croatian || Object.hasOwn(regionalScopes,scope);
  if(byCountry) lastCountryScope=scope;
  const views=[
    ['personal',t('Osobna statistika','Personal statistics'),'user'],
    ['countries',t('Po državama','By country'),'chart'],
    ['regija',t('Regija','Region'),'globe'],
    ['croultra','CroULTRA','route']
  ];
  const tabs='<div class="hr-switch" role="group" aria-label="'+esc(t('Pregled statistike','Statistics view'))+'">'+
    views.map(([key,label,icon])=>'<button type="button" class="ui-action" data-hr-scope="'+key+'" aria-pressed="'+
      (key==='countries'?byCountry:scope===key)+'">'+actionLabel(icon,label)+'</button>').join('')+'</div>';
  if(!byCountry)return tabs;
  const countries=[['hr','HR'],...Object.entries(regionalScopes)];
  const subviews=[
    ['hr',t('Hrvatski breveti','Croatian brevets')],
    ['abroad',t('RC u inozemstvu','RC abroad')],
    ['combined',t('Poredak · Hrvatska i inozemstvo','Standings · Croatia and abroad')]
  ];
  return tabs+'<div class="stats-country-controls">'+
    field(t('Država','Country'),sel('stats-country',countries.map(([key,code])=>[key,rcCountry(code)]),croatian?'hr':scope))+
    (croatian?field(t('Prikaz za Hrvatsku','Croatia view'),sel('stats-hr-view',subviews,scope)):'')+'</div>';
}
// Verified historical team sheets also supply team and ACP references absent from the live feed.
let hrFlecheSheets;
function hrTeamSheets(){
  return hrFlecheSheets ??= new Map(RC_ARCHIVE.flatMap(post=>post.events
  .filter(event=>event.kind==='fleche')
  .map(event=>[event.date,{
    acpSource:event.acpSource,
    riders:new Map(event.riders.map(rider=>[rider.hom,rider]))
  }])));
}
// RC published 1,200 km for Zagreb, LRM lists a route length of 1,215 km.
const hrZagreb2023Lrm = new Map([
  ["Boris Bitorajc","18736"],
  ["Robert Bogdanić","18737"],
  ["Igor Filla","18738"],
  ["Zdenko Grgurić","18739"],
  ["Dario Matanić","18740"],
  ["Silvijo Pale-Halić","18741"],
  ["Kruno Petričko","18742"],
  ["Damir Pučar","18743"],
  ["Ivana Štukelj","18744"],
  ["Marko Wagner","18745"]
]);
function hrZagreb2023Results(event) {
  if (event.kind !== 'lrm' || event.date !== '2023-05-24' || hrSearchText(event.place) !== 'zagreb' ||
      ![1200,1215].includes(Number(event.km))) return event.riders;
  return event.riders.map(row => {
    const hom = hrZagreb2023Lrm.get(hrRiderName(row.name));
    if (!hom) return row;
    const search = {cert:hom, year:'2023', cid:'hr'};
    const homSource = 'https://www.randonneur.me/index.html#' + btoa(JSON.stringify({s:search}));
    return {...row, km:1200, hom, homSource};
  });
}
function rideBib(ride) {
  return ride.bib || ride.pbpPlate;
}
function homologationConfirmed(ride) {
  return !ride.nonAcpSource && Boolean(ride.homologated || ride.hom || ride.acpHom);
}
function confirmedBibFinish(ride) {
  return rideBib(ride) && (ride.resultSource || ride.sourceReference) && /^\d{1,3}:[0-5]\d(?::[0-5]\d)?$/.test(ride.time || '') &&
    !/^(?:DNF|DNS|DQ|DSQ|OTL)$/i.test(ride.status || '');
}
function publicResultStatus(ride) {
  if (ride.nonAcpSource) return t('Bez homologacije ACP-a','No ACP homologation');
  if (homologationConfirmed(ride)) return t('Homologirano','Homologated');
  if (confirmedBibFinish(ride)) {
    return t('Potvrđen završetak','Confirmed finish');
  }
  return '';
}
function publicResultLabel(ride) {
  const values = [publicResultStatus(ride)];
  const bib = rideBib(ride);
  if (bib) values.push(t('Startni br. ','Bib ')+bib);
  if (!values.some(Boolean) && ride.archiveRef) values.push(t('Arh. oznaka ','Archive ID ')+ride.archiveRef);
  return values.filter(Boolean).join(' · ') || '—';
}
function hrHomLink(ride) {
  const bib=rideBib(ride);
  if (!bib) return esc(publicResultLabel(ride));
  const status=publicResultStatus(ride);
  const label=t('Startni br. ','Bib ')+bib;
  return (status?esc(status)+' · ':'')+(link(ride.pbpPlateSource || ride.resultSource,label) || esc(label));
}
function hrEventAsRidden(event) {
  // The homologation sheet retained the scheduled date after the weather postponement.
  if (event.date === '2026-02-21' && event.kind === 'brm' && event.km === 200 &&
      /^sveta nedj?elja$/i.test(String(event.place).trim())) {
    return {...event, date:'2026-02-28', originalDate:event.date, resultSheetDate:event.date,
      dateSource:'https://randonneurscroatie.hr/brm/brm-200-km-sveta-nedelja-3/'};
  }
  return event;
}

function hrPublicEvents() {
  const seen=new Set(), finishesByDay=new Set(), events=[];
  const posts=[...(hrStats.feed?.posts||[])].sort((a,b)=>(b.verifiedAt||'').localeCompare(a.verifiedAt||'') || a.url.localeCompare(b.url));
  const permanents=(hrStats.feed?.permanents?.HR?.routes||[]).map(route=>{
    const groups=new Map();
    for (const [date,name,time] of route.results) {
      if (!groups.has(date)) groups.set(date,{date,place:route.place,km:route.km,kind:'perm',finishSheet:true,riders:[]});
      groups.get(date).riders.push({name,time,km:route.km,hom:'',homologated:true});
    }
    return {url:route.url,title:route.title,events:[...groups.values()]};
  });
  const archive=typeof RC_ARCHIVE==='undefined'?[]:RC_ARCHIVE;
  for (const p of [...posts,...archive,...permanents]) for (const raw of p.events) {
    const e=hrEventAsRidden(raw);
    const sheet=e.kind==='fleche' && archive.length && hrTeamSheets().get(e.date);
    const entries=sheet?e.riders.map(row=>{
      const proof=sheet.riders.get(row.hom);
      if (!proof) return row;
      const name=(row.hom==='HR-2025-1022' && row.name==='Favorin Mance')?'Davorin Mance':hrRiderName(row.name);
      if (name.toLocaleLowerCase('hr')!==hrRiderName(proof.name).toLocaleLowerCase('hr')) return row;
      return {...proof,...row,name};
    }):hrZagreb2023Results(e);
    const riders=entries.map(row=>{
      const name=hrRiderName(row.name);
      return name===row.name ? row : {...row,name};
    }).filter(r=>{
      const finish=JSON.stringify([e.date,e.kind,r.km,r.name.toLocaleLowerCase('hr')]);
      if((e.annualList || e.finishSheet) && finishesByDay.has(finish)) return false;
      finishesByDay.add(finish);
      const key=e.kind==='fleche'
        ?JSON.stringify([e.kind,e.date,r.name.toLocaleLowerCase('hr')])
        :r.hom?JSON.stringify([e.kind,r.km,r.hom]):JSON.stringify([e.date,e.kind,e.place,r.km,r.name]);
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
    if(riders.length)events.push({...e,acpSource:e.acpSource || sheet?.acpSource,riders,title:p.title,url:p.url,key:JSON.stringify([p.url,e.date,e.kind,e.km,e.place]),pending:!!p.pending});
  }
  return (typeof approvedFinishes==='undefined'?events:approvedFinishes.domestic(events)).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));
}
function hrTable(cols, rows, {mobileLabels = false, layout = '', numbered = false} = {}) {
  if (numbered) {
    cols = [t('R. br.', 'No.'), ...cols];
    rows = rows.map((row, index) => [String(index + 1) + '.', ...row]);
  }
  const headers = cols.map(label => '<th scope="col">'+esc(label)+'</th>').join('');
  const labels = cols.map(label => mobileLabels
    ? '<span class="hr-cell-label" aria-hidden="true">'+esc(label)+'</span>'
    : '');
  const body = rows.map(row => '<tr>'+row.map((cell, index) =>
    (layout && cell === '—' ? '<td class="hr-missing-value">' : '<td>')+(labels[index] || '')+cell+'</td>').join('')+'</tr>').join('');
  return '<div class="hr-table'+(layout ? ' hr-ride-table hr-'+layout : '')+'"><table><thead><tr>'+headers+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
function hrHistory() {
  const flecheByYear = new Map();
  for (const event of hrPublicEvents()) {
    if (event.kind !== 'fleche') continue;
    const year = Number(event.date.slice(0,4));
    const total = flecheByYear.get(year) || {count:0, km:0};
    for (const rider of event.riders) {
      total.count++;
      total.km += rider.km;
    }
    flecheByYear.set(year, total);
  }
  const years = [...HR_ANNUAL].reverse();
  function row(label, distances, fleche) {
    const count = distances.reduce((n,value)=>n+value,0);
    const km = distances.reduce((n,value,i)=>n+value*hrClasses[i],0);
    return [label,...distances.map(fmt),fmt(fleche.count),fmt(count+fleche.count),fmt(km+fleche.km)];
  }
  const total = {distances:hrClasses.map(()=>0),count:0,km:0};
  const rows = years.map(year=>{
    const f = flecheByYear.get(year.year) || {count:0,km:0};
    year.distances.forEach((v,i)=>total.distances[i]+=v);
    total.count+=f.count;
    total.km+=f.km;
    return row(link(year.source,String(year.year)),year.distances,f);
  });
  rows.push(row('<b>'+t('Ukupno','Total')+'</b>',total.distances,total));
  return '<details class="panel hr-history"><summary><b>'+t('Godišnji pregled BRM-a i domaćeg Flèchea 2009.–2025.','Annual BRM and domestic Flèche totals 2009–2025')+'</b></summary><p class="muted">'+
    t('Stupci po udaljenosti prikazuju ACP-ove rezultate BRM-a. Stupac Flèche prikazuje poimenično evidentirane završetke u Hrvatskoj. Ukupni broj i kilometri uključuju po jedan završetak za svakog člana ekipe s potvrđenim rezultatom.',
    'Distance columns show ACP BRM results. The Flèche column shows recorded individual finishes in Croatia. The totals include one finish per confirmed team rider and the corresponding distance.')+'</p>'+
    hrTable([t('Godina','Year'),...hrClasses.map(k=>k+' km'),'Flèche',t('Ukupno završetaka','Total finishes'),'km'],rows)+'</details>';
}
function hrSearchText(s) { return norm(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim(); }
let hrCertificateQuery = '';
let hrCertificateCache;

function hrNumberedRides() {
  if (hrCertificateCache && hrCertificateCache.feed === hrStats.feed) return hrCertificateCache.rows;
  const rows = [];
  for (const rider of personalPublishedDirectory().riders.values()) {
    for (const ride of rider.rides) {
      if ((ride.hom || ride.acpHom) && !ride.nonAcpSource) rows.push({...ride, name:rider.name});
    }
  }
  for (const regional of REGIONAL_FINISHES) {
    // Match the rider and finish: two riders can share a misprinted number on the source sheet.
    const index = rows.findIndex(r => r.name === regional.name && r.date === regional.date &&
      r.country === regional.country && r.kind === regional.kind && r.km === regional.km &&
      (r.resultSource === regional.resultSource || r.title === regional.title));
    if (index < 0) rows.push(regional);
    else rows[index] = {...rows[index], ...regional};
  }
  hrCertificateCache = {feed:hrStats.feed, rows};
  return rows;
}

function hrCertificateKey(value) {
  return String(value ?? '').trim().toUpperCase().replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ' ');
}

function hrCertificateResults(query) {
  const key = hrCertificateKey(query);
  if (!key) return [];
  return hrNumberedRides().filter(r => hrCertificateKey(r.hom) === key || hrCertificateKey(r.acpHom) === key)
    .sort((a,b) => Number(b.year)-Number(a.year) || String(b.date||'').localeCompare(String(a.date||'')) || a.name.localeCompare(b.name,'hr'));
}

function hrCertificateSummary(count, selected, owners) {
  if (!selected) return t('Pronađeni zapisi','Matching records')+' · '+fmt(count);
  const own=owners.has(selected);
  if (owners.size>1) {
    return own
      ? t('Broj je evidentiran uz više vozača. Tvoje ime je među njima.','This number is recorded for several riders, including you.')
      : t('Broj je evidentiran uz više vozača. Tvoje ime nije među njima.','This number is recorded for several riders. Your name is not among them.');
  }
  return own
    ? t('Broj je evidentiran na tvoje ime.','This number is recorded under your name.')
    : t('Broj je evidentiran na drugo ime.','This number is recorded under another name.');
}

function hrCertificateList() {
  if (!hrCertificateQuery.trim()) return '';
  const matches = hrCertificateResults(hrCertificateQuery);
  if (!matches.length) {
    const message = hrStats.loading ? t('Učitavanje rezultata…','Loading results…') :
      t('U evidenciji kalendara nema zapisa s tim brojem ili oznakom. Provjeri unos i pokušaj ponovno.',
        'The calendar has no record with that number or code. Check your entry and try again.');
    return '<p role="status">'+message+'</p>';
  }
  const selected=hrRiderName(state.prefs.statisticsRider || '').toLocaleLowerCase('hr');
  const riderKeys=matches.map(ride=>hrRiderName(ride.name).toLocaleLowerCase('hr'));
  const owners=new Set(riderKeys);
  const headers=[t('Datum ili godina','Date or year'),t('Država','Country'),t('Brevet','Brevet'),
    'km',t('Status','Status'),t('Izvor','Source')];
  const rows=matches.map((ride,index)=>{
    const ownRide=selected && owners.size>1 && riderKeys[index]===selected;
    const title=esc(ride.title)+(ownRide?' · <strong>'+t('Tvoja vožnja','Your ride')+'</strong>':'');
    return [esc(ride.date?fullDate(ride.date):String(ride.year)),esc(rcRideCountry(ride)),title,
      ride.km==null?'—':fmt(ride.km),hrHomLink(ride),rcRideSourceCell(ride)];
  });
  return '<p role="status"><strong>'+hrCertificateSummary(matches.length,selected,owners)+'</strong></p>'+
    hrTable(headers,rows,{mobileLabels:true,layout:'certificate-cards'});
}

function hrCertificatePanel() {
  const selected=hrRiderName(state.prefs.statisticsRider || '');
  return '<div class="panel"><h2>'+t('Provjeri homologaciju','Check a homologation')+'</h2>'+
    '<p>'+t('Upiši cijeli broj ili oznaku s brevet kartona ili završne liste.','Enter the full number or code from your brevet card or results sheet.')+' '+
    (selected?t('Odabrano ime za usporedbu','Selected name for comparison')+' · <strong>'+esc(selected)+'</strong>':
      t('Za usporedbu sa svojim imenom odaberi vozača u „Mojim rezultatima”.','To compare the result with your name, select a rider in My results.'))+'</p>'+
    '<p>'+t('Broj homologacije koristi se pri popunjavanju obrazaca za priznanja Super Randonneur (SR), RC12, Randonneur 5000 i Randonneur 10000.',
      'The homologation number is used to complete applications for Super Randonneur (SR), RC12, Randonneur 5000 and Randonneur 10000.')+'</p>'+
    '<label class="field hr-certificate-field">'+t('Broj ili oznaka homologacije','Homologation number or code')+
    '<input type="search" id="hr-certificate" spellcheck="false" value="'+esc(hrCertificateQuery)+'"></label>'+
    '<div id="hr-certificates">'+hrCertificateList()+'</div></div>';
}

function hrRecords(events) {
  const q=hrSearchText(hrRiderName(hrStats.query));
  const entries=events.filter(e=>!hrStats.year || e.date.startsWith(hrStats.year)).map(e=>{
    const info=hrSearchText([e.title,e.place,e.date,fullDate(e.date),e.kind,e.km].join(' '));
    const riders=(!q || info.includes(q))?e.riders:e.riders.filter(r=>hrSearchText(r.name).includes(q) || (r.hom && hrCertificateKey(r.hom)===hrCertificateKey(hrStats.query)) || (r.acpHom && hrCertificateKey(r.acpHom)===hrCertificateKey(hrStats.query)));
    return {...e,visible:riders};
  }).filter(e=>e.visible.length);
  const sum=entries.reduce((a,e)=>a+e.visible.length,0);
  const numbered=entries.reduce((total,e)=>total+e.visible.filter(r=>r.hom).length,0);
  const km=entries.reduce((a,e)=>a+e.visible.reduce((n,r)=>n+r.km,0),0);
  const data=entries.map(e=>{
    const open=e.key===hrStats.event || !!q;
    const includeTeam=e.kind==='fleche' && e.visible.some(r=>r.team);
    const count=e.visible.length===e.riders.length ? fmt(e.visible.length) : fmt(e.visible.length)+t(' od ',' of ')+fmt(e.riders.length);
    const row=e.visible.map(r=>[esc(r.name),...(includeTeam?[esc(r.team||'—')]:[]),fmt(r.km),esc(r.time||'—'),hrHomLink(r)]);
    return '<details class="hr-event" data-hr-event="'+esc(e.key)+'" '+(open?'open':'')+'><summary><b>'+esc(e.title)+'</b> <span>'+
      esc(fullDate(e.date))+' · '+t('Završeci','Finishes')+' ('+count+')'+'</span></summary>'+
      '<p>'+link(e.url,t('Službeni rezultati','Official results'))+(e.pending?' · '+t('U tijeku je provjera izmjene.','Update awaiting verification.'):'')+'</p>'+
      (e.resultSheetDate?'<p>'+t('Datum na završnoj listi','Date on the results sheet')+' · '+esc(fullDate(e.resultSheetDate))+' · '+link(e.dateSource,t('Datum održavanja','Event date'))+'</p>':'')+
      hrTable([t('Vozač','Rider'),...(includeTeam?[t('Ekipa','Team')]:[]),'km',t('Vrijeme','Time'),t('Homologacija','Homologation')],row,{numbered:true})+'</details>';
  }).join('');
  return '<p class="muted" role="status">'+t('Prikazani breveti','Brevet entries shown')+' · '+fmt(entries.length)+' &nbsp; | &nbsp; '+
    t('Završeci','Finishes')+' · '+fmt(sum)+' &nbsp; | &nbsp; '+
    t('Završeci s brojem homologacije','Finishes with a homologation number')+' · '+fmt(numbered)+' &nbsp; | &nbsp; '+fmt(km)+' km</p>'+
    (data||'<p>'+t('Nema rezultata za ovaj odabir.','No results for this selection.')+'</p>');
}
function auditPanel() {
  const audit=hrStats.feed?.audit;
  if (!audit || !Array.isArray(audit.events)) return '';
  const statuses={waiting:t('Čeka se lista','Awaiting results'),review:t('U provjeri','Under review'),mail_pending:t('U provjeri','Under review'),complete:t('Usklađeno','Reconciled'),scheduled:t('Zakazano','Scheduled')};
  const rows=audit.events.filter(e=>e.last).sort((a,b)=>b.date.localeCompare(a.date)).map(e=>[
    esc(fullDate(e.date)),esc(e.place)+' · '+esc(e.country),esc(String(e.km)),esc(statuses[e.status]||'—'),esc(fullDate(e.last)),e.next?esc(fullDate(e.next)):'—']);
  const headers=[t('Datum breveta','Event date'),t('Start','Start'),'km',t('Stanje','Status'),t('Provjereno','Checked'),t('Sljedeća provjera','Next check')];
  return '<details class="panel hr-audit"><summary>'+t('Provjera homologacija po brevetu','Homologation checks by event')+'</summary>'+
    (rows.length?hrTable(headers,rows,{mobileLabels:true}):'<p>'+t('Još nema provjerenih breveta.','No brevets have been checked yet.')+'</p>')+'</details>';
}
function hrPage() {
  const events=hrPublicEvents(), feed=hrStats.feed, years=[...new Set(events.map(e=>e.date.slice(0,4)))].sort().reverse();
  if(hrStats.year===null && feed && years.length)hrStats.year=years[0];
  const pending=(feed?.posts||[]).filter(p=>!p.events.length && (!hrStats.year || !p.date || p.date.startsWith(hrStats.year)));
  const source=hrStats.source==='seed'?t('Ugrađena evidencija hrvatskih breveta.','Bundled Croatian brevet results.'):
    hrStats.source==='cached'?t('Spremljena kopija objavljenih rezultata.','Saved copy of published results.'):'';
  const stamp=feed?.checkedAt && Number.isFinite(Date.parse(feed.checkedAt))?formatSync(feed.checkedAt):'';
  const other=$('other');
  const yearSelect='<label>'+t('Godina','Year')+'<select id="hr-year"><option value="">'+t('Sve godine','All years')+'</option>'+
    years.map(y=>'<option '+(hrStats.year===y?'selected':'')+'>'+y+'</option>').join('')+'</select></label>';
  const viewButtons=[['events',t('Po brevetima','By brevet'),'calendar'],['riders',t('Poredak vozača','Rider standings'),'user']];
  const views='<div class="hr-views" role="group" aria-label="'+t('Prikaz hrvatskih rezultata','Croatian results view')+'">'+
    viewButtons.map(([key,label,icon])=>'<button type="button" class="ui-action" data-hr-view="'+key+'" aria-pressed="'+
      (hrStats.view===key)+'">'+actionLabel(icon,label)+'</button>').join('')+'</div>';
  const scopeNote='<aside class="hr-scope-note"><strong>'+t('Napomena','Note')+'</strong> '+
    t('Pregled je u testnoj fazi. Zbroj uključuje evidentirane završetke u Hrvatskoj, među njima Flèche i homologirane permanente.',
      'This view is in testing. Totals include recorded finishes in Croatia, including Flèche and homologated permanents.')+'</aside>';
  const heading='<h2>'+t('Hrvatski breveti','Croatian brevets')+'</h2>'+views+scopeNote;
  if (hrStats.view==='riders') {
    other.innerHTML=heading+hrRankPanel(events,yearSelect);
    return;
  }
  other.innerHTML=heading+auditPanel()+hrHistory()+
    '<div class="panel"><h3>'+t('Objavljeni rezultati po vozačima','Published rider results')+'</h3>'+
    (source||stamp?'<p class="muted hr-results-check">'+[source,stamp && t('Posljednja provjera','Last checked')+' · '+stamp].filter(Boolean).map(esc).join(' ')+'</p>':'')+
    '<div class="hr-filters hr-results-filters">'+yearSelect+
    '<label>'+t('Brevet, vozač ili homologacija','Brevet, rider or homologation')+'<input type="search" id="hr-query" value="'+esc(hrStats.query)+'"></label>'+
    '<button type="button" id="hr-refresh" '+(hrStats.loading?'disabled':'')+'>'+t(hrStats.loading?'Učitavanje…':'Osvježi rezultate',hrStats.loading?'Loading…':'Refresh results')+'</button></div>'+
    '<div id="hr-entries">'+(feed?hrRecords(events):'<p role="status">'+t(hrStats.loading?'Učitavanje rezultata…':'Rezultati trenutačno nisu dostupni.',hrStats.loading?'Loading results…':'Results are unavailable.')+'</p>')+'</div></div>'+
    (pending.length?'<details class="panel"><summary>'+t('Objave koje čekaju obradu','Publications awaiting import')+' ('+pending.length+')</summary>'+
    pending.map(p=>'<p>'+link(p.url,p.title)+'</p>').join('')+'</details>':'');
}
function renderPublicStatistics() {
  if(hrStats.scope!=='croultra' && !archivesAvailable())return;
  const target=$('other');
  const searchInput=document.activeElement;
  const focusId=['hr-query','hr-rank-search','rider-search','personal-rider-search','stats-country','stats-hr-view']
    .includes(searchInput?.id)?searchInput.id:'';
  const caret=Number.isInteger(searchInput?.selectionStart)?[searchInput.selectionStart,searchInput.selectionEnd]:null;
  const historyOpen=!!target.querySelector('.hr-history[open]');
  if (hrStats.scope==='personal') renderPersonalStatistics();
  else if(hrStats.scope==='combined')riderPage();
  else if(hrStats.scope==='regija') regionPage();
  else if(hrStats.scope==='croultra') renderCroUltra();
  else if(Object.hasOwn(regionalScopes,hrStats.scope))bihPage();
  else if(hrStats.scope==='abroad')rcAbroadPage();
  else hrPage();
  target.insertAdjacentHTML('afterbegin',hrSwitcher());
  const publishedPersonal = hrStats.scope === 'personal' && personalSource() === 'published';
  if (hrStats.scope !== 'personal' || publishedPersonal) {
    target.insertAdjacentHTML('beforeend', resultContactPanel(publishedPersonal ? hrRiderName(state.prefs.statisticsRider || '') : hrStats.scope === 'combined' ? riderChoices().find(r=>r.key===riderView.key)?.name : ''));
  }
  if ((['combined','regija'].includes(hrStats.scope) || Object.hasOwn(regionalScopes,hrStats.scope)) || publishedPersonal) void hrLoad();
  if(hrStats.scope==='hr') {
    const history=target.querySelector('.hr-history');if(history)history.open=historyOpen;
    void hrLoad();
  }
  if(focusId && $(focusId)){
    $(focusId).focus({preventScroll:true});
    if(caret) $(focusId).setSelectionRange(...caret);
  }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if (b?.dataset.riderCategory!==undefined) {
    const code=b.dataset.riderCategory;
    if (!['','M','Z'].includes(code)) return;
    hrCategory=code;
    riderView.key=''; riderView.search=''; riderView.limits={km:10,count:10};
    hrResetBoards();
    renderStatistics();
    document.querySelector('[data-rider-category="'+code+'"]')?.focus({preventScroll:true});
  }
  if(b?.dataset.hrScope){
    const key=b.dataset.hrScope;
    hrStats.scope=key==='countries'?lastCountryScope:key;
    renderStatistics();
    document.querySelector('[data-hr-scope="'+key+'"]')?.focus({preventScroll:true});
  }
  if(b?.dataset.hrView){
    hrStats.view=b.dataset.hrView;
    if(hrStats.view==='riders' && !hrStats.year) hrStats.year=hrPublicEvents()[0]?.date.slice(0,4)||'';
    hrRedraw();
    document.querySelector('[data-hr-view="'+hrStats.view+'"]')?.focus({preventScroll:true});
  }
  if(b?.dataset.hrRider){
    const board=hrRank.boards[b.dataset.hrBoard];
    board.rider=board.rider===b.dataset.hrRider?'':b.dataset.hrRider;
    $('hr-rank-results').innerHTML=hrRankRows(hrPublicEvents());
    document.querySelector('[data-hr-board="'+b.dataset.hrBoard+'"][data-hr-rider="'+CSS.escape(b.dataset.hrRider)+'"]')?.focus({preventScroll:true});
  }
  if(b?.dataset.hrMore){
    hrRank.boards[b.dataset.hrBoard].limit=Number(b.dataset.hrMore)+20;
    $('hr-rank-results').innerHTML=hrRankRows(hrPublicEvents());
  }
  if(b?.id==='hr-refresh'){void hrLoad(true);hrRedraw();}
});
document.addEventListener('change',ev=>{
  if(ev.target.id==='stats-country' || ev.target.id==='stats-hr-view'){
    const id=ev.target.id;
    hrStats.scope=ev.target.value;
    renderStatistics();
    $(id)?.focus({preventScroll:true});
    return;
  }
  if(ev.target.id==='hr-rank-distance'){
    hrRank.distance=ev.target.value;hrResetBoards();
    $('hr-rank-results').innerHTML=hrRankRows(hrPublicEvents());
  }
  if(ev.target.id==='hr-year'){hrStats.year=ev.target.value;hrStats.event='';hrResetBoards();hrRedraw();}
});
document.addEventListener('input',ev=>{
  if(ev.target.id==='hr-rank-search'){
    hrRank.search=ev.target.value;hrResetBoards();
    $('hr-rank-results').innerHTML=hrRankRows(hrPublicEvents());
  }
  if(ev.target.id==='hr-certificate'){
    hrCertificateQuery=ev.target.value;
    $('hr-certificates').innerHTML=hrCertificateList();
  }
  if(ev.target.id==='hr-query'){hrStats.query=ev.target.value;$('hr-entries').innerHTML=hrRecords(hrPublicEvents());}
});
document.addEventListener('toggle',ev=>{
  if(ev.target.dataset?.hrEvent && ev.target.open && !hrStats.query)hrStats.event=ev.target.dataset.hrEvent;
  if(ev.target.dataset?.hrEvent===hrStats.event && !ev.target.open)hrStats.event='';
},true);


document.addEventListener('DOMContentLoaded',()=>{
  if (sharedEventId()) return;
  const params=new URLSearchParams(location.search);
  const year=params.get('godina');
  const scope=params.get('statistika');
  if (params.get('rezultati')==='homologacija' || scope==='homologacija') {
    resultsView='certificate';
    tab='results';render();return;
  }
  if (scope==='croultra') {
    hrStats.scope=scope;
    if (croUltraResults.some(r=>String(r.year)===year)) croUltraView.year=year;
    tab='statistics';render();return;
  }
  if (scope==='regija') {
    hrStats.scope=scope;
    regionView.year=/^\d{4}$/.test(year)?year:'';
    regionView.query=params.get('pojam')||'';
    tab='statistics';render();return;
  }
  if (Object.hasOwn(regionalScopes,scope)) {
    hrStats.scope=scope;
    if (year==='sve' || /^\d{4}$/.test(year)) regionalView().year=year==='sve'?'':year;
    regionalView().search=params.get('pojam')||'';
    tab='statistics';render();return;
  }
  if (params.get('statistika')==='osobna') {
    hrStats.scope='personal';
    if(params.get('odabir')==='vozac'){personalView.source='published';personalView.editing=true;}
    if (year==='sve' || /^\d{4}$/.test(year)) personalView.year=year==='sve'?'':year;
    tab='statistics';
    render();
    return;
  }
  if (params.get('statistika')==='inozemstvo') {
    hrStats.scope='abroad';
    rcForeign.year=/^\d{4}$/.test(year)?year:'';
    const country=(params.get('drzava')||'').toUpperCase();
    rcForeign.country=Object.hasOwn(rcCountryNames,country)?country:'';
    const kind=params.get('vrsta');
    rcForeign.kind=['sve','brevets','brm','lrm','pbp','fleche','perm','ultra'].includes(kind)?kind:'sve';
    rcForeign.membership='all';
    rcForeign.rider=params.get('pojam')||'';
    tab='statistics';
    render();
    return;
  }
  const allRiders = params.get('statistika') === 'vozac' && (year === 'sve' || year === null);
  if (!allRiders && !/^\d{4}$/.test(year)) return;
  if (params.get('statistika')==='vozac') {
    hrStats.scope='combined';
    riderView.year=allRiders?'':year;
    riderView.search=''; riderView.limits={km:10,count:10};
    const category=(params.get('kategorija')||'').toUpperCase();
    hrCategory=['M','Z','Ž'].includes(category)?(category==='M'?'M':'Z'):'';
    riderView.key=hrRiderName(params.get('vozac')||'').toLocaleLowerCase('hr');
    tab='statistics';
    render();
    return;
  }
  if(params.get('statistika')!=='hr') return;
  hrStats.scope='hr';
  hrStats.view='events';
  hrStats.year=year;
  tab='statistics';
  render();
});
