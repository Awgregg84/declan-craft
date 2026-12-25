/* ===== Things to do in free flight: the ring race. What a child sees, in seconds (about):
     0  the page turns. Golden rings as tall as a house hang in the air, one behind the other, right through the bay
     1  your dragon jumps up from the meadow: 3 ... 2 ... 1 ... (it draws back like the string of a bow) and with the horn: off!
     4  the first ring: DING, a shower of sparks, whoosh, you are faster. A gem jumps out of it and circles round you from now on
        every ring rings one note higher and has a gem in the next colour of the rainbow. The next ring glows, little lights run ahead through it
    10  round the lamp, up along the waterfall, behind the mountain, down to the sea, between the tall rocks, low over the water ...
    45  a ring lies ON the sea: headlong through it, splash, under the great arch in the reef, and out again like a dolphin, with all the dolphins
    65  home. Every gem you have caught flies up and is a firework in its own colour, one note after the other: that is your tune
        and there is your time, in big numbers. The next day your own best flight flies along with you as a see-through dragon
   Nobody can lose: a ring that was missed is just gone. Whoever flies past sees the next one yawn and grow, and is drawn in more and more; whoever does
   not touch the stick at all is carried along the course. Two children fly wing to wing through the same rings (two lanes); the one behind gets more push ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, clamp, ease, sst, turnTo, GOLD } = kit, two = SPK.two, PI = Math.PI, TAU = PI * 2, SEA = fly.sea, page = typeof document === 'undefined' ? null : document;
  const DIVE = 1, LEAP = 2, WET = 3;
  /* the course: the middle of every ring, what is special about it, and what stands beside it (which of the five great lamps, or 7: the two guards) */
  const COURSE = [[28, 50, -42, 0, -1], [2, 67, -94, 0, 0], [15, 92, -164, 0, -1], [-8, 108, -222, 0, -1], [-70, 106, -226, 0, -1], [-110, 96, -166, 0, 4], [-104, 92, -98, 0, -1], [-85, 70, -20, 0, 1], [-68, 46, 29, 0, -1], [-43, 51, 63, 0, 7],
    [-27, 64, 106, 0, 2], [10, 43, 136, 0, -1], [44, 38, 150, 0, -1], [64.5, 29.8, 177, DIVE, -1], [66, 11, 211, WET, -1], [96, 17, 224, WET, -1], [112, 36.8, 184, LEAP, -1], [108, 38, 134, 0, -1], [80, 64, 80, 0, 3], [32, 50, 4, 0, -1]], N = COURSE.length;
  /* the two ways round. from: where you hang in the air before the start; to: where you glide to after the last ring; here, yaw: where you stand in the air at the end, and where you look.
     Backwards (chapter 9, the end card offers it) is the same bay and quite another flight: down where it went up, and out of the sea where one dived in */
  const WAYS = { 7: { n: 7, list: COURSE, from: [29.4, 43.5, -23], to: [25, 55, -40], here: [26, 52, -34], yaw: 0.10, out: [-68, 24] },
    9: { n: 9, list: COURSE.slice().reverse().map(c => (c[3] === LEAP ? [112, 29.8, 187, DIVE, -1] : c[3] === DIVE ? [64.5, 36.8, 175, LEAP, -1] : c[2] === 29 ? [-61, 50, 22, 0, -1] : c)), from: [29.4, 44, -24], to: [32, 55, -14], here: [31, 52, -20], yaw: PI - 0.25, out: [-27, 106] } };
  /* one gem each, once round the rainbow; and the notes: up the scale from a low A to the high D where all our music is at home */
  const COL = ['#ff3b30', '#ff5e2b', '#ff8126', '#ffa41f', '#ffc61a', '#f5e01e', '#c5e82a', '#8be534', '#46db46', '#1fd47a', '#14d2ae', '#15cfdc', '#1fb0f5', '#2f8bff', '#4a68ff', '#6d52ff', '#9346ff', '#bb40fa', '#e23fe0', '#ff45ae'], TINT = COL.map(SPK.lin), NOTE = [-3, -2, 0, 2, 4, 5, 7, 9, 10, 12, 14, 16, 17, 19, 21, 22, 24, 26, 28, 29];
  const R1 = 8.6, R2 = 11.6, set = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; return p; };

  /* ================================================= the way through the rings: a smooth line, cut into short pieces ================================================= */
  const rings = COURSE.map((c, i) => ({ i, c: [0, 0, 0], n: [0, 0, -1], kind: 0, tag: -1, s: 0, r: R1, state: 0, t: 0, big: 1, bigTo: 1, wob: 0, wobT: 9, glow: 0, pop: 0, spin: i * 1.7 }));   // (state: 0 to come, 1 flown through, 2 missed)
  const PX = [], PY = [], PZ = [], PS = []; let LONG = 0, way = null;
  function lay(w) {
    if (way === w) return; way = w; const P = [w.from, ...w.list, w.to], q = [0, 0, 0], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); PX.length = PY.length = PZ.length = PS.length = LONG = 0;
    for (let k = 0; k + 1 < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / 2.5); for (let i = 0; i < m; i++) { for (let e = 0; e < 3; e++) q[e] = cr(a[e], b[e], c[e], d[e], i / m); const l = PS.length; if (l) LONG += Math.hypot(q[0] - PX[l - 1], q[1] - PY[l - 1], q[2] - PZ[l - 1]); if (k && !i) rings[k - 1].s = LONG; PX.push(q[0]); PY.push(q[1]); PZ.push(q[2]); PS.push(LONG); } }
    for (const r of rings) { const o = w.list[r.i]; set(r.c, o[0], o[1], o[2]); r.kind = o[3]; r.tag = o[4]; const a = at(r.s - 3, [0, 0, 0]), b = at(r.s + 3, [0, 0, 0]); let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; const h = Math.hypot(x, z) || 1; if (r.kind === DIVE) y = -1.25 * h; else if (r.kind === LEAP) y = 0.45 * h; const l = Math.hypot(x, y, z); r.n = [x / l, y / l, z / l]; }
  }
  function find(s) { let a = 0, b = PS.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (PS[m] <= s) a = m; else b = m; } return a; }
  function at(s, out) { const i = find(clamp(s, 0, LONG - 0.01)), u = clamp((s - PS[i]) / Math.max(PS[i + 1] - PS[i], 0.001), 0, 1); return set(out, PX[i] + (PX[i + 1] - PX[i]) * u, PY[i] + (PY[i + 1] - PY[i]) * u, PZ[i] + (PZ[i + 1] - PZ[i]) * u); }
  /* how far along the way a place is, looked for between s0 and s1 */
  function along(x, y, z, s0, s1) { let best = 1e9, s = s0; for (let i = find(clamp(s0, 0, LONG - 1)), e = Math.min(find(clamp(s1, 0, LONG - 0.01)) + 1, PS.length - 1); i < e; i++) { const ax = PX[i], ay = PY[i], az = PZ[i], bx = PX[i + 1] - ax, by = PY[i + 1] - ay, bz = PZ[i + 1] - az, u = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz + 1e-6), 0, 1), dx = x - ax - bx * u, dy = y - ay - by * u, dz = z - az - bz * u, d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; s = PS[i] + (PS[i + 1] - PS[i]) * u; } } return s; }

  /* ================================================= the race ================================================= */
  let live = false, shown = false, phase = '', time = 0, next = 0, hits = 0, mask = 0, prog = 0, help = 0, zoom = 0, zoomTo = 33, since = 0, idleX = 0, idleY = 0, upT = 0, downT = 0, told = 0, best = null, fresh = false, card = false;
  const last = [0, 0, 0], goal = [0, 0, 0], tmp = [0, 0, 0], tmp2 = [0, 0, 0], mid = [0, 0, 0], mateS = { s: 0, m: 0, end: 0 };
  const box = () => (SPK.book && SPK.book.box) || {}, bestOf = w => { const b = box().rings, o = w.n === 9 ? b && b.back : b; return o && o.t > 0 && Array.isArray(o.g) && o.g.length > 50 ? o : null; }, mate = () => kit.mate, their = () => (kit.mate && kit.mate.n.seen ? kit.mate.n : null), lane = () => (mate() ? (fly.first ? -1 : 1) : 0), say = (t, ms) => kit.ui.say(t, ms || 3000);
  const body = out => set(out, S.x, S.y + 1.6, S.z);
  function reset() {
    time = hits = mask = prog = help = zoom = since = idleX = idleY = upT = downT = told = next = 0; fresh = card = false; mateS.s = mateS.m = mateS.end = 0; mateDone = 0; REC.length = 0; chute = null; flapWas = fly.input.flap; flapAt = -9; for (const b of booms) b.t = 9; for (const g of gems) g.on = 0; const w = mate() ? R2 : R1;
    for (const r of rings) { r.r = r.kind ? Math.min(w, 9.2) : w; r.state = r.t = r.glow = r.pop = 0; r.big = r.bigTo = 1; r.wob = 0; r.wobT = 9; }
  }
  /* what there is to win is a time. The best one is remembered together with its way through the bay */
  const REC = []; let ghost = null;
  function record() { if (REC.length / 5 <= time / 0.25 && REC.length < 3000) REC.push(Math.round(S.x * 10), Math.round(S.y * 10), Math.round(S.z * 10), Math.round((S.yaw % TAU) * 100), Math.round(S.roll * 50)); }

  const race_ = w => ({
    name: w.n === 9 ? 'Backwards!' : 'Ring race', short: 'Fly through the golden rings', needs: ['deep'], place: 'bay', get hour() { const h = SPK.book && SPK.book.hour; return ['dawn', 'gold', 'sunset', 'night', 'storm'].includes(h) ? h : 'noon'; }, prepare: [() => build(), () => { best = bestOf(w); if (best && !two.on) dragon.prepare(best.k || 'sky', { light: 1 }); }],
    job: () => 'Fly through the golden rings',
    begin() { lay(w); live = shown = true; reset(); },
    start() {
      lay(w); live = shown = true; reset(); best = bestOf(w); phase = 'count'; kit.phase('count'); kit.mood('hope'); SPK.music.play('soar'); fly.dive = false; ghost = null;
      if (best && !mate()) { ghost = kit.add({ tribe: best.k || 'sky', light: 1 }); ghost.hide = 1; ghost.shown = false; ghostS = 0; } sign(true); digit(''); gates(); try { const six = SPK.chapters[6]; if (six && six.after && SPK.book.done && SPK.book.done[6]) six.after(); } catch (e) { /* the bay as it is, then */ }
      if (!box().rings && !mate() && !filmed && w.n === 7) { filmed = true; opening(); } else for (const r of rings) r.pop = -0.10 * r.i;
    },
    stop() { live = shown = false; phase = ''; ghost = null; guard = []; if (SPK.sky) SPK.sky.rainbow = null; fly.dive = true; S.beat = undefined; if (chute) { chute = null; if (S.mode === 'film') S.mode = 'fly'; } sign(false); digit(''); result(null); },
    step(dt) { if (SPK.chapters[6] && SPK.chapters[6].after && SPK.book.done && SPK.book.done[6]) try { SPK.chapters[6].after(dt); } catch (e) { /* only for the looks */ } grumble(dt); if (phase === 'count') count(dt); else if (phase === 'race') race(dt); else if (phase === 'end') after(dt); if (phase !== 'free') lights(dt); follow(dt); gemStep(dt); boomStep(dt); board(dt); },
    share: () => ({ s: Math.round(prog), m: mask, e: Math.round(mateDone * 100) / 100 }),
    heard(w) { const n = v => typeof v === 'number' && Number.isFinite(v); if (time < 2.5) return; if (n(w.s)) mateS.s = clamp(w.s, 0, LONG); if (n(w.m)) mateS.m = w.m; if (n(w.e) && w.e > 0 && time > 20 && !mateS.end) friendHome(w.e); },   // (just after the start the other iPad may still tell about the race before)
    news(m) { if (m.t === 'ringsdone' && typeof m.e === 'number' && !mateS.end) friendHome(m.e); },
    alone() { mateS.s = mateS.m = 0; if (el.bar && !el.bar.hidden) sign(true); for (const r of rings) if (!r.state) r.r = r.kind ? Math.min(R1, 9.2) : R1; },
    more() { phase = 'free'; shown = false; result(null); sign(false); fly.dive = true; if (ghost) ghost.shown = false; kit.phase('free'); SPK.music.play('bay'); if (S.mode === 'film') { S.mode = 'fly'; S.speed = 14; S.beat = undefined; } },
  });
  SPK.chapters[7] = race_(WAYS[7]); SPK.chapters[9] = race_(WAYS[9]); lay(WAYS[7]);
  let mateDone = 0, filmed = false;

  /* only the very first time: the whole bay from above, and the rings appear one after the other, each with its note. So a child has heard the tune and seen the way before it flies */
  function opening() {
    phase = 'film'; kit.phase('film'); for (const r of rings) { r.pop = 0; r.big = r.bigTo = 1.9; } const show = i => { const r = rings[i]; if (r.pop > 0) return; r.pop = 0.01; r.wob = 0.8; r.wobT = 0; note(NOTE[i], 0, 0.8); boom(r.c, TINT[i], { r: r.r * 1.6, n: r.n, size: 9, life: 1.1 }); };
    SPK.scene.play({ shots: [{ secs: 6.6, cam: (t, u, as) => { const f = Math.max(1, 1.15 / (as || 1.4)), e = u * u * (3 - 2 * u); return { pos: [118 - 74 * e, 152 - 46 * e, (238 - 130 * e) * f], at: [-12 + 20 * e, 52, -20 - 34 * e], fov: 52, roll: -0.03 * (1 - e) }; }, step(t) { for (let i = 0; i < N; i++) if (t > 0.7 + i * 0.235) show(i); }, say: [[0.3, '', 'Twenty golden rings! Can you catch them all?']] }] },
      () => { for (const r of rings) { r.bigTo = 1; if (r.i < N - 2) r.pop = 1; else r.pop = 0; } phase = 'count'; kit.phase('count'); fly.stand(); fly.takeOff(); });
  }

  /* three, two, one: your dragon jumps up from the grass, hangs in the air in front of the first ring, draws back like the string of a bow, and off */
  const BEAT = 0.90, WHEN = 0.95, GO = WHEN + 3 * BEAT;
  function count(dt) {
    const c = kit.clock, ph = t => c > t && c - dt <= t; for (let i = 0; i < 3; i++) if (ph(WHEN + i * BEAT)) { digit(String(3 - i), COL[[0, 4, 8][i]]); note(5, 0, 0.8); sound.play('tap', { loud: 1.2 }); }
    if (S.mode === 'fly') { S.mode = 'film'; S.speed = Math.min(S.speed, 12); }
    if (S.mode === 'film') {   // (it holds its place in the air)
      const k = lane() * 5.5, r = rings[0], FROM = way.from, yaw = Math.atan2(-(r.c[0] - FROM[0]), -(r.c[2] - FROM[2])), cx = Math.cos(yaw), sx = -Math.sin(yaw), pull = sst(GO - 0.45, GO, c) * 4.5, gx = FROM[0] + cx * k - sx * pull, gz = FROM[2] + sx * k + Math.cos(yaw) * pull, e = 1 - Math.exp(-3.4 * dt);
      S.speed = ease(S.speed, 0, 6, dt); S.x += -Math.sin(S.yaw) * S.speed * dt + (gx - S.x) * e; S.z += -Math.cos(S.yaw) * S.speed * dt + (gz - S.z) * e; S.y += (FROM[1] + 0.35 * Math.sin(S.t * 5) - S.y) * e; S.yaw += turnTo(S.yaw, yaw) * (1 - Math.exp(-4 * dt)); S.pitch = ease(S.pitch, 0.10, 4, dt); S.roll = ease(S.roll, 0, 4, dt); S.turn = ease(S.turn, 0, 4, dt); S.slow = ease(S.slow, 0.9, 3, dt); S.glide = ease(S.glide, 0, 5, dt); S.fold = 0; S.legs = 1; S.lift = 0; S.beat = 1.25 + 0.6 * sst(GO - 1, GO, c); fly.shape();
    }
    tapped(c - GO); kit.ui.arrow(rings[0].c); if (c >= GO) { phase = 'race'; kit.phase('race'); digit('GO!', '#ffc61a'); sound.play('horn', { loud: 0.8 }); note(17, 0, 1); S.mode = 'fly'; S.speed = 20; S.slow = 0; S.push = 0.8; S.beat = undefined; zoom = 0.9; zoomTo = 34; body(last); boom(goalAt(4), COL_GOLD, { size: 13, life: 0.9 }); }
  }
  /* a secret for bigger children: whoever taps Flap just when it says GO shoots off with a roll. (Holding it down all the time does not count) */
  let flapWas = false, flapAt = -9, turbos = 0; const tapped = t => { const f = fly.input.flap; if (f && !flapWas) flapAt = t; flapWas = f; };
  function turbo() { turbos++; zoom = 2.0; zoomTo = 34; S.whirl = 0.001; digit('TURBO!', '#ff9a2e'); sound.play('gust', { loud: 1.2 }); note(17, 0, 0.7); note(21, 0.08, 0.7); note(24, 0.16, 0.7); note(29, 0.24, 0.9); boom(goalAt(3), COL_GOLD, { size: 15, vel: 0.9, life: 1.2 }); }
  const COL_GOLD = [1.0, 0.72, 0.24]; const goalAt = k => { const a = -Math.sin(S.yaw), b = -Math.cos(S.yaw); return set(tmp2, S.x + a * k, S.y + 1.6, S.z + b * k); };

  function race(dt) {
    time += dt; since += dt; if (time < 0.4) { tapped(time); if (time + dt >= 0.4 && flapAt > -0.35) turbo(); } if (time > 1.4 && time - dt <= 1.4) { digit(''); if (!best) say(way.n === 9 ? 'And now all of it backwards!' : 'Follow the little lights!', 2600); } if (chute) sliding(dt); body(mid); const I = fly.input, r = rings[next]; if (!r) return;
    prog = clamp(along(mid[0], mid[1], mid[2], Math.max(prog - 12, next ? rings[next - 1].s - 4 : 0), r.s + 3), 0, LONG); record(); if (ghost && told < 1 && time > 2.4 && (best.n || 0) < 4) { told = 0.5; say('See the glass dragon? That is you!', 3000); }
    /* flown through one, or past it? (Any of the next three counts: whoever cuts a corner just has one gem less) */
    for (let k = next; k < Math.min(N, next + 3); k++) { const o = rings[k], a = (last[0] - o.c[0]) * o.n[0] + (last[1] - o.c[1]) * o.n[1] + (last[2] - o.c[2]) * o.n[2], b = (mid[0] - o.c[0]) * o.n[0] + (mid[1] - o.c[1]) * o.n[1] + (mid[2] - o.c[2]) * o.n[2]; if ((a < 0) === (b < 0) || a === b) continue; const u = a / (a - b), x = last[0] + (mid[0] - last[0]) * u - o.c[0], y = last[1] + (mid[1] - last[1]) * u - o.c[1], z = last[2] + (mid[2] - last[2]) * u - o.c[2], q = Math.hypot(x, y, z), room = o.r * o.big; if (q < room + 1.2) { through(o, q); break; } if (k === next && b > a && q < 60 && prog > o.s - 14) { missed(o); break; } }
    if (phase !== 'race') return; if (since > 22) { missed(rings[next]); if (phase !== 'race') return; }   // (somebody is somewhere else altogether: the next one, then)
    last[0] = mid[0]; last[1] = mid[1]; last[2] = mid[2]; guide(dt, rings[next]); S.hang = false; kit.ui.arrow(rings[next].c);
    if (zoom > 0) { zoom -= dt; S.speed += (zoomTo - S.speed) * (1 - Math.exp(-6 * dt)); }
    const m = their(); if (m && !fly.wet && mateS.s > prog + 6) S.speed = Math.min(34, S.speed + 5.5 * sst(6, 70, mateS.s - prog) * dt);   // (whoever is behind has the wind at its back)
  }
  /* the dragon knows the way too: the less somebody steers, the more it flies by itself, and close to a ring it is drawn in softly */
  function guide(dt, r) {
    const I = fly.input, x = Math.abs(I.x) < 0.15, wet = fly.wet; idleX = x ? Math.min(3, idleX + dt) : 0; idleY = Math.abs(I.y) < 0.15 ? Math.min(3, idleY + dt) : 0; upT = I.y > 0.3 ? Math.min(6, upT + dt) : Math.max(0, upT - 2 * dt); downT = I.y < -0.3 ? Math.min(6, downT + dt) : Math.max(0, downT - 2 * dt);
    const kind = r.kind; if (kind === DIVE) dive(r); else if (kind === WET && !wet && S.mode === 'fly' && S.y < SEA + 14 && fly.bed(S.x, S.z) < SEA - 8) plunge(); else if (kind === LEAP && wet && S.mode === 'fly') leap(r); else if (!kind && wet && S.mode === 'fly' && S.y > SEA - 5) fly.leap(); if (S.mode !== 'fly') return;   // (whoever is still in the sea when the way goes on above it is lifted out)
    if (wet && (kind === WET || kind === LEAP)) S.y = Math.min(S.y, SEA - 2.6); S.air = Math.max(S.air, 0.3);   // (nobody pops up too early)
    const v = Math.max(S.speed, 9), near = r.s - prog, L = lane() * sst(70, 25, Math.abs((mateS.s || prog) - prog)) * (r.kind ? 3.4 : 4.6), hx = -r.n[2], hz = r.n[0], hl = Math.hypot(hx, hz) || 1, tx = r.c[0] + hx / hl * L, tz = r.c[2] + hz / hl * L;
    at(prog + clamp(v * 1.0, 11, 30), goal); let gx = goal[0], gy = goal[1], gz = goal[2]; if (near < 30) { const k = sst(30, 12, near); gx += (tx + r.n[0] * 4 - gx) * k; gy += (r.c[1] + r.n[1] * 4 - gy) * k; gz += (tz + r.n[2] * 4 - gz) * k; }
    const dx = gx - S.x, dy = gy - S.y - 1.6, dz = gz - S.z, off = clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.6, 1.6), kx = Math.max(sst(0.5, 1.5, idleX) * (0.75 + 0.25 * help), help * 0.45, 0.10), wild = Math.max(sst(2, 3.2, upT), sst(2, 3.2, downT)), ky = Math.max(sst(0.3, 0.9, idleY), wild, 0.12 + 0.5 * help);
    const wide = sst(0.6, 1.3, Math.abs(off)) * (wet ? 0 : 1); if (wide > 0) { zoom = Math.min(zoom, 0.6 * (1 - wide)); S.speed += (16.5 - S.speed) * (1 - Math.exp(-1.5 * wide * dt)); if (I.x * off < -0.1) S.yaw += Math.sign(off) * 0.42 * wide * Math.abs(I.x) * dt; }   // (in a tight bend it slows down by itself, and turns a little quicker for whoever steers the right way)
    S.turn += (-clamp(off * 1.9, -1.15, 1.15) - S.turn) * (1 - Math.exp(-7 * kx * dt)); S.pitch += (clamp(Math.atan2(dy, Math.max(Math.hypot(dx, dz), 5)), -0.75, 0.66) - S.pitch) * (1 - Math.exp((wild > 0.5 ? -9 : -6) * ky * dt));
    /* where will it cross the ring, if it goes on like this? That place is pushed towards the middle */
    const cp = Math.cos(S.pitch), vx = -Math.sin(S.yaw) * cp * S.speed, vy = Math.sin(S.pitch) * S.speed + S.lift, vz = -Math.cos(S.yaw) * cp * S.speed, bx = tx - S.x, by = r.c[1] - S.y - 1.6, bz = tz - S.z, d = bx * r.n[0] + by * r.n[1] + bz * r.n[2], vn = vx * r.n[0] + vy * r.n[1] + vz * r.n[2]; if (d < 0.5 || d > 62 || vn < 3) return;
    const t = d / vn; let ex = bx - vx * t, ey = by - vy * t, ez = bz - vz * t; const m = Math.hypot(ex, ey, ez), reach = (r.r + 7) * (1 + 1.6 * help) + (x ? 8 : 0), pull = sst(reach * 1.7, reach * 0.8, m) * sst(62, 34, d); if (pull < 0.01 || m < 0.2) return; const q = Math.min(1.25 * m / Math.max(t, 0.28), 6 + 12 * help + (x ? 4 : 0) + 5 * sst(24, 8, d)) * pull * dt / m; S.x += ex * q; S.y = Math.max(S.y + ey * q, fly.floor(S.x, S.z) + 0.7); S.z += ez * q;
  }
  function plunge() { S.mode = 'plunge'; S.clock = 0; S.dip = 0; S.from = { y: S.y, pitch: S.pitch, speed: S.speed, wet: false }; S.speed = Math.max(S.speed, 16); }
  /* the ring that lies on the sea, headlong through it, and the one above the sea, out through it like a dolphin: the last bit of the way there the dragon flies by itself, along a curve that ends in the middle of the ring */
  let chute = null; function dive(r) { const h = Math.hypot(r.c[0] - S.x, r.c[2] - S.z); if (S.mode !== 'fly' || fly.wet || h > 25 || h < 3 || S.y > SEA + 34 || Math.abs(turnTo(S.yaw, Math.atan2(-(r.c[0] - S.x), -(r.c[2] - S.z)))) > 1.2) return; slide(r, 20); if (told < 1) { told = 1; say('Whee! Down you go!', 2200); } }
  function leap(r) { const h = Math.hypot(r.c[0] - S.x, r.c[2] - S.z); if (h < 17 && h > 3 && S.y > SEA - 15) { slide(r, 21); sound.play('leap'); } }
  function slide(r, v) {
    const cp = Math.cos(S.pitch), w = Math.max(S.speed, 12), L = lane() * sst(70, 25, Math.abs((mateS.s || prog) - prog)) * 3.4, hl = Math.hypot(r.n[0], r.n[2]) || 1, c = [r.c[0] - r.n[2] / hl * L, r.c[1], r.c[2] + r.n[0] / hl * L], d = Math.hypot(c[0] - S.x, c[1] - S.y - 1.6, c[2] - S.z);
    chute = { r, c, v, t: 0, T: clamp(d / ((v + w) / 2), 0.4, 1.7), p: [S.x, S.y + 1.6, S.z], w: [-Math.sin(S.yaw) * cp * w, Math.sin(S.pitch) * w, -Math.cos(S.yaw) * cp * w], under: fly.wet, roll: S.roll }; S.mode = 'film'; S.beat = r.kind === DIVE ? 0.5 : 1.3;
  }
  function sliding(dt) {
    const h = chute, n = h.r.n; h.t += dt; const u = h.t / h.T, wasY = S.y; let x, y, z; if (u < 1) { const a = u * u * (3 - 2 * u), b = u * (1 - u) * (1 - u) * h.T, c = u * u * (u - 1) * h.T; x = h.p[0] + (h.c[0] - h.p[0]) * a + h.w[0] * b + n[0] * h.v * c; y = h.p[1] + (h.c[1] - h.p[1]) * a + h.w[1] * b + n[1] * h.v * c; z = h.p[2] + (h.c[2] - h.p[2]) * a + h.w[2] * b + n[2] * h.v * c; } else { const s = (h.t - h.T) * h.v; x = h.c[0] + n[0] * s; y = h.c[1] + n[1] * s; z = h.c[2] + n[2] * s; }
    const dx = x - S.x, dy = y - S.y - 1.6, dz = z - S.z, l = Math.hypot(dx, dz), g = 1 - Math.exp(-9 * dt); if (l > 0.001) S.yaw += turnTo(S.yaw, Math.atan2(-dx, -dz)) * g; S.pitch += (clamp(Math.atan2(dy, Math.max(l, 0.001)), -1.1, 1.0) - S.pitch) * g; S.speed = Math.max(10, Math.hypot(dx, dy, dz) / Math.max(dt, 0.001)); S.x = x; S.y = y - 1.6; S.z = z; S.turn = ease(S.turn, 0, 5, dt); S.roll = ease(S.roll, 0, 4, dt); S.fold = h.r.kind === DIVE ? 0.55 * sst(0.2, 0.8, u) : 0.35 * sst(1.4, 0.6, u); S.glide = 1; S.lift = S.slow = S.brake = 0; S.legs = 1;
    if ((wasY + 1.6 - SEA) * (S.y + 1.6 - SEA) < 0) { fly.splash(S.x, S.z, 1); fly.cam.shake = Math.max(fly.cam.shake, 0.4); } fly.wet = S.y < SEA;
    if (h.t > h.T + 9 / h.v) { chute = null; fly.wet = S.y < SEA; S.mode = 'fly'; S.beat = undefined; S.speed = h.v; S.fold = 0.2; S.pitch *= 0.7; }
  }

  function through(r, off) {
    for (let k = next; k < r.i; k++) rings[k].state = 2; changed = true; r.state = 1; r.t = 0; next = r.i + 1; hits++; mask |= 1 << r.i; since = 0; help = Math.max(0, help - 0.12); const m = their(), late = m ? sst(4, 60, mateS.s - prog) : 0; zoom = (fly.wet ? 0.35 : 0.5) + 0.35 * late; zoomTo = fly.wet ? 20 : Math.min(idleX, idleY) > 2 && !fly.input.flap ? 21 : 33; S.push = 0.8; if (off > r.r - 2.5) r.wob = 1; r.wob = Math.max(r.wob, 0.4); r.wobT = 0;
    const s0 = NOTE[r.i]; note(s0, 0, 1); note(s0 - 12, 0.02, 0.4); note(s0 + (s0 % 12 === 4 ? 3 : 7), 0.07, 0.35); note(s0 + 12, 0.14, 0.45); sound.play(fly.wet ? 'bubbles' : 'gust', { loud: 0.55 }); fly.cam.shake = Math.max(fly.cam.shake, 0.22);
    boom(r.c, TINT[r.i], { r: r.r * r.big, n: r.n, vel: 0.92, size: 6, life: 1.25, wet: fly.wet }); boom(r.c, COL_GOLD, { r: r.r * r.big * 0.8, n: r.n, vel: 1.02, size: 3, life: 0.9, wet: fly.wet }); gem(r); if (r.tag >= 0 && r.tag < 5) greet(r.tag); if (r.i === N - 2) say('One more! Fly home!', 2400); if (rings[next]) rings[next].bigTo = 1 + 0.45 * help; if (r.i === N - 1) finish();
  }
  /* the great lamps greet everybody who flies past */
  function greet(i) { const l = kit.lamps[i]; if (!l || !l.lit) return; fx.burst('catch', l.bowl, { size: 0.55 }); l.size = 1.5; sound.play('catch', { n: 1, at: l.bowl, loud: 0.45 }); }
  /* the two grumpy guards of the second chapter sit to the left and right of the ring between the sea rocks. Nobody gets past them. Except ... */
  let guard = []; function gates() {
    guard = [['mud', -56, 66, 0], ['night', -30, 58, 1]].map(([tribe, x, z, i]) => { const y = kit.ground(x, z) + 0.05, d = kit.add({ tribe, light: 1 }), yaw = Math.atan2(-(way.out[0] - x), -(way.out[1] - z)); d.shown = false; return { d, x, y, z, yaw, i, spin: 0, spun: 9, jaw: 0, t: i * 3, far: 999 }; });
  }
  function grumble(dt) {
    if (!guard.length) return; for (const g of guard) {
      const dx = S.x - g.x, dz = S.z - g.z, far = Math.hypot(dx, dz), q = g.d.pose; g.t += dt; g.spun += dt; g.far = far; g.d.shown = Math.hypot(g.x - SPK.cam[0], g.z - SPK.cam[2]) < 190; if (!g.d.shown) continue; g.jaw = Math.max(0, g.jaw - dt * 1.1); const u = g.spun / 1.5, turning = u < 1, e = turning ? 1 - (1 - u) * (1 - u) * (1 - u) : 1, dizzy = sst(3.6, 1.4, g.spun) * (turning ? 0.3 : 1), look = far < 95 ? clamp(turnTo(g.yaw, Math.atan2(-dx, -dz)), -1.3, 1.3) : 0.3 * Math.sin(g.t * 0.7);
      q.x = g.x; q.z = g.z; q.y = g.y + (turning ? 1.5 * Math.sin(PI * Math.min(1, u * 1.15)) : 0); q.yaw = g.yaw + (g.spun < 9 ? TAU * 3 * e * (g.i ? -1 : 1) : 0) + 0.25 * dizzy * Math.sin(g.t * 5); q.pitch = 0; q.roll = 0.16 * dizzy * Math.sin(g.t * 4.1); q.flap = turning ? (g.t * 3) % 1 : 0; q.glide = 0; q.fold = turning ? 0.25 : 1 - 0.3 * sst(0, 0.5, g.jaw); q.legs = 0; q.walk = q.walkAmt = 0; q.sit = turning ? 0 : 1; q.turn = 0; q.t = g.t; q.lookYaw = ease(q.lookYaw || 0, turning ? 0 : look, 6, dt); q.lookPitch = ease(q.lookPitch || 0, turning ? 0 : clamp(Math.atan2(S.y - g.y - 3, far), -0.4, 0.6), 5, dt); q.jaw = 0.05 + 0.7 * sst(0, 0.5, g.jaw); q.scale = 1.22; q.mood = g.spun < 5 ? 'surprised' : 'cross'; q.moodK = 1;
    }
    const gate = way.n === 9 ? N - 10 : 9; if (phase === 'race' && next >= gate - 1 && next <= gate && !guard.said && guard[0].far < 72) { guard.said = true; guard[0].jaw = 1; sound.play('hey', { n: 0, at: [guard[0].x, guard[0].y + 4, guard[0].z] }); talk('Bramble', way.n === 9 ? 'Not you again!' : 'Nobody gets past us!'); }
    if (phase === 'race' && !guard.gone && next > gate && guard[1].far < 48) { guard.gone = true; for (const g of guard) { g.spun = 0; g.jaw = 1; fx.burst('wind', [g.x, g.y + 3, g.z], { size: 1.3, dir: [0.3, 0.2, way.n === 9 ? -0.9 : 0.9] }); } sound.play('gust', { loud: 1.1 }); sound.play('hey', { n: 1, at: [guard[1].x, guard[1].y + 4, guard[1].z] }); guard.last = 1.7; }
    if (guard.last > 0) { guard.last -= dt; if (guard.last <= 0) talk('Thud', way.n === 9 ? 'And now backwards!' : 'Except ... that one.'); }
  }
  const talk = (who, text) => { if (SPK.scene.say) SPK.scene.say(who, text, 2.4); else say(text, 2400); };
  /* past it. Nothing happens, except that the next one yawns and gets bigger */
  function missed(r) { changed = true; r.state = 2; r.t = 0; since = 0; next = r.i + 1; help = Math.min(1, help + 0.34); if (rings[next]) { rings[next].bigTo = 1 + 0.55 * help; rings[next].wob = 0.8; rings[next].wobT = 0; sound.play('tickle', { n: 1 + Math.floor(help * 2), at: rings[next].c }); } if (r.i === N - 1) finish(); }

  /* ================================================= home ================================================= */
  let kept = null;
  function finish() {   // (as in a slalom: a ring that was left out costs two seconds. Otherwise the quickest way round would be the one past all the rings)
    const flown = time, extra = 2 * (N - hits); time += extra; phase = 'end'; kit.phase('end'); mateDone = time; kit.send({ t: 'ringsdone', e: Math.round(time * 100) / 100 }); kit.ui.arrow(null); const HERE = way.here, YAW = way.yaw, old = bestOf(way), first = !old; fresh = first || time < old.t; const n = (old && old.n || 0) + 1; kept = { t: time, was: first ? 0 : old.t, n, flown, extra };
    if (SPK.book && SPK.book.box) { if (fresh) { const b = box().rings || {}, o = { t: Math.round(time * 100) / 100, h: hits, n, k: S.tribe, g: REC.slice() }; if (way.n === 9) b.back = o; else if (b.back) o.back = b.back; SPK.book.box.rings = way.n === 9 ? b : o; } else old.n = n; try { SPK.book.save(); } catch (e) { /* not remembered, then */ } }
    if (hits === N) SPK.sky.rainbow = 1; sound.play('fanfare'); SPK.music.play('friends'); const x0 = S.x, y0 = S.y, z0 = S.z, v0 = S.speed, yaw0 = S.yaw, side = lane() * 6;
    const glide = (t, dt) => { const k = 1 - Math.exp(-1.15 * t), gx = HERE[0] + side, e = sst(0, 2.6, t); S.x = x0 + (gx - x0) * k; S.z = z0 + (HERE[2] - z0) * k; S.y = y0 + (HERE[1] - y0) * e + 0.5 * Math.sin(S.t * 1.4) * e; S.yaw = yaw0 + turnTo(yaw0, YAW) * e; S.speed = Math.max(0.5, v0 * Math.exp(-1.15 * t)); S.roll = -TAU * sst(0.25, 1.35, t) * (1 - (t > 1.4 ? 1 : 0)); S.pitch = 0.12 * (1 - e) + 0.10 * e; S.slow = 0.8 * e; S.turn = 0; S.glide = 0; S.lift = 0; S.fold = 0; S.legs = 1; S.beat = 1.0; };
    SPK.scene.play({ keep: true, shots: [{ secs: 6.4, cam: (t, u, as) => { wide_ = clamp((as || 1.4) / 1.4, 0.5, 1); const f = Math.max(1, 1.2 / (as || 1.4)), a = YAW + 0.32 * Math.sin(0.35 * t + 0.2), b = 15.5 * f; return { pos: [S.x + Math.sin(a) * b, S.y + 0.4 + 2.2 * Math.exp(-0.8 * t), S.z + Math.cos(a) * b], at: [S.x - Math.sin(YAW) * 8, S.y + 2.3 + 7.4 * sst(0.2, 2.2, t) * (as && as < 1 ? 1.25 : 1), S.z - Math.cos(YAW) * 8], fov: 60 }; }, step: glide }] }, () => { showTime(); if (!card) { card = true; endCard(); } });
  }
  function endCard() {
    const m = mate(), all = hits === N, a = mateS.end > 0 ? mateS.end : 0; let head = all ? 'All ' + N + ' rings!' : hits + ' rings!', text = fresh ? (kept.was ? 'Your best flight ever!' : 'Can you do it even faster?') : turbos ? 'Your best: ' + clock(kept.was) : 'Tip: tap Flap right at GO!';
    if (m) { head = !a || time <= a ? 'You are home first!' : 'What a race!'; text = !a ? 'Look, here comes your friend.' : friendText(); }
    kit.ui.card(head, text, [['m' + way.n, 'Once more!'], way.n === 9 ? ['m7', 'Forwards!'] : ['m9', 'Backwards!'], ['on', 'Fly on'], ['title', 'Back to the book']]);
  }
  const friendText = () => (Math.abs(mateS.end - kept.t) < 1.5 ? 'Nearly the same time!' : 'You two fly like the wind.');
  function friendHome(e) {
    mateS.end = e; if (phase === 'race') say('Your friend is home. Come on!', 2600); if (phase === 'end' && kept && page) { const a = page.querySelector('#card p'), b = el.time && el.time.querySelector('p'); if (card && a) a.textContent = friendText(); if (b) b.textContent = 'Your friend: ' + clock(e); } for (let i = 0; i < 5; i++) rocket(i * 0.3, TINT[(i * 5 + 2) % N], 9 + i); if (phase === 'end') sound.play('cheer', { loud: 0.8 });
  }
  /* every gem flies up and becomes a firework in its own colour: so you hear your tune once more, quickly. After that a few more now and then */
  let party = 0, sent = 0, wide_ = 1; const sky = [];   // (sky: rockets on their way: { t, x, y, z, col, note })
  function rocket(wait, col, i, n) { let o = null; for (const k of sky) if (k.t > 9) o = k; if (!o) { if (sky.length > 25) return; sky.push(o = { t: 0, x: 0, y: 0, z: 0, x0: 0, y0: 0, z0: 0, col: null, note: null, boom: false, flash: 9 }); } const HERE = way.here, a = way.yaw + (i * 0.382 % 1 - 0.5) * 1.5 * wide_, d = 58 + 34 * (i * 0.618 % 1); o.t = -wait; o.col = col; o.note = n === undefined ? null : n; o.boom = false; o.x0 = S.x; o.y0 = S.y + 2; o.z0 = S.z; o.x = HERE[0] - Math.sin(a) * d; o.z = HERE[2] - Math.cos(a) * d; o.y = 74 + 30 * (i * 0.271 % 1); }
  function after(dt) {
    const c = kit.clock; if (c < dt * 1.5) { sent = 0; party = 0; let k = 0; for (const g of gems) if (g.on === 1 && !g.pal) { rocket(1.1 + 0.13 * k, TINT[g.i], g.i, NOTE[g.i]); g.on = 2; g.t = -(1.1 + 0.13 * k); k++; } party = 2.0 + 0.13 * k; }
    if (c > party) { party = c + 0.7 + 0.9 * Math.random(); rocket(0, TINT[Math.floor(Math.random() * N)], Math.floor(Math.random() * 40)); }
    if (c > 2.4 && c - dt <= 2.4) showTime(); if (SPK.scene.on && S.mode === 'film') { if (window.FLYTEST && FLYTEST.state === 'card') { S.y += 0.7 * Math.cos(S.t * 1.4) * dt; } }
  }
  function skyStep(dt) { for (const o of sky) { if (o.t > 9) { if (o.flash < 0.3) { o.flash += dt; set(tmp, o.x, o.y, o.z); fx.glow(tmp, 15 * (1 - o.flash), o.col, 0.9 * (1 - o.flash / 0.3)); } continue; } const was = o.t; o.t += dt; if (o.t < 0) continue; if (was < 0 && o.note !== null) note(o.note, 0, 0.8); const u = Math.min(1, o.t / 1.05), e = 1 - (1 - u) * (1 - u); set(tmp, o.x0 + (o.x - o.x0) * u, o.y0 + (o.y - o.y0) * e, o.z0 + (o.z - o.z0) * u); if (u < 1) { fx.glow(tmp, 1.6, o.col, 0.9); continue; } if (!o.boom) { o.boom = true; o.t = 10; boom(tmp, o.col, { size: 46, life: 2.5, grav: 5 }); if (sent % 2) boom(tmp, COL_GOLD, { size: 20, life: 1.5, grav: 5 }); o.flash = 0; if (++sent % 3 === 1) sound.play('firework', { at: [tmp[0], tmp[1], tmp[2]], loud: 0.7 }); } } }

  /* ================================================= lights that show the way, the see-through dragon ================================================= */
  const TRAIL = Array.from({ length: 10 }, () => [0, 0, 0]);
  function lights(dt) {
    for (const r of rings) { r.t += dt; r.wobT += dt; r.spin += dt * (r.i === next ? 0.5 : 0.12); r.glow = ease(r.glow, phase !== 'end' && r.i === next ? 1 : r.i === next + 1 ? 0.18 : 0, 4, dt); if (!r.state && (phase === 'film' ? r.pop > 0 : r.i < N - 2 || next > 9)) r.pop = Math.min(1, r.pop + dt * (phase === 'film' ? 2.6 : 1.5)); r.big = ease(r.big, r.bigTo, 3, dt); }
    if (phase === 'end' || phase === 'film') return; const r = rings[next]; if (!r) return; SPK.light(r.c, 34, TINT[r.i], 1.1); fx.glow(r.c, r.r * 1.5, TINT[r.i], 0.20);
    const from = phase === 'count' ? 4 : prog + 9, len = Math.min(LONG - from, 88); if (len < 12) return; for (let i = 0; i < TRAIL.length; i++) at(from + len * i / (TRAIL.length - 1), TRAIL[i]); fx.trail(TRAIL, GOLD, phase === 'count' ? 0.7 : 0.8);
  }
  /* your best flight, flown again by a dragon made of glass */
  function follow(dt) {
    if (!ghost) return; if (phase === 'count' || phase === 'film' || phase === 'free' || !best) { ghost.shown = false; return; } const g = best.g, n = g.length / 5, t = phase === 'race' ? time : kept ? kept.flown + kit.clock : time, f = Math.min(t / 0.25, n - 1.001), i = Math.floor(f), u = f - i; if (t / 0.25 > n + 6) { ghost.shown = false; return; }
    const q = ghost.pose, o = tmp; GI = i; GN = n; for (let e = 0; e < 3; e++) { const a = P(-1, e), b = P(0, e), c = P(1, e), d = P(2, e); o[e] = 0.05 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }
    const dy = (P(1, 1) - P(0, 1)) * 0.4, dh = Math.hypot(P(1, 0) - P(0, 0), P(1, 2) - P(0, 2)) * 0.4, y0 = P(0, 3) / 100; let y1 = P(1, 3) / 100; y1 = y0 + turnTo(y0, y1); q.x = o[0]; q.y = o[1]; q.z = o[2]; q.yaw = y0 + (y1 - y0) * u; q.pitch = ease(q.pitch || 0, clamp(Math.atan2(dy, Math.max(dh, 4)), -0.9, 0.9), 6, dt); q.roll = (P(0, 4) + (P(1, 4) - P(0, 4)) * u) / 50; q.flap = ((q.flap || 0) + dt * 1.05) % 1; q.glide = 0.25; q.fold = 0; q.legs = 1; q.turn = clamp(-q.roll, -1, 1); q.t = S.t + 3; q.lookYaw = q.lookPitch = q.jaw = 0; q.scale = 1;
    const d = Math.hypot(q.x - S.x, q.y - S.y, q.z - S.z); const near = sst(4, 9, d) * sst(0.6, 1.8, time); ghost.shown = near > 0.05; ghost.hide = 0.99 - 0.17 * near; if (ghost.shown) { set(tmp, q.x, q.y + 1.8, q.z); fx.glow(tmp, 8, GLASS, 0.30 * near); } ghostS = along(q.x, q.y + 1.6, q.z, Math.max(0, ghostS - 10), ghostS + 40);
  }
  const GLASS = [0.55, 0.85, 1.0]; let ghostS = 0, GI = 0, GN = 0; const P = (k, e) => best.g[clamp(GI + k, 0, GN - 1) * 5 + e];

  /* ================================================= the gems you have caught: they circle round you, and round your friend ================================================= */
  const gems = Array.from({ length: N * 2 }, (_, i) => ({ i: i % N, pal: i >= N, on: 0, t: 0, at: [0, 0, 0], from: [0, 0, 0], k: 0 }));   // (on: 0 nowhere, 1 circling, 2 on its way up)
  function gem(r) { const g = gems[r.i]; g.on = 1; g.t = 0; const a = Math.random() * TAU, h = Math.hypot(r.n[0], r.n[2]) || 1; set(g.from, r.c[0] - r.n[2] / h * Math.cos(a) * r.r, r.c[1] + Math.sin(a) * r.r, r.c[2] + r.n[0] / h * Math.cos(a) * r.r); }
  let turn_ = 0; function gemStep(dt) {
    turn_ = (turn_ + dt * 0.55) % TAU; const m = their(); if (m) for (let i = 0; i < N; i++) { const g = gems[N + i]; if (!g.on && mateS.m >> i & 1) { g.on = 1; g.t = 0; set(g.from, rings[i].c[0], rings[i].c[1], rings[i].c[2]); } }
    for (const g of gems) { if (!g.on) continue; const o = g.pal ? m : S; if (!o) { g.on = 0; continue; } g.t += dt; if (g.on === 2) { if (g.t >= 0) g.on = 0; } const a = g.i / N * TAU + turn_, c = Math.cos(o.yaw), s = Math.sin(o.yaw), q = 7.7, x = Math.cos(a) * q, y = Math.sin(a) * q * 0.92 + 2.2, z = 1.2 * Math.sin(a * 2 + S.t), e = g.t < 0 ? 1 : sst(0, 0.75, g.t); g.k = e; for (let i = 0; i < 3; i++) { const w = i === 0 ? o.x + c * x + s * z : i === 1 ? o.y + y : o.z - s * x + c * z; g.at[i] = g.from[i] + (w - g.from[i]) * e; } }
    skyStep(dt);
  }

  /* ================================================= sparks: each shower is worked out by the chip from a few numbers ================================================= */
  const MOST = 34, booms = Array.from({ length: MOST }, () => ({ t: 9, life: 1, at: [0, 0, 0], vel: [0, 0, 0], n: [0, 0, 1], r: 0, col: [1, 1, 1], size: 1, grav: 0, seed: 0 }));
  /* o: r: the sparks start on a ring this wide (across n), size: how fast they fly apart, vel: how much of your own speed they keep, grav: how fast they fall */
  function boom(p, col, o) { let b = booms[0]; for (const k of booms) if (k.t >= k.life) { b = k; break; } else if (k.t / k.life > b.t / b.life) b = k; b.t = 0; b.life = o.life || 1; for (let i = 0; i < 3; i++) { b.at[i] = p[i]; b.col[i] = col[i]; b.n[i] = o.n ? o.n[i] : i === 2 ? 1 : 0; } const v = o.vel ? S.speed * o.vel : 0, cp = Math.cos(S.pitch); set(b.vel, -Math.sin(S.yaw) * cp * v, Math.sin(S.pitch) * v, -Math.cos(S.yaw) * cp * v); b.r = o.r || 0; b.size = o.size || 6; b.grav = o.wet ? -1 : o.grav === undefined ? 4 : o.grav; b.seed = Math.random(); }
  function boomStep(dt) { for (const b of booms) if (b.t < b.life) b.t += dt; }

  /* ================================================= how it all looks ================================================= */
  let PR = null, PS_ = null, BP = null, IB = [], VAO = [], BV = [], BB = [], turn = 0, nNear = 0, nFar = 0, nGem = 0, nBoom = 0, nCast = 0; const MAXI = 2 * N + 2 * N, ID = new Float32Array(MAXI * 16), BD = new Float32Array(MOST * 16), M = {};
  const RING_VS = `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec2 aC; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; layout(location=6) in vec4 iD; out vec3 vRp, vN, vT; out vec4 vM, vC;
  void main() {   // aA: angle round the ring, outwards, along, through. aB: the normal in the same measure, what it is made of. iA: middle, radius. iB: which way it faces, turned by. iC: glow, how far it has burst, wobble, size. iD: colour, missed
    float th = aA.x + iB.w, c = cos(th), s = sin(th), b = iC.y, R = iA.w * (1.0 + iC.z * 0.10 * cos(2.0 * aA.x) + 0.42 * b), q = aB.w > 0.5 ? 1.0 - b : 1.0 - b * b; vec3 a = vec3(aA.y * q + (aB.w > 0.5 ? b * 5.0 : 0.0), aA.zw * q); a.z += iC.z * 0.9 * cos(3.0 * aA.x);
    vec3 L = vec3(c * (R + a.x) - s * a.y, s * (R + a.x) + c * a.y, a.z) * iC.w, N = vec3(c * aB.x - s * aB.y, s * aB.x + c * aB.y, aB.z), T = vec3(-s, c, 0.0), n = iB.xyz, rt = normalize(vec3(-n.z, 0.0001, n.x)), up = cross(rt, n);
    vRp = iA.xyz - uCam + rt * L.x + up * L.y + n * L.z; vN = rt * N.x + up * N.y + n * N.z; vT = rt * T.x + up * T.y; vM = vec4(aB.w, aC, iC.x); vC = iD; gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const RING_FS = `in vec3 vRp, vN, vT; in vec4 vM, vC; out vec4 outColor;
  void main() {
    vec3 n = normalize(vN), v = normalize(-vRp), T = normalize(vT); float glow = vM.w, far = length(vRp), sh = shadowAt(vRp, n), dark = 1.0;
    if (vM.x < 0.5) {   // the band: gold, with rows of dragon scales cut into it
      float k = smoothstep(95.0, 22.0, far); vec2 q = vec2(vM.y * 60.0, vM.z * 9.0); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = vec2(fract(q.x) - 0.5, fract(q.y)); float d = length(vec2(f.x * 1.9, f.y)), e = smoothstep(0.80, 0.98, d) * (1.0 - smoothstep(1.02, 1.25, d)); dark = 1.0 - 0.50 * e * k; n = normalize(n + (T * f.x * 0.85 + cross(n, T) * (f.y - 0.45) * 0.45) * k);
    }
    float nl = max(dot(n, uSun), 0.0), nv = max(dot(n, v), 0.0), nh = max(dot(n, normalize(uSun + v + 0.00001)), 0.0), up = n.y * 0.5 + 0.5; vec3 r = reflect(-v, n), sc = uSunCol * sh, amb = mix(uGnd, mix(uHor, uZen, 0.45), up); vec3 env = mix(uGnd * 1.3, skyCol(normalize(vec3(r.x, max(r.y, 0.02), r.z))), smoothstep(-0.30, 0.25, r.y)); if (uDeepA.x > 0.5) { inSea(vRp, n, sc, amb); env = amb * 1.6; }
    vec3 c; float shine_ = five(1.0 - nv);
    if (vM.x < 0.5) { vec3 metal = vec3(1.0, 0.47, 0.070), lu = vec3(0.35, 0.45, 0.20); float run = 0.5 + 0.5 * cos((vM.y * 2.0 - uTime * 0.9) * 6.28318), in_ = uDeepA.x > 0.5 ? 0.35 : 0.04; run *= run; run *= run; run *= run; c = metal * (sc * nl * 0.52 + vec3(dot(amb, lu) * 0.42 + dot(env, lu) * 0.80 + in_) + lampLight(vRp, n)) * dark + vec3(1.0, 0.80, 0.42) * sc * 1.5 * pow(nh, 46.0) + env * shine_ * 0.35; c += (metal * 0.55 + mix(vec3(1.0, 0.70, 0.25), vC.rgb, 0.35) * 2.6 * run) * glow * dark; }
    else { float in_ = 0.5 + 0.5 * dot(n, normalize(vec3(0.3, 0.7, 0.4))); c = vC.rgb * (sc * nl * 0.45 + amb * 0.9 + 0.30 + 0.75 * in_ + glow * (1.3 + 0.9 * sin(uTime * 6.0))) + env * (0.10 + 0.9 * shine_) + sc * pow(nh, 70.0) * 1.2; }
    c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * 0.55, vC.a * 0.75); outColor = vec4(finish(air(c, vRp)), 1.0);
  }`;
  /* aS: which way a spark flies, a number of its own. aQ: the corner. iA: place, age. iB: its speed at first, size. iC: across which the ring lies, how wide it is. iD: colour, seconds it lives. iE: how fast it falls, a number for the whole shower */
  const SPARK_VS = `layout(location=0) in vec4 aS; layout(location=1) in vec2 aQ; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; layout(location=6) in vec4 iD; out vec2 vQ; out vec4 vK;
  void main() {
    float t = iA.w, life = iD.w, h = fract(aS.w + iC.x * 3.1 + iA.x), u = t / (life * (0.62 + 0.38 * h)), k = 2.1, fall = iC.w > 0.0 ? 3.0 : 5.0; vec3 d = aS.xyz, p = iA.xyz, v = d * iB.w * (0.55 + 0.45 * h);
    if (iC.w > 0.0) { vec3 n = iC.xyz, rt = normalize(vec3(-n.z, 0.0001, n.x)), up = cross(rt, n); float a = aS.w * 6.28318 * 7.0; vec3 o = rt * cos(a) + up * sin(a); p += o * iC.w; v = v * 0.8 - o * iB.w * 0.7; }
    float q = exp(-k * t); vec3 w = iB.xyz * 0.85 + v; p += iB.xyz * t * 0.92 + v * (1.0 - q) / k + vec3(0.0, -fall * t * t * 0.5, 0.0) * step(0.0, fall); vec3 V = iB.xyz * 0.12 + v * q + vec3(0.0, -fall * t, 0.0);
    vec3 c = p - uCam; float dist = max(length(c), 0.1), len = max(length(V), 0.05); vec3 dir = V / len, side = cross(dir, c / dist); side /= max(length(side), 0.05); float L = clamp(len * (iC.w > 0.0 ? 0.085 : 0.15), 0.14, 4.2) + dist * 0.0020, W = (0.10 + 0.07 * h) * (iC.w > 0.0 ? 1.0 : 3.2) + dist * 0.0018;
    float on = step(u, 1.0) * step(0.0, t); vK = vec4(mix(iD.rgb, vec3(1.0, 0.93, 0.70), 0.70 * max(1.0 - u * 9.0, 0.0)), on * (1.0 - u * u) * (0.65 + 0.35 * sin(t * 26.0 + aS.w * 90.0)) * smoothstep(0.6, 3.5, dist)); vQ = aQ; vec3 rp = c + dir * (aQ.x * L) + side * (aQ.y * W); gl_Position = on > 0.5 ? uVP * vec4(rp, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
  const SPARK_FS = `in vec2 vQ; in vec4 vK; out vec4 outColor; void main() { float b = max(1.0 - vQ.y * vQ.y, 0.0), a = b * max(1.0 - vQ.x * vQ.x, 0.0) * vK.a, w = b * b * b; vec3 c = mix(vK.rgb, vec3(1.0, 0.96, 0.86), 0.30 * w * w * w); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); a = min(a * 1.5, 1.0); outColor = vec4(c * a, a * 0.92); }`;

  /* the shapes: a band with rounded edges, twelve long gems that stick through it, and one gem alone */
  function bandOf(n, m) { const V = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * TAU, f = j / m * TAU, p = Math.cos(f), q = Math.sin(f), e = 0.62, x = 0.50 * Math.sign(p) * Math.pow(Math.abs(p), e), z = 0.98 * Math.sign(q) * Math.pow(Math.abs(q), e), nx = Math.sign(p) * Math.pow(Math.abs(p), 2 - e) / 0.50, nz = Math.sign(q) * Math.pow(Math.abs(q), 2 - e) / 0.98, l = Math.hypot(nx, nz) || 1; V.push(a, x, 0, z, nx / l, 0, nz / l, 0, i / n, j / m); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return [V, I]; }
  /* a gem with eight faces. a: where on the ring; so big sideways (t), through (z) and outwards (o); its middle so far outside the band. (On its own its long way is z) */
  function gemAt(V, I, a, t, z, o, out) { const alone = !out, X = alone ? t : o, Y = t, Z = alone ? o : z, C = [[1, 0], [0, 1], [-1, 0], [0, -1]]; for (let i = 0; i < 4; i++) for (const e of [1, -1]) { const p = C[i], q = C[(i + 1) % 4], n = SPK.v3.norm([(p[0] + q[0]) / X, (p[1] + q[1]) / Y, e / Z]), k = V.length / 10; for (const c of e > 0 ? [p, q, null] : [q, p, null]) V.push(a, out + (c ? c[0] * X : 0), c ? c[1] * Y : 0, c ? 0 : Z * e, n[0], n[1], n[2], 1, 0, 0); I.push(k, k + 1, k + 2); } }
  function build() {
    if (PR) return; PR = SPK.program(RING_VS, RING_FS); PS_ = SPK.program(RING_VS, 'void main() { }'); BP = SPK.program(SPARK_VS, SPARK_FS);
    const buf = (kind, data, how) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, how || gl.STATIC_DRAW); return b; }, near = bandOf(72, 12), far = bandOf(30, 6), one = [[], []]; for (const l of [near, far]) for (let i = 0; i < 12; i++) gemAt(l[0], l[1], i / 12 * TAU, 0.62, 0.62, 0.95, 0.78); gemAt(one[0], one[1], 0, 0.34, 0.34, 0.66, 0);
    IB = [0, 1, 2].map(() => buf(gl.ARRAY_BUFFER, ID.byteLength, gl.DYNAMIC_DRAW)); BB = [0, 1, 2].map(() => buf(gl.ARRAY_BUFFER, BD.byteLength, gl.DYNAMIC_DRAW));
    [near, far, one].forEach(([V, I], k) => { const vb = buf(gl.ARRAY_BUFFER, new Float32Array(V)), ib = gl.createBuffer(); M[k] = I.length; VAO[k] = IB.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [l, n, o] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); } gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let l = 0; l < 4; l++) { gl.enableVertexAttribArray(3 + l); gl.vertexAttribPointer(3 + l, 4, gl.FLOAT, false, 64, k * N * 64 + l * 16); gl.vertexAttribDivisor(3 + l, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); return v; }); gl.bindVertexArray(VAO[k][0]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); });
    const SV = [], SI = []; let h = 7; const rnd = () => { h = (h * 16807) % 2147483647; return h / 2147483647; }; for (let i = 0; i < 84; i++) { const y = 1 - 2 * (i + 0.5) / 84, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), w = rnd(), k = SV.length / 6; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) SV.push(Math.cos(a) * r, y, Math.sin(a) * r, w, x, z); SI.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const sb = buf(gl.ARRAY_BUFFER, new Float32Array(SV)), si = gl.createBuffer(); M.spark = SI.length; BV = BB.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let l = 0; l < 4; l++) { gl.enableVertexAttribArray(3 + l); gl.vertexAttribPointer(3 + l, 4, gl.FLOAT, false, 64, l * 16); gl.vertexAttribDivisor(3 + l, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, si); return v; }); gl.bindVertexArray(BV[0]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(SI), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  /* is a ball in the picture? */
  function seen(x, y, z, r) { const m = SPK.vp; x -= SPK.cam[0]; y -= SPK.cam[1]; z -= SPK.cam[2]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -r) return false; const a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13]; return Math.abs(a) < w + r * 3 && Math.abs(b) < w + r * 3; }
  function putOne(k, c, R, n, spin, glow, burst, wob, size, col, miss) { const o = k * 16; ID[o] = c[0]; ID[o + 1] = c[1]; ID[o + 2] = c[2]; ID[o + 3] = R; ID[o + 4] = n[0]; ID[o + 5] = n[1]; ID[o + 6] = n[2]; ID[o + 7] = spin; ID[o + 8] = glow; ID[o + 9] = burst; ID[o + 10] = wob; ID[o + 11] = size; ID[o + 12] = col[0]; ID[o + 13] = col[1]; ID[o + 14] = col[2]; ID[o + 15] = miss; }
  const face = [0, 0, 1];
  function ready() {
    nNear = nFar = nGem = nBoom = nCast = 0; if (!live || !PR) return; const cam = SPK.cam, under = SPK.deep.under > 0.5;
    if (shown) for (const r of rings) {
      const burst = r.state === 1 ? sst(0, 0.5, r.t) : 0, miss = r.state === 2 ? 1 : 0; if (burst >= 1 || (miss && r.t > 1.2) || r.pop <= 0) continue; const low = r.kind === WET; if (low !== under && r.kind !== DIVE && r.kind !== LEAP) { const d = Math.hypot(r.c[0] - cam[0], r.c[2] - cam[2]); if (low || d > 60) continue; }   // (what lies under the water is not seen from above, and the other way round)
      const d = Math.hypot(r.c[0] - cam[0], r.c[1] - cam[1], r.c[2] - cam[2]), R = r.r * r.big; if (d > 620 || !seen(r.c[0], r.c[1], r.c[2], R + 4)) continue; const w = r.wob * Math.exp(-2.6 * r.wobT) * Math.cos(r.wobT * 17) * 1.5, p = r.pop, e = p < 1 ? p * p * (3 - 2 * p) * (1 + 0.35 * Math.sin(p * PI)) : 1, size = e * (miss ? 1 - sst(0.2, 1.2, r.t) : 1); if (size < 0.01) continue;
      const k = d < 95 && nNear < N ? nNear++ : N + nFar++; putOne(k, r.c, R, r.n, r.spin, r.glow, burst, w, size, TINT[r.i], miss);
    }
    for (const g of gems) if (g.on && !(g.pal && !their())) { const far = Math.hypot(g.at[0] - cam[0], g.at[1] - cam[1], g.at[2] - cam[2]); if (far > 260 || (g.pal && far < 6) || !seen(g.at[0], g.at[1], g.at[2], 1)) continue; const a = S.t * 1.7 + g.i; set(face, Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35); const l = Math.hypot(face[0], face[1], face[2]); face[0] /= l; face[1] /= l; face[2] /= l; putOne(2 * N + nGem++, g.at, 0, face, a, 0.35, 0, 0, 1.0 + 1.2 * (1 - g.k), TINT[g.i], 0); }
    for (const b of booms) if (b.t < b.life && seen(b.at[0] + b.vel[0] * b.t, b.at[1] + b.vel[1] * b.t, b.at[2] + b.vel[2] * b.t, b.r + b.size)) { const o = nBoom++ * 16; BD[o] = b.at[0]; BD[o + 1] = b.at[1]; BD[o + 2] = b.at[2]; BD[o + 3] = b.t; BD[o + 4] = b.vel[0]; BD[o + 5] = b.vel[1]; BD[o + 6] = b.vel[2]; BD[o + 7] = b.size; BD[o + 8] = b.n[0]; BD[o + 9] = b.n[1]; BD[o + 10] = b.n[2]; BD[o + 11] = b.r; BD[o + 12] = b.col[0]; BD[o + 13] = b.col[1]; BD[o + 14] = b.col[2]; BD[o + 15] = b.life; }
    turn = (turn + 1) % 3; if (nNear + nFar + nGem) { gl.bindBuffer(gl.ARRAY_BUFFER, IB[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ID); } if (nBoom) { gl.bindBuffer(gl.ARRAY_BUFFER, BB[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BD, 0, nBoom * 16); } gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  function solid(p, shadow) { SPK.use(p); if (nNear) { gl.bindVertexArray(VAO[0][turn]); gl.drawElementsInstanced(gl.TRIANGLES, M[0], gl.UNSIGNED_SHORT, 0, nNear); } if (nFar && !shadow) { gl.bindVertexArray(VAO[1][turn]); gl.drawElementsInstanced(gl.TRIANGLES, M[1], gl.UNSIGNED_SHORT, 0, nFar); } if (nGem && !shadow) { gl.bindVertexArray(VAO[2][turn]); gl.drawElementsInstanced(gl.TRIANGLES, M[2], gl.UNSIGNED_SHORT, 0, nGem); } gl.bindVertexArray(null); }
  function sparks() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); SPK.use(BP); gl.bindVertexArray(BV[turn]); gl.drawElementsInstanced(gl.TRIANGLES, M.spark, gl.UNSIGNED_SHORT, 0, nBoom); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }

  /* ================================================= one note: a small bell of our own, on the page's instrument ================================================= */
  function note(s, wait, loud) {
    if (!sound.on || !sound.share) return; try { const h = sound.share(); if (!h || !h.X) { sound.play('jelly', { n: clamp(Math.round((s + 3) / 8), 0, 4), loud: 0.5 }); return; } const X = h.X, t = X.currentTime + 0.012 + (wait || 0), f = 220 * Math.pow(2, s / 12), g = X.createGain(); g.gain.value = 0.17 * (loud === undefined ? 1 : loud); g.connect(h.out);
      for (const [k, v, d, type] of [[1, 1, 1.5, 'triangle'], [2, 0.42, 0.9, 'sine'], [3.01, 0.22, 0.5, 'sine'], [5.43, 0.10, 0.18, 'sine']]) { if (f * k > 9000) continue; const o = X.createOscillator(), a = X.createGain(); o.type = type; o.frequency.value = f * k; a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(a); a.connect(g); o.start(t); o.stop(t + d + 0.03); if (k === 1) o.onended = () => { try { g.disconnect(); } catch (e) { /* gone already */ } }; } } catch (e) { /* no sound this time */ }
  }

  /* ================================================= on the glass: the line with the twenty rings, the clock, the big numbers ================================================= */
  const CSS = `#rg { position: absolute; top: calc(12px + var(--safe-t)); left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; height: 50px; padding: 0 16px 0 18px; border-radius: 28px; background: var(--night); border: 2px solid rgba(243, 207, 134, .8); box-shadow: 0 3px 10px rgba(0, 0, 0, .3); pointer-events: none; }
#rg[hidden] { display: none; } #rg b { font: 800 21px/1 var(--round); min-width: 2.5em; text-align: right; font-variant-numeric: tabular-nums; } #rg div { position: relative; width: min(44vw, 400px); height: 40px; } #rg div::before { content: ""; position: absolute; left: 0; right: 0; top: 24px; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, .22); }
#rg i { position: absolute; top: 21px; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: rgba(13, 33, 49, .9); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .55); } #rg i.on { background: var(--c); box-shadow: 0 0 0 1.5px #fff, 0 0 8px 1px var(--c); transform: scale(1.25); transition: transform .5s cubic-bezier(.3, 3, .5, 1); } #rg i.no { opacity: .35; }
#rg svg { position: absolute; left: 0; top: -6px; width: 34px; height: 30px; margin-left: -17px; overflow: visible; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .55)); } #rg svg.low { top: 30px; transform-origin: 50% 0; } #rg svg.gl { opacity: .6; top: 30px; } #rg .cr { display: none; } #rg svg.lead .cr { display: block; } #rg svg.low .cr { transform: translateY(36px); }
#rgbig { position: absolute; left: 0; right: 0; top: 24%; text-align: center; pointer-events: none; font: 900 clamp(110px, 27vmin, 220px)/1 var(--round); color: #ffd85a; -webkit-text-stroke: .085em #5b2c05; paint-order: stroke fill; text-shadow: 0 .05em .10em rgba(0, 0, 0, .35); } #rgbig span { display: inline-block; animation: rgpop .9s cubic-bezier(.2, 1.9, .4, 1) both; } @keyframes rgpop { 0% { transform: scale(.1); opacity: 0; } 25% { opacity: 1; } 45% { transform: scale(1.06); } 78% { transform: scale(1); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
#rgtime { position: absolute; left: 0; right: 0; top: calc(13.5% + var(--safe-t)); text-align: center; pointer-events: none; font: 900 clamp(84px, 20vmin, 176px)/1 var(--round); color: #fff3c4; -webkit-text-stroke: .08em #5b2c05; paint-order: stroke fill; font-variant-numeric: tabular-nums; } #rgtime span { display: inline-block; animation: rgin .6s cubic-bezier(.2, 1.9, .4, 1) both; } #rgtime small { font-size: .5em; } #rgtime p { margin: .12em 0 0; font: 800 clamp(20px, 3.6vmin, 32px)/1.2 var(--round); color: #fff; -webkit-text-stroke: 0; text-shadow: 0 2px 5px rgba(30, 12, 0, .8), 0 0 14px rgba(30, 12, 0, .55); } #rgtime.new { color: #ffd23a; } @keyframes rgin { from { transform: translateY(-.7em) scale(.3) rotate(-14deg); opacity: 0; } } #play.sc-film #rg { opacity: 0; } #rg { transition: opacity .4s; }`;
  const el = {}; let changed = true, led = 0, secsShown = -1, tick = 0;
  /* a small dragon seen from above, in the colour of its tribe */
  const FACE = { sky: ['#e2431c', '#ffb347'], mud: ['#96602c', '#ffc36a'], sand: ['#e2bb70', '#fff0c4'], sea: ['#1c93a8', '#8ff0dc'], rain: ['#23b790', '#ffe07a'], ice: ['#bfe4f7', '#ffffff'], night: ['#6a4cc8', '#d8c8ff'] };
  const mark = (t, c) => `<svg class="${c}" viewBox="-17 -15 34 30"><path d="M15 0C10-3 6-3 2-3C-1-9-7-13-14-14C-10-9-10-6-12-3L-16 0L-12 3C-10 6-10 9-14 14C-7 13-1 9 2 3C6 3 10 3 15 0Z" fill="${(FACE[t] || FACE.sky)[0]}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8" cy="0" r="1.9" fill="${(FACE[t] || FACE.sky)[1]}"/><path class="cr" d="M-7-13L-6-22L-2-17.500L1-24L4-17.500L8-22L9-13Z" fill="#ffd23a" stroke="#6b3300" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  function sign(on) {
    if (!page || !page.getElementById) return; if (!el.bar) { if (!on) return; const play = page.getElementById('play'); if (!play) return; const st = page.createElement('style'); st.textContent = CSS; page.head.appendChild(st); const mk = id => { const d = page.createElement('div'); d.id = id; d.hidden = true; play.insertBefore(d, page.getElementById('card')); return d; }; el.bar = mk('rg'); el.big = mk('rgbig'); el.time = mk('rgtime'); }
    el.bar.hidden = !on; if (!on) return; const x = i => (100 * rings[i].s / rings[N - 1].s).toFixed(1); el.bar.innerHTML = '<div>' + rings.map(r => `<i style="left:${x(r.i)}%;--c:${COL[r.i]}"></i>`).join('') + (ghost ? mark(best.k, 'gl') : '') + (mate() ? mark(mate().tribe, 'low') : '') + mark(S.tribe, 'me') + '</div><b>0:00</b>'; el.dots = [...el.bar.querySelectorAll('i')]; el.me = el.bar.querySelector('.me'); el.pal = el.bar.querySelector('.low'); el.gl = el.bar.querySelector('.gl'); el.clock = el.bar.querySelector('b'); changed = true; led = 0; secsShown = -1;
  }
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function board() {
    if (!el.bar || el.bar.hidden || ++tick % 5) return; const W = (el.dots[0] && el.dots[0].parentNode.offsetWidth) || 300, end = rings[N - 1].s, go = (e, s) => { if (e) e.style.transform = `translateX(${(clamp(s / end, 0, 1.02) * W).toFixed(1)}px)`; }; go(el.me, prog); go(el.pal, mateS.s); go(el.gl, ghostS); const lead = !el.pal || Math.abs(mateS.s - prog) < 5 ? 0 : mateS.s > prog ? 2 : 1; if (lead !== led) { led = lead; if (el.pal) { el.me.classList.toggle('lead', lead === 1); el.pal.classList.toggle('lead', lead === 2); } }
    const t = Math.floor(time); if (t !== secsShown) { secsShown = t; el.clock.textContent = clock(time); } if (changed) { changed = false; rings.forEach((r, i) => { el.dots[i].className = r.state === 1 ? 'on' : r.state === 2 ? 'no' : ''; }); }
  }
  function digit(t, col) { if (!el.big) return; el.big.hidden = !t; if (t) { el.big.innerHTML = `<span>${t}</span>`; el.big.style.color = col || ''; el.big.style.fontSize = t.length > 4 ? 'clamp(64px, 17vmin, 140px)' : ''; } }
  function showTime() { if (!kept || !el.time || !el.time.hidden) return; const a = clock(kept.t), d = Math.floor(kept.t * 10 % 10), m = mateS.end; el.time.className = fresh && kept.was ? 'new' : ''; el.time.innerHTML = [...a].map((c, i) => `<span style="animation-delay:${i * 0.12}s">${c}</span>`).join('') + `<small><span style="animation-delay:.55s">.${d}</span></small><p>${fresh && kept.was ? 'New best! Before: ' + clock(kept.was) : m ? 'Your friend: ' + clock(m) : hits + ' of ' + N + ' rings' + (kept.extra ? ', +' + kept.extra + ' seconds' : '')}</p>`; el.time.hidden = false; }
  function result(t) { if (el.time && !t) el.time.hidden = true; }

  /* the card in the storybook, painted with the book's own brushes (they are there when the book asks for it) */
  let painted = ''; function paint() {
    const A = SPK.art; if (painted || !A || !A.pic) return painted || '<svg viewBox="0 0 160 110"><rect width="160" height="110" fill="#7cc4ea"/><ellipse cx="80" cy="55" rx="26" ry="36" fill="none" stroke="#ffc83a" stroke-width="8"/></svg>';
    const { p, box: rect, dabs, star4, dragon: beast } = A, ln = (d, col, w, more) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"${more ? ' ' + more : ''}/>`, half = (x, y, a, b, t, w, front, c) => { const d = `M${x + b * Math.sin(t)} ${y - b * Math.cos(t)}A${a} ${b} ${(t * 57.3).toFixed(1)} 0 ${front ? 1 : 0} ${x - b * Math.sin(t)} ${y + b * Math.cos(t)}`; return ln(d, '#7a3f08', w + 2) + ln(d, front ? c[1] : c[0], w) + ln(d, front ? c[2] : c[1], w * 0.28, 'opacity=".9" stroke-dasharray="2.5 2"'); }, G = ['#c97a12', '#ffbf2e', '#fff0a8'], ring = (x, y, a, b, t, w) => half(x, y, a, b, t, w, 0, G) + half(x, y, a, b, t, w, 1, G);
    const gem = (x, y, r, c) => p(`M${x} ${y - r}L${x + r * 0.62} ${y}L${x} ${y + r}L${x - r * 0.62} ${y}Z`, c) + p(`M${x} ${y - r}L${x + r * 0.62} ${y}L${x} ${y}Z`, '#fff', 'opacity=".45"');
    painted = A.pic(B => rect(0, 0, 160, 110, B.g([[0, '#2b86cf'], [0.5, '#8fd0ee'], [0.8, '#fff2cf']])) + p(dabs(16, 5, r => [r() * 160, 6 + r() * 44, 12 + r() * 20, 1.4 + r() * 2.6, -0.06 + r() * 0.1]), '#fff', 'opacity=".55"') + p('M-4 84L16 56L27 66L50 40L68 64L86 50L108 74L130 56L164 84V112H-4Z', '#6d9cc4') + p('M50 40L60 53L53 51L48 57L41 51ZM16 56L23 62L15 61L10 65ZM86 50L95 60L87 58L80 57ZM130 56L140 64L131 63L122 63Z', '#fff', 'opacity=".9"') + p('M-4 88C36 80 118 82 164 90V112H-4Z', B.g([[0, '#35b3c8'], [1, '#0e6c98']])) + p(dabs(22, 9, r => [r() * 160, 91 + r() * 18, 5 + r() * 9, 0.5 + r() * 0.8, 0]), '#e6fbff', 'opacity=".5"')
      + ring(151, 17, 3.6, 6, 0.25, 1.7) + ring(139, 31, 6.2, 10.5, 0.2, 2.5) + half(60, 56, 15, 38, 0.10, 7, 0, G) + beast(B, 72, 62, 0.50, -11, 'red') + half(60, 56, 15, 38, 0.10, 7, 1, G)
      + [[30, 24, 4.2, '#ff4a3c'], [22, 44, 3.6, '#ff9a24'], [20, 66, 3.8, '#ffd92e'], [30, 86, 4.2, '#5be04e'], [98, 20, 3.8, '#36b6ff'], [108, 92, 4.2, '#a050ff']].map(q => gem(...q)).join('') + p([[60, 14, 5], [92, 34, 3.4], [44, 94, 3.6], [112, 60, 4.4], [12, 28, 3]].map(q => star4(...q)).join(''), '#fffbe0'), 160, 110); return painted;
  }
  SPK.extras.push({ id: 'rings', name: 'Ring race', line: 'Fly through the golden rings', get art() { return paint(); }, n: 7, badge() { const b = box().rings; return b && b.t > 0 ? 'Best ' + clock(b.t) : ''; },
    ready, draw() { if (nNear + nFar + nGem) solid(PR); }, clear() { if (nBoom) sparks(); }, cast() { if (nNear) solid(PS_, true); },
    trial: { rings, lay: n => lay(WAYS[n]), rec: REC, guards: () => guard, ghost: () => ghost, state: () => ({ phase, time, next, hits, prog, help, LONG }), at } });
})();
