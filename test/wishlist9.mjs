// The eighth wish list, playing alone. Sections can be picked: node test/wishlist9.mjs nether
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname), out = path.join(dir, 'shots');
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(dir, '..', 'dist', 'declan-craft.html'));
const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); }).listen(0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
const want = process.argv.slice(2), on = k => !want.length || want.includes(k);
const FRONT_FACE_OF = d => [4, 1, 5, 0][d & 3];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());   // (the web font can stall the page loading from a test machine; it isn't needed here)
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_CERT|fonts\.g|net::ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('http://localhost:' + server.address().port + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: 90000 });
  const E = (fn, arg) => p.evaluate(fn, arg);
  const waitFor = (fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const shot = async name => { await p.screenshot({ path: path.join(out, 'w9-' + name + '.png') }); };
  await E(() => { game.startWorld('valley', 'survival', true); });
  await waitFor(() => game.state === 'playing', 90000);
  await E(() => {
    game.dragLook = true; game.settings.difficulty = 2; game.world.time = 0.25;
    window.__toasts = []; const t0 = toast; window.toast = (m, s) => { window.__toasts.push(m); return t0(m, s); };
    window.T = {
      stage(x, y, z, r, h) { const w = game.world; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { w.setBlock(x + dx, y - 1, z + dz, B.STONE, 0); for (let k = 0; k < (h || 6); k++) w.setBlock(x + dx, y + k, z + dz, B.AIR, 0); } },
      clearMobs() { for (const e of game.entities) if (e.mob || e.type === 'proj' || e.type === 'item' || e.type === 'tnt' || e.type === 'xp') e.removed = true; },
      aim(tx, ty, tz) { const pl = game.player, dx = tx - pl.x, dy = ty - (pl.y + pl.eye), dz = tz - pl.z; pl.yaw = Math.atan2(-dx, -dz); pl.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
      put(x, y, z, opts) { Object.assign(game.player, { x, y, z, vx: 0, vy: 0, vz: 0, fallDist: 0, flying: false }, opts || {}); },
      hold(id, count, extra) { const pl = game.player; pl.inv[0] = id ? Object.assign({ id, count: count || 1 }, extra || {}) : null; pl.sel = 0; game.ui.dirty = true; },
      count(id) { return game.player.inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0); },
      ents(type) { return game.entities.filter(e => !e.removed && e.type === type); },
      tap() { game.input.use = true; game.input.usePressed = true; game.input.useOnce = true; },
    };
  });
  const base = await E(() => { const pl = game.player; return { x: Math.floor(pl.x), y: 100, z: Math.floor(pl.z) }; });
  const area = (dx, dz) => ({ x: base.x + dx, y: base.y, z: base.z + dz });
  const goto = async C => {
    await E(C => T.put(C.x + 0.5, C.y + 3, C.z + 0.5, { flying: true }), C);
    await waitFor(C => game.world.readyAround(C.x + 0.5, C.z + 0.5, 1) >= 1, 60000, C);
  };

  if (process.env.DBG) {   // (a quick look at something: DBG='code run in the page' node test/wishlist6.mjs dbg)
    const D = area(0, 0);
    await goto(D);
    console.log(JSON.stringify(await E(new Function('D', 'return (async () => {' + process.env.DBG + '})()'), D)));
  }

  if (on('nether')) {
    // ---------- an easier way to the Nether ----------
    const ob = await E(() => ({ iron: blockDrops(B.OBSIDIAN, toolId(2, 0), null).length, stone: blockDrops(B.OBSIDIAN, toolId(1, 0), null).length, diamond: blockDrops(B.OBSIDIAN, toolId(3, 0), null).length, hard: BLOCKS[B.OBSIDIAN].hardness }));
    check('obsidian can be dug with an iron pickaxe now (not a stone one), and quicker', ob.iron === 1 && ob.stone === 0 && ob.diamond === 1 && ob.hard < 25, ob);
    const kit = await E(() => ({ name: itemName(I.PORTAL_KIT), icon: !!ICONS[I.PORTAL_KIT], creative: CREATIVE_LIST.includes(I.PORTAL_KIT), shop: SHOP_BUY.filter(q => q[0] === I.PORTAL_KIT).map(q => q[2]).join(),
      rec: (o => o && o.out === I.PORTAL_KIT)(matchRecipe([B.OBSIDIAN, B.OBSIDIAN, 0, B.OBSIDIAN, B.OBSIDIAN, 0, I.FLINT_AND_STEEL, 0, 0], 3)), plan: PLANS.map(q => q.name).includes('Nether Portal'), blocks: PLANS.find(q => q.key === 'portal').blocks.length }));
    check('a Portal Kit: in Creative, sold at the Declan-craft Store for $30, or made from four obsidian and a flint and steel', kit.name === 'Portal Kit' && kit.icon && kit.creative && kit.shop === '30' && kit.rec, kit);
    // the plan: the outline of the frame; the last block lights it
    const A = area(40, 0);
    await goto(A);
    await E(A => { T.stage(A.x, A.y, A.z, 8, 8); T.put(A.x + 0.5, A.y, A.z + 4.5, { yaw: 0, pitch: 0 }); game.portals.length = 0; }, A);
    await sleep(500);
    const pl1 = await E(() => { PLANUI.page = PLANS.findIndex(q => q.key === 'portal'); planHere(false); return { cur: PLAN.cur && PLAN.cur.key, total: PLAN.total, list: PLAN.list.map(b => b.slice(0, 3)) }; });
    check('the Book of Building Plans has a Nether Portal: ten blocks of obsidian to put in the outline', kit.plan && kit.blocks === 10 && pl1.cur === 'portal' && pl1.total === 10, { cur: pl1.cur, total: pl1.total });
    await E(list => { const w = game.world; list.slice(0, 9).forEach(b => w.setBlock(b[0], b[1], b[2], B.OBSIDIAN, 0)); }, pl1.list);
    await sleep(1200);
    const part = await E(() => ({ hud: el('plan-hud').textContent, lit: game.portals.length }));
    await E(list => { const b = list[9]; game.world.setBlock(b[0], b[1], b[2], B.OBSIDIAN, 0); window.__toasts.length = 0; }, pl1.list);
    await sleep(1500);
    const lit = await E(list => { const w = game.world, xs = list.map(b => b[0]), ys = list.map(b => b[1]), z = list[0][2]; let n = 0; for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) if (w.getBlock(x, y, z) === B.NETHER_PORTAL) n++; return { n, portals: game.portals.length, done: !PLAN.cur, said: window.__toasts.some(t => /The portal lights up/.test(t)) }; }, pl1.list);
    check('put the last block in and the portal lights by itself (no flint and steel)', /9 of 10/.test(part.hud) && part.lit === 0 && lit.n === 6 && lit.portals === 1 && lit.done && lit.said, { part, lit });
    await shot('portal-plan');
    // the kit: one tap and a lit portal stands there
    const K = area(80, 0);
    await goto(K);
    await E(K => { T.stage(K.x, K.y, K.z, 8, 8); T.put(K.x + 0.5, K.y, K.z + 4.5, { yaw: 0, pitch: 0 }); game.portals.length = 0; }, K);
    await sleep(500);
    const near = await E(K => { T.hold(I.PORTAL_KIT, 1); window.__toasts.length = 0; T.aim(K.x + 0.5, K.y, K.z + 4.2); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, said: window.__toasts.slice() }), 500)); }, K);
    check('tapped right at your feet, it asks you to stand back (and is not used up)', near.kits === 1 && near.portals === 0 && near.said.some(t => /Stand back a little/.test(t)), near);
    const used = await E(K => { window.__toasts.length = 0; T.aim(K.x + 0.5, K.y, K.z + 1.5); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => { const w = game.world; let p = 0, o = 0; for (let x = K.x - 3; x <= K.x + 3; x++) for (let y = K.y - 1; y <= K.y + 4; y++) for (let z = K.z; z <= K.z + 2; z++) { const b = w.getBlock(x, y, z); if (b === B.NETHER_PORTAL) p++; else if (b === B.OBSIDIAN) o++; } res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, p, o, said: window.__toasts.slice() }); }, 600)); }, K);
    check('tap the ground in front of you with a Portal Kit: a lit portal is built there, and the kit is used up', used.kits === 0 && used.portals === 1 && used.p === 6 && used.o === 14 && used.said.some(t => /A Nether portal!/.test(t)), used);
    await shot('portal-kit');
    const room = await E(K => { const w = game.world; for (let y = K.y; y < K.y + 4; y++) w.setBlock(K.x + 5, y, K.z - 4, B.STONE, 0); T.put(K.x + 5.5, K.y, K.z - 0.5, { yaw: 0, pitch: 0 }); T.hold(I.PORTAL_KIT, 1); window.__toasts.length = 0; T.aim(K.x + 5.5, K.y, K.z - 2.5); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, said: window.__toasts.slice() }), 500)); }, K);
    check('where there is no room it says so, and builds nothing', room.kits === 1 && room.portals === 1 && room.said.some(t => /not room for a portal/.test(t)), room);
    // and it works: stand in it, and you are in the Nether
    const rec = await E(() => { const p = game.portals[0], s = portalSpot(p, 0); T.put(s[0], s[1], s[2]); return p; });
    const went = await waitFor(() => game.state === 'playing' && game.dim === 'nether', 90000);
    check('stand in it for a moment: off to the Nether', went && !!rec, rec);
  }

  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close(); server.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
