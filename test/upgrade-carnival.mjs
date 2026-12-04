// Upgrading a Sunny Valley world to the carnival: a world saved by the version before (with a gold tower built just
// where the carnival would have gone) opens with the tower still standing, and the carnival on another side of the
// village instead.
// Usage: node test/upgrade-carnival.mjs <the previous version's dist/declan-craft.html>
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname);
if (!process.argv[2]) { console.error('usage: node test/upgrade-carnival.mjs <previous build .html>'); process.exit(2); }
const pages = { '/old.html': fs.readFileSync(process.argv[2]), '/new.html': fs.readFileSync(path.join(dir, '..', 'dist', 'declan-craft.html')) };
const server = http.createServer((req, res) => { const b = pages[req.url]; res.writeHead(b ? 200 : 404, { 'Content-Type': 'text/html' }); res.end(b || ''); }).listen(0);
const base = 'http://localhost:' + server.address().port;
let fails = 0; const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  const errs = [];
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const open = async (p, file) => { await p.goto(base + file, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: 90000 }); };
  const waitFor = (p, fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms, polling: 250 }).then(() => true, () => false);
  const P = await ctx.newPage(); P.on('pageerror', e => errs.push(e.message));

  // 1. the version before: a new Sunny Valley world
  await open(P, '/old.html');
  await P.evaluate(() => { game.dragLook = true; game.startWorld('valley', 'survival', true); });
  await waitFor(P, () => game.state === 'playing', 90000);
  await sleep(3000);
  const seed = await P.evaluate(() => { game.day = 4; game.save(); return game.seed; });
  const fresh = await P.evaluate(() => JSON.parse(store.get(saveKey('valley'))));
  await P.evaluate(() => game.quitToTitle());

  // 2. the new version works out where the carnival would go in that world
  await open(P, '/new.html');
  const plan = await P.evaluate(([seed, edits]) => {
    const best = game.gen.carnival('valley', seed, []), next = best && game.gen.carnival('valley', seed, [best.id]);
    return { best: best && { id: best.id, x: best.x, y: best.y, z: best.z }, next: next && next.id, touching: game.gen.carnivalTouching('valley', seed, edits.map(k => k.split(',').map(Number))) };
  }, [seed, Object.keys((fresh.world && fresh.world.edits) || {})]);
  check('a world from the version before has no carnival flag; the new version finds a spot for one beside the village', !fresh.carnival && !!plan.best && !!plan.next, plan);
  check('with nothing built there, the best spot is free', !plan.touching.includes(plan.best.id), plan.touching);

  // 3. back in the version before: a gold tower right where the carnival would go
  await open(P, '/old.html');
  await P.evaluate(() => { game.dragLook = true; game.startWorld('valley', 'survival', false); });
  await waitFor(P, () => game.state === 'playing', 90000);
  await P.evaluate(b => { Object.assign(game.player, { x: b.x + 0.5, y: b.y + 30, z: b.z + 0.5, vx: 0, vy: 0, vz: 0, flying: true }); }, plan.best);
  await waitFor(P, b => game.world.readyAround(b.x + 0.5, b.z + 0.5, 1) >= 1, 90000, plan.best);
  const old = await P.evaluate(b => {
    const w = game.world;
    let top = 120; while (top > 1 && w.getBlock(b.x, top, b.z) === B.AIR) top--;
    for (let dy = 1; dy <= 5; dy++) w.setBlock(b.x, top + dy, b.z, B.GOLD_BLOCK, 0);
    game.player.inv[4] = { id: I.DIAMOND, count: 7 };
    game.save();
    return { top, hub: BLOCKS[w.getBlock(b.x, b.y + 13, b.z - 10)].name };
  }, plan.best);
  const oldSave = await P.evaluate(() => JSON.parse(store.get(saveKey('valley'))));
  check('the version before saved the world with the tower in it', !oldSave.carnival && Object.keys(oldSave.world.edits).length > 0, old);
  await P.evaluate(() => game.quitToTitle());

  // 4. the new version opens it
  await open(P, '/new.html');
  await P.evaluate(() => { game.dragLook = true; game.startWorld('valley', 'survival', false); });
  await waitFor(P, () => game.state === 'playing', 90000);
  await P.evaluate(b => { Object.assign(game.player, { x: b.x + 0.5, y: b.y + 30, z: b.z + 0.5, vx: 0, vy: 0, vz: 0, flying: true }); }, plan.best);
  await waitFor(P, b => game.world.readyAround(b.x + 0.5, b.z + 0.5, 1) >= 1, 90000, plan.best);
  await sleep(1500);
  const N = await P.evaluate(([b, top]) => {
    const w = game.world, c = carnSite(), nm = (x, y, z) => BLOCKS[w.getBlock(x, y, z)].name;
    return { vb: game.overVB.filter(v => /^carn/.test(v)), site: c && { id: c.id, x: c.x, y: c.y, z: c.z, s: c.s }, tower: [1, 5].map(dy => nm(b.x, top + dy, b.z)).join(), day: game.day, diamonds: game.player.inv[4] && game.player.inv[4].count, staffHere: game.entities.filter(e => e.prof === 'carnie' && !e.removed && Math.hypot(e.x - b.x, e.z - b.z) < 30).length };
  }, [plan.best, old.top]);
  check('it opens: the day, your things and the gold tower are all there', N.tower === 'Block of Gold,Block of Gold' && N.day === 4 && N.diamonds === 7, N);
  check('the spot with the tower on it is given up, and the carnival goes to another one', N.vb.includes(plan.best.id) && !!N.site && N.site.id !== plan.best.id && !N.vb.includes(N.site.id) && N.staffHere === 0, { vb: N.vb, site: N.site });
  if (N.site) {
    await P.evaluate(c => { Object.assign(game.player, { x: c.x + 0.5, y: c.y + 1.02, z: c.z + 0.5 + 12 * c.s, vx: 0, vy: 0, vz: 0, flying: false }); }, N.site);
    await waitFor(P, c => game.world.readyAround(c.x + 0.5, c.z + 0.5, 3) >= 1, 90000, N.site);
    const staff = await waitFor(P, () => game.entities.filter(e => e.prof === 'carnie' && !e.removed).length === 7, 20000);
    const there = await P.evaluate(() => { const c = carnSite(), w = game.world, L = c.L; return { hub: BLOCKS[w.getBlock(c.x + L.wheel[0], c.y + L.wheel[2], c.z + c.s * L.wheel[1])].name, gate: BLOCKS[w.getBlock(c.x, c.y + 5, c.z + c.s * L.hd)].name, bell: BLOCKS[w.getBlock(c.x + L.bell[0], c.y + L.bell[2] + 1, c.z + c.s * L.bell[1])].name }; });
    check('the carnival is built there in the old world, with its helpers', staff && there.hub === 'Glowstone' && there.gate === 'Glowstone' && there.bell === 'Block of Gold', there);
  }
  // 5. saved again and opened again: the same
  await P.evaluate(() => { game.save(); });
  const newSave = await P.evaluate(() => JSON.parse(store.get(saveKey('valley'))));
  await P.evaluate(() => game.quitToTitle());
  await P.evaluate(() => { game.startWorld('valley', 'survival', false); });
  await waitFor(P, () => game.state === 'playing', 90000);
  await sleep(2000);
  const again = await P.evaluate(() => ({ vb: game.overVB.filter(v => /^carn/.test(v)), site: carnSite() && carnSite().id }));
  check('saved by the new version (and marked so), it opens the same way again', newSave.carnival === 1 && again.vb.join() === N.vb.join() && again.site === (N.site && N.site.id), { flag: newSave.carnival, again });
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close(); server.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('HARNESS', e.message); process.exit(2); });
