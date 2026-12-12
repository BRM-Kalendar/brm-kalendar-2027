'use strict';

const homeTowns = {
  BA: ['Gradiška','Laktaši','Orašje','Plužine','Šamac','Tešanj'],
  HR: ['Čakovec','Đakovo','Gračac','Ivanić-Grad','Jurovčak','Križevci','Otočac','Varaždin','Zaprešić','Županja','Županja (Gravel)'],
  HU: ['Fonyód','Kaposvár','Mosonmagyaróvár','Mátrafüred','Szekszárd'],
  MK: ['Štip'],
  RS: ['Inđija','Niš','Požega','Vršac'],
  SI: ['Ajdovščina','Hodoš','Prvačina','Semič','Škofja Loka']
};
const townKey = text => text.trim().toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/đ/g,'dj').replace(/[-‐‑–]/g,' ').replace(/\s+/g,' ');
const homeAliases = new Map();
for (const [c,names] of Object.entries(homeTowns)) {
  for (const name of names) {
    homeAliases.set(c+'|'+townKey(name),name);
    if (/đ/i.test(name)) homeAliases.set(c+'|'+townKey(name.replace(/đ/gi,'d')),name);
  }
}
let homeLimit=3, homeResultKey='';
const homeWideScreen = matchMedia('(min-width: 721px)');
const homeChartPanel = document.getElementById('homeChart');
homeChartPanel.open = homeWideScreen.matches;
homeWideScreen.addEventListener('change', event => { homeChartPanel.open = event.matches; });

function homeChart(baseRides, visibleRides, selected) {
  const months=new Set(baseRides.map(e=>e.date.slice(0,7)));
  if (selected) months.add(selected);
  const available=[...months].sort();
  const chartMonths=selected ? [selected] : available;
  const countries=Object.keys(meta).filter(c=>REGION.has(c)), monthCounts=new Map(), totals={};
  for (const ride of visibleRides) {
    const m=ride.date.slice(0,7), bucket=monthCounts.get(m)||{total:0};
    bucket.total++;bucket[ride.c]=(bucket[ride.c]||0)+1;monthCounts.set(m,bucket);
    totals[ride.c]=(totals[ride.c]||0)+1;
  }
  const peak=Math.max(1,...Array.from(monthCounts.values(),v=>v.total));
  $('bars').innerHTML=chartMonths.map(m=>{
    const bucket=monthCounts.get(m)||{total:0};
    const breakdown=countries.filter(c=>bucket[c]).map(c=>country(c)+' '+bucket[c]);
    const title=[monthName(m),String(bucket.total),...breakdown].join(' · ');
    const parts=countries.filter(c=>bucket[c]).map(c=>'<span style="flex:'+bucket[c]+';background:'+meta[c][1]+'"></span>').join('');
    return '<button class="home-bar" data-m="'+m+'" aria-pressed="'+(m===selected)+'" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+
      '<span class="home-plot"><b>'+bucket.total+'</b><span class="home-stack" style="height:'+(75*bucket.total/peak)+'%">'+parts+'</span></span>'+
      '<span>'+esc(short()[Number(m.slice(5))-1])+'</span><small>'+m.slice(0,4)+'</small></button>';
  }).join('');
  $('legend').innerHTML=countries.map(c=>'<span><i class="dot" style="background:'+meta[c][1]+'"></i>'+esc(country(c))+' <b>'+(totals[c]||0)+'</b></span>').join('');
  $('homeBreakdown').textContent=(selected?monthName(selected):t('Svi mjeseci','All months'))+' · '+Object.values(totals).reduce((a,b)=>a+b,0);
  $('homeMonth').innerHTML=opt('',t('Svi mjeseci','All months'),selected)+available.map(m=>opt(m,monthName(m),selected)).join('');
}

function homeList(rides) {
  const key=JSON.stringify([selectedYear,month,query,[...countries],[...distances],onlyOpen,onlyChanges,sort,surface,past,maxElev]);
  if (key!==homeResultKey) {homeLimit=3;homeResultKey=key;}
  if (!rides.length) return eventList(rides);
  const showing=rides.slice(0,homeLimit);
  return '<h2 class="home-list-title">'+(past?t('Vožnje','Rides'):t('Predstojeće vožnje','Upcoming rides'))+'</h2>'+
    '<div class="home-cards">'+showing.map(e=>card(e)).join('')+'</div>'+
    (showing.length<rides.length?btn('homeMore',t('Prikaži još vožnji','Show more rides')):'');
}

function homePlanButton(e) {
  const s=status(e);
  if (s==='planned'||s==='registered') return '<button type="button" class="tool in-plan" data-tab="plan">'+t('U Mojem planu','In my plan')+'</button>';
  if (s==='done') return '';
  return btnFor(e,'home-plan',t('Dodaj u Moj plan','Add to my plan'));
}

function homeCalendarHeader() {
  $('homeChartLabel').textContent=t('Grafikon vožnji po mjesecima i državama','Rides by month and country');
  $('homeChartHint').textContent=t('Odaberi mjesec za prikaz vožnji. Ponovni odabir vraća sve mjesece.','Select a month to filter rides. Select it again to see all months.');
  $('homeFiltersLabel').textContent=t('Filtri','Filters');
  $('homeMonthLabel').textContent=t('Mjesec','Month');
  $('homeSearchLabel').textContent=t('Pretraži vožnje','Search rides');
}

function renderActiveFilters() {
  const box = $('activeFilters');
  const filters = [];
  if (month) filters.push(['month', '', monthName(month)]);
  for (const c of countries) filters.push(['country', c, country(c)]);
  for (const d of distances) filters.push(['distance', d, d === 'lrm' ? 'LRM 1200+' : d === 'fleche' ? 'Flèche' : d+' km']);
  if (onlyOpen) filters.push(['open', '', t('Prijave otvorene','Entries open')]);
  if (onlyChanges) filters.push(['changes', '', t('Novi, izmijenjeni i otkazani','New, changed and cancelled')]);
  if (surface) filters.push(['surface', '', {road:t('Cesta','Road'),gravel:'Gravel',unknown:t('Nepoznata podloga','Unknown surface')}[surface]]);
  if (maxElev) filters.push(['elevation', '', t('Uspon do ','Elevation up to ')+fmt(maxElev)+' m']);
  if (past) filters.push(['past', '', t('Uključene protekle vožnje','Past rides included')]);
  box.hidden = !filters.length;
  box.setAttribute('aria-label', t('Aktivni filtri','Active filters'));
  box.innerHTML = filters.map(([kind,value,label]) =>
    '<button type="button" data-remove-filter="'+kind+'" data-value="'+esc(value)+'" aria-label="'+
    esc(t('Ukloni filtar ','Remove filter ')+label)+'">'+esc(label)+' <span aria-hidden="true">×</span></button>').join('');
}

document.getElementById('activeFilters').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-filter]');
  if (!button) return;
  const index = Array.from(button.parentElement.children).indexOf(button);
  switch (button.dataset.removeFilter) {
    case 'month': month=''; break;
    case 'country': countries.delete(button.dataset.value); break;
    case 'distance': distances.delete(button.dataset.value); break;
    case 'open': onlyOpen=false; break;
    case 'changes': onlyChanges=false; break;
    case 'surface': surface=''; break;
    case 'elevation': maxElev=''; break;
    case 'past': past=false; break;
  }
  renderCalendar();
  const buttons = $('activeFilters').children;
  (buttons[Math.min(index, buttons.length-1)] || $('search')).focus({preventScroll:true});
});
