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
  return {schema:1,checkedAt,audit,posts:[...byUrl.values()]};
}
function hrRedraw() {
  if (tab==='awards') {
    const active=document.activeElement, inputId=active?.id;
    const search=['series-search','personal-rider-search'].includes(inputId);
    const caret=search?[active.selectionStart,active.selectionEnd]:null;
    const expanded=new Set([...document.querySelectorAll('[data-series-rider][open]')].map(el=>el.dataset.seriesRider));
    renderAwardsSection();
    for (const el of document.querySelectorAll('[data-series-rider]')) el.open=expanded.has(el.dataset.seriesRider);
    if (search && $(inputId)) {
      $(inputId).focus({preventScroll:true}); $(inputId).setSelectionRange(...caret);
    }
  }
  if (tab==='statistics' && (['hr','combined','certificates'].includes(hrStats.scope) || (hrStats.scope==='personal' && personalSource()==='published'))) renderStatistics();
}
async function hrLoad(force=false) {
  if (hrStats.loading || (!force && Date.now()-hrStats.tried<300000)) return;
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
function hrSwitcher() {
  return '<div class="hr-switch" role="group" aria-label="'+esc(t('Pregled statistike','Statistics view'))+'">'+
    [['personal',t('Osobna statistika','Personal statistics')],['hr',t('Hrvatski breveti','Croatian brevets')],['abroad',t('RC u inozemstvu','RC abroad')],['combined',t('Pregled po vozaču · M/Ž','Rider overview · M/W')],['certificates',t('Broj homologacije','Homologation number')]].map(([key,label])=>
      '<button type="button" data-hr-scope="'+key+'" aria-pressed="'+(hrStats.scope===key)+'">'+esc(label)+'</button>').join('')+'</div>';
}
// Verified historical team sheets also supply team and ACP references absent from the live feed.
const hrFlecheSheets = new Map(RC_ARCHIVE.flatMap(post=>post.events
  .filter(event=>event.kind==='fleche')
  .map(event=>[event.date,{
    acpSource:event.acpSource,
    riders:new Map(event.riders.map(rider=>[rider.hom,rider]))
  }])));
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
function hrHomLink(row) {
  if (row.nonAcpSource) return link(row.nonAcpSource,t('Bez homologacije ACP-a','No ACP homologation'));
  if (!row.hom && row.archiveRef) return link(row.resultSource,t('Arh. oznaka ','Archive ID ')+row.archiveRef);
  const hom=row.homSource && row.hom ? link(row.homSource,row.hom) : esc(row.hom || '');
  if (row.kind!=='pbp' || !row.pbpPlate) return hom || '—';
  const label=t('Startni br. ','Bib ')+row.pbpPlate;
  const plate=row.pbpPlateSource ? link(row.pbpPlateSource,label) : esc(label);
  return hom ? hom+' · '+plate : plate;
}
function hrPublicEvents() {
  const seen=new Set(), finishesByDay=new Set(), events=[];
  const posts=[...(hrStats.feed?.posts||[])].sort((a,b)=>(b.verifiedAt||'').localeCompare(a.verifiedAt||'') || a.url.localeCompare(b.url));
  for (const p of [...posts,...RC_ARCHIVE]) for (const e of p.events) {
    const sheet=e.kind==='fleche' && hrFlecheSheets.get(e.date);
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
  return events.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));
}
function hrTable(cols, rows, {mobileLabels = false} = {}) {
  const headers = cols.map(label => '<th scope="col">'+esc(label)+'</th>').join('');
  const labels = cols.map(label => mobileLabels
    ? '<span class="hr-cell-label" aria-hidden="true">'+esc(label)+'</span>'
    : '');
  const body = rows.map(row => '<tr>'+row.map((cell, index) =>
    '<td>'+(labels[index] || '')+cell+'</td>').join('')+'</tr>').join('');
  return '<div class="hr-table"><table><thead><tr>'+headers+'</tr></thead><tbody>'+body+'</tbody></table></div>';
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
function hrYearbooks() {
  const summaries = {
    2013: 'sretna-nova-2014-godina/',
    2014: 'sretan-bozic-i-sretna-nova-2015-godina/',
    2016: 'jos-jedna-rekordna-sezona/',
    2018: 'sretan-bozic-i-nova-2019-godina/',
    2019: 'sretan-bozic-i-nova-2020-godina/'
  };
  const years=Array.from({length:17},(_,index)=>2025-index);
  const selected=Number(hrStats.year);
  const shown=years.includes(selected)?[selected]:years;
  const source=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener">'+label+'</a>';
  const rows=shown.map(year=>{
    const base='arhiva-rc/'+year+'-';
    const memberLabel=t('Kilometri i vožnje članova','Members’ kilometres and rides');
    const member=summaries[year]
      ? source('https://randonneurscroatie.hr/'+summaries[year],t('Sažetak sezone RC-a','RC season summary'))+
        '<br><small>'+t('Traži se poimenična tablica','Individual rider list still missing')+'</small>'
      : year<=2012 ? source(base+'homologirani-kilometri.html',memberLabel)
      : source(base+'homologirani-kilometri.pdf',memberLabel+' (PDF)');
    let statistics='—';
    if (year===2016) {
      statistics=source(base+'statistika-listopad.pdf',t('Statistika na dan 20. 10. 2016.','Statistics as of 20 Oct 2016')+' (PDF)');
    } else if (year===2015 || year===2017 || year>=2020) {
      const label=year===2015 ? t('Statistika na dan 12. 10. 2015.','Statistics as of 12 Oct 2015') :
        t('Titule, rekordi i statistika','Awards, records and statistics');
      statistics=source(base+'statistika.pdf',label+' (PDF)');
    }
    return [String(year),member,statistics];
  });
  return '<details class="panel hr-yearbooks"><summary><b>'+t('Godišnjaci Randonneurs Croatie','Randonneurs Croatie yearbooks')+
    ' · '+(shown.length===1?String(selected):'2009.–2025.')+'</b></summary><p class="muted">'+
    t('Godišnjaci obuhvaćaju i vožnje članova RC-a u inozemstvu. Za broj homologacije pojedine vožnje otvori rezultate breveta.',
      'The yearbooks include RC members’ rides abroad. Open the brevet results for individual homologation numbers.')+'</p>'+
    hrTable([t('Godina','Year'),t('Godišnji pregled po vozačima','Annual rider records'),t('Klupska statistika','Club statistics')],rows)+'</details>';
}
function hrSearchText(s) { return norm(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim(); }
let hrCertificateQuery = '';
let hrCertificateCache;

function hrNumberedRides() {
  if (hrCertificateCache && hrCertificateCache.feed === hrStats.feed) return hrCertificateCache.rows;
  const rows = [];
  for (const rider of riderSeason(hrPublicEvents(), RC_ABROAD, '').values()) {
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

function hrCertificateList() {
  if (!hrCertificateQuery.trim()) return '';
  const matches = hrCertificateResults(hrCertificateQuery);
  if (!matches.length) {
    const message = hrStats.loading ? t('Učitavanje rezultata…','Loading results…') :
      t('Nema podudaranja u učitanim rezultatima.','No match in the loaded results.');
    return '<p role="status">'+message+'</p>';
  }
  const headers = [t('Vozač','Rider'),t('Datum ili godina','Date or year'),t('Država','Country'),
    t('Brevet','Brevet'),'km',t('Broj u evidenciji','Recorded number'),t('Zasebna oznaka ACP-a','Separate ACP ID'),t('Izvor','Source')];
  const rows = matches.map(r => [esc(r.name),esc(r.date ? fullDate(r.date) : String(r.year)),esc(rcRideCountry(r)),
    esc(r.title),r.km == null ? '—' : fmt(r.km),esc(r.hom || '—'),esc(r.acpHom || '—'),
    [link(r.resultSource || r.url || r.source,t('Rezultat','Result')),r.homSource && link(r.homSource,
        r.publishedHom ? t('Ispravak broja s izvorne liste','Correction to the published number')+' ('+r.publishedHom+')' : t('Homologacija','Homologation')),
      r.acpHom && r.acpSource && link(r.acpSource,'ACP')].filter(Boolean).join(' · ') || '—']);
  return '<p role="status">'+t('Pronađeni zapisi','Matching records')+' · '+fmt(matches.length)+'</p>'+hrTable(headers,rows,{mobileLabels:true});
}

function hrCertificatePage() {
  $('other').innerHTML = '<div class="panel"><h2>'+t('Broj homologacije','Homologation number')+'</h2>'+
    '<p>'+t('Upiši cijeli broj ili oznaku. Pretraga obuhvaća sve godine, hrvatske brevete i evidentirane vožnje u inozemstvu.',
    'Enter a complete number or code to search all years, Croatian brevets and recorded foreign rides.')+'</p>'+
    '<div class="hr-filters"><label>'+t('Broj homologacije','Homologation number')+
    '<input type="search" id="hr-certificate" value="'+esc(hrCertificateQuery)+'"></label></div>'+
    '<div id="hr-certificates">'+hrCertificateList()+'</div></div>';
}

function hrRecords(events) {
  const q=hrSearchText(hrRiderName(hrStats.query));
  const entries=events.filter(e=>!hrStats.year || e.date.startsWith(hrStats.year)).map(e=>{
    const info=hrSearchText([e.title,e.place,e.date,fullDate(e.date),e.kind,e.km].join(' '));
    const riders=(!q || info.includes(q))?e.riders:e.riders.filter(r=>hrSearchText(r.name+' '+r.hom).includes(q));
    return {...e,visible:riders};
  }).filter(e=>e.visible.length);
  const sum=entries.reduce((a,e)=>a+e.visible.length,0);
  const numbered=entries.reduce((total,e)=>total+e.visible.filter(r=>r.hom).length,0);
  const km=entries.reduce((a,e)=>a+e.visible.reduce((n,r)=>n+r.km,0),0);
  const data=entries.map(e=>{
    const open=e.key===hrStats.event || !!q;
    const includeTeam=e.kind==='fleche' && e.visible.some(r=>r.team);
    const row=e.visible.map(r=>[esc(r.name),...(includeTeam?[esc(r.team||'—')]:[]),fmt(r.km),esc(r.time||'—'),hrHomLink(r)+(r.acpHom && e.acpSource?' · '+link(e.acpSource,'ACP '+r.acpHom):'')]);
    return '<details class="hr-event" data-hr-event="'+esc(e.key)+'" '+(open?'open':'')+'><summary><b>'+esc(e.title)+'</b> <span>'+
      esc(fullDate(e.date))+' · '+t('Završeci','Finishes')+' ('+fmt(e.visible.length)+')'+'</span></summary>'+
      '<p>'+link(e.url,t('Službeni rezultati','Official results'))+(e.pending?' · '+t('U tijeku je provjera izmjene.','Update awaiting verification.'):'')+'</p>'+
      hrTable([t('Vozač','Rider'),...(includeTeam?[t('Ekipa','Team')]:[]),'km',t('Vrijeme','Time'),t('Homologacija','Homologation')],row)+'</details>';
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
  const stamp=feed?.checkedAt && Number.isFinite(Date.parse(feed.checkedAt))?new Date(feed.checkedAt).toLocaleString(t('hr-HR','en-GB'),{timeZone:'Europe/Zagreb'}):'';
  const other=$('other');
  const yearSelect='<label>'+t('Godina','Year')+'<select id="hr-year"><option value="">'+t('Sve godine','All years')+'</option>'+
    years.map(y=>'<option '+(hrStats.year===y?'selected':'')+'>'+y+'</option>').join('')+'</select></label>';
  const viewButtons=[['events',t('Po brevetima','By brevet')],['riders',t('Poredak vozača','Rider standings')]];
  const views='<div class="hr-views" role="group" aria-label="'+t('Prikaz hrvatskih rezultata','Croatian results view')+'">'+
    viewButtons.map(([key,label])=>'<button type="button" data-hr-view="'+key+'" aria-pressed="'+(hrStats.view===key)+'">'+label+'</button>').join('')+'</div>';
  const scopeNote='<aside class="hr-scope-note"><strong>'+t('Napomena','Note')+'</strong> '+
    t('Pregled je u testnoj fazi. Zbroj uključuje evidentirane završetke u Hrvatskoj, među njima Flèche i homologirane permanente.',
      'This view is in testing. Totals include recorded finishes in Croatia, including Flèche and homologated permanents.')+'</aside>';
  const flecheStatus=!hrStats.year || hrStats.year==='2026'
    ? '<p class="muted">'+t('Flèche Croatie 2026. nije održan.','Flèche Croatie was not held in 2026.')+'</p>' : '';
  const heading='<h2>'+t('Hrvatski breveti','Croatian brevets')+'</h2>'+views+scopeNote+flecheStatus;
  if (hrStats.view==='riders') {
    other.innerHTML=heading+hrRankPanel(events,yearSelect);
    return;
  }
  other.innerHTML=heading+auditPanel()+hrHistory()+hrYearbooks()+
    '<div class="panel"><h3>'+t('Objavljeni rezultati po vozačima','Published rider results')+'</h3>'+
    '<p class="muted">'+esc(source)+(stamp?' '+t('Zadnja provjera objava','Publication list checked')+' · '+esc(stamp)+' (Zagreb).':'')+
    ' '+t('Zbroj obuhvaća dosad učitane rezultate. U starijoj arhivi crtica u stupcu homologacije znači da izvor potvrđuje završetak, ali ne navodi broj.','Totals cover the results loaded so far. A dash in the homologation column means the source confirms the finish without giving a number.')+'</p>'+
    '<div class="hr-filters">'+yearSelect+
    '<label>'+t('Brevet, vozač ili homologacija','Brevet, rider or homologation')+'<input type="search" id="hr-query" value="'+esc(hrStats.query)+'"></label>'+
    '<button type="button" id="hr-refresh" '+(hrStats.loading?'disabled':'')+'>'+t(hrStats.loading?'Učitavanje…':'Osvježi rezultate',hrStats.loading?'Loading…':'Refresh results')+'</button></div>'+
    '<div id="hr-entries">'+(feed?hrRecords(events):'<p role="status">'+t(hrStats.loading?'Učitavanje rezultata…':'Rezultati trenutačno nisu dostupni.',hrStats.loading?'Loading results…':'Results are unavailable.')+'</p>')+'</div></div>'+
    (pending.length?'<details class="panel"><summary>'+t('Objave koje čekaju obradu','Publications awaiting import')+' ('+pending.length+')</summary>'+
    pending.map(p=>'<p>'+link(p.url,p.title)+'</p>').join('')+'</details>':'');
}
function renderPublicStatistics() {
  const target=$('other');
  const searchInput=document.activeElement;
  const searchId=['hr-query','hr-certificate','hr-rank-search','rider-search','personal-rider-search'].includes(searchInput?.id)?searchInput.id:'';
  const caret=searchId?[searchInput.selectionStart,searchInput.selectionEnd]:null;
  const historyOpen=!!target.querySelector('.hr-history[open]');
  const yearbooksOpen=!!target.querySelector('.hr-yearbooks[open]');
  if (hrStats.scope==='personal') renderPersonalStatistics();
  else if(hrStats.scope==='combined')riderPage();
  else if(hrStats.scope==='abroad')rcAbroadPage();
  else if(hrStats.scope==='certificates') hrCertificatePage();
  else hrPage();
  target.insertAdjacentHTML('afterbegin',hrSwitcher());
  const publishedPersonal = hrStats.scope === 'personal' && personalSource() === 'published';
  if (hrStats.scope !== 'personal' || publishedPersonal) {
    target.insertAdjacentHTML('beforeend', resultContactPanel());
  }
  if (['combined','certificates'].includes(hrStats.scope) || publishedPersonal) void hrLoad();
  if(hrStats.scope==='hr') {
    const history=target.querySelector('.hr-history');if(history)history.open=historyOpen;
    const yearbooks=target.querySelector('.hr-yearbooks');if(yearbooks)yearbooks.open=yearbooksOpen;
    void hrLoad();
  }
  if(searchId && $(searchId)){
    $(searchId).focus({preventScroll:true});
    $(searchId).setSelectionRange(...caret);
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
  if(b?.dataset.hrScope){hrStats.scope=b.dataset.hrScope;renderStatistics();}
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
  const params=new URLSearchParams(location.search);
  const year=params.get('godina');
  if (!sharedEventId && params.get('statistika')==='osobna') {
    hrStats.scope='personal';
    if (year==='sve' || /^\d{4}$/.test(year)) personalView.year=year==='sve'?'':year;
    tab='statistics';
    render();
    return;
  }
  if (!sharedEventId && params.get('statistika')==='inozemstvo') {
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
  if (sharedEventId || (!allRiders && !/^\d{4}$/.test(year))) return;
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
