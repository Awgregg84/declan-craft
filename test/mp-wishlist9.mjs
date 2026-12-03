// The eighth wish list, playing together. Sections can be picked: node test/mp-wishlist9.mjs helper quests carnival nether
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname), out = path.join(dir, 'shots');
const { PeerServer } = require(path.join(dir, '..', 'tools', 'node_modules', 'peer'));
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(dir, '..', 'dist', 'declan-craft.html'));
const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); }).listen(0);
const PEER_PORT = 9100 + Math.floor(Math.random() * 800);
const peer = PeerServer({ port: PEER_PORT, host: '127.0.0.1', path: '/' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
const HOST = { skin: 'declan', name: 'Declan', pid: 'hostpid0001' };
const GUEST = { skin: 'sister', name: 'Cora', pid: 'guestpid002' };
const GID = GUEST.pid;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection'] });
  const url = 'http://localhost:' + server.address().port + '/';
  async function open(profile, label) {
    const ctx = await browser.newContext({ viewport: { width: 800, height: 520 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(([port, prof]) => {
      window.DC_NET = { host: '127.0.0.1', port, secure: false, path: '/', key: 'peerjs', iceServers: [], mqtt: [] };
      if (!localStorage.getItem('declancraft:v1:profile')) localStorage.setItem('declancraft:v1:profile', JSON.stringify(prof));
    }, [PEER_PORT, profile]);
    const p = await ctx.newPage();
    p.errs = []; p.on('pageerror', e => p.errs.push(label + ': ' + e.message));
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: 60000 });
    await p.evaluate(() => {
      window.__fx = new Set();
      const pf = MP.playFx.bind(MP); MP.playFx = function (list) { if (Array.isArray(list)) for (const f of list) if (Array.isArray(f)) window.__fx.add(f[0] + (f[0] === 'sfx' ? ':' + SFX_NET[f[4]] : '')); return pf(list); };
      window.T = {
        ents: type => game.entities.filter(e => !e.removed && e.type === type),
        aim(tx, ty, tz) { const pl = game.player, dx = tx - pl.x, dy = ty - (pl.y + pl.eye), dz = tz - pl.z; pl.yaw = Math.atan2(-dx, -dz); pl.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
        tap() { const i = game.input; i.use = true; i.usePressed = true; i.useOnce = true; },
        count: id => game.player.inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0),
        hold(id, n, ex) { const pl = game.player; pl.inv[0] = id ? Object.assign({ id, count: n || 1 }, ex || {}) : null; pl.sel = 0; game.ui.dirty = true; },
        chat: re => Array.from(document.querySelectorAll('#chat-log div')).some(d => re.test(d.textContent)),
      };
    });
    return p;
  }
  const waitFor = (p, fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const H = await open(HOST, 'host'), G = await open(GUEST, 'guest');
  const settle = () => sleep(600);

  await H.evaluate(() => { game.dragLook = true; ui.hostMode = true; game.startWorld('valley', 'survival', true); });
  await waitFor(H, () => game.state === 'playing' && MP.roomOpen, 120000);
  const code = await H.evaluate(() => MP.code);
  await G.evaluate(code => { game.dragLook = true; MP.join(code); }, code);
  await waitFor(H, () => !el('join-prompt').hidden, 30000);
  await H.evaluate(() => MP.answerPrompt(true));
  check('guest joins', await waitFor(G, () => game.state === 'playing' && MP.welcomed, 120000));

  // a big stone floor in the sky with a deep pool in one corner, both players on it
  const S = await H.evaluate(() => {
    const w = game.world, pl = game.player, x = Math.floor(pl.x), y = 100, z = Math.floor(pl.z);
    game.settings.difficulty = 2; game.settings.animals = false; w.time = 0.25; MP.syncTime();
    for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) { w.setBlock(x + dx, y - 1, z + dz, B.STONE, 0); for (let k = 0; k < 8; k++) w.setBlock(x + dx, y + k, z + dz, B.AIR, 0); }
    for (let dx = -16; dx <= -6; dx++) for (let dz = -16; dz <= -6; dz++) { const edge = dx === -16 || dx === -6 || dz === -16 || dz === -6; for (let k = 1; k <= 8; k++) w.setBlock(x + dx, y - k, z + dz, edge || k === 8 ? B.STONE : B.WATER, 0); }
    Object.assign(pl, { x: x + 0.5, y, z: z + 8.5, vx: 0, vy: 0, vz: 0, flying: false, yaw: 0, pitch: 0 });
    return { x, y, z };
  });
  await waitFor(G, S => game.world.getBlock(S.x + 16, S.y - 1, S.z + 16) === B.STONE && game.world.getBlock(S.x - 9, S.y - 4, S.z - 9) === B.WATER, 15000, S);
  await G.evaluate(S => Object.assign(game.player, { x: S.x + 3.5, y: S.y, z: S.z + 8.5, vx: 0, vy: 0, vz: 0, flying: false }), S);
  await sleep(800);

  const want = process.argv.slice(2), on = k => !want.length || want.includes(k);
  /* the host starts another world and she joins it again */
  async function hostAgain(slot, before) {
    await G.evaluate(() => game.quitToTitle());
    await H.evaluate(() => game.quitToTitle());
    await sleep(1500);
    await H.evaluate(slot => { ui.hostMode = true; game.startWorld(slot, 'survival', true); }, slot);
    await waitFor(H, () => game.state === 'playing' && MP.roomOpen, 120000);
    if (before) await H.evaluate(before);
    const code = await H.evaluate(() => MP.code);
    await G.evaluate(code => { MP.join(code); }, code);
    await waitFor(H, () => !el('join-prompt').hidden, 30000);
    await H.evaluate(() => MP.answerPrompt(true));
    return waitFor(G, () => game.state === 'playing' && MP.welcomed, 120000);
  }

  if (on('helper')) {
    // each player's helper is their own: its colour and level show beside them on the other iPad; a guest's helper fetches and dazzles too
    await H.evaluate(() => { const b = buddy(); b.c = 0; b.xp = 0; b.on = 1; });
    await G.evaluate(() => { const b = buddy(); b.c = 2; b.xp = 800; b.on = 1; b.name = 'Twinkle'; });
    check('each sees the other\'s helper: its own colour, and how grown it is', await waitFor(H, gid => { const r = MP.remotes.get(gid); return r && (r.buddy & 1) === 1 && ((r.buddy >> 1) & 7) === 2 && ((r.buddy >> 4) & 7) === 4; }, 8000, GID) && await waitFor(G, () => { const r = MP.remotes.get('host'); return r && (r.buddy & 1) === 1 && ((r.buddy >> 1) & 7) === 0 && ((r.buddy >> 4) & 7) === 0; }, 8000));
    await H.evaluate(S => { for (const e of game.entities) if (e.mob) e.removed = true; Object.assign(game.player, { x: S.x + 12.5, y: S.y, z: S.z + 12.5 }); }, S);
    await G.evaluate(() => { const pl = game.player; dropItem(game, pl.x + 4.5, pl.y + 0.5, pl.z, I.EMERALD, 3); });
    check('things on the ground come over to her (her helper is level 5)', await waitFor(G, () => T.count(I.EMERALD) === 3, 10000), await G.evaluate(() => T.count(I.EMERALD)));
    const zid = await H.evaluate(() => { const r = MP.remotes.get('guestpid002'), z = spawnMob(game, 'zombie', r.tx + 3, r.ty, r.tz); window.__z = z; return z.nid; });
    await G.evaluate(() => { BUD.zapT = 0; BUD.scanT = 0; BUD.warnT = 0; });
    check('a monster that comes close to her is dazzled, on the host', await waitFor(H, () => window.__z.stun > 0 && window.__z.frozen > 0, 8000));
    check('and her helper warns her about it', await waitFor(G, () => T.chat(/Twinkle: Careful! A zombie/), 8000));
    await H.evaluate(() => { window.__z.removed = true; });
    await G.evaluate(() => { buddy().on = 0; });
    check('when she puts it away, it is gone from the host\'s iPad too', await waitFor(H, gid => (MP.remotes.get(gid).buddy & 1) === 0, 8000, GID));
    await G.evaluate(() => { buddy().on = 1; });
    await sleep(500);
  }

  if (on('quests')) {
    // each player has their own quest; a guest's is kept with her things on the host's iPad
    const vid = await H.evaluate(S => { for (const e of game.entities) if (e.mob) e.removed = true; game.stats.quest = null; const v = spawnMob(game, 'villager', S.x + 3.5, S.y, S.z + 4.5, { prof: 'farmer', home: [S.x + 3.5, S.z + 4.5], vseed: 1000 }); return v.nid; }, S);
    await G.evaluate(S => { game.stats.quest = null; game.stats.quests = 0; Object.assign(game.player, { x: S.x + 3.5, y: S.y, z: S.z + 8.5, yaw: 0, pitch: 0, vx: 0, vz: 0 }); }, S);
    check('she sees the villager with something to ask (an exclamation mark over its head)', await waitFor(G, vid => { const e = game.entities.find(q => q.nid === vid); return e && questHasOffer(e) && [...document.querySelectorAll('#quest-marks .quest-mark')].some(m => m.style.display !== 'none' && m.textContent === '!'); }, 10000, vid));
    const gtap = async () => { await waitFor(G, vid => game.entities.some(q => q.nid === vid && !q.removed), 15000, vid); await G.evaluate(vid => { const e = game.entities.find(q => q.nid === vid), pl = game.player; Object.assign(pl, { x: e.x, z: e.z + 2.2, vx: 0, vz: 0 }); T.aim(e.x, e.y + 1.2, e.z); pl.useCd = 0; }, vid); await sleep(300); await G.evaluate(vid => { const e = game.entities.find(q => q.nid === vid); T.aim(e.x, e.y + 1.2, e.z); game.player.useCd = 0; T.tap(); }, vid); await sleep(600); };
    await G.evaluate(vid => { game.entities.find(q => q.nid === vid).questOffer = { g: 'villager', k: 'fetch', id: B.OAK_LOG, n: 4, why: 'My roof needs mending.', r: [[I.EMERALD, 2], [I.COIN, 10], [toolId(3, 3), 1, [['sharpness', 3]]]] }; }, vid);
    await gtap();
    const took = await G.evaluate(() => { const r = el('quest-talk'), o = { open: !!r && !r.hidden, text: r && el('quest-text').textContent }; if (o.open) el('quest-yes').click(); return o; });
    check('she takes the quest; the host keeps it with her things (the host has no quest of his own)', took.open && /Hello, Cora! Could you help me\? Please bring me 4 Oak Logs/.test(took.text) && await waitFor(H, gid => { const d = MP.guestSaves[gid]; return d && /"k":"fetch"/.test(d.q || '') && game.stats.quest == null; }, 10000, GID), took);
    await G.evaluate(() => { T.hold(B.OAK_LOG, 4); });
    await sleep(600);
    await gtap();
    const fin = await G.evaluate(() => { const r = el('quest-talk'), o = { open: !!r && !r.hidden, text: r && el('quest-text').textContent }; if (o.open) el('quest-yes').click(); return new Promise(res => setTimeout(() => { const sw = game.player.inv.find(q => q && q.id === toolId(3, 3)); o.logs = T.count(B.OAK_LOG); o.em = T.count(I.EMERALD); o.coins = T.count(I.COIN); o.ench = sw && sw.tag && JSON.stringify(sw.tag.ench); o.n = game.stats.quests; o.quest = game.stats.quest; res(o); }, 500)); });
    check('she brings the logs back and gets her reward, an enchanted sword among it', fin.open && /You did it, Cora!/.test(fin.text) && fin.logs === 0 && fin.em === 2 && fin.coins === 10 && fin.ench === '[["sharpness",3]]' && fin.n === 1 && fin.quest === null, fin);
    check('the host keeps how many quests she has done', await waitFor(H, gid => { const d = MP.guestSaves[gid]; return d && d.qn === 1 && !d.q; }, 10000, GID), await H.evaluate(gid => { const d = MP.guestSaves[gid]; return d && [d.qn, d.q]; }, GID));
    await H.evaluate(() => { for (const e of game.entities) if (e.mob) e.removed = true; });
  }

  if (on('carnival')) {
    // the carnival is in the same place for both; each plays their own games and has their own tickets
    const C = await H.evaluate(() => { const c = carnSite(), p = carnAt(c, -1, 12); game.stats.tickets = 0; game.settings.difficulty = 0; Object.assign(game.player, { x: p[0], y: c.y + 1.02, z: p[1], vx: 0, vy: 0, vz: 0, flying: false }); return { id: c.id, x: c.x, y: c.y, z: c.z }; });
    const gC = await G.evaluate(() => { const c = carnSite(), p = c && carnAt(c, 1, 12); if (c) { game.stats.tickets = 0; Object.assign(game.player, { x: p[0], y: c.y + 3, z: p[1], vx: 0, vy: 0, vz: 0, flying: true }); } return c && { id: c.id, x: c.x, y: c.y, z: c.z }; });
    check('her game has the carnival in the same place as the host\'s', !!gC && gC.id === C.id && gC.x === C.x && gC.y === C.y && gC.z === C.z, { C, gC });
    await waitFor(G, () => { const c = carnSite(); return game.world.getBlock(c.x, c.y, c.z) !== B.UNLOADED && game.world.getBlock(c.x + c.L.cans[0], c.y, c.z - 6 * c.s) !== B.UNLOADED; }, 60000);
    await G.evaluate(() => { const c = carnSite(); Object.assign(game.player, { y: c.y + 1.02, flying: false }); });
    check('she sees the seven carnival helpers, each at their own ride or game', await waitFor(G, () => game.entities.filter(e => e.type === 'villager' && e.prof === 'carnie' && !e.removed).map(e => carnJob(e)).sort().join() === 'bell,cans,cars,darts,gnomes,prizes,wheel', 20000), await G.evaluate(() => game.entities.filter(e => e.prof === 'carnie').map(e => carnJob(e)).join()));
    const gcarn = async job => { await G.evaluate(job => { const e = game.entities.find(q => q.prof === 'carnie' && !q.removed && carnJob(q) === job), pl = game.player, c = carnSite(); Object.assign(pl, { x: e.x, y: c.y + 1.02, z: e.z - 3 * c.s * Math.sign((e.z - c.z - 0.5) * c.s), vx: 0, vz: 0 }); T.aim(e.x, e.y + 1.2, e.z); pl.useCd = 0; }, job); await sleep(350); await G.evaluate(job => { const e = game.entities.find(q => q.prof === 'carnie' && !q.removed && carnJob(q) === job); T.aim(e.x, e.y + 1.2, e.z); game.player.useCd = 0; T.tap(); }, job); await sleep(600); await G.evaluate(() => el('carn-yes') && el('carn-yes').click()); await sleep(400); };
    // the wheel
    await gcarn('wheel');
    check('she hops on the Ferris wheel: on the host\'s iPad she is sitting in a seat', await G.evaluate(() => !!CARN.seat && CARN.seat.kind === 'wheel') && await waitFor(H, gid => { const r = MP.remotes.get(gid); return r && r.carn === 1 && r.riding === 'car'; }, 8000, GID));
    await H.evaluate(() => { game.world.clock += 24; MP.syncTime(); });
    check('the wheel turns by the world\'s clock, so the host sees her go up and over the top', await waitFor(H, gid => { const r = MP.remotes.get(gid), c = carnSite(); return r.y - c.y > 17; }, 10000, GID), await H.evaluate(gid => { const r = MP.remotes.get(gid), c = carnSite(); return Math.round(r.y - c.y); }, GID));
    await G.evaluate(() => { game.input.sneak = true; });
    const gotOff = await waitFor(G, () => !CARN.seat, 10000);
    await G.evaluate(() => { game.input.sneak = false; });
    check('she gets off, and is standing again on the host\'s iPad', gotOff && await waitFor(H, gid => { const r = MP.remotes.get(gid); return r.carn === 0 && !r.riding; }, 8000, GID));
    // a game, and her tickets
    await gcarn('bell');
    await G.evaluate(() => { const g = CARN.game; g.pt = 0.99; g.cd = 0; T.tap(); });
    check('she rings the bell and wins 5 tickets; the host keeps her tickets with her things (the host has none)', await waitFor(G, () => !CARN.game && game.stats.tickets === 5, 8000) && await waitFor(H, gid => { const d = MP.guestSaves[gid]; return d && d.tk === 5 && (game.stats.tickets | 0) === 0; }, 10000, GID), await G.evaluate(() => game.stats.tickets));
    await gcarn('prizes');
    await G.evaluate(() => { const r = el('carn-talk'); r.querySelector('#carn-prize-1').click(); });
    await sleep(400);
    await G.evaluate(() => { el('carn-no') && el('carn-no').click(); });
    check('she swaps 3 of them for cotton candy', await G.evaluate(() => T.count(I.COTTON_CANDY) === 1 && game.stats.tickets === 2) && await waitFor(H, gid => MP.guestSaves[gid].tk === 2, 10000, GID));
    // the bumper cars, together
    await gcarn('cars');
    await H.evaluate(() => { carnStart('cars'); });
    check('both get into bumper cars: each sees the other in one', await waitFor(H, gid => { const r = MP.remotes.get(gid); return r && r.carn === 2; }, 8000, GID) && await waitFor(G, () => { const r = MP.remotes.get('host'); return r && r.carn === 2; }, 8000));
    await H.evaluate(() => { const c = carnSite(), A = carnArena(c), st = CARN.seat; st.x = A[0] + 2; st.z = A[1] + 2; st.v = 0; });
    await sleep(600);
    await G.evaluate(() => { const r = MP.remotes.get('host'), st = CARN.seat; st.bumps = 0; st.hitT = 0; st.x = r.x + 0.6; st.z = r.z; });
    check('she drives into his car and bounces off it: a bump', await waitFor(G, () => CARN.seat && CARN.seat.bumps >= 1 && Math.hypot(CARN.seat.x - MP.remotes.get('host').x, CARN.seat.z - MP.remotes.get('host').z) > 1, 8000), await G.evaluate(() => CARN.seat && CARN.seat.bumps));
    await H.evaluate(() => { game.input.sneak = true; }); await G.evaluate(() => { game.input.sneak = true; });
    await waitFor(H, () => !CARN.seat, 10000); await waitFor(G, () => !CARN.seat, 10000);
    await H.evaluate(() => { game.input.sneak = false; }); await G.evaluate(() => { game.input.sneak = false; });
    check('both get out with tickets, and nobody is hurt', await H.evaluate(() => !CARN.seat && game.stats.tickets >= 1 && game.player.health === 20) && await G.evaluate(() => !CARN.seat && game.stats.tickets >= 3 && game.player.health === 20));
    await H.evaluate(S => { Object.assign(game.player, { x: S.x + 0.5, y: S.y, z: S.z + 8.5, vx: 0, vy: 0, vz: 0 }); game.settings.difficulty = 2; }, S);
    await G.evaluate(S => { Object.assign(game.player, { x: S.x + 3.5, y: S.y, z: S.z + 8.5, vx: 0, vy: 0, vz: 0 }); }, S);
    await sleep(1500);
  }

  if (on('nether')) {
    // a guest's Portal Kit builds a lit portal in the host's world, and both go through it together
    await G.evaluate(S => { Object.assign(game.player, { x: S.x + 3.5, y: S.y, z: S.z + 8.5, yaw: 0, pitch: 0, vx: 0, vz: 0 }); T.hold(I.PORTAL_KIT, 1); T.aim(S.x + 3.5, S.y, S.z + 5.5); game.player.useCd = 0; T.tap(); }, S);
    const count = S => { const w = game.world; let p = 0, o = 0; for (let x = S.x - 2; x <= S.x + 8; x++) for (let y = S.y - 1; y <= S.y + 4; y++) for (let z = S.z + 3; z <= S.z + 7; z++) { const b = w.getBlock(x, y, z); if (b === B.NETHER_PORTAL) p++; else if (b === B.OBSIDIAN) o++; } return p === 6 && o === 14; };
    check('her Portal Kit builds a lit portal: it is there on the host\'s iPad too', await waitFor(H, count, 10000, S) && await waitFor(G, count, 5000, S) && await G.evaluate(() => T.count(I.PORTAL_KIT) === 0));
    await G.evaluate(S => { Object.assign(game.player, { x: S.x + 4, y: S.y + 0.02, z: S.z + 5.5, vx: 0, vz: 0 }); }, S);
    check('she stands in it and everyone goes to the Nether together', await waitFor(H, () => game.state === 'playing' && game.dim === 'nether', 90000) && await waitFor(G, () => game.state === 'playing' && game.dim === 'nether', 90000));
    check('the host\'s world remembers her portal, for the way home', await H.evaluate(() => game.portals.some(p => p.d === 'over') && game.portals.some(p => p.d === 'nether')), await H.evaluate(() => game.portals.map(p => p.d)));
  }

  check('no page errors', H.errs.length === 0 && G.errs.length === 0, H.errs.concat(G.errs).slice(0, 6));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close(); server.close(); peer.close && peer.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('HARNESS', e.message); process.exit(2); });
