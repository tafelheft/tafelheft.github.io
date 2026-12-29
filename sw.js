/* Hält die Testseite ohne Internet bereit. Nur Dateien aus diesem Ordner. */
const FACH='tafel-test-2',DATEIEN=['./','index.html','tafel-mischen.js','manifest.webmanifest',
 ...['SourceSans3-Regular','SourceSans3-Bold','PlaywriteDEGrund','PatrickHand-Regular','Caveat'].map(n=>'Schriften/'+n+'.ttf')];
self.addEventListener('install',e=>e.waitUntil(caches.open(FACH).then(c=>c.addAll(DATEIEN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('tafel-test-')&&n!==FACH).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(FACH).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
