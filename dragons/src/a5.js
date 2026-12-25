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
/* ===== (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, A = SPK.a5; A.add('cloud', { secs: 3, from: 1, floor: () => A.base[1] - 60, start() { A.cue('left', 2.8, 0); }, step(dt, t) { A.place({ x: A.base[0], y: A.base[1], z: A.base[2] - t * 14, yaw: 0 }); A.pal(dt, { x: A.base[0] + 6, y: A.base[1] + 3, z: A.base[2] - t * 14 - 14, yaw: 0 }); }, look(dt) { const S = SPK.fly.s; return A.cam(dt, [S.x, S.y + 6, S.z + 17], [S.x, S.y + 2, S.z - 10], 56, 0, 8); } });
})();
/* ===== (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, A = SPK.a5; A.add('fall', { secs: 3, from: 2, floor: () => A.base[1] - 60, start() { A.cue('left', 2.8, 0); }, step(dt, t) { A.place({ x: A.base[0], y: A.base[1], z: A.base[2] - t * 14, yaw: 0 }); A.pal(dt, { x: A.base[0] + 6, y: A.base[1] + 3, z: A.base[2] - t * 14 - 14, yaw: 0 }); }, look(dt) { const S = SPK.fly.s; return A.cam(dt, [S.x, S.y + 6, S.z + 17], [S.x, S.y + 2, S.z - 10], 56, 0, 8); } });
})();
/* ===== (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, A = SPK.a5; A.add('gorge', { secs: 3, from: 4, floor: () => A.base[1] - 60, start() { A.cue('left', 2.8, 0); }, step(dt, t) { A.place({ x: A.base[0], y: A.base[1], z: A.base[2] - t * 14, yaw: 0 }); A.pal(dt, { x: A.base[0] + 6, y: A.base[1] + 3, z: A.base[2] - t * 14 - 14, yaw: 0 }); }, look(dt) { const S = SPK.fly.s; return A.cam(dt, [S.x, S.y + 6, S.z + 17], [S.x, S.y + 2, S.z - 10], 56, 0, 8); } });
})();
