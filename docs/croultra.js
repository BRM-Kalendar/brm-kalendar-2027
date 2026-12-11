const croUltraView={year:'',hours:'',resultAge:'',registrations:false,category:'',country:'',group:''};

function croAgeGroups(){
  return [['M50-','M 50−'],['M50+','M 50+'],['F50-',t('Ž 50−','W 50−')],['F50+',t('Ž 50+','W 50+')]];
}

// Older sheets have both combined and age-specific solo categories.
function croResultAge(category){
  const code=category.toUpperCase().replace(/\s/g,'');
  if(code.includes('&') || !code.includes('SOLO'))return '';
  if(code.endsWith('W<50'))return 'F50-';
  if(code.endsWith('W50+'))return 'F50+';
  const match=code.match(/50([+-])([MFW])$/);
  if(!match)return '';
  return (match[2]==='M'?'M':'F')+'50'+match[1];
}

function renderCroUltra() {
  if(croUltraView.registrations){
    $('other').innerHTML='<section class="panel"><h2>CroULTRA · Oriovac</h2>'+croUltraTabs()+croUltraEntries()+'</section>';
    return;
  }
  const {year,hours,resultAge}=croUltraView;
  const rows=croUltraResults.filter(r=>(!year || String(r.year)===year) && (!hours || r.h===Number(hours)) &&
    (!resultAge || croResultAge(r.cat)===resultAge));
  const placed=rows.filter(r=>r.status==='Plasman');
  const summary=[
    [t('Nastupi','Entries'),rows.length],
    [t('Plasmani','Classified'),placed.length],
    [t('Diskvalifikacije','Disqualifications'),rows.filter(r=>r.status==='DSQ').length],
    [t('Kilometri plasiranih','Classified kilometres'),placed.reduce((sum,r)=>sum+r.km,0)]
  ];
  const years=Object.keys(croUltraEditions).reverse();
  const winners=placed.filter(r=>resultAge?r.rank===1:r.winner).sort((a,b)=>b.year-a.year || b.h-a.h || (a.winner||'').localeCompare(b.winner||'','hr'));
  const allRows=[...rows].sort((a,b)=>b.year-a.year || b.h-a.h || a.cat.localeCompare(b.cat,'hr') || (a.rank??Infinity)-(b.rank??Infinity));
  const summaryText=summary.map(([label,value])=>esc(label)+' <strong>'+fmt(value)+'</strong>').join(' · ');
  const yearSelect=field(t('Godina','Year'),sel('croultra-year',[['',t('Sve godine','All years')],...years.map(y=>[y,y])],year));
  const durationSelect=field(t('Trajanje','Duration'),sel('croultra-hours',[['',t('Sva trajanja','All durations')],...[6,12,24].map(h=>[h,h+' h'])],hours));
  const ages=new Map(croAgeGroups());
  const ageSelect=field(t('Dobna kategorija','Age group'),sel('croultra-age',[['',t('Sve kategorije','All categories')],...ages],resultAge));
  const sources=years.filter(y=>!year || y===year).map(y=>actionLink(croUltraEditions[y][0],t('Završna lista','Final results')+' '+y,'external')).join(' ');
  $('other').innerHTML='<section class="panel"><h2>CroULTRA · Oriovac</h2>'+croUltraTabs()+'<p>'+
    t('Ultramaratonska biciklistička utrka na 6, 12 i 24 sata. Jedan nastup predstavlja pojedinca ili ekipu. Kilometri se vode zasebno od breveta.',
      'An ultra-distance cycling race over 6, 12 and 24 hours. An entry represents one individual or team. Distances are recorded separately from brevets.')+'</p>'+
    '<div class="hr-rank-filters">'+yearSelect+durationSelect+ageSelect+'</div>'+
    (resultAge?'<p class="muted">'+t('Prikazani su samo rezultati za koje je organizator zasebno naveo dobnu kategoriju.',
      'Only results with a separate age group in the official standings are shown.')+'</p>':'')+
    '<p role="status">'+summaryText+'</p>'+
    (rows.length?'<h3>'+(resultAge?t('Pobjednici kategorije','Category winners')+' · '+ages.get(resultAge):
      t('Pobjednici solo po godinama','Solo winners by year'))+'</h3>'+
    hrTable([t('Godina','Year'),t('Trajanje','Duration'),t('Kategorija','Category'),t('Ime i prezime','Rider'),'km'],
      winners.map(r=>[String(r.year),r.h+' h',resultAge?ages.get(resultAge):r.winner==='M'?t('Muškarci','Men'):t('Žene','Women'),esc(r.name),fmt(r.km)]),{mobileLabels:true,layout:'ultra-winners'})+
    '<details><summary>'+t('Svi rezultati','All results')+' ('+rows.length+')</summary>'+
    hrTable([t('Godina','Year'),t('Poredak u izvoru','Source category'),t('Mjesto','Place'),t('Vozač ili ekipa','Rider or team'),t('Krugovi','Laps'),'km',t('Vrijeme','Time')],
      allRows.map(r=>[String(r.year),esc(r.cat),r.status==='DSQ'?'DSQ':fmt(r.rank)+'.',esc(r.name),fmt(r.laps),fmt(r.km),esc(timeLabel(r.time))]),{mobileLabels:true,layout:'ultra-results'})+
    '</details>':'<p>'+t('Nema zasebnih rezultata za ovaj odabir.','No separate results for this selection.')+'</p>')+
    '<h3>'+t('Završne liste','Finish sheets')+'</h3><div class="row">'+sources+'</div></section>';
}

document.addEventListener('change',event=>{
  const field={'croultra-year':'year','croultra-hours':'hours','cu-category':'category','cu-country':'country','cu-group':'group','croultra-age':'resultAge'}[event.target.id];
  if (!field) return;
  croUltraView[field]=event.target.value;
  renderStatistics();
  $(event.target.id)?.focus({preventScroll:true});
});
const croUltraId='ultra:croultra:2027';
const croUltraSource='https://croultra.com/prijave-startlist/';
const croUltraCache='brm.croultra.2027';
let croList=null;
function validCroList(data){
  return Number.isFinite(Date.parse(data?.checkedAt)) && Array.isArray(data.riders) && data.riders.length>0 &&
    data.riders.every(r=>r?.name && /^[A-Z]{2}$/.test(r.country) && ['M','F'].includes(r.sex) &&
      [r.sex+'50-',r.sex+'50+'].includes(r.ageGroup) &&
      ['6','12','24','para','team2','team4'].includes(r.category)) &&
    data.history && Object.entries(data.history).every(([day,item])=>
      /^202\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(item?.at)) &&
      [item.from,item.total,item.added,item.removed].every(Number.isSafeInteger));
}
try {
  const cached=JSON.parse(localStorage.getItem(croUltraCache));
  if(validCroList(cached))croList=cached;
} catch {}
function croCategories(){
  return [['6','Solo 6 h'],['12','Solo 12 h'],['24','Solo 24 h'],['para','PARA'],
    ['team2',t('Ekipe po 2 · 24 h','Teams of 2 · 24 h')],['team4',t('Ekipe po 4 · 24 h','Teams of 4 · 24 h')]];
}
function croUltraTabs(){
  const tabs=[['results',t('Rezultati','Results')],['entries',t('Prijave 2027.','Entries 2027')]];
  return '<div class="row cu-tabs">'+tabs.map(([id,label])=>{
    const active=(id==='entries')===croUltraView.registrations;
    return '<button type="button" class="tool" data-cu-view="'+id+'" aria-pressed="'+active+'">'+label+'</button>';
  }).join('')+'</div>';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-cu-view]');
  if(!button)return;
  croUltraView.registrations=button.dataset.cuView==='entries';
  renderStatistics();
  document.querySelector('.cu-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
});
function croUltraStamp(){
  return '<p class="muted">'+t('Zadnja uspješna provjera','Last successful check')+' · '+esc(formatSync(croList.checkedAt))+' (Zagreb)</p>';
}
function croBreakdown(group,options,rows=croList.riders){
  const counts=new Map();
  for(const row of rows)counts.set(row[group],(counts.get(row[group])||0)+1);
  return '<dl class="cu-counts">'+options.map(([value,label])=>
    '<div><dt>'+esc(label)+'</dt><dd>'+(counts.get(value)||0)+'</dd></div>').join('')+'</dl>';
}
function croRiders(rows){
  const categories=new Map(croCategories());
  const ages=new Map(croAgeGroups());
  return hrTable([t('Ime i prezime','Rider'),t('Država','Country'),t('Ekipa','Team'),t('Kategorija','Category'),t('Dobna kategorija','Age group')],
    rows.map(r=>[esc(r.name),esc(country(r.country)),esc(r.team||'—'),esc(categories.get(r.category)),ages.get(r.ageGroup)]),
    {mobileLabels:true,layout:'cu-riders',numbered:true});
}
function croUltraCard(){
  if(!croList)return '<div class="cu-card">'+actionLink(croUltraSource,t('Službena startna lista','Official start list'),'external')+'</div>';
  return '<div class="cu-card"><strong>'+t('Prijavljeno vozača','Registered riders')+' · '+croList.riders.length+'</strong>'+
    croBreakdown('category',croCategories())+croUltraStamp()+
    '<details><summary class="ui-action">'+t('Prijavljeni vozači','Registered riders')+'</summary>'+
    croBreakdown('ageGroup',croAgeGroups())+croRiders(croList.riders)+actionLink(croUltraSource,t('Službena startna lista','Official start list'),'external')+'</details></div>';
}
function croUltraEntries(){
  const source=actionLink(croUltraSource,t('Službena startna lista','Official start list'),'external');
  if(!croList)return '<p>'+t('Popis trenutačno nije dostupan.','List temporarily unavailable.')+'</p>'+source;
  const countries=[...new Set(croList.riders.map(r=>r.country))].map(code=>[code,country(code)])
    .sort((a,b)=>a[1].localeCompare(b[1],t('hr','en')));
  const sexes=[['M',t('Muškarci','Men')],['F',t('Žene','Women')]];
  const groups=[
    ['category',t('Kategorija','Category'),t('Sve kategorije','All categories'),croCategories()],
    ['country',t('Država','Country'),t('Sve države','All countries'),countries],
    ['group',t('Spol i dob','Gender and age'),t('Svi','All'),[...sexes,...croAgeGroups()]]
  ];
  const controls=groups.map(([key,label,all,options])=>{
    if(!options.some(([code])=>code===croUltraView[key]))croUltraView[key]='';
    return field(label,sel('cu-'+key,[['',all],...options],croUltraView[key]));
  }).join('');
  const {category,country:code,group}=croUltraView;
  const selection=croList.riders.filter(r=>(!category || category===r.category) && (!code || code===r.country));
  const rows=selection.filter(r=>!group || group===r.sex || group===r.ageGroup);
  const stats='<section><h3>'+t('Kategorija','Category')+'</h3>'+croBreakdown('category',croCategories())+'</section>'+
    '<section><h3>'+t('Država','Country')+'</h3>'+croBreakdown('country',countries)+'</section>'+
    '<section><h3>'+t('Spol','Gender')+'</h3>'+croBreakdown('sex',sexes)+
    '<h3>'+t('Dobna kategorija','Age group')+'</h3>'+croBreakdown('ageGroup',croAgeGroups())+'</section>';
  return '<h3>'+t('Prijavljeno vozača','Registered riders')+' · '+croList.riders.length+'</h3>'+
    croUltraStamp()+'<div class="cu-groups">'+stats+'</div><h3>'+t('Prijavljeni vozači','Registered riders')+'</h3>'+
    '<div class="hr-rank-filters">'+controls+'</div>'+
    ((category || code) && !group?'<div class="cu-selected">'+croBreakdown('ageGroup',croAgeGroups(),selection)+'</div>':'')+
    '<p role="status">'+t('Prikazano','Showing')+' · '+rows.length+' / '+croList.riders.length+'</p>'+
    (rows.length?croRiders(rows):'<p>'+t('Nema prijavljenih za ovaj odabir.','No matching entries.')+'</p>')+source;
}
function croUltraNews(currentDate){
  if(!croList)return [];
  const e=FEATURED_ULTRAS.find(event=>event.id===croUltraId);
  return Object.entries(croList.history).filter(([day])=>day<=currentDate).map(([day,item])=>{
    const changes=[];
    if(item.added)changes.push(t('Nove prijave','New entries')+' +'+item.added);
    if(item.removed)changes.push(t('Uklonjeno s liste','Removed from list')+' −'+item.removed);
    if(!item.from)changes.push(t('Prijave su otvorene','Entries are open'));
    changes.push(t('Ukupno vozača','Total riders')+' · '+item.total);
    return {e,type:'change',at:item.at,croUltra:true,signals:[{key:'croUltra-2027-'+day,label:changes.join(' · ')}]};
  });
}
function croUltraNewsLine(item,expanded){
  const {key,label}=item.signals[0];
  return '<details class="news-line" data-news-key="'+esc(key)+'"'+(expanded.has(key)?' open':'')+'><summary>'+
    newsBadge(!seenNews()[key])+'<strong>CroULTRA 2027 · Oriovac</strong> <span class="news-kind">'+t('Prijave','Entries')+'</span>'+
    '<span class="news-description">'+esc(label)+'</span></summary><div class="news-details"><p>'+esc(formatSync(item.at))+' (Zagreb)</p>'+
    '<a class="ui-action" href="?statistika=croultra&amp;prijave=2027">'+t('Prijavljeni vozači','Registered riders')+'</a></div></details>';
}
let croLastAttempt=0;
async function refreshCroUltra(){
  if(Date.now()-croLastAttempt<60000)return;
  croLastAttempt=Date.now();
  const url=window.BRM_FEED_URL.replace(/calendar\.json$/,'croultra-2027.json');
  await Promise.all([loadCroList(url),loadCroList('croultra-2027.json')]);
}
async function loadCroList(url){
  try{
    const response=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(15000)});
    if(!response.ok)return;
    const data=await response.json();
    if(!validCroList(data) || (croList && Date.parse(data.checkedAt)<=Date.parse(croList.checkedAt)))return;
    croList=data;
    try{localStorage.setItem(croUltraCache,JSON.stringify(data));}catch{}
  }catch{return;}
  syncFollowControls();
  if(tab==='statistics' && hrStats.scope==='croultra' && croUltraView.registrations)renderStatistics();
  for(const card of document.querySelectorAll('.cu-card')){
    if(!card.querySelector('details[open]'))card.outerHTML=croUltraCard();
  }
}
window.addEventListener('DOMContentLoaded',refreshCroUltra);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible')void refreshCroUltra();
});
setInterval(()=>{if(document.visibilityState==='visible')void refreshCroUltra();},15*60*1000);
