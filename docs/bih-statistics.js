const regionalScopes={bih:'BA',srb:'RS',slo:'SI',mkd:'MK'};
const regionalViews=Object.fromEntries(Object.entries(regionalScopes).map(([scope,country])=>
  [scope,{year:'2026',country,km:'',search:''}]));
function regionalView(){return regionalViews[hrStats.scope];}
function regionalLabel(scope){
  return {bih:t('BiH breveti','BiH brevets'),srb:t('SRB breveti','Serbian brevets'),
    slo:t('SLO breveti','Slovenian brevets'),mkd:t('MKD breveti','North Macedonian brevets')}[scope];
}
function regionalCountries(){
  return hrStats.scope==='bih'?bihRiderCountries:regionalCountrySources[regionalScopes[hrStats.scope]];
}
function regionalEvents(){
  return hrStats.scope==='bih'?bihArchiveEvents:regionalArchive.events[regionalScopes[hrStats.scope]];
}

const bihIsFinish=value=>/^\d+:\d\d$/.test(value);
function bihCondition(value){
  const conditions={'Čeka se lista':t('Čeka se objava rezultata','Awaiting results'),'Bez završitelja':t('Bez završitelja','No finishers'),'Nije održan':t('Nije održan','Cancelled'),'Bez potvrde':t('Bez potvrđenog završetka','Finish unconfirmed')};
  return conditions[value]||value;
}
function bihOptions(values,selected,all){
  return [[ '',all],...values.map(v=>[v,v])].map(([value,label])=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('');
}
function bihPage(){
  const target=$('other'),bihView=regionalView(),archive=regionalEvents();
  const isBiH=hrStats.scope==='bih';
  const descriptions={
    srb:t('Srbija · završne liste Randonneurs Serbia.','Serbia · Randonneurs Serbia finish sheets.'),
    slo:t('Slovenija · završne liste Randonneurs Slovenija.','Slovenia · Randonneurs Slovenija finish sheets.'),
    mkd:t('Sjeverna Makedonija · djelomična evidencija. Za Skoplje i Ohrid prikazani su pojedinačno potvrđeni završeci.','Partial coverage. Individually verified finishes are shown for Skopje and Ohrid.')
  };
  const years=[...new Set(archive.map(e=>e.date.slice(0,4)))].sort().reverse();
  const lengths=[...new Set(archive.map(e=>e.km))].sort((a,b)=>a-b).map(String);
  target.innerHTML='<h2>'+regionalLabel(hrStats.scope)+'</h2><div class="hr-rank-filters">'+
    '<label>'+t('Kalendarska godina','Calendar year')+'<select id="bih-year">'+bihOptions(years,bihView.year,t('Sve godine','All years'))+'</select></label>'+
    (isBiH?'<label>'+t('Država starta','Start country')+'<select id="bih-country"><option value="BA">Bosna i Hercegovina</option><option value="ME">'+t('Crna Gora','Montenegro')+'</option></select></label>':'')+
    '<label>'+t('Duljina (km)','Distance (km)')+'<select id="bih-km">'+bihOptions(lengths,bihView.km,t('Sve duljine','All distances'))+'</select></label>'+
    '<label>'+t('Vozač ili mjesto','Rider or town')+'<input type="search" id="bih-search"></label></div>'+
    '<p class="muted">'+(isBiH?t('Zbirna evidencija 2012.–2023. Za 2024. i 2025. prikazane su dostupne završne liste. Za 2026. uključene su i vožnje koje čekaju rezultate.','Organiser register for 2012–2023. Coverage for 2024 and 2025 is limited to available finish sheets. The 2026 view also shows rides awaiting results.'):descriptions[hrStats.scope])+'</p><div id="bih-totals" role="status"></div><div id="bih-events"></div>';
  for(const key of ['year','country','km','search']){
    const field=$('bih-'+key);if(!field)continue;field.value=bihView[key];
    field.addEventListener(key==='search'?'input':'change',()=>{bihView[key]=field.value;bihResults();});
  }
  bihResults();
}
function bihResults(){
  const bihView=regionalView();
  const query=norm(bihView.search.trim()),words=query.split(/\s+/).filter(Boolean);
  const hits=str=>words.every(w=>norm(str).includes(w));
  let listed=0,finished=0,km=0;
  const standings=new Map();
  const visibleNames=new Set();
  const html=[];
  for(const event of regionalEvents()){
    if(event.country!==bihView.country || (bihView.year && !event.date.startsWith(bihView.year)) || (bihView.km && event.km!==Number(bihView.km)))continue;
    for(const [name,time] of event.riders){
      if(!bihIsFinish(time)) continue;
      const rider=standings.get(name)||{name,count:0,km:0};
      rider.count++;rider.km+=event.km;standings.set(name,rider);
    }
    const riders=event.riders.filter(r=>hits(event.town+' '+r[0]));
    if(!riders.length && (event.riders.length || !hits(event.town)))continue;
    const number=riders.filter(r=>bihIsFinish(r[1])).length;
    if(event.riders.length && !event.partial)listed++;
    finished+=number;km+=event.km*number;
    for(const [name,time] of riders) if(bihIsFinish(time)) visibleNames.add(name);
    const date=event.date.split('-').reverse().join('. ')+'.';
    const title=esc(date+' · '+event.town+' · '+event.km+' km');
    const status=event.partial?t('Pojedinačno potvrđeno','Individually verified')+' · '+number:event.condition?bihCondition(event.condition):t('Završili','Finishers')+' '+number;
    const source=event.source?'<p><a href="'+esc(event.source)+'" target="_blank" rel="noopener noreferrer">'+t('Izvor','Source')+' ↗</a></p>':'<p class="muted">'+t('Izvor: zbirna statistika Randonneurs Srpska/BiH.','Source: Randonneurs Srpska/BiH register.')+'</p>';
    const table=riders.length?'<div class="hr-table"><table><thead><tr><th>'+t('Vozač','Rider')+'</th><th>'+t('Vrijeme vožnje / ishod','Ride time / outcome')+'</th></tr></thead><tbody>'+riders.map(([n,v,observed])=>'<tr><td>'+esc(n)+'</td><td>'+esc(bihCondition(v)+(observed?' · '+observed:''))+'</td></tr>').join('')+'</tbody></table></div>':'';
    html.push('<details class="hr-event"><summary><strong>'+title+'</strong> <span>'+esc(status)+'</span></summary>'+table+source+'</details>');
  }
  $('bih-totals').innerHTML='<p><b>'+t('Završne liste','Finish sheets')+' '+listed+' · '+t('Završene vožnje','Finishes')+' '+finished+' · '+km.toLocaleString(document.documentElement.lang)+' km</b></p>';
  const directory=bihView.country!=='ME'?personalDirectory().riders:null;
  if(directory){
    for(const name of regionalCountries().keys()){
      if(standings.has(name) || !hits(name)) continue;
      if(bihCroatianFinishes(name,directory).length){
        standings.set(name,{name,count:0,km:0});
        visibleNames.add(name);
      }
    }
  }
  const board=hrRankedRiders([...standings.values()],'count').filter(r=>visibleNames.has(r.name));
  const area=$('bih-events');
  const expanded=new Set([...area.querySelectorAll('details[open] > summary')].map(el=>el.getAttribute('aria-label')||el.textContent));
  area.innerHTML=(board.length?bihRanking(board,directory):'')+(html.join('')||'<p>'+t('Nema rezultata za ovaj odabir.','No results match your filters.')+'</p>');
  for(const el of area.querySelectorAll('details > summary')){
    if(expanded.has(el.getAttribute('aria-label')||el.textContent)) el.parentElement.open=true;
  }
}
// Published rider country, independent of start country or club.
const bihRiderCountries=new Map();
for(const name of ["Aleksandar Novaković", "Bojan Čavar", "Darijo Borojević", "Darko Karat", "Duško Marić", "Luka Gajić", "Minja Đorojević", "Zoran Tadić"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/2022-results/");
for(const name of ["Boris Popović", "Darijo Barešić", "Dragana Vasilić", "Duško Vujić", "Gordan Vasilić", "Hana Jusić", "Irina Milovac", "Melita Husagić", "Ninoslav Dobrijević", "Radoš Vuković", "Slaven Salji", "Stevan Medić", "Vanja Grčević", "Željko Mihaljčić", "Živko Savić"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/2023-results/");
for(const name of ["Dženan Pribišić", "Marko Partalo", "Mihajlo Voruna", "Nermin Palić", "Nihad Moćević", "Sanjin Zidrum", "Srđan Ljepojević", "Srđan Starčević", "Đorđe Stanivuković"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/2024-b-hard-results/");
for(const name of ["Eduard Bijelić", "Luka Lukić", "Mujo Podžić", "Velinko Ostojić", "Zoran Tešić"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/2025-b-hard-results/");
for(const name of ["Dražen Akrap", "Goran Puškar", "Radovan Brčin", "Vahid Ahmetlić"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/2026-results/");

for(const name of ["Aco Malić","Goran Stegić","Jelena Vukosavljević","Jovan Živković","Nemanja Keser","Tunjo Dominković"])
  bihRiderCountries.set(name,"https://www.pbpresults.com/country/bosnia-and-herzegovina");
for(const name of ["Nikica Atlagić","Saša Jovanović","Damir Janković","Milovan Topić","Nikolina Garača","Milena Pavlović","Ivana Petrović","Mirna Vujanović"])
  bihRiderCountries.set(name,"https://www.bhardultrarace.com/b-hard-2019-results/");

function bihCroatianFinishes(name,directory){
  const bihView=regionalView();
  if(!regionalCountries().has(name)) return null;
  const rider=directory.get(hrRiderName(name).toLocaleLowerCase('hr'));
  const matches=ride=>(!bihView.year || String(ride.year)===bihView.year)
    && (!bihView.km || ride.km===Number(bihView.km));
  const rides=(rider?.rides||[]).filter(ride=>ride.country==='HR' && ['brm','lrm'].includes(ride.kind) && matches(ride));
  for(const ride of regionalCroatianStarts.get(name.normalize('NFC').trim().toLocaleLowerCase('hr'))||[]){
    if(matches(ride) && !rides.some(entry=>entry.date===ride.date && entry.km===ride.km)) rides.push(ride);
  }
  return rides.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
}
function bihAwayCell(name,rides){
  if(!rides) return '—';
  if(!rides.length) return '0';
  const items=rides.map(r=>'<li>'+esc([r.date?fullDate(r.date):r.year,r.title,r.km+' km'].join(' · '))+'</li>').join('');
  return '<details><summary aria-label="'+esc(t('Završeci u Hrvatskoj','Finishes in Croatia')+' · '+name+' · '+rides.length)+'">'+rides.length+'</summary><ul>'+items+'</ul><a href="'+esc(regionalCountries().get(name))+'" target="_blank" rel="noopener noreferrer">'+t('Izvor za državu vozača','Rider country source')+' ↗</a></details>';
}
function bihRanking(board,directory){
  const bihView=regionalView();
  const local={BA:'BiH',ME:t('Crna Gora','Montenegro'),RS:'SRB',SI:'SLO',MK:'MKD'}[bihView.country];
  const headers=[t('Mjesto','Place'),t('Ime i prezime','Full name'),t('Završeci','Finishes')+' · '+local,'km · '+local];
  const includeHR=bihView.country!=='ME';
  if(includeHR) headers.push(t('Inozemstvo (HR)','Abroad (HR)'),t('Ukupno','Total'));
  const rows=board.map(r=>{
    const rides=includeHR?bihCroatianFinishes(r.name,directory):null;
    const away=includeHR?'<td>'+bihAwayCell(r.name,rides)+'</td><td>'+(rides?r.count+rides.length:'—')+'</td>':'';
    return '<tr><td>'+(r.count?r.rank+'.':'—')+'</td><td>'+esc(r.name)+'</td><td>'+r.count+'</td><td>'+r.km+'</td>'+away+'</tr>';
  });
  const note=includeHR?t(' Za vozače s potvrđenom pripadnošću odabranoj državi stupac „Inozemstvo (HR)” broji hrvatske brevete. Odaberi broj za popis vožnji. Crtica označava da nema potvrđene poveznice.',' For verified riders from the selected country, the abroad column counts Croatian brevets. Select a count to see the rides. A dash means no verified link.'):'';

  return '<details class="hr-event" id="bih-ranking"><summary><strong>'+t('Poredak po broju završenih breveta','Ranking by number of finishes')+'</strong></summary><p class="muted">'+t('Poredak po državi starta. Vozači s jednakim brojem završetaka dijele mjesto.','Ranked by finishes in the selected start country. Riders with the same count share a place.')+note+'</p><div class="hr-table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></details>';
}

const regionalCountrySources=Object.fromEntries(Object.entries(regionalArchive.countrySources).map(([code,groups])=>
  [code,new Map(groups.flatMap(([source,names])=>names.map(name=>[name,source])))]));

const regionalCroatianStarts=new Map();
for(const event of regionalArchive.croatianStarts){
  for(const [name,outcome] of event.riders){
    if(!bihIsFinish(outcome)) continue;
    const key=name.normalize('NFC').trim().toLocaleLowerCase('hr');
    if(!regionalCroatianStarts.has(key)) regionalCroatianStarts.set(key,[]);
    regionalCroatianStarts.get(key).push({date:event.date,year:event.date.slice(0,4),km:event.km,title:event.town});
  }
}
