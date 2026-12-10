/* Unsaved applicant details stay in this page. Device storage is opt-in. */
const awardForms=(()=>{
  const rcClub=Object.freeze({club:'Randonneurs Croatie',code:'230000'});
  const personalDraft='brm2027.rc12.form.v1', publicPrefix=personalDraft+'.public.';
  const storedPrefix='brm2027.awards.applicant.', recent=new Map();
  const fields=['first','last','birth','address','zip','city','country','club','code','department'];
  const normalize=name=>String(name||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('hr');
  const fullName=p=>p?.first?.trim() && p?.last?.trim() ? (p.first.trim()+' '+p.last.trim()) : '';
  const type='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const encoder=new TextEncoder();
  function filter(values) {
    return Object.fromEntries(fields.filter(k=>typeof values?.[k]==='string').map(k=>[k,values[k]]));
  }
  function storedKeys(){
    try{return Object.keys(localStorage);}catch{return [];}
  }
  function read(key){
    try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  function oldProfileKeys(id){
    return storedKeys().filter(k=>k.startsWith(storedPrefix) && k!==storedPrefix+id && normalize(k.slice(storedPrefix.length))===id);
  }
  function draftName(key,draft){
    if(key===personalDraft)return draft?.applicantName || fullName(draft?.profile);
    return key.startsWith(publicPrefix)?key.slice(publicPrefix.length).split('|')[0]:'';
  }
  function load(name) {
    const id=normalize(name);
    if(!id)return null;
    const saved=read(storedPrefix+id) || oldProfileKeys(id).map(read).find(Boolean);

    const details={};
    // Merge prior opted-in drafts, keeping the latest available value for each field.
    for(const k of storedKeys().filter(k=>k===personalDraft || k.startsWith(publicPrefix)).sort()){
      const draft=read(k);
      if(!draft?.persist || normalize(draftName(k,draft))!==id)continue;
      for(const [field,value] of Object.entries(filter(draft.profile)))if(value)details[field]=value;
    }
    if(saved){
      Object.assign(details,filter(saved));
    }
    return Object.keys(details).length?details:null;
  }
  function get(name){
    return recent.get(normalize(name))?.values || load(name);
  }
  function stage(name,values) {
    const id=normalize(name);
    if(id)recent.set(id,{name,values:{...get(name),...filter(values)}});
  }
  function list() {
    const names=new Map();
    for(const k of storedKeys()){
      if(k.startsWith(storedPrefix)){
        const id=k.slice(storedPrefix.length),p=read(k);
        if(p)names.set(normalize(id),{name:id,label:fullName(p)||id});
      }else if(k===personalDraft || k.startsWith(publicPrefix)){
        const d=read(k),name=draftName(k,d);
        if(name && d?.persist && fullName(d.profile) && !names.has(normalize(name)))
          names.set(normalize(name),{name,label:fullName(d.profile)});
      }
    }
    for(const [id,p] of recent)names.set(id,{name:p.name,label:fullName(p.values)||p.name});
    return [...names.values()].sort((a,b)=>a.label.localeCompare(b.label,'hr'));
  }
  function remember(name,values) {
    const id=normalize(name);
    if(!id)return false;
    try{
      if(values){stage(name,values);localStorage.setItem(storedPrefix+id,JSON.stringify(get(name)));recent.delete(id);}
      else{recent.delete(id);localStorage.removeItem(storedPrefix+id);}
      for(const key of oldProfileKeys(id))localStorage.removeItem(key);
      for(const k of storedKeys().filter(k=>k===personalDraft || k.startsWith(publicPrefix))){
        const draft=read(k);
        if(!draft || normalize(draftName(k,draft))!==id)continue;
        if(!draft.profile || !Object.keys(draft.profile).some(x=>fields.includes(x)) && (values || !draft.persist))continue;
        draft.persist=!!values;
        draft.profile=values && draft.profile.submitted?{submitted:draft.profile.submitted}:{};
        if(k===personalDraft)draft.applicantName=values?name:'';
        localStorage.setItem(k,JSON.stringify(draft));
      }
      return true;
    }catch{return false;}
  }
  function canShare(file) {
    try{return typeof navigator.share==='function' && !!navigator.canShare?.({files:[file||new File([''],'Zahtjev.docx',{type})]});}
    catch{return false;}
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function base64Lines(buffer){
    const data=new Uint8Array(buffer),lines=[];
    for(let i=0;i<data.length;i+=57)lines.push(btoa(String.fromCharCode(...data.subarray(i,i+57))));
    return lines.join('\r\n');
  }
  async function draft(file,recipient,subject,body) {
    const boundary='brm_'+Date.now().toString(36);
    const title=btoa(String.fromCharCode(...encoder.encode(subject)));
    const safe=file.name.replace(/[^A-Za-z0-9._-]/g,'-');
    const encoded=encodeURIComponent(file.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
    const lines=['X-Unsent: 1','To: '+recipient,'Subject: =?UTF-8?B?'+title+'?=','MIME-Version: 1.0',
      'Content-Type: multipart/mixed; boundary="'+boundary+'"','',
      '--'+boundary,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
      base64Lines(encoder.encode(body)),'--'+boundary,'Content-Type: '+file.type+'; name="'+safe+'"',
      'Content-Disposition: attachment;', " filename*=UTF-8''"+encoded,'Content-Transfer-Encoding: base64','',
      base64Lines(await file.arrayBuffer()),'--'+boundary+'--',''];
    return new Blob([lines.join('\r\n')],{type:'message/rfc822'});
  }
  async function send({file,recipient,subject,body,emlName,forceEmail=false}){
    if(!forceEmail && canShare(file)){
      try{await navigator.share({files:[file],title:subject,text:body});return 'shared';}
      catch(e){if(e.name==='AbortError')return 'cancelled';}
    }
    download(await draft(file,recipient,subject,body),emlName);
    return 'email';
  }
  function sendMessage(result) {
    if(result==='cancelled')return t('Dijeljenje je zatvoreno. Zahtjev možeš ponovno pripremiti.','Sharing was closed. You can prepare the request again.');
    if(result==='shared')return t('U aplikaciji za e-poštu provjeri privitak, upotrijebi adresu navedenu u obrascu i potvrdi slanje.',
      'Check the attachment in your email app, use the address shown on the form, and confirm sending.');
    return t('Otvori preuzetu poruku .eml u programu za e-poštu. Adresa i privitak su pripremljeni. Pregledaj poruku i odaberi Pošalji. Ako se otvori samo za čitanje, odaberi Druge mogućnosti slanja.',
      'Open the downloaded .eml message in your email app, check the recipient and attachment, then send. If it opens read-only, use Other sending options.');
  }
function crc32(b){let c=~0;for(let x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function zip(entries){let local=[],central=[],off=0,cdSize=0;for(let [name,data] of entries){let n=encoder.encode(name),crc=crc32(data),h=new Uint8Array(30),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);let c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,off,true);local.push(h,n,data);central.push(c,n);off+=h.length+n.length+data.length;cdSize+=c.length+n.length}let end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
  const acpRecipient='acp-predstavnik@randonneurscroatie.hr';
  // National contacts from ACP's BRM directory and the Macedonian ACP calendar listing.
  const contacts={
    HR:['Hrvatska','Croatia','Siniša Babić',acpRecipient],
    BA:['Bosna i Hercegovina','Bosnia and Herzegovina','Jovan Živković','dr.jovan.epi@gmail.com'],
    SI:['Slovenija','Slovenia','Andrej Zaman','randonneurs.slovenija@gmail.com'],
    RS:['Srbija','Serbia','Amir Zahirović','zahirovic.amir@gmail.com'],
    MK:['Sjeverna Makedonija','North Macedonia','Igor Talevski','cyclinginceleste@gmail.com']
  };
  // Numeric club codes used on the award forms. MK is also printed on its homologation lists.
  const clubs={HR:rcClub,BA:{club:'Randonneurs Srpska',code:'223001'},SI:{club:'Randonneurs Slovenija',code:'225001'},
    RS:{club:'Randonneurs Serbia',code:'222001'},MK:{club:'Randonneurs Macedonia',code:'652001'}};
  function candidate(){return hrRiderName(state.prefs.awardCandidate ?? state.prefs.statisticsRider ?? '');}
  function selectCandidate(name){
    name=hrRiderName(name || '');
    if(name===candidate())return;
    state.prefs.awardCandidate=name;
    delete state.prefs.confirmedAwardRider;
    save();
  }
  function confirmCandidate(confirmed){
    state.prefs.confirmedAwardRider=confirmed?candidate():'';
    save();
  }
  function routeFields({showRecipient=true}={}){
    const choices=Object.entries(contacts).map(([code,[hr,en]])=>
      '<option value="'+code+'">'+t(hr,en)+'</option>').join('');
    return '<fieldset class="rc12-month award-route"><legend>'+t('Predstavnik ACP-a','ACP representative')+'</legend>'+
      '<label>'+t('Zemlja predstavnika','Country of representative')+'<select name="repCountry">'+
      '<option value="">'+t('Odaberi zemlju','Choose a country')+'</option>'+choices+
      '<option value="other">'+t('Druga zemlja','Other country')+'</option></select></label>'+
      (showRecipient?'<p data-contact aria-live="polite" hidden></p><label data-custom hidden>'+t('E-mail predstavnika','Representative’s email')+
        '<input type="email" name="repEmail" autocomplete="off"></label>':'')+'<p data-club-hint class="muted" hidden></p></fieldset>';
  }
  function bindRoute(form,initial={}){
    const select=form.elements.repCountry, email=form.elements.repEmail;
    const club=form.elements.club, code=form.elements.code;
    const contact=form.querySelector('[data-contact]');
    let previousCountry,automaticClub=!(club?.value || code?.value) ||
      Object.values(clubs).some(entry=>entry.club===club?.value && entry.code===code?.value);
    // Keep an explicitly edited club together with its code when the recipient changes.
    for(const input of [club,code])input?.addEventListener('input',()=>{automaticClub=false;});
    function show(){
      const entry=contacts[select.value],custom=select.value==='other';
      if(contact){
        contact.textContent=entry ? entry[2]+' · '+entry[3] : '';
        contact.hidden=!entry;
      }
      const proposed=clubs[select.value],hint=form.querySelector('[data-club-hint]');
      if(!club && proposed)hint.textContent=t('Klub za obrazac','Club for the form')+' · '+proposed.club+' · ACP '+proposed.code;
      hint.hidden=!!club || !proposed;
      if(club && previousCountry!==select.value){
        if(automaticClub && (previousCountry!==undefined || proposed)){
          club.value=proposed?.club || '';
          code.value=proposed?.code || '';
        }
      }
      previousCountry=select.value;
      if(email){
        form.querySelector('[data-custom]').hidden=!custom;
        email.disabled=!custom;
      }
    }
    function choose(code){
      select.value=Object.hasOwn(contacts,code)||code==='other'?code:'';
      show();
    }
    choose(initial.country);
    if(email)email.value=initial.country==='other' ? initial.email||'' : '';
    select.addEventListener('change',show);
    select.addEventListener('input',show);
    function address(){
      if(select.value!=='other')return contacts[select.value]?.[3] || '';
      if(!email)return '';
      const value=email.value.trim();
      return email.validity.valid && /^[a-zA-Z0-9._+%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value) ? value : '';
    }
    return {choose,address,selection:()=>({country:select.value,email:address()})};
  }
  function portalLink(target){
    return '<a class="source" href="https://myaccount.audax-club-parisien.com/" target="_blank" rel="noopener">'+
      t('Podnesi zahtjev na portalu ACP-a','Apply on the ACP portal')+'</a><p class="muted">'+
      t('Prijavi se i odaberi','Sign in and select')+' <strong>Registrations → Randonneur '+target+'</strong>. '+
      t('Podatke unosiš i slanje potvrđuješ na portalu.','Enter your details and confirm submission on the portal.')+'</p>';
  }
  return {candidate,selectCandidate,confirmCandidate,routeFields,bindRoute,portalLink,zip,acpRecipient,rcClub,load,get,stage,list,remember,fullName,canShare,download,send,sendMessage};
})();
