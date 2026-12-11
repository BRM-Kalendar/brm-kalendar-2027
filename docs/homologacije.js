'use strict';

const byId = id => document.getElementById(id);
let preferred;
try { preferred = JSON.parse(localStorage.getItem('brm2027v2'))?.prefs?.lang; } catch {}
const lang = (new URLSearchParams(location.search).get('lang') || preferred) === 'en' ? 'en' : 'hr';
const t = (hr, en) => lang === 'en' ? en : hr;
const formatDate = new Intl.DateTimeFormat(t('hr-HR', 'en-GB'), {dateStyle:'medium',timeZone:'UTC'});
const dateLabel = iso => formatDate.format(new Date(iso + 'T12:00:00Z'));
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'dj');
const countries = {HR:'HR', SI:'SLO', BA:'BiH', RS:'SRB', MK:'MKD'};
const statuses = {
  partial:t('Djelomična lista','Partial list'),
  awaiting:t('Čeka se završna lista','Awaiting the finish list'),
  unknown:t('Nema podataka o završnoj listi','Finish list unavailable'),
  no_starters:t('Nitko nije startao','No starters'),
  no_finishers:t('Bez završitelja','No finishers'),
  cancelled:t('Nije održan','Event did not take place')
};
const labels = {
  'editor-import':t('Uvoz završne liste ↗','Import a finish list ↗'),
  'rider-audit':t('Provjera po vozaču ↗','Review by rider ↗'),
  home: t('← Randonneur Kalendar','← Randonneur Calendar'),
  heading: t('Homologacije po brevetu','Homologations by brevet'),
  description: t('Za svaki brevet možeš provjeriti koliko je vozača završilo, koliko je homologacija evidentirano i koliko ih se učitava u obrazac Super Randonneur (SR).','See how many riders finished each brevet, how many homologations are recorded and how many load into the Super Randonneur (SR) form.'),
  'country-label': t('Država organizatora','Organizer country'), 'year-label': t('Kalendarska godina','Calendar year'),
  'search-label': t('Naziv ili mjesto breveta','Event name or place'), 'review-label': t('Samo za provjeru','Only events needing review'),
  more:t('Prikaži još','Show more'), editor:t('Urednički pregled uz prijavu ↗','Editorial review (sign-in required) ↗')
};
document.documentElement.lang = lang;
for (const [id,label] of Object.entries(labels)) byId(id).textContent = label;
document.title = labels.heading + ' · Randonneur Kalendar';
document.querySelector('[hreflang="'+lang+'"]').setAttribute('aria-current','page');
const form = byId('filters');
const results = byId('results');
const allYears = byId('year');
const organizer = byId('organizer');
organizer.add(new Option(t('Sve države','All countries'), ''));
for (const [key,label] of Object.entries(countries)) organizer.add(new Option(label,key));
allYears.add(new Option(t('Sve godine','All years'),''));
let events = [];
let limit = 30;

function element(tag,text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function row(event) {
  const item = document.createElement('li');
  const meta = element('small',[dateLabel(event.date),countries[event.organizer],event.km==null?'Flèche':event.km+' km'].join(' · '));
  if (event.review) {
    const flag = element('span',t('Za provjeru','Needs review'));
    flag.className = 'flag';
    meta.append(flag);
  }
  item.append(meta, element('h2',event.title));
  if (event.status) item.append(element('p',statuses[event.status]));
  if (event.finishes !== null) {
    const counts = [t('Završeci','Finishes')+' '+event.finishes, t('S evidentiranim brojem','With a recorded number')+' '+event.recorded];
    if (event.sr !== null) counts.push(t('U SR obrascu','In the SR form')+' '+event.sr);
    item.append(element('p',counts.join(' · ')));
  }
  return item;
}

function render() {
  const search = fold(byId('search').value.trim());
  const selected = events.filter(e => (!allYears.value || e.date.startsWith(allYears.value)) &&
    (!organizer.value || e.organizer === organizer.value) && (!byId('review').checked || e.review) && fold(e.title).includes(search));
  byId('summary').textContent = selected.length ? t('Broj breveta','Events')+' · '+selected.length+'　 '+t('Za provjeru','Needing review')+' · '+selected.filter(e=>e.review).length : t('Nema breveta za odabrane filtre.','No events match these filters.');
  results.replaceChildren(...selected.slice(0,limit).map(row));
  byId('more').hidden = limit >= selected.length;
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',()=>{limit=30;render();});
byId('more').addEventListener('click',()=>{limit+=30;render();});
(async()=>{
  try {
    const response = await fetch('homologacije.json');
    if (!response.ok) throw Error();
    const data = await response.json();
    await approvedFinishes.load();events=approvedFinishes.coverage(data.events,false);
    const years = [...new Set(events.map(e=>e.date.slice(0,4)))].sort().reverse();
    for (const year of years) allYears.add(new Option(year,year));
    allYears.value = years.includes(data.date.slice(0,4)) ? data.date.slice(0,4) : '';
    byId('as-of').textContent = t('Stanje evidencije','Records checked')+' · '+dateLabel(data.date);
    render();
  } catch {
    byId('summary').textContent = t('Pregled se nije učitao. Osvježi stranicu za ponovni pokušaj.','Could not load the records. Refresh the page to try again.');
  }
})();
