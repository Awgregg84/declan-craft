/* ===== How the dragon flies, and how the camera follows it. The dragon always keeps itself in the air and never crashes: the
   thumb stick steers (left and right to turn, up to climb, down to dive), "Flap" goes faster, "Slow" hovers ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, fly = SPK.fly = {}, SEA = 28.9, MIDDLE = [30, -10], PAIR = [[34.8, -9.8], [24.8, -11.2]], HOME = MIDDLE.slice(), MID = [0, -110], ROOM = 520, TOP = 185;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const ahead = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const S = fly.s = { mode: 'stand', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, t: 0, clock: 0, far: 0, windy: 0, lift: 0, push: 0, tribe: 'sky', breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false };
  const I = fly.input = { x: 0, y: 0, flap: false, slow: false, power: false }, O = fly.orbit = { yaw: 0, pitch: 0, held: false, idle: 0 };
  const C = fly.cam = { pos: [0, 40, 0], at: [0, 40, -1], fov: 56, roll: 0, yaw: 0, pitch: 0, snap: true, side: 0, shake: 0 };
  fly.sea = SEA; fly.floor = (x, z) => Math.max(SPK.land.H(x, z) + 1, SEA);
  /* over woods the tree tops count as the ground; and tall things that stand about (the great lamps) are little hills that lift you over them. [x, z, how wide, top] */
  const W = [0, 0, 0], solid = fly.solid = []; fly.tops = (x, z) => {
    const h = (SPK.land.bay || SPK.land).spot(x, z, W); let wood = sst(-0.32, -0.10, W[2]) * sst(30, 34, h) * sst(80, 72, h); if (wood > 0 && SPK.land.bay) wood *= 1 - SPK.land.bay.open(x, z); let t = Math.max(h + 1 + 12 * wood, SEA);
    for (let i = 0; i < solid.length; i++) { const o = solid[i], dx = x - o[0], dz = z - o[1], d2 = dx * dx + dz * dz; if (d2 < o[2] * o[2]) t = Math.max(t, t + (o[3] - t) * sst(1, 0.45, Math.sqrt(d2) / o[2])); } return t;
  };
  /* a RainWing hides instead of slowing down, and stays quicker while it does */
  const rain = () => S.tribe === 'rain';

  /* with two players each has its own place on the grass, side by side, and the camera on the ground looks at the middle. who: 0 alone, 1 the one who opened the room, 2 the other */
  fly.place = function (who) { const p = who ? PAIR[who - 1] : MIDDLE; HOME[0] = p[0]; HOME[1] = p[1]; };
  fly.stand = function () {
    const y = fly.floor(HOME[0], HOME[1]); Object.assign(S, { mode: 'stand', x: HOME[0], z: HOME[1], y, yaw: Math.PI - 0.62, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, clock: 0, windy: 0, lift: 0, push: 0, breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false }); C.shake = C.side = C.p = C.q = 0; S.round = S.side = S.idle = 0; fly.anchor = fly.stage = null;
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
  function steer(dt) {
    let ix = clamp(I.x, -1, 1), iy = clamp(I.y, -1, 1); ix = Math.sign(ix) * Math.pow(Math.abs(ix), 1.35); iy = Math.sign(iy) * Math.pow(Math.abs(iy), 1.25);
    const an = fly.anchor; leaving = Math.max(0, leaving - dt); if (an) { const dx = S.x - an.at[0], dz = S.z - an.at[2], d = Math.hypot(dx, dz), push = Math.hypot(I.x, I.y) > 0.55 || I.flap; if (S.park > 0.02 && push && S.parked > 0.5) { leaving = 1.6; S.speed = Math.max(S.speed, 9); } if (!leaving && (S.park > 0.02 ? !push || S.parked <= 0.5 : d < an.r + 9 && Math.abs(S.y - an.at[1]) < 16 && !I.flap)) { park(dt, an, dx, dz, d); return; } }
    S.park = Math.max(0, S.park - dt * 2); S.parked = 0;
    const st = fly.stage, idle = Math.hypot(I.x, I.y) < 0.12; let round = 0; if (st) { const dx = S.x - st.at[0], dz = S.z - st.at[2], d = Math.hypot(dx, dz) || 1; S.idle = idle ? (S.idle || 0) + dt : 0; if (d > 16 && d < 84 && S.idle > 0.35) { round = 1; const c = Math.atan2(dx, dz), side = S.side || (S.side = turnTo(S.yaw, c) > 0 ? -1 : 1), want = c + side * (Math.PI / 2 - clamp((d - st.r) / 26, -1, 1) * 1.0); ix = clamp(-turnTo(S.yaw, want) * 1.5, -0.8, 0.8); iy = clamp((st.y + 3 * Math.sin(S.t * 0.7) - S.y) / 16, -0.55, 0.55); } else if (S.idle === 0) S.side = 0; } S.round = ease(S.round || 0, round, 1.5, dt);
    const mx = S.x - MID[0], mz = S.z - MID[1], out = Math.hypot(mx, mz) - ROOM; S.windy = 0;
    if (out > 0) { const back = Math.atan2(mx, mz), d = turnTo(S.yaw, back); S.windy = clamp(out / 40, 0, 1); ix = ix * (1 - S.windy) - clamp(d * 1.4, -1, 1) * S.windy; }   // (at the edge the wind turns you round)
    S.hide = clamp(S.hide + (rain() && I.slow && !S.breath ? dt : -dt) * 1.9, 0, 1); S.slow = ease(S.slow, I.slow ? 1 : 0, 2.6, dt); if (I.flap && !S.held) S.push = 0.8; S.held = I.flap; S.push = Math.max(0, S.push - dt); const fast = (I.flap || S.push > 0) && !I.slow ? 1 : 0;   // (even a quick tap on Flap gives a whole wing beat)
    S.turn = ease(S.turn, ix * (1.12 - 0.012 * clamp(S.speed - 12, 0, 25)) * (1 + 0.5 * S.slow), 3.4, dt); S.yaw -= S.turn * dt; S.roll = ease(S.roll, -S.turn * 0.78 * (1 - 0.55 * S.slow), 4.5, dt);
    S.pitch = ease(S.pitch, iy > 0 ? iy * 0.72 : iy * 0.78, iy ? 2.6 : 1.7, dt);
    S.admire = Math.max(0, S.admire - dt); S.brake = ease(S.brake, !I.flap && ((S.aim && S.near && S.breath > 0) || S.admire > 0 || S.hang) ? 1 : 0, 3, dt);   // (it hangs in the air while it breathes at something, and for a moment afterwards, so that you can see what happens)
    const go = (14.5 + 13 * fast - (rain() ? 6.5 : 10.5) * S.slow) * (1 - 0.9 * S.brake); S.speed = clamp(S.speed + ((S.pitch > 0 ? -4 : -7.5) * Math.sin(S.pitch) + (go - S.speed) * (0.75 + 2.4 * S.brake)) * dt, 3.5 - 2.6 * S.brake, 34);
    const v = S.speed, f = ahead(S.yaw, 0), here = Math.max(fly.tops(S.x, S.z), fly.tops(S.x + f[0] * v * 0.25, S.z + f[2] * v * 0.25)) + 1.4;
    const least = Math.max(-Math.asin(clamp((S.y - here) * 1.7 / v, 0, 1)), Math.min(0.2, S.lift * 0.09 - 0.8)); if (S.pitch < least) S.pitch = ease(S.pitch, least, 12, dt);   // (a cushion of air: the nose comes up as the ground comes near)
    S.pitch = Math.min(S.pitch, 0.72 * clamp((TOP - S.y) / 25, 0, 1));   // (thin air high up)
    const a = ahead(S.yaw, S.pitch), vy = a[1] * v; let need = 0;
    for (let k = 1; k <= 8; k++) { const q = 0.3 * k, g = S.yaw - S.turn * q * 0.5, r = v * q * Math.cos(S.pitch), top = fly.tops(S.x - Math.sin(g) * r, S.z - Math.cos(g) * r) + 1.4; need = Math.max(need, (top + clamp((top - here) * 0.3, 0, 4) - Math.max(S.y + vy * q, Math.min(here, S.y))) / Math.max(q - 0.25, 0.2)); }   // (it sees hills and cliffs coming, two seconds ahead, and rises in time)
    apart(dt); S.lift = ease(S.lift, Math.min(need, 45), 8, dt); S.x += a[0] * v * dt; S.z += a[2] * v * dt; S.y = Math.max(S.y + (vy + S.lift) * dt, fly.floor(S.x, S.z) + 0.7); S.far += v * dt;
    // wings: beat when climbing, hurrying or hovering; otherwise soar, with a few beats now and then; half close them in a steep dive
    const dive = sst(0.35, 0.8, -S.pitch), lazy = 0.5 + 0.5 * Math.sin(S.t * 0.62), work = clamp(0.95 * fast + 1.9 * Math.max(0, Math.sin(S.pitch)) + S.slow + (S.pitch > -0.12 ? 0.62 * sst(0.62, 0.9, lazy) : 0) + Math.max(0, 11 - v) * 0.10, 0, 1.15);
    S.glide = ease(S.glide, 1 - sst(0.22, 0.62, work), 2.6, dt); S.fold = ease(S.fold, 0.20 * dive * (1 - fast), 3, dt); S.flap = (S.flap + dt * (0.62 + 0.62 * work) * (S.glide > 0.97 ? 0.25 : 1)) % 1;
  }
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
  fly.watch = function (look) { S.mode = 'watch'; S.clock = 0; S.look = look; S.breath = 0; }; fly.unwatch = function () { if (S.mode === 'watch') { S.mode = 'fly'; S.speed = 6; S.look = null; } };
  function watch(dt) {
    S.clock += dt; const l = S.look, dx = S.x - l.at[0], dz = S.z - l.at[2], d = Math.hypot(dx, dz) || 1, a = ahead(S.yaw, 0); S.speed = ease(S.speed, 0, 1.6, dt); if (d < l.near) { const v = Math.min(12, (l.near - d) * 1.2 + 1); S.x += dx / d * v * dt; S.z += dz / d * v * dt; } S.x += a[0] * S.speed * dt; S.z += a[2] * S.speed * dt;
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
    const on = I.power && (S.mode === 'fly') && fly.gift !== 'none'; S.breath = on ? Math.min(1, S.breath + dt * 6) : 0; S.jaw = ease(S.jaw, on ? 1 : 0, on ? 14 : 7, dt); let ay = 0, ap = on ? 0.16 : 0;
    if (S.aim && (on || S.near)) { const dx = S.aim[0] - S.x, dy = S.aim[1] - S.y - 1.6, dz = S.aim[2] - S.z; ay = clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.35, 1.35); ap = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - S.pitch, -0.9, 0.9); } else if (on) { const a = ahead(S.yaw, 0), h = S.y - fly.floor(S.x + a[0] * 15, S.z + a[2] * 15); ap = 0.16 - 0.60 * sst(16, 9, h); }   // (low over the sea or the grass it breathes downwards, so that something happens there)
    const k = on ? 9 : 3.5; S.aimYaw = ease(S.aimYaw, ay, k, dt); S.aimPitch = ease(S.aimPitch, ap, k, dt);
  }
  fly.step = function (dt) { S.t += dt; C.shake = Math.max(0, C.shake - dt * 0.8); if (S.mode === 'rise') rise(dt); else if (S.mode === 'fly') steer(dt); else if (S.mode === 'tumble') tumble(dt); else if (S.mode === 'watch') watch(dt); else if (S.mode === 'land') land(dt); breathe(dt); if (S.mode === 'stand') { S.clock += dt; const c = S.clock % 11; S.fold = 1 - 0.85 * sst(4.0, 5.0, c) * (1 - sst(7.6, 8.9, c)); } };
  /* what the dragon looks like right now */
  const D = fly.pose = {};
  fly.shape = function () {
    const st = S.mode === 'stand'; D.x = S.x; D.y = S.y + (st ? 0.02 : 0); D.z = S.z; D.yaw = S.yaw; D.pitch = S.pitch + 0.36 * S.slow + 0.6 * Math.atan2(S.lift, Math.max(S.speed, 8)) + 0.22 * S.aimPitch + 0.30 * S.brake; D.roll = S.roll; D.flap = S.flap; D.glide = S.glide * (1 - S.slow); D.fold = S.fold; D.legs = S.legs; D.t = S.t; D.turn = clamp(S.turn * 0.75, -1, 1) * (S.mode === 'fly' || S.mode === 'rise' || S.mode === 'follow' ? 1 : 0);
    D.lookYaw = st ? -0.25 + 0.42 * Math.sin(S.t * 0.55) : (S.mode === 'rise' ? S.from.look * (1 - sst(0, 0.5, S.clock)) : 0) - clamp(S.turn * 0.35, -0.4, 0.4) + S.aimYaw; D.lookPitch = st ? 0.05 * Math.sin(S.t * 0.8) : -0.35 * S.pitch * 0.5 - 0.2 * S.slow + 0.72 * S.aimPitch; D.jaw = S.jaw * (0.86 + 0.14 * Math.sin(S.t * 31)); return D;
  };
  /* the camera: behind and a little above, easing round after you; a finger on the right side looks around */
  fly.wide = 0; fly.low = 0; fly.gift = 'fire';
  fly.look = function (dt, aspect) {
    const tall = clamp(1.25 / aspect, 0.8, 1.7), slim = clamp(1.05 / aspect, 1, 1.5);   // (on an iPad held upright the views from the side step back, so that nobody is cut off)
    /* on the ground you see the dragon from the front. (wide: 0..1, further back, when there are friends beside it) */
    const front = () => { const a = 0.30 * Math.sin(S.t * 0.13) + O.yaw, R = 12.8 * Math.max(1, Math.pow(tall, 0.75)) * (1 + 0.42 * fly.wide), g = fly.floor(MIDDLE[0], MIDDLE[1]), k = [MIDDLE[0] - 0.8, g + 2.35, MIDDLE[1]], pos = [k[0] + Math.sin(a) * R, g + 2.7 + O.pitch * 6 + 0.8 * fly.wide, k[2] + Math.cos(a) * R]; pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 0.8); return { pos, at: [k[0], k[1] + (aspect > 1 ? -1.15 : -1.9) - fly.low, k[2]], fov: 41 * Math.min(1.5, Math.pow(tall, 0.5)) }; };
    if (S.mode === 'stand') { const v = front(); C.pos = v.pos; C.at = v.at; C.fov = v.fov; C.roll = 0; C.snap = true; C.k = 0; return C; }
    const base = 2 * Math.atan(Math.tan(25 * Math.PI / 180) * Math.max(1.06, 1 / aspect)) * 180 / Math.PI;
    if (!O.held) { O.idle += dt; if (O.idle > 0.9) { O.yaw = ease(turnTo(0, O.yaw), 0, 2.2, dt); O.pitch = ease(O.pitch, 0, 2.2, dt); } }
    const hard = C.snap && S.mode !== 'rise'; C.yaw = hard ? S.yaw : C.yaw + turnTo(C.yaw, S.yaw) * (1 - Math.exp(-3.3 * dt)); const tip = S.pitch < 0 ? S.pitch : Math.min(S.pitch, 0.6) * 0.62; C.pitch = hard ? tip : ease(C.pitch, tip, 2.8 + 6 * sst(0, 0.35, -S.pitch), dt);   // (in a dive the camera tips down with the dragon, so you see its back and where it is going)
    const back = 15.2 + 0.10 * (S.speed - 14) - 2.2 * S.slow, f = ahead(C.yaw + O.yaw, clamp(C.pitch + O.pitch - 0.06, -1.2, 1.0)), m = [S.x, S.y + 1.9, S.z]; let pos = [m[0] - f[0] * back, m[1] - f[1] * back + 2.5, m[2] - f[2] * back], at = [m[0] + f[0] * 9, m[1] + f[1] * 9 + 1.3, m[2] + f[2] * 9]; pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3);
    if (S.mode === 'rise') { const k = sst(0.3, 2.6, S.clock); if (C.snap) { C.a = { pos: C.pos.slice(), at: C.at.slice(), fov: C.fov }; C.snap = false; C.yaw = 0.12; C.pitch = 0; } const chase = v3.mix(C.a.at, m, sst(0, 0.7, S.clock)); C.pos = v3.mix(C.a.pos, pos, k); C.pos[1] = Math.max(C.pos[1], fly.floor(C.pos[0], C.pos[2]) + 1.1); C.at = v3.mix(chase, at, k); C.fov = C.a.fov + (base - C.a.fov) * k; C.roll = 0; return C; }
    C.side = ease(C.side, S.breath > 0 || S.admire > 0 || S.hang ? 1 : 0, S.breath > 0 ? 2.6 : 1.1, dt); if (C.side > 0.002) { const g = C.yaw + O.yaw; pos[0] += Math.cos(g) * 5.4 * C.side; pos[2] -= Math.sin(g) * 5.4 * C.side; pos[1] += 1.6 * C.side; }   // (while it breathes you look a little past its shoulder, so that the breath is not hidden behind its back)
    if (fly.anchor) C.an = fly.anchor.at; C.p = ease(C.p || 0, S.mode === 'fly' && S.park > 0.02 && fly.anchor ? 1 : 0, 1.7, dt); if (C.p > 0.002) { const g = C.yaw + O.yaw, c = Math.cos(g), s = Math.sin(g), e = sst(0, 1, C.p); pos = v3.mix(pos, [S.x + c * 9 / slim + s * 10.5 * slim, S.y + 6.2 * slim - O.pitch * 9, S.z - s * 9 / slim + c * 10.5 * slim], e); at = v3.mix(at, v3.mix([S.x, S.y + 1.2, S.z], C.an, 0.66 - 0.30 * (slim - 1)), e); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3); }   // (hovering at the net: seen from beside your dragon, with the net in the middle)
    /* flying round the guards by itself: seen from outside the ring, with the guards behind and the whole breath in the picture */
    if (fly.stage) C.st = fly.stage.at; C.q = ease(C.q || 0, S.mode === 'fly' && fly.stage && S.round > 0.3 ? 1 : 0, 1.3, dt); if (C.q > 0.002) { const dx = S.x - C.st[0], dz = S.z - C.st[2], d = Math.hypot(dx, dz) || 1, a = ahead(C.yaw + O.yaw, 0), e = sst(0, 1, C.q); pos = v3.mix(pos, [S.x + dx / d * 18 - a[0] * 5, S.y + 5.6 - O.pitch * 9, S.z + dz / d * 18 - a[2] * 5], e); at = v3.mix(at, v3.mix([S.x + a[0] * 8 / (slim * slim), S.y + 0.6, S.z + a[2] * 8 / (slim * slim)], C.st, 0.26), e); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3); }
    C.snap = false; let fov = base + clamp((S.speed - 15) * 0.55, -2, 10); C.k = ease(C.k || 0, S.mode === 'watch' ? 1 : 0, S.mode === 'watch' ? 2.1 : 1.5, dt); if (S.mode === 'watch') { C.look = S.look.at; C.far = S.look.fov; }
    if (C.k > 0.002) {   // (looking at something together: from beside your dragon when it is near, past its head when it is far away)
      const e = sst(0, 1, C.k), L = C.look, D = Math.hypot(L[0] - S.x, L[1] - S.y, L[2] - S.z), g = Math.atan2(S.x - L[0], S.z - L[2]) + O.yaw, c = Math.cos(g), s = Math.sin(g); if (D < 70) { pos = v3.mix(pos, [S.x + c * 10 / slim + s * 11 * slim, S.y + 6.5 * slim, S.z - s * 10 / slim + c * 11 * slim], e); at = v3.mix(at, v3.mix([S.x, S.y + 1.4, S.z], L, 0.56 - 0.2 * (slim - 1)), e); } else { pos = v3.mix(pos, [S.x - s * 5.5, S.y + 4.2, S.z - c * 5.5], e); at = v3.mix(at, L, e); fov += (C.far * Math.max(1, 1.15 / aspect) - fov) * e; } pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.3);
    }
    C.fov = hard ? base : S.mode === 'watch' || C.k > 0.05 ? fov : ease(C.fov, fov, 2.5, dt); C.roll = ease(C.roll, -S.turn * 0.09, 3, dt);
    if (S.mode === 'land') { const k = sst(0.22, 0.95, S.clock / S.from.T), v = front(); pos = v3.mix(pos, v.pos, k); pos[1] += 7 * Math.sin(k * Math.PI); pos[1] = Math.max(pos[1], fly.floor(pos[0], pos[2]) + 1.1); at = v3.mix(at, v.at, k); C.fov = C.fov + (v.fov - C.fov) * k; C.roll *= 1 - k; }
    if (C.shake > 0.001) { const t = S.t * 37, k = 0.55 * Math.min(1, C.shake) * Math.min(1, C.shake); pos[0] += Math.sin(t) * k; pos[1] += Math.sin(t * 1.31 + 1) * k; pos[2] += Math.sin(t * 0.83 + 2) * k; }
    C.pos = pos; C.at = at; return C;
  };
})();
