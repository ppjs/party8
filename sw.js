const cacheName='party-eight-v7',files=['./','index.html','app.js','style.css','pop.png','guess.json','social.json','words.json','app.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('party-eight-')&&x!==cacheName).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request).catch(()=>e.request.mode==='navigate'?c.match('./'):Response.error())))})
