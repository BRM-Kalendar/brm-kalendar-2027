import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const load=name=>readFile(new URL('../docs/'+name,import.meta.url),'utf8');
const parts=await Promise.all(['rc-archive.js','hr-ranking.js','hr-results.js','title-records.js'].map(load));
const app=await load('app.js');
const parseTime=app.split('\n').find(line=>line.startsWith('function timeSeconds('));
const compiled=runInNewContext([parseTime,...parts,`({
  rank:fastestFinishRows,
  bundled(feed) {
    hrStats.feed=feed;
    const events=hrPublicEvents();
    return hrClasses.map(km=>fastestFinishRows(events,km));
  }
})`].join('\n'),{document:{addEventListener(){}},hrCategorySources:[],today:'2026-12-11',
  btoa, norm:s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()});
const ride=(name,time,extra={})=>({name,time,km:200,...extra});
const event=(riders,extra={})=>({kind:'brm',date:'2025-03-01',url:'https://example.org/results',title:'BRM 200',riders,...extra});
const one=event([ride('Zivkovic Jovan','6:35'),ride('Ana Ivić','6:05'),ride('Ana Kos','6:05:00'),
  ride('Ana Marić','6:05:01'),ride('Neispravno','6:60'),ride('Nedostaje',''),ride('Nula','0:00'),
  ride('Diskvalifikacija','5:10',{status:'DSQ'}),ride('Druga duljina','4:00',{km:300})]);
const two=event([ride('Jovan Živković','6:00:30')],{date:'2026-03-01'});
const excluded=extra=>event([ride('Ostalo','1:00')],extra);
const ranked=compiled.rank([one,two,excluded({kind:'perm'}),excluded({country:'SI'}),excluded({pending:true}),
  excluded({date:'2026-12-12'})],200);
assert.deepEqual(Array.from(ranked,r=>[r.rank,r.name,r.seconds]),[
  [1,'Jovan Živković',21630],[2,'Ana Ivić',21900],[2,'Ana Kos',21900],[4,'Ana Marić',21901]]);
assert.equal(ranked[0].date,two.date);
const boards=compiled.bundled(JSON.parse(await load('hr-results-fallback.json')));
for(const [i,rows] of boards.entries()) {
  assert.ok(rows.length>=10);
  assert.equal(new Set(rows.map(r=>r.name.toLocaleLowerCase('hr'))).size,rows.length);
  for (const [j,r] of rows.entries()) {
    assert.ok(r.seconds>0 && (!j || rows[j-1].seconds<=r.seconds));
    assert.equal(r.rank,j && r.seconds===rows[j-1].seconds ? rows[j-1].rank : j+1);
    assert.ok(r.date && r.url && r.title);
  }
  console.log([200,300,400,600,1000][i]+' km: '+rows[0].name+', '+rows[0].seconds+' s; '+rows.length+' riders.');
}
