const croUltraView={year:'',hours:''};

function renderCroUltra() {
  const {year,hours}=croUltraView;
  const rows=croUltraResults.filter(r=>(!year || String(r.year)===year) && (!hours || r.h===Number(hours)));
  const placed=rows.filter(r=>r.status==='Plasman');
  const summary=[
    [t('Nastupi','Entries'),rows.length],
    [t('Plasmani','Classified'),placed.length],
    [t('Diskvalifikacije','Disqualifications'),rows.filter(r=>r.status==='DSQ').length],
    [t('Kilometri plasiranih','Classified kilometres'),placed.reduce((sum,r)=>sum+r.km,0)]
  ];
  const years=Object.keys(croUltraEditions).reverse();
  const winners=placed.filter(r=>r.winner).sort((a,b)=>b.year-a.year || b.h-a.h || a.winner.localeCompare(b.winner,'hr'));
  const allRows=[...rows].sort((a,b)=>b.year-a.year || b.h-a.h || a.cat.localeCompare(b.cat,'hr') || (a.rank??Infinity)-(b.rank??Infinity));
  const summaryText=summary.map(([label,value])=>esc(label)+' <strong>'+fmt(value)+'</strong>').join(' · ');
  const yearSelect=field(t('Godina','Year'),sel('croultra-year',[['',t('Sve godine','All years')],...years.map(y=>[y,y])],year));
  const durationSelect=field(t('Trajanje','Duration'),sel('croultra-hours',[['',t('Sva trajanja','All durations')],...[6,12,24].map(h=>[h,h+' h'])],hours));
  const sources=years.filter(y=>!year || y===year).map(y=>actionLink(croUltraEditions[y][0],t('Završna lista','Final results')+' '+y,'external')).join(' ');
  $('other').innerHTML='<section class="panel"><h2>CroULTRA · Oriovac</h2><p>'+
    t('Ultramaratonska biciklistička utrka na 6, 12 i 24 sata. Jedan nastup predstavlja pojedinca ili ekipu. Kilometri se vode zasebno od breveta.',
      'An ultra-distance cycling race over 6, 12 and 24 hours. An entry represents one individual or team. Distances are recorded separately from brevets.')+'</p>'+
    '<div class="hr-rank-filters">'+yearSelect+durationSelect+'</div><p role="status">'+summaryText+'</p>'+
    '<h3>'+t('Pobjednici solo po godinama','Solo winners by year')+'</h3>'+
    hrTable([t('Godina','Year'),t('Trajanje','Duration'),t('Kategorija','Category'),t('Ime i prezime','Rider'),'km'],
      winners.map(r=>[String(r.year),r.h+' h',r.winner==='M'?t('Muškarci','Men'):t('Žene','Women'),esc(r.name),fmt(r.km)]),{mobileLabels:true,layout:'ultra-winners'})+
    '<details><summary>'+t('Svi rezultati','All results')+' ('+rows.length+')</summary>'+
    hrTable([t('Godina','Year'),t('Poredak u izvoru','Source category'),t('Mjesto','Place'),t('Vozač ili ekipa','Rider or team'),t('Krugovi','Laps'),'km',t('Vrijeme','Time')],
      allRows.map(r=>[String(r.year),esc(r.cat),r.status==='DSQ'?'DSQ':fmt(r.rank)+'.',esc(r.name),fmt(r.laps),fmt(r.km),esc(timeLabel(r.time))]),{mobileLabels:true,layout:'ultra-results'})+
    '</details><h3>'+t('Završne liste','Finish sheets')+'</h3><div class="row">'+sources+'</div></section>';
}

document.addEventListener('change',event=>{
  const field={'croultra-year':'year','croultra-hours':'hours'}[event.target.id];
  if (!field) return;
  croUltraView[field]=event.target.value;
  renderStatistics();
  $(event.target.id)?.focus({preventScroll:true});
});
