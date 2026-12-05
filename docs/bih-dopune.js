// Confirmed additions are loaded before the ranking and coverage views.
(() => {
  const finishes = typeof RC_ABROAD === 'undefined' ? [] : RC_ABROAD;
  const seen = new Set(finishes.filter(r => r.hom).map(r => r.km + '/' + r.hom));
  for (const ride of BIH_2026_DOPUNE) {
    const key = ride.km + '/' + ride.hom;
    if (!seen.has(key)) {
      finishes.push(ride);
      seen.add(key);
    }
  }
  if (!document.querySelector('[data-bih-coverage]') || !BIH_2026_DOPUNE.length) return;
  for (const main of document.querySelectorAll('main[data-bih-coverage]')) {
    const hr = main.lang === 'hr';
    const details = main.querySelectorAll(':scope > details');
    const calendar = details[0].querySelector('tbody');
    const table = details[1].querySelector('tbody');
    const keys = new Set(Array.from(table.rows, row => row.cells[3].textContent + '/' + row.cells[5].textContent));
    const riders = new Set(Array.from(table.rows, row => row.cells[2].textContent));
    const allRiders = new Set(Array.from(details[2].querySelector('tbody').rows, row => row.cells[0].textContent));
    let kilometres = 11200;
    for (const ride of BIH_2026_DOPUNE) {
      const key = ride.km + '/' + ride.hom;
      if (keys.has(key)) continue;
      keys.add(key);
      kilometres += ride.km;
      riders.add(ride.name);
      const row = table.insertRow();
      const [y, m, d] = ride.date.split('-');
      const date = hr ? Number(d) + '. ' + Number(m) + '. ' + y + '.' : ride.date;
      for (const value of [date, ride.town, ride.name, ride.km, ride.time]) row.insertCell().textContent = value;
      const link = document.createElement('a');
      link.href = ride.resultSource;
      link.textContent = ride.hom;
      row.insertCell().append(link);
      const entry = Array.from(calendar.rows).find(r => Array.from(r.cells[5].querySelectorAll('a')).some(a => a.href === link.href));
      if (entry) entry.cells[4].textContent = Number(entry.cells[4].textContent) + 1;
    }
    for (const rider of riders) allRiders.add(rider);
    const count = table.rows.length;
    const total = count + 5;
    const format = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, hr ? '.' : ',');
    const cards = main.querySelectorAll('.cards strong');
    cards[1].textContent = count;
    cards[2].textContent = format(kilometres);
    cards[1].nextElementSibling.textContent = hr ? 'potvrđeni završeci vozača iz Hrvatske' : 'confirmed Croatian brevet finishes';
    details[1].querySelector('summary').textContent = (hr ? 'Potvrđeni završeci na brevetima' : 'Confirmed brevet finishes') + ' (' + count + ')';
    const section = main.querySelector(':scope > section:last-child');
    section.querySelector('p').textContent = hr
      ? 'Breveti · ' + riders.size + ' vozača iz Hrvatske. S ultra vožnjama · ' + allRiders.size + ' vozača, ' + total + ' završetaka i ' + format(kilometres + 6100) + ' km. Herceg Novi i Šćepan Polje imaju start u Crnoj Gori i organizatora iz BiH.'
      : 'Brevet riders from Croatia · ' + riders.size + '. Including ultra rides · ' + allRiders.size + ' riders, ' + total + ' finishes and ' + format(kilometres + 6100) + ' km. Herceg Novi and Šćepan Polje start in Montenegro and are included by organiser country.';
  }
})();

// Add the same reporting action to individual results on the standalone coverage page.
for (const main of document.querySelectorAll?.('main[data-bih-coverage]') || []) {
  const sections = main.querySelectorAll(':scope > details');
  const addColumn = (section, readRide) => {
    const table = section.querySelector('table');
    const heading = document.createElement('th');
    heading.scope = 'col';
    heading.textContent = main.lang === 'hr' ? 'Ispravak' : 'Correction';
    table.tHead.rows[0].append(heading);
    const numberHeader = document.createElement('th');
    numberHeader.scope = 'col';
    numberHeader.textContent = main.lang === 'hr' ? 'R. br.' : 'No.';
    table.tHead.rows[0].prepend(numberHeader);
    for (const row of table.tBodies[0].rows) {
      const ride = readRide(row);
      row.insertCell().innerHTML = resultFixButton(ride);
      row.insertCell(0).textContent = (row.sectionRowIndex + 1) + '.';
    }
  };
  addColumn(sections[1], row => {
    const [day, town, name, km, time, number] = Array.from(row.cells, cell => cell.textContent.trim());
    return {name, date:day, title:'BRM '+km+' km '+town, km, time, hom:number === '—' ? '' : number,
      resultSource:row.cells[5].querySelector('a')?.href};
  });
  addColumn(sections[2], row => ({
    name:row.cells[0].textContent, title:'B-HARD 2026 · '+row.cells[1].textContent, year:2026,
    km:1220, time:row.cells[2].textContent, resultSource:sections[2].querySelector('p a')?.href
  }));
}
