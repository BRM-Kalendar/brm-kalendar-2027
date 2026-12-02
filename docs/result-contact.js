function resultContactPanel() {
  const email = 'randonneur.kalendar@gmail.com';
  const subject = t('Randonneur Kalendar – dopune i ispravci rezultata', 'Randonneur Kalendar – results updates and corrections');
  const body = [
    t('Ime i prezime vozača: ', 'Rider’s full name: '),
    '',
    t('Vožnje za dopunu ili ispravak (jedna po retku):', 'Missing rides or corrections (one ride per line):'),
    t('Datum ili godina | Naziv ili mjesto | Država | km | Homologacija ako je poznata | Što treba dopuniti ili ispraviti',
      'Date or year | Ride name or town | Country | km | Homologation if known | Addition or correction'),
    '1. ', '2. ', '',
    t('Izvori ili napomena: ', 'Sources or notes: ')
  ].join('\r\n');
  const href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  return '<section class="panel result-contact"><h3>' + t('Dopune i ispravci rezultata', 'Results updates and corrections') +
    '</h3><p>' + t('U jednoj e-poruci možeš prijaviti više domaćih i inozemnih vožnji, uključujući starije sezone. Upiši ime jednom i navedi svaku vožnju u zasebnom retku ili priloži svoju tablicu. Ako imaš poveznicu na rezultate ili fotografiju kartona, dodaj je u poruku.',
      'Report several domestic or foreign rides in one email, including past seasons. Enter your name once and list one ride per line or attach your spreadsheet. Include a results link or a brevet card photo if you have one.') +
    '</p><div class="row"><a class="primary" href="' + esc(href) + '">' +
    t('Pripremi prijavu e-poštom', 'Prepare email report') + '</a><span>' + email + '</span></div></section>';
}
