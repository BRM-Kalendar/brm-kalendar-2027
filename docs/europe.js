'use strict';
// Load the independent ACP file only on demand. Previously saved plans use
// the original AT/HU identifiers irrespective of their new section.
const euroFeed={data:null,failed:false,pending:null};
function mergeEuropeanCalendar(){
  const index=new Map(official.map(e=>[e.id,e]));
  for(const ride of euroFeed.data.events){
    if(!ride.unknownTown)ride.t=displayTown(ride);
    const old=index.get(ride.id);
    if(old){
      for(const field of ['clubWeb','clubName','route','elev','elevSource','lat','lon'])
        if(old[field]==null&&ride[field]!=null)old[field]=ride[field];
    }else official.push(ride);
  }
  official.sort((a,b)=>a.date.localeCompare(b.date)||a.k-b.k);
}
function loadEuropeanCalendar(force=false){
  if(euroFeed.pending)return euroFeed.pending;
  if(euroFeed.data&&!force)return Promise.resolve();
  euroFeed.pending=(async()=>{
    try{
      const response=await fetch('europe.json',{cache:'no-cache',signal:AbortSignal.timeout(18000)});
      if(!response.ok)throw Error('ACP');
      const data=await response.json();
      if(!data.events?.length||!data.events.every(e=>EUROPE.has(e.c)&&!REGION.has(e.c)&&e.type==='brm'&&
        [200,300,400,600,1000].includes(e.k)&&typeof e.t==='string'&&typeof e.id==='string'&&/^20\d\d-\d\d-\d\d$/.test(e.date)))throw Error('ACP');
      euroFeed.data=data;euroFeed.failed=false;mergeEuropeanCalendar();
    }catch{euroFeed.failed=true;}
    finally{euroFeed.pending=null;}
    if(['international','settings','map','shared','plan'].includes(tab))renderOther();
  })();
  return euroFeed.pending;
}
function europeStatus(){
  if(euroFeed.failed)return '<p class="notice">'+t('Europski kalendar nije osvježen. Prikazani su dostupni podaci.','European calendar unavailable. Showing saved events.')+' '+btn('euRetry',t('Pokušaj ponovno','Retry'))+'</p>';
  if(!euroFeed.data)return '<p role="status">'+t('Učitavanje europskih breveta…','Loading European brevets…')+'</p>';
  if(euroFeed.data.retained?.length)return '<p class="notice">'+t('Zadržani su raniji podaci za ','Earlier entries retained for ')+esc(euroFeed.data.retained.join(', '))+'</p>';
  return '';
}
document.addEventListener('click',ev=>{if(ev.target.id==='euRetry')void loadEuropeanCalendar(true);});
function rideKindField(id,value,types){
  return field(t('Vrsta vožnje','Ride type'),sel(id,[['all',t('Sve','All')],...types.map(k=>[k,typeName(k)])],value));
}
function distanceOptions(brm){
  const distances=brm?[200,300,400,600,1000]:[];
  return [['all',t('Sve','All')],...distances.map(k=>[String(k),k+' km']),['1200','1200–1499 km'],['1500','1500+ km']];
}
function distanceMatches(e,d){
  return d==='all'||(d==='1500'?e.k>=1500:d==='1200'?e.k>=1200&&e.k<1500:e.k===Number(d));
}
function startDirectory(rides){
  const places=new Map();
  for(const e of rides){
    if(e.unknownTown)continue;
    const id=e.c+'|'+e.t;
    const group=places.get(id)||{name:e.t,c:e.c,events:[]};
    group.events.push(e);places.set(id,group);
  }
  const groups=[...places.values()].sort((a,b)=>country(a.c).localeCompare(country(b.c),state.prefs.lang)||a.name.localeCompare(b.name));
  return '<details class="panel"><summary>'+t('Sva startna mjesta i poveznice','All start locations and links')+' ('+groups.length+')</summary>'+
    groups.map(g=>'<div class="eu-place"><button class="hr-rider" type="button" data-place-id="'+esc(g.events[0].id)+'">'+esc(g.name)+' · '+esc(country(g.c))+' ('+g.events.length+')</button>'+
    link('https://www.openstreetmap.org/search?query='+encodeURIComponent(g.name+', '+country(g.c)),'OpenStreetMap')+'</div>').join('')+'</details>'+
    '<p class="subtle">'+t('Približne koordinate mjesta','Approximate town coordinates')+' · '+link('https://www.geonames.org/','GeoNames')+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'</p>';
}
function bindStartDirectory(rides,choose){
  for(const button of document.querySelectorAll('[data-place-id]'))button.onclick=()=>{
    const found=rides.find(e=>e.id===button.dataset.placeId);
    if(found)choose({name:found.t,c:found.c,events:rides.filter(e=>e.t===found.t&&e.c===found.c)});
  };
}
function groupPlaces(points,step){
  if(!step||step<.005)return points;
  const buckets=new Map();
  for(const p of points){
    const key=p.pos.map(v=>Math.round(v/step)).join(',');
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(p);
  }
  return [...buckets.values()].map(members=>{
    if(members.length===1)return members[0];
    const pos=[0,1].map(i=>members.reduce((s,p)=>s+p.pos[i],0)/members.length);
    return {members,pos,name:members.length+t(' mjesta',' towns'),events:members.flatMap(p=>p.events)};
  });
}
function drawEuropeanLeaflet(L,map,points,choose){
  if(points.length)map.fitBounds(L.latLngBounds(points.map(p=>p.pos)).pad(.1),{maxZoom:9});
  const layer=L.layerGroup().addTo(map);
  function paint(){
    layer.clearLayers();
    for(const g of groupPlaces(points,40*360/(256*2**map.getZoom()))){
      const size=g.members?36:28;
      const icon=L.divIcon({className:'eu-map-count',iconSize:[size,size],html:String(g.events.length)});
      const mark=L.marker(g.pos,{icon,title:g.name}).addTo(layer);
      mark.on('click',()=>g.members?map.setView(g.pos,map.getZoom()+2):choose(g));
    }
  }
  map.on('zoomend',paint);paint();
}
