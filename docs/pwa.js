(()=>{
const script=document.currentScript, root=new URL('.',script.src), lang=()=>document.documentElement.lang==='en', t=(hr,en)=>lang()?en:hr;
const box=document.createElement('div');box.className='brm-pwa';box.innerHTML='<span id="brm-pwa-status" role="status"></span><button type="button" id="brm-install"></button><button type="button" id="brm-update" hidden></button><span id="brm-pwa-help" class="brm-pwa-help" hidden></span>';document.body.prepend(box);
const status=box.querySelector('#brm-pwa-status'), install=box.querySelector('#brm-install'), update=box.querySelector('#brm-update'), help=box.querySelector('#brm-pwa-help');let prompt=null,ready=false,waiting=null,updating=false,failed=false;
// The calendar offers installation from Settings. Standalone pages keep their toolbar.
if (document.getElementById('homeChart')) {
  install.remove();
  help.remove();
  install.setAttribute('aria-controls', help.id);
  const mountInstall = () => {
    const target = document.getElementById('install-actions');
    if (!target) return;
    target.append(install, help);
    document.querySelector('#app-installation .install-fallback').hidden = true;
    install.classList.add('tool');
    refresh();
  };
  window.addEventListener('brm-settings-rendered', mountInstall);
  mountInstall();
}
function standalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function refresh(){box.classList.toggle('is-offline',!navigator.onLine);status.textContent=!navigator.onLine?t('Izvan mreže · posljednja spremljena baza','Offline · last saved calendar'):ready?t('Dostupno i bez interneta','Available offline'):failed?t('Izvanmrežna instalacija nije dostupna','Offline installation unavailable'):t('Priprema izvanmrežnog rada…','Preparing offline access…');install.textContent=t('Instaliraj aplikaciju','Install app');install.hidden=standalone();
install.setAttribute('aria-expanded',String(!help.hidden));
const installedLabel=document.getElementById('install-current');
if(installedLabel){
  installedLabel.hidden=!install.hidden;
  installedLabel.textContent=t('Aplikacija je instalirana.','App is installed.');
}
update.textContent=t('Dostupna nova verzija · osvježi','Update available · refresh');if(!help.hidden)help.textContent=t('Android/Chrome: izbornik ⋮ → Instaliraj aplikaciju ili Dodaj na početni zaslon. iPhone/Safari: Dijeli → Dodaj na početni zaslon.','Android/Chrome: menu ⋮ → Install app or Add to Home screen. iPhone/Safari: Share → Add to Home Screen.');}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;refresh()});window.addEventListener('appinstalled',()=>{prompt=null;help.hidden=true;refresh()});install.onclick=async()=>{if(prompt){const p=prompt;prompt=null;try{await p.prompt();await p.userChoice}catch{} }else help.hidden=!help.hidden;refresh()};
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});refresh();
if('serviceWorker' in navigator && window.isSecureContext){
  const serviceWorker=navigator.serviceWorker;
  serviceWorker.register(new URL('sw.js',root),{scope:root.pathname,updateViaCache:'none'}).then(reg=>{
    let controller=serviceWorker.controller, reloadAvailable=false;
    const watch=()=>{
      waiting=reg.waiting || null;
      update.hidden=!waiting && !reloadAvailable;
      refresh();
    };
    watch();
    const trackInstallation=()=>{
      const worker=reg.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='installed')watch();
        if(worker.state==='redundant' && !serviceWorker.controller){failed=true;refresh();}
      });
    };
    trackInstallation();
    reg.addEventListener('updatefound',trackInstallation);
    serviceWorker.ready.then(()=>{ready=true;refresh();});
    update.onclick=()=>{
      if(waiting){
        updating=true;
        update.disabled=true;
        waiting.postMessage('SKIP_WAITING');
      }else if(reloadAvailable)location.reload();
    };
    serviceWorker.addEventListener('controllerchange',()=>{
      if(updating){location.reload();return;}
      // Offer a refresh on the other tabs without interrupting an open form.
      if(controller && controller!==serviceWorker.controller)reloadAvailable=true;
      controller=serviceWorker.controller;
      watch();
    });
  }).catch(()=>{failed=true;refresh();});
}else{failed=true;refresh();}
})();
