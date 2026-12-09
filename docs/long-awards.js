// The personal log and the published directory have independent ride records and period choices.

function longAwardSource() {
  if (seasonUsingPublic()) {
    const key = hrRiderName(state.prefs.statisticsRider).toLocaleLowerCase('hr');
    return personalDirectory().riders.get(key)?.rides || [];
  }
  return completed().filter(valid).map(event => {
    const entry = rec(event);
    return {
      date:event.date, kind:event.type, km:awardKm(event), title:event.eventName || event.lrmName || event.name || event.t,
      country:event.c, hom:entry.hom, elev:entry.elev ?? event.elev, url:event.page
    };
  });
}

function longAwardKind(ride) {
  if (ride.nonAcpSource || (ride.date && ride.date>today) ||
      [ride.time,ride.status].some(value => /^(?:DNF|DNS|DQ|DSQ|OTL)$/i.test(String(value || '').trim()))) return '';
  if (ride.kind==='perm') {
    // The historic ACP Randonneur division is identified in the published SR certificates.
    if (ride.date && ride.date<='2022-10-31' && Number(ride.km)>=600 &&
        norm(ride.title).includes('super randonnee') && /-R-\d+$/i.test(ride.hom || '')) return 'sr';
    return '';
  }
  if (ride.kind==='lrm' && ride.km!=null && ride.km<1200) return '';
  if (ride.kind==='fleche' && (ride.organizerCountry || ride.country)==='FR' && !norm(ride.title).includes('velocio')) return '';
  return ['brm','lrm','pbp','fleche'].includes(ride.kind) ? ride.kind : '';
}

function longAwardEvidence(ride) {
  if(ride.publishedFinishProof===true)return true;
  const certificate = String(ride.hom || ride.acpHom || '').trim();
  if (certificate && !/^[-–—]+$/.test(certificate)) return true;
  // PBP results can prove a finish by elapsed time without publishing a certificate number.
  if (ride.kind==='pbp') return !!ride.resultSource && /^\d{1,3}:[0-5]\d(?::[0-5]\d)?$/.test(ride.time || '');
  // Some ACP team lists give the team and its distance without individual certificates.
  return ride.kind==='fleche' && !!ride.team && [ride.source,ride.resultSource,ride.acpSource]
    .some(source => /^https:\/\/(?:www\.)?audax-club-parisien\.com\//i.test(source || ''));
}

function suggestedLongStart(rides, years) {
  const candidates = rides.filter(longAwardKind);
  let dates = candidates.filter(r => r.date && longAwardEvidence(r)).map(r => r.date);
  if (!dates.length) {
    // Use the reported year to open a useful window without assigning a start date to the ride.
    dates = candidates.map(r => r.date || (r.year && r.year+'-01-01')).filter(date => date && date<=today);
  }
  if (!dates.length) return period(today,-years);
  dates.sort();
  const recent = period(today,-years);
  const cutoff = dates.at(-1)<recent ? period(dates.at(-1),-years) : recent;
  return dates.find(date => date>=cutoff);
}

function setLongAwardStart(target, start) {
  if (seasonUsingPublic()) {
    state.prefs.longAwardPeriods ??= {};
    state.prefs.longAwardPeriods[state.prefs.statisticsRider+'|'+target] = start;
  } else state.prefs[target===5000?'r5Start':'r10Start'] = start;
  save();
}

function suggestLongPeriod(years) {
  setLongAwardStart(years===4 ? 5000 : 10000, suggestedLongStart(longAwardSource(),years));
  renderOther();
}

function longAwardAssessment(rides, target, start, years) {
  const ordinaryEnd = period(start,years);
  const extendedEnd = period(start,years+2);
  const extension = rides.some(r => r.date?.startsWith('2019-') && r.date>=start && r.date<=extendedEnd &&
    longAwardKind(r)==='pbp' && longAwardEvidence(r));
  const end = extension ? extendedEnd : ordinaryEnd;
  const included = [], pending = [];
  for (const ride of rides) {
    const kind = longAwardKind(ride);
    if (!kind) continue;
    if (!ride.date) {
      const yr = String(ride.year || '');
      if (yr>=start.slice(0,4) && yr<=end.slice(0,4) && yr<=today.slice(0,4))
        pending.push({ride,reason:t('Nedostaje datum starta','Start date missing')});
      continue;
    }
    if (ride.date<start || ride.date>end) continue;
    if (!longAwardEvidence(ride)) {
      pending.push({ride,reason:t('Nedostaje potvrda homologacije','Homologation needs confirmation')});
      continue;
    }
    const km = kind==='pbp' ? 1200 : Number(ride.km);
    if (!(km>0) && kind!=='fleche') {
      pending.push({ride,reason:t('Nedostaje udaljenost','Distance missing')});
      continue;
    }
    included.push({ride,kind,km:km>0 ? km : null});
  }
  included.sort((a,b) => a.ride.date.localeCompare(b.ride.date));
  const brm = included.filter(row => row.kind==='brm');
  const mountain = brm.find(row => row.km===600 && Number(row.ride.elev)>=8000);
  const need = target===5000 ? 1 : 2;
  const requirements = [200,300,400,600,1000].map(distance => ({
    label:'BRM '+fmt(distance)+' km', need,
    count:brm.filter(row => row.km===distance && (target===5000 || row!==mountain)).length
  }));
  for (const [kind,label] of [['pbp','Paris–Brest–Paris'],['fleche','Flèche']])
    requirements.push({label,need:1,count:included.filter(row => row.kind===kind).length});
  if (target===10000) requirements.push(
    {label:'LRM '+fmt(1200)+'+ km ('+t('izvan PBP-a','other than PBP')+')',need:1,count:included.filter(row => row.kind==='lrm').length},
    {label:t('Dodatni BRM 600 km s najmanje 8.000 m uspona','Additional 600 km BRM with at least 8,000 m of climbing'),need:1,count:mountain ? 1 : 0}
  );
  const km = Math.round(included.reduce((sum,row) => sum+(row.km || 0),0)*100)/100;
  return {end,extension,included,pending,requirements,km,
    unknownClimb:target===10000 && !mountain && brm.some(row => row.km===600 && row.ride.elev==null)};
}

function longAwardList(entries, pending=false) {
  const headers = [t('Datum','Date'),t('Vožnja','Ride'),'km',t('Broj / dokaz','Number / evidence')];
  if (pending) headers.push(t('Za provjeru','To verify'));
  const rows = entries.map(({ride,kind,km,reason}) => {
    const source = rcRideSource(ride);
    const number = seasonUsingPublic() ? publicResultStatus(ride) : ride.hom || ride.acpHom;
    const label = number || (source.kind==='result' ? t('Završna lista','Finish list') : '');
    const name = (kind==='sr' ? 'Super Randonnée' : typeName(ride.kind))+' · '+ride.title;
    const distance = pending ? ride.km : km;
    const row = [ride.date ? esc(fullDate(ride.date)) : esc(ride.year),esc(name),
      distance>0 ? fmt(distance) : '—',label ? (link(source.url,label) || esc(label)) : rcRideSourceCell(ride)];
    if (pending) row.push(esc(reason));
    return row;
  });
  return hrTable(headers,rows,{numbered:true,mobileLabels:true,layout:'long-award'});
}

function longAward(target, personalStart, years, rides) {
  const start = seasonUsingPublic()
    ? state.prefs.longAwardPeriods?.[state.prefs.statisticsRider+'|'+target] || suggestedLongStart(rides,years)
    : personalStart;
  const {end,extension,included,pending,requirements,km,unknownClimb} = longAwardAssessment(rides,target,start,years);
  const remaining = Math.max(0, Math.round((target-km)*100)/100);
  const missing = requirements.filter(req => req.count<req.need).map(req => (req.need-req.count)+' × '+req.label);
  if (remaining) missing.unshift(fmt(remaining)+' km');
  const distanceNote = included.some(row => row.km===null)
    ? '<p class="subtle">'+t('Za potvrđeni Flèche još nedostaje ostvarena kilometraža ekipe.','The confirmed Flèche is awaiting its team distance.')+'</p>' : '';
  return '<section class="panel long-award" id="r'+target+'" data-long-award="'+target+'"><div class="medal-progress-head"><h3>Randonneur '+target+'</h3>'+medalGallery.thumbnail('r'+target)+'</div>'+
    (seasonUsingPublic() ? '<p>'+esc(state.prefs.statisticsRider)+'</p>' : '')+
    field(t('Početak razdoblja','Period start'),input(target===5000?'r5Start':'r10Start',start,'date'))+
    btn(target===5000?'suggestR5':'suggestR10',t('Predloži razdoblje','Suggest period'))+
    '<p class="subtle">'+esc(fullDate(start))+' – '+esc(fullDate(end))+
    (extension ? ' · '+t('produljenje za završeni PBP 2019.','extension for finishing PBP 2019') : '')+'</p>'+
    '<b data-award-km>'+fmt(km)+' / '+fmt(target)+' km</b>'+progress(km,target)+
    '<h4>'+t('Što još nedostaje','Still needed')+'</h4>'+
    (missing.length ? '<ul>'+missing.map(item => '<li>'+esc(item)+'</li>').join('')+'</ul>' :
      '<p>'+t('Prema evidentiranim vožnjama svi su uvjeti ispunjeni.','All requirements are met by the recorded rides.')+'</p>')+
    (unknownClimb ? '<p class="subtle">'+t('Za provjeru brdskog uvjeta nedostaje podatak o usponu na evidentiranom BRM-u 600 km.','A recorded 600 km BRM is missing climbing data for the mountain requirement.')+'</p>' : '')+
    distanceNote+'<details><summary>'+t('Uračunate vožnje','Counted rides')+' ('+fmt(included.length)+')</summary>'+
    (included.length ? longAwardList(included) : '<p>'+t('U ovom razdoblju nema potvrđenih vožnji.','No confirmed rides in this period.')+'</p>')+'</details>'+
    (pending.length ? '<details><summary>'+t('Za provjeru','To verify')+' ('+fmt(pending.length)+')</summary>'+longAwardList(pending,true)+'</details>' : '')+
    '<div class="actions"><button type="button" class="primary" '+(seasonUsingPublic() && hrStats.loading && !hrStats.feed ? 'disabled ' : '')+'data-medal-request="'+target+'">'+srRequestLabel()+'</button></div>'+
    link('https://www.audax-club-parisien.com/en/our-organizations/randonneur-'+target+'-en/',t('Službena pravila ACP','Official ACP rules'))+'</section>';
}
