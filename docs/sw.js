importScripts('release.js');
const VERSION=BRM_RELEASE.version+'-'+BRM_RELEASE.build, PREFIX='brm2027:'+self.registration.scope+':', CACHE=PREFIX+VERSION;
const URLS=["./", "index.html", "release.js", "backup.js", "pwa.js", "pwa.css", "changes.js", "organizer-overrides.js", "v43.js", "hr-results.css", "hr-annual.js", "rc-archive.js", "rc-abroad.js", "rezultati/BiH_2026_dopune.js", "bih-dopune.js", "rezultati/Race_Around_Poland_2026.pdf", "abroad.js", "bih-2026.html", "award-forms.js", "medals.js", "medalje/brm-1000.webp", "medalje/brm-200.webp", "medalje/brm-300.webp", "medalje/brm-400.webp", "medalje/brm-600.webp", "medalje/lrm-2014.webp", "medalje/pbp-2023.webp", "medalje/r10000.webp", "medalje/r5000-drugi.webp", "medalje/r5000.webp", "medalje/rc12.webp", "medalje/sr-2007.webp", "medalje/sr-2011.webp", "medalje/sr-2015.webp", "medalje/sr-2019.webp", "medalje/sr-2024.webp", "series.js", "rider-categories.js", "hr-ranking.js", "rider-overview.js", "personal-statistics.js", "result-contact.js", "result-correction.js", "result-correction.css", "title-records-data.js", "title-records.js", "hr-results.js", "hr-results-fallback.json", "manifest.webmanifest", "autorski-znak.webp", "icon-192.png", "icon-512.png", "calendar-fallback.json", "international-fallback.json", "registrations-fallback.json", "v4-data.js", "geography.js", "v4.css", "data.js", "sync.js", "feed-config.js", "app.js", "season-planner.js", "long-awards.js", "long-medal.js", "obrasci/R5000.json", "obrasci/R10000.json", "obrasci/R5000_formulaire_EN.doc", "obrasci/R10000_formulaire_EN.doc", "season-report.js", "season.css", "report-assets/pdf-lib.min.js", "report-assets/report-font.pdf", "rc12.js", "BRM_2027_Korisnicke_upute.pdf", "rc12.css", "rc12-template.js", "sr-template.js", "style.css"].map(x=>new URL(x,self.registration.scope).href), ALLOWED=new Set(URLS);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);u.search='';u.hash='';if(!ALLOWED.has(u.href))return;e.respondWith((async()=>{const c=await caches.open(CACHE);
 if (u.pathname.endsWith('/rider-categories.js') || u.pathname.endsWith('/BiH_2026_dopune.js')) {
   try {
     const response=await fetch(new Request(e.request,{cache:'no-cache'}));
     if(response.ok){await c.put(u.href,response.clone());return response}
     return await c.match(u.href)||response;
   } catch(error){const saved=await c.match(u.href);if(saved)return saved;throw error}
 }
 return await c.match(u.href)||fetch(e.request)})())});
