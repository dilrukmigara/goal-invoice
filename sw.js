const key='goal-invoice-2'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./app.js','./180.png','./192.png','./512.png','./app.webmanifest'])))
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))}
