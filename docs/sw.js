importScripts('release.js', 'release-assets.js');
if (BRM_RELEASE_ASSETS.build!==BRM_RELEASE.build) throw Error('Release files disagree');
const VERSION=BRM_RELEASE.version+'-'+BRM_RELEASE.build, PREFIX='brm2027:'+self.registration.scope+':', CACHE=PREFIX+VERSION;
const ASSET_PATHS=["./","calendar-index.js","archives.js","flag-hr.svg","flag-si.svg","flag-ba.svg","flag-rs.svg","flag-mk.svg","europe.js","europe.json", "link-actions.css", "calendar-home.js", "calendar-home.css", "index.html", "homologacije.html", "homologacije.js", "approved-finishes.js", "homologacije.css", "homologacije.json", "release.js", "backup.js", "pwa.js", "pwa.css", "changes.js", "organizer-overrides.js", "follow-rides.js", "v43.js", "hr-results.css", "bih-archive-data.js", "regional-archive.js", "bih-statistics.js", "hr-annual.js", "rc-archive.js", "rc-abroad.js", "si-permanent-results.js", "rezultati/BiH_2026_dopune.js", "rezultati/BRM_2024-05-18_Bihac_200.webp", "rezultati/BRM_2024-04-13_Banja_Luka_200.webp", "rezultati/BRM_2024-10-06_Laktasi_200.webp", "rezultati/BRM_2024-09-21_Brcko_400.webp", "rezultati/BRM_2024-09-21_Brcko_200.webp", "rezultati/BRM_2024-07-06_Derventa_200.webp", "rezultati/BRM_2024-05-25_Srbac_200.webp", "rezultati/BRM_2024-05-11_Banja_Luka_300.webp", "rezultati/BRM_2024-04-20_Obudovac_200.webp", "rezultati/BRM_2024-06-01_Gradiska_200.webp", "rezultati/BRM_2024-07-27_Orasje_200.webp", "rezultati/BRM_2024-08-17_Srbac_300.webp", "rezultati/BRM_2024-08-31_Obudovac_200.webp", "rezultati/BRM_2024-09-07_Derventa_400.webp", "rezultati/Statistika_Randonneurs_Srpska_BiH_izvadak.html", "rezultati/BRM_2022-08-06_Laktasi_300.webp", "rezultati/BRM_2014-10-04_Indjija_200_izvadak.webp", "rezultati/LRM_2019-06-23_Laktasi_RandoParadise_2000.webp", "rezultati/BRM_2025-03-08_Herceg_Novi_200.webp", "rezultati/BRM_2025-04-05_Obudovac_200.webp", "rezultati/BRM_2025-04-27_Brcko_300.webp", "rezultati/BRM_2025-05-24_Samac_400.webp", "rezultati/BRM_2025-06-07_Gradiska_200.webp", "rezultati/BRM_2025-07-26_Orasje_200.webp", "rezultati/BRM_2025-08-02_Trn_200.webp", "rezultati/BRM_2025-09-20_Brcko_200.webp", "rezultati/BRM_2025-09-20_Brcko_400.webp", "rezultati/BRM_2025-12-20_Samac_200.webp", "bih-dopune.js", "rezultati/Race_Around_Poland_2026.pdf", "abroad.js", "bih-2026.html", "award-forms.js", "medals.js", "medalje/brm-1000.webp", "medalje/brm-200.webp", "medalje/brm-300.webp", "medalje/brm-400.webp", "medalje/brm-600.webp", "medalje/lrm.webp", "medalje/pbp.webp", "medalje/r10000.webp", "medalje/r5000-drugi.webp", "medalje/r5000.webp", "medalje/rc12.webp", "medalje/rc12-priznanje.webp", "medalje/sr-2007.webp", "medalje/sr-2011.webp", "medalje/sr-2015.webp", "medalje/sr-2019.webp", "medalje/sr-2024.webp", "series.js", "rider-categories.js", "hr-ranking.js", "rider-overview.js", "personal-statistics.js", "result-contact.js", "result-correction.js", "result-correction.css", "croultra-data.js", "croultra.js", "title-records-data.js", "title-records.js", "hr-results.js", "hr-results-fallback.json", "manifest.webmanifest", "autorski-znak.webp", "icon-192.png", "icon-512.png", "calendar-fallback.json", "international-fallback.json", "registrations-fallback.json", "v4-data.js", "geography.js", "v4.css", "data.js", "sync.js", "feed-config.js", "app.js", "season-planner.js", "long-awards.js", "long-medal.js", "obrasci/R5000.json", "obrasci/R10000.json", "obrasci/R5000_formulaire_EN.doc", "obrasci/R10000_formulaire_EN.doc", "season-report.js", "season.css", "report-assets/pdf-lib.min.js", "report-assets/report-font.pdf", "rc12.js", "BRM_2027_Korisnicke_upute.pdf", "rc12.css", "rc12-template.js", "sr-template.js", "style.css", "settings.css", "settings.js"];
const assets=new Map(ASSET_PATHS.map(path=>{
  const url=new URL(path,self.registration.scope), key=url.href;
  url.searchParams.set('build',VERSION);
  const integrity=BRM_RELEASE_ASSETS.integrity[path];
  if (!integrity) throw Error('Missing integrity for '+path);
  return [key,new Request(url,{cache:'reload',integrity})];
}));
// Keep the calendar and personal plan available immediately. Verify large downloads on first use.
function onDemand(url) {
  if(url.pathname.endsWith('/europe.json'))return true;
  if (/\/(?:rc-archive|rc-abroad|regional-archive|bih-archive-data|rc12-template|sr-template)\.js$/.test(url.pathname)) return true;
  if (url.pathname.endsWith('/BRM_2027_Korisnicke_upute.pdf')) return true;
  return /\/(?:obrasci|report-assets)\//.test(url.pathname) ||
    /\/homologacije\.(?:html|css|js|json)$/.test(url.pathname) ||
    /\/rezultati\/.*\.(?:webp|pdf)$/.test(url.pathname);
}
const essentials = [...assets.values()].filter(request => !onDemand(new URL(request.url)));
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(essentials))
));
// Preserve previously downloaded archives across updates only when their hashes still match.
async function keepDownloads(previous, current) {
  const keys=await previous.keys();
  for(const key of keys){
    const url=new URL(key.url);
    url.search='';
    const target=assets.get(url.href);
    if(!target || !onDemand(url) || !target.integrity || !/\.(?:js|pdf)$/.test(url.pathname))continue;
    const saved=await previous.match(key);
    if(!saved || !saved.ok)continue;
    const hash=await crypto.subtle.digest('SHA-256',await saved.clone().arrayBuffer());
    if(target.integrity==='sha256-'+btoa(String.fromCharCode(...new Uint8Array(hash))))await current.put(target,saved);
  }
}
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  const current=await caches.open(CACHE);
  for(const key of await caches.keys()){
    if(!key.startsWith(PREFIX) || key===CACHE)continue;
    try{await keepDownloads(await caches.open(key),current);}catch{ /* Downloads can be requested again. */ }
    await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);u.search='';u.hash='';const asset=assets.get(u.href);if(!asset)return;e.respondWith((async()=>{const c=await caches.open(CACHE);
 if (u.pathname.endsWith('/rider-categories.js') || u.pathname.endsWith('/BiH_2026_dopune.js')) {
   try {
     const response=await fetch(new Request(e.request,{cache:'no-cache'}));
     if(response.ok){await c.put(u.href,response.clone());return response}
     return await c.match(u.href)||await c.match(asset)||response;
   } catch(error){const saved=await c.match(u.href)||await c.match(asset);if(saved)return saved;throw error}
 }
 if (onDemand(u)) {
   const saved = await c.match(asset);
   if (saved) return saved;
   const response = await fetch(asset);
   if (response.ok) {
     try { await c.put(asset, response.clone()); } catch { /* Still serve a verified download if storage is full. */ }
   }
   return response;
 }
 return await c.match(asset)||fetch(e.request)})())});
