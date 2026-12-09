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
  return contactEmailLink(tr('Predloži promjene', 'Suggest changes'), subject, body);
}

function contactEmailLink(caption, subject, body) {
  const link = document.createElement('a');
  if (typeof actionLabel === 'function') {
    link.className = 'ui-action ui-action-primary';
    link.innerHTML = actionLabel('mail',caption);
  } else {
    link.className = 'primary';
    link.textContent = caption;
  }
  link.href = 'mailto:' + calendarContactEmail + '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(body);
  return link;
}
