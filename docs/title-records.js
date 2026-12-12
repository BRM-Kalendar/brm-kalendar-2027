// Club awards and annual records are published snapshots, independent of calculated qualifications.
const recordView = { country: 'HR', title: 'sr', board: 'kmMen', year: '', boardYear: '', distance:'200', places:'3', qualified: false, rc12Overview: false };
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
    fastest: t('Najbrže završene vožnje', 'Fastest completed rides'),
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
  if(view==='obrasci'){awardsView='forms';pendingRC12Form=params.get('titula')==='rc12';return true;}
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
    if (board==='fastest') {
      const km=params.get('km');
      if (hrClasses.includes(Number(km))) recordView.distance=km;
    }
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
      '<p>'+t('Evidentirana razdoblja koriste se pri provjeri sljedeće serije. Ako nedostaje podatak ili je razdoblje pogrešno, odaberi Pošalji ispravak uz dobitnika.',
        'The recorded periods are used when checking a later series. If a period is missing or incorrect, select Send correction next to the rider.')+'</p>'+
      hrTable([t('Godina dodjele','Award year'),t('Ime i prezime','Rider'),t('Razdoblje priznanja','Award period')],
        awards.map(a=>[esc(a.year),esc(a.name),rc12AwardPeriodCell(a)]),{numbered:true})+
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

function rc12AwardPeriodCell(award) {
  const period=award.start ? seriesLabel(award.start)+' – '+seriesLabel(award.end) :
    t('Potrebna provjera','Review needed');
  const caption=t('Pošalji ispravak','Send correction');
  const subject=t('Randonneur Kalendar - ispravak razdoblja RC12','Randonneur Kalendar - RC12 period correction');
  const body=[
    t('Ime i prezime: ','Rider: ')+award.name,
    t('Godina dodjele: ','Award year: ')+award.year,
    t('Prikazano razdoblje: ','Displayed period: ')+period,
    '',
    t('Ispravno razdoblje (od mjeseca i godine do mjeseca i godine): ','Correct period (start month and year to end month and year): '),
    t('Izvor ili napomena: ','Source or note: ')
  ].join('\r\n');
  const link=contactEmailLink(caption,subject,body);
  link.classList.remove('ui-action-primary');
  link.setAttribute('aria-label',caption+' · '+award.name+' · '+award.year);
  const local=award.local ? '<small class="muted">'+t('Lokalni unos','Saved on this device')+'</small>' : '';
  return '<div class="rc12-award-period"><span>'+esc(period)+'</span>'+local+link.outerHTML+'</div>';
}

function fastestFinishRows(events,distance) {
  const best=new Map();
  for (const event of events) {
    if (event.kind!=='brm' || event.pending || event.date>today || (event.country && event.country!=='HR')) continue;
    for (const rider of event.riders) {
      if (rider.km!==distance || rider.nonAcpSource || /^(DNF|DNS|DQ|DSQ|OTL)$/i.test(String(rider.status||'').trim())) continue;
      const seconds=timeSeconds(rider.time);
      if (!(seconds>0)) continue;
      const name=hrRiderName(rider.name), key=name.toLocaleLowerCase('hr');
      if (!key) continue;
      const previous=best.get(key);
      if (!previous || seconds<previous.seconds || (seconds===previous.seconds && event.date<previous.date)) {
        best.set(key,{name,seconds,date:event.date,title:event.title||event.place,url:rider.resultSource||event.url});
      }
    }
  }
  const rows=[...best.values()].sort((a,b)=>a.seconds-b.seconds || a.name.localeCompare(b.name,'hr'));
  let rank=0;
  return rows.map((row,index)=>{
    if (!index || row.seconds!==rows[index-1].seconds) rank=index+1;
    return {...row,rank};
  });
}

function renderFastestRecords(names) {
  const rows=fastestFinishRows(hrPublicEvents(),Number(recordView.distance));
  const shown=rows.filter(row=>row.rank<=Number(recordView.places));
  const filters=awardCountryControl()+recordSelect('records-board',t('Poredak','Standings'),names,'fastest')+
    field(t('Nazivna duljina','Nominal distance'),sel('records-distance',hrClasses.map(km=>[km,km+' km']),recordView.distance))+
    field(t('Prikaži','Show'),sel('records-places',[
      ['3',t('Prva 3 mjesta','Top 3 places')],['10',t('Prvih 10 mjesta','Top 10 places')]
    ],recordView.places));
  const contents=shown.length?hrTable([t('Mjesto','Place'),t('Ime i prezime','Rider'),t('Vrijeme','Elapsed time'),t('Brevet','Brevet'),t('Datum','Date'),t('Izvor','Source')],
    shown.map(r=>[r.rank+'.',esc(r.name),esc(timeLabel(r.seconds)),esc(r.title),esc(fullDate(r.date)),
      actionLink(r.url,t('Završna lista','Finish sheet'),'external') || '—']),{mobileLabels:true,layout:'fastest'}):
    '<p role="status">'+t('Za tu duljinu nema završenih BRM vožnji s upisanim vremenom.','No BRM finishes with a recorded time for this distance.')+'</p>';
  $('other').innerHTML='<section class="panel rc-records"><div class="hr-rank-filters">'+filters+'</div><h3>'+esc(names.fastest)+'</h3><p>'+
    t('Najbolje vrijeme svakog vozača na hrvatskim BRM brevetima odabrane duljine, prema dostupnim završnim listama. Jednaka vremena dijele mjesto.',
      'Each rider’s best time on Croatian BRM brevets of the selected distance, from the available finish sheets. Equal times share a place.')+
    '</p>'+contents+'</section>';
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
      '<a class="ui-action ui-action-primary" href="?priznanja=obrasci">'+actionLabel('form',t('Obrasci za priznanja','Award applications'))+'</a></div>';
  } else {
    const archive=countrySheets(country);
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
  if (!titles && key==='fastest') {
    renderFastestRecords(names);
    return;
  }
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
  const field = {'records-distance':'distance','records-places':'places','records-title':'title','records-board':'board','records-year':awardsView==='records'?'boardYear':'year'}[event.target.id];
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
