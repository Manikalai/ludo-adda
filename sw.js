/* Ludo Pasanga service worker: works offline, always fetches the newest page when online */
const VERSION='20261212090145';
const CACHE='ludo-pasanga-'+VERSION;
const SHELL=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.protocol!=='https:'&&u.protocol!=='http:')return;
  if(u.origin===location.origin&&u.pathname.endsWith('/version.json'))return; /* always straight from the network */
  const page=r.mode==='navigate'||(u.origin===location.origin&&(u.pathname.endsWith('/')||u.pathname.endsWith('.html')||u.pathname.endsWith('.js')));
  if(page){ /* network first, skipping the browser cache, so updates show straight away; saved copy when offline */
    const key=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html')?'./':u.pathname;
    e.respondWith(fetch(u.origin+u.pathname,{cache:'no-store',credentials:'same-origin'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key)));return;
  }
  /* everything else: cache first, filled from the network (fonts, relay library, sounds, icons) */
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})));
});
