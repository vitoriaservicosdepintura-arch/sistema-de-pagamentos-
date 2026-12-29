const C='pagamentos-v192';
const F=['./','index.html','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js','manifest.json','icon-192.png','icon-512.png','/assets/premium-map.css?v=10','/assets/premium-mka.css?v=1','/assets/premium.css?v=28','/assets/ia-projetos.css?v=12','/assets/premium.js?v=3','/assets/fonts/inter-latin-wght-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
// rede primeiro (recebe atualizações), cache quando estiver sem internet
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));});
