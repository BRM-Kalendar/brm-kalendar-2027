'use strict';
const approvedFinishes=(()=>{
  let sheets=[],pending,stamp=0;
  const key=s=>String(s||'').trim().normalize('NFC').toLocaleLowerCase('hr');
  const person=n=>key(typeof hrRiderName==='function'?hrRiderName(n):n);
  async function load(){
    if(pending)return pending;
    if(stamp && Date.now()-stamp<300000)return;
    pending=(async()=>{
      try{
        const r=await fetch('https://brm-sr-homologacije.successfuldogwood1.chatgpt.site/rezultati/dopune',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
        if(!r.ok)return;const data=await r.json();if(!Array.isArray(data.sheets))return;
        sheets=data.sheets;stamp=Date.now();
        if(typeof personalView!=='undefined')personalView.index=null;
      }catch{}finally{pending=null;}
    })();
    return pending;
  }
  const matches=(a,b)=>a.date===b.date && a.km===b.km && key(a.title||a.town)===key(b.title) && (!a.country || a.country===b.country);
  function regional(country,original){
    const changed=sheets.filter(e=>e.organizer===country);if(!changed.length)return original;
    const out=[...(original||[])];
    for(const e of changed){
      const i=out.findIndex(s=>matches(s,e)),base=out[i]||{};
      const riders=new Map((base.riders||[]).map(r=>[person(r[0]),r])),verified=new Set((base.homologatedRiders||[]).map(person));
      for(const [name,outcome,proof] of e.riders){riders.set(person(name),[name,outcome]);if(proof)verified.add(person(name));}
      const item={...base,date:e.date,km:e.km,town:e.title,country:e.country,kind:e.kind,organizerCountry:e.organizer,source:e.source||base.source,
        sourceReference:e.reference||base.sourceReference,condition:'',riders:[...riders.values()],homologatedRiders:[...riders.values()].filter(r=>verified.has(person(r[0]))).map(r=>r[0])};
      if(i<0)out.push(item);else out[i]=item;
    }
    return out.sort((a,b)=>b.date.localeCompare(a.date));
  }
  function domestic(origin){
    const out=origin.slice();
    for(const e of sheets.filter(s=>s.organizer==='HR')){
      const index=out.findIndex(r=>r.date===e.date && key(r.title)===key(e.title) && (r.km===e.km || r.riders.some(v=>v.km===e.km)));
      const original=out[index]||{},riders=new Map((original.riders||[]).map(r=>[JSON.stringify([r.km,person(r.name)]),r]));
      for(const [name,time,proof] of e.riders){
        if(!bihIsFinish(time) && !/^\d+:\d\d:\d\d$/.test(time))continue;
        const id=JSON.stringify([e.km,person(name)]);riders.set(id,{...riders.get(id),name,time:time==='FIN'?'':time,km:e.km,homologated:proof});
      }
      const item={...original,kind:e.kind,date:e.date,km:original.km||e.km,title:e.title,place:original.place||e.title,
        country:e.country,url:e.source||original.url||'',key:original.key||e.id,riders:[...riders.values()]};
      if(index<0)out.push(item);else out[index]=item;
    }
    return out;
  }
  function coverage(events,editor){
    const out=events.slice();
    for(const e of sheets){
      const i=out.findIndex(a=>a.organizer===e.organizer && matches(a,e)),old=out[i]||{};
      const summary={...old,date:e.date,km:e.km,title:e.title,organizer:e.organizer,country:e.country,finishes:e.finishes,recorded:e.recorded,sr:e.sr,
        status:e.status,review:e.recorded<e.finishes || e.sr!==null && e.sr<e.finishes};
      if(editor){
        const riders=new Map((old.riders||[]).map(r=>[person(r.name),r]));
        for(const [name,time,proof] of e.riders){
          if(['DNS','DNF','DSQ','DQ','OTL'].includes(time))continue;
          riders.set(person(name),{name,status:proof?(e.sr===null?'recorded':'ready'):'missing'});
        }
        Object.assign(summary,{kind:e.kind,sources:[...new Set([...(old.sources||[]),e.source].filter(Boolean))],reference:e.reference||old.reference,
          condition:'',eligible:e.sr!==null,loadable:e.sr,needsReview:summary.review,riders:[...riders.values()]});
      }
      if(i<0)out.push(summary);else out[i]=summary;
    }
    return out.sort((a,b)=>b.date.localeCompare(a.date)||a.organizer.localeCompare(b.organizer));
  }
  return {load,regional,domestic,coverage};
})();
