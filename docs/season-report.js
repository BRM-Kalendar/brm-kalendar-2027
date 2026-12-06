/* PDF assets load on first export. All report data stays on this device. */
let seasonPdfLibrary=null;

function seasonReportButton(source) {
  return '<button type="button" class="tool" data-season-pdf="'+source+'">'+
    t('Izvezi izvješće PDF','Export report PDF')+'</button> <span role="status" class="subtle" data-pdf-status></span>';
}

function seasonReportNumbers(ride) {
  const values = [];
  if (ride.hom) values.push(ride.hom);
  if (ride.acpHom && ride.acpHom !== ride.hom) values.push('ACP ' + ride.acpHom);
  if (!ride.hom && !ride.acpHom && ride.archiveRef) {
    values.push(t('Arh. oznaka ', 'Archive ID ') + ride.archiveRef);
  }
  const bib=rideBib(ride);
  if (bib) values.push(t('Startni br. ', 'Bib ') + bib);
  return values.join(' · ') || '—';
}

function seasonReportData(source) {
  const allYears=t('Sve godine','All years');
  if (source==='published') {
    const report=personalView.report;
    if (!report) return null;
    const r=report.rider;
    const rides=[...r.rides,...r.ultraRides];
    const hasPlates=rides.some(rideBib);
    const items=rides.map(e=>[e.date||String(e.year),e.title,
      rcRideCountry(e),e.kind==='fleche'?'Flèche':typeName(e.kind),rcRideKm(e),seasonReportNumbers(e)]);
    const summary=[t('Pojedinačno evidentirani breveti','Individually recorded brevets')+'  '+fmt(r.count)+'  ·  '+fmt(r.km)+' km'];
    if (rides.some(e=>e.km==null)) summary.push(rcMissingKmNote());
    if (r.rcGap) summary.push(t('Dopuna RC-a do 2025.','RC historical adjustment through 2025')+'  '+fmt(r.rcGap),
      t('Ukupno breveta','Total brevets')+'  '+fmt(r.overallCount)+'  ·  '+t('RC 2025., str. 18','RC 2025, p. 18'));
    const fleche=r.rides.filter(e=>e.country==='HR' && e.kind==='fleche');
    if (fleche.length) summary.push(t('Od toga Flèche u Hrvatskoj','Of which domestic Flèche')+'  '+fmt(fleche.length)+'  ·  '+fmt(fleche.reduce((sum,e)=>sum+e.km,0))+' km');
    if (r.awayPermanentCount) summary.push(t('Od toga permanenti u inozemstvu','Of which permanents abroad')+'  '+fmt(r.awayPermanentCount)+'  ·  '+fmt(r.awayPermanentKm)+' km');
    if (r.ultraRides.length) summary.push(t('Ostale ultra vožnje','Other ultra rides')+'  '+r.ultraRides.length+'  ·  '+fmt(r.ultraKm)+' km',
      t('Sve vožnje','All rides')+'  '+(r.count+r.ultraRides.length)+'  ·  '+fmt(r.totalKm)+' km');
    return {period:report.year||allYears,name:r.name,source:t('Objavljeni rezultati','Published results'),summary,items,hasPlates};
  }
  const rides=statSelection(),total=rides.reduce((n,e)=>n+statsKm(e),0);
  const known=rides.filter(e=>statsElev(e)!==null),timed=rides.filter(e=>timeSeconds(rec(e).duration)>0);
  const summary=[t('Odvožene vožnje','Completed rides')+'  '+rides.length+'  ·  '+fmt(total)+' km'];
  if (known.length) summary.push(t('Upisani uspon','Recorded ascent')+'  '+fmt(known.reduce((n,e)=>n+statsElev(e),0))+' m  ('+known.length+'/'+rides.length+')');
  if (timed.length) summary.push(t('Ukupno vrijeme','Elapsed time')+'  '+timeLabel(timed.reduce((n,e)=>n+timeSeconds(rec(e).duration),0))+'  ('+timed.length+'/'+rides.length+')');
  return {period:statYear==='all'?allYears:statYear,name:'',source:t('Moja evidencija','My log'),summary,
    items:rides.map(e=>[e.date,e.eventName||e.lrmName||e.t,country(e.c),typeName(e.type),fmt(statsKm(e)),rec(e).hom||'—'])};
}

async function loadSeasonPdf() {
  if (window.PDFLib) return window.PDFLib;
  if (!seasonPdfLibrary) seasonPdfLibrary=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='report-assets/pdf-lib.min.js';
    script.onload=()=>resolve(window.PDFLib);
    script.onerror=()=>{seasonPdfLibrary=null;script.remove();reject(new Error('PDF library'));};
    document.head.appendChild(script);
  });
  return seasonPdfLibrary;
}

async function makeSeasonPdf(lib,template,report) {
  const pdf=await lib.PDFDocument.load(template);
  const name=lib.PDFName.of('ReportFont');
  const first=pdf.getPages()[0],fonts=first.node.Resources().lookup(lib.PDFName.of('Font'));
  const fontRef=fonts.get(name);
  const cid=pdf.context.lookup(fontRef).lookup(lib.PDFName.of('DescendantFonts')).lookup(0);
  const storedWidths=cid.lookup(lib.PDFName.of('W')),widths=new Map();
  for (let i=0;i<storedWidths.size();i+=2) {
    const start=storedWidths.lookup(i).asNumber(),run=storedWidths.lookup(i+1);
    for(let n=0;n<run.size();n++) widths.set(start+n,run.lookup(n).asNumber());
  }
  const codes=s=>Array.from(String(s).normalize('NFC').replace(/\s+/gu,' ').trim(),ch=>{
    const code=ch.codePointAt(0);return widths.has(code)?code:63;
  });
  function wrap(value,size,maxWidth) {
    const output=[],characters=codes(value);
    let line=[],w=0,lastSpace=-1;
    for(const c of characters) {
      const advance=widths.get(c)*size/1000;
      if(line.length && w+advance>maxWidth) {
        const cut=lastSpace>=0?lastSpace:line.length;
        output.push(line.slice(0,cut));line=lastSpace>=0?line.slice(cut+1):[];
        w=line.reduce((s,n)=>s+widths.get(n)*size/1000,0);lastSpace=-1;
      }
      if (!line.length && c===32) continue;
      if (c===32) lastSpace=line.length;
      line.push(c);w+=advance;
    }
    output.push(line);return output;
  }
  const ink=lib.rgb(.11,.18,.26),muted=lib.rgb(.29,.36,.4),teal=lib.rgb(.05,.4,.36);
  const title=t('Osobno izvješće','Personal ride report')+' · '+report.period;
  pdf.setTitle(title);pdf.setAuthor(report.name||'Randonneur Kalendar');
  let page=first,y=0;
  function paint(chars,x,baseline,size,color=ink) {
    const hex=chars.map(c=>c.toString(16).padStart(4,'0')).join('');
    page.pushOperators(lib.pushGraphicsState(),lib.setFillingRgbColor(color.red,color.green,color.blue),
      lib.beginText(),lib.setFontAndSize(name,size),lib.moveText(x,baseline),lib.showText(lib.PDFHexString.of(hex)),
      lib.endText(),lib.popGraphicsState());
  }
  function line(text,x,baseline,size,color){paint(codes(text),x,baseline,size,color);}
  const cols=[{x:36,w:62},{x:104,w:163},{x:273,w:78},{x:357,w:53},{x:416,w:53},{x:475,w:85}];
  const headers=t(['Datum','Brevet / vožnja','Država','Vrsta','km','Homologacija'],['Date','Brevet / ride','Country','Type','km','Homologation']);
  if (report.hasPlates) headers[5]=t('Broj / oznaka','Number / ID');
  function startPage(isFirst) {
    if(!isFirst) page=pdf.addPage([595.28,841.89]);
    page.node.setFontDictionary(name,fontRef);
    line('RANDONNEUR KALENDAR',36,799,10,teal);
    line(title,36,764,22);y=736;
    for(const details of [report.source+(report.name?' · '+report.name:''),...(isFirst?report.summary:[])]) {
      for(const row of wrap(details,11,518)){paint(row,36,y,11,muted);y-=17;}
    }
    y-=12;
    page.drawRectangle({x:34,y:y-5,width:527,height:20,color:lib.rgb(.89,.94,.93)});
    headers.forEach((v,i)=>line(v,cols[i].x,y,9,teal));y-=22;
  }
  startPage(true);
  for(const item of [...report.items].sort((a,b)=>a[0].localeCompare(b[0]))) {
    const cells=item.map((v,i)=>wrap(i===0 && /^\d{4}-\d{2}-\d{2}$/.test(v)?fullDate(v):v,9,cols[i].w));
    const height=Math.max(...cells.map(c=>c.length));
    if(y<55+Math.min(height,30)*13) startPage(false);
    for(let j=0;j<height;j++) {
      if(y<55) startPage(false);
      for(let i=0;i<cells.length;i++) if(cells[i][j])paint(cells[i][j],cols[i].x,y,9);
      y-=13;
    }
    page.drawLine({start:{x:36,y:y+8},end:{x:558,y:y+8},thickness:.35,color:lib.rgb(.8,.83,.85)});
    y-=6;
  }
  const pages=pdf.getPages();
  pages.forEach((p,i)=>{page=p;line((i+1)+' / '+pages.length,516,28,8,muted);});
  return pdf.save();
}

document.addEventListener('click',async ev=>{
  const button=ev.target.closest('button[data-season-pdf]');
  if (!button || button.disabled) return;
  const report=seasonReportData(button.dataset.seasonPdf);
  if (!report) return;
  button.disabled=true;
  const msg=button.parentElement.querySelector('[data-pdf-status]');
  if(msg) msg.textContent=t('Priprema PDF-a…','Preparing PDF…');
  try {
    const [lib,response]=await Promise.all([loadSeasonPdf(),fetch('report-assets/report-font.pdf')]);
    if (!response.ok) throw new Error('PDF font');
    const pdf=await makeSeasonPdf(lib,await response.arrayBuffer(),report);
    download('Randonneur_'+(report.name?report.name+'_':'')+report.period+'.pdf',pdf,'application/pdf');
    if(msg) msg.textContent=t('PDF je spreman za preuzimanje.','PDF is ready to download.');
  } catch {
    if(msg) msg.textContent=t('Izrada PDF-a nije uspjela. Ponovi preuzimanje.','Could not create the PDF. Try again.');
  } finally {button.disabled=false;}
});
