// Check-up: the special worlds with two players. Sections can be picked: node test/checkup-mp-worlds.mjs seat | rocket | reborn quaffle
import { pair, sleep, check, done, waitFor, on } from './kit.mjs';
const pages = [];
if (on('rocket')) {
  const { H, G } = await pair({ world: 'sky' }); pages.push(H, G);
  const s = await H.evaluate(() => { game.settings.difficulty = 0; const w = game.world, px = Math.floor(game.player.x), pz = Math.floor(game.player.z);
    for (let r = 0; r < 60; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const x = px + dx, z = pz + dz, t = w.topSolid(x, z); if (t < 0 || w.getBlock(x, t, z) !== B.GRASS) continue; if ([[-1, 2], [-2, 2], [0, 2], [-1, 3], [-2, 3]].every(([a, b]) => w.topSolid(x + a, z + b) < 0)) return [x, t + 1, z]; } return null; });
  // (the end of a rocket trip home, with the rocket's landing spot beside the edge)
  await H.evaluate(s => { T.put(s[0] + 0.5, s[1], s[2] + 0.5); MP.landed(s[0] + 0.5, s[1], s[2] + 0.5); }, s);
  await waitFor(G, s => Math.hypot(game.player.x - s[0], game.player.z - s[2]) < 9, 10000, s);
  await waitFor(G, () => game.player.onGround || game.player.y < 0, 15000); await sleep(700);
  const g = await G.evaluate(() => ({ y: game.player.y, state: game.state, on: game.player.onGround, hp: game.player.health }));
  check('sky islands: a friend who came home in the rocket is put on firm ground', g.state === 'playing' && g.on && Math.abs(g.y - s[1]) < 5 && g.hp === 20, { s, g });
  const spot = await H.evaluate(s => { const pl = game.player; game.arrival = { rocket: true, ride: false, tx: s[0], ty: 0, tz: s[2] + 0 }; const w = game.world;
    // the same for the host when someone else flew: the ground two blocks to the east taken away
    for (let x = 2; x <= 2; x++) for (let y = 0; y < 100; y++) w.setBlock(s[0] + x, y, s[2], B.AIR, 0);
    game.arrive(); return { under: SOLID[w.getBlock(Math.floor(pl.x), Math.floor(pl.y - 0.5), Math.floor(pl.z))] ? 1 : 0, at: [pl.x, pl.y, pl.z] }; }, s);
  check('and so is the host when a friend flew', spot.under === 1, spot);
}
if (on('seat')) {
  const { H, G } = await pair(); pages.push(H, G);
  const r = await G.evaluate(() => { game.stats.x = 1; const c = carnSite(); if (!c) return null; T.put(c.x + 0.5, c.y + 1.1, c.z + 0.5); return [c.x, c.z]; });
  await waitFor(G, ([x, z]) => { T.put(x + 0.5, carnSite().y + 1.1, z + 0.5); return game.world.readyAround(x, z, 1) >= 1; }, 60000, r);
  await G.evaluate(() => carnStart('cars')); await waitFor(H, () => Array.from(MP.remotes.values()).some(r => r.carn === 2), 15000);
  const d = await G.evaluate(() => { const pl = game.player; pl.invuln = 0; pl.damage(1000, 'zombie'); const s = game.state; game.respawn(); return s; }); await sleep(1200);
  const q = await G.evaluate(() => { const s = game.spawnPos(); return { seat: !!CARN.seat, off: Math.hypot(game.player.x - s[0], game.player.z - s[2]) }; });
  check('a guest who faints in a bumper car stays where they wake up, and the host sees them out of it', d === 'dead' && !q.seat && q.off < 3 && await waitFor(H, () => Array.from(MP.remotes.values()).every(r => !r.carn), 8000), q);
}
if (on('reborn')) {
  const { H, G } = await pair({ world: 'life' }); pages.push(H, G);
  const at = await G.evaluate(() => game.player.y); check('a guest arrives in the garden, not on the roof', at < 66.5, at);
  await waitFor(H, () => { T.fast(0.2); return T.ents('car').length > 0; }, 30000);
  await H.evaluate(() => { game.day = game.stats.born + 9; T.fast(0.3); const c = T.ents('car')[0]; c.x = -45; T.put(c.x + 2, c.y, c.z); boardVehicle(game, c); game.day++; T.fast(0.3); });
  const was = await H.evaluate(() => !!game.player.riding && !!el('life-end'));
  await H.evaluate(() => el('life-end').querySelector('button').click()); await sleep(600);
  const r = await H.evaluate(() => ({ at: [game.player.x, game.player.y, game.player.z], home: game.gen.life.spawn, riding: !!game.player.riding, stage: lifeStage().key }));
  check('a new life that starts while you sit in the car begins at home', was && !r.riding && r.stage === 'baby' && Math.hypot(r.at[0] - r.home[0], r.at[2] - r.home[2]) < 2, { was, r });
}
if (on('quaffle')) {
  const { H, G } = await pair({ world: 'hogwarts' }); pages.push(H, G);
  for (const p of [H, G]) await p.evaluate(() => { game.mode = 'creative'; game.player.flying = true; const L = game.gen.hogwarts.pitch; T.put(L.x + 0.5, L.y + 3, L.z + 0.5); });
  await waitFor(H, () => { const L = game.gen.hogwarts.pitch; T.put(L.x + 0.5, L.y + 3, L.z + 20); return !!game.qm && game.world.readyAround(L.x, L.z, 3) >= 1; }, 90000);
  const h = await G.evaluate(() => { const L = game.gen.hogwarts.pitch, h = game.gen.hogwarts.hoops.find(h => h[0] > L.x); T.put(h[0] - 5, h[1] - 0.4, h[2] + 0.5); game.player.flying = true; return h; });
  await waitFor(H, h => Array.from(MP.remotes.values()).some(r => Math.hypot(r.tx - (h[0] - 5), r.tz - h[2]) < 2), 10000, h);
  const s = await H.evaluate(() => { const r = Array.from(MP.remotes.values())[0]; for (const e of T.ents('qplayer')) { e.x = game.gen.hogwarts.pitch.x - 30; e.grabT = game.t + 60; } for (const e of T.ents('snitch')) e.removed = true; game.snitchT = 9999; r.testS = game.qm.score.slice(); game.qm.ball.passT = 0; qGive(game, game.qm.ball, r.id, 0); return r.testS; });
  await sleep(500);
  for (let x = -5; x <= 5; x += 0.8) { await G.evaluate(([h, x]) => { T.put(h[0] + x, h[1] - 0.4, h[2] + 0.5); game.player.flying = true; }, [h, x]); await sleep(90); }
  const ok = await waitFor(H, s => game.qm.score[0] > s[0], 5000, s);
  check('a guest who flies through the hoop with the Quaffle scores in the match', ok, await H.evaluate(() => [game.qm.score, T.chat().slice(-3)]));
}
await done(...pages);
