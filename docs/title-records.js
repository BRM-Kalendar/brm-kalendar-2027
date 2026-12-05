// Club awards and annual records are published snapshots, independent of calculated qualifications.
const recordView = { section: 'titles', title: 'sr', board: 'kmMen', year: null };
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
    finishWomen: t('Top 10 hrvatskih randonerki s najviše završenih breveta', 'Top 10 Croatian women by career finishes')
  };
}

function recordSelect(id, label, options, value) {
  return '<label>'+esc(label)+'<select id="'+id+'">'+Object.entries(options).map(([key,text])=>
    '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
}

function recordYearFilter(years) {
  const available = [...new Set(years)].sort().reverse();
  const year = recordView.year ?? available[0];
  const last = Math.max(new Date().getFullYear(), Number(available[0]), Number(year));
  const first = Math.min(Number(available.at(-1)), Number(year || available.at(-1)));
  const options = Array.from({length:last-first+1}, (_,i)=>String(last-i));
  return {year, html:'<label>'+t('Godina','Year')+'<select id="records-year">'+
    '<option value=""'+(year===''?' selected':'')+'>'+t('Sve godine','All years')+'</option>'+
    options.map(y=>'<option'+(year===y?' selected':'')+'>'+esc(y)+'</option>').join('')+'</select></label>'};
}

function recordYearbookLink(pages) {
  return link(rcStatisticsSource, t('Statistike RC-a za 2025., str. ', 'RC statistics for 2025, pp. ')+pages);
}

function publishedTitleTable(kind, year) {
  const rows = rcPublishedTitles[kind].filter(([y])=>!year || y===year)
    .map(([y,name])=>[y,hrRiderName(name)])
    .sort(([a,n],[b,m])=>b.localeCompare(a)||n.localeCompare(m,'hr'));
  const series = kind==='sr' || kind==='rc12';
  const official = link(seriesRules,t('Službeni popis RC-a','Official RC list'));
  const sources = kind==='sr' ? official+' · '+recordYearbookLink('5–10') : official;
  const progress = series ? '<p><a href="?priznanja='+(kind==='sr'?'serije':'rc12')+(year?'&amp;godina='+year:'')+'">'+
    t('Provjeri ispunjene uvjete i pripremi zahtjev','Check qualifications and prepare an application')+'</a></p>' : '';
  return (rows.length ? '<p>'+t('Objavljene titule','Published awards')+' · <strong>'+fmt(rows.length)+'</strong></p>'+
    hrTable([t('Godina','Year'),t('Ime i prezime','Rider')],rows.map(([y,n])=>[esc(y),esc(n)]),{numbered:true}) :
    '<p role="status">'+t('U preuzetim popisima RC-a nema objavljenih dobitnika za ovu godinu.',
      'The published RC lists in this edition contain no recipients for this year.')+'</p>')+
    '<p class="muted">'+sources+'</p>'+progress;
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
  const titles = recordView.section==='titles';
  const names = titles ? recordTitleNames() : recordBoardNames();
  const key = titles ? recordView.title : recordView.board;
  const annual = key==='kmMen' || key==='kmWomen';
  const filter = titles ? recordYearFilter(rcPublishedTitles[key].map(([y])=>y)) :
    annual ? recordYearFilter(Object.keys(rcPublishedRecords[key])) : null;
  const views = {titles:t('Titule','Titles'),records:t('Rekorderi i rekorderke','Record holders')};
  const through = t('Zaključno s '+rcPublishedRecords.through+'. godinom', 'Through '+rcPublishedRecords.through);
  $('other').innerHTML = '<section class="panel rc-records'+(key==='starts'?' rc-best-seasons':'')+'"><h2>'+t('Titule i rekordi','Titles and records')+'</h2>'+
    '<div class="hr-views" role="group" aria-label="'+t('Prikaz','View')+'">'+Object.entries(views).map(([id,label])=>
      '<button type="button" data-record-view="'+id+'" aria-pressed="'+(recordView.section===id)+'">'+label+'</button>').join('')+'</div>'+
    '<div class="hr-rank-filters">'+recordSelect(titles?'records-title':'records-board',titles?t('Titula','Title'):t('Poredak','Standings'),names,key)+
    (filter?.html||'')+'</div><h3>'+esc(names[key])+'</h3>'+
    (!filter?'<p class="muted">'+esc(through)+'</p>':'')+
    (titles?publishedTitleTable(key,filter.year):recordTable(key,filter?.year))+'</section>';
}

document.addEventListener('click',event=>{
  const button = event.target.closest('[data-record-view]');
  if (!button) return;
  recordView.section=button.dataset.recordView;
  renderStatistics();
  document.querySelector('[data-record-view="'+recordView.section+'"]')?.focus({preventScroll:true});
});
document.addEventListener('change',event=>{
  const field = {'records-title':'title','records-board':'board','records-year':'year'}[event.target.id];
  if (!field) return;
  recordView[field]=event.target.value;
  renderStatistics();
  $(event.target.id)?.focus({preventScroll:true});
});
