/* Ranked finishes from the public Croatian homologation tables. */
const hrRank = {
  distance:'', search:'',
  boards:{km:{limit:5,rider:''}, count:{limit:5,rider:''}}
};

function hrResetBoards() {
  for (const board of Object.values(hrRank.boards)) {
    board.limit=5; board.rider='';
  }
}
const hrNameSpellings = new Map([
  // RC results 2016–2020 and the cycling report by Crosport identify the earlier surname.
  ['kristina bećirović','Kristina Koter'],
  ['kristina bećirović koter','Kristina Koter'],
  ['kristina koter bećirović','Kristina Koter'],
  // RC lists Gerstman at registration and Gertsman for finish 340287 in the same event.
  ['petar gertsman','Petar Gerstman'],
  // Identitet potvrdio urednik: Zaprešić, 12. 4. 2025.
  ['tereze vuković','Tereza Vuković'],
  // Sveta Nedelja, homologacija 1012058; RC 2025, str. 22.
  ['marjan klujber','Marijan Klujber'],
  ['aleksander poredos','Aleksander Poredoš'],
  ['sinisa babić','Siniša Babić'],
  ['kresimir brleković','Krešimir Brleković'],
  // Urednički potvrđene inačice imena u arhivskim rezultatima.
  ['agata lenarska praljak','Agata Lenarska-Praljak'],
  ['marina cvitkovićtropp','Marina Cvitković Tropp'],
  ['deanjosip pende','Dean Josip Pende'],
  ['abadžić azur','Azur Abadžić'],
  ['adzijević zlatko','Zlatko Adžijević'],
  ['brlek eugen','Eugen Brlek'],
  ['novak zlatko','Zlatko Novak'],
  ['prelić branislav','Branislav Prelić'],
  ['skozrit mario','Mario Skozrit'],
  ['skozrit nenad','Nenad Skozrit'],
  ['vincetić dejan','Dejan Vincetić'],
  // Pojedinačno provjerene inačice iz izvornih rezultata i godišnjaka RC-a.
  ['jadranko frišćić','Jadranko Friščić'],
  ['kresimir čižmek','Krešimir Čižmek'],
  ['sandro briski','Sandro Briški'],
  ['dragan jurcic','Dragan Jurčić'],
  ['dario abačić','Dario Abičić'],
  ['krunoslav petričko','Kruno Petričko'],
  ['damir žibert','Damir Žibret'],
  ['boris manojlović','Borislav Manojlović'],
  ['zlatko kučinac','Zlatko Kućinac'],
  ['goran pihać','Goran Pihač'],
  ['kristian kaic','Kristian Kaić'],
  ['mladen matesic','Mladen Matešić'],
  ['voros ferenc','Ferenc Vörös'],
  ['silvijo pale-halic','Silvijo Pale-Halić'],
  ['leo petrićević','Leo Petričević'],
  ['mario noršić-hogač','Mario Noršić-Hogać'],
  ['jovan zivkovic','Jovan Živković'],
  ['živković jovan','Jovan Živković'],
  ['mario noršič-hogać','Mario Noršić-Hogać'],
  ['alpár levente','Levente Alpár'],
  ['radović nenad','Nenad Radović'],
  ['damir simpović','Damir Šimpović'],
  ['kresimir burazin','Krešimir Burazin'],
  ['ivan sarac','Ivan Šarac'],
  ['vladimir skrapec','Vladimir Škrapec'],
  ['horvatek aleš','Aleš Horvatek'],
  ['kresimir hodak','Krešimir Hodak'],
  ['bernarda jurić','Bernarda Jurič'],
  ['andrea husajina','Andrea Heged']
]);

function hrRiderName(raw) {
  const name=raw.normalize('NFC').trim().replace(/\s+/g,' ');
  return hrNameSpellings.get(name.toLocaleLowerCase('hr'))||name;
}

const hrCategoryByRider = new Map();
for (const group of hrCategorySources) {
  for (const code of ['M','Z']) {
    for (const name of group[code] || []) {
      hrCategoryByRider.set(hrRiderName(name).toLocaleLowerCase('hr'), {code,source:group.source,bookYear:group.bookYear,bookPage:group.bookPage,editorConfirmed:group.editorConfirmed===true,editorRule:group.editorRule===true});
    }
  }
}
let hrCategory = '';

function hrCategoryLabel(code) {
  if (code==='M') return t('Muškarci','Men');
  if (code==='Z') return t('Žene','Women');
  return t('Svi','All');
}

function hrCategoryFilter() {
  return '<div class="hr-views category-filters" role="group" aria-label="'+
    t('Kategorija poretka','Standings category')+'">'+['','M','Z'].map(code=>
      '<button type="button" class="ui-action" data-rider-category="'+code+'" aria-pressed="'+(code===hrCategory)+'">'+
      hrCategoryLabel(code)+'</button>').join('')+'</div>';
}

function hrCategoryNotice(totals) {
  const count = {M:0,Z:0};
  for (const rider of totals) {
    const entry = hrCategoryByRider.get(rider.key);
    if (entry) count[entry.code]++;
  }
  return '<p class="category-coverage">'+t('Vozači u odabiru','Riders in scope')+' · '+
    hrCategoryLabel('M')+' '+fmt(count.M)+' · '+hrCategoryLabel('Z')+' '+fmt(count.Z)+' · '+
    t('Bez potvrđene kategorije','Unconfirmed category')+' '+fmt(totals.length-count.M-count.Z)+
    '</p><p class="muted category-note">'+
    (totals.some(rider=>hrCategoryByRider.get(rider.key)?.editorRule)
      ? t('U pregledu vozača navedena je osnova kategorije. Dio arhivskih zapisa uvršten je u M prema pravilu urednika. Prikaz Svi uključuje i vozače koji čekaju provjeru.',
          'Rider details show how each category was assigned. Some archival entries are included in Men under the editor’s rule. All includes riders awaiting review.')
      : t('Poredak M/Ž obuhvaća vozače s potvrđenom kategorijom. U prikazu Svi obuhvaćeni su svi evidentirani vozači.',
          'The M/W standings cover riders with a documented category. All includes every recorded rider.'))+'</p>';
}

function hrInCategory(rider) {
  return !hrCategory || hrCategoryByRider.get(rider.key)?.code===hrCategory;
}

function hrCategoryEvidence(rider) {
  const entry=hrCategoryByRider.get(rider.key);
  if (!entry) return '';
  if (entry.editorRule) {
    return '<p class="muted">'+esc(hrCategoryLabel(entry.code))+' · '+t('arhivski zapis svrstan prema pravilu urednika','archival category assigned under the editor’s rule')+'</p>';
  }
  if (entry.editorConfirmed) {
    return '<p class="muted">'+esc(hrCategoryLabel(entry.code))+' · '+t('kategoriju potvrdio urednik evidencije','category confirmed by the records editor')+
      (entry.source?' · <a href="'+esc(entry.source)+'" target="_blank" rel="noopener noreferrer">'+t('Rezultat RC-a','RC result')+'</a>':'')+'</p>';
  }
  const label=hrCategoryLabel(entry.code)+' · '+t('izvor kategorije','category source');
  if (entry.bookYear) return '<p class="muted">'+esc(label)+' · '+esc(rcBookReference(entry,t('str.','p.')))+'</p>';
  return '<p class="muted"><a href="'+esc(entry.source)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></p>';
}

function hrRiderTotals(events, year, distance) {
  const riders=new Map();
  for (const event of events) {
    if (year && event.date.slice(0,4)!==year) continue;
    for (const result of event.riders) {
      if (distance && result.km!==Number(distance)) continue;
      const name=hrRiderName(result.name);
      const key=name.toLocaleLowerCase('hr');
      if (!key) continue;
      if (!riders.has(key)) riders.set(key,{key,name,km:0,count:0,rides:[]});
      const rider=riders.get(key);
      if (/[A-ZČĆĐŠŽ]{3}/u.test(rider.name) && !/[A-ZČĆĐŠŽ]{3}/u.test(name)) rider.name=name;
      rider.km+=result.km;
      rider.count++;
      rider.rides.push({event,result});
    }
  }
  return [...riders.values()];
}

function hrRankedRiders(totals, metric) {
  const sorted=[...totals].sort((a,b)=>b[metric]-a[metric] || a.name.localeCompare(b.name,'hr'));
  let rank=0;
  return sorted.map((r,i)=>{
    if (!i || r[metric]!==sorted[i-1][metric]) rank=i+1;
    return {...r,rank};
  });
}

function hrRankDistances(events, year) {
  const values=new Set();
  for (const event of events) if (!year || event.date.startsWith(year))
    for (const rider of event.riders) values.add(rider.km);
  return [...values].sort((a,b)=>a-b);
}

function hrRiderResults(rider) {
  const distances=new Map();
  const rows=rider.rides.map(({event,result})=>{
    distances.set(result.km,1+(distances.get(result.km)||0));
    return [esc(fullDate(event.date)),link(event.url,event.title),fmt(result.km),esc(result.time||'—'),hrHomLink(result)];
  });
  const breakdown=[...distances].sort((a,b)=>a[0]-b[0]).map(([km,n])=>fmt(n)+' × '+fmt(km)+' km').join(' · ');
  return '<div class="hr-rider-log"><b>'+esc(rider.name)+'</b>'+hrCategoryEvidence(rider)+'<p>'+breakdown+'</p>'+
    hrTable([t('Datum','Date'),t('Brevet','Brevet'),'km',t('Vrijeme','Time'),t('Homologacija','Homologation')],rows,{numbered:true})+'</div>';
}

function hrRankBoard(totals, metric) {
  const board=hrRank.boards[metric];
  const ranked=hrRankedRiders(totals,metric);
  const term=hrSearchText(hrRiderName(hrRank.search));
  const matches=term?ranked.filter(r=>hrSearchText(r.name).includes(term)):ranked;
  const byKm=metric==='km';
  const heading=byKm?t('Najviše kilometara','Most kilometres'):t('Najviše završenih breveta','Most brevet finishes');
  const headingId='hr-board-'+metric;
  const start='<section class="hr-board" aria-labelledby="'+headingId+'"><h4 id="'+headingId+'">'+heading+'</h4>';
  if (!matches.length) return start+'<p role="status">'+t('Nema vozača za odabrane uvjete.','No riders match these filters.')+'</p></section>';
  const last=matches[Math.min(board.limit,matches.length)-1][metric];
  const shown=matches.filter(r=>r[metric]>=last);
  const rows=shown.map(r=>{
    const open=r.key===board.rider;
    const name='<button class="hr-rider" type="button" data-hr-board="'+metric+'" data-hr-rider="'+esc(r.key)+'" aria-expanded="'+open+'">'+esc(r.name)+'</button>';
    return '<tr><td>'+fmt(r.rank)+'.</td><td>'+name+'</td><td>'+fmt(r[metric])+'</td></tr>'+
      (open?'<tr><td class="hr-rider-detail" colspan="3">'+hrRiderResults(r)+'</td></tr>':'');
  }).join('');
  return start+'<div class="hr-rank-table"><table><thead><tr><th scope="col">'+t('Mjesto','Rank')+'</th><th scope="col">'+
    t('Vozač','Rider')+'</th><th scope="col">'+(byKm?'km':t('Breveti','Brevets'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    (shown.length<matches.length?'<button class="hr-more" type="button" data-hr-board="'+metric+'" data-hr-more="'+shown.length+'">'+t('Prikaži još vozača','Show more riders')+'</button>':'')+'</section>';
}

function hrRankRows(events) {
  const totals=hrRiderTotals(events,hrStats.year,hrRank.distance);
  const classified=totals.filter(hrInCategory);
  return hrCategoryNotice(totals)+'<div class="hr-category-boards">'+hrRankBoard(classified,'km')+hrRankBoard(classified,'count')+'</div>';
}

function hrRankPanel(events, yearSelect) {
  const distances=hrRankDistances(events,hrStats.year);
  if (hrRank.distance && !distances.includes(Number(hrRank.distance))) hrRank.distance='';
  const distanceOpts=distances.map(k=>'<option value="'+k+'" '+(hrRank.distance===String(k)?'selected':'')+'>'+fmt(k)+' km</option>').join('');
  return '<section class="panel hr-ranking"><h3>'+t('Poredak vozača','Rider standings')+'</h3>'+
    hrCategoryFilter()+'<div class="hr-rank-filters">'+yearSelect+
    '<label>'+t('Distanca','Distance')+'<select id="hr-rank-distance"><option value="">'+t('Sve distance','All distances')+'</option>'+distanceOpts+'</select></label>'+
    '<label>'+t('Pronađi vozača','Find a rider')+'<input type="search" id="hr-rank-search" value="'+esc(hrRank.search)+'"></label></div>'+
    '<p class="muted">'+t('Kilometri se zbrajaju prema homologiranoj distanci. Vozači s jednakim rezultatom dijele mjesto. Odaberi ime za pregled vožnji.',
      'Kilometres use homologated distances. Riders with equal results share a rank. Select a name to see the rides.')+'</p>'+
    '<div id="hr-rank-results">'+(hrStats.feed?hrRankRows(events):'<p role="status">'+
    t(hrStats.loading?'Učitavanje rezultata…':'Rezultati trenutačno nisu dostupni.',hrStats.loading?'Loading results…':'Results are unavailable.')+'</p>')+'</div></section>';
}
