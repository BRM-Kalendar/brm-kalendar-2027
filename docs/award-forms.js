/* Award forms share only the applicant details that a rider chooses to remember. */
const awardForms=(()=>{
  const rc12Draft='brm2027.rc12.form.v1.public.';
  const fields=['first','last','birth','address','zip','city','country','club','code','department'];
  const profileKey=name=>'brm2027.awards.applicant.'+name.normalize('NFC').trim().toLocaleLowerCase('hr');
  const type='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const encoder=new TextEncoder();
  function filter(values) {
    return Object.fromEntries(fields.filter(k=>typeof values?.[k]==='string').map(k=>[k,values[k]]));
  }
  function load(name) {
    if(!name)return null;
    try{
      const k=profileKey(name),saved=localStorage.getItem(k);
      if(saved)return filter(JSON.parse(saved));
      // Old RC12 drafts kept the opted-in public profile in each period.
      const prefix=rc12Draft+name+'|';
      const keys=Object.keys(localStorage).filter(x=>x.startsWith(prefix)).sort().reverse();
      for(const draftKey of keys){
        const draft=JSON.parse(localStorage.getItem(draftKey));
        if(draft?.persist && draft.profile?.first)return filter(draft.profile);
      }
    }catch{}
    return null;
  }
  function remember(name,values) {
    if(!name)return false;
    try{
      const k=profileKey(name);
      if(values)localStorage.setItem(k,JSON.stringify({...load(name),...filter(values)}));
      else localStorage.removeItem(k);
      const prefix=rc12Draft+name+'|';
      for(const oldKey of Object.keys(localStorage).filter(x=>x.startsWith(prefix))){
        let draft;
        try{draft=JSON.parse(localStorage.getItem(oldKey));}catch{continue;}
        if(!draft?.profile || !Object.keys(draft.profile).some(x=>fields.includes(x)))continue;
        // Keep the twelve selections, membership and dates when updating old drafts.
        draft.profile=values && draft.profile.submitted?{submitted:draft.profile.submitted}:{};
        draft.persist=!!values;
        localStorage.setItem(oldKey,JSON.stringify(draft));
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
      'Content-Disposition: attachment; filename="'+safe+'";', " filename*=UTF-8''"+encoded,'Content-Transfer-Encoding: base64','',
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
  function sendMessage(result,recipient) {
    if(result==='cancelled')return t('Dijeljenje je zatvoreno. Zahtjev možeš ponovno pripremiti.','Sharing was closed. You can prepare the request again.');
    if(result==='shared')return t('U aplikaciji za e-poštu provjeri privitak, upiši '+recipient+' kao primatelja i potvrdi slanje.',
      'Check the attachment in your email app, enter '+recipient+' as recipient and confirm sending.');
    return t('Otvori preuzetu poruku .eml u programu za e-poštu. Adresa i privitak su pripremljeni. Pregledaj poruku i odaberi Pošalji. Ako se otvori samo za čitanje, odaberi Druge mogućnosti slanja.',
      'Open the downloaded .eml message in your email app, check the recipient and attachment, then send. If it opens read-only, use Other sending options.');
  }
  return {load,remember,canShare,download,send,sendMessage};
})();
