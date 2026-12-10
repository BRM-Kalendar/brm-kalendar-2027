window.BRM_SYNC={status:'local',data:null};
window.loadBRMFeed=async function(){
 const initial=window.BRM_SYNC; const url=window.BRM_FEED_URL;
 if(!url)return initial;
 const cacheKey='brm2027.shared.v1'; const valid=d=>d&&d.schema===1&&Array.isArray(d.events)&&d.events.length>0&&new Set(d.events.map(e=>e.c)).size===7&&d.events.every(e=>['HR','SI','RS','BA','MK','HU','AT'].includes(e.c)&&typeof e.id==='string'&&typeof e.t==='string'&&typeof e.p==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(e.date)&&Number.isInteger(e.k)&&e.k>=200&&e.k<=3000)&&new Set(d.events.map(e=>e.id)).size===d.events.length;
 try{const response=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('HTTP '+response.status);const d=await response.json();if(!valid(d))throw Error('Invalid calendar');try{localStorage.setItem(cacheKey,JSON.stringify(d))}catch{}return window.BRM_SYNC={status:d.checkedAt?'online':'initial',data:d};}catch{try{const d=JSON.parse(localStorage.getItem(cacheKey));if(valid(d))return window.BRM_SYNC={status:'cached',data:d}}catch{}try{const response=await fetch('calendar-fallback.json',{signal:AbortSignal.timeout(5000)});if(response.ok){const d=await response.json();if(valid(d))return window.BRM_SYNC={status:'snapshot',data:d}}}catch{}return window.BRM_SYNC={status:'failed',data:null};}
};

window.renderBRMSync=function(en=false){
 const x=window.BRM_SYNC, d=x.data;
 const format=s=>{let v=new Date(s);return s&&Number.isFinite(v.getTime())?v.toLocaleString(en?'en-GB':'hr-HR',{timeZone:'Europe/Zagreb',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'—'};
 const set=(id,value)=>{let el=document.getElementById(id);if(el)el.textContent=value};
 set('syncHeading',en?'Regional calendar check':'Provjera regionalnog kalendara');
 for(const [name,checked] of [['ACP', d?.checkedAt], ['LRM', d?.lrmCheckedAt]]){
  const history=d?.sourceHistory?.[name];
  const changed=history?.changedAt;
  const failed=d?.[name.toLowerCase()+'Status']==='failed';
  let message=en?'Changes cannot yet be determined':'Promjene se još ne mogu utvrditi';
  if(failed){
   message=en?'Latest check failed':'Posljednja provjera nije uspjela';
  }else if(history?.comparison==='unchanged'){
   message=en?'No changes since the previous check':'Bez promjena od prethodne provjere';
  }else if(history?.comparison==='changed'){
   message=en?'Change detected':'Otkrivena promjena';
  }else if(history?.fingerprint&&!changed){
   message=en?'First reading saved for the next comparison':'Prvo očitanje spremljeno za sljedeću usporedbu';
  }
  if(changed){
   const dated=(en?'Last detected change: ':'Posljednja zabilježena promjena: ')+format(changed);
   if(history?.comparison==='changed' && !failed) message+=' · '+format(changed);
   else if(!history?.comparison && !failed) message=dated;
   else message+=' · '+dated;
  }
  const title=name==='ACP'?(en?'ACP · Regional brevets':'ACP · Regionalni breveti'):(en?'LRM · Ultra-distance brevets (1,200 km and longer)':'LRM · Ultradugi breveti (1.200 km i više)');
  set('sync'+name,title+' · '+message);
  set('checked'+name,name+': '+format(checked));
 }
 set('syncDetail',x.status==='snapshot'?(en?'Publication snapshot · live source unavailable':'Arhivski podaci iz objave · mrežni izvor nedostupan'):x.status==='cached'?(en?'Saved data · online source unavailable':'Spremljeni podaci · mrežni izvor nedostupan'):x.status==='failed'?(en?'Initial data · online source unavailable':'Početni podaci · mrežni izvor nedostupan'):!d?.checkedAt?(en?'Awaiting first successful check':'Čeka se prva uspješna provjera'):'');
 const stale=[['ACP',d?.checkedAt],['LRM',d?.lrmCheckedAt]].filter(([_,s])=>s&&Number.isFinite(Date.parse(s))&&Date.now()-Date.parse(s)>7*24*3600000).map(([name])=>name);
 const warning=document.getElementById('syncWarning');if(warning){warning.hidden=!stale.length;warning.textContent=stale.length?(en?'Last successful check more than 7 days ago: ':'Zadnja uspješna provjera starija je od 7 dana: ')+stale.join(' · '):'';}
};
