const croUltraView={year:'',hours:'',resultAge:''};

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
  $('other').innerHTML='<section class="panel"><h2>CroULTRA · Oriovac</h2><p>'+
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
  const field={'croultra-year':'year','croultra-hours':'hours','croultra-age':'resultAge'}[event.target.id];
  if (!field) return;
  croUltraView[field]=event.target.value;
  renderStatistics();
  $(event.target.id)?.focus({preventScroll:true});
});
// Discard the start list cached by older user editions.
try{localStorage.removeItem('brm.croultra.2027');}catch{}
function croUltraNews(currentDate){
  const e=FEATURED_ULTRAS.find(event=>event.id==='ultra:croultra:2027');
  const day='2026-12-11', at='2026-12-11T09:19:13+00:00';
  if(!e || currentDate<day || currentDate>e.regClose)return [];
  return [{e,type:'change',at,croUltra:true,signals:[{key:'croUltra-2027-'+day,label:t('Prijave su otvorene','Entries are open')}]}];
}
function croUltraNewsLine(item,expanded){
  const {key,label}=item.signals[0];
  return '<details class="news-line" data-news-key="'+esc(key)+'"'+(expanded.has(key)?' open':'')+'><summary>'+
    newsBadge(!seenNews()[key])+'<strong>CroULTRA 2027 · Oriovac</strong> <span class="news-kind">'+t('Prijave','Entries')+'</span>'+
    '<span class="news-description">'+esc(label)+'</span></summary><div class="news-details"><p>'+esc(formatSync(item.at))+' (Zagreb)</p>'+
    actionLink(item.e.registrationInfo,t('Prijava za vožnju','Event registration'),'external')+'</div></details>';
}
