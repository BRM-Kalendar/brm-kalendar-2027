const rcCountryNames={DE:['Njemačka','Germany'],CA:['Kanada','Canada'],HR:['Hrvatska','Croatia'],SI:['Slovenija','Slovenia'],RS:['Srbija','Serbia'],BA:['Bosna i Hercegovina','Bosnia and Herzegovina'],ME:['Crna Gora','Montenegro'],MK:['Sjeverna Makedonija','North Macedonia'],FR:['Francuska','France'],IT:['Italija','Italy'],AU:['Australija','Australia'],AT:['Austrija','Austria'],BE:['Belgija','Belgium'],HU:['Mađarska','Hungary'],GB:['Ujedinjena Kraljevina','United Kingdom'],PL:['Poljska','Poland'],RO:['Rumunjska','Romania'],CZ:['Češka','Czechia'],SK:['Slovačka','Slovakia']};
// Confirmed BiH finishes with public status and elapsed time.
function addConfirmedForeignRides(){
RC_ABROAD.push(
  {"date":"2014-07-26","year":2014,"country":"BA","kind":"brm","title":"BRM 600 km Banja Luka","km":600,"name":"Ivan Rogić","time":"39:59","clubUnverified":true,"bib":"3","sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2016-09-03","year":2016,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Robert Bogdanić","time":"10:46","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2017-06-24","year":2017,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Nenad Ciglar","time":"10:35","bookYear":2015,"bookPage":8,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2017-08-12","year":2017,"country":"BA","kind":"brm","title":"BRM 600 km Obudovac","km":600,"name":"Robert Bogdanić","time":"33:35","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2017-09-23","year":2017,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Mladen Tomljanović","time":"12:45","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2017-09-23","year":2017,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Vjekoslav Vondrouš","time":"11:44","bookYear":2015,"bookPage":11,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-04-14","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Obudovac","km":200,"name":"Nenad Ciglar","time":"10:26","bookYear":2015,"bookPage":8,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-04-28","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Gradiška","km":200,"name":"Nenad Ciglar","time":"9:10","bookYear":2015,"bookPage":8,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-05-05","year":2018,"country":"BA","kind":"brm","title":"BRM 300 km Banja Luka","km":300,"name":"Vjekoslav Vondrouš","time":"19:41","bookYear":2015,"bookPage":11,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-05-12","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Anđelko Hrženjak","time":"12:30","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-05-12","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Nedeljko Pelarini","time":"12:30","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-10-13","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Laktaši","km":200,"name":"Darko Kos","time":"9:15","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2018-10-13","year":2018,"country":"BA","kind":"brm","title":"BRM 200 km Laktaši","km":200,"name":"Robert Bogdanić","time":"9:15","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2019-05-04","year":2019,"country":"BA","kind":"brm","title":"BRM 300 km Obudovac","km":300,"name":"Nenad Ciglar","time":"18:06","bookYear":2015,"bookPage":8,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2019-06-23","year":2019,"country":"BA","kind":"lrm","title":"RandoParadise – Laktaši 2000","km":2000,"name":"Damir Ćurić","time":"199:56","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2019-08-24","year":2019,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Nedeljko Pelarini","time":"12:05","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2019-09-14","year":2019,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Vjekoslav Vondrouš","time":"10:35","bookYear":2015,"bookPage":11,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2019-10-26","year":2019,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Nenad Ciglar","time":"12:25","bookYear":2015,"bookPage":8,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2021-09-11","year":2021,"country":"BA","kind":"brm","title":"BRM 200 km Banja Luka","km":200,"name":"Darko Kos","time":"10:48","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2021-10-09","year":2021,"country":"BA","kind":"brm","title":"BRM 200 km Laktaši","km":200,"name":"Darko Kos","time":"13:17","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2022-04-30","year":2022,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Nedeljko Pelarini","time":"9:53","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2022-05-14","year":2022,"country":"BA","kind":"brm","title":"BRM 200 km Bihać","km":200,"name":"Aleksandar Hadeljan","time":"9:38","bookYear":2022,"bookPage":1,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2022-05-14","year":2022,"country":"BA","kind":"brm","title":"BRM 200 km Bihać","km":200,"name":"Saša Bračko","time":"9:38","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2022-07-16","year":2022,"country":"BA","kind":"brm","title":"BRM 200 km Derventa","km":200,"name":"Darko Kos","time":"10:17","bookYear":2022,"bookPage":7,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-04-29","year":2023,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Đuro Benković","time":"9:30","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-05-13","year":2023,"country":"BA","kind":"brm","title":"BRM 300 km Šamac","km":300,"name":"Đuro Benković","time":"15:48","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-05-21","year":2023,"country":"BA","kind":"brm","title":"BRM 600 km Šamac","km":600,"name":"Đuro Benković","time":"38:10","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-06-03","year":2023,"country":"BA","kind":"brm","title":"BRM 200 km Gradiška","km":200,"name":"Blaž Skender","time":"7:30","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-07-01","year":2023,"country":"BA","kind":"brm","title":"BRM 200 km Derventa","km":200,"name":"Đuro Benković","time":"8:00","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-07-29","year":2023,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Josip Lešić","time":"10:10","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2023-07-29","year":2023,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Đuro Benković","time":"10:10","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-04-20","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Obudovac","km":200,"name":"Đuro Benković","time":"11:04","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-07-06","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Derventa","km":200,"name":"Josip Vinković","time":"8:08","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-07-27","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Josip Lešić","time":"11:45","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-07-27","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Nedeljko Pelarini","time":"11:45","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-07-27","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Đuro Benković","time":"11:45","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-08-31","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Obudovac","km":200,"name":"Josip Vinković","time":"11:04","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-08-31","year":2024,"country":"BA","kind":"brm","title":"BRM 200 km Obudovac","km":200,"name":"Đuro Benković","time":"10:20","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-09-21","year":2024,"country":"BA","kind":"brm","title":"BRM 400 km Brčko","km":400,"name":"Josip Lešić","time":"18:05","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2024-09-21","year":2024,"country":"BA","kind":"brm","title":"BRM 400 km Brčko","km":400,"name":"Đuro Benković","time":"18:05","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-04-05","year":2025,"country":"BA","kind":"brm","title":"BRM 200 km Obudovac","km":200,"name":"Đuro Benković","time":"10:27","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-04-27","year":2025,"country":"BA","kind":"brm","title":"BRM 300 km Brčko","km":300,"name":"Đuro Benković","time":"15:21","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-06-07","year":2025,"country":"BA","kind":"brm","title":"BRM 200 km Gradiška","km":200,"name":"Blaž Skender","time":"11:45","bookYear":2024,"bookPage":3,"priorRoster":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-07-26","year":2025,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Josip Vinković","time":"10:48","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-07-26","year":2025,"country":"BA","kind":"brm","title":"BRM 200 km Orašje","km":200,"name":"Luka Pejić","time":"12:40","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-09-20","year":2025,"country":"BA","kind":"brm","title":"BRM 200 km Brčko","km":200,"name":"Alen Gratz","time":"09:14","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"},
  {"date":"2025-09-20","year":2025,"country":"BA","kind":"brm","title":"BRM 400 km Brčko","km":400,"name":"Đuro Benković","time":"17:58","clubUnverified":true,"homologated":true,"sourceReference":"Randonneurs Srpska / BiH"}
);
}
const rcForeign={year:'',country:'',kind:'sve',rider:'',membership:'all'};
function rcCountry(c){return rcCountryNames[c]?t(...rcCountryNames[c]):c;}
function rcRideCountry(ride) {
  if (!ride.country) return t('Država nepotvrđena','Country unconfirmed');
  if ((ride.startCountry||ride.country)==='ME' && brevetStatisticsCountry(ride)==='BA')
    return rcCountry('BA')+' ('+t('start u Crnoj Gori','start in Montenegro')+')';
  if (ride.kind !== 'fleche' || !ride.organizerCountry) return rcCountry(ride.country);
  const organiser = rcCountry(ride.organizerCountry)+' ('+t('organizator','organiser')+')';
  return ride.startCountry && ride.startCountry !== ride.organizerCountry
    ? rcCountry(ride.startCountry)+' ('+t('start','start')+') · '+organiser : organiser;
}
function rcRideKm(ride) { return ride.km == null ? '—' : fmt(ride.km); }
function rcMissingKmNote() {
  return t('Crtica u stupcu km znači da je završetak potvrđen, a kilometraža ekipe još nije poznata.',
    'A dash in the km column means the finish is confirmed and the team distance is still unknown.');
}
function rcMembership(ride) {
  if (ride.priorRoster) return 'prior';
  return ride.clubUnverified ? 'unknown' : 'season';
}
function rcAbroadAwardEvents(){
  return RC_ABROAD.filter(r=>r.date && r.hom && ['brm','lrm'].includes(r.kind)).map(r=>({
    date:r.date,originalDate:r.originalDate,rc12Month:r.rc12Month,kind:r.kind,km:r.km,title:r.title,countryLabel:rcCountry(r.country),url:rcRideSource(r).url,
    riders:[{name:hrRiderName(r.name),km:r.km,time:r.time||'',hom:r.hom}]}));
}
function rcAbroadFinishes() {
  const {foreign,riders}=personalPublishedDirectory();
  const existing=new Set(RC_ABROAD);
  const confirmedSeasons=new Set(RC_ABROAD.filter(ride=>rcMembership(ride)==='season')
    .map(ride=>JSON.stringify([hrRiderName(ride.name),String(ride.year)])));
  const fromSlovenia=[];
  for(const ride of foreign){
    if(existing.has(ride) || ride.country!=='SI' || !isForeignBrevet(ride)) continue;
    const name=hrRiderName(ride.name);
    const rider=riders.get(name.toLocaleLowerCase('hr'));
    if(!rider) continue;
    const {code,status}=riderCountryDecision(rider);
    if(code==='HR' && status==='confirmed') {
      fromSlovenia.push({...ride,name,clubUnverified:!confirmedSeasons.has(JSON.stringify([name,String(ride.year)]))});
    }
  }
  return RC_ABROAD.concat(fromSlovenia);
}
function rcAbroadPage() {
  const all=rcAbroadFinishes(), f=rcForeign;
  const choices=(id,caption,opts,current)=>'<label>'+caption+'<select id="'+id+'">'+opts.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===current?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
  const allYears=[...new Set(all.map(r=>String(r.year)))].sort().reverse();
  $('other').innerHTML='<h2>'+t('RC u inozemstvu','RC abroad')+'</h2><p class="hr-scope-note">'+t('Prikaz obuhvaća klupsku evidenciju RC-a i potvrđene inozemne završetke vozača iz Hrvatske. U tablici je prikazana država starta. Kod Flèchea navedena je i država organizatora ako je poznata. Za zajednički prikaz breveta i ultra vožnji odaberi „Sve vožnje”.','Includes RC club records and verified foreign finishes by Croatian riders. The table shows the start country. For a Flèche it also identifies the organising country when known. Select “All rides” to view brevets and ultra finishes together.')+'</p><div class="hr-filters abroad-filters">'+
    choices('abroad-year',t('Godina','Year'),[['',t('Sve godine','All years')],...allYears.map(y=>[y,y])],f.year)+
    choices('abroad-country',t('Država starta ili organizatora','Start or organiser country'),[['',t('Sve države','All countries')],...Object.keys(rcCountryNames).map(c=>[c,rcCountry(c)])],f.country)+
    choices('abroad-kind',t('Vrsta vožnje','Ride type'),[['sve',t('Sve vožnje','All rides')],['brevets',t('Svi breveti','All brevets')],['brm','BRM'],['lrm','LRM 1200+'],['pbp','Paris–Brest–Paris'],['fleche','Flèche'],['perm',t('Permanenti','Permanents')],['ultra',t('Ostale ultra vožnje','Other ultra rides')]],f.kind)+
    choices('abroad-membership',t('Evidencija RC-a','RC membership evidence'),[
      ['all',t('Svi evidentirani','All documented riders')],
      ['season',t('RC potvrđen za godinu vožnje','RC documented in the year of the ride')],
      ['prior',t('RC evidentiran u ranijoj sezoni','RC documented in an earlier season')],
      ['unknown',t('Potvrđena RH, bez potvrde kluba RC','Croatian rider, RC affiliation unconfirmed')]],f.membership)+
    '<label>'+t('Vozač ili vožnja','Rider or ride')+'<input type="search" id="abroad-rider" value="'+esc(f.rider)+'"></label></div><div id="abroad-list"></div>';
  rcAbroadRows(all);
}
function rcRideTitle(ride) {
  const p=ride.placing;
  const placing = p ? ' · '+t('ukupno','overall')+' '+p.overall+'. · '+p.category+' '+p.rank+'.' : '';
  const covered = ride.coveredKm ? ' · '+t('prijeđeno','distance covered')+' '+fmt(ride.coveredKm)+' km' : '';
  return ride.title+placing+covered;
}
function rcBookReference(record, pageLabel = 'str.') {
  return record.bookYear && record.bookPage ? 'RC '+record.bookYear+', '+pageLabel+' '+record.bookPage : '';
}
// A yearbook can establish a finish only if it covers that ride's season.
function rcRideSource(ride, pageLabel = 'str.') {
  if (ride.sourceReference) return {reference:ride.sourceReference};
  if (ride.resultFile) {
    const url = new URL('rezultati/'+encodeURIComponent(ride.resultFile),document.baseURI).href;
    return {url, kind:'result'};
  }
  const url = ride.resultSource || ride.url || ride.homSource;
  if (url) return {url, kind:'result'};
  if (ride.source) return {url:ride.source, kind:'record'};
  if (!ride.priorRoster && (!ride.bookYear || Number(ride.bookYear) === Number(ride.year))) {
    const reference = rcBookReference(ride,pageLabel);
    if (reference || ride.yearbookUrl) return {url:ride.yearbookUrl, reference, kind:'yearbook'};
  }
  return {};
}
function rcRideSourceCell(ride) {
  const {url, kind, reference} = rcRideSource(ride,t('str.','p.'));
  if (kind === 'result') return link(url,t('Rezultat','Result')) || '—';
  if (kind === 'record') return link(url,t('Evidencija','Record')) || '—';
  const label = reference || t('Godišnjak RC-a','RC yearbook');
  return (url && link(url,label)) || esc(reference || '—');
}
function rcAbroadRows(all=rcAbroadFinishes()){
  const f=rcForeign,q=hrSearchText(hrRiderName(f.rider));
  const a=all.map(ride=>{
    const name=hrRiderName(ride.name);
    return name===ride.name ? ride : {...ride,name};
  }).filter(r=>(f.membership==='all'||rcMembership(r)===f.membership)&&(!f.year||String(r.year)===f.year)&&(!f.country||r.country===f.country||brevetStatisticsCountry(r)===f.country||r.organizerCountry===f.country||r.startCountry===f.country)&&
    (f.kind==='sve'||(f.kind==='brevets'?r.kind!=='ultra':r.kind===f.kind))&&hrSearchText([r.name,r.title,rideBib(r)].filter(Boolean).join(' ')).includes(q))
    .sort((a,b)=>b.year-a.year||a.name.localeCompare(b.name,'hr')||a.title.localeCompare(b.title,'hr'));
  const riders=new Map();for(const r of a){const s=riders.get(r.name)||{name:r.name,km:0,count:0};s.km+=r.km ?? 0;s.count++;riders.set(r.name,s);}
  const board=(key,title)=>'<details class="panel"><summary>'+title+'</summary>'+hrTable([t('Mjesto','Rank'),t('Vozač','Rider'),title],
    hrRankedRiders([...riders.values()],key).map(r=>[fmt(r.rank),esc(r.name),fmt(r[key])]))+'</details>';
  const countTitle=f.kind==='sve'?t('Po broju vožnji','By ride count'):
    f.kind==='ultra'?t('Po broju ultra vožnji','By ultra finishes'):t('Po broju breveta','By brevet count');
  let totals=[t('Završeci','Finishes'),fmt(a.length)];
  if (f.kind==='sve') {
    const ultra=a.filter(r=>r.kind==='ultra').length;
    totals.push(t('Breveti','Brevets'),fmt(a.length-ultra),t('Ultra vožnje','Ultra rides'),fmt(ultra));
  } else if (f.kind!=='ultra') {
    totals.push(t('S datumom i brojem homologacije','With date and homologation number'),fmt(a.filter(r=>r.date&&r.hom).length));
  }
  if (f.kind==='sve' || f.kind==='brevets') {
    const permanents=a.filter(r=>r.kind==='perm').length;
    if(permanents) totals.push(
      t('Breveti bez permanenata','Brevets excluding permanents'),fmt(a.filter(r=>r.kind!=='perm'&&r.kind!=='ultra').length),
      t('Permanenti','Permanents'),fmt(permanents));
  }
  totals.push(fmt(a.reduce((n,r)=>n+(r.km ?? 0),0))+' km');
  const showBihCoverage=(!f.year||f.year==='2026')&&(!f.country||f.country==='BA');
  const bihReport=showBihCoverage?'<p><a class="link" href="bih-2026.html?lang='+t('hr','en')+'">'+t('Obuhvat sezone BiH 2026.','Bosnia and Herzegovina · 2026 season coverage')+'</a></p>':'';
  const lrmRegister=f.kind==='lrm' ? '<p>'+link('https://www.randonneur.me/index.html',t('Međunarodni registar homologacija LRM-a','International LRM results register'))+'</p>' : '';
  $('abroad-list').innerHTML='<p>'+totals.join(' · ')+'</p>'+lrmRegister+bihReport+
    (f.membership==='prior'?'<p class="muted">'+t('Potvrđeni breveti ulaze u poredak vozača. Klupska pripadnost za ove je zapise dokumentirana u ranijoj sezoni.','Confirmed brevets count towards rider standings. For these records, RC affiliation is documented in an earlier season.')+'</p>':'')+
    (a.length?board('km',t('Po kilometrima','By kilometres'))+board('count',countTitle)+
    hrTable([t('Vozač','Rider'),t('Država','Country'),(a.some(r=>r.endDate)?t('Datum vožnje','Ride date'):t('Start / godina','Start / year')),t('Vožnja','Ride'),'km',t('Vrijeme vožnje','Ride time'),(a.some(rideBib)?t('Broj / oznaka','Number / ID'):t('Homologacija','Homologation')),t('Izvor','Source')],
      a.map(r=>[esc(r.name)+(r.riderCountryBasis==='residence'?' <small>'+esc(r.riderSportingNationality==='PL'?'POL':r.riderSportingNationality)+' · '+t('prebivalište RH','resident of Croatia')+'</small>':''),esc(rcRideCountry(r)),r.date?esc(fullDate(r.date)+(r.endDate?' – '+fullDate(r.endDate):'')):String(r.year),esc(rcRideTitle(r))+(r.kind==='perm'?' · Permanent':''),rcRideKm(r),esc(r.time||'—'),hrHomLink(r),
        rcRideSourceCell(r)]), {mobileLabels:true,numbered:true}):'<p>'+t('U bazi još nema potvrđenih završetaka za ovaj odabir.','No verified finishes for this selection have been recorded yet.')+'</p>')+
    (a.some(r=>r.km==null)?'<p class="muted">'+rcMissingKmNote()+'</p>':'')+
    (a.some(r=>r.pbpPlate)?'<p class="muted">'+t('PBP prikazuje startni broj uz potvrđeni završetak. Klik na broj otvara službeni rezultat.','For PBP finishers, the bib number links to the official result.')+'</p>':'')+
    '<p class="muted">'+t('Crtica označava da izvor ne donosi osobni broj homologacije. Za takav nastup možeš pregledati izvor. U pregled serija SR i RC12 ulaze prihvatljive homologirane vožnje hrvatskih vozača. Za dodjelu priznanja RC12 vrijede pravila Randonneurs Croatie.','A dash means the source does not publish an individual homologation number. The SR and RC12 series include eligible homologated rides by Croatian riders. Randonneurs Croatie rules govern the RC12 award.')+'</p>';
}
document.addEventListener('change',ev=>{
  const k={'abroad-year':'year','abroad-country':'country','abroad-kind':'kind','abroad-membership':'membership'}[ev.target.id];
  if(k){
    rcForeign[k]=ev.target.value;
    rcAbroadRows();
  }
});
document.addEventListener('input',ev=>{if(ev.target.id==='abroad-rider'){rcForeign.rider=ev.target.value;rcAbroadRows();}});

// Regional result sheets. Times are confirmed finishes; DNS/DNF are roster entries only.
const BIH_RESULT_SHEETS = [
  {"date":"2026-12-05","km":200,"place":"Orašje","country":"BA","anchor":":~:text=5.%20decembar%202026","results":[["Đuro Benković","DNS"],["Tunjo Dominković","10:45"],["Petar Gerstman","DNS"],["Josip Lešić","DNS"],["Mario Maršić","12:05"],["Igor Prevendar","9:45"],["Tomislav Stojanović","10:45"],["Siniša Vojtulek","11:35"]]},
  {"date":"2026-10-23","km":600,"place":"Banja Luka","country":"BA","anchor":":~:text=23.%20oktobar%202026","results":[["Živko Savić","36:04"]]},
  {"date":"2026-10-10","km":200,"place":"Laktaši","country":"BA","anchor":"h.fcgs74h0j07_l","results":[["Mladen Ilišević","DNF"],["Nemanja Keser","9:30"],["Stevan Medić","9:30"],["Srđan Milaković","DNF"],["Zoran Nježić","DNF"]]},
  {"date":"2026-09-19","km":200,"place":"Banja Luka","country":"BA","anchor":"h.qf09cpebc11z_l","results":[["Darko Kos","13:05"],["Blaž Skender","13:05"],["Željko Vrbovčan","DNS"],["Jovan Živković","13:05"]]},
  {"date":"2026-09-12","km":400,"place":"Brčko","country":"BA","anchor":"h.rpiah4ossmpz_l","results":[["Nedeljko Joveljić","22:38"],["Mario Maršić","19:28"],["Siniša Vojtulek","19:28"],["Jovan Živković","19:56"]]},
  {"date":"2026-09-12","km":300,"place":"Brčko","country":"BA","anchor":"h.taiv7pwym8wz_l","results":[["Slaven Crnogorac","DNS"],["Vanja Grčević","13:15"]]},
  {"date":"2026-09-12","km":200,"place":"Brčko","country":"BA","anchor":"h.fiupmhe3v8cn_l","results":[["Milenko Lazarević","DNF"],["Aco Malić","DNF"],["Goran Stevanović","DNF"]]},
  {"date":"2026-09-05","km":300,"place":"Trebinje","country":"BA","anchor":"h.eo3wnck22oxw_l","results":[["Aleksandar Janošević","19:30"],["Riccardo Kuhar","14:38"]]},
  {"date":"2026-09-05","km":200,"place":"Trebinje","country":"BA","anchor":"h.j8s2gt3r62n7_l","results":[["Goran Bogosavljević","13:01"],["Tunjo Dominković","13:29"],["Nedeljko Joveljić","13:29"],["Mario Maršić","13:29"],["Marjan Rozman","13:29"],["Jovan Živković","DNF"]]},
  {"date":"2026-08-29","km":400,"place":"Zvornik","country":"BA","anchor":"h.io3sdwdu5jo4_l","results":[["Radovan Brčin","25:45"],["Dragiša Glišić","25:45"],["Aleksandar Kojić","19:31"]]},
  {"date":"2026-08-29","km":200,"place":"Prozor","country":"BA","anchor":"h.69q1ruoggbfw_l","results":[["Tunjo Dominković","12:25"],["Josip Jozić","12:25"],["Tomislav Stojanović","12:25"]]},
  {"date":"2026-08-22","km":1000,"place":"Banja Luka","country":"BA","anchor":"h.x39b0jrgx341_l","results":[["Slaven Salji","69:07"],["Jovan Živković","DNF"]]},
  {"date":"2026-08-22","km":600,"place":"Banja Luka","country":"BA","anchor":"h.bjnkzibg3ybt_l","results":[["Saša Jovanović","DNF"],["Stevan Medić","DNF"],["Srđan Milaković","DNF"],["Srđan Stolica","DNF"]]},
  {"date":"2026-08-08","km":200,"place":"Derventa","country":"BA","anchor":"h.k27unrnzdfop_l","results":[["Vahid Ahmetlić","7:55"],["Goran Bogosavljević","DNS"],["Ivan Galović","9:55"],["Petar Gerstman","11:15"],["Nebojša Grabovac","9:30"],["Radenko Kovačević","9:30"],["Semir Mešić","7:55"],["Srđan Milaković","9:30"],["Mladen Milošević","9:30"],["Vedran Pešut","11:15"],["Slaven Salji","9:30"],["Srđan Stolica","9:30"],["Mile Torbica","9:30"],["Duško Živanić","9:30"],["Jovan Živković","9:30"]]},
  {"date":"2026-07-25","km":200,"place":"Orašje","country":"BA","anchor":"h.i1fziomfji9i_l","results":[["Dario Abičić","11:30"],["Robert Araranković","12:38"],["Tomislav Bačani","12:38"],["Đuro Benković","9:50"],["Branka Bobić","DNF"],["Matej Činkole","10:15"],["Tunjo Dominković","11:40"],["Zlatko Hoić","11:43"],["Nedeljko Joveljić","11:28"],["Nemanja Keser","9:50"],["Željko Klaužar","DNF"],["Mensur Krdžalić","9:50"],["Đorđe Kupusović","8:20"],["Aco Malić","DNF"],["Stevan Medić","10:15"],["Mustafa Mehmedalić","DNF"],["Srđan Milaković","9:50"],["Matija Nedaća","DNS"],["Zvonimir Oršolić","DNF"],["Saša Ostojić","11:43"],["Luka Pejić","12:47"],["Nedeljko Pelarini","9:50"],["Vedran Pešut","12:38"],["Marjan Rozman","DNF"],["Živko Savić","8:20"],["Srđan Starčević","9:50"],["Goran Stevanović","8:20"],["Tomislav Stojanović","11:43"],["Srđan Stolica","9:50"],["Nikola Tojčić","11:30"],["Josip Vinković","11:42"],["Bojan Vujić","10:25"],["Goran Zec","12:52"],["Jovan Živković","11:40"],["Perica Živković","13:28"]]},
  {"date":"2026-07-11","km":1000,"place":"Banja Luka","country":"BA","anchor":"h.8fu3mfqymlrb_l","results":[["Micheal Brady","73:40"],["Trevor Costello","72:02"],["Eamon Daly","73:40"],["John Gilleran","73:40"],["Noel Kelly","73:40"],["Aleksandar Kojić","72:53"],["Padraig Marrey","73:40"],["Slaven Salji","DNF"],["Jovan Živković","DNF"]]},
  {"date":"2026-07-05","km":200,"place":"Banja Luka","country":"BA","anchor":"h.50zus7iz3qwp_l","results":[["Darijo Borojević","DNS"],["Željko Vrbovčan","DNF"]]},
  {"date":"2026-07-04","km":300,"place":"Zvornik","country":"BA","anchor":"h.ksysfhwfkdr1_l","results":[["Boško Đerić","DNF"],["Milan Radović","DNF"]]},
  {"date":"2026-06-27","km":200,"place":"Šćepan Polje","country":"ME","anchor":"h.5ezyfnafveqt_l","results":[["Tunjo Dominković","DNF"],["Nemanja Keser","13:05"],["Mario Maršić","13:25"],["Stevan Medić","13:30"],["Marjan Rozman","13:25"],["Srđan Starčević","13:05"],["Jovan Živković","DNF"]]},
  {"date":"2026-06-19","km":1000,"place":"Multistart","country":"BA","anchor":"h.7gs04fgup9xu_l","results":[["Đuro Benković","63:43"],["Dragiša Glišić","73:50"],["Nedeljko Joveljić","74:16"],["Slaviša Jović","DNF"],["Aleksandar Kojić","DNF"],["Josip Lešić","63:43"],["Jovan Živković","DNF"]]},
  {"date":"2026-06-13","km":200,"place":"Gradiška","country":"BA","anchor":"h.i54ens2xix5k_l","results":[["Zoran Arbutina","10:30"],["Bojan Basta","10:30"],["Branka Bobić","12:30"],["Slobodan Bojić","7:30"],["Tunjo Dominković","10:18"],["Mladen Kačavenda","10:30"],["Dragan Kasagić","10:30"],["Nemanja Keser","10:30"],["Mensur Krdžalić","10:30"],["Đorđe Kupusović","7:30"],["Stevan Medić","10:30"],["Bojan Nježić","10:30"],["Živko Savić","7:30"],["Salmir Solo","DNS"],["Mihajlo Voruna","7:30"],["Jovan Živković","10:18"]]},
  {"date":"2026-05-30","km":400,"place":"Višegrad","country":"BA","anchor":"h.3zqcqc740d18_l","results":[["Vanja Grčević","DNS"],["Vladislav Mikavica","26:50"],["Igor Mučibabić","26:50"]]},
  {"date":"2026-05-24","km":200,"place":"Zvornik","country":"BA","anchor":"h.6jqgz6z0yqxv_l","results":[["Nebojša Aćimović","10:32"],["Aleksandar Bošković","10:37"],["Radovan Brčin","7:55"],["Ninoslav Dobrijević","10:00"],["Boško Đerić","12:37"],["Dragiša Glišić","8:30"],["Vanja Grčević","11:55"],["Darko Gušić","DNS"],["Aleksandar Janošević","9:36"],["Aleksandar Kojić","10:55"],["Dragan Lazarević","12:00"],["Milenko Lazarević","12:00"],["Borislav Petrić","11:55"],["Radivoje Prtvar","10:38"],["Milan Radović","12:00"],["Đorđe Ristić","12:00"],["Živko Savić","7:55"],["Goran Stevanović","7:58"],["Slobodan Stevanović","12:14"],["Tadija Tadić","12:38"],["Mladen Tomić","12:00"],["Mihajlo Tošić","7:58"],["Dragan Vukelić","12:00"]]},
  {"date":"2026-05-24","km":200,"place":"Tešanj","country":"BA","anchor":"h.dt6hv83r14xy_l","results":[["Vahid Ahmetlić","9:43"],["Vehid Bilinović","9:43"],["Tunjo Dominković","9:50"],["Alem Karahodžić","DNS"],["Oliver Katić","10:10"],["Nemanja Keser","9:50"],["Mensur Krdžalić","9:50"],["Stevan Medić","9:50"],["Rusmir Prazina","9:43"],["Salmir Solo","9:43"],["Srđan Starčević","9:50"]]},
  {"date":"2026-05-09","km":200,"place":"Bijeljina","country":"BA","url":"bih-2026.html#bijeljina-200","reference":"Završna lista predstavnika ACP-a za BiH","results":[["Mladen Burazor","DNF"],["Darko Gušić","12:19"],["Aleksandar Bošković","DNS"],["Nebojša Aćimović","12:35"],["Goran Stevanović","10:04"],["Mladen Tomić","DNS"],["Slobodan Stevanović","DNS"],["Radivoje Prtvar","12:19"],["Boriša Jovanović","DNF"]]},
  {"date":"2026-05-09","km":300,"place":"Bijeljina","country":"BA","anchor":"h.n00ixmccbg9k_l","results":[["Radovan Brčin","17:40"],["Dragiša Glišić","17:40"],["Aleksandar Kojić","17:40"]]},
  {"date":"2026-05-09","km":200,"place":"Sarajevo","country":"BA","anchor":"h.q4mohm8wsycu_l","results":[["Emir Bajtarević","9:02"],["Raul Bravo","12:00"],["Jasmin Grebić","12:00"],["Adnan Kadribašić","9:02"],["Davor Kadribašić","9:02"],["Zlatko Šarić","9:02"]]},
  {"date":"2026-05-03","km":200,"place":"Obudovac","country":"BA","anchor":"h.gwj3jh9v0v7m_l","results":[["Dragiša Glišić","9:35"],["Vanja Grčević","9:35"],["Aleksandar Janošević","8:10"],["Nedeljko Joveljić","11:45"],["Mladen Kačavenda","DNF"],["Nemanja Keser","9:45"],["Aco Malić","DNF"],["Stevan Medić","9:45"],["Srđan Starčević","9:45"],["Mladen Šokčević","DNF"],["Zoran Tešić","9:45"],["Mladen Tomić","11:05"],["Jovan Živković","10:09"]]},
  {"date":"2026-04-25","km":300,"place":"Brčko","country":"BA","anchor":"h.ptquedbu0aoz_l","results":[["Đuro Benković","15:45"],["Radovan Brčin","19:06"],["Dragiša Glišić","19:06"],["Alen Gratz","15:15"],["Vanja Grčević","15:45"],["Nedeljko Joveljić","19:06"],["Nemanja Keser","15:45"],["Aleksandar Kojić","19:06"],["Josip Lešić","15:45"],["Igor Prevendar","15:41"],["Siniša Vojtulek","15:15"],["Jovan Živković","17:25"]]},
  {"date":"2026-04-25","km":200,"place":"Brčko","country":"BA","anchor":"h.q12dqujb34fl_l","results":[["Mario Balatinac","12:54"],["Tunjo Dominković","10:10"],["Vladimir Hodak","9:17"],["Tomislav Kremer","9:17"],["Milenko Lazarević","11:48"],["Milan Pejić","13:22"],["Borislav Petrić","11:48"],["Radivoje Prtvar","13:22"]]},
  {"date":"2026-04-18","km":200,"place":"Mostar","country":"BA","anchor":"h.9nrqm7q33xaf_l","results":[["Matej Činkole","12:30"],["Tunjo Dominković","12:30"],["Nedeljko Joveljić","13:19"],["Darko Kos","9:08"],["Mario Maršić","12:30"],["Stevan Medić","11:20"],["Mustafa Mehmedalić","DNF"],["Srđan Milaković","11:20"],["Marko Omrčen","12:30"],["Marjan Rozman","12:30"],["Blaž Skender","11:05"],["Srđan Starčević","9:08"],["Tomislav Stojanović","12:30"],["Josip Vinković","12:30"],["Jovan Živković","12:40"]]},
  {"date":"2026-04-04","km":200,"place":"Čokori","country":"BA","anchor":"h.lj8ab7o3j74v_l","results":[["Zoran Arbutina","DNS"],["Bojan Basta","DNS"],["Tunjo Dominković","11:15"],["Nedeljko Joveljić","13:29"],["Mladen Kačavenda","DNS"],["Nemanja Keser","10:50"],["Ljubomir Manojlović","DNS"],["Stevan Medić","11:05"],["Srđan Milaković","10:50"],["Goran Milojčić","12:20"],["Zoran Nježić","13:00"],["Živko Savić","DNS"],["Srđan Starčević","10:50"],["Mićo Stevandić","DNF"],["Mladen Šokčević","DNS"],["Zoran Tešić","10:53"],["Mladen Tomić","13:29"],["Željko Vrbovčan","DNF"],["Jovan Živković","11:15"]]},
  {"date":"2026-03-14","km":200,"place":"Laktaši","country":"BA","anchor":"h.fj7xbtxkgakh_l","results":[["Siniša Đurić","11:50"],["Anja Galić","11:50"],["Nemanja Keser","8:51"],["Milenko Ljubanić","9:21"],["Ljubomir Manojlović","9:28"],["Duško Marić","DNS"],["Stevan Medić","8:51"],["Srđan Milaković","8:51"],["Bojan Nježić","9:18"],["Zoran Nježić","9:28"],["Velinko Ostojić","9:21"],["Zoran Tešić","8:51"],["Željko Vrbovčan","12:30"],["Jovan Živković","9:37"]]},
  {"date":"2026-03-07","km":200,"place":"Herceg Novi","country":"ME","anchor":"h.wllh2v1kd9fo_l","results":[["Miloš Bekrić","11:35"],["Radovan Brčin","DNS"],["Matej Činkole","11:25"],["Tunjo Dominković","11:45"],["Dragiša Glišić","10:45"],["Aleksandar Janošević","11:35"],["Igor Jerosimović","12:00"],["Nedeljko Joveljić","13:28"],["Zoran Kačavenda","11:35"],["Aleksandar Kojić","10:45"],["Gregor Ljubi","DNS"],["Aco Malić","DNF"],["Mario Maršić","11:25"],["Natalija Popović","11:50"],["Marjan Rozman","11:25"],["Josip Vinković","11:25"],["Jovan Živković","11:45"]]},
  {"date":"2026-02-28","km":200,"place":"Mostar","country":"BA","anchor":"h.4le4fmo7b40f_l","results":[["Tunjo Dominković","11:35"],["Aleksandar Janošević","11:35"],["Jelena Vukosavljević","13:10"],["Jovan Živković","11:35"]]},
  {"date":"2017-06-10","km":200,"place":"Brčko","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 452","results":[["Tunjo Dominković","12:30"]]},
  {"date":"2018-08-12","km":200,"place":"Obudovac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 689","results":[["Tunjo Dominković","12:36"]]},
  {"date":"2019-07-06","km":300,"place":"Banja Luka","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 831","results":[["Tunjo Dominković","14:48"]]},
  {"date":"2019-08-03","km":200,"place":"Laminci","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 837","results":[["Tunjo Dominković","13:15"]]},
  {"date":"2019-08-31","km":200,"place":"Obudovac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 851","results":[["Tunjo Dominković","12:36"]]},
  {"date":"2019-10-12","km":200,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 886","results":[["Tunjo Dominković","11:14"]]},
  {"date":"2020-05-09","km":200,"place":"Banja Luka","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 914","results":[["Tunjo Dominković","12:43"]]},
  {"date":"2020-05-16","km":200,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 941","results":[["Tunjo Dominković","9:40"]]},
  {"date":"2020-08-15","km":200,"place":"Brčko","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1150","results":[["Tunjo Dominković","11:50"]]},
  {"date":"2020-09-12","km":300,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1220","results":[["Tunjo Dominković","16:22"]]},
  {"date":"2020-09-26","km":200,"place":"Krupa na Vrbasu","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1234","results":[["Tunjo Dominković","12:31"]]},
  {"date":"2020-10-10","km":200,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1242","results":[["Tunjo Dominković","11:05"]]},
  {"date":"2020-12-19","km":200,"place":"Banja Luka","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1262","results":[["Tunjo Dominković","10:13"]]},
  {"date":"2021-04-17","km":200,"place":"Randoweek","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1301","results":[["Tunjo Dominković","11:33"]]},
  {"date":"2021-05-29","km":200,"place":"Srbac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1397","results":[["Tunjo Dominković","9:57"]]},
  {"date":"2021-08-21","km":200,"place":"Brčko","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1517","results":[["Tunjo Dominković","10:37"]]},
  {"date":"2021-09-11","km":200,"place":"Šamac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1573","results":[["Tunjo Dominković","9:35"]]},
  {"date":"2021-09-25","km":200,"place":"Trebinje","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1586","results":[["Tunjo Dominković","13:15"]]},
  {"date":"2021-12-17","km":200,"place":"Banja Luka","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1615","results":[["Tunjo Dominković","11:28"]]},
  {"date":"2022-05-21","km":200,"place":"Obudovac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1689","results":[["Tunjo Dominković","10:29"]]},
  {"date":"2022-05-24","km":400,"place":"Šamac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1695","results":[["Tunjo Dominković","20:35"]]},
  {"date":"2022-08-06","km":300,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1862","results":[["Tunjo Dominković","15:55"]]},
  {"date":"2022-08-27","km":200,"place":"Čović Polje","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1874","results":[["Tunjo Dominković","8:55"]]},
  {"date":"2022-10-09","km":200,"place":"Laktaši","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1953","results":[["Tunjo Dominković","9:50"]]},
  {"date":"2023-03-04","km":200,"place":"Trebinje","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 1967","results":[["Tunjo Dominković","11:53"]]},
  {"date":"2023-04-08","km":200,"place":"Banja Luka","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2004","results":[["Tunjo Dominković","10:22"]]},
  {"date":"2023-04-29","km":200,"place":"Brčko","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2037","results":[["Tunjo Dominković","9:30"]]},
  {"date":"2023-05-13","km":300,"place":"Šamac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2071","results":[["Tunjo Dominković","15:48"]]},
  {"date":"2023-05-21","km":600,"place":"Šamac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2091","results":[["Tunjo Dominković","37:40"]]},
  {"date":"2023-05-23","km":400,"place":"Šamac","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2096","results":[["Tunjo Dominković","22:35"]]},
  {"date":"2023-07-01","km":200,"place":"Derventa","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2244","results":[["Tunjo Dominković","8:00"]]},
  {"date":"2023-07-29","km":200,"place":"Orašje","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2286","results":[["Tunjo Dominković","10:10"]]},
  {"date":"2023-09-09","km":200,"place":"Trebinje","country":"BA","reference":"Statistika Randonneurs Srpska/BiH · 2338","results":[["Tunjo Dominković","13:16"]]},
  {"date":"2025-03-08","km":200,"place":"Herceg Novi","country":"ME","url":"https://brm-kalendar.github.io/brm-kalendar-2027/rezultati/BRM_2025-03-08_Herceg_Novi_200.webp","results":[["Tunjo Dominković","11:45"]]},
  // ACP BiH corrections for the personal DNS/DNF list. Finishes come from the archive.
  {"date":"2025-06-13","km":600,"place":"Banja Luka · B-HARD","country":"BA","url":"https://www.bhardultrarace.com/2025-b-hard-results/","reference":"Potvrda predstavnika ACP-a za BiH","results":[["Hannes Macherhammer","DNF"],["Fikret Fazlić","DNF"],["Simon Räder","DNF"]]},
  {"date":"2024-06-15","km":1200,"place":"Banja Luka · B-HARD","country":"BA","url":"https://www.bhardultrarace.com/2024-b-hard-results/","reference":"Potvrda predstavnika ACP-a za BiH","results":[["Alpár Levente","DNF"]]},
  {"date":"2024-06-15","km":600,"place":"Banja Luka · B-HARD","country":"BA","url":"https://www.bhardultrarace.com/2024-b-hard-results/","reference":"Potvrda predstavnika ACP-a za BiH","results":[["Melwyn Pereira","DNF"]]},
  {"date":"2024-06-15","km":200,"place":"Banja Luka · B-HARD","country":"BA","url":"https://www.bhardultrarace.com/2024-b-hard-results/","reference":"Potvrda predstavnika ACP-a za BiH","results":[["Miloš Blagojević","DNF"],["Ivan Mađar","DNF"],["Željko Mihaljčić","DNF"]]}
];
