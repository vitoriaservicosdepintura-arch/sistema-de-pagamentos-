// Assistente MkonPay: service worker mínimo (permite instalar no ecrã inicial). A app em si é servida por /app/.
const C='assistente-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.json','icon-192.png','icon-512.png'])));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('assistente-')).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET'||!new URL(e.request.url).pathname.startsWith('/assistente/')) return;
  e.respondWith(fetch(e.request).then(r=>{ const c=r.clone(); caches.open(C).then(x=>x.put(e.request,c)); return r; }).catch(()=>caches.match(e.request))); });
self.addEventListener('notificationclick',e=>{ e.notification.close(); e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>{ for(const c of l){ if('focus' in c) return c.focus(); } return self.clients.openWindow('/assistente/'); })); });
