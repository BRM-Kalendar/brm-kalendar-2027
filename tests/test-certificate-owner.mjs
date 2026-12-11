import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const prefs={};
const doc={addEventListener() {}};
const scripts=await Promise.all(['hr-ranking','hr-results'].map(file=>
  readFile(new URL('../docs/'+file+'.js',import.meta.url),'utf8')));
const lookup=runInNewContext(scripts.join('\n')+`
  (query,rows) => {
    hrCertificateCache={feed:hrStats.feed,rows};
    hrCertificateQuery=query;
    return hrCertificateList();
  }
`,{document:doc,state:{prefs},RC_ARCHIVE:[],hrCategorySources:[],t:hr=>hr,fmt:String,
  esc:text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
  fullDate:String,rcRideCountry:r=>r.country,hrHomLink:()=>'',rcRideSourceCell:()=>''});

const ride={hom:'TEST-101',acpHom:'ACP-101',country:'RS',name:'Zivkovic Jovan',title:'Brevet A',date:'2026-03-01'};
const other={...ride,name:'Dragan Živković',title:'Brevet B'};
const check=(query,rows)=>{
  const html=lookup(query,rows);
  assert.doesNotMatch(html,/Zivkovic Jovan|Jovan Živković|Dragan Živković|Ana Ivić/);
  assert.doesNotMatch(html,/<th[^>]*>Vozač<\/th>/);
  return html;
};
assert.match(check('TEST-101',[ride]),/Pronađeni zapisi · 1/);
prefs.statisticsRider='Jovan Živković';
assert.match(check(' acp–101 ',[ride]),/na tvoje ime.*Brevet A/s);
assert.match(check('TEST-101',[other]),/na drugo ime.*Brevet B/s);
const same=check('TEST-101',[ride,{...ride,name:'Jovan Živković',title:'Brevet C'}]);
assert.match(same,/na tvoje ime/);
assert.match(same,/Brevet A/);
assert.match(same,/Brevet C/);
const shared=check('TEST-101',[ride,other]);
assert.match(shared,/Tvoje ime je među njima/);
assert.match(shared,/Brevet A · <strong>Tvoja vožnja<\/strong>/);
assert.doesNotMatch(shared,/Brevet B · <strong>Tvoja vožnja/);
prefs.statisticsRider='Ana Ivić';
const unrelated=check('TEST-101',[ride,other]);
assert.match(unrelated,/Tvoje ime nije među njima/);
assert.doesNotMatch(unrelated,/Tvoja vožnja/);
assert.match(check('TEST-10',[ride]),/nema zapisa/);
assert.equal(check('',[ride]),'');
delete prefs.statisticsRider;
const neutral=check('TEST-101',[ride,other]);
assert.match(neutral,/Pronađeni zapisi · 2/);
assert.doesNotMatch(neutral,/na drugo ime|na tvoje ime|Tvoja vožnja/);
console.log('Verified name-free results, own ride markers, aliases, alternate codes, unknown and shared numbers, and cleared selection.');
