// Check-up: two players. Sections can be picked: node test/checkup-mp.mjs drops
import { pair, sleep, check, done, waitFor, on } from './kit.mjs';
const { H, G } = await pair();
const at = await H.evaluate(() => { game.settings.difficulty = 0; return T.floor(24); });
await G.evaluate(([x, y, z]) => T.put(x + 18.5, y + 1.05, z + 0.5), at);
await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 18, y, z) === B.STONE && game.player.onGround, 20000, at);
await sleep(500);
if (on('drops')) {
  await H.evaluate(([x, y, z]) => { const w = game.world; w.setBlock(x + 20, y + 1, z + 2, B.DIRT, 0); w.setBlock(x + 20, y + 2, z + 2, B.TORCH, 0); }, at);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 20, y + 2, z + 2) === B.TORCH, 8000, at);
  await G.evaluate(([x, y, z]) => { game.world.setBlock(x + 20, y + 1, z + 2, B.AIR, 0, true); }, at);
  const torch = await waitFor(G, () => T.ents('item').some(e => e.id === B.TORCH) || T.count(B.TORCH) > 0, 6000);
  check('what pops off where the guest digs falls for the guest', torch && await H.evaluate(() => !T.ents('item').some(e => e.id === B.TORCH)));
  await H.evaluate(([x, y, z]) => { const w = game.world; w.setBlock(x + 21, y + 1, z - 3, B.CHEST, 0); w.getTile(x + 21, y + 1, z - 3, 'chest').slots[0] = { id: I.DIAMOND, count: 5 }; explode(game, x + 21.5, y + 1.5, z - 1.5, 3); }, at);
  const d = await waitFor(G, () => T.ents('item').filter(e => e.id === I.DIAMOND).reduce((n, e) => n + e.count, 0) + T.count(I.DIAMOND) === 5, 6000);
  check('a chest blown up beside the guest drops its things for the guest', d, await H.evaluate(() => T.ents('item').filter(e => e.id === I.DIAMOND).length));
}
if (on('byhand')) {
  // the guest digs what a torch stands on, with the host standing nearer to it: the torch is the guest's
  await H.evaluate(([x, y, z]) => { const w = game.world; T.put(x + 14.5, y + 1, z + 4.5); w.setBlock(x + 15, y + 1, z + 4, B.DIRT, 0); w.setBlock(x + 15, y + 2, z + 4, B.TORCH, 0); }, at);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 15, y + 2, z + 4) === B.TORCH, 8000, at); await sleep(300);
  const t0 = await G.evaluate(([x, y, z]) => { const n = T.ents('item').filter(e => e.id === B.TORCH).length + T.count(B.TORCH); game.player.breakBlock(x + 15, y + 1, z + 4, true); return n; }, at);
  check('what pops off where the guest digs is hers even when the host stands nearer', await waitFor(G, n => T.ents('item').filter(e => e.id === B.TORCH).length + T.count(B.TORCH) > n, 6000, t0));
  // the host breaks a chest and digs under a torch with the guest standing nearer to it: the things are the host's
  const r = await H.evaluate(([x, y, z]) => { game.entities = game.entities.filter(e => e.type !== 'item'); const w = game.world, X = x + 16; w.setBlock(X, y + 1, z + 4, B.CHEST, 0); w.getTile(X, y + 1, z + 4, 'chest').slots[0] = { id: I.EMERALD, count: 6 }; w.setBlock(X, y + 1, z + 6, B.DIRT, 0); w.setBlock(X, y + 2, z + 6, B.TORCH, 0);
    T.put(X - 3.5, y + 1, z + 4.5); game.player.breakBlock(X, y + 1, z + 4, true); game.player.breakBlock(X, y + 1, z + 6, true); const n = id => T.count(id) + T.ents('item').filter(e => e.id === id).reduce((a, e) => a + e.count, 0); return { em: n(I.EMERALD), chest: n(B.CHEST), torch: n(B.TORCH) }; }, at);
  check('the host breaks a chest beside the guest: its things fall for the host', r.em === 6 && r.chest === 1 && r.torch === 1, r);
}
if (on('ground')) {
  await G.evaluate(() => { game.player.inv.fill(null); const p = game.player; const e = dropItem(game, p.x + 3, p.y, p.z, I.EMERALD, 7); e.pickup = 1e9; });
  await sleep(500);
  await H.evaluate(([x, y, z]) => game.travel(x, y + 1, z), at);
  const there = await waitFor(G, () => game.dim === 'nether' && game.state === 'playing', 120000) && await waitFor(H, () => game.dim === 'nether' && game.state === 'playing', 120000), n0 = await G.evaluate(() => T.ents('item').filter(e => e.id === I.EMERALD).length);
  await H.evaluate(() => { const p = game.player; game.travel(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)); });
  await waitFor(H, () => game.dim === 'over' && game.state === 'playing', 120000); await waitFor(G, () => game.dim === 'over' && game.state === 'playing', 120000);
  const n1 = await G.evaluate(() => T.ents('item').filter(e => e.id === I.EMERALD).reduce((n, e) => n + e.count, 0) + T.count(I.EMERALD));
  check('what the guest left on the ground still lies there after a trip to the Nether', there && n0 === 0 && n1 === 7, { n0, n1 });
}
await done(H, G);
