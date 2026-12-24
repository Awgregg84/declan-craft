// The game and the dragon missions share one website: each must keep its own offline copy, also on a device that still has
// the game's helper from before the dragons came. Run node build.mjs first, then: node dragons/test/site.mjs
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname), site = path.join(dir, '..', '..', 'dist', 'site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
let before = true, mode = 'up', slow = 0, heard = 0;   // (before: the website as it was before the dragons came)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer(async (req, res) => {
  if (mode === 'offline') { req.socket.destroy(); return; }
  const u = new URL(req.url, 'http://x');
  let rel = u.pathname.startsWith('/declan-craft/') ? u.pathname.slice('/declan-craft/'.length) : null;
  if (rel === 'dragons') { res.writeHead(301, { Location: '/declan-craft/dragons/' }); res.end(); return; }   // (as GitHub Pages does)
  if (rel !== null && (rel === '' || rel.endsWith('/'))) rel += 'index.html';
  const f = rel && path.join(site, rel);
  if (slow && f && f.endsWith('.html')) await sleep(slow);
  if (!f || !fs.existsSync(f) || (before && rel.startsWith('dragons/'))) { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end('<h1>404 Not Found</h1>'); return; }
  let body = fs.readFileSync(f);
  if (/\.(mp3|m4a)$/.test(f)) heard++;
  if (rel === 'sw.js' && before) { const old = body.toString().replace(/\n.*OTHERS\.some.*/, ''); if (old.length === body.length) throw new Error('the line about other pages is missing in sw.js'); body = Buffer.from(old); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); res.end(body);
}).listen(0);
const base = 'http://localhost:' + server.address().port + '/declan-craft/', GAME = 'Declan-craft', DRAGONS = (fs.readFileSync(path.join(site, 'dragons', 'index.html'), 'utf8').match(/<title>([^<]*)/) || [])[1]; if (!DRAGONS || DRAGONS === GAME) throw new Error('the dragon page needs a title of its own');
let fails = 0; const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + JSON.stringify(info) : '')); };
(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ ...devices['iPad (gen 7) landscape'] }), p = await ctx.newPage();
  await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });   // (no pictures are needed here)
  const open = async (to) => { try { await p.goto(base + to, { waitUntil: 'load', timeout: 30000 }); return await p.title(); } catch (e) { return e.message.split('\n')[0]; } };
  const calm = async () => { for (let i = 0; i < 2; i++) { await p.evaluate(async () => { await navigator.serviceWorker.ready; for (const r of await navigator.serviceWorker.getRegistrations()) await r.update().catch(() => 0); }); await sleep(1500); } };
  const saved = () => p.evaluate(async () => { const out = {}; for (const n of await caches.keys()) { const c = await caches.open(n); for (const r of await c.keys()) { const k = new URL(r.url).pathname; if (k.endsWith('/')) out[n.replace(/-[0-9a-f]{12}$/, '') + ' ' + k] = ((await (await c.match(r)).text()).match(/<title>([^<]*)/) || [])[1]; } } return out; });
  const right = s => s['declan-craft /declan-craft/'] === GAME && s['dragon-missions /declan-craft/dragons/'] === DRAGONS;
  // 1. a device that has the game from before; then the dragons come
  check('the game opens', await open('') === GAME); await calm(); before = false;
  check('first visit to the dragons, with the old helper still there', await open('dragons/') === DRAGONS); await calm();
  let s = await saved(); check('each saved copy is the right page', right(s), s);
  // 2. no internet
  mode = 'offline';
  check('offline: the game, the dragons, the game again', await open('') === GAME && await open('dragons/') === DRAGONS && await open('') === GAME);
  // 3. to and fro, then a very slow connection
  mode = 'up'; for (const k of ['', 'dragons/', '', 'dragons/']) await open(k); await sleep(500);
  s = await saved(); check('to and fro: the saved copies are still right', right(s), s);
  check('the address without the last slash works too', await open('dragons') === DRAGONS);
  slow = 7000; check('very slow internet: both come from their saved copies', await open('dragons/') === DRAGONS && await open('') === GAME); slow = 0;
  // 4. the music: asked for once the page is there, then it plays without internet, and nothing is fetched twice
  const tunes = fs.existsSync(path.join(site, 'dragons', 'audio')) ? fs.readdirSync(path.join(site, 'dragons', 'audio')) : [];
  if (tunes.length) {
    await open('dragons/'); const ask = () => p.evaluate(async n => { (await navigator.serviceWorker.ready).active.postMessage('keep the music'); for (let i = 0; i < 100; i++) { const k = (await caches.keys()).find(x => x.startsWith('dragon-sounds-')); if (k && (await (await caches.open(k)).keys()).length >= n) return true; await new Promise(r => setTimeout(r, 100)); } return false; }, tunes.length);
    check('all the music is kept (' + tunes.length + ' files)', await ask()); const before2 = heard; await ask(); await sleep(400); check('and not fetched again', heard === before2, heard === before2 ? undefined : [before2, heard]);
    mode = 'offline'; const sizes = await p.evaluate(async list => { const out = []; for (const f of list) { try { out.push((await (await fetch('audio/' + f)).arrayBuffer()).byteLength); } catch (e) { out.push(0); } } return out; }, tunes); mode = 'up';
    check('offline: every file is there and whole', sizes.every((n, i) => n === fs.statSync(path.join(site, 'dragons', 'audio', tunes[i])).size), sizes);
  }
  // 5. the Home Screen icon
  await open('dragons/');
  const m = await p.evaluate(async () => {
    const man = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(), size = src => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth + 'x' + i.naturalHeight); i.onerror = () => r('broken'); i.src = src; });
    const icons = []; for (const i of man.icons) icons.push(i.sizes === await size(new URL(i.src, location.href).href)); return { name: man.short_name, display: man.display, icons, touch: await size(document.querySelector('link[rel=apple-touch-icon]').href), robots: document.querySelector('meta[name=robots]').content };
  });
  check('name, icons and full-screen mode', m.name === 'Dragons' && m.display === 'standalone' && m.icons.length === 3 && m.icons.every(Boolean) && m.touch === '180x180' && m.robots === 'noindex', m);
  await browser.close(); server.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
