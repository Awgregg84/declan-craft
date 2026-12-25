/* ===== How the dragon flies, and how the camera follows it. The dragon always keeps itself in the air and never crashes: the
   thumb stick steers (left and right to turn, up to climb, down to dive), "Flap" goes faster, "Slow" hovers ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, fly = SPK.fly = {}, SEA = 28.9, MIDDLE = [30, -10], PAIR = [[34.8, -9.8], [24.8, -11.2]], HOME = MIDDLE.slice(), WORLD = [0, -110, 520], TOP = 185;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const ahead = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const S = fly.s = { mode: 'stand', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, t: 0, clock: 0, far: 0, windy: 0, lift: 0, push: 0, tribe: 'sky', breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false, air: 1, dip: 0, whirl: 0, whirlT: 9 };
  const I = fly.input = { x: 0, y: 0, flap: false, slow: false, power: false }, O = fly.orbit = { yaw: 0, pitch: 0, held: false, idle: 0 };
  const C = fly.cam = { pos: [0, 40, 0], at: [0, 40, -1], fov: 56, roll: 0, yaw: 0, pitch: 0, snap: true, side: 0, shake: 0 };
  fly.sea = SEA; const cave = () => SPK.place === 'cave', bed = (x, z) => SPK.land.H(x, z) + 1;
  /* wet: under water. dive: whether diving is allowed. floor: the ground (or the sea, or the sea floor when under water). roof: how high there is room */
  fly.wet = false; fly.dive = true; fly.bed = bed; fly.splash = () => { /* the story makes the splash: (x, z, how hard) */ };
  fly.floor = (x, z) => (cave() ? SPK.cave.floor(x, z) : fly.wet ? bed(x, z) : Math.max(bed(x, z), SEA)); fly.roof = (x, z) => (cave() ? SPK.cave.roof(x, z) : fly.wet ? SEA : TOP + 4);
  /* over woods the tree tops count as the ground; and tall things that stand about (the great lamps) are little hills that lift you over them. [x, z, how wide, top] */
  const W = [0, 0, 0], solid = fly.solid = []; fly.tops = (x, z) => {
    if (cave()) return SPK.cave.floor(x, z); if (fly.wet) return bed(x, z) + (SPK.deep.tops ? SPK.deep.tops(x, z) : 0);
    const h = (SPK.land.bay || SPK.land).spot(x, z, W); let wood = sst(-0.32, -0.10, W[2]) * sst(30, 34, h) * sst(80, 72, h); if (wood > 0 && SPK.land.bay) wood *= 1 - SPK.land.bay.open(x, z); let t = Math.max(h + 1 + 12 * wood, SEA);
    for (let i = 0; i < solid.length; i++) { const o = solid[i], dx = x - o[0], dz = z - o[1], d2 = dx * dx + dz * dz; if (d2 < o[2] * o[2]) t = Math.max(t, t + (o[3] - t) * sst(1, 0.45, Math.sqrt(d2) / o[2])); } return t;
  };
  /* a RainWing hides instead of slowing down, and stays quicker while it does */
  const rain = () => S.tribe === 'rain';

  /* with two players each has its own place on the grass, side by side, and the camera on the ground looks at the middle. who: 0 alone, 1 the one who opened the room, 2 the other */
  fly.place = function (who) { const p = who ? PAIR[who - 1] : MIDDLE; HOME[0] = p[0]; HOME[1] = p[1]; };
  /* front: behind the open book your dragon stands before the village the child has built (V.door), as soon as there is one. title: for the book. Everything else begins on the meadow, as always */
  fly.front = null; const door = () => { try { return SPK.village && SPK.village.door ? SPK.village.door() : null; } catch (e) { return null; } }; fly.astray = () => { const p = door() || HOME; return Math.hypot(S.x - p[0], S.z - p[1]) > 12; };
  fly.stand = function (title) {
    fly.front = title ? door() : null; const [hx, hz] = fly.front || HOME, y = fly.floor(hx, hz); Object.assign(S, { mode: 'stand', x: hx, z: hz, y, yaw: Math.PI - 0.62, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, clock: 0, windy: 0, lift: 0, push: 0, breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false, air: 1, dip: 0, whirl: 0, whirlT: 9 }); fly.wet = false; C.shake = C.side = C.p = C.q = 0; S.round = S.side = S.idle = 0; fly.anchor = fly.stage = fly.goal = null; upT = 0;
    const f = SPK.land.H(S.x, S.z), a = ahead(S.yaw, 0), b = SPK.land.H(S.x - a[0] * 2.2, S.z - a[2] * 2.2); S.pitch = Math.atan2(f - b, 2.2) * 0.8; O.yaw = O.pitch = 0; C.snap = true;
  };
  fly.takeOff = function () { S.mode = 'rise'; S.clock = 0; S.from = { y: S.y, yaw: S.yaw, pitch: S.pitch, x: S.x, z: S.z, fold: S.fold, look: D.lookYaw || 0 }; O.yaw = O.pitch = 0; };

  function rise(dt) {   // 2.6 seconds: spread the wings, jump, and wheel round towards the mountains
    S.clock += dt; const t = S.clock, F = S.from, k = sst(0.45, 2.5, t); S.fold = F.fold * (1 - sst(0, 0.5, t)); S.legs = sst(0.7, 1.5, t); S.glide = 0; S.flap = (S.flap + dt * 1.35) % 1;
    const yaw = F.yaw + turnTo(F.yaw, 0.12) * k, was = S.yaw; S.turn = ease(S.turn, -(yaw - was) / Math.max(dt, 0.001), 6, dt); S.yaw = yaw; S.roll = -S.turn * 0.32 * sst(0.6, 1.2, t); S.speed = 12.5 * sst(0.55, 2.5, t); S.pitch = F.pitch * (1 - sst(0.2, 0.6, t)) + 0.42 * sst(0.4, 1.0, t) * (1 - sst(1.7, 2.6, t));
    const a = ahead(S.yaw, 0); S.x += a[0] * S.speed * dt; S.z += a[2] * S.speed * dt; S.y = Math.max(S.y, F.y + 9.5 * sst(0.45, 2.5, t)); const fl = fly.floor(S.x, S.z) + 1.5 * sst(0.8, 1.6, t); if (S.y < fl) S.y = fl;
    if (t >= 2.6) { S.mode = 'fly'; S.fold = 0; S.legs = 1; }
  }
  /* a place where your dragon hovers by itself while your thumb is off the stick (the net, in the second mission). { at: [x, y, z], r: how far from it, up: how much higher } */
  fly.anchor = null; let leaving = 0;
  /* a place your dragon flies round by itself while your thumb is off the stick (the guards, for the show-off). { at: [x, y, z], r: how wide the ring, y: how high } */
  fly.stage = null;
  /* the place the little lights lead to (set by the story for every picture). Some children hold the stick up all the time, because up is forwards in other games; others never use up and down at all.
     Both get there: whoever goes on climbing after some seconds, or does not touch the height, comes down softly towards the goal. Whoever steers up and down is left alone.
     (flaps: Flap has just been pressed. Whoever holds it down all the time does not mean 'away from here' by it) */
  fly.goal = null; let upT = 0, flapT = 0; const holding = dt => { upT = I.y > 0.25 ? Math.min(6, upT + dt) : Math.max(0, upT - 1.5 * dt); flapT = I.flap ? flapT + dt : 0; }, flaps = () => I.flap && flapT < 2.5 && !(fly.anchor && fly.anchor.keep), pushing = () => flaps() || (upT > 2.5 ? Math.abs(I.x) > 0.55 : Math.hypot(I.x, I.y) > 0.55);
  function glideDown(iy, least) {
    const an = fly.anchor, g = an ? an.at : fly.goal; if (!g) return; const k = iy > 0.1 ? sst(2, 4, upT) : iy > -0.1 ? 1 : 0; if (!k) return;
    const over = S.y - g[1] - (an ? an.up + 4 : cave() ? 7 : 12) - (cave() ? 0.12 : 0.24) * Math.hypot(S.x - g[0], S.z - g[2]); if (over < -12) return; const most = over < 0 ? 0.72 * -over / 12 : -Math.min(0.42, over * 0.045); S.pitch = Math.max(least, Math.min(S.pitch, 0.72 + (most - 0.72) * k));
  }
  function steer(dt) {
    holding(dt);
    let ix = clamp(I.x, -1, 1), iy = clamp(I.y, -1, 1); ix = Math.sign(ix) * Math.pow(Math.abs(ix), 1.35); iy = Math.sign(iy) * Math.pow(Math.abs(iy), 1.25);
    const an = fly.anchor; leaving = Math.max(0, leaving - dt); if (an) { const dx = S.x - an.at[0], dz = S.z - an.at[2], d = Math.hypot(dx, dz), push = pushing(); if (S.park > 0.02 && push && S.parked > 0.5) { leaving = 1.6; S.speed = Math.max(S.speed, 9); } if (!leaving && (S.park > 0.02 ? !push || S.parked <= 0.5 : d < an.r + 9 && Math.abs(S.y - an.at[1]) < 16 && !flaps())) { park(dt, an, dx, dz, d); return; } }
    S.park = Math.max(0, S.park - dt * 2); S.parked = 0;
    const st = fly.stage, idle = Math.hypot(I.x, I.y) < 0.12; let round = 0; if (st) { const dx = S.x - st.at[0], dz = S.z - st.at[2], d = Math.hypot(dx, dz) || 1; S.idle = idle ? (S.idle || 0) + dt : 0; if (d > 16 && d < 84 && S.idle > 0.35) { round = 1; const c = Math.atan2(dx, dz), side = S.side || (S.side = turnTo(S.yaw, c) > 0 ? -1 : 1), want = c + side * (Math.PI / 2 - clamp((d - st.r) / 26, -1, 1) * 1.0); ix = clamp(-turnTo(S.yaw, want) * 1.5, -0.8, 0.8); iy = clamp((st.y + 3 * Math.sin(S.t * 0.7) - S.y) / 16, -0.55, 0.55); } else if (S.idle === 0) S.side = 0; } S.round = ease(S.round || 0, round, 1.5, dt);
    S.windy = 0; whirl(dt); const room = fly.room || WORLD, mx = S.x - room[0], mz = S.z - room[1], out = cave() ? -1 : Math.hypot(mx, mz) - room[2], wall = cave() ? SPK.cave.wall(S.x, S.z) : null;
    if (wall) { const w = Math.hypot(wall[0], wall[1]) || 1, k = 1 - Math.exp(-6 * dt); S.x += wall[0] * k; S.z += wall[1] * k; ix = clamp(ix - clamp(turnTo(S.yaw, Math.atan2(-wall[0], -wall[1])) * 1.4, -1, 1) * Math.min(1, w * 0.5), -1, 1); }   // (rock: it is pushed off a little, and turns away)
    if (diving(dt, iy)) return;
    if (out > 0) { const back = Math.atan2(mx, mz), d = turnTo(S.yaw, back); S.windy = clamp(out / 40, 0, 1); ix = ix * (1 - S.windy) - clamp(d * 1.4, -1, 1) * S.windy; }   // (at the edge the wind turns you round)
    S.hide = clamp(S.hide + (rain() && I.slow && !S.breath ? dt : -dt) * 1.9, 0, 1); S.slow = ease(S.slow, I.slow ? 1 : 0, 2.6, dt); if (I.flap && !S.held) S.push = 0.8; S.held = I.flap; S.push = Math.max(0, S.push - dt); const fast = (I.flap || S.push > 0) && !I.slow && !(S.aim && S.near) ? 1 : 0;   // (even a quick tap on Flap gives a whole wing beat)
    S.turn = ease(S.turn, ix * (1.12 - 0.012 * clamp(S.speed - 12, 0, 25)) * (1 + 0.5 * S.slow), 3.4, dt); S.yaw -= S.turn * dt; S.roll = ease(S.roll, -S.turn * 0.78 * (1 - 0.55 * S.slow), 4.5, dt);
    S.pitch = ease(S.pitch, iy > 0 ? iy * 0.72 : iy * 0.78, iy ? 2.6 : 1.7, dt);
    S.admire = Math.max(0, S.admire - dt); S.brake = ease(S.brake, !I.flap && ((S.aim && S.near && S.breath > 0) || S.admire > 0 || S.hang) ? 1 : 0, 3, dt);   // (it hangs in the air while it breathes at something, and for a moment afterwards, so that you can see what happens)
    const go = (14.5 + 13 * fast - (rain() ? 6.5 : 10.5) * S.slow) * (1 - 0.9 * S.brake); S.speed = clamp(S.speed + ((S.pitch > 0 ? -4 : -7.5) * Math.sin(S.pitch) + (go - S.speed) * (0.75 + 2.4 * S.brake + (S.aim && S.near ? 1.2 : 0))) * dt, 3.5 - 2.6 * S.brake, 34);
    const v = S.speed, f = ahead(S.yaw, 0), here = Math.max(fly.tops(S.x, S.z), fly.tops(S.x + f[0] * v * 0.25, S.z + f[2] * v * 0.25)) + 1.4;
    const least = Math.max(-Math.asin(clamp((S.y - here) * 1.7 / v, 0, 1)), Math.min(0.2, S.lift * 0.09 - 0.8)); if (S.pitch < least) S.pitch = ease(S.pitch, least, 12, dt);   // (a cushion of air: the nose comes up as the ground comes near)
    S.pitch = Math.min(S.pitch, 0.72 * clamp(((cave() ? fly.roof(S.x, S.z) - 4 : TOP) - S.y) / (cave() ? 9 : 25), 0, 1));   // (thin air high up; or a roof of rock)
    glideDown(iy, least); const a = ahead(S.yaw, S.pitch), vy = a[1] * v; let need = 0;
    for (let k = 1; k <= 8; k++) { const q = 0.3 * k, g = S.yaw - S.turn * q * 0.5, r = v * q * Math.cos(S.pitch), top = fly.tops(S.x - Math.sin(g) * r, S.z - Math.cos(g) * r) + 1.4; need = Math.max(need, (top + clamp((top - here) * 0.3, 0, 4) - Math.max(S.y + vy * q, Math.min(here, S.y))) / Math.max(q - 0.25, 0.2)); }   // (it sees hills and cliffs coming, two seconds ahead, and rises in time)
    apart(dt); S.lift = ease(S.lift, Math.min(need, 45), 8, dt); S.x += a[0] * v * dt; S.z += a[2] * v * dt; S.y = Math.max(S.y + (vy + S.lift) * dt, fly.floor(S.x, S.z) + 0.7); if (cave()) S.y = Math.min(S.y, Math.max(fly.roof(S.x, S.z) - 2.6, fly.floor(S.x, S.z) + 0.7)); S.far += v * dt; S.air = Math.min(1, S.air + dt * 0.5);
    // wings: beat when climbing, hurrying or hovering; otherwise soar, with a few beats now and then; half close them in a steep dive
    const dive = sst(0.35, 0.8, -S.pitch), lazy = 0.5 + 0.5 * Math.sin(S.t * 0.62), work = clamp(0.95 * fast + 1.9 * Math.max(0, Math.sin(S.pitch)) + S.slow + (S.pitch > -0.12 ? 0.62 * sst(0.62, 0.9, lazy) : 0) + Math.max(0, 11 - v) * 0.10, 0, 1.15);
    S.glide = ease(S.glide, 1 - sst(0.22, 0.62, work), 2.6, dt); S.fold = ease(S.fold, 0.20 * dive * (1 - fast), 3, dt); S.flap = (S.flap + dt * (0.62 + 0.62 * work) * (S.glide > 0.97 ? 0.25 : 1)) % 1;
  }
  /* a barrel roll, just for fun: Flap twice quickly. (Which way: where the stick points) */
  function whirl(dt) { S.whirlT += dt; if (I.flap && !S.tapped) { if (S.whirlT < 0.34 && !S.whirl) S.whirl = I.x < 0 ? -0.001 : 0.001; S.whirlT = 0; } S.tapped = I.flap; if (S.whirl) { const d = Math.sign(S.whirl); S.whirl += d * dt / 0.85; if (Math.abs(S.whirl) >= 1) S.whirl = 0; } }
  /* into the sea: pushing down close above deep water. The dragon folds its wings a little and plunges; a second later it swims */
  function diving(dt, iy) {
    if (!fly.dive || fly.wet || cave() || S.hang) { S.dip = 0; return false; } const f = ahead(S.yaw, 0), deep = Math.min(bed(S.x, S.z), bed(S.x + f[0] * 12, S.z + f[2] * 12)) < SEA - 6.5; S.dip = deep && iy < -0.4 && S.y < SEA + 5 ? S.dip + dt : 0; if (S.dip < 0.22) return false;
    S.mode = 'plunge'; S.clock = 0; S.dip = 0; S.from = { y: S.y, pitch: S.pitch, speed: S.speed, wet: false }; return true;
  }
  function plunge(dt) {
    S.clock += dt; const u = clamp(S.clock / 1.05, 0, 1), F = S.from, e = u * u * (3 - 2 * u), to = Math.max(SEA - 4.6, bed(S.x, S.z) + 2); S.speed = ease(S.speed, 12, 3, dt); S.pitch = ease(S.pitch, u < 0.7 ? -0.75 : -0.15, 6, dt); S.turn = ease(S.turn, 0, 4, dt); S.roll = ease(S.roll, 0, 4, dt); S.fold = 0.55 * Math.sin(Math.PI * u); S.glide = 1; S.brake = 0; S.lift = 0; S.hide = Math.max(0, S.hide - dt);
    const a = ahead(S.yaw, 0); S.x += a[0] * S.speed * dt; S.z += a[2] * S.speed * dt; S.y = F.y + (to - F.y) * e; if (!F.wet && S.y < SEA) { F.wet = fly.wet = true; fly.splash(S.x, S.z, 1); C.shake = Math.max(C.shake, 0.4); } if (u >= 1) { S.mode = 'fly'; S.fold = 0.2; fly.wet = true; }
  }
  /* out of the sea again, like a dolphin */
  fly.leap = function () { S.mode = 'leap'; S.clock = 0; S.from = { y: S.y, wet: true }; };
  function leap(dt) {
    S.clock += dt; const u = clamp(S.clock / 1.0, 0, 1), F = S.from; S.speed = ease(S.speed, 15, 3, dt); S.pitch = ease(S.pitch, u < 0.65 ? 0.8 : 0.2, 6, dt); S.turn = ease(S.turn, 0, 4, dt); S.roll = ease(S.roll, 0, 4, dt); S.glide = ease(S.glide, u < 0.4 ? 1 : 0, 6, dt); S.fold = 0.35 * (1 - u); S.flap = (S.flap + dt * 1.6) % 1; const a = ahead(S.yaw, 0); S.x += a[0] * S.speed * dt; S.z += a[2] * S.speed * dt;
    S.y = F.y + (Math.max(SEA + 8.5, fly.tops(S.x, S.z) + 3) - F.y) * (1 - (1 - u) * (1 - u)); S.y = Math.max(S.y, bed(S.x, S.z) + 0.7);   /* (right in front of a beach: over the sand, not through it) */ if (F.wet && S.y > SEA) { F.wet = fly.wet = false; fly.splash(S.x, S.z, 0.8); } if (u >= 1) { S.mode = 'fly'; fly.wet = false; S.lift = 0; }
  }
  /* swimming: slower than flying and softer, up and down as steeply as you like. A SeaWing breathes water; everybody else holds its breath (S.air 1..0) and pops up by itself when it runs out. Nobody ever drowns */
  fly.airTime = 26; function swim(dt) {
    let ix = clamp(I.x, -1, 1), iy = clamp(I.y, -1, 1); ix = Math.sign(ix) * Math.pow(Math.abs(ix), 1.35); iy = Math.sign(iy) * Math.pow(Math.abs(iy), 1.25); holding(dt); if (fly.goal && upT > 2.5) iy = clamp((fly.goal[1] + 2 - S.y) / 12, -0.8, 0.8); const room = fly.room || WORLD, mx = S.x - room[0], mz = S.z - room[1], out = Math.hypot(mx, mz) - room[2]; S.windy = 0; if (out > 0) { S.windy = clamp(out / 40, 0, 1); ix = ix * (1 - S.windy) - clamp(turnTo(S.yaw, Math.atan2(mx, mz)) * 1.4, -1, 1) * S.windy; }
    const an = fly.anchor; if (an) { const dx = S.x - an.at[0], dz = S.z - an.at[2], d = Math.hypot(dx, dz), push = pushing(); leaving = Math.max(0, leaving - dt); if (S.park > 0.02 && push && S.parked > 0.5) leaving = 1.6; if (!leaving && (S.park > 0.02 ? !push || S.parked <= 0.5 : d < an.r + 7 && Math.abs(S.y - an.at[1]) < 14 && !flaps())) { park(dt, an, dx, dz, d); breathWater(dt); return; } } S.park = Math.max(0, S.park - dt * 2); S.parked = 0;
    S.hide = clamp(S.hide + (rain() && I.slow && !S.breath ? dt : -dt) * 1.9, 0, 1); S.slow = ease(S.slow, I.slow ? 1 : 0, 2.6, dt); const fast = I.flap ? 1 : 0, empty = S.air <= 0; if (empty) iy = Math.max(iy, 0.9);
    S.turn = ease(S.turn, ix * (1.05 + 0.4 * S.slow), 2.8, dt); S.yaw -= S.turn * dt; S.roll = ease(S.roll, -S.turn * 0.6, 3, dt); S.pitch = ease(S.pitch, iy * 0.95, iy ? 2.1 : 1.2, dt); S.brake = ease(S.brake, S.hang || (S.aim && S.near && S.breath > 0) ? 1 : 0, 3, dt); S.admire = Math.max(0, S.admire - dt);
    const go = (9 + 7.5 * fast - 5.5 * S.slow) * (1 - 0.9 * S.brake); S.speed += (go - S.speed) * 1.3 * dt; const v = S.speed, f = ahead(S.yaw, 0), here = Math.max(fly.tops(S.x, S.z), fly.tops(S.x + f[0] * v * 0.35, S.z + f[2] * v * 0.35)) + 2.0, least = -Math.asin(clamp((S.y - here) * 1.3 / Math.max(v, 1), 0, 1)); if (S.pitch < least) S.pitch = ease(S.pitch, least, 9, dt);
    const a = ahead(S.yaw, S.pitch); let need = 0; for (let k = 1; k <= 5; k++) { const q = 0.35 * k, r = v * q * Math.cos(S.pitch), g = S.yaw - S.turn * q * 0.5, top = fly.tops(S.x - Math.sin(g) * r, S.z - Math.cos(g) * r) + 2.0; need = Math.max(need, (top - Math.max(S.y + a[1] * v * q, Math.min(here, S.y))) / Math.max(q - 0.25, 0.2)); } apart(dt); S.lift = ease(S.lift, Math.min(need, 22), 6, dt);
    S.x += a[0] * v * dt; S.z += a[2] * v * dt; S.y = Math.max(S.y + (a[1] * v + S.lift) * dt, fly.floor(S.x, S.z) + 1.1); if (S.y > SEA - 1.5) { if ((iy > 0.3 && S.pitch > 0.15) || empty || fly.floor(S.x, S.z) > SEA - 4.2) { S.speed = Math.max(S.speed, 11); fly.leap(); return; } S.y = SEA - 1.5; S.pitch = Math.min(S.pitch, 0); }
    S.glide = ease(S.glide, fast || Math.abs(iy) > 0.4 ? 0.25 : 0.75, 2, dt); S.fold = ease(S.fold, 0.22, 2, dt); S.legs = 1; S.flap = (S.flap + dt * (0.30 + 0.42 * fast + 0.16 * Math.abs(iy))) % 1; S.far += v * dt; breathWater(dt);
  }
  function breathWater(dt) { S.air = S.tribe === 'sea' ? 1 : Math.max(0, S.air - dt / fly.airTime); }
  /* another player's dragon close by: both are pushed apart a little, each on its own iPad, so that they never fly through each other */
  fly.other = null; fly.first = true; function apart(dt) { const o = fly.other; if (!o || !o.seen) return; let dx = S.x - o.x, dz = S.z - o.z; const dy = S.y - o.y, d = Math.hypot(dx, dz), D = Math.hypot(d, dy * 1.6); if (D > 11) return; if (d < 0.5) { dx = fly.first ? 1 : -1; dz = 0; } const q = Math.max(Math.hypot(dx, dz), 0.5), k = (11 - D) * 1.5 * dt; S.x += dx / q * k; S.z += dz / q * k; S.y += (fly.first ? 1 : -1) * 0.35 * k; }
  /* hovering in front of a place, facing it */
  function park(dt, an, dx, dz, d) {
    apart(dt); dx = S.x - an.at[0]; dz = S.z - an.at[2]; d = Math.hypot(dx, dz);
    S.parked += dt; S.park = Math.min(1, S.park + dt * 1.4); const q = Math.max(d, 0.01), gx = an.at[0] + dx / q * an.r, gz = an.at[2] + dz / q * an.r, gy = an.at[1] + an.up + 0.35 * Math.sin(S.t * 1.3), k = 1 - Math.exp(-(0.6 + 1.5 * S.park) * dt), a = ahead(S.yaw, 0), left = S.speed * (1 - S.park);
    S.x += (gx - S.x) * k + a[0] * left * dt; S.z += (gz - S.z) * k + a[2] * left * dt; S.y += (gy - S.y) * k; S.speed = ease(S.speed, 0, 2.2, dt); S.yaw += turnTo(S.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-2.6 * dt)); S.turn = ease(S.turn, 0, 4, dt); S.roll = ease(S.roll, 0.05 * Math.sin(S.t * 0.9), 4, dt); S.pitch = ease(S.pitch, 0, 3, dt); S.lift = ease(S.lift, 0, 4, dt); S.windy = 0; S.held = I.flap;
    S.hide = clamp(S.hide + (rain() && I.slow && !S.breath ? dt : -dt) * 1.9, 0, 1); S.slow = ease(S.slow, 0.75, 2.6, dt); S.glide = ease(S.glide, 0, 3, dt); S.fold = ease(S.fold, 0, 3, dt); S.flap = (S.flap + dt * 1.02) % 1; S.y = Math.max(S.y, fly.floor(S.x, S.z) + 0.7);
  }
  /* blown head over heels, away from a place: a funny tumble backwards, and after not quite two seconds you fly again */
  let blowX = 0, blowZ = 0;
  fly.tumble = function (from) { const dx = S.x - from[0], dz = S.z - from[2], d = Math.hypot(dx, dz) || 1; blowX = dx / d; blowZ = dz / d; S.mode = 'tumble'; S.clock = 0; S.spin = S.turn > 0 ? -1 : 1; S.from = { roll: S.roll, pitch: S.pitch }; S.park = S.parked = 0; leaving = 2.5; S.breath = 0; };
  function tumble(dt) {
    S.clock += dt; const t = S.clock, k = 1 - sst(0.35, 1.75, t), v = 25 * k; S.x += blowX * v * dt; S.z += blowZ * v * dt; S.y = Math.max(S.y + (7 * k - 2) * dt, fly.tops(S.x, S.z) + 2.2); S.roll = S.from.roll * (1 - sst(0, 0.4, t)) + S.spin * Math.PI * 2 * sst(0, 1.5, t); S.pitch = S.from.pitch * (1 - sst(0, 0.4, t)) + 0.5 * Math.sin(t * 7) * k; S.hide = Math.max(0, S.hide - dt * 3); S.speed = 8; S.turn = 0; S.slow = 0; S.glide = 0; S.fold = 0.35 * k; S.flap = (S.flap + dt * 2.3) % 1; S.lift = 0;
    if (t >= 1.8) { S.mode = 'fly'; S.roll = 0; S.pitch = 0; }
  }
  /* the dragon looks after itself for a moment: it hovers and turns to look at something. look: { at: [x, y, z], fov: how narrow the picture gets, near: keep at least this far away } */
  fly.watch = function (look) { S.mode = 'watch'; S.clock = 0; S.view = look; S.breath = 0; }; fly.unwatch = function () { if (S.mode === 'watch') { S.mode = 'fly'; S.speed = 6; S.view = null; } };
  function watch(dt) {
    S.clock += dt; const l = S.view, dx = S.x - l.at[0], dz = S.z - l.at[2], d = Math.hypot(dx, dz) || 1, a = ahead(S.yaw, 0); S.speed = ease(S.speed, 0, 1.6, dt); if (d < l.near) { const v = Math.min(12, (l.near - d) * 1.2 + 1), q = l.push || [dx / d, dz / d]; S.x += q[0] * v * dt; S.z += q[1] * v * dt; } S.x += a[0] * S.speed * dt; S.z += a[2] * S.speed * dt;
    S.y = Math.max(S.y + 0.35 * Math.cos(S.t * 1.3) * dt, fly.tops(S.x, S.z) + 2); const was = S.yaw; S.yaw += turnTo(S.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-1.7 * dt)); S.turn = ease(S.turn, -clamp((S.yaw - was) / Math.max(dt, 0.001), -1, 1), 4, dt); S.roll = ease(S.roll, -S.turn * 0.4, 3, dt); S.pitch = ease(S.pitch, 0, 3, dt); S.slow = ease(S.slow, 0.8, 2, dt); S.hide = Math.max(0, S.hide - dt); S.glide = ease(S.glide, 0, 3, dt); S.fold = 0; S.lift = ease(S.lift, 0, 3, dt); S.flap = (S.flap + dt * 1.0) % 1;
  }
  /* coming home: down onto the grass where you started, turning to face the picture */
  fly.home = HOME; fly.middle = MIDDLE; fly.land = function () { const a = ahead(S.yaw, S.pitch), y = fly.floor(HOME[0], HOME[1]), T = clamp(Math.hypot(S.x - HOME[0], S.z - HOME[1]) / 11, 2.6, 4.2); S.mode = 'land'; S.clock = 0; S.from = { x: S.x, y: S.y, z: S.z, vx: a[0] * S.speed * T, vy: a[1] * S.speed * T, vz: a[2] * S.speed * T, yaw: S.yaw, pitch: S.pitch, roll: S.roll, T, y1: y, yaw1: Math.PI - 0.62, cam: null }; S.breath = 0; };
  function land(dt) {
    S.clock += dt; const F = S.from, u = clamp(S.clock / F.T, 0, 1), e = u * u * (3 - 2 * u), h1 = u * (1 - u) * (1 - u), h2 = u * u * (u - 1); S.x = F.x + (HOME[0] - F.x) * e + F.vx * h1; S.z = F.z + (HOME[1] - F.z) * e + F.vz * h1; S.y = F.y + (F.y1 - F.y) * e + F.vy * h1 + 9 * h2 * -1; const fl = fly.floor(S.x, S.z) + 0.02; S.y = Math.max(S.y, fl + Math.max(0, fly.tops(S.x, S.z) + 1.5 - fl) * (1 - sst(0.4, 0.72, u)));
    S.yaw = F.yaw + turnTo(F.yaw, F.yaw1) * sst(0.15, 0.92, u); S.roll = F.roll * (1 - sst(0, 0.4, u)); const f = SPK.land.H(HOME[0], HOME[1]), a = ahead(F.yaw1, 0), b = SPK.land.H(HOME[0] - a[0] * 2.2, HOME[1] - a[2] * 2.2); S.pitch = F.pitch * (1 - sst(0, 0.4, u)) + 0.42 * sst(0.35, 0.75, u) * (1 - sst(0.8, 1, u)) + Math.atan2(f - b, 2.2) * 0.8 * sst(0.8, 1, u); S.turn = 0; S.slow = ease(S.slow, 0, 2, dt); S.lift = ease(S.lift, 0, 4, dt); S.hide = Math.max(0, S.hide - dt); S.legs = 1 - sst(0.62, 0.93, u); S.glide = 0; S.fold = sst(0.93, 1, u) * 0.4; S.flap = (S.flap + dt * (1.1 + 0.5 * u)) % 1; S.speed = 0;
    if (S.clock >= F.T) S.fold = 0.4 + 0.6 * sst(F.T, F.T + 0.7, S.clock); if (S.clock >= F.T + 0.7) { S.mode = 'stand'; S.clock = 9.5; S.fold = 1; S.legs = 0; }
  }
  /* the measured flights: always the same way, so two iPads (and two settings) can be compared */
  const P = [[-1, 43, 34.0, 80], [0, 34.5, 32.4, 69], [1, 26.5, 31.3, 57.5], [2, 19.5, 31.0, 45.5], [3, 13, 31.9, 33], [4, 7, 34.4, 20.5], [5, 1.5, 38.2, 7.5], [6, -4.5, 42.6, -5.5], [7, -11, 46.8, -18.5], [8, -17, 50.2, -32], [9, -21.5, 52.7, -46], [10, -24, 55.0, -60]];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const on = t => { let i = 0; while (i < P.length - 2 && P[i + 1][0] <= t) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], u = clamp((t - b[0]) / (c[0] - b[0]), 0, 1); return [1, 2, 3].map(k => cr(a[k], b[k], c[k], d[k], u)); };
  fly.follow = function (t) {   // the short flight: beach, forest, mountains ahead
    const p = on(t), q = on(t + 0.12), d = v3.norm(v3.sub(q, p)), yaw = Math.atan2(-d[0], -d[2]); Object.assign(S, { mode: 'follow', x: p[0], y: p[1], z: p[2], yaw, pitch: Math.asin(d[1]) * 0.75, roll: 0.1 * Math.sin(t * 0.9), turn: 0.1 * Math.sin(t * 0.7), speed: 14, slow: 0, lift: 0, flap: (t * 0.95) % 1, glide: 0.15, fold: 0, legs: 1 });
  };
  fly.circle = function (t) {   // the long flight: round and round over the forest, for as long as it takes to get warm. 21 seconds a round, so its last quarter is over the same ground as its first
    const a = t * Math.PI * 2 / 21, R = 50, x = -6 + Math.cos(a) * R, z = -55 + Math.sin(a) * R, y = 70 + 3 * Math.sin(a * 2); Object.assign(S, { mode: 'follow', x, y, z, yaw: Math.atan2(Math.sin(a), -Math.cos(a)), pitch: 0.06 * Math.cos(a * 2), roll: -0.24, turn: 0.32, speed: 15, slow: 0, lift: 0, flap: (t * 0.9) % 1, glide: 0.5 + 0.5 * Math.sin(t * 0.4), fold: 0, legs: 1 });
  };

  /* breathing: the head turns to what it aims at, the mouth opens. S.breath: 0..1 how far the breath has got going */
  function breathe(dt) {
    const on = I.power && (S.mode === 'fly') && fly.gift !== 'none' && !(I.slow && S.cover); S.breath = on ? Math.min(1, S.breath + dt * 6) : 0; S.jaw = ease(S.jaw, on ? 1 : 0, on ? 14 : 7, dt); let ay = 0, ap = on ? 0.16 : 0;
    if (S.aim && (on || S.near)) { const dx = S.aim[0] - S.x, dy = S.aim[1] - S.y - 1.6, dz = S.aim[2] - S.z; ay = clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.35, 1.35); ap = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - S.pitch, -0.9, 0.9); } else if (on) { const a = ahead(S.yaw, 0), h = S.y - fly.floor(S.x + a[0] * 15, S.z + a[2] * 15); ap = 0.16 - 0.60 * sst(16, 9, h); }   // (low over the sea or the grass it breathes downwards, so that something happens there)
    const k = on ? 9 : 3.5; S.aimYaw = ease(S.aimYaw, ay, k, dt); S.aimPitch = ease(S.aimPitch, ap, k, dt);
  }
  fly.step = function (dt) { S.t += dt; if (S.whirl && (fly.wet || S.mode !== 'fly')) { S.whirl += Math.sign(S.whirl) * dt / 0.85; if (Math.abs(S.whirl) >= 1) S.whirl = 0; }   /* (a roll is always finished, also in the water, on a slide and in a film) */ C.shake = Math.max(0, C.shake - dt * 0.8); if (S.mode === 'rise') rise(dt); else if (S.mode === 'fly') { if (fly.wet) swim(dt); else steer(dt); } else if (S.mode === 'plunge') plunge(dt); else if (S.mode === 'leap') leap(dt); else if (S.mode === 'film') S.flap = (S.flap + dt * (S.beat === undefined ? 0.9 : S.beat)) % 1; else if (S.mode === 'tumble') tumble(dt); else if (S.mode === 'watch') watch(dt); else if (S.mode === 'land') land(dt); breathe(dt); if (S.mode === 'stand') { S.clock += dt; const c = S.clock % 11; S.fold = 1 - 0.85 * sst(4.0, 5.0, c) * (1 - sst(7.6, 8.9, c)); } };
  /* what the dragon looks like right now */
  const D = fly.pose = {};
  fly.shape = function () {
    const st = S.mode === 'stand'; D.x = S.x; D.y = S.y + (st ? 0.02 : 0); D.z = S.z; D.yaw = S.yaw; D.pitch = S.pitch + 0.36 * S.slow + 0.6 * Math.atan2(S.lift, Math.max(S.speed, 8)) + 0.22 * S.aimPitch + 0.30 * S.brake; D.roll = S.roll + (S.whirl ? Math.PI * 2 * Math.sign(S.whirl) * sst(0, 1, Math.abs(S.whirl)) : 0); D.flap = S.flap; D.glide = S.glide * (1 - S.slow); D.fold = S.fold; D.legs = S.legs; D.t = S.t; D.turn = clamp(S.turn * 0.75, -1, 1) * (S.mode === 'fly' || S.mode === 'rise' || S.mode === 'follow' ? 1 : 0);
    D.lookYaw = st ? -0.25 + 0.42 * Math.sin(S.t * 0.55) : (S.mode === 'rise' ? S.from.look * (1 - sst(0, 0.5, S.clock)) : 0) - clamp(S.turn * 0.35, -0.4, 0.4) + S.aimYaw; D.lookPitch = st ? 0.05 * Math.sin(S.t * 0.8) : -0.35 * S.pitch * 0.5 - 0.2 * S.slow + 0.72 * S.aimPitch; D.jaw = S.jaw * (0.86 + 0.14 * Math.sin(S.t * 31)); return D;
  };
  /* the camera: behind and a little above, easing round after you; a finger on the right side looks around */
  /* on its way from one view to another the camera goes round your dragon, never through it. k: how far it has got, 0..1 */
  fly.clear = (p, k, r) => { const n = (r || 14) * Math.sin(Math.PI * clamp(k, 0, 1)), x = p[0] - S.x, y = p[1] - S.y - 1.9, z = p[2] - S.z, q = Math.hypot(x, y, z) || 1; if (q < n) { p[0] += x / q * (n - q); p[1] += (Math.abs(y) / q + 0.6) * (n - q); p[2] += z / q * (n - q); } };
  fly.wide = 0; fly.low = 0; fly.gift = 'fire';
  fly.look = function (dt, aspect) {
    const tall = clamp(1.25 / aspect, 0.8, 1.7), slim = clamp(1.05 / aspect, 1, 1.5);   // (on an iPad held upright the views from the side step back, so that nobody is cut off)
    /* on the ground you see the dragon from the front. (wide: 0..1, further back, when there are friends beside it) */
    const front = () => { const F = fly.front, M = F || MIDDLE, a = 0.30 * Math.sin(S.t * 0.13) + (F ? 0 : O.yaw); if (F) S.yaw = Math.PI - 0.62 - O.yaw; /* (before the village a finger turns the dragon, not the camera: that would fly through the houses) */ const R = 12.8 * Math.max(1, Math.pow(tall, 0.75)) * (1 + 0.42 * fly.wide), g = fly.floor(M[0], M[1]), k = [M[0] - 0.8, g + 2.35, M[1]], pos = [k[0] + Math.sin(a) * R, g + 2.7 + O.pitch * 6 + 0.8 * fly.wide, k[2] + Math.cos(a) * R]; pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 0.8); return { pos, at: [k[0], k[1] + (aspect > 1 ? -1.15 : -1.9) - fly.low, k[2]], fov: 41 * Math.min(1.5, Math.pow(tall, 0.5)) }; };
    if (S.mode === 'stand') { const v = front(); C.pos = v.pos; C.at = v.at; C.fov = v.fov; C.roll = 0; C.snap = true; C.k = 0; return C; }
    const base = 2 * Math.atan(Math.tan(25 * Math.PI / 180) * Math.max(1.06, 1 / aspect)) * 180 / Math.PI;
    if (!O.held) { O.idle += dt; if (O.idle > 0.9) { O.yaw = ease(turnTo(0, O.yaw), 0, 2.2, dt); O.pitch = ease(O.pitch, 0, 2.2, dt); } }
    const hard = C.snap && S.mode !== 'rise'; if (hard) C.p = C.q = C.k = C.side = 0;   /* (what it was doing before a film is forgotten) */ C.yaw = hard ? S.yaw : C.yaw + turnTo(C.yaw, S.yaw) * (1 - Math.exp(-3.3 * dt)); const tip = S.pitch < 0 ? S.pitch : Math.min(S.pitch, 0.6) * 0.62; C.pitch = hard ? tip : ease(C.pitch, tip, 2.8 + 6 * sst(0, 0.35, -S.pitch), dt);   // (in a dive the camera tips down with the dragon, so you see its back and where it is going)
    const back = 15.2 + 0.10 * (S.speed - 14) - 2.2 * S.slow, f = ahead(C.yaw + O.yaw, clamp(C.pitch + O.pitch - 0.06, -1.2, 1.0)), m = [S.x, S.y + 1.9, S.z]; let pos = [m[0] - f[0] * back, m[1] - f[1] * back + 2.5, m[2] - f[2] * back], at = [m[0] + f[0] * 9, m[1] + f[1] * 9 + 1.3, m[2] + f[2] * 9]; pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3);
    if (S.mode === 'rise') { const k = sst(0.3, 2.6, S.clock); if (C.snap) { C.a = { pos: C.pos.slice(), at: C.at.slice(), fov: C.fov }; C.snap = false; C.yaw = 0.12; C.pitch = 0; } const chase = v3.mix(C.a.at, m, sst(0, 0.7, S.clock)); { const p = C.a.pos, a0 = Math.atan2(p[0] - m[0], p[2] - m[2]), r0 = Math.hypot(p[0] - m[0], p[2] - m[2]), r1 = Math.hypot(pos[0] - m[0], pos[2] - m[2]); let d = turnTo(a0, Math.atan2(pos[0] - m[0], pos[2] - m[2])); if (!C.a.s) C.a.s = d < 0 ? -1 : 1; if (d * C.a.s < -0.8) d += C.a.s * Math.PI * 2; const g = a0 + d * k, r = r0 + (r1 - r0) * k; C.pos = [m[0] + Math.sin(g) * r, p[1] + (pos[1] - p[1]) * k, m[2] + Math.cos(g) * r]; } C.pos[1] = Math.max(C.pos[1], fly.floor(C.pos[0], C.pos[2]) + 1.1); C.at = v3.mix(chase, at, k); C.fov = C.a.fov + (base - C.a.fov) * k; C.roll = 0; return C; }
    C.side = ease(C.side, S.breath > 0 || S.admire > 0 || S.hang ? 1 : 0, S.breath > 0 ? 2.6 : 1.1, dt); if (C.side > 0.002) { const g = C.yaw + O.yaw; pos[0] += Math.cos(g) * 5.4 * C.side; pos[2] -= Math.sin(g) * 5.4 * C.side; pos[1] = Math.max(pos[1] + 1.6 * C.side, fly.floor(pos[0], pos[2]) + 1.3); }   // (while it breathes you look a little past its shoulder, so that the breath is not hidden behind its back)
    { const g = fly.goal, d = g ? Math.hypot(g[0] - S.x, g[2] - S.z) : 0; C.over = hard ? 0 : ease(C.over || 0, S.mode === 'fly' && d > 12 && d < 140 && Math.abs(turnTo(S.yaw, Math.atan2(S.x - g[0], S.z - g[2]))) < 0.35 ? 1 : 0, 1.1, dt); pos[1] += 3.2 * C.over; at[1] += 0.9 * C.over; }   // (a goal straight ahead does not hide behind your own head: the camera looks over it)
    if (fly.anchor) C.an = fly.anchor.at; C.p = ease(C.p || 0, S.mode === 'fly' && S.park > 0.02 && fly.anchor ? 1 : 0, 1.7, dt); if (C.p > 0.002) { const g = C.yaw + O.yaw, c = Math.cos(g), s = Math.sin(g), e = sst(0, 1, C.p); pos = v3.mix(pos, [S.x + c * 9 / slim + s * 10.5 * slim, S.y + 6.2 * slim - O.pitch * 9, S.z - s * 9 / slim + c * 10.5 * slim], e); at = v3.mix(at, v3.mix([S.x, S.y + 1.2, S.z], C.an, 0.66 - 0.30 * (slim - 1)), e); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3); }   // (hovering at the net: seen from beside your dragon, with the net in the middle)
    /* flying round the guards by itself: seen from outside the ring, with the guards behind and the whole breath in the picture */
    if (fly.stage) C.st = fly.stage.at; C.q = ease(C.q || 0, S.mode === 'fly' && fly.stage && S.round > 0.3 ? 1 : 0, 0.9, dt); if (C.q > 0.002) { const dx = S.x - C.st[0], dz = S.z - C.st[2], d = Math.hypot(dx, dz) || 1, a = ahead(C.yaw + O.yaw, 0), e = sst(0, 1, C.q); pos = v3.mix(pos, [S.x + dx / d * 18 - a[0] * 5, S.y + 5.6 - O.pitch * 9, S.z + dz / d * 18 - a[2] * 5], e); at = v3.mix(at, v3.mix([S.x + a[0] * 8 / (slim * slim), S.y + 0.6, S.z + a[2] * 8 / (slim * slim)], C.st, 0.26), e); fly.clear(pos, e); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3); }
    C.snap = false; let fov = base + clamp((S.speed - 15) * 0.55, -2, 10); C.k = ease(C.k || 0, S.mode === 'watch' ? 1 : 0, S.mode === 'watch' ? 2.1 : 1.5, dt); if (S.mode === 'watch') { C.look = S.view.at; C.far = S.view.fov; }
    if (C.k > 0.002) {   // (looking at something together: from beside your dragon when it is near, past its head when it is far away)
      const e = sst(0, 1, C.k), L = C.look, D = Math.hypot(L[0] - S.x, L[1] - S.y, L[2] - S.z), g = Math.atan2(S.x - L[0], S.z - L[2]) + O.yaw, c = Math.cos(g), s = Math.sin(g); if (D < 70) { pos = v3.mix(pos, [S.x + c * 10 / slim + s * 11 * slim, S.y + 6.5 * slim, S.z - s * 10 / slim + c * 11 * slim], e); at = v3.mix(at, v3.mix([S.x, S.y + 1.4, S.z], L, 0.56 - 0.2 * (slim - 1)), e); fly.clear(pos, e, 12); } else { const P = [S.x - s * 5.5, S.y + 4.2, S.z - c * 5.5]; pos = v3.mix(pos, P, e); at = v3.mix(at, v3.add(P, v3.mul(v3.norm(v3.sub(L, P)), 20)), e); fov += (C.far * Math.max(1, 1.15 / aspect) - fov) * e; } pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3);
    }
    C.fov = hard ? base : S.mode === 'watch' || C.k > 0.05 ? fov : ease(C.fov, fov, 2.5, dt); C.roll = ease(C.roll, -S.turn * 0.09, 3, dt);
    if (S.mode === 'land') { const k = sst(0.22, 0.95, S.clock / S.from.T), v = front(); pos = v3.mix(pos, v.pos, k); pos[1] += 7 * Math.sin(k * Math.PI); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.1); at = v3.mix(v3.mix(at, v.at, k), [S.x, S.y + 1.9, S.z], 0.85 * Math.sin(k * Math.PI)); C.fov = C.fov + (v.fov - C.fov) * k; C.roll *= 1 - k; }
    if (C.shake > 0.001) { const t = S.t * 37, k = 0.55 * Math.min(1, C.shake) * Math.min(1, C.shake); pos[0] += Math.sin(t) * k; pos[1] += Math.sin(t * 1.31 + 1) * k; pos[2] += Math.sin(t * 0.83 + 2) * k; }
    if (cave()) { const q = SPK.cave.wall(pos[0], pos[2]); if (q) { pos[0] += q[0]; pos[2] += q[1]; } pos[1] = Math.min(pos[1], fly.roof(pos[0], pos[2]) - 1.5); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.2); } else if (fly.wet) pos[1] = Math.max(Math.min(pos[1], SEA - 0.8), bed(pos[0], pos[2]) + 1.0);
    C.pos = pos; C.at = at; return C;
  };
})();
