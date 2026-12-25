// Check-up: vehicles, trains, planets and building near the top of the world.
// Sections can be picked: node test/checkup-ride.mjs lowgap edge station tp top jupiter
import { solo, check, done, waitFor, on } from './kit.mjs';
const p = await solo();
const E = (fn, a) => p.evaluate(fn, a);
await E(() => {
  game.settings.difficulty = 0; game.settings.keepInv = true; game.world.time = 0.2; window.F = T.floor(24);
  window.key = o => Object.assign(game.input, { fwd: false, back: false, left: false, right: false, jump: false, sneak: false }, o);
  window.sneak = () => { key({ sneak: true }); T.fast(0.1); key({}); T.fast(0.1); };
  window.clean = () => { const pl = game.player; if (pl.riding) { pl.riding.rider = null; pl.riding = null; } for (const e of game.entities) if (e.vehicle || e.mob) e.removed = true; T.put(F[0] + 0.5, F[1] + 1, F[2] + 0.5); T.fast(0.1); };
  window.isFree = () => { const pl = game.player; return boxFree(game.world, pl.x, pl.y + 0.001, pl.z, 0.3, 1.79); };
  window.W = (x, y, z, b) => game.world.setBlock(F[0] + x, F[1] + y, F[2] + z, b, 0, true);
});
if (on('lowgap')) {
  const r = await E(() => {
    const out = {};
    const gap = (z0, z1) => { for (let z = z0; z <= z1; z++) for (let x = -3; x <= 3; x++) { W(x, 1, z, Math.abs(x) < 2 ? B.AIR : B.STONE); W(x, 2, z, B.STONE); W(x, 3, z, B.STONE); } };
    gap(-14, -3); for (let x = -3; x <= 3; x++) W(x, 1, -14, B.STONE);
    for (const t of ['car', 'broom', 'sandboard']) {
      clean(); const v = spawnVehicle(game, t, F[0] + 0.5, F[1] + 1.02, F[2] - 6.5, 0); T.fast(0.1); mountVehicle(game, v); T.fast(0.2); sneak();
      out[t] = { out: !game.player.riding, free: isFree(), z: +(game.player.z - F[2]).toFixed(1) };
    }
    clean(); gap(-22, -3); for (let x = -3; x <= 3; x++) W(x, 1, -22, B.STONE);
    const v = spawnVehicle(game, 'car', F[0] + 0.5, F[1] + 1.02, F[2] - 20.5, 0); T.fast(0.1); mountVehicle(game, v); T.fast(0.2);
    const at = restPos(game.player); out.saved = boxFree(game.world, at[0], at[1], at[2], 0.3, 1.8);
    sneak(); out.deep = { stays: game.player.riding === v };
    key({ back: true }); T.fast(8); key({}); T.fast(2); sneak(); out.deep.after = !game.player.riding && isFree();
    clean(); for (let z = -22; z <= -3; z++) for (let x = -3; x <= 3; x++) for (let y = 1; y < 4; y++) W(x, y, z, B.AIR);
    const c = spawnVehicle(game, 'car', F[0] + 0.5, F[1] + 1.02, F[2] - 6.5, 0); T.fast(0.1); mountVehicle(game, c); T.fast(0.2); sneak();
    out.open = +Math.hypot(game.player.x - c.x, game.player.z - c.z).toFixed(1); clean();
    return out;
  });
  check('getting out in a low gap never leaves you inside the ceiling', ['car', 'broom', 'sandboard'].every(t => r[t].out && r[t].free), r);
  check('deep in a low gap you stay in the car, and get out once you have driven out; the saved place has room', r.deep.stays && r.deep.after && r.saved, r);
  check('in the open you still step out right beside the car', r.open > 1 && r.open < 2, r.open);
}
if (on('edge')) {
  const r = await E(() => {
    const out = {};
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) W(x, 7, z, B.STONE);
    for (const t of ['plane', 'flycar', 'broom', 'rocket']) {
      clean(); const v = spawnVehicle(game, t, F[0] + 3.2, F[1] + 8.01, F[2] + 0.5, 0); T.fast(1); mountVehicle(game, v); T.fast(0.2);
      const s = saveVehicles(game).find(q => q.k === t);
      out[t] = { at: +(v.y - F[1]).toFixed(1), saved: +(s.y - F[1]).toFixed(1), rider: +(restPos(game.player)[1] - F[1]).toFixed(1) };
    }
    clean(); const b = spawnVehicle(game, 'broom', F[0] + 5.5, F[1] + 9, F[2] + 0.5, 0); mountVehicle(game, b); b.flying = true; T.fast(0.1);
    out.up = +(saveVehicles(game).find(q => q.k === 'broom').y - F[1]).toFixed(1);
    clean(); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) W(x, 7, z, B.AIR);
    return out;
  });
  check('parked with its middle past an edge: saved where it stands, with its rider', ['plane', 'flycar', 'broom', 'rocket'].every(t => r[t].at > 7.5 && Math.abs(r[t].saved - r[t].at) < 0.3 && r[t].rider > 7.5), r);
  check('up in the air it is still saved on the ground below', r.up === 1, r.up);
}
if (on('station')) {
  const r = await E(() => {
    const out = {}, w = game.world, X = F[0], Y = F[1] + 1, Z = F[2];
    for (const n of [6, 8, 10]) {
      clean();
      for (let i = 0; i < n; i++) shapeRail(w, X + i, Y, Z - 3, 0);
      for (let i = 1; i < n; i++) shapeRail(w, X + n - 1, Y, Z - 3 - i, 0);
      for (let i = 1; i < n; i++) shapeRail(w, X + n - 1 - i, Y, Z - 2 - n, 0);
      for (let i = 1; i < n - 1; i++) shapeRail(w, X, Y, Z - 2 - n + i, 0);
      W(n >> 1, 1, -2, B.STATION); stationPlaced(game, X + (n >> 1), Y, Z - 2);
      const v = spawnVehicle(game, 'train', X + 1.5, Y + 0.07, Z - 2.5, -Math.PI / 2); mountVehicle(game, v); key({ fwd: true }); T.fast(0.2); key({});
      let stops = 0, was = false, laps = 0, east = false;
      for (let i = 0; i < 600; i++) { T.fast(0.1); const s = v.waitT > 0; if (s && !was) stops++; was = s; const e = v.x > X + n / 2; if (e && !east) laps++; east = e; }
      out[n] = { stops, laps };
      clean(); for (let x = -3; x < n + 3; x++) for (let z = -n - 5; z <= 0; z++) for (let y = 1; y < 3; y++) W(x, y, z, B.AIR);
    }
    return out;
  });
  check('on a small round track the train stops at its station once every time round', [6, 8, 10].every(n => r[n].laps > 3 && Math.abs(r[n].stops - r[n].laps) <= 1), r);
}
if (on('tp')) {
  const r = await E(() => { clean(); const v = spawnVehicle(game, 'car', F[0] + 0.5, F[1] + 1.02, F[2] + 0.5, 0); mountVehicle(game, v); T.fast(0.2); game.runCommand('/tp ' + (F[0] + 12.5) + ' ' + (F[1] + 1) + ' ' + (F[2] + 12.5)); T.fast(0.5); const q = { out: !game.player.riding, d: Math.hypot(game.player.x - F[0] - 12.5, game.player.z - F[2] - 12.5), rider: v.rider }; clean(); return q; });
  check('/tp takes you out of the car and there', r.out && r.d < 0.5 && !r.rider, r);
}
if (on('top')) {
  const r = await E(() => {
    const out = {}, w = game.world, pl = game.player; clean();
    for (const y of [122, 123, 125, 126, 100]) {
      T.floor(6, y); pl.yaw = 0; pl.pitch = -0.6; game.portals = [];
      const ok = usePortalKit(game, pl, Math.floor(pl.x), y + 1, Math.floor(pl.z) - 3); T.fast(1.5);
      let n = 0; for (let x = -4; x <= 4; x++) for (let z = -6; z <= 0; z++) for (let q = 1; q < 6; q++) if (w.getBlock(Math.floor(pl.x) + x, y + q, Math.floor(pl.z) + z) === B.NETHER_PORTAL) n++;
      out[y] = [ok, n];
      for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) for (let q = 0; q < 6; q++) w.setBlock(Math.floor(pl.x) + x, y + q, Math.floor(pl.z) + z, B.AIR, 0, true);
    }
    const k = PLANS.findIndex(q => q.key === 'castle'); T.floor(6, 120); PLANUI.page = k; planHere(false); out.high = !!PLAN.cur; setPlan(null);
    T.put(pl.x, 100, pl.z); planHere(false); out.low = !!PLAN.cur; setPlan(null);
    T.put(pl.x, 118, pl.z); planHere(false); out.just = !!PLAN.cur; setPlan(null);
    return out;
  });
  check('a Portal Kit makes a whole portal, or is kept when the top of the world is in the way', [122, 123, 100].every(y => r[y][0] && r[y][1] === 6) && [125, 126].every(y => !r[y][0] && r[y][1] === 0), r);
  check('a plan that would go over the top of the world is not started, one that just fits is', !r.high && r.low && r.just, r);
}
if (on('jupiter')) {
  await E(() => { clean(); game.mode = 'creative'; const v = spawnVehicle(game, 'rocket', F[0] + 3.5, F[1] + 1.02, F[2] + 0.5, 0); T.fast(0.3); mountVehicle(game, v); game.rocketTravel(null, v, 'jupiter'); });
  await waitFor(p, () => game.dim === 'jupiter' && game.state === 'playing', 120000);
  const r = await E(() => {
    game.mode = 'survival'; const pl = game.player, out = {}; T.fast(8); sneak(); T.fast(1);
    const R = T.ents('rocket')[0]; out.landed = +R.y.toFixed(1); const far = { x: R.x + 60, z: R.z };
    // the ground under the rocket is gone, and it falls
    Object.assign(R, { x: far.x, z: far.z, y: 30 }); T.fast(0.2); if (game.world.getBlock(Math.floor(R.x), 30, Math.floor(R.z)) === B.UNLOADED) out.unloaded = true;
    Object.assign(R, { x: pl.x + 0.5, z: pl.z, y: 22, vy: -5 });
    T.fast(12); const q = T.ents('rocket')[0];
    out.rocket = q ? [+q.y.toFixed(1), !!q.landing, +Math.hypot(q.x - pl.x, q.z - pl.z).toFixed(1), q.onGround] : null;
    pl.inv[1] = { id: I.DIAMOND, count: 5 };
    for (const t of ['car', 'broom', 'plane']) {
      pl.health = 20; T.put(...game.spawnPos()); const v = spawnVehicle(game, t, pl.x, pl.y + 0.2, pl.z, 0); mountVehicle(game, v); Object.assign(v, { y: 23, vy: -8 }); T.fast(6);
      out[t] = { alive: pl.alive && game.state === 'playing', y: +pl.y.toFixed(1), riding: pl.riding === v, hp: pl.health };
      if (game.state === 'dead') game.respawn(); sneak(); if (pl.riding) { pl.riding.rider = null; pl.riding = null; } v.removed = true; T.fast(0.1);
    }
    pl.inv[ARMOR_INV] = null; pl.toldSpace = false; T.put(...game.spawnPos()); T.fast(0.3); out.toast = document.body.innerText.match(/There is no air on [^!]*!/); return out;
  });
  check('a rocket that falls off a Jupiter island comes down on it again', r.rocket && r.rocket[0] > 24 && !r.rocket[1] && r.rocket[2] < 20, r);
  check('a car, broom or plane that falls off is blown back with its driver', ['car', 'broom', 'plane'].every(t => r[t].alive && r[t].y > 24 && r[t].riding), r);
  check('the no-air message says Jupiter', r.toast && r.toast[0] === 'There is no air on Jupiter!', r.toast);
  const h = await E(() => { const v = T.ents('rocket')[0]; if (!v) return false; game.mode = 'creative'; mountVehicle(game, v); T.fast(0.2); rocketLaunch(game, game.player, v); T.fast(8); return true; });
  check('and the rocket still flies home', h && await waitFor(p, () => game.dim === 'over' && game.state === 'playing', 60000));
}
await done(p);
