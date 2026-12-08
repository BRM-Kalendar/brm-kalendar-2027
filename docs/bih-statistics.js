const bihView={year:'2026',country:'BA',km:'',search:''};
const bihIsFinish=value=>/^\d+:\d\d$/.test(value);
function bihCondition(value){
  const conditions={'Čeka se lista':t('Čeka se objava rezultata','Awaiting results'),'Bez završitelja':t('Bez završitelja','No finishers'),'Nije održan':t('Nije održan','Cancelled'),'Bez potvrde':t('Bez potvrđenog završetka','Finish unconfirmed')};
  return conditions[value]||value;
}
function bihOptions(values,selected,all){
  return [[ '',all],...values.map(v=>[v,v])].map(([value,label])=>'<option value="'+esc(value)+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('');
}
function bihPage(){
  const target=$('other');
  const years=[...new Set(bihArchiveEvents.map(e=>e.date.slice(0,4)))].sort().reverse();
  const lengths=[...new Set(bihArchiveEvents.map(e=>e.km))].sort((a,b)=>a-b).map(String);
  target.innerHTML='<h2>'+t('BiH breveti','BiH brevets')+'</h2><div class="hr-rank-filters">'+
    '<label>'+t('Kalendarska godina','Calendar year')+'<select id="bih-year">'+bihOptions(years,bihView.year,t('Sve godine','All years'))+'</select></label>'+
    '<label>'+t('Država starta','Start country')+'<select id="bih-country"><option value="BA">Bosna i Hercegovina</option><option value="ME">'+t('Crna Gora','Montenegro')+'</option></select></label>'+
    '<label>'+t('Duljina (km)','Distance (km)')+'<select id="bih-km">'+bihOptions(lengths,bihView.km,t('Sve duljine','All distances'))+'</select></label>'+
    '<label>'+t('Vozač ili mjesto','Rider or town')+'<input type="search" id="bih-search"></label></div>'+
    '<p class="muted">'+t('Zbirna evidencija 2012.–2023. Za 2024. i 2025. prikazane su dostupne završne liste. Za 2026. uključene su i vožnje koje čekaju rezultate.','Organiser register for 2012–2023. Coverage for 2024 and 2025 is limited to available finish sheets. The 2026 view also shows rides awaiting results.')+'</p><div id="bih-totals" role="status"></div><div id="bih-events"></div>';
  for(const key of ['year','country','km','search']){
    const field=$('bih-'+key);field.value=bihView[key];
    field.addEventListener(key==='search'?'input':'change',()=>{bihView[key]=field.value;bihResults();});
  }
  bihResults();
}
function bihResults(){
  const query=norm(bihView.search.trim()),words=query.split(/\s+/).filter(Boolean);
  const hits=str=>words.every(w=>norm(str).includes(w));
  let listed=0,finished=0,km=0;
  const standings=new Map();
  const html=[];
  for(const event of bihArchiveEvents){
    if(event.country!==bihView.country || (bihView.year && !event.date.startsWith(bihView.year)) || (bihView.km && event.km!==Number(bihView.km)))continue;
    const riders=event.riders.filter(r=>hits(event.town+' '+r[0]));
    if(!riders.length && (event.riders.length || !hits(event.town)))continue;
    const number=riders.filter(r=>bihIsFinish(r[1])).length;
    if(event.riders.length)listed++;
    finished+=number;km+=event.km*number;
    for(const [name,time] of riders){
      if(!bihIsFinish(time)) continue;
      const rider=standings.get(name)||{name,count:0,km:0};
      rider.count++;rider.km+=event.km;standings.set(name,rider);
    }
    const date=event.date.split('-').reverse().join('. ')+'.';
    const title=esc(date+' · '+event.town+' · '+event.km+' km');
    const status=event.condition?bihCondition(event.condition):t('Završili','Finishers')+' '+number;
    const source=event.source?'<p><a href="'+esc(event.source)+'" target="_blank" rel="noopener noreferrer">'+t('Izvor','Source')+' ↗</a></p>':'<p class="muted">'+t('Izvor: zbirna statistika Randonneurs Srpska/BiH.','Source: Randonneurs Srpska/BiH register.')+'</p>';
    const table=riders.length?'<div class="hr-table"><table><thead><tr><th>'+t('Vozač','Rider')+'</th><th>'+t('Vrijeme vožnje / ishod','Ride time / outcome')+'</th></tr></thead><tbody>'+riders.map(([n,v,observed])=>'<tr><td>'+esc(n)+'</td><td>'+esc(bihCondition(v)+(observed?' · '+observed:''))+'</td></tr>').join('')+'</tbody></table></div>':'';
    html.push('<details class="hr-event"><summary><strong>'+title+'</strong> <span>'+esc(status)+'</span></summary>'+table+source+'</details>');
  }
  $('bih-totals').innerHTML='<p><b>'+t('Završne liste','Finish sheets')+' '+listed+' · '+t('Završene vožnje','Finishes')+' '+finished+' · '+km.toLocaleString(document.documentElement.lang)+' km</b></p>';
  const board=[...standings.values()].sort((a,b)=>b.km-a.km||b.count-a.count||a.name.localeCompare(b.name,'hr'));
  const ranks=board.length?'<details class="hr-event"><summary><strong>'+t('Pregled po vozačima','Rider totals')+'</strong></summary><p class="muted">'+t('Zbroj po imenu na završnoj listi.','Totals by name on the finish sheet.')+'</p><div class="hr-table"><table><thead><tr><th>'+t('Vozač','Rider')+'</th><th>'+t('Završeci','Finishes')+'</th><th>km</th></tr></thead><tbody>'+board.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+r.count+'</td><td>'+r.km+'</td></tr>').join('')+'</tbody></table></div></details>':'';
  $('bih-events').innerHTML=ranks+(html.join('')||'<p>'+t('Nema rezultata za ovaj odabir.','No results match your filters.')+'</p>');
}
