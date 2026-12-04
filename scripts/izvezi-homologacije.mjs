// Run from a downloaded copy of the project. No third-party packages are needed.
import fs from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';

const docs = new URL('../docs/', import.meta.url);
const document = {baseURI:'https://brm-kalendar.github.io/brm-kalendar-2027/', addEventListener() {}, querySelector() { return null; }};
const norm = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'dj');
const ctx = vm.createContext({document,window:{addEventListener(){}},norm,btoa,URL,URLSearchParams});
for (const name of ['feed-config','hr-annual','rc-archive','rc-abroad','rezultati/BiH_2026_dopune','bih-dopune',
  'rider-categories','hr-ranking','hr-results','rider-overview','abroad']) {
  vm.runInContext(await fs.readFile(new URL(name+'.js', docs),'utf8'), ctx, {filename:name});
}
ctx.bundled = JSON.parse(await fs.readFile(new URL('hr-results-fallback.json',docs),'utf8'));
if (!vm.runInContext('hrValid(bundled)',ctx)) throw new Error('Ugrađeni rezultati nisu valjani.');
ctx.latest = ctx.bundled;
try {
  const feedUrl = ctx.window.BRM_FEED_URL.replace('/calendar-data/calendar.json','/hr-results/hr-results.json');
  const response = await fetch(feedUrl, {signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error('HTTP '+response.status);
  ctx.downloaded = await response.json();
  if (!vm.runInContext('hrValid(downloaded)',ctx)) throw new Error('Nevaljan sadržaj.');
  ctx.latest = ctx.downloaded;
} catch (error) {
  console.error('Koristim ugrađene rezultate jer mrežna provjera nije uspjela ('+error.message+').');
}
const rows = vm.runInContext(`
  hrStats.feed=hrMerge(bundled, latest);
  hrNumberedRides().slice().sort((a,b)=>a.name.localeCompare(b.name,'hr') || Number(a.year)-Number(b.year) ||
    String(a.date||'').localeCompare(String(b.date||'')) || a.title.localeCompare(b.title,'hr'))
  .map(r=>{
    const {url,reference}=rcRideSource(r);
    return [r.hom,r.acpHom,r.name,Number(r.year),r.date,r.country,rcCountryNames[r.country]?.[0],r.title,r.kind.toUpperCase(),
      r.km,r.time,url || reference,r.homSource,r.acpHom && r.acpSource];
  })
`,ctx);
const header = ['Broj homologacije','Zasebna oznaka ACP-a','Vozač','Godina','Datum','Država ISO','Država','Brevet',
  'Vrsta','km','Vrijeme','Izvor rezultata','Izvor homologacije','Izvor oznake ACP-a'];
const csvCell = value => {
  let s = typeof value==='number' ? String(value).replace('.',',') : String(value ?? '');
  if (/^[=+@\-\t\r]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
};
const csv = [header,...rows].map(row=>row.map(csvCell).join(';')).join('\r\n')+'\r\n';
const output = path.resolve(process.argv[2] || 'Homologacije_Access.csv');
await fs.writeFile(output,'\uFEFF'+csv,'utf8');
console.log(rows.length+' završetaka. Provjera izvora '+vm.runInContext('hrStats.feed.checkedAt',ctx)+'. '+output);
