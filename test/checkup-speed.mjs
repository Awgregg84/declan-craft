// Check-up: no more work than needed (counted in pieces drawn and things kept, not in milliseconds; those are only shown).
// Sections can be picked: node test/checkup-speed.mjs carnival items
import { solo, sleep, check, done, waitFor, on } from './kit.mjs';
const p = await solo({ mode: 'creative' });
const E = (fn, a) => p.evaluate(fn, a);
await E(() => {
  game.settings.difficulty = 0; game.player.damage = () => {}; game.player.flying = true;
  // draw one picture now: how many pieces, and how it looks. all: with nothing left out for being off screen
  window.pic = all => {
    const mr = Math.random, bf = boxInFrustum, de = gl.drawElements, dc = drawCarnival; let n = 0, carn = 0, inC = false;
    Math.random = () => 0.9; PARTICLES.length = 0; if (all) boxInFrustum = () => true;
    gl.drawElements = function (...a) { n++; if (inC) carn++; return de.apply(gl, a); };
    drawCarnival = (...a) => { inC = true; dc(...a); inC = false; };
    updateCamera(1); renderWorld(GAME_CAM, 0, true);
    Math.random = mr; boxInFrustum = bf; gl.drawElements = de; drawCarnival = dc;
    const px = new Uint8Array(R.width * R.height * 4); gl.readPixels(0, 0, R.width, R.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return { n, carn, px };
  };
  window.differ = (a, b) => { let n = 0; for (let i = 0; i < a.px.length; i++) if (a.px[i] !== b.px[i]) n++; return n; };
  window.updMs = () => { const t = performance.now(); for (let i = 0; i < 200; i++) updateEntities(game, 0.0001); return +((performance.now() - t) / 200).toFixed(3); };
});
if (on('carnival')) {
  await E(() => { const c = carnSite(); game.world.time = 0.75; T.put(c.x + 0.5, c.y + 6, c.z + 0.5 + 45 * c.s); });
  await waitFor(p, () => { const c = carnSite(); T.put(c.x + 0.5, c.y + 6, c.z + 0.5 + 45 * c.s); return game.world.readyAround(c.x, c.z, 2) >= 1; }, 60000);
  await sleep(1000);
  const r = await E(() => {
    const c = carnSite(), g = wheelGeo(c), pl = game.player, out = { diff: 0 }; game.paused = true;
    const look = away => { pl.yaw = Math.atan2(-(g.x - pl.x), -(g.z - pl.z)) + (away ? Math.PI : 0); pl.pitch = 0; };
    look(false); const to = pic(); look(true); const from = pic();
    Object.assign(out, { facing: to.carn, away: from.carn, frameFacing: to.n, frameAway: from.n });
    for (const time of [0.2, 0.75]) for (const [x, z] of [[0, 12], [0, 45], [30, 0], [-20, -20], [3, 2]]) for (let k = 0; k < 6; k++) {
      game.world.time = time; T.put(c.x + 0.5 + x, c.y + 3, c.z + 0.5 + z * c.s); pl.yaw = k * Math.PI / 3 + 0.1; pl.pitch = (k % 3 - 1) * 0.3;
      out.diff += differ(pic(), pic(true));
    }
    game.paused = false; return out;
  });
  check('the carnival is drawn when it is in front of you, and not when it is behind you', r.facing > 100 && r.away === 0, r);
  check('60 pictures in and round the carnival look just the same', r.diff === 0, r.diff);
}
if (on('items')) {
  const r = await E(() => {
    game.paused = true; game.entities.length = 0; game.world.time = 0.2;
    const [x, y, z] = T.floor(14), w = game.world, pl = game.player, sum = () => { const s = {}; for (const e of T.ents('item')) s[e.id] = (s[e.id] || 0) + e.count; return s; };
    for (let k = -14; k <= 14; k++) for (let h = 1; h < 4; h++) w.setBlock(x + 8, y + h, z + k, B.STONE, 0);   // a wall
    T.put(x + 0.5, y + 6, z + 13.5);
    const drop = (id, n, dx, dz, ex) => { const e = dropItem(game, x + 0.5 + dx, y + 1.1, z + 0.5 + dz, id, n, false, ex); e.vx = e.vy = e.vz = 0; return e; };
    const run = s => { pl.alive = false; for (let i = 0; i < s * 20; i++) { pl.y = y + 6; updateEntities(game, 0.05); } pl.alive = true; };   // (nobody there to pick anything up)
    const out = {};
    for (let i = 0; i < 40; i++) drop(B.COBBLE, 1, (i % 8) * 0.3, (i >> 3) * 0.3);
    run(5); out.few = T.ents('item').length; game.entities.length = 0;
    for (let i = 0; i < 500; i++) drop(i % 5 ? B.COBBLE : B.GRAVEL, 1, (i % 25) * 0.5 - 6, (i / 25 | 0) * 0.5 - 6);
    const pick = toolId(3, 0), special = [drop(pick, 1, 0, 0, { dmg: 100 }), drop(pick, 1, 0.1, 0, { dmg: 7 }), drop(pick, 1, 0.2, 0), drop(I.WRITTEN_BOOK, 1, 0, 0.1, { tag: randomStoryBook() }), drop(I.WRITTEN_BOOK, 1, 0, 0.1, { tag: randomStoryBook() }), drop(B.COBBLE, 1, 0, 0, { tag: { ench: [['sharpness', 1]] } })];
    const was = JSON.stringify(special.map(e => cloneStack(e)));
    const lone = drop(B.DIRT, 3, 7, 0), other = drop(B.DIRT, 4, 8.5, 0);   // (a wall between them)
    const float = drop(B.COBBLE, 1, 0, 1); float.floatT = 60; float.floatY = y + 3;
    const reel = drop(B.COBBLE, 1, 0, 2); reel.reel = 60; const thrown = drop(B.COBBLE, 1, 0, 3); thrown.pickup = 60;
    const before = sum(), n0 = T.ents('item').length;
    run(1); out.ms0 = updMs(); pl.pitch = -0.4; pl.yaw = Math.PI; out.awayDrawn0 = pic(true).n; out.awayDrawn = pic().n; pl.yaw = 0; out.lookAt0 = pic().n;
    run(6); out.ms = updMs(); pl.pitch = -0.4; out.lookAt = pic().n;
    const after = sum(); Object.assign(out, { from: n0, to: T.ents('item').length, same: JSON.stringify(before) === JSON.stringify(after), before, after,
      over: T.ents('item').filter(e => e.count > maxStack(e.id)).length, special: special.every(e => !e.removed) && was === JSON.stringify(special.map(e => cloneStack(e))),
      wall: !lone.removed && !other.removed, moving: [float, reel, thrown].every(e => !e.removed && e.count === 1) });
    pl.pitch = -0.4; let diff = 0; for (let k = 0; k < 8; k++) { pl.yaw = k * Math.PI / 4; diff += differ(pic(), pic(true)); } out.diff = diff;
    game.entities.length = 0; game.paused = false; return out;
  });
  check('hundreds of loose blocks after a blast become a few stacks', r.from > 500 && r.to < 130 && r.over === 0, { from: r.from, to: r.to, msPerFrame: [r.ms0, r.ms], drawnLookingAtThem: [r.lookAt0, r.lookAt] });
  check('nothing is lost or doubled', r.same, [r.before, r.after]);
  check('worn, enchanted and written things stay as they are', r.special);
  check('things flying to you, floating or just thrown are left alone, and nothing joins through a wall', r.moving && r.wall, [r.moving, r.wall]);
  check('a few things lying about are left as they are', r.few === 40, r.few);
  check('things behind you are not drawn, and the picture is the same', r.awayDrawn < r.awayDrawn0 - 300 && r.diff === 0, { all: r.awayDrawn0, now: r.awayDrawn, diff: r.diff });
}
await done(p);
