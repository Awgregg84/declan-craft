/* Dragon missions, offline support: keeps a copy of this one page on the device so it starts without internet.
   It is the same helper that Declan-craft has, for this folder only; it never touches the game's own copy.
   Online, the newest version is used; the saved copy covers no connection, a very slow one, or the website being unavailable. */
const CACHE = 'dragon-missions-641147d17603';
const CORE = ['./', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('dragon-missions-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function networkFirst(req, key) {
  return new Promise(resolve => {
    let settled = false;
    const done = r => { if (!settled) { settled = true; resolve(r); } };
    const saved = () => caches.match(key);
    const timer = setTimeout(() => saved().then(r => { if (r) done(r); }), 4000);
    fetch(req).then(res => {
      if (res.ok || res.type === 'opaqueredirect') {
        clearTimeout(timer);
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
        done(res);
      } else saved().then(r => { clearTimeout(timer); done(r || res); });
    }, () => saved().then(r => { clearTimeout(timer); done(r || Response.error()); }));
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(networkFirst(req, req.mode === 'navigate' ? './' : req));
});
