const calendarContactEmail = 'randonneur.kalendar@gmail.com';

function resultContactPanel() {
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
  const href = 'mailto:' + calendarContactEmail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  return '<section class="panel result-contact" id="dopune-rezultata"><h3>' + t('Dopune i ispravci rezultata', 'Results updates and corrections') +
    '</h3><p>' + t('Nedostaju ti vožnje na objavljenoj listi ili si uočio pogrešku? Pošalji administratoru jednu poruku za sve dopune i ispravke. Upiši ime jednom, a vožnje navedi po retcima ili priloži svoju tablicu. Za starije vožnje možeš navesti samo godinu. Ako imaš službenu listu ili fotografiju kartona, priloži je.',
      'Is a ride missing from the published results, or have you spotted an error? Email the administrator one list of additions and corrections. Enter your name once and list one ride per line or attach your spreadsheet. For older rides, the year alone is fine. If available, include an official results sheet or a brevet card photo.') +
    '</p><div class="row"><a class="primary" href="' + esc(href) + '">' +
    t('Pripremi prijavu e-poštom', 'Prepare email report') + '</a></div></section>';
}

const calendarContactDialog = document.getElementById('contact-dialog');

function openCalendarContact() {
  if (calendarContactDialog.open) return;
  const subject = t('Randonneur Kalendar – upit', 'Randonneur Kalendar – enquiry');
  calendarContactDialog.innerHTML =
    '<header class="contact-header"><h2 id="contact-title" tabindex="-1" autofocus>' + t('Kontakt', 'Contact') + '</h2>' +
    '<form method="dialog"><button class="contact-close" aria-label="' + t('Zatvori', 'Close') + '">×</button></form></header>' +
    '<p>' + t('Za opće upite o aplikaciji javi se administratoru.', 'Contact the administrator with general questions about the app.') + '</p>' +
    '<input class="contact-address" type="text" readonly aria-label="' + t('Adresa e-pošte', 'Email address') +
    '" value="' + calendarContactEmail + '">' +
    '<div class="contact-actions"><a class="primary" href="mailto:' + calendarContactEmail + '?subject=' + encodeURIComponent(subject) +
    '">' + t('Pošalji e-poštu', 'Send email') + '</a><button type="button" class="tool" data-copy-contact>' +
    t('Kopiraj adresu', 'Copy address') + '</button></div><p class="contact-status" role="status"></p>';
  calendarContactDialog.showModal();
}

document.addEventListener('click', event => {
  if (event.target.closest('#kontakt') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    openCalendarContact();
  }
});

calendarContactDialog.addEventListener('click', async event => {
  if (!event.target.closest('[data-copy-contact]')) return;
  const status = calendarContactDialog.querySelector('[role="status"]');
  try {
    await navigator.clipboard.writeText(calendarContactEmail);
  } catch {
    const address = calendarContactDialog.querySelector('.contact-address');
    address.focus();
    address.select();
    if (!document.execCommand || !document.execCommand('copy')) {
      status.textContent = t('Adresa je označena. Odaberi Kopiraj na svom uređaju.',
        'The address is selected. Use Copy on your device.');
      return;
    }
  }
  status.textContent = t('Adresa je kopirana.', 'Address copied.');
});

function openLinkedContact() {
  if (location.hash === '#kontakt') openCalendarContact();
}
window.addEventListener('DOMContentLoaded', openLinkedContact);
window.addEventListener('hashchange', openLinkedContact);
calendarContactDialog.addEventListener('close', () => {
  if (location.hash === '#kontakt') history.replaceState(history.state, '', location.pathname + location.search);
  document.getElementById('kontakt')?.focus({preventScroll:true});
});
