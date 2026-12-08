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
function zonedNow(zone){try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`}catch{return today+'T00:00'}}
function registrationMoment(e,key){return e[key]+'T'+(/^\d{2}:\d{2}$/.test(e[key+'Time']||'')?e[key+'Time']:key==='regClose'?'23:59':'00:00')}
function registrationDeadlinePassed(e){return !!e.regClose&&registrationMoment(e,'regClose')<zonedNow(e.regCloseTimezone||zoneFor(e))}
function deadlineLabel(e){return fullDate(e.regClose)+(e.regCloseTime?' · '+e.regCloseTime:'')}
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

function groupZagrebVukovarNews(items) {
 const distances=[300,600];
 const legs=distances.map(km=>{
  const url='https://randonneurscroatie.hr/brm-'+km+'-km-zagreb-vukovar-2026/';
  const item=items.find(i=>i.e.date==='2026-11-07' && i.e.c==='HR' && i.e.k===km && i.result?.url===url);
  if (!item) return null;
  const post=hrStats.feed.posts.find(p=>p.url===url);
  const event=post?.events.find(g=>g.date===item.e.date && g.kind==='brm' && g.km===km && g.place==='Zagreb');
  return event?.riders.length?{item,km,url,count:event.riders.length}:null;
 });
 if (!legs.every(Boolean)) return items;

 const [short,long]=legs;
 const total=short.count+long.count;
 const label=t('Prvi breveti sezone 2027. u Hrvatskoj.','The first brevets of the 2027 season in Croatia.')+' '+t('Broj završetaka','Finishes')+' · '+legs.map(l=>l.km+' km – '+fmt(l.count)).join(' · ')+
   ' · '+t('Ukupno','Total')+' '+fmt(total);
 const recap={...short.item,legs,at:short.item.e.date,
  signals:[{key:JSON.stringify(['zg-vu',short.item.e.date,short.count,long.count]),label}]};
 return [...items.filter(i=>i!==short.item && i!==long.item),recap];
}
function newsItems() {
 const now=new Date(), currentDate=iso(now), items=[];
 for (const e of official) {
  if (e.date<currentDate) {
   const finish=e.endDate||e.date;
   const result=hrStats.feed?.eventResults?.[e.id];
   if (finish>=currentDate || !REGION.has(e.c) || isCancelled43(e) || !result) continue;
   const at=result.changedOn||finish;
   if (e.date<resultNewsStart || at>currentDate || !/^\d{4}-\d{2}-\d{2}$/.test(result.checked)) continue;
   const label=result.status==='waiting'
     ? t('Brevet je završio. Čeka se objava rezultata.','The brevet has ended. Awaiting final results.')
     : eventResultLabel(result.status,result.finishers);
   if (label) items.push({e,result,at,signals:[{key:JSON.stringify([e.id,'result',result.status,at]),label}]});
   continue;
  }
  const signals=[];
  for (const change of BRMChanges.recent(e)) {
   const label=change.kind==='changed'?changedLabel43(e,change):
     change.kind==='new'?t('Novi brevet','New brevet'):t('Otkazano','Cancelled');
   if (!signals.some(signal=>signal.label===label))
    signals.push({key:JSON.stringify([e.id,'change',change.kind,change.at]),label});
  }
  if (signals.length) items.push({e,signals});
 }
 return groupZagrebVukovarNews(items).sort((a,b)=>{
  if (a.result && b.result) return b.at.localeCompare(a.at)||b.e.date.localeCompare(a.e.date);
  if (a.result || b.result) return a.result?-1:1;
  return a.e.date.localeCompare(b.e.date)||a.e.k-b.e.k;
 });
}
function seenNews(){const s=state.newsSeen;return s&&typeof s==='object'&&!Array.isArray(s)?s:{}}
function unreadCount(items=newsItems()){const s=seenNews();return items.reduce((n,i)=>n+Number(i.signals.some(x=>!s[x.key])),0)}
function newsNavLabel(){let n=unreadCount();return t('Novosti','News')+(n?' ('+n+')':'')}
function markNewsRead(){let s=seenNews(),now=Date.now();s=Object.fromEntries(Object.entries(s).filter(([,v])=>typeof v==='number'&&v>now-400*86400000));for(const i of newsItems())for(const x of i.signals)s[x.key]=now;state.newsSeen=s;save();render()}
function newsLine(i) {
 const unread=i.signals.some(x=>!seenNews()[x.key]);
 if (i.legs) {
  const sources=i.legs.map(l=>link(l.url,t('Završna lista','Final results')+' · '+l.km+' km')).join(' ');
  return `<div class="news-line"><b>${esc(fullDate(i.e.date))} · Zagreb–Vukovar</b>
   ${unread?`<span class="pill">${t('Nepročitano','Unread')}</span>`:''}<p>${esc(i.signals[0].label)}</p>${sources}</div>`;
 }
 const seasonNote=i.result && i.e.id==='BA|2026-12-05|200|Šamac|Zivkovic Jovan'
  ? t('Prvi brevet sezone 2027. u BiH','First brevet of the 2027 season in Bosnia and Herzegovina'):'';
 const title=[fullDate(i.e.date),displayTown(i.e),dm(i.e),i.result&&i.e.eventName,seasonNote].filter(Boolean).join(' · ');
 const checked=i.result?' · '+t('Provjereno','Checked')+' '+fullDate(i.result.checked):'';
 const sheet=i.result && i.result.status!=='waiting'?link(i.result.url,t('Završna lista','Final results')):'';
 return `<div class="news-line"><a data-event-detail href="${esc(eventShareURL(i.e))}"><b>${esc(title)}</b></a>
  ${unread?`<span class="pill">${t('Nepročitano','Unread')}</span>`:''}<p>${esc(i.signals.map(x=>x.label).join(' · '))}${esc(checked)}</p>${sheet}</div>`;
}
function renderNews(){const items=newsItems(),n=unreadCount(items);$('other').innerHTML=`<h2>${t('Novosti','News')}</h2><p class="muted">${t('Rezultati breveta od 7. studenoga 2026. i promjene u kalendaru u posljednjih 14 dana.','Brevet results since 7 November 2026 and calendar updates from the past 14 days.')}</p><div class="row">${btn('newsRead',t('Označi sve pročitanim','Mark all as read'))}<span class="muted">${n} ${t('nepročitanih obavijesti','unread updates')}</span></div>${items.length?items.map(newsLine).join(''):`<div class="empty">${t('Nema aktualnih novosti.','No current news.')}</div>`}`}
function planNews(p){const ids=new Set(p.map(e=>e.id)),items=newsItems().filter(i=>ids.has(i.e.id)||i.legs?.some(l=>ids.has(l.item.e.id)));return items.length?`<div class="panel plan-news"><h3>${t('Obavijesti za moj plan','My plan alerts')}</h3>${items.map(newsLine).join('')}</div>`:''}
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
