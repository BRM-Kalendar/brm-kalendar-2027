'use strict';

const homeTowns = {
  BA: ['Brčko','Čović Polje','Šćepan Polje','Gradiška','Laktaši','Orašje','Plužine','Šamac','Tešanj'],
  HR: ['Čakovec','Đakovo','Gračac','Ivanić-Grad','Jurovčak','Križevci','Otočac','Varaždin','Zaprešić','Županja','Županja (Gravel)'],
  HU: ['Fonyód','Kaposvár','Mosonmagyaróvár','Mátrafüred','Szekszárd'],
  MK: ['Štip','Kočani','Kičevo','Kruševo','Gevgelija','Radoviš'],
  ME: ['Plužine','Šćepan Polje'],
  RS: ['Čačak','Kruševac','Pančevo','Šabac','Bačka Palanka','Bečej','Vrnjačka Banja','Inđija','Niš','Požega','Vršac'],
  SI: ['Črnomelj','Domžale','Krško','Sežana','Šentjur','Žalec','Ajdovščina','Hodoš','Prvačina','Semič','Škofja Loka'],
  DE: ['Liptovský Mikuláš','Turčianske Teplice','Gießen','Köln','München','Schönkirchen','Tübingen'],
  SK: ['Komárno','Štúrovo','Liptovský Mikuláš','Turčianske Teplice'],
  MD: ['Chișinău'],
  RO: ['București','Buzău','Făgăraș','Iași','Târgu Mureș','Valea Lungă','Valea Lungă (Dâmbovița)'],
  ES: ['San Sebastián','Sant Feliu de Llobregat'],
  FR: ['Aurillac','Argelès-sur-Mer','Bordères-sur-l’Échez','Bellerive-sur-Allier','Blaincourt-lès-Précy',
       'Caudan','Challans','Canéjan','Castanet-Tolosan','Colleville-Montgomery','Courville-sur-Eure',
       'Dunkerque','Épinal','Ernée','Flins-sur-Seine','Fontaine-les-Grès','Gap','Gières','Gillonnay',
       'Hérouville-Saint-Clair',"L’Étoile","L'Isle-d'Abeau",'Laloubère','Laval','Le Horps','Lisle-sur-Tarn',
       'La Roche-sur-Yon','Le Perreux-sur-Marne','Les Essarts-le-Roi','Loire-Authion','L’Hermitage',
       'Mayenne','Méaulte','Messia-sur-Sorne','Montauban-de-Bretagne','Montigny-le-Bretonneux',
       'Montlaur-en-Diois','Nans-les-Pins','Plonéis','Pluguffan (29)','Roanne','Séméac','Sablé-sur-Sarthe',
       'Saint-Bonnet-de-Mure','Saint-Nazaire','Saint-Sébastien-sur-Loire','Sauvigny-les-Bois','Thouaré-sur-Loire',
       'Verberie','Vesoul Lac de Vaivre',"Vallon-Pont-d'Arc",'Bollène'],
  GB: ['Cardiff','Upcycle Café, Chepstow'],
  IT: ['Roma (RM)','Piana di Monte Verna (CE)','San Lorenzo al Mare (IM)','San Marco dei Cavoti (BN)',"Sant’Alessio con Vialone (PV)",'Terzo di Aquileia (UD)'],
  AU: ['Fremantle','Wangaratta'], UY: ['Chuy'], VN: ['Vũng Tàu']
};
const townKey = text => text.trim().toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/đ/g,'dj').replace(/’/g,"'").replace(/[-‐‑–]/g,' ').replace(/\s+/g,' ');
const homeAliases = new Map();
for (const [c,names] of Object.entries(homeTowns)) {
  for (const name of names) {
    homeAliases.set(c+'|'+townKey(name),name);
    if (/đ/i.test(name)) homeAliases.set(c+'|'+townKey(name.replace(/đ/gi,'d')),name);
  }
}
for(const [country,original,corrected] of [
  ['FR','BORDERES SUR ECHEZ','Bordères-sur-l’Échez'],['FR','Fontaine Les Grés','Fontaine-les-Grès'],
  ['FR','Ouistreham-Reva bella','Ouistreham-Riva-Bella'],['FR','Gillonay','Gillonnay'],
  ['IN','Mumbai, Maharastra','Mumbai, Maharashtra'],['IE','Ballicollig','Ballincollig'],
  ['IE','Kilmuckrdge','Kilmuckridge'],['ES','Camrils','Cambrils']
])homeAliases.set(country+'|'+townKey(original),corrected);

// Official IDs and organizer corrections refer to the unmodified feed contact.
// Only match reviewed full names, scoped by organizing country. Never reverse
// an unknown contact, a club name or a personal entry based on capitalization.
const contactAliases=new Map();
const contactKey=(c,name)=>c+'|'+townKey(name.replace(/,/g,' '));
function calendarContact(e){
  const raw=e.p||'';
  if(!raw||e.id?.startsWith('own:'))return raw;
  return contactAliases.get(contactKey(e.c,raw))||raw.trim().replace(/\s+/g,' ');
}
function addContact(country,name,other){
  contactAliases.set(contactKey(country,name),name);
  if(other)contactAliases.set(contactKey(country,other),name);
}
const knownContacts={
  BA: ['Nikica Atlagić','Branka Bobić','Radovan Brčin','Ninoslav Dobrijević','Tunjo Dominković',
       'Nemanja Keser','Aleksandar Kojić','Mensur Krdžalić','Stevan Medić','Saša Šarenac',
       'Živko Savić','Željko Vrbovčan','Jovan Živković'],
  RS: ['Amir Zahirović','Boris Stefanović','Dalibor Ivković','David Buzgo','Dragan Trkulja',
       'Dragiša Glišić','Igor Jerosimović','Igor Pralica','Marko Herman','Miloš Bekrić',
       'Miloš Milunović','Natalija Popović','Nenad Pekić','Predrag Cvetković','Rastko Grujić',
       'Siniša Alačević','Vladimir Jovanović','Zoran Kačavenda'],
  HR: ['Boris Brezović','Damir Šipek','Dario Matanić','Igor Prevendar','Ivan Maričić','Ivan Perak',
       'Ivana Štukelj','Ivica Arbanas','Krešimir Brleković','Ksenija Oletić','Mario Greč','Marko Banac',
       'Milan Špehar','Nedeljko Pelarini','Nikola Tojčić','Ozren Komlenac','Petar Gerstman','Ratko Štibrić',
       'Renato Majić','Renato Tučkorić','Roman Avdagić','Siniša Babić','Tijana Čižmek','Tomislav Nuić',
       'Vjekoslav Ditrih','Zoran Filipović'],
  SI: ['Ahmet Alić','Andrej Zaman','Damjan Zupanc','Matej Činkole','Rok Popovič'],
  MK: ['Igor Talevski'], HU: ['Attila Báthori','Béla Kuzler','Miklós Hubai'], AT: ['Ferdinand Jung'],
  SK: ['Štefan Polák'], LT: ['Robertas Garalevičius'], CZ: ['Tomáš Vitvar'],
  DE: ['Björn Lenhard','Jörg Kurzke'], BG: ['Dimitar Balanski'],
  JP: ['Akihiko Tsumura','Tsukasa Bando'], KH: ['Sadasopheak Chhoun'], US: ['Dan Driscoll','Hamid Akbarian'],
  UA: ['Oleh Bilyi','Oleksandr Chernovalov','Andrey Dvulichanskiy','Oleksandr Halkin','Dmytro Lozovitskiy'],
  BE: ['Stef Bastiaansen','Stijn Bernaerdt','Kris Boonefaes','Miguel Brichant','Karel Brockhoven',
       'Sven Coryn','Alain Darville','Max De Bruyne','Steve De Ridder','Thierry Degueldre','Jean-Pierre Delbart',
       'Peter Demonie','Gianni Dumarey','Wouter Eeckhout','Lieven Eggermont','Marcel Fieremans','Laurent Goffin',
       'Arnaud Khramaz','Christian Laitat','Franck Leruse','Herman Loos','Maikel Lybaert','Serge Marist',
       'Bart Moeyersons','John Partington','Peter Pillen','Julien Prinsier','Wendy Robert','Adrien Sacchi',
       'Jeroen Spinhoven','Luc Thienpont','Arlindo Van Damme','Alain Van Hove','Harry Vanheuckelom'],
  IT: ['Rinaldo De Salvador','Enrico Fontana','Alessandro Galloni','Paolo Marrucci','Stefano Nadalin',
       'Giancarlo Perini','Francesco Petrizzo','Alessandro Caldarella','Corrado Agnoletto','Davide Tortorella',
       'Domenico Bartolomucci','Ettore Pagani','Flavio Camozzi','Giovanni Scannaliato','Lanfranco Marrella',
       'Lino Gregori','Marco Corso','Maurizio Biletta','Nazareno Mangiameli','Roberto Rosa','Giuseppe Gallina',
       'Luca Giordano','Maurizio Anselmi','Paolo Cavalieri'],
  RO: ['Aurelian Centea','Ciprian Giurgiu','Cristian Manaila','Ferenc Vajai','Gheorghita Iacob','Iulian Ene','Paul Popa'],
  ES: ['Domingo Santos','Raúl García'],
  FR: ['Franck Arnoux','Bernard Aussillou','Alphonse Lopez','Davy Baudelet','Alain Beaupied','Maxime Beffy',
       'Jérôme Begon','Jean-François Bellugue','Christian Bessonneau','Claude Bourdais','Michel Brault',
       'Pascal Bride','Anaïs Brossard','Bruno Baronnet','Michael Barre','Hervé Baudon','Michael Bergeron',
       'Florian Biraud','Roger Branche','Eric Broust','Gilles Capon','Gilbert Cassegrain','Laurent Catrix',
       'Christian Colombe','Pascal Cuvellier','Eliane Charveys','Christophe Bournac','Patrick Crochu',
       'Vincent De Laharpe','Jean-Pierre Delaforge','Franck Delattre','Dominique Deloffre','Christian Deniel',
       'Hugues Desmettre','Cédric Destouches','Joël Digaud','Philippe Douard','Bernard Dousset','Olivier Drouin',
       'Pascal Dubuy','Yves Dazema','Patrice Dhumes','Fabrice Corteville','Geneviève Faburel','Fabien Grelier',
       'Pierre Fontaine','François Flandre','Christophe Garaix','Gérard Gauthier','Gilles Gautron','Stéphane Gibon',
       'François Goas','Guillaume Godard','David Gueant','Jean-François Guichard','Gauthier Harang',
       'Jean-Yves Henry','Marc Hubert','Philippe Hue','Philippe Immelé','Mickael Juignet','Sébastien Julian',
       'Vincent-Xavier Jumel','Lionel Jacquot','Jean-Charles Dho','Jean-Claude Augay','Jean-Luc Nelphe',
       'José Navas','Claude Jégu','Béatrice Lafont','Loïc Lamouller','Elisabeth Lavaill','Claude Le Brenn',
       'Mathieu Le Corre','François Le Mauff','Stéphane Leclercq','Patrick Lecomte','Patrice Legal','Guy Legalais',
       'Didier Longuet','Roger Louvet','Jacky Loyer','Michaël Lurel','Jean-Philippe Letourneur','Saint-Clair Maclet',
       'Christian Molin','André Moreau','Dominique Myotte Duquet','Eric Merle','Aurélien Mesguich','Mickael Thellier',
       'Dominique Morin','François Mouezy','Joël Mégard','Nicolas Guihal','Hervé Nouvel','Vincent Oscuro',
       'Eric Percheron','Jacques Pilvesse','Pascal Piton','Thierry Poupault','Patrick Prevost','Gérald Paillard',
       'Patrick Chretien','Patrick Garnier','Jean-Yves Péran','Gérald Razier','Cedric Remond','Damien Roirand',
       'Thierry Rousselet','Richard Remaud','Dominique Richonnet','Patrice Rousseau','Didier Roy','Didier Salaun',
       'Raymond Sanz','Denis Scala','Jean-Yves Sergent','Soizic Coudiere','Jacques Thailly','Jean-Louis Verscheure',
       'Laurent Valgrésy','Yves Carrier','Yves Nevissas','Yvon Le Coarer']
};
for(const [country,names] of Object.entries(knownContacts)){
  for(const name of names){
    const space=name.indexOf(' ');
    addContact(country,name,name.slice(space+1)+' '+name.slice(0,space));
  }
}
addContact('DE','Björn Lenhard','Bjoern Lenhard');
addContact('IT','Claudio Maria Fusto','Fusto Claudio Maria');
addContact('IT','Fulvio Antonio Gambaro');
addContact('US','John Lee Ellis');
addContact('VN','Thi Bang Chau Nguyen');
addContact('ES','José Manuel Ballarin');
addContact('RO','Bogdan Nicolae Tui');
addContact('RO','Cristian Eusebiu Borcea');
addContact('RO','Ionut Catalin Bogdan');
addContact('RO','Norbert Levente Csanyi');
addContact('FR','Olivier Poulenard / Xavier Touzard');
addContact('FR','Jean-Jacques Raffi / Julien Calle','RAFFI Jean-JacquesCALLE Julien');
let homeLimit=3, homeResultKey='';
const homeWideScreen = matchMedia('(min-width: 721px)');
const homeChartPanel = document.getElementById('homeChart');
homeChartPanel.open = homeWideScreen.matches;
homeWideScreen.addEventListener('change', event => { homeChartPanel.open = event.matches; });

function homeChart(baseRides, visibleRides, selected) {
  const months=new Set(baseRides.map(e=>e.date.slice(0,7)));
  if (selected) months.add(selected);
  const available=[...months].sort();
  const chartMonths=selected ? [selected] : available;
  const countries=Object.keys(meta).filter(c=>REGION.has(c)), monthCounts=new Map(), totals={};
  for (const ride of visibleRides) {
    const m=ride.date.slice(0,7), bucket=monthCounts.get(m)||{total:0};
    bucket.total++;bucket[ride.c]=(bucket[ride.c]||0)+1;monthCounts.set(m,bucket);
    totals[ride.c]=(totals[ride.c]||0)+1;
  }
  const peak=Math.max(1,...Array.from(monthCounts.values(),v=>v.total));
  $('bars').innerHTML=chartMonths.map(m=>{
    const bucket=monthCounts.get(m)||{total:0};
    const breakdown=countries.filter(c=>bucket[c]).map(c=>country(c)+' '+bucket[c]);
    const title=[monthName(m),String(bucket.total),...breakdown].join(' · ');
    const parts=countries.filter(c=>bucket[c]).map(c=>'<span style="flex:'+bucket[c]+';background:'+meta[c][1]+'"></span>').join('');
    return '<button class="home-bar" data-m="'+m+'" aria-pressed="'+(m===selected)+'" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+
      '<span class="home-plot"><b>'+bucket.total+'</b><span class="home-stack" style="height:'+(75*bucket.total/peak)+'%">'+parts+'</span></span>'+
      '<span>'+esc(short()[Number(m.slice(5))-1])+'</span><small>'+m.slice(0,4)+'</small></button>';
  }).join('');
  $('legend').innerHTML=countries.map(c=>'<span><i class="dot" style="background:'+meta[c][1]+'"></i>'+esc(country(c))+' <b>'+(totals[c]||0)+'</b></span>').join('');
  $('homeBreakdown').textContent=(selected?monthName(selected):t('Svi mjeseci','All months'))+' · '+Object.values(totals).reduce((a,b)=>a+b,0);
  $('homeMonth').innerHTML=opt('',t('Svi mjeseci','All months'),selected)+available.map(m=>opt(m,monthName(m),selected)).join('');
}

function homeList(rides) {
  const key=JSON.stringify([selectedYear,month,query,[...countries],[...distances],onlyOpen,onlyChanges,sort,surface,past,maxElev]);
  if (key!==homeResultKey) {homeLimit=3;homeResultKey=key;}
  if (!rides.length) return eventList(rides);
  const showing=rides.slice(0,homeLimit);
  return '<h2 class="home-list-title">'+(past?t('Vožnje','Rides'):t('Predstojeće vožnje','Upcoming rides'))+'</h2>'+
    '<div class="home-cards">'+showing.map(e=>card(e)).join('')+'</div>'+
    (showing.length<rides.length?btn('homeMore',t('Prikaži još vožnji','Show more rides')):'');
}

function homePlanButton(e) {
  const s=status(e);
  if (s==='planned'||s==='registered') return '<button type="button" class="tool in-plan" data-tab="plan">'+t('U Mojem planu','In my plan')+'</button>';
  if (s==='done') return '';
  return btnFor(e,'home-plan',t('Dodaj u Moj plan','Add to my plan'));
}

function homeCalendarHeader() {
  $('homeChartLabel').textContent=t('Grafikon vožnji po mjesecima i državama','Rides by month and country');
  $('homeChartHint').textContent=t('Odaberi mjesec za prikaz vožnji. Ponovni odabir vraća sve mjesece.','Select a month to filter rides. Select it again to see all months.');
  $('homeFiltersLabel').textContent=t('Filtri','Filters');
  $('homeMonthLabel').textContent=t('Mjesec','Month');
  $('homeSearchLabel').textContent=t('Pretraži vožnje','Search rides');
}

function renderActiveFilters() {
  const box = $('activeFilters');
  const filters = [];
  if (month) filters.push(['month', '', monthName(month)]);
  for (const c of countries) filters.push(['country', c, country(c)]);
  for (const d of distances) filters.push(['distance', d, d === 'lrm' ? 'LRM 1200+' : d === 'fleche' ? 'Flèche' : d+' km']);
  if (onlyOpen) filters.push(['open', '', t('Prijave otvorene','Entries open')]);
  if (onlyChanges) filters.push(['changes', '', t('Novi, izmijenjeni i otkazani','New, changed and cancelled')]);
  if (surface) filters.push(['surface', '', {road:t('Cesta','Road'),gravel:'Gravel',unknown:t('Nepoznata podloga','Unknown surface')}[surface]]);
  if (maxElev) filters.push(['elevation', '', t('Uspon do ','Elevation up to ')+fmt(maxElev)+' m']);
  if (past) filters.push(['past', '', t('Uključene protekle vožnje','Past rides included')]);
  box.hidden = !filters.length;
  box.setAttribute('aria-label', t('Aktivni filtri','Active filters'));
  box.innerHTML = filters.map(([kind,value,label]) =>
    '<button type="button" data-remove-filter="'+kind+'" data-value="'+esc(value)+'" aria-label="'+
    esc(t('Ukloni filtar ','Remove filter ')+label)+'">'+esc(label)+' <span aria-hidden="true">×</span></button>').join('');
}

document.getElementById('activeFilters').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-filter]');
  if (!button) return;
  const index = Array.from(button.parentElement.children).indexOf(button);
  switch (button.dataset.removeFilter) {
    case 'month': month=''; break;
    case 'country': countries.delete(button.dataset.value); break;
    case 'distance': distances.delete(button.dataset.value); break;
    case 'open': onlyOpen=false; break;
    case 'changes': onlyChanges=false; break;
    case 'surface': surface=''; break;
    case 'elevation': maxElev=''; break;
    case 'past': past=false; break;
  }
  renderCalendar();
  const buttons = $('activeFilters').children;
  (buttons[Math.min(index, buttons.length-1)] || $('search')).focus({preventScroll:true});
});
