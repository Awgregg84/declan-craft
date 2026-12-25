/* ===== Chapter 2, acts 3 and 4: the flight home with Crumb on your back and two lanterns behind you, and the net in which the guards catch themselves.
   Every iPad flies its own two guards behind its own dragon: so nobody waits for the line, and nobody is held up by the other child. Only whom Crumb rides with, and the end of each act, are told to each other ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, acts = SPK.acts, story = SPK.story; if (!kit || !acts || !story.hand) return;
  const { S, fly, fx, sound, dragon, two, v3, clamp, ease, sst, turnTo, GIFTS, GOLD, LAMPLIGHT, ALARM, TEAL } = kit, H = story.hand, PI = Math.PI, SEA = fly.sea, HEMP = [0.55, 1.0, 0.35], ICY = [0.45, 0.75, 1.0], lerp = (a, b, k) => a + (b - a) * k, home = SPK.home = {};
  const once = (k, who, text) => H.once(k, who, text), boing = at => { if (SPK.smudges && SPK.smudges.say) SPK.smudges.say('boing', at, 4); sound.play('pop', { n: 2, at }); }, squeak = n => { const b = H.crumb; b.open = 0.7; sound.play('squeak', { n }); };

  /* ---------- a way through the air: some places, and from them a point for every block of it ---------- */
  function way(P) {
    const X = [], Y = [], Z = [], at = (i, t, k) => { const g = j => P[clamp(j, 0, P.length - 1)][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }; let px = P[0][0], pz = P[0][2], left = 0;
    for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < 200; q++) { const t = q / 200, x = at(i, t, 0), z = at(i, t, 2); left -= Math.hypot(x - px, z - pz); px = x; pz = z; if (left <= 0) { X.push(x); Y.push(at(i, t, 1)); Z.push(z); left += 1; } }
    return { n: X.length, X, Y, Z };
  }
  const near = (w, x, z, a, b) => { let i = a, d = 1e9; for (let k = Math.max(0, a); k < Math.min(w.n, b); k++) { const q = (w.X[k] - x) * (w.X[k] - x) + (w.Z[k] - z) * (w.Z[k] - z); if (q < d) { d = q; i = k; } } return i; };
  /* the flight: from the nest over the open water to the waterfall in the western cliff, along the northern beach, through the great arch into the evening sun, round the island with the lamp, through the old trunks, home */
  const L = SEA + 7, ROUTE = [[-46, L + 6, 40], [-72, L + 2, 54], [-90, L, 78], [-107, L, 81], [-116, L, 68], [-106, L, 55], [-86, L, 42.5], [-64, L, 30], [-36, L, 28], [-8, L, 32], [9, L, 54], [16, L, 92], [20, L, 130], [44, L, 148], [74, L, 130], [100, L, 106], [122, L, 84], [118, L, 60], [104, L, 41], [80, L, 33], [56, L, 28]];
  const FALL = [-86, 42.5], ARCH = { at: [16, SEA, 92], yaw: Math.atan2(-11, -76), wide: 12, high: 20 }, TRUNKS = { at: [80, SEA, 33], yaw: Math.atan2(48, 13), wide: 12, high: 18 };

  /* ---------- where you have been: the guards come after you on your own way, so they come through everything you came through ---------- */
  const TN = 160, TX = new Float32Array(TN), TY = new Float32Array(TN), TZ = new Float32Array(TN); let tn = 0, tt = 0;
  const trace = dt => { tt += dt; if (tn && tt < 0.1) return; tt = tn ? tt - 0.1 : 0; const k = tn++ % TN; TX[k] = S.x; TY[k] = S.y; TZ[k] = S.z; }, been = (secs, o) => { const q = Math.max(0, tn - 1 - (secs - tt) / 0.1), a = Math.floor(q), k = q - a, i = Math.max(a, tn - TN + 1, 0) % TN, j = Math.min(Math.max(a + 1, tn - TN + 1, 0), tn - 1) % TN; o[0] = lerp(TX[i], TX[j], k); o[1] = lerp(TY[i], TY[j], k); o[2] = lerp(TZ[i], TZ[j], k); return o; };

  /* ---------- the two guards in the air ---------- */
  let K = [], A = null; const q0 = [0, 0, 0], q1 = [0, 0, 0], q2 = [0, 0, 0], up3 = [0, 0, 0];
  function wake() {   // they leave their rocks (or come back: somebody's mother has been told)
    K = H.guards.map(g => { const p = g.p || kit.pilot(g.x, g.y, g.z, g.body); if (!g.p) p.vy = 9; p.face = null; g.gone = true; g.p = null; g.leave = undefined; g.d.shown = true; g.lamp.shown = true; const q = g.d.pose; q.sit = q.walkAmt = 0; q.hug = 0; return { g, i: g.i, d: g.d, p, side: g.i ? 1 : -1, mode: 'chase', t: 0, sweep: 0, w: 14, qx: g.x, qz: g.z, dir: [0, 0, -1], from: [g.x, g.y, g.z], col: LAMPLIGHT.slice(), red: 0, out: 0, daze: 0, how: '', yaw: p.yaw, back: 0, astray: 0, mood: 'cross', jaw: 0, len: 44, touch: 9 }; });
  }
  const mouthOf = k => (k.i ? 'Thud' : 'Bramble');
  /* where the lantern hangs and where it shines. k.qx, k.qz: the spot on the water (or whoever is being looked at) */
  function lantern(k, dt) {
    const m = dragon.spot(k.d, 'mouth'), l = k.g.lamp, d = k.dir; l.shown = true; l.at[0] = m.p[0] - m.f[0] * 0.28; l.at[1] = m.p[1] + 0.03; l.at[2] = m.p[2] - m.f[2] * 0.28; const ty = k.qy === undefined ? SEA : k.qy, x = k.qx - l.at[0], y = ty - l.at[1] + 0.9, z = k.qz - l.at[2], n = Math.hypot(x, y, z) || 1, e = 1 - Math.exp(-9 * dt); d[0] += (x / n - d[0]) * e; d[1] += (y / n - d[1]) * e; d[2] += (z / n - d[2]) * e; const u = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= u; d[1] /= u; d[2] /= u;
    l.dir = d; k.out = Math.max(0, k.out - dt); const on = k.out > 0 || k.fish ? 0 : 1; l.glow = ease(l.glow, on, 8, dt); k.from[0] = l.at[0] + d[0] * 0.55; k.from[1] = l.at[1] - 0.88 + d[1] * 0.55; k.from[2] = l.at[2] + d[2] * 0.55; for (let i = 0; i < 3; i++) k.col[i] = LAMPLIGHT[i] + (ALARM[i] - LAMPLIGHT[i]) * k.red; if (l.glow < 0.1 || k.dark) return;
    fx.cone(k.from, d, k.len, 0.13, k.col, (k.beam === undefined ? 0.8 : k.beam) * l.glow); if (ty === SEA) { q2[0] = k.qx; q2[1] = Math.max(SEA, fly.floor(k.qx, k.qz)) + 0.4; q2[2] = k.qz; fx.glow(q2, 5.5, k.col, 0.34 * l.glow); }
  }
  /* how far off the middle of the beam a place is: below 1 it is in the light */
  const inLight = (k, x, y, z) => { const f = k.from, d = k.dir, a = (x - f[0]) * d[0] + (y - f[1]) * d[1] + (z - f[2]) * d[2]; if (a <= 0 || a > k.len) return 9; return Math.hypot(x - f[0] - a * d[0], y - f[1] - a * d[1], z - f[2] - a * d[2]) / (a * 0.13 + 1.0); };
  function show(k, dt) {
    const p = k.p, q = k.d.pose, m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; p.legs = Math.min(1, p.legs + dt * 1.5); p.fold = Math.max(0, p.fold - dt * 2.4); k.daze = Math.max(0, k.daze - dt); p.jaw = ease(p.jaw, Math.max(0.10, m, k.jaw), 14, dt); k.jaw = Math.max(0, k.jaw - dt * 1.4); kit.put(k.d, p, 1.22); q.sit = 0; q.walkAmt = 0; q.mood = k.daze > 0 ? 'surprised' : k.mood; q.moodK = 1; k.d.shown = true; lantern(k, dt);
  }

  /* ---------- Crumb. He sits the wrong way round, so that he sees what happens behind you, and you see his face ---------- */
  let round = 0; function crumb(dt, back) {
    const b = H.crumb, q = b.d.pose, n = H.net; if (n && n.gone < 1) { n.gone = Math.min(1, n.gone + dt * 1.25); if (n.gone >= 1) n.shown = false; } b.say = SPK.scene.mouth ? SPK.scene.mouth('Crumb') : 0; H.baby(dt); round = ease(round, back && b.at === 'back' ? 1 : 0, 5, dt); if (round > 0.01 && b.at === 'back') { q.yaw += PI * round; q.pitch *= 1 - 2 * round; q.roll *= 1 - 2 * round; q.lookPitch = 0.1; } if (b.at === 'back') q.scale = b.size * 1.18;
    if (b.glad > 0) { b.glad -= dt; b.mood = 'laugh'; if (b.glad <= 0) b.mood = ''; }
  }
  const mine = () => !kit.mate || H.crumb.on !== 'mate';
  /* your friend, when you play alone: comes along beside you, a little higher, and now and then sticks its tongue out at the guards */
  function pal(dt) {
    const f = H.friend; if (!f) return; if (f.film || f.down) { f.film = null; f.down = 0; } const p = f.p, c = Math.cos(S.yaw), s = Math.sin(S.yaw); f.t += dt; f.breath = 0; f.hide = Math.max(0, f.hide - dt * 1.6); f.d.hide = f.hide; f.d.warm = ease(f.d.warm, 0, 5, dt); p.legs = Math.min(1, p.legs + dt * 1.3); p.fold = Math.max(0, p.fold - dt * 2.4); p.spin = 0; p.look = p.lookUp = 0; p.face = null; p.jaw = ease(p.jaw, 0, 8, dt);
    kit.steer(p, S.x - c * 15 - s * 13, S.y + 5 + 1.4 * Math.sin(f.t * 0.8), S.z + s * 15 - c * 13, Math.max(24, S.speed + 11), 2.2, dt); kit.put(f.d, p, 1); f.d.pose.mood = 'happy'; f.d.pose.moodK = 0.8; f.d.pose.sit = 0;
  }

  /* ---------- the way holds you. easy: softly from the side and up and down, and a dragon without a thumb on its stick finds the way alone. brave: only just before a narrow place ---------- */
  let idle = 0; function hold(dt, w, y, k, free) {
    const j = Math.min(w.n - 1, A.i + 3), i = Math.max(0, j - 3), dx = w.X[j] - w.X[i], dz = w.Z[j] - w.Z[i], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, off = (S.x - w.X[A.i]) * nx + (S.z - w.Z[A.i]) * nz; A.off = off; if (S.mode !== 'fly') return; const I = fly.input;
    const far_ = Math.abs(off) - free, v = far_ > 0 ? Math.min(9, far_ * 1.4) * k * -Math.sign(off) : 0; A.push = ease(A.push || 0, v, 4, dt); S.x += nx * A.push * dt; S.z += nz * A.push * dt; const dy = y - S.y, h = Math.abs(dy) > 1.5 ? clamp((dy - Math.sign(dy) * 1.5) * 1.1, -8, 8) * k : 0; A.lift = ease(A.lift || 0, h, 4, dt); S.y = Math.max(S.y + A.lift * dt, fly.floor(S.x, S.z) + 0.8);
    idle = Math.hypot(I.x, I.y) < 0.12 ? idle + dt : 0; if (idle > 0.8 && !kit.brave) { const m = Math.min(w.n - 1, A.i + 15), to = turnTo(S.yaw, Math.atan2(S.x - w.X[m], S.z - w.Z[m])); S.turn += (clamp(-to * 1.7, -1, 1) - S.turn) * (1 - Math.exp(-11 * dt)); }
  }
  /* the lights that show the way: they lie on it */
  const PTS = Array.from({ length: 9 }, () => [0, 0, 0]), goalAt = [0, 0, 0]; function lead(w, y) {
    const m = Math.min(w.n - 1, A.i + 34); goalAt[0] = w.X[m]; goalAt[1] = y - 3; goalAt[2] = w.Z[m]; kit.ui.arrow(goalAt); if (kit.brave) return; for (let e = 0; e < 9; e++) { const u = e / 8, k = Math.min(w.n - 1, A.i + 5 + Math.round(u * 46)), p = PTS[e]; p[0] = w.X[k]; p[1] = lerp(S.y + 1, y + 1.5, Math.min(1, u * 1.6)); p[2] = w.Z[k]; } fx.trail(PTS, GOLD, 1);
  }
  /* what is mine again when an act is over */
  function tidy() { fly.dive = true; fly.anchor = null; S.aim = null; S.near = false; kit.ui.pulse('power', false); kit.ui.pulse('slow', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); if (H.filming) H.filming = false; }
  /* a wobble: your dragon is blown about a little and laughs it off */
  let wob = 9, wobWas = 0; function wobble(dt) { if (wob > 1.6) return; wob += dt; const a = 0.75 * Math.sin(wob * 11) * Math.exp(-wob * 2.2); S.roll += a - wobWas; wobWas = wob > 1.6 ? 0 : a; }
  function whee() { wob = 0; wobWas = 0; const b = H.crumb; if (mine()) { b.glad = 1.6; squeak(3); if ((A.whee = (A.whee || 0) + 1) < 3) SPK.scene.say('Crumb', 'Whee!'); } }
  const oops = why => { A.tumbles = (A.tumbles || 0) + 1; home.tumbles++; home.why = why; };

  /* ================================================= act 3: the flight ================================================= */
  const JOKE = { fish: ['He has a fish in his lamp!', 'Hello, fish.'], gull: ['A gull on his nose!', 'Shoo! Shoo!'] };
  const flight = acts.add(2, { id: 'flight',
    start() {
      kit.reach(2); home.tumbles = 0; home.lit = false; round = 0; idle = 0; tn = 0; tt = 0; wob = 9; const f = 9, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...ROUTE]);
      A = { w, i: 0, t: 0, gates: [['fall', FALL[0], FALL[1]], ['arch', ARCH.at[0], ARCH.at[2]], ['trunks', TRUNKS.at[0], TRUNKS.at[2]]].map(([k, x, z]) => ({ k, i: near(w, x, z, 0, w.n), done: false })), gap: 2.1, next: kit.brave ? 5 : 6, turn: 0, joke: '', film: false, done: false, wait: 0, calm: 0, hop: 0, spark: 0 };
      wake(); fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.25, 0.4); SPK.music.play('battle'); sound.play('horn', { at: K[0].from }); sound.play('takeoff', { at: K[1].from }); kit.ui.pulse('power', false);
    },
    step(dt, t) {
      A.t = t; const w = A.w, brave = kit.brave, at = s => t > s && t - dt <= s; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (at(3.0)) once('mother', 'Bramble', 'Mother says: catch them!'); if (at(6.4) && brave) kit.ui.say('Keep out of their light!', 3600);
      crumb(dt, !A.joke || A.joke === 'stuck'); pal(dt); wobble(dt); if (A.film) { for (const k of K) if (!k.film) chase(k, dt); return; }
      A.i = near(w, S.x, S.z, A.i, A.i + 26); if ((A.look = (A.look || 0) - dt) < 0) { A.look = 0.7; const j = near(w, S.x, S.z, A.i, Math.min(w.n, A.i + 110)); if (j > A.i + 26 && Math.hypot(w.X[j] - S.x, w.Z[j] - S.z) < 9) A.i = j; }   // (a short cut is allowed)
      const g = A.gates.find(q => !q.done), to = g ? g.i - A.i : 99, close = sst(34, 16, to), y = L + (g && A.i < 40 ? 0 : 0) + (A.i < 40 ? 6 * (1 - A.i / 40) : 0); hold(dt, w, y, brave ? 0.55 * close : 0.7 + 0.8 * close, brave ? 3 : 5 - 3.4 * close); rock(ARCH, dt); rock(TRUNKS, dt);
      if (S.mode === 'fly' || S.mode === 'tumble') lead(w, y); if (g && A.i >= g.i + 2) { g.done = true; passed(g.k); }
      light(dt); for (const k of K) chase(k, dt); joking(dt); swap(dt);
      if (A.i >= w.n - 8 && !A.done) { A.done = true; kit.tell({ k: 'end' }); } if (A.done) { A.wait += dt; if (!kit.mate || A.theirs || A.wait > 7) kit.actDone(); }
    },
    stop() { if (A && !home.lit && kit.brave) kit.feat(); tidy(); },
    share: () => ({ c: (H.crumb.on === 'mate') === two.host ? 1 : 0, b: S.breath > 0 ? 1 : 0 }),   // (c: 0 Crumb rides with the host, 1 with the guest)
    heard(v) { const b = H.crumb; if (!v || !b) return; const on = (v.c === 1) === two.host ? 'mate' : 'me'; if (!two.host && b.on !== on && b.at !== 'hop') H.hop(on); if (b.at === 'net') H.hop(on); },
    news(m) { if (m.k === 'end') A.theirs = true; else if (m.k === 'beam' && !mine()) A.help = 2.2; else if (m.k === 'hop' && H.crumb.at !== 'hop') H.hop((m.c === 1) === two.host ? 'mate' : 'me'); },
    alone() { A.theirs = true; } });

  /* a narrow place is behind you */
  function passed(k) {
    q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; fx.burst('star', q0, { size: 1.2, n: 12 }); sound.play('chime', { n: k === 'fall' ? 1 : k === 'arch' ? 2 : 3 });
    if (k === 'fall') { fx.burst('splash', q0, { size: 2.4, n: 26 }); fx.burst('steam', q0, { size: 2, n: 8 }); sound.play('splash', { at: q0 }); squeak(3); H.crumb.glad = 1.5; A.joke = 'wait'; A.jt = 0; A.which = 'fish'; } else if (k === 'arch') stuck(); else { A.joke = 'wait'; A.jt = 0; A.which = 'gull'; }
  }
  /* the legs and the back of an arch are hard: whoever flies against them is turned away, bonk */
  function rock(a, dt) {
    const dx = S.x - a.at[0], dz = S.z - a.at[2], c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = dx * c - dz * s, z = dx * s + dz * c, y = S.y - SEA; if (Math.abs(z) > 5 || S.mode !== 'fly' || Math.abs(x) > a.wide + 13 || y > a.high + 11) return; let px = 0, py = 0;
    if (Math.abs(x) > a.wide - 3 && y < a.high) px = (Math.abs(x) < a.wide + 4 ? -1 : 1) * Math.sign(x); else if (y > a.high - 3 && Math.abs(x) < a.wide + 5) py = y < a.high + 4 ? -1 : 1; else return; S.x += px * c * 11 * dt; S.z -= px * s * 11 * dt; S.y += py * 13 * dt;
    if (S.t - (A.bonk || -9) > 2.5) { A.bonk = S.t; q0[0] = S.x; q0[1] = S.y + 2; q0[2] = S.z; fx.burst('star', q0, { size: 1, n: 8 }); fx.burst('dust', q0, { size: 1 }); boing(q0); whee(); oops('rock'); }
  }

  /* the beams. Most of the time they glide over the water left and right of you; now and then one of them comes across. It follows where you WERE, so whoever turns away is out of it */
  function light(dt) {
    const brave = kit.brave, hid = S.hide > 0.5, n = kit.mate && kit.mate.n.seen ? kit.mate.n : null; A.calm = Math.max(0, A.calm - dt); A.help = Math.max(0, (A.help || 0) - dt); if (!A.joke && A.t > 3) A.next -= dt;
    const own = S.breath > 0.3 && !mine(), his = n && n.breath > 0.02 && mine() && Math.hypot(n.x - S.x, n.z - S.z) < 90; for (const k of K) if (own || his) { k.astray = 3.4; k.who = own ? S : n; }
    if (A.next <= 0) { const k = K[A.turn++ % 2]; A.next = brave ? (A.gap < 1.3 ? 3.2 : 4.4) : 9; if (k.mode === 'chase' && !(k.astray > 0)) { k.sweep = brave ? 1.9 : 2.4; k.way = k.side; sound.play(k.i ? 'grunt' : 'hey', { n: k.i, at: k.from }); if (mine()) { squeak(2); kit.tell({ k: 'beam' }); } } }
    let q = 9, by = null; for (const k of K) { const e = k.mode === 'chase' && k.out <= 0 && !(k.astray > 0) && !hid ? inLight(k, S.x, S.y + 1.4, S.z) : 9; k.red = ease(k.red, e < 1.25 ? 1 : 0, 6, dt); if (e < q) { q = e; by = k; } }
    const lit = q < 1 && S.mode === 'fly' && A.calm <= 0; A.lit = lit ? (A.lit || 0) + dt : Math.max(0, (A.lit || 0) - 2 * dt); if (lit && A.lit > 0.35) home.lit = true; if (lit) { q0[0] = S.x; q0[1] = S.y + 4; q0[2] = S.z; SPK.light(q0, 16, by.col, 1.2); }
    if (A.lit > (brave ? 0.85 : 0.5)) { A.lit = 0; A.calm = brave ? 5 : 6; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; up3[0] = by.dir[0]; up3[1] = 0.1; up3[2] = by.dir[2]; fx.burst('wind', q0, { size: 1.5, dir: up3 }); sound.play('gust', { at: by.from }); by.jaw = 1; fly.cam.shake = 0.5; if (brave) { oops('beam'); sound.play('tumble'); q1[0] = S.x + by.dir[0] * 9 + Math.cos(S.yaw) * 3; q1[1] = S.y; q1[2] = S.z + by.dir[2] * 9; fly.tumble(by.from); A.gap = 2.1; } whee(); }
    const rain = S.tribe === 'rain', soon = !brave && K.some(k => k.sweep > 0.7) && !A.joke; kit.ui.pulse('slow', !!(rain && soon && mine())); if (hid && !A.joke) { if ((A.gone = (A.gone || 0) + dt) > 0.7 && !A.lost) { A.lost = true; once('where', 'Bramble', 'Where did they go?'); once('who', 'Thud', 'Who?'); } } else A.gone = 0;
    A.gap = clamp(A.gap + dt * (brave ? (S.speed > 19 ? 0.35 : -0.08) : 0), 1.0, 2.2); kit.ui.pulse('flap', brave && A.gap < 1.25 && S.speed < 18); const c = kit.mate && !mine() && A.help > 0; kit.ui.pulse('power', !!((c || (!brave && A.can)) && S.breath === 0));
  }

  /* how a guard flies: behind you; past you and backwards in front of you (while something funny happens to it); or it falls back again */
  function chase(k, dt) {
    const p = k.p, c = Math.cos(S.yaw), s = Math.sin(S.yaw), side = k.side; k.t += dt; k.astray = Math.max(0, k.astray - dt); let ox = 0, oy = 0, oz = 0, top = 27, kk = 2.4;
    if (k.mode === 'chase') {
      been(A.gap + 0.25 * k.i, q0); been(Math.max(0, A.gap - 0.35), q1); const dx = q1[0] - q0[0], dz = q1[2] - q0[2], n = Math.hypot(dx, dz) || 1, w = 6 * side; ox = q0[0] - dz / n * w; oz = q0[2] + dx / n * w; oy = q0[1] + 5.5 + 1.2 * Math.sin(k.t * 1.3 + k.i * 2); const d = Math.hypot(p.x - S.x, p.z - S.z); top = d > 45 ? 40 : 28; p.look = 0.12 * Math.sin(k.t * 2.1 + k.i); k.mood = 'cross'; k.yaw = p.yaw;
    } else if (k.mode === 'over') { ox = S.x - s * 21 + c * side * 6.5; oz = S.z - c * 21 - s * side * 6.5; oy = S.y + 3.2 + 0.8 * Math.sin(k.t * 2.3 + k.i * 2); top = 44; kk = 3.2; }
    else if (k.mode === 'drop') { ox = S.x + s * 26 + c * side * 17; oz = S.z + c * 26 - s * side * 17; oy = S.y + 11; top = 24; if ((p.x - S.x) * s + (p.z - S.z) * c > 12 || k.t > 5) { k.mode = 'chase'; k.t = 0; } }
    else if (k.mode === 'plug') { ox = p.x; oy = p.y; oz = p.z; if (k.t > 2.2) { k.mode = 'chase'; k.t = 0; boing([p.x, p.y, p.z]); } }
    const y0 = p.yaw; kit.steer(p, ox, oy, oz, top, kk, dt); if (k.mode === 'over' || k.back > 0.01) { const ahead = -(p.x - S.x) * s - (p.z - S.z) * c; k.back = ease(k.back, k.mode === 'over' && ahead > 9 ? 1 : 0, 4, dt); const to = turnTo(y0, S.yaw + PI + 0.25 * side); p.yaw = y0 + (k.back > 0.02 && k.mode === 'over' ? to * (1 - Math.exp(-6 * dt)) : turnTo(y0, p.yaw)); p.pitch = lerp(p.pitch, 0.16, k.back); p.roll *= 1 - 0.7 * k.back; p.turn *= 1 - k.back; p.glide *= 1 - k.back; k.ahead = ahead; }
    if (k.daze > 0) { p.spin = k.how === 'flash' || k.how === 'mud' ? (p.spin + dt * 7 * side) % (PI * 2) : 0.12 * Math.sin(k.t * 30); } else p.spin = ease(p.spin, 0, 6, dt);
    aim(k, dt); show(k, dt); if (k.mode === 'over') extras_(k);
  }
  /* where its lantern looks */
  function aim(k, dt) {
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw); k.sweep = Math.max(0, k.sweep - dt); let x, z, y = SEA, quick = 5; k.len = 46;
    if (k.astray > 0 && k.who) { x = k.who.x; z = k.who.z; y = k.who.y + 1; quick = 6; k.len = clamp(Math.hypot(x - k.p.x, z - k.p.z) + 6, 12, 60); }
    else if (k.mode === 'over') { x = S.x + 7 * Math.sin(k.t * 1.9 + k.i * 2) * c; z = S.z - 7 * Math.sin(k.t * 1.9 + k.i * 2) * s; y = S.y - 3; k.len = 15; }
    else { been(0.55, q0); been(0.95, q1); const dx = q0[0] - q1[0], dz = q0[2] - q1[2], n = Math.hypot(dx, dz) || 1, hid = S.hide > 0.5, total = kit.brave ? 1.9 : 2.4, u = 1 - k.sweep / total; k.w = ease(k.w, hid ? 26 * Math.sin(k.t * 2.4 + k.i * 2) : k.sweep > 0 ? k.side * lerp(12, -9, u) : k.side * (14 + 3 * Math.sin(k.t * 0.9 + k.i)), 7, dt); const v = Math.min(30, n / 0.4), f = 0.55 * v + 19; x = q0[0] + dx / n * f - dz / n * k.w; z = q0[2] + dz / n * f + dx / n * k.w; }
    const e = 1 - Math.exp(-quick * dt); k.qx += (x - k.qx) * e; k.qz += (z - k.qz) * e; k.qy = y; k.beam = k.mode === 'over' ? 0.45 : 0.85;
  }

  /* ---------- the jokes in front of you: they shoot past, turn round to shine into your face, fly on backwards, and do not look where they are going ---------- */
  function joking(dt) {
    A.can = false; if (!A.joke || A.joke === 'stuck') return; A.jt += dt; const t = A.jt, [a, b] = K; if (A.joke === 'wait') { if (t > 0.9) { A.joke = A.which; A.jt = 0; A.used = false; for (const k of K) { k.mode = 'over'; k.t = 0; k.sweep = 0; k.astray = 0; } sound.play('gust', { at: a.from }); } return; }
    const there = a.ahead > 12 && b.ahead > 12, J = JOKE[A.joke]; if (there && !A.told) { A.told = 0.001; SPK.scene.say('Crumb', J[0]); } if (!A.told) { if (t > 6) enough(); return; } const was = A.told; A.told += dt; const T = A.told, on = s => T > s && was <= s; if (on(2.3)) SPK.scene.say(A.joke === 'fish' ? 'Thud' : 'Bramble', J[1]);
    A.can = T > 0.8 && T < 5 && !A.used; if (A.can) { q2[0] = a.from[0]; q2[1] = a.from[1]; q2[2] = a.from[2]; S.aim = q2; if ((S.breath > 0.4 && (A.held = (A.held || 0) + dt) > 0.22) || (S.tribe === 'rain' && S.hide > 0.7)) react(); } else S.aim = null; if (T > (A.used ? A.used + 2.6 : 5.6)) enough();
  }
  const SAYS = { fire: ['Thud', 'Oh! Nice and warm!'], frost: ['Bramble', 'Brrr! My nose!'], flash: ['Thud', 'I see stars!'], venom: ['Bramble', 'Eww! Sticky!'], hide: ['Bramble', 'Where did they go?'], mud: ['Thud', 'Oof! Sorry!'] };
  function react() {   // what each tribe can do to them. (Nobody needs it, and nobody is hurt: they blink, sneeze, slide and see stars)
    A.used = A.told; S.aim = null; const how = S.tribe === 'mud' ? 'mud' : S.tribe === 'rain' && S.breath === 0 ? 'hide' : GIFTS[S.tribe][0], say = SAYS[how]; SPK.scene.say(say[0], say[1]);
    for (const k of K) { k.daze = how === 'hide' ? 0 : 2.4; k.how = how; k.t = 0; const at = k.from; if (how === 'fire') { fx.burst('catch', at, { size: 0.5 }); fx.burst('smoke', at, { size: 0.9, n: 4 }); } else if (how === 'frost') { k.out = 2.6; k.ice = 2.6; fx.burst('snow', at, { size: 2, n: 16 }); sound.play('freeze', { at }); } else if (how === 'flash') { fx.burst('star', at, { size: 1.6, n: 12 }); } else if (how === 'venom') { k.out = 2.4; fx.burst('drip', at, { size: 1.4, n: 10 }); sound.play('sizzle', { at }); } else if (how === 'mud') { fx.burst('dust', at, { size: 1.6 }); boing(at); } k.jaw = 1; }
    if (how === 'fire' || how === 'mud') sound.play('hey', { n: 1, at: K[1].from }); H.crumb.glad = 2;
  }
  function enough() { A.joke = ''; A.told = 0; A.used = false; A.held = 0; S.aim = null; A.can = false; A.next = Math.max(A.next, 2.5); for (const k of K) { k.mode = 'drop'; k.t = 0; if (k.fish) { k.fish = false; k.fly = 0.001; } k.gull = false; } }
  /* the fish in the lamp, the gull on the nose: where they are just now (drawn by the second half of this file) */
  function extras_(k) { if (A.joke === 'fish' && k.i === 1) k.fish = true; if (A.joke === 'gull' && k.i === 0) k.gull = true; }

  /* ---------- both at once through the great arch: a tiny film, because it happens behind you ---------- */
  function stuck() {
    A.joke = 'stuck'; A.film = true; H.filming = true; const a = ARCH, fx_ = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw), w = A.w, spot = (f, r, y) => [a.at[0] + fx_ * f + rx * r, SEA + y, a.at[2] + fz * f + rz * r]; let bonk = false, run = A.i, y0 = S.y;
    const over = () => { A.film = false; H.filming = false; H.feel(); A.joke = ''; for (const k of K) { k.film = false; k.mode = 'plug'; k.t = 0; k.p.vx = k.p.vy = k.p.vz = 0; k.p.spin = 0; } A.next = Math.max(A.next, 5); A.i = Math.min(w.n - 9, Math.floor(run)); };
    SPK.scene.play({ gone: over, shots: [{ secs: 3.6, soft: 0.4, hand: 1.2, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: spot(25 + 7 * T - 1.5 * u, -5, 9.5), at: spot(0, 0.5, 10.5), fov: 48 + 12 * T }; }, say: [[0.75, 'Bramble', 'You first.'], [1.9, 'Thud', 'No, YOU first.']],
      step(t, dt) {
        run = Math.min(w.n - 9, run + dt * 11); const i = Math.floor(run), j = Math.min(w.n - 1, i + 4), k_ = run - i; H.pose({ x: lerp(w.X[i], w.X[i + 1], k_), y: lerp(y0, L + 2.5, sst(0, 1.5, t)), z: lerp(w.Z[i], w.Z[i + 1], k_), yaw: Math.atan2(w.X[i] - w.X[j], w.Z[i] - w.Z[j]), legs: 1, fold: 0, beat: 1.1, mood: 'happy' }); S.speed = 11;
        for (const k of K) { k.film = true; const p = k.p, e = sst(0.15, 0.62, t), sq = t > 0.62 ? Math.exp(-(t - 0.62) * 3) * Math.sin((t - 0.62) * 26) : 0, s = k.side, at = spot(lerp(-26, 0.5, e) - 1.2 * Math.max(0, sq), s * lerp(9, 5.0, e) + 0.25 * s * sq, 8.6 + 0.4 * Math.sin(t * 9 + k.i * 2)); p.x = at[0]; p.y = at[1]; p.z = at[2]; p.yaw = a.yaw + (t > 0.62 ? 0.10 * Math.sin(t * 13 + k.i * 3) : 0); p.pitch = 0.05; p.roll = -0.5 * s * sst(0.45, 0.7, t) + 0.10 * Math.sin(t * 17 + k.i); p.turn = 0; p.spin = 0; p.glide = 0; p.flap = (p.flap + dt * (t > 0.6 ? 2.6 : 1.3)) % 1; p.t += dt; const nose = sst(0.8, 1.1, t); p.look = s * 1.15 * nose; p.lookUp = 0.1; k.mood = t > 0.62 ? 'surprised' : 'cross'; k.qx = a.at[0] + fx_ * 40 + rx * s * 9; k.qz = a.at[2] + fz * 40 + rz * s * 9; k.qy = SEA; k.beam = 0.35; k.len = 20; show(k, dt); }
        if (!bonk && t > 0.62) { bonk = true; const at = spot(1, 0, 11); fx.burst('dust', spot(0, 11, 9), { size: 1.5 }); fx.burst('dust', spot(0, -11, 9), { size: 1.5 }); fx.burst('star', at, { size: 1.6, n: 14 }); boing(at); sound.play('grunt', { n: 0, at }); fly.cam.shake = 0.5; }
      } }] }, () => { over(); SPK.scene.say('Crumb', 'They are stuck!'); H.crumb.glad = 2.5; });
  }
  /* Crumb wants to ride with both of you: in the middle of the way he jumps over (the iPad that opened the room says when) */
  function swap() { const n = kit.mate && kit.mate.n; if (A.hop || !n || !n.seen || !two.host || H.crumb.at !== 'back' || A.i < A.w.n * 0.45) return; if (Math.hypot(n.x - S.x, n.z - S.z) > 42 && A.i < A.w.n * 0.7) return; A.hop = 1; const on = H.crumb.on === 'me' ? 'mate' : 'me'; H.hop(on); kit.tell({ k: 'hop', c: (on === 'mate') === two.host ? 1 : 0 }); once('turn', 'Crumb', 'Now I ride with you!'); }

  /* ================================================= act 4: whose net is this? =================================================
     They fly ahead, turn round and come towards you with the great net between them: over you, under you, and the third time right in front of you. But it has a hole, exactly where the last knot was melted. Whoever takes the wrong height bounces over it like on a trampoline */
  const LOOP = [[34, L, 24], [6, L, 23], [-20, L, 30], [-24, L, 44], [-6, L, 54], [18, L, 60], [40, L, 74], [46, L, 58], [44, L, 40], [30, L, 26], [8, L, 22], [-16, L, 27], [-22, L, 42], [-4, L, 52], [20, L, 52], [40, L, 44]], BEACH = [15, 0, 9], HIGH = 18, HALF = 15, HOLE = 6.6, KINDS = ['under', 'over', 'hole'], TOPS = { under: 32, over: 11, hole: 19 }, LEVEL = { under: 6, over: 18, hole: 10 };
  /* the net, as the picture needs it: two corners, how far it is unrolled, how far it is wrapped round them, how far it has fallen open again */
  const net = home.net = { on: false, l: [0, 0, 0], r: [0, 0, 0], high: 0, bill: [0, 0, 0], sag: 1.2, wrap: 0, mid: [0, 0, 0], spin: 0, open: 0, yaw: 0, k: 1 };
  let N = null; const ball = (dt, t) => {   // the two of them in their net on the sand: side by side, noses together
    const e = N.seat, c = Math.cos(e), s = Math.sin(e), g = fly.floor(net.mid[0], net.mid[2]), o = net.open; for (const k of K) { const p = k.p, q = k.d.pose, x = k.side * lerp(1.75, 4.6, sst(0, 1, o)); q.x = p.x = net.mid[0] + c * x; q.z = p.z = net.mid[2] - s * x; q.y = p.y = g + 0.02 + net.mid[1]; p.yaw = q.yaw = e; q.pitch = 0; q.roll = -k.side * 0.10 * (1 - o); q.flap = 0; q.glide = 0; q.fold = 1; q.legs = 0; q.sit = 1; q.walkAmt = 0; q.turn = 0; q.t = S.t + k.i * 3; q.lookYaw = k.side * lerp(1.22, 0.35 * Math.sin(t * 0.9 + k.i), o); q.lookPitch = 0.06 + 0.05 * Math.sin(t * 1.7 + k.i); q.scale = 1.22; const m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; k.jaw = Math.max(0, k.jaw - dt); q.jaw = Math.max(0.05, m, k.jaw * 0.6); q.mood = k.mood; q.moodK = 1; k.d.shown = true; k.g.lamp.shown = false; k.gull = k.fish = false; }
  };
  acts.add(2, { id: 'net',
    start() {
      kit.reach(3); round = 0; idle = 0; wob = 9; if (home.tumbles === undefined) home.tumbles = 0; const f = 10, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...LOOP]); tn = tt = 0; trace(0); A = { w, i: 0, t: 0, gap: 1.6, next: 99, joke: '', turn: 0 }; if (!K.length || K[0].g !== H.guards[0]) wake();
      for (const k of K) { k.mode = 'net'; k.t = 0; k.fish = k.gull = false; k.sweep = 0; k.astray = 0; k.film = false; k.daze = 0; k.red = 0; } N = { n: 0, s: 'set', t: 0, at: 0, miss: 0, again: 0, unroll: 0, dizzy: 0, seat: 0, step: '', done: false }; net.on = false; net.wrap = net.open = net.spin = net.high = 0; net.k = 1; fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.15, 0.3); if (kit.ui.pulse) for (const b of ['power', 'slow', 'flap']) kit.ui.pulse(b, false); SPK.music.play('battle');
    },
    step(dt, t) {
      A.t = t; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (N.s === 'end') { crumb(dt, false); pal(dt); wobble(dt); after(dt); return; } crumb(dt, false); pal(dt); wobble(dt); if (A.film) return;
      const w = A.w; A.i = near(w, S.x, S.z, A.i, A.i + 26); if (t > 1.2) once('net', 'Bramble', 'The net! The big one!'); const kind = N.kind || KINDS[Math.min(2, N.n)], come = N.s === 'come', away = N.at - A.i, y = SEA + (come && away < 62 && away > -3 ? LEVEL[kind] : 7), brave = kit.brave; hold(dt, w, y, brave ? 0.35 : 1.15, brave ? 5 : 3);
      N.t += dt; steps(dt, come, away, kind, brave); hands(dt, w, kind); if (S.mode !== 'fly' && S.mode !== 'tumble') return; if (come && away > 0) signs(w, kind); else lead(w, SEA + 8);
    },
    stop() { if (home.tumbles === 0 && !kit.brave) kit.feat(); net.on = false; if (N && N.s !== 'end') rest(); home.sit = true; tidy(); },
    share: () => ({ s: N && N.s === 'end' ? 1 : 0 }), heard(v) { if (v && v.s === 1 && N) N.theirs = true; }, news(m) { if (m.k === 'wrap' && N) N.theirs = true; else if (m.k === 'pull' && N) { if (N.s === 'end') pull(false); else N.pulled = true; } }, alone() { if (N) N.theirs = true; } });

  /* one after the other: they get ready, they come, you are past them, they turn round too quickly */
  function steps(dt, come, away, kind, brave) {
    const w = A.w, there = K.every(k => Math.hypot(k.p.x - k.gx, k.p.z - k.gz) < 9); if (N.s === 'set') {
      N.at = Math.min(w.n - 6, A.i + 72); N.unroll = there ? Math.min(1, N.unroll + dt * 1.6) : N.unroll; if ((there && N.t > 1.4 && N.unroll > 0.7) || N.t > 5) { N.s = 'come'; N.t = 0; N.kind = KINDS[Math.min(2, N.n)]; N.trick = brave && N.n < 2; if (N.trick) N.kind = KINDS[1 - N.n]; for (const k of K) { k.jaw = 1; sound.play('hey', { n: k.i, at: k.from }); } if (N.n === 2) { squeak(2); SPK.scene.say('Crumb', 'Look! A hole!'); } else SPK.scene.say(N.n ? 'Thud' : 'Bramble', N.n ? 'Now we are LOW!' : 'Now we have you!'); }
    } else if (come) {
      N.at = Math.max(0, N.at - dt * 6.5); if (N.trick && away < 46) { N.trick = false; N.kind = KINDS[N.n]; sound.play('hey', { n: 1, at: K[1].from }); }   // (brave: at the last moment they change their minds)
      if (away <= 0.5) judge(kind, brave);
    } else if (N.s === 'gone' && N.t > 0.9) { if (N.n > 2) { finale(); return; } N.s = 'set'; N.t = 0; N.kind = ''; }
  }
  function judge(kind, brave) {
    const y = S.y + 1.2 - SEA, x = A.off || 0, top = TOPS[kind], ok = Math.abs(x) > HALF + 2 || S.mode !== 'fly' || (kind === 'under' ? y < top - HIGH + 1.5 : y > top - 1.2) || Math.hypot(x, y - (top - HIGH / 2)) < HOLE + 0.6; N.t = 0; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; N.hit = 0;
    if (ok) { N.s = 'gone'; N.n++; N.again = 0; fx.burst('star', q0, { size: 1.3, n: 14 }); sound.play('chime', { n: N.n }); sound.play('gust', { at: q0 }); H.crumb.glad = 1.4; squeak(3); for (const k of K) k.mood = 'surprised'; return; }
    boing(q0); oops('net'); N.hit = 1; fx.burst('dust', q0, { size: 1.2 }); H.crumb.glad = 1.5; whee(); S.y = Math.max(S.y, SEA + 5); S.pitch = 0.6; A.up = 1; S.whirl = 0.001; N.s = 'gone'; if (brave && N.again < 2) { N.again++; } else N.n++; for (const k of K) k.mood = 'surprised';
  }
  /* where the two hold it */
  function hands(dt, w, kind) {
    if (A.up > 0) { A.up -= dt; S.y += 17 * dt * Math.min(1, A.up * 2); } const i = clamp(Math.round(N.at), 2, w.n - 3), dx = w.X[i + 2] - w.X[i - 2], dz = w.Z[i + 2] - w.Z[i - 2], l = Math.hypot(dx, dz) || 1, top = SEA + (N.s === 'come' ? TOPS[kind] : 26), gone = N.s === 'gone'; N.top = N.top === undefined ? top : ease(N.top, top, 2.6, dt);
    for (const k of K) {
      const s = k.side, p = k.p; if (!gone) { k.gx = w.X[i] - dz / l * HALF * s; k.gz = w.Z[i] + dx / l * HALF * s; k.gy = N.top - 0.6; } else { k.gx = p.x - dx / l * 14 + s * 4 * Math.sin(N.t * 8); k.gz = p.z - dz / l * 14; k.gy = N.top + 2; }
      const d = Math.hypot(p.x - k.gx, p.z - k.gz), y0 = p.yaw; k.t += dt; kit.steer(p, k.gx, k.gy, k.gz, N.s === 'set' ? 46 : 20, 4.5, dt); if (!gone && d < 14) { p.yaw = y0 + clamp(turnTo(y0, Math.atan2(dx, dz)) * 5, -3.4, 3.4) * dt; p.roll *= 0.8; p.turn *= 0.5; } p.glide *= 0.9; k.mood = gone ? 'surprised' : 'cross'; p.spin = 0; p.look = p.lookUp = 0; k.qx = S.x; k.qz = S.z; k.qy = S.y; k.len = clamp(Math.hypot(S.x - p.x, S.z - p.z) - 4, 10, 40); k.beam = 0.4; show(k, dt); const c = dragon.spot(k.d, 'claws').p, e = s < 0 ? net.l : net.r; e[0] = c[0]; e[1] = c[1] - 0.2; e[2] = c[2];
    }
    const wide = Math.hypot(net.l[0] - net.r[0], net.l[2] - net.r[2]); net.on = N.unroll > 0.02; net.high = HIGH * N.unroll; net.sag = clamp((34 - wide) * 0.10, 0.4, 5); const b = N.hit ? 5 * Math.exp(-N.t * 3) * Math.cos(N.t * 14) : 0, v = N.s === 'set' ? 4 : 1.4; net.bill[0] = ease(net.bill[0], dx / l * (v + b), 6, dt); net.bill[1] = 0; net.bill[2] = ease(net.bill[2], dz / l * (v + b), 6, dt); net.wrap = net.open = 0; if (N.s === 'set' && wide > 60) net.on = false;
  }
  /* which way is free: a road of little lights that dips under it, climbs over it or leads through the hole, and the arrow */
  function signs(w, kind) {
    const i = clamp(Math.round(N.at), 0, w.n - 1), y = SEA + (kind === 'under' ? 5.5 : kind === 'over' ? 18 : 10); goalAt[0] = w.X[i]; goalAt[1] = y - 3; goalAt[2] = w.Z[i]; kit.ui.arrow(goalAt); if (kit.brave) return;
    for (let e = 0; e < 9; e++) { const u = e / 8, k = clamp(Math.round(lerp(A.i + 4, i + 12, u)), 0, w.n - 1), p = PTS[e]; p[0] = w.X[k]; p[2] = w.Z[k]; p[1] = lerp(S.y + 1.2, y + 1.2, sst(0, 0.55, u)); } fx.trail(PTS, GOLD, 1); q0[0] = w.X[i]; q0[1] = y + 0.5; q0[2] = w.Z[i]; fx.glow(q0, kind === 'hole' ? 5 : 4, kind === 'hole' ? HEMP : GOLD, 0.5 + 0.25 * Math.sin(S.t * 6));
  }

  /* the third time you are through, and they want to turn round. Both. To the same side */
  function rest() { N.s = 'end'; N.step = 'free'; net.on = false; seat(); net.open = 1; }
  function seat() { const M = fly.middle; net.mid[0] = BEACH[0]; net.mid[2] = BEACH[2]; net.mid[1] = 0; N.seat = Math.atan2(BEACH[0] - 26, BEACH[2] - 27) + 0; }
  function finale() {
    N.s = 'end'; N.step = 'film'; N.t = 0; A.film = true; H.filming = true; kit.tell({ k: 'wrap' }); seat(); const e = N.seat, f = [-Math.sin(e), -Math.cos(e)], r = [Math.cos(e), -Math.sin(e)], g = fly.floor(BEACH[0], BEACH[2]), place = (a, b, y) => [BEACH[0] + f[0] * a + r[0] * b, g + y, BEACH[2] + f[1] * a + r[1] * b], P = place(14, 6.5, 5), yaw = Math.atan2(P[0] - BEACH[0], P[2] - BEACH[2]); let fell = false, n = 0;
    net.wrap = 0.35; const over = () => { A.film = false; H.filming = false; H.feel(); if (N.step === 'film') { N.step = 'ask'; N.t = 0; } net.wrap = 1; net.spin = 0; net.mid[1] = 0; net.on = net.open < 1; };
    SPK.scene.play({ gone: over, shots: [
      { secs: 3.0, soft: 0.4, cam: (t, u, asp) => { const T = H.tallOf(asp), c = place(22 + 9 * T, -4, 5); return { pos: c, at: [lerp(BEACH[0], net.mid[0], 0.6), g + 2.5 + net.mid[1] * 0.75, lerp(BEACH[2], net.mid[2], 0.6)], fov: 50 + 12 * T }; }, cues: [[0.1, k => { if (!k) { sound.play('hey', { n: 0, at: BEACH }); sound.play('gust', { at: BEACH }); } }], [0.7, k => { if (!k) sound.play('hey', { n: 1, at: BEACH }); }]],
        step(t, dt) { const u = clamp(t / 1.75, 0, 1), b = t > 1.75 ? Math.abs(Math.sin((t - 1.75) * 6.5)) * 2.2 * Math.exp(-(t - 1.75) * 3.2) : 0; seat(); net.mid[0] += (1 - u) * (r[0] * 13 - f[0] * 12); net.mid[2] += (1 - u) * (r[1] * 13 - f[1] * 12); net.mid[1] = 15 * (1 - u * u) + b; net.wrap = sst(-0.4, 1.2, t); net.spin = -7 * (1 - sst(0, 2.1, t)) * 2.2; net.on = true; net.open = 0; for (const k of K) k.mood = 'surprised'; ball(dt, t); for (const k of K) { const a = net.spin, x = k.d.pose.x - net.mid[0], z = k.d.pose.z - net.mid[2]; k.d.pose.yaw += a; k.d.pose.x = net.mid[0] + x * Math.cos(a) + z * Math.sin(a); k.d.pose.z = net.mid[2] - x * Math.sin(a) + z * Math.cos(a); k.d.pose.fold = lerp(0.2, 1, sst(0.6, 1.7, t)); }
          if (!fell && t > 1.75) { fell = true; fx.burst('dust', place(0, 0, 0.4), { size: 2.6, n: 16 }); sound.play('land', { at: BEACH }); boing(place(0, 0, 2)); fly.cam.shake = 0.6; } H.pose({ x: P[0] - f[0] * 5, y: P[1] + 6, z: P[2] - f[1] * 5, yaw, legs: 1, fold: 0, beat: 1 }); } },
      { secs: 4.4, soft: 0.8, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: place(11.5 + 5 * T - 1.4 * u, 1.2, 3.6), at: place(0, 0, 3.0), fov: 40 + 12 * T }; }, say: [0.5, 'Bramble', 'Nobody ... gets ... us ... out.'], cues: [[3.6, k => { if (!k) sound.play('huff', { at: BEACH }); }]],
        step(t, dt) { seat(); net.wrap = 1; net.spin = 0; net.mid[1] = 0.05 * Math.abs(Math.sin(t * 5)) * sst(1, 0, t); for (const k of K) k.mood = t < 0.6 ? 'surprised' : t > 3 ? 'sad' : 'cross'; ball(dt, t); if (t > n * 0.7 && t < 2.4) { n++; fx.burst('star', place(0.5, n % 2 ? 2 : -2, 7), { size: 0.8, n: 3 }); } H.pose({ x: P[0], y: P[1], z: P[2], yaw, legs: 1, fold: 0, beat: 1 }); } },
    ] }, over);
  }
  /* Crumb looks at them, looks at you, and takes hold of the one string that sticks out. The button pulses: shall he? (After a while he does it by himself) */
  const HOLDS = { at: [0, 0, 0], r: 12.5, up: 1.5 }; function after(dt) {
    N.t += dt; const t = N.t, b = H.crumb, e = N.seat, f0 = -Math.sin(e), f1 = -Math.cos(e), r0 = Math.cos(e), r1 = -Math.sin(e), me = mine(); if (N.step === 'film') return; ball(dt, t); if (net.open > 0) { net.open = Math.min(1, net.open + dt * 0.9); net.k = 1 - sst(0.4, 1, (N.po = (N.po || 0) + dt * 0.4)); if (net.k <= 0) net.on = false; }
    HOLDS.at[0] = BEACH[0]; HOLDS.at[1] = fly.floor(BEACH[0], BEACH[2]) + 2; HOLDS.at[2] = BEACH[2]; if (N.step !== 'back') fly.anchor = HOLDS; const gx = BEACH[0] + f0 * 5.4 + r0 * 3.4, gz = BEACH[2] + f1 * 5.4 + r1 * 3.4;
    if (N.step === 'ask') { if (!N.down && t > 0.25) { N.down = true; b.at = 'down'; b.t = 0; b.hopped = -1; b.from = [b.p.x, b.p.y, b.p.z]; b.gx = gx; b.gz = gz; b.still = 1; squeak(1); } const c = N.down && b.t > 1; if (c && !N.asked) { N.asked = true; SPK.scene.say('Crumb', 'Shall I?'); squeak(2); } if (c) { b.d.pose.yaw = Math.atan2(b.p.x - S.x, b.p.z - S.z) + 0.6 * Math.sin(b.t * 2.2); b.mood = 'happy'; } kit.ui.pulse('power', !!(c && S.breath === 0)); if ((c && (S.breath > 0.3 || fly.input.power)) || t > 7.5 || (N.pulled && c)) pull(true); }
    else if (N.step === 'free') { if (t > 1.3 && !N.said) { N.said = true; SPK.scene.say('Thud', 'Thank you.'); K[1].mood = 'happy'; K[0].mood = 'calm'; } if (t > 3.3) { N.step = 'back'; fly.anchor = null; H.hop(b.on === 'mate' && kit.mate ? 'mate' : 'me'); } }
    else if (N.step === 'back' && b.at === 'back' && !N.done) { N.done = true; kit.actDone(); }
  }
  function pull(tell) {
    if (N.step !== 'ask' || net.open > 0) return; N.step = 'free'; N.t = 0; net.open = 0.001; N.po = 0; if (tell) kit.tell({ k: 'pull' }); kit.ui.pulse('power', false); for (let i = 0; i < 4; i++) { q0[0] = BEACH[0] + 3 * Math.sin(i * 1.6); q0[1] = fly.floor(BEACH[0], BEACH[2]) + 2.5 + i * 0.5; q0[2] = BEACH[2] + 3 * Math.cos(i * 1.6); fx.burst('pop', q0, { size: 1 }); sound.play('pop', { n: i, at: q0 }); } squeak(3); H.crumb.glad = 3; for (const k of K) { k.mood = 'surprised'; k.jaw = 1; }
  }
  /* they are too ashamed to go home: afterwards they sit at the edge of the meadow and look on (the film at the end shows them) */
  home.sit = false; home.k = () => K;
  home.peep = function (dt, x, z, yaw, look, t) { const c = Math.cos(yaw), s = Math.sin(yaw); for (const k of K) { if (!H.guards.includes(k.g)) return; const q = k.d.pose, a = k.side * 2.6; q.x = x + c * a; q.z = z - s * a; q.y = fly.floor(q.x, q.z) + 0.02; q.yaw = yaw; q.pitch = q.roll = q.turn = q.glide = q.flap = q.legs = q.walkAmt = 0; q.fold = 1; q.sit = 0.6; q.t = S.t + k.i * 3; q.lookYaw = look; q.lookPitch = -0.1; q.scale = 1.22; const m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; q.jaw = Math.max(0.05, m); q.mood = 'happy'; q.moodK = 1; k.d.shown = true; k.g.lamp.shown = false; } };
  home.peek = (t, M) => { const u = sst(2.7, 3.7, t); home.peep(0, M[0] + 9.5 - 4.5 * u + 3, M[1] - 7 , PI + 0.55, 0.3 * Math.sin(t * 1.5), t); };
  /* to begin at act 3 or 4: Crumb already sits on your back, the guards are in the air behind you */
  home.late = function (from) {
    const n = H.net, b = H.crumb, N0 = H.NEST; n.melt = [1, 1, 1, 1]; n.gone = 1; n.shown = false; H.nest.shown = true; b.at = 'back'; b.t = 0; b.on = kit.mate && !two.host ? 'mate' : 'me'; b.squeak = 3; story.count = 4; const x = from > 2 ? 74 : N0[0] + (kit.mate ? (two.host ? -7 : 7) : 0), z = from > 2 ? 32 + (kit.mate && !two.host ? 8 : 0) : N0[1] - 12, y = from > 2 ? SEA + 8 : H.top + 9;
    Object.assign(S, { mode: 'fly', x, y, z, yaw: from > 2 ? 1.4 : 0.6, pitch: 0, roll: 0, speed: 13, fold: 0, legs: 1, glide: 0.5, slow: 0, lift: 0 }); fly.cam.snap = true; for (const g of H.guards) { g.p = kit.pilot(from > 2 ? x + 26 : g.x, from > 2 ? y + 7 : g.y + 6, from > 2 ? z + (g.i ? 7 : -7) : g.z, g.body); g.gone = true; } if (H.friend) { const p = H.friend.p; p.x = x + 13; p.y = y + 4; p.z = z + 8; } if (from > 2) acts.done.flight = 1; home.tumbles = from > 2 ? 1 : 0; story.phase = 'home'; story.clock = 0;
  };
  acts.about[2] = { feat: ['wing', 'Not one tumble on the way'], brave: ['lantern', 'Never once in the light'] };
})();
