(()=>{'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'), today=()=>iso(new Date()), dateOk=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d, fmt=d=>dateOk(d)?d.split('-').reverse().join('.')+'.':'', names={HR:'Hrvatska',SI:'Slovenija',RS:'Srbija',BA:'BiH',MK:'Sjeverna Makedonija',HU:'Mađarska',AT:'Austrija',XX:'Ostalo'}, months=m=>{let [y,n]=m.split('-').map(Number);return Array.from({length:12},(_,i)=>iso(new Date(y,n-1+i,1)).slice(0,7))}, monthLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('hr-HR',{month:'long',year:'numeric'}), key='brm2027.rc12.form.v1';
let selectedApplicant='', lastPersonalName='';
const contactFields=['first','last','birth','address','zip','city','club','code'];
let publicName='', publishedRows=[], rows={}, profile={}, start='', member=false, confirmAll=false, persist=false, dlg, adapter;
const blank=()=>({date:'',original:'',rc12Month:'',km:200,name:'',hom:'',kind:'brm',permanent:false});
const field=(name,id,value,type='text',attrs='')=>`<label>${name}<input id="${id}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const permanentList=[['Antivalentinovo – Požega',200],['Kondrić',200],['Senjski Uskoci',300],['Saborski Medo',400]];
const validKind=k=>['brm','lrm','perm'].includes(k);
const sourceMonth=r=>rc12RideMonth(r.date,r.kind,r.original,r.rc12Month);
const hrEvents=m=>(adapter.events()||[]).filter(e=>e.c==='HR'&&e.date.startsWith(m)&&['brm','lrm'].includes(e.type)&&!e.cancelled&&!['cancelled','canceled'].includes(e.status));
const formKey=()=>publicName ? key+'.public.'+publicName+'|'+start : key;
function fromEvent(e) {
  const kind=e.type||(e.k>=1200?'lrm':'brm');
  return {date:e.date,original:e.originalDate||'',rc12Month:e.rc12Month||'',km:kind==='lrm'?(e.lrmDistance||e.k):e.k,
    name:[names[e.c]||e.c,e.t,e.lrmName||e.name].filter(Boolean).join(' – '),hom:String(e.hom||'').trim(),kind,permanent:e.rcConfirmed===true};
}
function fromPublished(r) {
  return {date:r.date,original:r.originalDate||'',rc12Month:r.rc12Month||'',km:r.km,
    name:[names[r.country]||rcCountry(r.country),r.title].filter(Boolean).join(' – '),hom:String(r.hom||'').trim(),kind:r.kind,permanent:r.rcConfirmed===true};
}
function rideKey(r) { return [r.kind,r.km,r.hom.trim().toUpperCase()].join('|'); }
function reason(r,m) {
  if(!r || !validKind(r.kind) || !dateOk(r.date) || r.date>today() || !r.name.trim() || !r.hom.trim() || !Number.isFinite(+r.km) || +r.km<200)
    return 'Za ovaj mjesec nedostaje završetak s datumom, nazivom, duljinom i homologacijom.';
  if(sourceMonth(r)!==m) return rc12PreviousMonth(r.date)===m && r.kind!=='perm' ?
    'Ako je vožnja bila odgođena, potvrdi odgodu za ovaj mjesec.' : 'Upiši vožnju u redak za mjesec starta.';
  if(r.kind==='perm' && (hrEvents(m).length || !r.permanent)) return 'Za permanent provjeri prihvatljivost prema pravilima RC-a.';
  return '';
}
function monthChoices() {
  const choices=new Map(months(start).map(m=>[m,[]])),seen=new Set();
  const rides=publicName ? publishedRows : (adapter.completed?.()||[]).map(fromEvent);
  for(const r of rides) {
    if(!dateOk(r.date)||r.date>today()||!validKind(r.kind)||!r.hom||!(+r.km>=200)) continue;
    const m=sourceMonth(r), group=choices.get(m), id=rideKey(r);
    if(!group || seen.has(id) || (r.kind==='perm' && hrEvents(m).length)) continue;
    seen.add(id); group.push(r);
  }
  for(const [m,group] of choices) group.sort((a,b)=>
    Number(!!reason(a,m))-Number(!!reason(b,m))||a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'hr')||a.hom.localeCompare(b.hom));
  return choices;
}
function fill(choices) {
  for(const [m,options] of choices) {
    const saved=rows[m];
    if(saved?.name || saved?.date || saved?.hom) continue;
    const best=options.find(r=>!reason(r,m))||options[0];
    if(best) rows[m]={...best};
  }
}
function loadDraft() {
  try {
    const z=JSON.parse(localStorage.getItem(formKey())||'null');
    if(!z?.rows || (publicName && z.start!==start)) return;
    if(!publicName && /^\d{4}-(0[1-9]|1[0-2])$/.test(z.start||'') && z.start>='2024-01') start=z.start;
    rows={...rows,...z.rows}; member=!!z.member; if(!publicName)persist=!!z.persist;
    if(!publicName && persist && z.profile){
      profile={...profile,...z.profile};
      selectedApplicant=z.applicantName || awardForms.fullName(profile);
    }
    if(publicName && z.persist && z.profile?.submitted) profile.submitted=z.profile.submitted;
  } catch {}
}
function store() {
  try {
    localStorage.setItem(formKey(),JSON.stringify({rows,start,member,persist,applicantName:!publicName && persist?selectedApplicant:'',profile:persist?(publicName || selectedApplicant?{submitted:profile.submitted}:profile):{}}));return true;
  } catch {return false;}
}
function readForm() {
  if(!dlg?.open)return;
  for(const k of [...contactFields,'submitted']) profile[k]=$('rc12_'+k).value.trim();
  member=$('rc12_member').checked; confirmAll=$('rc12_confirm').checked; persist=$('rc12_persist').checked;
  for(const m of months(start)) {
    const r=rows[m]||blank(), oldDate=r.date, oldKind=r.kind;
    for(const k of ['date','km','name','hom','kind']) r[k]=$('rc12_'+m+'_'+k).value.trim();
    const delay=$('rc12_'+m+'_delay');
    if(r.date!==oldDate || r.kind!==oldKind) {r.original='';r.rc12Month='';delay.checked=false;}
    const eligible=['brm','lrm'].includes(r.kind) && dateOk(r.date) && r.date.slice(0,7)!==m;
    const legacy=eligible && r.original && rc12RideMonth(r.date,r.kind,r.original)===m;
    delay.closest('label').hidden=!(eligible && (legacy||rc12PreviousMonth(r.date)===m));
    if(delay.checked && !delay.closest('label').hidden){
      r.rc12Month=m;
      if(r.original && r.original.slice(0,7)!==m) r.original='';
    } else {
      r.rc12Month='';
      if(r.original && (!dateOk(r.original)||r.original.slice(0,7)!==r.date.slice(0,7)||r.original>r.date||r.kind==='perm')) r.original='';
    }
    const perm=$('rc12_'+m+'_permanent');
    perm.closest('label').hidden=r.kind!=='perm'; r.permanent=r.kind==='perm' && perm.checked;
    rows[m]=r;
  }
}
function monthIssues() {
  const issues=new Map(),seen=new Set();
  for(const m of months(start)) {
    const r=rows[m],id=rideKey(r);
    let msg=reason(r,m);
    if(!msg && seen.has(id)) msg='Isti homologirani rezultat već je odabran.';
    if(!msg) seen.add(id);
    issues.set(m,msg);
  }
  return issues;
}
const rc12Email='info@randonneurscroatie.hr';
const applicantFields={first:'ime',last:'prezime',birth:'datum rođenja',address:'adresa',city:'grad',zip:'poštanski broj',submitted:'datum podnošenja'};
function missingForSend(count) {
  const needs=[];
  if(count!==12) needs.push('popuni svih 12 mjeseci ('+count+'/12)');
  if(!member) needs.push('potvrdi članstvo u RC-u');
  const missing=Object.entries(applicantFields).filter(([id])=>!profile[id]).map(([,label])=>label);
  if(missing.length) needs.push('dopuni osobne podatke ('+missing.join(', ')+')');
  if(profile.birth && (!dateOk(profile.birth)||profile.birth>today())) needs.push('provjeri datum rođenja');
  if(profile.submitted && (!dateOk(profile.submitted)||profile.submitted>today()||
      months(start).some(m=>!reason(rows[m],m)&&rows[m].date>profile.submitted))) needs.push('provjeri datum podnošenja');
  if(!confirmAll) needs.push('potvrdi odabrane vožnje');
  return needs;
}
function check() {
  readForm();
  const issues=monthIssues();
  let count=0;
  for(const [m,msg] of issues){
    if(!msg)count++;
    const out=$('rc12_msg_'+m);out.textContent=msg;out.hidden=!msg;
  }
  $('rc12_progress').textContent=count+' / 12 popunjenih mjeseci';
  const needs=missingForSend(count);
  $('rc12_send').disabled=needs.length>0;
  const readyHelp=$('rc12_send').dataset.readyHelp;
  $('rc12_send_status').textContent=needs.length?'Za slanje još treba: '+needs.join(' · ')+'.':readyHelp;
  $('rc12_mail_options').hidden=needs.length>0;
  return count;
}
function summary(r) { return [fmt(r.date),r.name,r.km+' km',r.hom?'br. '+r.hom:''].filter(Boolean).join(' · '); }
function monthCard(m,index,opts) {
  const r=rows[m]||blank(), prefix='rc12_'+m+'_';
  const selected=opts.findIndex(v=>rideKey(v)===rideKey(r) && v.date===r.date && v.name===r.name);
  const option=(v,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(summary(v))}</option>`;
  const hasRow=!!(r.date||r.name||r.hom);
  const picker=opts.length>1 || (opts.length && selected<0) ?
    `<label>Odaberi vožnju (${opts.length})<select id="rc12_pick_${m}">${selected<0?'<option value="">Uređeno · '+esc(summary(r))+'</option>':''}${opts.map(option).join('')}</select></label>` :
    `<p class="rc12-selection" id="rc12_selection_${m}">${hasRow?esc(summary(r)):''}</p>`;
  return `<fieldset class="rc12-month"><legend>${index+1}. ${esc(monthLabel(m))}</legend>${picker}
    <details id="rc12_edit_${m}"><summary>${hasRow?'Uredi podatke':'Dopuni vožnju'}</summary>
    <div class="rc12-grid">${field('Datum starta',prefix+'date',r.date,'date')}
    <label>Vrsta<select id="${prefix}kind">${[['brm','BRM'],['lrm','LRM'],['perm','Permanent']].map(([k,v])=>`<option value="${k}" ${r.kind===k?'selected':''}>${v}</option>`).join('')}</select></label>
    ${field('Udaljenost (km)',prefix+'km',r.km,'number','min="200" max="20000" step="1"')}
    ${field('Država, mjesto i naziv',prefix+'name',r.name,'text','maxlength="150"')}${field('Homologacijski broj',prefix+'hom',r.hom,'text','maxlength="60"')}</div>
    <label id="${prefix}calendarLabel">Preuzmi podatke iz kalendara<select id="${prefix}calendar"><option value="">Odaberi brevet…</option></select></label>
    <label id="${prefix}permLabel" hidden>Odaberi permanent<select id="${prefix}perm"><option value="">Ručni unos…</option>${permanentList.map(([n,k],i)=>`<option value="${i}">${esc(n)} · ${k} km</option>`).join('')}</select></label>
    <label class="rc12-check" hidden><input type="checkbox" id="${prefix}delay" ${r.date && sourceMonth(r)===m && r.date.slice(0,7)!==m?'checked':''}> Odgođeni brevet – računaj za ${esc(monthLabel(m))}.</label>
    <label class="rc12-check" hidden><input type="checkbox" id="${prefix}permanent" ${r.permanent?'checked':''}> RC je potvrdio prihvatljivost ovog permanenta.</label>
    </details><p id="rc12_msg_${m}" class="rc12-muted" role="status"></p></fieldset>`;
}
function applyApplicant(name){
  const found=awardForms.get(name);
  if(!found)return false;
  selectedApplicant=name;
  for(const k of contactFields)profile[k]=found[k];
  persist=!!awardForms.load(name);
  return true;
}
function applicantPicker(){
  if(publicName){
    return awardForms.get(publicName)?'<p class="rc12-muted">Preuzeti podaci za '+esc(publicName)+'. Sva polja možeš urediti.</p>':'';
  }
  const options=awardForms.list();
  if(!options.length)return '';
  return '<label class="rc12-applicant-picker">Podaci vozača<select id="rc12_applicant"><option value="">Novi unos…</option>'+
    options.map(({name,label})=>'<option value="'+esc(name)+'" '+(name.localeCompare(selectedApplicant,'hr',{sensitivity:'accent'})===0?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
}
function render() {
  const choices=monthChoices();fill(choices);
  const mm=months(start), sharing=awardForms.canShare();
  dlg.innerHTML=`<div class="rc12-head"><h2>RC12 – zahtjev za priznanje${publicName?' · '+esc(publicName):''}</h2></div>
    <p class="rc12-muted">Za svaki mjesec odabire se jedan brevet. Ako ih ima više, predložen je prvi po datumu.</p>
    <div class="rc12-actions rc12-period">${field('Početni mjesec serije','rc12_start',start,'month','min="2024-01" max="2099-12"')}<button type="button" id="rc12_save">Spremi nacrt</button></div>
    <details id="rc12_profile"><summary>Osobni podaci za zahtjev</summary>${applicantPicker()}<div class="rc12-grid">${field('Ime','rc12_first',profile.first,'text','maxlength="60"')}${field('Prezime','rc12_last',profile.last,'text','maxlength="60"')}${field('Datum rođenja','rc12_birth',profile.birth,'date')}${field('Adresa','rc12_address',profile.address,'text','maxlength="100"')}${field('Grad','rc12_city',profile.city,'text','maxlength="60"')}${field('Poštanski broj','rc12_zip',profile.zip,'text','maxlength="12"')}${field('Datum podnošenja','rc12_submitted',profile.submitted||today(),'date')}</div>
    <fieldset class="rc12-month"><legend>Podaci o klubu</legend>
      <button type="button" id="rc12_use_club">Upiši Randonneurs Croatie</button>
      <div class="rc12-grid">${field('Puni naziv kluba','rc12_club',profile.club)}${field('ACP broj kluba','rc12_code',profile.code)}</div>
    </fieldset>
    <label class="rc12-check"><input id="rc12_persist" type="checkbox" ${persist?'checked':''}> Spremi osobne podatke na ovom uređaju.</label></details>
    <p class="rc12-progress" id="rc12_progress" role="status"></p>${mm.map((m,i)=>monthCard(m,i,choices.get(m))).join('')}
    <label class="rc12-check"><input id="rc12_member" type="checkbox" ${member?'checked':''}> Član sam Randonneurs Croatie.</label>
    <label class="rc12-check"><input type="checkbox" id="rc12_confirm" ${confirmAll?'checked':''}> Potvrđujem odabrane vožnje i homologacije.</label>

    <p class="rc12-muted">Word obrazac možeš preuzeti i djelomično popunjen. Primatelj zahtjeva je <strong id="rc12_address_to">${rc12Email}</strong>. ${sharing?'<button type="button" class="rc12-copy" id="rc12_copy">Kopiraj adresu</button>':''}</p>
    <p id="rc12_send_status" class="rc12-muted" role="status"></p><p id="rc12_feedback" role="status"></p>
    <details id="rc12_mail_options" hidden><summary>Druge mogućnosti slanja</summary>
    <p>Za poštu koja podržava datoteke .eml preuzmi pripremljenu poruku s adresom i priloženim obrascem.</p>
    <button id="rc12_eml" type="button">Preuzmi poruku s privitkom</button>
    <p>Ako želiš upotrijebiti svoju aplikaciju za poštu, preuzmi obrazac i priloži ga poruci.</p>
    <a id="rc12_mailto" href="mailto:${rc12Email}">Otvori adresiranu poruku</a></details>
    <details class="rc12-rules"><summary>Pravila priznanja RC12</summary><p>RC dodjeljuje priznanje svojim randonerima. Cijena medalje je 10 €.</p><a target="_blank" rel="noopener" href="https://randonneurscroatie.hr/titule/">Službena pravila</a> · <a target="_blank" rel="noopener" href="https://randonneurscroatie.hr/permanent-breveti/">Službeni popis permanenata</a></details>
    <div class="rc12-actions rc12-submit"><button type="button" id="rc12_docx">Preuzmi obrazac</button><button type="button" id="rc12_send" data-ready-help="${sharing?'Zahtjev je spreman. Kopiraj adresu, odaberi aplikaciju za e-poštu i zalijepi adresu u polje primatelja. Word će biti u privitku.':'Zahtjev je spreman. Preuzet ćeš adresiranu poruku s privitkom. Otvori je u svojoj e-pošti i potvrdi slanje.'}" class="rc12-primary" aria-describedby="rc12_send_status">Pošalji RC-u</button><button type="button" id="rc12_close">Zatvori</button></div>`;
  for(const m of mm) {
    const pick=$('rc12_pick_'+m), prefix='rc12_'+m+'_', options=choices.get(m);
    function replaceRow(r,keepOpen=false){
      readForm();rows[m]={...r};const y=dlg.scrollTop;render();$('rc12_edit_'+m).open=keepOpen;
      const focus=keepOpen?$(prefix+'hom'):$('rc12_pick_'+m);focus?.focus({preventScroll:true});dlg.scrollTop=y;
    }
    if(pick) pick.onchange=()=>{if(pick.value!=='')replaceRow(options[Number(pick.value)]);};
    const calendar=(adapter.events()||[]).filter(e=>['brm','lrm'].includes(e.type) && !e.cancelled && !['cancelled','canceled'].includes(e.status) && sourceMonth(fromEvent(e))===m);
    const select=$(prefix+'calendar');
    for(const [i,e] of calendar.entries())select.add(new Option(fmt(e.date)+' · '+fromEvent(e).name+' · '+e.k+' km',String(i)));
    $(prefix+'calendarLabel').hidden=!calendar.length;
    select.onchange=()=>{if(select.value!=='')replaceRow(fromEvent(calendar[Number(select.value)]),true);};
    $(prefix+'permLabel').hidden=(rows[m]?.kind!=='perm');
    $(prefix+'kind').onchange=()=>{$(prefix+'permLabel').hidden=$(prefix+'kind').value!=='perm';check();};
    $(prefix+'perm').onchange=ev=>{if(ev.target.value!==''){const [n,k]=permanentList[Number(ev.target.value)];replaceRow({...blank(),kind:'perm',name:'Hrvatska – '+n,km:k},true);}};
    const edit=$('rc12_edit_'+m);
    edit.ontoggle=()=>{
      if(edit.open||!dlg.open||!dlg.contains(edit))return;
      check();const r=rows[m];
      const ix=options.findIndex(v=>rideKey(v)===rideKey(r)&&v.date===r.date&&v.name===r.name);
      if(pick){
        if(ix<0){
          let manual=pick.querySelector('option[value=""]');
          if(!manual){manual=new Option('','');pick.insertBefore(manual,pick.firstChild);}
          manual.textContent='Uređeno · '+summary(r);
        }
        pick.value=ix<0?'':String(ix);
      }else if($('rc12_selection_'+m))$('rc12_selection_'+m).textContent=r.date||r.name||r.hom?summary(r):'';
    };
  }
  $('rc12_start').onchange=ev=>{
    const next=ev.target.value;
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(next)||next<'2024-01'||next>'2099-12'){ev.target.value=start;return;}
    readForm(); start=next; confirmAll=false;if(publicName)loadDraft();render();
  };
  function updateProfile(uncheck=false){
    readForm();
    const name=publicName || selectedApplicant || awardForms.fullName(profile);
    if(!name){if(!publicName && persist)store();return;}
    selectedApplicant=name;
    if(!publicName)lastPersonalName=name;
    if(!persist && !uncheck){awardForms.stage(name,profile);return;}
    if(!awardForms.remember(name,persist?profile:null))$('rc12_feedback').textContent='Spremanje na ovom uređaju nije dostupno.';
    if(!publicName){if(uncheck)lastPersonalName='';store();}
  }
  function setRCClub(){
    $('rc12_club').value=awardForms.rcClub.club;
    $('rc12_code').value=awardForms.rcClub.code;
    updateProfile();
    check();
  }
  $('rc12_use_club').onclick=setRCClub;
  $('rc12_member').oninput=e=>{
    if(!e.target.checked)return;
    const club=$('rc12_club'),code=$('rc12_code');
    const matchesClub=!club.value.trim() || club.value.trim().localeCompare(awardForms.rcClub.club,'hr',{sensitivity:'base'})===0;
    const matchesCode=!code.value.trim() || code.value.trim()===awardForms.rcClub.code;
    if(matchesClub && matchesCode && (!club.value.trim() || !code.value.trim()))setRCClub();
  };
  const picker=$('rc12_applicant');
  if(picker)picker.onchange=()=>{
    readForm();
    if(!picker.value){selectedApplicant='';persist=false;for(const k of contactFields)profile[k]='';}
    else if(!applyApplicant(picker.value))return;
    lastPersonalName=selectedApplicant;
    for(const k of contactFields)$('rc12_'+k).value=profile[k]||'';
    $('rc12_persist').checked=persist;
    store();check();
  };
  $('rc12_close').onclick=()=>dlg.close();
  $('rc12_save').onclick=()=>{readForm();$('rc12_feedback').textContent=store()?'Nacrt spremljen na ovom uređaju.':'Spremanje nije dostupno.';};
  $('rc12_profile').oninput=e=>{
    const id=e.target.id;
    if(id==='rc12_applicant' || id==='rc12_submitted')return;
    if(!publicName && !selectedApplicant && ['rc12_first','rc12_last'].includes(id))return;
    updateProfile(id==='rc12_persist' && !e.target.checked);
  };
  $('rc12_profile').onchange=e=>{
    if(!publicName && !selectedApplicant && ['rc12_first','rc12_last'].includes(e.target.id)){
      readForm();
      const name=awardForms.fullName(profile);
      if(name){
        const previous=awardForms.get(name);
        if(previous){
          for(const k of contactFields)if(!profile[k] && previous[k])$('rc12_'+k).value=previous[k];
          if(awardForms.load(name))$('rc12_persist').checked=true;
        }
        updateProfile();
      }
    }
  };
  const copy=$('rc12_copy');
  if(copy)copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(rc12Email);$('rc12_feedback').textContent='Adresa primatelja je kopirana.';}
    catch{const range=document.createRange();range.selectNodeContents($('rc12_address_to'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);$('rc12_feedback').textContent='Adresa je označena. Odaberi Kopiraj.';}
  };
  $('rc12_docx').onclick=()=>handleDocument('download');
  $('rc12_send').onclick=()=>handleDocument('send');
  $('rc12_eml').onclick=()=>handleDocument('email');
  $('rc12_mailto').onclick=e=>{
    if(missingForSend(check()).length){e.preventDefault();return;}
    const {subject,body}=mailContent();
    e.currentTarget.href='mailto:'+rc12Email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  };
  dlg.oninput=e=>{if(!$('rc12_profile').contains(e.target))$('rc12_feedback').textContent='';check();};check();
}
function show(name,firstMonth,results) {
  if(dlg.open)return;
  publicName=name;publishedRows=results;rows={};start=firstMonth;
  const [first,...last]=name.split(/\s+/);profile={first,last:last.join(' '),submitted:today()};
  member=false;confirmAll=false;persist=false;
  selectedApplicant='';loadDraft();
  const candidates=publicName?[publicName]:[lastPersonalName,selectedApplicant];
  const restored=candidates.find(name=>name && applyApplicant(name));
  // Older RC12 drafts recorded only the membership checkbox.
  if(member && profile.club==null && profile.code==null)Object.assign(profile,awardForms.rcClub);
  if(restored && persist)awardForms.remember(restored,profile);
  dlg.showModal();render();void template().catch(()=>{});
}
function open() { show('',adapter.start?.()||today().slice(0,7),[]); }
function publishedRequest(name,month,seed=[]) {
  const rider=personalDirectory().riders.get(hrRiderName(name).toLocaleLowerCase('hr'));
  show(name,month,[...(rider?.rides||[]).map(fromPublished),...seed]);
}
window.openPublicRC12=function(series){
  const seed=series.rides.filter(Boolean).map(({event:e,result:r})=>
    ({date:e.date,original:e.originalDate||'',rc12Month:e.rc12Month||'',km:r.km,name:(e.countryLabel||'Hrvatska')+' – '+e.title,hom:String(r.hom),kind:e.kind,permanent:false}));
  publishedRequest(series.name,series.slots[0],seed);
};
let templatePromise;function template(){if(window.RC12_TEMPLATE)return Promise.resolve(window.RC12_TEMPLATE);return templatePromise||=(new Promise((ok,no)=>{let s=document.createElement('script');s.src='rc12-template.js';s.onload=()=>ok(window.RC12_TEMPLATE);s.onerror=()=>{templatePromise=null;no(Error('Predložak nije učitan.'))};document.head.append(s)}))}
const encoder=new TextEncoder(),decoder=new TextDecoder(), bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
function crc32(b){let c=~0;for(let x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function zip(entries){let local=[],central=[],off=0,cdSize=0;for(let [name,data] of entries){let n=encoder.encode(name),crc=crc32(data),h=new Uint8Array(30),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);let c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,off,true);local.push(h,n,data);central.push(c,n);off+=h.length+n.length+data.length;cdSize+=c.length+n.length}let end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,cdSize,true);e.setUint32(16,off,true);return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function makeDocument(z,ready){let vals={...profile,birth:fmt(profile.birth),submitted:fmt(profile.submitted),
  title:ready?'Zahtjev':'Zahtjev – nacrt',clubcode:profile.code};
const issues=monthIssues();
months(start).forEach((m,i)=>{
  if(issues.get(m))return;
  const r=rows[m];
  vals[i+'_date']=fmt(r.date);vals[i+'_km']=r.km+' km';
  vals[i+'_name']=r.name+(r.original&&r.original!==r.date?' (prvotno '+fmt(r.original)+')':sourceMonth(r)!==r.date.slice(0,7)?' (RC12: '+monthLabel(m)+')':'');
  vals[i+'_hom']=r.hom;
});let xml=decoder.decode(bytes(z['word/document.xml']));xml=xml.replace(/RC12TOKEN_(\w+)_END/g,(_,k)=>esc(String(vals[k]??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')));return zip(Object.entries(z).map(([n,b])=>[n,n==='word/document.xml'?encoder.encode(xml):bytes(b)]));}
function mailContent() {
  const name=[profile.first,profile.last].filter(Boolean).join(' ');
  return {
    subject:'RC12 – zahtjev za priznanje',
    body:'Poštovani,\r\n\r\nu privitku dostavljam zahtjev za priznanje RC12 za razdoblje od '+monthLabel(start)+' do '+monthLabel(months(start).at(-1))+'.\r\n\r\nSrdačan pozdrav,\r\n'+name
  };
}
async function handleDocument(action) {
  const ready=missingForSend(check()).length===0;
  if(action!=='download' && !ready)return;
  const msg=$('rc12_feedback');
  try {
    const z=window.RC12_TEMPLATE || await template();
    const doc=makeDocument(z,ready), filename='RC12-'+(ready?'Zahtjev-':'Nacrt-')+start+'.docx';
    store();
    if(action==='download'){
      awardForms.download(doc,filename);
      msg.textContent=ready?'Word obrazac je preuzet na uređaj.':'Preuzet je nacrt. Prazna polja možeš dopuniti u Wordu.';
      return;
    }
    const file=new File([doc],filename,{type:doc.type});
    const {subject,body}=mailContent();
    const result=await awardForms.send({file,recipient:rc12Email,subject,body,emlName:'RC12-Poruka-'+start+'.eml',forceEmail:action==='email'});
    msg.textContent=awardForms.sendMessage(result,rc12Email);
  }catch(e){msg.textContent='Priprema datoteke nije uspjela. Pokušaj ponovo.';}
}

window.makeSRDocument = function (applicant, rides) {
  function frenchDate(iso) {
    return iso ? iso.split('-').reverse().join('/') : '';
  }
  const fields = {...applicant, birth: frenchDate(applicant.birth)};
  for (const {event, result} of rides) {
    const distance = result.km;
    fields['date' + distance] = frenchDate(event.date);
    fields['title' + distance] = event.title;
    fields['hom' + distance] = result.hom;
  }
  const empty = {birth:'…. / …. / ……..', address:'………………………………', postal:'…………',
    city:'……………………', country:'………………', club:'…………………………', department:'……', code:'…………'};
  const xml = decoder.decode(bytes(SR_TEMPLATE['word/document.xml'])).replace(/SRTOKEN_(\w+)_END/g, (_, key) => {
    const value = String(fields[key] || empty[key] || '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '');
    return esc(value.toLocaleUpperCase('hr'));
  });
  return zip(Object.entries(SR_TEMPLATE).map(([name, value]) => [
    name, name === 'word/document.xml' ? encoder.encode(xml) : bytes(value)
  ]));
};
window.initRC12=function(a){adapter=a;dlg=document.createElement('dialog');dlg.id='rc12_dialog';dlg.className='rc12-dialog';document.body.append(dlg);document.addEventListener('click',e=>{const b=e.target.closest('[data-rc12-open],[data-rc12-published]');if(!b)return;e.preventDefault();
if(b.hasAttribute('data-rc12-published'))publishedRequest(b.dataset.rc12Published,adapter.start());
else open();
});};
})();
