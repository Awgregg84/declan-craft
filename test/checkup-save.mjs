// Check-up: saving and opening worlds. Sections can be picked: node test/checkup-save.mjs full wheel golem items trip water damaged versions again
// (versions needs the version before: OLD=/path/to/its/declan-craft.html)
import { open, solo, check, done, waitFor, on } from './kit.mjs';
const pages = [];
/* the app is closed and opened again: a new page with the same storage, and Continue */
async function reopen(p, slot, file) {
  await p.evaluate(() => { game.save = () => {}; });   // (a page that was closed saves no more)
  const q = await open({ ctx: p.context(), file, name: 'again' });
  await p.close();
  pages.push(q);
  await go(q, slot);
  return q;
}
async function go(p, slot) {
  await p.evaluate(s => { game.dragLook = true; game.startWorld(s, 'survival', false); }, slot);
  if (!await waitFor(p, () => game.state === 'playing', 120000)) console.log('NOT PLAYING');
}
const start = async o => { const p = await solo(o); pages.push(p); return p; };

if (on('full')) {
  const p = await start({ world: 'sky' });
  const r = await p.evaluate(() => {
    const fill = () => { let s = 'x'.repeat(1 << 23); while (s.length) { try { localStorage.setItem('fill', (localStorage.getItem('fill') || '') + s); } catch (e) { s = s.slice(s.length >> 1 || 1); } } };
    const seen = id => { const e = el(id); return e && !e.hidden && e.getBoundingClientRect().height > 0 ? e.textContent : ''; };
    const real = performance.now.bind(performance); let later = 0; performance.now = () => real() + later;
    game.save(); fill(); const before = localStorage.getItem(saveKey('sky'));
    T.floor(8); game.save();
    const o = { first: el('toast').textContent };
    game.pause(); o.pause = seen('scr-pause') && seen('pause-save'); game.resume();
    el('toast').textContent = ''; later += 150000; game.save(); o.again = el('toast').textContent;
    o.kept = localStorage.getItem(saveKey('sky')) === before;
    localStorage.removeItem('fill'); game.save(); o.works = localStorage.getItem(saveKey('sky')).length > before.length;
    game.pause(); o.quiet = !seen('pause-save'); game.resume();
    el('toast').textContent = ''; fill(); T.floor(9); game.save(); o.anew = el('toast').textContent;
    game.quitToTitle(); o.quit = seen('scr-msg') && seen('msg-text'); localStorage.removeItem('fill'); performance.now = real;
    return o; });
  check('storage full: the player is told that there is no room (not that the browser does not save)', /room/.test(r.first), r.first);
  check('... on the pause screen, where it can be read', /room/.test(r.pause), r.pause);
  check('... again a while later, and after leaving', /room/.test(r.again) && /room/.test(r.quit), [r.again, r.quit]);
  check('the last good save stays, and saving goes on by itself when there is room', r.kept && r.works && r.quiet && !!r.anew, r);
}
if (on('wheel')) {
  let p = await start({ world: 'hardcore' });
  for (const kind of ['wheel', 'cars']) {
    await p.evaluate(() => { const c = carnSite(), [x, z] = carnAt(c, 2.2, -8); T.put(x, c.y + 1.02, z); });
    await waitFor(p, () => { const c = carnSite(); return game.world.readyAround(c.x, c.z, 2) >= 1; }, 60000);
    const r = await p.evaluate(k => { const c = carnSite(); game.player.health = 20; carnStart(k); for (let i = 0; i < 60 && (k === 'wheel' ? game.player.y < c.y + 15 : i < 3); i++) T.fast(0.5); game.pause(); const s = JSON.parse(localStorage.getItem(saveKey('hardcore'))).player; return { seat: !!CARN.seat, up: game.player.y - c.y, saved: s.y - c.y }; }, kind);
    p = await reopen(p, 'hardcore');
    const a = await p.evaluate(() => { const y0 = game.player.y; T.fast(4); const c = carnSite(); return { y0: y0 - c.y, y: game.player.y - c.y, health: game.player.health, state: game.state }; });
    check('closing the app ' + (kind === 'wheel' ? 'high on the Ferris wheel' : 'in a bumper car') + ': you stand safely beside it when you come back', r.seat && a.y0 < 2 && Math.abs(a.y - 1) < 0.6 && a.health === 20 && a.state === 'playing', { r, a });
  }
}
if (on('golem')) {
  let p = await start({ world: 'sky' });
  const hp = await p.evaluate(() => { const [bx, by, bz] = T.floor(8), w = game.world; for (const [x, y] of [[0, 1], [0, 2], [1, 2], [-1, 2]]) w.setBlock(bx + x, by + y, bz + 3, B.IRON_BLOCK, 0); w.setBlock(bx, by + 3, bz + 3, B.PUMPKIN, 0); golemBuildCheck(game, bx, by + 3, bz + 3); const g = T.ents('golem').find(e => e.built); g.hp = 60; game.pause(); return g.hp; });
  p = await reopen(p, 'sky');
  const g = await p.evaluate(() => { const g = T.ents('golem').filter(e => e.built); T.fast(3); return { n: g.length, hp: g[0] && g[0].hp, fell: g[0] && g[0].y < 112, robots: T.ents('robot').length }; });
  check('a golem you built is still there', g.n === 1 && g.hp === hp && !g.fell && !g.robots, g);
}
if (on('items')) {
  let p = await start({ world: 'sky' });
  await p.evaluate(() => { T.floor(6); const pl = game.player; for (let i = 0; i < INV_SIZE; i++) pl.inv[i] = { id: B.STONE, count: 64 }; openInv('inv'); game.uiOpen = true; ui.cursor = { id: I.DIAMOND, count: 7 };
    dropItem(game, pl.x + 4, pl.y + 0.5, pl.z, T.sword = CREATIVE_LIST.find(id => itemName(id) === 'Iron Sword'), 1, false, { dmg: 5, tag: { ench: [['sharpness', 2]] } }); game.pause(); });
  p = await reopen(p, 'sky');
  const r = await p.evaluate(() => { T.fast(2); const it = T.ents('item'), s = it.find(e => e.tag); return { diamonds: T.count(I.DIAMOND) + it.filter(e => e.id === I.DIAMOND).reduce((n, e) => n + e.count, 0), sword: s && s.dmg === 5 && s.tag.ench[0][1] === 2, bad: T.bad() }; });
  check('bag full and the app closed: what was on your finger lies on the ground when you come back', r.diamonds === 7 && !!r.sword && !r.bad.length, r);
  await p.evaluate(() => { game.entities.length = 0; game.player.inv.fill(null); game.settings.keepInv = false; T.put(game.player.x, 113, game.player.z); game.player.inv[0] = { id: I.DIAMOND, count: 30 }; game.player.invuln = 0; game.player.damage(1000, 'fall'); T.fast(0.5); game.save(); });
  p = await reopen(p, 'sky');
  const d = await p.evaluate(() => T.ents('item').filter(e => e.id === I.DIAMOND).reduce((n, e) => n + e.count, 0) + T.count(I.DIAMOND));
  check('"keep items" off: what fell when you died is still lying there', d === 30, d);
}
if (on('trip')) {
  const p = await start({ world: 'sky' });
  const moved = () => waitFor(p, () => game.state === 'playing', 120000);
  await p.evaluate(() => { const [bx, by, bz] = T.floor(8), w = game.world; dropItem(game, bx + 6.5, by + 1.2, bz + 0.5, I.EMERALD, 3); spawnMob(game, 'golem', bx + 0.5, by + 1, bz + 6.5, { built: true }); T.fast(0.5); openInv('inv'); game.uiOpen = true; for (let i = 0; i < INV_SIZE; i++) game.player.inv[i] = { id: B.STONE, count: 64 }; ui.cursor = { id: I.DIAMOND, count: 7 }; game.travel(bx, by + 1, bz); });
  const way = await p.evaluate(() => (JSON.parse(localStorage.getItem(saveKey('sky'))).world.items || []).filter(s => s.id === I.DIAMOND).length);
  await moved();
  const there = await p.evaluate(() => { const r = { dim: game.dim, em: T.ents('item').filter(e => e.id === I.EMERALD).length, dia: T.ents('item').filter(e => e.id === I.DIAMOND).length }; const pl = game.player; game.travel(Math.floor(pl.x), Math.floor(pl.y), Math.floor(pl.z)); return r; });
  await moved();
  const back = await p.evaluate(() => ({ dim: game.dim, em: T.ents('item').filter(e => e.id === I.EMERALD).reduce((n, e) => n + e.count, 0), golem: T.ents('golem').filter(e => e.built).length, dia: T.ents('item').filter(e => e.id === I.DIAMOND).length }));
  check('a trip to the Nether: things on the ground and the golem you built wait at home, once each', there.dim === 'nether' && there.em === 0 && there.dia === 1 && back.dim === 'over' && back.em === 3 && back.golem === 1 && back.dia === 0, { there, back });
  check('what is carried through the portal is in the save made on the way', way === 1, way);
}
if (on('water')) {
  let p = await start({ world: 'sky' });
  const count = q => q.evaluate(() => { const [bx, by, bz] = JSON.parse(localStorage.getItem('at')), out = [0, 0], sum = [0, 0]; for (let x = -20; x <= 20; x++) for (let y = 0; y < 8; y++) for (let z = -20; z <= 20; z++) if (game.world.getBlock(bx + x, by + y, bz + z) === B.WATER) { out[x > 0 ? 1 : 0]++; sum[x > 0 ? 1 : 0] += game.world.getData(bx + x, by + y, bz + z); } return { cut: out[0], fed: out[1], sum: sum[1] }; });
  await p.evaluate(() => { game.player.x = Math.floor(game.player.x / 16) * 16; game.player.z = Math.floor(game.player.z / 16) * 16; });
  await waitFor(p, () => game.world.readyAround(game.player.x, game.player.z, 2) >= 1, 60000);
  await p.evaluate(() => { const b = T.floor(20), w = game.world; localStorage.setItem('at', JSON.stringify(b)); T.put(b[0] + 0.5, b[1] + 1, b[2] + 12.5); for (const x of [-10, 10]) w.setBlock(b[0] + x, b[1] + 5, b[2], B.WATER, 0); T.fast(12); w.setBlock(b[0] - 10, b[1] + 5, b[2], B.AIR, 0); T.fast(0.1); game.pause(); });
  const a = await count(p);
  p = await reopen(p, 'sky');
  await waitFor(p, () => { const pl = game.player; return game.world.readyAround(pl.x, pl.z, 3) >= 1; }, 60000);
  await p.evaluate(() => T.fast(20));
  const b = await count(p);
  check('water running dry when the app was closed goes on running dry', a.cut > 20 && b.cut === 0, { a, b });
  check('... and water with its source still there stays just as it was', a.fed > 20 && b.fed === a.fed && b.sum === a.sum, { a, b });
}
if (on('damaged')) {
  let p = await start({ world: 'sky' });
  const raw = await p.evaluate(() => { const [x, y, z] = T.floor(4); game.world.setBlock(x, y + 1, z + 2, B.GOLD_BLOCK, 0); game.save(); const s = localStorage.getItem(saveKey('sky')).slice(0, -9); game.save = () => {}; localStorage.setItem(saveKey('sky'), s); return s; });
  p = await reopen(p, 'sky');
  const r = await p.evaluate(raw => { game.save(); const keys = Object.keys(localStorage), k = keys.find(k => localStorage.getItem(k) === raw), o = { kept: k || null, fresh: JSON.parse(localStorage.getItem(saveKey('sky'))).day };
    let s = 'x'.repeat(1 << 23); while (s.length) { try { localStorage.setItem('fill', (localStorage.getItem('fill') || '') + s); } catch (e) { s = s.slice(s.length >> 1 || 1); } }
    T.floor(3); game.save(); o.room = Object.keys(JSON.parse(localStorage.getItem(saveKey('sky'))).world.edits).length > 0; localStorage.removeItem('fill'); return o; }, raw);
  check('a saved world that cannot be read is put aside, not written over', !!r.kept && r.fresh === 1, r);
  check('... but it never takes the room a good save needs', r.room, r);
}
if (on('versions')) {
  const OLD = process.env.OLD;
  if (!OLD) console.log('SKIP versions: give the version before as OLD=...');
  else {
    const look = p => p.evaluate(() => { const [x, y, z] = JSON.parse(localStorage.getItem('at')), w = game.world, t = w.getTile(x + 2, y + 1, z), m = w.tiles.get(tileKey(x + 3, y + 1, z)); return { gold: w.getBlock(x, y + 1, z + 4) === B.GOLD_BLOCK, chest: t && t.slots[3] && t.slots[3].count, furnace: m && m.type, robots: T.ents('robot').length, blip: T.ents('blip').length, tanks: T.ents('tank').length, inv: JSON.stringify(game.player.inv), day: game.day, xp: game.player.xp, seed: game.seed, carn: carnSite() && carnSite().id, golems: T.ents('golem').filter(e => e.built).length, things: T.ents('item').filter(e => e.id === I.EMERALD).length }; });
    const same = (a, b) => ['gold', 'chest', 'furnace', 'robots', 'tanks', 'inv', 'day', 'xp', 'seed', 'carn'].every(k => a[k] === b[k]);
    const parts = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem(saveKey('valley'))); return JSON.stringify([s.world.tiles, s.villages, s.portals, s.worldSpawn, s.player.inv]); });
    let p = await start({ world: 'valley', file: OLD });
    await p.evaluate(() => { const b = T.floor(7), [x, y, z] = b, w = game.world, pl = game.player; localStorage.setItem('at', JSON.stringify(b)); w.setBlock(x, y + 1, z + 4, B.GOLD_BLOCK, 0); w.setBlock(x + 2, y + 1, z, B.CHEST, 0); w.getTile(x + 2, y + 1, z, 'chest').slots[3] = { id: I.DIAMOND, count: 9 }; w.setBlock(x + 3, y + 1, z, B.FURNACE, 0); w.getTile(x + 3, y + 1, z, 'furnace');
      makeRobot(game, x - 3.5, y + 1, z + 0.5, myPid(), 2, 'stay', 1); spawnVehicle(game, 'tank', x - 3.5, y + 1, z + 4.5, 1, 3); pl.inv[5] = { id: I.DIAMOND, count: 12 }; game.day = 6; setXp(pl, 40); game.pause(); });
    const a = await look(p), pa = await parts(p);
    p = await reopen(p, 'valley');
    const b = await look(p);
    check('a world from the version before opens with everything in place', a.gold && a.chest === 9 && a.robots === 1 && a.tanks === 1 && same(a, b), { a, b });
    await p.evaluate(() => { game.save(); }); check('... and is saved again the same', await parts(p) === pa);
    await p.evaluate(() => { const [x, y, z] = JSON.parse(localStorage.getItem('at')); spawnMob(game, 'golem', x + 4.5, y + 1, z - 3.5, { built: true }); dropItem(game, x - 5.5, y + 1.2, z - 5.5, I.EMERALD, 4); game.pause(); });
    p = await reopen(p, 'valley', OLD);
    const c = await look(p);
    check('a world from this version opens in the version before with everything it knows in place', same(a, c), c);
    await p.evaluate(() => { game.save(); });
    p = await reopen(p, 'valley');
    const d = await look(p);
    check('... and here again after that', same(a, d) && !(await p.evaluate(() => T.bad())).length, d);
  }
}
if (on('again')) {   // quit and Continue without closing the app
  const p = await start({ world: 'valley' });
  const seat = await p.evaluate(() => { game.setMode('survival'); game.settings.difficulty = 0; game.player.health = 20; carnStart('wheel'); for (let i = 0; i < 60 && game.player.y < carnSite().y + 15; i++) T.fast(0.5); const on = !!CARN.seat; game.pause(); game.quitToTitle(); return on; });
  await p.evaluate(() => { window.high = -1e9; const u = Player.prototype.update; Player.prototype.update = function (dt) { u.call(this, dt); window.high = Math.max(window.high, this.y); }; });   // (from the very first moment)
  await go(p, 'valley');
  const r = await p.evaluate(() => { T.fast(3); const c = carnSite(); return { seat: !!CARN.seat, up: game.player.y - c.y, highest: window.high - c.y, health: game.player.health }; });
  check('quit on the Ferris wheel and go on: you stand beside it, and never fall from up there', seat && !r.seat && r.up < 3 && r.highest < 3 && r.health === 20, r);
  const f = await p.evaluate(() => { T.floor(6); const pl = game.player, e = new Entity('falling', pl.x + 3, pl.y + 3, pl.z); e.id = B.GOLD_BLOCK; e.w = 0.49; e.h = 0.98; e.floatT = 4; game.entities.push(e); game.pause(); game.quitToTitle(); return true; });
  await go(p, 'valley');
  check('a block still in the air when the world was saved lies there afterwards', f && await p.evaluate(() => T.ents('item').filter(e => e.id === B.GOLD_BLOCK).length + T.count(B.GOLD_BLOCK)) === 1);
}
await done(...pages.filter(p => !p.isClosed()));
