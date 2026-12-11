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
function countrySheets(country){
  const serbia=hrStats.feed?.serbia;
  const original=country==='BA'?bihArchiveEvents:country==='RS' && serbia?.namesRepaired===true && serbia.events?.length?serbia.events:regionalArchive.events[country];
  return typeof approvedFinishes==='undefined'?original:approvedFinishes.regional(country,original);
}
function regionalEvents(){
  return countrySheets(regionalScopes[hrStats.scope]);
}

const bihIsFinish=value=>value==='FIN'||/^\d+:\d\d(?::\d\d)?$/.test(value);
function bihCondition(value){
  const conditions={'Djelomična lista':t('Djelomična lista','Partial list'),FIN:t('Završio bez upisanog vremena','Finished, time unavailable'),'Čeka se lista':t('Čeka se objava rezultata','Awaiting results'),'Bez završitelja':t('Bez završitelja','No finishers'),'Nije održan':t('Nije održan','Cancelled'),'Bez potvrde':t('Bez potvrđenog završetka','Finish unconfirmed')};
  return conditions[value]||value;
}
function bihOptions(values,selected,all){
  return [[ '',all],...values.map(v=>[v,v])].map(([value,label])=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('');
}
function regionalYears(archive){
  return [...new Set(archive.map(e=>e.date.slice(0,4)))].sort().reverse();
}
function regionalDistances(archive){
  const distances=[...new Set(archive.map(e=>e.km).filter(km=>km!=null))].sort((a,b)=>a-b).map(String);
  if(archive.some(e=>e.kind==='fleche' && e.km==null))distances.push('Flèche');
  return distances;
}
function regionalPermanents(){
  if(regionalView().country!=='SI') return [];
  return [...personalDirectory().riders.values()].flatMap(rider=>rider.rides
    .filter(ride=>ride.country==='SI' && ride.kind==='perm')
    .map(ride=>({...ride,name:rider.name})));
}
function bihPage(){
  const target=$('other'),bihView=regionalView(),archive=regionalEvents();
  const isBiH=hrStats.scope==='bih';
  const permanents=regionalPermanents();
  const descriptions={
    srb:t('Završne liste Randonneurs Serbia provjeravaju se svakih šest sati. Poredak uključuje završene brevete od 200 km i više.','Randonneurs Serbia finish sheets are checked every six hours. The ranking includes finishes on brevets of 200 km or more.'),
    slo:t('Poredak u Sloveniji zbraja redovite i ekipne brevete te potvrđene permanente svih duljina, uključujući 100 i 150 km. Izvor je Randonneurs Slovenija.',
          'The Slovenian ranking counts regular and team brevets and confirmed permanents at all distances, including 100 and 150 km. Results are from Randonneurs Slovenija.'),
    mkd:t('Sjeverna Makedonija · rezultati prema službenim homologacijskim listama organizatora Randonneurs Macedonia.','North Macedonia · results from the official homologation lists supplied by Randonneurs Macedonia.')
  };
  const rides=archive.concat(permanents);
  const years=regionalYears(rides);
  const lengths=regionalDistances(rides);
  target.innerHTML='<h2>'+regionalLabel(hrStats.scope)+'</h2><div class="hr-rank-filters">'+
    '<label>'+t('Kalendarska godina','Calendar year')+'<select id="bih-year">'+bihOptions(years,bihView.year,t('Sve godine','All years'))+'</select></label>'+
    '<label>'+t('Duljina (km)','Distance (km)')+'<select id="bih-km">'+bihOptions(lengths,bihView.km,t('Sve duljine','All distances'))+'</select></label>'+
    '<label>'+t('Vozač ili mjesto','Rider or town')+'<input type="search" id="bih-search"></label></div>'+
    '<p class="muted">'+(isBiH?t('BiH zbroj uključuje i brevete organizatora iz BiH održane u Crnoj Gori. Izvor su završne liste i zbirna evidencija organizatora. Djelomične liste posebno su označene.','BiH totals include brevets held in Montenegro by BiH organisers. Results come from finish sheets and the organiser’s register. Partial lists are marked.'):descriptions[hrStats.scope])+'</p><div id="bih-totals" role="status"></div><div id="bih-events"></div>';
  for(const key of ['year','km','search']){
    const field=$('bih-'+key);if(!field)continue;field.value=bihView[key];
    field.addEventListener(key==='search'?'input':'change',()=>{bihView[key]=field.value;bihResults();});
  }
  bihResults(permanents);
}
function bihResults(permanents=regionalPermanents()){
  const bihView=regionalView();
  const isSlovenia=bihView.country==='SI';
  const query=norm(hrRiderName(bihView.search)),words=query.split(/\s+/).filter(Boolean);
  const hits=str=>words.every(w=>norm(str).includes(w));
  let listed=0,finished=0,km=0;
  const standings=new Map();
  const visibleNames=new Set();
  const html=[];
  const matchesFilters=ride=>(!bihView.year || ride.date.startsWith(bihView.year)) &&
    (!bihView.km || (ride.kind==='fleche' && ride.km==null?'Flèche':String(ride.km))===bihView.km);
  function recordFinish(name,ride,time){
    const rider=standings.get(name)||{name,finishes:[],count:0,permanentCount:0,km:0};
    rider.finishes.push({ride,time});
    rider.count=rider.finishes.length;
    if(ride.kind==='perm') rider.permanentCount++;
    rider.km+=ride.km;
    standings.set(name,rider);
  }
  for(const event of regionalEvents()){
    if(!matchesFilters(event))continue;
    const entries=event.riders.map(([name,...rest])=>[hrRiderName(name),...rest]);
    for(const [name,time] of entries){
      if(bihIsFinish(time)) recordFinish(name,event,time);
    }
    const riders=entries.filter(r=>hits(event.town+' '+r[0]));
    if(!riders.length && (event.riders.length || !hits(event.town)))continue;
    const number=riders.filter(r=>bihIsFinish(r[1])).length;
    if(event.riders.length && !event.partial)listed++;
    finished+=number;km+=event.km*number;
    for(const [name,time] of riders) if(bihIsFinish(time)) visibleNames.add(name);
    const date=event.date.split('-').reverse().join('. ')+'.';
    const title=esc(date+' · '+event.town+(event.country==='ME'?' ('+rcCountry('ME')+')':'')+' · '+(event.kind==='fleche' && event.km==null?'Flèche':event.km+' km'));
    const status=event.condition==='Djelomična lista'?bihCondition(event.condition):event.partial?t('Pojedinačno potvrđeno','Individually verified')+' · '+number:event.condition?bihCondition(event.condition):t('Završili','Finishers')+' '+number;
    const source=event.source?'<p><a class="ui-action ui-action-primary" href="'+esc(event.source)+'" target="_blank" rel="noopener noreferrer">'+actionLabel('external',t('Izvor','Source'))+'</a></p>':
      '<p class="muted">'+t('Izvor','Source')+' · '+esc(event.sourceReference||t('Zbirna statistika Randonneurs Srpska/BiH','Randonneurs Srpska/BiH register'))+'</p>';
    const table=riders.length?'<div class="hr-table"><table><thead><tr><th>'+t('Vozač','Rider')+'</th><th>'+t('Vrijeme vožnje / ishod','Ride time / outcome')+'</th></tr></thead><tbody>'+riders.map(([n,v,observed])=>'<tr><td>'+esc(n)+'</td><td>'+esc(bihCondition(v)+(observed?' · '+observed:''))+'</td></tr>').join('')+'</tbody></table></div>':'';
    html.push('<details class="hr-event"><summary><strong>'+title+'</strong> <span>'+esc(status)+'</span></summary>'+table+source+'</details>');
  }
  const permanentRows=[];
  for(const ride of permanents){
    if(!matchesFilters(ride))continue;
    recordFinish(ride.name,ride,ride.time);
    if(!hits(ride.title+' '+ride.name))continue;
    visibleNames.add(ride.name);
    permanentRows.push(ride);
    km+=ride.km;
  }
  const counts=isSlovenia?[t('Breveti bez permanenata','Brevets excluding permanents')+' '+fmt(finished),
    t('Permanenti','Permanents')+' '+fmt(permanentRows.length),
    t('Ukupno','Total')+' '+fmt(finished+permanentRows.length)]:
    [t('Završne liste','Finish sheets')+' '+listed,t('Završene vožnje','Finishes')+' '+finished];
  $('bih-totals').innerHTML='<p><b>'+counts.concat(fmt(km)+' km').join(' · ')+'</b></p>';
  const directory=personalDirectory().riders;
  if(directory){
    for(const name of regionalCountries().keys()){
      if(standings.has(name) || !hits(name)) continue;
      if(bihCroatianFinishes(name,directory).length){
        standings.set(name,{name,finishes:[],count:0,permanentCount:0,km:0});
        visibleNames.add(name);
      }
    }
  }
  const board=hrRankedRiders([...standings.values()],'count').filter(r=>visibleNames.has(r.name));
  const area=$('bih-events');
  const selected=area.querySelector('[data-regional-rider][aria-expanded="true"]')?.dataset.regionalRider;
  const expanded=new Set([...area.querySelectorAll('details[open] > summary')].map(el=>el.getAttribute('aria-label')||el.textContent));
  const permanentTable=permanentRows.length?'<details class="hr-event"><summary><strong>'+
    t('Završeni permanenti','Permanent finishes')+'</strong> · '+fmt(permanentRows.length)+'</summary>'+
    hrTable([t('Datum','Date'),t('Vozač','Rider'),t('Vožnja','Ride'),'km',t('Vrijeme vožnje','Ride time'),t('Izvor','Source')],
      permanentRows.sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name,'hr')).map(r=>[
        esc(fullDate(r.date)),esc(r.name),esc(r.title),fmt(r.km),esc(resultElapsedTime(r)),rcRideSourceCell(r)
      ]),{mobileLabels:true})+'</details>':'';
  area.innerHTML=(board.length?bihRanking(board,directory):'')+
    (html.join('')+permanentTable||'<p>'+t('Nema rezultata za ovaj odabir.','No results match your filters.')+'</p>');
  for(const el of area.querySelectorAll('details > summary')){
    if(expanded.has(el.getAttribute('aria-label')||el.textContent)) el.parentElement.open=true;
  }
  function toggleRider(button){
    const previous=area.querySelector('[data-regional-rider][aria-expanded="true"]');
    if(previous){
      previous.setAttribute('aria-expanded','false');
      previous.closest('tr').nextElementSibling.remove();
      if(previous===button) return;
    }
    const row=button.closest('tr');
    const rider=standings.get(button.dataset.regionalRider);
    const detail=row.parentElement.insertRow(row.sectionRowIndex+1).insertCell();
    detail.colSpan=row.cells.length;
    detail.innerHTML=regionalRiderResults(rider);
    button.setAttribute('aria-expanded','true');
  }
  area.onclick=event=>{
    const button=event.target.closest('button[data-regional-rider]');
    if(button) toggleRider(button);
  };
  if(selected){
    const button=area.querySelector('[data-regional-rider="'+CSS.escape(selected)+'"]');
    if(button) toggleRider(button);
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
  for(const ride of regionalCroatianStarts.get(hrRiderName(name).toLocaleLowerCase('hr'))||[]){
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
function regionalRiderResults(rider){
  const rows=[...rider.finishes].sort((a,b)=>b.ride.date.localeCompare(a.ride.date)).map(({ride,time})=>{
    const permanent=ride.kind==='perm';
    const place=ride.country==='ME'?' ('+rcCountry('ME')+')':'';
    const title=(ride.title || ride.town)+place+(permanent?' · Permanent':'');
    const source=ride.source && !permanent && URL.canParse(ride.source,document.baseURI)
      ? link(new URL(ride.source,document.baseURI).href,t('Izvor','Source')) : rcRideSourceCell(ride);
    return [esc(fullDate(ride.date)),esc(title),fmt(ride.km),esc(time?bihCondition(time):resultElapsedTime(ride)),source || '—'];
  });
  const results=rows.length?hrTable([t('Datum','Date'),t('Brevet','Brevet'),'km',t('Vrijeme vožnje','Ride time'),t('Izvor','Source')],rows,{numbered:true}):
    '<p>'+t('Nema završenih breveta u evidenciji ove države za odabranu godinu i duljinu.','No finishes in this country’s records match the selected year and distance.')+'</p>';
  return '<div class="hr-rider-log"><strong>'+esc(rider.name)+'</strong>'+results+
    '<a class="ui-action ui-action-primary" href="?priznanja=obrasci" data-award-candidate="'+esc(rider.name)+'">'+actionLabel('form',t('Obrasci za priznanja','Award applications'))+'</a></div>';
}
function bihRanking(board,directory){
  const bihView=regionalView();
  const local={BA:'BiH',RS:'SRB',SI:'SLO',MK:'MKD'}[bihView.country];
  const isSlovenia=bihView.country==='SI';
  const headers=[t('Mjesto','Place'),t('Ime i prezime','Full name')];
  if(isSlovenia) headers.push(t('Bez permanenata','Excluding permanents'),t('Permanenti','Permanents'));
  headers.push((isSlovenia?t('Ukupno','Total'):t('Završeci','Finishes'))+' · '+local,'km · '+local);
  const includeHR=Boolean(directory);
  if(includeHR) headers.push(t('Inozemstvo (HR)','Abroad (HR)'),isSlovenia?t('Ukupno SLO + HR','Total SLO + HR'):t('Ukupno','Total'));
  const rows=board.map(r=>{
    const rides=includeHR?bihCroatianFinishes(r.name,directory):null;
    const away=includeHR?'<td>'+bihAwayCell(r.name,rides)+'</td><td>'+(rides?r.count+rides.length:'—')+'</td>':'';
    const types=isSlovenia?'<td>'+fmt(r.count-r.permanentCount)+'</td><td>'+fmt(r.permanentCount)+'</td>':'';
    const name='<button type="button" class="hr-rider" data-regional-rider="'+esc(r.name)+'" aria-expanded="false">'+esc(r.name)+'</button>';
    return '<tr><td>'+(r.count?r.rank+'.':'—')+'</td><td>'+name+'</td>'+types+'<td>'+fmt(r.count)+'</td><td>'+fmt(r.km)+'</td>'+away+'</tr>';
  });
  const note=includeHR?t(' Za vozače s potvrđenom pripadnošću odabranoj državi stupac „Inozemstvo (HR)” broji hrvatske brevete. Odaberi broj za popis vožnji. Crtica označava da nema potvrđene poveznice.',' For verified riders from the selected country, the abroad column counts Croatian brevets. Select a count to see the rides. A dash means no verified link.'):'';

  return '<details class="hr-event" id="bih-ranking"><summary><strong>'+t('Poredak po broju završenih breveta','Ranking by number of finishes')+'</strong></summary><p class="muted">'+t('Vozači s jednakim brojem završetaka dijele mjesto.','Riders with the same number of finishes share a place.')+note+'</p><div class="hr-table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></details>';
}

const regionalCountrySources=Object.fromEntries(Object.entries(regionalArchive.countrySources).map(([code,groups])=>
  [code,new Map(groups.flatMap(([source,names])=>names.map(name=>[hrRiderName(name),source])))]));

// Country declared on the Slovenian organiser's participant lists.
const riderCountryLists=[
  ["AT", ["Alexander Eder"]], // https://www.randonneurs.si/brevet-detail/?slug=1000km-si-2026
  ["AT", ["Hartwig Ganster"]], // https://www.randonneurs.si/brevet-detail/?slug=15-let-portnega-dru-tva-randonneurs-slovenija-2026
  ["AT", ["Georg Klempa"]], // https://www.randonneurs.si/brevet-detail/?slug=bratislava-vecerna-2026
  ["AT", ["Konstantin Wagner"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-1000-km-2026
  ["AT", ["Manfred Spitzwieser"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-600-2026
  ["AT", ["Christian Schwald", "Thomas Schwald"]], // https://www.randonneurs.si/brevet-detail/?slug=nocna-za-najdaljso-noc-2026
  ["AT", ["Karin Eder"]], // https://www.randonneurs.si/brevet-detail/?slug=s-primorske-na-goricko-in-nazaj-2026
  ["AT", ["Thomas Hribernig"]], // https://www.randonneurs.si/brevet-detail/?slug=skok-v-velenjsko-jezero-2026
  ["BA", ["Tunjo Dominković"]], // https://www.randonneurs.si/brevet-detail/?slug=15-let-portnega-dru-tva-randonneurs-slovenija-2026
  ["CA", ["Stephen Kenny"]], // https://www.randonneurs.si/brevet-detail/?slug=6-prestolnic-6-capitals-2026
  ["DE", ["Wagner Olivet"]], // https://www.randonneurs.si/brevet-detail/?slug=1000km-si-2026
  ["DE", ["Jörg Kurzke"]], // https://www.randonneurs.si/brevet-detail/?slug=6-prestolnic-6-capitals-2026
  ["DE", ["Viktor Forian-Szabo"]], // https://www.randonneurs.si/brevet-detail/?slug=budimpesta-2026
  ["DE", ["Johanna Bollen", "Tobias Bollen"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-600-2026
  ["HR", ["Saša Ostojić", "Zlatko Hoić"]], // https://www.randonneurs.si/brevet-detail/?slug=15-let-portnega-dru-tva-randonneurs-slovenija-2026
  ["HR", ["Ivana Štukelj"]], // https://www.randonneurs.si/brevet-detail/?slug=6-prestolnic-6-capitals-2026
  ["HR", ["Davorin Mance", "Filip Lučin", "Robert Kralj"]], // https://www.randonneurs.si/brevet-detail/?slug=bratislava-vecerna-2026
  ["HR", ["Saša Bračko"]], // https://www.randonneurs.si/brevet-detail/?slug=ljubljanskih-600-2026
  ["HR", ["Zvonimir Knežević"]], // https://www.randonneurs.si/brevet-detail/?slug=na-mangart-2026
  ["HR", ["Emil Pospihalj", "Matko Reder"]], // https://www.randonneurs.si/brevet-detail/?slug=nocna-za-najdaljso-noc-2026
  ["HR", ["Marko Omrčen", "Tomislav Stojanović"]], // https://www.randonneurs.si/brevet-detail/?slug=ob-krki-savi-in-sotli
  ["HR", ["Dubravko Prohaska", "Goran Pacak", "Marijano Pluščec", "Miroslav Mihaljević", "Zlatko Novak"]], // https://www.randonneurs.si/brevet-detail/?slug=skok-v-velenjsko-jezero-2026
  ["HR", ["Hrvoje Pezelj"]], // https://www.randonneurs.si/brevet-detail/?slug=zakljucni-brevet
  ["HU", ["Csaba Sinka"]], // https://www.randonneurs.si/brevet-detail/?slug=bratislava-vecerna-2026
  ["HU", ["János Türgyei", "Krizsán László"]], // https://www.randonneurs.si/brevet-detail/?slug=budimpesta-2026
  ["HU", ["Balazs Velekei", "Béla Nikolics", "Gabor Hajdu", "Gyura Gyöngyi", "József Hosszu"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-600-2026
  ["HU", ["Árpád Török"]], // https://www.randonneurs.si/brevet-detail/?slug=nocna-za-najdaljso-noc-2026
  ["HU", ["Sandor Tarczal"]], // https://www.randonneurs.si/brevet-detail/?slug=zakljucni-brevet
  ["IT", ["Silvano Tomasi"]], // https://www.randonneurs.si/brevet-detail/?slug=1000km-si-2026
  ["IT", ["Giovanni Sammartini", "Paolo Starc", "Susanna Marfoglia"]], // https://www.randonneurs.si/brevet-detail/?slug=15-let-portnega-dru-tva-randonneurs-slovenija-2026
  ["IT", ["Francesca Lettig"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-1000-km-2026
  ["IT", ["Mauro Bregant"]], // https://www.randonneurs.si/brevet-detail/?slug=nocna-za-najdaljso-noc-2026
  ["IT", ["Oscar Andrea Sangoi"]], // https://www.randonneurs.si/brevet-detail/?slug=s-primorske-na-goricko-in-nazaj-2026
  ["SI", ["Dušan Ferjan", "Gregor Rebula", "Marjan Rozman", "Željko Klaužar", "Žiga Sernec"]], // https://www.randonneurs.si/brevet-detail/?slug=15-let-portnega-dru-tva-randonneurs-slovenija-2026
  ["SI", ["Branko Kaučič"]], // https://www.randonneurs.si/brevet-detail/?slug=aa-400-2026
  ["SI", ["Primož Dolenc"]], // https://www.randonneurs.si/brevet-detail/?slug=bratislava-jutranja-2026
  ["SI", ["Matjaž Kobal", "Nejc Kavčič", "Sašo Halzer"]], // https://www.randonneurs.si/brevet-detail/?slug=bratislava-vecerna-2026
  ["SI", ["Evgenii Sychev"]], // https://www.randonneurs.si/brevet-detail/?slug=gradovi-na-slovenskem-600-2026
  ["SI", ["Jurij Keržan", "Matjaž Ferjančič"]], // https://www.randonneurs.si/brevet-detail/?slug=ljubljanskih-600-2026
  ["SI", ["Aleksei Miagchenko", "Anže Račič"]], // https://www.randonneurs.si/brevet-detail/?slug=na-mangart-2026
  ["SI", ["Andreja Kikec Trajković"]], // https://www.randonneurs.si/brevet-detail/?slug=nedeljska-razpeljava-ob-soci-nadizi-in-vipavi-2026
  ["SI", ["Fabrizio Loredan", "Jaka Iglič", "Klemen Ličen", "Tanja Kavčič"]], // https://www.randonneurs.si/brevet-detail/?slug=nocna-za-najdaljso-noc-2026
  ["SI", ["David Melihen", "David Oblak", "Jaka Oblak", "Jaša Fišer", "Jernej Zorc", "Marjan Godar", "Miha Čeč", "Peter Osojnik", "Peter Smolej", "Reche Lory Skala", "Samo Majhenič", "Simona Cokan Zaman"]], // https://www.randonneurs.si/brevet-detail/?slug=ob-krki-savi-in-sotli
  ["SI", ["Aleksej Dolinšek"]], // https://www.randonneurs.si/brevet-detail/?slug=s-primorske-na-goricko-in-nazaj-2026
  ["SI", ["Miran Reberc"]], // https://www.randonneurs.si/brevet-detail/?slug=s-primorske-na-goricko-in-nazaj-z-vlakom-2026
  ["SI", ["Andrej Majcen", "Damijan Zupanc", "Damir Joldić", "Damjan Brajnik", "Denis Pungerčar", "Igor Majhenič", "Jani Majar", "Jernej Zitko", "Jure Slabe", "Klemen Šobak", "Kristjan Amon", "Luka Ukmar", "Maja Švajgelj", "Marko Erhart", "Martin Bombač", "Matej Majnik", "Nina Jeseničnik", "Robert Forštner", "Robert Mele", "Sanin Ljuca", "Tomaž Udovč", "Uroš Zika", "Uroš Štefanič", "Vid Okrogelnik", "Zoran Grbić"]], // https://www.randonneurs.si/brevet-detail/?slug=skok-v-velenjsko-jezero-2026
  ["SI", ["Andrej Zaman", "Bojan Trajković", "Boštjan Jaklič", "Marko Baloh", "Matej Grum", "Matic Škerlj", "Srečko Likar"]], // https://www.randonneurs.si/brevet-detail/?slug=zakljucni-brevet
];

const confirmedRiderCountries=new Map();
function recordRiderCountry(raw,code){
  const key=hrRiderName(raw).toLocaleLowerCase('hr');
  if (!confirmedRiderCountries.has(key)) confirmedRiderCountries.set(key,new Set());
  confirmedRiderCountries.get(key).add(code);
}
for (const name of bihRiderCountries.keys()) recordRiderCountry(name,'BA');
for (const [code,people] of Object.entries(regionalCountrySources))
  for (const name of people.keys()) recordRiderCountry(name,code);
for (const [code,names] of riderCountryLists)
  for (const name of names) recordRiderCountry(name,code);
for (const ride of RC_ABROAD) {
  const code=ride.riderSportingNationality || (ride.riderCountryBasis!=='residence' && ride.riderCountry);
  if (code) recordRiderCountry(ride.name,code);
}
// Editor decisions take precedence over source records and ride counts.
const editorRiderCountries=new Map([
  ['Goran Zec','HR'], ['Ivan Galović','HR'], ['Zvonko Ucman','SI'],
  ['Damir Ćurić','HR'], ['Mario Maršić','HR'], ['Zlatko Adžijević','HR'], ['Vjekoslav Ditrih','HR'], ['Đuro Benković','BA']
].map(([name,code])=>[hrRiderName(name).toLocaleLowerCase('hr'),code]));

function riderCountryDecision(rider){
  const editor=editorRiderCountries.get(rider.key);
  if (editor) return {code:editor,status:'confirmed'};
  const confirmed=[...(confirmedRiderCountries.get(rider.key)||[])];
  if (confirmed.length===1) return {code:confirmed[0],status:'confirmed'};
  if (confirmed.length>1) return {status:'conflict',candidates:confirmed};
  const counts=new Map();
  let unknown=0;
  for (const ride of rider.rides){
    const code=brevetStatisticsCountry(ride);
    if (code) counts.set(code,(counts.get(code)||0)+1);
    else unknown++;
  }
  const ranked=[...counts].sort((a,b)=>b[1]-a[1]);
  if (!ranked.length) return {status:'missing'};
  const leaders=ranked.filter(([,n])=>n===ranked[0][1]).map(([code])=>code);
  if (leaders.length>1) return {status:'tie',candidates:leaders};
  if (unknown && ranked[0][1]<=(ranked[1]?.[1]||0)+unknown)
    return {status:'incomplete',candidates:leaders};
  const lead=ranked[0][1];
  const clear=lead>=5 && lead*5>=rider.rides.length*4;
  return {code:leaders[0],status:clear?'clear':'estimated'};
}

function riderNameWithCountry(name){
  const rider=personalPublishedDirectory().riders.get(hrRiderName(name).toLocaleLowerCase('hr'));
  if (!rider) return esc(name);
  const {code,status}=riderCountryDecision(rider);
  if (!code) return esc(name)+' <small class="rider-country" title="'+t('Država nije potvrđena','Country not confirmed')+'">NEP*</small>';
  const label=({BA:'BiH',SI:'SLO',RS:'SRB',MK:'MKD'})[code]||code;
  const estimate=status==='estimated';
  const basedOnRides=status!=='confirmed';
  const hint=rcCountry(code)+(basedOnRides?' · '+t('Procjena prema završenim brevetima','Estimate based on completed brevets'):'');
  return esc(name)+' <small class="rider-country" title="'+esc(hint)+'">'+esc(label)+(estimate?'*':'')+'</small>';
}

function acpDataRequest(code){
  if(code==='BA')return '';
  const place={HR:'za Hrvatsku',SI:'za Sloveniju',RS:'za Srbiju',MK:'za Sjevernu Makedoniju'}[code];
  const subject=t('Dopuna rezultata','Results update')+' – '+(code?rcCountry(code):t('Regija','Region'));
  const message=code?t(
    'Molimo predstavnika ACP-a '+place+' da nam pošalje službene završne liste i ispravke podataka o vozačima kako bi evidencija bila što točnija.',
    'We invite the ACP representative for '+rcCountry(code)+' to send official finish lists and corrections to rider records to help keep the results accurate.'):t(
    'Molimo predstavnike ACP-a za Hrvatsku, Sloveniju, Srbiju i Sjevernu Makedoniju da nam pošalju službene završne liste i ispravke podataka o vozačima kako bi evidencija bila što točnija.',
    'We invite the ACP representatives for Croatia, Slovenia, Serbia and North Macedonia to send official finish lists and corrections to rider records to help keep the results accurate.');
  const body = [t('Država: ', 'Country: ')+(code?rcCountry(code):''), t('Datum, naziv i kilometri breveta: ', 'Date, ride name and distance: '),
    t('Službena završna lista (poveznica ili privitak): ', 'Official finish list (link or attachment): '),
    t('Ispravci podataka o vozačima: ', 'Rider record corrections: ')].join('\r\n');
  return '<div class="acp-request"><p>'+esc(message)+'</p>'+contactEmailLink(t('Pošalji podatke','Send data'),subject,body).outerHTML+'</div>';
}

const regionalCroatianStarts=new Map();
for(const event of regionalArchive.croatianStarts){
  for(const [name,outcome] of event.riders){
    if(!bihIsFinish(outcome)) continue;
    const key=hrRiderName(name).toLocaleLowerCase('hr');
    if(!regionalCroatianStarts.has(key)) regionalCroatianStarts.set(key,[]);
    regionalCroatianStarts.get(key).push({date:event.date,year:event.date.slice(0,4),km:event.km,title:event.town});
  }
}

const bihMontenegroStarts=bihArchiveEvents.filter(event=>event.country==='ME');
function brevetStatisticsCountry(ride){
  const start=ride.startCountry||ride.country;
  if(start!=='ME') return start;
  if(ride.organizerCountry) return ride.organizerCountry==='BA'?'BA':start;
  // Older records lack an organiser but identify the same archived event.
  return bihMontenegroStarts.some(e=>e.date===ride.date && e.km===ride.km &&
    (ride.title||'').includes(e.town))?'BA':start;
}

const regionView={year:'',query:'',limit:50};
const regionCountries=['HR','BA','RS','SI','MK'];

function regionHistory(){
  const open=$('region-history')?.open;
  return `<details class="hr-event" id="region-history"${open?' open':''}>
    <summary><strong>${t('Povijest breveta u regiji','Brevet history in the region')}</strong></summary>
    <h3>${rcCountry('HR')} · 2009.</h3>
    <p>${t('Ares Buršić pokrenuo je Randonneurs Croatie 2009. godine. Prvi hrvatski brevet, <strong>BRM 200 Sveta Nedelja</strong>, održan je 3. listopada 2009. Osnivačka skupština današnje udruge <em>Randoneri Hrvatske – Randonneurs Croatie</em> održana je 15. ožujka 2026.',
          'Ares Buršić started Randonneurs Croatie in 2009. The first Croatian brevet, <strong>BRM 200 Sveta Nedelja</strong>, took place on 3 October 2009. The founding assembly of the present association, <em>Randoneri Hrvatske – Randonneurs Croatie</em>, took place on 15 March 2026.')}</p>
    <p><a href="https://randonneurscroatie.hr/o-nama/">Randonneurs Croatie</a> · <a href="https://randonneurscroatie.hr/iz-arhive-prvi-hrvatski-brevet-sveta-nedelja-2009/">${t('Prvi hrvatski brevet','First Croatian brevet')}</a> · <a href="https://randonneurscroatie.hr/o-nama/statut/">${t('Statut','Statutes')}</a></p>
    <h3>${rcCountry('BA')} · 2012.</h3>
    <p>${t('Željko Vrbovčan, predstavnik Audax Cluba Parisien za Bosnu i Hercegovinu, organizirao je 2012. u Banjoj Luci prvu seriju breveta. Poslije su se organiziranju breveta pridružili i randoneri iz Šamca, Obudovca i Brčkog.',
          'In 2012, Željko Vrbovčan, the Audax Club Parisien representative for Bosnia and Herzegovina, organised the first brevet series in Banja Luka. Randonneurs from Šamac, Obudovac and Brčko later joined as organisers.')}</p>
    <p><a href="https://6yka.com/bih/da-li-ste-culi-za-brevet-trku-u-kojoj-biciklisti-uzivaju-vise-od-100-godina/">BUKA · ${t('Razgovor s Bojanom Šljokićem','Interview with Bojan Šljokić')}</a></p>
    <h3>${rcCountry('SI')} · 2007.</h3>
    <p>${t('Prvi brevet u Sloveniji održan je 2007. godine. Četiri godine poslije, 2011., osnovano je <strong>Športno društvo Randonneurs Slovenija</strong>.',
          'The first Slovenian brevet took place in 2007. Four years later, in 2011, <strong>Športno društvo Randonneurs Slovenija</strong> was founded.')}</p>
    <p><a href="https://www.randonneurs.si/about/">Randonneurs Slovenija</a></p>
    <h3>${rcCountry('RS')} · 2011.</h3>
    <p>${t('Igor Ralić, prvi predstavnik Audax Cluba Parisien za Srbiju, pokrenuo je organiziranje breveta u zemlji. Prvi službeni breveti u suradnji s ACP-om voze se od 2011. godine.',
          'Igor Ralić, the first Audax Club Parisien representative for Serbia, introduced brevets to the country. Official brevets have been held in cooperation with ACP since 2011.')}</p>
    <p><a href="https://www.randonneurs-serbia.rs/">Randonneurs Serbia</a></p>
    <h3>${rcCountry('MK')} · 2025.</h3>
    <p>${t('Igor Talevski i predsjednik Audax Cluba Parisien Luc Coppin potpisali su 11. srpnja 2025. u Parizu sporazum o partnerstvu kojim je <strong>Randonneurs Macedonia</strong> postala referentna udruga ACP-a za zemlju.',
          'On 11 July 2025 in Paris, Igor Talevski and Audax Club Parisien president Luc Coppin signed the partnership agreement naming <strong>Randonneurs Macedonia</strong> as the ACP reference association for the country.')}</p>
  </details>`;
}

function regionPage(){
  const index=personalPublishedDirectory();
  const years=new Set();
  const board=[];
  for(const rider of index.riders.values()){
    const {code,candidates=[]}=riderCountryDecision(rider);
    const regional=code?regionCountries.includes(code):
      candidates.length>0 && candidates.every(c=>regionCountries.includes(c));
    if(!regional) continue;
    const counts=new Map();
    let total=0;
    for(const ride of rider.rides){
      const country=brevetStatisticsCountry(ride)||'';
      const year=String(ride.year);
      years.add(year);
      if(regionView.year && regionView.year!==year) continue;
      const byCountry=counts.get(country)||{count:0,permanents:0};
      byCountry.count++;
      if(ride.kind==='perm') byCountry.permanents++;
      counts.set(country,byCountry);
      total++;
    }
    if(total) board.push({name:rider.name,counts,total});
  }
  board.sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name,'hr'));
  board.forEach((row,i)=>{row.rank=i && row.total===board[i-1].total?board[i-1].rank:i+1;});
  $('other').innerHTML='<h2>'+t('Regija','Region')+'</h2>'+acpDataRequest()+regionHistory()+'<p>'+t(
    'Poredak vozača iz Hrvatske, BiH, Srbije, Slovenije i Sjeverne Makedonije po broju svih evidentiranih breveta, uključujući permanente, u svim zemljama. Za raspodjelu po državama otvori ime vozača.',
    'Ranking of riders from Croatia, Bosnia and Herzegovina, Serbia, Slovenia and North Macedonia by all recorded brevet finishes, including permanents, worldwide. Select a rider to see the breakdown by country.')+'</p>'+
    '<div class="hr-rank-filters"><label>'+t('Kalendarska godina','Calendar year')+'<select id="region-year">'+
    bihOptions([...years].sort().reverse(),regionView.year,t('Sve godine','All years'))+'</select></label><label>'+
    t('Vozač','Rider')+'<input id="region-search" type="search" value="'+esc(regionView.query)+'"></label></div><div id="region-ranking"></div>';
  function show(){
    const terms=hrSearchText(hrRiderName(regionView.query)).split(' ').filter(Boolean);
    const matches=board.filter(r=>terms.every(term=>hrSearchText(r.name).includes(term)));
    const rows=matches.slice(0,regionView.limit).map(r=>[r.rank+'.',
      '<details><summary data-award-candidate="'+esc(r.name)+'">'+riderNameWithCountry(r.name)+'</summary>'+[...r.counts].sort((a,b)=>b[1].count-a[1].count).map(([country,{count,permanents}])=>
        esc(country?rcCountry(country):t('Država nepotvrđena','Country unconfirmed'))+' · '+fmt(count)+
        (permanents?' ('+t('permanenti','permanents')+' '+fmt(permanents)+')':'')).join('<br>')+'</details>',fmt(r.total)]);
    $('region-ranking').innerHTML=(rows.length?hrTable([t('Mjesto','Rank'),t('Ime i prezime','Rider'),t('Ukupno breveta','Total brevets')],rows):
      '<p>'+t('Nema evidentiranih breveta za ovaj odabir.','No recorded brevets for this selection.')+'</p>')+
      (matches.length>regionView.limit?btn('region-more',t('Prikaži još','Show more')):'');
    if($('region-more')) $('region-more').onclick=()=>{regionView.limit+=50;show();};
  }
  $('region-search').oninput=e=>{regionView.query=e.target.value;regionView.limit=50;show();};
  $('region-year').onchange=e=>{regionView.year=e.target.value;regionView.limit=50;renderStatistics();};
  show();
}
