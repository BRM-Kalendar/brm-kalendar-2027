const calendarContactEmail = 'randonneur.kalendar@gmail.com';

function correctionText(hr, en) {
  return typeof t === 'function' ? t(hr, en) : document.documentElement.lang === 'en' ? en : hr;
}

function resultFixButton(ride) {
  const record = {
    name: ride.name, title: ride.title, date: ride.date || ride.year, country: ride.startCountry || ride.country,
    km: ride.km, time: ride.time, team: ride.team, status: publicResultStatus(ride),
    bib: rideBib(ride), archive: ride.archiveRef, source:ride.resultSource || ride.url
  };
  return '<button type="button" class="result-fix-link" data-result-fix="' +
    encodeURIComponent(JSON.stringify(record)) + '">' + correctionText('Prijavi ispravak', 'Report a correction') + '</button>';
}

function homeResultFixButton(event, result) {
  return resultFixButton({...result, title:event.title, date:event.date, country:'HR', url:event.url, acpSource:event.acpSource});
}

function openResultCorrection(button) {
  const r = JSON.parse(decodeURIComponent(button.dataset.resultFix));
  const tr = correctionText;
  const title = tr('Prijavi ispravak', 'Report a correction');
  const fields = [
    [tr('Vozač', 'Rider'), r.name], [tr('Brevet', 'Ride'), r.title],
    [tr('Datum ili godina', 'Date or year'), r.date], [tr('Država', 'Country'), r.country],
    [tr('Udaljenost', 'Distance'), r.km == null ? null : r.km + ' km'],
    [tr('Vrijeme', 'Time'), r.time], [tr('Ekipa', 'Team'), r.team],
    [tr('Homologacija','Homologation'),r.status],
    [tr('Startni broj', 'Bib number'), r.bib], [tr('Arhivska oznaka', 'Archive ID'), r.archive],
    [tr('Izvor rezultata', 'Result source'), r.source]
  ].filter(([, value]) => value !== undefined && value !== null && value !== false && value !== '');
  const dialog = document.createElement('dialog');
  dialog.className = 'result-fix-dialog';
  dialog.setAttribute('aria-labelledby', 'result-fix-title');
  dialog.innerHTML = '<header><h2 id="result-fix-title">'+title+'</h2><button type="button" data-dismiss aria-label="'+
    tr('Zatvori','Close')+'">×</button></header><dl></dl><form autocomplete="off">'+
    '<label><input type="checkbox" name="verify"> '+tr('Zatraži provjeru homologacije','Request a homologation check')+'</label>'+
    '<div data-verification hidden><p>'+tr('Urednik će provjeriti ovu vožnju u evidenciji. Ako imaš broj na svojoj potvrdi, možeš ga dodati u poruku uredniku.',
      'The editor will check this ride in the records. If your certificate shows a number, you can include it in your message to the editor.')+'</p>'+
    '<label>'+tr('Broj s moje potvrde (neobvezno)','Number on my certificate (optional)')+
    '<input type="text" name="claimedNumber" maxlength="100" spellcheck="false" disabled></label></div>'+
    '<label>'+tr('Što treba ispraviti?', 'What needs correcting?')+
    '<textarea name="proposal" rows="3" required maxlength="2000"></textarea></label><label>'+
    tr('Poveznica na izvor (neobvezno)', 'Source link (optional)')+'<input type="url" name="evidence"></label><div class="result-fix-actions">'+
    '<a data-mail href="mailto:'+calendarContactEmail+'">'+tr('Pripremi e-poštu','Prepare email')+'</a><button type="button" data-copy>'+
    tr('Kopiraj prijavu','Copy report')+'</button></div><p role="status"></p></form>';
  const list = dialog.querySelector('dl');
  for (const [label, value] of fields) {
    const term = document.createElement('dt'), detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    list.append(term, detail);
  }
  const form = dialog.querySelector('form');
  const subject = tr('Ispravak rezultata','Result correction')+' – '+r.name+' · '+r.title;
  function message() {
    const lines=fields.map(([label,value]) => label+': '+value);
    lines.push('');
    if (form.elements.verify.checked) {
      lines.push(tr('Molim provjeru homologacije za ovu vožnju.','Please verify the homologation for this ride.'));
      const number=form.elements.claimedNumber.value.trim();
      if (number) lines.push(tr('Broj s moje potvrde','Number on my certificate')+': '+number);
    }
    const proposal=form.elements.proposal.value.trim();
    if (proposal) lines.push(tr('Predloženi ispravak','Proposed correction')+': '+proposal);
    if (form.elements.evidence.value.trim()) lines.push(form.elements.evidence.value.trim());
    return lines.join('\r\n');
  }
  function valid() {
    const proposal=form.elements.proposal;
    proposal.setCustomValidity(form.elements.verify.checked || proposal.value.trim() ? '' :
      tr('Označi provjeru homologacije ili opiši ispravak.','Request a homologation check or describe a correction.'));
    return form.reportValidity();
  }
  const mail = dialog.querySelector('[data-mail]');
  function updateForm() {
    const verify=form.elements.verify.checked;
    form.querySelector('[data-verification]').hidden=!verify;
    form.elements.claimedNumber.disabled=!verify;
    form.elements.proposal.required=!verify;
    form.elements.proposal.setCustomValidity('');
    mail.href='mailto:'+calendarContactEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message());
  }
  form.addEventListener('input',updateForm);
  updateForm();
  mail.addEventListener('click', event => {
    if (!valid()) event.preventDefault();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    mail.click();
  });
  dialog.querySelector('[data-copy]').addEventListener('click', async () => {
    if (!valid()) return;
    const text = tr('Primatelj','To')+': '+calendarContactEmail+'\r\n'+subject+'\r\n\r\n'+message();
    const status = dialog.querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = tr('Prijava je kopirana.','Report copied.');
    } catch {
      const area = form.querySelector('[name=copyText]') || document.createElement('textarea');
      area.name = 'copyText';
      area.readOnly = true;
      area.setAttribute('aria-label', tr('Tekst za kopiranje','Text to copy'));
      area.value = text;
      form.append(area);
      area.focus();
      area.select();
      status.textContent = tr('Označeni tekst možeš kopirati i poslati uredniku.','Copy the selected text and send it to the editor.');
    }
  });
  dialog.querySelector('[data-dismiss]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (button.isConnected) button.focus({preventScroll:true});
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-result-fix]');
  if (button) openResultCorrection(button);
});
