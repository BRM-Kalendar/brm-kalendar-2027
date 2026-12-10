// Prepare the ACP medal applications from the same assessment the rider sees in My progress.
const longMedal = (() => {
  const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const templates = new Map();
  const certificate = ride => [ride.acpHom, ride.hom].map(value => String(value || '').trim())
    .find(value => value && !/^[-–—]+$/.test(value) && value !== ride.pbpPlate) || '';
  const formDate = date => date ? date.split('-').reverse().join('/') : '';

  function mergeRegistered(local, registered) {
    const groups = new Map();
    const key = r => JSON.stringify([r.date, Number(r.km), r.country]);
    for (const ride of local.filter(r=>longAwardKind(r)==='brm')) {
      const k = key(ride);
      if (!groups.has(k)) groups.set(k, {local:[], registered:[]});
      groups.get(k).local.push(ride);
    }
    const used = new Set(), uncertain = new Set(), joined = [];
    for (const entry of new Map(registered.map(row=>[row.ride,row])).values()) {
      const k = key(entry);
      if (!groups.has(k)) groups.set(k,{local:[], registered:[]});
      groups.get(k).registered.push(entry);
    }
    for (const group of groups.values()) {
      // Match source slugs and full event names first. A town-only match is safe
      // when just one compatible finish remains on both sides.
      const matched = new Map();
      for (const method of ['slug','title','single']) {
        for (const remote of group.registered.filter(r=>!matched.has(r))) {
          function compatible(place, row) {
            if (place.organizerCountry && place.organizerCountry!==row.organizerCountry) return false;
            const slug = srSlovenianSlug(place.resultSource);
            if (slug && row.sourceSlug && slug!==row.sourceSlug) return false;
            if (method==='slug') return slug && slug===row.sourceSlug;
            if (method==='title') return norm(place.title)===norm(row.title);
            return true;
          }
          const places = group.local.filter(place=>!used.has(place) && compatible(place,remote));
          if (places.length!==1) continue;
          const alternatives = group.registered.filter(r=>!matched.has(r) && compatible(places[0],r));
          if (alternatives.length!==1) continue;
          matched.set(remote,places[0]);
          used.add(places[0]);
        }
      }
      // Two lists can label the same simultaneous starts differently. Do not
      // count an unmatched archive row twice until the event can be identified.
      const unmatched=group.registered.filter(row=>!matched.has(row));
      for(const localRide of group.local.filter(r=>!used.has(r))){
        const slug=srSlovenianSlug(localRide.resultSource);
        if(unmatched.some(r=>(!localRide.organizerCountry || localRide.organizerCountry===r.organizerCountry) &&
          (!slug || !r.sourceSlug || slug===r.sourceSlug)))uncertain.add(localRide);
      }
      for (const row of group.registered) {
        const original = matched.get(row);
        joined.push({...original,...row,kind:'brm',publishedFinishProof:!row.numberReview,
          hom:row.numberReview?'':original?.hom,acpHom:row.numberReview?'':original?.acpHom});
      }
    }
    return [...local.filter(r=>!used.has(r) && !uncertain.has(r)),...joined];
  }

  async function applicant(name, target, start) {
    if (!hrStats.feed) await hrLoad();
    const person = publishedPersonalRider(name);
    const local = (person?.rides || []).filter(r=>!!longAwardKind(r)).map(r=>({...r,
      publishedFinishProof:homologationConfirmed(r) || longAwardEvidence(r)}));
    const rider = {name:person?.name || hrRiderName(name),rides:local};
    const end = longAwardAssessment(local,target,start,target===5000?4:6).end;
    const query = {rider:rider.name,confirmed:true,award:target,from:start,to:end<today?end:today};
    if (query.to<start) return rider;
    try {
      const data = await srRegisterRequest('razdoblje',query);
      if (!Array.isArray(data.rides) || !data.rides.every(r=>r.date>=start && r.date<=query.to &&
          [200,300,400,600,1000].includes(r.km) && r.country && r.organizerCountry && typeof r.title==='string' &&
          typeof r.numberReview==='boolean' && /^[a-f0-9]{24}$/.test(r.ride))) throw Error('Invalid medal register');
      rider.rides = mergeRegistered(local,data.rides);
      rider.loadNumber = async ride => {
        const result = await srRegisterRequest('broj-priznanja',{...query,ride:ride.ride});
        if (typeof result.number!=='string' || !/^\d+$/.test(result.number)) throw Error('No certificate');
        return result.number;
      };
    } catch { rider.unavailable=true; }
    return rider;
  }

  function requiredSlots(target) {
    const slots = [];
    for (const km of [200,300,400,600,1000]) {
      for (let i=0;i<(target===5000?1:2);i++)
        slots.push({label:'BRM '+km+' km',matches:row=>row.kind==='brm' && row.km===km});
    }
    slots.push({label:'Paris–Brest–Paris',matches:row=>row.kind==='pbp'});
    if (target===10000) slots.push({label:'LRM 1200+ km',matches:row=>row.kind==='lrm'});
    slots.push({label:'Flèche',matches:row=>row.kind==='fleche'});
    if (target===10000) slots.push({label:'BRM 600 km / 8000 m+',matches:row=>row.kind==='brm' && row.km===600 && Number(row.ride.elev)>=8000});
    return slots;
  }

  function selectRides(assessment, target, slots, choices, preferredBalance=[]) {
    const verified = row=>!!(certificate(row.ride) || (row.ride.ride && !row.ride.numberReview));
    const pool = [...assessment.included].sort((a,b) =>
      Number(!!b.km)-Number(!!a.km) || Number(verified(b))-Number(verified(a)) ||
      (b.km||0)-(a.km||0) || a.ride.date.localeCompare(b.ride.date));
    const required = Array(slots.length).fill(null);
    const take = test => {
      const index = pool.findIndex(test);
      return index<0 ? null : pool.splice(index,1)[0];
    };
    for (const [i,selected] of choices)
      required[i] = take(row=>row.ride===selected && slots[i].matches(row));
    // Reserve the additional climbing brevet before filling ordinary 600 km slots.
    const order=slots.map((_,i)=>i);
    if(target===10000) order.unshift(order.pop());
    for (const i of order) if (!required[i]) required[i]=take(slots[i].matches);
    const balance=[];
    for (const ride of preferredBalance){
      const chosen=take(row=>row.ride===ride && row.km>0);
      if(chosen)balance.push(chosen);
    }
    let km=[...required,...balance].reduce((sum,row)=>sum+(row?.km||0),0);
    for (const row of pool) {
      if(km>=target) break;
      if(row.km){balance.push(row);km+=row.km;}
    }
    return {required,balance,km:Math.round(km*100)/100};
  }

  async function loadTemplate(target) {
    if (!templates.has(target)) {
      const response = await fetch('obrasci/R'+target+'.json');
      if (!response.ok) throw Error('ACP template');
      templates.set(target, await response.json());
    }
    return templates.get(target);
  }

  function writeDocument(template, target, applicant, selection, numbers) {
    const doc = new DOMParser().parseFromString(template.xml,'application/xml');
    const tables = [...doc.getElementsByTagNameNS(word,'tbl')];
    const children = (element,tag) => [...element.children].filter(node => node.localName===tag);
    const rows = table => children(table,'tr');
    function writeCell(cell, value) {
      const paragraph = children(cell,'p')[0];
      let text = paragraph.getElementsByTagNameNS(word,'t')[0];
      if (!text) {
        const run = doc.createElementNS(word,'w:r');
        text = doc.createElementNS(word,'w:t');
        run.append(text);
        paragraph.append(run);
      }
      text.textContent = value ?? '';
      for (const extra of [...cell.getElementsByTagNameNS(word,'t')].slice(1)) extra.remove();
    }
    function fill(row, entry, category) {
      const cells = children(row,'tc');
      if (category) writeCell(cells[0], category);
      if (!entry) return;
      if (entry.km) writeCell(cells[1],String(entry.km));
      writeCell(cells[2],formDate(entry.ride.date));
      writeCell(cells[3],entry.ride.title);
      writeCell(cells[4],numbers.get(entry.ride));
    }
    const main = rows(tables[0]);
    selection.required.forEach((entry,index) => {
      const mountain = target===10000 && index===selection.required.length-1;
      fill(main[index+1],entry,mountain ? 'BRM 600 km / 8,000 m+' : '');
    });
    const extraTable = tables.at(-1), remaining = rows(extraTable);
    const offset = target===5000 ? 1 : 16;
    const slots = {
      brm:remaining.slice(offset,offset+5), lrm:[remaining[offset+5]],
      velocio:[remaining[target===5000?8:22]], arrow:[remaining[target===5000?10:23]],
      sr:target===10000 ? [remaining[26]] : []
    };
    const labels = {brm:'BRM', lrm:'1200 km +', pbp:'Paris-Brest-Paris', velocio:'Flèche Vélocio',
      arrow:'National Arrow', sr:'Super Randonnée'};
    for (const entry of selection.balance) {
      const kind = entry.kind==='fleche' ? ((entry.ride.organizerCountry || entry.ride.country)==='FR' ? 'velocio' : 'arrow') : entry.kind;
      let row = slots[kind]?.shift();
      if (row) fill(row,entry);
      else {
        row = remaining.at(-1).cloneNode(true);
        extraTable.append(row);
        fill(row,entry,labels[kind] || kind.toUpperCase());
      }
    }
    const dates = [...selection.required,...selection.balance].filter(Boolean).map(row=>row.ride.date).sort();
    const blockLetters = Object.fromEntries(Object.entries(applicant).map(([key,value])=>[key,value.toLocaleUpperCase('hr')]));
    const fields = {...blockLetters, birth:formDate(applicant.birth), from:formDate(dates[0]), to:formDate(dates.at(-1)), km:String(selection.km)};
    for (const node of doc.getElementsByTagNameNS(word,'t')) {
      if (node.textContent.includes('{{'))
        node.textContent = node.textContent.replace(/\{\{(\w+)\}\}/g,(_,key) => fields[key] || '________');
    }
    const parts = Object.entries(template.parts).map(([name,value]) => [name,Uint8Array.from(atob(value),c=>c.charCodeAt(0))]);
    parts.push(['word/document.xml',new TextEncoder().encode(new XMLSerializer().serializeToString(doc))]);
    return awardForms.zip(parts);
  }

  const draftKey=(name,target)=>'brm.awardDraft.v1.'+target+'.'+encodeURIComponent(name);
  function savedDraft(name,target){
    try{
      const data=JSON.parse(localStorage.getItem(draftKey(name,target)));
      return data?.name===name && data.target===target && /^\d{4}-\d{2}-\d{2}$/.test(data.start) &&
        Array.isArray(data.required) && Array.isArray(data.extra) && Array.isArray(data.manual) ? data : null;
    }catch{return null;}
  }
  function rideKey(r){
    return r.ride || JSON.stringify([r.date,r.country||'',r.kind,r.km,r.finishRef||'',r.title,r.time||'']);
  }
  function open(target, start, initialRoute, applicantRider, draft) {
    const published = !initialRoute && seasonUsingPublic();
    const rider = applicantRider?.name || (published ? hrRiderName(state.prefs.statisticsRider) : '');
    const rides=(initialRoute || applicantRider) ? [...(applicantRider?.rides || [])] : [...longAwardSource()];
    const manual=new Set(),numbers=new Map(), years=target===5000 ? 4 : 6;
    const slots=requiredSlots(target), choices=new Map(), failures=new Set(), pending=new Set();
    let assessment,selection,selected,complete,preferredBalance=[];
    let missingChoices=0;
    if(draft && draft.name===rider && draft.start===start && draft.target===target){
      for(const saved of draft.manual){
        if(!saved || !saved.date || !saved.title || !saved.hom || !Number.isFinite(saved.km))continue;
        if(rides.some(r=>r.date===saved.date && Number(r.km)===saved.km && (norm(r.title)===norm(saved.title) || certificate(r)===saved.hom)))continue;
        if(longAwardAssessment([saved],target,start,years).included.length){rides.push(saved);manual.add(saved);}
      }
      const byId=new Map(rides.map(r=>[rideKey(r),r]));
      const find=id=>{const r=byId.get(id);if(id && !r)missingChoices++;return r;};
      draft.required.forEach((id,i)=>{const ride=find(id);if(ride && slots[i])choices.set(i,ride);});
      preferredBalance=draft.extra.map(find).filter(Boolean);
      for(const [id,value] of Object.entries(draft.entered||{})){
        const ride=byId.get(id);if(ride && !ride.ride && !certificate(ride) && typeof value==='string')numbers.set(ride,value);
      }
    }
    function assess(){
      assessment=longAwardAssessment(rides,target,start,years);
      selection=selectRides(assessment,target,slots,choices,preferredBalance);
      selected=[...selection.required,...selection.balance].filter(Boolean);
      complete=selection.required.every(Boolean) && selection.km>=target && selected.every(row=>row.km>0);
      for(const row of selected)if(!numbers.has(row.ride))numbers.set(row.ride,row.ride.ride && applicantRider?.loadNumber?'':certificate(row.ride));
    }
    assess();
    const [first,...last] = rider.split(/\s+/);
    const values = {first,last:last.join(' '),...awardForms.get(rider),...draft?.profile};
    const labels = {first:t('Ime','First name'),last:t('Prezime','Last name'),birth:t('Datum rođenja','Date of birth'),
      address:t('Ulica i kućni broj','Street address'),zip:t('Poštanski broj','Postal code'),city:t('Mjesto','City'),
      country:t('Država','Country'),club:t('Puni naziv kluba','Full club name'),code:t('ACP broj kluba','ACP club code')};
    const dlg = document.createElement('dialog');
    dlg.className = 'rc12-dialog';
    dlg.setAttribute('aria-labelledby','long-medal-title');
    const title = 'Randonneur '+target;
    const subject = () => title+(form.elements.repCountry.value==='HR'?' – zahtjev za medalju':' – medal application');
    const mailBody = name => form.elements.repCountry.value!=='HR' ? 'Dear ACP representative,\r\n\r\nPlease review my attached '+title+' application.\r\n\r\n'+name : 'Poštovani,\r\n\r\nu privitku dostavljam svoj zahtjev za medalju '+title+'.\r\n\r\nSrdačan pozdrav,\r\n'+name;
    const personalFields = Object.entries(labels).map(([key,label]) =>
      '<label>'+label+'<input name="'+key+'" '+(key==='birth'?'type="date" max="'+today+'"':'type="text"')+
      ' value="'+esc(values[key] || '')+'"></label>').join('');
    const describeRide=ride=>[fullDate(ride.date),ride.country && country(ride.country),ride.title].filter(Boolean).join(' · ');
    function rideField(row,position,extra){
      const slot=extra?null:slots[position];
      const label=extra?t('Dodatna vožnja','Additional ride')+' '+(position+1):slot.label;
      const options=assessment.included.filter(option=>{
        const occupied=selection.required.indexOf(option);
        if(extra)return option.km>0 && occupied<0;
        return slot.matches(option) && (occupied<0 || occupied===position || (row && slots[occupied].matches(row)));
      });
      const attribute=extra?'data-balance':'data-slot';
      const picker='<label class="medal-ride-choice"><span>'+esc(label)+'</span><select '+attribute+'="'+position+'"'+
        (options.length<2?' disabled':'')+'>'+
        (row?'':'<option value="">'+t('Nema evidentirane vožnje','No recorded ride')+'</option>')+
        options.map(option=>opt(rides.indexOf(option.ride),describeRide(option.ride)+(extra?' · '+fmt(option.km)+' km':''),
          row?rides.indexOf(row.ride):-1)).join('')+'</select></label>';
      const index=row?selected.indexOf(row):-1;
      const number=row?numbers.get(row.ride)||'':'';
      const registered=!!(row?.ride.ride && applicantRider?.loadNumber);
      const automatic=registered || !row || !!certificate(row.ride);
      const placeholder=!row?'—':row.ride.numberReview?t('Broj je na provjeri','Number under review'):registered?(failures.has(row.ride)?t('Dohvat nije uspio','Could not load'):
        t('Učitavanje…','Loading…')):t('Upiši broj','Enter number');
      const proof='<label class="medal-ride-proof"><span>'+t('Broj homologacije','Homologation number')+'</span>'+
        '<input type="text" autocomplete="off" '+(automatic?'readonly':'data-number="'+index+'"')+
        (registered?' data-proof="'+index+'"':'')+' value="'+esc(number)+'" placeholder="'+esc(placeholder)+'"></label>';
      return '<li class="medal-ride-row">'+picker+proof+'</li>';
    }
    dlg.innerHTML = '<form><div class="rc12-head"><h2 id="long-medal-title">'+t('Zahtjev za medalju','Medal application')+' · '+title+'</h2></div>'+
      awardForms.routeFields()+'<p>'+t('Razdoblje','Period')+' · '+esc(fullDate(start))+' – '+'<span data-end>'+esc(fullDate(assessment.end))+'</span></p>'+
      '<fieldset class="rc12-month"><legend>'+t('Podaci podnositelja','Applicant details')+'</legend><div class="rc12-grid">'+personalFields+'</div>'+
      (rider?'<label class="rc12-check"><input name="remember" type="checkbox"'+(awardForms.load(rider)?' checked':'')+'>'+
        t('Spremi osobne podatke na ovom uređaju.','Remember my personal details on this device.')+'</label>':'')+'</fieldset>'+
      (applicantRider?.unavailable?'<p role="status">'+t('Registar trenutačno nije dostupan. Učitane su vožnje iz profila. Za ponovni dohvat ponovno otvori obrazac.','The register is unavailable. Profile rides have been loaded. Reopen the form to retry.')+'</p>':'')+
      '<details><summary>'+t('Vožnje za zahtjev','Rides in the application')+' <span data-total></span></summary><div class="medal-rides" data-rides><h3>'+t('Obvezne vožnje','Required rides')+'</h3><ol data-required></ol><section data-extra><h3>'+t('Dodatne vožnje za kilometražu','Additional rides for distance')+'</h3><ol data-balance-list></ol></section></div><button type="button" data-retry hidden>'+t('Ponovno učitaj brojeve','Retry loading numbers')+'</button></details>'+
      '<details data-manual-rides><summary>'+t('Dodaj vožnju koja nedostaje','Add a missing ride')+'</summary><div class="rc12-grid">'+
      '<label>'+t('Datum vožnje','Ride date')+'<input name="rideDate" type="date" min="'+start+'" max="'+today+'"></label>'+
      '<label>'+t('Naziv','Ride name')+'<input name="rideTitle"></label><label>'+t('Vrsta','Type')+
      '<select name="rideKind"><option value="brm">BRM</option><option value="pbp">Paris–Brest–Paris</option>'+
      '<option value="lrm">LRM (1200+ km)</option><option value="fleche">Flèche / National Arrow</option>'+
      '<option value="velocio">Flèche Vélocio</option></select></label>'+
      '<label>km<input type="number" min="1" step="any" name="rideKm"></label><label>'+
      t('Broj homologacije','Homologation number')+'<input name="rideHom" autocomplete="off"></label>'+
      '<label>'+t('Uspon (m), ako je važan za R10000','Climbing (m), if relevant for R10000')+
      '<input type="number" min="0" name="rideElev"></label></div>'+
      '<button type="button" data-add>'+t('Dodaj vožnju','Add ride')+'</button><p data-add-status role="status"></p><ul data-added></ul></details>'+
      '<p><a download href="obrasci/R'+target+'_formulaire_EN.doc">'+t('Izvorni prazan obrazac ACP-a (.doc)','Original blank ACP form (.doc)')+'</a></p>'+
      (rider?'<p><button type="button" class="ui-action" data-save-draft>'+t('Spremi nacrt na ovaj uređaj','Save draft on this device')+'</button> <span data-draft-status role="status"></span></p>':'')+
      awardForms.portalLink(target)+'<p data-ready aria-live="polite"></p>'+
      '<div class="rc12-actions rc12-submit"><button type="button" data-download>'+t('Preuzmi Word','Download Word')+'</button>'+
      '<button type="button" class="rc12-primary" data-send>'+t('Pripremi poruku za predstavnika','Prepare email to representative')+'</button>'+
      '<button type="button" data-close>'+t('Zatvori','Close')+'</button></div>'+
      '<p><a data-mailto>'+t('Otvori u mojoj pošti','Open in my email app')+'</a> · '+
      t('Ručno priloži dovršeni Word obrazac.','Attach the completed Word form.')+'</p>'+
      '<p data-status role="status"></p></form>';
    document.body.append(dlg);
    const form = dlg.querySelector('form');
    const route=awardForms.bindRoute(form,draft?.route || initialRoute);
    const draftStatus=form.querySelector('[data-draft-status]');
    if(draftStatus && draft){
      draftStatus.textContent=missingChoices?t('Neke spremljene vožnje više nisu dostupne. Provjeri odabir.','Some saved rides are unavailable. Review the selection.'):t('Nacrt je učitan.','Draft restored.');
    }
    if(rider)form.querySelector('[data-save-draft]').onclick=()=>{
      const entered=Object.fromEntries([...numbers].filter(([r,n])=>n && !r.ride && !certificate(r)).map(([r,n])=>[rideKey(r),n]));
      const record={name:rider,target,start,route:route.selection(),profile:applicant(),manual:[...manual],entered,
        required:selection.required.map(r=>r?rideKey(r.ride):null),extra:selection.balance.map(r=>rideKey(r.ride))};
      try{
        localStorage.setItem(draftKey(rider,target),JSON.stringify(record));
        draftStatus.textContent=t('Nacrt je spremljen.','Draft saved.');
        document.querySelector('.regional-forms')?.dispatchEvent(new Event('brm-draft-updated'));
      }catch{draftStatus.textContent=t('Spremanje nije uspjelo.','Could not save the draft.');}
    };
    function showRides(){
      form.querySelector('[data-end]').textContent=fullDate(assessment.end);
      form.querySelector('[data-total]').textContent='('+selected.length+') · '+fmt(selection.km)+' km';
      form.querySelector('[data-required]').innerHTML=selection.required.map((row,i)=>rideField(row,i,false)).join('');
      form.querySelector('[data-extra]').hidden=!selection.balance.length;
      form.querySelector('[data-balance-list]').innerHTML=selection.balance.map((row,i)=>rideField(row,i,true)).join('');
      form.querySelector('[data-added]').innerHTML=[...manual].map((r,i)=>'<li>'+esc(fullDate(r.date)+' · '+r.title)+
        ' <button type="button" data-remove="'+i+'">'+t('Ukloni','Remove')+'</button></li>').join('');
    }
    const send = form.querySelector('[data-send]'), download = form.querySelector('[data-download]');
    const status = form.querySelector('[data-status]');
    const applicant = () => Object.fromEntries(Object.keys(labels).map(key => [key,form.elements[key].value.trim()]));
    function update() {
      const person = applicant();
      const missing = Object.keys(labels).filter(key => !person[key]);
      if (person.birth && !form.elements.birth.validity.valid) missing.push('birth');
      const loading=selected.some(row=>pending.has(row.ride));
      const needNumbers = selected.some(row=>!numbers.get(row.ride));
      download.disabled=loading;
      form.querySelector('[data-retry]').hidden=!selected.some(row=>failures.has(row.ride));
      const recipient=route.address();
      send.disabled = !recipient || !complete || missing.length>0 || needNumbers;
      const mailto=form.querySelector('[data-mailto]');
      if(recipient)mailto.href='mailto:'+recipient+'?subject='+encodeURIComponent(subject())+'&body='+
        encodeURIComponent(mailBody([person.first,person.last].filter(Boolean).join(' ')));
      else mailto.removeAttribute('href');
      mailto.hidden=!recipient;
      const notes = [];
      if(!recipient)notes.push(t('Odaberi zemlju predstavnika i provjeri adresu.','Choose the representative’s country and check their email.'));
      if (!complete) notes.push(t('Možeš preuzeti nacrt. Za slanje još nedostaju vožnje ili kilometri.',
        'You can download a draft. Rides or distance are still missing.'));
      if (missing.length) notes.push(t('Dopuni podatke','Complete the fields')+' ('+missing.map(key=>labels[key]).join(', ')+').');
      if(loading) notes.push(t('Učitavanje homologacija odabranih vožnji…','Loading homologations for the selected rides…'));
      else if(selected.some(row=>failures.has(row.ride))) notes.push(t('Otvori vožnje za zahtjev i odaberi „Ponovno učitaj brojeve”.','Open the rides list and retry loading numbers.'));
      else if (needNumbers) notes.push(t('U odjeljku „Vožnje za zahtjev” dopuni brojeve koji nedostaju.',
        'Add the missing certification numbers under “Rides in the application”.'));
      form.querySelector('[data-ready]').textContent = notes.join(' ') || t('Zahtjev je spreman za slanje.','The application is ready to send.');
      return !send.disabled;
    }
    form.oninput = event => {
      if(rider && (Object.hasOwn(labels,event.target.name) || event.target.name==='remember')){
        const details=applicant();
        if(form.elements.remember.checked)awardForms.remember(rider,details);
        else if(event.target.name==='remember')awardForms.remember(rider,null);
        else awardForms.stage(rider,details);
      }
      if (event.target.hasAttribute('data-number')) {
        const row = selected[Number(event.target.dataset.number)];
        const number = event.target.value.trim();
        numbers.set(row.ride, number!==row.ride.pbpPlate && !/^[-–—]+$/.test(number) ? number : '');
      }
      update();
    };
    async function loadCertificates(){
      if(!applicantRider?.loadNumber)return;
      const queue=selected.map(row=>row.ride).filter(r=>r.ride && !r.numberReview && !numbers.get(r) && !pending.has(r) && !failures.has(r));
      queue.forEach(r=>pending.add(r));
      update();
      async function loadNext(){
        while(queue.length && dlg.isConnected){
          const ride=queue.shift();
          try{numbers.set(ride,await applicantRider.loadNumber(ride));}
          catch{failures.add(ride);}
          finally{pending.delete(ride);}
          if(!dlg.isConnected)return;
          const i=selected.findIndex(row=>row.ride===ride);
          const field=form.querySelector('[data-proof="'+i+'"]');
          if(field){
            field.value=numbers.get(ride)||'';
            if(!field.value)field.placeholder=t('Dohvat nije uspio','Could not load');
          }
          update();
        }
      }
      await Promise.all(Array.from({length:Math.min(4,queue.length)},loadNext));
    }
    form.querySelector('[data-retry]').onclick=()=>{failures.clear();void loadCertificates();};
    form.addEventListener('change',event=>{
      const picker=event.target;
      if(picker.matches('[data-slot],[data-balance]')){
        const required=picker.hasAttribute('data-slot');
        const attr=required?'data-slot':'data-balance';
        const i=Number(picker.getAttribute(attr)), chosen=rides[Number(picker.value)];
        if(required){
          const other=selection.required.findIndex(row=>row?.ride===chosen);
          if(other>=0 && other!==i && selection.required[i])choices.set(other,selection.required[i].ride);
          choices.set(i,chosen);
        }else{
          preferredBalance=selection.balance.map(row=>row.ride);
          const other=preferredBalance.indexOf(chosen);
          if(other>=0)preferredBalance[other]=preferredBalance[i];
          preferredBalance[i]=chosen;
        }
        assess();showRides();void loadCertificates();
        form.querySelector('['+attr+'="'+i+'"]')?.focus({preventScroll:true});
      }
      update();
    });
    const addStatus=form.querySelector('[data-add-status]');
    form.querySelector('[data-add]').onclick=()=>{
      const f=form.elements,kind=f.rideKind.value;
      const ride={date:f.rideDate.value,title:f.rideTitle.value.trim(),kind:kind==='velocio'?'fleche':kind,
        country:kind==='velocio'?'FR':'',km:Number(f.rideKm.value),hom:f.rideHom.value.trim(),elev:Number(f.rideElev.value)};
      if(!ride.date || !f.rideDate.validity.valid || !ride.title || !f.rideKm.validity.valid || !(ride.km>0) ||
         !f.rideElev.validity.valid || !/[0-9]/.test(ride.hom) || (kind==='pbp' && ride.km!==1200) ||
         (kind==='lrm' && ride.km<1200)){
        addStatus.textContent=t('Provjeri datum, naziv, duljinu i broj homologacije.','Check the date, name, distance and homologation number.');
        return;
      }
      if(rides.some(r=>r.date===ride.date && Number(r.km)===ride.km && (numbers.get(r)===ride.hom || certificate(r)===ride.hom || norm(r.title)===norm(ride.title)))){
        addStatus.textContent=t('Ta je vožnja već unesena.','This ride is already listed.');return;
      }
      const check=longAwardAssessment([...rides,ride],target,start,years);
      if(!check.included.some(row=>row.ride===ride)){
        addStatus.textContent=t('Provjeri razdoblje zahtjeva i vrstu vožnje.','Check the application period and ride type.');return;
      }
      rides.push(ride);manual.add(ride);assess();showRides();void loadCertificates();update();
      for(const name of ['rideDate','rideTitle','rideKm','rideElev','rideHom'])f[name].value='';
      addStatus.textContent=t('Dodana vožnja','Ride added')+' · '+ride.title;
    };
    form.querySelector('[data-added]').onclick=e=>{
      const button=e.target.closest('[data-remove]');if(!button)return;
      const ride=[...manual][Number(button.dataset.remove)];
      rides.splice(rides.indexOf(ride),1);manual.delete(ride);numbers.delete(ride);
      assess();showRides();void loadCertificates();update();addStatus.textContent='';
    };
    showRides();
    async function prepare(email) {
      const ready = update();
      if (email && !ready) return;
      download.disabled = true;
      send.disabled = true;
      try {
        const template = await loadTemplate(target);
        // Keep the attached document and recipient action tied to the current form.
        if (!dlg.open) return;
        const isReady = update(), person = applicant();
        if (email && !isReady) return;
        const blob = writeDocument(template,target,person,selection,numbers);
        const name = [person.first,person.last].filter(Boolean).join(' ');
        const filename = ['R'+target,isReady?'Zahtjev':'Nacrt',name].filter(Boolean).join('-').replace(/[^\p{L}\p{N}-]+/gu,'-')+'.docx';
        if (email) {
          await awardForms.send({file:new File([blob],filename,{type:blob.type}),recipient:route.address(),
            subject:subject(),body:mailBody(name),
            emlName:'R'+target+'-poruka.eml',forceEmail:true});
          status.textContent = t('Otvori preuzetu poruku .eml. Adresa i Word privitak su pripremljeni. Provjeri poruku i potvrdi slanje. Ako tvoja pošta ne otvara .eml, odaberi „Otvori u mojoj pošti”.',
            'Open the downloaded .eml. The address and Word attachment are ready. Review and send. If your email app cannot open .eml, choose “Open in my email app”.');
        } else {
          awardForms.download(blob,filename);
          status.textContent = t('Preuzeta datoteka','Downloaded file')+' · '+filename;
        }
      } catch {
        status.textContent = t('Izrada obrasca nije uspjela. Pokušaj ponovno ili preuzmi izvorni prazan obrazac.',
          'Could not create the form. Try again or download the original blank form.');
      } finally {
        download.disabled = false;
        update();
      }
    }
    download.onclick = () => prepare(false);
    send.onclick = () => prepare(true);
    form.onsubmit = event => event.preventDefault();
    form.querySelector('[data-close]').onclick = () => dlg.close();
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});
    update();
    dlg.showModal();
    void loadCertificates();
  }

  return {open,applicant,savedDraft};
})();

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-medal-request]');
  if (!button) return;
  const target = Number(button.dataset.medalRequest);
  const card = button.closest('[data-long-award]');
  const start=card.querySelector('input[type=date]').value;
  if(seasonUsingPublic()){
    const name=hrRiderName(state.prefs.statisticsRider);
    awardForms.selectCandidate(name);
    if(name && hrRiderName(state.prefs.confirmedAwardRider || '')===name){
      button.disabled=true;
      try{
        const rider=await longMedal.applicant(name,target,start);
        if(button.isConnected && card.querySelector('input[type=date]').value===start)
          longMedal.open(target,start,undefined,rider);
        return;
      }catch{
        // If the profile could not load, show the regular form to retry.
        if(!button.isConnected)return;
      }finally{button.disabled=false;}
    }
    tab='awards';awardsView='forms';render();
    const chooser=$('other').querySelector('.regional-forms');
    chooser.elements.award.value=String(target);
    chooser.elements.award.onchange();
    chooser.elements.awardStart.value=start;
    if(chooser.elements.useApplicant?.checked)chooser.requestSubmit();
    else chooser.elements.useApplicant?.focus();
  }else longMedal.open(target,start);
});
