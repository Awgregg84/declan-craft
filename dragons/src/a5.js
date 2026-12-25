/* ===== Chapter 5, the new acts: through the thundercloud, the free fall after Pip, the gorge with the rock as big as a house. (The design: docs/CH5-DEEP.md)
   This first part is what the acts share: their clock (the same on both iPads), who sees what and who shouts, the goat with the bell, wigs of cloud and hats of snow, little shapes and sounds.
   Every act runs by its clock: where the way leads at which second is always the same, so two iPads never drift apart and nobody ever waits or has to repeat anything. What a child does well or badly
   changes only what happens to its own dragon ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, GIFTS } = kit, T = SPK.chapters[5].lend, R = T.R, PI = Math.PI, TAU = PI * 2, lerp = T.lerp, tmp = [0, 0, 0], V = SPK.v3;
  const list = {}, A = SPK.a5 = { t: 0, now: null, list, cues: [], base: [0, 520, -190], goats: [], bonks: 0, want: { x: 0, y: 0, power: false, slow: false, flap: false }, hurt: 9, friend: null };
  Object.defineProperties(A, {
    brave: { get: () => kit.brave }, duo: { get: () => !!T.partner() }, lead: { get: () => T.lead() },
    side: { get: () => (!T.partner() || two.host ? 0 : 1) },   // (which of the two children this is: 0 or 1. Alone: 0)
    seer: { get: () => S.tribe === 'night' },   // (a NightWing sees everything)
  });

  /* ================================================= an act ================================================= */
  /* A.add('cloud', { secs, from: 1, base: [x, y, z], floor(x, z), prepare: [...], start(), step(dt, t), look(dt, aspect) -> A.cam(...), ready(dt), draw() (solid; also in the shadow pass), clear() (see-through), stop(), news(m), alone() }) */
  A.add = function (id, a) {
    list[id] = a; a.id = id; if (a.prepare) SPK.chapters[5].prepare.push(...a.prepare);
    SPK.acts.add(5, { id,
      start() { A.now = a; A.t = 0; A.host = { t: 0, at: -9 }; A.cues.length = 0; A.goats.length = 0; A.bonks = 0; A.hurt = 9; want0(); S.mode = 'fly'; S.whirl = 0; R.hurt = 9; R.duck = R.dip = 0; T.hideArrow(); T.label(''); kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); kit.ui.quiet(false); SPK.rocks.seer = false; SPK.rocks.quake = 0; SPK.sky.auto = false; T.view = a.look ? (dt, as) => a.look(dt, as) : null; stage(a.floor); zoo(true); if (a.from) kit.reach(a.from); friend(); fly.cam.snap = true; a.start(); a.step(0.001, 0); fly.shape(); },
      step(dt) {
        const l = A.lead, h = A.host; if (l) A.t += dt; else { const age = S.t - h.at, off = age < 2 ? h.t + age + 0.05 - A.t : 0; if (off > 4) A.t += off; else A.t += dt * clamp(1 + off * 1.2, 0.35, 2); }
        A.hurt += dt; R.hurt = A.hurt; S.mode = 'fly'; S.lift = S.brake = S.slow = S.windy = 0; S.hang = false; S.legs = 1; S.aim = null; fly.gift = GIFTS[S.tribe][0]; if (T.hint > 0 && (T.hint -= dt) <= 0) T.hideArrow();
        a.step(dt, A.t); if (A.now !== a) return; shouts(dt); fly.shape(); herd(dt); T.company(dt); if (A.t >= a.secs + (l ? 0 : 2.5)) kit.actDone();
      },
      stop() { if (!A.now) return; if (a.stop) a.stop(); if (A.bonks === 0 && A.t > a.secs - 1) A.clean(['cloud', 'fall', 'gorge'].indexOf(id) + 1); A.now = null; T.view = null; stage(null); zoo(false); A.goats.length = 0; A.cues.length = 0; T.hideArrow(); T.label(''); T.cover(0, 0); kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.pulse('slow', false); kit.ui.arrow(null); want0(); if (A.friend && A.friend.own) kit.leave(A.friend.d); A.friend = null; wigs.length = 0; for (const k of T.kids) if (k.at === 'free') { k.at = 'back'; k.t = 0; } SPK.rocks.more = null; fly.cam.snap = true; },
      share: () => ({ s: Math.round(A.t * 100) / 100 }), heard(w) { if (typeof w.s === 'number' && w.s >= 0 && w.s < 999) { A.host.t = w.s; A.host.at = S.t; } },
      news(m) { if (m.t === 'call') { const c = A.cues[m.i | 0]; if (c && !c.said) hear(c, 'Your friend'); } else if (m.t === 'bonk') { let n = 0; for (const k of T.kids) if (k.on === 'mate' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } } else if (a.news) a.news(m); },
      alone() { R.gone = true; T.hire(); friend(); if (a.alone) a.alone(); },
    });
  };
  /* the chapter comes to the place where an act belongs */
  A.play = (id, next) => { if (list[id]) kit.act(id, next); else next(); };
  const want0 = () => { const w = A.want; w.x = w.y = 0; w.power = w.slow = w.flap = false; };
  /* whoever is alone has a friend beside: Button; or, if you are a NightWing yourself, Waffle. A.friend = { d, name } or null (two children) */
  function friend() { if (T.partner()) { A.friend = null; return; } if (A.friend) return; const b = T.button; A.friend = b ? { d: b.d, name: 'Button', p: b.p, own: false } : { d: kit.add({ tribe: 'sky', light: 1 }), name: 'Waffle', p: kit.pilot(0, 0, 0, 0), own: true }; }
  /* where the friend is, and what it does, for this picture. o: { x, y, z, yaw, pitch, roll, flapping (beats a second), glide, fold, jaw, mood, turn, look, lookUp, shown } */
  A.pal = function (dt, o) {
    const f = A.friend; if (!f) return; const p = f.p, q = f.d.pose; f.d.shown = o.shown !== false; p.x = o.x; p.y = o.y; p.z = o.z; p.yaw = o.yaw; p.pitch = o.pitch || 0; p.roll = o.roll || 0; p.turn = o.turn || 0; p.flap = (p.flap + dt * (o.flapping === undefined ? 1.1 : o.flapping)) % 1; p.glide = o.glide || 0; p.fold = o.fold || 0; p.legs = o.legs === undefined ? 1 : o.legs; p.t += dt; p.spin = 0; p.vx = p.vz = 0; p.jaw = Math.max(o.jaw || 0, SPK.scene.mouth ? SPK.scene.mouth(f.name) : 0); p.look = o.look || 0; p.lookUp = o.lookUp || 0; kit.put(f.d, p, 1); q.mood = o.mood || 'calm'; q.moodK = o.mood ? 1 : 0.4;
    const b = T.button; if (b && b.d === f.d) { b.at[0] = p.x; b.at[1] = p.y + 2; b.at[2] = p.z; b.t += dt; }
  };
  /* your dragon for this picture. o: { x, y, z, yaw, pitch, roll, turn, speed, glide, fold } */
  A.place = function (o) { const k = A.hurt < 1.25 ? sst(0, 1.25, A.hurt) : 0, w = A.hurt < 1.5 ? 1 - sst(0.2, 1.5, A.hurt) : 0; S.x = o.x; S.y = o.y; S.z = o.z; S.yaw = o.yaw; S.pitch = (o.pitch || 0) + w * 0.3 * Math.sin(S.t * 13); S.roll = (o.roll || 0) + (A.spin || 1) * TAU * k + w * 0.3 * Math.sin(S.t * 19); S.turn = clamp(o.turn || 0, -1.2, 1.2); S.speed = o.speed === undefined ? 14 : o.speed; if (o.glide !== undefined) S.glide = o.glide; S.fold = o.fold || 0; fly.shape(); };
  /* the camera: soft, with the shaking in it. k: how quickly it follows (0: at once) */
  const C0 = { pos: [0, 0, 0], at: [0, 0, 0], fov: 56, roll: 0 };
  A.cam = function (dt, pos, at, fov, roll, k) {
    const C = fly.cam, h = C.snap || k === 0 ? 1 : 1 - Math.exp(-(k || 8) * Math.max(dt, 0.001)); for (let i = 0; i < 3; i++) { C0.pos[i] += (pos[i] - C0.pos[i]) * h; C0.at[i] += (at[i] - C0.at[i]) * h; } C0.fov += ((fov || 56) - C0.fov) * h; C0.roll += ((roll || 0) - C0.roll) * h; C.snap = false;
    for (let i = 0; i < 3; i++) { C.pos[i] = C0.pos[i]; C.at[i] = C0.at[i]; } C.fov = C0.fov; C.roll = C0.roll; C.yaw = S.yaw; C.pitch = 0; if (C.shake > 0.001) { const t = S.t * 37, s = 0.55 * Math.min(1, C.shake) * Math.min(1, C.shake); C.pos[0] += Math.sin(t) * s; C.pos[1] += Math.sin(t * 1.31 + 1) * s; C.pos[2] += Math.sin(t * 0.83 + 2) * s; } return C;
  };
  A.shake = k => { fly.cam.shake = Math.max(fly.cam.shake, k); };
  /* on a stage high above the bay the ground is what the act says. (The camera asks too, for the grass: it gets the real ground, so that no grass is gathered) */
  let plain = null, tops = null; function stage(f) { if (plain) { fly.floor = plain; fly.tops = tops; plain = null; } if (!f) return; plain = fly.floor; tops = fly.tops; const real = plain; fly.floor = (x, z) => (x === SPK.cam[0] && z === SPK.cam[2] ? real(x, z) : f(x, z)); fly.tops = (x, z) => f(x, z); }

  /* ================================================= who sees what, and who shouts =================================================
     A.cues = [{ go: 'left' | 'right' | 'up' | 'down', at: second, to: 0 | 1 | 2 (whom it concerns: this child or that one; 2: both), lead: 3.6, by: name, silent }]. With two, child `to` can NOT see it coming; the other one sees it (A.sees(c)),
     and its big button is the arrow. If the friend says nothing, it is called all the same, in time. Alone the friend beside you calls. "left" is always the left of whoever hears it */
  const LATE = () => (kit.brave ? 1.65 : 2.2);
  A.mine = c => c.to === 2 || !A.duo || c.to === A.side;   // (does it concern this child?)
  A.sees = c => A.seer || !A.duo || c.to !== A.side;   // (may this iPad show it?)
  A.cue = (go, at, to, o) => { const c = Object.assign({ go, at, to: to === undefined ? 2 : to, lead: 3.6, said: false, sent: false, i: A.cues.length }, o || {}); A.cues.push(c); return c; };
  function hear(c, name) { c.said = true; const g = c.go, left = clamp(c.at - A.t, 1.0, 4); T.hint = left; T.show(g, left, 0); tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; if (g === 'down') A.snd.down(); else sound.play(g, { at: tmp, n: 0, loud: 1 }); if (SPK.scene.hush) SPK.scene.hush(); SPK.scene.voice.say(T.WORD[g], name); A.arrow = g; A.till = c.at; }
  A.hear = hear;
  let held = false; function shouts(dt) {
    let see = null; const t = A.t, I = fly.input; if (A.till && t > A.till + 0.1) { A.till = 0; A.arrow = ''; }
    for (const c of A.cues) {
      if (t > c.at || t < c.at - c.lead) continue;
      if (A.mine(c) && !c.said && !c.silent) { if (A.duo ? t > c.at - LATE() : t > c.at - (kit.brave ? c.late || 1.9 : 2.7)) hear(c, c.by || (A.friend ? A.friend.name : 'Pip')); }
      if (A.duo && c.to !== A.side && c.to !== 2 && !c.sent && t < c.at - 0.7 && !see) see = c;
    }
    if (see) { T.label(see.go); fly.gift = 'none'; kit.ui.pulse('power', true); if (I.power && !held) { see.sent = true; kit.tell({ t: 'call', i: see.i }); if (see.go === 'down') A.snd.down(); else sound.play(see.go, { n: 0 }); T.hint = 0.8; T.show(see.go, 0.8); SPK.scene.voice.say(T.WORD[see.go], 'You'); tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; fx.burst('wind', tmp, { size: 1.4, dir: [0, 0.3, 0] }); } }
    else if (T.plate) { T.label(''); kit.ui.pulse('power', false); } held = I.power; A.busy = !!see;   // (busy: the big button is an arrow just now)
  }

  /* ================================================= bonk =================================================
     A.bonk(where): a tumble, stars, and the little ones fly up and plop down again. Never twice within three seconds */
  A.bonk = function (at, soft) {
    if (A.hurt < 3) return false; A.hurt = R.hurt = 0; A.bonks++; R.hits++; A.spin = Math.random() < 0.5 ? 1 : -1; tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; if (!soft) { fx.burst('star', tmp, { size: 1.5, n: 12 }); sound.play('tumble'); } A.shake(0.8); let n = 0; for (const k of T.kids) if (k.on === 'me' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } if (n) sound.play('squeak', { n: 2 }); T.tell(T.OUCH(), 1900); kit.tell({ t: 'bonk' }); return true;
  };
  /* all on your back are pleased (or: arms up) */
  A.joy = k => { for (const o of T.kids) if (o.at === 'back') { o.joy = Math.max(o.joy, k || 1); if (Math.random() < 0.6) o.peek = 1.6; } };
  A.kid = i => T.kids[i]; A.name = ['Pip', 'Dumpling', 'Snooze', 'Bubble', 'Spark'];
  A.says = (i, text, secs) => T.talk({ name: A.name[i], tribe: ['sand', 'mud', 'rain', 'sea', 'sky'][i], baby: 1 }, text, secs || 2);
  A.aboard = i => { const k = T.kids[i]; return !!k && k.at !== 'ledge'; };

  /* ================================================= the goat with the red scarf =================================================
     A.goats = [{ x, y, z, yaw, size, id, r (how near rings its bell), shown, side, head, lift, act }]: set by the act, drawn by the page's own animals. Nobody ever explains how it got there. id 0 to 3: on the ledges, in the cloud, in the fall, on the rock */
  const box = () => { const b = SPK.book && SPK.book.box; return b ? b.m5 || (b.m5 = { g: 0, c: 0 }) : { g: 0, c: 0 }; }, bits = n => { let k = 0; for (; n; n >>= 1) k += n & 1; return k; };
  A.bells = () => bits(box().g & 15);
  A.ring = function (g) {
    if (g.rung) return; g.rung = 3; tmp[0] = g.x; tmp[1] = g.y + 1.6 * g.size; tmp[2] = g.z; A.snd.bell(tmp); sound.play('goat', { at: tmp, n: 1 }); fx.burst('star', tmp, { size: 0.8, n: 6 }); const b = box(), was = b.g; if (g.id !== undefined) b.g |= 1 << g.id; if (b.g !== was) SPK.book.save(); const n = A.bells(); kit.ui.say(n > 3 ? 'All four bells!' : 'Ding-dong! ' + n + (n > 1 ? ' bells!' : ' bell!'), 2200); if (n > 3 && !kit.brave) kit.feat();
  };
  /* an act without one bonk (0: the ledges, 1 cloud, 2 fall, 3 gorge, 4 the rest). All five on the brave way: the brave feat. They are remembered */
  A.clean = function (k) { if (!kit.brave || k < 0) return; const b = box(); if (b.c >> k & 1) return; b.c |= 1 << k; SPK.book.save(); tmp[0] = S.x; tmp[1] = S.y + 4; tmp[2] = S.z; fx.burst('star', tmp, { size: 1.4, n: 10 }); const n = bits(b.c & 31); kit.ui.say(n > 4 ? 'Five parts, not one bonk!' : 'Not one bonk! ' + n + ' of 5', 2400); if (n > 4) kit.feat(); };
  A.kept = () => { const b = box(); if (kit.brave ? bits(b.c & 31) > 4 : A.bells() > 3) kit.feat(); };
  function herd(dt) { for (const g of A.goats) { if (g.shown === false) continue; g.rung = Math.max(0, (g.rung || 0) - dt); g.beat = ((g.beat || 0) + dt * 0.4) % 1; const d = Math.hypot(S.x - g.x, S.y + 1.5 - g.y - g.size, S.z - g.z); if (g.r && d < g.r && !g.done) { g.done = true; A.ring(g); } if (d < 90) { const q = turnTo(g.yaw, Math.atan2(-(S.x - g.x), -(S.z - g.z))); g.side = ease(g.side || 0, g.look === 0 ? 0 : clamp(q, -1.3, 1.3), 3, dt); } } }
  A.herd = herd;
  const zooF = (H, show) => { for (const g of A.goats) if (g.shown !== false) { const chew = 0.05 * Math.max(0, Math.sin(SPK.time * 9)) * (Math.sin(SPK.time * 1.1) > -0.4 ? 1 : 0); show(H.goat, g.x, g.y + (g.lift || 0), g.z, g.size, g.yaw, g.pitch || 0, g.roll || 0, g.beat || 0, 0, 0, 0, (g.head || 0) + chew, g.side || 0, 0, 0, 0.3); } };
  let was = null; function zoo(on) { if (on) { if (SPK.life.zoo !== zooF) { was = SPK.life.zoo; SPK.life.zoo = zooF; } } else if (SPK.life.zoo === zooF) SPK.life.zoo = was; } A.zoo = zoo;

  /* in the end it is on the meadow too. (There the page's own animals are about, so one of the real goats plays the part) */
  let actor = null, home = null; A.meadow = function (x, z, yaw, dt) {
    const l = SPK.life.beasts; if (!l) return; if (!actor) { actor = l.find(b => !b.deer && !b.young); if (!actor) return; home = [actor.x, actor.z, actor.yaw]; A.goats.length = 0; A.goats.push({ x, y: 0, z, yaw, size: 1, r: 0, actor: true }); } const b = actor, g = A.goats[0]; if (!g || !g.actor) return; b.top = null; b.act = 'look'; b.t = 5; b.v = b.run = b.step = b.lift = 0; b.x = x; b.z = z; b.y = fly.floor(x, z); b.yaw = yaw; b.pitch = 0; g.y = b.y; g.size = b.size; g.rung = Math.max(0, (g.rung || 0) - dt); g.wait = (g.wait || 0) + dt; if (g.wait > 4 && !g.done) { g.done = true; g.rung = 2; tmp[0] = x; tmp[1] = b.y + 2; tmp[2] = z; A.snd.bell(tmp); sound.play('goat', { at: tmp, n: 0 }); if (A.bells() > 3) fx.burst('heart', tmp, { size: 1.2, n: 8 }); }
  };
  A.home = function () { if (actor) { actor.x = home[0]; actor.z = home[1]; actor.yaw = home[2]; actor.act = 'eat'; actor.t = 1; } actor = null; };
  /* two blue paws before your eyes: Bubble sits on your head. (Lies over the picture, under the buttons) */
  let paws = null, pawFor = 0; A.paws = function (secs) { const page = typeof document === 'undefined' ? null : document, play = page && page.getElementById && page.getElementById('play'); pawFor = secs; if (!play) return; if (!paws) { paws = page.createElement('div'); paws.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; paws.innerHTML = ['left:-6%', 'right:-6%'].map((s, i) => '<div style="position:absolute;top:0;' + s + ';width:60%;height:88%;transform:translateY(-102%);transition:transform .28s cubic-bezier(.3,1.5,.6,1)"><svg viewBox="0 0 120 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;transform:scaleX(' + (i ? -1 : 1) + ')"><path d="M8 -10 H112 V52 C114 74 104 82 97 74 C95 94 78 98 73 80 C68 100 48 98 47 80 C38 94 20 88 23 68 C10 70 4 52 8 38Z" fill="#2f7fd0" stroke="#174a86" stroke-width="2.5"/><path d="M47 80 C46 70 46 62 48 54 M73 80 C73 70 73 62 72 54 M97 74 C97 66 96 60 94 54 M23 68 C23 60 25 54 28 50" fill="none" stroke="#174a86" stroke-width="2.5" stroke-linecap="round"/><path d="M30 20 C50 30 80 30 98 18" fill="none" stroke="#7fd6f4" stroke-width="5" stroke-linecap="round" opacity=".7"/></svg></div>').join(''); play.insertBefore(paws, play.firstChild); void paws.offsetWidth; } for (const c of paws.children) c.style.transform = 'translateY(0)'; };
  function stepPaws(dt) { if (pawFor > 0 && (pawFor -= dt) <= 0 && paws) for (const c of paws.children) c.style.transform = 'translateY(-102%)'; }
  A.stepPaws = stepPaws;

  /* ================================================= little shapes, many at a time =================================================
     const g = A.shape(); g.ball(at, [rx, ry, rz], col, n); g.tube([[x, y, z, r], ...], col, sides); g.box(at, [hx, hy, hz], col); g.tri(a, b, c, col); col: [r, g, b, shine of its own 0..1], linear light. rough(k): dents
     const m = A.many(g, 40);  in ready(): m.put(x, y, z, size, yaw, pitch, roll, [sx, sy, sz], [r, g, b], glow);  (several may share one kind; everything put is forgotten after the picture)
     They are made in prepare, drawn by this file (also into the shadow map: o.shade !== false) */
  function Shape() { this.p = []; this.n = []; this.c = []; this.i = []; this.k = 0; } const SH = Shape.prototype;
  SH.pt = function (p, n, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2], c[3] || 0); return this.k++; };
  SH.ball = function (at, r, c, n) { n = n || 10; const m = Math.max(4, n >> 1), k0 = this.k; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = j / m * PI, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a), l = Math.hypot(x / r[0], y / r[1], z / r[2]) || 1; this.pt([at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]], [x / r[0] / l, y / r[1] / l, z / r[2] / l], c); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); } return this; };
  SH.tube = function (P, c, n) { n = n || 8; const k0 = this.k; P.forEach((p, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], d = V.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = V.norm(V.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = V.cross(u, d); for (let i = 0; i <= n; i++) { const e = i / n * TAU, x = Math.cos(e), y = Math.sin(e), N = [u[0] * x + w[0] * y, u[1] * x + w[1] * y, u[2] * x + w[2] * y]; this.pt([p[0] + N[0] * p[3], p[1] + N[1] * p[3], p[2] + N[2] * p[3]], N, c); } }); for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i, b = a + n + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); } return this; };
  SH.tri = function (a, b, c, col) { const n = V.norm(V.cross(V.sub(b, a), V.sub(c, a))), k = this.pt(a, n, col); this.pt(b, n, col); this.pt(c, n, col); this.i.push(k, k + 1, k + 2); return this; };
  SH.box = function (at, h, c) { for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { const k = this.k; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.pt([0, 1, 2].map(i => at[i] + h[i] * (n[i] + u[i] * a + v[i] * b)), n, c); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); } return this; };
  /* dents and bumps; then every triangle says anew which way it looks */
  SH.rough = function (k, f) { const h = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s) - 0.5; }, q = v => Math.round(v * 40) / 40; f = f || 1; for (let i = 0; i < this.k; i++) { const o = i * 3, x = this.p[o], y = this.p[o + 1], z = this.p[o + 2], d = k * (0.6 * Math.sin(x * 2.1 * f + z * 1.3 * f) * Math.cos(y * 1.9 * f + x) + h(q(x), q(y), q(z)) * 0.6); for (let e = 0; e < 3; e++) this.p[o + e] += this.n[o + e] * d; } return this.smooth(); };
  SH.smooth = function () { const P = this.p, I = this.i, N = new Float32Array(P.length), at = new Map(), key = i => Math.round(P[i * 3] * 500) + ',' + Math.round(P[i * 3 + 1] * 500) + ',' + Math.round(P[i * 3 + 2] * 500), one = []; for (let i = 0; i < this.k; i++) { const s = key(i); let q = at.get(s); if (q === undefined) at.set(s, q = i); one.push(q); } for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [I[t], I[t + 1], I[t + 2]]) { const o = one[q] * 3; N[o] += x; N[o + 1] += y; N[o + 2] += z; } } for (let i = 0; i < this.k; i++) { const o = one[i] * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; for (let e = 0; e < 3; e++) this.n[i * 3 + e] = N[o + e] / l; } return this; };
  A.shape = () => new Shape();
  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; layout(location=6) in vec4 iD; out vec3 vN, vRp; out vec4 vC;
  void main() { vec3 s = iD.xyz * iA.w, p = aP * s, n = aN / max(iD.xyz, vec3(0.01)); float a = iB.z, c = cos(a), d = sin(a); p.xy = vec2(c * p.x - d * p.y, d * p.x + c * p.y); n.xy = vec2(c * n.x - d * n.y, d * n.x + c * n.y); a = iB.y; c = cos(a); d = sin(a); p.yz = vec2(c * p.y - d * p.z, d * p.y + c * p.z); n.yz = vec2(c * n.y - d * n.z, d * n.y + c * n.z); a = iB.x; c = cos(a); d = sin(a); p.xz = vec2(c * p.x + d * p.z, c * p.z - d * p.x); n.xz = vec2(c * n.x + d * n.z, c * n.z - d * n.x);
    vRp = p + iA.xyz - uCam; vN = n; vC = vec4(aC.rgb * iC.rgb, aC.a + iC.a); gl_Position = uVP * vec4(vRp, 1.0); }`;
  const FS = `in vec3 vN, vRp; in vec4 vC; out vec4 outColor; void main() { vec3 n = normalize(vN), v = normalize(-vRp); vec3 c = lit(vC.rgb, n, v, vRp, 0.75, 0.03, 1.0, shadowAt(vRp, n)); c += vC.rgb * vC.a + vec3(0.10, 0.15, 0.30) * 0.35 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 3.0) / max(uExpo, 0.3); outColor = vec4(finish(air(c, vRp)), 1.0); }`, SF = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';
  let P = null, PS = null; const all = [], PER = 16;
  A.program = () => { if (!P) { P = SPK.program(VS, FS); PS = SPK.program(VS, SF); } };
  A.many = function (g, most, o) {
    A.program(); const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }, m = { n: 0, most, shade: !(o && o.shade === false), d: new Float32Array(most * PER), va: [], ib: [], k: 0, count: g.i.length };
    gl.bindVertexArray(null); const pb = buf(gl.ARRAY_BUFFER, new Float32Array(g.p)), nb = buf(gl.ARRAY_BUFFER, new Float32Array(g.n)), cb = buf(gl.ARRAY_BUFFER, new Float32Array(g.c)), xb = gl.createBuffer(); m.wide = g.k > 65535; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, xb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.wide ? new Uint32Array(g.i) : new Uint16Array(g.i), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    for (let k = 0; k < 3; k++) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); [[pb, 3], [nb, 3], [cb, 4]].forEach(([q, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.d.byteLength, gl.DYNAMIC_DRAW); for (let e = 0; e < 4; e++) { gl.enableVertexAttribArray(3 + e); gl.vertexAttribPointer(3 + e, 4, gl.FLOAT, false, PER * 4, e * 16); gl.vertexAttribDivisor(3 + e, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, xb); m.va.push(v); m.ib.push(b); }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); all.push(m); m.put = (x, y, z, s, yaw, pitch, roll, st, col, glow) => { if (m.n >= most) return; const D = m.d; let i = m.n++ * PER; D[i++] = x; D[i++] = y; D[i++] = z; D[i++] = s; D[i++] = yaw || 0; D[i++] = pitch || 0; D[i++] = roll || 0; D[i++] = 0; D[i++] = col ? col[0] : 1; D[i++] = col ? col[1] : 1; D[i++] = col ? col[2] : 1; D[i++] = glow || 0; D[i++] = st ? st[0] : 1; D[i++] = st ? st[1] : 1; D[i++] = st ? st[2] : 1; D[i] = 0; }; return m;
  };
  function drawMany() { let on = false; const sh = SPK.pass === 'shadow'; for (const m of all) { if (!m.shown || (sh && !m.shade)) continue; if (!on) { SPK.use(sh ? PS : P); on = true; } gl.bindVertexArray(m.va[m.k]); gl.drawElementsInstanced(gl.TRIANGLES, m.count, m.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, m.shown); } if (on) gl.bindVertexArray(null); }

  /* ---------- a wig of cloud, or a hat of snow: A.wig(d, secs, kind) puts one on dragon d; it comes off by itself ---------- */
  const wigs = [], HEAD = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, WHITE = [1, 1, 1]; let puffs = null, scarf = null, bell = null;
  A.wig = (d, secs, kind) => { const w = wigs.find(q => q.d === d); if (w) { w.secs = secs; w.t = Math.min(w.t, 0.3); w.kind = kind || 'wig'; } else wigs.push({ d, secs, t: 0, kind: kind || 'wig' }); };
  A.wigAll = (secs, kind) => { A.wig(SPK.me, secs, kind); T.kids.forEach((k, i) => { if (k.at === 'back' && k.on === 'me') A.wig(k.d, secs - 0.3 * i, kind); }); };
  const WIG = [[0, 0.55, -0.15, 0.62], [0.42, 0.40, -0.25, 0.46], [-0.42, 0.40, -0.25, 0.46], [0.30, 0.62, 0.22, 0.38], [-0.30, 0.62, 0.22, 0.38], [0, 0.35, -0.65, 0.50], [0, -0.62, 0.62, 0.36], [0, -0.95, 0.55, 0.26], [0.22, -0.50, 0.55, 0.26], [-0.22, -0.50, 0.55, 0.26]], HAT = [[0, 0.42, 0, 0.62], [0, 0.78, -0.02, 0.44], [0, 1.08, -0.05, 0.26]], ST = [1, 1, 1];
  function putWigs(dt) {
    for (let i = wigs.length - 1; i >= 0; i--) { const w = wigs[i], d = w.d; w.t += dt; if (w.t > w.secs) { const h = dragon.spot(d, 'head', HEAD).p; fx.burst('snow', h, { size: 0.8 }); wigs.splice(i, 1); continue; } if (!puffs || d.shown === false) continue; const h = dragon.spot(d, 'head', HEAD), s = (d.pose.scale || 1) * (d.baby ? 1.15 : 1), k = sst(0, 0.3, w.t) * sst(w.secs, w.secs - 0.2, w.t), L = w.kind === 'hat' ? HAT : WIG, f = h.f, u = h.u, rx = f[1] * u[2] - f[2] * u[1], ry = f[2] * u[0] - f[0] * u[2], rz = f[0] * u[1] - f[1] * u[0]; ST[1] = w.kind === 'hat' ? 0.8 : 1; for (const q of L) { const j = 0.05 * Math.sin(S.t * 7 + q[0] * 9 + q[1] * 5), a = q[0] * s, b = (q[1] + j) * s, c = q[2] * s; puffs.put(h.p[0] + rx * a + u[0] * b + f[0] * c, h.p[1] + ry * a + u[1] * b + f[1] * c, h.p[2] + rz * a + u[2] * b + f[2] * c, q[3] * s * k, 0, 0, 0, ST, WHITE, 0.10); } }
  }
  const RED = [1, 1, 1]; function putGoats() { if (!scarf) return; for (const g of A.goats) { if (g.shown === false) continue; const c = Math.cos(g.yaw), s = Math.sin(g.yaw), z = -0.80 * g.size, y = g.y + (g.lift || 0); scarf.put(g.x + s * z, y + 1.60 * g.size, g.z + c * z, g.size, g.yaw, -0.45, 0, null, RED, g.glow || 0.06); const z2 = -1.02 * g.size, w = g.rung > 0 ? 0.6 * Math.sin(S.t * 22) * Math.min(1, g.rung) : 0.05 * Math.sin(S.t * 2); bell.put(g.x + s * z2, y + 1.30 * g.size, g.z + c * z2, g.size, g.yaw, 0, w, null, RED, 0.25 + (g.rung > 0 ? 0.6 : 0)); } }
  SPK.chapters[5].prepare.push(() => { A.program(); puffs = A.many(A.shape().ball([0, 0, 0], [1, 1, 1], [0.86, 0.89, 0.96], 14).rough(0.07, 2), 170, { shade: false });
    const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; ring.push([Math.sin(a) * 0.27, 0.05 * Math.sin(a * 3), Math.cos(a) * 0.31, 0.105]); } const red = [0.72, 0.035, 0.025]; scarf = A.many(A.shape().tube(ring, red, 8).tube([[0.20, 0.0, -0.20, 0.09], [0.36, -0.22, -0.16, 0.10], [0.40, -0.55, -0.06, 0.11], [0.39, -0.80, 0.02, 0.10]], red, 6), 12);
    bell = A.many(A.shape().tube([[0, 0.14, 0, 0.02], [0, 0.12, 0, 0.10], [0, -0.04, 0, 0.13], [0, -0.16, 0, 0.20], [0, -0.18, 0, 0.17]], [0.95, 0.62, 0.12], 10).ball([0, -0.21, 0], [0.055, 0.055, 0.055], [0.3, 0.2, 0.05], 6), 12); });

  /* ================================================= sounds of its own ================================================= */
  let noise = null, noiseX = null; const instrument = () => (SPK.sound.on && SPK.sound.share ? SPK.sound.share() : null);
  /* a tone that glides from f0 to f1. o: { type, wait, attack, at: [x, y, z], to: a filter's height }  and a rush of air through a filter that glides */
  const hall = (X, out, vol, at) => { const g = X.createGain(); let k = vol, pan = 0; if (at) { const dx = at[0] - SPK.cam[0], dy = at[1] - SPK.cam[1], dz = at[2] - SPK.cam[2], d = Math.hypot(dx, dy, dz); k *= 1 / (1 + d * 0.022); pan = clamp((dx * Math.cos(SPK.yaw) - dz * Math.sin(SPK.yaw)) / Math.max(d, 8), -0.8, 0.8); } if (X.createStereoPanner && pan) { const p = X.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); return [g, k]; };
  A.tone = function (f0, f1, secs, vol, o) { const s = instrument(); if (!s) return; o = o || {}; try { const X = s.X, t = X.currentTime + (o.wait || 0), n = X.createOscillator(), [g, k] = hall(X, s.out, vol, o.at); n.type = o.type || 'sine'; n.frequency.setValueAtTime(Math.max(20, f0), t); n.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + (o.attack || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); if (o.to) { const f = X.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.to; n.connect(f); f.connect(g); } else n.connect(g); n.start(t); n.stop(t + secs + 0.03); } catch (e) { /* silent, then */ } };
  A.rush = function (f0, f1, secs, vol, o) { const s = instrument(); if (!s) return; o = o || {}; try { const X = s.X, t = X.currentTime + (o.wait || 0); if (noiseX !== X) { noiseX = X; noise = X.createBuffer(1, X.sampleRate, X.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = X.createBufferSource(), f = X.createBiquadFilter(), [g, k] = hall(X, s.out, vol, o.at); n.buffer = noise; n.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(Math.max(30, f0), t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + (o.attack || 0.02)); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); n.connect(f); f.connect(g); n.start(t); n.stop(t + secs + 0.03); } catch (e) { /* silent, then */ } };
  A.snd = {
    bell(at) { for (const [w, f] of [[0, 1318], [0.16, 1046], [0.42, 1318], [0.58, 1046]]) { A.tone(f, f * 0.995, 0.7, 0.10, { at, wait: w }); A.tone(f * 2.76, f * 2.75, 0.3, 0.035, { at, wait: w }); } },
    boing(at) { A.tone(150, 520, 0.34, 0.22, { at, type: 'triangle' }); A.tone(300, 760, 0.28, 0.08, { at, wait: 0.05 }); },
    pfff(at) { A.rush(900, 240, 0.7, 0.5, { at, q: 0.6 }); A.tone(130, 60, 0.3, 0.25, { at }); },
    down(at) { A.tone(760, 210, 0.55, 0.16, { at, type: 'sawtooth', to: 1900 }); A.tone(380, 110, 0.6, 0.14, { at, type: 'triangle' }); },
    bonk(at) { A.tone(920, 610, 0.10, 0.30, { at, type: 'triangle' }); A.tone(310, 240, 0.13, 0.22, { at }); },
    tick(at, k) { A.tone(1500 * (k || 1), 1100 * (k || 1), 0.05, 0.13, { at, type: 'triangle' }); },
    zing(at) { A.tone(2400, 3600, 0.35, 0.07, { at }); A.tone(3100, 4300, 0.3, 0.04, { at, wait: 0.03 }); },
    whoosh(at, k) { A.rush(300, 1500 * (k || 1), 0.55, 0.4, { at, q: 0.7, attack: 0.25 }); },
    boom(at, k) { A.tone(70, 28, 1.5, 0.7 * (k || 1), { at }); A.rush(260, 60, 1.6, 0.6 * (k || 1), { at, type: 'lowpass' }); },
  };

  /* ================================================= put into the picture ================================================= */
  const live = () => SPK.story.which === 5;
  SPK.extras.push({ id: 'a5',
    step(dt) { if (!live()) { if (A.wasOn) { A.wasOn = false; A.home(); pawFor = 0; if (paws) { paws.remove(); paws = null; } A.goats.length = 0; wigs.length = 0; zoo(false); T.view = null; stage(null); } return; } A.wasOn = true; stepPaws(dt); },
    ready(dt) { if (!live()) { for (const m of all) m.shown = 0; return; } for (const m of all) m.n = 0; const a = A.now; putWigs(dt); putGoats(); if (a && a.ready) a.ready(dt); else if (A.ready) A.ready(dt); for (const m of all) { m.shown = m.n; if (!m.n) continue; m.k = (m.k + 1) % 3; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib[m.k]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d, 0, m.n * PER); } gl.bindBuffer(gl.ARRAY_BUFFER, null); },
    draw() { if (!live()) return; drawMany(); const a = A.now; if (a && a.draw) a.draw(); }, cast() { if (!live()) return; drawMany(); const a = A.now; if (a && a.draw && a.casts !== false) a.draw(); }, clear() { if (!live()) return; const a = A.now; if (a && a.clear) a.clear(); },
  });
  SPK.acts.about[5] = { feat: ['bell', "Ring the goat's bell four times"], brave: ['stars', 'Every part without one bonk'] };
})();
/* ===== Chapter 5: through the thundercloud. A gust lifts everybody up into the black cloud; inside is a long hall of deep blue billows, and four walls of cloud stand across the way, each with one hole.
   It is dark; something begins to glow, a hum, and lightning shows the hole for a moment: then one flies to where the hole WAS. The thunder needs a shorter while each time. At the end it stays light,
   and everybody shoots out of the top of the cloud: silence, moon, a white sea of clouds ===== */
(function () {
  'use strict';
  const SPK = window.SPK, A = SPK.a5, kit = SPK.kit, { S, fly, fx, sound, clamp, ease, sst } = kit, T = SPK.chapters[5].lend, PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;
  /* ================================================= the plan: seconds and places =================================================
     In the hall you fly along -z from the act's own place, 15 steps a second; x to the right, y up, all counted from A.base */
  const IN = 3.6, V = 15, Zt = t => -V * (t - IN), W = [
    { at: 11.6, x: -11.5, y: 0, go: 'left', to: 2, hum: 5.9, flash: 7.4, boom: 10.4 },
    { at: 20.0, x: 11.5, y: 0, go: 'right', to: 0, hum: 12.8, flash: 14.3, boom: 16.7 },
    { at: 28.4, x: 0, y: 9, go: 'up', to: 1, hum: 21.0, flash: 22.5, boom: 23.9 },
    { at: 36.8, x: -11.5, y: 0, go: 'left', to: 0, hum: 29.5, flash: 31.0, boom: 31.4, wrong: 11.5 },
  ], HOLE = 6.8, LAST = 38.9, OUT = 41.5, BURST = 42.7, SECS = 49; for (const w of W) w.z = Zt(w.at);
  const VIO = [0.62, 0.30, 1.0], GOLD = [1.0, 0.66, 0.20], TINT = { sky: [1.0, 0.42, 0.10], night: [1.0, 0.36, 0.16], sand: [1.0, 0.50, 0.14], mud: [1.0, 0.40, 0.10], rain: [0.45, 1.0, 0.20], ice: [0.45, 0.80, 1.0], sea: [0.10, 0.95, 0.80] };
  const tmp = [0, 0, 0], tmp2 = [0, 0, 0], B = A.base, frac = v => v - Math.floor(v), h2 = (x, y) => frac(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), h3 = (x, y, z) => frac(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
  /* the puffs beside the way: x, y, z, how big. A tower is some of them on top of one another */
  const TOWERS = [[-27, 15.5], [22, 14.6], [27, 60], [-25, 78], [-23, 143], [22, 157], [28, 196], [-27, 212], [25, 268], [-23, 283], [-28, 322], [24, 338], [-24, 392], [26, 407], [28, 446], [-27, 462], [21, 520], [-24, 538], [27, 575], [-29, 590]];

  /* ================================================= the shapes ================================================= */
  let built = false, P1, P2, PB, PF; const G = {};
  /* cauliflower: balls beside balls; how far their skin stands out at this place (0..1), for cells of size 1. per: after how many cells it repeats along x */
  function balls(x, y, per, seed) { const i = Math.floor(x), j = Math.floor(y); let m = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = per ? ((i + a) % per + per) % per : i + a, u = i + a + 0.2 + 0.6 * h2(q + seed, j + b) - x, v = j + b + 0.2 + 0.6 * h2(q + seed + 9.7, j + b + 3.1) - y, r = 0.72 + 0.28 * h2(q + 4.4, j + b + seed), d = r * r - u * u - v * v; if (d > 0) m = Math.max(m, Math.sqrt(d) * (0.75 + 0.5 * h2(q + 1.3, j + b + 7.7))); } return Math.min(1, m); }
  const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  /* a net of rows and columns that remembers its normals, and how deep in a fold each place lies */
  function net(rows, cols, at, chunk) {
    const n = rows * cols, p = new Float32Array(n * 3), ao = new Float32Array(n), o = [0, 0, 0, 0]; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { at(i, j, o); const k = j * cols + i; p[k * 3] = o[0]; p[k * 3 + 1] = o[1]; p[k * 3 + 2] = o[2]; ao[k] = o[3]; }
    const d = new ArrayBuffer(n * 16), f = new Float32Array(d), c = new Int8Array(d); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i, l = j * cols + (i > 0 ? i - 1 : cols - 2), r = j * cols + (i < cols - 1 ? i + 1 : 1), u = Math.max(0, j - 1) * cols + i, w = Math.min(rows - 1, j + 1) * cols + i, ax = p[r * 3] - p[l * 3], ay = p[r * 3 + 1] - p[l * 3 + 1], az = p[r * 3 + 2] - p[l * 3 + 2], bx = p[w * 3] - p[u * 3], by = p[w * 3 + 1] - p[u * 3 + 1], bz = p[w * 3 + 2] - p[u * 3 + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const q = Math.hypot(x, y, z) || 1; f[k * 4] = p[k * 3]; f[k * 4 + 1] = p[k * 3 + 1]; f[k * 4 + 2] = p[k * 3 + 2]; c[k * 16 + 12] = -x / q * 126; c[k * 16 + 13] = -y / q * 126; c[k * 16 + 14] = -z / q * 126; c[k * 16 + 15] = clamp(ao[k], 0, 1) * 126; }
    const I = []; for (let j = 0; j < chunk; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + cols; I.push(a, a + 1, b, a + 1, b + 1, b); } gl.bindVertexArray(null); const vb = buf(gl.ARRAY_BUFFER, d), ib = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); const va = [];
    for (let j = 0; j + chunk < rows; j += chunk) { const v = gl.createVertexArray(), off = j * cols * 16; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, off); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, off + 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); va.push(v); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return { va, n: I.length };
  }
  /* one round puff with little puffs on it: twenty triangles, cut into smaller ones */
  function puff(cut) {
    const g = (1 + Math.sqrt(5)) / 2, P = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(SPK.v3.norm); let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let c = 0; c < cut; c++) { const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (m[k] === undefined) { m[k] = P.length; P.push(SPK.v3.norm([P[a][0] + P[b][0], P[a][1] + P[b][1], P[a][2] + P[b][2]])); } return m[k]; }, N = []; for (const [a, b, d] of F) { const x = mid(a, b), y = mid(b, d), z = mid(d, a); N.push([a, x, z], [b, y, x], [d, z, y], [x, y, z]); } F = N; }
    const C = []; for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.5 * h2(i, 3); C.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.40 + 0.18 * h2(i, 8)]); }
    const ao = [], Q = P.map(p => { let m = 0; for (const c of C) { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2, q = c[3] * c[3] - d; if (q > 0) m = Math.max(m, Math.sqrt(q)); } ao.push(clamp(0.15 + m * 2.0, 0, 1)); const r = 0.80 + 0.52 * m; return [p[0] * r, p[1] * r, p[2] * r]; }), N = Q.map(() => [0, 0, 0]);
    for (const [a, b, c] of F) { const n = SPK.v3.cross(SPK.v3.sub(Q[b], Q[a]), SPK.v3.sub(Q[c], Q[a])); for (const i of [a, b, c]) for (let e = 0; e < 3; e++) N[i][e] += n[e]; }
    const d = new ArrayBuffer(Q.length * 16), f = new Float32Array(d), c = new Int8Array(d); Q.forEach((q, i) => { const n = SPK.v3.norm(N[i]); for (let e = 0; e < 3; e++) { f[i * 4 + e] = q[e]; c[i * 16 + 12 + e] = n[e] * 126; } c[i * 16 + 15] = ao[i] * 126; }); gl.bindVertexArray(null); const o = { vb: buf(gl.ARRAY_BUFFER, d), ib: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(F.flat())), n: F.length * 3 }; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); return o;
  }
  /* many puffs that belong together: [x, y, z, size, turned, seed, how high it is stretched, breathes] */
  function group(L) { const ib = buf(gl.ARRAY_BUFFER, new Float32Array(L.flat())), va = [G.fine, G.plain].map(m => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, 12); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let e = 0; e < 2; e++) { gl.enableVertexAttribArray(2 + e); gl.vertexAttribPointer(2 + e, 4, gl.FLOAT, false, 32, e * 16); gl.vertexAttribDivisor(2 + e, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); return v; }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return { va, n: L.length }; }
  const one = (x, y, z, r, k, breathe) => [x, y, z, r, h3(x, y, z) * TAU, h3(z, x, y), 0.9 + 0.2 * h3(y, z, x), breathe || 0, ...(k ? [] : [])];
  /* a wall across the way, with its holes: a layer of puffs, a second one behind it that closes the gaps, and a ring of small ones round each hole */
  function wall(w, seed) {
    const L = [], holes = [[w.x, w.y]]; if (w.wrong) holes.push([w.wrong, w.y]);
    const free = (x, y, r) => holes.every(h => Math.hypot(x - h[0], y - h[1]) > HOLE + r * 0.92);
    for (let l = 0; l < 2; l++) { const st = l ? 9.4 : 7.6; for (let j = -4; j <= 4; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1) * 0.5) * st + (h3(i, j, seed + l) - 0.5) * 2.4, y = 2 + j * st * 0.87 + (h3(j, i, seed + l) - 0.5) * 2.4, r = (l ? 7.2 : 5.6) + 1.8 * h3(i, j, seed + 5 + l); if ((x / 41) ** 2 + ((y - 2) / 28) ** 2 > 1 || !free(x, y, r)) continue; L.push(one(x, y, w.z + (l ? -6 : 0) + 3 * h3(x, y, 1) + (l ? 0 : 3.2 * h3(i, 7, j)), r)); } }
    for (const h of holes) for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.3 * h3(i, seed, 2), r = 3.0 + 1.1 * h3(i, seed, 4), d = HOLE + r * 0.95; L.push(one(h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d, w.z + 1.5 + 1.5 * h3(i, 5, seed), r)); } return L;
  }
  const veilOf = (x, y, z) => { const L = [one(x, y, z + 1.5, 5.6)]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4; L.push(one(x + Math.cos(a) * 5.2, y + Math.sin(a) * 5.2, z + 2.5 * h3(i, x, 3), 4.3 + 0.9 * h3(x, i, 6))); } return L; };
  const tower = (x, d, tall) => { const L = [], s = x < 0 ? -1 : 1; for (let y = -21, r = 8.6, i = 0; y < tall; i++) { L.push(one(x + s * 1.5 * (h3(i, d, 1) - 0.3), y, -d + 2.5 * (h3(i, d, 2) - 0.5), r)); if (i < 3) L.push(one(x + s * 6, y + 2, -d + 5 * (h3(d, i, 4) - 0.5), r * 0.9)); y += r * 1.02; r *= 0.84; } return L; };
  /* lightning, drawn once and for all: a band with a bright middle; it runs to and fro, and thinner ones branch off */
  function bolt() {
    const p = [], ix = []; let k = 0; const band = (pts, w) => { pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, e = w * (1 - 0.55 * i / (pts.length - 1)); for (const s of [-1, 1]) p.push(q[0] - dy / l * e * s, q[1] + dx / l * e * s, q[2], s, 1 - 0.6 * i / (pts.length - 1)); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); k += 2; }); };
    const run = (x, y, z, a, n, st, w, deep) => { const pts = [[x, y, z]]; for (let i = 0; i < n; i++) { a += (h3(i, x, w) - 0.5) * 1.5; x += Math.cos(a) * st; y += Math.sin(a) * st * 0.8; z += (h3(x, i, y) - 0.5) * 2; pts.push([x, y, z]); if (deep && i > 0 && i % 2 === 0) run(x, y, z, a + (h3(y, i, 3) < 0.5 ? -0.9 : 0.9), 4 + (i & 3), st * 0.75, w * 0.6, deep - 1); a *= 0.86; } band(pts, w); };
    run(-34, 3, 0, 0.2, 15, 4.6, 1.5, 2); const boltN = ix.length; const ring = []; for (let i = 0; i <= 40; i++) ring.push([Math.cos(i / 40 * TAU), Math.sin(i / 40 * TAU), 0]); const k0 = k; ring.forEach((q, i) => { for (const s of [-1, 1]) p.push(q[0] * (1 + 0.16 * s), q[1] * (1 + 0.16 * s), 0, s, 1); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); k += 2; });
    const v = gl.createVertexArray(); gl.bindVertexArray(null); const vb = buf(gl.ARRAY_BUFFER, new Float32Array(p)), ib = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return { v, n: boltN, from: boltN * 2, ring: ix.length - boltN, k0 };
  }

  /* ================================================= how cloud is lit =================================================
     uOrg: the middle of it all, seen from the camera. uF: where the lightning glows, how far it reaches; uFc its colour; uWz: the wall it is behind (what lies beyond is brighter by uFar). uRim, uRimC: a hole whose rim glows
     uLamp: the light you carry, or your breath. uA0, uA1: the light in the folds and on top. uFog: the colour of far away, and how soon. uKey: how much of the moon */
  const COMMON = 'uniform vec3 uOrg; uniform vec4 uRip; out vec3 vRp, vN, vL; out float vAo;', FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vL; in float vAo; uniform vec4 uF, uRim, uLamp, uFog; uniform vec3 uFc, uRimC, uLampC, uA0, uA1, uA2; uniform vec3 uWz; uniform float uKey; out vec4 outColor;
  void main() {
    float far = length(vRp); vec3 v = -vRp / max(far, 0.01), n = normalize(vN); vec2 q = vL.xz * 0.21 + vL.y * vec2(0.17, 0.13); float a = nzF(q) , b = nzF(q.yx * 1.9 + 3.7); n = normalize(n + vec3(a - 0.47, b - 0.47, a - b) * 0.75 * (1.0 - smoothstep(60.0, 240.0, far)));
    float nv = max(dot(n, v), 0.0), up = n.y * 0.5 + 0.5, ao = vAo * vAo * 0.85 + 0.15, edge = (1.0 - nv) * (1.0 - nv); vec3 c = mix(uA0, uA1, up) * (0.35 + 0.65 * ao) * (0.85 + 0.35 * a) + uA2 * edge;
    float s = max(dot(n, uSun) * 0.75 + 0.25, 0.0); c += uSunCol * (uKey * s * ao);
    float beyond = smoothstep(uWz.x + 3.0, uWz.x - 9.0, vL.z), power = mix(uWz.y, uWz.z, beyond); vec3 d = uF.xyz - vRp; float l = length(d); float w = 0.30 + 0.70 * max(dot(n, d) / max(l, 0.1), 0.0), at = uF.w * uF.w / (uF.w * uF.w + l * l); c += uFc * (power * at * (w * (0.25 + 0.75 * ao) + 0.55 * edge));
    d = uLamp.xyz - vRp; l = length(d); at = max(1.0 - l / uLamp.w, 0.0); c += uLampC * (at * at * (0.35 + 0.65 * max(dot(n, d) / max(l, 0.1), 0.0)) * (0.3 + 0.7 * ao));
    if (uRim.w > 0.0) { float r = length(vL.xy - uRim.xy) - uRim.w, zz = (vL.z - uRim.z) * 0.12; c += uRimC * (exp(-r * r * 0.055 - zz * zz) * (0.45 + 0.8 * ao)); }
    float f = 1.0 - exp(-far * uFog.w); c = mix(c, uFog.rgb + uFc * (0.10 * power), f * f); outColor = vec4(finish(c), 1.0);
  }`;
  const VSN = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; ${COMMON} uniform vec2 uUp; void main() { vec3 n = aN.xyz, p = aP; float q = (p.z - uRip.x) * 0.10; p += n * (0.45 * sin(uTime * 0.55 + p.z * 0.13 + p.x * 0.21) - uRip.y * exp(-q * q)); p.y *= uUp.x; n.y *= uUp.x; vL = p; vN = n; vAo = aN.w; vRp = p + uOrg; gl_Position = uVP * vec4(vRp, 1.0); }`;
  const VSP = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; ${COMMON} uniform vec4 uPush; void main() {
    vec2 d = iA.xy - uPush.xy; float l = max(length(d), 0.05), R = uPush.z + iA.w * 0.95, k = max(0.0, 1.0 - l / (2.2 * R)) * uPush.w; vec3 at = iA.xyz; at.xy += d / l * (R * k); at.x += 0.5 * sin(uTime * 0.4 + iB.y * 19.0); at.y += 0.4 * sin(uTime * 0.5 + iB.y * 31.0);
    float c = cos(iB.x), s = sin(iB.x), z = iA.w * (1.0 - 0.45 * k) * (1.0 + 0.03 * sin(uTime * 0.7 + iB.y * 40.0) + iB.w * 0.09 * sin(uTime * 1.7)), q = (at.z - uRip.x) * 0.10; z *= 1.0 + 0.10 * uRip.y * exp(-q * q); vec3 p = vec3(c * aP.x + s * aP.z, aP.y * iB.z, c * aP.z - s * aP.x) * z, n = vec3(c * aN.x + s * aN.z, aN.y, c * aN.z - s * aN.x);
    vL = at + p; vN = n; vAo = aN.w; vRp = vL + uOrg; gl_Position = uVP * vec4(vRp, 1.0); }`;

  SPK.chapters[5].prepare.push(() => {
    P1 = SPK.program(VSN, FS); P2 = SPK.program(VSP, FS);
    PB = SPK.program('layout(location=0) in vec3 aP; layout(location=1) in vec2 aS; uniform vec3 uOrg; uniform vec3 uSize; out vec2 vS; void main() { vS = aS; gl_Position = uVP * vec4(vec3(aP.xy * uSize.xy, aP.z) + uOrg, 1.0); }', 'in vec2 vS; uniform vec4 uCol; out vec4 outColor; void main() { float a = max(1.0 - abs(vS.x), 0.0), h = a * a * (0.35 + 0.65 * a); outColor = vec4((uCol.rgb * h + vec3(0.85, 0.80, 1.0) * uCol.w * smoothstep(0.72, 0.95, a)) * vS.y, 0.0); }');
    PF = SPK.program(SPK.FULL, `${SPK.GLSL_NZ} in vec2 vUv; uniform vec4 uCol; uniform float uFull; out vec4 outColor; void main() { float n = nzF(vUv * vec2(4.0, 3.0) + uTime * vec2(0.9, 0.5)), a = clamp(uCol.w * (0.62 + 0.9 * n) + uFull, 0.0, 1.0); outColor = vec4(uCol.rgb * (0.80 + 0.35 * n), a); }`);
  }, () => {   // the hall
    const per = 22, cols = 89, st = 2.35, rows = 277; G.hall = net(rows, cols, (i, j, o) => { const a = i / (cols - 1) * TAU, z = 42 - j * st, u = (i % (cols - 1)) / (cols - 1), b = balls(u * per, z / 9.2, per, 3), s = balls(u * per * 3, z / 3.1, per * 3, 11), q = 1 - (0.05 * Math.sin(z * 0.045) + 0.04 * Math.sin(z * 0.11 + 2)), in_ = 8.0 * b + 1.7 * s, c = Math.cos(a), e = Math.sin(a); o[0] = c * (41 * q - in_); o[1] = 2 + e * (28.5 * q - in_ * (e < 0 ? 0.8 : 1)); o[2] = z; o[3] = 0.10 + 0.80 * b + 0.25 * s; }, 23);
  }, () => {   // the white sea of clouds on top (from below, dark, it is also the cloud that comes down on everybody)
    const cols = 145, rows = 113; G.sea = net(rows, cols, (i, j, o) => { const a = i / (cols - 1) * TAU, r = j === 0 ? 0 : 2.2 * j + 1500 * Math.pow(j / (rows - 1), 5.2), x = Math.cos(a) * r, z = Math.sin(a) * r, k1 = 1 - sst(70, 190, r), k2 = 1 - sst(240, 520, r), b1 = balls(x / 52 + 40, z / 52 + 40, 0, 1), b2 = balls(x / 19 + 90, z / 19 + 90, 0, 2) * k2, b3 = balls(x / 7 + 90, z / 7 + 90, 0, 3) * k1, big = balls(x / 170 + 9, z / 170 + 9, 0, 6) * sst(90, 420, r); o[0] = x; o[2] = z; o[1] = 15 * b1 + 6.5 * b2 + 1.9 * b3 + 60 * big + r * 0.012 - 16; o[3] = 0.12 + 0.45 * b1 + 0.30 * b2 + 0.16 * b3 + 0.25 * (1 - k2) + 0.3 * big; }, 16);
  }, () => {
    G.fine = puff(3); G.plain = puff(2); W.forEach((w, i) => { w.g = group(wall(w, i * 17 + 3)); w.curtain = group(veilOf(w.x, w.y, w.z + 1).concat(w.wrong ? veilOf(w.wrong, w.y, w.z + 9) : [])); if (w.wrong) w.plug = group([one(w.wrong, w.y - 0.3, w.z + 0.5, 8.0, 0, 1)]); });
    G.towers = []; for (let i = 0; i < TOWERS.length; i += 4) { const L = []; for (const t of TOWERS.slice(i, i + 4)) L.push(...tower(t[0], t[1], -6 + 19 * h2(t[1], 5))); G.towers.push({ g: group(L), z0: -TOWERS[i][1], z1: -TOWERS[Math.min(TOWERS.length - 1, i + 3)][1] }); }
    G.goat = group([one(GOAT[0], GOAT[1] - 3.1, GOAT[2], 3.3), one(GOAT[0] - 3.4, GOAT[1] - 5.2, GOAT[2] - 0.6, 3.2), one(GOAT[0] + 2.8, GOAT[1] - 6.0, GOAT[2] + 0.5, 3.0)]); G.bolt = bolt();
    const dark = [0.012, 0.012, 0.045], arc = (x, y, r, a, b, z) => { const L = []; for (let i = 0; i <= 8; i++) { const e = lerp(a, b, i / 8); L.push([x + Math.cos(e) * r, y + Math.sin(e) * r, z - 0.06 * (Math.cos(e) * r + x) ** 2, 0.16]); } return L; };
    G.shut = A.many(A.shape().tube(arc(-2.3, 1.0, 1.05, PI * 1.1, PI * 1.9, 0.2), dark, 6).tube(arc(2.3, 1.0, 1.05, PI * 1.1, PI * 1.9, 0.2), dark, 6).ball([-3.7, -0.9, -0.5], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10).ball([3.7, -0.9, -0.5], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10), 1, { shade: false });
    G.open = A.many(A.shape().ball([-2.3, 0.9, 0], [0.75, 1.0, 0.35], dark, 12).ball([2.3, 0.9, 0], [0.75, 1.0, 0.35], dark, 12).ball([-2.05, 1.3, 0.3], [0.24, 0.3, 0.12], [1, 1, 1, 0.6], 8).ball([2.55, 1.3, 0.3], [0.24, 0.3, 0.12], [1, 1, 1, 0.6], 8).ball([-3.8, -0.9, -0.5], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10).ball([3.8, -0.9, -0.5], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10), 1, { shade: false });
    G.mouth = A.many(A.shape().ball([0, 0, 0], [0.7, 0.7, 0.3], dark, 12), 1, { shade: false }); built = true;
  });

  /* ================================================= what everybody sees and does ================================================= */
  const GOAT = [4.6, -1.2, W[1].z + 7.5], TOP = [-13, 6.5, Zt(40.4) - 46];   // (the goat beside the second hole, and once more, on a tower, in the last light)
  const X = { x: 0, y: 0, vx: 0, vy: 0, px: 0, pz: 0, pv: 0, from: [0, 0, 0, 0], fluff: 0, fade: 0, full: 0, ripZ: 99, rip: 0, breath: 0, stage: 0, said: 0, pal: 0, palX: 6, palY: 3, palF: 8, wake: 0, kick: 0, glow: 0 }; let goat = null, goat2 = null;
  const local = (x, y, z, o) => { o[0] = B[0] + x; o[1] = B[1] + y; o[2] = B[2] + z; return o; }, own = () => (A.duo ? (A.side ? 1 : -1) : 0);
  /* does this iPad show the hole of wall k? (With two: the first one on both, the others only on the one that is not meant. The brave way, the last wall: it was shown together with the third one) */
  const shows = w => w.k === 0 || A.sees(w.cue), knows = w => (A.t > (kit.brave && w.k === 3 ? W[2].flash : w.flash) + 0.3 && shows(w)) || w.cue.said, late = w => (A.t > w.at - 0.75);
  const swell = (t, t0, hold) => sst(t0, t0 + 0.35, t) * (1 - sst(t0 + 0.35 + hold, t0 + 1.15 + hold, t));
  /* the next wall that has not been passed yet */
  const next = () => { for (const w of W) if (!w.done) return w; return null; };
  const say = (t0, dt, f) => { if (A.t >= t0 && A.t - dt < t0 && !X.once[t0]) { X.once[t0] = 1; f(); } }; X.once = {};
  function boom(k) { local(S.x - B[0] + 12, 14, S.z - B[2] - 50, tmp); A.snd.boom(tmp, k); sound.play('thunder', { at: tmp, n: k > 0.6 ? 0 : 1, loud: 0.4 + 0.6 * k }); X.pv += 9 * k; X.kick = Math.max(X.kick, k); A.shake(0.35 + 0.55 * k); X.ripZ = S.z - B[2] + 20; X.rip = 1.2 + 2.2 * k; tmp[0] = S.x; tmp[1] = S.y + 1; tmp[2] = S.z + 7; fx.burst('wind', tmp, { size: 2, dir: [0, 0.1, -1] }); if (k > 0.3) for (const o of T.kids) if (o.at === 'back') o.start = 0.75; }
  const hum = (secs, k) => { A.tone(46, 92, secs + 0.5, 0.26 * k, { attack: secs * 0.9, type: 'triangle' }); A.tone(69, 139, secs + 0.5, 0.10 * k, { attack: secs * 0.9, type: 'sawtooth', to: 420 }); A.rush(160, 900, secs + 0.4, 0.10 * k, { attack: secs * 0.9 }); };
  const zap = () => { A.rush(5200, 900, 0.8, 0.16, { q: 0.5, attack: 0.12 }); for (const f of [880, 1318, 1760]) A.tone(f, f * 1.01, 1.4, 0.035, { attack: 0.3 }); };

  function through(w) {
    w.done = true; const me = Math.hypot(S.x - B[0] - w.x, S.y - B[1] - w.y), ok = me < (kit.brave ? 7.4 : 8.6); w.px = clamp(S.x - B[0], -16, 16); w.py = S.y - B[1]; if (ok) { w.px = lerp(w.px, w.x, 0.5); w.py = lerp(w.py, w.y, 0.5); }
    if (ok) { A.snd.whoosh(null, 1); A.joy(0.8); if (w.k) sound.play('chime', { n: w.k }); tmp[0] = S.x; tmp[1] = S.y + 2; tmp[2] = S.z - 8; fx.burst('poof', tmp, { size: 1.6 }); return; }
    A.bonks++; X.fluff = 1; A.snd.pfff(null); A.wigAll(5); tmp[0] = S.x; tmp[1] = S.y + 2; tmp[2] = S.z - 3; fx.burst('snow', tmp, { size: 2.2 }); sound.play('goat', { n: 1 }); A.shake(0.4); X.baa = A.t + 0.7; kit.tell({ t: 'wig' });
  }

  function hall(dt, t) {
    const I = fly.input, w = next(), ow = own(); A.want.x = A.want.y = 0;
    /* the stick says where in the hall you are: let go, and you come back to the middle. On the easy way whoever is late is drawn softly to the hole */
    let tx = I.x * 12.6 + ow * 3.6 * (1 - Math.abs(I.x)), ty = I.y * 9.6, my = w ? w.at + (ow > 0 ? 0.45 : 0) : 99;
    if (w && !kit.brave && knows(w) && t > w.at - 2.2) { const k = 0.62 * sst(my - 1.9, my - 0.5, t) * (I.x * w.x < -2.4 ? 0.3 : 1); tx = lerp(tx, w.x, k); ty = lerp(ty, w.y, k); }
    if (t < IN + 1.5) { tx *= sst(IN, IN + 1.5, t); ty *= sst(IN, IN + 1.5, t); }
    X.vx += ((tx - X.x) * 12 - X.vx * 6.2) * dt; X.vy += ((ty - X.y) * 11 - X.vy * 6) * dt; X.x += X.vx * dt; X.y += X.vy * dt; X.pv += (-X.pz * 5 - X.pv * 2.6) * dt; X.pz += X.pv * dt;
    const climb = sst(40.0, 41.6, t), z = Zt(t) - X.pz + (ow > 0 ? 6.7 : 0) - 0; if (climb > 0) X.y += climb * 42 * dt;
    if (w && knows(w) && t < my + 0.3) { A.want.x = w.x / 11.5; A.want.y = w.y / 9; }
    A.place({ x: B[0] + X.x, y: B[1] + X.y, z: B[2] + z, yaw: -X.vx * 0.022, pitch: clamp(X.vy * 0.035, -0.5, 0.5) + 1.0 * climb, roll: -X.vx * 0.045, turn: clamp(X.vx * 0.06, -1, 1), speed: V, glide: X.kick > 0.5 ? 1 : 0 });
    /* a wall comes: cloud makes way for whoever flies through it, hole or not */
    if (w && z < w.z + 1.5) through(w); for (const q of W) { q.push = ease(q.push, q.done ? 1 : 0, 9, dt); q.shut = shows(q) && !(kit.brave && q.k === 3 && !A.duo && !A.seer && t > W[2].flash + 2 && false) ? 0 : 1; }
    if (X.baa && t > X.baa) { X.baa = 0; if (!w || w.at - t > 4.5) A.says(Math.random() < 0.5 ? 1 : 0, Math.random() < 0.5 ? 'Baaa!' : 'We are sheep now!', 1.8); }
  }

  /* the friend: shows the first hole, stays beside you when you have to remember, and is wrong once */
  const PO = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flapping: 1.1, shown: true, mood: '', jaw: 0, turn: 0, glide: 0, look: 0 };
  function pal(dt, t) {
    const f = A.friend; if (!f) return; const w1 = W[0], w4 = W[3], z = S.z - B[2]; let fx_ = S.x - B[0] > 1 ? -7 : 7, tx = X.x + X.palS * 7.5, ty = X.y + 3.2, tf = -1; PO.shown = true; PO.mood = ''; PO.look = 0;
    if (t < w1.at + 0.6) { tf = 16; tx = lerp(5, w1.x, sst(w1.at - 3.6, w1.at - 1.9, t)); ty = 1.8; if (t > w1.at - 1) { ty = 0; } } else if (t > w4.at - 3.4 && t < w4.at + 3.2) { tf = t < w4.at + 0.6 ? 17 : 13; tx = t < w4.at ? lerp(4, w4.wrong, sst(w4.at - 2.6, w4.at - 1.3, t)) : 8.5; ty = t < w4.at + 0.4 ? 0.5 : 3; }
    if (Math.abs(X.x) > 6 && tf < 2 && Math.abs(tx) > 13.5) X.palS = X.x > 0 ? -1 : 1; X.palX = ease(X.palX, tx, 3.6, dt); X.palY = ease(X.palY, ty, 3.6, dt); X.palF = ease(X.palF, tf, 1.7, dt);
    const pz = z - X.palF, in4 = pz < w4.z + 4.5 && pz > w4.z - 9 && t < w4.at + 3; if (in4 && !X.stuck) { X.stuck = t; local(X.palX, X.palY + 1, w4.z + 9, tmp); A.snd.pfff(tmp); fx.burst('snow', tmp, { size: 2.4 }); X.wake = 0.001; sound.play('goat', { at: tmp, n: 0 }); }
    if (X.stuck && t < X.stuck + 1.5) PO.shown = false; else if (X.stuck && !X.wigged) { X.wigged = true; A.wig(f.d, 5.5); }
    if (X.stuck && t > X.stuck + 1.5 && t < X.stuck + 4.5) { PO.mood = 'surprised'; PO.look = 0.9; }
    PO.x = B[0] + X.palX; PO.y = B[1] + X.palY + 0.3 * Math.sin(t * 2.1); PO.z = B[2] + pz; const vx = (tx - X.palX) * 3.6; PO.yaw = -vx * 0.02; PO.roll = clamp(-vx * 0.05, -0.8, 0.8); PO.turn = clamp(vx * 0.05, -1, 1); if (t > 40) PO.pitch = sst(40, 41.4, t); else PO.pitch = 0; A.pal(dt, PO);
  }

  /* the seconds in the hall: hum, light, counting, BOOM */
  function story(dt, t) {
    say(4.9, dt, () => { A.tone(58, 34, 0.7, 0.20); A.says(1, 'That was my tummy.', 2.2); });
    for (const w of W) { const k = w.k, blind = kit.brave && k === 3; say(w.hum, dt, () => hum(w.flash - w.hum, 0.6 + 0.12 * k)); say(w.flash, dt, () => { zap(); A.joy(0.35); if (!blind && !k) A.joy(0.7); }); say(w.boom, dt, () => boom([0.35, 0.55, 0.8, 1][k])); }
    say(8.1, dt, () => A.says(1, 'One ... two ... three ...', 2.2)); say(15.1, dt, () => A.says(1, 'One ... two ...', 1.5)); say(23.2, dt, () => A.says(1, 'One ...', 0.7)); say(32.1, dt, () => A.says(1, 'It found us!', 1.6));
    say(12.7, dt, () => A.says(0, A.duo ? 'Tell each other: where is the hole?' : 'Remember where the hole is!', 2.6)); say(21.3, dt, () => { if (kit.brave) A.says(0, 'Look! Two holes at once!', 2); }); say(38.4, dt, () => { if (A.friend) T.talk(A.friend.name, 'I meant the OTHER left.', 2.4); else A.says(2, 'Is it morning?', 2); }); say(LAST - 0.6, dt, () => hum(1.6, 1)); say(LAST + 0.6, dt, () => { zap(); A.snd.whoosh(null, 1.4); }); say(40.2, dt, () => { sound.play('squeak', { n: 3 }); A.joy(1); });
    if (X.rip > 0) { X.ripZ -= 95 * dt; X.rip = Math.max(0, X.rip - dt * 1.3); } X.kick = Math.max(0, X.kick - dt * 1.4);
    if (goat && !goat.done && Math.abs(t - W[1].at) < 4) { goat.tink = (goat.tink || 0) - dt; if (goat.tink < 0) { goat.tink = 0.95; tmp[0] = goat.x; tmp[1] = goat.y; tmp[2] = goat.z; A.tone(1318, 1310, 0.4, 0.05, { at: tmp }); A.tone(1046, 1040, 0.4, 0.04, { at: tmp, wait: 0.14 }); } }
    if (goat2) goat2.shown = t > LAST - 1; const p = W[3]; if (X.wake > 0) X.wake += dt; else if (t > p.at - 6 && t < p.at && frac(t / 3.7) < dt / 3.7) { local(p.wrong, 0, p.z + 6, tmp); sound.play('snore', { at: tmp, n: 1, loud: 0.8 }); if (shows(p)) fx.burst('huff', tmp, { size: 1.1 }); }
  }

  /* what shines: how bright the lightning is, and for this iPad */
  function shine(dt, t) {
    let k = 0, w = next() || W[3]; X.w = w; for (const q of W) { if (q === W[0]) k = Math.max(k, swell(t, q.flash, 1.0), 0.42 * sst(q.flash + 0.1, q.flash + 0.6, t) * (1 - sst(q.at + 0.2, q.at + 1, t))); else k = Math.max(k, swell(t, q.flash, kit.brave ? (q.k === 2 ? 1.5 : 0.75) : 1.05)); k = Math.max(k, 0.13 * sst(q.hum, q.flash, t) * (1 - sst(q.flash, q.flash + 0.4, t)) * (0.8 + 0.2 * Math.sin(t * 9))); }
    X.last = sst(LAST - 0.9, LAST + 1.3, t); X.lit = Math.max(k, X.last * 1.5); const on = A.friend || !A.duo; X.full = Math.max(sst(40.3, 41.25, t), 0); if (on && 0) X.full = 0;
    const br = S.breath > 0.3 || (S.tribe === 'sea' && SPK.me.flash > 0.3); X.breath = ease(X.breath, br && !A.busy ? 1 : 0, br ? 7 : 1.6, dt); X.fluff = Math.max(0, X.fluff - dt * 1.7);
  }

  /* ---------- up into the cloud ---------- */
  function rise(dt, t) {
    const F = X.from, k = t * t / 13; X.pal += dt; const s = 9 * t; A.place({ x: F[0] - Math.sin(F[3]) * s + own() * 3 * sst(0, 2, t), y: F[1] + 78 * k, z: F[2] - Math.cos(F[3]) * s, yaw: F[3], pitch: 1.05 * sst(0.1, 1.2, t), roll: 0.35 * Math.sin(t * 5) * sst(0, 0.5, t), turn: 0.4 * Math.sin(t * 5), speed: 15, glide: 1 });
    say(0.15, dt, () => { sound.play('gust', { loud: 1 }); A.snd.whoosh(null, 1.3); A.shake(0.7); T.talk(A.friend ? A.friend.name : 'Pip', 'Hooold on!', 1.6); tmp[0] = S.x; tmp[1] = S.y - 3; tmp[2] = S.z; fx.burst('wind', tmp, { size: 3, dir: [0, 1, 0] }); for (const o of T.kids) if (o.at === 'back') o.start = 0.75; }); say(1.2, dt, () => { sound.play('squeak', { n: 3 }); A.joy(1); }); say(2.0, dt, () => { A.says(0, 'Wheee! Again!', 1.4); sound.play('squeak', { n: 2 }); A.snd.whoosh(null, 1.6); });
    const c = Math.cos(F[3]), q = Math.sin(F[3]); PO.shown = true; PO.mood = 'surprised'; PO.x = S.x + c * 8 - q * 7; PO.y = S.y + 4 + Math.sin(t * 3); PO.z = S.z - q * 8 - c * 7; PO.yaw = F[3]; PO.pitch = 0.9 * sst(0.2, 1.3, t); PO.roll = 0.5 * Math.sin(t * 4 + 1); PO.turn = 0; PO.look = 0; A.pal(dt, PO); T.cover(sst(2.8, 3.5, t), 3);
  }
  function enter() { X.stage = 1; X.x = own() * 3.6; X.y = 0; X.vx = X.vy = X.pz = X.pv = 0; SPK.sky.set('storm', 0); SPK.sky.auto = false; SPK.sky.rain = SPK.sky.wind = 0; fly.cam.snap = true; X.palX = 6; X.palY = 2; X.palF = 14; }

  /* ---------- on top: silence ---------- */
  const UP = PI - 0.12, D0 = [Math.sin(PI - UP) * 1, 0, 1];   // (towards the moon)
  function above() { X.stage = 2; SPK.sky.set('night', 0); SPK.sky.auto = false; SPK.sky.rain = SPK.sky.wind = 0; fly.cam.snap = true; X.t2 = 0; if (SPK.music.duck) SPK.music.duck(6.5, 0.05); A.hurt = 9; X.sx = X.x; if (goat2) goat2.shown = false; if (goat) goat.shown = false; }
  const jump = t => { const q = clamp((t - BURST) / 2.0, 0, 1); return q < 1 ? -20 + 34 * (1 - (1 - q) ** 2.4) : 14; };
  function top(dt, t) {
    const o = own(), q = t - BURST, s = q < 0 ? -2 : 7.2 * q + 5 * sst(0, 2, q), y = jump(t), up = 1 - sst(0.5, 2.1, q), side = o * 5; X.k = ease(X.k, 1, 1, dt);
    A.place({ x: B[0] - Math.sin(UP) * s + Math.cos(UP) * side, y: B[1] + y + 0.4 * Math.sin(t * 0.9), z: B[2] - Math.cos(UP) * s - Math.sin(UP) * side, yaw: UP, pitch: 1.15 * up, roll: 0.10 * Math.sin(t * 0.7), turn: 0, speed: 8, glide: sst(1.2, 2.2, q) });
    say(BURST, dt, () => { local(-Math.sin(UP) * 1, 1, 1, tmp); fx.burst('snow', tmp, { size: 3.4 }); A.rush(500, 180, 1.0, 0.22, { q: 0.6 }); }); say(BURST + 0.35, dt, () => { local(0, 6, 2, tmp); fx.burst('snow', tmp, { size: 2.2 }); }); say(BURST + 2.0, dt, () => A.tone(1568, 1560, 2.4, 0.05, { attack: 0.4 })); say(BURST + 2.6, dt, () => A.says(0, 'Ohhh ...', 2.2)); if (q > 2.5) for (const k of T.kids) if (k.at === 'back') k.joy = 0;
    PO.shown = q > 0.5; PO.mood = 'happy'; const s2 = s - 9; PO.x = B[0] - Math.sin(UP) * s2 - Math.cos(UP) * 10; PO.y = B[1] + jump(t - 0.6) + 1.5 + 0.4 * Math.sin(t * 0.8 + 2); PO.z = B[2] - Math.cos(UP) * s2 + Math.sin(UP) * 10; PO.yaw = UP; PO.pitch = 1.1 * (1 - sst(1.1, 2.7, q)); PO.roll = 0; PO.turn = 0; PO.glide = sst(2, 3, q); PO.look = 0; A.pal(dt, PO); X.full = 1 - sst(OUT + 0.05, OUT + 1.3, t);
  }

  const bz = Zt; A.sparkCloud = () => [B[0] + 11.6, B[1] - 8.2, B[2] - 157 - 9.5];   // (behind the tower on the right, low down, before the second wall)
  A.add('cloud', { secs: SECS, from: 1, casts: false, floor: () => S.y - 11,
    start() {
      Object.assign(X, { x: 0, y: 0, vx: 0, vy: 0, pz: 0, pv: 0, fluff: 0, full: 0, ripZ: 99, rip: 0, breath: 0, stage: 0, pal: 0, palX: 6, palY: 2, palF: 14, palS: 1, wake: 0, kick: 0, lit: 0, last: 0, stuck: 0, wigged: false, baa: 0, k: 0, w: W[0] }); X.from = [S.x, S.y, S.z, S.yaw]; X.once = {}; W.forEach((w, i) => { w.k = i; w.done = false; w.push = 0; w.shut = 0; w.px = w.x; w.py = w.y; w.cue = A.cue(w.go, w.at, w.to, { lead: 3.7 }); });
      goat = { x: B[0] + GOAT[0], y: B[1] + GOAT[1], z: B[2] + GOAT[2], yaw: PI, size: 1.35, id: 1, r: 8.1, glow: 0.5, shown: false }; goat2 = { x: B[0] + TOP[0], y: B[1] + TOP[1], z: B[2] + TOP[2], yaw: PI, size: 1.9, glow: 0.4, shown: false }; A.goats.push(goat, goat2);
    },
    step(dt, t) {
      if (t < IN) { rise(dt, t); return; } if (X.stage === 0) enter(); if (t < OUT) { T.cover(1 - sst(IN + 0.15, IN + 1.1, t), 3); for (const w of W) w.cue.silent = (w.k === 0 && !A.duo) || (kit.brave && !A.duo && (w.k === 1 || w.k === 2)); goat.shown = !X.w || X.w.k === 1 || (X.w.k === 0 && t > W[0].at - 2); shine(dt, t); hall(dt, t); pal(dt, t); story(dt, t); return; }
      if (X.stage === 1) above(); top(dt, t);
    },
    look(dt, aspect) {
      const t = A.t, tall = aspect < 1 ? 1 : 0;
      if (X.stage === 0) { const F = X.from, c = Math.cos(F[3]), q = Math.sin(F[3]), k = sst(0, 1.6, t); tmp[0] = S.x + q * lerp(15, 12, k) + c * 3; tmp[1] = S.y + lerp(6, -5.5, k); tmp[2] = S.z + c * lerp(15, 12, k) - q * 3; tmp2[0] = S.x - q * lerp(10, 2, k); tmp2[1] = S.y + lerp(2, 9, k); tmp2[2] = S.z - c * lerp(10, 2, k); return A.cam(dt, tmp, tmp2, 62 + 8 * tall, 0.08 * Math.sin(t * 2), 6); }
      if (X.stage === 1) { const back = 15.5 + 5 * tall + 2.5 * X.kick, cl = sst(40, 41.4, t); local(X.x * 0.80, X.y * 0.80 + 4.6 - 9 * cl, S.z - B[2] + back, tmp); local(X.x * 0.72, X.y * 0.72 + 1.6 + 14 * cl, S.z - B[2] - 16, tmp2); return A.cam(dt, tmp, tmp2, 60 + 12 * tall + 5 * X.kick, -X.vx * 0.004, 9); }
      /* wide and low over the white sea, the moon ahead; at the end close to Pip on your neck */
      const q = t - BURST, k = sst(SECS - 1.9, SECS - 0.1, t), a = UP, sx = S.x - B[0], sy = S.y - B[1], sz = S.z - B[2], f = Math.max(0, q) * 5.5, bx = Math.sin(a), bzz = Math.cos(a), h = 11.5, d = 46 + 12 * tall; local(lerp(bx * (d - f) - 13, sx - bx * 4.6 + 3.6, k), lerp(h, sy + 4.0, k), lerp(bzz * (d - f), sz - bzz * 4.6, k), tmp); local(lerp(-3 - bx * 60, sx - bx * 1.2, k), lerp(19, sy + 2.4, k), lerp(-bzz * 60, sz - bzz * 1.2, k), tmp2); return A.cam(dt, tmp, tmp2, lerp(50 + 14 * tall, 44, k), 0, 5);
    },
    ready() {
      const E = SPK.E, t = A.t; if (X.stage === 1) {   // (the light in the hall: a soft blue from everywhere; with the lightning violet white)
        const k = X.lit, d = shows(X.w) ? 1 : 0.6; E.sunCol[0] = 0.30 + 0.95 * k * d; E.sunCol[1] = 0.36 + 0.95 * k * d; E.sunCol[2] = 0.62 + 1.55 * k * d; E.zen[0] = 0.055 + 0.16 * k; E.zen[1] = 0.062 + 0.16 * k; E.zen[2] = 0.150 + 0.30 * k; E.hor[0] = 0.050 + 0.15 * k; E.hor[1] = 0.055 + 0.15 * k; E.hor[2] = 0.135 + 0.28 * k; E.gnd[0] = 0.022 + 0.06 * k; E.gnd[1] = 0.020 + 0.05 * k; E.gnd[2] = 0.055 + 0.12 * k;
        const w = X.w; if (w && !w.done && ((!kit.brave && knows(w) && t > w.flash + 1.4) || w.k === 0) && t > w.flash + 0.3) { const p = 0.9 * sst(w.flash + 1.2, w.flash + 2.2, t), L = X.path; local(X.x, X.y + 2, S.z - B[2] - 6, L[0]); local(lerp(X.x, w.x, 0.6), lerp(X.y, w.y, 0.6) + 1.5, lerp(S.z - B[2], w.z, 0.45), L[1]); local(w.x, w.y + 0.5, w.z + 3, L[2]); local(w.x, w.y + 0.5, w.z - 14, L[3]); if (S.z - B[2] > w.z + 16) fx.trail(L, GOLD, p); }
        if (X.breath > 0.05) { tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z - 12; SPK.light(tmp, 34, TINT[S.tribe], 0.8 * X.breath); }
        const p = W[3]; if (t > p.at - 9 && t < p.at + 1.5 && (shows(p) || t > p.at - 1)) { const b = 1 + 0.09 * Math.sin(SPK.time * 1.7), aw = X.wake > 0.2; local(p.wrong, 0, p.z + 0.5 + 8.0 * 1.0 * b, tmp); (aw ? G.open : G.shut).put(tmp[0], tmp[1] + 0.4, tmp[2], 1.15 * b, 0, 0, 0, null, null, 0); const m = aw ? 0.9 : 0.55 + 0.45 * Math.sin(SPK.time * 1.7); G.mouth.put(tmp[0], tmp[1] - 1.7, tmp[2] - 0.05, 1.1 * m + 0.25, 0, 0, 0, null, null, 0); }
      } else if (X.stage === 2) { E.sunCol[0] *= 1.35; E.sunCol[1] *= 1.3; E.sunCol[2] *= 1.25; }
    },
    draw() {
      if (!built) return; const t = A.t, c = SPK.cam, st = X.stage;
      for (let e = 0; e < 2; e++) {
        const P = e ? P2 : P1; SPK.use(P); SPK.bindNoise(P, 4); const u = n => P.u(n), w = X.w, k = X.lit;
        if (st === 1) {
          const see = shows(w), z = w.done ? S.z - B[2] - 60 : w.z; gl.uniform3f(u('uOrg'), B[0] - c[0], B[1] - c[1], B[2] - c[2]); gl.uniform4f(u('uRip'), X.ripZ, X.rip, 0, 0);
          gl.uniform3f(u('uA0'), 0.0055, 0.0065, 0.026); gl.uniform3f(u('uA1'), 0.030, 0.034, 0.105); gl.uniform3f(u('uA2'), 0.012, 0.012, 0.045); gl.uniform4f(u('uFog'), 0.0085, 0.0100, 0.040, 0.0105); gl.uniform1f(u('uKey'), 0);
          const fxx = see ? (w.k === 2 ? 4 : w.x * 0.5) : -w.x * 0.8; gl.uniform4f(u('uF'), B[0] + fxx - c[0], B[1] + 13 - c[1], B[2] + z - (see ? 40 : 14) - c[2], see ? 62 : 48); gl.uniform3f(u('uFc'), 0.74 * k, 0.62 * k, 1.30 * k); gl.uniform3f(u('uWz'), z, see ? 0.42 : 0.34, see ? 1.35 : 0.2); if (X.last > 0) gl.uniform3f(u('uWz'), 99, 1, 1 + X.last);
          let r = 0, col = GOLD; if (!w.done && see) { if (A.seer) { r = 0.8; col = VIO; } else if (w.k === 0) r = 0.75 * sst(w.flash, w.flash + 1, t); else if (!kit.brave) r = 0.62 * sst(w.flash + 1.5, w.flash + 2.4, t); } else if (!w.done && !kit.brave && w.cue.said) r = 0.6 * sst(w.at - 2.2, w.at - 1.4, t); gl.uniform4f(u('uRim'), w.x, w.y, w.z, HOLE + 0.6); gl.uniform3f(u('uRimC'), col[0] * r * 0.55, col[1] * r * 0.55, col[2] * r * 0.55);
          const b = X.breath, q = TINT[S.tribe], g = 1 - b; gl.uniform4f(u('uLamp'), S.x - c[0], S.y + 2 - c[1], S.z - 3 - 13 * b - c[2], 34 + 34 * b); gl.uniform3f(u('uLampC'), 0.16 * g + q[0] * 0.55 * b, 0.105 * g + q[1] * 0.55 * b, 0.060 * g + q[2] * 0.55 * b);
        } else {
          const hi = st === 2; gl.uniform4f(u('uRip'), 0, 0, 0, 0); gl.uniform4f(u('uRim'), 0, 0, 0, 0); gl.uniform4f(u('uLamp'), 0, 0, 0, 1); gl.uniform3f(u('uLampC'), 0, 0, 0); gl.uniform3f(u('uWz'), 0, 1, 1);
          if (hi) { const q = clamp(1 - Math.abs(t - BURST) / 1.6, 0, 1); gl.uniform3f(u('uOrg'), B[0] - c[0], B[1] - c[1], B[2] - c[2]); gl.uniform3f(u('uA0'), 0.020, 0.028, 0.066); gl.uniform3f(u('uA1'), 0.066, 0.088, 0.165); gl.uniform3f(u('uA2'), 0.03, 0.04, 0.07); gl.uniform4f(u('uFog'), 0.040, 0.072, 0.155, 0.0021); gl.uniform1f(u('uKey'), 0.62); gl.uniform4f(u('uF'), B[0] - c[0], B[1] - 1 - c[1], B[2] - c[2], 16); gl.uniform3f(u('uFc'), 0.5 * q, 0.42 * q, 0.95 * q); }
          else { const F = X.from, k2 = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7)); gl.uniform3f(u('uOrg'), S.x - c[0], F[1] + 88 - 12 * sst(0, 3.5, t) - c[1], S.z - 6 - c[2]); gl.uniform3f(u('uA0'), 0.010, 0.012, 0.030); gl.uniform3f(u('uA1'), 0.012, 0.014, 0.034); gl.uniform3f(u('uA2'), 0.010, 0.012, 0.03); gl.uniform4f(u('uFog'), 0.030, 0.042, 0.066, 0.0045); gl.uniform1f(u('uKey'), 0.10); gl.uniform4f(u('uF'), S.x + 20 - c[0], F[1] + 82 - c[1], S.z - 50 - c[2], 34); gl.uniform3f(u('uFc'), 0.16 * k2, 0.13 * k2, 0.34 * k2); }
        }
        if (!e) { gl.uniform2f(u('uUp'), st ? 1 : -1, 0); const g = st === 1 ? G.hall : G.sea; if (!st) gl.frontFace(gl.CW); if (st === 1) { const cz = c[2] - B[2]; for (let i = 0; i < g.va.length; i++) { const z0 = 42 - i * 23 * 2.35, z1 = z0 - 23 * 2.35; if (z1 > cz + 3 || z0 < cz - 235) continue; gl.bindVertexArray(g.va[i]); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } } else for (const v of g.va) { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } gl.frontFace(gl.CCW); if (st !== 1) break; }
        else {
          const cz = c[2] - B[2], put = (g, z, far) => { const d = cz - z; if (d < -9 || d > (far || 190)) return; const fine = d < 62; gl.bindVertexArray(g.va[fine ? 0 : 1]); gl.drawElementsInstanced(gl.TRIANGLES, (fine ? G.fine : G.plain).n, gl.UNSIGNED_SHORT, 0, g.n); };
          for (const w of W) { gl.uniform4f(P.u('uPush'), w.px, w.py, 11.5 * w.push, w.push); put(w.g, w.z); if (w.plug) put(w.plug, w.z); if (w.shut) put(w.curtain, w.z); } gl.uniform4f(P.u('uPush'), 0, 0, 0, 0); for (const g of G.towers) if (g.z1 < cz && g.z0 > cz - 170) put(g.g, Math.min(cz, g.z0), 170); put(G.goat, GOAT[2]);
        }
      }
      gl.bindVertexArray(null);
    },
    clear() {
      if (!built) return; const c = SPK.cam, t = A.t, w = X.w; let on = false; const lines = () => { if (on) return; on = true; SPK.use(PB); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(G.bolt.v); }, ring = (q, col, k, z) => { lines(); gl.disable(gl.DEPTH_TEST); gl.uniform3f(PB.u('uOrg'), B[0] + q.x - c[0], B[1] + q.y - c[1], B[2] + z - c[2]); gl.uniform3f(PB.u('uSize'), HOLE + 0.5, HOLE + 0.5, 1); gl.uniform4f(PB.u('uCol'), col[0] * k, col[1] * k, col[2] * k, 0); gl.drawElements(gl.TRIANGLES, G.bolt.ring, gl.UNSIGNED_SHORT, G.bolt.from); gl.enable(gl.DEPTH_TEST); };
      if (X.stage === 1) {
        const k = Math.min(1, X.lit); if (k > 0.2 && w) { lines(); const m = sst(0.2, 0.9, k), see = shows(w), z = X.last > 0 ? S.z - B[2] - 70 : w.z; for (let i = 0; i < 2; i++) { const f = i ? -1 : 1; gl.uniform3f(PB.u('uOrg'), B[0] - c[0], B[1] + (i ? 14 : 7) - c[1], B[2] + z + (i ? 20 : see ? -34 : 16) - c[2]); gl.uniform3f(PB.u('uSize'), f * (w.k & 1 ? -1 : 1), i ? 0.7 : 1.1, 1); gl.uniform4f(PB.u('uCol'), 0.30 * m, 0.22 * m, 0.62 * m, 0.75 * m); gl.drawElements(gl.TRIANGLES, G.bolt.n, gl.UNSIGNED_SHORT, 0); } }
        if (A.seer) { for (const q of W) if (!q.done && q.z > c[2] - B[2] - 150) ring(q, VIO, 0.55, q.z + 5); } else if (kit.brave && t > W[2].flash && t < W[2].flash + 3) { const m = swell(t, W[2].flash, 1.5); for (const q of [W[2], W[3]]) if (!q.done && shows(q)) ring(q, q === W[2] ? [0.8, 0.8, 1] : [1.0, 0.75, 0.45], 0.8 * m, q === W[2] ? q.z + 5 : W[2].z - 20); }
      }
      if (on) { gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
      const fl = X.fluff, full = X.stage ? X.full : 0; if (fl > 0.01 || full > 0.003) { SPK.use(PF); SPK.bindNoise(PF, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(G.none || (G.none = gl.createVertexArray())); if (full > 0.003) { gl.uniform4f(PF.u('uCol'), 0.77, 0.75, 0.95, full); gl.uniform1f(PF.u('uFull'), full * full - (1 - full) * 0.62 * full); } else { const k = sst(0, 0.55, fl); gl.uniform4f(PF.u('uCol'), 0.60, 0.61, 0.76, 0.95 * k); gl.uniform1f(PF.u('uFull'), -0.12); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
    },
    news(m) { if (m.t === 'wig' && kit.mate) { A.wig(kit.mate.d, 5); for (const k of T.kids) if (k.on === 'mate' && k.at === 'back') A.wig(k.d, 4.7); } },
    stop() { const on = A.t > SECS - 2 && !SPK.acts.done.fall; if (!on) { SPK.sky.set('storm', 0); } else if (SPK.sky.name !== 'night') SPK.sky.set('night', 0); SPK.sky.auto = false; X.stage = 0; },
  });
  X.path = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
})();
/* ===== (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, A = SPK.a5; A.add('fall', { secs: 3, from: 2, floor: () => A.base[1] - 60, start() { A.cue('left', 2.8, 0); }, step(dt, t) { A.place({ x: A.base[0], y: A.base[1], z: A.base[2] - t * 14, yaw: 0 }); A.pal(dt, { x: A.base[0] + 6, y: A.base[1] + 3, z: A.base[2] - t * 14 - 14, yaw: 0 }); }, look(dt) { const S = SPK.fly.s; return A.cam(dt, [S.x, S.y + 6, S.z + 17], [S.x, S.y + 2, S.z - 10], 56, 0, 8); } });
})();
/* ===== (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, A = SPK.a5; A.add('gorge', { secs: 3, from: 4, floor: () => A.base[1] - 60, start() { A.cue('left', 2.8, 0); }, step(dt, t) { A.place({ x: A.base[0], y: A.base[1], z: A.base[2] - t * 14, yaw: 0 }); A.pal(dt, { x: A.base[0] + 6, y: A.base[1] + 3, z: A.base[2] - t * 14 - 14, yaw: 0 }); }, look(dt) { const S = SPK.fly.s; return A.cam(dt, [S.x, S.y + 6, S.z + 17], [S.x, S.y + 2, S.z - 10], 56, 0, 8); } });
})();
