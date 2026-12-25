/* Dragon missions, offline support: keeps a copy of this one page on the device so it starts without internet.
   It is the same helper that Declan-craft has, for this folder only; it never touches the game's own copy.
   Online, the newest version is used; the saved copy covers no connection, a very slow one, or the website being unavailable. */
const CACHE = 'dragon-missions-cefb798d11f9';
/* music and voices: big files that never change under their name in one version. They are fetched one after the other once the page is
   there, kept in a cache of their own, and from then on always taken from it */
const SOUNDS = 'dragon-sounds-4a9c98140622', AUDIO = ["audio/battle3.mp3","audio/cave1.mp3","audio/crowd2.mp3","audio/deep1.mp3","audio/end1.mp3","audio/flight2.mp3","audio/friends2.mp3","audio/giant1.mp3","audio/heart2.mp3","audio/lamps1.mp3","audio/rocks1.mp3","audio/sneak1.mp3","audio/storm1.mp3","audio/teller-0.mp3","audio/teller-1.mp3","audio/teller-2.mp3","audio/teller-3.mp3","audio/teller-3b.mp3","audio/teller-4.mp3","audio/teller-5.mp3","audio/teller-6.mp3","audio/teller-book.mp3","audio/whale1.mp3"];
const CORE = ['./', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith('dragon-missions-') && k !== CACHE) || (k.startsWith('dragon-sounds-') && k !== SOUNDS)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* the page asks for this a little after it has started: all the music, so that it is there without internet too */
self.addEventListener('message', e => {
  if (e.data === 'keep the music') e.waitUntil(caches.open(SOUNDS).then(async c => { for (const f of AUDIO) if (!(await c.match(f))) await c.add(f).catch(() => {}); }));
});

function soundFile(req) {   // (whole files only: a part of one cannot be kept)
  return caches.open(SOUNDS).then(c => c.match(req.url).then(r => r || fetch(req.url).then(res => { if (res.ok) c.put(req.url, res.clone()); return res; })));
}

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
  if (/\/audio\/[^/]+$/.test(new URL(req.url).pathname)) { e.respondWith(soundFile(req)); return; }
  e.respondWith(networkFirst(req, req.mode === 'navigate' ? './' : req));
});
