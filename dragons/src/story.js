/* ===== The two missions. 1: five cold lamps, to be lit with fire (or with a burning branch, by tribes that have none). 2: a baby dragon in a
   net on a sea rock, two guards with lanterns, one who shows off and one who sneaks. Alone, a friendly dragon does the other job.
   Nobody is ever hurt: whoever is caught tumbles, whoever is beaten goes home in a huff ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, fly = SPK.fly, S = fly.s, fx = SPK.fx, things = SPK.things, sound = SPK.sound, dragon = SPK.dragon, two = SPK.two, PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turnTo = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
  const ground = (x, z) => SPK.land.H(x, z) + 1, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const story = SPK.story = { on: false, which: 0, phase: '', count: 0, clock: 0 }; let ui = null;
  /* what each tribe has. (Only four of them breathe fire) */
  const GIFTS = story.GIFTS = { sky: ['fire', 'Fire', 'breathes fire'], night: ['fire', 'Fire', 'breathes fire'], sand: ['fire', 'Fire', 'breathes fire'], mud: ['fire', 'Fire', 'breathes fire'], rain: ['venom', 'Venom', 'hides, and spits venom'], ice: ['frost', 'Frost', 'breathes frost'], sea: ['flash', 'Flash', 'lights up its stripes'] }, VOICE = { sky: 0, night: 1, sand: 2, mud: 3, rain: 4, sea: 5, ice: 6 };
  const WARM = [1.0, 0.52, 0.16], GOLD = [1.0, 0.74, 0.28], COLD = [0.40, 0.72, 1.0], LAMPLIGHT = [1.0, 0.86, 0.52], ALARM = [1.0, 0.36, 0.14], TEAL = [0.20, 0.95, 0.85];

  /* ---------- the weather: 0 a clear day, 1 dim and hazy, as it is while the lamps are out ---------- */
  let murk = 0, murkTo = 0, murkRate = 0.5; const weather = k => { SPK.sky.murk = k; };   // (sky.js does the rest)
  story.weather = k => { murk = murkTo = k; weather(k); };

  /* ---------- the other child, on the other iPad (together.js): its dragon, its breath and what it carries ---------- */
  let mate = null, torch = null, theirs = false; const torchTip = [0, 0, 0];   // (theirs: the other iPad looks after the guards and the computer's dragon, and this one only shows them)
  story.company = function () {   // the other dragon joins, changes its kind, or goes
    const m = two.on ? two.mate : null; if (mate && (!m || m !== mate.g || m.tribe !== mate.tribe || !SPK.herd.includes(mate.d))) { const i = SPK.herd.indexOf(mate.d); if (i > 0) { SPK.herd.splice(i, 1); dragon.drop(mate.d); } mate = null; }
    if (m && !mate) { dragon.prepare(m.tribe, { light: 1 }); mate = { d: add({ tribe: m.tribe, light: 1 }), tribe: m.tribe, g: m, n: m.now, look: m.look || null, roar: -9, blew: false, hid: false, goal: -1, heats: -1 }; mate.d.shown = false; } if (mate) mate.d.look = m.look || null; fly.other = mate ? mate.n : null; fly.first = !two.on || two.host; fly.place(two.on ? (two.host ? 1 : 2) : 0); if (!story.which) fly.wide = two.on ? 1 : 0;
  };
  function wear(d, n) { const q = d.pose; q.x = n.x; q.y = n.y; q.z = n.z; q.yaw = n.yaw; q.pitch = n.pitch; q.roll = n.roll; q.flap = n.flap; q.glide = n.glide; q.fold = n.fold; q.legs = n.legs; q.turn = n.turn; q.lookYaw = n.lookYaw; q.lookPitch = n.lookPitch; q.jaw = n.jaw; q.t = S.t + 7; q.scale = 1; d.hide = n.hide * n.hide * (3 - 2 * n.hide); d.shown = n.seen; }
  function fellow(dt) {
    const n = mate.g.show(S.t), d = mate.d, kind = GIFTS[mate.tribe][0], on = n.seen && n.breath > 0.02; wear(d, n); if (!n.seen) return; d.warm = ease(d.warm, on && kind === 'fire' ? n.breath : 0, on ? 12 : 5, dt); d.flash = kind === 'flash' && on ? 0.55 + 0.45 * Math.sin(S.t * 11) : ease(d.flash, kind === 'flash' ? 0.12 : 0, 3, dt); d.warmAt = undefined;
    if ((n.hide > 0.06) !== mate.hid) { mate.hid = !mate.hid; if (mate.hid) fx.burst('poof', [n.x, n.y + 1.6, n.z], { size: 0.75, n: 8 }); }
    if (on) { const m = dragon.spot(d, 'mouth'); if (!mate.blew) { if (kind === 'flash') sound.play('flash', { at: m.p }); if (kind !== 'venom' && S.t - mate.roar > 2.6) { mate.roar = S.t; sound.play('roar', { n: VOICE[mate.tribe], at: m.p }); } } if (kind === 'flash') fx.glow([n.x, n.y + 1.6, n.z], 9, TEAL, 0.5 * d.flash); else fx.stream(kind, m.p, n.aim ? v3.norm(v3.add(v3.mul(m.f, 0.35), v3.mul(v3.norm(v3.sub(n.aim, m.p)), 0.65))) : m.f, n.aim, dt, n.breath, d); } mate.blew = on;
    if (torch) { carry(torch, d, torchTip, n.mode !== 'stand'); const l = lamps[mate.heats]; if (l && !l.lit) fx.stream('fire', torchTip, v3.norm(v3.add(v3.sub(l.bowl, torchTip), [0, 5, 0])), l.bowl, dt, 0.4, torch); }
  }
  /* a burning branch in a dragon's claws: its flame, and its light on belly and throat */
  function carry(b, d, end, lit) { const h = dragon.spot(d, 'claws'), r = v3.norm(v3.cross(h.f, h.u)); for (let i = 0; i < 3; i++) { b.at[i] = h.p[i]; b.dir[i] = r[i]; end[i] = h.p[i] + r[i] * 1.35; } d.warmAt = 'claws'; d.warm = lit ? 0.6 + 0.08 * Math.sin(S.t * 13) + 0.05 * Math.sin(S.t * 29) : 0; if (lit) { fx.flame(end, 1, 1); fx.glow(end, 1.3, WARM, 0.5); SPK.light(end, 17, WARM, 0.9); } }
  /* what this iPad tells the other one twenty times a second, besides where its dragon is */
  const r3 = v => Math.round(v * 1000) / 1000, whom = g => (g.watch > 0 && !(g.hear > 0) && g.who ? (g.who === S ? 1 : mate && g.who === mate.n ? 2 : 3) : 0);
  story.share = function () {
    if (chapter) return chapter.share ? chapter.share() : null; if (story.which === 1) return { g: goal ? lamps.indexOf(goal) : -1, h: heats }; if (story.which !== 2 || !net) return null; const o = { k: net.melt.map(r3) }; if (theirs) return o; o.g = guards.map(g => [r3(g.aim), r3(g.tip), whom(g)]); if (friend) { o.f = two.pack(friend.d.pose, friend.hide, friend.breath); o.a = friend.breath > 0 && friend.aim ? friend.aim.map(r3) : null; } return o;
  };
  /* and what it hears (c: the other iPad's clock) */
  story.heard = function (w, c) {
    if (!mate || !w || typeof w !== 'object') return; if (chapter) { if (chapter.heard) chapter.heard(w, c); return; } const num = v => typeof v === 'number' && Number.isFinite(v); if (story.which === 1) { mate.goal = num(w.g) ? w.g : -1; mate.heats = num(w.h) ? w.h : -1; return; } if (story.which !== 2 || !net || !Array.isArray(w.k)) return;
    for (let i = 0; i < 4; i++) if (num(w.k[i]) && w.k[i] > net.melt[i] && story.phase !== 'landed') melt(i, w.k[i] - net.melt[i]);
    if (!two.host && Array.isArray(w.g)) for (const g of guards) { const q = w.g[g.i]; if (Array.isArray(q) && num(q[0]) && num(q[1])) g.net = q; } if (!two.host && friend && w.f) { if (!friend.g) friend.g = new two.Ghost(); friend.g.put(c, w.f, 'fly', w.a, S.t); }
  };
  /* things that happen once, on the other iPad */
  story.news = function (m) {
    if (chapter) { if (chapter.news) chapter.news(m); return; } if (m.t === 'lit' && story.which === 1 && story.phase === 'play') { const l = lamps[clamp(m.i | 0, 0, 4)]; if (!l.lit || l.out > 0) kindle(l, false); }
    else if (m.t === 'caught' && story.which === 2 && mate) { const g = guards[m.i === 1 ? 1 : 0]; tries++; if (g && !g.gone) { g.jaw = 1; sound.play('hey', { n: g.i, at: g.from }); if (two.host) for (const o of guards) see(o, mate.n, 1.6); } }
    else if (m.t === 'hop' && story.which === 2 && crumb && crumb.at === 'net') hop(m.who === (two.host ? 'host' : 'guest') ? 'me' : 'mate');
    else if (m.t === 'land' && story.which === 2 && crumb && (story.phase === 'home' || story.phase === 'free')) { if (crumb.at === 'net') hop('mate'); touchDown(); }
  };
  /* the other child has gone: whoever is left goes on alone, and the computer's dragon takes over the job that is free now */
  story.alone = function () {
    story.company(); theirs = false; if (torch) { things.remove(torch); torch = null; } if (chapter && chapter.alone) chapter.alone(); if (story.which !== 2) return; if (!friend) hire(sneak ? 'sky' : 'rain'); if (crumb && crumb.on === 'mate') { crumb.on = 'me'; if (crumb.at === 'back' || crumb.at === 'hop') { crumb.at = 'hop'; crumb.t = 0; crumb.long = 1.6; crumb.from = [crumb.p.x, crumb.p.y, crumb.p.z]; } }
  };

  /* ---------- the five great lamps. They always stand in the bay, and burn unless a mission says otherwise ---------- */
  const SPOTS = [[15, -91, 0.3], [-95, 6, 1.9], [-18, 153, 3.6], [68, 75, 5.2], [-70, -170, 2.6]], lamps = story.lamps = [], CRACK = [-60, -163]; let crack = null, flock = null, branch = null;
  story.furnish = function () { for (const [x, z, yaw] of SPOTS) { const y = ground(x, z); lamps.push({ t: things.add('lamp', [x, y, z], { yaw, lit: 1 }), bowl: [x, y + things.BOWL, z], halo: [x, y + things.BOWL + 3.6, z], heat: 1, lit: true, size: 1, dip: 0 }); fly.solid.push([x, z, 10, y + things.BOWL + 3.4]); } };
  function burnLamps(dt) {
    for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; l.size = ease(l.size, l.lit ? 1 : 0, l.lit ? 1.6 : 3.2, dt); l.dip = Math.max(0, l.dip - dt * 0.45); const p = l.size * (1 - 0.72 * sst(0, 0.5, l.dip) * (0.75 + 0.25 * Math.sin(S.t * 23 + i))); l.t.lit = Math.max(l.size, l.lit ? 0 : l.heat * 0.45); if (l.size > 0.02) { fx.flame(l.bowl, 5 * (0.35 + 0.65 * l.size), p); fx.glow(l.halo, 12.5, WARM, 0.55 * p); SPK.light(l.halo, 46, WARM, 1.5 * p); } }
  }

  /* a ring of warm light that runs out over the land from a lamp that has just caught fire */
  let waveT = 9; function wave(at) { waveT = 0; SPK.wave.x = at[0]; SPK.wave.z = at[2]; }
  function stepWave(dt) { const w = SPK.wave; if (waveT > 3.4) { w.k = 0; return; } waveT += dt; w.r = 6 + 34 * waveT + 26 * waveT * waveT; w.k = sst(0, 0.15, waveT) * sst(3.4, 0.9, waveT); }

  /* ---------- your breath: where it goes, and what it does to the world ---------- */
  const dirT = [0, 0, 0], hit = [0, 0, 0], aimT = [0, 0, 0]; let was = 0, puff = 0, lastRoar = -9, held = 0, hid = false, hideWas = 0;
  /* fire lights up what is in front of it */
  const shineAt = [0, 0, 0], FROSTY = [0.35, 0.65, 1.0], GREEN = [0.35, 1.0, 0.30]; function shine(kind, p, d, k) { for (let i = 0; i < 3; i++) shineAt[i] = p[i] + d[i] * 7; if (kind === 'fire') SPK.light(shineAt, 30, WARM, 1.7 * k); else SPK.light(shineAt, 15, kind === 'frost' ? FROSTY : GREEN, 0.7 * k); }
  function breathe(dt) {
    const me = SPK.me, kind = GIFTS[S.tribe][0], on = S.breath > 0; held = on ? held + dt : Math.max(0, held - dt * 0.3);   // (short taps add up too: some children tap where others hold)
    me.warm = ease(me.warm, on && kind === 'fire' ? S.breath : 0, on ? 12 : 5, dt); me.hide = S.hide * S.hide * (3 - 2 * S.hide);
    if (S.hide > 0.04 && !hid && S.hide > hideWas) { hid = true; sound.play('hide'); fx.burst('poof', [S.x, S.y + 1.6, S.z], { size: 0.75, n: 8 }); } else if (hid && S.hide < hideWas && S.hide < 0.85) { hid = false; sound.play('show'); } hideWas = S.hide;
    me.flash = kind === 'flash' && on ? 0.55 + 0.45 * Math.sin(S.t * 11) : ease(me.flash, kind === 'flash' ? 0.12 : 0, 3, dt); if (on && !was) { if (kind === 'flash') sound.play('flash'); if (kind !== 'venom' && S.t - lastRoar > 2.6) { lastRoar = S.t; sound.play('roar', { n: VOICE[S.tribe] }); } } was = on; if (!on) return;
    const m = dragon.spot(me, 'mouth'), aim = S.aim, up = S.pitch * 0.7 + S.aimPitch - 0.10, w = aim ? v3.norm(v3.sub(aim, m.p)) : [-Math.sin(S.yaw + S.aimYaw) * Math.cos(up), Math.sin(up), -Math.cos(S.yaw + S.aimYaw) * Math.cos(up)]; const d = v3.norm(v3.add(v3.mul(m.f, 0.35), v3.mul(w, 0.65)));
    if (kind === 'flash') { fx.glow([S.x, S.y + 1.6, S.z], 9, TEAL, 0.5 * me.flash); return; } if (fly.wet && kind !== 'venom') { if (SPK.deep.puff) SPK.deep.puff(m.p, d, dt, kind); return; } shine(kind, m.p, d, S.breath); fx.stream(kind, m.p, d, aim, dt, S.breath); if (aim || SPK.place !== 'bay') return;
    /* no target: see whether it reaches the ground or the sea, for a puff of steam or a few sparks. (Nothing that anybody built ever burns) */
    puff += dt; if (held < 0.25 || puff < 0.09) return; for (let s = 5; s < 25; s += 2.5) { const x = m.p[0] + d[0] * s, y = m.p[1] + d[1] * s, z = m.p[2] + d[2] * s, g = ground(x, z); if (y > Math.max(g, fly.sea)) continue; puff = 0; hit[0] = x; hit[1] = Math.max(g, fly.sea) + 0.2; hit[2] = z; const wet = g < fly.sea; if (kind === 'fire') { fx.burst(wet || g > 90 ? 'steam' : 'spark', hit, PUFF); if (!wet && g <= 90) fx.burst('smoke', hit, PUFF); } else if (kind === 'frost') fx.burst('snow', hit, PUFF); else fx.burst(wet ? 'splash' : 'drip', hit, PUFF); break; }
  }
  const PUFF = { size: 0.8, n: 3 };
  /* the quiet music in the background; remembered, because the menu and a hidden page silence everything */
  function mood(n) { story.tune = n; sound.mood(n); }

  /* the arrow that shows the way also tells the dragon where it is going (see fly.goal) */
  function uiNow() { const u = SPK.ui; if (u && !u.aims) { const f = u.arrow; u.aims = true; u.arrow = p => { fly.goal = p || null; f.call(u, p); }; } return u; }
  /* ---------- the way there: little lights ahead of you, a column of light at the place itself, an arrow at the edge of the picture ---------- */
  const PATH = Array.from({ length: 9 }, () => [0, 0, 0]), foot = [0, 0, 0]; let way = 0;
  function lead(to, dt, color, beam) {   // to: a place in the air. beam: how tall a light stands there (0: none)
    const dx = to[0] - S.x, dz = to[2] - S.z, dist = Math.hypot(dx, dz); ui.arrow(to); way = ease(way, dist > 34 && S.mode === 'fly' ? 1 : 0, 2.5, dt); if (beam) { foot[0] = to[0]; foot[1] = to[1] + 1; foot[2] = to[2]; fx.beam(foot, beam, 2.2, color, 0.75 * sst(14, 42, dist)); }
    if (way < 0.02) return; const L = Math.min(dist, 92), e = L * 0.55, hx = -Math.sin(S.yaw) * e * 0.5, hz = -Math.cos(S.yaw) * e * 0.5, gx = dx / Math.max(dist, 0.01), gz = dz / Math.max(dist, 0.01), ex = S.x + gx * L, ez = S.z + gz * L, ey = S.y + (to[1] + 3 - S.y) * (L / Math.max(dist, 0.01));
    for (let i = 0; i < PATH.length; i++) { const u = 0.16 + 0.84 * i / (PATH.length - 1), h = u * u * (3 - 2 * u), a = u * (1 - u) * (1 - u), b = u * u * (u - 1), p = PATH[i]; p[0] = S.x + (ex - S.x) * h + hx * 2 * a + gx * e * b; p[2] = S.z + (ez - S.z) * h + hz * 2 * a + gz * e * b; p[1] = Math.max(S.y + 1.5 + (ey - S.y) * h, fly.tops(p[0], p[2]) + 3); } fx.trail(PATH, GOLD, way);
  }

  /* ---------- other dragons: how they fly by themselves ---------- */
  function pilot(x, y, z, yaw) { return { x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, roll: 0, turn: 0, flap: (x * 0.37 + z * 0.11) % 1, glide: 0, legs: 1, fold: 0, t: Math.abs(x * 1.7 + z) % 20, spin: 0, jaw: 0, look: 0, lookUp: 0, face: null }; }
  function steer(p, gx, gy, gz, top, k, dt) {   // fly towards a place, at most `top` fast; k: how eagerly it changes its mind
    const dx = gx - p.x, dy = gy - p.y, dz = gz - p.z, d = Math.hypot(dx, dy, dz) || 1, v = Math.min(top, d * 1.25), e = 1 - Math.exp(-k * dt), oy = p.vy; p.vx += (dx / d * v - p.vx) * e; p.vy += (dy / d * v - p.vy) * e; p.vz += (dz / d * v - p.vz) * e; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const low = fly.tops(p.x, p.z) + 1.8; if (p.y < low) { p.y = ease(p.y, low, 8, dt); p.vy = Math.max(p.vy, 0); }
    const h = Math.hypot(p.vx, p.vz), to = h > 2.5 || p.face === null ? Math.atan2(-p.vx, -p.vz) : p.face, want_ = h < 0.4 && p.face === null ? 0 : turnTo(p.yaw, to), step = clamp(want_ * 3.2, -2.3, 2.3) * dt; p.yaw += step; p.turn = ease(p.turn, -step / Math.max(dt, 0.001), 5, dt); p.roll = ease(p.roll, -p.turn * 0.5 * sst(3, 12, h), 4, dt); p.pitch = ease(p.pitch, clamp(Math.atan2(p.vy, Math.max(h, 7)) * 0.85, -0.8, 0.8) + 0.30 * sst(7, 2, h), 3.5, dt);
    const work = clamp(0.35 + p.vy * 0.09 + (p.vy - oy) * 0.5 + 0.55 * sst(11, 4, h) + 0.3 * sst(18, 26, h), 0, 1.15); p.glide = ease(p.glide, 1 - sst(0.25, 0.65, work), 2.4, dt); p.flap = (p.flap + dt * (0.62 + 0.62 * work) * (p.glide > 0.97 ? 0.25 : 1)) % 1; p.t += dt;
  }
  function put(d, p, scale) { const q = d.pose; q.x = p.x; q.y = p.y; q.z = p.z; q.yaw = p.yaw; q.pitch = p.pitch; q.roll = p.roll + p.spin; q.flap = p.flap; q.glide = p.glide; q.fold = p.fold; q.legs = p.legs; q.turn = clamp(p.turn * 0.75, -1, 1); q.t = p.t; q.lookYaw = p.look - clamp(p.turn * 0.35, -0.4, 0.4); q.lookPitch = p.lookUp; q.jaw = p.jaw; q.scale = scale; }
  const add = o => { const d = dragon.make(o); SPK.herd.push(d); return d; };

  /* ================================================= mission 1 ================================================= */
  const ONE = ['The first one burns again!', 'Two! The haze is lifting.', 'Three! Look at them go.', 'Four! One more, high on the mountain.', 'All five are burning!'];
  let goal = null, flameTold = false, heats = -1;
  function startLamps() {
    for (const l of lamps) { l.out = 0.35 + 0.28 * lamps.indexOf(l); l.heat = 0; } flock = things.add('flock', [40, 160, -315], { r: 82, n: 14, scatter: 0 }); if (GIFTS[S.tribe][0] !== 'fire') branch = things.add('branch', [0, -99, 0], { dir: [1, 0, 0] }); if (mate && GIFTS[mate.tribe][0] !== 'fire') torch = things.add('branch', [0, -99, 0], { dir: [1, 0, 0] });
    murkTo = 1; murkRate = 0.62; mood('gloom'); SPK.music.play('lamps'); ui.marks('lamp', 0, 5); goal = null; flameTold = false; story.phase = 'play';
  }
  const tip = [0, 0, 0];
  /* a lamp burns again. mine: this iPad's dragon has done it */
  function kindle(l, mine) {
    l.out = 0; l.lit = true; l.heat = 1; l.size = 0.15; fx.burst('catch', l.bowl, { size: 1 }); wave(l.bowl); sound.play('catch', { n: story.count, at: l.bowl }); if (mine) { S.admire = 1.9; S.hang = false; two.send({ t: 'lit', i: lamps.indexOf(l) }); } fly.cam.shake = Math.max(fly.cam.shake, mine ? 0.55 : 0.3); ui.say(story.count === 3 && lamps[4].lit ? 'Four! Just one more.' : ONE[story.count], 3600); story.count++; ui.marks('lamp', story.count, 5); murkTo = [1, 0.84, 0.66, 0.46, 0.26, 0][story.count]; murkRate = 0.7; if (story.count === 2) mood('hope');
    if (story.count === 5) { story.phase = 'won'; story.clock = 0; S.aim = null; S.near = S.hang = false; heats = -1; ui.pulse('power', false); ui.arrow(null); goal = null; }
  }
  function stepLamps(dt) {
    const fire = GIFTS[S.tribe][0] === 'fire', c = story.clock;
    if (story.phase === 'play') {
      for (const l of lamps) if (l.out > 0) { l.out -= dt; if (l.out <= 0) { l.lit = false; fx.burst('smoke', l.halo, { size: 3, n: 10 }); if (l === lamps[0]) sound.play('gust', { loud: 0.6 }); } }
      if (c > 1.5 && c - dt <= 1.5) { sound.play('horn', { at: [-60, 90, -260] }); ui.say('Oh no! The great lamps went out.', 3800); } if (c > 3.9 && c - dt <= 3.9) ui.say(fire ? 'Follow the little lights to the first lamp' : 'You carry the flame. Follow the little lights', 5200);
      if (S.mode === 'fly' || S.mode === 'tumble') {
        /* the nearest cold lamp comes next; the one on the mountain waits until the others burn */
        let best = null, bd = 1e9; for (let i = 0; i < 5; i++) { const l = lamps[i]; if (l.lit || (i === 4 && story.count < 4)) continue; const d = Math.hypot(l.bowl[0] - S.x, l.bowl[2] - S.z) * (l === goal ? 0.6 : 1) + (mate && !two.host && i === mate.goal && story.count < 4 ? 130 : 0); if (d < bd) { bd = d; best = l; } } goal = best; if (goal) lead(goal.bowl, dt, COLD, 78);
      }
      /* the head turns to a cold lamp that is near and ahead, and the breath finds it by itself */
      let aim = null, ad = 46; S.near = false; for (const l of lamps) if (!l.lit && l.out <= 0) { const dx = l.bowl[0] - S.x, dz = l.bowl[2] - S.z, d = Math.hypot(dx, l.bowl[1] - S.y, dz); if (d < ad && (d < 9 || Math.abs(turnTo(S.yaw, Math.atan2(-dx, -dz))) < 1.45)) { ad = d; aim = l; } } if (aim) { aimT[0] = aim.bowl[0]; aimT[1] = aim.bowl[1] + 0.9; aimT[2] = aim.bowl[2]; S.aim = aimT; S.near = ad < 40; S.hang = ad < 25; } else { S.aim = null; S.hang = false; }
      ui.pulse('power', !!(fire && aim && ad < 33 && S.breath === 0)); if (fire && aim && ad < 33 && !flameTold) { flameTold = true; ui.say('Now! Hold the Fire button', 5000); }
      if (branch) carry(branch, SPK.me, tip, S.mode !== 'stand'); heats = -1;
      for (const l of lamps) if (!l.lit && l.out <= 0) {
        const mouth = Math.hypot(l.bowl[0] - S.x, l.bowl[1] - S.y - 1.5, l.bowl[2] - S.z), got = fire ? S.breath > 0 && l === aim && held > 0.28 && mouth < 31 : l === aim && far(tip, l.bowl) < 30 && S.mode === 'fly'; l.heat = clamp(l.heat + (got ? dt / (fire ? 0.62 : 0.75) : -dt * 0.25), 0, 1); if (got && !fire) { heats = lamps.indexOf(l); fx.stream('fire', tip, v3.norm(v3.add(v3.sub(l.bowl, tip), [0, 5, 0])), l.bowl, dt, 0.4, branch); } if (got && Math.floor(S.t * 12) !== Math.floor((S.t - dt) * 12)) fx.burst('spark', l.bowl, { size: 1.2, n: 4 });
        if (l.heat >= 1) kindle(l, true);
      }
    } else if (story.phase === 'won' || story.phase === 'after') {
      const at = t => c > t && c - dt <= t; flock.scatter = Math.min(1, flock.scatter + dt * 0.10); if (branch && c > 0.5) { things.remove(branch); fx.burst('smoke', tip, { size: 1, n: 4 }); branch = null; SPK.me.warmAt = undefined; } if (torch && c > 0.5) { things.remove(torch); fx.burst('smoke', torchTip, { size: 1, n: 4 }); torch = null; }
      if (story.phase === 'after') return; if (at(0.9)) { sound.play('cheer', { at: [-20, 70, 40] }); mood(''); }
      /* the surprise: the mountain coughs */
      if (at(2.4)) { const y = ground(CRACK[0], CRACK[1]); if (!crack) crack = things.add('crack', [CRACK[0], y, CRACK[1]], { open: 0, yaw: 0.6 }); const p = [CRACK[0] - 2, y + 4, CRACK[1] - 1], D = Math.max(26, Math.hypot(S.x - p[0], S.y - p[1], S.z - p[2])); fly.watch({ at: p, fov: clamp(2 * Math.atan(19 / D) * 180 / PI, 8, 52), near: 27, push: [0.34, 0.94] }); ui.quiet(true); }
      /* a rumble that swells, then the cough itself: exactly when it is heard */
      const boom = 2.9 + ((sound.when && sound.when.cough) || 2); if (at(2.9)) sound.play('cough', { at: [CRACK[0], crack.at[1], CRACK[1]] }); if (c > 3.4 && c < boom) { fly.cam.shake = Math.max(fly.cam.shake, 0.25 + 0.6 * sst(3.4, boom, c)); if (crack) crack.open = sst(boom - 1.6, boom, c); } if (crack) crack.warm = sst(boom - 1.4, boom, c) * sst(boom + 2.6, boom + 0.5, c);   // (for a moment something glows deep down in there: a clue for later)
      if (at(boom)) { fx.burst('cough', [CRACK[0], crack.at[1] + 0.5, CRACK[1]], { size: 1.2 }); fly.cam.shake = 1.5; for (const l of lamps) l.dip = 1; } if (at(boom + 1.5)) ui.say('What was THAT?', 3800); if (at(boom + 3.4)) { fly.unwatch(); ui.quiet(false); } if (at(boom + 4.6)) { sound.play('fanfare'); mood('hope'); SPK.music.play('friends'); }
      if (at(boom + 6.2)) { story.phase = 'after'; SPK.book.finish(1); ui.card('All five lamps are burning!', 'But what was that?', [['m2', 'Next chapter'], ['on', 'Fly on'], ['title', 'Back to the book']]); }
    }
  }

  /* ================================================= mission 2 ================================================= */
  const NEST = [-30, 58], POSTS = [[-56, 66], [-8, 76]], NET_R = 10.5; let top = 54, nest = null, net = null, crumb = null, friend = null, guards = [], sneak = false, calm_ = 0, tries = 0, safe = 0;
  const nestAt = [0, 0, 0], knotAt = [0, 0, 0];
  function startNet() {
    sneak = S.tribe === 'rain'; top = ground(NEST[0], NEST[1]); nestAt[0] = NEST[0]; nestAt[1] = top + 1.4; nestAt[2] = NEST[1]; nest = things.add('nest', [NEST[0], top, NEST[1]], {}); net = things.add('net', [NEST[0], top, NEST[1]], { melt: [0, 0, 0, 0], gone: 0 }); tries = 0; safe = 0; calm_ = 0;
    const look = ['mud', 'night', 'sand', 'sky'].filter(t => t !== S.tribe && !(mate && t === mate.tribe)); guards = POSTS.map(([x, z], i) => { const y = ground(x, z), perch = things.add('perch', [x, y, z], { r: 5, yaw: i * 1.7 }), yaw = Math.atan2(-(NEST[0] - x), -(NEST[1] - z)); return { i, d: add({ tribe: look[i], light: 1 }), perch, lamp: things.add('lantern', [x, y + 4, z], { dir: [0, 0, -1], glow: 1 }), home: yaw, body: yaw, y: y + (things.PERCH || 0.5), x, z, aim: yaw, tip: 0, watch: 0, still: 0, spy: 0, cross: 0, jaw: 0, gone: false, p: null, t: 0, col: [1, 0.86, 0.52], dir: [0, 0, -1], from: [x, y + 5, z], on: false, seen: 0, clear: true }; });
    crumb = { d: add({ tribe: 'ice', baby: 1, light: 1 }), at: 'net', on: 'me', size: BABY[0], t: 0, p: pilot(NEST[0], top + 0.55, NEST[1], 0), squeak: 6 }; crumb.p.fold = 1; crumb.p.legs = 0;
    /* one sneak and one show-off: with two children the computer's dragon only does the job that nobody has taken */
    const rains = (sneak ? 1 : 0) + (mate && mate.tribe === 'rain' ? 1 : 0); friend = null; if (!mate) hire(sneak ? 'sky' : 'rain'); else if (rains !== 1) hire(rains ? 'sky' : 'rain');
    murkTo = 0.55; murkRate = 0.6; mood('sneak'); SPK.music.play('sneak'); ui.marks('knot', 0, 4); if (!sneak) ui.eyes(0, 0); story.phase = 'go'; story.count = 0; netFilm();
  }
  /* the film at the start of chapter 2: the baby in the net, the two guards, and off you go */
  function netFilm() {
    const N = NEST, y = top, A = guards[0], B = guards[1], far_ = a => Math.max(1, 1.25 / a), k = (a, b, u) => a + (b - a) * u, ez = u => u * u * (3 - 2 * u);
    SPK.scene.play({ shots: [
      { secs: 5.5, cam: (t, u, a) => ({ pos: [N[0] + k(26, 6.5, ez(u)) * far_(a), y + k(16, 3.4, ez(u)), N[1] + k(-30, -7.5, ez(u)) * far_(a)], at: [N[0], y + 1.5, N[1]], fov: 42 }), say: [[0.4, '', 'On a rock in the sea sat a very small dragon in a very big net.'], [4.4, 'Crumb', 'Squeak?']], start() { sound.play('squeak', { n: 1, at: nestAt }); } },
      { secs: 6.2, cam: (t, u, a) => { const g = t < 3 ? A : B, s = g === A ? 1 : -1; return { pos: [g.x + s * 9 * far_(a), g.y + 3.2 + 0.4 * u, g.z - 10 * far_(a)], at: [g.x, g.y + 2.6, g.z], fov: 38 }; }, say: [[0.3, 'Bramble', 'Nobody gets past us!'], [3.2, 'Thud', 'Nobody! Except ... who?']], start() { A.jaw = B.jaw = 0.6; sound.play('grunt', { n: 0, at: A.from }); } },
    ] }, () => { story.clock = 0; if (S.mode === 'stand' || S.mode === 'film') { fly.stand(); fly.takeOff(); } });
  }
  function hire(tribe) { const x = fly.middle[0] + 14, z = fly.middle[1] - 6, near = story.phase === 'work' || story.phase === 'free'; friend = { d: add({ tribe, light: 1 }), p: near ? pilot(NEST[0] + 60, top + 24, NEST[1] - 50, 0.3) : pilot(x, fly.floor(x, z) + 3, z, 0.3), job: 'follow', a: 0, t: 0, show: 4, breath: 0, hide: 0, free: 0, aim: null, g: null }; }
  /* the baby jumps onto somebody's back: 'me' or 'mate' */
  function hop(on) { const b = crumb; b.on = on; b.at = 'hop'; b.t = 0; b.from = [b.p.x, b.p.y, b.p.z]; b.long = 1.3 + Math.min(27, Math.hypot(rider().x - b.p.x, rider().y - b.p.y, rider().z - b.p.z)) * 0.02; ui.arrow(null); }
  const rider = () => (crumb.on === 'mate' && mate ? mate.n : S), seat = () => dragon.spot(crumb.on === 'mate' && mate ? mate.d : SPK.me, 'back');
  function touchDown() { if (S.mode !== 'land' && S.mode !== 'stand') fly.land(); story.phase = 'landing'; story.clock = 0; fly.anchor = fly.stage = null; ui.arrow(null); ui.quiet(true); }
  const melted = () => (net.melt[0] >= 1) + (net.melt[1] >= 1) + (net.melt[2] >= 1) + (net.melt[3] >= 1);
  function melt(i, k, by) {   // a knot gets softer; k: how much. by: who does it (for the sound)
    if (net.melt[i] >= 1) return; net.melt[i] = Math.min(1, net.melt[i] + k); const p = things.knot(net, i); if (Math.random() < k * 18) fx.burst('drip', p, { size: 0.8, n: 2 }); if (net.melt[i] < 1) return; story.count = melted(); fx.burst('pop', p, { size: 1 }); sound.play('pop', { n: story.count - 1, at: p }); ui.marks('knot', story.count, 4);
    /* a knot that bursts makes a noise: the guards prick up their ears, and a moment later both lanterns swing to the net */
    if (story.count < 4) { for (const g of guards) if (g.hear > 0) g.hear = Math.max(g.hear, 2.5); else { g.hear = 3.6 - 0.2 * Math.min(tries, 4); g.told = false; } if (friend && friend.job === 'show') { friend.show = Math.max(2.7, Math.min(friend.show, 3.1)); friend.told = false; } }
    if (story.count === 4) { story.phase = 'free'; story.clock = 0; fly.anchor = fly.stage = null; S.aim = null; S.near = false; ui.pulse('power', false); ui.pulse('slow', false); sound.play('squeak', { n: 0, at: nestAt }); ui.say(sneak ? 'Crumb is free!' : 'Crumb is free! Come and fetch him', 4200); ui.eyes(null); mood('hope'); for (const g of guards) { g.leave = 1.6 + g.i * 1.1; g.jaw = 1; } sound.play('hey', { n: 0, at: guards[0].from }); }
  }
  /* a guard: sits on its rock and swings its lantern to and fro across the nest, unless somebody makes a noise */
  function guard(g, dt) {
    g.t += dt; const d = g.d, q = d.pose, c = story.clock, tired = 1 - 0.11 * Math.min(tries, 4);   // (every tumble makes the guards a little sleepier, and nobody says so)
    if (g.gone) { if (g.p) { g.p.jaw = 0; steer(g.p, g.p.x + 200 * g.ox, g.y + 90, g.p.z + 200 * g.oz, 21, 1.1, dt); put(d, g.p, 1.22); g.fade = (g.fade || 0) + dt; d.shown = g.fade < 14; g.lamp.shown = false; } return; }
    /* where it wants to look */
    const wide = sneak || !!(mate && mate.tribe === 'rain'); let to = g.home + (wide ? 1.02 + 0.1 * g.i : 0.36) * Math.sin(g.t * 0.80 * tired - g.i * 0.55), up = Math.atan2(top + 1.2 - g.from[1], 27) - 0.10 * (1 - Math.cos(turnTo(g.home, to))), quick = 3.2; g.watch = Math.max(0, g.watch - dt);
    g.hear = Math.max(0, (g.hear || 0) - dt); if (g.hear > 2.5 && !g.told) { g.told = true; g.still = g.aim; if (g.i === story.count % 2) sound.play('grunt', { n: g.i, at: g.from }); }
    if (theirs && g.net) { const k = g.net[2], who = k === 1 && mate ? mate.n : k === 2 ? S : k === 3 && friend ? friend.p : null; if (who && !(g.watch > 0) && S.t - (g.said || -9) > 3.5) { g.said = S.t; sound.play('grunt', { n: g.i, at: g.from }); } g.who = who; g.watch = who ? 0.4 : 0; }
    const w = g.watch > 0 && g.hear <= 0 ? g.who : null; if (theirs && g.net) { to = g.net[0]; up = g.net[1]; quick = 9; } else if (g.hear > 2.5) { to = g.still; up = g.tip + 0.05; } else if (g.hear > 0) { to = g.home + 0.10 * Math.sin(g.t * 2.6); up = Math.atan2(top + 1.2 - g.from[1], 27); quick = 1.7 * tired; } else if (w) { const dx = w.x - g.from[0], dz = w.z - g.from[2]; to = Math.atan2(-dx, -dz); up = Math.atan2(w.y + 1.5 - g.from[1], Math.hypot(dx, dz)); quick = 4.2; } else if (story.phase === 'free') { to = g.home; up = Math.atan2(top + 3 - g.from[1], 27); }
    const turn = turnTo(g.aim, to); g.spin = clamp(turn * quick, -2.6, 2.6); g.aim += g.spin * dt; g.tip = ease(g.tip, clamp(up, -0.7, 1.0), 4, dt); const off = turnTo(g.body, g.aim), shuffle = Math.abs(off) > 1.15 || (Math.abs(off) > 0.12 && Math.abs(turnTo(g.home, g.aim)) < 0.5 && w === null && Math.abs(turnTo(g.body, g.home)) > 0.3); g.walk = ease(g.walk || 0, shuffle ? 1 : 0, 5, dt); g.body += clamp((w ? off : turnTo(g.body, g.home)) * 1.4, -1.3, 1.3) * dt * g.walk; g.step = ((g.step || 0) + dt * 0.9 * g.walk) % 1;
    g.jaw = Math.max(0, g.jaw - dt * 0.9); q.x = g.x; q.y = g.y; q.z = g.z; q.yaw = g.body; q.pitch = 0; q.roll = 0; q.flap = 0; q.glide = 0; q.fold = 1 - 0.55 * sst(0, 0.5, g.jaw); q.legs = 0; q.walk = g.step; q.walkAmt = 0.55 * g.walk; q.sit = 1 - g.walk; q.turn = 0; q.t = g.t + g.i * 3.3; q.lookYaw = clamp(turnTo(g.body, g.aim), -1.4, 1.4); q.lookPitch = clamp(g.tip, -0.6, 0.8); q.jaw = 0.10 + 0.6 * sst(0.1, 0.6, g.jaw); q.scale = 1.22;
    const m = dragon.spot(d, 'mouth'), l = g.lamp; l.shown = true; l.at[0] = m.p[0] + m.f[0] * -0.28; l.at[1] = m.p[1] + 0.03; l.at[2] = m.p[2] + m.f[2] * -0.28; const cp = Math.cos(g.tip); g.dir[0] = -Math.sin(g.aim) * cp; g.dir[1] = Math.sin(g.tip); g.dir[2] = -Math.cos(g.aim) * cp; l.dir = g.dir; l.glow = 1; g.from[0] = l.at[0] + g.dir[0] * 0.55; g.from[1] = l.at[1] - 0.88 + g.dir[1] * 0.55; g.from[2] = l.at[2] + g.dir[2] * 0.55;
    g.red = ease(g.red || 0, (w && ((sneak && w === S) || (mate && mate.tribe === 'rain' && w === mate.n))) || (sneak && story.lit && inBeam(g, S.x, S.y + 1.2, S.z, 2.2) < 1) ? 1 : 0, 6, dt); for (let i = 0; i < 3; i++) g.col[i] = LAMPLIGHT[i] + (ALARM[i] - LAMPLIGHT[i]) * g.red; g.len = ease(g.len || REACH, w ? clamp(Math.hypot(w.x - g.from[0], w.y - g.from[1], w.z - g.from[2]) + 5, 12, REACH) : REACH, 5, dt); fx.cone(g.from, g.dir, g.len, WIDE, g.col, w ? 0.75 : 0.95);   // (it ends a little way behind whoever it shines on, or it would shine into your eyes)
    g.clear = Math.abs(turnTo(g.aim, Math.atan2(-(NEST[0] - g.from[0]), -(NEST[1] - g.from[2])))) > 0.42;   // (is the nest in the dark just now?)
    if (g.leave !== undefined && (g.leave -= dt) <= 0) { g.gone = true; const dx = g.x - NEST[0], dz = g.z - NEST[1], n = Math.hypot(dx, dz); g.ox = dx / n * 0.55 + 0.35; g.oz = -0.8; g.p = pilot(g.x, g.y, g.z, g.body); g.p.vy = 7; g.lamp.shown = false; fx.burst('huff', m.p, { size: 1.3 }); fx.burst('dust', [g.x, g.y, g.z], { size: 1.6 }); sound.play('huff', { at: g.from }); sound.play('takeoff', { at: g.from }); }
  }
  const REACH = 46, WIDE = 0.165, BABY = [0.52, 0.38];   // (BABY: how big he is in the net, where you see him from far away, and on your back)
  /* how far off the middle of a beam a place is: below 1 it is in the light */
  function inBeam(g, x, y, z, room) { const dx = x - g.from[0], dy = y - g.from[1], dz = z - g.from[2], a = dx * g.dir[0] + dy * g.dir[1] + dz * g.dir[2], d = Math.hypot(dx, dy, dz); if (a <= 0 || a > REACH) return 9; return Math.sqrt(Math.max(0, d * d - a * a)) / (a * Math.tan(WIDE) + room); }
  function see(g, who, secs) { g.watch = secs; g.who = who; }

  /* too close to a guard: he blows you away */
  function shoo(g) { g.cross = 5; g.jaw = 1; sound.play('hey', { n: g.i, at: g.from }); sound.play('gust', { at: g.from }); sound.play('tumble'); fx.burst('wind', [S.x, S.y + 1.5, S.z], { size: 1.5, dir: v3.norm([S.x - g.from[0], 0.1, S.z - g.from[2]]) }); fly.tumble(g.from); fly.cam.shake = 0.7; ui.say('Not so close! That one is grumpy', 3000); }
  const spot3 = [0, 0, 0];
  /* the baby: in the net, in the air, on your back, on the grass */
  function baby(dt) {
    const b = crumb, p = b.p, q = b.d.pose; b.t += dt; p.t += dt; b.squeak -= dt; const near = Math.hypot(S.x - p.x, S.y - p.y, S.z - p.z);
    if (b.at === 'net') { p.x = NEST[0]; p.y = top + (things.NEST || 0.55) + 0.03 * Math.abs(Math.sin(b.t * 9)) * sst(60, 20, near); p.z = NEST[1]; p.yaw += clamp(turnTo(p.yaw, Math.atan2(-(S.x - p.x), -(S.z - p.z))) * 2, -1.5, 1.5) * dt; p.pitch = p.roll = p.turn = 0; p.lookUp = clamp(Math.atan2(S.y - p.y, near), -0.2, 0.6); p.look = 0.25 * Math.sin(b.t * 1.7); if (b.squeak < 0 && near < 95) { b.squeak = 3.4 + Math.random() * 3; sound.play('squeak', { n: near < 30 ? 2 : 1, at: nestAt }); b.open = 0.5; } }
    else if (b.at === 'hop') {   // through the air to your back
      const s = seat().p, k = sst(0, b.long, b.t), h = Math.sin(PI * clamp(b.t / b.long, 0, 1)); p.x = b.from[0] + (s[0] - b.from[0]) * k; p.y = b.from[1] + (s[1] - b.from[1]) * k + h * 3.2; p.z = b.from[2] + (s[2] - b.from[2]) * k; p.yaw += turnTo(p.yaw, k > 0.8 ? rider().yaw : Math.atan2(-(s[0] - b.from[0]), -(s[2] - b.from[2]))) * (1 - Math.exp(-6 * dt)); p.pitch = 0.35 * h; p.fold = 1 - h * 0.98; p.legs = h; p.flap = (p.flap + dt * 3.1) % 1; p.glide = 0; if (b.t >= b.long) { b.at = 'back'; b.t = 0; sound.play('squeak', { n: 3, at: s }); fx.burst('heart', s, { size: 1, n: 6 }); if (story.phase === 'free') { ui.say(b.on === 'me' ? 'Hold tight, Crumb! Fly home' : 'Crumb rides with your friend. Fly home!', 4200); story.phase = 'home'; story.clock = 0; } }
    } else if (b.at === 'back') { const s = seat(), D = b.on === 'mate' && mate ? mate.d.pose : fly.pose; p.x = s.p[0]; p.y = s.p[1]; p.z = s.p[2]; p.yaw = D.yaw; p.pitch = D.pitch; p.roll = D.roll; p.turn = 0; p.fold = 1 - 0.55 * sst(0.86, 1, Math.sin(b.t * 0.55)); p.legs = 0; p.look = 0.9 * Math.sin(b.t * 0.8) * sst(-0.4, 0.4, Math.sin(b.t * 0.37)); p.lookUp = 0.1 + 0.15 * Math.sin(b.t * 1.1); if (b.squeak < 0) { b.squeak = 6 + Math.random() * 5; b.open = 0.6; sound.play('squeak', { n: Math.random() < 0.6 ? 0 : 3 }); } }
    else if (b.at === 'down') {   // off your back and a dance on the grass
      const T = 0.9, gx = fly.middle[0] + (mate ? 0.3 : 4.7), gz = fly.middle[1] + (mate ? 4.4 : 3.6), gy = fly.floor(gx, gz), k = clamp(b.t / T, 0, 1), j = b.t > T ? b.t - T : 0; if (k < 1) { p.x = b.from[0] + (gx - b.from[0]) * k; p.z = b.from[2] + (gz - b.from[2]) * k; p.y = b.from[1] + (gy - b.from[1]) * k + 4 * k * (1 - k); p.fold = 0.1; p.flap = (p.flap + dt * 3) % 1; p.legs = 0.6 * (1 - k); p.yaw += turnTo(p.yaw, 0.3 + PI) * (1 - Math.exp(-4 * dt)); p.pitch = 0; p.roll = 0; } else { p.x = gx; p.z = gz; const J = j * 1.7, hop = Math.abs(Math.sin(J * PI)) * (0.9 - 0.3 * Math.sin(J)); p.y = gy + hop * 1.1; p.yaw = 0.3 + PI + 0.5 * Math.sin(j * 2.1) + PI * 2 * sst(0.55, 0.72, (j * 0.21) % 1); p.roll = 0.12 * Math.sin(J * PI); p.fold = 0.35; p.legs = 0.2 * hop; p.flap = (p.flap + dt * 2.6) % 1; p.look = 0.3 * Math.sin(j * 3); p.lookUp = 0.25; b.hop = Math.floor(J); if (b.hop !== b.hopped) { b.hopped = b.hop; if (b.hop < 9) { if (b.hop % 2 === 0) { sound.play('squeak', { n: b.hop % 4 ? 0 : 3, at: [p.x, p.y, p.z] }); b.open = 0.5; } spot3[0] = p.x; spot3[1] = p.y + 1.6; spot3[2] = p.z; fx.burst(b.hop % 3 ? 'heart' : 'star', spot3, { size: 0.9, n: 3 }); } } } }
    b.open = Math.max(0, (b.open || 0) - dt); p.jaw = sst(0, 0.15, b.open) * (0.6 + 0.4 * Math.sin(b.t * 20)); b.size = ease(b.size, b.at === 'net' ? BABY[0] : BABY[1], 3, dt); put(b.d, p, b.size); if (b.at === 'net' || b.at === 'back') { q.fold = p.fold; q.legs = 0; q.glide = 0; }
  }
  /* your friend. Showing off: loops round the rocks with fire and a roar. Sneaking: fades, creeps to the net, melts knot after knot whenever both lanterns look away */
  function pal(dt) {
    const f = friend, p = f.p, d = f.d; f.t += dt; let breath = false, hide = 0; p.spin = 0; p.look = 0; p.lookUp = 0; p.face = null; const near = Math.min(Math.hypot(S.x - NEST[0], S.z - NEST[1]), mate && mate.n.seen ? Math.hypot(mate.n.x - NEST[0], mate.n.z - NEST[1]) : 999);
    if (theirs && f.g) { const n = f.g.show(S.t); if (n.seen) { wear(d, n); p.x = n.x; p.y = n.y; p.z = n.z; p.yaw = n.yaw; p.vx = p.vy = p.vz = 0; f.hide = n.hide; f.breath = n.breath; const on = n.breath > 0.02; d.warm = ease(d.warm, on && d.tribe !== 'rain' ? 1 : 0, 8, dt); if (on) { const m = dragon.spot(d, 'mouth'), venom = d.tribe === 'rain'; fx.stream(venom ? 'venom' : 'fire', m.p, venom && n.aim ? v3.norm(v3.sub(n.aim, m.p)) : m.f, venom ? n.aim : null, dt, n.breath, f); if (!f.spat) { f.spat = true; if (venom) sound.play('spit', { at: m.p }); else sound.play('roar', { n: VOICE[d.tribe], at: m.p }); } } else f.spat = false; } return; }
    if (story.phase === 'go' || (story.phase === 'work' && f.job === 'follow')) { const a = S.yaw, side = 13, bx = S.x + Math.cos(a) * side - Math.sin(a) * 3, bz = S.z - Math.sin(a) * side - Math.cos(a) * 3; steer(p, bx, S.y + 1.5 + Math.sin(f.t) * 1.2, bz, Math.max(20, S.speed + 9), 2.2, dt); if (story.phase === 'work' || near < 78) { f.job = sneak ? 'show' : 'creep'; f.t = 0; f.a = Math.atan2(p.z - NEST[1], p.x - NEST[0]); } }
    else if (f.job === 'show' && story.phase === 'work') {
      f.show -= dt; const loud = f.show < 0; f.a += dt * (loud ? 0.62 : 0.46); const r = 37 + 5 * Math.sin(f.a * 1.7); steer(p, NEST[0] + Math.cos(f.a) * r, top + 13 + 5 * Math.sin(f.a * 2.3), NEST[1] + Math.sin(f.a) * r, 24, 2.4, dt);
      if (loud) { breath = f.show > -3.4; if (f.show > -0.05 - dt && !f.told) { f.told = true; sound.play('roar', { n: VOICE[d.tribe], at: [p.x, p.y, p.z] }); } f.roll = (f.roll || 0) + dt; p.spin = PI * 2 * sst(0.6, 2.2, -f.show); for (const g of guards) if (f.show > -4.2 && !g.gone && g.red < 0.5) see(g, p, 0.35); if (f.show < -4.6) { f.show = tries > 1 ? 6.5 : 9; f.told = false; } }
    } else if (f.job === 'creep' && story.phase === 'work') {
      const dark = guards.every(g => g.gone || g.clear || (g.watch > 0 && g.hear <= 0)), a = 2.6, gx = NEST[0] + Math.cos(a) * -NET_R, gz = NEST[1] - Math.sin(a) * NET_R; f.free = dark ? f.free + dt : 0; const there = Math.hypot(p.x - gx, p.z - gz) < 5; hide = there && f.free > 0.55 ? 0 : 1; p.face = Math.atan2(-(NEST[0] - p.x), -(NEST[1] - p.z)); steer(p, gx, top + 3.4 + 0.4 * Math.sin(f.t * 1.3), gz, there ? 6 : 15, 1.8, dt);
      if (there && f.free > 0.95) { let k = 0; while (k < 3 && net.melt[k] >= 1) k++; const kp = things.knot(net, k); knotAt[0] = kp[0]; knotAt[1] = kp[1]; knotAt[2] = kp[2]; f.aim = knotAt; breath = true; melt(k, dt / 2.1, f); }
    } else if (story.phase !== 'landed') { const a = S.yaw, side = -14, bx = S.x + Math.cos(a) * side + Math.sin(a) * 4, bz = S.z - Math.sin(a) * side + Math.cos(a) * 4; steer(p, bx, S.y + 1 + Math.sin(f.t * 0.8) * 1.5, bz, Math.max(22, S.speed + 9), 2.2, dt); }
    else { /* lands beside you */ const gx = fly.middle[0] + (mate ? -0.5 : -9.5), gz = fly.middle[1] - (mate ? 9.5 : 4.2), gy = fly.floor(gx, gz), c = story.clock; if (!f.down) { p.face = PI - 0.1; steer(p, gx, gy + 7 * (1 - sst(0, 2.6, c)), gz, 16, 2.4, dt); if (Math.hypot(p.x - gx, p.z - gz) < 2.5 && c > 1.8) { f.down = 0.001; f.p0 = [p.x, p.y, p.z, p.yaw]; } } else { f.down = Math.min(1, f.down + dt * 1.1); const k = sst(0, 1, f.down); p.x = f.p0[0] + (gx - f.p0[0]) * k; p.y = f.p0[1] + (gy - f.p0[1]) * k; p.z = f.p0[2] + (gz - f.p0[2]) * k; p.yaw = f.p0[3] + turnTo(f.p0[3], PI - 0.1) * k; p.pitch *= 1 - k; p.roll *= 1 - k; p.legs = 1 - sst(0.4, 0.9, f.down); p.fold = sst(0.8, 1, f.down); p.turn = 0; p.flap = (p.flap + dt * 1.3 * (1 - k)) % 1; p.t += dt; p.look = 0.4 * Math.sin(f.t * 0.7) + 0.2; } }
    f.breath = breath ? Math.min(1, f.breath + dt * 5) : 0; p.jaw = ease(p.jaw, breath ? 1 : 0, 10, dt); f.hide = clamp(f.hide + (hide ? dt : -dt) * 1.6, 0, 1); d.hide = f.hide * f.hide * (3 - 2 * f.hide); d.warm = ease(d.warm, breath && d.tribe !== 'rain' ? 1 : 0, 8, dt); put(d, p, 1);
    if (breath) { const m = dragon.spot(d, 'mouth'), venom = d.tribe === 'rain'; fx.stream(venom ? 'venom' : 'fire', m.p, venom && f.aim ? v3.norm(v3.sub(f.aim, m.p)) : m.f, venom ? f.aim : null, dt, f.breath, f); if (venom && !f.spat) { f.spat = true; sound.play('spit', { at: m.p }); sound.play('sizzle', { at: knotAt }); } } else f.spat = false;
  }

  /* whoever is not a RainWing makes a noise: a guard who notices swings its lantern after it. With two show-offs each guard takes one of them */
  function noise(dt, dist, n, their) {
    const a = !sneak && S.breath > 0 && dist < 88 ? S : null, b = n && mate.tribe !== 'rain' && n.breath > 0.02 && their < 88 ? n : null; for (const g of guards) if (!g.gone) { const who = a && b ? (g.i ? b : a) : a || b; if (!who) { g.spy = Math.max(0, g.spy - dt); continue; }
      g.spy = Math.min(1, g.spy + dt * (Math.hypot(who.x - g.x, who.z - g.z) < 55 ? 3.4 : 2)); if (g.spy > 0.5) { if (g.watch <= 0 && g.hear <= 0) { sound.play(Math.random() < 0.5 ? 'hey' : 'grunt', { n: g.i, at: g.from }); g.jaw = 0.8; } see(g, who, 2.7); } }
  }
  function stepNet(dt) {
    const c = story.clock, at = t => c > t && c - dt <= t; if (net.gone < 1 && story.phase !== 'go' && story.count === 4) { net.gone = Math.min(1, net.gone + dt * 1.25); if (net.gone >= 1) net.shown = false; }
    theirs = !!mate && !two.host && S.t - mate.g.last < 1.5; for (const g of guards) guard(g, dt); if (friend) pal(dt); baby(dt); const dist = Math.hypot(S.x - NEST[0], S.z - NEST[1]), flying = S.mode === 'fly', n = mate && mate.n.seen ? mate.n : null, their = n ? Math.hypot(n.x - NEST[0], n.z - NEST[1]) : 999; if (!theirs) noise(dt, dist, n, their); S.aim = null; S.near = S.cover = false;
    if (story.phase === 'go') { if (at(1.4)) ui.say('Crumb is stuck in a net! Follow the little lights', 5200); if (flying) lead(nestAt, dt, GOLD, 60); if (Math.min(dist, their) < 82) { story.phase = 'work'; story.clock = 0; } }
    else if (story.phase === 'work') {
      if (at(0.2)) ui.say(sneak ? 'You are the sneak. When a lantern comes near, hold Hide' : 'You are the show-off! Hold ' + GIFTS[S.tribe][1] + ' so that both lanterns follow you', 6500); if (dist > (sneak ? 24 : 60)) lead(nestAt, dt, GOLD, 60); else ui.arrow(null);
      if (sneak) {
        fly.anchor = NETPLACE; let danger = 0, lit = 0;
        /* a light is coming: it touches you now, or will within a second and a half, or the guards have just heard something */
        for (const g of guards) if (!g.gone) { const q = inBeam(g, S.x, S.y + 1.2, S.z, 2.2), away = Math.hypot(S.x - g.x, S.z - g.z); if (q < 1) lit = 1; if (away < 11 && Math.abs(S.y - g.y) < 8 && flying && safe <= 0) { safe = 4; shoo(g); break; } if (away > REACH + 4) continue; const gap = turnTo(g.aim, Math.atan2(-(S.x - g.from[0]), -(S.z - g.from[2]))), left = Math.abs(gap) - 0.27; if (q < 1.6 || (g.hear > 0 && dist < 26) || (gap * g.spin > 0 && left < Math.abs(g.spin) * 1.5)) danger = 1; }
        S.cover = !!danger; safe = Math.max(0, safe - dt); ui.pulse('slow', !!(danger && flying && safe <= 0)); const seen = lit && S.hide < 0.55 && flying && safe <= 0; calm_ = seen ? calm_ + dt : Math.max(0, calm_ - dt * 2);
        if (lit && S.hide > 0.8 && flying && safe <= 0 && S.t - (story.hm || -9) > 3) { story.hm = S.t; sound.play('grunt', { n: 0, at: guards[0].from }); }
        story.lit = seen; if (calm_ > 0.55 + 0.12 * Math.min(tries, 4)) { calm_ = 0; tries++; safe = 5.5; let g = guards[0]; for (const o of guards) if (!o.gone && inBeam(o, S.x, S.y, S.z, 2.2) < inBeam(g, S.x, S.y, S.z, 2.2)) g = o; for (const o of guards) see(o, S, 1.6); two.send({ t: 'caught', i: g.i }); g.jaw = 1; sound.play('hey', { n: g.i, at: g.from }); sound.play('gust', { at: g.from }); sound.play('tumble'); fx.burst('wind', [S.x, S.y + 1.5, S.z], { size: 1.5, dir: v3.norm([S.x - g.from[0], 0.1, S.z - g.from[2]]) }); fly.tumble(g.from); fly.cam.shake = 0.7; ui.say(tries === 1 ? 'Caught! Hold Hide before the light touches you' : 'Whoops! Try again', 3600); }
        /* the knots: the nearest whole one */
        const parked = S.park > 0.4, reach = dist < 24 && Math.abs(S.y - top) < 18; let k = -1, kd = 1e9; if (reach) for (let i = 0; i < 4; i++) if (net.melt[i] < 1) { const q = things.knot(net, i), e = Math.hypot(q[0] - S.x, q[1] - S.y, q[2] - S.z) - (i === story.knot ? 3 : 0); if (e < kd) { kd = e; k = i; } } story.knot = k;
        if (k >= 0) { const q = things.knot(net, k); aimT[0] = q[0]; aimT[1] = q[1]; aimT[2] = q[2]; S.aim = aimT; S.near = true; fx.glow(aimT, 1.5, [0.55, 1.0, 0.35], 0.5 + 0.3 * Math.sin(S.t * 6)); if (!story.told && parked && !danger) { story.told = true; ui.say('Hold Venom to melt the knots', 5000); } if (S.breath > 0 && held > 0.32) { melt(k, dt / 1.05, S); if (Math.floor(held * 2.2) !== Math.floor((held - dt) * 2.2)) sound.play('sizzle', { at: aimT }); } if (was && !story.spat) { story.spat = true; sound.play('spit'); } if (!was) story.spat = false; } ui.pulse('power', !!(k >= 0 && parked && !danger && S.breath === 0));
      } else {
        fly.stage = STAGE; STAGE.y = top + 6; let eyes = 0; for (const g of guards) if (!g.gone) { const d = Math.hypot(S.x - g.x, S.z - g.z); if (g.watch > 0 && g.hear <= 0) eyes |= 1 << g.i; g.cross = Math.max(0, g.cross - dt); if (d < 15 && Math.abs(S.y - g.y) < 9.5 && g.cross <= 0 && flying) shoo(g); }
        ui.eyes(eyes, 1); ui.pulse('power', !!(flying && dist < 80 && eyes !== 3 && S.breath === 0)); if (eyes === 3 && !story.told && c > 5) { story.told = true; ui.say('Both are looking at you! Keep it up', 4200); }
      }
    } else if (story.phase === 'free') {
      ui.pulse('slow', false); const d = flying ? Math.hypot(S.x - NEST[0], S.y - top, S.z - NEST[1]) : 999, e = n && n.mode === 'fly' ? Math.hypot(n.x - NEST[0], n.y - top, n.z - NEST[1]) : 999; if (crumb.at === 'net' && c > 0.9) { if (!theirs && Math.min(d, e) < 27) { hop(d <= e ? 'me' : 'mate'); two.send({ t: 'hop', who: (d <= e) === two.host ? 'host' : 'guest' }); } else lead(nestAt, dt, GOLD, 60); }
    } else if (story.phase === 'home') {
      homeAt[1] = fly.floor(homeAt[0], homeAt[2]) + 2; const d = Math.hypot(S.x - homeAt[0], S.z - homeAt[2]); if (flying) { lead(homeAt, dt, GOLD, 70); if (crumb.on === 'me' && d < 36 && S.y - homeAt[1] < 75) { two.send({ t: 'land' }); touchDown(); } }
    } else if (story.phase === 'landing') { fly.wide = ease(fly.wide, 1, 1.2, dt); if (S.mode === 'stand') { story.phase = 'landed'; story.clock = 0; sound.play('land'); fx.burst('dust', [S.x, S.y, S.z], { size: 1.4 }); } }
    else if (story.phase === 'landed') { fly.wide = ease(fly.wide, 1, 1.2, dt); if (at(0.5)) { crumb.at = 'down'; crumb.t = 0; crumb.hopped = -1; crumb.from = [crumb.p.x, crumb.p.y, crumb.p.z]; } if (at(1.5)) { sound.play('fanfare'); SPK.music.play('friends'); } if (at(3.6)) { SPK.book.finish(2); ui.card('Crumb is home!', mate ? 'What a team!' : sneak ? 'You sneaked past two lanterns.' : 'What a show!', [['m3', 'Next chapter'], ['on', 'Fly on with Crumb'], ['title', 'Back to the book']]); } }
    else if (story.phase === 'after') fly.wide = ease(fly.wide, 0, 1, dt);
  }
  /* 'Fly on' at the end of a mission: the world stays as it is, and the baby comes along */
  story.more = function () { if (chapter && chapter.more) chapter.more(); if (story.which === 2 && crumb) { story.phase = 'after'; story.clock = 0; crumb.at = 'hop'; crumb.t = 0; crumb.long = 1.1; crumb.from = [crumb.p.x, crumb.p.y, crumb.p.z]; if (friend) { friend.down = 0; friend.p.legs = 1; friend.p.fold = 0; } } };
  const homeAt = [fly.middle[0], 0, fly.middle[1]], NETPLACE = { at: nestAt, r: NET_R, up: 1.6 }, STAGE = { at: nestAt, r: 41, y: 60 };

  /* ---------- the chapters in files of their own (m3.js to m6.js): what they may use, and how they are called ---------- */
  SPK.chapters = {}; let chapter = null; const own = [];
  fly.splash = (x, z, hard) => { const at = [x, fly.sea + 0.3, z]; fx.burst('splash', at, { size: 1.6 * hard, n: Math.round(14 * hard) }); fx.burst('steam', at, { size: 1.4 * hard, n: 5 }); sound.play('splash', { at, loud: hard }); };
  SPK.kit = {
    S, fly, fx, things, sound, dragon, two, v3, clamp, ease, sst, turnTo, far, ground, GIFTS, VOICE, WARM, GOLD, COLD, LAMPLIGHT, ALARM, TEAL, pilot, steer, put, wear, add, carry, wave, mood, lamps,
    get ui() { return ui || (ui = uiNow()); }, get mate() { return mate; }, get held() { return held; }, get clock() { return story.clock; }, get phase_() { return story.phase; }, get count() { return story.count; }, set count(v) { story.count = v; },
    phase(p) { story.phase = p; story.clock = 0; }, at: (t, dt) => story.clock > t && story.clock - dt <= t,
    lead: (to, dt, color, beam) => lead(to, dt, color || GOLD, beam === undefined ? 60 : beam), murk(k, rate) { murkTo = k; murkRate = rate || 0.6; },
    thing(kind, at, o) { const t = things.add(kind, at, o || {}); own.push(t); return t; }, drop(t) { const i = own.indexOf(t); if (i >= 0) { own.splice(i, 1); things.remove(t); } },
    leave(d) { const i = SPK.herd.indexOf(d); if (i > 0) { SPK.herd.splice(i, 1); dragon.drop(d); } }, send: m => two.send(m),
    finish(head, text, buttons) { SPK.book.finish(story.which); ui.card(head, text, buttons); },
  };

  /* ---------- starting and stopping ---------- */
  story.start = function (n) { story.stop(); story.on = n > 0; story.which = n; story.clock = 0; story.count = 0; story.told = false; story.knot = -1; fly.gift = GIFTS[S.tribe][0]; if (n === 1) startLamps(); else if (n === 2) startNet(); else if (SPK.chapters[n]) { story.phase = 'play'; chapter = SPK.chapters[n]; chapter.start(); } else { story.phase = ''; mood('hope'); SPK.music.play('bay'); if (SPK.chapters[6] && SPK.chapters[6].after) SPK.chapters[6].after(); } };
  story.stop = function () {
    ui = uiNow(); if (chapter) { const c = chapter; chapter = null; c.stop(); } for (const t of own.splice(0)) things.remove(t); SPK.army.clear(); SPK.rocks.clear(); SPK.deep.clean(); SPK.life.clean(); SPK.scene.stop(); fly.dive = true; if (ui && ui.air) ui.air(null); for (const t of [crack, flock, branch, torch, nest, net]) if (t) things.remove(t); for (const g of guards) { things.remove(g.perch); things.remove(g.lamp); } crack = flock = branch = torch = nest = net = null; guards = []; heats = -1; theirs = false; SPK.me.warmAt = undefined; for (const d of SPK.herd.splice(1)) dragon.drop(d); crumb = friend = mate = null; fx.clear(); for (const l of lamps) { l.lit = true; l.heat = 1; l.size = 1; l.dip = 0; l.out = 0; }
    fly.anchor = fly.stage = null; fly.wide = 0; S.aim = null; S.near = S.hang = S.cover = false; S.hide = 0; const me = SPK.me; me.hide = me.warm = me.flash = 0; held = was = 0; story.on = false; story.which = 0; story.phase = ''; story.tune = ''; murkTo = 0; waveT = 9; SPK.wave.k = 0; story.weather(0); if (ui) { ui.quiet(false); ui.marks(null); ui.eyes(null); ui.arrow(null); ui.pulse('power', false); ui.pulse('slow', false); } story.company();
  };
  /* for the speed check: three friends fly along, a lamp burns and you breathe fire, because that is what the missions ask of the iPad */
  let crowd = null; story.crowd = function (on) { mate = null; for (const d of SPK.herd.splice(1)) dragon.drop(d); fx.clear(); SPK.me.warm = 0; crowd = on ? [['night', -11, 1.5, -8], ['mud', 11, 2.5, -13], ['sand', -4, 5, -25]].map(([tribe, x, y, z]) => ({ d: add({ tribe, light: 1 }), x, y, z })) : null; };
  story.crowded = () => !!crowd; story.crowdStep = function (dt) {
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw), Q = SPK.Q; crowd.forEach((o, i) => { const q = o.d.pose; o.d.shown = !Q.noCrowd; q.x = S.x + c * o.x + s * o.z; q.z = S.z - s * o.x + c * o.z; q.y = S.y + o.y + 0.6 * Math.sin(S.t * 1.1 + i * 2); q.yaw = S.yaw; q.pitch = 0.05; q.roll = 0.12 * Math.sin(S.t * 0.8 + i); q.flap = (S.flap + i * 0.31) % 1; q.glide = 0.25; q.fold = 0; q.legs = 1; q.turn = 0; q.t = S.t + i * 3; q.scale = 1; });
    if (Q.noFire) { S.jaw = S.breath = 0; SPK.me.warm = 0; fx.clear(); return; } S.jaw = S.breath = 1; SPK.me.warm = 1; const m = dragon.spot(SPK.me, 'mouth'); fx.stream('fire', m.p, m.f, null, dt, 1); burnLamps(dt);
  };
  /* one of everything, close by: drawn a few times very small before the first flight, so that the graphics chip has every program ready */
  let spare = null; story.rehearse = function (on) {
    ui = uiNow(); if (!on) { ui.arrow(null); way = 0; for (const t of spare || []) things.remove(t); spare = null; story.crowd(false); S.jaw = 0; SPK.me.hide = SPK.me.flash = SPK.me.warm = 0; return; } story.crowd(true); const at = (r, u) => [S.x - Math.sin(S.yaw) * r + 3, S.y + u, S.z - Math.cos(S.yaw) * r];
    spare = [['nest', {}], ['net', { melt: [0, 0.5, 0, 1], gone: 0.2 }], ['perch', { r: 5 }], ['lantern', { dir: [0, 0, -1], glow: 1 }], ['branch', { dir: [1, 0, 0] }], ['crack', { open: 0.6 }], ['flock', { r: 30, n: 14, scatter: 0.2 }]].map(([k, o], i) => things.add(k, at(12 + i * 3, 0), o)); SPK.herd[1].tribe = 'rain'; SPK.herd[1].hide = 0.6;
    for (const k of ['catch', 'spark', 'smoke', 'steam', 'dust', 'splash', 'snow', 'drip', 'pop', 'poof', 'heart', 'star', 'wind', 'cough', 'huff']) fx.burst(k, at(20, 2), { size: 1 }); fx.stream('frost', at(4, 2), [0, 0, -1], null, 0.03, 1); fx.stream('venom', at(4, 2), [0, 0, -1], at(18, 1), 0.03, 1); fx.beam(at(30, 0), 60, 2, COLD, 1); fx.cone(at(20, 3), [0, 0, -1], REACH, WIDE, LAMPLIGHT, 1); lead([S.x + 40, S.y, S.z - 90], 0.1, GOLD, 0);
  };
  /* everything the other dragons need is made while the page loads, so that nothing stops in the middle of a flight */
  story.prepare = [() => dragon.prepare('rain', { light: 1 }), () => dragon.prepare('mud', { light: 1 }), () => dragon.prepare('sand', { light: 1 }), () => dragon.prepare('night', { light: 1 }), () => dragon.prepare('sky', { light: 1 }), () => dragon.prepare('ice', { light: 1, baby: 1 })];
  const SND = { dt: 0, speed: 0, beat: 0, effort: 0, breath: null, hide: 0, flame: 0, high: 0, still: false };
  story.step = function (dt) {   // once for every picture, after your dragon has moved
    if (!ui) ui = uiNow(); story.clock += dt; if (mate) fellow(dt); breathe(dt); if (story.which === 1) stepLamps(dt); else if (story.which === 2) stepNet(dt); else if (chapter) chapter.step(dt, story.clock); if (ui.air) ui.air(fly.wet && S.tribe !== 'sea' ? S.air : null); if (murk !== murkTo) { murk += clamp(murkTo - murk, -murkRate * dt * 0.5, murkRate * dt * 0.5); if (Math.abs(murk - murkTo) < 0.002) murk = murkTo; weather(murk); } stepWave(dt); if (SPK.place === 'bay') burnLamps(dt); if (!story.which && !story.on && SPK.place === 'bay' && S.mode !== 'stand' && SPK.chapters[6] && SPK.chapters[6].after) SPK.chapters[6].after(dt);   // (free flight after the end of the story: the mountain glows)
   
    let near = 0; for (const l of lamps) if (l.lit) near = Math.max(near, sst(60, 8, Math.hypot(l.bowl[0] - SPK.cam[0], l.bowl[1] - SPK.cam[1], l.bowl[2] - SPK.cam[2]))); SND.dt = dt; SND.speed = S.mode === 'stand' ? 0 : S.speed; SND.beat = S.flap; SND.effort = S.mode === 'stand' ? 0 : 1 - S.glide; SND.breath = S.breath > 0 && GIFTS[S.tribe][0] !== 'flash' ? GIFTS[S.tribe][0] : null; SND.hide = S.hide; SND.flame = near; SND.high = clamp((S.y - 40) / 120, 0, 1); SND.still = false; sound.step(SND);
  };
})();
