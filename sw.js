// A app passou para /app/. Este service worker antigo só limpa as caches e deixa a página principal vir sempre da rede.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
