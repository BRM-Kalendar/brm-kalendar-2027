/* Season planning. Confirmed results and calendar selections are independent. */
const seasonView = {compare:new Set(), requirement:null, area:'', limit:20, planYear:'', pbpYear:''};

function seasonRegistration(e) {
  if (isCancelled43(e)) return t('Otkazan','Cancelled');
  const labels = {
    open:t('Otvorene','Open'), closed:t('Zatvorene','Closed'), full:t('Popunjeno','Full'),
    deadline:t('Rok je prošao','Deadline passed'), announced:t('Najavljene','Announced'),
    link:t('Objavljena izravna poveznica','Direct entry link published'),
    shared:t('Objavljen zajednički obrazac','Shared entry form published'),
    unknown:t('Nema potvrde','Unconfirmed')
  };
  return labels[registrationState(e)];
}

function seasonComparePick(e) {
  const picked=seasonView.compare.has(e.id);
  return '<label class="season-pick"><input type="checkbox" data-season-pick="'+esc(e.id)+'" '+
    (picked?'checked ':'')+(!picked && seasonView.compare.size>=3?'disabled ':'')+'>'+t('Za usporedbu','Compare')+'</label>';
}

function seasonCompareBar() {
  const bar=$('season-bar');
  for(const id of seasonView.compare) if(!official.some(e=>e.id===id)) seasonView.compare.delete(id);
  bar.hidden=!['calendar','international'].includes(tab) || !seasonView.compare.size;
  if (bar.hidden) return;
  const n=seasonView.compare.size;
  bar.innerHTML='<span role="status">'+t('Odabrano za usporedbu','Selected to compare')+' <b>'+n+' / 3</b></span>'+
    '<button class="primary" data-season-compare '+(n<2?'disabled':'')+'>'+t('Usporedi brevete','Compare brevets')+'</button>'+
    btn('season-clear',t('Poništi odabir','Clear selection'));
}

function seasonCompareTable() {
  const rides=[...seasonView.compare].map(id=>official.find(e=>e.id===id)).filter(Boolean);
  const fields=[
    [t('Datum','Date'),e=>fullDate(e.date)+(e.time?' · '+e.time:'')],
    [t('Mjesto starta','Start'),e=>[displayTown(e),e.startLocation,country(e.c)].filter(Boolean).join(' · ')],
    [t('Duljina','Distance'),e=>dm(e)],
    [t('Objavljeni uspon','Published ascent'),e=>e.elev==null?t('Nije objavljen','Not published'):fmt(e.elev)+' m'],
    [t('Stanje prijava','Entry status'),seasonRegistration],
    [t('Rok prijave','Entry deadline'),e=>e.regClose?deadlineLabel(e):'—']
  ];
  return '<div class="season-scroll"><table class="season-table"><thead><tr><th scope="col">'+t('Podatak','Field')+'</th>'+
    rides.map(e=>'<th scope="col">'+esc(e.eventName||e.lrmName||e.t)+'</th>').join('')+'</tr></thead><tbody>'+
    fields.map(([label,read])=>'<tr><th scope="row">'+label+'</th>'+rides.map(e=>'<td>'+esc(read(e))+'</td>').join('')+'</tr>').join('')+
    '<tr><th scope="row">'+t('Organizator','Organiser')+'</th>'+rides.map(e=>'<td>'+link(org(e),club(e))+'</td>').join('')+'</tr></tbody></table></div>';
}

function seasonUsingPublic() {
  return !!state.prefs.statisticsRider && state.prefs.seasonSource==='published';
}

function seasonSourceControl() {
  const published=state.prefs.seasonSource==='published';
  const choices=[['log',t('Moja evidencija','My log')],['published',t('Objavljeni rezultati','Published results')]];
  const source='<div class="panel">'+field(t('Rezultati za planiranje SR, RC12 i PBP','Results for SR, RC12 and PBP planning'),
    sel('season-source',choices,published?'published':'log'))+'</div>';
  if (!published) return source;
  const key=hrRiderName(state.prefs.statisticsRider||'').toLocaleLowerCase('hr');
  return source+personalRiderPicker(personalDirectory().riders.get(key));
}

function seasonAwardResults() {
  if (!seasonUsingPublic()) return completed().filter(valid);
  hrLoad();
  const person=personalDirectory().riders.get(hrRiderName(state.prefs.statisticsRider).toLocaleLowerCase('hr'));
  return (person?.rides||[]).filter(r=>r.hom && r.date && r.date<=today)
    .map(r=>({date:r.date,k:r.km,type:r.kind,c:r.country,title:r.title,hom:r.hom,originalDate:r.originalDate,rc12Month:r.rc12Month}));
}

function seasonRcStatuses(monthsToCheck) {
  if (!seasonUsingPublic()) return monthsToCheck.map(rcMonthStatus);
  const covered=new Set(seasonAwardResults().filter(e=>['brm','lrm','pbp'].includes(e.type) && e.k>=200)
    .map(e=>rc12RideMonth(e.date,e.type,e.originalDate,e.rc12Month)));
  return monthsToCheck.map(m=>covered.has(m)?'brm':'none');
}

function seasonMissingButton(kind,value,label) {
  return '<button class="season-find" data-season-kind="'+kind+'" data-season-value="'+esc(value)+'">'+
    esc(t('Pronađi','Find')+' · '+label)+'</button>';
}

function seasonEligible(e,req) {
  if (!e || e.date<today || e.organizerAnnounced || isCancelled43(e) || BRMChanges.kind(e)==='cancelled') return false;
  if (['closed','full','deadline'].includes(registrationState(e)) && !['planned','registered'].includes(status(e))) return false;
  if (req.kind==='sr') return e.type==='brm' && e.k===Number(req.value) && e.date.slice(0,4)===String(state.prefs.srYear);
  if (req.kind==='rc12') return ['brm','lrm','pbp'].includes(e.type) && e.k>=200 && rcMonth(e)===req.value;
  const rules=PBP_RULES[seasonPbpYear()];
  return req.kind==='pbp' && !!rules && e.type==='brm' && e.k>=Number(req.value) && e.date>=rules.qualFrom && e.date<=rules.qualTo;
}

function seasonPbpYear() {
  return seasonView.pbpYear || pbpEdition()?.date.slice(0,4) || seasonPbpYears().at(-1) || '';
}
function seasonPbpYears() {
  return [...new Set([...Object.keys(PBP_RULES),...official.filter(e=>e.c==='FR' && majorKind(e)==='pbp').map(e=>e.date.slice(0,4))])].sort();
}
function seasonPbpYear() {
  return seasonView.pbpYear || pbpEdition()?.date.slice(0,4) || seasonPbpYears().at(-1);
}

function seasonSuggestionBody() {
  const req=seasonView.requirement;
  const allMatches=official.filter(e=>seasonEligible(e,req)).sort((a,b)=>a.date.localeCompare(b.date)||a.k-b.k||a.t.localeCompare(b.t));
  const places=[...new Set(allMatches.map(e=>e.c))].sort((a,b)=>country(a).localeCompare(country(b)));
  if (!places.includes(seasonView.area)) seasonView.area='';
  const matches=allMatches.filter(e=>!seasonView.area || e.c===seasonView.area);
  const summary=req.kind==='rc12'?'RC12 · '+monthName(req.value):req.kind==='sr'?'SR '+state.prefs.srYear+' · BRM '+req.value+' km':
    'PBP '+seasonPbpYear()+' · BRM ≥ '+req.value+' km';
  const empty=t('U dostupnom kalendaru nema budućeg termina za ovaj uvjet.','The available calendar has no upcoming ride for this requirement.');
  return '<p><strong>'+esc(summary)+'</strong></p>'+
    (places.length>1?field(t('Država organizatora','Organising country'),sel('season-area',[['',t('Sve države','All countries')],...places.map(c=>[c,country(c)])],seasonView.area)):'')+
    (matches.length?'<p>'+t('Broj odgovarajućih termina','Matching dates')+' · '+matches.length+'</p>':'<p role="status">'+empty+'</p>')+
    '<ul class="season-options">'+matches.slice(0,seasonView.limit).map(e=>{
      const s=status(e),saved=['planned','registered','done'].includes(s);
      return '<li><div><strong>'+esc(fullDate(e.date)+' · '+displayTown(e))+'</strong><br>'+esc(country(e.c)+' · '+dm(e)+' · '+seasonRegistration(e))+'</div>'+
        '<button class="tool" data-season-add="'+esc(e.id)+'" '+(saved?'disabled':'')+'>'+esc(saved?statusName(s):t('Dodaj u Moj plan','Add to my plan'))+'</button></li>';
    }).join('')+'</ul>'+(matches.length>seasonView.limit?btn('season-more',t('Prikaži još termina','Show more rides')):'');
}

function seasonDialogContent(title,body) {
  $('season-dialog').innerHTML='<div class="season-dialog-head"><h2 id="season-title">'+esc(title)+'</h2>'+
    btn('season-close',t('Zatvori','Close'))+'</div><div id="season-body">'+body+'</div><p role="status" id="season-feedback"></p>';
  if (!$('season-dialog').open) $('season-dialog').showModal();
}

function seasonPlanFilter(rides) {
  const years=[...new Set(rides.map(e=>e.date.slice(0,4)))].sort();
  if (!years.includes(seasonView.planYear)) seasonView.planYear='';
  return rides.length?field(t('Godina plana','Plan year'),sel('season-plan-year',[['',t('Sve godine','All years')],...years.map(y=>[y,y])],seasonView.planYear)):'';
}
function seasonPlannedRides(rides) {
  return rides.filter(e=>!seasonView.planYear || e.date.startsWith(seasonView.planYear));
}

document.addEventListener('change',ev=>{
  const x=ev.target;
  if (x.dataset.seasonPick) {
    const id=x.dataset.seasonPick;
    if (!x.checked) seasonView.compare.delete(id);
    else if (seasonView.compare.size<3) seasonView.compare.add(id);
    for (const box of document.querySelectorAll('[data-season-pick]')) {
      box.checked=seasonView.compare.has(box.dataset.seasonPick);
      box.disabled=!box.checked && seasonView.compare.size>=3;
    }
    seasonCompareBar();
  } else if (x.id==='season-area') {
    seasonView.area=x.value;seasonView.limit=20;
    $('season-body').innerHTML=seasonSuggestionBody();
    $('season-area')?.focus();
  } else if (x.id==='season-pbp-year' || x.id==='season-source' || x.id==='season-plan-year') {
    if (x.id==='season-pbp-year') seasonView.pbpYear=x.value;
    if (x.id==='season-source') {state.prefs.seasonSource=x.value;save();}
    if (x.id==='season-plan-year') seasonView.planYear=x.value;
    renderOther();
    $(x.id)?.focus({preventScroll:true});
  }
});

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if (!b) return;
  if (b.hasAttribute('data-season-compare')) {
    if (seasonView.compare.size>=2) seasonDialogContent(t('Usporedba breveta','Brevet comparison'),seasonCompareTable());
  } else if (b.id==='season-clear') {
    seasonView.compare.clear();render();
  } else if (b.id==='season-close') {
    $('season-dialog').close();
  } else if (b.dataset.seasonKind) {
    seasonView.requirement={kind:b.dataset.seasonKind,value:b.dataset.seasonValue};
    seasonView.area='';seasonView.limit=20;
    seasonDialogContent(t('Pronađi brevet koji mi nedostaje','Find a missing qualifying ride'),seasonSuggestionBody());
  } else if (b.id==='season-more') {
    seasonView.limit+=20;
    $('season-body').innerHTML=seasonSuggestionBody();
  } else if (b.dataset.seasonAdd) {
    const e=official.find(ride=>ride.id===b.dataset.seasonAdd);
    if (!seasonEligible(e,seasonView.requirement) || ['planned','registered','done'].includes(status(e))) return;
    state.records[e.id]={...rec(e),status:'planned'};
    save();
    b.textContent=statusName('planned');b.disabled=true;
    $('season-feedback').textContent=saveError?t('Vožnja je odabrana, ali je preglednik nije spremio.','Ride selected, but the browser could not save it.'):
      t('Dodano u Moj plan','Added to my plan')+' · '+fullDate(e.date)+' · '+e.t;
  }
});
