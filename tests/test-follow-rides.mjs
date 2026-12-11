import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';

// Replay organiser updates in two tabs sharing this device's stored subscriptions.
const code=await readFile(new URL('../docs/follow-rides.js',import.meta.url),'utf8');
const storage=new Map(), listeners=[];
const origin='https://organiser.example';
const first='2027-01-05T12:00:00Z', second='2027-01-06T12:00:00Z', third='2027-01-07T12:00:00Z';
const ride={id:'ride',c:'BA',date:'2027-01-05',k:200,t:'Orašje',time:'8:00',fee:'10 €',timeLimit:'13:30',page:origin+'/ride'};
const permanent={url:origin+'/permanent',title:'Novi Zagreb',km:200,results:[],startAddress:'Hribarov prilaz 6',limit:'13:30',fee:'10 €'};
const slovenian={url:origin+'/kratki',title:'Kratki permanent',km:100,results:[['2026-01-01','Vozač','5:00']]};
const hrGroup={checkedAt:first,routes:[permanent]},siGroup={checkedAt:first,routes:[slovenian]};
const feed={checkedAt:first,permanents:{HR:hrGroup,SI:siGroup},eventResults:{}};
const cal={checkedAt:first,idAliases:{}},sheets=[],official=[ride];
let writes=Promise.resolve();
const navigator={locks:{request(key,fn){const done=writes.then(fn);writes=done.catch(()=>{});return done;}}};
const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
function tab(){
  const env={window:{BRM_SYNC:{data:cal},addEventListener:(type,fn)=>{if(type==='storage')listeners.push(fn);}},
    document:{addEventListener(){},querySelectorAll:()=>[]},navigator,localStorage,crypto:{randomUUID},
    hrStats:{feed},official,today:'2027-08-01',REGION:new Set(['BA','SI','HR','RS','MK']),extraStatus:{},
    tab:'calendar',permanentCountry:'HR',renderNews(){},newsBadge:unread=>unread?"NOVO":"",newsNavLabel:()=>'Novosti',hrLoad(){},
    displayTown:e=>e.t,dm:e=>e.k+' km',fullDate:x=>x,t:x=>x,esc:String,fmt:String,formatSync:String,
    link:()=>'',safe:x=>typeof x==='string' && x.startsWith('https://')?x:'',
    eventDetails:e=>e.page,org:e=>e.page,isOwn:e=>e.id.startsWith('own:'),countrySheets:()=>sheets,
    bihIsFinish:v=>/^\d+:\d\d$/.test(v),resolvedEventResult:id=>feed.eventResults[id],
    hrPermanentDetails:{},URL, alert:msg=>assert.fail(msg)};
  const api=runInNewContext(code+`\nfollowCalendarReady=true;
    ({toggleFollow,updateFollowed,markFollowedRead,followButton,followEventButton,followedNews,followedNewsLine,followedFieldCovered,followedResultCovered})`,env);
  return {...api,env};
}
function button(kind,id,on=false){return {dataset:{followKind:kind,followId:id},getAttribute:()=>String(on)};}
const state=()=>JSON.parse(storage.get('brm2027.followed.v1'));
const a=tab(), b=tab(), listen=()=>listeners.forEach(fn=>fn({key:'brm2027.followed.v1'}));
const eventButton=button('event',ride.id), routeButton=button('permanent',permanent.url);
assert.match(a.followEventButton({id:'own:planned',c:'HR',page:permanent.url}),/data-follow-kind="permanent"/);
assert.equal(a.followEventButton({id:'own:personal',c:'HR'}),'');
await Promise.all([a.toggleFollow(eventButton),b.toggleFollow(eventButton),a.toggleFollow(routeButton)]);
b.env.permanentCountry='SI';await b.toggleFollow(button('permanent',slovenian.url));listen();
assert.equal(state().items.length,3);assert.equal(state().news.length,0);
assert.match(a.followButton('event',ride.id),/Prestani pratiti/);
assert.match(a.followedNews('SI',new Set()),/Kratki permanent/);
cal.checkedAt=feed.checkedAt=hrGroup.checkedAt=second;
ride.time='09:00';ride.fee='€12.00';permanent.fee='12 €';permanent.results=[['2027-01-06','Vozač','8:55']];
sheets.push({date:ride.date,km:ride.k,source:origin+'/results',riders:[['Vozač','10:00']]});
await Promise.all([a.updateFollowed(),b.updateFollowed(),a.updateFollowed()]);listen();
assert.equal(state().news.length,2);
assert.deepEqual(state().news.find(n=>n.kind==='event').changes.map(c=>c.field).sort(),['fee','firstList','time']);
assert.deepEqual(state().news.find(n=>n.kind==='permanent').changes.map(c=>c.field).sort(),['fee','firstList']);
const notice=state().news.find(n=>n.country==='BA');
assert.equal((a.followedNewsLine(notice,new Set()).match(/Objavljena prva službena završna lista/g)||[]).length,1);
await a.markFollowedRead(notice.key);
assert.equal(state().news.filter(n=>!n.read).length,1);
assert.ok(state().news.find(n=>n.key===notice.key).read);
assert.ok(a.followedFieldCovered(ride,{before:{fee:'10 €'},after:{fee:'12 €'}},'fee'));
assert.ok(!a.followedFieldCovered(ride,{after:{route:origin}},'route'));
assert.ok(a.followedResultCovered(ride.id));
// Re-reading, reloading the application and reformatting the same value add no notification.
cal.checkedAt=feed.checkedAt=hrGroup.checkedAt=third;
ride.fee='12,00 €';permanent.fee='€ 12';ride.time='9:00 h';
const reloaded=tab();await reloaded.updateFollowed();await reloaded.markFollowedRead();
assert.equal(state().news.length,2);assert.ok(state().news.every(n=>n.read));
hrGroup.checkedAt=first;permanent.fee='10 €';permanent.results=[];await a.updateFollowed();
assert.equal(state().news.length,2);
cal.idAliases.ride='interim';cal.idAliases.interim='rescheduled';ride.id='rescheduled';
ride.date='2027-01-31';cal.checkedAt='2027-01-08T12:00:00Z';
await reloaded.updateFollowed();assert.equal(state().items.filter(i=>i.kind==='event').length,1);
assert.equal(state().news[0].changes[0].field,'date');assert.ok(state().news.every(n=>n.id!=='ride'));
const previous=state().news.length;
await Promise.all([a.toggleFollow(button('event',ride.id,true)),b.toggleFollow(button('permanent',permanent.url,true))]);listen();
permanent.limit='15:00';hrGroup.checkedAt=cal.checkedAt='2027-02-01T12:00:00Z';ride.time='11:00';
await Promise.all([reloaded.updateFollowed(),b.updateFollowed()]);
assert.equal(state().news.length,previous);assert.deepEqual(state().items.map(i=>i.id),[slovenian.url]);
assert.match(a.followButton('permanent',permanent.url),/>Prati vožnju</);
await a.toggleFollow(routeButton);await a.updateFollowed();assert.equal(state().news.length,previous);
console.log('Verified initial subscriptions, repeated results and conditions, archived lists, short permanents, simultaneous tabs, renamed ride, read state, unfollow and re-follow.');
