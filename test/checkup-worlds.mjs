// Check-up: the special worlds, the carnival and your helper, one player. Sections can be picked:
// node test/checkup-worlds.mjs seat throw name | void | roof roofsave endbag | quaffle | kit
import { solo, sleep, check, done, waitFor, on } from './kit.mjs';
const pages = [];
const start = async (world, opts) => { const p = await solo({ world, touch: true, ...opts }); pages.push(p); return p; };
const next = async (p, slot, how) => {   // back to the title and in again (how: a new world, or the one kept)
  await p.evaluate(([s, fresh]) => { if (!fresh) game.save(); game.quitToTitle(); game.startWorld(s, 'survival', fresh); }, [slot, how === 'new']);
  return waitFor(p, () => game.state === 'playing', 90000);
};
if (on('seat') || on('throw') || on('name') || on('full')) {
  const p = await start('valley'), E = (fn, a) => p.evaluate(fn, a);
  await E(() => { game.settings.difficulty = 0; PROFILE.buddy = { on: 1, c: 1, xp: 0, name: '', met: 1 }; });
  if (on('seat')) {
    await waitFor(p, () => { const c = carnSite(); if (!c) return false; T.put(c.x + 0.5, c.y + 1.1, c.z + 0.5); return game.world.readyAround(c.x, c.z, 1) >= 1; }, 90000);
    for (const kind of ['cars', 'wheel']) {
      const r = await E(kind => { const c = carnSite(), pl = game.player; CARN.seat = null; T.put(c.x + 0.5, c.y + 1.02, c.z + 0.5); carnStart(kind); T.fast(2); const on = !!CARN.seat;
        pl.invuln = 0; pl.damage(1000, 'zombie'); T.fast(0.5); const dead = game.state; game.respawn(); const [x, , z] = game.spawnPos(); T.fast(0.5);
        return { on, dead, seat: !!CARN.seat, off: Math.round(Math.hypot(pl.x - x, pl.z - z)) }; }, kind);
      check('fainting on the ' + kind + ': you stay where you wake up', r.on && r.dead === 'dead' && !r.seat && r.off < 3, r);
    }
  }
  if (on('throw')) {
    const r = await E(() => { CARN.seat = null; const [bx, by, bz] = T.floor(8), pl = game.player; PROFILE.buddy.xp = 200; game.entities.length = 0; pl.inv.fill(null);
      T.hold(B.DIRT, 20); pl.yaw = 0; pl.pitch = 0; pl.dropHeld(true); T.fast(6); const kept = T.count(B.DIRT), lies = T.ents('item').length;
      const e = dropItem(game, bx + 0.5, by + 1.2, bz + 5, B.SAND, 3); e.vx = e.vz = 0; T.fast(6); const sand = T.count(B.SAND);
      T.ents('item').forEach(i => T.put(i.x, by + 1, i.z)); T.fast(1); return { kept, lies, sand, walked: T.count(B.DIRT) }; });
    check('what you throw away stays away (level 3 helper), other things still come, and you can walk over and take it back', r.kept === 0 && r.lies === 1 && r.sand === 3 && r.walked === 20, r);
    const s = await E(() => { const [bx, by, bz] = T.floor(8), pl = game.player; game.entities.length = 0; pl.inv.fill(null); T.hold(B.DIRT, 5); pl.pitch = 0; pl.dropHeld(true); T.fast(1); if (typeof saveItems === 'undefined') return null; const l = JSON.parse(JSON.stringify(saveItems(game))); game.entities.length = 0; loadItems(game, l); T.fast(5); return { n: T.count(B.DIRT), lies: T.ents('item').length }; });
    if (s) check('also after the world was saved and opened again', s.n === 0 && s.lies === 1, s);
  }
  if (on('full')) {
    const r = await E(() => { CARN.seat = null; const [bx, by, bz] = T.floor(8), pl = game.player, w = game.world; PROFILE.buddy.xp = 200; game.entities.length = 0; for (let i = 0; i < 36; i++) pl.inv[i] = { id: B.STONE, count: 64 };
      dropItem(game, bx + 0.5, by + 1.2, bz + 4.5, B.SAND, 1); T.fast(6); const e = T.ents('item')[0], full = e.onGround && Math.hypot(e.x - pl.x, e.z - pl.z) > 2;
      pl.inv[5] = null; T.fast(4); const came = T.count(B.SAND);
      game.entities.length = 0; pl.inv.fill(null); for (let x = -2; x <= 2; x++) for (let y = 1; y < 5; y++) for (let z = 3; z <= 5; z++) if (x < -1 || x > 1 || y === 4 || z !== 4) w.setBlock(bx + x, by + y, bz + z, B.GLASS, 0);
      dropItem(game, bx + 0.5, by + 1.2, bz + 4.5, B.SAND, 1); T.fast(9); const g = T.ents('item')[0]; return { full, came, glass: !!g && g.onGround }; });
    check('with a full bag nothing hangs in front of you; it comes once there is room; behind glass it is left alone', r.full && r.came === 1 && r.glass, r);
  }
  if (on('name')) {
    const tryIt = async (name, sel) => { await E(() => { if (el('buddy-menu')) el('buddy-menu').hidden = true; game.uiOpen = false; PROFILE.buddy.c = 0; PROFILE.buddy.on = 1; PROFILE.buddy.name = ''; openBuddyMenu(); });
      await p.locator('#buddy-name').tap(); await p.keyboard.type(name); await p.locator(sel).tap(); await sleep(300);
      return E(() => ({ name: PROFILE.buddy.name, c: PROFILE.buddy.c, on: PROFILE.buddy.on, open: !el('buddy-menu').hidden, head: el('buddy-menu').querySelector('h3').textContent })); };
    const a = await tryIt('Sparky', '#buddy-ok'), b = await tryIt('Glow', '.buddy-color:nth-child(4)'), c = await tryIt('Zip', '#buddy-rest');
    check('after typing the name, the first tap on Done, a colour or a rest works', a.name === 'Sparky' && !a.open && b.name === 'Glow' && b.c === 3 && b.head.startsWith('Glow') && c.name === 'Zip' && !c.on && !c.open, { a, b, c });
    await E(() => { PROFILE.buddy.on = 1; if (game.uiOpen) { el('buddy-menu').hidden = true; game.uiOpen = false; } });
  }
}
if (on('void')) {
  const p = await start('sky'); await waitFor(p, () => game.player.onGround, 30000);
  const r = await p.evaluate(() => { PROFILE.buddy = { on: 1, c: 1, xp: 500, name: '', met: 1 }; const pl = game.player, w = game.world; T.fast(1); const at = [pl.x, pl.y, pl.z]; let v = null;
    for (let r = 4; r < 60 && !v; r++) for (let a = 0; a < 32 && !v; a++) { const x = Math.floor(at[0] + Math.cos(a / 5) * r), z = Math.floor(at[2] + Math.sin(a / 5) * r); let ok = true; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (w.getBlock(x + i, 60, z + j) === B.UNLOADED || w.topSolid(x + i, z + j) >= 0) ok = false; if (ok) v = [x, z]; }
    const fall = () => { T.put(v[0] + 0.5, at[1] + 1, v[1] + 0.5); let n = 0; do T.fast(0.1); while (game.state === 'playing' && !pl.onGround && ++n < 300); return { state: game.state, hp: pl.health, off: +Math.hypot(pl.x - at[0], pl.z - at[2]).toFixed(1), y: +(pl.y - at[1]).toFixed(1) }; };
    const one = fall(); if (game.state === 'dead') { game.respawn(); return { v, one }; }
    for (let y = 0; y < 90; y++) w.setBlock(Math.floor(at[0]), y, Math.floor(at[2]), B.AIR, 0);   // (the ground you last stood on is gone)
    BUD.safe = { w, x: at[0], y: at[1], z: at[2] }; return { v, one, two: fall() }; });
  check('sky islands: a level 4 helper brings you back when you fall off, also when the spot you stood on is gone', !!r.v && r.one.state === 'playing' && r.one.hp === 20 && r.one.off < 2 && r.two.state === 'playing' && r.two.off < 9, r);
}
if (on('roof') || on('roofsave') || on('endbag')) {
  const p = await start('life'), E = (fn, a) => p.evaluate(fn, a);
  if (on('roof')) {
    const r = await E(() => { const pl = game.player, o = { y: pl.y, spawn: game.worldSpawn.slice() }; pl.yaw = Math.PI; pl.pitch = 0; T.fast(0.5); game.input.fwd = true; T.fast(4); game.input.fwd = false; T.fast(1); o.hp = pl.health; o.z = pl.z; pl.invuln = 0; pl.damage(1000, 'fall'); game.respawn(); T.fast(1); o.again = pl.y; return o; });
    check('Life Cycle: a new life starts in the garden, not on the roof', r.y < 66.5 && r.spawn[1] < 66.5 && r.hp === 20 && r.again < 66.5, r);
  }
  if (on('roofsave')) {
    await E(() => { game.worldSpawn = [0.5, 75.01, -0.5]; });
    await next(p, 'life', 'saved');
    const r = await E(() => { const pl = game.player, day = game.day; pl.invuln = 0; pl.damage(1000, 'fall'); game.respawn(); T.fast(1); return { spawn: game.worldSpawn, y: pl.y, day }; });
    check('a world made earlier, with its start on the roof, opens and now wakes you in the garden', r.y < 66.5 && r.spawn[1] < 66.5, r);
    const own = await E(() => { game.worldSpawn = [20.5, 80, 3.5]; }).then(() => next(p, 'life', 'saved')).then(() => E(() => game.worldSpawn));
    check('a start you chose yourself is left alone', own[0] === 20.5 && own[1] === 80, own);
  }
  if (on('endbag')) {
    const r = await E(() => { game.player.inv.fill(null); openInv('inv'); ui.cursor = { id: I.GOLD_INGOT, count: 7 }; game.day = game.stats.born + 10; T.fast(0.3); return { end: !!el('life-end'), inv: !!ui.inv, cursor: ui.cursor, gold: T.count(I.GOLD_INGOT) }; });
    if (r.end) await E(() => el('life-end').querySelector('button').click());
    await waitFor(p, () => game.state === 'playing' && !el('life-end'), 90000);
    const n = await E(() => ({ gold: (closeInv(), T.count(I.GOLD_INGOT)), cursor: ui.cursor, day: lifeDay(), open: game.uiOpen }));
    check('the last day ends with the Bag open: the stack on your finger goes back, and is not in the new life', r.end && !r.inv && !r.cursor && r.gold === 7 && n.gold === 0 && n.day === 1 && !n.open, { r, n });
  }
}
if (on('quaffle')) {
  const p = await start('hogwarts'), E = (fn, a) => p.evaluate(fn, a);
  await waitFor(p, () => { const L = game.gen.hogwarts.pitch; if (!game.player.flying) { game.mode = 'creative'; game.player.flying = true; } T.put(L.x + 0.5, L.y + 3, L.z + 0.5); return game.world.readyAround(L.x, L.z, 3) >= 1 && !!game.qm; }, 90000);
  const r = await E(() => { const pl = game.player, hs = game.gen.hogwarts.hoops.filter(h => h[0] > game.gen.hogwarts.pitch.x), h = hs[0]; for (const e of T.ents('snitch')) e.removed = true; game.snitchT = 9999;
    const fly = (from, to, dz) => { for (const e of T.ents('qplayer')) { e.x = game.gen.hogwarts.pitch.x - 30; e.grabT = game.t + 9; } const b = game.qm.ball, s = game.qm.score.slice(); pl.goalT = 0; pl.qPrev = null; T.put(h[0] + from, h[1] - 0.4, h[2] + 0.5 + dz); qGive(game, b, PROFILE.pid, 0);
      for (let x = from; Math.abs(x - to) > 0.2; x += Math.sign(to - from) * 0.3) { T.put(h[0] + x, h[1] - 0.4, h[2] + 0.5 + dz); T.fast(0.05); } return { up: game.qm.score[0] - s[0], other: game.qm.score[1] - s[1], held: !!quaffleHeld(game) }; };
    return { through: fly(-6, 5, 0), past: fly(-6, 5, 40), bar: el('qscore') && el('qscore').textContent, goals: game.stats.goals }; });
  check('flying through the hoop with the Quaffle counts in the match, once; flying past it does not', r.through.up === 1 && !r.through.other && !r.through.held && r.past.up === 0, r);
}
if (on('kit')) {
  const p = await start('ghost'), E = (fn, a) => p.evaluate(fn, a), kit = () => E(() => [I.PROTON_PACK, I.GHOST_TRAP, I.GHOST_DETECTOR].map(T.count));
  const a = await kit(); await next(p, 'ghost', 'saved'); const b = await kit();
  await E(() => { for (let i = 0; i < 36; i++) { const s = game.player.inv[i]; if (s && s.id !== I.GHOST_DETECTOR) game.player.inv[i] = null; } });
  await next(p, 'ghost', 'saved'); const c = await kit();
  await E(() => { const pl = game.player, i = pl.inv.findIndex(s => s && s.id === I.GHOST_TRAP); pl.inv[i] = null; const e = dropItem(game, pl.x + 9, pl.y + 0.5, pl.z, I.GHOST_TRAP, 1); e.vx = e.vz = 0; });
  await next(p, 'ghost', 'saved'); const d = await kit();
  check('Ghostbusters: coming back gives you a new pack or trap if you lost it, and never a second one', a.join() === '1,1,1' && b.join() === '1,1,1' && c.join() === '1,1,1' && d[1] === 0, { a, b, c, d });
}
if (on('baby')) {
  const p = await start('life');
  const r = await p.evaluate(() => { const L = game.gen.life, pl = game.player; T.put(L.home.x + 120.5, 60, L.home.z + 0.5); T.fast(0.3); const [x, y, z] = L.spawn; return { d: Math.hypot(pl.x - x, pl.z - z), y: pl.y - y, free: boxFree(game.world, pl.x, pl.y, pl.z, 0.3, 1.2) }; });
  check('a baby who ends up far outside the garden, low down, is back on the garden path and not in the ground', r.d < 2 && Math.abs(r.y) < 1 && r.free, r);
}
await done(...pages);
