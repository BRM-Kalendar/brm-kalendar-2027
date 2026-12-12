/* Randonneur v4.3: news, reminders and administrator-confirmed corrections.
   No personal data is transmitted. All read markers remain in localStorage. */
function sharedEventId() { return new URL(location.href).searchParams.get('event') || ''; }
function clearSharedEvent(){if(!new URL(location.href).searchParams.has('event'))return;const u=new URL(location.href);u.searchParams.delete('event');history.replaceState(null,'',u)}
function correction43(e){return (window.BRM_ORGANIZER_OVERRIDES?.overrides||[]).find(x=>{const m=x.match;return e.c===m.c&&e.date===m.date&&e.k===m.k&&(e.type||'brm')===m.type&&norm(e.p||'')===norm(m.p)&&m.towns.some(v=>norm(v)===norm(e.t))})}
function stamp43(v){return Number.isFinite(Date.parse(v))?Date.parse(v):-Infinity}
function applyOrganizerCorrection(e){const seed=window.BRM_ORGANIZER_OVERRIDES?.serbiaAnnouncements?.[e.id];
 if(seed&&(!e.serbiaId||stamp43(e.regCheckedAt)<stamp43(seed.checkedAt)))applyRegistration(e,seed);
 const x=correction43(e);if(!x)return e;Object.assign(e,x.fields);if(!e.regState||Math.max(stamp43(e.regVerifiedAt),stamp43(e.regCheckedAt))<stamp43(x.confirmedAt))Object.assign(e,x.registration);return e}
function acceptRegistrationObservation(e,z){
 if(e.serbiaId&&(!z.serbiaId||stamp43(z.checkedAt)<stamp43(e.regCheckedAt)))return false;
 const x=correction43(e);return !x||Math.max(stamp43(z.checkedAt),stamp43(z.regVerifiedAt))>=stamp43(x.confirmedAt)}
function isCancelled43(e){return e.cancelled===true||['cancelled','canceled'].includes(String(e.status||'').toLowerCase())}
function zoneFor(e){return ({BA:'Europe/Sarajevo',SI:'Europe/Ljubljana',RS:'Europe/Belgrade',MK:'Europe/Skopje',HU:'Europe/Budapest',AT:'Europe/Vienna',HR:'Europe/Zagreb',FR:'Europe/Paris',IT:'Europe/Rome',GB:'Europe/London'})[e.c]||'Europe/Zagreb'}
function zonedNow(zone,at=new Date()){try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`}catch{return today+'T00:00'}}
function registrationMoment(e,key){return e[key]+'T'+(/^\d{2}:\d{2}$/.test(e[key+'Time']||'')?e[key+'Time']:key==='regClose'?'23:59':'00:00')}
function registrationDeadlinePassed(e){return !!e.regClose&&registrationMoment(e,'regClose')<zonedNow(e.regCloseTimezone||zoneFor(e))}
function deadlineLabel(e){return fullDate(e.regClose)+(e.regCloseTime?' · '+e.regCloseTime:'')}
function brevetStarted(e) {
 if (e.date!==today) return e.date<today;
 return /^\d{2}:\d{2}$/.test(e.time||'') && e.date+'T'+e.time<=zonedNow(zoneFor(e));
}
function entryDeadlineText(e) {
 return (brevetStarted(e)?t('Rok prijave bio je','Entry deadline was'):t('Rok prijave','Entry deadline'))+' · '+deadlineLabel(e);
}
const changeLabels43 = {
 date:['datum','date'], t:['mjesto starta','start town'], c:['država','country'],
 startLocation:['mjesto starta','start location'], k:['distanca','distance'], actual:['duljina rute','route length'],
 time:['vrijeme starta','start time'], end:['vrijeme završetka','finish time'], endDate:['datum završetka','finish date'],
 route:['ruta','route'], elev:['uspon','elevation gain'], reg:['poveznica za prijavu','registration link'],
 regOpen:['početak prijava','entries opening'], regOpenTime:['početak prijava','entries opening'],
 regClose:['rok prijave','entry deadline'], regCloseTime:['rok prijave','entry deadline'],
 fee:['startnina','entry fee'], type:['vrsta breveta','brevet type'], surface:['podloga','surface'],
 p:['kontakt organizatora','organiser contact'], clubName:['organizator','organiser'], page:['stranica breveta','event page'],
 note:['napomena','note'], status:['status','status'], lrmDistance:['LRM distanca','LRM distance'],
 lrmElev:['LRM uspon','LRM elevation gain'], lrmLimit:['vremenski limit','time limit']
};
function registrationNews43(entry) {
 if (Array.isArray(entry.newsFields)) return {at:entry.newsAt,fields:entry.newsFields};
 // Older feeds also timestamped routine checks. Only a recorded closure is material here.
 return {at:entry.changedAt,fields:entry.regState==='closed'?['regState']:[]};
}
function changedLabel43(e,change) {
 const parts=[], fields=change.fields||[], before=change.before||{}, after=change.after||{};
 for (const field of fields) {
  const prior=before[field], value=e[field];
  if (Object.hasOwn(after,field) && after[field]!==value) continue;
  let label='';
  if (field==='time' && value) {
   label=prior ? t('Start pomaknut s ','Start moved from ')+prior+t(' na ',' to ')+value :
     t('Objavljeno vrijeme starta','Start time published')+' · '+value;
  } else if (field==='date' && prior && value) {
   label=t('Datum promijenjen','Date changed')+' · '+fullDate(prior)+' → '+fullDate(value);
  } else if (field==='date' && !change.before && value && change.kind==='changed') {
   label=t('Novi datum','New date')+' · '+fullDate(value);
  } else if ((field==='regClose'||field==='regCloseTime') && e.regClose) {
   label=t('Rok prijave','Entry deadline')+' · '+deadlineLabel(e);
  } else if (field==='regState' && registrationState(e)==='closed' && !isCancelled43(e)) {
   label=t('Prijave zatvorene','Entries closed');
  } else if (field==='cancelled') {
   label=isCancelled43(e)?t('Otkazano','Cancelled'):t('Otkazivanje povučeno','Cancellation withdrawn');
  } else if (['startLocation','t','k','actual','elev','end','endDate','fee','surface','lrmLimit','type','regOpen','regOpenTime','c','lrmDistance','lrmElev'].includes(field) && value!=null && value!=='') {
   label=t(...changeLabels43[field])+' · '+(prior!=null && prior!=='' ? prior+' → ' : '')+value;
   label=label.charAt(0).toUpperCase()+label.slice(1);
  } else if (field==='route' && value) {
   label=prior||!change.before?t('Promjena rute','Route changed'):t('Objavljena ruta','Route published');
  }
  if (label && !parts.includes(label)) parts.push(label);
 }
 return parts.join(' / ');
}
const resultNewsStart='2026-11-07';
const newsCountryLabels={HR:'HR',SI:'SLO',MK:'MKD',BA:'BiH',RS:'SRB'};
let newsCountry='';
const newsSession=new Set();

function groupZagrebVukovarNews(items) {
 const distances=[300,600];
 const legs=distances.map(km=>{
  const url='https://randonneurscroatie.hr/brm-'+km+'-km-zagreb-vukovar-2026/';
  const item=items.find(i=>i.type==='results' && i.e.date==='2026-11-07' && i.e.c==='HR' && i.e.k===km && i.result?.url===url);
  if (!item) return null;
  const post=hrStats.feed.posts.find(p=>p.url===url);
  const event=post?.events.find(g=>g.date===item.e.date && g.kind==='brm' && g.km===km && g.place==='Zagreb');
  return event?.riders.length?{item,km,url,count:event.riders.length}:null;
 });
 if (!legs.every(Boolean)) return items;

 const [short,long]=legs;
 const total=short.count+long.count;
 const recap={...short.item,legs,total,
  signals:[{key:JSON.stringify(['zg-vu',short.item.e.date,short.count,long.count]),label:t('Rezultati objavljeni','Results published')}]};
 return [...items.filter(i=>i!==short.item && i!==long.item),recap];
}

const openingNewsLabel=()=>t('Prijave otvorene','Entries opened');

function newsMilestone(e, type, at, label, details={}) {
 return {e,type,at,signals:[{key:JSON.stringify([e.id,type]),label}],...details};
}

function newsOpening(e, now) {
 const override=correction43(e)?.registration;
 const published=e.regOpen && registrationMoment(e,'regOpen');
 const observed=e.regOpenedAt || (override?.regState==='open' && override.regVerifiedAt) ||
  (e.regState==='open' && e.regVerifiedAt);
 const at=published || (Number.isFinite(Date.parse(observed)) ? zonedNow(zoneFor(e),new Date(observed)):'');
 if (!at || at>now || at.slice(0,10)>e.date ||
     (e.time && at>=e.date+'T'+e.time) ||
     (e.regClose && at>registrationMoment(e,'regClose'))) return null;
 return newsMilestone(e,'opened',at,openingNewsLabel(),{openingDatePublished:Boolean(published)});
}

function addArchiveNews(items, currentDate) {
 for (const country of ['SI','MK']) {
  for (const sheet of countrySheets(country)) {
   if (sheet.date<resultNewsStart || sheet.date>=currentDate) continue;
   const finishes=sheet.riders.filter(([,time])=>bihIsFinish(time)).length;
   if (!finishes) continue;
   const matching=official.filter(e=>e.c===country && e.date===sheet.date && e.k===sheet.km);
   const event=matching.find(e=>e.page && e.page===sheet.source) || (matching.length===1?matching[0]:null);
   if (event && isCancelled43(event)) continue;
   const e=event||{id:JSON.stringify(['archive',country,sheet.date,sheet.km,sheet.town]),c:country,date:sheet.date,k:sheet.km,t:sheet.town,archiveTitle:sheet.town};
   const existing=items.find(i=>i.type==='results' && i.e.id===e.id);
   if (existing) { existing.archive=sheet; continue; }
   const final={status:'entered',url:sheet.source,finishers:finishes};
   // An archived result supersedes a pending check for this exact ride.
   const pending=items.findIndex(i=>i.type==='finished' && i.e.id===e.id);
   if(pending>=0)items.splice(pending,1);
   items.push(newsMilestone(e,'results',sheet.date,eventResultLabel(final.status,finishes),{archive:sheet,result:final}));
  }
 }
}

function newsItems(personalNews=false) {
 const currentDate=zonedNow('Europe/Zagreb').slice(0,10), items=[], clocks=new Map();
 for (const e of official) {
  if (!isRegionalRide(e)) continue;
  if (e.date>=currentDate && !isCancelled43(e) && !brevetStarted(e) && (e.regOpen || e.regOpenedAt || e.regVerifiedAt)) {
   const zone=zoneFor(e);
   if (!clocks.has(zone)) clocks.set(zone,zonedNow(zone));
   const opened=newsOpening(e,clocks.get(zone));
   if (opened) {
    const closed=['closed','deadline','full'].includes(registrationState(e));
    if(closed){
     const at=e.regClosedAt || (registrationDeadlinePassed(e)?registrationMoment(e,'regClose'):e.regCheckedAt) || opened.at;
     items.push(newsMilestone(e,'closed',at,t('Prijave zatvorene','Entries closed')));
    }else items.push(opened);
   }
  }
  if (e.date<currentDate) {
   const finish=e.endDate||e.date;
   if (e.date<resultNewsStart || finish>=currentDate || isCancelled43(e)) continue;
   const entry=resolvedEventResult(e.id,e);
   const result=/^\d{4}-\d{2}-\d{2}$/.test(entry?.checked)?entry:null;
   const resultLabel=result && result.status!=='waiting' && eventResultLabel(result.status,result.finishers);
   const published=result?.publishedOn||result?.changedOn||finish;
   const hasResults=Boolean(resultLabel && published<=currentDate);
   if (hasResults) items.push(newsMilestone(e,'results',published,resultLabel,{result}));
   else if(result)items.push(newsMilestone(e,'finished',finish,t('Čeka se objava rezultata','Awaiting results'),{result}));
   continue;
  }
  for (const change of BRMChanges.recent(e)) {
   const fields=personalNews && change.kind==='changed'?(change.fields||[]).filter(f=>
    !followedFieldCovered(e,change,f)):change.fields;
   const visibleFields=fields?.filter(field=>field!=='regState'||!items.some(i=>i.e.id===e.id && i.type==='closed'));
   const label=change.kind==='changed'?changedLabel43(e,{...change,fields:visibleFields}):
     change.kind==='new'?t('Novi brevet','New brevet'):t('Otkazano','Cancelled');
   if (!label || items.some(i=>i.type==='change' && i.e.id===e.id && i.signals[0].label===label))continue;
   items.push({e,type:'change',at:change.at,kind:change.kind,fields:visibleFields||[],
    signals:[{key:JSON.stringify([e.id,'change',change.kind,change.at]),label}]});
  }
 }
 addArchiveNews(items,currentDate);
 items.push(...croUltraNews(currentDate));
 for (const post of hrStats.feed?.macedoniaFacebook?.posts||[]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post?.date) || post.date<resultNewsStart || post.date>currentDate ||
      !/^\d+_\d+$/.test(post.id) || !hrTrusted(post.url,['www.facebook.com','facebook.com'])) continue;
  const e={id:'MK-FB|'+post.id,c:'MK',date:post.date,archiveTitle:'Randonneurs Macedonia'};
  items.push(newsMilestone(e,'facebook',post.date,t('Objava na Facebooku.','Facebook post.'),{facebookUrl:post.url}));
 }
 const order={facebook:4,results:3,finished:2,change:1,closed:1,opened:0};
 const visible=personalNews?items.filter(i=>i.type!=='results' || !followedResultCovered(i.e.id)):items;
 return groupZagrebVukovarNews(visible).sort((a,b)=>
  b.e.date.localeCompare(a.e.date)||b.at.localeCompare(a.at)||order[b.type]-order[a.type]||a.e.id.localeCompare(b.e.id));
}
function regionalNewsItems(){return newsItems(true).filter(i=>Object.hasOwn(newsCountryLabels,i.e.c))}
function seenNews(){const s=state.newsSeen;return s&&typeof s==='object'&&!Array.isArray(s)?s:{}}
function newsBadge(unread){
 return unread?'<span class="news-new">'+t('NOVO','NEW')+'</span> ':'';
}
function unreadCount(items=regionalNewsItems()){const s=seenNews();return items.reduce((n,i)=>n+Number(i.signals.some(x=>!s[x.key])),followed.news.filter(n=>!n.read).length)}
function newsNavLabel(){let n=unreadCount();return t('Novosti','News')+(n?' ('+n+')':'')}
function markNewsRead(){newsSession.clear();markFollowedRead();let s=seenNews(),now=Date.now();s=Object.fromEntries(Object.entries(s).filter(([,v])=>typeof v==='number'&&v>now-400*86400000));for(const i of regionalNewsItems())for(const x of i.signals)s[x.key]=now;state.newsSeen=s;save();render()}
function newsStatus(code) {
 const [tone,hr,en]={
  open:['green','Prijave otvorene','Entries open'],
  results:['green','Rezultati objavljeni','Results published'],
  empty:['green','Završna lista objavljena','Final results published'],
  waiting:['amber','Čeka se objava rezultata','Awaiting results'],
  time:['amber','Promjena termina','Schedule change'],
  route:['blue','Promjena rute','Route change'],
  new:['blue','Nova vožnja','New ride'],
  cancelled:['red','Brevet otkazan','Brevet cancelled'],
  notHeld:['red','Brevet nije održan','Brevet not held'],
  closed:['grey','Prijave zatvorene','Entries closed'],
  post:['blue','Objava organizatora','Organiser post'],
  update:['blue','Promjena u kalendaru','Calendar update']
 }[code];
 return '<span class="news-status"><span class="news-kind news-'+tone+'">'+t(hr,en)+'</span></span>';
}
function newsStatusCode(i){
 if(i.type==='results'){
  if(i.result.status==='not_held')return 'notHeld';
  return i.result.finishers===0?'empty':'results';
 }
 if(i.type!=='change')return {opened:'open',closed:'closed',finished:'waiting',facebook:'post'}[i.type];
 if(i.kind==='cancelled'||isCancelled43(i.e))return 'cancelled';
 if(i.kind==='new')return 'new';
 if(i.fields.includes('regState') && registrationState(i.e)==='closed')return 'closed';
 if(i.fields.some(f=>['date','time','end','endDate'].includes(f)))return 'time';
 if(i.fields.some(f=>['route','t','startLocation','actual','elev','surface'].includes(f)))return 'route';
 return 'update';
}
function newsDescription(i,code){
 const e=i.e, parts=[];
 if(i.legs){
  parts.push(t('Prvi breveti sezone 2027. u Hrvatskoj.','The first brevets of the 2027 season in Croatia.'));
 }else if(e.id==='BA|2026-12-05|200|Šamac|Zivkovic Jovan'){
  parts.push(t('Prvi brevet sezone 2027. u BiH.','First brevet of the 2027 season in Bosnia and Herzegovina.'));
 }
 if(i.type==='opened'){
  if(i.openingDatePublished)parts.push(t('Datum otvaranja','Opening date')+' · '+fullDate(i.at.slice(0,10))+(e.regOpenTime?t(' u ',' at ')+e.regOpenTime:''));
  if(e.regClose)parts.push(t('Rok za prijavu','Entry deadline')+' · '+fullDate(e.regClose)+(e.regCloseTime?t(' u ',' at ')+e.regCloseTime:''));
 }else if(i.type==='results'){
  if(code==='notHeld')parts.push(t('Prema završnoj listi nitko nije startao (DNS).','The final list records all riders as DNS.'));
  else if(code==='empty')parts.push(t('Bez evidentiranih završetaka','No recorded finishes'));
  else if(i.result.status==='no_hr')parts.push(t('Nema hrvatskih završetaka','No Croatian finishers'));
 }else if(i.type==='facebook')parts.push(i.signals[0].label);
 else if(i.type==='change' && !['new','cancelled'].includes(code)){
  const changes=i.signals[0].label.split(' / ').filter(label=>label!==t('Prijave zatvorene','Entries closed') &&
    !(code==='route' && label===t('Promjena rute','Route changed')));
  if(changes.length)parts.push(changes.join(' / '));
 }
 let html=parts.map(part=>'<span class="news-description">'+esc(part)+'</span>').join('');
 const count=i.legs?i.total:i.result?.finishers;
 if(i.type==='results' && Number.isInteger(count) && count>0 && ['entered','published'].includes(i.result.status)){
  const legs=i.legs?i.legs.map(l=>l.km+' km – <b>'+fmt(l.count)+'</b>').join(' · ')+' · '+t('Ukupno','Total')+' ':'';
  html+='<span class="news-finishes">'+t('Broj završetaka','Finishes')+' · '+legs+'<b>'+fmt(count)+'</b></span>';
 }
 return html;
}
function newsCheck(i){
 // A combined date must be valid for both Zagreb–Vukovar distances.
 const dates=i.legs?i.legs.map(l=>l.item.result.checked):[i.result?.checked || (i.type==='opened'&&!i.openingDatePublished?i.at.slice(0,10):'')];
 if(!dates.every(Boolean))return '';
 return '<small class="news-checked">'+t('Provjereno','Checked')+' '+esc(fullDate(dates.sort()[0]))+'</small>';
}
function newsLine(i, expanded=new Set()) {
 if(i.croUltra) return croUltraNewsLine(i,expanded);
 const key=i.signals[0].key, unread=!seenNews()[key], e=i.e;
 const countryLabel=newsCountryLabels[e.c]||e.c;
 const name=i.legs?'Zagreb–Vukovar':i.archive?.town||e.archiveTitle||[displayTown(e),dm(e),e.eventName].filter(Boolean).join(' · ');
 const title=[fullDate(e.date),countryLabel,name].filter(Boolean).join(' · ');
 const code=newsStatusCode(i);
 const sources=i.legs?i.legs.map(l=>link(l.url,t('Završna lista','Final results')+' · '+l.km+' km')).join(' '):
  i.type==='results'?link(i.result?.url,t('Završna lista','Final results')):'';
 const original=e.id==='SI|2026-12-19|200|Nova Gorica|Andrej Zaman' && i.type==='opened'?
  link('https://www.randonneurs.si/2026/10/28/zadnji-brevet-v-2026/',t('Objava o otvaranju prijava','Entry opening announcement')):'';
 const details=i.facebookUrl?link(i.facebookUrl,t('Otvori izvornu objavu','Open original post')):
  link(eventDetails(e),t('Stranica organizatora','Organiser event page'));
 const facts=[!i.legs && e.time && t('Start','Start')+' · '+e.time,
   !['opened','results','finished'].includes(i.type) && e.regClose && entryDeadlineText(e)].filter(Boolean);
 const listed=i.archive?hrTable([t('Vozač','Rider'),t('Vrijeme vožnje / ishod','Ride time / outcome')],
  i.archive.riders.map(([name,time])=>[esc(name),esc(bihCondition(time))])):'';
 const summary=newsBadge(unread)+'<strong>'+esc(title)+'</strong>'+newsStatus(code)+newsDescription(i,code);
 const content=(facts.length?'<p>'+esc(facts.join(' / '))+'</p>':'')+listed+original+' '+details;
 const attr=' data-news-key="'+esc(key)+'"'+(expanded.has(key)?' open':'');
 if(i.type==='results'){
  const rideLinks=(i.legs?i.legs.map(l=>l.item.e):[e]).filter(r=>!r.archiveTitle)
    .map(r=>'<a class="link" data-event-detail href="'+esc(eventShareURL(r))+'">'+t('Otvori brevet','Open brevet')+(i.legs?' · '+r.k+' km':'')+'</a>').join(' ');
  return '<article class="news-line news-result"><details'+attr+'><summary>'+summary+'</summary><div class="news-details">'+
   content+rideLinks+'</div></details>'+(sources?'<div class="news-sources">'+sources+'</div>':'')+newsCheck(i)+'</article>';
 }
 return '<details class="news-line"'+attr+'><summary>'+summary+newsCheck(i)+'</summary><div class="news-details">'+content+'</div></details>';
}
function renderNews() {
 const expanded=new Set([...document.querySelectorAll('#other details[data-news-key][open]')].map(e=>e.dataset.newsKey));
 const all=regionalNewsItems(), items=newsCountry?all.filter(i=>i.e.c===newsCountry):all, n=unreadCount(all);
 const entries=[
  ...items.map(i=>({key:i.signals[0].key,at:i.at,unread:!seenNews()[i.signals[0].key],html:newsLine(i,expanded)})),
  ...followed.news.filter(n=>!newsCountry || n.country===newsCountry).map(n=>({
    key:n.key,at:n.at,unread:!n.read,html:followedNewsLine(n,expanded)
  }))
 ].sort((a,b)=>b.at.localeCompare(a.at));
 const recent=[],previous=[];
 for(const entry of entries){
  if(entry.unread)newsSession.add(entry.key);
  (newsSession.has(entry.key)?recent:previous).push(entry.html);
 }
 const countries=[['',t('Sve države','All countries')],...Object.entries(newsCountryLabels),...[...new Set([...followed.items,...followed.news].map(x=>x.country))].filter(c=>!Object.hasOwn(newsCountryLabels,c)).map(c=>[c,country(c)])];
 $('other').innerHTML=`<h2>${t('Novosti','News')}</h2>
 <div class="news-controls">
 <label class="field" for="news-country">${t('Država organizatora','Organising country')}</label>
 <div class="news-actions">${sel('news-country',countries,newsCountry)}
 ${btn('newsRead',t('Označi sve pročitanim','Mark all as read'))}<span class="muted" id="news-count" role="status">${newsCountText(n)}</span></div>
 </div>
 ${newsCountry==='SI'?link('https://www.randonneurs.si/news/',t('Novosti organizatora','Organiser news')):
  newsCountry==='MK'?link('https://www.facebook.com/RandonneursMacedonia/',t('Objave organizatora na Facebooku','Organiser updates on Facebook')):''}
 ${recent.length?'<h3>'+t('Nove obavijesti','New updates')+'</h3>'+recent.join(''):''}
 ${previous.length?'<h3>'+t('Ranije obavijesti','Earlier updates')+'</h3>'+previous.join(''):''}
 ${!entries.length?`<div class="empty">${t('Nema aktualnih novosti za ovaj odabir.','No current news for this selection.')}</div>`:''}
 ${followedNews(newsCountry,expanded)}`;
}
function newsCountText(count){
 return t('Nepročitano','Unread')+' · '+count;
}
document.addEventListener('toggle',event=>{
 const line=event.target;
 if(line.open && line.matches('details.news-line[data-news-key],.news-result>details[data-news-key]'))void readNewsLine(line);
},true);
document.addEventListener('click',event=>{
 const card=event.target.closest('.news-sources a')?.closest('.news-result');
 if(card)void readNewsLine(card.querySelector('details'));
});
async function readNewsLine(line){
 const badge=line.querySelector('.news-new');
 if(!badge)return;
 const id=line.dataset.newsKey;
 if(line.hasAttribute('data-follow-notice')){
  await markFollowedRead(id);
  if(followed.news.some(n=>n.key===id && !n.read))return;
 }else{
  const seen=seenNews();
  state.newsSeen={...seen,[id]:Date.now()};
  if(!save()){state.newsSeen=seen;return;}
 }
 badge.remove();
 const count=unreadCount();
 if($('news-count'))$('news-count').textContent=newsCountText(count);
 const label=newsNavLabel();
 for(const el of document.querySelectorAll('#nav [data-tab="news"], #mobileNav option[value="news"]')){
  el.textContent=label;
 }
}
document.addEventListener('change',event=>{
 if(event.target.id!=='news-country') return;
 newsCountry=event.target.value;
 renderNews();
 $('news-country').focus({preventScroll:true});
});
function planNews(p){const ids=new Set(p.map(e=>e.id)),items=newsItems().filter(i=>ids.has(i.e.id)||i.legs?.some(l=>ids.has(l.item.e.id)));return items.length?`<div class="panel plan-news"><h3>${t('Obavijesti za moj plan','My plan alerts')}</h3>${items.map(i=>newsLine(i)).join('')}</div>`:''}
function eventShareURL(e){const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('event',e.id);return u.href}
async function shareBrevet(e){if(isOwn(e)||!official.some(x=>x.id===e.id))return;const url=eventShareURL(e), title=titleEvent(e),text=fullDate(e.date)+' · '+country(e.c);try{if(navigator.share){await navigator.share({title,text,url});return}}catch(err){if(err.name==='AbortError')return}try{await navigator.clipboard.writeText(url);alert(t('Poveznica je kopirana.','Link copied.'));return}catch{}prompt(t('Kopiraj poveznicu na brevet:','Copy the brevet link:'),url)}
function renderShared(){
 const origin=history.state?.backTo;
 const returnLabel=origin==='news'?t('Povratak u Novosti','Back to News'):
  origin==='plan'?t('Povratak u Moj plan','Back to My plan'):t('Povratak u kalendar','Back to calendar');
 let requested=sharedEventId(), id=window.BRM_SYNC?.data?.idAliases?.[requested]||requested,e=official.find(x=>x.id===id);$('other').innerHTML=`<h2>${t('Podaci o brevetu','Brevet details')}</h2>${e?card(e):`<p class="notice">${t('Brevet nije pronađen u trenutačno učitanoj bazi. Osvježi podatke ili otvori kalendar.','Event not found in the loaded calendar. Refresh data or open the calendar.')}</p>`}<div class="row"><button class="tool" ${origin?'data-back-from-detail':'data-tab="calendar"'}>${returnLabel}</button>${btn('refreshData',t('Osvježi podatke','Refresh data'))}</div>`}
document.addEventListener('click', event => {
 const entry=event.target.closest('a[data-register-id]');
 if (entry) {
  const ride=official.find(e=>e.id===entry.dataset.registerId);
  if (!ride || registrationState(ride)!=='open' || safe(ride.reg)!==entry.getAttribute('href')) {
   event.preventDefault();
   render();
  }
  return;
 }
 const back=event.target.closest('[data-back-from-detail]');
 if (back) { history.back(); return; }
 const anchor=event.target.closest('a[data-event-detail]');
 if (!anchor || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
 event.preventDefault();
 history.replaceState({...history.state,section:tab},'',location.href);
 history.pushState({backTo:tab},'',anchor.href);
 tab='shared'; render(); window.scrollTo(0,0);
});
window.addEventListener('popstate', () => {
 if (sharedEventId() || tab==='shared') {
  tab=sharedEventId()?'shared':(['plan','news'].includes(history.state?.section)?history.state.section:'calendar');
  render();
 }
});
function calendarExtras(e){return (!isOwn(e)&&official.some(x=>x.id===e.id)?btnFor(e,'share',t('Podijeli','Share')):'')+btnFor(e,'reminder',t('Podsjetnik .ics','Reminder .ics'))+(e.regClose&&!registrationDeadlinePassed(e)&&!['closed','full'].includes(registrationState(e))?btnFor(e,'deadline',t('Rok prijave u Google kalendar','Entry deadline in Google Calendar')):'')}
function googleDeadline(e){if(!e.regClose||registrationDeadlinePassed(e))return;const p=new URLSearchParams({action:'TEMPLATE',text:t('Rok prijave','Entry deadline')+' · '+titleEvent(e),details:desc(e)+'\n'+(e.registrationInfo||e.reg||''),dates:compact(e.regClose)+'/'+compact(nextDay(e.regClose))});if(/^\d{2}:\d{2}$/.test(e.regCloseTime||'')){const d=new Date(e.regClose+'T'+e.regCloseTime+':00Z'),end=new Date(d.getTime()+15*60000),f=x=>x.toISOString().replace(/[-:]/g,'').slice(0,15);p.set('dates',f(d)+'/'+f(end));p.set('ctz',e.regCloseTimezone||zoneFor(e))}window.open('https://calendar.google.com/calendar/render?'+p,'_blank','noopener,noreferrer')}
