const CACHE='repairlens-shell-v1.1';
const shell=['./','./index.html','./styles.css','./src/app.js','./src/core.js','./manifest.webmanifest','./icons/icon.svg','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  e.respondWith((async()=>{const cache=await caches.open(CACHE);if(e.request.mode==='navigate'){try{return await fetch(e.request);}catch{return await cache.match('./index.html');}}const cached=await cache.match(e.request);if(cached)return cached;return fetch(e.request);})());
});
