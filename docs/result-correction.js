const calendarContactEmail = 'randonneur.kalendar@gmail.com';

function correctionText(hr, en) {
  return typeof t === 'function' ? t(hr, en) : document.documentElement.lang === 'en' ? en : hr;
}

function resultElapsedTime(ride) {
  return ride.time || correctionText('Nije evidentirano', 'Not recorded');
}

function resultContactForm(tr, riderName = '') {
  const subject = tr('Randonneur Kalendar - dopune i ispravci rezultata', 'Randonneur Kalendar - results updates and corrections');
  const body = [
    tr('Ime i prezime vozača: ', "Rider's full name: ") + riderName,
    '',
    tr('Vožnje za dopunu ili ispravak (jedna po retku):', 'Missing rides or corrections (one ride per line):'),
    tr('Datum ili godina | Naziv ili mjesto | Država | km | Vrijeme vožnje | Homologacija ako je poznata | Što treba dopuniti ili ispraviti',
      'Date or year | Ride name or town | Country | km | Ride time | Homologation if known | Addition or correction'),
    '1. ', '2. ', '',
    tr('Izvori ili napomena: ', 'Sources or notes: ')
  ].join('\r\n');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = tr('Pripremi prijavu e-poštom', 'Prepare email report');
  const instructions = document.createElement('p');
  instructions.textContent = tr('Kopiraj predložak, otvori e-poštu i zalijepi ga u poruku. Zatim dopiši ispravke.',
    'Copy the template, open your email and paste it into the message. Then add your corrections.');
  const template = document.createElement('textarea');
  template.readOnly = true;
  template.rows = 7;
  template.style.cssText = 'display:block;width:100%;box-sizing:border-box;font:inherit;margin-bottom:.75rem';
  template.setAttribute('aria-label', tr('Tekst prijave', 'Report text'));
  template.defaultValue = body;
  const actions = document.createElement('div');
  actions.className = 'row';
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'primary';
  copy.dataset.copyReport = '';
  copy.textContent = tr('Kopiraj tekst prijave', 'Copy report text');
  copy.dataset.success = tr('Tekst je kopiran.', 'Report text copied.');
  copy.dataset.manual = tr('Tekst je označen. Odaberi Kopiraj.', 'The text is selected. Choose Copy.');
  const mail = document.createElement('a');
  mail.className = 'tool';
  mail.href = 'mailto:' + calendarContactEmail + '?subject=' + encodeURIComponent(subject);
  mail.textContent = tr('Otvori e-poštu', 'Open email');
  actions.append(copy, ' ', mail);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  details.append(summary, instructions, template, actions, status);
  return details;
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-copy-report]');
  if (!button) return;
  const details = button.closest('details');
  const template = details.querySelector('textarea');
  const status = details.querySelector('[role="status"]');
  try {
    await navigator.clipboard.writeText(template.value);
  } catch {
    template.focus();
    template.select();
    if (!document.execCommand || !document.execCommand('copy')) {
      status.textContent = button.dataset.manual;
      return;
    }
  }
  status.textContent = button.dataset.success;
});
