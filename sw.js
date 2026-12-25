/* Declan-craft offline support: keeps a copy of the game on the device so it starts without internet.
   Online, the newest version is used; the saved copy covers no connection, a very slow one,
   or the website being unavailable. */
const CACHE = 'declan-craft-f0f871609f3f';
const CORE = ['./', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
/* Pages in folders of their own bring their own offline helper: leave them alone, or one of them would be saved in place of the game. */
const OTHERS = ['dragons/'].map(d => new URL(d, self.location.href).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('declan-craft-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* (the answer only counts once all of it is here: on weak internet the page may start to come and then hardly move,
   or break off, and then the saved copy is the one to use) */
function networkFirst(req, key, e) {
  return new Promise(resolve => {
    let settled = false;
    const done = r => { if (!settled) { settled = true; resolve(r); } };
    const saved = () => caches.match(key);
    const timer = setTimeout(() => saved().then(r => { if (r) done(r); }), 4000);
    const all = fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone();
        return res.clone().blob().then(() => {
          clearTimeout(timer);
          done(res);
          return caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});   // (also when the saved copy was used: the next start has the new one)
        }, () => saved().then(r => { clearTimeout(timer); done(r || res); }));
      }
      if (res.type === 'opaqueredirect') { clearTimeout(timer); done(res); }
      else return saved().then(r => { clearTimeout(timer); done(r || res); });
    }, () => saved().then(r => { clearTimeout(timer); done(r || Response.error()); }));
    e.waitUntil(all);
  });
}

function cacheFirst(req) {
  return caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (OTHERS.some(d => req.url.startsWith(d))) return;
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req, req.mode === 'navigate' ? './' : req, e));
  else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(cacheFirst(req));
});
