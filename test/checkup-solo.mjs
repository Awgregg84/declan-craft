// Check-up: playing alone. Sections can be picked: node test/checkup-solo.mjs food sign icetnt pearl leviosa laser lumos bow bigtext planaway planinside
import { solo, sleep, check, done, waitFor, on } from './kit.mjs';
const p = await solo({ w: 810, h: 1080 });
const E = (fn, a) => p.evaluate(fn, a);
await E(() => {
  game.settings.difficulty = 2; game.settings.animals = false; window.F = T.floor(12);
  window.clean = () => {   // an empty stone floor, a well player in the middle of it
    const w = game.world, pl = game.player; if (game.state === 'dead') game.respawn(); if (pl.riding) dismountVehicle(game);
    game.entities.length = 0; game.world.time = 0.2;
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) for (let y = 0; y < 14; y++) { const id = y ? B.AIR : B.STONE; if (w.getBlock(F[0] + x, F[1] + y, F[2] + z) !== id) w.setBlock(F[0] + x, F[1] + y, F[2] + z, id, 0); }
    pl.inv.fill(null); pl.health = pl.food = 20; pl.invuln = 0; pl.useCd = 0; pl.yaw = pl.pitch = 0; game.input.use = game.input.usePressed = false; T.put(F[0] + 0.5, F[1] + 1, F[2] + 0.5);
  };
});
if (on('food')) {
  const r = await E(() => { const o = {};
    for (const [name, id] of [['chest', B.CHEST], ['table', B.CRAFTING_TABLE], ['furnace', B.FURNACE], ['door', B.DOOR], ['bed', B.BED], ['none', B.STONE]]) for (const food of [20, 12]) {
      clean(); const w = game.world, [x, y, z] = F, pl = game.player; w.setBlock(x, y + 1, z - 2, id, 0); if (id === B.DOOR) w.setBlock(x, y + 2, z - 2, id, 8);
      T.hold(I.BREAD, 3); pl.food = food; T.aim(x + 0.5, y + 1.3, z - 1.5); T.fast(0.1);
      const d0 = w.getData(x, y + 1, z - 2); game.sleeping = 0; pl.spawn = null; T.tap(); T.fast(0.1);
      o[name + food] = !!(ui.inv || w.getData(x, y + 1, z - 2) !== d0 || pl.spawn || game.sleeping);
      game.input.use = false; if (ui.inv) { closeInv(); game.uiOpen = false; } game.sleeping = 0; el('fx-fade').style.opacity = 0; o.bread = Math.min(o.bread || 9, T.count(I.BREAD));
    } clean(); T.hold(I.BREAD, 3); game.player.food = 12; T.fast(0.1); game.input.use = game.input.usePressed = true; T.fast(2); game.input.use = false; o.eaten = game.player.food > 12 && T.count(I.BREAD) === 2; return o; });
  check('holding bread you still open chests, doors, beds, tables and furnaces, and can still eat', ['chest', 'table', 'furnace', 'door', 'bed'].every(k => r[k + 20] && r[k + 12]) && !r.none20 && !r.none12 && r.bread === 3 && r.eaten, r);
}
if (on('sign')) {
  const r = await E(() => { const o = {};
    for (const [n, id] of [['sign', B.SIGN], ['board', B.BOARD]]) { clean(); const w = game.world, [x, y, z] = F; w.setBlock(x, y, z - 2, B.GRASS, 0); w.setBlock(x, y + 1, z - 2, B.TALL_GRASS, 0); T.hold(id, 2);
      T.aim(x + 0.5, y + 1.4, z - 1.5); T.fast(0.1); const face = game.player.target && game.player.target.face; T.tap(); T.fast(0.1); o[n] = [face !== 2, w.getBlock(x, y + 1, z - 2) === id, w.getData(x, y + 1, z - 2) < 16]; closeWritingNow(); }
    function closeWritingNow() { game.closeWriting(); showScreen(null); game.uiOpen = false; }
    clean(); const w = game.world, [x, y, z] = F; w.setBlock(x, y + 1, z - 2, B.STONE, 0); T.hold(B.SIGN, 2); T.aim(x + 0.5, y + 1.6, z - 1); T.fast(0.1); T.tap(); T.fast(0.1); o.wall = w.getBlock(x, y + 1, z - 1) === B.SIGN && w.getData(x, y + 1, z - 1) >= 16; closeWritingNow(); return o; });
  check('a sign and a board go down where tall grass was, tapped from the side (and still hang on walls)', r.sign.every(Boolean) && r.board.every(Boolean) && r.wall, r);
}
if (on('icetnt')) {
  const t = await E(() => RECIPES.map(recipeText).filter(s => /undefined/.test(s)).concat(RECIPES.filter(r => (r.out || r.id) === B.ICE_TNT).map(recipeText)));
  check('every recipe names what it needs', t.length > 0 && t.every(s => !/undefined/.test(s)), t);
}
if (on('pearl')) {
  const r = await E(() => { const o = {};
    for (const type of ['minecart', 'boat', 'broom', 'plane']) { clean(); const v = spawnVehicle(game, type, F[0] + 0.5, F[1] + 1, F[2] + 0.5, 0); boardVehicle(game, v); T.hold(I.ENDER_PEARL, 5); T.fast(0.2); game.player.pitch = -0.1; T.tap(); T.fast(2); o[type] = [T.count(I.ENDER_PEARL), game.player.health, game.player.riding === v]; }
    clean(); T.hold(I.ENDER_PEARL, 5); T.fast(0.2); game.player.pitch = -0.1; const z = game.player.z; T.tap(); T.fast(2); o.foot = [T.count(I.ENDER_PEARL), Math.abs(z - game.player.z) > 3]; return o; });
  check('a pearl is not wasted (and does not hurt) while riding; on foot it works', ['minecart', 'boat', 'broom', 'plane'].every(k => r[k][0] === 5 && r[k][1] === 20 && r[k][2]) && r.foot[0] === 4 && r.foot[1], r);
}
if (on('leviosa')) {
  const r = await E(() => { clean(); const [x, y, z] = F, m = spawnMob(game, 'magma', x + 4.5, y + 1, z + 0.5, { size: 2 }); game.player.invuln = 1e9;
    const e = new Entity('proj', m.x, m.y, m.z); e.kind = 'spell'; e.pk = SPELLS.findIndex(s => s.key === 'leviosa'); e.owner = 'me'; spellHit(game, e, m.x, m.y + 0.3, m.z, 1, 0, 0, { o: m, player: null }, null);
    let top = 0; const f0 = m.floatT; for (let i = 0; i < 20; i++) { T.fast(0.2); top = Math.max(top, m.y - y - 1); } for (let i = 0; i < 30 && m.floatT > 0; i++) T.fast(0.2);
    game.player.invuln = 0; let hurt = false; for (let i = 0; i < 100 && !hurt; i++) { T.fast(0.2); hurt = game.player.health < 20; } const o = { f0, top, left: m.floatT, hurt }; clean(); return o; });
  check('Leviosa lifts a magma cube, and it wears off', r.f0 === 5 && r.top > 1.8 && r.left <= 0 && r.hurt, r);
}
if (on('laser')) {
  const r = await E(() => { const o = {}, [x, y, z] = F; for (const [t, ex] of [['ghast', {}], ['magma', { size: 2 }], ['zombie', {}]]) { clean(); const m = spawnMob(game, t, x + 0.5, y + 1, z - 8, ex), hit = k => laserTrace(game, m.x + m.w * k, m.y + m.h / 2, m.z + 6, 0, 0, -1).mob === m; o[t] = [hit(0), hit(0.95), hit(-0.95), !hit(1.7)]; } clean(); return o; });
  check('the laser hits all of a creature, right to its sides', Object.values(r).every(a => a.every(Boolean)), r);
}
if (on('lumos')) {
  const r = await E(() => { clean(); const pl = game.player; T.hold(I.WAND); pl.inv[1] = { id: I.LASER, count: 1 }; T.fast(0.2); pl.spell = SPELLS.findIndex(s => s.key === 'lumos'); T.tap(); T.fast(0.2); const lit = pl.lumos; pl.sel = 1; T.fast(0.2); return { lit, laser: pl.lumos }; });
  check('Lumos goes out when you change to the laser', r.lit && !r.laser, r);
}
if (on('bow')) {
  const r = await E(() => { clean(); T.hold(I.BOW); game.player.inv[5] = { id: I.ARROW, count: 10 }; T.fast(0.2); game.input.use = game.input.usePressed = true; T.fast(0.8); const drawn = game.player.drawT; game.openScreen('inv'); game.input.use = false; T.fast(0.5); closeInv(); game.uiOpen = false; T.fast(0.3); const n = T.count(I.ARROW);
    game.input.use = game.input.usePressed = true; T.fast(0.8); game.input.use = false; T.fast(0.2); return { drawn, n, shot: T.count(I.ARROW) }; });
  check('a half-drawn bow does not fire when the bag closes, and shoots again afterwards', r.drawn > 0.5 && r.n === 10 && r.shot === 9, r);
}
if (on('bigtext')) {
  const r = await E(() => { const o = {}; for (const s of ['Glim grew! Level 2', 'You caught the Snitch!', '3', 'GOAL!']) { bigText(s, 5); const e = el('big-text'); e.classList.remove('pop'); const b = e.getBoundingClientRect(); o[s] = [Math.round(b.left), Math.round(b.right), Math.round(b.height)]; } el('big-text').hidden = true; return { o, w: innerWidth }; });
  check('the big words fit on an iPad held upright', Object.values(r.o).every(b => b[0] >= 0 && b[1] <= r.w && b[1] > b[0]), r);
}
const plan = key => E(key => { openPlans(); PLANUI.page = PLANS.findIndex(q => q.key === key); showPlanPage(); el('btn-plan-build').click(); T.fast(0.6); }, key);
if (on('planaway')) {
  await E(() => clean()); await plan('snowman');
  await E(() => { const b = PLAN.list[0]; game.world.setBlock(b[0], b[1], b[2], b[3], 0); T.fast(0.6); window.text0 = el('plan-hud').textContent; T.put(F[0] + 700.5, 90, F[2] + 0.5); });
  await waitFor(p, () => !game.world.getChunk(F[0] >> 4, F[2] >> 4), 30000);
  const a = await E(() => { T.fast(0.6); return { was: text0, away: el('plan-hud').textContent }; });
  await E(() => { window.pops = 0; const real = sfx; sfx = function (n) { if (n === 'pop') pops++; return real.apply(this, arguments); }; T.put(F[0] + 0.5, F[1] + 1, F[2] + 0.5); });
  await waitFor(p, () => game.world.getChunk(F[0] >> 4, F[2] >> 4), 30000); await sleep(1500);
  const b = await E(() => { T.fast(0.6); return { back: el('plan-hud').textContent, pops, n: PLAN.done }; });
  check('walking away from a plan leaves its count as it was, and no burst of pops on the way back', /1 of 3/.test(a.was) && a.away === a.was && b.back === a.was && !b.pops && b.n === 1, { ...a, ...b });
  await E(() => setPlan(null));
}
if (on('planinside')) {
  const hill = () => E(() => { clean(); const w = game.world; for (let x = -6; x <= 6; x++) for (let z = -9; z <= -2; z++) for (let y = 1; y < 5; y++) w.setBlock(F[0] + x, F[1] + y, F[2] + z, B.DIRT, 0); });
  await hill(); await plan('portal');
  const a = await E(() => { const w = game.world; for (const b of PLAN.list) w.setBlock(b[0], b[1], b[2], b[3], 0); T.fast(0.6); const o = { still: !!PLAN.cur, text: el('plan-hud').textContent };
    if (PLAN.cur) for (const b of PLAN.room || []) w.setBlock(b[0], b[1], b[2], b[1] === F[1] + 2 ? B.TALL_GRASS : B.AIR, 0); T.fast(0.6); o.done = !PLAN.cur; o.lit = 0; for (let x = -3; x <= 3; x++) for (let z = -6; z <= 0; z++) for (let y = 1; y < 6; y++) if (w.getBlock(F[0] + x, F[1] + y, F[2] + z) === B.NETHER_PORTAL) o.lit++; return o; });
  check('a portal plan in a hillside shows what to dig out of its opening, then lights', a.still && /6 in red/.test(a.text) && a.done && a.lit === 6, a);
  await hill(); await plan('house');
  const h = await E(() => { const w = game.world; for (const b of PLAN.list) w.setBlock(b[0], b[1], b[2], b[3], 0); T.fast(0.6); const o = { still: !!PLAN.cur, text: el('plan-hud').textContent };
    if (PLAN.cur) (PLAN.room || []).forEach((b, i) => w.setBlock(b[0], b[1], b[2], i ? B.AIR : B.CHEST, 0)); T.fast(0.6); o.done = !PLAN.cur; return o; });
  check('a house plan in a hillside asks for the dirt inside to go (but your own chest may stay)', h.still && /in red/.test(h.text) && h.done, h);
  await E(() => { clean(); game.mode = 'creative'; }); await hill();
  const c = await E(() => { const n = game.stats.plans || 0; openPlans(); PLANUI.page = PLANS.findIndex(q => q.key === 'portal'); showPlanPage(); el('btn-plan-all').click(); T.fast(0.6); game.mode = 'survival'; const o = { done: !PLAN.cur, more: game.stats.plans - n, lit: 0 }; for (let x = -3; x <= 3; x++) for (let z = -6; z <= 0; z++) for (let y = 1; y < 6; y++) if (game.world.getBlock(F[0] + x, F[1] + y, F[2] + z) === B.NETHER_PORTAL) o.lit++; return o; });
  check('in Creative the whole portal is built in a hillside, and lights', c.done && c.more === 1 && c.lit === 6, c);
}
await done(p);
