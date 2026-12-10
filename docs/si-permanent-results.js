/* Match Slovenian route sheets to the finishes already listed in the Croatian archive.
   Some riders completed the same route twice on the same day. Match one row at a time. */
function slovenianPermanentFinishes(routes) {
  const identity=(name,date,url)=>JSON.stringify([norm(hrRiderName(name)),date,url]);
  const archived=new Map();
  for (const ride of RC_ABROAD) {
    if (ride.kind!=='perm' || ride.country!=='SI') continue;
    const key=identity(ride.name,ride.date,ride.resultSource);
    archived.set(key,(archived.get(key)||0)+1);
  }
  const rides=[];
  for (const {title,url,km,results} of routes) {
    for (const [index,[date,name,time]] of results.entries()) {
      const key=identity(name,date,url);
      if (archived.get(key)>0) {
        archived.set(key,archived.get(key)-1);
        continue;
      }
      rides.push({name,year:Number(date.slice(0,4)),date,country:'SI',kind:'perm',km,title,time,
        homologated:true,resultSource:url,finishRef:url+'-'+index});
    }
  }
  return rides;
}
