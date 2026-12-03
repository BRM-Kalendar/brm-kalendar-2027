const rcCountryNames={HR:['Hrvatska','Croatia'],SI:['Slovenija','Slovenia'],RS:['Srbija','Serbia'],BA:['Bosna i Hercegovina','Bosnia and Herzegovina'],ME:['Crna Gora','Montenegro'],MK:['Sjeverna Makedonija','North Macedonia'],FR:['Francuska','France'],IT:['Italija','Italy'],AU:['Australija','Australia'],AT:['Austrija','Austria'],BE:['Belgija','Belgium'],HU:['Mađarska','Hungary'],GB:['Ujedinjena Kraljevina','United Kingdom'],PL:['Poljska','Poland'],RO:['Rumunjska','Romania'],CZ:['Češka','Czechia'],SK:['Slovačka','Slovakia']};
const rcForeign={year:'',country:'',kind:'sve',rider:'',membership:'all'};
function rcCountry(c){return rcCountryNames[c]?t(...rcCountryNames[c]):c;}
function rcRideCountry(ride) {
  if (!ride.country) return t('Država nepotvrđena','Country unconfirmed');
  if (ride.kind !== 'fleche' || !ride.organizerCountry) return rcCountry(ride.country);
  const organiser = rcCountry(ride.organizerCountry)+' ('+t('organizator','organiser')+')';
  return ride.startCountry && ride.startCountry !== ride.organizerCountry
    ? rcCountry(ride.startCountry)+' ('+t('start','start')+') · '+organiser : organiser;
}
function rcRideKm(ride) { return ride.km == null ? '—' : fmt(ride.km); }
function rcMissingKmNote() {
  return t('Crtica u stupcu km označava potvrđen završetak za koji još nedostaje ostvarena kilometraža ekipe. U zbroj kilometara ulaze poznate udaljenosti.',
    'A dash in the km column marks a confirmed finish with team distance still unknown. Mileage totals include known distances.');
}
function rcMembership(ride) {
  if (ride.priorRoster) return 'prior';
  return ride.clubUnverified ? 'unknown' : 'season';
}
function rcAbroadAwardEvents(){
  return RC_ABROAD.filter(r=>r.date && r.hom && ['brm','lrm'].includes(r.kind)).map(r=>({
    date:r.date,originalDate:r.originalDate,rc12Month:r.rc12Month,kind:r.kind,km:r.km,title:r.title,countryLabel:rcCountry(r.country),url:r.resultSource||r.source,
    riders:[{name:r.name,km:r.km,time:r.time||'',hom:r.hom}]}));
}
function rcAbroadPage() {
  const all=RC_ABROAD, f=rcForeign;
  const choices=(id,caption,opts,current)=>'<label>'+caption+'<select id="'+id+'">'+opts.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===current?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
  const allYears=[...new Set(all.map(r=>String(r.year)))].sort().reverse();
  $('other').innerHTML='<h2>'+t('RC u inozemstvu','RC abroad')+'</h2><p class="hr-scope-note">'+t('Prikaz obuhvaća klupsku evidenciju RC-a i potvrđene inozemne završetke vozača iz Hrvatske. U tablici je prikazana država starta. Kod Flèchea navedena je i država organizatora ako je poznata. Herceg Novi i Šćepan Polje možeš pronaći pod Crnom Gorom ili pod državom organizatora, Bosnom i Hercegovinom. Za zajednički prikaz breveta i ultra vožnji odaberi „Sve vožnje”.','Includes RC club records and verified foreign finishes by Croatian riders. The table shows the start country. For a Flèche it also identifies the organising country when known. Find Herceg Novi and Šćepan Polje under Montenegro or under the organiser’s country, Bosnia and Herzegovina. Select “All rides” to view brevets and ultra finishes together.')+'</p><div class="hr-filters">'+
    choices('abroad-year',t('Godina','Year'),[['',t('Sve godine','All years')],...allYears.map(y=>[y,y])],f.year)+
    choices('abroad-country',t('Država starta ili organizatora','Start or organiser country'),[['',t('Sve države','All countries')],...Object.keys(rcCountryNames).map(c=>[c,rcCountry(c)])],f.country)+
    choices('abroad-kind',t('Vrsta vožnje','Ride type'),[['sve',t('Sve vožnje','All rides')],['brevets',t('Svi breveti','All brevets')],['brm','BRM'],['lrm','LRM 1200+'],['pbp','Paris–Brest–Paris'],['fleche','Flèche'],['perm',t('Permanenti','Permanents')],['ultra',t('Ostale ultra vožnje','Other ultra rides')]],f.kind)+
    choices('abroad-membership',t('Evidencija RC-a','RC membership evidence'),[
      ['all',t('Svi evidentirani','All documented riders')],
      ['season',t('RC potvrđen za godinu vožnje','RC documented in the year of the ride')],
      ['prior',t('RC evidentiran u ranijoj sezoni','RC documented in an earlier season')],
      ['unknown',t('Potvrđena RH, bez potvrde kluba RC','Croatian rider, RC affiliation unconfirmed')]],f.membership)+
    '<label>'+t('Vozač ili vožnja','Rider or ride')+'<input type="search" id="abroad-rider" value="'+esc(f.rider)+'"></label></div><div id="abroad-list"></div>';
  rcAbroadRows();
}
function rcRideTitle(ride) {
  const p=ride.placing;
  if (!p) return ride.title;
  return ride.title+' · '+t('ukupno','overall')+' '+p.overall+'. · '+p.category+' '+p.rank+'.';
}
function rcAbroadSources(r, {compact = false} = {}) {
  const links=[];
  if (r.bookYear && r.bookPage) {
    const href='arhiva-rc/'+r.bookYear+'-homologirani-kilometri.pdf#page='+r.bookPage;
    links.push('<a class="link" href="'+esc(href)+'" target="_blank" rel="noopener">'+esc('RC '+r.bookYear+', '+t('str.','p.')+' '+r.bookPage)+'</a>');
  } else if (r.source && r.source!==r.resultSource) links.push(link(r.source,t('Evidencija','Record')));
  if (r.riderSource && r.riderSource!==r.resultSource && (r.bookPage || r.riderSource!==r.source) && r.riderSource!==r.clubSource) links.push(link(r.riderSource,t('Dodatni izvor','Additional source')));
  if (r.sportsCountrySource) links.push(link(r.sportsCountrySource,t('Sportska oznaka','Sporting nationality')));
  if (r.clubSource && r.clubSource!==r.resultSource) links.push(link(r.clubSource,t('Klub','Club')));
  if (r.startSource) links.push(link(r.startSource,t('Start','Start')));
  if (r.resultSource) links.push(link(r.resultSource,t('Rezultat','Result')));
  if (r.resultFile) {
    const distance=r.coveredKm ? ' · '+t('prijeđeno','distance covered')+' '+fmt(r.coveredKm)+' km' : '';
    links.push('<a class="link" href="rezultati/'+encodeURIComponent(r.resultFile)+'" target="_blank" rel="noopener">'+t('Završna lista (PDF)','Final results (PDF)')+'</a>'+distance);
  }
  const sources = links.filter(Boolean);
  if (!compact || sources.length < 2) return sources.join(' · ');
  return '<details class="abroad-sources"><summary>'+t('Izvori','Sources')+' ('+sources.length+
    ')</summary><ul>'+sources.map(source => '<li>'+source+'</li>').join('')+'</ul></details>';
}
function rcAbroadRows(){
  const f=rcForeign,q=hrSearchText(f.rider);
  const a=RC_ABROAD.filter(r=>(f.membership==='all'||rcMembership(r)===f.membership)&&(!f.year||String(r.year)===f.year)&&(!f.country||r.country===f.country||r.organizerCountry===f.country||r.startCountry===f.country)&&
    (f.kind==='sve'||(f.kind==='brevets'?r.kind!=='ultra':r.kind===f.kind))&&hrSearchText([r.name,r.title,r.pbpPlate].filter(Boolean).join(' ')).includes(q))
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
  totals.push(fmt(a.reduce((n,r)=>n+(r.km ?? 0),0))+' km');
  const showBihCoverage=(!f.year||f.year==='2026')&&(!f.country||f.country==='BA');
  const bihReport=showBihCoverage?'<p><a class="link" href="bih-2026.html?lang='+t('hr','en')+'">'+t('Obuhvat sezone BiH 2026.','Bosnia and Herzegovina · 2026 season coverage')+'</a></p>':'';
  const lrmRegister=f.kind==='lrm' ? '<p>'+link('https://www.randonneur.me/index.html',t('Međunarodni registar homologacija LRM-a','International LRM results register'))+'</p>' : '';
  $('abroad-list').innerHTML='<p>'+totals.join(' · ')+'</p>'+lrmRegister+bihReport+
    (f.membership==='prior'?'<p class="muted">'+t('Potvrđeni breveti ulaze u poredak vozača. Klupska pripadnost za ove je zapise dokumentirana u ranijoj sezoni.','Confirmed brevets count towards rider standings. For these records, RC affiliation is documented in an earlier season.')+'</p>':'')+
    (a.length?board('km',t('Po kilometrima','By kilometres'))+board('count',countTitle)+
    hrTable([t('Vozač','Rider'),t('Država','Country'),(a.some(r=>r.endDate)?t('Datum vožnje','Ride date'):t('Start / godina','Start / year')),t('Vožnja','Ride'),'km',t('Vrijeme vožnje','Ride time'),(a.some(r=>r.pbpPlate)?t('Broj / oznaka','Number / ID'):t('Homologacija','Homologation')),t('Izvor','Source')],
      a.map(r=>[esc(r.name)+(r.riderCountryBasis==='residence'?' <small>'+esc(r.riderSportingNationality==='PL'?'POL':r.riderSportingNationality)+' · '+t('prebivalište RH','resident of Croatia')+'</small>':''),esc(rcRideCountry(r)),r.date?esc(fullDate(r.date)+(r.endDate?' – '+fullDate(r.endDate):'')):String(r.year),esc(rcRideTitle(r))+(r.kind==='perm'?' · Permanent':''),rcRideKm(r),esc(r.time||'—'),r.pbpPlate || r.archiveRef || r.nonAcpSource ? hrHomLink(r) : esc(r.hom||'—'),
        rcAbroadSources(r, {compact: true})]), {mobileLabels: true}):'<p>'+t('U bazi još nema potvrđenih završetaka za ovaj odabir.','No verified finishes for this selection have been recorded yet.')+'</p>')+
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
