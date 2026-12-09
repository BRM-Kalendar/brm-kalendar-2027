// Use the same names, historical corrections and results that the public rankings use.
import fs from 'node:fs';
import vm from 'node:vm';
const document = {addEventListener() {}, querySelector() { return null; }};
const norm = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'dj');
const context = vm.createContext({document, window:{addEventListener(){}}, norm, btoa, URL, URLSearchParams});
for (const name of ['hr-annual','rc-archive','rc-abroad','rezultati/BiH_2026_dopune','bih-dopune','rider-categories','hr-ranking','hr-results']) {
  vm.runInContext(fs.readFileSync(new URL('../docs/'+name+'.js', import.meta.url),'utf8'),context,{filename:name});
}
context.feed=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const snapshot=vm.runInContext(`hrStats.feed=feed; ({aliases:Object.fromEntries(hrNameSpellings),
  home:hrPublicEvents().map(({date,kind,km,place,url,riders})=>({date,kind,km,place,url,riders:riders.map(({name,hom})=>({name,hom}))})),
  abroad:RC_ABROAD.filter(r=>r.date && ['brm','lrm','pbp','fleche'].includes(r.kind)).map(({date,kind,country,organizerCountry,km,name,hom,title,resultSource})=>({date,kind,country,organizerCountry,km,name,hom,title,resultSource}))})`,context);
if (process.argv.includes('--regional')) {
  snapshot.regional = vm.runInContext('REGIONAL_FINISHES',context);
}
if (process.argv.includes('--profiles')) {
  for (const name of ['si-permanent-results','rider-overview','abroad','personal-statistics']) {
    vm.runInContext(fs.readFileSync(new URL('../docs/'+name+'.js', import.meta.url),'utf8'),context,{filename:name});
  }
  snapshot.publicFinishes = vm.runInContext(`[...personalDirectory().riders.values()].flatMap(rider=>
    rider.rides.filter(r=>r.country==='BA').map(r=>({name:rider.name,country:r.country,
      date:r.date,km:r.km,kind:r.kind,title:r.title,resultSource:r.resultSource})))`,context);
}
process.stdout.write(JSON.stringify(snapshot));
