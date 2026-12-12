/* Award series are calculated from the published rides on each device. */
const seriesState = {startMonth:'', search:'', progress:false};
const seriesDistances = [200, 300, 400, 600];
const seriesRules = 'https://randonneurscroatie.hr/titule/';
let visibleSeries = [];
let completedRC12Series = [];
let rc12OverviewSearch = '';
let awardsView = 'titles';
let pendingAwardAnchor = '';
let pendingRC12Form = false;

function renderAwardsSection() {
  if(awardsView!=='medals' && !archivesAvailable())return;
  const activeForm=$('other').querySelector('.regional-forms');
  // A calendar feed can finish loading while the rider is filling in the application.
  if(awardsView==='forms' && activeForm && activeForm.lang===state.prefs.lang &&
     activeForm.dataset.candidate===awardForms.candidate())return;
  const views=[['titles',t('Titule','Titles'),'trophy'],['records',t('Rekordi','Records'),'chart'],
    ['progress',t('Moj napredak','My progress'),'check'],['medals',t('Medalje','Medals'),'medal'],['forms',t('Obrasci','Forms'),'form']];
  const title=t('Priznanja i rekordi','Awards and records');
  const buttons=views.map(([key,label,icon])=>'<button type="button" class="ui-action" data-awards-view="'+key+'" aria-pressed="'+
    (awardsView===key)+'">'+actionLabel(icon,label)+'</button>').join('');
  if (awardsView==='forms') renderRegionalForms();
  else if (awardsView==='medals') medalGallery.render();
  else if (awardsView!=='progress') renderTitleRecords();
  else {
    $('other').innerHTML=seasonSourceControl();
    if (state.prefs.seasonSource!=='published' || seasonUsingPublic()) {
      renderAwardProgress();
      renderExtraAwards();
    }
  }
  $('other').insertAdjacentHTML('afterbegin','<h2>'+title+'</h2><div class="hr-switch" role="group" aria-label="'+
    title+'">'+buttons+'</div>');
  if (awardsView==='progress' && pendingAwardAnchor && $(pendingAwardAnchor)) {
    const id=pendingAwardAnchor;
    pendingAwardAnchor='';
    requestAnimationFrame(()=>$(id)?.scrollIntoView({block:'start'}));
  }
  if (awardResultsNeeded()) void hrLoad();
}

function awardResultsNeeded() {
  return (awardsView==='titles' && recordView.qualified) ||
    (awardsView==='records' && (recordView.country==='RS' || (recordView.country==='HR' && recordView.board==='fastest'))) ||
    (awardsView==='progress' && state.prefs.seasonSource==='published');
}

function seriesMonth(month, shift) {
  const [y,m] = month.split('-').map(Number);
  return new Date(Date.UTC(y,m-1+shift,1)).toISOString().slice(0,7);
}
function seriesLabel(month) {
  return new Date(month+'-15T12:00:00Z').toLocaleDateString(t('hr-HR','en-GB'),{year:'numeric',month:'long'});
}
function seriesSlots(kind, period) {
  return kind==='sr' ? seriesDistances : Array.from({length:12},(_,i)=>seriesMonth(period,i-11));
}

function rc12AwardEntries() {
  const occurrences = new Map();
  return rcPublishedTitles.rc12.map(([year, raw, publishedStart]) => {
    const name = hrRiderName(raw), base = year+'|'+name.toLocaleLowerCase('hr');
    const number = (occurrences.get(base) || 0) + 1;
    occurrences.set(base, number);
    const id = base+'|'+number;
    const recordedStart=publishedStart || rc12RecordedStarts[id];
    const localStart=state.prefs.rc12AwardStarts?.[id];
    const start=recordedStart || localStart || (year==='2024'?'2024-01':'');
    return {year, name, start, end:start ? seriesMonth(start,11) : '', local:!recordedStart && !!localStart};
  });
}
function rc12AwardHistory(name, entries = rc12AwardEntries()) {
  const rider = hrRiderName(name).toLocaleLowerCase('hr'), used = new Set(), unknown = [];
  for (const award of entries) {
    if (award.name.toLocaleLowerCase('hr') !== rider) continue;
    if (award.start) seriesSlots('rc12',award.end).forEach(month => used.add(month));
    else unknown.push(award.year);
  }
  return {used, unknown};
}
function rc12HistoryNotice(history) {
  if (!history.unknown.length) return '';
  const years = [...new Set(history.unknown)].join(', ');
  return t('Potrebna provjera · u prikazu Službeni dobitnici pošalji dopunu razdoblja priznanja za '+years+'.',
    'Review needed · use Official recipients to send the missing award period for '+years+'.');
}
function awardHomologationNumber(ride) {
  return [ride.hom,ride.acpHom].map(value=>String(value??'').trim()).find(value=>value && !/^[-–—]+$/.test(value)) || '';
}
const rc12StatusOrder=['brm','perm','number','pending','permanent','organised','ineligible','missing'];
function rc12Counts(status) {
  return status==='brm' || status==='perm';
}
function rc12StatusLabel(status) {
  return {
    brm:t('Računa se · BRM/LRM','Qualifying BRM/LRM'),
    perm:t('Računa se · permanent','Qualifying permanent'),
    number:t('Homologacija potvrđena · potreban broj','Homologated · number needed'),
    pending:t('Čeka potvrdu homologacije','Awaiting homologation'),
    permanent:t('Permanent čeka potvrdu RC-a','Permanent awaits RC confirmation'),
    organised:t('Permanent · evidentiran je organizirani BRM/LRM','Permanent · an organised BRM/LRM is listed'),
    ineligible:t('Vožnja izvan uvjeta RC12','Ride outside RC12 requirements'),
    used:t('Mjesec iskorišten za ranije priznanje','Month used for a previous award'),
    missing:t('Nedostaje završetak','No recorded finish')
  }[status];
}
function rc12RideStatus(ride, month, asOf=today) {
  if (!ride?.date || ride.date>asOf || !['brm','lrm','perm'].includes(ride.kind) ||
      !Number.isFinite(Number(ride.km)) || Number(ride.km)<200 ||
      [ride.time,ride.status].some(value=>/^(?:DNF|DNS|DQ|DSQ|OTL)$/i.test(String(value||'').trim()))) return 'missing';
  if (ride.nonAcpSource || ride.special) return 'ineligible';
  if (ride.kind==='perm') {
    if (rcCalendar(month).hr.length) return 'organised';
    if (!ride.rcConfirmed) return 'permanent';
  }
  if (!awardHomologationNumber(ride)) return ride.homologated?'number':'pending';
  return ride.kind==='perm'?'perm':'brm';
}
function rc12EvidenceOrder(a,b) {
  return rc12StatusOrder.indexOf(a.status)-rc12StatusOrder.indexOf(b.status) ||
    a.ride.date.localeCompare(b.ride.date) || (a.ride.title||'').localeCompare(b.ride.title||'','hr');
}
function rc12MonthlyFinishes(rides, asOf=today) {
  const months=new Map();
  for (const ride of rides) {
    const month=rc12RideMonth(ride.date,ride.kind,ride.originalDate,ride.rc12Month);
    if (month<'2024-01') continue;
    const status=rc12RideStatus(ride,month,asOf);
    if (status==='missing') continue;
    const old=months.get(month), entry={ride,status};
    if (!old || rc12EvidenceOrder(entry,old)<0) months.set(month,entry);
  }
  return months;
}
function rc12PublishedRiders(asOf) {
  return [...personalPublishedDirectory().riders.values()].map(({name,rides})=>
    ({name,months:rc12MonthlyFinishes(rides,asOf)})).filter(rider=>rider.months.size);
}

function rc12Series(rider, start, history) {
  const period=seriesMonth(start,11), slots=seriesSlots('rc12',period);
  const months=slots.map(m=>rider.months.get(m) || {status:'missing'});
  const count=months.filter((entry,i)=>rc12Counts(entry.status) && !history.used.has(slots[i])).length;
  return {name:rider.name,period,slots,months,count,kind:'rc12',history};
}

// Progress, application and the list of qualified riders share one allocation
// rule. The award year is the year of the last month, not the ACP season.
function completedRC12ByYear(rider,history) {
  const candidates=[...rider.months].filter(([,entry])=>rc12Counts(entry.status)).map(([start])=>({
    ...rc12Series(rider,start,history),
    review:history.unknown.some(year=>start<=year+'-12')
  })).filter(s=>s.count===12);
  // Allocate complete series with known history before possible overlaps.
  candidates.sort((a,b)=>Number(a.review)-Number(b.review)||a.period.localeCompare(b.period));
  const reserved=new Set(), byYear=new Map();
  for(const series of candidates){
    if(series.slots.some(m=>reserved.has(m))) continue;
    series.slots.forEach(m=>reserved.add(m));
    byYear.set(series.period.slice(0,4),series);
  }
  // Keep a finished period visible in a year even when it overlaps another possible claim.
  for(const series of candidates){
    const year=series.period.slice(0,4);
    if(!byYear.has(year)) byYear.set(year,{...series,alternative:true});
  }
  return byYear;
}

function rc12SuggestedPeriod(months,history,asOf=today) {
  const now=asOf.slice(0,7), year=now.slice(0,4);
  const completed=completedRC12ByYear({months},history).get(year);
  if(completed && completed.period<=now)return {start:completed.slots[0],kind:'complete'};

  // Where a number is withheld, suggest the period without awarding credit.
  // Never bridge a missing month or reuse a month of a recorded award.
  const possible=m=>!history.used.has(m) && (rc12Counts(months.get(m)?.status) || months.get(m)?.status==='number');
  const end=possible(now)?now:seriesMonth(now,-1);
  if(possible(end)){
    let start=end;
    while(start>'2024-01' && possible(seriesMonth(start,-1)))start=seriesMonth(start,-1);
    // Keep an unnumbered 12-month period ending this year available for review.
    while(seriesMonth(start,11)<year+'-01' && seriesMonth(start,11)<=end)start=seriesMonth(start,12);
    if(start<=end)return {start,kind:seriesMonth(start,11)<=end?'review':'active'};
  }
  let start=year+'-01';
  for(const used of history.used)if(used>=start && used<=now)start=seriesMonth(used,1);
  return {start,kind:start===year+'-01'?'year':'next'};
}

function rc12PeriodText(period,start) {
  const labels={
    complete:t('Dovršeni niz','Completed series'),active:t('Niz u tijeku','Current series'),
    review:t('Provjeri brojeve homologacija','Check homologation numbers'),
    year:t('Aktualna godina','Current year'),next:t('Sljedeći niz','Next series'),
    manual:t('Odabrano razdoblje','Selected period')
  };
  return labels[period.start===start?period.kind:'manual']+' · '+seriesLabel(start)+' – '+seriesLabel(seriesMonth(start,11));
}
function rc12PeriodForRider(name=''){
  const rides=name?(publishedPersonalRider(name)?.rides||[]):rc12LogRides();
  return rc12SuggestedPeriod(rc12MonthlyFinishes(rides),rc12AwardHistory(name));
}
function rc12ProgressContext(){
  return today.slice(0,7)+'|'+(seasonUsingPublic()?'published|'+state.prefs.statisticsRider:'log');
}

function findCompletedRC12(asOf) {
  const awards=rc12AwardEntries(), completed=[];
  for(const rider of rc12PublishedRiders(asOf)){
    const history=rc12AwardHistory(rider.name,awards);
    completed.push(...completedRC12ByYear(rider,history).values());
  }
  return completed.sort((a,b)=>b.period.localeCompare(a.period)||a.name.localeCompare(b.name,'hr'));
}

function seriesCandidates(events, kind, yr, start, asOf) {
  if(kind==='rc12'){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(start) || start<'2024-01' || start>asOf.slice(0,7)) return [];
    const awards=rc12AwardEntries();
    return rc12PublishedRiders(asOf)
      .map(rider=>rc12Series(rider,start,rc12AwardHistory(rider.name,awards)))
      .filter(series=>series.months.some(entry=>entry.ride))
      .sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'hr'));
  }
  const period=yr, slots=seriesSlots(kind,period);
  const riders=new Map();
  for(const e of events) {
    if(e.kind!=='brm'||e.date>asOf||!e.date.startsWith(yr)) continue;
    for(const r of e.riders) {
      const slot=r.km;
      if(!r.hom || !seriesDistances.includes(slot)) continue;
      const name=hrRiderName(r.name);
      const key=name.toLocaleLowerCase('hr');
      if(!riders.has(key)) riders.set(key,{name,slots:new Map(),alternatives:new Map()});
      const rider=riders.get(key), prior=rider.slots.get(slot);
      const row={event:e,result:r};
      if(!rider.alternatives.has(slot)) rider.alternatives.set(slot,new Map());
      const options=rider.alternatives.get(slot), hom=String(r.hom).trim();
      if(!options.has(hom)||e.date<options.get(hom).event.date) options.set(hom,row);
      if(!prior||e.date<prior.event.date) rider.slots.set(slot,row);
    }
  }
  const out=[];
  for(const rider of riders.values()) {
    const rides=slots.map(slot=>rider.slots.get(slot));
    const count=rides.filter(Boolean).length;
    out.push({name:rider.name,period,slots,rides,count,kind,history:null,alternatives:rider.alternatives});
  }
  return out.sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'hr'));
}
function seriesRideTable(series) {
  return hrTable([t('Dionica / mjesec','Distance / month'),t('Start','Start'),t('Brevet','Brevet'),'km',t('Homologacija','Homologation')],series.slots.map((slot,i)=>{
    if (series.kind==='rc12') {
      const {ride,status}=series.months[i];
      const used=series.history.used.has(slot);
      const monthCell=esc(seriesLabel(slot));
      const label=rc12StatusLabel(used?'used':status);
      return ride ? [monthCell,esc(fullDate(ride.date)),link(ride.resultSource || ride.url,ride.title) || esc(ride.title),
        fmt(ride.km),esc(label)] : [monthCell,'—',esc(label),'—','—'];
    }
    const row=series.rides[i], label=slot+' km';
    return row ? [label,esc(fullDate(row.event.date)),link(row.event.url,row.event.title),fmt(row.result.km),hrHomLink(row.result)] :
      [label,'—',t('Nedostaje homologacija','Missing homologation'),'—','—'];
  }));
}
function seriesYear() {
  return recordView.year || String(new Date().getFullYear());
}

function rc12OverviewPanel(year) {
  const clock=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zagreb'});
  completedRC12Series=findCompletedRC12(clock).filter(s=>!year || s.period.startsWith(year));
  return '<label>'+t('Vozač','Rider')+'<input type="search" id="rc12-overview-search" value="'+esc(rc12OverviewSearch)+'"></label>'+
    '<p class="muted">'+t(
      'Pregled navodi serije s vožnjom u svih 12 mjeseci prema dostupnim homologacijama. Ako se moguća razdoblja preklapaju, prikazana su kao alternative. Za dodjelu priznanja RC provjerava članstvo i zahtjev.',
      'This list shows 12-month series supported by the available homologations. Overlapping periods are shown as alternatives. RC checks membership and the application before awarding the title.')+
    ' '+link(seriesRules,t('Pravila RC-a','RC rules'))+'</p><div id="rc12-overview"></div>';
}

function renderRC12Overview() {
  const target=$('rc12-overview');
  if(!target) return;
  const query=hrSearchText(hrRiderName(rc12OverviewSearch));
  const rows=completedRC12Series.map((series,index)=>{
    if(!hrSearchText(series.name).includes(query))return '';
    const period=seriesLabel(series.slots[0])+' – '+seriesLabel(series.period);
    const statuses=[];
    let note='';
    if(series.review){
      statuses.push(t('Provjeriti ranije priznanje','Check previous award'));
      note+='<p>'+esc(rc12HistoryNotice(series.history))+'</p>';
    }
    if(series.alternative){
      statuses.push(t('Alternativno razdoblje','Alternative period'));
      note+='<p>'+t('Ovo razdoblje dijeli mjesece s drugom mogućom serijom. Za zahtjev odaberi jedno od razdoblja koja se preklapaju.',
        'This period shares months with another possible series. Choose one of the overlapping periods for your application.')+'</p>';
    }
    const status=statuses.length?' · '+esc(statuses.join(' · ')):'';
    const form=series.review?'':'<button type="button" class="ui-action" data-rc12-overview-form="'+index+'">'+
      actionLabel('form',t('Popuni obrazac RC12','Fill RC12 form'))+'</button>';
    return '<details class="panel" data-rc12-qualified="'+esc(series.name)+'" data-rc12-period="'+esc(series.period)+'"><summary><strong>'+esc(series.name)+
      '</strong> · '+esc(period)+' · 12/12'+status+'</summary>'+note+seriesRideTable(series)+form+'</details>';
  }).filter(Boolean);
  target.innerHTML=rows.length?'<p role="status">'+t('Dovršene serije','Completed series')+' · <strong>'+fmt(rows.length)+'</strong></p>'+rows.join(''):
    '<p role="status">'+(hrStats.loading && !hrStats.feed?t('Učitavanje rezultata…','Loading results…'):
      t('Nema dovršenih serija za ovaj odabir.','No completed series match this selection.'))+'</p>';
}

function srRequestLabel() {
  return t('Ispuni zahtjev za medalju', 'Fill medal application');
}

function seriesRenderList() {
  const e=seriesState, kind=recordView.title, clock=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zagreb'});
  const target=$('series-list'); if(!target)return;
  if (kind==='rc12' && !e.startMonth) {
    visibleSeries=[];
    target.textContent=t('Odaberi početni mjesec za prikaz vožnji.','Select the starting month to see the rides.');
    return;
  }
  const start=seriesYear()+'-'+e.startMonth;
  const events=kind==='sr'?[...hrPublicEvents(),...rcAbroadAwardEvents()]:[];
  visibleSeries=seriesCandidates(events,kind,seriesYear(),start,clock);
  const full=kind==='sr'?4:12, q=hrSearchText(hrRiderName(e.search));
  const count=visibleSeries.filter(s=>s.count===full).length;
  const matches=s=>(e.progress || (kind==='rc12'?s.months.every(entry=>rc12Counts(entry.status)):s.count===full)) && hrSearchText(s.name).includes(q);
  const heading=kind==='sr' ? '<b>'+fmt(count)+'</b> '+t('vozača s potpunom serijom u dostupnoj evidenciji.','riders with a complete series in the available records.') :
    '<strong>'+esc(seriesLabel(start)+' – '+seriesLabel(seriesMonth(start,11)))+'</strong>';
  target.innerHTML='<p>'+heading+'</p>'+
    visibleSeries.map((s,i)=>{
      if(!matches(s))return '';
      const interval=kind==='sr'?s.period:seriesLabel(s.slots[0])+' – '+seriesLabel(s.period);
      const button=kind==='rc12'||s.count===full?'<button type="button" data-series-form="'+i+'">'+
        (kind==='rc12'?t('Popuni obrazac RC12','Fill RC12 form'):srRequestLabel())+'</button>':'';
      const overlap=s.history && s.slots.some(m=>s.history.used.has(m));
      const note=s.history && rc12HistoryNotice(s.history);
      const status=[overlap?t('Preklapanje s ranijim priznanjem','Overlaps a previous award'):'',note?t('Potrebna provjera','Review needed'):''].filter(Boolean).join(' · ');
      return '<details class="panel" data-series-rider="'+esc(s.name)+'"><summary><strong>'+esc(s.name)+'</strong> · '+s.count+'/'+full+' · '+esc(kind==='sr'?interval:t('evidentiranih mjeseci za novu seriju','recorded months for the new series'))+(status?' · '+esc(status):'')+'</summary>'+(note?'<p>'+esc(note)+'</p>':'')+seriesRideTable(s)+button+'</details>';
    }).join('')+(!visibleSeries.some(matches)?'<p>'+t('Nema serija za ovaj odabir.','No series match this selection.')+'</p>':'');
}
function seriesPanel(kind, year) {
  const e=seriesState;
  const starts=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0'))
    .filter(m=>year+'-'+m<=today.slice(0,7));
  return '<div class="hr-filters">'+
    (kind==='rc12'?field(t('Početni mjesec','Starting month'),sel('series-start', [['',t('Odaberi mjesec…','Select a month…')],...starts.map(m=>[m,months()[Number(m)-1]])],e.startMonth)):'')+
    '<label>'+t('Vozač','Rider')+'<input type="search" id="series-search" value="'+esc(e.search)+'"></label></div>'+
    '<label><input type="checkbox" id="series-progress" '+(e.progress?'checked':'')+'> '+t('Prikaži i nepotpune serije','Include incomplete series')+'</label>'+
    '<p class="muted">'+(kind==='sr'?t('Po jedan BRM od 200, 300, 400 i 600 km u kalendarskoj godini.','One BRM of 200, 300, 400 and 600 km in the calendar year.'):t('Jedan homologirani brevet mjesečno kroz 12 uzastopnih mjeseci. Mjeseci upotrijebljeni za ranije priznanje izostavljaju se iz zbroja. O priznanju odlučuje RC na temelju zahtjeva.','One homologated ride per month for 12 consecutive months. Months used for a previous award are excluded from the count. RC reviews the application and awards the title.'))+' '+link(seriesRules,t('Pravila RC-a','RC rules'))+'</p><div id="series-list"></div>';
}
function renderQualifications() {
  seriesRenderList();

}
document.addEventListener('change',ev=>{
  const id=ev.target.id,e=seriesState;
  if(id==='series-start')e.startMonth=ev.target.value;
  else if(id==='series-progress'){e.progress=ev.target.checked;seriesRenderList();return;}
  else return;
  renderAwardsSection(); $(id)?.focus({preventScroll:true});
});
document.addEventListener('input',ev=>{
  if(ev.target.id==='series-search'){seriesState.search=ev.target.value;seriesRenderList();}
  if(ev.target.id==='rc12-overview-search'){rc12OverviewSearch=ev.target.value;renderRC12Overview();}
});
document.addEventListener('click',ev=>{
  const rc12Form=ev.target.closest('[data-rc12-overview-form]');
  if(rc12Form){
    const series=completedRC12Series[Number(rc12Form.dataset.rc12OverviewForm)];
    if(series && !series.review)window.openPublicRC12(series);
    return;
  }
  const candidate=ev.target.closest('[data-award-candidate]');
  if(candidate?.matches('a') && !ev.ctrlKey && !ev.metaKey){
    ev.preventDefault();
    awardForms.selectCandidate(candidate.dataset.awardCandidate);
    tab='awards';awardsView='forms';render();window.scrollTo(0,0);return;
  }
  const view=ev.target.closest('[data-awards-view]');
  if(view){
    awardForms.resetCandidate();
    awardsView=view.dataset.awardsView;
    pendingAwardAnchor='';
    renderAwardsSection();
    document.querySelector('[data-awards-view="'+awardsView+'"]')?.focus({preventScroll:true});
    return;
  }
  if (ev.target.closest('#sr-progress-request') && seasonUsingPublic()) {
    openPublishedSRForm(hrRiderName(state.prefs.statisticsRider),String(state.prefs.srYear));
    return;
  }
  const button=ev.target.closest('[data-series-form]');if(!button)return;
  const s=visibleSeries[Number(button.dataset.seriesForm)];if(!s)return;
  if(s.kind==='rc12')window.openPublicRC12(s);else openPublishedSRForm(s.name,s.period);
});
function srCertificate(ride){
  if(ride.kind!=='brm' || ride.nonAcpSource)return '';
  return [ride.acpHom,ride.hom].map(value=>String(value??'').trim()).find(value=>/^\d+$/.test(value)) || '';
}
function srSerbianSheet(ride,sheets){
  if(ride.kind!=='brm' || (ride.organizerCountry||ride.country)!=='RS')return null;
  const dated=sheets.filter(sheet=>sheet.date===ride.date && sheet.km===ride.km);
  if(dated.length===1)return dated[0];
  const named=dated.filter(sheet=>sheet.town===ride.title);
  return named.length===1?named[0]:null;
}
// Scope the source lookup to one confirmed applicant and the lifetime of their form.
function srSerbianNumberLookup(name){
  const seasons=new Map(), riderKey=hrRiderName(name).toLocaleLowerCase('hr');
  async function load(season){
    const url='https://func-randonneurs-serbia-prod.azurewebsites.net/api/v1/results?season='+season;
    const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
    if(response.status===404)return new Map();
    if(!response.ok)throw Error('Serbian results unavailable');
    const data=await response.json(), records=new Map();
    if(!Array.isArray(data.grupe) || data.grupe.reduce((n,g)=>n+g.rezultati.length,0)!==data.ukupno)
      throw Error('Incomplete Serbian results');
    for(const {brevet,rezultati} of data.grupe){
      const numbers=new Set();
      for(const row of rezultati){
        if(row.status!=='finisher' || !row.full_name || hrRiderName(row.full_name).toLocaleLowerCase('hr')!==riderKey)continue;
        const number=String(row.homologation_number??'').trim();
        if(/^\d+$/.test(number) && /[1-9]/.test(number))numbers.add(number);
      }
      const date=zonedNow('Europe/Belgrade',new Date(brevet.datum)).slice(0,10);
      records.set(brevet.id,{date,km:brevet.distanca_km,number:numbers.size===1?[...numbers][0]:''});
    }
    return records;
  }
  function records(season){
    if(!seasons.has(season))seasons.set(season,load(season).catch(err=>{seasons.delete(season);throw err;}));
    return seasons.get(season);
  }
  return async function lookup({event,result}){
    const year=Number(event.date.slice(0,4)),fall=event.date.slice(5,7)>='11';
    for(const season of fall?[year,year+1]:[year]){
      const record=(await records(season)).get(event.serbiaId);
      if(record?.date===event.date && record.km===result.km)return record.number;
    }
    return '';
  };
}
function publishedAwardRider(name,includeNumbers=false){
  if(!name)return null;
  const rider=publishedPersonalRider(name);
  if(!rider)return null;
  const affiliation=riderCountryDecision(rider);
  // Consult the numbered regional supplement only for the confirmed applicant.
  const supplements=includeNumbers?REGIONAL_FINISHES.filter(r=>hrRiderName(r.name)===rider.name && srCertificate(r)):[];
  function numberFor(ride){
    const number=srCertificate(ride);
    if(number || ride.kind!=='brm' || ride.nonAcpSource)return number;
    const matching=supplements.filter(r=>r.date===ride.date && r.km===ride.km && r.country===ride.country);
    const numbers=new Set(matching.map(srCertificate));
    return numbers.size===1?[...numbers][0]:'';
  }
  const sheets=includeNumbers?countrySheets('RS').filter(sheet=>sheet.riders.some(([n,time])=>
    bihIsFinish(time) && hrRiderName(n).toLocaleLowerCase('hr')===rider.key)):[];
  const serbianNumber=includeNumbers?srSerbianNumberLookup(rider.name):null;

  const rides=rider.rides.filter(r=>r.date && r.date<=today && longAwardKind(r)).map(r=>{

    return {
    date:r.date,km:r.km,title:r.title,kind:r.kind,country:r.country,organizerCountry:r.organizerCountry,
    ...(includeNumbers?{sourceSlug:srSlovenianSlug(r.resultSource),recordedFinish:r.kind==='brm' && (bihIsFinish(r.time || '') || !!r.resultSource),hom:numberFor(r),serbiaId:srSerbianSheet(r,sheets)?.id}:{}),elev:r.elev,publishedFinishProof:homologationConfirmed(r) || longAwardEvidence(r)
    };
  }).filter(r=>r.publishedFinishProof || r.recordedFinish || r.serbiaId);
  return {name:rider.name,country:affiliation.status==='confirmed'?affiliation.code:'',rides,
    lookupNumber:serbianNumber};
}
function srSlovenianSlug(source){
  if(!source)return '';
  try{
    const url=new URL(source);
    if(url.hostname.replace(/^www\./,'')==='randonneurs.si' && url.pathname.replace(/\/$/,'')==='/brevet-detail')
      return url.searchParams.get('slug') || '';
  }catch{}
  return '';
}
function srMergeRegisteredRides(local, verified){
  const eventKey=r=>JSON.stringify([r.date,r.km,r.country]);
  const byEvent=new Map();
  for(const entry of verified){
    const key=eventKey(entry);
    if(!byEvent.has(key))byEvent.set(key,[]);
    const rows=byEvent.get(key);
    if(!rows.some(row=>row.ride===entry.ride))rows.push(entry);
  }
  const remaining=local.filter(ride=>{
    if(ride.kind!=='brm')return true;
    const matches=byEvent.get(eventKey(ride));
    if(!matches)return true;
    if(ride.sourceSlug && matches.every(row=>row.sourceSlug))return !matches.some(row=>row.sourceSlug===ride.sourceSlug);
    if(matches.some(row=>row.title===ride.title))return false;
    // The public archive often uses only the town for a numbered event.
    // Keep an independently numbered finish when several events share this date.
    return matches.length>1 && !!srCertificate(ride);
  });
  return remaining.concat([...byEvent.values()].flat().map(row=>({...row,kind:'brm',
    publishedFinishProof:!row.numberReview})));
}
const srService='https://brm-sr-homologacije.successfuldogwood1.chatgpt.site/sr/';
async function srRegisterRequest(path,args){
  const res=await fetch(srService+path,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),
    body:JSON.stringify(args)});
  if(!res.ok)throw Error('SR register unavailable');
  return res.json();
}
async function srRiderForForm(name,year){
  if(!hrStats.feed)await hrLoad();
  const person=publishedAwardRider(name,true) || {name:hrRiderName(name),rides:[]};
  const query={rider:person.name,year:String(year),confirmed:true};
  try{
    const data=await srRegisterRequest('voznje',query);
    if(!Array.isArray(data.rides) || !data.rides.every(r=>inSRYear(r.date,year) &&
      seriesDistances.includes(r.km) && r.country && typeof r.title==='string' && /^[a-f0-9]{24}$/.test(r.ride)))throw Error('Invalid SR register');
    person.rides=srMergeRegisteredRides(person.rides,data.rides.filter(r=>r.date<=today));
  }catch{person.registryUnavailable=true;}
  const fallback=person.lookupNumber;
  person.lookupNumber=async row=>{
    if(!row.event.registryRide)return fallback?fallback(row):'';
    const {number}=await srRegisterRequest('broj',{...query,ride:row.event.registryRide});
    if(typeof number!=='string' || !/^\d+$/.test(number))throw Error('Invalid SR certificate');
    return number;
  };
  return person;
}
function inSRYear(date,year){
  return typeof date==='string' && date.startsWith(year+'-');
}
function srApplicationSeries(person,year){
  const alternatives=new Map();
  for(const ride of person?.rides || []){
    if(ride.kind!=='brm' || !seriesDistances.includes(ride.km) || !inSRYear(ride.date,year))continue;
    if(!alternatives.has(ride.km))alternatives.set(ride.km,new Map());
    const options=alternatives.get(ride.km),hom=srCertificate(ride);
    const key=JSON.stringify([ride.date,ride.title,ride.country,hom]);
    options.set(key,{event:{date:ride.date,title:ride.title,country:ride.country,serbiaId:ride.serbiaId,registryRide:ride.numberReview?null:ride.ride},result:{km:ride.km,hom,numberReview:ride.numberReview}});
  }
  return {name:person?.name||'',statistics:!!person,registryUnavailable:!!person?.registryUnavailable,kind:'sr',period:year,alternatives,lookupNumber:person?.lookupNumber};
}
function renderRegionalForms(){
  const root=$('other'),candidate=awardForms.candidate();
  root.innerHTML='<form class="panel regional-forms"><h3>'+t('Obrasci za priznanja','Award applications')+'</h3>'+
    '<section class="award-applicant">'+(candidate?'<strong>'+esc(candidate)+'</strong><label class="award-self"><input type="checkbox" name="useApplicant"'+
      ((hrRiderName(state.prefs.confirmedAwardRider || '')===candidate)?' checked':'')+'>'+t('Ovo su moji podaci','These are my details')+'</label>':'')+
    '<button type="button" class="ui-action ui-action-primary" data-pick-rider>'+actionLabel('switch',candidate?t('Promijeni vozača','Change rider'):t('Odaberi vozača iz statistike','Choose a rider from statistics'))+'</button></section>'+
    '<div data-select-temporary hidden>'+field(t('Ime ili prezime vozača','First or last name'),input('award-search','','search'))+
    '<div data-rider-list></div><p class="muted">'+t('Odabir vrijedi samo za ovaj obrazac.','This choice applies to this form only.')+'</p></div>'+
    '<label>'+t('Priznanje','Award')+'<select name="award"><option value="sr">Super Randonneur (SR)</option>'+
    '<option value="rc12">RC12 · '+t('Hrvatska','Croatia')+'</option>'+
    '<option value="5000">Randonneur 5000</option><option value="10000">Randonneur 10000</option></select></label>'+
    '<section data-direct hidden><h4>'+t('Izravno ACP-u','Apply directly to ACP')+'</h4><div></div></section>'+
    awardForms.routeFields({showRecipient:false})+'<div data-period></div>'+
    '<p data-how></p><p data-load-status role="status" hidden></p><button class="ui-action ui-action-primary" type="submit">'+
    actionLabel('form',t('Popuni obrazac za predstavnika','Fill in the form for the representative'))+'</button> <button type="button" data-resume hidden></button></form>';
  const form=root.querySelector('form'),route=awardForms.bindRoute(form);
  form.lang=state.prefs.lang;
  const awardChoice=form.elements.award;
  const submitButton=form.querySelector('[type=submit]');
  const standardButton=submitButton.innerHTML;
  if(pendingRC12Form){awardChoice.value='rc12';pendingRC12Form=false;}
  const picker=form.querySelector('[data-select-temporary]'), search=picker.querySelector('input'), list=picker.querySelector('[data-rider-list]');
  form.querySelector('[data-pick-rider]').onclick=()=>{
    picker.hidden=!picker.hidden;
    if(!picker.hidden){search.focus();void hrLoad().then(()=>{if(form.isConnected)search.oninput();});}
  };
  search.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();list.querySelector('button')?.focus();}};
  search.oninput=()=>{
    const terms=hrSearchText(hrRiderName(search.value)).split(' ').filter(Boolean);
    list.replaceChildren();
    if(!terms.length)return;
    const matches=personalPublishedDirectory().choices.filter(row=>terms.every(term=>row.search.includes(term))).slice(0,12);
    if(!matches.length)list.textContent=t('Nema pronađenih vozača.','No riders found.');
    for(const rider of matches){
      const button=document.createElement('button');button.type='button';button.className='tool';
      button.innerHTML=riderNameWithCountry(rider.name);
      button.onclick=()=>{
        pendingRC12Form=awardChoice.value==='rc12';
        awardForms.selectCandidate(rider.name);form.remove();renderAwardsSection();
      };
      list.append(button);
    }
  };
  form.dataset.candidate=candidate;
  function selectedPerson(){return form.elements.useApplicant?.checked ? publishedAwardRider(candidate) || {name:candidate,rides:[]} : null;}
  let resume=null;
  const resumeButton=form.querySelector('[data-resume]');
  function showDraft(){
    const target=Number(form.elements.award.value);
    const record=target && form.elements.useApplicant?.checked && longMedal.savedDraft(candidate,target);
    resumeButton.hidden=!record;
    if(record)resumeButton.textContent=t('Nastavi spremljeni nacrt','Resume saved draft')+' · '+fullDate(record.start);
    return record;
  }
  resumeButton.onclick=()=>{
    resume=showDraft();if(!resume)return;
    form.elements.awardStart.value=resume.start;
    route.choose(resume.route?.country);form.requestSubmit();resume=null;
  };
  form.addEventListener('focusin',showDraft);
  form.addEventListener('brm-draft-updated',showDraft);
  function suggestCountry(){
    if(awardChoice.value==='rc12')return;
    if(!form.elements.repCountry.value && candidate){
      const rider=publishedPersonalRider(candidate);
      const affiliation=rider && riderCountryDecision(rider);
      if(affiliation?.status==='confirmed')route.choose(affiliation.code);
    }
  }
  if(form.elements.useApplicant)form.elements.useApplicant.onchange=()=>{
    awardForms.confirmCandidate(form.elements.useApplicant.checked);showDraft();
    suggestCountry();
    const start=form.elements.awardStart;
    if(start && start.value===start.defaultValue){
      start.defaultValue=suggestedLongStart(selectedPerson()?.rides || [],form.elements.award.value==='5000'?4:6);
      start.value=start.defaultValue;
    }
  };
  suggestCountry();
  void hrLoad().then(()=>{if(form.isConnected)suggestCountry();});
  function updateRC12Source(){
    form.querySelector('[data-load-status]').hidden=true;
    const log=form.elements.rc12Source.value==='log';
    form.querySelector('.award-applicant').hidden=log;
    picker.hidden=true;
    submitButton.disabled=!log && !candidate;
    form.querySelector('[data-how]').textContent=log ?
      t('Zahtjev koristi odvožene vožnje iz tvoje evidencije na ovom uređaju. Početak niza predlaže se automatski i možeš ga promijeniti.',
        'The application uses completed rides logged on this device. You can change the suggested series start.') :
      candidate ? t('Provjeri vozača. Obrazac predlaže početak niza prema njegovim rezultatima. Razdoblje možeš promijeniti.',
        'Check the rider. You can change the period suggested from their results.') :
        t('Odaberi vozača iz statistike za učitavanje objavljenih rezultata.','Choose a rider from statistics to load published results.');
  }
  function showAward(){
    const award=form.elements.award.value, sr=award==='sr';showDraft();
    const rc12=award==='rc12';
    form.querySelector('[data-load-status]').hidden=true;
    form.querySelector('.award-route').hidden=rc12;
    form.querySelector('[data-direct]').hidden=sr || rc12;
    const self=form.querySelector('.award-self');
    if(self)self.hidden=rc12;
    if(rc12){
      form.querySelector('[data-period]').innerHTML='<p class="muted">'+t('Zahtjev se upućuje izravno Randonneurs Croatie.','This application goes directly to Randonneurs Croatie.')+'</p><label>'+t('Izvor rezultata za RC12','RC12 results source')+
        '<select name="rc12Source"><option value="published">'+t('Objavljeni rezultati','Published results')+'</option>'+
        '<option value="log">'+t('Moja evidencija','My log')+'</option></select></label>';
      form.elements.rc12Source.value=candidate?'published':'log';
      form.elements.rc12Source.onchange=updateRC12Source;
      submitButton.innerHTML=actionLabel('form',t('Popuni RC12 zahtjev (Word)','Fill RC12 application (Word)'));
      updateRC12Source();
      return;
    }
    form.querySelector('.award-applicant').hidden=false;
    submitButton.innerHTML=standardButton;
    submitButton.disabled=false;
    suggestCountry();
    form.querySelector('[data-direct] div').innerHTML=sr?'':awardForms.portalLink(Number(award));
    form.querySelector('[data-period]').innerHTML=sr?'<label>'+t('Kalendarska godina za SR','Calendar year for SR')+
      '<input name="awardYear" type="number" min="1921" max="'+(Number(today.slice(0,4))+1)+'" value="'+today.slice(0,4)+'" required></label>':
      '<label>'+t('Početak razdoblja','Period start')+'<input type="date" name="awardStart" value="'+
      suggestedLongStart(selectedPerson()?.rides || [],award==='5000'?4:6)+'" max="'+today+'" required></label>';
    form.querySelector('[data-how]').textContent=sr?
      t('Odaberi po jedan BRM od 200, 300, 400 i 600 km odvožen od 1. siječnja do 31. prosinca odabrane godine. Obrazac preuzima broj homologacije za svaku odabranu vožnju.',
        'Select one BRM of 200, 300, 400 and 600 km ridden between 1 January and 31 December of the selected year. The form fills in the homologation number for each selected ride.'):
      t('Potvrdi svoje ime i odaberi početak razdoblja. U obrascu možeš promijeniti vožnju za obveznu udaljenost. Za odabrane brevete učitavaju se evidentirani brojevi homologacija.','Confirm your name and choose the start of the period. You can change the ride for a required distance. Recorded homologation numbers load for the selected brevets.');
  }
  form.elements.award.onchange=showAward;
  form.onsubmit=async event=>{
    event.preventDefault();
    if(awardChoice.value==='rc12'){
      const source=form.elements.rc12Source;
      if(source.value==='log'){window.openRC12Application();return;}
      if(!candidate || submitButton.disabled)return;
      const status=form.querySelector('[data-load-status]');
      status.hidden=false;status.textContent=t('Učitavanje vožnji…','Loading rides…');
      submitButton.disabled=true;
      try{
        await hrLoad();
        if(!source.isConnected || source.value!=='published')return;
        if(!publishedPersonalRider(candidate))throw Error('Missing rider');
        window.openRC12Application(candidate);status.hidden=true;
      }catch{
        status.textContent=t('Nema dostupnih rezultata za tog vozača. Provjeri odabir ili odaberi Moja evidencija.',
          'No results available for this rider. Check the selection or choose My log.');
      }finally{if(source.isConnected)submitButton.disabled=false;}
      return;
    }
    const award=form.elements.award.value,person=selectedPerson(),draft=resume;
    const isSR=award==='sr', periodInput=isSR?'awardYear':'awardStart';
    const periodValue=form.elements[periodInput].value,selection=route.selection(),button=form.querySelector('[type=submit]');
    const message=form.querySelector('[data-load-status]');
    if(button.disabled)return;
    try{
      button.disabled=true;message.hidden=false;message.textContent=t('Učitavanje vožnji…','Loading rides…');
      if(isSR)await loadLocalScript('sr-template.js');
      const rider=!person?null:isSR?await srRiderForForm(person.name,periodValue):
        await longMedal.applicant(person.name,Number(award),periodValue);
      if(!form.isConnected || award!==form.elements.award.value || periodValue!==form.elements[periodInput]?.value ||
         (person?.name||'')!==(selectedPerson()?.name||'') || selection.country!==route.selection().country){message.hidden=true;return;}
      if(person && !rider)throw Error('Missing rider');
      message.hidden=true;
      if(isSR)openSRRequest(srApplicationSeries(rider,periodValue),selection);
      else longMedal.open(Number(award),periodValue,selection,rider,draft);
    }catch{message.textContent=t('Učitavanje vožnji nije uspjelo. Pokušaj ponovno otvoriti obrazac.','Could not load the rides. Please open the form again.');}
    finally{button.disabled=false;}
  };
  showAward();
}
function openSRRequest(s,initialRoute={}) {
  if(s.kind!=='sr')return;
  const dlg = document.createElement('dialog');
  dlg.className = 'rc12-dialog';
  dlg.setAttribute('aria-labelledby', 'sr-request-title');
  const [first, ...last] = s.name.trim().split(/\s+/);
  const saved=awardForms.get(s.name), remembered=!!awardForms.load(s.name);
  const keys=['first','last','birth','address','postal','city','country','club','department','code'];
  const labels={first:t('ime','given name'),last:t('prezime','surname'),birth:t('datum rođenja','date of birth'),
    address:t('adresa','street address'),postal:t('poštanski broj','postal code'),city:t('mjesto','city'),country:t('država','country')};
  const canChooseFile = window.self === window.top && typeof window.showSaveFilePicker === 'function';
  function field(key, label, value='', type='text', required=false) {
    value=saved?.[key==='postal'?'zip':key] ?? value;
    return '<label>'+label+'<input name="'+key+'" type="'+type+'" value="'+esc(value)+'"'+
      (required?' required':'')+'></label>';
  }
  const firstDate=s.period+'-01-01', lastDate=s.period+'-12-31';
  const choices = seriesDistances.map(distance => [...(s.alternatives.get(distance)?.values() || [])]
    .filter(row=>inSRYear(row.event.date,s.period))
    .sort((a,b) => Number(!!(b.result.hom||b.event.registryRide))-Number(!!(a.result.hom||a.event.registryRide)) || a.event.date.localeCompare(b.event.date)));
  const pickers = choices.map((options,i) => {
    const optionTags = options.map(({event,result},index) =>
      '<option value="'+index+'">'+esc(fullDate(event.date)+' · '+event.title+(!s.statistics && result.hom?' · '+result.hom:''))+'</option>');
    const km=seriesDistances[i];
    return '<fieldset class="rc12-month"><legend>'+km+' km</legend>'+
      '<label'+(options.length?'':' hidden')+'>'+t('Brevet','Brevet')+'<select name="ride'+i+'">'+optionTags.join('')+
      (s.statistics?(options.length?'':'<option value="missing"></option>'):'<option value="manual">'+t('Ručni unos','Enter manually')+'</option>')+'</select></label>'+
      '<label data-cert="'+i+'" hidden>'+t('Broj homologacije','Homologation number')+
      '<input name="cert'+i+'" readonly></label><p data-no-cert="'+i+'" role="status" hidden></p>'+
      '<div data-manual="'+i+'"'+(options.length?' hidden':'')+'><label>'+t('Datum vožnje','Ride date')+
      '<input type="date" min="'+firstDate+'" max="'+(lastDate<today?lastDate:today)+'" name="date'+i+'"></label><label>'+t('Naziv breveta','Brevet name')+
      '<input name="title'+i+'"></label><label>'+t('Broj homologacije','Homologation number')+
      '<input name="hom'+i+'" inputmode="numeric" autocomplete="off"></label></div></fieldset>';
  });
  dlg.innerHTML = '<form autocomplete="off"><div class="rc12-head"><h2 id="sr-request-title">'+
    t('Zahtjev za medalju Super Randonneur','Super Randonneur medal request')+' · '+esc(s.period)+'</h2></div>'+
    '<p>'+(s.statistics?t('Odaberi po jednu završenu vožnju za svaku duljinu. Broj homologacije popunjava se automatski.','Choose one completed ride at each distance. Its homologation number is filled in automatically.'):t('Za svaku duljinu odaberi vožnju ili upiši datum, naziv i broj homologacije.',
    'For each distance select a ride or enter its date, name and homologation number.'))+'</p>'+
    (s.registryUnavailable?'<p role="status">'+t('Registar homologacija trenutačno nije dostupan. Prikazane su vožnje iz učitane evidencije. Za provjeru ostalih brojeva ponovno otvori obrazac.','The homologation register is temporarily unavailable. Showing rides from the loaded records. Reopen this form to check the remaining numbers.')+'</p>':'')+
    awardForms.routeFields()+'<p data-hr-medal-deadline class="muted" hidden>'+t(
      'Randonneurs Croatie prima zahtjeve za medalju do 1. prosinca. Ako seriju dovršiš poslije tog roka, provjeri s predstavnikom kada poslati zahtjev.',
      'Randonneurs Croatie lists 1 December as its medal request deadline. If you complete the series after that date, ask the representative when to submit your request.')+' '+link(seriesRules,t('Pravila RC-a','RC rules'))+'</p>'+
    '<details data-profile'+(s.name && !initialRoute.country && !s.statistics?'':' open')+'><summary>'+t('Osobni podaci za zahtjev','Personal details for the request')+'</summary>'+
    (saved?'<p class="rc12-muted">'+t('Preuzeti podaci za ','Details restored for ')+esc(s.name)+'. '+t('Sva polja možeš urediti.','You can edit every field.')+'</p>':'')+'<div class="rc12-grid">'+
      field('first',t('Ime','Given name'),first,'text',true)+field('last',t('Prezime','Surname'),last.join(' '),'text',true)+
      field('birth',t('Datum rođenja','Date of birth'),'','date')+field('address',t('Ulica i kućni broj','Street address'))+
      field('postal',t('Poštanski broj','Postal code'))+field('city',t('Mjesto','City or town'))+
      field('country',t('Država','Country'))+'</div>'+
      '<label class="rc12-check"><input type="checkbox" name="remember" '+(remembered?'checked':'')+'>'+t('Spremi osobne podatke na ovom uređaju.','Remember my personal details on this device.')+'</label></details>'+
    '<fieldset class="rc12-month"><legend>'+t('Podaci o klubu','Club details')+'</legend>'+
      '<div class="rc12-grid">'+field('club',t('Puni naziv kluba','Full club name'))+
      field('department',t('Département kluba (ako je primjenjivo)','French club département (if applicable)'))+
      field('code',t('ACP broj kluba','ACP club code'))+'</div></fieldset>'+
    '<fieldset class="rc12-month"><legend>'+t('Homologacije','Homologations')+'</legend>'+
      '<div class="sr-rides">'+pickers.join('')+'</div></fieldset>'+
    '<button type="button" data-retry-numbers hidden>'+t('Ponovno učitaj brojeve','Retry loading numbers')+'</button><p data-ready class="rc12-muted" id="sr-send-status"></p><p data-feedback role="status" aria-live="polite"></p>'+
    '<details data-options><summary>'+t('Druge mogućnosti slanja','Other sending options')+'</summary>'+
      '<button type="button" data-eml>'+t('Preuzmi poruku s privitkom','Download email with attachment')+'</button> '+
      '<a data-mailto>'+t('Otvori adresiranu poruku','Open addressed email')+'</a>'+
      '<p class="rc12-muted">'+t('Kod adresirane poruke ručno priloži preuzeti Word obrazac.','Attach the downloaded Word form to the addressed email.')+'</p></details>'+
    (canChooseFile?'<button type="button" data-save>'+t('Spremi kao…','Save as…')+'</button>':'')+
    '<div data-outside></div>'+
    '<div class="rc12-actions rc12-submit"><a data-download class="sr-download" download>'+t('Preuzmi obrazac','Download form')+'</a>'+
      '<button type="button" class="rc12-primary" data-send aria-describedby="sr-send-status">'+t('Pripremi poruku za predstavnika','Prepare email to representative')+'</button>'+
      '<button type="button" data-close>'+t('Zatvori','Close')+'</button></div></form>';
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form'), inputs = form.elements;
  const route=awardForms.bindRoute(form,initialRoute);
  const download = form.querySelector('[data-download]'), saveButton = form.querySelector('[data-save]');
  const status=form.querySelector('[data-feedback]'),send=form.querySelector('[data-send]'),options=form.querySelector('[data-options]');
  const ready=form.querySelector('[data-ready]'),mailto=form.querySelector('[data-mailto]');
  function applicantData(){return Object.fromEntries(keys.map(key=>[key,inputs.namedItem(key).value.trim()]));}
  function updateProfile(removeSaved=false){
    const a=applicantData(),values={...a,zip:a.postal};
    const name=s.name || awardForms.fullName(a);
    if(!name)return;
    if(!inputs.remember.checked && !removeSaved){if(s.name)awardForms.stage(name,values);return;}
    if(!awardForms.remember(name,inputs.remember.checked?values:null))
      status.textContent=t('Spremanje na ovom uređaju nije dostupno.','Storage is unavailable on this device.');
  }
  function message(a){
    if(form.elements.repCountry.value!=='HR')return {
      subject:'Super Randonneur '+s.period+' – medal application',
      body:'Dear ACP representative,\r\n\r\nPlease find attached my Super Randonneur medal application for '+s.period+'.\r\n\r\n'+a.first+' '+a.last
    };
    return {subject:'Super Randonneur '+s.period+' – zahtjev za medalju',
      body:'Poštovani,\r\n\r\nu privitku dostavljam zahtjev za medalju Super Randonneur za '+s.period+'. godinu.\r\n\r\nSrdačan pozdrav,\r\n'+a.first+' '+a.last};
  }
  inputs.birth.max = new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Zagreb'});
  let objectUrl='', file=null, filename='';
  const numberStatus=new Map();
  const retryNumbers=form.querySelector('[data-retry-numbers]');
  function selectedRows(){
    return choices.map((options,i)=>options[inputs.namedItem('ride'+i).value]).filter(Boolean);
  }
  async function refreshNumbers(){
    if(!s.lookupNumber)return;
    const rows=selectedRows().filter(row=>(row.event.registryRide || row.event.serbiaId) && !row.result.hom && !numberStatus.has(row));
    if(!rows.length)return;
    rows.forEach(row=>numberStatus.set(row,'loading'));
    prepare();
    await Promise.all(rows.map(async row=>{
      try{
        row.result.hom=await s.lookupNumber(row);
        numberStatus.set(row,'done');
      }catch{numberStatus.set(row,'error');}
      if(dlg.isConnected)prepare();
    }));
  }
  retryNumbers.onclick=()=>{
    selectedRows().filter(row=>numberStatus.get(row)==='error').forEach(row=>numberStatus.delete(row));
    void refreshNumbers();
  };

  function prepare() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=''; file=null;
    download.removeAttribute('href');
    download.setAttribute('aria-disabled','true');
    if (saveButton) saveButton.disabled=true;
    status.textContent='';
    const applicant=applicantData();
    const missing=Object.entries(labels).filter(([key])=>!applicant[key]).map(([,label])=>label);
    if(applicant.birth && !inputs.birth.validity.valid)missing.push(labels.birth);
    send.disabled=true;options.hidden=true;mailto.removeAttribute('href');
    const recipient=route.address();
    form.querySelector('[data-hr-medal-deadline]').hidden=inputs.repCountry.value!=='HR';
    retryNumbers.hidden=true;
    const selected=choices.map((list,i)=>{
      const value=inputs.namedItem('ride'+i).value, manual=value==='manual';
      form.querySelector('[data-manual="'+i+'"]').hidden=!manual;
      const row=manual?null:list[Number(value)], cert=inputs.namedItem('cert'+i);
      const homNumber=row?.result.hom || '';
      cert.value=homNumber;
      form.querySelector('[data-cert="'+i+'"]').hidden=!row;
      const notice=form.querySelector('[data-no-cert="'+i+'"]');
      notice.hidden=manual || !!homNumber;
      if(!notice.hidden){
        notice.textContent=row?t('Broj homologacije još nije evidentiran za ovu vožnju.','No homologation number has been recorded for this ride yet.'):
          t('Nema evidentirane vožnje ove duljine.','No recorded ride at this distance.');
        if(row?.result.numberReview)notice.textContent=t('Na završnoj listi uz ovo ime stoji više brojeva. Potrebna je provjera.','The result sheet lists more than one number for this name. Verification is needed.');
        if(numberStatus.get(row)==='loading')notice.textContent=t('Učitavanje broja…','Loading number…');
        if(numberStatus.get(row)==='done')notice.textContent=t('Na službenoj završnoj listi nije moguće potvrditi broj za ovu vožnju.','The number could not be verified on the official result sheet.');
        if(numberStatus.get(row)==='error'){
          notice.textContent=t('Broj se trenutačno ne može učitati.','The number could not be loaded.');retryNumbers.hidden=false;
        }
        missing.push(seriesDistances[i]+' km');
      }
      if(row)return row;
      if(!manual)return {event:{date:'',title:''},result:{km:seriesDistances[i],hom:''}};
      const date=inputs.namedItem('date'+i),title=inputs.namedItem('title'+i).value.trim(),hom=inputs.namedItem('hom'+i).value.trim();
      if(!date.value || !date.validity.valid || !title || !/^\d+$/.test(hom))missing.push(seriesDistances[i]+' km');
      return {event:{date:date.value,title},result:{km:seriesDistances[i],hom}};
    });
    const wrongYear=selected.some(row=>row.event.date && !inSRYear(row.event.date,s.period));
    if(wrongYear)missing.push(t('datumi vožnji moraju biti u godini ','ride dates must be in ')+s.period);
    if(!recipient)missing.push(t('zemlja i e-mail predstavnika','representative’s country and email'));
    ready.textContent=missing.length?t('Za slanje dopuni','To send, complete')+' · '+missing.join(', ')+'.':
      t('Otvori pripremljenu poruku s privitkom i potvrdi slanje u svojoj pošti.','Open the prepared email with its attachment and confirm sending in your email app.');
    if (!applicant.first || !applicant.last || !inputs.birth.validity.valid || wrongYear ||
        (s.statistics && selected.some(row=>!row.result.hom))) return;
    try {
      file=window.makeSRDocument(applicant,selected);
      const rider=(applicant.first+' '+applicant.last).replace(/[^\p{L}\p{N}-]+/gu,'-');
      filename='Super-Randonneur-'+s.period+'-'+rider+'.docx';
      objectUrl=URL.createObjectURL(file);
      download.href=objectUrl; download.download=filename;
      download.removeAttribute('aria-disabled');
      if (saveButton) saveButton.disabled=false;
      if(!missing.length){
        send.disabled=false;options.hidden=false;
        const {subject,body}=message(applicant);
        mailto.href='mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
      }
    } catch {
      status.textContent=t('Izrada obrasca nije uspjela. Osvježi aplikaciju i ponovno otvori zahtjev.',
        'Could not create the form. Refresh the app and reopen the request.');
    }
  }
  form.addEventListener('input',e=>{
    prepare();
    if(e.target===inputs.remember || keys.includes(e.target.name))updateProfile(e.target===inputs.remember && !inputs.remember.checked);
  });
  async function sendForm(){
    const recipient=route.address();
    prepare();
    if(!file || send.disabled)return;
    try{
      const attachment=new File([file],filename,{type:file.type});
      const result=await awardForms.send({file:attachment,recipient,...message(applicantData()),emlName:'SR-Poruka-'+s.period+'.eml',forceEmail:true});
      status.textContent=awardForms.sendMessage(result);
    }catch{status.textContent=t('Priprema poruke nije uspjela. Preuzmi Word obrazac i priloži ga e-pošti.','Could not prepare the message. Download the Word form and attach it to an email.');}
  }
  send.onclick=()=>sendForm();
  form.querySelector('[data-eml]').onclick=()=>sendForm(true);
  form.addEventListener('change',e=>{if(e.target.tagName==='SELECT'){prepare();if(e.target.name.startsWith('ride'))void refreshNumbers();}});
  form.querySelector('[data-close]').onclick=()=>dlg.close();
  download.addEventListener('click',ev=>{
    if(!file){ev.preventDefault();form.reportValidity();return;}
    status.textContent=t('Preuzeti obrazac: ','Downloaded form: ')+filename;
  });
  form.addEventListener('submit',ev=>{ev.preventDefault();if(file)download.focus();});
  if(saveButton)saveButton.addEventListener('click',async()=>{
    if(!file)return;
    const selected=file;saveButton.disabled=true;
    try{
      const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'Word (.docx)',accept:{'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx']}}]});
      const stream=await handle.createWritable();await stream.write(selected);await stream.close();
      status.textContent=t('Datoteka je spremljena. ','File saved. ')+handle.name;
    }catch(error){
      status.textContent=error.name==='AbortError'?t('Spremanje je otkazano.','Saving was cancelled.'):t('Spremanje nije uspjelo. Upotrijebi poveznicu Preuzmi zahtjev (.docx).','Saving was unsuccessful. Use Download request (.docx).');
    }finally{saveButton.disabled=!file;}
  });
  if(window.self!==window.top){
    const outside=document.createElement('a');outside.href=location.href.split('#')[0]+'#'+new URLSearchParams({sr:s.period,rider:s.name});
    outside.target='_blank';outside.rel='noopener';outside.textContent=t('Otvori zahtjev u zasebnoj kartici','Open request in a separate tab');
    form.querySelector('[data-outside]').append(outside);
  }
  dlg.addEventListener('close',()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);dlg.remove();},{once:true});
  prepare();dlg.showModal();void refreshNumbers();
}
function openPublishedSRForm(name,year){
  awardForms.selectCandidate(hrRiderName(name));
  tab='awards';awardsView='forms';render();
  const form=$('other').querySelector('.regional-forms');
  form.elements.award.value='sr';
  form.elements.award.onchange();
  form.elements.awardYear.value=year;
  if(form.elements.useApplicant?.checked)form.requestSubmit();
  else form.elements.useApplicant?.focus();
}
function openSRFromLink(){
  const params=new URLSearchParams(location.hash.slice(1)), year=params.get('sr'), name=params.get('rider');
  if(!/^\d{4}$/.test(year||'')||!name)return;
  if(!archivesReady){
    tab='awards';awardsView='forms';render();
    loadArchives().then(()=>{if(tab==='awards' && awardsView==='forms')openPublishedSRForm(name,year);}).catch(()=>{});
    return;
  }
  openPublishedSRForm(name,year);
}
window.addEventListener('load',openSRFromLink,{once:true});
