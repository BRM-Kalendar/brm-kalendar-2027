/* Award series are calculated from the published rides on each device. */
const seriesState = {kind:'sr', year:'', ending:'', search:'', progress:false};
const seriesDistances = [200, 300, 400, 600];
const seriesRules = 'https://randonneurscroatie.hr/titule/';
let visibleSeries = [];
const awardsQuery = new URLSearchParams(location.search);
const awardsLink = awardsQuery.get('priznanja') || awardsQuery.get('prikaz');
let awardsView = awardsQuery.get('planiranje')==='priznanja' ? 'progress' : 'series';
if (awardsLink==='rc12') seriesState.kind='rc12';
if (['serije','rc12'].includes(awardsLink) && /^\d{4}$/.test(awardsQuery.get('godina')||'')) {
  seriesState.year=awardsQuery.get('godina');
}

function renderAwardsSection() {
  const views=[['series',t('Tko je ispunio uvjete','Who has qualified')],['progress',t('Moj napredak','My progress')]];
  const title=t('Priznanja i kvalifikacije','Awards and qualifications');
  const buttons=views.map(([key,label])=>'<button type="button" data-awards-view="'+key+'" aria-pressed="'+
    (awardsView===key)+'">'+label+'</button>').join('');
  if (awardsView==='series') seriesPage();
  else {
    $('other').innerHTML=seasonSourceControl();
    if (state.prefs.seasonSource!=='published' || seasonUsingPublic()) {
      renderAwardProgress();
      renderExtraAwards();
    }
  }
  $('other').insertAdjacentHTML('afterbegin','<h2>'+title+'</h2><div class="hr-switch" role="group" aria-label="'+
    title+'">'+buttons+'</div>');
  if (awardsView==='series' || state.prefs.seasonSource==='published') void hrLoad();
}

function seriesMonth(month, shift) {
  const [y,m] = month.split('-').map(Number);
  return new Date(Date.UTC(y,m-1+shift,1)).toISOString().slice(0,7);
}
function seriesLabel(month) {
  return new Date(month+'-15T12:00:00Z').toLocaleDateString(t('hr-HR','en-GB'),{year:'numeric',month:'long'});
}
function seriesSlots(kind, period) {
  return kind==='sr' ? seriesDistances : Array.from({length:12},(_,i)=>seriesMonth(period,i-11));
}
function seriesCandidates(events, kind, yr, end, asOf) {
  const riders = new Map(), periods = [];
  if(kind==='sr') periods.push(yr);
  else for(let i=1;i<=12;i++) {
    const m=yr+'-'+String(i).padStart(2,'0');
    if(m>='2024-12' && m<=asOf.slice(0,7) && (!end||end===m)) periods.push(m);
  }
  for(const e of events) {
    if(!['brm','lrm'].includes(e.kind)||e.date>asOf) continue;
    const month=rc12RideMonth(e.date,e.kind,e.originalDate,e.rc12Month);
    for(const r of e.riders) {
      if(!r.hom||r.km<200) continue;
      const slot=kind==='sr'?r.km:month;
      if(kind==='sr' && (e.kind!=='brm'||!seriesDistances.includes(slot)||!e.date.startsWith(yr)))continue;
      if(kind==='rc12' && (!periods.length||slot<seriesMonth(periods[0],-11)||slot>periods.at(-1)))continue;
      const raw=r.name.normalize('NFC').trim().replace(/\s+/g,' '), name=hrNameSpellings.get(raw.toLocaleLowerCase('hr'))||raw;
      const key=name.toLocaleLowerCase('hr');
      if(!riders.has(key)) riders.set(key,{name,slots:new Map(),alternatives:kind==='sr'?new Map():null});
      const rider=riders.get(key), prior=rider.slots.get(slot);
      const row={event:e,result:r};
      if(kind==='sr'){
        if(!rider.alternatives.has(slot)) rider.alternatives.set(slot,new Map());
        const options=rider.alternatives.get(slot), hom=String(r.hom).trim();
        if(!options.has(hom)||e.date<options.get(hom).event.date) options.set(hom,row);
      }
      if(!prior||e.date<prior.event.date) rider.slots.set(slot,row);
    }
  }
  const out=[];
  for(const rider of riders.values()) {
    let best;
    for(const period of periods) {
      const slots=seriesSlots(kind,period), rides=slots.map(s=>rider.slots.get(s)),count=rides.filter(Boolean).length;
      if(!best||count>=best.count)best={name:rider.name,period,slots,rides,count,kind,alternatives:rider.alternatives};
    }
    if(best?.count)out.push(best);
  }
  return out.sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'hr'));
}
function seriesRideTable(series) {
  return hrTable([t('Dionica / mjesec','Distance / month'),t('Start','Start'),t('Brevet','Brevet'),'km',t('Homologacija','Homologation')],series.slots.map((slot,i)=>{
    const row=series.rides[i], label=series.kind==='sr'?slot+' km':seriesLabel(slot);
    return row ? [esc(label),esc(fullDate(row.event.date)),link(row.event.url,row.event.title),fmt(row.result.km),esc(row.result.hom)] :
      [esc(label),'—',t('Nedostaje homologacija','Missing homologation'),'—','—'];
  }));
}
function seriesRenderList() {
  const e=seriesState, kind=e.kind, clock=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zagreb'});
  const events=[...hrPublicEvents(),...rcAbroadAwardEvents()];
  visibleSeries=seriesCandidates(events,kind,e.year,e.ending,clock);
  const target=$('series-list'); if(!target)return;
  const full=kind==='sr'?4:12, q=hrSearchText(e.search);
  const count=visibleSeries.filter(s=>s.count===full).length;
  const official=(rcPublishedTitles[kind]||[]).filter(([yr,name])=>yr===e.year && hrSearchText(name).includes(q));
  const awarded='<details class="panel" data-series-rider=""><summary>'+t('Priznanja koja je objavio RC','Awards published by RC')+' ('+fmt(official.length)+')</summary>'+
    (official.length?'<p>'+official.map(([,name])=>esc(name)).sort((a,b)=>a.localeCompare(b,'hr')).join(' · ')+'</p>':'<p>'+t('U preuzetom popisu RC-a nema podudaranja za ovaj odabir.','No match in the downloaded RC list for this selection.')+'</p>')+
    (kind==='sr' && e.year==='2025' ? recordYearbookLink('5') : link(seriesRules,t('Službeni popis','Official list')))+'</details>';
  target.innerHTML=awarded+'<p><b>'+fmt(count)+'</b> '+t('vozača s potpunom serijom u dostupnoj evidenciji.','riders with a complete series in the available records.')+'</p>'+
    visibleSeries.map((s,i)=>{
      if((!e.progress&&s.count<full)||!hrSearchText(s.name).includes(q))return '';
      const interval=kind==='sr'?s.period:seriesLabel(s.slots[0])+' – '+seriesLabel(s.period);
      const button=kind==='rc12'||s.count===full?'<button type="button" data-series-form="'+i+'">'+
        (kind==='rc12'?t('Popuni obrazac RC12','Fill RC12 form'):t('Pripremi zahtjev za medalju','Prepare medal request'))+'</button>':'';
      return '<details class="panel" data-series-rider="'+esc(s.name)+'"><summary><strong>'+esc(s.name)+'</strong> · '+s.count+'/'+full+' · '+esc(interval)+'</summary>'+seriesRideTable(s)+button+'</details>';
    }).join('')+(!visibleSeries.some(s=>(e.progress||s.count===full)&&hrSearchText(s.name).includes(q))?'<p>'+t('Nema serija za ovaj odabir.','No series match this selection.')+'</p>':'');
}
function seriesPage() {
  const years=[...new Set([String(new Date().getFullYear()),...hrPublicEvents().map(e=>e.date.slice(0,4)),...rcAbroadAwardEvents().map(e=>e.date.slice(0,4))])].sort().reverse();
  if(!years.includes(seriesState.year))seriesState.year=years[0]||String(new Date().getFullYear());
  const e=seriesState;
  const endings=Array.from({length:12},(_,i)=>e.year+'-'+String(i+1).padStart(2,'0'))
    .filter(m=>m>='2024-12'&&m<=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zagreb'}).slice(0,7));
  $('other').innerHTML='<p class="hr-scope-note">'+
    t('Serije su izračunane iz domaćih i inozemnih homologacija. Priznanja koja je dodijelio RC prikazana su zasebno.','Series are calculated from domestic and international homologations. Awards granted by RC are listed separately.')+'</p>'+
    '<div class="hr-filters"><label>'+t('Serija','Series')+'<select id="series-kind"><option value="sr">Super Randonneur (RC)</option><option value="rc12" '+(e.kind==='rc12'?'selected':'')+'>RC12</option></select></label>'+
    '<label>'+t('Godina završetka','Ending year')+'<select id="series-year">'+years.map(y=>'<option '+(e.year===y?'selected':'')+'>'+y+'</option>').join('')+'</select></label>'+
    (e.kind==='rc12'?'<label>'+t('Završni mjesec','Ending month')+'<select id="series-ending"><option value="">'+t('Najpotpunija serija u godini','Best series in year')+'</option>'+endings.map(m=>'<option value="'+m+'" '+(m===e.ending?'selected':'')+'>'+esc(seriesLabel(m))+'</option>').join('')+'</select></label>':'')+
    '<label>'+t('Vozač','Rider')+'<input type="search" id="series-search" value="'+esc(e.search)+'"></label></div>'+
    '<label><input type="checkbox" id="series-progress" '+(e.progress?'checked':'')+'> '+t('Prikaži i nepotpune serije','Include incomplete series')+'</label>'+
    '<p class="muted">'+(e.kind==='sr'?t('Po jedan BRM od 200, 300, 400 i 600 km u kalendarskoj godini.','One BRM of 200, 300, 400 and 600 km in the calendar year.'):t('Jedan odabrani brevet mjesečno kroz 12 uzastopnih mjeseci, od siječnja 2024. Obrazac preuzima vožnje iz rezultata. Ako ih je u mjesecu više, možeš promijeniti predloženi brevet.','One selected ride per month for 12 consecutive months, starting January 2024 or later. The form fills in published finishes. If a month has several rides, you can change the suggested ride.'))+' '+link(seriesRules,t('Pravila RC-a','RC rules'))+'</p><div id="series-list"></div>';
  seriesRenderList();
  if(pendingSRRequest && !hrStats.loading && hrStats.tried){
    const match=visibleSeries.find(s=>s.kind==='sr' && s.period===pendingSRRequest.year && s.name===pendingSRRequest.name && s.count===4);
    if(match){pendingSRRequest=null;openSRRequest(match);}
  }
}
document.addEventListener('change',ev=>{
  const id=ev.target.id,e=seriesState;
  if(id==='series-kind')e.kind=ev.target.value;
  else if(id==='series-year'){e.year=ev.target.value;e.ending='';}
  else if(id==='series-ending')e.ending=ev.target.value;
  else if(id==='series-progress'){e.progress=ev.target.checked;seriesRenderList();return;}
  else return;
  renderAwardsSection(); $(id)?.focus({preventScroll:true});
});
document.addEventListener('input',ev=>{if(ev.target.id==='series-search'){seriesState.search=ev.target.value;seriesRenderList();}});
document.addEventListener('click',ev=>{
  const view=ev.target.closest('[data-awards-view]');
  if(view){
    awardsView=view.dataset.awardsView;
    renderAwardsSection();
    document.querySelector('[data-awards-view="'+awardsView+'"]')?.focus({preventScroll:true});
    return;
  }
  const button=ev.target.closest('[data-series-form]');if(!button)return;
  const s=visibleSeries[Number(button.dataset.seriesForm)];if(!s)return;
  if(s.kind==='rc12')window.openPublicRC12(s);else openSRRequest(s);
});
function openSRRequest(s) {
  if (s.kind !== 'sr' || s.count !== seriesDistances.length) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'rc12-dialog';
  dlg.setAttribute('aria-labelledby', 'sr-request-title');
  const [first, ...last] = s.name.trim().split(/\s+/);
  const recipient='acp-predstavnik@randonneurscroatie.hr';
  const saved=awardForms.get(s.name), remembered=!!awardForms.load(s.name);
  const keys=['first','last','birth','address','postal','city','country','club','department','code'];
  const labels={first:t('ime','given name'),last:t('prezime','surname'),birth:t('datum rođenja','date of birth'),
    address:t('adresa','street address'),postal:t('poštanski broj','postal code'),city:t('mjesto','city'),country:t('država','country')};
  const sharing=awardForms.canShare();
  const canChooseFile = window.self === window.top && typeof window.showSaveFilePicker === 'function';
  function field(key, label, value='', type='text', required=false) {
    value=saved?.[key==='postal'?'zip':key] ?? value;
    return '<label>'+label+'<input name="'+key+'" type="'+type+'" value="'+esc(value)+'"'+
      (required?' required':'')+'></label>';
  }
  const choices = seriesDistances.map(distance => [...s.alternatives.get(distance).values()]
    .sort((a,b) => a.event.date.localeCompare(b.event.date)));
  const pickers = choices.map((options,i) => {
    const optionTags = options.map(({event,result},index) =>
      '<option value="'+index+'">'+esc(fullDate(event.date)+' · '+event.title+' · '+result.hom)+'</option>');
    return '<label>'+seriesDistances[i]+' km<select name="ride'+i+'">'+optionTags.join('')+'</select></label>';
  });
  dlg.innerHTML = '<form autocomplete="off"><div class="rc12-head"><h2 id="sr-request-title">'+
    t('Zahtjev za medalju Super Randonneur','Super Randonneur medal request')+' · '+esc(s.period)+'</h2></div>'+
    '<p>'+t('Odaberi po jednu vožnju za svaku duljinu. Osobne i klupske podatke možeš dopuniti i u Wordu.',
    'Select one ride per distance. You can also complete your personal and club details in Word.')+'</p>'+
    '<details data-profile><summary>'+t('Osobni podaci za zahtjev','Personal details for the request')+'</summary>'+
    (saved?'<p class="rc12-muted">'+t('Preuzeti podaci za ','Details restored for ')+esc(s.name)+'. '+t('Sva polja možeš urediti.','You can edit every field.')+'</p>':'')+'<div class="rc12-grid">'+
      field('first',t('Ime','Given name'),first,'text',true)+field('last',t('Prezime','Surname'),last.join(' '),'text',true)+
      field('birth',t('Datum rođenja','Date of birth'),'','date')+field('address',t('Ulica i kućni broj','Street address'))+
      field('postal',t('Poštanski broj','Postal code'))+field('city',t('Mjesto','City or town'))+
      field('country',t('Država','Country'))+'</div>'+
      '<label class="rc12-check"><input type="checkbox" name="remember" '+(remembered?'checked':'')+'>'+t('Spremi osobne podatke na ovom uređaju.','Remember my personal details on this device.')+'</label></details>'+
    '<fieldset class="rc12-month"><legend>'+t('Podaci o klubu','Club details')+'</legend>'+
      '<button type="button" data-rc>'+t('Upiši Randonneurs Croatie','Use Randonneurs Croatie')+'</button>'+
      '<div class="rc12-grid">'+field('club',t('Puni naziv kluba','Full club name'))+
      field('department',t('Département kluba (ako je primjenjivo)','French club département (if applicable)'))+
      field('code',t('ACP broj kluba','ACP club code'))+'</div></fieldset>'+
    '<fieldset class="rc12-month"><legend>'+t('Homologacije','Homologations')+'</legend>'+
      '<div class="sr-rides">'+pickers.join('')+'</div></fieldset>'+
    '<p class="rc12-muted">'+t('Primatelj zahtjeva','Recipient')+' · <strong data-recipient>'+esc(recipient)+'</strong> '+
      (sharing?'<button type="button" class="rc12-copy" data-copy>'+t('Kopiraj adresu','Copy address')+'</button>':'')+'</p>'+
    '<p data-ready class="rc12-muted" id="sr-send-status"></p><p data-feedback role="status" aria-live="polite"></p>'+
    '<details data-options><summary>'+t('Druge mogućnosti slanja','Other sending options')+'</summary>'+
      '<button type="button" data-eml>'+t('Preuzmi poruku s privitkom','Download email with attachment')+'</button> '+
      '<a data-mailto>'+t('Otvori adresiranu poruku','Open addressed email')+'</a>'+
      '<p class="rc12-muted">'+t('Kod adresirane poruke ručno priloži preuzeti Word obrazac.','Attach the downloaded Word form to the addressed email.')+'</p></details>'+
    (canChooseFile?'<button type="button" data-save>'+t('Spremi kao…','Save as…')+'</button>':'')+
    '<div data-outside></div>'+
    '<div class="rc12-actions rc12-submit"><a data-download class="sr-download" download>'+t('Preuzmi obrazac','Download form')+'</a>'+
      '<button type="button" class="rc12-primary" data-send aria-describedby="sr-send-status">'+t('Pošalji RC-u','Send to RC')+'</button>'+
      '<button type="button" data-close>'+t('Zatvori','Close')+'</button></div></form>';
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form'), inputs = form.elements;
  const download = form.querySelector('[data-download]'), saveButton = form.querySelector('[data-save]');
  const status=form.querySelector('[data-feedback]'),send=form.querySelector('[data-send]'),options=form.querySelector('[data-options]');
  const ready=form.querySelector('[data-ready]'),mailto=form.querySelector('[data-mailto]');
  function applicantData(){return Object.fromEntries(keys.map(key=>[key,inputs.namedItem(key).value.trim()]));}
  function updateProfile(removeSaved=false){
    const a=applicantData(),values={...a,zip:a.postal};
    if(!inputs.remember.checked && !removeSaved){awardForms.stage(s.name,values);return;}
    if(!awardForms.remember(s.name,inputs.remember.checked?values:null))
      status.textContent=t('Spremanje na ovom uređaju nije dostupno.','Storage is unavailable on this device.');
  }
  function message(a){
    return {subject:'Super Randonneur '+s.period+' – zahtjev za medalju',
      body:'Poštovani,\r\n\r\nu privitku dostavljam zahtjev za medalju Super Randonneur za '+s.period+'. godinu.\r\n\r\nSrdačan pozdrav,\r\n'+a.first+' '+a.last};
  }
  inputs.birth.max = new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Zagreb'});
  let objectUrl='', file=null, filename='';
  function prepare() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=''; file=null;
    download.removeAttribute('href');
    download.setAttribute('aria-disabled','true');
    if (saveButton) saveButton.disabled=true;
    status.textContent='';
    const applicant=applicantData();
    const missing=Object.entries(labels).filter(([key])=>!applicant[key]).map(([,label])=>label);
    if(applicant.birth && !inputs.birth.validity.valid)missing.push(labels.birth);
    send.disabled=true;options.hidden=true;mailto.removeAttribute('href');
    ready.textContent=missing.length?t('Za slanje dopuni osobne podatke','To send, complete the personal details')+' ('+missing.join(', ')+').':
      (sharing?t('Odaberi svoju poštu i upiši prikazanu adresu primatelja. Word će biti u privitku.','Choose your email app and enter the recipient shown above. The Word form will be attached.'):
       t('Zahtjev je spreman. Otvori pripremljenu poruku s privitkom i potvrdi slanje u svojoj pošti.','The request is ready. Open the prepared email with its attachment and confirm sending in your email app.'));
    if (!applicant.first || !applicant.last || !inputs.birth.validity.valid) return;
    try {
      const selected=choices.map((options,i)=>options[Number(inputs.namedItem('ride'+i).value)]);
      file=window.makeSRDocument(applicant,selected);
      const rider=(applicant.first+' '+applicant.last).replace(/[^\p{L}\p{N}-]+/gu,'-');
      filename='Super-Randonneur-'+s.period+'-'+rider+'.docx';
      objectUrl=URL.createObjectURL(file);
      download.href=objectUrl; download.download=filename;
      download.removeAttribute('aria-disabled');
      if (saveButton) saveButton.disabled=false;
      if(!missing.length){
        send.disabled=false;options.hidden=false;
        const {subject,body}=message(applicant);
        mailto.href='mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
      }
    } catch {
      status.textContent=t('Izrada obrasca nije uspjela. Osvježi aplikaciju i ponovno otvori zahtjev.',
        'Could not create the form. Refresh the app and reopen the request.');
    }
  }
  form.querySelector('[data-rc]').onclick=()=>{
    inputs.club.value=awardForms.rcClub.club; inputs.code.value=awardForms.rcClub.code; inputs.department.value='—'; prepare();
    updateProfile();
  };
  form.addEventListener('input',e=>{
    prepare();
    if(e.target===inputs.remember || keys.includes(e.target.name))updateProfile(e.target===inputs.remember && !inputs.remember.checked);
  });
  const copy=form.querySelector('[data-copy]');
  if(copy)copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(recipient);status.textContent=t('Adresa primatelja je kopirana.','Recipient address copied.');}
    catch{const range=document.createRange();range.selectNodeContents(form.querySelector('[data-recipient]'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);status.textContent=t('Adresa je označena. Odaberi Kopiraj.','Address selected. Choose Copy.');}
  };
  async function sendForm(forceEmail=false){
    prepare();
    if(!file || send.disabled)return;
    try{
      const attachment=new File([file],filename,{type:file.type});
      const result=await awardForms.send({file:attachment,recipient,...message(applicantData()),emlName:'SR-Poruka-'+s.period+'.eml',forceEmail});
      status.textContent=awardForms.sendMessage(result,recipient);
    }catch{status.textContent=t('Priprema poruke nije uspjela. Preuzmi Word obrazac i priloži ga e-pošti.','Could not prepare the message. Download the Word form and attach it to an email.');}
  }
  send.onclick=()=>sendForm();
  form.querySelector('[data-eml]').onclick=()=>sendForm(true);
  form.addEventListener('change',e=>{if(e.target.tagName==='SELECT')prepare();});
  form.querySelector('[data-close]').onclick=()=>dlg.close();
  download.addEventListener('click',ev=>{
    if(!file){ev.preventDefault();form.reportValidity();return;}
    status.textContent=t('Preuzeti obrazac: ','Downloaded form: ')+filename;
  });
  form.addEventListener('submit',ev=>{ev.preventDefault();if(file)download.focus();});
  if(saveButton)saveButton.addEventListener('click',async()=>{
    if(!file)return;
    const selected=file;saveButton.disabled=true;
    try{
      const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'Word (.docx)',accept:{'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx']}}]});
      const stream=await handle.createWritable();await stream.write(selected);await stream.close();
      status.textContent=t('Datoteka je spremljena. ','File saved. ')+handle.name;
    }catch(error){
      status.textContent=error.name==='AbortError'?t('Spremanje je otkazano.','Saving was cancelled.'):t('Spremanje nije uspjelo. Upotrijebi poveznicu Preuzmi zahtjev (.docx).','Saving was unsuccessful. Use Download request (.docx).');
    }finally{saveButton.disabled=!file;}
  });
  if(window.self!==window.top){
    const outside=document.createElement('a');outside.href=location.href.split('#')[0]+'#'+new URLSearchParams({sr:s.period,rider:s.name});
    outside.target='_blank';outside.rel='noopener';outside.textContent=t('Otvori zahtjev u zasebnoj kartici','Open request in a separate tab');
    form.querySelector('[data-outside]').append(outside);
  }
  dlg.addEventListener('close',()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);dlg.remove();},{once:true});
  prepare();dlg.showModal();
}
let pendingSRRequest=null;
function openSRFromLink(){
  const params=new URLSearchParams(location.hash.slice(1)), year=params.get('sr'), name=params.get('rider');
  if(!/^\d{4}$/.test(year||'')||!name)return;
  tab='awards';awardsView='series';seriesState.kind='sr';seriesState.year=year;
  pendingSRRequest={year,name};render();
}
window.addEventListener('load',openSRFromLink,{once:true});
