// Check-up: ordinary survival. Sections can be picked: node test/checkup-basics.mjs bed creeper animals sand
import { solo, sleep, check, done, waitFor, on } from './kit.mjs';
const p = await solo();
const E = (fn, a) => p.evaluate(fn, a);
if (on('bed')) {
  const far = await E(() => {
    const [bx, by, bz] = T.floor(6), w = game.world;
    w.setBlock(bx + 2, by + 1, bz, B.BED, 0); window.__bed = [bx + 2, by + 1, bz];
    game.trySleep(bx + 2, by + 1, bz);
    T.put(bx + 600.5, 90, bz + 0.5);
    return !!game.player.spawn;
  });
  await waitFor(p, () => !game.world.getChunk(__bed[0] >> 4, __bed[2] >> 4), 30000);
  const r = await E(() => { game.player.invuln = 0; game.player.damage(1000, 'void'); const dead = game.state; game.respawn(); return { dead, spawn: game.player.spawn, d: Math.hypot(game.player.x - __bed[0] - 0.5, game.player.z - __bed[2] - 0.5) }; });
  check('dying far from home: you wake up at your bed', far && r.dead === 'dead' && !!r.spawn && r.d < 1, r);
  await waitFor(p, () => game.world.getBlock(...__bed) === B.BED && game.player.onGround, 30000);
  const m = await E(() => { const [x, y, z] = __bed; game.world.setBlock(x, y, z, B.AIR, 0); game.player.invuln = 0; game.player.damage(1000, 'void'); game.respawn(); return game.player.spawn; });
  check('a bed that was broken is forgotten', m === null);
  const s = await E(() => { const [bx, by, bz] = T.floor(6); game.entities.length = 0; game.world.time = 0.7; game.world.setBlock(bx + 1, by + 1, bz, B.BED, 0);
    spawnMob(game, 'zombie', bx + 0.5, by - 20, bz + 0.5); game.trySleep(bx + 1, by + 1, bz); const below = game.sleeping > 0; game.sleeping = 0; el('fx-fade').style.opacity = 0;
    spawnMob(game, 'zombie', bx + 3.5, by + 1, bz + 0.5); game.trySleep(bx + 1, by + 1, bz); const near = game.sleeping > 0; game.sleeping = 0; el('fx-fade').style.opacity = 0; game.entities.length = 0; game.world.time = 0.1; return { below, near }; });
  check('a monster in a cave far below does not keep you awake, one beside you does', s.below && !s.near, s);
}
if (on('dark')) {
  const f = await E(() => { game.save(); const [bx, by, bz] = T.floor(6); game.entities.length = 0; game.world.time = 0.7; game.world.setBlock(bx + 1, by + 1, bz, B.BED, 0); game.trySleep(bx + 1, by + 1, bz); const asleep = game.sleeping > 0; game.quitToTitle(); return { asleep, dark: el('fx-fade').style.opacity, state: game.state }; });
  check('leaving just after getting into bed: the title screen is not dark', f.asleep && f.state === 'title' && f.dark === '0', f);
  await E(() => game.startWorld('valley', null, false)); await waitFor(p, () => game.state === 'playing', 60000);
}
if (on('creeper')) {
  const c = await E(() => { const [bx, by, bz] = T.floor(6), w = game.world; game.settings.difficulty = 1; game.entities.length = 0; game.player.health = 20;
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { w.setBlock(bx + x, by + 5, bz + z, B.STONE, 0); }
    const up = spawnMob(game, 'creeper', bx + 1.5, by + 6, bz + 0.5); T.fast(4); const roof = !up.removed && game.player.health === 20; up.removed = true;
    const near = spawnMob(game, 'creeper', bx + 1.5, by + 1, bz + 0.5); T.fast(3); return { roof, near: near.removed }; });
  check('a creeper on the roof does not blow up at you, one beside you does', c.roof && c.near, c);
  await E(() => { if (game.state === 'dead') game.respawn(); game.entities.length = 0; });
}
if (on('animals')) {
  const a = await E(() => { const pl = game.player, w = game.world; game.mode = 'creative'; game.entities.length = 0;
    for (let i = 0; i < 36; i++) { const m = spawnMob(game, 'pig', pl.x + 900 + i, 90, pl.z); m.wild = true; m.hp = 1e9; }
    const egg = spawnMob(game, 'cow', pl.x + 950, 90, pl.z);
    const pen = spawnMob(game, 'chicken', pl.x + 2000, 90, pl.z); pen.wild = true; pen.hp = 1e9; w.edits.set(chunkKey(Math.floor(pen.x) >> 4, Math.floor(pen.z) >> 4), new Map([[5, 1]]));
    w.spawnQueue.length = 0; const [bx, by, bz] = T.floor(6); w.spawnQueue.push(['sheep', bx + 3, by + 1, bz + 3, 3]); spawnTick(game);
    const r = { sheep: T.ents('sheep').length, all: T.ents('pig').length + T.ents('sheep').length + T.ents('cow').length, egg: !egg.removed, pen: !pen.removed }; game.entities.length = 0; game.mode = 'survival'; return r; });
  check('animals still turn up in new places after a long walk', a.sheep >= 1 && a.all <= 39 && a.egg && a.pen, a);
}
if (on('robot')) {
  const r = await E(() => { const [bx, by, bz] = T.floor(8), pl = game.player; game.entities.length = 0; for (let i = 0; i < INV_SIZE; i++) pl.inv[i] = { id: B.STONE, count: 64 }; const old = pl.give; let tries = 0;
    const o = spawnMob(game, 'robot', bx + 2.5, by + 1, bz + 0.5); o.owner = myPid(); o.mode = 'collect'; for (let i = 0; i < 3; i++) dropItem(game, bx + 5.5, by + 1.5, bz + 0.5 + i, B.DIRT, 1);
    pl.give = function (...a) { tries++; return old.apply(this, a); }; T.fast(12); const full = tries, lying = T.ents('item').length; for (let i = 9; i < 20; i++) pl.inv[i] = null; T.fast(12); delete pl.give; const got = T.count(B.DIRT); game.entities.length = 0; pl.inv.fill(null); return { full, lying, got }; });
  check('a collecting robot lets things lie when the bag is full, and brings them when there is room', r.full === 0 && r.lying === 3 && r.got === 3, r);
}
if (on('sand')) {
  const s = await E(() => { const [bx, by, bz] = T.floor(6), w = game.world; game.entities.length = 0; T.put(bx + 0.5, by + 1, bz + 0.5); w.setBlock(bx + 4, by + 1, bz, B.TORCH, 0);
    const e = new Entity('falling', bx + 4.5, by + 4, bz + 0.5); e.id = B.SAND; e.w = 0.49; e.h = 0.98; game.entities.push(e); T.fast(1.2); return { sand: w.getBlock(bx + 4, by + 1, bz) === B.SAND, torch: T.ents('item').filter(i => i.id === B.TORCH).length + T.count(B.TORCH) }; });
  check('a torch that sand lands on pops off instead of vanishing', s.sand && s.torch === 1, s);
}
await done(p);
