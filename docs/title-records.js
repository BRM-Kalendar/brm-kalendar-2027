// Club awards and annual records are published snapshots, independent of calculated qualifications.
const recordView = { title: 'sr', board: 'kmMen', year: '', boardYear: '', qualified: false };
const rcStatisticsSource = 'https://randonneurscroatie.hr/statistike-za-2025/';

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
  if (view==='medalje' || view==='permanent-medalje') {
    awardsView=view==='medalje'?'medals':'permanent';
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
  const selectedYear=/^\d{4}$/.test(year) && Number(year)>=2007 && Number(year)<=new Date().getFullYear() ? year : '';
  if (view==='serije' || view==='rc12') {
    recordView.title=view==='rc12'?'rc12':'sr';
    recordView.qualified=true;
    recordView.year=selectedYear;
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

function recordYearFilter(years, year, singleYear=false) {
  const available = [...new Set(years)].sort().reverse();
  const last = Math.max(new Date().getFullYear(), Number(available[0]), Number(year));
  const first = Math.min(Number(available.at(-1)), Number(year || available.at(-1)));
  const options = Array.from({length:last-first+1}, (_,i)=>String(last-i));
  return {year, html:'<label>'+t('Godina','Year')+'<select id="records-year">'+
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
  return (rows.length ? '<p>'+t('Objavljene titule','Published awards')+' · <strong>'+fmt(rows.length)+'</strong></p>'+
    hrTable([t('Godina','Year'),t('Ime i prezime','Rider')],rows.map(([y,n])=>[esc(y),esc(n)]),{numbered:true}) :
    '<p role="status">'+t('U preuzetim popisima RC-a nema objavljenih dobitnika za ovu godinu.',
      'The published RC lists in this edition contain no recipients for this year.')+'</p>')+
    '<p class="muted">'+sources+'</p>'+
    (['r5000','r10000'].includes(kind) ? '<a href="?priznanja=napredak#'+kind+'">'+
      t('Moj napredak i zahtjev za medalju','My progress and medal application')+'</a>' : '');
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

function renderTitleRecords() {
  const titles = awardsView==='titles';
  const names = titles ? recordTitleNames() : recordBoardNames();
  const key = titles ? recordView.title : recordView.board;
  const series = titles && (key==='sr' || key==='rc12');
  const qualified = series && recordView.qualified;
  const annual = key==='kmMen' || key==='kmWomen';
  const titleYears = titles ? rcPublishedTitles[key].map(([y])=>y) : [];
  if (qualified && key==='sr') titleYears.push(...hrPublicEvents().map(e=>e.date.slice(0,4)), ...rcAbroadAwardEvents().map(e=>e.date.slice(0,4)));
  const filter = titles ? recordYearFilter(titleYears,qualified ? seriesYear() : recordView.year,qualified) :
    annual ? recordYearFilter(Object.keys(rcPublishedRecords[key]),recordView.boardYear) : null;
  const through = t('Zaključno s '+rcPublishedRecords.through+'. godinom', 'Through '+rcPublishedRecords.through);
  const modes = series ? '<div class="hr-views" role="group" aria-label="'+t('Pregled titule','Title view')+'">'+
    [[false,t('Službeni dobitnici','Official recipients')],[true,t('Tko je ispunio uvjete?','Who has qualified?')]].map(([value,label])=>
      '<button type="button" data-qualified="'+value+'" aria-pressed="'+(value===qualified)+'">'+label+'</button>').join('')+'</div>' : '';
  $('other').innerHTML = '<section class="panel rc-records'+(key==='starts'?' rc-best-seasons':'')+'">'+
    '<div class="hr-rank-filters">'+recordSelect(titles?'records-title':'records-board',titles?t('Titula','Title'):t('Poredak','Standings'),names,key)+
    (filter?.html||'')+'</div><h3>'+esc(names[key])+'</h3>'+modes+
    (!filter?'<p class="muted">'+esc(through)+'</p>':'')+
    (qualified?seriesPanel(key,filter.year):titles?publishedTitleTable(key,filter.year):recordTable(key,filter?.year))+'</section>';
  if (qualified) renderQualifications();
}

document.addEventListener('click',event=>{
  const button = event.target.closest('[data-qualified]');
  if (!button) return;
  recordView.qualified=button.dataset.qualified==='true';
  renderAwardsSection();
  document.querySelector('[data-qualified="'+recordView.qualified+'"]')?.focus({preventScroll:true});
});
document.addEventListener('change',event=>{
  const field = {'records-title':'title','records-board':'board','records-year':awardsView==='records'?'boardYear':'year'}[event.target.id];
  if (!field) return;
  recordView[field]=event.target.value;
  if (field==='title') {
    recordView.qualified=false;
    recordView.year='';
  }
  if (field==='board') recordView.boardYear='';
  if (field==='title' || field==='year') seriesState.ending='';
  renderAwardsSection();
  $(event.target.id)?.focus({preventScroll:true});
});
