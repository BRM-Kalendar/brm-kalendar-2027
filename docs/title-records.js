// Club awards and annual records are published snapshots, independent of calculated qualifications.
const recordView = { country: 'HR', title: 'sr', board: 'kmMen', year: '', boardYear: '', qualified: false, rc12Overview: false };
const rcStatisticsSource = 'https://randonneurscroatie.hr/statistike-za-2025/';
const regionalAwardSources = {
  BA:'https://www.randonneurs-srpska-bih.com/rezultati',
  SI:'https://www.randonneurs.si/super-randonneur/',
  RS:'https://www.randonneurs-serbia.rs/',
  MK:'https://www.facebook.com/RandonneursMacedonia/'
};
// Published in the Slovenian organiser's 2026 Super Randonneur register.
const slovenianSR2026 = [
  ['Andrej Zaman',2],['Anže Račič',1],['Hrvoje Pezelj',1],['Marjan Godar',1],
  ['Matej Grum',1],['Matjaž Kobal',1],['Srečko Likar',1],['Zvonimir Knežević',1]
];

function recordTitleNames() {
  return {sr: 'Super Randonneur', rc12: 'RC12', r5000: 'Randonneur 5000', r10000: 'Randonneur 10000'};
}

function recordBoardNames() {
  return {
    kmMen: t('Rekorderi po homologiranim kilometrima u godini', 'Men’s annual homologated kilometres'),
    kmWomen: t('Rekorderke po homologiranim kilometrima u godini', 'Women’s annual homologated kilometres'),
    srCount: t('Hrvatski randoneri s najviše Super Randonneur titula', 'Croatian riders with the most Super Randonneur titles'),
    starts: t('Top 10 po broju nastupa u godini', 'Top 10 single-season finish counts'),
    finishMen: t('Top 10 hrvatskih randonera s najviše završenih breveta', 'Top 10 Croatian men by career finishes'),
    finishWomen: t('Top 10 hrvatskih randonerki s najviše završenih breveta', 'Top 10 Croatian women by career finishes'),
    eventAttendance: t('Breveti Randonneurs Croatie s rekordnim brojem nastupa', 'Randonneurs Croatie brevets with record attendance'),
    participationFrequency: t('Učestalost nastupa hrvatskih randonneura', 'Participation frequency of Croatian riders')
  };
}

// Accept current links and bookmarks shared before this view moved out of Statistics.
function readAwardsLink(params) {
  const view=params.get('priznanja') || params.get('prikaz');
  if(view==='obrasci'){awardsView='forms';return true;}
  if (view==='medalje' || view==='permanent-medalje') {
    awardsView='medals';
    return true;
  }
  if (params.get('planiranje')==='priznanja' || view==='napredak') {
    awardsView='progress';
    const anchor=location.hash.slice(1);
    if (['sr','rc12','r5000','r10000','pbp'].includes(anchor)) pendingAwardAnchor=anchor;
    return true;
  }
  if (!['titule','rekordi','serije','rc12'].includes(view) && params.get('statistika')!=='titule') return false;
  const year=params.get('godina'), title=params.get('titula'), board=params.get('poredak');
  const country=(params.get('drzava')||'').toUpperCase();
  if (['titule','rekordi'].includes(view) && Object.hasOwn(regionalAwardSources,country)) recordView.country=country;
  const selectedYear=/^\d{4}$/.test(year) && Number(year)>=2007 && Number(year)<=new Date().getFullYear() ? year : '';
  if (view==='serije' || view==='rc12') {
    recordView.title=view==='rc12'?'rc12':'sr';
    recordView.qualified=true;
    recordView.rc12Overview=view==='rc12' && params.get('pregled')==='ispunjeni';
    recordView.year=view==='rc12' && selectedYear<'2024' ? '' : selectedYear;
  } else {
    if (Object.hasOwn(rcPublishedTitles,title)) recordView.title=title;
    if (Object.hasOwn(recordBoardNames(),board)) recordView.board=board;
    if (view==='rekordi' || Object.hasOwn(recordBoardNames(),board)) {
      awardsView='records';
      recordView.boardYear=selectedYear;
    } else recordView.year=selectedYear;
  }
  return true;
}

function recordSelect(id, label, options, value) {
  return '<label>'+esc(label)+'<select id="'+id+'">'+Object.entries(options).map(([key,text])=>
    '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
}

function recordYearFilter(years, year, singleYear=false, label=t('Godina','Year')) {
  const available = [...new Set(years)].sort().reverse();
  const last = Math.max(new Date().getFullYear(), Number(available[0]), Number(year));
  const first = Math.min(Number(available.at(-1)), Number(year || available.at(-1)));
  const options = Array.from({length:last-first+1}, (_,i)=>String(last-i));
  return {year, html:'<label>'+label+'<select id="records-year">'+
    (singleYear?'':'<option value=""'+(year===''?' selected':'')+'>'+t('Sve godine','All years')+'</option>')+
    options.map(y=>'<option'+(year===y?' selected':'')+'>'+esc(y)+'</option>').join('')+'</select></label>'};
}

function recordYearbookLink(pages) {
  return link(rcStatisticsSource, t('Statistike RC-a za 2025., str. ', 'RC statistics for 2025, pp. ')+pages);
}

function publishedTitleTable(kind, year) {
  const rows = rcPublishedTitles[kind].filter(([y])=>!year || y===year)
    .map(([y,name])=>[y,hrRiderName(name)])
    .sort(([a,n],[b,m])=>b.localeCompare(a)||n.localeCompare(m,'hr'));
  const official = link(seriesRules,t('Službeni popis RC-a','Official RC list'));
  const sources = kind==='sr' ? official+' · '+recordYearbookLink('5–10') : official;
  if (kind==='rc12' && rows.length) {
    const awards=rc12AwardEntries().filter(a=>!year || a.year===year)
      .sort((a,b)=>b.year.localeCompare(a.year)||a.name.localeCompare(b.name,'hr'));
    return '<p>'+t('Objavljene titule','Published awards')+' · <strong>'+fmt(rows.length)+'</strong></p>'+
      '<p>'+t('Prema odobrenom zahtjevu odaberi početni mjesec ranije serije. Taj se unos sprema na ovom uređaju.',
        'Use the approved application to enter the first month of a previous series. This entry is saved on this device.')+'</p>'+
      hrTable([t('Godina dodjele','Award year'),t('Ime i prezime','Rider'),t('Razdoblje priznanja','Award period')],
        awards.map(a=>[esc(a.year),esc(a.name),rc12AwardPeriodField(a)]),{numbered:true})+
      '<p class="muted">'+official+'</p>';
  }
  return (rows.length ? '<p>'+t('Objavljene titule','Published awards')+' · <strong>'+fmt(rows.length)+'</strong></p>'+
    hrTable([t('Godina','Year'),t('Ime i prezime','Rider')],rows.map(([y,n])=>[esc(y),esc(n)]),{numbered:true}) :
    '<p role="status">'+t('U preuzetim popisima RC-a nema objavljenih dobitnika za ovu godinu.',
      'The published RC lists in this edition contain no recipients for this year.')+'</p>')+
    '<p class="muted">'+sources+'</p>'+
    (['r5000','r10000'].includes(kind) ? '<a href="?priznanja=napredak#'+kind+'">'+
      t('Moj napredak i zahtjev za medalju','My progress and medal application')+'</a>' : '');
}

function rc12AwardPeriodField(award) {
  if (award.publishedStart) return esc(seriesLabel(award.start)+' – '+seriesLabel(award.end));
  const latest=seriesMonth([award.year+'-12',today.slice(0,7)].sort()[0],-11);
  const others=rc12AwardEntries().filter(a=>a.id!==award.id && a.name===award.name && a.start);
  const options=[['',t('Potrebna provjera','Review needed')]];
  for(let m='2024-01';m<=latest;m=seriesMonth(m,1)){
    const end=seriesMonth(m,11);
    if (!others.some(a=>a.start<=end && a.end>=m)) options.push([m,seriesLabel(m)+' – '+seriesLabel(end)]);
  }
  return '<select aria-label="'+esc(t('Razdoblje priznanja','Award period')+' · '+award.name+' · '+award.year)+'" data-rc12-award="'+esc(award.id)+'">'+
    options.map(([m,label])=>opt(m,label,award.start)).join('')+'</select>';
}

function recordTable(board, year) {
  const name = t('Ime i prezime','Rider'), rank = t('Mjesto','Rank');
  let headers, rows = [], source, note = '';
  if (board==='kmMen' || board==='kmWomen') {
    headers = [t('Godina','Year'),rank,name,'km'];
    source = recordYearbookLink(board==='kmMen'?'1–2':'3–4');
    const annual = rcPublishedRecords[board];
    for (const y of Object.keys(annual).sort().reverse()) {
      if (year && year!==y) continue;
      const ranked = hrRankedRiders(annual[y].map(([n,km])=>({name:hrRiderName(n),km})),'km');
      rows.push(...ranked.map(r=>[esc(y),fmt(r.rank)+'.',esc(r.name),fmt(r.km)]));
    }
  } else if (board==='eventAttendance') {
    headers = [t('Nazivna duljina','Nominal distance'),t('Nastupilo','Starters'),t('Datum','Date'),t('Brevet','Brevet')];
    rows = rcPublishedRecords.eventAttendance.map(([km, starters, date, title]) =>
      [fmt(km)+' km',fmt(starters),esc(fullDate(date)),esc(title)]);
    source = recordYearbookLink('19');
  } else if (board==='participationFrequency') {
    const {atLeastOnce, atLeastTwice, byBrevet} = rcPublishedRecords.participationFrequency;
    note = t(
      'Na brevetima RC-a barem jednom nastupilo je '+fmt(atLeastOnce)+' osoba iz Hrvatske, a dva ili više puta '+fmt(atLeastTwice)+'.',
      fmt(atLeastOnce)+' riders from Croatia started at least one RC brevet, and '+fmt(atLeastTwice)+' started two or more.'
    );
    headers = [t('Duljina ili vrsta breveta','Distance or brevet type'),t('Barem jedan nastup','At least one start'),t('Dva ili više nastupa','Two or more starts')];
    rows = byBrevet.map(([brevet, once, twice]) =>
      [typeof brevet==='number' ? fmt(brevet)+' km' : esc(brevet==='PSR' ? 'PSR (Permanent Super Randonneur)' : brevet),fmt(once),fmt(twice)]);
    source = recordYearbookLink('19');
  } else if (board==='srCount') {
    headers = [rank,name,t('SR titule','SR titles')];
    const byName = new Map();
    for (const [y,n] of rcPublishedTitles.sr) {
      const rider = hrRiderName(n);
      if (!byName.has(rider)) byName.set(rider,new Set());
      byName.get(rider).add(y);
    }
    const totals = Array.from(byName,([n,years])=>({name:n,count:years.size}));
    rows = hrRankedRiders(totals,'count').map(r=>[fmt(r.rank)+'.',esc(r.name),fmt(r.count)]);
    source = link(seriesRules,t('Službeni popis RC-a','Official RC list'))+' · '+recordYearbookLink('5–10');
  } else {
    const seasons = board==='starts';
    headers = seasons ? [rank,name,t('Godina','Year'),t('Nastupi','Finishes'),t('km po brevetu','km per brevet')] :
      [rank,name,t('Završeni breveti','Brevets finished')];
    if (seasons) note = t('Deset najboljih pojedinačnih sezona. Isti vozač može biti uvršten više puta.',
      'The ten best individual seasons. A rider may appear in more than one year.');
    source = recordYearbookLink(seasons?'17':'18');
    let position = 0, previous;
    for (const [index,entry] of rcPublishedRecords[board].entries()) {
      const value = seasons ? entry[2] : entry[1];
      if (value!==previous) position=index+1;
      previous=value;
      rows.push([fmt(position)+'.',esc(hrRiderName(entry[0])),...(seasons?[esc(entry[1])]:[]),fmt(value),...(seasons?[fmt(entry[3])]:[])]);
    }
  }
  return (note?'<p>'+esc(note)+'</p>':'')+(rows.length ? hrTable(headers,rows,{mobileLabels:board==='starts'}) :
    '<p role="status">'+t('Za ovu godinu još nema objavljenog poretka u evidenciji.','No published standings for this year are in the archive yet.')+'</p>')+
    '<p class="muted">'+source+'</p>';
}

function awardCountryControl() {
  return recordSelect('records-country',t('Država organizatora','Organiser country'),
    Object.fromEntries(regionCountries.map(code=>[code,rcCountry(code)])),recordView.country);
}

function renderRegionalTitleRecords(titles) {
  const country=recordView.country;
  const heading=titles?t('Titule','Titles'):t('Rekordi','Records');
  let filters=awardCountryControl(), content;
  if (titles) {
    const official=country==='SI'?'<h4>Super Randonneur · 2026.</h4>'+
      hrTable([t('Vozač','Rider'),t('Serije','Series')],slovenianSR2026.map(([name,count])=>[esc(name),fmt(count)]),{numbered:true}):
      '<p role="status">'+t('Službeni popisi dobitnika za ovu državu još nisu uneseni.',
        'Official award lists for this country have not been added yet.')+'</p>';
    content=official+'<div class="row">'+
      actionLink(regionalAwardSources[country],t('Stranica organizatora','Organiser website'),'external')+
      '<a class="ui-action" href="?priznanja=obrasci">'+actionLabel('form',t('Obrasci za priznanja','Award applications'))+'</a></div>';
  } else {
    const archive=country==='BA'?bihArchiveEvents:countrySheets(country);
    const years=regionalYears(archive);
    if (years.length) filters+=recordYearFilter(years,recordView.boardYear).html;
    const totals=new Map();
    for (const event of archive) {
      if (event.date>today || event.km<200 || recordView.boardYear && !event.date.startsWith(recordView.boardYear)) continue;
      const riders=new Set(event.riders.filter(([,time])=>bihIsFinish(time)).map(([name])=>hrRiderName(name)));
      for (const name of riders) {
        const key=name.toLocaleLowerCase('hr');
        const row=totals.get(key)||{name,count:0,km:0};
        row.count++;
        row.km+=event.km;
        totals.set(key,row);
      }
    }
    const rows=hrRankedRiders(totals.values(),'count').slice(0,10)
      .map(row=>[fmt(row.rank)+'.',esc(row.name),fmt(row.count),fmt(row.km)]);
    const scope=Object.keys(regionalScopes).find(key=>regionalScopes[key]===country);
    const scopeUrl='?statistika='+scope+'&amp;godina='+esc(recordView.boardYear||'sve');
    content='<h4>'+t('Poredak prema dostupnim rezultatima','Standings from available results')+'</h4>'+
      '<p class="muted">'+t('Zbroj potvrđenih završetaka na brevetima od najmanje 200 km u evidenciji odabrane države.',
        'Recorded finishes on brevets of at least 200 km in the selected country’s archive.')+'</p>'+
      (rows.length?hrTable([t('Mjesto','Rank'),t('Vozač','Rider'),t('Završeci','Finishes'),'km'],rows):
        '<p role="status">'+t('Za ovu godinu još nema završetaka u evidenciji.','No finishes are recorded for this year yet.')+'</p>')+
      '<p><a href="'+scopeUrl+'">'+t('Pogledaj završne liste','View finish lists')+'</a></p>';
  }
  $('other').innerHTML='<section class="panel rc-records"><div class="hr-rank-filters">'+filters+'</div><h3>'+
    heading+' · '+esc(rcCountry(country))+'</h3>'+content+'</section>';
}

function renderTitleRecords() {
  const titles = awardsView==='titles';
  if (recordView.country!=='HR') {
    renderRegionalTitleRecords(titles);
    return;
  }
  const names = titles ? recordTitleNames() : recordBoardNames();
  const key = titles ? recordView.title : recordView.board;
  const series = titles && (key==='sr' || key==='rc12');
  const qualified = series && recordView.qualified;
  const overview=qualified && key==='rc12' && recordView.rc12Overview;
  const annual = key==='kmMen' || key==='kmWomen';
  const titleYears = titles ? rcPublishedTitles[key].map(([y])=>y) : [];
  if (qualified && key==='sr') titleYears.push(...hrPublicEvents().map(e=>e.date.slice(0,4)), ...rcAbroadAwardEvents().map(e=>e.date.slice(0,4)));
  const manualYear=qualified && !overview;
  const yearLabel=overview?t('Godina završetka','Finish year'):manualYear && key==='rc12'?t('Godina početka','Starting year'):undefined;
  const filter = titles ? recordYearFilter(titleYears,manualYear ? seriesYear() : recordView.year,manualYear,yearLabel) :
    annual ? recordYearFilter(Object.keys(rcPublishedRecords[key]),recordView.boardYear) : null;
  const through = t('Zaključno s '+rcPublishedRecords.through+'. godinom', 'Through '+rcPublishedRecords.through);
  const modes=[['false',t('Službeni dobitnici','Official recipients'),'trophy']];
  if(key==='rc12') modes.push(['completed',t('Tko je ispunio uvjete?','Who has qualified?'),'check'],
    ['true',t('Provjeri razdoblje','Check a period'),'calendar']);
  else modes.push(['true',t('Tko je ispunio uvjete?','Who has qualified?'),'check']);
  const mode=overview?'completed':String(qualified);
  const switches = series ? '<div class="hr-views" role="group" aria-label="'+t('Pregled titule','Title view')+'">'+
    modes.map(([value,label,icon])=>'<button type="button" class="ui-action" data-qualified="'+value+'" aria-pressed="'+
      (value===mode)+'">'+actionLabel(icon,label)+'</button>').join('')+'</div>' : '';
  $('other').innerHTML = '<section class="panel rc-records'+(key==='starts'?' rc-best-seasons':'')+'">'+
    '<div class="hr-rank-filters">'+awardCountryControl()+recordSelect(titles?'records-title':'records-board',titles?t('Titula','Title'):t('Poredak','Standings'),names,key)+
    (filter?.html||'')+'</div><h3>'+esc(names[key])+'</h3>'+switches+
    (!filter?'<p class="muted">'+esc(through)+'</p>':'')+
    (overview?rc12OverviewPanel(filter.year):qualified?seriesPanel(key,filter.year):titles?
      publishedTitleTable(key,filter.year):recordTable(key,filter?.year))+'</section>';
  if(overview) renderRC12Overview();
  else if(qualified) renderQualifications();
}

document.addEventListener('click',event=>{
  const button = event.target.closest('[data-qualified]');
  if (!button) return;
  const mode=button.dataset.qualified;
  recordView.qualified=mode!=='false';
  recordView.rc12Overview=mode==='completed';
  if (recordView.title==='rc12') seriesState.startMonth='';
  renderAwardsSection();
  document.querySelector('[data-qualified="'+mode+'"]')?.focus({preventScroll:true});
});
document.addEventListener('change',event=>{
  if (event.target.id==='records-country') {
    recordView.country=event.target.value;
    recordView.qualified=false;
    recordView.rc12Overview=false;
    recordView.boardYear='';
    recordView.year='';
    renderAwardsSection();
    $('records-country')?.focus({preventScroll:true});
    return;
  }
  const awardId=event.target.dataset.rc12Award;
  if (awardId) {
    const previous=state.prefs.rc12AwardStarts, starts={...previous};
    if (event.target.value) starts[awardId]=event.target.value;
    else delete starts[awardId];
    state.prefs.rc12AwardStarts=starts;
    const saved=save();
    if (!saved) state.prefs.rc12AwardStarts=previous;
    renderAwardsSection();
    const picker=document.querySelector('[data-rc12-award="'+CSS.escape(awardId)+'"]');
    if (!saved) picker?.insertAdjacentHTML('afterend','<p role="alert">'+t('Razdoblje nije spremljeno. Preglednik ne dopušta lokalno spremanje.','Period could not be saved. Local storage is unavailable.')+'</p>');
    picker?.focus({preventScroll:true});
    return;
  }
  const field = {'records-title':'title','records-board':'board','records-year':awardsView==='records'?'boardYear':'year'}[event.target.id];
  if (!field) return;
  recordView[field]=event.target.value;
  if (field==='title') {
    recordView.qualified=false;
    recordView.rc12Overview=false;
    recordView.year='';
  }
  if (field==='board') recordView.boardYear='';
  if (field==='title' || field==='year') seriesState.startMonth='';
  renderAwardsSection();
  $(event.target.id)?.focus({preventScroll:true});
});
