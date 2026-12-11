/* Personal subscriptions and observations live on this device. */
const followedStorage='brm2027.followed.v1';
let followed=readFollowed(), followCalendarReady=false;
function readFollowed(){
  try {
    const value=JSON.parse(localStorage.getItem(followedStorage));
    if(value && Array.isArray(value.items) && Array.isArray(value.news)) return value;
  } catch {}
  return {items:[],news:[]};
}
function saveFollowed(){
  try { localStorage.setItem(followedStorage,JSON.stringify(followed)); return true; }
  catch { followed=readFollowed(); return false; }
}
function followLabel(active){
  return active?t('Prestani pratiti','Unfollow'):t('Prati vožnju','Follow ride');
}
function followButton(kind,id){
  const active=followed.items.some(item=>item.kind===kind && item.id===id);
  return '<button type="button" class="tool follow-toggle" data-follow-kind="'+kind+'" data-follow-id="'+esc(id)+
    '" aria-pressed="'+active+'">'+followLabel(active)+'</button>';
}
function followEventButton(event){
  if(!isOwn(event))return followButton('event',event.id);
  const routes=hrStats.feed?.permanents?.[event.c]?.routes;
  return event.page && routes?.some(r=>r.url===event.page)?followButton('permanent',event.page):'';
}
function followObservations(item){
  const batches=[];
  if(item.kind==='permanent'){
    const group=hrStats.feed?.permanents?.[item.country], route=group?.routes.find(r=>r.url===item.id);
    if(!route) return batches;
    batches.push({at:group.checkedAt,values:{town:route.place,firstList:route.results.length>0},url:route.url});
    const defaults=item.country==='HR'?hrPermanentDetails[new URL(route.url).pathname.split('/').filter(Boolean).pop()]||{}:{};
    for(const [key,field] of [['startAddress','address'],['limit','limit'],['fee','fee']]){
      const baseline=route[key] || (key==='startAddress'?undefined:defaults[key]);
      batches.push({at:route.termsAt?.[key]||group.checkedAt,values:{[field]:baseline},url:route.url});
    }
    return batches;
  }
  const event=official.find(e=>e.id===item.id);
  if(!event) return batches;
  if(followCalendarReady){
    const cal=window.BRM_SYNC?.data;
    const at=REGION.has(event.c) && !event.internationalOnly?cal?.checkedAt:extraStatus.world||cal?.lrmCheckedAt||cal?.checkedAt;
    const url=eventDetails(event)||org(event);
    batches.push({at,values:{date:event.date,town:event.t},url});
    batches.push({at:event.regCheckedAt||extraStatus.reg||at,
      values:{time:event.time,address:event.startLocation,limit:event.timeLimit||event.lrmTimeLimit||event.lrmLimit,fee:event.fee},url});
  }
  if(hrStats.feed){
    const result=resolvedEventResult(event.id,event);
    let source=['entered','published','no_hr','not_held'].includes(result?.status)?safe(result.url):'';
    if(!source && ['SI','MK','RS','BA'].includes(event.c) && event.date<=today){
      const sheets=countrySheets(event.c).filter(s=>s.date===event.date && s.km===event.k && !s.partial &&
        safe(s.source) && s.riders?.some(([,v])=>bihIsFinish(v) || ['DNS','DNF','DSQ','OTL'].includes(v)));
      const sheet=sheets.find(s=>s.source===event.page) ||
        (sheets.length===1 && official.filter(e=>e.c===event.c && e.date===event.date && e.k===event.k).length===1?sheets[0]:null);
      source=sheet?.source || '';
    }
    const at=[hrStats.feed.checkedAt,result?.registryCheckedAt,result?.checked].filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
    batches.push({at,values:{firstList:Boolean(source)},url:source});
  }
  return batches;
}
function followValue(field,value){
  const s=String(value).normalize('NFC').replace(/\s+/g,' ').trim();
  if(field==='fee') return s.replace(/€\s*(\d+(?:[.,]\d+)?)/,'$1 €').replace(/(\d)\.(\d{1,2})(?=\s*€)/,'$1,$2').replace(/\s*€/g,' €').replace(/([.,])00(?= €)/g,'');
  if(field==='time' || field==='limit') return s.replace(/^(\d):/,'0$1:').replace(/\s*h$/i,'');
  return s;
}
// Save the baseline and its alerts in the same write. Incomplete and older observations never clear it.
function observeFollowed(item,batches,initial=false){
  const changes=[];let source='',dirty=false;
  for(const {at,values,url} of batches){
    const stamp=Date.parse(at);
    if(!Number.isFinite(stamp)) continue;
    for(const [field,raw] of Object.entries(values)){
      if(raw==null || raw==='' || (item.stamps[field]||0)>stamp) continue;
      const next=field==='firstList'?raw:followValue(field,raw), prior=item.values[field];
      if(field==='firstList' && prior===true) continue;
      if(field!=='firstList' && stamp===item.stamps[field] && prior!==undefined && next!==prior) continue;
      if(stamp!==item.stamps[field] || next!==prior) dirty=true;
      item.stamps[field]=stamp;item.values[field]=next;
      if(initial || prior===undefined || prior===next) continue;
      changes.push({field,before:prior,after:next});
      if(url && (!source || field==='firstList')) source=url;
    }
  }
  if(changes.length){
    followed.news.unshift({key:crypto.randomUUID(),id:item.id,kind:item.kind,country:item.country,title:item.title,
      at:new Date().toISOString(),changes,url:safe(source),read:false});
  }
  return dirty;
}
// Apply a refresh, toggle or read acknowledgement to the latest shared state.
function editFollowed(edit){
  function apply(){
    followed=readFollowed();
    if(!edit())return false;
    const saved=saveFollowed();
    syncFollowControls();
    return saved;
  }
  return navigator.locks?navigator.locks.request(followedStorage,apply):apply();
}
function updateFollowed(){
  if(!followed.items.length)return;
  return editFollowed(()=>{
    let dirty=false;
    for(const item of [...followed.items]){
      if(item.kind==='event'){
        const aliases=window.BRM_SYNC?.data?.idAliases||{};
        let alias=item.id;
        const seen=new Set();
        while(aliases[alias] && !seen.has(alias)){seen.add(alias);alias=aliases[alias];}
        if(alias && alias!==item.id){
          const existing=followed.items.find(x=>x.kind==='event' && x.id===alias);
          if(existing) followed.items=followed.items.filter(x=>x!==item);
          for(const notice of followed.news) if(notice.kind==='event' && notice.id===item.id) notice.id=alias;
          item.id=alias;dirty=true;
          if(existing) continue;
        }
      }
      if(observeFollowed(item,followObservations(item))) dirty=true;
    }
    return dirty;
  });
}
function followFieldLabel(key){
  return {date:t('Datum starta','Start date'),time:t('Vrijeme starta','Start time'),town:t('Mjesto starta','Start town'),
    address:t('Lokacija starta','Start location'),limit:t('Vremenski limit','Time limit'),fee:t('Kotizacija','Entry fee')}[key];
}
function followedNews(countryFilter,expanded){
  const items=followed.items.filter(x=>!countryFilter || x.country===countryFilter);
  const news=followed.news.filter(x=>!countryFilter || x.country===countryFilter);
  if(!items.length && !news.length) return '';
  const list=news.map(n=>{
    const labels=n.changes.map(c=>c.field==='firstList'?t('Objavljena prva službena završna lista.','First official results published.'):
      followFieldLabel(c.field)+' · '+(c.field==='date'?fullDate(c.before):c.before)+' → '+(c.field==='date'?fullDate(c.after):c.after));
    return '<details class="news-line" data-news-key="'+esc(n.key)+'"'+(expanded.has(n.key)?' open':'')+'><summary><strong>'+esc(n.title)+'</strong> '+
      (n.read?'':'<span class="pill">'+t('Nepročitano','Unread')+'</span>')+'<span class="news-description">'+labels.map(esc).join('<br>')+'</span></summary>'+
      '<div class="news-details">'+t('Uočeno','Observed')+' · '+esc(formatSync(n.at))+' '+link(n.url,t('Izvor organizatora','Organiser source'))+'</div></details>';
  }).join('');
  return '<section class="panel followed-news"><h3>'+t('Praćene vožnje','Followed rides')+'</h3>'+
    (list||'<p>'+t('Još nema promjena od početka praćenja.','No changes since you started following.')+'</p>')+
    '<details data-news-key="follow-list"'+(expanded.has('follow-list')?' open':'')+'><summary>'+t('Vožnje koje pratim','My followed rides')+' ('+items.length+')</summary>'+
    items.map(x=>'<p>'+esc(x.title)+' '+followButton(x.kind,x.id)+'</p>').join('')+'</details></section>';
}
function followedResultCovered(id){
  return followed.news.some(n=>n.kind==='event' && n.id===id && n.changes.some(c=>c.field==='firstList'));
}
function followedFieldCovered(event,change,key){
  const fields={date:'date',t:'town',startLocation:'address',time:'time',fee:'fee',timeLimit:'limit',lrmTimeLimit:'limit',lrmLimit:'limit'};
  const field=fields[key], after=change.after?.[key]??event[key], before=change.before?.[key];
  if(!field || after==null)return false;
  return followed.news.some(n=>n.kind==='event' && n.id===event.id && n.changes.some(c=>
    c.field===field && c.after===followValue(field,after) && (before==null || c.before===followValue(field,before))));
}
function markFollowedRead(){
  return editFollowed(()=>{
    if(!followed.news.some(n=>!n.read))return false;
    for(const n of followed.news)n.read=true;
    return true;
  });
}
function syncFollowControls(){
  if(tab==='news')renderNews();
  else for(const button of document.querySelectorAll('[data-follow-id]')){
    const active=followed.items.some(x=>x.kind===button.dataset.followKind && x.id===button.dataset.followId);
    button.setAttribute('aria-pressed',String(active));button.textContent=followLabel(active);
  }
  const label=newsNavLabel();
  for(const el of document.querySelectorAll('#nav [data-tab="news"], #mobileNav option[value="news"]')){
    if(el.textContent!==label)el.textContent=label;
  }
}
async function toggleFollow(button){
  const {followKind:kind,followId:id}=button.dataset;
  const subscribe=button.getAttribute('aria-pressed')!=='true';
  let changed=false;
  const saved=await editFollowed(()=>{
    const existing=followed.items.find(x=>x.kind===kind && x.id===id);
    if(Boolean(existing)===subscribe)return false;
    if(!subscribe)followed.items=followed.items.filter(x=>x!==existing);
    else {
      let title,code;
      if(kind==='event'){
        const event=official.find(e=>e.id===id);if(!event)return false;
        title=fullDate(event.date)+' · '+displayTown(event)+' · '+dm(event);code=event.c;
      }else{
        const groups=hrStats.feed?.permanents||{};
        code=Object.keys(groups).find(c=>groups[c]?.routes.some(r=>r.url===id));
        if(!code)return false;
        const route=groups[code].routes.find(r=>r.url===id);
        title=route.title+' · '+fmt(route.km)+' km';
      }
      const item={kind,id,country:code,title,values:{},stamps:{}};
      observeFollowed(item,followObservations(item),true);
      followed.items.push(item);
    }
    changed=true;
    return true;
  });
  if(changed && !saved)alert(t('Praćenje nije spremljeno na ovom uređaju.','Could not save your selection on this device.'));
  if(subscribe && saved)void hrLoad();
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-follow-id]');if(b)void toggleFollow(b);});
window.addEventListener('storage',ev=>{if(ev.key===followedStorage){followed=readFollowed();syncFollowControls();}});

let followLastVisible=Date.now();
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible' || !followed.items.length || Date.now()-followLastVisible<300000) return;
  followLastVisible=Date.now();
  void refreshData();
});
