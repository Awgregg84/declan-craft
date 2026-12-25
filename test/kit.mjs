// Shared helpers for the check-up tests (checkup-*.mjs): one player, or two playing together through a local PeerJS
// service, in the build in dist/ (or another one: BUILD=/path/to/declan-craft.html node test/checkup-basics.mjs).
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname);
export const BUILD = process.env.BUILD || path.join(dir, '..', 'dist', 'declan-craft.html');
export const SHOTS = path.join(dir, 'shots');
const want = process.argv.slice(2);
export const on = k => !want.length || want.includes(k);   // (sections can be picked: node test/checkup-basics.mjs bed)
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export let fails = 0;
export const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); return ok; };
export const waitFor = (p, fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 100 }).then(() => true, () => false);
let browser, server, port, peer, PEER_PORT; const files = new Map();
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection'];
async function up() {
  if (browser) return;
  browser = await chromium.launch({ args: ARGS });
  server = http.createServer((q, r) => { const f = files.get(q.url.split('?')[0]) || BUILD; r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  port = server.address().port;
}
// one page. opts: { w, h, touch, name, profile, storage: {key: value}, file } -> page at the title screen. page.errs collects page errors.
export async function open(opts = {}) {
  await up();
  if (opts.file) files.set('/b' + files.size + '.html', opts.file);
  const url = 'http://localhost:' + port + (opts.file ? [...files].find(e => e[1] === opts.file)[0] : '/');
  const ctx = opts.ctx || await browser.newContext({ viewport: { width: opts.w || 800, height: opts.h || 520 }, hasTouch: !!opts.touch, isMobile: !!opts.touch, deviceScaleFactor: 1 });
  if (!opts.ctx) {
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(([port, prof, st]) => {
      window.DC_NET = { host: '127.0.0.1', port, secure: false, path: '/', key: 'peerjs', iceServers: [], mqtt: [] };
      if (prof && !localStorage.getItem('declancraft:v1:profile')) localStorage.setItem('declancraft:v1:profile', JSON.stringify(prof));
      for (const k in st || {}) if (!localStorage.getItem(k)) localStorage.setItem(k, st[k]);
    }, [PEER_PORT || 9, opts.profile || { skin: 'declan', name: 'Declan', pid: 'solopid0001' }, opts.storage || null]);
  }
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push((opts.name || 'page') + ': ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: 60000 });
  await p.evaluate(() => {
    window.T = {   // handy things inside the page
      ents: type => game.entities.filter(e => !e.removed && (!type || e.type === type)),
      aim(tx, ty, tz) { const pl = game.player, dx = tx - pl.x, dy = ty - (pl.y + pl.eye), dz = tz - pl.z; pl.yaw = Math.atan2(-dx, -dz); pl.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
      tap() { const i = game.input; i.use = true; i.usePressed = true; i.useOnce = true; },   // one short tap (place / use)
      punch(ms) { const i = game.input; i.mine = true; i.minePressed = true; setTimeout(() => { i.mine = false; }, ms || 60); },
      count: id => game.player.inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
      hold(id, n, ex) { const pl = game.player; pl.inv[0] = id ? Object.assign({ id, count: n || 1 }, ex || {}) : null; pl.sel = 0; game.ui.dirty = true; },
      chat: () => Array.from(document.querySelectorAll('#chat-log div')).map(d => d.textContent),
      put(x, y, z) { Object.assign(game.player, { x, y, z, vx: 0, vy: 0, vz: 0, fallDist: 0 }); },
      // a stone floor in the sky (r blocks each way) with the player standing on it; returns [bx, by, bz], by = the floor's height
      floor(r, y) { const pl = game.player, w = game.world, bx = Math.floor(pl.x), bz = Math.floor(pl.z), by = y || 112; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) w.setBlock(bx + x, by, bz + z, B.STONE, 0); this.put(bx + 0.5, by + 1, bz + 0.5); return [bx, by, bz]; },
      // run the game's own loop quickly without drawing: n steps of dt seconds (long times pass fast)
      fast(sec, dt) { dt = dt || 0.05; const real = renderWorld; renderWorld = () => {}; try { let ts = (game.lastT || 0) * 1000; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; for (let i = 0; i < sec / dt; i++) { ts += dt * 1000; frame(ts); } window.requestAnimationFrame = raf; game.lastT = 0; } finally { renderWorld = real; } },
      bad() { const p = game.player, out = []; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'health', 'food', 'air', 'yaw', 'pitch']) if (!Number.isFinite(p[k])) out.push(k + '=' + p[k]); for (const s of p.inv) if (s && (!(s.count > 0) || !Number.isInteger(s.count) || !itemName(s.id))) out.push('slot ' + JSON.stringify(s)); for (const e of game.entities) if (![e.x, e.y, e.z].every(Number.isFinite)) out.push('entity ' + e.type); return out; },
    };
  });
  return p;
}
// one player in a new world. opts as open(), plus { world: 'valley'|'sky'|'hogwarts'|'falls'|'ghost'|'life'|'marsworld'|'hardcore', mode }
export async function solo(opts = {}) {
  const p = await open(opts);
  await p.evaluate(([w, m]) => { game.dragLook = true; game.startWorld(w, m, true); }, [opts.world || 'valley', opts.mode || 'survival']);
  if (!await waitFor(p, () => game.state === 'playing', 120000)) console.log('NOT PLAYING', await p.evaluate(() => game.state));
  return p;
}
// two players in one world -> { H, G, code }. opts: { world, mode, hostFile, guestFile, w, h, touch }
export async function pair(opts = {}) {
  if (!peer) {
    const { PeerServer } = require(path.join(dir, '..', 'tools', 'node_modules', 'peer')); PEER_PORT = 9100 + Math.floor(Math.random() * 20000); peer = PeerServer({ port: PEER_PORT, host: '127.0.0.1', path: '/' }); }
  const H = await open({ ...opts, file: opts.hostFile, name: 'host', profile: { skin: 'declan', name: 'Declan', pid: 'hostpid0001' } });
  const G = await open({ ...opts, file: opts.guestFile, name: 'guest', profile: { skin: 'sister', name: 'Cora', pid: 'guestpid002' } });
  await H.evaluate(([w, m]) => { game.dragLook = true; ui.hostMode = true; game.startWorld(w, m, true); }, [opts.world || 'valley', opts.mode || 'survival']);
  await waitFor(H, () => game.state === 'playing' && MP.roomOpen, 150000);
  const code = await H.evaluate(() => MP.code);
  await join(H, G, code);
  return { H, G, code };
}
export async function join(H, G, code) {
  await G.evaluate(c => { game.dragLook = true; MP.join(c); }, code);
  await waitFor(H, () => !el('join-prompt').hidden, 60000);
  await H.evaluate(() => MP.answerPrompt(true));
  const ok = await waitFor(G, () => game.state === 'playing' && MP.welcomed, 150000);
  if (!ok) console.log('GUEST DID NOT JOIN');
  return ok;
}
export async function shot(p, name) { fs.mkdirSync(SHOTS, { recursive: true }); const f = SHOTS + '/' + name + '.png'; await p.screenshot({ path: f }); console.log('shot', f); return f; }
export async function done(...pages) { for (const p of pages) if (p) check('no page errors', !p.errs.length, p.errs); await browser.close(); server.close(); console.log('fails', fails); process.exit(fails ? 1 : 0); }
