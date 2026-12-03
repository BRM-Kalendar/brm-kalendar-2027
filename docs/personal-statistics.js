/* Private selection of a rider in published results. The personal log remains independent. */
const personalView={source:'',year:'',editing:false,query:'',index:null,report:null};

function personalSource() {
  if (personalView.source) return personalView.source;
  return state.prefs.statisticsRider || !completed().length ? 'published' : 'log';
}

function personalDirectory() {
  if (personalView.index?.feed===hrStats.feed) return personalView.index;
  const events=hrPublicEvents();
  const riders=riderSeason(events,RC_ABROAD,'');
  const choices=[...riders.values()].map(({key,name})=>({key,name,search:hrSearchText(name)}))
    .sort((a,b)=>a.name.localeCompare(b.name,'hr'));
  personalView.index={feed:hrStats.feed,events,riders,choices};
  return personalView.index;
}

function personalMatches() {
  const query=hrSearchText(hrRiderName(personalView.query));
  if (!query) return '';
  const terms=query.split(' ');
  const matches=personalDirectory().choices.filter(r=>terms.every(term=>r.search.includes(term)));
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
    html+='<p>'+t('Upiši ime ili prezime i odaberi vozača. Aplikacija pamti odabir na ovom uređaju.',
      'Search by first or last name and select a rider. Your selection is saved on this device.')+'</p>'+
      field(t('Ime i prezime','Rider name'),input('personal-rider-search',personalView.query,'search','autocomplete="off" aria-controls="personal-matches"'))+
      '<div id="personal-matches">'+personalMatches()+'</div>';
    if (saved && !rider) html+='<p role="status">'+esc(saved)+' · '+t('Čeka se podudaranje u dostupnim rezultatima.','Waiting for a match in the available results.')+'</p>';
    if (rider) html+=btn('personal-cancel',t('Odustani od promjene','Cancel change'));
  } else {
    html+='<strong>'+esc(rider.name)+'</strong> '+btn('personal-change',t('Promijeni vozača','Change rider'));
  }
  if (saved) html+=btn('personal-clear',t('Ukloni odabir','Clear selection'));
  if (saveError) html+='<p role="status">'+t('Preglednik nije mogao spremiti odabir na ovom uređaju.','The browser could not save the selection on this device.')+'</p>';
  html+='</section>';
  return html;
}

function publishedPersonalStats() {
  const index=personalDirectory();
  const saved=state.prefs.statisticsRider || '';
  const rider=index.riders.get(hrRiderName(saved).toLocaleLowerCase('hr'));
  personalView.report=null;
  let html=personalRiderPicker(rider);
  if (!rider || personalView.editing) return html;

  const rides=[...rider.rides,...rider.ultraRides];
  const years=[...new Set(rides.map(r=>String(r.year)))].sort().reverse();
  const year=personalView.year;
  if (year && !years.includes(year)) years.unshift(year);
  const report=year?riderSeason(index.events,RC_ABROAD,year).get(rider.key):rider;
  html+='<div class="hr-filters">'+field(t('Kalendarska godina','Calendar year'),
    sel('personal-stat-year',[['',t('Sve godine','All years')],...years.map(y=>[y,y])],year));
  if (report) html+=btn('personal-report-csv',t('Izvezi objavljene rezultate CSV','Export published results CSV'))+' '+seasonReportButton('published');
  html+='</div>';
  if (!report) return html+'<p role="status">'+t('Za odabranu godinu nema objavljenih vožnji.','No published rides for the selected year.')+'</p>';
  personalView.report={rider:report,year};
  return html+riderReport(report,year);
}

function renderPersonalStatistics() {
  const mode=personalSource();
  const modes=[['published',t('Objavljeni rezultati','Published results')],['log',t('Moja evidencija','My log')]];
  const header='<h2>'+t('Osobna statistika','Personal statistics')+'</h2>'+
    '<div class="hr-views" role="group" aria-label="'+t('Izvor statistike','Statistics source')+'">'+
    modes.map(([key,label])=>'<button type="button" data-personal-source="'+key+'" aria-pressed="'+(mode===key)+'">'+label+'</button>').join('')+'</div>';
  if (mode==='published') {
    $('other').innerHTML=header+publishedPersonalStats();
  } else if (completed().length) {
    $('other').innerHTML=header+renderLogStatistics();
  } else {
    $('other').innerHTML=header+'<p>'+t('U osobnoj evidenciji još nema vožnji označenih kao odvožene. Za homologacije odaberi Objavljeni rezultati.','Your log has no rides marked as completed yet. Choose Published results to view homologations.')+'</p>'+
      '<button class="tool" type="button" data-tab="results">'+t('Otvori moje rezultate','Open my results')+'</button>';
  }
}

function exportPersonalReport() {
  const selected=personalView.report;
  if (!selected) return;
  const {rider,year}=selected;
  const rows=[t(['Vozač','Godina','Start','Završetak','Država','Vožnja','Vrsta','km','Homologacija','Vrijeme','Izvor','Startni broj PBP-a'],
    ['Rider','Year','Start','Finish','Country','Ride','Type','km','Homologation','Elapsed time','Source','PBP bib number'])];
  const rides=[...rider.rides,...rider.ultraRides].sort((a,b)=>String(a.date||a.year).localeCompare(String(b.date||b.year)));
  const hasArchiveRefs=rides.some(r=>r.archiveRef);
  if (hasArchiveRefs) rows[0].push(t('Arhivska oznaka','Archive ID'));
  for (const r of rides) {
    const source=r.url || r.resultSource || (r.bookYear && r.bookPage ?
      new URL('arhiva-rc/'+r.bookYear+'-homologirani-kilometri.pdf#page='+r.bookPage,location.href).href : r.source);
    rows.push([rider.name,r.year,r.date,r.endDate,r.country,r.title,r.kind,r.km,r.hom,r.time,source,r.pbpPlate || '']);
    if (hasArchiveRefs) rows[rows.length-1].push(r.archiveRef || '');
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
  personalView.year=ev.target.value;
  renderStatistics();
  $('personal-stat-year')?.focus({preventScroll:true});
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if (!b) return;
  if (b.dataset.personalSource) {
    personalView.source=b.dataset.personalSource;
  } else if (b.dataset.personalRider) {
    const rider=personalDirectory().riders.get(b.dataset.personalRider);
    if (!rider) return;
    if (state.prefs.statisticsRider) personalView.year='';
    state.prefs.statisticsRider=rider.name;
    save();
    personalView.editing=false;
    personalView.query='';
  } else if (b.id==='personal-change' || b.id==='personal-cancel') {
    personalView.editing=b.id==='personal-change';
    personalView.query='';
  } else if (b.id==='personal-clear') {
    delete state.prefs.statisticsRider;
    save();
    personalView.editing=false;
    personalView.query='';
    personalView.year='';
  } else if (b.id==='personal-report-csv') {
    exportPersonalReport();
    return;
  } else return;
  if (tab==='awards') renderAwardsSection(); else renderStatistics();
  const focus=b.dataset.personalSource?document.querySelector('[data-personal-source="'+b.dataset.personalSource+'"]'):
    $('personal-rider-search') || $('rider-summary-title');
  focus?.focus({preventScroll:true});
});
