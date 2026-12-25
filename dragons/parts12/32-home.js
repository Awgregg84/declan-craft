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
  const L = SEA + 7, ROUTE = [[-46, L + 6, 40], [-72, L + 2, 54], [-90, L, 78], [-107, L, 81], [-116, L, 68], [-106, L, 55], [-86.7, L, 41.6], [-64, L, 30], [-36, L, 28], [-8, L, 32], [9, L, 54], [16, L, 92], [20, L, 130], [44, L, 148], [74, L, 130], [100, L, 106], [122, L, 84], [118, L, 60], [104, L, 41], [80, L, 33], [54, L, 26], [28, L, 23], [6, L, 23], [-7, L, 29], [-8, L, 39], [2, L, 46], [16, L, 53]];
  const FALL = [-86.7, 41.6], ARCH = { at: [16, SEA, 92], yaw: Math.atan2(-11, -76), wide: 12, high: 20 }, TRUNKS = { at: [80, SEA, 33], yaw: Math.atan2(48, 13), wide: 12, high: 18 };

  /* ---------- where you have been: the guards come after you on your own way, so they come through everything you came through ---------- */
  const TN = 160, TX = new Float32Array(TN), TY = new Float32Array(TN), TZ = new Float32Array(TN); let tn = 0, tt = 0;
  const trace = dt => { tt += dt; if (tn && tt < 0.1) return; tt = tn ? tt - 0.1 : 0; const k = tn++ % TN; TX[k] = S.x; TY[k] = S.y; TZ[k] = S.z; }, been = (secs, o) => { const q = Math.max(0, tn - 1 - (secs - tt) / 0.1), a = Math.floor(q), k = q - a, i = Math.max(a, tn - TN + 1, 0) % TN, j = Math.min(Math.max(a + 1, tn - TN + 1, 0), tn - 1) % TN; o[0] = lerp(TX[i], TX[j], k); o[1] = lerp(TY[i], TY[j], k); o[2] = lerp(TZ[i], TZ[j], k); return o; };

  /* ---------- the two guards in the air ---------- */
  let K = [], A = null; Object.defineProperty(home, 'A', { get: () => A }); const q0 = [0, 0, 0], q1 = [0, 0, 0], q2 = [0, 0, 0], up3 = [0, 0, 0];
  function wake() {   // they leave their rocks (or come back: somebody's mother has been told)
    K = H.guards.map(g => { const p = g.p || kit.pilot(g.x, g.y, g.z, g.body); if (!g.p) p.vy = 9; p.face = null; g.gone = true; g.p = null; g.leave = undefined; g.d.shown = true; g.lamp.shown = true; const q = g.d.pose; q.sit = q.walkAmt = 0; q.hug = 0; return { g, i: g.i, d: g.d, p, side: g.i ? 1 : -1, mode: 'chase', t: 0, sweep: 0, w: 14, qx: g.x, qz: g.z, dir: [0, 0, -1], from: [g.x, g.y, g.z], col: LAMPLIGHT.slice(), red: 0, out: 0, daze: 0, how: '', yaw: p.yaw, back: 0, astray: 0, mood: 'cross', jaw: 0, len: 44, touch: 9 }; });
  }
  const mouthOf = k => (k.i ? 'Thud' : 'Bramble');
  /* where the lantern hangs and where it shines. k.qx, k.qz: the spot on the water (or whoever is being looked at) */
  function lantern(k, dt) {
    const m = dragon.spot(k.d, 'mouth'), l = k.g.lamp, d = k.dir; l.shown = true; l.at[0] = m.p[0] - m.f[0] * 0.28; l.at[1] = m.p[1] + 0.03; l.at[2] = m.p[2] - m.f[2] * 0.28; const ty = k.qy === undefined ? SEA : k.qy, x = k.qx - l.at[0], y = ty - l.at[1] + 0.9, z = k.qz - l.at[2], n = Math.hypot(x, y, z) || 1, e = 1 - Math.exp(-9 * dt); d[0] += (x / n - d[0]) * e; d[1] += (y / n - d[1]) * e; d[2] += (z / n - d[2]) * e; const u = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= u; d[1] /= u; d[2] /= u;
    l.dir = d; k.out = Math.max(0, k.out - dt); const on = k.out > 0 || k.fish ? 0 : 1; l.glow = ease(l.glow, on, 8, dt); k.from[0] = l.at[0] + d[0] * 0.55; k.from[1] = l.at[1] - 0.88 + d[1] * 0.55; k.from[2] = l.at[2] + d[2] * 0.55; for (let i = 0; i < 3; i++) k.col[i] = LAMPLIGHT[i] + (ALARM[i] - LAMPLIGHT[i]) * k.red; if (k.flare > 0) { k.flare -= dt; fx.glow(k.from, 4 + 3 * Math.sin(k.flare * 9), kit.WARM, 0.8 * Math.min(1, k.flare)); } if (l.glow < 0.1) return; SPK.light(k.from, 13, k.col, 0.9 * l.glow);
    fx.cone(k.from, d, k.len, 0.13, k.col, (k.beam === undefined ? 0.8 : k.beam) * l.glow); if (ty === SEA) { q2[0] = k.qx; q2[1] = Math.max(SEA, fly.floor(k.qx, k.qz)) + 0.4; q2[2] = k.qz; fx.glow(q2, 5.5, k.col, 0.34 * l.glow); }
  }
  /* how far off the middle of the beam a place is: below 1 it is in the light */
  const inLight = (k, x, y, z) => { const f = k.from, d = k.dir, a = (x - f[0]) * d[0] + (y - f[1]) * d[1] + (z - f[2]) * d[2]; if (a <= 0 || a > k.len) return 9; return Math.hypot(x - f[0] - a * d[0], y - f[1] - a * d[1], z - f[2] - a * d[2]) / (a * 0.13 + 0.5); };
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
    const b = acts.now && acts.now.id === 'net' ? -24 : 13;   // (not in front of the net)
    kit.steer(p, S.x - c * 15 - s * b, S.y + 5 + 1.4 * Math.sin(f.t * 0.8), S.z + s * 15 - c * b, Math.max(24, S.speed + 11), 2.2, dt); kit.put(f.d, p, 1); f.d.pose.mood = 'happy'; f.d.pose.moodK = 0.8; f.d.pose.sit = 0;
  }

  /* ---------- the way holds you. easy: softly from the side and up and down, and a dragon without a thumb on its stick finds the way alone. brave: only just before a narrow place ---------- */
  let idle = 0; function hold(dt, w, y, k, free) {
    const j = Math.min(w.n - 1, A.i + 3), i = Math.max(0, j - 3), dx = w.X[j] - w.X[i], dz = w.Z[j] - w.Z[i], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, off = (S.x - w.X[A.i]) * nx + (S.z - w.Z[A.i]) * nz; A.off = off; if (S.mode !== 'fly') return; const I = fly.input;
    const far_ = Math.abs(off) - free, v = far_ > 0 ? Math.min(9, far_ * 1.4) * k * -Math.sign(off) : 0; A.push = ease(A.push || 0, v, 4, dt); S.x += nx * A.push * dt; S.z += nz * A.push * dt; const dy = y - S.y, h = Math.abs(dy) > 1.5 ? clamp((dy - Math.sign(dy) * 1.5) * 1.1, -8, 8) * k : 0; A.lift = ease(A.lift || 0, h, 4, dt); S.y = Math.max(S.y + A.lift * dt, fly.floor(S.x, S.z) + 0.8);
    idle = A.sn ? 9 : Math.hypot(I.x, I.y) < 0.12 ? idle + dt : 0; if (idle > (kit.brave ? 5 : 0.8)) { const m = Math.min(w.n - 1, A.i + 15), to = turnTo(S.yaw, Math.atan2(S.x - w.X[m], S.z - w.Z[m])); S.turn += (clamp(-to * 1.7, -1, 1) - S.turn) * (1 - Math.exp(-11 * dt)); }
  }
  /* the lights that show the way: they lie on it */
  const PTS = Array.from({ length: 9 }, () => [0, 0, 0]), goalAt = [0, 0, 0]; function lead(w, y) {
    const m = Math.min(w.n - 1, A.i + 34); goalAt[0] = w.X[m]; goalAt[1] = y - 3; goalAt[2] = w.Z[m]; kit.ui.arrow(goalAt); if (kit.brave) return; for (let e = 0; e < 9; e++) { const u = e / 8, k = Math.min(w.n - 1, A.i + 5 + Math.round(u * 46)), p = PTS[e]; p[0] = w.X[k]; p[1] = lerp(S.y + 1, y + 1.5, Math.min(1, u * 1.6)); p[2] = w.Z[k]; } fx.trail(PTS, GOLD, 1);
  }
  /* what is mine again when an act is over */
  function tidy() { fly.dive = true; fly.gift = GIFTS[S.tribe][0]; fly.anchor = null; S.aim = null; S.near = false; kit.ui.pulse('power', false); kit.ui.pulse('slow', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); if (H.filming) H.filming = false; }
  /* a wobble: your dragon is blown about a little and laughs it off */
  let wob = 9, wobWas = 0; function wobble(dt) { if (wob > 1.6) return; wob += dt; const a = 0.75 * Math.sin(wob * 11) * Math.exp(-wob * 2.2); S.roll += a - wobWas; wobWas = wob > 1.6 ? 0 : a; }
  function whee() { wob = 0; wobWas = 0; const b = H.crumb; if (mine()) { b.glad = 1.6; squeak(3); if ((A.whee = (A.whee || 0) + 1) < 3) SPK.scene.say('Crumb', 'Whee!'); } }
  const oops = why => { A.tumbles = (A.tumbles || 0) + 1; home.tumbles++; home.why = why; };

  /* ================================================= act 3: the flight ================================================= */
  const JOKE = { fish: ['He has a fish in his lamp!', 'Hello, fish.'], gull: ['A gull on his nose!', 'Shoo! Shoo!'] };
  const flight = acts.add(2, { id: 'flight',
    start() {
      kit.reach(2); home.tumbles = 0; home.lit = false; round = 0; idle = 0; tn = 0; tt = 0; wob = 9; fishAt.t = 0; const f = 9, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...ROUTE]);
      A = { w, i: 0, t: 0, gates: [['fall', FALL[0], FALL[1]], ['arch', ARCH.at[0], ARCH.at[2]], ['trunks', TRUNKS.at[0], TRUNKS.at[2]]].map(([k, x, z]) => ({ k, i: near(w, x, z, 0, w.n), done: false })), gap: 2.1, next: kit.brave ? 1 : 1.5, turn: 0, joke: '', film: false, done: false, wait: 0, calm: 0, hop: 0, spark: 0 };
      wake(); fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.25, 0.4); SPK.music.play('battle'); sound.play('horn', { at: K[0].from }); sound.play('takeoff', { at: K[1].from }); kit.ui.pulse('power', false);
    },
    step(dt, t) {
      A.t = t; const w = A.w, brave = kit.brave, at = s => t > s && t - dt <= s; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (at(3.0)) once('mother', 'Bramble', 'Mother says: catch them!'); if (at(6.4) && brave) kit.ui.say('Keep out of their light!', 3600);
      crumb(dt, A.sn ? A.sn.spit > 0 : !A.joke || A.joke === 'stuck'); pal(dt); wobble(dt); if (A.film) { for (const k of K) if (!k.film) chase(k, dt); return; }
      A.i = near(w, S.x, S.z, A.i, A.i + 26); if ((A.look = (A.look || 0) - dt) < 0) { A.look = 0.7; const j = near(w, S.x, S.z, A.i, Math.min(w.n, A.i + 110)); if (j > A.i + 26 && Math.hypot(w.X[j] - S.x, w.Z[j] - S.z) < 9) A.i = j; }   // (a short cut is allowed)
      const g = A.gates.find(q => !q.done), to = g ? g.i - A.i : 99, close = sst(34, 16, to), y = L + (g && A.i < 40 ? 0 : 0) + (A.i < 40 ? 6 * (1 - A.i / 40) : 0); hold(dt, w, y, A.sn ? 1.2 : brave ? 0.55 * close : 0.7 + 0.8 * close, brave ? 3 : 5 - 3.4 * close); rock(ARCH, dt); rock(TRUNKS, dt);
      if ((S.mode === 'fly' || S.mode === 'tumble') && !A.sn) lead(w, y); if (g && A.i >= g.i + 2) { g.done = true; passed(g.k); }
      light(dt); for (const k of K) chase(k, dt); joking(dt); swap(dt);
      if ((A.i >= w.n - 8 && !A.joke || A.i >= w.n - 1) && !A.done) { A.done = true; kit.tell({ k: 'end' }); } if (A.done) { A.wait += dt; if (!kit.mate || A.theirs || A.wait > 16) kit.actDone(); } else if (t > 130) kit.actDone();   // (somebody who flies wherever it likes: the story goes on all the same)
    },
    stop() { if (A && A.film) SPK.scene.stop(); if (A && !home.lit && kit.brave && A.i > A.w.n * 0.8) kit.feat(); tidy(); },
    share: () => ({ c: (H.crumb.on === 'mate') === two.host ? 1 : 0, b: S.breath > 0 ? 1 : 0 }),   // (c: 0 Crumb rides with the host, 1 with the guest)
    heard(v) { const b = H.crumb; if (!v || !b) return; const on = (v.c === 1) === two.host ? 'mate' : 'me'; if (!two.host && b.on !== on && b.at !== 'hop') H.hop(on); if (b.at === 'net') H.hop(on); },
    news(m) { if (m.k === 'end') A.theirs = true; else if (m.k === 'beam' && !mine()) A.help = 2.2; else if (m.k === 'hop' && H.crumb.at !== 'hop') H.hop((m.c === 1) === two.host ? 'mate' : 'me'); },
    alone() { A.theirs = true; } });

  /* a narrow place is behind you */
  function passed(k) {
    if (A.sn) melted();
    q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; fx.burst('star', q0, { size: 1.2, n: 12 }); sound.play('chime', { n: k === 'fall' ? 1 : k === 'arch' ? 2 : 3 });
    if (k === 'fall') { if (Math.hypot(S.x - FALL[0], S.z - FALL[1]) < 13 && S.y < SEA + 22) { fx.burst('splash', q0, { size: 2.4, n: 26 }); fx.burst('steam', q0, { size: 2, n: 8 }); sound.play('splash', { at: q0 }); } squeak(3); H.crumb.glad = 1.5; A.joke = 'wait'; A.jt = 0; A.which = 'fish'; } else if (k === 'arch') stuck(); else { A.joke = 'wait'; A.jt = 0; A.which = 'gull'; }
  }
  /* the legs and the back of an arch are hard: whoever flies against them is turned away, bonk */
  function rock(a, dt) {
    const dx = S.x - a.at[0], dz = S.z - a.at[2], c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = dx * c - dz * s, z = dx * s + dz * c, y = S.y - SEA; if (Math.abs(z) > 5 || S.mode !== 'fly' || Math.abs(x) > a.wide + 13 || y > a.high + 11) return; let px = 0, py = 0;
    if (Math.abs(x) > a.wide - 3 && y < a.high) px = (Math.abs(x) < a.wide + 4 ? -1 : 1) * Math.sign(x); else if (y > a.high - 3 && Math.abs(x) < a.wide + 5) py = y < a.high + 4 ? -1 : 1; else return; S.x += px * c * 11 * dt; S.z -= px * s * 11 * dt; S.y += py * 13 * dt;
    if (S.t - (A.bonk || -9) > 2.5) { A.bonk = S.t; q0[0] = S.x; q0[1] = S.y + 2; q0[2] = S.z; fx.burst('star', q0, { size: 1, n: 8 }); fx.burst('dust', q0, { size: 1 }); boing(q0); whee(); oops('rock'); }
  }

  /* the beams. Most of the time they glide over the water left and right of you; now and then one of them comes across. It follows where you WERE, so whoever turns away is out of it */
  function light(dt) {
    const brave = kit.brave, hid = S.hide > 0.5, n = kit.mate && kit.mate.n.seen ? kit.mate.n : null; A.calm = Math.max(0, A.calm - dt); A.help = Math.max(0, (A.help || 0) - dt); const g = A.gates.find(q => !q.done); if (!A.joke && A.t > 3 && !(A.next < 0.1 && g && g.i - A.i < (brave ? 24 : 28) && g.i > A.i)) A.next -= dt;   // (not just before a narrow place)
    if (S.tribe === 'rain') { A.veil = fly.input.slow ? 3 : Math.max(0, (A.veil || 0) - dt); if (A.veil > 0 && !fly.input.slow && S.breath === 0) S.hide = Math.min(1, S.hide + 3.8 * dt); }   // (one tap on Hide lasts for three seconds: hiding and steering at once is too much for small hands)
   
    const own = S.breath > 0.3 && !mine(), his = n && n.breath > 0.02 && mine() && Math.hypot(n.x - S.x, n.z - S.z) < 90; for (const k of K) if (own || his) { k.astray = 3.4; k.who = own ? S : n; }
    if (A.next <= 0) { const free = k => k.mode === 'chase' && !(k.astray > 0), k = free(K[A.turn % 2]) ? K[A.turn % 2] : K[1 - A.turn % 2]; if (!free(k)) A.next = 0.2; else { A.turn++; A.next = brave ? (A.gap < 1.3 ? 2.6 : 3.4) : 6.5; k.sweep = brave ? 1.9 : 2.4; k.way = k.side; sound.play(k.i ? 'grunt' : 'hey', { n: k.i, at: k.from }); if (mine()) { squeak(2); kit.tell({ k: 'beam' }); } } }
    let q = 9, by = null; for (const k of K) { const e = k.mode === 'chase' && k.out <= 0 && !(k.astray > 0) && !hid ? inLight(k, S.x, S.y + 1.4, S.z) : 9; k.red = ease(k.red, e < 1.25 ? 1 : 0, 6, dt); if (e < q) { q = e; by = k; } }
    const lit = q < 1 && S.mode === 'fly' && A.calm <= 0; A.lit = lit ? (A.lit || 0) + dt : Math.max(0, (A.lit || 0) - 2 * dt); if (lit && A.lit > 0.6) home.lit = true;   // (a brush with it does not count)
    if (lit) { q0[0] = S.x; q0[1] = S.y + 4; q0[2] = S.z; SPK.light(q0, 16, by.col, 1.2); }
    if (A.lit > (brave ? 0.85 : 0.5)) { A.lit = 0; A.calm = brave ? 5 : 6; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; up3[0] = by.dir[0]; up3[1] = 0.1; up3[2] = by.dir[2]; fx.burst('wind', q0, { size: 1.5, dir: up3 }); sound.play('gust', { at: by.from }); by.jaw = 1; fly.cam.shake = 0.5; if (brave) { oops('beam'); sound.play('tumble'); q1[0] = S.x + by.dir[0] * 9 + Math.cos(S.yaw) * 3; q1[1] = S.y; q1[2] = S.z + by.dir[2] * 9; fly.tumble(by.from); A.gap = 2.1; } whee(); }
    const rain = S.tribe === 'rain', soon = !brave && K.some(k => k.sweep > 0.7) && !A.joke; kit.ui.pulse('slow', !!(rain && soon && mine())); if (hid && !A.joke) { if ((A.gone = (A.gone || 0) + dt) > 0.7 && !A.lost) { A.lost = true; once('where', 'Bramble', 'Where did they go?'); once('who', 'Thud', 'Who?'); } } else A.gone = 0;
    A.gap = clamp(A.gap + dt * (brave ? (S.speed > 19 ? 0.35 : -0.08) : 0), 1.0, 2.2); kit.ui.pulse('flap', brave && A.gap < 1.25 && S.speed < 18); const c = kit.mate && !mine() && A.help > 0; kit.ui.pulse('power', !!((c || ((!brave || A.sn) && A.can)) && S.breath === 0));
  }

  /* how a guard flies: behind you; past you and backwards in front of you (while something funny happens to it); or it falls back again */
  function chase(k, dt) {
    const p = k.p, c = Math.cos(S.yaw), s = Math.sin(S.yaw), side = k.side; k.t += dt; k.astray = Math.max(0, k.astray - dt); let ox = 0, oy = 0, oz = 0, top = 27, kk = 2.4;
    if (k.mode === 'chase') {
      been(Math.max(0.3, A.gap - 0.8) + 0.25 * k.i, q0); been(Math.max(0, A.gap - 1.15), q1);   // (it lags by 0.8 s: see kit.steer)
      const dx = q1[0] - q0[0], dz = q1[2] - q0[2], n = Math.hypot(dx, dz) || 1, w = 6 * side; ox = q0[0] - dz / n * w; oz = q0[2] + dx / n * w; oy = q0[1] + 5.5 + 1.2 * Math.sin(k.t * 1.3 + k.i * 2); const d = Math.hypot(p.x - S.x, p.z - S.z); top = d > 45 ? 40 : 28; p.look = 0.12 * Math.sin(k.t * 2.1 + k.i); k.mood = 'cross'; k.yaw = p.yaw;
    } else if (k.mode === 'over') { const f = 13 + 0.8 * S.speed; ox = S.x - s * f + c * side * 5.8; oz = S.z - c * f - s * side * 5.8; oy = S.y + 4.2 + 0.7 * Math.sin(k.t * 2.3 + k.i * 2); top = 44; kk = 3.2; }
    else if (k.mode === 'drop') { ox = S.x + s * 26 + c * side * 17; oz = S.z + c * 26 - s * side * 17; oy = S.y + 11; top = 24; if ((p.x - S.x) * s + (p.z - S.z) * c > 12 || k.t > 5) { k.mode = 'chase'; k.t = 0; } }
    else if (k.mode === 'snow') { const f = 9.5 - 0.8 * S.speed, bump_ = A.sn ? A.sn.crash : 0, x = side * lerp(5.6, 1.7, bump_) + (kit.brave && A.sn ? 6.5 * Math.sin(A.sn.t * 1.15) * (1 - bump_) : 0); ox = S.x + s * f + c * x; oz = S.z + c * f - s * x; oy = S.y + 2.6 + 0.7 * Math.sin(k.t * 2.1 + k.i * 2); top = 44; kk = 3.2; k.sweep = 0; k.astray = 0; k.mood = 'cross'; }
    else if (k.mode === 'plug') { ox = p.x; oy = p.y; oz = p.z; if (k.t > 2.2) { k.mode = 'chase'; k.t = 0; boing([p.x, p.y, p.z]); } }
    const y0 = p.yaw; kit.steer(p, ox, oy, oz, top, kk, dt); H.offLens(p, 11); if (k.mode === 'over' || k.back > 0.01) { const ahead = -(p.x - S.x) * s - (p.z - S.z) * c; k.back = ease(k.back, k.mode === 'over' && ahead > 6 ? 1 : 0, 4, dt); const to = turnTo(y0, Math.atan2(p.x - SPK.cam[0], p.z - SPK.cam[2]) + 0.12 * Math.sin(k.t * 1.7 + k.i)); p.yaw = y0 + (k.back > 0.02 && k.mode === 'over' ? to * (1 - Math.exp(-6 * dt)) : turnTo(y0, p.yaw)); p.pitch = lerp(p.pitch, 0.34, k.back); p.roll *= 1 - 0.7 * k.back; p.turn *= 1 - k.back; p.glide *= 1 - k.back; k.ahead = ahead; }
    if (k.daze > 0) { p.spin = k.how === 'flash' || k.how === 'mud' ? (p.spin + dt * 7 * side) % (PI * 2) : 0.12 * Math.sin(k.t * 30); } else p.spin = ease(p.spin, 0, 6, dt);
    aim(k, dt); show(k, dt); if (k.mode === 'over') extras_(k);
  }
  /* where its lantern looks */
  function aim(k, dt) {
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw); k.sweep = Math.max(0, k.sweep - dt); let x, z, y = SEA, quick = 5; k.len = 46;
    if (k.astray > 0 && k.who) { x = k.who.x; z = k.who.z; y = k.who.y + 1; quick = 6; k.len = clamp(Math.hypot(x - k.p.x, z - k.p.z) + 6, 12, 60); }
    else if (k.mode === 'over') { x = S.x + 7 * Math.sin(k.t * 1.9 + k.i * 2) * c; z = S.z - 7 * Math.sin(k.t * 1.9 + k.i * 2) * s; y = S.y - 3; k.len = 15; }
    else { const lag = kit.brave ? 0.55 : 0.1; been(lag, q0); been(lag + 0.4, q1); const dx = q0[0] - q1[0], dz = q0[2] - q1[2], n = Math.hypot(dx, dz) || 1, hid = S.hide > 0.5, total = kit.brave ? 1.9 : 2.4, u = 1 - k.sweep / total; k.w = ease(k.w, hid ? 26 * Math.sin(k.t * 2.4 + k.i * 2) : k.sweep > 0 ? k.side * lerp(12, kit.brave ? -9 - 14 * sst(16, 8, n / 0.4) : -9, u) : k.side * (14 + 3 * Math.sin(k.t * 0.9 + k.i)), 7, dt); const v = Math.min(30, n / 0.4), f = lag * v + 19; x = q0[0] + dx / n * f - dz / n * k.w; z = q0[2] + dz / n * f + dx / n * k.w; }
    const e = 1 - Math.exp(-quick * dt); k.qx += (x - k.qx) * e; k.qz += (z - k.qz) * e; k.qy = y; k.beam = k.mode === 'over' ? 0.45 : 0.85;
  }

  /* ---------- the jokes in front of you: they shoot past, turn round to shine into your face, fly on backwards, and do not look where they are going ---------- */
  function joking(dt) {
    A.can = false; if (!A.joke && !A.snowed && A.gates[1].done && A.i > A.gates[1].i + 14 && A.i < A.gates[2].i - 90 && S.mode === 'fly') snow(); if (A.sn) { balls(dt); return; } if (!A.joke || A.joke === 'stuck') return; A.jt += dt; const t = A.jt, [a, b] = K; if (A.joke === 'wait') { if (t > 0.9) { A.joke = A.which; A.jt = 0; A.used = false; for (const k of K) { k.mode = 'over'; k.t = 0; k.sweep = 0; k.astray = 0; } sound.play('gust', { at: a.from }); } return; }
    const there = a.ahead > 9 && b.ahead > 9, J = JOKE[A.joke]; if (there && !A.told) { A.told = 0.001; SPK.scene.say('Crumb', J[0]); } if (!A.told) { if (t > 6) enough(); return; } const was = A.told; A.told += dt; const T = A.told, on = s => T > s && was <= s; if (on(2.3) && !A.used) SPK.scene.say(A.joke === 'fish' ? 'Thud' : 'Bramble', J[1]);
    A.can = T > 0.8 && T < 5 && !A.used; if (A.can) { if ((S.breath > 0.4 && (A.held = (A.held || 0) + dt) > 0.22) || (S.tribe === 'rain' && S.hide > 0.7)) react(); } if (T > (A.used ? A.used + 2.6 : 5.6)) enough();
  }
  /* ---------- "Snowball!" The way is easy here, so for once the camera looks back: your own dragon from the front, Crumb on its back, and the two behind you. Every tap on the button is a ball. The first is much too small, the second meets a nose, the third puts out both lanterns. Whoever does nothing sees it all the same. (Two children: whoever does not carry Crumb splashes with the tail) ---------- */
  const WHITE = [0.85, 0.95, 1.0], hit3 = [0, 0, 0];
  function snow() { A.snowed = true; A.joke = 'snow'; A.jt = 0; A.sn = { t: 0, n: 0, rest: 0, wait: 0, spit: 0, ball: null, crash: 0, end: 0, was: true, tries: 0, white: [0, 0] }; fly.gift = 'none'; for (const k of K) { k.mode = 'snow'; k.t = 0; } }
  function melted() { A.sn = null; fly.gift = GIFTS[S.tribe][0]; kit.ui.pulse('power', false); enough(); A.next = kit.brave ? 1.5 : 2.5; }
  function balls(dt) {
    const q = A.sn, me = mine(), press = !!fly.input.power, tap = press && !q.was; q.was = press; q.t += dt; q.rest -= dt; q.spit = Math.max(0, q.spit - dt); A.calm = 2; const ready = q.t > 1.5 && !q.ball && q.rest <= 0 && !q.end; if (q.t > 1.3 && !q.told) { q.told = true; if (me) { SPK.scene.say('Crumb', 'Snowball!'); squeak(1); } } if (ready) q.wait += dt; A.can = ready;
    if (ready && (tap || q.wait > (q.n ? 2.6 : 2.2))) {
      q.wait = 0; q.spit = 1.1; q.tries++; const big = q.n === 0 ? 0.35 : q.n === 1 ? 0.8 : 1.7, k = q.n < 2 ? K[0] : K[1]; q.ball = { t: 0, big, k, miss: 0, puff: q.n === 0 }; if (me) { const b = H.crumb; b.open = 0.8; squeak(3); } else { fly.cam.shake = 0.15; sound.play('splash', { at: [S.x, S.y, S.z], loud: 0.5 }); }
    }
    if (q.ball) {   // it leaves his mouth after a moment (he has to turn round first) and flies in a bow
      const b = q.ball, k = b.k, u = ((b.t += dt) - 0.35) / 0.62; if (u > 0) {
        const m = me ? H.crumb.p : S, s = Math.sin(S.yaw), c = Math.cos(S.yaw), x0 = m.x + s * 1.5, y0 = m.y + (me ? 1.4 : 0.5), z0 = m.z + c * 1.5, x = me && kit.brave && b.big < 1 ? S.x + s * 14 : k.from[0], z = me && kit.brave && b.big < 1 ? S.z + c * 14 : k.from[2], e = Math.min(1, u) * (b.puff ? 0.45 : 1); q0[0] = lerp(x0, x, e); q0[1] = lerp(y0, k.from[1] + 0.6, e) + 7.5 * e * (1 - e); q0[2] = lerp(z0, z, e);
        fx.glow(q0, 0.55 + 0.75 * b.big, WHITE, 0.95); if (Math.floor(b.t * 18) !== Math.floor((b.t - dt) * 18)) fx.burst(me ? 'snow' : 'drip', q0, { size: 0.3 + 0.3 * b.big, n: 2 });
        if (u >= 1) { q.ball = null; q.rest = 0.75; hit3[0] = q0[0]; hit3[1] = q0[1]; hit3[2] = q0[2]; land(q, b, me); }
      }
    }
    for (const k of K) if (q.white[k.i] > 0) { q.white[k.i] -= dt; const m = dragon.spot(k.d, 'mouth').p; hit3[0] = m[0]; hit3[1] = m[1] + 0.5; hit3[2] = m[2]; fx.glow(hit3, 1.35, WHITE, 0.6 * Math.min(1, q.white[k.i])); if (Math.floor(S.t * 7) !== Math.floor((S.t - dt) * 7)) fx.burst('snow', hit3, { size: 0.4, n: 1 }); }
    if (q.end) { q.end += dt; q.crash = sst(0.35, 0.8, q.end) * (1 - sst(1.3, 1.9, q.end)); if (q.end > 0.8 && !q.bonk) { q.bonk = true; hit3[0] = (K[0].p.x + K[1].p.x) / 2; hit3[1] = K[0].p.y + 4; hit3[2] = (K[0].p.z + K[1].p.z) / 2; boing(hit3); fx.burst('star', hit3, { size: 1.6, n: 14 }); SPK.scene.say('Thud', 'Who turned out the light?'); H.crumb.glad = 2.4; for (const k of K) k.jaw = 1; } if (q.end > 3.1) melted(); }
    else if (q.t > 15 || A.i > A.gates[2].i - 34) melted();
  }
  function land(q, b, me) {
    const k = b.k; if (b.puff) { fx.burst('snow', hit3, { size: 0.5, n: 5 }); sound.play('pop', { n: 3, at: hit3, loud: 0.4 }); H.crumb.mood = 'surprised'; q.n = 1; return; }
    const side = (k.p.x - S.x) * Math.cos(S.yaw) - (k.p.z - S.z) * Math.sin(S.yaw); if (kit.brave && me && b.big < 1 && Math.min(...K.map(o => Math.abs((o.p.x - S.x) * Math.cos(S.yaw) - (o.p.z - S.z) * Math.sin(S.yaw)))) > 3 && q.tries < 5) { fx.burst('snow', hit3, { size: 0.6, n: 6 }); k.mood = 'laugh'; sound.play('grunt', { n: k.i, at: k.from }); return; }   // (brave: they sway to and fro, and it only meets whoever is just in the middle)
    fx.burst(me ? 'snow' : 'splash', hit3, { size: 1 + b.big * 0.5, n: 16 }); sound.play(me ? 'freeze' : 'splash', { at: hit3 }); q.n++; k.jaw = 1;
    if (q.n === 2) { k.daze = 1.8; k.how = 'frost'; q.white[k.i] = 2.4; SPK.scene.say('Bramble', 'Brrr! My nose!'); H.crumb.glad = 1.6; }
    else { q.end = 0.001; fly.cam.shake = 0.35; for (const o of K) { o.out = 3.4; o.daze = 2.6; o.how = 'frost'; q.white[o.i] = 3; o.jaw = 1; } }
  }
  const SAYS = { fire: ['Thud', 'Oh! Nice and warm!'], frost: ['Bramble', 'Brrr! My nose!'], flash: ['Thud', 'I see stars!'], venom: ['Bramble', 'Eww! Sticky!'], hide: ['Bramble', 'Where did they go?'], mud: ['Thud', 'Oof! Sorry!'] };
  function react() {   // what each tribe can do to them. (Nobody needs it, and nobody is hurt: they blink, sneeze, slide and see stars)
    A.used = A.told; const how = S.tribe === 'mud' ? 'mud' : S.tribe === 'rain' && S.breath === 0 ? 'hide' : GIFTS[S.tribe][0], say = A.joke === 'gull' ? ['Bramble', 'Shoo! Shoo!'] : SAYS[how]; SPK.scene.say(say[0], say[1]);
    for (const k of K) { k.daze = how === 'hide' ? 0 : 2.4; k.how = how; k.t = 0; const at = k.from; if (how === 'fire') { k.flare = 1.4; fx.burst('star', at, { size: 1, n: 8 }); fx.burst('smoke', at, { size: 0.7, n: 3 }); } else if (how === 'frost') { k.out = 2.6; k.ice = 2.6; fx.burst('snow', at, { size: 0.8, n: 9 }); sound.play('freeze', { at }); } else if (how === 'flash') { fx.burst('star', at, { size: 1.6, n: 12 }); } else if (how === 'venom') { k.out = 2.4; fx.burst('drip', at, { size: 1.4, n: 10 }); sound.play('sizzle', { at }); } else if (how === 'mud') { fx.burst('dust', at, { size: 1.6 }); boing(at); } k.jaw = 1; }
    if (how === 'fire' || how === 'mud') sound.play('hey', { n: 1, at: K[1].from }); H.crumb.glad = 2;
  }
  function enough() { A.sn = null; A.joke = ''; A.told = 0; A.used = false; A.held = 0; A.can = false; A.next = kit.brave ? 0.4 : 1.2; for (const k of K) { k.mode = 'drop'; k.t = 0; if (k.fish) { k.fish = false; } k.gull = false; } }
  /* the fish in the lamp, the gull on the nose: where they are just now (drawn by the second half of this file) */
  function extras_(k) { if (A.joke === 'fish' && k.i === 1) k.fish = true; if (A.joke === 'gull' && k.i === 0) k.gull = true; }

  /* ---------- both at once through the great arch: a tiny film, because it happens behind you ---------- */
  function stuck() {
    A.joke = 'stuck'; A.film = true; H.filming = true; const a = ARCH, fx_ = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw), w = A.w, spot = (f, r, y) => [a.at[0] + fx_ * f + rx * r, SEA + y, a.at[2] + fz * f + rz * r]; let bonk = false, run = A.i, y0 = S.y;
    const over = () => { A.film = false; H.filming = false; H.feel(); A.joke = ''; for (const k of K) { k.film = false; k.mode = 'plug'; k.t = 0; k.p.vx = k.p.vy = k.p.vz = 0; k.p.spin = 0; } A.next = kit.brave ? 2.4 : 3.5; A.i = Math.min(w.n - 9, Math.floor(run)); };
    SPK.scene.play({ gone: over, shots: [{ secs: 4.2, soft: 0.4, hand: 1.2, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: spot(20 + 8 * T - 3.5 * u, -3, 8.0), at: spot(0, 0, 10.8), fov: 50 + 12 * T }; }, say: [[1.35, 'Bramble', 'You first.'], [2.5, 'Thud', 'No, YOU first.']],
      step(t, dt) {
        run = Math.min(w.n - 9, run + dt * (t < 1.4 ? 17 : 10)); const i = Math.floor(run), j = Math.min(w.n - 1, i + 4), k_ = run - i; H.pose({ x: lerp(w.X[i], w.X[i + 1], k_), y: lerp(y0, L + 2.5, sst(0, 1.5, t)), z: lerp(w.Z[i], w.Z[i + 1], k_), yaw: Math.atan2(w.X[i] - w.X[j], w.Z[i] - w.Z[j]), legs: 1, fold: 0, beat: 1.1, mood: 'happy' }); S.speed = 11;
        for (const k of K) { k.film = true; const p = k.p, e = clamp((t - 0.45) / 0.75, 0, 1), hit = t > 1.2, sq = hit ? Math.exp(-(t - 1.2) * 3) * Math.sin((t - 1.2) * 26) : 0, s = k.side, at = spot(lerp(-30, 2.5, e * e) - 1.2 * Math.max(0, sq), s * lerp(9, 4.9, e) + 0.25 * s * sq, 8.6 + 0.4 * Math.sin(t * 9 + k.i * 2)); p.x = at[0]; p.y = at[1]; p.z = at[2]; p.yaw = a.yaw + (hit ? 0.09 * Math.sin(t * 11 + k.i * 3) : 0); p.pitch = 0.05; p.roll = (hit ? 0.09 * Math.sin(t * 15 + k.i) : 0); p.turn = 0; p.spin = 0; p.glide = hit ? 0.86 : 0; p.flap = (p.flap + dt * (hit ? 3.4 : 1.5)) % 1; p.t += dt; const nose = sst(1.3, 1.6, t); p.look = s * 1.15 * nose; p.lookUp = 0.1; k.mood = hit ? 'surprised' : 'cross'; k.qx = a.at[0] + fx_ * 40 + rx * s * 9; k.qz = a.at[2] + fz * 40 + rz * s * 9; k.qy = SEA; k.beam = 0.35; k.len = 20; show(k, dt); }
        if (!bonk && t > 1.2) { bonk = true; const at = spot(1, 0, 11); fx.burst('dust', spot(0, 11, 9), { size: 1.5 }); fx.burst('dust', spot(0, -11, 9), { size: 1.5 }); fx.burst('star', at, { size: 1.6, n: 14 }); boing(at); sound.play('grunt', { n: 0, at }); fly.cam.shake = 0.5; }
      } }] }, () => { over(); SPK.scene.say('Crumb', 'They are stuck!'); H.crumb.glad = 2.5; });
  }
  /* Crumb wants to ride with both of you: in the middle of the way he jumps over (the iPad that opened the room says when) */
  function swap() { const n = kit.mate && kit.mate.n; if (A.hop || !n || !n.seen || !two.host || H.crumb.at !== 'back' || A.i < A.w.n * 0.45) return; if (Math.hypot(n.x - S.x, n.z - S.z) > 42 && A.i < A.w.n * 0.7) return; A.hop = 1; const on = H.crumb.on === 'me' ? 'mate' : 'me'; H.hop(on); kit.tell({ k: 'hop', c: (on === 'mate') === two.host ? 1 : 0 }); once('turn', 'Crumb', 'Now I ride with you!'); }

  /* ================================================= act 4: whose net is this? =================================================
     They fly ahead, turn round and come towards you with the great net between them: over you, under you, and the third time right in front of you. But it has a hole, exactly where the last knot was melted. Whoever takes the wrong height bounces over it like on a trampoline */
  const LOOP = [[31, L, 57], [40, L, 68], [43, L, 85], [43, L, 112], [43, L, 140], [43, L, 170], [44, L, 194], [54, L, 210], [67, L, 206], [67, L, 188], [60, L, 165], [53, L, 142], [48, L, 118], [44, L, 92], [43, L, 66], [40, L, 44], [28, L, 28], [10, L, 24]], BEACH = [25, 0, 10], HIGH = 18, HALF = 15, HOLE = 6.6, KINDS = ['under', 'over', 'hole'], TOPS = { under: 28, over: 11, hole: 19 }, LEVEL = { under: 6, over: 18, hole: 10 };
  /* the net, as the picture needs it: two corners, how far it is unrolled, how far it is wrapped round them, how far it has fallen open again */
  const net = home.net = { on: false, l: [0, 0, 0], r: [0, 0, 0], high: 0, bill: [0, 0, 0], sag: 1.2, wrap: 0, mid: [0, 0, 0], spin: 0, open: 0, yaw: 0, ground: SEA, k: 1 };
  let N = null; Object.defineProperty(home, 'N', { get: () => N }); const ball = (dt, t) => {   // the two of them in their net on the sand: side by side, noses together
    const e = N.seat, c = Math.cos(e), s = Math.sin(e), g = fly.floor(net.mid[0], net.mid[2]), o = net.open; net.ground = g; net.yaw = e; for (const k of K) { const p = k.p, q = k.d.pose, x = k.side * lerp(1.75, 4.6, sst(0, 1, o)); q.x = p.x = net.mid[0] + c * x; q.z = p.z = net.mid[2] - s * x; q.y = p.y = g + 0.02 + net.mid[1]; p.yaw = q.yaw = e; q.pitch = 0; q.roll = -k.side * 0.10 * (1 - o); q.flap = 0; q.glide = 0; q.fold = 1; q.legs = 0; q.sit = 1; q.walkAmt = 0; q.turn = 0; q.t = S.t + k.i * 3; q.lookYaw = k.side * lerp(1.22, 0.35 * Math.sin(t * 0.9 + k.i), o); q.lookPitch = 0.36 + 0.05 * Math.sin(t * 1.7 + k.i); q.scale = 1.22; const m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; k.jaw = Math.max(0, k.jaw - dt); q.jaw = Math.max(0.05, m, k.jaw * 0.6); q.mood = k.mood; q.moodK = 1; k.d.shown = true; k.g.lamp.shown = false; k.gull = k.fish = false; }
  };
  acts.add(2, { id: 'net',
    start() {
      kit.reach(3); round = 0; idle = 0; wob = 9; if (home.tumbles === undefined) home.tumbles = 0; const f = 10, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...LOOP]); tn = tt = 0; trace(0); A = { w, i: 0, t: 0, gap: 1.6, next: 99, joke: '', turn: 0 }; if (!K.length || K[0].g !== H.guards[0]) wake();
      for (const k of K) { k.mode = 'net'; k.t = 0; k.fish = k.gull = false; k.sweep = 0; k.astray = 0; k.film = false; k.daze = 0; k.red = 0; } N = { n: 0, s: 'set', t: 0, at: 0, miss: 0, again: 0, unroll: 0, dizzy: 0, seat: 0, step: '', done: false }; net.on = false; net.wrap = net.open = net.spin = net.high = 0; net.k = 1; fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.15, 0.3); if (kit.ui.pulse) for (const b of ['power', 'slow', 'flap']) kit.ui.pulse(b, false); SPK.music.play('battle');
    },
    step(dt, t) {
      A.t = t; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (N.s === 'end') { crumb(dt, false); pal(dt); wobble(dt); after(dt); return; } crumb(dt, false); pal(dt); wobble(dt); if (A.film) return;
      if (N.theirs) N.late = (N.late || 0) + dt; if (t > 95 || (N.late > 7 && N.n < 3)) { finale(); return; } const w = A.w; A.i = near(w, S.x, S.z, A.i, A.i + 26); if (t > 0.8) once('net', 'Bramble', 'The net! The big one!'); const kind = N.kind || KINDS[Math.min(2, N.n)], come = N.s === 'come', away = N.at - A.i, y = SEA + (come && away < 62 && away > -3 ? LEVEL[kind] : 7), brave = kit.brave; hold(dt, w, y, brave ? 0.35 : 1.15, brave ? 5 : 3);
      N.t += dt; steps(dt, come, away, kind, brave); hands(dt, w, kind); if (S.mode !== 'fly' && S.mode !== 'tumble') return; if (come && away > 0) signs(w, kind); else lead(w, SEA + 8);
    },
    stop() { if (A && A.film) SPK.scene.stop(); if (home.tumbles === 0 && !kit.brave && N && N.s === 'end') kit.feat(); net.on = false; if (N && N.s !== 'end') rest(); if (H.crumb && H.crumb.at === 'down') H.hop(H.crumb.on === 'mate' && kit.mate ? 'mate' : 'me'); tidy(); },
    share: () => ({ s: N && N.told ? 1 : 0 }), heard(v) { if (v && v.s === 1 && N) N.theirs = true; }, news(m) { if (m.k === 'wrap' && N) N.theirs = true; else if (m.k === 'pull' && N) { if (N.s === 'end') pull(false); else N.pulled = true; } }, alone() { if (N) N.theirs = true; } });

  /* one after the other: they get ready, they come, you are past them, they turn round too quickly */
  function steps(dt, come, away, kind, brave) {
    const w = A.w, there = K.every(k => Math.hypot(k.p.x - k.gx, k.p.z - k.gz) < 17); if (N.s === 'set') {
      N.at = Math.min(w.n - 6, A.i + 64); const j = Math.round(N.at), ahead = Math.abs(turnTo(S.yaw, Math.atan2(S.x - w.X[j], S.z - w.Z[j]))) < 0.42;   // (out in the open, into the evening sun and back: long and straight, so that you see it coming)
      N.unroll = there ? Math.min(1, N.unroll + dt * 1.6) : N.unroll; if ((there && ahead && N.t > 1.6 && N.unroll > 0.7) || N.t > 6) { N.s = 'come'; N.t = 0; N.kind = KINDS[Math.min(2, N.n)]; N.trick = brave && N.n < 2; if (N.trick) N.kind = KINDS[1 - N.n]; for (const k of K) { k.jaw = 1; sound.play('hey', { n: k.i, at: k.from }); } if (N.n === 2) { squeak(2); SPK.scene.say('Crumb', 'Look! A hole!'); } else if (N.n) SPK.scene.say('Thud', 'Now we are LOW!'); }
    } else if (come) {
      N.at = Math.max(0, N.at - dt * 6.5); if (N.trick && away < 46) { N.trick = false; N.kind = KINDS[N.n]; sound.play('hey', { n: 1, at: K[1].from }); }   // (brave: at the last moment they change their minds)
      if (away <= 0.5) judge(kind, brave);
    } else if (N.s === 'gone' && N.t > 0.9) { if (N.n > 2) { if (!N.told) { N.told = true; kit.tell({ k: 'wrap' }); } if (!kit.mate || N.theirs || N.t > 8) finale(); return; } N.s = 'set'; N.t = 0; N.kind = ''; }
  }
  function judge(kind, brave) {
    const y = S.y + 1.2 - SEA, x = A.off || 0, top = TOPS[kind], ok = Math.abs(x) > HALF + 2 || S.mode !== 'fly' || (kind === 'under' ? y < top - HIGH + 1.5 : y > top - 1.2) || Math.hypot(x, y - (top - HIGH / 2)) < HOLE + 0.6; N.t = 0; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; N.hit = 0;
    if (ok) { N.s = 'gone'; N.n++; N.again = 0; fx.burst('star', q0, { size: 1.3, n: 14 }); sound.play('chime', { n: N.n }); sound.play('gust', { at: q0 }); H.crumb.glad = 1.4; squeak(3); for (const k of K) k.mood = 'surprised'; return; }
    boing(q0); oops('net'); N.hit = 1; fx.burst('dust', q0, { size: 1.2 }); H.crumb.glad = 1.5; whee(); S.y = Math.max(S.y, SEA + 5); S.pitch = 0.6; A.up = 1; S.whirl = 0.001; N.s = 'gone'; if (brave && N.again < 2) { N.again++; } else N.n++; for (const k of K) k.mood = 'surprised';
  }
  /* where the two hold it */
  function hands(dt, w, kind) {
    if (A.up > 0) { A.up -= dt; S.y += 17 * dt * Math.min(1, A.up * 2); } const i = clamp(Math.round(N.at), 2, w.n - 3), away = Math.hypot(w.X[i] - S.x, w.Z[i] - S.z); if (N.s !== 'gone' && away > 20) { const a = (w.X[i] - S.x) / away, b = (w.Z[i] - S.z) / away, e = N.dx === undefined ? 1 : 1 - Math.exp(-4 * dt); N.dx = lerp(N.dx || 0, a, e); N.dz = lerp(N.dz || 0, b, e); }   // (it is always held so that you see all of it)
    const dx = N.dx || 0, dz = N.dz === undefined ? 1 : N.dz, l = Math.hypot(dx, dz) || 1, top = SEA + (N.s === 'come' ? TOPS[kind] : 26), gone = N.s === 'gone'; N.top = N.top === undefined ? top : ease(N.top, top, 2.6, dt);
    for (const k of K) {
      const s = k.side, p = k.p; if (!gone) { k.gx = w.X[i] - dz / l * HALF * s; k.gz = w.Z[i] + dx / l * HALF * s; k.gy = N.top - 0.6; } else { k.gx = p.x - dx / l * 16 - dz / l * s * 7; k.gz = p.z - dz / l * 16 + dx / l * s * 7; k.gy = N.top + 9; }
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
  function seat() { const M = fly.middle; net.mid[0] = BEACH[0]; net.mid[2] = BEACH[2]; net.mid[1] = 0; N.seat = Math.atan2(BEACH[0] - 33, BEACH[2] - 28); }
  function finale() {
    N.s = 'end'; N.step = 'film'; N.t = 0; A.film = true; H.filming = true; if (!N.told) { N.told = true; kit.tell({ k: 'wrap' }); } seat(); const e = N.seat, f = [-Math.sin(e), -Math.cos(e)], r = [Math.cos(e), -Math.sin(e)], g = fly.floor(BEACH[0], BEACH[2]), place = (a, b, y) => [BEACH[0] + f[0] * a + r[0] * b, g + y, BEACH[2] + f[1] * a + r[1] * b], P = place(16, 7.5, 5), yaw = Math.atan2(P[0] - BEACH[0], P[2] - BEACH[2]); let fell = false, n = 0;
    net.wrap = 0.35; const over = () => { A.film = false; H.filming = false; H.feel(); if (N.step === 'film') { N.step = 'ask'; N.t = 0; } net.wrap = 1; net.spin = 0; net.mid[1] = 0; net.on = net.open < 1; };
    SPK.scene.play({ gone: over, shots: [
      { secs: 3.0, soft: 0.4, cam: (t, u, asp) => { const T = H.tallOf(asp), c = place(22 + 9 * T, -4, 5); return { pos: c, at: [lerp(BEACH[0], net.mid[0], 0.6), g + 2.5 + net.mid[1] * 0.75, lerp(BEACH[2], net.mid[2], 0.6)], fov: 50 + 12 * T }; }, cues: [[0.1, k => { if (!k) { sound.play('hey', { n: 0, at: BEACH }); sound.play('gust', { at: BEACH }); } }], [0.7, k => { if (!k) sound.play('hey', { n: 1, at: BEACH }); }]],
        step(t, dt) { const u = clamp(t / 1.75, 0, 1), b = t > 1.75 ? Math.abs(Math.sin((t - 1.75) * 6.5)) * 2.2 * Math.exp(-(t - 1.75) * 3.2) : 0; seat(); net.mid[0] += (1 - u) * (r[0] * 13 - f[0] * 12); net.mid[2] += (1 - u) * (r[1] * 13 - f[1] * 12); net.mid[1] = 15 * (1 - u * u) + b; net.wrap = sst(-0.4, 1.2, t); net.spin = -7 * (1 - sst(0, 2.1, t)) * 2.2; net.on = true; net.open = 0; for (const k of K) k.mood = 'surprised'; ball(dt, t); for (const k of K) { const a = net.spin, x = k.d.pose.x - net.mid[0], z = k.d.pose.z - net.mid[2]; k.d.pose.yaw += a; k.d.pose.x = net.mid[0] + x * Math.cos(a) + z * Math.sin(a); k.d.pose.z = net.mid[2] - x * Math.sin(a) + z * Math.cos(a); k.d.pose.fold = lerp(0.2, 1, sst(0.6, 1.7, t)); }
          if (!fell && t > 1.75) { fell = true; fx.burst('dust', place(0, 0, 0.4), { size: 2.6, n: 16 }); sound.play('land', { at: BEACH }); boing(place(0, 0, 2)); fly.cam.shake = 0.6; } H.pose({ x: P[0] + f[0] * 22 + r[0] * 6, y: P[1] + 6, z: P[2] + f[1] * 22 + r[1] * 6, yaw, legs: 1, fold: 0, beat: 1 }); } },
      { secs: 4.4, soft: 0.8, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: place(13.5 + 5 * T - 1.4 * u, 1.2, 4.2), at: place(0, 0, 3.7), fov: 42 + 12 * T }; }, say: [0.5, 'Bramble', 'Nobody ... gets ... us ... out.'], cues: [[3.6, k => { if (!k) sound.play('huff', { at: BEACH }); }]],
        step(t, dt) { seat(); net.wrap = 1; net.spin = 0; net.mid[1] = 0.05 * Math.abs(Math.sin(t * 5)) * sst(1, 0, t); for (const k of K) k.mood = t < 0.6 || t > 3.2 ? 'surprised' : 'cross'; ball(dt, t); if (t > n * 0.7 && t < 2.4) { n++; fx.burst('star', place(0.5, n % 2 ? 2 : -2, 7), { size: 0.8, n: 3 }); } H.pose({ x: P[0], y: P[1], z: P[2], yaw, legs: 1, fold: 0, beat: 1 }); } },
    ] }, over);
  }
  /* Crumb looks at them, looks at you, and takes hold of the one string that sticks out. The button pulses: shall he? (After a while he does it by himself) */
  const HOLDS = { at: [0, 0, 0], r: 17, up: 2.5 }; function after(dt) {
    N.t += dt; const t = N.t, b = H.crumb, e = N.seat, f0 = -Math.sin(e), f1 = -Math.cos(e), r0 = Math.cos(e), r1 = -Math.sin(e), me = mine(); if (N.step === 'film') return; ball(dt, t); if (net.open > 0) { net.open = Math.min(1, net.open + dt * 0.9); net.k = 1 - sst(0.4, 1, (N.po = (N.po || 0) + dt * 0.4)); if (net.k <= 0) net.on = false; }
    HOLDS.at[0] = BEACH[0]; HOLDS.at[1] = fly.floor(BEACH[0], BEACH[2]) + 2; HOLDS.at[2] = BEACH[2]; if (N.step !== 'back') fly.anchor = HOLDS; const gx = BEACH[0] + f0 * 6.2 - r0 * 3.6, gz = BEACH[2] + f1 * 6.2 - r1 * 3.6;
    if (N.step === 'ask') { if (!N.down && t > 0.25) { N.down = true; b.at = 'down'; b.t = 0; b.hopped = -1; b.from = [b.p.x, b.p.y, b.p.z]; b.gx = gx; b.gz = gz; b.still = 1; squeak(1); } fly.gift = 'none'; const c = N.down && b.t > 1; if (c && !N.asked) { N.asked = true; SPK.scene.say('Crumb', 'Shall I?'); squeak(2); } if (c) { b.d.pose.yaw = Math.atan2(b.p.x - S.x, b.p.z - S.z) + 0.6 * Math.sin(b.t * 2.2); b.mood = 'happy'; } b.d.pose.scale = b.size * 1.45; q0[0] = b.p.x; q0[1] = b.p.y + 1.2; q0[2] = b.p.z; if (c) { fx.glow(q0, 2.6, GOLD, 0.5 + 0.3 * Math.sin(S.t * 6)); SPK.light(q0, 9, GOLD, 0.6); } kit.ui.pulse('power', !!(c && !fly.input.power)); if ((c && fly.input.power) || t > 7.5 || (N.pulled && c)) pull(true); }
    else if (N.step === 'free') { b.d.pose.scale = b.size * 1.45; if (N.gift && !fly.input.power) { N.gift = false; fly.gift = GIFTS[S.tribe][0]; } if (t > 1.3 && !N.said) { N.said = true; SPK.scene.say('Thud', 'Thank you.'); K[1].mood = 'happy'; K[0].mood = 'calm'; } if (t > 3.3) { N.step = 'back'; fly.anchor = null; H.hop(b.on === 'mate' && kit.mate ? 'mate' : 'me'); } }
    else if (N.step === 'back' && b.at === 'back' && !N.done) { N.done = true; kit.actDone(); }
  }
  function pull(tell) {
    if (N.step !== 'ask' || net.open > 0) return; N.step = 'free'; N.t = 0; N.gift = true; net.open = 0.001; N.po = 0; if (tell) kit.tell({ k: 'pull' }); kit.ui.pulse('power', false); for (let i = 0; i < 4; i++) { q0[0] = BEACH[0] + 3 * Math.sin(i * 1.6); q0[1] = fly.floor(BEACH[0], BEACH[2]) + 2.5 + i * 0.5; q0[2] = BEACH[2] + 3 * Math.cos(i * 1.6); fx.burst('pop', q0, { size: 1 }); sound.play('pop', { n: i, at: q0 }); } squeak(3); H.crumb.glad = 3; for (const k of K) { k.mood = 'surprised'; k.jaw = 1; }
  }
  /* they are too ashamed to go home: afterwards they sit at the edge of the meadow and look on (the film at the end shows them) */
  home.k = () => K;
  home.peek = function (t, M) {   // (two big heads come in at the right edge of the picture, wherever that is on this iPad)
    const a = window.innerWidth / Math.max(1, window.innerHeight) || 1.4, T = H.tallOf(a), D = 13 * (1 + 0.5 * T) * (kit.mate ? 1.3 : 1) - 5.5, fov = Math.min(84, (42 + 12 * T)), edge = M[0] - 2.9 + D * Math.tan(fov * PI / 360) * a, u = sst(2.6, 3.6, t);
    for (const k of K) { if (!H.guards.includes(k.g)) return; const q = k.d.pose, i = k.i, m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; q.x = edge + 9 - 4.9 * u + (i ? 0 : 1.0); q.z = M[1] + 5.5 - (i ? 0 : 3.4); q.y = fly.floor(q.x, q.z) + 0.02 - (i ? 0.9 * (1 - u) : 0); q.yaw = PI / 2 + (i ? 0.12 : -0.05); q.pitch = q.roll = q.turn = q.glide = q.flap = q.legs = 0; q.walk = (t * 0.8) % 1; q.walkAmt = 0.5 * u * (1 - u) * 4; q.fold = 1; q.sit = 0; q.t = S.t + i * 3; q.lookYaw = -0.25 * u + 0.12 * Math.sin(t * 2 + i); q.lookPitch = (i ? -0.25 : 0.1); q.scale = 1.22; q.jaw = Math.max(0.05, m); q.mood = t > 3.6 ? 'happy' : 'calm'; q.moodK = 1; k.d.shown = t > 2.4; k.g.lamp.shown = false; }
  };
  /* three good places for the lost sparks near this way: behind the waterfall, on the back of the great arch beside the little tree, on top of the tall eastern rock. (kit.sparks belongs to whoever starts the chapter) */
  home.sparks = [[-90, SEA + 11, 38.5], [ARCH.at[0] + 5, SEA + 31, ARCH.at[2]], [100, SEA + 27, 60]];
  /* to begin at act 3 or 4: Crumb already sits on your back, the guards are in the air behind you */
  home.late = function (from) {
    const n = H.net, b = H.crumb, N0 = H.NEST; n.melt = [1, 1, 1, 1]; n.gone = 1; n.shown = false; H.nest.shown = true; b.at = 'back'; b.t = 0; b.on = kit.mate && !two.host ? 'mate' : 'me'; b.squeak = 3; story.count = 4; const x = from > 2 ? 4 : N0[0] + (kit.mate ? (two.host ? -7 : 7) : 0), z = from > 2 ? 47 + (kit.mate && !two.host ? 8 : 0) : N0[1] - 12, y = from > 2 ? SEA + 8 : H.top + 9;
    Object.assign(S, { mode: 'fly', x, y, z, yaw: from > 2 ? -1.9 : 0.6, pitch: 0, roll: 0, speed: 13, fold: 0, legs: 1, glide: 0.5, slow: 0, lift: 0 }); fly.cam.snap = true; for (const g of H.guards) { g.p = kit.pilot(from > 2 ? x - 24 : g.x, from > 2 ? y + 7 : g.y + 6, from > 2 ? z + (g.i ? 7 : -7) : g.z, g.body); g.gone = true; g.ox = g.oz = 0; } if (H.friend) { const p = H.friend.p; p.x = x + 13; p.y = y + 4; p.z = z + 8; } if (from > 2) acts.done.flight = 1; home.tumbles = from > 2 ? 1 : 0; story.phase = 'home'; story.clock = 0;
  };
  /* ================================================= what it looks like: the great arch, the old trunks, the net, a fish and a gull ================================================= */
  const SHAPE = [`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform vec3 uAt; uniform mat3 uTurn; uniform float uSize; out vec3 vRp; out vec3 vN; out vec3 vO; out vec4 vC;
      void main() { vec3 p = aP * uSize; if (aC.a > 1.5 && aC.a < 2.9) { float w = fract(aC.a) * 1.6; p += vec3(sin(uTime * 1.3 + aP.x * 0.7 + aP.y * 0.4), 0.0, cos(uTime * 1.1 + aP.y * 0.5)) * w * 0.5; } vO = p; vRp = uAt + uTurn * p; vN = uTurn * aN; vC = aC; gl_Position = uVP * vec4(vRp, 1.0); }`,
    SPK.GLSL_NZ + `in vec3 vRp; in vec3 vN; in vec3 vO; in vec4 vC; out vec4 outColor;
      void main() {
        vec3 n = normalize(vN), v = normalize(-vRp), a = vC.rgb, g = vec3(0.0); float k = vC.a, rough = 0.88, f0 = 0.03, ao = 1.0;
        if (k < 0.5) {   // old rock: layers, cracks, moss on whatever looks up, and a dark wet foot
          vec3 w = abs(n); float n1 = nzF(vO.xy * 0.22 + vO.z * 0.17), n2 = nzV(vO.zy * vec2(0.55, 0.9) + vO.x * 0.4), n3 = nzV(vO.xy * vec2(1.3, 2.1) + vO.z * 1.1), lay = nzF(vec2(vO.y * 1.5 + n1 * 2.0, vO.x * 0.05 + 3.0));
          float n4 = nzV(vO.zy * vec2(3.1, 4.3) + vO.x * 2.7), n5 = nzV(vO.xy * vec2(3.7, 4.9) + vO.z * 2.1), crack = smoothstep(0.10, 0.0, abs(nzF(vO.xy * vec2(0.34, 0.62) + vO.z * 0.41) - 0.5)) * smoothstep(0.35, 0.6, n1); n = normalize(n + (vec3(n2, n3, nzV(vO.xz * 1.1 + 7.0)) - 0.5) * 0.9 + (vec3(n4, n5, n4 * 0.5 + n5 * 0.5) - 0.5) * 0.7); a *= 0.42 + 0.60 * n1 + 0.40 * lay + 0.35 * (n4 * n5 * 2.0 - 0.4); a = mix(a, a * vec3(1.12, 0.92, 0.80), smoothstep(0.45, 0.7, lay)); ao = 0.45 + 0.55 * smoothstep(0.20, 0.55, n2 * 0.6 + n3 * 0.4); ao *= 1.0 - 0.65 * crack; a *= (0.70 + 0.30 * ao) * (1.0 - 0.55 * crack);
          float moss = smoothstep(0.42, 0.78, vN.y + (n1 - 0.5) * 0.9 + (n3 - 0.5) * 0.3) * smoothstep(2.0, 6.0, vO.y); a = mix(a, vec3(0.055, 0.095, 0.022) * (0.55 + 0.9 * n3), moss);
          float wet = 1.0 - smoothstep(0.7, 2.6 + 1.6 * n1, vO.y); a *= 1.0 - 0.60 * wet; rough = mix(rough, 0.34, wet); f0 = mix(f0, 0.05, wet); a = mix(a, vec3(0.045, 0.060, 0.028), wet * smoothstep(0.35, 0.6, n1) * 0.7);
        } else if (k < 1.5) { float s = nzV(vO.xz * 1.9 + vO.y * vec2(0.13, 0.21)), t = nzF(vO.xy * vec2(1.5, 0.22) + vO.z), wet = 1.0 - smoothstep(0.5, 2.6 + t, vO.y); n = normalize(n + (vec3(s, 0.5, t) - 0.5) * 0.9); a *= 0.50 + 0.65 * s + 0.35 * t; a *= 1.0 - 0.5 * wet; rough = mix(0.82, 0.38, wet); float moss = smoothstep(0.35, 0.85, vN.y + (t - 0.5)); a = mix(a, vec3(0.060, 0.095, 0.024), moss * 0.75 * smoothstep(3.0, 9.0, vO.y)); }
        else if (k < 2.9) { float b = max(dot(v, -uSun), 0.0); a *= 0.75 + 0.5 * nzV(vO.xy * 0.9 + vO.z); g = a * mix(uSunCol, vec3(dot(uSunCol, vec3(0.33))), 0.6) * (0.05 + 0.30 * b * b * b); ao = 0.85; rough = 0.6; }   // (leaves: the evening sun shines through them)
        else { rough = 0.34; f0 = 0.06; }
        float sh = shadowAt(vRp, normalize(vN)); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, ao, sh) + g * sh, vRp)), 1.0); }`], DARK = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';
  /* the net. Every point knows where on the cloth it lies (across -1..1, down 0..1), which way its rope runs there, and on which side of the rope it is. The rest is worked out here: hanging between two corners, wrapped round two dragons, or fallen flat on the sand */
  const MESH = [`layout(location=0) in vec4 aG; layout(location=1) in vec4 aT; uniform vec4 uL; uniform vec4 uR; uniform vec4 uB; uniform vec4 uW; uniform vec4 uO; out vec3 vRp; out vec3 vN; out vec4 vK;
      vec3 sheet(vec2 q) { float s = 1.0 - q.x * q.x; vec3 p = mix(uL.xyz, uR.xyz, q.x * 0.5 + 0.5); p.y -= q.y * uL.w + uR.w * s * (1.0 - 0.35 * q.y); p += uB.xyz * s * (0.30 + 0.70 * sin(q.y * 2.7)); return p + vec3(sin(uTime * 2.3 + q.x * 5.0 + q.y * 3.0), 0.35 * sin(uTime * 1.9 + q.x * 7.0), cos(uTime * 2.0 + q.x * 4.0 - q.y * 4.0)) * 0.28 * (0.2 + q.y); }
      vec3 turned(vec3 p) { float c = cos(uO.y), s = sin(uO.y); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
      vec3 ball(vec2 q) { float a = q.x * 4.4 + 0.5 * q.y, b = 1.18 - 2.5 * q.y, l = 1.0 + 0.09 * sin(a * 3.0 + b * 4.0) + 0.05 * sin(a * 7.0 - b * 3.0); return uW.yzw + turned(vec3(sin(a) * cos(b) * 4.6, 1.75 + sin(b) * 2.6, cos(a) * cos(b) * 3.8) * l); }
      vec3 flat_(vec2 q) { return uW.yzw + turned(vec3(q.x * 10.0 + 0.8 * sin(q.y * 9.0), 0.22 + 0.14 * sin(q.x * 9.0 + q.y * 7.0), (q.y - 0.5) * 14.0 + 0.8 * sin(q.x * 8.0))); }
      vec3 at(vec2 q) { float w = smoothstep(0.0, 1.0, clamp(uW.x * 1.5 - 0.5 * (1.0 - abs(q.x)), 0.0, 1.0)); vec3 p = w < 0.999 ? sheet(q) : ball(q); if (w > 0.001 && w < 0.999) p = mix(p, ball(q), w); return uO.x > 0.0 ? mix(p, flat_(q), smoothstep(0.0, 1.0, clamp(uO.x * 1.35 - 0.35 * q.y, 0.0, 1.0))) + vec3(0.0, 2.4 * sin(3.1416 * clamp(uO.x, 0.0, 1.0)) * (1.0 - q.y), 0.0) : p; }
      void main() {
        vec2 q = aG.xy; vec3 p = at(q), n;
        if (aT.z > 0.5) n = normalize(vec3(cos(aT.x) * cos(aG.z), sin(aT.x), cos(aT.x) * sin(aG.z)));
        else { vec2 e = aT.xy * 0.02, f = vec2(-aT.y, aT.x) * 0.02; vec3 t = at(q + e) - at(q - e), u = at(q + f) - at(q - f); t = normalize(t + vec3(0.0, 1e-4, 0.0)); vec3 m = cross(t, u); m = dot(m, m) < 1e-8 ? vec3(0.0, 0.0, 1.0) : normalize(m); vec3 b = cross(m, t); n = cos(aG.z) * m + sin(aG.z) * b; }
        vRp = p + n * aG.w * uO.w; vN = n; vK = vec4(aT.w * uO.z, aG.z, (abs(aT.x) > abs(aT.y) ? q.x * 15.0 : q.y * 18.0), aT.z); gl_Position = uVP * vec4(vRp, 1.0); }`,
    `in vec3 vRp; in vec3 vN; in vec4 vK; out vec4 outColor;
      void main() { vec3 n = normalize(vN), v = normalize(-vRp); float far_ = smoothstep(20.0, 60.0, length(vRp)), s = vK.w > 0.5 ? 0.6 : 0.5 + 0.5 * sin(vK.z * 9.0 + vK.y * 1.0); s = mix(s, 0.55, far_); vec3 a = mix(vec3(0.27, 0.17, 0.075), vec3(0.52, 0.36, 0.17), s), g = vec3(0.0); if (vK.x > 0.0) { a = mix(a, vec3(0.20, 0.60, 0.16), vK.x); g = vec3(0.16, 0.85, 0.16) * vK.x * (0.42 + 0.16 * sin(uTime * 5.0)); }
        outColor = vec4(finish(air(lit(a, n, v, vRp, 0.86, 0.03, 0.75 + 0.25 * s, shadowAt(vRp, n)) + a * 0.05 + g, vRp)), 1.0); }`];
  /* foam round the feet of the arches, where the swell breaks on them */
  const FOAM = [`layout(location=0) in vec4 aF; out vec2 vQ; out vec3 vRp; void main() { int k = int(gl_VertexID); vQ = vec2(float(k & 1), float(k >> 1)) * 2.0 - 1.0; vRp = vec3(aF.x + vQ.x * aF.w, aF.y, aF.z + vQ.y * aF.w) - uCam; gl_Position = uVP * vec4(vRp, 1.0); }`,
    SPK.GLSL_NZ + `in vec2 vQ; in vec3 vRp; out vec4 outColor; void main() { float r = length(vQ); if (r > 1.0) { outColor = vec4(0.0); return; } vec2 p = vRp.xz + uCam.xz; float n = nzV(p * 0.55 + uTime * 0.10), m = nzF(p * 0.30 - uTime * 0.05), w = 0.5 + 0.5 * sin(uTime * 0.9 + m * 5.0), a = smoothstep(1.0, 0.66, r + 0.30 * (n - 0.5)) * smoothstep(0.30, 0.72, n * 0.55 + m * 0.35 + 0.42 * (1.0 - r) + 0.12 * w) * 0.8; vec3 c = finish(air(vec3(0.80, 0.88, 0.92) * (uSunCol * 0.24 + uHor * 0.72), vRp)); outColor = vec4(c * a, a); }`];

  let built = false, P = null, PS = null, QP = null, QS = null, FP = null, vao = null, netV = null, foamV = null, netN = 0; const parts = {}, items = [], T9 = () => new Float32Array(9);
  function build() {
    if (built || typeof gl === 'undefined' || !gl) return; let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, some = (a, b) => a + (b - a) * rnd();
    const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, nz = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), q = (i, j, k) => hash(X + i, Y + j, Z + k); return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w); };
    const V = [], N_ = [], C = [], I = [], pt = (p, c, k) => { V.push(p[0], p[1], p[2]); N_.push(0, 0, 0); C.push(c[0], c[1], c[2], k); return V.length / 3 - 1; };
    const smooth = (v0, i0) => { for (let i = i0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { N_[e] += x; N_[e + 1] += y; N_[e + 2] += z; } } for (let k = v0; k < V.length / 3; k++) { const l = Math.hypot(N_[k * 3], N_[k * 3 + 1], N_[k * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N_[k * 3 + e] /= l; } };
    const cr = (Q, t) => { const m = Q.length - 1, x = clamp(t, 0, 1) * m, i = Math.min(m - 1, Math.floor(x)), u = x - i, g = j => Q[clamp(j, 0, m)]; return [0, 1, 2].map(k => { const a = g(i - 1)[k], b = g(i)[k], c = g(i + 1)[k], d = g(i + 2)[k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }); };
    /* a bent tube through some places. r(t, a, p): how thick */
    const tube = (Q, n, sides, r, c, k, shut) => { const v0 = V.length / 3, i0 = I.length; let up = Math.abs(Q[1][2] - Q[0][2]) > Math.abs(Q[1][1] - Q[0][1]) + Math.abs(Q[1][0] - Q[0][0]) ? [0, 1, 0] : [0, 0, 1]; for (let j = 0; j <= n; j++) { const t = j / n, p = cr(Q, t), d = v3.norm(v3.sub(cr(Q, Math.min(1, t + 0.01)), cr(Q, Math.max(0, t - 0.01)))), s2 = v3.norm(v3.sub(up, v3.mul(d, v3.dot(up, d)))), s1 = v3.cross(d, s2); up = s2; for (let i = 0; i < sides; i++) { const a = i / sides * PI * 2, o = v3.add(v3.mul(s1, Math.sin(a)), v3.mul(s2, Math.cos(a))), R = r(t, a, v3.add(p, v3.mul(o, 3))); pt(v3.add(p, v3.mul(o, R)), typeof c === 'function' ? c(t, a) : c, k); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) { const a = v0 + j * sides + i, b = v0 + j * sides + (i + 1) % sides, d = a + sides, e = b + sides; I.push(a, b, e, a, e, d); } if (shut) { const z = pt(cr(Q, 1), typeof c === 'function' ? c(1, 0) : c, k); for (let i = 0; i < sides; i++) I.push(v0 + n * sides + i, v0 + n * sides + (i + 1) % sides, z); } smooth(v0, i0); };
    const lump = (at, r, c, k, rough, seedy, n = 9, m = 6) => { const v0 = V.length / 3, i0 = I.length; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (j / m - 0.5) * PI, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], q = 1 - rough / 2 + rough * nz(d[0] * 1.7 + seedy, d[1] * 1.7, d[2] * 1.7 + seedy); pt([at[0] + d[0] * r[0] * q, at[1] + d[1] * r[1] * q, at[2] + d[2] * r[2] * q], c, k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = v0 + j * n + i, b = v0 + j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); } smooth(v0, i0); };
    const GREEN = [[0.050, 0.105, 0.022], [0.070, 0.130, 0.026], [0.038, 0.080, 0.022], [0.095, 0.140, 0.030]];
    /* ivy: strands that hang down, with leaves left and right; the further down, the more it sways */
    const ivy = (at, len, out, lush = 1) => { const n = Math.round(len / 0.36 * lush), tilt = some(-0.25, 0.25); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, y = at[1] - u * len, s = i & 1 ? 1 : -1, w = some(0.75, 1.2) * (1.15 - 0.5 * u), a = some(0, PI * 2), ca = Math.cos(a), sa = Math.sin(a), x = at[0] + tilt * u * len * 0.3 + out[0] * 0.5 * Math.sin(u * 3) + s * some(0.2, 0.55), z = at[2] + out[2] * 0.5 * Math.sin(u * 3) + some(-0.45, 0.45), k = 2 + Math.min(0.85, 0.08 + 0.09 * u * len), c = GREEN[Math.floor(rnd() * 4)], dark = v3.mul(c, 0.45), b = [[0, -0.32, 0.30], [0, 0.10, 0], [0.62, 0.02, 0], [0.34, -0.42, 0], [0, -1.05, 0], [-0.34, -0.42, 0], [-0.62, 0.02, 0]].map((e, j) => pt([x + w * (e[0] * ca - e[2] * sa), y + w * e[1], z + w * (e[0] * sa + e[2] * ca)], j ? c : dark, k)), nn = v3.norm([-sa + out[0], 0.5, ca + out[2]]); for (const v of b) { N_[v * 3] = nn[0]; N_[v * 3 + 1] = nn[1]; N_[v * 3 + 2] = nn[2]; } for (let j = 1; j < 7; j++) { const e = j % 6 + 1; I.push(b[0], b[j], b[e], b[0], b[e], b[j]); } } };
    const begin = () => I.length, done = (name, i0) => { parts[name] = [i0, I.length - i0]; };

    /* the great arch: one leg stout, one slender, a broad back with grass, a wind-bent little tree on top */
    let i0 = begin(); const RIB = [[-18.5, -9, 1], [-17.6, -1, 0.6], [-16.2, 9, 0], [-12.5, 18.5, -0.4], [-4, 24.2, 0], [5, 24.6, 0.4], [12.5, 19.6, 0.2], [15.8, 10, -0.2], [16.6, 0, -0.6], [17.2, -9, -1]], STONE = [0.215, 0.165, 0.122];
    tube(RIB, 58, 22, (t, a, p) => { const foot = Math.pow(Math.abs(2 * t - 1), 3.2), y = p[1], big = 3.15 + foot * (t < 0.5 ? 3.3 : 1.7) + 0.55 * Math.exp(-Math.pow((t - 0.47) / 0.10, 2)), l = 0.72 + 0.62 * nz(p[0] * 0.21 + 4, y * 0.21, p[2] * 0.21) + 0.26 * nz(p[0] * 0.62, y * 0.75 + 9, p[2] * 0.62) + 0.11 * nz(p[0] * 1.6, y * 2.2, p[2] * 1.6), step = 0.16 * (Math.abs(((y * 0.42 + nz(p[0] * 0.2, 3, p[2] * 0.2)) % 1 + 1) % 1 - 0.5) * 2 - 0.5); return big * (l + step) * (1 + 0.28 * Math.pow(Math.cos(a), 2)); }, STONE, 0);
    for (const [x, y, z, r, s] of [[-22, 0.2, 5, 3.4, 1], [-15, -0.6, 7.5, 2.3, 2], [-24.5, -0.8, -3, 2.6, 3], [20.5, 0, -4.5, 2.6, 4], [15, -0.8, -6.5, 1.9, 5], [22, -0.9, 3, 2.0, 6], [-19, -0.5, -7, 2.4, 7]]) lump([x, y, z], [r, r * 0.8, r], STONE, 0, 0.55, s * 3.1, 11, 8);
    seed = 41; for (let i = 0; i < 44; i++) { const t = 0.16 + 0.68 * (i + some(0, 0.8)) / 44, p = cr(RIB, t), s = i & 1 ? 1 : -1; ivy([p[0] + some(-0.4, 0.4), p[1] - some(0.2, 1.6), p[2] + s * some(2.6, 3.5)], some(1.8, 5.5) * (i % 5 === 0 ? 1.7 : 1), [0, 0, s * 0.8]); }
    for (let i = 0; i < 40; i++) { const t = 0.27 + 0.46 * rnd(), p = cr(RIB, t); ivy([p[0] + some(-1.5, 1.5), p[1] + some(2.7, 3.6), p[2] + some(-2.4, 2.4)], 1.0, [some(-1, 1), 0, some(-1, 1)], 1.6); }
    tube([[-3.4, 26.6, 0], [-3.0, 28.6, 0.2], [-1.6, 30.2, 0.1], [0.9, 31.4, -0.2]], 10, 7, t => 0.52 * (1 - 0.72 * t), [0.10, 0.066, 0.040], 1, true); tube([[-2.5, 29.4, 0.1], [-3.4, 30.8, 0.6], [-3.3, 32.0, 0.8]], 6, 6, t => 0.24 * (1 - 0.6 * t), [0.10, 0.066, 0.040], 1, true);
    for (const [x, y, z, r, s] of [[1.2, 32.0, -0.2, 2.6, 11], [3.6, 31.6, 0.3, 2.0, 12], [-1.0, 32.9, 0.6, 1.9, 13], [-3.4, 32.6, 0.9, 1.6, 14], [5.4, 31.2, 0, 1.2, 15]]) lump([x, y, z], [r, r * 0.52, r * 0.85], [0.040, 0.085, 0.024], 2.12, 0.7, s, 12, 8); done('arch', i0);

    /* two giant trunks that a storm has leant together long ago, silver from salt and sun, with broken branches */
    i0 = begin(); const BARK = [0.235, 0.190, 0.145], bark = (R, s) => (t, a, p) => R * (1.12 - 0.62 * t + 0.30 * Math.pow(1 - t, 6)) * (0.82 + 0.13 * Math.sin(a * 7 + t * 3 + s) + 0.34 * nz(p[0] * 0.5 + s, p[1] * 0.35, p[2] * 0.5));
    const TA = [[-18.5, -7, 1.2], [-17, 2, 1.2], [-13.4, 11, 0.9], [-6.4, 18.6, 0.8], [2.6, 22.6, 0.9], [11.5, 24.4, 1.4]], TB = [[17.5, -7, -1.4], [16.6, 2, -1.3], [14, 10.5, -1.0], [7.6, 17.6, -0.9], [-0.6, 21.8, -1.0], [-9, 25.8, -1.8]]; tube(TA, 40, 16, bark(2.5, 1), BARK, 1, true); tube(TB, 40, 16, bark(2.2, 4), BARK, 1, true);
    for (const [Q, t, d, l] of [[TA, 0.34, [-0.8, 0.7, 0.5], 4.5], [TA, 0.62, [-0.3, 0.9, 0.6], 5], [TA, 0.82, [0.2, 0.9, 0.5], 3.4], [TB, 0.30, [0.9, 0.5, -0.5], 4], [TB, 0.55, [0.6, 0.8, -0.5], 5.4], [TB, 0.80, [0.1, 1, -0.4], 3.2], [TA, 0.16, [-0.9, 0.5, -0.4], 3]]) { const p = cr(Q, t), e = v3.norm(d); tube([p, v3.add(p, v3.mul(e, l * 0.5)), v3.add(v3.add(p, v3.mul(e, l)), [some(-1, 1), some(0, 1), some(-0.6, 0.6)])], 8, 7, u => 0.62 * (1 - 0.7 * u), BARK, 1, true); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; for (const [x, z] of [[-17.8, 1.2], [17.2, -1.4]]) tube([[x, 2.4, z], [x + Math.sin(a) * 3, 0.9, z + Math.cos(a) * 3], [x + Math.sin(a) * 5.4, -2, z + Math.cos(a) * 5.4]], 7, 7, u => 0.95 * (1 - 0.6 * u), BARK, 1); }   // (their old roots)
    seed = 97; for (let i = 0; i < 44; i++) { const Q = i & 1 ? TA : TB, p = cr(Q, 0.36 + 0.60 * rnd()), s = Q === TA ? 1 : -1; ivy([p[0] + some(-0.5, 0.5), p[1] - 0.6, p[2] + s * some(0.5, 1.7)], some(1.6, 5.2) * (i % 6 === 0 ? 1.6 : 1), [0, 0, s * 0.7]); } done('trunks', i0);

    /* a fish with a look of great surprise */
    i0 = begin(); const SILVER = [0.62, 0.40, 0.16], EYE = [0.9, 0.9, 0.85], INK = [0.004, 0.004, 0.006]; tube([[0, 0, -1.15], [0, 0.02, -0.7], [0, 0.04, 0], [0, 0, 0.6], [0, 0, 0.95]], 12, 10, (t, a) => (0.10 + 0.40 * Math.pow(Math.sin(PI * clamp(t * 0.86 + 0.10, 0, 1)), 0.8)) * (1 - 0.42 * Math.pow(Math.sin(a), 2)), (t, a) => (Math.cos(a) < -0.2 ? [0.85, 0.80, 0.70] : v3.mul(SILVER, 0.8 + 0.4 * Math.sin(t * 40) * 0.5)), 3, true); lump([0, 0, -1.14], [0.10, 0.13, 0.07], [0.02, 0.008, 0.008], 3, 0, 1, 7, 5);
    const fin = (q, c) => { const b = q.map(e => pt(e, c, 3)), n = v3.norm(v3.cross(v3.sub(q[1], q[0]), v3.sub(q[2], q[0]))); for (const v of b) for (let e = 0; e < 3; e++) N_[v * 3 + e] = n[e] * 0.6 + (e === 1 ? 0.6 : 0); for (let j = 1; j + 1 < b.length; j++) I.push(b[0], b[j], b[j + 1], b[0], b[j + 1], b[j]); }; fin([[0, 0, 0.8], [0, 0.62, 1.55], [0, 0.10, 1.32], [0, -0.55, 1.5]], [0.80, 0.30, 0.08]); fin([[0, 0.38, -0.35], [0, 0.78, 0.10], [0, 0.34, 0.45]], [0.80, 0.30, 0.08]); for (const s of [-1, 1]) { lump([s * 0.25, 0.16, -0.78], [0.13, 0.16, 0.16], EYE, 3, 0, 1, 8, 6); lump([s * 0.35, 0.16, -0.82], [0.05, 0.085, 0.085], INK, 3, 0, 1, 7, 5); fin([[s * 0.28, -0.1, -0.35], [s * 0.62, -0.22, 0.05], [s * 0.30, -0.25, 0.1]], [0.80, 0.30, 0.08]); } done('fish', i0);
    /* a gull that has found a good place to sit */
    i0 = begin(); const WHITE = [0.72, 0.73, 0.74], GREY = [0.24, 0.27, 0.31], BEAK = [0.85, 0.42, 0.03]; tube([[0, 0.55, 0.95], [0, 0.55, 0.55], [0, 0.55, -0.05], [0, 0.72, -0.42], [0, 1.02, -0.52], [0, 1.18, -0.54]], 16, 11, t => (t < 0.62 ? 0.06 + 0.38 * Math.sin(PI * clamp(t / 0.72 + 0.06, 0, 1)) : 0.20 + 0.10 * Math.pow((0.80 - t) / 0.18, 2) * (t < 0.8 ? 1 : 0)), WHITE, 3, true); lump([0, 1.18, -0.58], [0.27, 0.25, 0.30], WHITE, 3, 0, 1, 11, 8); tube([[0, 1.14, -0.80], [0, 1.12, -1.05], [0, 1.02, -1.18]], 5, 7, t => 0.095 * (1 - 0.75 * t), BEAK, 3, true);
    for (const s of [-1, 1]) { lump([s * 0.34, 0.62, 0.32], [0.11, 0.26, 0.72], GREY, 3, 0, 1, 10, 7); lump([s * 0.20, 1.24, -0.72], [0.06, 0.075, 0.075], INK, 3, 0, 1, 7, 5); tube([[s * 0.13, 0.30, 0.02], [s * 0.13, 0.0, 0.0], [s * 0.15, -0.02, -0.20]], 5, 5, () => 0.045, BEAK, 3, true); } done('gull', i0);

    const buf = (kind, d) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, d, gl.STATIC_DRAW); return b; }, n = V.length / 3, D = new Float32Array(n * 10); for (let k = 0; k < n; k++) { for (let e = 0; e < 3; e++) { D[k * 10 + e] = V[k * 3 + e]; D[k * 10 + 3 + e] = N_[k * 3 + e]; } for (let e = 0; e < 4; e++) D[k * 10 + 6 + e] = C[k * 4 + e]; }
    const attr = (l, m, st, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, m, gl.FLOAT, false, st, o); }; vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(gl.ARRAY_BUFFER, D); attr(0, 3, 40, 0); attr(1, 3, 40, 12); attr(2, 4, 40, 24); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); if (n > 65535) throw new Error('too many points'); home.points = [n, I.length / 3];
    weave(attr, buf); foamV = gl.createVertexArray(); gl.bindVertexArray(foamV); const F = []; for (const [a, l] of [[ARCH, [[-19, 0, 11.5], [17.5, 0, 9]]], [TRUNKS, [[-18, 1, 7.5], [17.4, -1.4, 7.5]]]]) for (const [x, z, r] of l) F.push(a.at[0] + x * Math.cos(a.yaw) + z * Math.sin(a.yaw), SEA + 0.10, a.at[2] - x * Math.sin(a.yaw) + z * Math.cos(a.yaw), r); buf(gl.ARRAY_BUFFER, new Float32Array(F)); attr(0, 4, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    P = SPK.program(...SHAPE); PS = SPK.program(SHAPE[0], DARK); QP = SPK.program(...MESH); QS = SPK.program(MESH[0], DARK); FP = SPK.program(...FOAM);
    const item = (name, r, still) => { const o = { p: parts[name], at: [0, 0, 0], turn: T9(), size: 1, r, shown: false, seen: false, still }; items.push(o); return o; }; home.arch = item('arch', 34, true); home.trunks = item('trunks', 34, true); for (const [o, a] of [[home.arch, ARCH], [home.trunks, TRUNKS]]) { for (let e = 0; e < 3; e++) o.at[e] = a.at[e]; turn(o, a.yaw, 0, 0); } home.fish = item('fish', 3); home.gull = item('gull', 3); built = true;
  }
  /* yaw, pitch, roll into nine numbers (columns) */
  function turn(o, y, p, r) { const m = o.turn, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r); m[0] = cy * cr + sy * sp * sr; m[1] = cp * sr; m[2] = -sy * cr + cy * sp * sr; m[3] = -cy * sr + sy * sp * cr; m[4] = cp * cr; m[5] = sy * sr + cy * sp * cr; m[6] = sy * cp; m[7] = -sp; m[8] = cy * cp; }
  /* the ropes: fifteen down, nine across, a knot wherever two meet; round the hole they end in a thick melted rim */
  function weave(attr, buf) {
    const G = [], I = [], NX = 14, NY = 8, WX = 15, WY = 18, inside = (u, v) => Math.hypot(u * WX, (v - 0.5) * WY) < HOLE, R = 0.21, put_ = (u, v, a, r, dx, dy, bead, edge) => { G.push(u, v, a, r, dx, dy, bead, edge); return G.length / 8 - 1; };
    const rope = (Q, r, edge, sides) => { const v0 = G.length / 8, n = Q.length; Q.forEach((q, j) => { const a = Q[Math.max(0, j - 1)], b = Q[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx * WX, dy * WY) || 1; for (let i = 0; i < sides; i++) put_(q[0], q[1], i / sides * PI * 2, typeof r === 'function' ? r(j / (n - 1)) : r, dx / l * 9, dy / l * 9, 0, edge); }); for (let j = 0; j + 1 < n; j++) for (let i = 0; i < sides; i++) { const a = v0 + j * sides + i, b = v0 + j * sides + (i + 1) % sides; I.push(a, b, b + sides, a, b + sides, a + sides); } };
    const strand = f => { let Q = []; for (let i = 0; i <= 84; i++) { const q = f(i / 84); if (inside(q[0], q[1])) { if (Q.length > 1) rope(thin(Q), R, 0, 5); Q = []; } else Q.push(q); } if (Q.length > 1) rope(thin(Q), R, 0, 5); }, thin = Q => { const m = Math.max(2, Math.round((Q.length - 1) / 3)); return Array.from({ length: m + 1 }, (_, i) => Q[Math.round(i / m * (Q.length - 1))]); };
    for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1; strand(t => [u + 0.012 * Math.sin(t * 9 + i * 2), t]); } for (let j = 0; j <= NY; j++) { const v = j / NY; strand(t => [t * 2 - 1, v + 0.008 * Math.sin(t * 14 + j * 2)]); }
    const bead = (u, v, r, edge) => { const v0 = G.length / 8, n = 6, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) put_(u, v, i / n * PI * 2, r, (j / m - 0.5) * PI, 0, 1, edge); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = v0 + j * n + i, b = v0 + j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); } };
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const u = i / NX * 2 - 1, v = j / NY; if (Math.hypot(u * WX, (v - 0.5) * WY) > HOLE + 0.4) bead(u, v, i % NX && j % NY ? 0.40 : 0.55, 0); }
    const ring = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 2, r = HOLE * (1 + 0.045 * Math.sin(a * 5) + 0.03 * Math.sin(a * 8 + 1)); ring.push([Math.sin(a) * r / WX, 0.5 - Math.cos(a) * r / WY]); } rope(ring, 0.36, 1, 6); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.2; bead(Math.sin(a) * HOLE / WX, 0.5 - Math.cos(a) * HOLE / WY, 0.52, 0.9); }   // (big drops of melted rope)
    netV = gl.createVertexArray(); gl.bindVertexArray(netV); buf(gl.ARRAY_BUFFER, new Float32Array(G)); attr(0, 4, 32, 0); attr(1, 4, 32, 16); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); netN = I.length; home.ropes = [G.length / 8, I.length / 3];
  }
  const seen = (x, y, z, r) => { const m = SPK.vp, a = x - SPK.cam[0], b = y - SPK.cam[1], c = z - SPK.cam[2], w = m[3] * a + m[7] * b + m[11] * c + m[15]; if (w < -r) return false; const X = m[0] * a + m[4] * b + m[8] * c + m[12], Y = m[1] * a + m[5] * b + m[9] * c + m[13]; return Math.abs(X) < w + r * 3.2 && Math.abs(Y) < w + r * 3.2; };
  let loading = false, netSeen = false; const fishAt = { y: 0, x: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0 };
  SPK.extras.push({ id: 'way home',
    ready(dt) {
      if (!built) return; const on = story.which === 2, act = acts.now && (acts.now.id === 'flight' || acts.now.id === 'net'); loading = !!(window.FLYTEST && FLYTEST.state === 'load'); home.arch.shown = home.trunks.shown = on; if (on && K.length && (story.phase === 'landed' || (story.phase === 'landing' && story.clock > 1.4)) && !SPK.scene.on) for (const k of K) k.d.shown = false;   // (they would sit in front of the camera)
      if (on && K.length && story.phase === 'after' && !SPK.scene.on) for (const k of K) { const q = k.d.pose; if (k.i && !k.apart) { k.apart = true; q.x += 4; q.y = fly.floor(q.x, q.z) + 0.02; } q.t = S.t + k.i * 3; q.lookYaw = clamp(turnTo(q.yaw, Math.atan2(-(S.x - q.x), -(S.z - q.z))), -1.3, 1.3); q.walkAmt = 0; q.sit = 1; q.jaw = 0; }   // (they stay a while: they breathe and look after you)
      const f = home.fish, g = home.gull; f.shown = g.shown = false;
      if (act && K.length) {
        const b = K[1], a = K[0], t = S.t; if (b.fish) { f.shown = true; for (let e = 0; e < 3; e++) f.at[e] = b.g.lamp.at[e]; f.at[1] -= 0.88; f.size = 1.35; turn(f, b.p.yaw + PI / 2 + 0.35 * Math.sin(t * 16), 0.15 * Math.sin(t * 7), 0.25 * Math.sin(t * 11)); fishAt.x = f.at[0]; fishAt.y = f.at[1]; fishAt.z = f.at[2]; fishAt.vx = -Math.sin(S.yaw) * 24 + Math.cos(S.yaw) * 9; fishAt.vz = -Math.cos(S.yaw) * 24 - Math.sin(S.yaw) * 9; fishAt.vy = 8; fishAt.t = 2.2; } else if (fishAt.t > 0 && act) { fishAt.t -= dt; fishAt.vy -= 14 * dt; fishAt.x += fishAt.vx * dt; fishAt.y += fishAt.vy * dt; fishAt.z += fishAt.vz * dt; f.shown = true; f.at[0] = fishAt.x; f.at[1] = fishAt.y; f.at[2] = fishAt.z; turn(f, Math.atan2(-fishAt.vx, -fishAt.vz), clamp(fishAt.vy * 0.09, -1.2, 1), 0.3 * Math.sin(t * 20)); if (fishAt.y < SEA) { fishAt.t = 0; q0[0] = fishAt.x; q0[1] = SEA + 0.3; q0[2] = fishAt.z; fx.burst('splash', q0, { size: 0.8, n: 8 }); } }
        if (a.gull) { const h = dragon.spot(a.d, 'mouth'); g.shown = true; g.size = 1.45; for (let e = 0; e < 3; e++) g.at[e] = h.p[e] + h.u[e] * 0.55 - h.f[e] * 0.5; turn(g, a.p.yaw + a.p.look + 0.9 + 0.5 * Math.sin(t * 1.7), 0.10 * Math.sin(t * 5), 0.08 * Math.sin(t * 6.3)); } else if (on && !g.shown) { const c = Math.cos(TRUNKS.yaw), s = Math.sin(TRUNKS.yaw); g.shown = A && !A.told && acts.now.id === 'flight'; g.size = 1.25; g.at[0] = TRUNKS.at[0] + 0.8 * c; g.at[1] = SEA + 24.2; g.at[2] = TRUNKS.at[2] - 0.8 * s; turn(g, TRUNKS.yaw + PI + 0.7 * Math.sin(t * 0.4), 0, 0); }
      }
      for (const o of items) o.seen = loading || (o.shown && seen(o.at[0], o.at[1] + (o.still ? 13 : 0), o.at[2], o.r)); netSeen = loading || (on && net.on && net.k > 0.01);
    },
    draw(wet) { if (built && !wet) solid(P, QP, false); }, cast() { if (built && !(SPK.deep.under > 0.5)) solid(PS, QS, true); },
    clear(wet) { if (!built || wet || !(loading || home.arch.seen || home.trunks.seen)) return; SPK.use(FP); SPK.bindNoise(FP, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(foamV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 4); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); } });
  const far_ = o => Math.hypot(o.at[0] - S.x, o.at[2] - S.z) > SPK.reach + 36;
  function solid(p, q, sh) {
    let on = false; const c = SPK.cam; for (const o of items) { if (sh ? !(loading || (o.shown && !far_(o))) : !o.seen) continue; if (!on) { on = true; SPK.use(p); if (!sh) SPK.bindNoise(p, 4); gl.bindVertexArray(vao); } gl.uniform3f(p.u('uAt'), o.at[0] - c[0], o.at[1] - c[1], o.at[2] - c[2]); gl.uniformMatrix3fv(p.u('uTurn'), false, o.turn); gl.uniform1f(p.u('uSize'), o.size); gl.drawElements(gl.TRIANGLES, o.p[1], gl.UNSIGNED_SHORT, o.p[0] * 2); }
    if (netSeen) { const l = net.l, r = net.r, b = net.bill; SPK.use(q); gl.uniform4f(q.u('uL'), l[0] - c[0], l[1] - c[1], l[2] - c[2], net.high); gl.uniform4f(q.u('uR'), r[0] - c[0], r[1] - c[1], r[2] - c[2], net.sag); gl.uniform4f(q.u('uB'), b[0], b[1], b[2], 0); gl.uniform4f(q.u('uW'), net.wrap, net.mid[0] - c[0], net.ground + net.mid[1] - c[1], net.mid[2] - c[2]); gl.uniform4f(q.u('uO'), net.open, net.yaw + net.spin, 1 - 0.85 * net.wrap, net.k * (1 - 0.52 * net.wrap)); gl.disable(gl.CULL_FACE); gl.bindVertexArray(netV); gl.drawElements(gl.TRIANGLES, netN, gl.UNSIGNED_SHORT, 0); gl.enable(gl.CULL_FACE); on = true; }
    if (on) gl.bindVertexArray(null);
  }
  if (story.prepare) story.prepare.push(build);
  acts.about[2] = { feat: ['wing', 'Not one tumble on the way'], brave: ['lantern', 'Never once in the light'] };
})();
