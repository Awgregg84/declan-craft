// Check-up: two players. Sections can be picked: node test/checkup-mp-ride.mjs storesign jupiter portal closing
import { pair, check, done, waitFor, on, sleep } from './kit.mjs';
const { H, G } = await pair();
const at = await H.evaluate(() => { game.settings.difficulty = 0; game.settings.keepInv = true; return T.floor(20); });
await G.evaluate(([x, y, z]) => T.put(x + 6.5, y + 1.05, z + 0.5), at);
await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 6, y, z) === B.STONE && game.player.onGround, 20000, at);
if (on('storesign')) {
  const s = await H.evaluate(() => { let b = null; for (const d of [300, 600, 1000, 1500]) { b = game.gen.findStore('valley', game.seed, d, d); if (b) b = { x: b[0], z: b[2] }; if (b && Math.hypot(b.x - game.player.x, b.z - game.player.z) > 250) break; } return b; });
  await H.evaluate(s => T.put(s.x + 0.5, 100, s.z + 0.5), s);
  const found = await waitFor(H, s => { T.put(game.player.x, 100, game.player.z); for (const [k, t] of game.world.tiles) if (t.type === 'sign' && t.lines[1] === 'Store') { const [x, , z] = k.split(',').map(Number); if (Math.hypot(x - s.x, z - s.z) < 40) { window.storeSign = k; return true; } } return false; }, 60000, s);
  const sg = await H.evaluate(() => window.storeSign);
  await sleep(1500);
  await G.evaluate(s => T.put(s.x + 0.5, 100, s.z + 0.5), s);
  const got = await waitFor(G, k => { T.put(game.player.x, 100, game.player.z); const t = game.world.tiles.get(k); return !!(t && t.type === 'sign' && t.lines[1] === 'Store'); }, 30000, sg);
  check('the store sign has its words for the guest who comes later', found && got, { s, sg });
  for (const [P, d] of [[H, 0], [G, 6]]) await P.evaluate(([[x, y, z], d]) => T.put(x + d + 0.5, y + 1.05, z + 0.5), [at, d]);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 6, y, z) === B.STONE && game.player.onGround, 30000, at);
  await waitFor(H, ([x, y, z]) => game.world.getBlock(x, y, z) === B.STONE && game.player.onGround, 30000, at);
}
if (on('portal')) {
  const q = await H.evaluate(([x, y, z]) => { const pl = game.player; T.put(x + 0.5, y + 1, z + 0.5); pl.yaw = 0; usePortalKit(game, pl, x + 3, y + 1, z - 5); return portalSpot(game.portals[game.portals.length - 1], 0); }, at);
  await waitFor(G, q => game.world.getBlock(Math.floor(q[0]), Math.floor(q[1] + 0.5), Math.floor(q[2])) === B.NETHER_PORTAL, 10000, q);
  await H.evaluate(() => { game.player.invuln = 0; game.player.damage(1000, 'void'); });
  await G.evaluate(q => { T.put(...q); game.player.portalLock = false; }, q);
  check('the guest in a portal is told that the host cannot come just now', await waitFor(G, () => T.chat().some(t => /can't come just now/.test(t)), 15000) && await H.evaluate(() => game.state === 'dead'));
  await H.evaluate(() => game.respawn());
  await G.evaluate(([x, y, z]) => T.put(x + 6.5, y + 1.05, z + 4.5), at); await sleep(800);
  await G.evaluate(q => T.put(...q), q);
  check('and stepping in again afterwards takes everyone through', await waitFor(G, () => game.dim === 'nether' && game.state === 'playing', 60000) && await waitFor(H, () => game.dim === 'nether' && game.state === 'playing', 60000));
}
if (on('jupiter')) {
  await H.evaluate(() => game.rocketTravel(null, null, 'jupiter'));
  await waitFor(H, () => game.dim === 'jupiter' && game.state === 'playing', 90000); await waitFor(G, () => game.dim === 'jupiter' && game.state === 'playing', 90000);
  await sleep(3000);
  const e = await H.evaluate(() => { const s = game.spawnPos(); const v = spawnVehicle(game, 'car', s[0], s[1] + 0.1, s[2], 0); return v.nid; });
  await waitFor(G, e => MP.proxies.get(e), 10000, e);
  await G.evaluate(e => { T.put(...game.spawnPos()); mountVehicle(game, MP.proxies.get(e)); }, e);
  await waitFor(G, () => !!game.player.riding, 10000);
  await G.evaluate(() => { game.player.riding.y = 23; });
  await sleep(4000);
  const g = await G.evaluate(() => ({ y: game.player.y, state: game.state, riding: !!game.player.riding })), h = await H.evaluate(e => { const v = game.entities.find(q => q.nid === e); return v && { y: v.y, removed: v.removed, r: !!v.rider }; }, e);
  check('a guest who drives off a Jupiter island is blown back, car and all, on both iPads', g.y > 24 && g.state === 'playing' && g.riding && h && !h.removed && h.y > 24 && h.r, { g, h });
}
if (on('closing')) {
  await G.evaluate(() => { if (game.player.riding) dismountVehicle(game); T.hold(I.WRITABLE_BOOK); openBook(0); const t = el('book-edit'); t.value = 'My story about a fox'; t.dispatchEvent(new Event('input')); });
  await sleep(500);
  await H.evaluate(() => { game.save(); game.quitToTitle(); });
  await waitFor(G, () => game.state === 'title', 20000);
  const saved = await waitFor(H, () => Object.keys(localStorage).some(k => /My story about a fox/.test(localStorage.getItem(k) || '')), 8000);
  check('what a guest is writing when the host closes the world is kept', saved && await G.evaluate(() => !BOOKUI.st));
}
await done(H, G);
