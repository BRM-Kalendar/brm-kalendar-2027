/* Public rider standings for a season or all available years. */
const riderView = {year:'', key:'', search:'', includeUltraKm:true, season:null, visible:[], limits:{km:10,count:10}};

// RCStatistike2025, p. 18. Cumulative finishes through 31 December 2025.
const rcTotals2025 = new Map([
  ['Siniša Babić',190], ['Goran Zec',185], ['Danijel Horvat',152], ['Silvijo Pale-Halić',137],
  ['Petar Gerstman',116], ['Zdenko Grgurić',114], ['Roberto Setnik',113],
  ['Dario Abičić',112], ['Darko Kos',107], ['Ksenija Oletić',88], ['Tereza Vuković',44],
  ['Ivana Štukelj',33], ['Helena Nikolić',14], ['Agata Lenarska-Praljak',13], ['Renata Batur',12],
  ['Tijana Čižmek',10], ['Karla Čović',10], ['Andrea Heged',9], ['Kristina Koter',8]
].map(([name,count]) => [hrRiderName(name).toLocaleLowerCase('hr'),count]));

function isForeignBrevet(ride) {
  return ['brm', 'lrm', 'pbp', 'perm', 'fleche'].includes(ride.kind);
}

function riderSeason(events, foreign, year, unlocated = RC_LOCATION_PENDING) {
  const riders = new Map(hrRiderTotals(events, year, '').map(r => [r.key, {
    key:r.key, name:r.name, km:r.km, count:r.count,
    homeKm:r.km, homeCount:r.count, awayKm:0, awayCount:0, unlocatedCount:0, unlocatedKm:0, ultraRides:[],
    rides:r.rides.map(({event,result}) => ({
      year:event.date.slice(0,4), date:event.date, originalDate:event.originalDate, rc12Month:event.rc12Month, title:event.title, country:'HR', kind:event.kind, km:result.km,
      hom:result.hom, homSource:result.homSource, bib:result.bib, pbpPlate:result.pbpPlate, pbpPlateSource:result.pbpPlateSource, homologated:result.homologated, nonAcpSource:result.nonAcpSource, rcConfirmed:result.rcConfirmed, elev:result.elev ?? event.elev, time:result.time, url:event.url, team:result.team, acpHom:result.acpHom, acpSource:event.acpSource
    }))
  }]));
  // Reuse the domestic results already reconciled by hrPublicEvents().
  const certificates = new Set();
  const foreignEvents = new Set();
  const certificate = (key, ride) => JSON.stringify([key, String(ride.year), ride.kind,
    ride.kind === 'brm' ? ride.km : ride.kind === 'perm' ? ride.country : '',
    ride.kind === 'perm' ? String(ride.hom).toUpperCase().replace(/[\s_]+/g,'') : String(ride.hom).trim()]);
  for (const rider of riders.values()) {
    for (const ride of rider.rides) {
      if (ride.hom) certificates.add(certificate(rider.key, ride));
    }
  }
  // Prefer entries carrying a homologation when two sources describe the same finish.
  const entries = foreign.concat(unlocated).filter(ride => (!year || String(ride.year) === year) &&
    (isForeignBrevet(ride) || ride.kind==='ultra'));
  entries.sort((a, b) => Number(Boolean(b.hom)) - Number(Boolean(a.hom)));
  for (const ride of entries) {
    const name=hrRiderName(ride.name), key=name.toLocaleLowerCase('hr');
    const event=JSON.stringify([key, String(ride.year), ride.country, ride.kind, ride.km,
      ride.date || '', ride.title.normalize('NFC').trim().toLocaleLowerCase('hr'),ride.finishRef||'']);
    if (ride.hom) {
      const cert=certificate(key,ride);
      if (certificates.has(cert)) continue;
      certificates.add(cert);
    } else if (foreignEvents.has(event)) {
      continue;
    }
    foreignEvents.add(event);
    if (!riders.has(key)) riders.set(key,{key,name,km:0,count:0,homeKm:0,homeCount:0,awayKm:0,awayCount:0,unlocatedCount:0,unlocatedKm:0,rides:[],ultraRides:[]});
    const rider=riders.get(key);
    if (ride.kind==='ultra') {
      rider.ultraRides.push(ride);
      continue;
    }
    const km=ride.km ?? 0;
    if (ride.country) {
      rider.awayKm+=km;
      rider.awayCount++;
    } else {
      rider.unlocatedKm+=km;
      rider.unlocatedCount++;
    }
    rider.km+=km;
    rider.count++;
    rider.rides.push(ride);
  }
  for (const rider of riders.values()) {
    rider.rcBase=year ? 0 : (rcTotals2025.get(rider.key) || 0);
    const historical=rider.rcBase ? rider.rides.filter(ride=>Number(ride.year)<=2025).length : 0;
    rider.rcGap=Math.max(0,rider.rcBase-historical);
    rider.overallCount=rider.count+rider.rcGap;
    const permanents=rider.rides.filter(ride=>ride.country!=='HR' && ride.kind==='perm');
    rider.awayPermanentCount=permanents.length;
    rider.awayPermanentKm=permanents.reduce((sum,ride)=>sum+ride.km,0);
    rider.ultraKm=rider.ultraRides.reduce((km,ride)=>km+ride.km,0);
    rider.totalKm=rider.km+rider.ultraKm;
  }
  return riders;
}

function riderChoices() {
  const query=hrSearchText(hrRiderName(riderView.search));
  return riderView.visible.filter(r=>hrSearchText(r.name).includes(query))
    .sort((a,b)=>a.name.localeCompare(b.name,'hr'));
}

function riderOptions() {
  const choices=riderChoices();
  const caption=choices.length?t('Odaberi vozača','Select a rider'):t('Nema pronađenih vozača','No matching riders');
  return '<option value="">'+caption+'</option>'+choices.map(r=>
    '<option value="'+esc(r.key)+'"'+(r.key===riderView.key?' selected':'')+'>'+esc(r.name)+'</option>').join('');
}

function riderYearTable(rides) {
  const years = new Map();
  const includesUltra=rides.some(r=>r.kind==='ultra');
  for (const ride of rides) {
    const year = String(ride.year);
    if (!years.has(year)) years.set(year,{home:0,away:0,unlocated:0,brevetKm:0,ultraKm:0});
    const season=years.get(year);
    if (ride.kind==='ultra') season.ultraKm+=ride.km;
    else {
      if (ride.country==='HR') season.home++;
      else if (ride.country) season.away++;
      else season.unlocated++;
      season.brevetKm+=ride.km ?? 0;
    }
  }
  const headers=[t('Godina','Year'),t('HR breveti','HR brevets'),t('Inozemni breveti','Foreign brevets'),
    t('Broj breveta','Brevets'),t('Km breveta','Brevet km')];
  const hasUnlocated=rides.some(r=>!r.country);
  if (hasUnlocated) headers.splice(3,0,t('Država nepotvrđena','Country unconfirmed'));
  if (includesUltra) headers.push(t('Ultra km','Ultra km'),t('Ukupno km','Total km'));
  const rows=[...years].sort(([a],[b])=>b.localeCompare(a)).map(([year,s])=>{
    const row=[esc(year),fmt(s.home),fmt(s.away),fmt(s.home+s.away+s.unlocated),fmt(s.brevetKm)];
    if (hasUnlocated) row.splice(3,0,fmt(s.unlocated));
    if (includesUltra) row.push(fmt(s.ultraKm),fmt(s.brevetKm+s.ultraKm));
    return row;
  });
  return '<h4>'+t('Završeci po godinama','Finishes by year')+'</h4>'+hrTable(headers,rows);
}

function riderSummary() {
  const rider=riderView.season.get(riderView.key);
  if (!rider || !hrInCategory(rider)) return '';
  return '<a class="ui-action ui-action-primary" data-award-candidate="'+esc(rider.name)+'" href="?priznanja=obrasci">'+actionLabel('form',t('Obrasci za priznanja','Award applications'))+'</a>'+riderReport(rider,riderView.year);
}

function riderCountryTable(rides,open) {
  const totals=new Map();
  for (const ride of rides) {
    const country=brevetStatisticsCountry(ride)||'';
    const row=totals.get(country)||{count:0,permanents:0,km:0};
    row.count++;
    if(ride.kind==='perm') row.permanents++;
    row.km=(row.km==null || ride.km==null)?null:row.km+ride.km;
    totals.set(country,row);
  }
  if (!totals.size) return '';
  const rows=[...totals].map(([country,row])=>[
    country?rcCountry(country):t('Država nepotvrđena','Country unconfirmed'),row.count,row.km,row.permanents
  ]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],state.prefs.lang));
  const hasPermanents=rides.some(ride=>ride.kind==='perm');
  const headers=[t('Država','Country'),t('Ukupno breveta','Total brevets'),'km'];
  if(hasPermanents) headers.push(t('Bez permanenata','Excluding permanents'),t('Permanenti','Permanents'));
  return '<details class="rider-countries"'+(open?' open':'')+'><summary>'+t('Breveti po državi','Brevets by country')+'</summary>'+
    hrTable(headers,rows.map(([country,count,km,permanents])=>{
      const row=[esc(country),fmt(count),km==null?'—':fmt(km)];
      if(hasPermanents) row.push(fmt(count-permanents),fmt(permanents));
      return row;
    }))+'</details>';
}

function riderReport(rider,year,personal=false) {
  const metrics=[
    [personal?t('Start u Hrvatskoj','Starts in Croatia'):t('Breveti u Hrvatskoj','Brevets in Croatia'),fmt(rider.homeKm),fmt(rider.homeCount)],
    [personal?t('Start izvan Hrvatske','Starts outside Croatia'):t('Breveti u inozemstvu','Brevets abroad'),fmt(rider.awayKm),fmt(rider.awayCount)],
    [t('Pojedinačno evidentirani breveti','Individually recorded brevets'),fmt(rider.km),fmt(rider.count)]
  ];
  if (rider.unlocatedCount) metrics.splice(2,0,[t('Država nepotvrđena','Country unconfirmed'),fmt(rider.unlocatedKm),fmt(rider.unlocatedCount)]);
  if (rider.awayPermanentCount) {
    metrics.splice(2,0,[t('Od toga permanenti u inozemstvu','Of which permanents abroad'),fmt(rider.awayPermanentKm),fmt(rider.awayPermanentCount)]);
  }
  const homePermanents = rider.rides.filter(ride=>ride.country==='HR' && ride.kind==='perm');
  if (homePermanents.length) {
    metrics.splice(1,0,[t('Od toga permanenti u Hrvatskoj','Of which domestic permanents'),
      fmt(homePermanents.reduce((sum,ride)=>sum+ride.km,0)),fmt(homePermanents.length)]);
  }
  const fleche = rider.rides.filter(ride=>ride.country==='HR' && ride.kind==='fleche');
  if (fleche.length) {
    metrics.splice(1,0,[t('Od toga Flèche u Hrvatskoj','Of which domestic Flèche'),fmt(fleche.reduce((sum,ride)=>sum+ride.km,0)),fmt(fleche.length)]);
  }
  if (rider.ultraRides.length) {
    metrics.push([t('Ostale ultra vožnje','Other ultra rides'),fmt(rider.ultraKm),fmt(rider.ultraRides.length)],
      [t('Sve evidentirane vožnje','All recorded rides'),fmt(rider.totalKm),fmt(rider.count+rider.ultraRides.length)]);
  }
  if (rider.rcGap) metrics.push([t('Dopuna RC-a do 2025.','RC historical adjustment through 2025'),'—',fmt(rider.rcGap)],
    [t('Ukupno breveta','Total brevets'),'—',fmt(rider.overallCount)]);
  const entries=[...rider.rides,...rider.ultraRides].sort((a,b)=>String(b.date||b.year).localeCompare(String(a.date||a.year))||a.title.localeCompare(b.title,'hr'));
  const details=entries.map(r=>{
    const yes=homologationConfirmed(r);
    const bib=rideBib(r);
    let hom=yes?t('DA','YES'):t('NE','NO');
    if (bib) {
      const label=yes?hom:t('Str. br.','Bib');
      const detail=t('Startni broj ','Bib number ')+bib;
      const value=link(r.pbpPlateSource || r.resultSource,String(bib)) || esc(String(bib));
      hom='<details class="rider-bib"><summary title="'+esc(detail)+'">'+label+'</summary>'+
        '<span>'+t('Startni broj','Bib number')+' '+value+'</span></details>';
    }
    const notes=[];
    if (!yes && !r.nonAcpSource && confirmedBibFinish(r)) notes.push(t('Potvrđen završetak','Confirmed finish'));
    if (r.archiveRef && !bib && !yes && !r.nonAcpSource) notes.push(t('Arh. oznaka ','Archive ID ')+r.archiveRef);
    return [
      esc(r.date?fullDate(r.date)+(r.endDate?' – '+fullDate(r.endDate):''):String(r.year)),esc(rcRideCountry(r)),
      esc(rcRideTitle(r))+(r.team?' · '+esc(r.team):'')+(notes.length?'<br><small>'+esc(notes.join(' · '))+'</small>':''),
      esc(r.kind==='perm'?'Permanent':r.kind==='fleche'?'Flèche':r.kind.toUpperCase()),rcRideKm(r),hom,
      esc(resultElapsedTime(r)),rcRideSourceCell(r)
    ];
  });
  let archiveNote = '';
  if (rider.key === 'ares buršić' && (!year || String(year) === '2009')) {
    archiveNote = '<p class="muted">'+t(
      'Za 2009. RC navodi četiri završena breveta u Sloveniji, ukupno 1.100 km. U Kopru je Buršić završio 200 km, a u Črnučama 300, 400 i 200 km. Na završnoj listi breveta Sveta Nedelja od 3. listopada nema njegova imena.',
      'RC lists four Slovenian finishes for Buršić in 2009, totalling 1,100 km. He completed 200 km in Koper and 300, 400 and 200 km in Črnuče. His name does not appear on the finish list for Sveta Nedelja on 3 October.')+' '+
      link('https://randonneurscroatie.hr/kraj-godine/',t('Godišnji pregled RC-a','RC annual record'))+' · '+
      link('https://randonneurscroatie.hr/results-of-brevet-200-km-sveta-nedelja-on-3-10-2009/',t('Rezultati Svete Nedelje','Sveta Nedelja results'))+'</p>';
  }
  return '<section class="panel rider-summary"><h3 tabindex="-1" id="rider-summary-title">'+(personal?riderNameWithCountry(rider.name):esc(rider.name))+' · '+esc(year || t('Sve godine','All years'))+'</h3>'+
    hrCategoryEvidence(rider)+(rider.rcBase?'<p>'+t('Statistike RC-a za 2025., str. 18','RC statistics for 2025, p. 18')+' · '+t('Ukupno do kraja 2025.','Total through 2025')+' · '+fmt(rider.rcBase)+'</p>':'')+hrTable([t('Vrsta vožnje','Ride type'),'km',t('Broj vožnji','Rides')],metrics)+riderCountryTable(rider.rides,personal)+(year?'':riderYearTable(entries))+'<h4>'+t('Pojedinačno evidentirane vožnje','Individually recorded rides')+'</h4>'+
    hrTable([t('Start / godina','Start / year'),t('Država','Country'),t('Vožnja','Ride'),t('Vrsta','Type'),'km',t('Homologacija','Homologation'),t('Vrijeme vožnje','Elapsed time'),t('Izvor','Source')],details,{mobileLabels:true,layout:'rider-cards',numbered:true})+
    archiveNote+
    (entries.some(r=>r.km==null)?'<p class="muted">'+rcMissingKmNote()+'</p>':'')+
    '<p class="muted">'+t('Ako izvor navodi samo godinu, prikazujemo godinu. DA označava potvrđenu homologaciju. Str. br. označava vožnju za koju je evidentiran startni broj, a NE vožnju za koju nemamo potvrdu homologacije ni startni broj.','A year alone means the source gives no exact date. YES means a confirmed homologation. Bib means a bib number is recorded. NO means neither a homologation confirmation nor a bib number is on record.')+'</p></section>';
}

function riderBoard(metric) {
  const byKm=metric==='km', combined=byKm && riderView.includeUltraKm;
  const title=byKm?t('Po kilometrima','By kilometres'):t('Po broju breveta','By brevet count');
  const breakdown=!riderView.year && !byKm;
  const field=breakdown?'overallCount':combined?'totalKm':metric;
  const ranked=hrRankedRiders(riderView.visible.filter(r=>r[field]>0),field);
  // Show every confirmed finisher in the annual women's standings.
  const limit=riderView.year && hrCategory==='Z' ? ranked.length : riderView.limits[metric];
  const cutoff=ranked[Math.min(limit,ranked.length)-1]?.[field];
  const shown=ranked.filter(r=>r[field]>=cutoff);
  const showUnlocated=breakdown && shown.some(r=>r.unlocatedCount>0);
  const showAdjustment=breakdown && shown.some(r=>r.rcGap>0);
  const columns=[t('Mjesto','Rank'),t('Vozač','Rider')];
  if (combined) columns.push(t('Km breveta','Brevet km'),t('Ultra km','Ultra km'),t('Ukupno km','Total km'));
  else if (breakdown) {
    columns.push(t('Hrvatska','Croatia'),t('Inozemstvo','Abroad'));
    if (showUnlocated) columns.push(t('Država nepotvrđena','Country unconfirmed'));
    if (showAdjustment) columns.push(t('Dopuna RC-a','RC adjustment'));
    columns.push(t('Ukupno','Total'));
  } else columns.push(byKm?t('Km breveta','Brevet km'):t('Breveti','Brevets'));
  const rows=shown.map(r=>{
    const row=[fmt(r.rank)+'.','<button type="button" class="hr-rider" data-season-rider="'+
      esc(r.key)+'">'+esc(r.name)+'</button>'];
    if (combined) row.push(fmt(r.km),fmt(r.ultraKm));
    if (breakdown) row.push(fmt(r.homeCount),fmt(r.awayCount));
    if (showUnlocated) row.push(r.unlocatedCount?fmt(r.unlocatedCount):'—');
    if (showAdjustment) row.push(r.rcGap?fmt(r.rcGap):'—');
    row.push(fmt(r[field]));
    return row;
  });
  const control=byKm?'<label class="rider-km-switch"><input type="checkbox" id="rider-ultra-km"'+
    (combined?' checked':'')+'> '+t('Uključi ostale ultra vožnje','Include other ultra rides')+'</label>':'';
  return '<section class="hr-board"><h4>'+title+'</h4>'+control+hrTable(columns, rows)+(byKm && shown.some(r=>r.rides.some(ride=>ride.km==null))?'<p class="muted">'+rcMissingKmNote()+'</p>':'')+(shown.length<ranked.length?'<button type="button" class="hr-more" data-season-more="'+metric+'" data-shown="'+shown.length+'">'+t('Prikaži još vozača','Show more riders')+'</button>':'')+'</section>';
}

function riderPage() {
  const {events,foreign}=personalDirectory();
  const years=new Set(events.map(e=>e.date.slice(0,4)));
  for (const r of foreign.concat(RC_LOCATION_PENDING)) if (isForeignBrevet(r) || r.kind==='ultra') years.add(String(r.year));
  const options=[...years].sort().reverse();
  // Keep the requested year even when it has no published records.
  if (riderView.year && !years.has(riderView.year)) options.unshift(riderView.year);
  const overall = !riderView.year;
  const heading = overall ? t('Sveukupni poredak','Overall standings') :
    t('Godišnji poredak','Season standings')+' · '+esc(riderView.year);
  riderView.season=riderSeason(events,foreign,riderView.year);
  const totals=[...riderView.season.values()];
  riderView.visible=totals.filter(hrInCategory);
  $('other').innerHTML='<h2>'+t('Pregled po vozaču','Rider overview')+'</h2><p class="hr-scope-note">'+
    t('Testna faza. Hrvatska obuhvaća završetke na hrvatskim brevetima svih evidentiranih vozača, uključujući Flèche i evidentirane domaće permanente. U poredak vozača ulaze i evidentirani inozemni završeci BRM-a, LRM-a, PBP-a, Flèchea i permanenata iz rezultata organizatora ili godišnjih evidencija. Kilometraži se mogu pribrojiti i ostale evidentirane ultra vožnje. Broj breveta računa se zasebno.',
      'Test phase. Croatia covers all recorded finishers of Croatian brevets, including Flèche and recorded domestic permanents. The rider standings also include BRM, LRM, PBP, Flèche and permanent finishes abroad documented in organisers’ results or annual records. Mileage can also include other recorded ultra rides. Brevet counts are calculated separately.')+
    '</p>'+hrCategoryFilter()+'<div class="hr-rank-filters rider-filters"><label>'+t('Godina','Year')+'<select id="rider-year"><option value="">'+t('Sve godine','All years')+'</option>'+options.map(y=>'<option'+(y===riderView.year?' selected':'')+'>'+esc(y)+'</option>').join('')+
    '</select></label><label>'+t('Pronađi vozača','Find a rider')+'<input id="rider-search" type="search" value="'+esc(riderView.search)+'"></label><label>'+t('Vozač','Rider')+
    '<select id="rider-choice">'+riderOptions()+'</select></label></div><div id="rider-summary">'+riderSummary()+'</div>'+
    hrCategoryNotice(totals)+(riderView.visible.length?'<section class="panel"><h3>'+heading+(hrCategory?' · '+hrCategoryLabel(hrCategory):'')+'</h3><div class="rider-boards rider-overall">'+
      ['count','km'].map(k=>'<div id="rider-board-'+k+'">'+riderBoard(k)+'</div>').join('')+'</div></section>':
      '<p role="status">'+(totals.length ?
        t('Za ovaj odabir nema vozača s potvrđenom kategorijom.','No riders have a confirmed category for this selection.') :
        t('Za odabranu godinu nema evidentiranih vožnji.','No recorded rides for the selected year.'))+'</p>')+
    '<p class="muted">'+t('Pod „RC u inozemstvu” možeš pregledati klupsku evidenciju i ostale ultra vožnje.','See “RC abroad” for club records and other ultra rides.')+'</p>';
}

document.addEventListener('change',ev=>{
  if (ev.target.id==='rider-ultra-km') {
    riderView.includeUltraKm=ev.target.checked;
    riderView.limits.km=10;
    $('rider-board-km').innerHTML=riderBoard('km');
    $('rider-ultra-km').focus({preventScroll:true});
  }
  if (ev.target.id==='rider-year') {
    riderView.year=ev.target.value;
    riderView.key=''; riderView.search=''; riderView.limits={km:10,count:10};
    renderStatistics();
    $('rider-year').focus({preventScroll:true});
  }
  if (ev.target.id==='rider-choice') {
    riderView.key=ev.target.value;
    awardForms.selectCandidate(riderView.season.get(riderView.key)?.name || '');
    $('rider-summary').innerHTML=riderSummary();
  }
});
document.addEventListener('input',ev=>{
  if (ev.target.id!=='rider-search') return;
  riderView.search=ev.target.value;
  const matches=riderChoices();
  if (!matches.some(r=>r.key===riderView.key)) riderView.key=matches.length===1?matches[0].key:'';
  if(riderView.key)awardForms.selectCandidate(riderView.season.get(riderView.key).name);
  $('rider-choice').innerHTML=riderOptions();
  $('rider-summary').innerHTML=riderSummary();
});
document.addEventListener('click',ev=>{
  const button=ev.target.closest('button');
  if (button?.dataset.seasonRider) {
    riderView.key=button.dataset.seasonRider; riderView.search='';
    awardForms.selectCandidate(riderView.season.get(riderView.key).name);
    $('rider-search').value=''; $('rider-choice').innerHTML=riderOptions();
    $('rider-summary').innerHTML=riderSummary();
    $('rider-summary-title')?.focus();
  }
  const metric=button?.dataset.seasonMore;
  if (metric==='km' || metric==='count') {
    riderView.limits[metric]=Number(button.dataset.shown)+20;
    $('rider-board-'+metric).innerHTML=riderBoard(metric);
    const buttons=$('rider-board-'+metric).querySelectorAll('[data-season-rider]');
    buttons[Number(button.dataset.shown)]?.focus({preventScroll:true});
  }
});
