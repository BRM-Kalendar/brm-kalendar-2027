const rcCountryNames={SI:['Slovenija','Slovenia'],RS:['Srbija','Serbia'],BA:['Bosna i Hercegovina','Bosnia and Herzegovina'],MK:['Sjeverna Makedonija','North Macedonia'],FR:['Francuska','France'],IT:['Italija','Italy'],AU:['Australija','Australia'],AT:['Austrija','Austria'],BE:['Belgija','Belgium'],HU:['Mađarska','Hungary']};
const rcForeign={year:'',country:'',kind:'brevets',rider:'',membership:'all'};
function rcCountry(c){return rcCountryNames[c]?t(...rcCountryNames[c]):c;}
function rcAbroadAwardEvents(){
  return RC_ABROAD.filter(r=>!r.priorRoster && r.date && r.hom && ['brm','lrm'].includes(r.kind)).map(r=>({
    date:r.date,kind:r.kind,km:r.km,title:r.title,countryLabel:rcCountry(r.country),url:r.resultSource||r.source,
    riders:[{name:r.name,km:r.km,time:r.time||'',hom:r.hom}]}));
}
function rcAbroadPage() {
  const all=RC_ABROAD, f=rcForeign;
  const choices=(id,caption,opts,current)=>'<label>'+caption+'<select id="'+id+'">'+opts.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===current?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
  const allYears=[...new Set(all.map(r=>String(r.year)))].sort().reverse();
  $('other').innerHTML='<h2>'+t('RC u inozemstvu','RC abroad')+'</h2><p class="hr-scope-note">'+t('Testna faza. Prikazani su potvrđeni nastupi vozača iz evidencije RC-a ili s izričito navedenim klubom RC. Obuhvat ovisi o dostupnim izvorima.','Test phase. Covers verified results for riders in the RC records or explicitly registered with RC. Coverage depends on the available sources.')+'</p><div class="hr-filters">'+
    choices('abroad-year',t('Godina','Year'),[['',t('Sve godine','All years')],...allYears.map(y=>[y,y])],f.year)+
    choices('abroad-country',t('Država','Country'),[['',t('Sve države','All countries')],...Object.keys(rcCountryNames).map(c=>[c,rcCountry(c)])],f.country)+
    choices('abroad-kind',t('Vrsta vožnje','Ride type'),[['brevets',t('Svi breveti','All brevets')],['brm','BRM'],['lrm','LRM 1200+'],['pbp','Paris–Brest–Paris'],['ultra',t('Ostale ultra vožnje','Other ultra rides')]],f.kind)+
    choices('abroad-membership',t('Evidencija RC-a','RC membership evidence'),[
      ['all',t('Svi evidentirani','All documented riders')],
      ['season',t('RC potvrđen za godinu vožnje','RC documented in the year of the ride')],
      ['prior',t('RC evidentiran u ranijoj sezoni','RC documented in an earlier season')]],f.membership)+
    '<label>'+t('Vozač ili vožnja','Rider or ride')+'<input type="search" id="abroad-rider" value="'+esc(f.rider)+'"></label></div><div id="abroad-list"></div>';
  rcAbroadRows();
}
function rcAbroadSources(r) {
  const links=[];
  if (r.bookYear && r.bookPage) {
    const href='arhiva-rc/'+r.bookYear+'-homologirani-kilometri.pdf#page='+r.bookPage;
    links.push('<a class="link" href="'+esc(href)+'" target="_blank" rel="noopener">'+esc('RC '+r.bookYear+', '+t('str.','p.')+' '+r.bookPage)+'</a>');
  } else if (r.source && r.source!==r.resultSource) links.push(link(r.source,t('Evidencija','Record')));
  if (r.clubSource && r.clubSource!==r.resultSource) links.push(link(r.clubSource,t('Klub','Club')));
  if (r.resultSource) links.push(link(r.resultSource,t('Rezultat','Result')));
  return links.join(' · ');
}
function rcAbroadRows(){
  const f=rcForeign,q=hrSearchText(f.rider);
  const a=RC_ABROAD.filter(r=>(f.membership==='all'||Boolean(r.priorRoster)===(f.membership==='prior'))&&(!f.year||String(r.year)===f.year)&&(!f.country||r.country===f.country)&&
    (f.kind==='brevets'?r.kind!=='ultra':r.kind===f.kind)&&hrSearchText(r.name+' '+r.title).includes(q))
    .sort((a,b)=>b.year-a.year||a.name.localeCompare(b.name,'hr')||a.title.localeCompare(b.title,'hr'));
  const riders=new Map();for(const r of a){const s=riders.get(r.name)||{name:r.name,km:0,count:0};s.km+=r.km;s.count++;riders.set(r.name,s);}
  const board=(key,title)=>'<details class="panel"><summary>'+title+'</summary>'+hrTable([t('Mjesto','Rank'),t('Vozač','Rider'),title],
    hrRankedRiders([...riders.values()],key).map(r=>[fmt(r.rank),esc(r.name),fmt(r[key])]))+'</details>';
  $('abroad-list').innerHTML='<p>'+fmt(a.length)+' '+t('završetaka','finishes')+' · '+t('S datumom i brojem homologacije','With date and homologation number')+' · '+fmt(a.filter(r=>r.date&&r.hom).length)+' · '+fmt(a.reduce((n,r)=>n+r.km,0))+' km</p>'+
    (f.membership==='prior'?'<p class="muted">'+t('Potvrđeni breveti ulaze u poredak vozača. Klupska pripadnost za ove je zapise dokumentirana u ranijoj sezoni.','Confirmed brevets count towards rider standings. For these records, RC affiliation is documented in an earlier season.')+'</p>':'')+
    (a.length?board('km',t('Po kilometrima','By kilometres'))+board('count',f.kind==='ultra'?t('Po broju ultra vožnji','By ultra finishes'):t('Po broju breveta','By brevet count'))+
    hrTable([t('Vozač','Rider'),t('Država','Country'),(a.some(r=>r.endDate)?t('Datum vožnje','Ride date'):t('Start / godina','Start / year')),t('Vožnja','Ride'),'km',t('Vrijeme vožnje','Ride time'),t('Homologacija','Homologation'),t('Izvor','Source')],
      a.map(r=>[esc(r.name),esc(rcCountry(r.country)),r.date?esc(fullDate(r.date)+(r.endDate?' – '+fullDate(r.endDate):'')):String(r.year),esc(r.title),fmt(r.km),esc(r.time||'—'),esc(r.hom||'—'),
        rcAbroadSources(r)])):'<p>'+t('Za ovaj odabir još nema potvrđenih rezultata.','No verified results for this selection yet.')+'</p>')+
    '<p class="muted">'+t('Crtica označava da izvor ne donosi osobni broj homologacije. Za takav nastup možeš pregledati izvor. U obrasce se prenose vožnje s datumom i homologacijskim brojem.','A dash means the source does not publish an individual homologation number. Only rides with a date and number are transferred to application forms.')+'</p>';
}
document.addEventListener('change',ev=>{
  const k={'abroad-year':'year','abroad-country':'country','abroad-kind':'kind','abroad-membership':'membership'}[ev.target.id];
  if(k){
    rcForeign[k]=ev.target.value;
    rcAbroadRows();
  }
});
document.addEventListener('input',ev=>{if(ev.target.id==='abroad-rider'){rcForeign.rider=ev.target.value;rcAbroadRows();}});
