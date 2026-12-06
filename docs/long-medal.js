// Prepare the ACP medal applications from the same assessment the rider sees in My progress.
const longMedal = (() => {
  const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const templates = new Map();
  const certificate = ride => [ride.acpHom, ride.hom].map(value => String(value || '').trim())
    .find(value => value && !/^[-–—]+$/.test(value) && value !== ride.pbpPlate) || '';
  const formDate = date => date ? date.split('-').reverse().join('/') : '';

  function selectRides(assessment, target) {
    const pool = [...assessment.included].sort((a,b) =>
      Number(!!b.km) - Number(!!a.km) || Number(!!certificate(b.ride)) - Number(!!certificate(a.ride)) || (b.km || 0) - (a.km || 0) ||
      a.ride.date.localeCompare(b.ride.date));
    function take(matches) {
      const index = pool.findIndex(matches);
      return index < 0 ? null : pool.splice(index, 1)[0];
    }
    const mountain = target===10000 ? take(row => row.kind==='brm' && row.km===600 && Number(row.ride.elev)>=8000) : null;
    const required = [];
    for (const distance of [200,300,400,600,1000]) {
      for (let n=0; n<(target===5000 ? 1 : 2); n++)
        required.push(take(row => row.kind==='brm' && row.km===distance));
    }
    required.push(take(row => row.kind==='pbp'));
    if (target===10000) required.push(take(row => row.kind==='lrm'));
    required.push(take(row => row.kind==='fleche'));
    if (target===10000) required.push(mountain);
    const balance = [];
    let km = required.reduce((sum,row) => sum+(row?.km || 0),0);
    for (const row of pool) {
      if (km>=target) break;
      if (!row.km) continue;
      balance.push(row);
      km += row.km;
    }
    return {required, balance, km:Math.round(km*100)/100};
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
      writeCell(cells[4],numbers.get(entry));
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

  function open(target, start) {
    const published = seasonUsingPublic();
    const rider = published ? hrRiderName(state.prefs.statisticsRider) : '';
    const assessment = longAwardAssessment(longAwardSource(),target,start,target===5000?4:6);
    const selection = selectRides(assessment,target);
    const selected = [...selection.required,...selection.balance].filter(Boolean);
    const numbers = new Map(selected.map(row => [row,certificate(row.ride)]));
    const [first,...last] = rider.split(/\s+/);
    const values = {first,last:last.join(' '),...awardForms.get(rider)};
    const labels = {first:t('Ime','First name'),last:t('Prezime','Last name'),birth:t('Datum rođenja','Date of birth'),
      address:t('Ulica i kućni broj','Street address'),zip:t('Poštanski broj','Postal code'),city:t('Mjesto','City'),
      country:t('Država','Country'),club:t('Puni naziv kluba','Full club name'),code:t('ACP broj kluba','ACP club code')};
    const dlg = document.createElement('dialog');
    dlg.className = 'rc12-dialog';
    dlg.setAttribute('aria-labelledby','long-medal-title');
    const complete = selection.required.every(Boolean) && selection.km>=target && selected.every(row=>row.km>0);
    const recipient = awardForms.acpRecipient;
    const title = 'Randonneur '+target;
    const subject = title+' – zahtjev za medalju';
    const mailBody = name => 'Poštovani,\r\n\r\nu privitku dostavljam svoj zahtjev za medalju '+title+'.\r\n\r\nSrdačan pozdrav,\r\n'+name;
    const personalFields = Object.entries(labels).map(([key,label]) =>
      '<label>'+label+'<input name="'+key+'" '+(key==='birth'?'type="date" max="'+today+'"':'type="text"')+
      ' value="'+esc(values[key] || '')+'"></label>').join('');
    const list = selected.map((row,index) => {
      const label = fullDate(row.ride.date)+' · '+row.ride.title+' · '+(row.km ? fmt(row.km)+' km' : t('km za provjeru','km to verify'));
      return '<li>'+esc(label)+(numbers.get(row) ? ' · '+esc(numbers.get(row)) :
        '<label>'+t('Broj homologacije','Certification number')+'<input data-number="'+index+'"></label>')+'</li>';
    }).join('');
    dlg.innerHTML = '<form><div class="rc12-head"><h2 id="long-medal-title">'+t('Zahtjev za medalju','Medal application')+' · '+title+'</h2></div>'+
      '<p>'+t('Razdoblje','Period')+' · '+esc(fullDate(start))+' – '+esc(fullDate(assessment.end))+'</p>'+
      '<fieldset class="rc12-month"><legend>'+t('Podaci podnositelja','Applicant details')+'</legend><div class="rc12-grid">'+personalFields+'</div>'+
      '<button type="button" data-club>'+t('Upiši Randonneurs Croatie','Use Randonneurs Croatie')+'</button></fieldset>'+
      '<details><summary>'+t('Vožnje za zahtjev','Rides in the application')+' ('+selected.length+') · '+fmt(selection.km)+' km</summary>'+
      (list ? '<ol>'+list+'</ol>' : '<p>'+t('U razdoblju nema uračunatih vožnji.','No counted rides in this period.')+'</p>')+'</details>'+
      '<p>'+link(seriesRules,t('Pravila i obrasci Randonneurs Croatie','Randonneurs Croatie rules and forms'))+' · <a download href="obrasci/R'+target+'_formulaire_EN.doc">'+t('Izvorni prazan obrazac ACP-a (.doc)','Original blank ACP form (.doc)')+'</a></p>'+
      (target===5000 ? '<p>'+t('Za službenu prijavu R5000 od 2026. koristi portal ACP-a.','From 2026 the official R5000 application is submitted through the ACP portal.')+' '+
        link('https://myaccount.audax-club-parisien.com/',t('Otvori prijavu ACP-a','Open ACP application'))+'</p>' : '')+
      '<p>'+t('Primatelj','Recipient')+' · <strong>'+recipient+'</strong></p><p data-ready aria-live="polite"></p>'+
      '<div class="rc12-actions rc12-submit"><button type="button" data-download>'+t('Preuzmi Word','Download Word')+'</button>'+
      '<button type="button" class="rc12-primary" data-send>'+t('Pošalji ACP predstavniku','Send to ACP representative')+'</button>'+
      '<button type="button" data-close>'+t('Zatvori','Close')+'</button></div>'+
      '<p><a data-mailto>'+t('Otvori u mojoj pošti','Open in my email app')+'</a> · '+
      t('Ručno priloži dovršeni Word obrazac.','Attach the completed Word form.')+'</p>'+
      '<p data-status role="status"></p></form>';
    document.body.append(dlg);
    const form = dlg.querySelector('form');
    const send = form.querySelector('[data-send]'), download = form.querySelector('[data-download]');
    const status = form.querySelector('[data-status]');
    const applicant = () => Object.fromEntries(Object.keys(labels).map(key => [key,form.elements[key].value.trim()]));
    function update() {
      const person = applicant();
      const missing = Object.keys(labels).filter(key => !person[key]);
      if (person.birth && !form.elements.birth.validity.valid) missing.push('birth');
      const needNumbers = selected.some(row=>!numbers.get(row));
      send.disabled = !complete || missing.length>0 || needNumbers;
      form.querySelector('[data-mailto]').href = 'mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+
        encodeURIComponent(mailBody([person.first,person.last].filter(Boolean).join(' ')));
      const notes = [];
      if (!complete) notes.push(t('Možeš preuzeti nacrt. Za slanje još nedostaju vožnje ili kilometri.',
        'You can download a draft. Rides or distance are still missing.'));
      if (missing.length) notes.push(t('Dopuni podatke','Complete the fields')+' ('+missing.map(key=>labels[key]).join(', ')+').');
      if (needNumbers) notes.push(t('U odjeljku „Vožnje za zahtjev” dopuni brojeve koji nedostaju.',
        'Add the missing certification numbers under “Rides in the application”.'));
      form.querySelector('[data-ready]').textContent = notes.join(' ') || t('Zahtjev je spreman za slanje.','The application is ready to send.');
      return !send.disabled;
    }
    form.oninput = event => {
      if (event.target.hasAttribute('data-number')) {
        const row = selected[Number(event.target.dataset.number)];
        const number = event.target.value.trim();
        numbers.set(row, number!==row.ride.pbpPlate && !/^[-–—]+$/.test(number) ? number : '');
      }
      update();
    };
    form.querySelector('[data-club]').onclick = () => {
      form.elements.club.value = awardForms.rcClub.club;
      form.elements.code.value = awardForms.rcClub.code;
      update();
    };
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
          await awardForms.send({file:new File([blob],filename,{type:blob.type}),recipient,
            subject,body:mailBody(name),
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
  }

  return {open};
})();

document.addEventListener('click', event => {
  const button = event.target.closest('[data-medal-request]');
  if (!button) return;
  const target = Number(button.dataset.medalRequest);
  const card = button.closest('[data-long-award]');
  longMedal.open(target,card.querySelector('input[type=date]').value);
});
