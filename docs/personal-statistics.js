/* Private selection of a rider in published results. The personal log remains independent. */
const personalView={source:'',year:'',editing:false,query:'',index:null,report:null};

let resultsYear='';

let resultsView='personal';

function renderResultsSection() {
  const personal=resultsView==='personal';
  const views=[['personal',t('Moji rezultati','My results')],['certificate',t('Provjeri homologaciju','Check a homologation')]];
  const switcher='<div class="hr-switch" role="group" aria-label="'+t('Prikaz rezultata','Results view')+'">'+
    views.map(([key,label])=>'<button type="button" class="ui-action" data-results-view="'+key+'" aria-pressed="'+
      (key===resultsView)+'">'+label+'</button>').join('')+'</div>';
  $('other').innerHTML=switcher+(personal?'<h2>'+t('Moji rezultati','My results')+'</h2>'+publishedPersonalStats(resultsYear):hrCertificatePanel())+
    resultContactPanel(personal?hrRiderName(state.prefs.statisticsRider || ''):'');
  void hrLoad();
}

function redrawPersonalView() {
  if (tab==='results') renderResultsSection();
  else if (tab==='awards') renderAwardsSection();
  else renderStatistics();
}

function localResultsHtml(r) {
  let full=r;
  r=filterResults(r);
  let ys=[...new Set(r.map(e=>e.date.slice(0,4)))].sort().reverse();
  return `${metrics([[r.length,t('Odvoženih','Completed')],[fmt(sum(r))+' km',t('Nominalna kilometraža','Nominal distance')],[r.filter(e=>rec(e).hom).length,t('S homologacijom','With homologation')]])}<div class="row">${actionButton('addOwn',t('Dodaj povijesni rezultat','Add historical result'),'plus',true)}${actionButton('csvResults',t('Izvoz rezultata CSV','Export results CSV'),'download')}${actionButton('importCSV',t('Uvezi CSV','Import CSV'),'upload')}</div>${resultFilters(full)}<div class="panel"><h3>${t('Po državi organizatora','By organising country')}</h3>${[...new Set(r.map(e=>e.c))].map(c=>`<div class="checkline"><span>${esc(country(c))}</span><b>${r.filter(e=>e.c===c).length} · ${fmt(sum(r.filter(e=>e.c===c)))} km</b></div>`).join('')||t('Još nema rezultata.','No results yet.')}</div>${ys.map(y=>`<div class="panel"><h3>${y}</h3>${metrics([200,300,400,600,1000,1200].map(k=>[r.filter(e=>e.date.startsWith(y)&& (k===1200?e.k>=1200:e.k===k)).length,k===1200?'1200+ km':k+' km']))}</div>`).join('')}${eventList(r)}`;
}

function personalSource() {
  if (personalView.source) return personalView.source;
  return state.prefs.statisticsRider || !completed().length ? 'published' : 'log';
}

function personalDirectory() {
  if (personalView.index?.feed===hrStats.feed) return personalView.index;
  const events=hrPublicEvents();
  const finishKey=r=>JSON.stringify([hrRiderName(r.name),r.country,r.date,r.kind,r.km]);
  const recorded=new Set(RC_ABROAD.filter(r=>r.date).map(finishKey));
  const regional=[];
  const attempts=new Map();
  for (const sheet of BIH_RESULT_SHEETS) {
    const source=sheet.anchor?'https://www.randonneurs-srpska-bih.com/rezultati#'+sheet.anchor:sheet.url;
    for (const [rawName,outcome] of sheet.results) {
      const name=hrRiderName(rawName);
      const ride={name,date:sheet.date,year:Number(sheet.date.slice(0,4)),kind:'brm',
        km:sheet.km,title:'BRM '+sheet.km+' km '+sheet.place,country:sheet.country,
        organizerCountry:'BA',resultSource:source,sourceReference:sheet.reference};
      if (outcome==='DNS' || outcome==='DNF') {
        const key=name.toLocaleLowerCase('hr');
        if (!attempts.has(key)) attempts.set(key,[]);
        attempts.get(key).push({...ride,status:outcome});
        continue;
      }
      const key=finishKey(ride);
      if (recorded.has(key)) continue;
      recorded.add(key);
      regional.push({...ride,time:outcome,homologated:true});
    }
  }
  for (const r of REGIONAL_FINISHES) {
    const key=finishKey(r);
    if (recorded.has(key)) continue;
    recorded.add(key);
    regional.push({name:r.name, year:r.year, date:r.date, country:r.country, title:r.title,
      km:r.km, kind:r.kind, time:r.time, homologated:Boolean(r.hom),
      sourceReference:'Randonneurs Srpska / BiH'});
  }
  const slovenianPermanents=slovenianPermanentFinishes(hrStats.feed?.permanents?.SI?.routes||[]);
  const foreign=RC_ABROAD.concat(regional,slovenianPermanents);
  personalView.index=makePersonalIndex(events,foreign,attempts);
  return personalView.index;
}

function makePersonalIndex(events,foreign,attempts) {
  const riders=riderSeason(events,foreign,'');
  for (const [key,items] of attempts) {
    if (!riders.has(key)) riders.set(key,{name:items[0].name,key,rides:[],ultraRides:[]});
  }
  const choices=[...riders.values()].map(({key,name})=>({key,name,search:hrSearchText(name)}))
    .sort((a,b)=>a.name.localeCompare(b.name,'hr'));
  return {feed:hrStats.feed,events,foreign,riders,choices,attempts};
}

// Some sources use the registration day for the 2025 B-HARD and others the start day.
function personalFinishKey(name,country,date,km,title) {
  if (country==='BA' && km===1200 && date==='2025-06-13' && /b[ -]?hard/i.test(title)) date='2025-06-14';
  return JSON.stringify([hrRiderName(name).toLocaleLowerCase('hr'),country,date,km]);
}

let publishedIndex=null;
function publishedPersonalRider(name=state.prefs.statisticsRider || '') {
  return personalPublishedDirectory().riders.get(hrRiderName(name).toLocaleLowerCase('hr'));
}
function personalPublishedDirectory() {
  const base=personalDirectory();
  if (publishedIndex?.base===base) return publishedIndex.index;
  const seen=new Set();
  for (const rider of base.riders.values()) {
    for (const ride of rider.rides) {
      if (['brm','lrm','fleche'].includes(ride.kind)) {
        const distance=ride.kind==='fleche'?'fleche':ride.km;
        const country=ride.kind==='fleche'?ride.organizerCountry||ride.country:ride.startCountry||ride.country;
        seen.add(personalFinishKey(rider.name,country,ride.date,distance,ride.title));
      }
    }
  }
  const events=[...base.events], foreign=[...base.foreign];
  const sheets=[...countrySheets('BA'),...Object.keys(regionalArchive.events).flatMap(countrySheets),...regionalArchive.croatianStarts];
  for (const sheet of sheets) {
    const {date,country,km,town,source,sourceReference,originalDate,rc12Month,homologationsChecked}=sheet;
    const kind=sheet.kind||(km>=1200?'lrm':'brm');
    const verified=new Set((sheet.homologatedRiders||[]).map(hrRiderName));
    const domestic=[];
    for (const [rawName,time] of sheet.riders) {
      if (!bihIsFinish(time)) continue;
      // The BiH archive distinguishes a local namesake and “Darko Kos HR”.
      // The two Brčko spellings also await confirmation for this particular finish.
      if ((country==='BA' && ['Darko Kos','Darko Kos HR'].includes(rawName)) ||
          (country==='BA' && date==='2025-09-20' && rawName==='Aleksandar Novičić')) continue;
      const name=hrRiderName(rawName);
      const key=personalFinishKey(name,country,date,kind==='fleche'?'fleche':km,town);
      if (seen.has(key)) continue;
      seen.add(key);
      const homologated=sheet.homologated || verified.has(name);
      if (country==='HR') domestic.push({name,km,time,homologated});
      else foreign.push({name,year:Number(date.slice(0,4)),date,originalDate,rc12Month,country,km,kind,title:town,time:time==='FIN'?'':time,homologated,homologationsChecked,
        resultSource:source,sourceReference:sourceReference||(source?'':'Zbirna statistika Randonneurs Srpska/BiH')});
    }
    if (domestic.length) events.push({date,originalDate,rc12Month,title:town,url:source,kind,km,riders:domestic});
  }
  const index=makePersonalIndex(events,foreign,base.attempts);
  publishedIndex={base,index};
  return index;
}

function personalMatches() {
  const query=hrSearchText(hrRiderName(personalView.query));
  if (!query) return '';
  const terms=query.split(' ');
  const matches=personalPublishedDirectory().choices.filter(r=>terms.every(term=>r.search.includes(term)));
  if (!matches.length) return '<p role="status">'+(hrStats.loading && !hrStats.feed ?
    t('Učitavanje objavljenih rezultata…','Loading published results…') :
    t('Za taj upit nema vozača u dostupnim rezultatima. Pokušaj samo s prezimenom.','No rider found in the available results. Try just the surname.'))+'</p>';
  const hint=matches.length>12?'<p class="muted">'+t('Prikazano je prvih 12 podudaranja. Upiši još slova za uži izbor.','Showing the first 12 matches. Type more letters to narrow the list.')+'</p>':'';
  return '<div class="personal-matches">'+matches.slice(0,12).map(r=>
    '<button type="button" class="tool" data-personal-rider="'+esc(r.key)+'">'+esc(r.name)+'</button>').join('')+'</div>'+hint;
}

function personalRiderPicker(rider) {
  const saved=state.prefs.statisticsRider;
  const editing=personalView.editing || !rider;
  let html='<section class="panel personal-profile">';
  if (editing) {
    html+=field(t('Upiši svoje ime ili prezime','Enter your first or last name'),
      input('personal-rider-search',personalView.query,'search','autocomplete="off" aria-controls="personal-matches"'))+
      '<div id="personal-matches">'+personalMatches()+'</div>';
    if (saved && !rider) html+='<p role="status">'+esc(saved)+' · '+t('Čeka se podudaranje u dostupnim rezultatima.','Waiting for a match in the available results.')+'</p>';
  } else {
    html+='<strong>'+riderNameWithCountry(rider.name)+'</strong>';
  }
  if (saved) {
    html+='<div class="profile-actions">';
    if (rider && editing)
      html+=actionButton('personal-cancel',t('Odustani od promjene','Cancel change'),'switch');
    if (rider && !editing) {
      html+=actionButton('personal-change',t('Promijeni vozača','Change rider'),'switch')+
        '<a class="ui-action ui-action-primary" data-award-candidate="'+esc(rider.name)+'" href="?priznanja=obrasci">'+
        actionLabel('form',t('Obrasci za priznanja','Award applications'))+'</a>';
    }
    html+=actionButton('personal-clear',t('Ukloni odabir','Clear selection'),'close')+'</div>';
  }
  if (saveError) html+='<p role="status">'+t('Preglednik nije mogao spremiti odabir na ovom uređaju.','The browser could not save the selection on this device.')+'</p>';
  html+='</section>';
  return html;
}

function publishedPersonalStats(year=personalView.year) {
  const index=personalPublishedDirectory();
  const rider=publishedPersonalRider();
  personalView.report=null;
  let html=personalRiderPicker(rider);
  if (!rider || personalView.editing) return html;

  const rides=[...rider.rides,...rider.ultraRides];
  const attempts=index.attempts.get(rider.key) || [];
  const years=[...new Set([...rides,...attempts].map(r=>String(r.year)))].sort().reverse();
  if (year && !years.includes(year)) years.unshift(year);
  const report=year?riderSeason(index.events,index.foreign,year).get(rider.key):(rides.length?rider:null);
  html+='<div class="personal-report-controls"><label class="field" for="personal-stat-year">'+
    t('Kalendarska godina','Calendar year')+'</label><div class="personal-report-actions">'+
    sel('personal-stat-year',[['',t('Sve godine','All years')],...years.map(y=>[y,y])],year);
  if (report) html+=actionButton('personal-report-csv',t('Izvezi objavljene rezultate CSV','Export published results CSV'),'download')+seasonReportButton('published');
  html+='</div></div>';
  const listed=attempts.filter(r=>!year || String(r.year)===year);
  const attemptList=listed.length?'<details class="panel"><summary>'+t('DNS i DNF','DNS and DNF')+' ('+listed.length+')</summary>'+
    hrTable([t('Datum','Date'),t('Vožnja','Ride'),t('Ishod','Outcome')],
      listed.map(r=>[esc(fullDate(r.date)),link(r.resultSource,r.title) || esc(r.title),r.status]))+'</details>':'';
  if (!report) return html+attemptList+'<p role="status">'+t('Za odabranu godinu nema objavljenih vožnji.','No published rides for the selected year.')+'</p>';
  personalView.report={rider:report,year};
  return html+riderReport(report,year,true)+attemptList;
}

function renderPersonalStatistics() {
  const mode=personalSource();
  const modes=[['published',t('Objavljeni rezultati','Published results')],['log',t('Moja evidencija','My log')]];
  const header='<h2>'+t('Osobna statistika','Personal statistics')+'</h2>'+
    '<div class="hr-views" role="group" aria-label="'+t('Izvor statistike','Statistics source')+'">'+
    modes.map(([key,label])=>'<button type="button" class="ui-action" data-personal-source="'+key+'" aria-pressed="'+
      (mode===key)+'">'+actionLabel(key==='published'?'chart':'form',label)+'</button>').join('')+'</div>';
  if (mode==='published') {
    $('other').innerHTML=header+publishedPersonalStats();
  } else {
    const rides=completed();
    $('other').innerHTML=header+(rides.length ? renderLogStatistics() : '')+localResultsHtml(rides);
  }
}

function exportPersonalReport() {
  const selected=personalView.report;
  if (!selected) return;
  const {rider,year}=selected;
  const rides=[...rider.rides,...rider.ultraRides].sort((a,b)=>String(a.date||a.year).localeCompare(String(b.date||b.year)));
  const bibHeading=rides.some(r=>r.bib) ? t('Startni broj','Bib number') : t('Startni broj PBP-a','PBP bib number');
  const rows=[t(['Vozač','Godina','Start','Završetak','Država','Vožnja','Vrsta','km','Homologacija','Vrijeme','Izvor',bibHeading],
    ['Rider','Year','Start','Finish','Country','Ride','Type','km','Homologation','Elapsed time','Source',bibHeading])];
  const hasArchiveRefs=rides.some(r=>r.archiveRef);
  if (hasArchiveRefs) rows[0].push(t('Arhivska oznaka','Archive ID'));
  const showStart=rides.some(r=>brevetStatisticsCountry(r)!==(r.startCountry||r.country));
  if (showStart) rows[0].push(t('Država starta','Start country'));
  for (const r of rides) {
    const {url,reference}=rcRideSource(r,t('str.','p.'));
    rows.push([rider.name,r.year,r.date,r.endDate,(r.startCountry||r.country)==='ME'?brevetStatisticsCountry(r):r.country,r.title,r.kind,r.km,publicResultStatus(r),r.time,url || reference,rideBib(r) || '']);
    if (hasArchiveRefs) rows[rows.length-1].push(r.archiveRef || '');
    if (showStart) rows[rows.length-1].push(r.startCountry||r.country||'');
  }
  download('Randonneur_'+rider.name+'_'+(year||'sve')+'.csv','\ufeff'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}

document.addEventListener('input',ev=>{
  if (ev.target.id!=='personal-rider-search') return;
  personalView.query=ev.target.value;
  $('personal-matches').innerHTML=personalMatches();
});
document.addEventListener('change',ev=>{
  if (ev.target.id!=='personal-stat-year') return;
  if (tab==='results') resultsYear=ev.target.value;
  else personalView.year=ev.target.value;
  redrawPersonalView();
  $('personal-stat-year')?.focus({preventScroll:true});
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if (!b) return;
  if (b.dataset.resultsView) {
    resultsView=b.dataset.resultsView;
    renderResultsSection();
    document.querySelector('[data-results-view="'+resultsView+'"]').focus({preventScroll:true});
    return;
  }
  if (b.dataset.personalSource) {
    personalView.source=b.dataset.personalSource;
  } else if (b.dataset.personalRider) {
    const rider=personalPublishedDirectory().riders.get(b.dataset.personalRider);
    if (!rider) return;
    if (state.prefs.statisticsRider) personalView.year='';
    resultsYear='';
    awardForms.selectCandidate(rider.name);
    state.prefs.statisticsRider=rider.name;
    save();
    personalView.editing=false;
    personalView.query='';
  } else if (b.id==='personal-change' || b.id==='personal-cancel') {
    personalView.editing=b.id==='personal-change';
    personalView.query='';
  } else if (b.id==='personal-clear') {
    resultsYear='';
    awardForms.selectCandidate('');
    delete state.prefs.statisticsRider;
    save();
    personalView.editing=false;
    personalView.query='';
    personalView.year='';
  } else if (b.id==='personal-report-csv') {
    exportPersonalReport();
    return;
  } else return;
  redrawPersonalView();
  const focus=b.dataset.personalSource?document.querySelector('[data-personal-source="'+b.dataset.personalSource+'"]'):
    $('personal-rider-search') || $('rider-summary-title');
  focus?.focus({preventScroll:true});
});
