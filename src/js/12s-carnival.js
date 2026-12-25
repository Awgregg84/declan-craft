/* ===================== The carnival (the eighth wish list) ===================== */
// Beside the village nearest the start of a Sunny Valley world there is a carnival (the grounds are built by the world
// generator: see buildCarnival in 02-gen.js). A Ferris wheel turns at the back: tap the helper beside it to ride round
// and see for miles (it turns by the world's clock, so everyone sees it the same). After dark it is lit up, and four
// searchlights sweep the sky: they can be seen from anywhere in the world, so they always show the way back. Five
// games win tickets (knock down the cans, pop the balloons, bop the gnome, ring the bell, and the bumper cars), and
// the prize stall swaps tickets for prizes. Each player plays their own game on their own screen, and has their own
// tickets; nothing here can hurt anybody.
const CARN_JOBS = ['wheel', 'cans', 'darts', 'gnomes', 'bell', 'prizes', 'cars'];   // (in the order of the layout's staff)
const CARN_NAMES = { wheel: 'The Ferris Wheel', cans: 'Knock Down the Cans', darts: 'Pop the Balloons', gnomes: 'Bop the Gnome', bell: 'Ring the Bell', prizes: 'The Prize Stall', cars: 'The Bumper Cars' };
const CARN_HOW = {
  wheel: 'Ride all the way round and see for miles! It is lit up after dark. Press Sneak if you want to get off early.',
  cans: 'You get 5 balls. Look at the cans and tap to throw. Knock all six down for 5 tickets!',
  darts: 'You get 6 darts. Look at a balloon and tap to throw. Pop one with every dart for 5 tickets!',
  gnomes: 'Gnomes pop up out of the table. Look at one and tap to bop its hat before it ducks! You have 30 seconds. (The gnomes think it is very funny.)',
  bell: 'Watch the bar go up and down, and tap when it is right at the top. Ring the bell for 5 tickets! You get 3 goes.',
  cars: 'Steer with the joystick (or W A S D) and bump the other cars! A ride lasts a minute. Press Sneak to stop early.',
};
const CARN_PRIZES = () => [[I.POPCORN, 2, 2], [I.COTTON_CANDY, 1, 3], [I.PIZZA, 1, 4], [B.PARTY_TNT, 1, 5], [B.GLOWSTONE, 4, 5], [I.COIN, 10, 6], [I.EMERALD, 1, 8], [I.FEZ, 1, 10], [I.PINE_CAP, 1, 10], [I.DIAMOND, 1, 20], [I.ROBOT, 1, 30]];   // [what, how many, tickets]
const CARN_COLORS = ['#e8303a', '#ffd23a', '#3aa0ff', '#5ad85a', '#ff8ad0', '#b98aff', '#ff9a3a', '#40d8d0'].map(c => hexRGB(c).map(v => v / 255));
const WHEEL_SEATS = 8, WHEEL_SECS = 48, CAR_R = 0.72, CAR_SECS = 60;
const CARN = { key: null, site: null, game: null, seat: null, cans: null, loons: null, holes: null, balls: [], puck: 0, npc: [0, 1, 2].map(() => ({ ox: 0, oz: 0, vx: 0, vz: 0 })), tuneT: 5, resetT: 0, inside: false };
/* the carnival in this world (null when there is none: another world, or a spot where something was built before) */
function carnSite() {
  if (!game.world || game.mapId !== 'valley' || game.dim !== 'over') return null;
  const key = game.seed + ':' + game.overVB.length;
  if (CARN.key !== key) {
    CARN.key = key;
    const c = game.gen.carnival('valley', game.seed, game.overVB);
    CARN.site = c ? Object.assign({ L: game.gen.carnL, s: c.flip ? -1 : 1 }, c) : null;
    CARN.game = null; CARN.seat = null; CARN.cans = CARN.loons = CARN.holes = null; CARN.balls.length = 0;
  }
  return CARN.site;
}
/* a spot in the carnival, in blocks from its middle (whole numbers are the middles of blocks), out in the world */
const carnAt = (c, lx, lz) => [c.x + 0.5 + lx, c.z + 0.5 + c.s * lz];
const carnJob = e => CARN_JOBS[(e.vseed | 0) - 7000] || null;
/* what the others are told along with where you are: sitting on the wheel, or in a bumper car */
const carnFlags = () => (CARN.seat ? 32 | 64 | (CARN.seat.kind === 'car' ? 1 << 21 : 1 << 20) : 0);

/* ---- the carnival's people: one at each ride and game (the host keeps them about) ---- */
function carnSpawnTick(game) {
  const c = carnSite();
  if (!c) return;
  const w = game.world, staff = game.entities.filter(e => e.type === 'villager' && e.prof === 'carnie' && !e.removed);
  c.L.staff.forEach(([lx, lz], k) => {
    const [x, z] = carnAt(c, lx, lz);
    if (staff.some(e => e.vseed === 7000 + k) || w.getBlock(Math.floor(x), c.y, Math.floor(z)) === B.UNLOADED) return;
    spawnMob(game, 'villager', x, c.y + 1, z, { prof: 'carnie', home: [x, z], village: c.id, vseed: 7000 + k });
  });
}
function carnAsk(title, lines, yes, onYes) {
  const root = el('carn-talk') || document.body.appendChild(h('div', { id: 'carn-talk', class: 'planet-pick', role: 'dialog', 'aria-label': 'The carnival' }));
  root.textContent = '';
  const box = h('div', { class: 'panel carn-panel' });
  const close = () => { root.hidden = true; game.uiOpen = false; if (!game.touchOn && !game.dragLook) game.requestPointer(); };
  box.appendChild(h('h3', { text: title }));
  lines.forEach((t, i) => box.appendChild(h('p', { class: 'race-info', id: i ? 'carn-text' + i : 'carn-text', text: t })));
  const btn = (text, cls, id, fn) => { const b = h('button', { type: 'button', class: cls, id, text }); b.addEventListener('click', () => { sfx('click'); close(); fn && fn(); }); box.appendChild(b); };
  if (yes) btn(yes, 'planet-btn race-go', 'carn-yes', onYes);
  btn(yes ? 'Not now' : 'OK', 'planet-cancel', 'carn-no');
  root.appendChild(box);
  root.hidden = false;
  game.releasePointer();
  game.uiOpen = true;
  return [root, box, close];
}
function carnieTap(game, e) {
  const c = carnSite(), job = carnJob(e);
  sfx('villagerSay', e.x, e.y + 1.6, e.z);
  if (!c || !job) { toast('The carnival is closed just now.', 3); return; }
  if (job === 'prizes') { openPrizes(); return; }
  if (CARN.game || CARN.seat) { toast('Finish this one first!', 2.5); return; }
  carnAsk(CARN_NAMES[job], [CARN_HOW[job], job === 'wheel' ? 'Rides are free.' : 'It is free to play, and everyone wins at least one ticket. You have ' + carnTickets(game.stats.tickets | 0) + '.'], job === 'wheel' ? 'Hop on!' : job === 'cars' ? 'Get in!' : 'Play!', () => carnStart(job));
}
const carnTickets = n => n + (n === 1 ? ' ticket' : ' tickets');
/* ---- the prize stall ---- */
const carnPrize = (id, n) => (n > 1 ? n + ' ' : '') + itemName(id) + (n > 1 && id === I.COIN ? 's' : '');
function openPrizes() {
  const S = game.stats, pl = game.player;
  const draw = () => {
    const [, box, close] = carnAsk(CARN_NAMES.prizes, ['Swap your tickets for prizes! You have ' + carnTickets(S.tickets | 0) + '. Win more at the games.'], null);
    const list = h('div', { class: 'carn-prizes' });
    CARN_PRIZES().forEach(([id, n, cost], k) => {
      const b = h('button', { type: 'button', class: 'carn-prize', id: 'carn-prize-' + k, text: carnPrize(id, n) + ': ' + carnTickets(cost) });
      if ((S.tickets | 0) < cost) b.disabled = true;
      b.addEventListener('click', () => {
        if ((S.tickets | 0) < cost) return;
        S.tickets -= cost;
        const left = pl.give(id, n);
        if (left > 0) dropItem(game, pl.x, pl.y + 1, pl.z, id, left, false);
        ui.dirty = true;
        sfx('carnWin'); toast('You got ' + carnPrize(id, n) + '!', 2.5);
        if (MP.role === 'guest') MP.sendSave();
        close(); draw();
      });
      list.appendChild(b);
    });
    box.insertBefore(list, box.lastChild);
  };
  draw();
}

/* ---- where things are ---- */
function wheelGeo(c) { const [wx, wz, wh, r] = c.L.wheel, p = carnAt(c, wx, wz); return { x: p[0], y: c.y + wh + 0.5, z: p[1], r }; }
const wheelAngle = () => (game.world.clock * TAU / WHEEL_SECS) % TAU;
/* where seat i hangs from (i: 0-7; a: how far the wheel has turned) */
function wheelSeat(c, i, a) { const g = wheelGeo(c), t = a + i * TAU / WHEEL_SEATS; return [g.x + Math.sin(t) * g.r, g.y - Math.cos(t) * g.r, g.z]; }
/* the bumper cars' floor, in the world: [x0, z0, x1, z1] */
function carnArena(c) { const A = c.L.cars, za = c.z + c.s * A[1], zb = c.z + c.s * A[3]; return [c.x + A[0], Math.min(za, zb), c.x + A[2] + 1, Math.max(za, zb) + 1]; }
/* the three cars the gnomes drive: round and round, by the world's clock (so everyone sees them in the same places) */
function carnNpc(c, k) {
  const A = carnArena(c), t = game.world.clock * 0.55 + k * TAU / 3, mx = (A[0] + A[2]) / 2, mz = (A[1] + A[3]) / 2, rx = (A[2] - A[0]) / 2 - 1.5, rz = (A[3] - A[1]) / 2 - 1.5, n = CARN.npc[k];
  return [mx + Math.cos(t) * rx + n.ox, mz + Math.sin(t) * rz + n.oz, Math.atan2(Math.sin(t) * rx, -Math.cos(t) * rz)];
}
function carnSetCans(c) {
  const [x, z] = carnAt(c, c.L.cans[0], -7), y = c.y + 2;
  CARN.cans = [[-0.36, 0], [0, 0], [0.36, 0], [-0.18, 0.39], [0.18, 0.39], [0, 0.78]].map(([dx, dy]) => ({ x: x + dx, y: y + dy, z, up: true, vx: 0, vy: 0, vz: 0, rot: 0 }));
}
function carnSetLoons(c) {
  const [x, z] = carnAt(c, c.L.darts[0], -7.25);
  CARN.loons = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) CARN.loons.push({ x: x + (k - 2) * 0.9, y: c.y + 1.75 + r * 0.72, z, up: true, c: (k + r * 2) % 6 });
}
function carnSetHoles(c) { CARN.holes = c.L.holes.map(([hx, hz]) => { const p = carnAt(c, c.L.gnomes[0] + hx, hz); return { x: p[0], z: p[1], h: 0, until: 0, bop: 0 }; }); }
function carnProps(c) { if (!CARN.cans) carnSetCans(c); if (!CARN.loons) carnSetLoons(c); if (!CARN.holes) carnSetHoles(c); }

/* ---- starting and finishing a ride or a game ---- */
function carnStart(job) {
  const c = carnSite(), pl = game.player;
  if (!c || CARN.game || CARN.seat || !pl.alive) return;
  if (pl.riding) { toast('Get out of that first!', 2.5); return; }
  carnProps(c);
  CARN.resetT = 0;
  if (job === 'wheel') {
    const a = wheelAngle();
    let best = 0, bd = 9;
    for (let i = 0; i < WHEEL_SEATS; i++) { const d = Math.abs(((a + i * TAU / WHEEL_SEATS + Math.PI) % TAU + TAU) % TAU - Math.PI); if (d < bd) { bd = d; best = i; } }   // (the seat nearest the bottom)
    const p = wheelSeat(c, best, a), taken = Array.from(MP.remotes.values()).some(r => r.has && r.carn === 1 && Math.hypot(r.x - p[0], r.y + 2.68 - p[1]) < 1.2);
    CARN.seat = { kind: 'wheel', i: best, last: a, turn: 0, t: 0, side: taken ? 0.4 : 0 };
    pl.vx = pl.vz = 0;
    toast('Round we go! Look all about you. (Sneak gets you off.)', 4);
    return;
  }
  if (job === 'cars') {
    const [x, z] = carnAt(c, 15.5, 7.5);
    CARN.seat = { kind: 'car', x, z, yaw: c.s > 0 ? Math.PI : 0, v: 0, kx: 0, kz: 0, t: 0, bumps: 0, hitT: 0 };
    pl.yaw = CARN.seat.yaw; pl.pitch = -0.15;
    sfx('carStart');
    toast('Bump the other cars! (Sneak stops the ride.)', 4);
    return;
  }
  const g = CARN.game = { kind: job, t: 0, score: 0, cd: 0.4, endT: 0 };
  if (job === 'cans') { carnSetCans(c); g.shots = 5; }
  if (job === 'darts') { carnSetLoons(c); g.shots = 6; }
  if (job === 'gnomes') { carnSetHoles(c); g.left = 30; g.nextT = 0.8; }
  if (job === 'bell') { g.tries = 3; g.best = 0; g.phase = 'aim'; g.pt = 0; g.power = 0; }
  CARN.balls.length = 0;
  sfx('questTake');
}
function carnWin(n, text) {
  const S = game.stats;
  n = Math.max(1, n | 0);
  S.tickets = (S.tickets | 0) + n;
  sfx('carnWin');
  bigText('+' + carnTickets(n), 2);
  chat(text + ' You win ' + carnTickets(n) + '! (You have ' + S.tickets + ' now. The prize stall swaps them for prizes.)', '#ffd24a');
  if (typeof buddyXp === 'function' && buddyOut()) buddyXp(4);
  if (MP.role === 'guest') MP.sendSave();
}
function carnEnd() {
  const g = CARN.game;
  if (!g) return;
  CARN.game = null; CARN.resetT = 4; CARN.puck = 0;
  if (g.quit) { toast('Come back and play again!', 2.5); return; }
  if (g.kind === 'cans') carnWin(g.score >= 6 ? 5 : Math.ceil(g.score / 2), g.score >= 6 ? 'You knocked down every can!' : 'You knocked down ' + g.score + ' of the 6 cans.');
  else if (g.kind === 'darts') carnWin(g.score >= 6 ? 5 : Math.ceil(g.score / 2), g.score >= 6 ? 'A balloon with every dart!' : 'You popped ' + g.score + (g.score === 1 ? ' balloon.' : ' balloons.'));
  else if (g.kind === 'gnomes') carnWin(Math.min(5, Math.floor(g.score / 3)), 'You bopped ' + g.score + (g.score === 1 ? ' gnome.' : ' gnomes.'));
  else if (g.kind === 'bell') carnWin(g.best >= 0.9 ? 5 : g.best >= 0.6 ? 2 : 1, g.best >= 0.9 ? 'You rang the bell!' : g.best >= 0.6 ? 'Nearly up to the bell!' : 'A good try.');
}
/* where you get off the wheel, or out of a bumper car */
const carnOff = (c, kind) => { const [x, z] = kind === 'wheel' ? carnAt(c, 2.2, -8) : carnAt(c, 15.5, 3.6); return [x, c.y + 1.02, z]; };
/* off the wheel, or out of a bumper car */
function carnLeave(done) {
  const c = carnSite(), st = CARN.seat, pl = game.player;
  CARN.seat = null;
  if (!c || !st) return;
  [pl.x, pl.y, pl.z] = carnOff(c, st.kind); pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0;
  if (st.kind === 'car') carnWin(Math.min(5, Math.floor(st.bumps / 2)), 'You made ' + st.bumps + (st.bumps === 1 ? ' bump.' : ' bumps.'));
  else toast(done ? 'What a view! Come and ride again.' : 'Off you hop.', 3);
}

/* ---- on the wheel or in a bumper car: you go where it goes (called for the player every frame; true while seated) ---- */
function carnHold(game, pl, fx, fz, inp, dt) {
  const st = CARN.seat;
  if (!st) return false;
  const c = carnSite();
  if (!c || !pl.alive || pl.riding) { CARN.seat = null; return false; }
  st.t += dt;
  if (st.kind === 'wheel') {
    const a = wheelAngle();
    let d = a - st.last;
    if (d < -Math.PI) d += TAU;
    st.turn += clamp(d, 0, 0.5); st.last = a;
    const p = wheelSeat(c, st.i, a);
    pl.x = p[0] + st.side; pl.y = p[1] - 2.68; pl.z = p[2];
    if ((inp.sneak && st.t > 1) || st.turn >= TAU - 0.04) carnLeave(st.turn >= TAU - 0.04);
    return true;
  }
  // a bumper car: steer and go; bounce off the kerb and the other cars
  const A = carnArena(c), paused = game.uiOpen || game.paused;
  const turn = paused ? 0 : fx * 2.6 * dt;
  st.yaw -= turn; pl.yaw -= turn;
  st.v += (paused ? 0 : fz) * 13 * dt; st.v -= st.v * 2 * dt; st.v = clamp(st.v, -4, 6.5);
  st.x += (-Math.sin(st.yaw) * st.v + st.kx) * dt; st.z += (-Math.cos(st.yaw) * st.v + st.kz) * dt;
  st.kx -= st.kx * 3 * dt; st.kz -= st.kz * 3 * dt;
  if (st.hitT > 0) st.hitT -= dt;
  const thud = () => { if (Math.abs(st.v) > 1.5) sfx('carnBump', st.x, c.y + 1, st.z, 0.6); st.v *= -0.4; };
  if (st.x < A[0] + CAR_R) { st.x = A[0] + CAR_R; thud(); st.kx = 2; } else if (st.x > A[2] - CAR_R) { st.x = A[2] - CAR_R; thud(); st.kx = -2; }
  if (st.z < A[1] + CAR_R) { st.z = A[1] + CAR_R; thud(); st.kz = 2; } else if (st.z > A[3] - CAR_R) { st.z = A[3] - CAR_R; thud(); st.kz = -2; }
  const bump = (ox, oz, n) => {
    const dx = st.x - ox, dz = st.z - oz, d = Math.hypot(dx, dz) || 0.01;
    if (d >= CAR_R * 2) return;
    const nx = dx / d, nz2 = dz / d;
    st.x += nx * (CAR_R * 2 - d); st.z += nz2 * (CAR_R * 2 - d);
    st.kx += nx * 5; st.kz += nz2 * 5; st.v *= -0.3;
    if (n) { n.vx -= nx * 5; n.vz -= nz2 * 5; }
    if (st.hitT <= 0) {
      st.hitT = 0.6; st.bumps++;
      sfx('carnBump', st.x, c.y + 1, st.z);
      for (let i = 0; i < 6 && PARTICLES.length < 1400; i++) PARTICLES.push({ x: (st.x + ox) / 2, y: c.y + 1.4, z: (st.z + oz) / 2, vx: randRange(-2, 2), vy: randRange(1, 3), vz: randRange(-2, 2), life: 0.4, tile: TILE.laser_5, u: 0, v: 0, us: 16, size: 0.05, grav: 6, bright: 1 });
    }
  };
  for (let k = 0; k < 3; k++) { const p = carnNpc(c, k); bump(p[0], p[1], CARN.npc[k]); }
  for (const r of MP.remotes.values()) if (r.has && r.alive && r.carn === 2) bump(r.x, r.z, null);
  pl.x = st.x; pl.y = c.y + 1.02; pl.z = st.z;
  if ((inp.sneak && st.t > 1) || st.t >= CAR_SECS) carnLeave(true);
  return true;
}
/* ---- a tap while a game is on: a throw, a bop, or a swing of the hammer (true: the tap does nothing else) ---- */
function carnInteract(game, pl, inp) {
  const g = CARN.game;
  if (!g && !CARN.seat) return false;
  const tap = inp.usePressed || inp.minePressed;
  inp.usePressed = false; inp.minePressed = false;
  if (g && tap && g.cd <= 0 && !g.endT) carnTap(game, pl, g);
  return true;
}
function carnTap(game, pl, g) {
  const c = carnSite(), [ox, oy, oz] = pl.eyePos(), [dx, dy, dz] = pl.lookDir();
  if (!c) return;
  if (g.kind === 'cans' || g.kind === 'darts') {
    if (g.shots <= 0) return;
    g.shots--; g.cd = 0.45;
    const sp = g.kind === 'cans' ? 15 : 21;
    CARN.balls.push({ x: ox + dx * 0.4, y: oy + dy * 0.4, z: oz + dz * 0.4, vx: dx * sp, vy: dy * sp + (g.kind === 'cans' ? 1.6 : 0.7), vz: dz * sp, life: 3, dart: g.kind === 'darts' });   // (thrown a touch upwards, so that from the counter it lands where you are looking)
    sfx('carnThrow'); pl.swing();
  } else if (g.kind === 'gnomes') {
    g.cd = 0.18; pl.swing();
    let best = null, bt = 6.5;
    for (const hl of CARN.holes) {
      if (hl.h < 0.45 || hl.bop > 0) continue;
      const cx = hl.x - ox, cy = c.y + 2 + 0.42 * hl.h - oy, cz = hl.z - oz, t = cx * dx + cy * dy + cz * dz;   // (the nearest the look goes to the middle of the gnome)
      if (t > 0 && t < bt && Math.hypot(cx - dx * t, cy - dy * t, cz - dz * t) < 0.5) { bt = t; best = hl; }
    }
    if (!best) return;
    best.bop = 0.35; best.until = 0; g.score++;
    sfx('carnBop', best.x, c.y + 2, best.z);
    for (let i = 0; i < 6 && PARTICLES.length < 1400; i++) PARTICLES.push({ x: best.x, y: c.y + 2.7, z: best.z, vx: randRange(-1.5, 1.5), vy: randRange(1, 3), vz: randRange(-1.5, 1.5), life: 0.45, tile: TILE.laser_5, u: 0, v: 0, us: 16, size: 0.05, grav: 6, bright: 1 });
  } else if (g.kind === 'bell' && g.phase === 'aim') {
    g.power = carnMeter(g.pt); g.phase = 'fly'; g.ft = 0; g.rung = false; g.cd = 0.3;
    sfx('carnThud'); pl.swing();
  }
}
const carnMeter = t => { const p = (t / 1.05) % 2; return p < 1 ? p : 2 - p; };   // (the strength tester's bar: up and down)

/* ---- every frame ---- */
function carnivalTick(game, dt) {
  const c = carnSite(), pl = game.player, S = game.stats;
  let hud = el('carn-hud'), meter = el('carn-meter');
  if (!c || game.state !== 'playing') {
    if (hud && !hud.hidden) hud.hidden = true;
    if (meter && !meter.hidden) meter.hidden = true;
    if (!c) { CARN.game = null; CARN.seat = null; }
    return;
  }
  const lx = pl.x - (c.x + 0.5), lz = (pl.z - (c.z + 0.5)) * c.s, L = c.L;
  if (!S.carnTold) { S.carnTold = 1; if (Math.hypot(lx, lz) > 30) chat('There is a carnival ' + Math.round(Math.hypot(lx, lz)) + ' blocks to the ' + (compass(c.x - pl.x, c.z - pl.z) || 'side') + '. Look for the Ferris wheel, or for its searchlights after dark.', '#ffd24a'); }   // (said once in each world)
  const inside = Math.abs(lx) <= L.hw + 0.5 && Math.abs(lz) <= L.hd + 0.5 && pl.y > c.y - 3 && pl.y < c.y + 30;
  if (inside && !CARN.inside && !S.carnHi) { S.carnHi = 1; chat('Welcome to the carnival! Tap the helpers in red to ride the Ferris wheel and play the games. The games win tickets, and the prize stall swaps tickets for prizes. After dark the searchlights show the way here from anywhere.', '#ffd24a'); }
  CARN.inside = inside;
  if (inside && !game.paused && (CARN.tuneT -= dt) <= 0) { CARN.tuneT = randRange(16, 26); const g = wheelGeo(c); sfx('carnTune', g.x, c.y + 3, g.z); }
  // the gnomes' cars settle back onto their round after a bump
  for (const n of CARN.npc) { n.vx += (-8 * n.ox - 4 * n.vx) * dt; n.vz += (-8 * n.oz - 4 * n.vz) * dt; n.ox += n.vx * dt; n.oz += n.vz * dt; }
  // things knocked over are stood up again a little after a game
  if (CARN.resetT > 0 && (CARN.resetT -= dt) <= 0 && !CARN.game) { CARN.cans = CARN.loons = null; if (CARN.holes) for (const hl of CARN.holes) hl.until = 0; }
  const g = CARN.game;
  if (g) {
    g.t += dt; if (g.cd > 0) g.cd -= dt;
    const [bx, bz] = carnAt(c, L[g.kind][0], L[g.kind][1]);
    if (Math.hypot(pl.x - bx, pl.z - bz) > 11 || !pl.alive) { g.quit = true; carnEnd(); }
    else if (g.endT > 0) { if ((g.endT -= dt) <= 0) carnEnd(); }
    else if (g.kind === 'cans' || g.kind === 'darts') { if ((g.shots <= 0 && !CARN.balls.length) || g.score >= (g.kind === 'cans' ? 6 : 15)) g.endT = 0.9; }
    else if (g.kind === 'gnomes') {
      g.left -= dt;
      if ((g.nextT -= dt) <= 0 && g.left > 1.2) {
        g.nextT = randRange(0.4, 0.8);
        const free = CARN.holes.filter(hl => hl.until <= g.t && hl.h < 0.05 && hl.bop <= 0);
        if (free.length && CARN.holes.filter(hl => hl.until > g.t).length < 3) { const hl = free[randInt(0, free.length - 1)]; hl.until = g.t + randRange(1.2, 1.8); sfx('carnUp', hl.x, c.y + 2, hl.z); }
      }
      if (g.left <= 0) { for (const hl of CARN.holes) hl.until = 0; g.endT = 0.5; }
    } else if (g.kind === 'bell') {
      if (g.phase === 'aim') g.pt += dt;
      else {
        g.ft += dt;
        const up = Math.min(1, g.ft / 0.45), k = g.ft < 0.45 ? 1 - (1 - up) * (1 - up) : Math.max(0, 1 - (g.ft - 0.6) / 0.5);
        CARN.puck = g.power * Math.min(1, k);
        if (!g.rung && g.ft >= 0.45) { g.rung = true; g.best = Math.max(g.best, g.power); const [tx, tz] = carnAt(c, L.bell[0], L.bell[1]); if (g.power >= 0.9) { sfx('carnBell', tx, c.y + L.bell[2], tz); partyEffect(tx, c.y + L.bell[2] + 2, tz); toast('DING! You rang the bell!', 2); } else toast(g.power >= 0.6 ? 'So close!' : 'Have another go!', 1.5); }
        if (g.ft >= 1.15) { g.tries--; CARN.puck = 0; if (g.tries <= 0 || g.best >= 0.9) g.endT = 0.4; else { g.phase = 'aim'; g.pt = randRange(0, 0.6); } }
      }
    }
  }
  if (CARN.holes) for (const hl of CARN.holes) { const want = g && g.kind === 'gnomes' && hl.until > g.t && hl.bop <= 0 ? 1 : 0; hl.h += clamp(want - hl.h, -dt * 7, dt * 6); if (hl.bop > 0) hl.bop -= dt; }
  carnBalls(c, dt);
  // what it says at the top
  const st = CARN.seat;
  const text = g ? CARN_NAMES[g.kind] + ': ' + (g.kind === 'cans' ? g.score + ' of 6 down, ' + g.shots + (g.shots === 1 ? ' ball' : ' balls') + ' left' : g.kind === 'darts' ? g.score + ' popped, ' + g.shots + (g.shots === 1 ? ' dart' : ' darts') + ' left' : g.kind === 'gnomes' ? g.score + ' bopped, ' + Math.max(0, Math.ceil(g.left)) + ' seconds left' : (g.tries === 1 ? 'last go' : g.tries + ' goes left') + ': tap when the bar is at the top!')
    : st ? (st.kind === 'wheel' ? 'The Ferris Wheel (Sneak gets you off)' : 'Bumper cars: ' + st.bumps + (st.bumps === 1 ? ' bump, ' : ' bumps, ') + Math.max(0, Math.ceil(CAR_SECS - st.t)) + ' seconds left') : inside ? 'Carnival tickets: ' + (S.tickets | 0) : null;
  if (!hud) { hud = h('div', { id: 'carn-hud', role: 'status' }); el('hud').appendChild(hud); }
  if (text === null) { if (!hud.hidden) hud.hidden = true; }
  else { if (hud.textContent !== text) hud.textContent = text; if (hud.hidden) hud.hidden = false; }
  const showMeter = !!g && g.kind === 'bell' && !game.uiOpen;
  if (showMeter && !meter) { meter = h('div', { id: 'carn-meter', 'aria-hidden': 'true' }); meter.appendChild(h('i')); el('hud').appendChild(meter); }
  if (meter) { if (meter.hidden === showMeter) meter.hidden = !showMeter; if (showMeter) meter.firstChild.style.height = Math.round((g.phase === 'aim' ? carnMeter(g.pt) : g.power) * 100) + '%'; }
}
/* balls and darts in the air; cans falling over */
function carnBalls(c, dt) {
  const g = CARN.game, w = game.world;
  for (let i = CARN.balls.length - 1; i >= 0; i--) {
    const b = CARN.balls[i], sp = Math.hypot(b.vx, b.vy, b.vz), n = Math.max(1, Math.ceil(sp * dt / 0.2));
    let gone = (b.life -= dt) <= 0;
    for (let k = 0; k < n && !gone; k++) {
      const h2 = dt / n;
      b.vy -= (b.dart ? 7 : 9) * h2;
      const hit = raycast(w, b.x, b.y, b.z, b.vx / sp, b.vy / sp, b.vz / sp, sp * h2 + 0.02);
      b.x += b.vx * h2; b.y += b.vy * h2; b.z += b.vz * h2;
      if (g && !b.dart && CARN.cans) for (const cn of CARN.cans) if (cn.up && Math.hypot(cn.x - b.x, cn.y + 0.19 - b.y, cn.z - b.z) < 0.34) { carnKnock(cn, b); g.score++; gone = true; break; }
      if (g && b.dart && CARN.loons) for (const ln of CARN.loons) if (ln.up && Math.hypot(ln.x - b.x, ln.y + 0.28 - b.y, ln.z - b.z) < 0.42) {
        ln.up = false; g.score++; gone = true;
        sfx('carnPop', ln.x, ln.y, ln.z);
        for (let q = 0; q < 8 && PARTICLES.length < 1400; q++) PARTICLES.push({ x: ln.x, y: ln.y + 0.3, z: ln.z, vx: randRange(-2, 2), vy: randRange(-1, 2.5), vz: randRange(-2, 2), life: 0.5, tile: TILE['laser_' + ln.c], u: 0, v: 0, us: 16, size: 0.06, grav: 8, bright: 1 });
        break;
      }
      if (hit) gone = true;
    }
    if (gone) CARN.balls.splice(i, 1);
  }
  if (!CARN.cans) return;
  // a can with nothing under it falls too
  const SUP = { 3: [0, 1], 4: [1, 2], 5: [3, 4] };
  for (const k in SUP) { const cn = CARN.cans[k]; if (cn.up && SUP[k].some(j => !CARN.cans[j].up)) { carnKnock(cn, null); if (g && g.kind === 'cans') g.score++; } }
  for (const cn of CARN.cans) {
    if (cn.up || cn.rest) continue;
    cn.vy -= 18 * dt; cn.x += cn.vx * dt; cn.y += cn.vy * dt; cn.z += cn.vz * dt; cn.rot += dt * 9;
    if (cn.y <= c.y + 1.05) { cn.y = c.y + 1.05; cn.rest = true; cn.rot = Math.PI / 2; }
  }
}
function carnKnock(cn, b) {
  cn.up = false;
  cn.vx = b ? b.vx * 0.12 + randRange(-0.6, 0.6) : randRange(-0.8, 0.8); cn.vy = randRange(1.5, 3); cn.vz = b ? b.vz * 0.12 : randRange(-0.5, 0.5);
  sfx('carnCan', cn.x, cn.y, cn.z);
}

/* ---- drawing: the wheel and its seats and lights, and the things in the games (with everything else that moves) ---- */
const _km = M4.create();
/* the Ferris wheel: its girders, seats and bulbs */
function drawWheel(s, t, cam, g, a, d, lit) {
  const P = PROG.entity, WHITE = [1, 1, 1];
  // a girder from one spot to another, in the wheel's plane
  const beam = (x1, y1, x2, y2, z, th, col) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    M4.identity(_km); M4.translate(_km, _km, x1 - cam.x, y1 - cam.y, z - cam.z); M4.rotZ(_km, _km, Math.atan2(y2 - y1, x2 - x1)); M4.scale(_km, _km, len / 16, th / 2, th / 2);
    drawModel(MODELS.carn_beam, _km, null, col);
  };
  const N = 16, rim = [];
  for (let k = 0; k < N; k++) { const q = a + k * TAU / N; rim.push([g.x + Math.sin(q) * g.r, g.y - Math.cos(q) * g.r]); }
  for (const dz of [-0.42, 0.42]) {
    for (let k = 0; k < N; k++) { const p = rim[k], q = rim[(k + 1) % N]; beam(p[0], p[1], q[0], q[1], g.z + dz, 0.16, k & 1 ? CARN_COLORS[0] : WHITE); }
    for (let k = 0; k < N; k += 2) beam(g.x, g.y, rim[k][0], rim[k][1], g.z + dz, 0.11, WHITE);
  }
  for (let i = 0; i < WHEEL_SEATS; i++) {
    const p = rim[i * 2];
    M4.identity(_km); M4.translate(_km, _km, p[0] - cam.x, p[1] - cam.y, g.z - cam.z); M4.scale(_km, _km, 1 / 8, 1 / 8, 1 / 8);
    drawModel(MODELS.carn_seat, _km, null, CARN_COLORS[i % CARN_COLORS.length]);
  }
  // the coloured bulbs round the rim: always bright, and chasing round
  gl.uniform1f(P.u.uBright, 1);
  const step = Math.floor(t * 4);
  for (let k = 0; k < N; k++) for (const dz of [-0.55, 0.55]) {
    const p = rim[k], on = lit > 0 || (k + step) % 2 === 0, sc = (on ? 0.085 : 0.06) * (lit > 0 ? 2.2 : 1);
    M4.identity(_km); M4.translate(_km, _km, p[0] - cam.x, p[1] - cam.y, g.z + dz - cam.z); M4.scale(_km, _km, sc, sc, sc);
    drawModel(MODELS.carn_bulb, _km, null, CARN_COLORS[(k + step) % 6]);
  }
  if (lit > 0) for (let k = 0; k < N; k += 2) for (const f of [0.3, 0.55, 0.8]) for (const dz of [-0.55, 0.55]) {   // (after dark, lights all along the spokes too, running outwards)
    const p = rim[k], sc = (Math.floor(f * 4 + 8 - t * 3) & 1 ? 0.13 : 0.09);
    M4.identity(_km); M4.translate(_km, _km, g.x + (p[0] - g.x) * f - cam.x, g.y + (p[1] - g.y) * f - cam.y, g.z + dz - cam.z); M4.scale(_km, _km, sc, sc, sc);
    drawModel(MODELS.carn_bulb, _km, null, CARN_COLORS[(k / 2 + step) % 6 | 0]);
  }
  if (lit > 0 && d < 90 && Math.random() < 0.5 && PARTICLES.length < 1400) { const p = rim[randInt(0, N - 1)]; PARTICLES.push({ x: p[0], y: p[1], z: g.z + randRange(-0.5, 0.5), vx: 0, vy: -0.4, vz: 0, life: 0.7, tile: TILE['laser_' + randInt(0, 5)], u: 0, v: 0, us: 16, size: 0.05, grav: 0, bright: 1 }); }
}
function drawCarnival(game, s, t, cam) {
  const c = carnSite();
  if (!c || !MODELS.carn_beam) return;
  const P = PROG.entity, g = wheelGeo(c), d = Math.hypot(g.x - cam.x, g.z - cam.z);
  if (d > R.fogEnd + 40) return;
  const lit = clamp((0.45 - s.day) / 0.2, 0, 1), day = Math.max(brightAt(game.world, g.x, g.y, g.z + c.s * 2, s), 0.25), a = wheelAngle(), WHITE = [1, 1, 1];
  gl.uniform4fv(P.u.uTint, [0, 0, 0, 0]);
  gl.uniform1f(P.u.uBright, Math.max(day, lit * 0.9));
  const seen = (x0, y0, z0, x1, y1, z1) => boxInFrustum(R.planes, x0 - cam.x, y0 - cam.y, z0 - cam.z, x1 - cam.x, y1 - cam.y, z1 - cam.z);
  if (seen(g.x - 11, g.y - 13, g.z - 2, g.x + 11, g.y + 12, g.z + 2)) drawWheel(s, t, cam, g, a, d, lit);   // (nearly 200 pieces: not while it is off screen)
  if (d > 90) return;
  // the games
  carnProps(c);
  if (!seen(c.bbox[0] - 1, c.y - 2, c.bbox[1] - 1, c.bbox[2] + 2, c.y + 30, c.bbox[3] + 2)) return;
  const at = (x, y, z, sc, yaw) => { M4.identity(_km); M4.translate(_km, _km, x - cam.x, y - cam.y, z - cam.z); if (yaw) M4.rotY(_km, _km, yaw); M4.scale(_km, _km, sc, sc, sc); };
  const front = c.s > 0 ? 0 : Math.PI, L = c.L;
  let p = carnAt(c, L.cans[0], -6);
  gl.uniform1f(P.u.uBright, Math.max(brightAt(game.world, p[0], c.y + 2, p[1], s), 0.3));
  for (const cn of CARN.cans) { at(cn.x, cn.y, cn.z, 1 / 16); drawModel(MODELS.carn_can, _km, cn.up ? null : { b: [0, 0, cn.rot] }); }
  for (const ln of CARN.loons) if (ln.up) { at(ln.x, ln.y + Math.sin(t * 1.7 + ln.x * 3) * 0.03, ln.z, 1 / 16); drawModel(MODELS.carn_balloon, _km, null, CARN_COLORS[ln.c]); }
  for (const b of CARN.balls) { at(b.x, b.y, b.z, b.dart ? 0.035 : 0.06, t * 9); drawModel(MODELS.carn_ball, _km, null, b.dart ? CARN_COLORS[1] : WHITE); }
  p = carnAt(c, L.gnomes[0], 6);
  gl.uniform1f(P.u.uBright, Math.max(brightAt(game.world, p[0], c.y + 2, p[1] - c.s * 2, s), 0.3));
  if (MODELS.gnome) for (const hl of CARN.holes) if (hl.h > 0.02) { at(hl.x, c.y + 2 - 0.8 * (1 - hl.h) - (hl.bop > 0 ? 0.12 : 0), hl.z, MODELS.gnome.scale, front + Math.PI); drawModel(MODELS.gnome, _km, { rarm: [-2.6, 0, 0.3], larm: [-2.6, 0, -0.3] }); }
  // the strength tester's puck, on the front of its tower
  p = carnAt(c, L.bell[0], L.bell[1] - 0.62);
  gl.uniform1f(P.u.uBright, Math.max(brightAt(game.world, p[0], c.y + 2, p[1] - c.s, s), 0.3));
  at(p[0], c.y + 1.05 + CARN.puck * (L.bell[2] - 0.3), p[1], 1 / 16); drawModel(MODELS.carn_puck, _km, null);
  // the bumper cars: the gnomes', everyone else's, and yours
  const A = carnArena(c);
  gl.uniform1f(P.u.uBright, Math.max(brightAt(game.world, (A[0] + A[2]) / 2, c.y + 2, (A[1] + A[3]) / 2, s), 0.3));
  const car = (x, z, yaw, col, gnome) => {
    at(x, c.y + 1, z, 1 / 8, yaw); drawModel(MODELS.carn_car, _km, null, col);
    if (gnome && MODELS.gnome) { at(x, c.y + 1.2, z, MODELS.gnome.scale * 0.9, yaw + Math.PI); drawModel(MODELS.gnome, _km, { rleg: [-1.4, 0, 0], lleg: [-1.4, 0, 0], rarm: [-1.1, 0, 0], larm: [-1.1, 0, 0] }); }
  };
  for (let k = 0; k < 3; k++) { const q = carnNpc(c, k); car(q[0], q[1], q[2], CARN_COLORS[k + 1], true); }
  for (const r of MP.remotes.values()) if (r.has && r.alive && r.carn === 2) car(r.x, r.z, r.bodyYaw !== undefined ? r.bodyYaw : r.yaw || 0, CARN_COLORS[5], false);
  const st = CARN.seat;
  if (st && st.kind === 'car') car(st.x, st.z, st.yaw, CARN_COLORS[0], false);
}
/* the searchlights: four beams sweeping the sky from dusk till dawn, seen from anywhere in the world (far away they
   are drawn nearer and bigger, so they never shrink to nothing) */
function drawSearchlights(s, cam) {
  const c = carnSite(), m = MODELS.carn_ray;
  if (!c || !m || !s || s.nether) return;
  const lit = clamp((0.5 - s.day) / 0.2, 0, 1);
  if (lit <= 0 || game.player.headInWater) return;
  const P = PROG.entity, t = game.world.clock;
  entityBegin(texSkins);
  gl.uniform2f(P.u.uFog, 1e5, 2e5);
  gl.uniform4f(P.u.uTint, 1, 0.97, 0.82, 1);
  gl.uniform1f(P.u.uAlpha, 0.3 * lit);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  c.L.lights.forEach(([lx, lz], i) => {
    const [x, z] = carnAt(c, lx, lz), y = c.y + 5, dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, d = Math.hypot(dx, dy, dz) || 1;
    const dd = Math.min(d, 900), k = dd / d, sc = dd / Math.min(d, 320);
    M4.identity(_km); M4.translate(_km, _km, dx * k, dy * k, dz * k);
    M4.rotY(_km, _km, t * 0.22 * (i & 1 ? 1 : -1) + i * 1.7); M4.rotX(_km, _km, 0.5 + Math.sin(t * 0.31 + i * 2) * 0.22);
    M4.scale(_km, _km, 1.3 * sc, 3.2 * sc, 1.3 * sc);
    drawModel(m, _km, null);
  });
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(P.u.uAlpha, 1); gl.uniform4f(P.u.uTint, 0, 0, 0, 0);
  gl.uniform2f(P.u.uFog, R.fogStart, R.fogEnd);
}
