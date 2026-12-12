// The calendar and personal plan can open without historical rider records.
const localScripts=new Map();
function loadLocalScript(src) {
  if(!localScripts.has(src)){
    const loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=src;
      // A direct link may load statistics before the first offline installation is active.
      const firstInstall=navigator.serviceWorker && !navigator.serviceWorker.controller;
      script.onload=()=>{
        resolve();
        if(firstInstall){
          const cacheScript=()=>fetch(src).catch(()=>{});
          if(navigator.serviceWorker.controller)cacheScript();
          else navigator.serviceWorker.addEventListener('controllerchange',cacheScript,{once:true});
        }
      };
      script.onerror=()=>{
        script.remove();
        localScripts.delete(src);
        reject(new Error('Cannot load '+src));
      };
      document.head.append(script);
    });
    localScripts.set(src,loading);
  }
  return localScripts.get(src);
}
let archivesReady=false, archivesPending=null, archiveError=false;
function loadArchives(){
  if(archivesReady)return Promise.resolve();
  if(!archivesPending){
    archivesPending=Promise.all(['rc-archive.js','rc-abroad.js','regional-archive.js','bih-archive-data.js'].map(loadLocalScript))
      .then(()=>loadLocalScript('bih-dopune.js')).then(()=>{
        addConfirmedForeignRides();
        indexForeignRiderCountries();
        personalView.index=null;
        archivesReady=true;
      }).finally(()=>{archivesPending=null;});
  }
  return archivesPending;
}
function archivesAvailable(){
  if(archivesReady)return true;
  const panel=$('other');
  if(archiveError && !navigator.onLine){
    archiveUnavailable();
    return false;
  }
  panel.innerHTML='<div class="panel" id="archive-loading" role="status">'+t('Učitavanje arhive rezultata…','Loading results archive…')+'</div>';
  if(!archivesPending)loadArchives().then(()=>{
    archiveError=false;
    if($('archive-loading'))renderOther();
  },()=>{
    archiveError=true;
    if($('archive-loading'))archiveUnavailable();
  });
  return false;
}
function archiveUnavailable(){
  $('other').innerHTML='<div class="panel" role="status"><p>'+t('Arhiva rezultata nije dostupna. Za prvo učitavanje potrebna je internetska veza.','The results archive is unavailable. Connect to the internet to load it for the first time.')+'</p><button id="archive-retry" class="tool">'+t('Pokušaj ponovno','Retry')+'</button></div>';
  $('archive-retry').onclick=()=>{archiveError=false;renderOther();};
}
