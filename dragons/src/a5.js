/* ===== Chapter 5, the new acts: through the thundercloud, the free fall after Pip, the gorge with the rock as big as a house. (The design: docs/CH5-DEEP.md)
   This first part is what the acts share: their clock (the same on both iPads), who sees what and who shouts, the goat with the bell, wigs of cloud and hats of snow, little shapes and sounds.
   Every act runs by its clock: where the way leads at which second is always the same, so two iPads never drift apart and nobody ever waits or has to repeat anything. What a child does well or badly
   changes only what happens to its own dragon ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, GIFTS } = kit, T = SPK.chapters[5].lend, R = T.R, PI = Math.PI, TAU = PI * 2, lerp = T.lerp, tmp = [0, 0, 0], V = SPK.v3;
  const list = {}, A = SPK.a5 = { t: 0, now: null, list, cues: [], base: [0, 410, -190], goats: [], bonks: 0, want: { x: 0, y: 0, power: false, slow: false, flap: false }, hurt: 9, friend: null };
  Object.defineProperties(A, {
    brave: { get: () => kit.brave }, duo: { get: () => !!T.partner() }, lead: { get: () => T.lead() },
    side: { get: () => (!T.partner() || two.host ? 0 : 1) },   // (which of the two children this is: 0 or 1. Alone: 0)
    seer: { get: () => S.tribe === 'night' },   // (a NightWing sees everything)
  });

  /* what is made behind the curtain is made once for the life of the page, however often the chapter is opened. (9end.js, the last lines of this file, puts this round every step) */
  A.first = SPK.chapters[5].prepare.length; const once = f => { let done = false; return () => { if (done) return; f(); done = true; }; }; A.once = () => { const l = SPK.chapters[5].prepare; for (let i = A.first; i < l.length; i++) l[i] = once(l[i]); l.push(once(() => { A.warm = 8; })); };
  /* ================================================= an act ================================================= */
  /* A.add('cloud', { secs, from: 1, base: [x, y, z], floor(x, z), prepare: [...], start(), step(dt, t), look(dt, aspect) -> A.cam(...), ready(dt), draw() (solid; also in the shadow pass), clear() (see-through), stop(), news(m), alone() }) */
  A.add = function (id, a) {
    list[id] = a; a.id = id; if (a.prepare) SPK.chapters[5].prepare.push(...a.prepare);
    SPK.acts.add(5, { id,
      start() { A.now = a; A.t = 0; A.till = 0; A.arrow = ''; A.host = { t: 0, at: -9 }; A.cues.length = 0; A.goats.length = 0; A.bonks = 0; A.hurt = 9; want0(); S.mode = 'fly'; S.whirl = 0; R.hurt = 9; R.duck = R.dip = 0; T.hideArrow(); T.label(''); kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); kit.ui.quiet(false); SPK.rocks.seer = false; SPK.rocks.quake = 0; SPK.sky.auto = false; T.view = a.look ? (dt, as) => a.look(dt, as) : null; stage(a.floor); zoo(true); if (a.from) kit.reach(a.from); friend(); fly.cam.snap = true; A.pawed = false; A.paws(0); a.start(); a.step(0.001, 0); fly.shape(); },
      step(dt) {
        const l = A.lead, h = A.host; if (l) { A.t += dt; if (S.t - h.at < 1.5 && h.t - A.t > 1.5) A.t = h.t; } /* (whoever stood still for a while catches up: the friend does not wait in slow motion) */ else { const age = S.t - h.at, off = age < 2 ? h.t + age + 0.05 - A.t : 0; if (off > 4) A.t += off; else A.t += dt * clamp(1 + off * 1.2, 0.35, 2); }
        A.hurt += dt; R.hurt = A.hurt; S.mode = 'fly'; S.lift = S.brake = S.slow = S.windy = 0; S.hang = false; S.legs = 1; S.aim = null; fly.gift = GIFTS[S.tribe][0]; if (T.hint > 0 && (T.hint -= dt) <= 0) T.hideArrow();
        a.step(dt, A.t); if (A.now !== a) return; if (id === 'gorge' && !A.pawed && A.t > 28.7) { A.pawed = true; const b = T.kids[3]; if (A.t < 29 && b && b.on === 'me') A.paws(1.15); }   /* (just before the wall bursts Bubble plays "guess who") */ shouts(dt); fly.shape(); herd(dt); T.company(dt); if (A.t >= a.secs + (l ? 0 : 2.5)) kit.actDone();
      },
      stop() { if (!A.now) return; if (a.stop) a.stop(); if (A.bonks === 0 && A.t > a.secs - 1) A.clean(['cloud', 'fall', 'gorge'].indexOf(id) + 1); A.now = null; T.view = null; stage(null); zoo(false); A.goats.length = 0; A.cues.length = 0; T.hideArrow(); T.label(''); T.cover(0, 0); kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.pulse('slow', false); kit.ui.arrow(null); want0(); if (A.friend && A.friend.own) kit.leave(A.friend.d); A.friend = null; wigs.length = 0; for (const k of T.kids) if (k.at === 'free') { k.at = 'back'; k.t = 0; } SPK.rocks.more = null; fly.cam.snap = true; },
      share: () => ({ s: Math.round(A.t * 100) / 100 }), heard(w) { if (typeof w.s === 'number' && w.s >= 0 && w.s < 999) { A.host.t = w.s; A.host.at = S.t; } },
      news(m) { if (m.t === 'call') { const c = A.cues[m.i | 0]; if (!c || c.said) return; if (A.t > c.at) c.said = true; else if (A.t < c.at - c.lead - 0.3 || before(c)) c.early = true; else hear(c, 'Your friend'); /* (too soon: it is kept until its turn comes) */ } else if (m.t === 'bonk') { let n = 0; for (const k of T.kids) if (k.on === 'mate' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } } else if (a.news) a.news(m); },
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
  /* is something else, for the same child, still to come before it? Then it waits: two arrows at once would be wrong */
  const before = c => { for (const d of A.cues) if (d !== c && (d.to === c.to || d.to === 2) && !d.silent && d.at < c.at && d.at > A.t - 0.05) return true; return false; };
  let held = false; function shouts(dt) {
    let see = null; const t = A.t, I = fly.input; if (A.till && t > A.till + 0.1) { A.till = 0; A.arrow = ''; }
    for (const c of A.cues) {
      if (c.moved && t > c.at + 0.25 && !c.shaved) { c.shaved = true; if (c.at - c.moved < 0.95 && A.hurt > 2) A.close(); }
      if (t > c.at || t < c.at - c.lead || before(c)) continue;
      if (c.early && !c.said) hear(c, 'Your friend');
      if (A.mine(c) && !c.said && !c.silent) { if (A.duo ? t > c.at - LATE() : t > c.at - (kit.brave ? c.late || 1.9 : 2.7)) hear(c, c.by || (A.friend ? A.friend.name : 'Pip')); }
      if (c.said && kit.brave && A.mine(c) && !c.moved && (c.go === 'left' ? I.x < -0.5 : c.go === 'right' ? I.x > 0.5 : c.go === 'up' ? I.y > 0.5 : I.y < -0.5)) c.moved = t;
      if (A.duo && c.to !== A.side && c.to !== 2 && !c.sent && t < c.at - 0.7 && (!see || c.at < see.at)) see = c;
    }
    if (see) { T.label(see.go); fly.gift = 'none'; kit.ui.pulse('power', true); if (I.power && !held) { see.sent = true; kit.tell({ t: 'call', i: see.i }); if (see.go === 'down') A.snd.down(); else sound.play(see.go, { n: 0 }); T.hint = 0.8; T.show(see.go, 0.8); SPK.scene.voice.say(T.WORD[see.go], 'You'); tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; fx.burst('wind', tmp, { size: 1.4, dir: [0, 0.3, 0] }); } }
    else if (T.plate) { T.label(''); kit.ui.pulse('power', false); } held = I.power; A.busy = !!see;   // (busy: the big button is an arrow just now)
  }

  /* ================================================= bonk =================================================
     A.bonk(where): a tumble, stars, and the little ones fly up and plop down again. Never twice within three seconds */
  A.bonk = function (at, soft) {
    if (A.hurt < 3) return false; A.hurt = R.hurt = 0; A.bonks++; R.hits++; A.spin = Math.random() < 0.5 ? 1 : -1; tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; if (!soft) { fx.burst('star', tmp, { size: 1.5, n: 12 }); sound.play('tumble'); } A.shake(0.8); let n = 0; for (const k of T.kids) if (k.on === 'me' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } if (n) sound.play('squeak', { n: 2 }); T.tell(T.OUCH(), 1900); kit.tell({ t: 'bonk' }); return true;
  };
  /* the brave way: that was close! (the right move came in the very last moment, and nothing was touched) */
  let shaves = 0; A.close = function () { tmp[0] = S.x; tmp[1] = S.y + 2; tmp[2] = S.z; A.snd.zing(tmp); fx.burst('spark', tmp, { size: 1.6, n: 12 }); A.joy(1); if (++shaves % 3 === 1) A.says(0, 'So close! Again!', 1.4); };
  /* all on your back are pleased (or: arms up) */
  A.joy = k => { for (const o of T.kids) if (o.at === 'back') { o.joy = Math.max(o.joy, k || 1); if (Math.random() < 0.6) o.peek = 1.6; } };
  A.kid = i => T.kids[i]; A.name = ['Pip', 'Dumpling', 'Snooze', 'Bubble', 'Spark'];
  A.says = (i, text, secs) => T.talk({ name: A.name[i], tribe: ['sand', 'mud', 'rain', 'sea', 'sky'][i], baby: 1 }, text, secs || 2);
  A.aboard = i => { const k = T.kids[i]; return !!k && k.at !== 'ledge'; };

  /* ================================================= the goat with the red scarf =================================================
     A.goats = [{ x, y, z, yaw, size, id, r (how near rings its bell), shown, side, head, lift, act }]: set by the act, drawn by the page's own animals. Nobody ever explains how it got there. id 0 to 3: on the ledges, in the cloud, in the fall, on the rock */
  const box = () => { const b = SPK.book && SPK.book.box; if (!b) return NONE; if (!b.m5 || typeof b.m5 !== 'object') b.m5 = { g: 0, c: 0 }; b.m5.g &= 15; b.m5.c &= 31; return b.m5; }, NONE = { g: 0, c: 0 }, bits = n => { let k = 0; for (; n; n >>= 1) k += n & 1; return k; };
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
  let actor = null, home = null, dressed = false; A.meadow = function (x, z, yaw, dt) {
    const l = SPK.life.beasts; if (!l) return; if (!actor) { actor = l.find(b => !b.deer && !b.young); if (!actor) return; home = [actor.x, actor.z, actor.yaw]; A.goats.length = 0; A.goats.push({ x, y: 0, z, yaw, size: 1, r: 0, actor: true }); } const b = actor, g = A.goats[0]; if (!g || !g.actor) return; b.top = null; b.act = 'look'; b.t = 5; b.v = b.run = b.step = b.lift = 0; b.x = x; b.z = z; b.y = fly.floor(x, z); b.yaw = yaw; b.pitch = 0; g.y = b.y; g.size = b.size; g.rung = Math.max(0, (g.rung || 0) - dt); g.wait = (g.wait || 0) + dt; if (g.wait > 4 && !g.done) { g.done = true; g.rung = 2; tmp[0] = x; tmp[1] = b.y + 2; tmp[2] = z; A.snd.bell(tmp); sound.play('goat', { at: tmp, n: 0 }); if (A.bells() > 3) { fx.burst('heart', tmp, { size: 1.2, n: 8 }); if (SPK.me && !SPK.me.ribbon) { SPK.me.ribbon = 'red'; dressed = true; } } }   // (whoever has rung all four bells gets a red scarf too)
  };
  A.home = function () { if (actor) { actor.x = home[0]; actor.z = home[1]; actor.yaw = home[2]; actor.act = 'eat'; actor.t = 1; } actor = null; if (dressed) { dressed = false; SPK.me.ribbon = null; } };
  /* two blue paws before your eyes: Bubble sits on your head. (Lies over the picture, under the buttons) */
  let paws = null, pawFor = 0; A.paws = function (secs) { const page = typeof document === 'undefined' ? null : document, play = page && page.getElementById && page.getElementById('play'); pawFor = secs; if (!play) return; if (!paws) { paws = page.createElement('div'); paws.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; paws.innerHTML = ['left:-6%', 'right:-6%'].map((s, i) => '<div style="position:absolute;top:0;' + s + ';width:60%;height:88%;transform:translateY(-102%);transition:transform .28s cubic-bezier(.3,1.5,.6,1)"><svg viewBox="0 0 120 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;transform:scaleX(' + (i ? -1 : 1) + ')"><defs><linearGradient id="m5p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123f7c"/><stop offset=".7" stop-color="#2f84d8"/><stop offset="1" stop-color="#6fc0f2"/></linearGradient></defs><path d="M8 -10 H112 V52 C114 74 104 82 97 74 C95 94 78 98 73 80 C68 100 48 98 47 80 C38 94 20 88 23 68 C10 70 4 52 8 38Z" fill="url(#m5p)" stroke="#174a86" stroke-width="2.5"/><path d="M47 80 C46 70 46 62 48 54 M73 80 C73 70 73 62 72 54 M97 74 C97 66 96 60 94 54 M23 68 C23 60 25 54 28 50" fill="none" stroke="#174a86" stroke-width="2.5" stroke-linecap="round"/><path d="M30 20 C50 30 80 30 98 18" fill="none" stroke="#7fd6f4" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M36 34 C54 42 78 42 92 33" fill="none" stroke="#7fd6f4" stroke-width="3" stroke-linecap="round" opacity=".4"/><g fill="#8fdcf6" opacity=".55"><circle cx="35" cy="52" r="2.4"/><circle cx="60" cy="60" r="2.8"/><circle cx="85" cy="55" r="2.4"/><circle cx="50" cy="50" r="1.7"/><circle cx="74" cy="49" r="1.7"/></g></svg></div>').join(''); play.insertBefore(paws, play.firstChild); } if (secs > 0) { sound.play('squeak', { n: 1 }); for (const c of paws.children) c.style.transform = 'translateY(0)'; } };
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
  function warm(pass) { if (!(A.warm > 0)) return; if (pass !== 'clear' && all.length) { const m = all[0]; SPK.use(pass === 'shadow' ? PS : P); gl.bindVertexArray(m.va[0]); gl.drawElementsInstanced(gl.TRIANGLES, 3, m.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, 1); gl.bindVertexArray(null); } for (const k in list) if (list[k].warm) list[k].warm(pass); }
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
  SPK.chapters[5].prepare.push(() => dragon.prepare('sand', { light: 1, baby: 1, gear: 1 }), () => { A.program(); puffs = A.many(A.shape().ball([0, 0, 0], [1, 1, 1], [0.86, 0.89, 0.96], 14).rough(0.07, 2), 170, { shade: false });
    const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; ring.push([Math.sin(a) * 0.27, 0.05 * Math.sin(a * 3), Math.cos(a) * 0.31, 0.105]); } const red = [0.72, 0.035, 0.025]; scarf = A.many(A.shape().tube(ring, red, 8).tube([[0.20, 0.0, -0.20, 0.09], [0.36, -0.22, -0.16, 0.10], [0.40, -0.55, -0.06, 0.11], [0.39, -0.80, 0.02, 0.10]], red, 6), 12);
    bell = A.many(A.shape().tube([[0, 0.14, 0, 0.02], [0, 0.12, 0, 0.10], [0, -0.04, 0, 0.13], [0, -0.16, 0, 0.20], [0, -0.18, 0, 0.17]], [0.95, 0.62, 0.12], 10).ball([0, -0.21, 0], [0.055, 0.055, 0.055], [0.3, 0.2, 0.05], 6), 12); });

  /* ================================================= sounds of its own ================================================= */
  let noise = null, noiseX = null; const instrument = () => (SPK.sound.on && SPK.sound.share ? SPK.sound.share() : null);
  /* a tone that glides from f0 to f1. o: { type, wait, attack, at: [x, y, z], to: a filter's height }  and a rush of air through a filter that glides */
  const hall = (X, out, vol, at) => { const g = X.createGain(); let k = vol, pan = 0; if (at) { const dx = at[0] - SPK.cam[0], dy = at[1] - SPK.cam[1], dz = at[2] - SPK.cam[2], d = Math.hypot(dx, dy, dz); k *= 1 / (1 + d * 0.022); pan = clamp((dx * Math.cos(SPK.yaw) - dz * Math.sin(SPK.yaw)) / Math.max(d, 8), -0.8, 0.8); } if (X.createStereoPanner && pan) { const p = X.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); g.last = p; } else g.connect(out); return [g, k]; }, tidy = (n, f, g) => { n.onended = () => { try { n.disconnect(); if (f) f.disconnect(); g.disconnect(); if (g.last) g.last.disconnect(); } catch (e) { /* gone already */ } }; };
  const hiss = X => { if (noiseX === X) return; noiseX = X; noise = X.createBuffer(1, X.sampleRate, X.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };   // (made at the beginning of the chapter, in the opening film)
  A.tone = function (f0, f1, secs, vol, o) { const s = instrument(); if (!s) return; o = o || {}; try { const X = s.X, t = X.currentTime + (o.wait || 0), n = X.createOscillator(), [g, k] = hall(X, s.out, vol, o.at); n.type = o.type || 'sine'; n.frequency.setValueAtTime(Math.max(20, f0), t); n.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + (o.attack || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); let F = null; if (o.to) { const f = F = X.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.to; n.connect(f); f.connect(g); } else n.connect(g); tidy(n, F, g); n.start(t); n.stop(t + secs + 0.03); } catch (e) { /* silent, then */ } };
  A.rush = function (f0, f1, secs, vol, o) { const s = instrument(); if (!s) return; o = o || {}; try { const X = s.X, t = X.currentTime + (o.wait || 0); hiss(X); const n = X.createBufferSource(), f = X.createBiquadFilter(), [g, k] = hall(X, s.out, vol, o.at); n.buffer = noise; n.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(Math.max(30, f0), t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + (o.attack || 0.02)); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); n.connect(f); f.connect(g); tidy(n, f, g); n.start(t); n.stop(t + secs + 0.03); } catch (e) { /* silent, then */ } };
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
    step(dt) { if (!live()) { if (A.wasOn) { A.wasOn = false; A.home(); pawFor = 0; if (paws) { paws.remove(); paws = null; } A.goats.length = 0; wigs.length = 0; zoo(false); T.view = null; stage(null); } return; } if (!A.wasOn) { A.wasOn = true; const s = instrument(); if (s) try { hiss(s.X); } catch (e) { /* later */ } } stepPaws(dt); },
    ready(dt) { if (!live()) { for (const m of all) m.shown = 0; if (A.warm > 0) A.warm--; return; } for (const m of all) m.n = 0; const a = A.now; putWigs(dt); putGoats(); if (a && a.ready) a.ready(dt); else if (A.ready) A.ready(dt); for (const m of all) { m.shown = m.n; if (!m.n) continue; m.k = (m.k + 1) % 3; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib[m.k]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d, 0, m.n * PER); } gl.bindBuffer(gl.ARRAY_BUFFER, null); },
    draw() { if (!live()) { warm('main'); return; } drawMany(); const a = A.now; if (a && a.draw) a.draw(); }, cast() { if (!live()) { warm('shadow'); return; } drawMany(); const a = A.now; if (a && a.draw && a.casts !== false) a.draw(); }, clear() { if (!live()) { warm('clear'); return; } const a = A.now; if (a && a.clear) a.clear(); },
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
  ], HOLE = 6.8, END = -604, LAST = 38.9, OUT = 41.5, BURST = 42.7, SECS = 49; for (const w of W) w.z = Zt(w.at);
  const VIO = [0.62, 0.30, 1.0], GOLD = [1.0, 0.58, 0.14], TINT = { sky: [1.0, 0.42, 0.10], night: [1.0, 0.36, 0.16], sand: [1.0, 0.50, 0.14], mud: [1.0, 0.40, 0.10], rain: [0.45, 1.0, 0.20], ice: [0.45, 0.80, 1.0], sea: [0.10, 0.95, 0.80] };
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
    const d = new ArrayBuffer(n * 16), f = new Float32Array(d), c = new Int8Array(d); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i, l = j * cols + (i > 0 ? i - 1 : cols - 2), r = j * cols + (i < cols - 1 ? i + 1 : 1), u = Math.max(0, j - 1) * cols + i, w = Math.min(rows - 1, j + 1) * cols + i, ax = p[r * 3] - p[l * 3], ay = p[r * 3 + 1] - p[l * 3 + 1], az = p[r * 3 + 2] - p[l * 3 + 2], bx = p[w * 3] - p[u * 3], by = p[w * 3 + 1] - p[u * 3 + 1], bz = p[w * 3 + 2] - p[u * 3 + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const q = Math.hypot(x, y, z) || 1; f[k * 4] = p[k * 3]; f[k * 4 + 1] = p[k * 3 + 1]; f[k * 4 + 2] = p[k * 3 + 2]; c[k * 16 + 12] = x / q * 126; c[k * 16 + 13] = y / q * 126; c[k * 16 + 14] = z / q * 126; c[k * 16 + 15] = clamp(ao[k], 0, 1) * 126; }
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
  const one = (x, y, z, r, k, breathe) => [x, y, z, r, h3(x, y, z) * TAU, h3(z, x, y), 0.9 + 0.2 * h3(y, z, x), breathe || 0];
  /* a wall across the way, with its holes: a layer of puffs, a second one behind it that closes the gaps, and a ring of small ones round each hole */
  function wall(w, seed) {
    const L = [], holes = [[w.x, w.y]]; if (w.wrong) holes.push([w.wrong, w.y]);
    const free = (x, y, r) => holes.every(h => Math.hypot(x - h[0], y - h[1]) > HOLE + r * 0.92);
    for (let l = 0; l < 2; l++) { const st = l ? 9.4 : 7.6; for (let j = -4; j <= 4; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1) * 0.5) * st + (h3(i, j, seed + l) - 0.5) * 2.4, y = 2 + j * st * 0.87 + (h3(j, i, seed + l) - 0.5) * 2.4, r = (l ? 7.2 : 5.6) + 1.8 * h3(i, j, seed + 5 + l); if ((x / 41) ** 2 + ((y - 2) / 28) ** 2 > 1 || !free(x, y, r)) continue; L.push(one(x, y, w.z + (l ? -6 : 0) + 3 * h3(x, y, 1) + (l ? 0 : 3.2 * h3(i, 7, j)), r)); } }
    for (const h of holes) for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.3 * h3(i, seed, 2), r = 3.0 + 1.1 * h3(i, seed, 4), d = HOLE + r * 0.95; L.push(one(h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d, w.z + 1.5 + 1.5 * h3(i, 5, seed), r)); }
    for (const h of holes) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + 0.1; L.push(one(h[0] + Math.cos(a) * (HOLE + 6.6), h[1] + Math.sin(a) * (HOLE + 6.6), w.z - 4 - 2 * h3(i, 8, seed), 5.6)); } return L;
  }
  const veilOf = (x, y, z) => { const L = [one(x, y, z + 1.5, 5.6)]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4; L.push(one(x + Math.cos(a) * 5.2, y + Math.sin(a) * 5.2, z + 2.5 * h3(i, x, 3), 4.3 + 0.9 * h3(x, i, 6))); } return L; };
  const tower = (x, d, tall) => { const L = [], s = x < 0 ? -1 : 1; for (let y = -21, r = 8.6, i = 0; y < tall; i++) { L.push(one(x + s * 1.5 * (h3(i, d, 1) - 0.3), y, -d + 2.5 * (h3(i, d, 2) - 0.5), r)); if (i < 3) L.push(one(x + s * 6, y + 2, -d + 5 * (h3(d, i, 4) - 0.5), r * 0.9)); y += r * 1.02; r *= 0.84; } return L; };
  /* lightning, drawn once and for all: a band with a bright middle; it runs to and fro, and thinner ones branch off */
  function bolt() {
    const p = [], ix = []; let k = 0; const band = (pts, w) => { pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, e = w * (1 - 0.55 * i / (pts.length - 1)); for (const s of [-1, 1]) p.push(q[0] - dy / l * e * s, q[1] + dx / l * e * s, q[2], s, 1 - 0.6 * i / (pts.length - 1)); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); k += 2; }); };
    const run = (x, y, z, a, n, st, w, deep) => { const pts = [[x, y, z]]; for (let i = 0; i < n; i++) { a += (h3(i, x, w) - 0.5) * 1.5; x += Math.cos(a) * st; y += Math.sin(a) * st * 0.8; z += (h3(x, i, y) - 0.5) * 2; pts.push([x, y, z]); if (deep && i > 0 && i % 2 === 0) run(x, y, z, a + (h3(y, i, 3) < 0.5 ? -0.9 : 0.9), 4 + (i & 3), st * 0.75, w * 0.6, deep - 1); a *= 0.86; } band(pts, w); };
    run(-34, 3, 0, 0.2, 15, 4.6, 2.3, 2); const boltN = ix.length; const ring = []; for (let i = 0; i <= 40; i++) ring.push([Math.cos(i / 40 * TAU), Math.sin(i / 40 * TAU), 0]); const k0 = k; ring.forEach((q, i) => { for (const s of [-1, 1]) p.push(q[0] * (1 + 0.16 * s), q[1] * (1 + 0.16 * s), 0, s, 1); if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); k += 2; });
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
    if (uRim.w > 0.0) { float r = length(vL.xy - uRim.xy) - uRim.w, zz = (vL.z - uRim.z) * 0.12; c += uRimC * (exp(-r * r * 0.11 - zz * zz) * (0.30 + 0.9 * ao)); }
    float f = 1.0 - exp(-far * uFog.w); c = mix(c, uFog.rgb + uFc * (0.055 * power), f * f); outColor = vec4(finish(c), 1.0);
  }`;
  const VSN = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; ${COMMON} uniform vec2 uUp; void main() { vec3 n = aN.xyz, p = aP; float q = (p.z - uRip.x) * 0.10; p += n * (0.45 * sin(uTime * 0.55 + p.z * 0.13 + p.x * 0.21) - uRip.y * exp(-q * q)); p.y *= uUp.x; n.y *= uUp.x; vL = p; vN = n; vAo = aN.w; vRp = p + uOrg; gl_Position = uVP * vec4(vRp, 1.0); }`;
  const VSP = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; ${COMMON} uniform vec4 uPush; uniform float uBig; void main() {
    vec2 d = iA.xy - uPush.xy; float l = max(length(d), 0.05), R = uPush.z + iA.w * 0.95, k = max(0.0, 1.0 - l / (2.2 * R)) * uPush.w; vec3 at = iA.xyz; at.xy += d / l * (R * k); at.x += 0.5 * sin(uTime * 0.4 + iB.y * 19.0); at.y += 0.4 * sin(uTime * 0.5 + iB.y * 31.0);
    float c = cos(iB.x), s = sin(iB.x), z = iA.w * uBig * (1.0 - 0.45 * k) * (1.0 + 0.03 * sin(uTime * 0.7 + iB.y * 40.0) + iB.w * 0.09 * sin(uTime * 1.7)), q = (at.z - uRip.x) * 0.10; z *= 1.0 + 0.10 * uRip.y * exp(-q * q); vec3 p = vec3(c * aP.x + s * aP.z, aP.y * iB.z, c * aP.z - s * aP.x) * z, n = vec3(c * aN.x + s * aN.z, aN.y, c * aN.z - s * aN.x);
    vL = at + p; vN = n; vAo = aN.w; vRp = vL + uOrg; gl_Position = uVP * vec4(vRp, 1.0); }`;

  SPK.chapters[5].prepare.push(() => {
    P1 = SPK.program(VSN, FS); P2 = SPK.program(VSP, FS);
    PB = SPK.program('layout(location=0) in vec3 aP; layout(location=1) in vec2 aS; uniform vec3 uOrg; uniform vec3 uSize; out vec2 vS; void main() { vS = aS; gl_Position = uVP * vec4(vec3(aP.xy * uSize.xy, aP.z) + uOrg, 1.0); }', 'in vec2 vS; uniform vec4 uCol; out vec4 outColor; void main() { float a = max(1.0 - abs(vS.x), 0.0), h = a * a * (0.35 + 0.65 * a); outColor = vec4((uCol.rgb * h + vec3(0.85, 0.80, 1.0) * uCol.w * smoothstep(0.72, 0.95, a)) * vS.y, 0.0); }');
    PF = SPK.program(SPK.FULL, `${SPK.GLSL_NZ} in vec2 vUv; uniform vec4 uCol; uniform float uFull; out vec4 outColor; void main() { float n = nzF(vUv * vec2(4.0, 3.0) + uTime * vec2(0.9, 0.5)), a = clamp(uCol.w * (0.62 + 0.9 * n) + uFull, 0.0, 1.0); outColor = vec4(uCol.rgb * (0.80 + 0.35 * n), a); }`);
  }, () => {   // the hall
    const per = 22, cols = 89, st = 2.35, rows = 277; G.hall = net(rows, cols, (i, j, o) => { const a = i / (cols - 1) * TAU, z = 42 - j * st, u = (i % (cols - 1)) / (cols - 1), b = balls(u * per, z / 9.2, per, 3), s = balls(u * per * 3, z / 3.1, per * 3, 11), q = 1 - (0.05 * Math.sin(z * 0.045) + 0.04 * Math.sin(z * 0.11 + 2)), in_ = 8.0 * b + 1.7 * s, c = Math.cos(a), e = Math.sin(a); o[0] = c * (41 * q - in_); o[1] = 2 + e * (28.5 * q - in_ * (e < 0 ? 0.8 : 1)); o[2] = z; o[3] = 0.10 + 0.80 * b + 0.25 * s; }, 23);
  }, () => {   // the white sea of clouds on top (from below, dark, it is also the cloud that comes down on everybody)
    const cols = 145, rows = 113; G.sea = net(rows, cols, (i, j, o) => { const a = i / (cols - 1) * TAU, r = j === 0 ? 0 : 2.2 * j + 1500 * Math.pow(j / (rows - 1), 5.2), x = Math.cos(a) * r, z = Math.sin(a) * r, k1 = 1 - sst(70, 190, r), k2 = 1 - sst(240, 520, r), b1 = balls(x / 40 + 40, z / 40 + 40, 0, 1), b2 = balls(x / 15 + 90, z / 15 + 90, 0, 2) * k2, b3 = balls(x / 7 + 90, z / 7 + 90, 0, 3) * k1, big = balls(x / 170 + 9, z / 170 + 9, 0, 6) * sst(90, 420, r); o[0] = x; o[2] = z; o[1] = 19 * b1 + 8 * b2 + 2.2 * b3 + 60 * big + r * 0.012 - 21; o[3] = 0.12 + 0.45 * b1 + 0.30 * b2 + 0.16 * b3 + 0.25 * (1 - k2) + 0.3 * big; }, 16);
  }, () => {
    G.fine = puff(3); G.plain = puff(2); W.forEach((w, i) => { w.g = group(wall(w, i * 17 + 3)); w.curtain = group(veilOf(w.x, w.y, w.z + 1).concat(w.wrong ? veilOf(w.wrong, w.y, w.z + 9) : [])); if (w.wrong) w.plug = group([one(w.wrong, w.y - 0.3, w.z + 0.5, 7.2, 0, 1)]); });
    G.end = group(wall({ x: 0, y: 99, z: END }, 77)); G.towers = []; for (let i = 0; i < TOWERS.length; i += 4) { const L = []; for (const t of TOWERS.slice(i, i + 4)) L.push(...tower(t[0], t[1], -6 + 19 * h2(t[1], 5)));
      for (let q = 0; q < 34; q++) { const a = q * 2.39996 + i, zz = TOWERS[i][1] - 25 + 145 * q / 34, r = 6.5 + 4.5 * h2(q, i + 2); if (W.some(w => Math.abs(w.z + zz) < 9)) continue; L.push(one(Math.cos(a) * 36, 2 + Math.sin(a) * 25.5, -zz, r)); }   // (and fat cushions all round, where the hall itself is smooth)
      G.towers.push({ g: group(L), z0: -TOWERS[i][1], z1: -TOWERS[Math.min(TOWERS.length - 1, i + 3)][1] }); }
    G.goat = group(tower(TOP[0], -TOP[2] + 1, -2).concat([one(TOP[0], TOP[1] - 4.6, TOP[2], 4.9)])); G.high = G.goat; G.goat = group([one(GOAT[0], GOAT[1] - 3.1, GOAT[2], 3.3), one(GOAT[0] - 3.4, GOAT[1] - 5.2, GOAT[2] - 0.6, 3.2), one(GOAT[0] + 2.8, GOAT[1] - 6.0, GOAT[2] + 0.5, 3.0)]); G.bolt = bolt();
    const dark = [0.012, 0.012, 0.045], arc = (x, y, r, a, b, z) => { const L = []; for (let i = 0; i <= 8; i++) { const e = lerp(a, b, i / 8); L.push([x + Math.cos(e) * r, y + Math.sin(e) * r, z - 0.06 * (Math.cos(e) * r + x) ** 2, 0.16]); } return L; };
    G.shut = A.many(A.shape().tube(arc(-2.3, 1.0, 1.05, PI * 1.1, PI * 1.9, 0.2), dark, 6).tube(arc(2.3, 1.0, 1.05, PI * 1.1, PI * 1.9, 0.2), dark, 6).ball([-3.2, -0.8, -0.35], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10).ball([3.2, -0.8, -0.35], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10), 1, { shade: false });
    G.open = A.many(A.shape().ball([-2.3, 0.9, 0], [0.75, 1.0, 0.35], dark, 12).ball([2.3, 0.9, 0], [0.75, 1.0, 0.35], dark, 12).ball([-2.05, 1.3, 0.3], [0.24, 0.3, 0.12], [1, 1, 1, 0.6], 8).ball([2.55, 1.3, 0.3], [0.24, 0.3, 0.12], [1, 1, 1, 0.6], 8).ball([-3.3, -0.8, -0.35], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10).ball([3.3, -0.8, -0.35], [0.9, 0.55, 0.3], [0.55, 0.20, 0.42, 0.15], 10), 1, { shade: false });
    G.mouth = A.many(A.shape().ball([0, 0, 0], [0.7, 0.7, 0.3], dark, 12), 1, { shade: false }); built = true;
  });

  /* ================================================= what everybody sees and does ================================================= */
  const GOAT = [4.6, -1.2, W[1].z + 7.5], TOP = [-15, 4.5, Zt(40.4) - 25];   // (the goat beside the second hole, and once more, on a tower, in the last light)
  const X = { x: 0, y: 0, vx: 0, vy: 0, px: 0, pz: 0, pv: 0, from: [0, 0, 0, 0], fluff: 0, fade: 0, full: 0, ripZ: 99, rip: 0, breath: 0, stage: 0, said: 0, pal: 0, palX: 6, palY: 3, palF: 8, wake: 0, kick: 0, glow: 0 }; let goat = null, goat2 = null;
  const local = (x, y, z, o) => { o[0] = B[0] + x; o[1] = B[1] + y; o[2] = B[2] + z; return o; }, own = () => (A.duo ? (A.side ? 1 : -1) : 0);
  /* does this iPad show the hole of wall k? (With two: the first one on both, the others only on the one that is not meant. The brave way, the last wall: it was shown together with the third one) */
  const shows = w => w.k === 0 || A.sees(w.cue), knows = w => (A.t > (kit.brave && w.k === 3 ? W[2].flash : w.flash) + 0.3 && shows(w)) || w.cue.said;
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
    if (w && z < w.z + 1.5) through(w); for (const q of W) { q.push = ease(q.push, q.done ? 1 : 0, 9, dt); q.shut = shows(q) && !(kit.brave && q.k === 3 && !A.seer) ? 0 : 1 - sst(q.at - (shows(q) ? 2.6 : 0.8), q.at - (shows(q) ? 1.7 : 0.1), t); }
    if (X.baa && t > X.baa) { X.baa = 0; if (!w || w.at - t > 4.5) A.says(Math.random() < 0.5 ? 1 : 0, Math.random() < 0.5 ? 'Baaa!' : 'We are sheep now!', 1.8); }
  }

  /* the friend: shows the first hole, stays beside you when you have to remember, and is wrong once */
  const PO = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flapping: 1.1, shown: true, mood: '', jaw: 0, turn: 0, glide: 0, look: 0 };
  function pal(dt, t) {
    const f = A.friend; if (!f) return; const w1 = W[0], w4 = W[3], z = S.z - B[2]; let tx = X.x + X.palS * 9.5, ty = X.y - 2.8, tf = 3; PO.shown = true; PO.mood = ''; PO.look = 0;
    if (t < w1.at + 0.6) { tf = 16; tx = lerp(5, w1.x, sst(w1.at - 3.6, w1.at - 1.9, t)); ty = 1.8; if (t > w1.at - 1) { ty = 0; } } else if (t > w4.at - 3.4 && t < w4.at + 3.2) { tf = t < w4.at + 0.6 ? 17 : 13; tx = t < w4.at ? lerp(4, w4.wrong, sst(w4.at - 2.6, w4.at - 1.3, t)) : 8.5; ty = t < w4.at + 0.4 ? 0.5 : 3; }
    if (Math.abs(X.x) > 6 && tf < 4 && Math.abs(tx) > 17.5) X.palS = X.x > 0 ? -1 : 1; X.palX = ease(X.palX, tx, 3.6, dt); X.palY = ease(X.palY, ty, 3.6, dt); X.palF = ease(X.palF, tf, 1.7, dt);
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
    X.last = sst(LAST - 0.9, LAST + 1.3, t); X.lit = Math.max(k, X.last * 1.15); X.full = sst(40.3, 41.25, t);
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
  const UP = PI + 0.12;   // (towards the moon)
  function above() { X.stage = 2; SPK.sky.set('night', 0); SPK.sky.auto = false; SPK.sky.rain = SPK.sky.wind = 0; fly.cam.snap = true; X.t2 = 0; if (SPK.music.duck) SPK.music.duck(6.5, 0.05); A.hurt = 9; X.sx = X.x; if (goat2) goat2.shown = false; if (goat) goat.shown = false; }
  const jump = t => { const q = clamp((t - BURST) / 2.0, 0, 1); return q < 1 ? -24 + 38 * (1 - (1 - q) ** 2.4) + 9 * Math.sin(PI * q) : 14; };
  function top(dt, t) {
    const o = own(), q = t - BURST, s = q < 0 ? -2 : 7.2 * q + 5 * sst(0, 2, q), y = jump(t), up = 1 - sst(0.5, 2.1, q), side = o * 5; X.k = ease(X.k, 1, 1, dt);
    A.place({ x: B[0] - Math.sin(UP) * s + Math.cos(UP) * side, y: B[1] + y + 0.4 * Math.sin(t * 0.9), z: B[2] - Math.cos(UP) * s - Math.sin(UP) * side, yaw: UP, pitch: 1.15 * up, roll: 0.10 * Math.sin(t * 0.7), turn: 0, speed: 8, glide: sst(1.2, 2.2, q) });
    say(BURST, dt, () => { local(-Math.sin(UP) * 1, 1, 1, tmp); fx.burst('snow', tmp, { size: 3.4 }); A.rush(500, 180, 1.0, 0.22, { q: 0.6 }); }); say(BURST + 0.35, dt, () => { local(0, 6, 2, tmp); fx.burst('snow', tmp, { size: 2.2 }); }); say(BURST + 2.0, dt, () => A.tone(1568, 1560, 2.4, 0.05, { attack: 0.4 })); say(BURST + 2.6, dt, () => A.says(0, 'Ohhh ...', 2.2)); if (q > 2.5) for (const k of T.kids) if (k.at === 'back') k.joy = 0;
    PO.shown = q > 0.5; PO.mood = 'happy'; const s2 = s - 9; PO.x = B[0] - Math.sin(UP) * s2 + Math.cos(UP) * 9; PO.y = B[1] + jump(t - 0.6) + 1.5 + 0.4 * Math.sin(t * 0.8 + 2); PO.z = B[2] - Math.cos(UP) * s2 - Math.sin(UP) * 9; PO.yaw = UP; PO.pitch = 1.1 * (1 - sst(1.1, 2.7, q)); PO.roll = 0; PO.turn = 0; PO.glide = sst(2, 3, q); PO.look = 0; A.pal(dt, PO); X.full = 1 - sst(OUT + 0.05, OUT + 1.3, t);
  }

  A.sparkCloud = () => [B[0] + 11.6, B[1] - 8.2, B[2] - 157 - 9.5];   // (behind the tower on the right, low down, before the second wall)
  A.add('cloud', { secs: SECS, from: 1, casts: false, floor: () => S.y - 11,
    start() {
      Object.assign(X, { x: 0, y: 0, vx: 0, vy: 0, pz: 0, pv: 0, fluff: 0, full: 0, ripZ: 99, rip: 0, breath: 0, stage: 0, pal: 0, palX: 6, palY: 2, palF: 14, palS: -1, wake: 0, kick: 0, lit: 0, last: 0, stuck: 0, wigged: false, baa: 0, k: 0, w: W[0] }); X.from = [S.x, S.y, S.z, S.yaw]; X.once = {}; W.forEach((w, i) => { w.k = i; w.done = false; w.push = 0; w.shut = 0; w.px = w.x; w.py = w.y; w.cue = A.cue(w.go, w.at, w.to, { lead: 3.7 }); });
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
      const q = t - BURST, k = sst(SECS - 1.9, SECS - 0.1, t), a = UP, sx = S.x - B[0], sy = S.y - B[1], sz = S.z - B[2], f = Math.max(0, q) * 5.5, bx = Math.sin(a), bzz = Math.cos(a), h = 12.5, d = 37 + 12 * tall; local(lerp(bx * (d - f) - 4, sx - bx * 7.6 + 4.4, k), lerp(h, sy + 4.6, k), lerp(bzz * (d - f), sz - bzz * 7.6, k), tmp); local(lerp(-13 - bx * 60, sx - bx * 2.7, k), lerp(19, sy + 3.3, k), lerp(-bzz * 60, sz - bzz * 2.7, k), tmp2); return A.cam(dt, tmp, tmp2, lerp(50 + 14 * tall, 44, k), 0, 5);
    },
    ready() {
      const E = SPK.E, t = A.t; if (X.stage === 1) {   // (the light in the hall: a soft blue from everywhere; with the lightning violet white)
        const k = X.lit, d = shows(X.w) ? 1 : 0.6; E.sunCol[0] = 0.30 + 0.95 * k * d; E.sunCol[1] = 0.36 + 0.95 * k * d; E.sunCol[2] = 0.62 + 1.55 * k * d; E.zen[0] = 0.055 + 0.16 * k; E.zen[1] = 0.062 + 0.16 * k; E.zen[2] = 0.150 + 0.30 * k; E.hor[0] = 0.050 + 0.15 * k; E.hor[1] = 0.055 + 0.15 * k; E.hor[2] = 0.135 + 0.28 * k; E.gnd[0] = 0.022 + 0.06 * k; E.gnd[1] = 0.020 + 0.05 * k; E.gnd[2] = 0.055 + 0.12 * k;
        const w = X.w; if (w && !w.done && ((!kit.brave && knows(w) && t > w.flash + 1.4) || w.k === 0) && t > w.flash + 0.3) { const p = 0.9 * sst(w.flash + 1.2, w.flash + 2.2, t), L = X.path; local(X.x, X.y + 2, S.z - B[2] - 6, L[0]); local(lerp(X.x, w.x, 0.6), lerp(X.y, w.y, 0.6) + 1.5, lerp(S.z - B[2], w.z, 0.45), L[1]); local(w.x, w.y + 0.5, w.z + 3, L[2]); local(w.x, w.y + 0.5, w.z - 14, L[3]); if (S.z - B[2] > w.z + 16) fx.trail(L, GOLD, p); }
        if (X.breath > 0.05) { tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z - 12; SPK.light(tmp, 34, TINT[S.tribe], 0.8 * X.breath); }
        const p = W[3]; if (t > p.at - 9 && t < p.at + 1.5 && p.push < 0.2 && p.shut < 0.5) { const b = 1 + 0.09 * Math.sin(SPK.time * 1.7), aw = X.wake > 0.2; local(p.wrong, 0, p.z + 1, tmp);  tmp[2] += 7.0 * b; (aw ? G.open : G.shut).put(tmp[0], tmp[1] + 0.4, tmp[2], 1.15 * b, 0, 0, 0, null, null, 0); const m = aw ? 0.9 : 0.55 + 0.45 * Math.sin(SPK.time * 1.7); G.mouth.put(tmp[0], tmp[1] - 1.7, tmp[2] - 0.05, 1.1 * m + 0.25, 0, 0, 0, null, null, 0); }
      } else if (X.stage === 2) { E.sunCol[0] *= 1.35; E.sunCol[1] *= 1.3; E.sunCol[2] *= 1.25; tmp[0] = lerp(S.x, SPK.cam[0], 0.25); tmp[1] = S.y + 5; tmp[2] = lerp(S.z, SPK.cam[2], 0.25); SPK.light(tmp, 30, [0.55, 0.62, 0.95], 0.9); }
    },
    draw() {
      if (!built) return; const t = A.t, c = SPK.cam, st = X.stage;
      for (let e = 0; e < 2; e++) {
        const P = e ? P2 : P1; SPK.use(P); SPK.bindNoise(P, 4); const u = n => P.u(n), w = X.w, k = X.lit;
        if (st === 1) {
          const see = shows(w) && !(kit.brave && w.k === 3 && !A.seer), z = w.done ? S.z - B[2] - 60 : w.z; gl.uniform3f(u('uOrg'), B[0] - c[0], B[1] - c[1], B[2] - c[2]); gl.uniform4f(u('uRip'), X.ripZ, X.rip, 0, 0);
          gl.uniform3f(u('uA0'), 0.0026, 0.0032, 0.0135); gl.uniform3f(u('uA1'), 0.0125, 0.0150, 0.050); gl.uniform3f(u('uA2'), 0.010, 0.010, 0.040); gl.uniform4f(u('uFog'), 0.0048, 0.0056, 0.0230, 0.0100); gl.uniform1f(u('uKey'), 0);
          const fxx = see ? (w.k === 2 ? 4 : w.x * 0.5) : -w.x * 0.8; gl.uniform4f(u('uF'), B[0] + fxx - c[0], B[1] + 13 - c[1], B[2] + z - (see ? 40 : 14) - c[2], see ? 62 : 48); gl.uniform3f(u('uFc'), 0.74 * k, 0.62 * k, 1.30 * k); gl.uniform3f(u('uWz'), z, see ? 0.17 : 0.20, see ? 1.9 : 0.15); if (X.last > 0) gl.uniform3f(u('uWz'), 99, 1, 1 + X.last);
          let r = 0, col = GOLD; if (!w.done && see) { if (A.seer) { r = 0.8; col = VIO; } else if (w.k === 0) r = 0.75 * sst(w.flash, w.flash + 1, t); else if (!kit.brave) r = 0.62 * sst(w.flash + 1.5, w.flash + 2.4, t); } else if (!w.done && !kit.brave && w.cue.said) r = 0.6 * sst(w.at - 2.2, w.at - 1.4, t); gl.uniform4f(u('uRim'), w.x, w.y, w.z, HOLE + 0.6); r *= 1 - 0.5 * sst(w.at - 1.6, w.at - 0.3, t); gl.uniform3f(u('uRimC'), col[0] * r * 0.34, col[1] * r * 0.34, col[2] * r * 0.34);
          const b = X.breath, q = TINT[S.tribe], g = 1 - b; gl.uniform4f(u('uLamp'), S.x - c[0], S.y + 2 - c[1], S.z - 3 - 13 * b - c[2], 34 + 22 * b); gl.uniform3f(u('uLampC'), 0.16 * g + q[0] * 0.26 * b, 0.105 * g + q[1] * 0.26 * b, 0.060 * g + q[2] * 0.26 * b);
        } else {
          const hi = st === 2; gl.uniform4f(u('uRip'), 0, 0, 0, 0); gl.uniform4f(u('uRim'), 0, 0, 0, 0); gl.uniform4f(u('uLamp'), 0, 0, 0, 1); gl.uniform3f(u('uLampC'), 0, 0, 0); gl.uniform3f(u('uWz'), 0, 1, 1);
          if (hi) { const q = clamp(1 - Math.abs(t - BURST) / 1.6, 0, 1); gl.uniform3f(u('uOrg'), B[0] - c[0], B[1] - c[1], B[2] - c[2]); gl.uniform3f(u('uA0'), 0.020, 0.028, 0.066); gl.uniform3f(u('uA1'), 0.066, 0.088, 0.165); gl.uniform3f(u('uA2'), 0.03, 0.04, 0.07); gl.uniform4f(u('uFog'), 0.040, 0.072, 0.155, 0.0021); gl.uniform1f(u('uKey'), 0.62); gl.uniform4f(u('uF'), B[0] - c[0], B[1] - 1 - c[1], B[2] - c[2], 16); gl.uniform3f(u('uFc'), 0.5 * q, 0.42 * q, 0.95 * q); }
          else { const F = X.from, k2 = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7)); gl.uniform3f(u('uOrg'), S.x - c[0], F[1] + 88 - 12 * sst(0, 3.5, t) - c[1], S.z - 6 - c[2]); gl.uniform3f(u('uA0'), 0.010, 0.012, 0.030); gl.uniform3f(u('uA1'), 0.016, 0.019, 0.046); gl.uniform3f(u('uA2'), 0.026, 0.032, 0.066); gl.uniform4f(u('uFog'), 0.020, 0.028, 0.050, 0.0030); gl.uniform1f(u('uKey'), 0.10); gl.uniform4f(u('uF'), S.x + 20 - c[0], F[1] + 82 - c[1], S.z - 50 - c[2], 34); gl.uniform3f(u('uFc'), 0.34 * k2, 0.28 * k2, 0.70 * k2); }
        }
        if (!e) { gl.uniform2f(u('uUp'), st ? 1 : -1, 0); const g = st === 1 ? G.hall : G.sea; if (!st) gl.frontFace(gl.CW); if (st === 1) { const cz = c[2] - B[2]; for (let i = 0; i < g.va.length; i++) { const z0 = 42 - i * 23 * 2.35, z1 = z0 - 23 * 2.35; if (z1 > cz + 3 || z0 < cz - 320) continue; gl.bindVertexArray(g.va[i]); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } } else for (const v of g.va) { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } gl.frontFace(gl.CCW); if (st !== 1) break; }
        else {
          const cz = c[2] - B[2], put = (g, z, far) => { const d = cz - z; if (d < -9 || d > (far || 320)) return; const fine = d < 62; gl.bindVertexArray(g.va[fine ? 0 : 1]); gl.drawElementsInstanced(gl.TRIANGLES, (fine ? G.fine : G.plain).n, gl.UNSIGNED_SHORT, 0, g.n); };
          for (const w of W) { gl.uniform4f(P.u('uPush'), w.px, w.py, 11.5 * w.push, w.push); gl.uniform1f(P.u('uBig'), 1); put(w.g, w.z); if (w.plug) { const l = 0.05 + 0.40 * Math.min(1, X.lit); gl.uniform3f(P.u('uA1'), 0.05 + l, 0.04 + l * 0.9, 0.10 + l * 1.5); gl.uniform3f(P.u('uA0'), 0.02 + l * 0.4, 0.02 + l * 0.35, 0.05 + l * 0.7); put(w.plug, w.z); gl.uniform3f(P.u('uA0'), 0.0026, 0.0032, 0.0135); gl.uniform3f(P.u('uA1'), 0.0125, 0.0150, 0.050); } if (w.shut > 0.02) { gl.uniform1f(P.u('uBig'), w.shut); put(w.curtain, w.z); } } gl.uniform1f(P.u('uBig'), 1); gl.uniform4f(P.u('uPush'), 0, 0, 0, 0); for (const g of G.towers) if (g.z1 < cz && g.z0 > cz - 170) put(g.g, Math.min(cz, g.z0), 170); put(G.goat, GOAT[2]); put(G.high, TOP[2], 160); put(G.end, END, 330);
        }
      }
      gl.bindVertexArray(null);
    },
    clear() {
      if (!built) return; const c = SPK.cam, t = A.t, w = X.w; let on = false; const lines = () => { if (on) return; on = true; SPK.use(PB); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(G.bolt.v); }, ring = (q, col, k, z) => { lines(); gl.disable(gl.DEPTH_TEST); gl.uniform3f(PB.u('uOrg'), B[0] + q.x - c[0], B[1] + q.y - c[1], B[2] + z - c[2]); gl.uniform3f(PB.u('uSize'), HOLE + 0.5, HOLE + 0.5, 1); gl.uniform4f(PB.u('uCol'), col[0] * k, col[1] * k, col[2] * k, 0); gl.drawElements(gl.TRIANGLES, G.bolt.ring, gl.UNSIGNED_SHORT, G.bolt.from); gl.enable(gl.DEPTH_TEST); };
      if (X.stage === 1) {
        const k = Math.min(1, X.lit); if (k > 0.2 && w) { lines(); const m = sst(0.2, 0.9, k), see = shows(w), z = X.last > 0 ? S.z - B[2] - 70 : w.z; for (let i = 0; i < 2; i++) { const f = i ? -1 : 1; gl.uniform3f(PB.u('uOrg'), B[0] - c[0], B[1] + (i ? (w.k === 2 ? -9 : 11.5) : 9) - c[1], B[2] + z + (i ? 16 : see ? -30 : 20) - c[2]); gl.uniform3f(PB.u('uSize'), f * (w.k & 1 ? -1 : 1), i ? 0.55 : 1.1, 1); gl.uniform4f(PB.u('uCol'), 0.30 * m, 0.22 * m, 0.62 * m, 0.75 * m); gl.drawElements(gl.TRIANGLES, G.bolt.n, gl.UNSIGNED_SHORT, 0); } }
        if (A.seer) { for (const q of W) if (!q.done && q.z > c[2] - B[2] - 150) ring(q, VIO, 0.55, q.z + 5); } else if (kit.brave && t > W[2].flash && t < W[2].flash + 3) { const m = swell(t, W[2].flash, 1.5); for (const q of [W[2], W[3]]) if (!q.done && shows(q)) ring(q, q === W[2] ? [0.8, 0.8, 1] : [1.0, 0.75, 0.45], (q === W[2] ? 1.0 : 1.6 * sst(0.5, 0.9, t - W[2].flash)) * m, q === W[2] ? q.z + 5 : W[2].z + 2); }
      }
      if (on) { gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
      const fl = X.fluff, full = X.stage ? X.full : 0; if (fl > 0.01 || full > 0.003) { SPK.use(PF); SPK.bindNoise(PF, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(G.none || (G.none = gl.createVertexArray())); if (full > 0.003) { gl.uniform4f(PF.u('uCol'), 0.77, 0.75, 0.95, full); gl.uniform1f(PF.u('uFull'), full * full - (1 - full) * 0.62 * full); } else { const k = sst(0, 0.55, fl); gl.uniform4f(PF.u('uCol'), 0.60, 0.61, 0.76, 0.95 * k); gl.uniform1f(PF.u('uFull'), -0.12); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); }
    },
    news(m) { if (m.t === 'wig' && kit.mate) { A.wig(kit.mate.d, 5); for (const k of T.kids) if (k.on === 'mate' && k.at === 'back') A.wig(k.d, 4.7); } },
    stop() { const on = A.t > SECS - 2 && !SPK.acts.done.fall; if (!on) { SPK.sky.set('storm', 0); } else if (SPK.sky.name !== 'night') SPK.sky.set('night', 0); SPK.sky.auto = false; X.stage = 0; },
  });
  X.path = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
})();
/* ===== The free fall after Pip: silence over a white sea of clouds; he slides off the wing; then down a chimney of rock, a thousand steps deep, always looking down.
   It is a treadmill: your dragon stays where it is, the rock streams past. Places in the fall are told as (x, u, d): right, up on the picture, and deeper along the chimney ===== */
(function () {
  'use strict';
  const SPK = window.SPK, A = SPK.a5, kit = SPK.kit, { S, fly, fx, sound, dragon, clamp, ease, sst } = kit, T = SPK.chapters[5].lend, PI = Math.PI, TAU = PI * 2, lerp = T.lerp;
  const U1 = 0.2588, U2 = -0.9659, D1 = -0.9659, D2 = -0.2588;   // (the chimney leans 15 degrees forwards: so its far end lies in the middle of the picture)
  const TIP = 5.5, FALL = 7.3, M1 = 15.0, M2 = 24.3, M3 = 34.6, OPEN = 38.9, END = 45, V = 40, PER = 100, LONG = 13, TOP = -15, SEA0 = -23, R0 = 18, GOLD = [1.0, 0.72, 0.26], VIOLET = [0.62, 0.30, 1.0], MOON = [0.55, 0.75, 1.0];
  const O = [0, 0, 0], W = (x, u, d, o) => { o[0] = O[0] + x; o[1] = O[1] + u * U1 + d * D1; o[2] = O[2] + u * U2 + d * D2; return o; }, bump = (a, b, c, d, t) => sst(a, b, t) * sst(d, c, t), P0 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0], P3 = [0, 0, 0], Q1 = [0, 0, 0], Q2 = [0, 0, 0];
  /* how far everything has streamed past after t seconds: it starts, is even, and ends just above the lake */
  const Ta = 6.1, Tb = 7.6, STOP = PER * LONG + TOP + 60 - 12, Te = STOP / V + (Ta + Tb) / 2 - 1.1, Tf = Te + 2.2;
  const run = t => (t < Ta ? 0 : t < Tb ? V * (t - Ta) * (t - Ta) / (2 * (Tb - Ta)) : t < Te ? V * (t - (Ta + Tb) / 2) : t < Tf ? STOP - V * (Tf - t) * (Tf - t) / 4.4 : STOP), runs = t => (t < Ta || t > Tf ? 0 : t < Tb ? (t - Ta) / (Tb - Ta) : t < Te ? 1 : (Tf - t) / 2.2);

  /* what comes: kind, when, for whom, which way out; b: only on the brave way; goat: the goat stands on it */
  const COME = [{ k: 'ledge', at: 11.2, to: 0, go: 'right' }, { k: 'snow', at: 13.1, to: 1, go: 'left', b: 1 }, { k: 'snow', at: 18.7, to: 1, go: 'left' }, { k: 'ledge', at: 21.1, to: 0, go: 'left', goat: 1 }, { k: 'ledge', at: 28.9, to: 0, go: 'right', b: 1 }, { k: 'snow', at: 30.8, to: 1, go: 'left' }, { k: 'ledge', at: 32.5, to: 0, go: 'right', b: 1, goat: 1 }];
  const all = COME.map(q => Object.assign({ c: null, side: q.go === 'left' ? 1 : -1, done: false, on: true, dark: 0 }, q)), BUSH = 26.8, HOP = { at: BUSH, side: 1 };   // (side: on which side it is: the other one than the way out)
  const L = { x: 0, u: 0, d: 0, vx: 0, vu: 0, pw: 0, help: 0, doing: 0, safe: 0, said: 0, side: 0, vz: 0, open: 0, roll: 0, prev: 0, t: 0, goat: null, held: false, big: 0 }, pip = { x: 0, u: 0, d: 0, yaw: 0, pitch: 0, roll: 0, fold: 0, ring: 0, jaw: 0, beat: 0, legs: 0.3 }, bud = { x: 0, u: 0, d: 0, yaw: 0, pitch: 0, roll: 0, fold: 0, glide: 0, jaw: 0, mood: 'calm', look: 0, up: 0, beat: 0 };
  const at = (x, dt) => L.prev < x && L.t >= x && L.t - x < 0.6, once = (x, f) => { if (at(x)) f(); };
  const mineOn = h => h.on && A.mine(h.c), glide = (o, dt) => { o.beat = 0; };

  /* ================================================= solid things: rock, clouds, the lake ================================================= */
  let built = false, rockP, cloudP, seaP, dotP; const M = {}, IDENT = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), LEAN = new Float32Array([1, 0, 0, 0, U1, U2, 0, D1, D2]);
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, wave = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), p), lerp(hash(i, j + 1), hash(i + 1, j + 1), p), q); };
  /* a net of rows and columns: f(i, j, out) fills [x, y, z, u, v, snow, ao, kind]. ref(p) says roughly which way is outside */
  function net(cols, rows, f, ref, round) {
    const n = (cols + 1) * (rows + 1), v = new Float32Array(n * 11), ix = new Uint16Array(cols * rows * 6), o = [], N = [0, 0, 0]; let k = 0;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { f(i, j, o); const q = (j * (cols + 1) + i) * 11; v[q] = o[0]; v[q + 1] = o[1]; v[q + 2] = o[2]; v[q + 6] = o[3]; v[q + 7] = o[4]; v[q + 8] = o[5]; v[q + 9] = o[6]; v[q + 10] = o[7] || 0; }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1; }
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 11, b = ix[t + 1] * 11, c = ix[t + 2] * 11, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; N[0] = uy * wz - uz * wy; N[1] = uz * wx - ux * wz; N[2] = ux * wy - uy * wx; for (const q of [a, b, c]) for (let e = 0; e < 3; e++) v[q + 3 + e] += N[e]; }
    if (round) for (let j = 0; j <= rows; j++) { const a = j * (cols + 1) * 11, b = a + cols * 11; for (let e = 3; e < 6; e++) v[a + e] = v[b + e] = v[a + e] + v[b + e]; }   // (where it closes)
    let s = 0; for (let q = 0; q < n; q++) { const e = q * 11, r = ref(v[e], v[e + 1], v[e + 2]); s += v[e + 3] * r[0] + v[e + 4] * r[1] + v[e + 5] * r[2]; } s = s < 0 ? -1 : 1; for (let q = 0; q < n; q++) { const e = q * 11, l = s * (Math.hypot(v[e + 3], v[e + 4], v[e + 5]) || 1); v[e + 3] /= l; v[e + 4] /= l; v[e + 5] /= l; } return { v, ix };
  }
  function hand(m) { const a = gl.createVertexArray(), b = gl.createBuffer(), x = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 3, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ix, gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); return { a, n: m.ix.length }; }
  /* the chimney: terraces, each with a lip that juts out and snow on top. PER deep, then it begins again */
  function chimney() {
    const layers = 14, rows = layers * 5, cols = 72, tops = []; let y = 0; for (let k = 0; k < layers; k++) { tops.push(y); y += 0.55 + hash(k, 3) * 0.9; } for (let k = 0; k < layers; k++) tops[k] *= PER / y; tops.push(PER);
    const wide = (a, k) => { const q = k % layers, c = a / TAU * 9, w = (n, s) => { const f = c * n, i = Math.floor(f) % (9 * n), g = f - Math.floor(f), p = g * g * (3 - 2 * g); return lerp(hash(i, s), hash((i + 1) % (9 * n), s), p); }; return (0.5 + 4.6 * Math.pow(hash(q, 80), 1.6)) * w(1, q + 20) + 1.7 * w(3, q + 40) + 0.7 * w(6, q + 60); }, base = a => R0 + 1.4 * Math.sin(a * 2 + 0.6) + 0.9 * Math.sin(a * 3 + 2);
    return net(cols, rows, (i, j, o) => { const a = (i % cols) / cols * TAU, k = Math.min(layers - 1, Math.floor(j / 5)), e = j - k * 5, d0 = tops[k], h = tops[k + 1] - d0, b = base(a), jut = wide(a, k), next = wide(a, k + 1), R = b + 1.6, r = e === 0 ? R : e === 1 ? b - jut * 0.6 : e === 2 ? b - jut : e === 3 ? b - jut * 0.82 : e === 4 ? b + 0.4 : R, d = e === 0 ? d0 : e === 1 ? d0 + 0.05 : e === 2 ? d0 + 0.55 : e === 3 ? d0 + h * 0.30 : e === 4 ? d0 + h * 0.72 : d0 + h, wob = (hash(i % cols, j % rows) - 0.5) * 0.5;
      const rr = r + (e ? wob : 0); o[0] = Math.sin(a) * rr; o[1] = -Math.cos(a) * rr; o[2] = d + (e > 1 && e < 5 ? wob : 0); o[3] = i / cols * 22; o[4] = (d + (e < 3 ? (R - rr) * 0.9 : (R - b + jut) * 0.9)) * 0.2; { const q = hash(k % layers, 71) * 0.55 + 0.55 * wave(i % cols * 0.35 + 3 * Math.sin(k), k % layers * 3.1); o[5] = e < 2 ? 0.05 + 0.85 * q : e === 2 ? 0.05 + 0.90 * q : 0; } o[6] = e === 0 ? 0.45 : e === 1 ? 0.9 : e === 2 ? 1 : e === 3 ? 0.85 : 0.5; o[7] = 0; }, (x, y) => [-x, -y, 0], true);
  }
  /* a ledge that covers nearly half of the chimney (s: 1 on the right, -1 on the left): snow on top, thick rock below */
  function shelf(s, v) {
    const Q = [0, 0.3, 0.6, 0.85, 0.97, 1, 0.97, 0.82, 0.5, 0.05], H = [-0.9, -1.0, -1.1, -1.0, -0.55, 0.3, 1.9, 4.4, 8.5, 13], cols = 26;
    return net(cols, Q.length - 1, (i, j, o) => { const u = (i / cols * 2 - 1) * 18.6, e = 1.3 + 1.5 * (wave(i * 0.45 + v * 9, 3) - 0.5) + 11 * Math.pow(Math.abs(u) / 18.6, 3), n = wave(i * 0.6 + v * 5, j * 0.9) - 0.5, x = lerp(20.5, e, Q[j]) + (j > 4 ? n * 1.4 : 0); o[0] = s * x; o[1] = u; o[2] = H[j] + n * (j < 5 ? 0.7 : 1.6); o[3] = (u + x * 0.4) * 0.2; o[4] = (H[j] + x) * 0.2; o[5] = j < 5 ? 1 : j === 5 ? 0.45 : 0; o[6] = j < 6 ? 1 : 0.75; o[7] = 0; }, (x, y, z) => [x * -0.3, 0, z < 1 ? -1 : 0.3]);
  }
  /* the white sea with its hole. World directions, seen from the middle of the hole */
  function clouds() {
    const cols = 88, rows = 46, puff = (x, z) => { let h = 0; for (const [f, k, s] of [[0.045, 7, 0], [0.11, 3.2, 9], [0.27, 1.2, 4]]) { const a = x * f + s, b = z * f, i = Math.floor(a), j = Math.floor(b); let m = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const dx = i + p + hash(i + p, j + q) - a, dz = j + q + hash(j + q, i + p + 7) - b; m = Math.min(m, dx * dx + dz * dz); } h += k * Math.sqrt(Math.max(0, 1 - m)); } return h; };
    return net(cols, rows, (i, j, o) => { const a = (i % cols) / cols * TAU, k = j / rows, r = j < 5 ? 15.5 + j * 0.9 : 19.3 + 300 * Math.pow((j - 4) / (rows - 4), 2.4), x = Math.sin(a) * r, z = -Math.cos(a) * r, in_ = sst(4, 0, j); o[0] = x * (1 + 0.10 * Math.sin(a * 5) * in_); o[1] = puff(x, z) * (1 - 0.35 * in_) - 7.5 - 9 * in_ * in_; o[2] = z; o[3] = x * 0.05; o[4] = z * 0.05; o[5] = 1; o[6] = 1 - 0.75 * in_; o[7] = k; }, () => [0, 1, 0], true);
  }
  /* hills round the lake */
  const hills = () => net(150, 7, (i, j, o) => { const a = (i % 150) / 150 * TAU, k = j / 7, ca = Math.cos(a), sa = Math.sin(a), far = (q, s) => wave(ca * q + 50 + s, sa * q + 50), h = 14 + 78 * Math.pow(far(4, 0), 1.7) + 34 * Math.pow(1 - Math.abs(far(9, 5) * 2 - 1), 2) + 12 * far(22, 9), r = 235 + 90 * k + 30 * far(12, j * 3) * k; o[0] = Math.sin(a) * r; o[1] = h * Math.pow(k, 0.9) + (j ? 12 * (far(26, j * 7) - 0.5) : -3); o[2] = -Math.cos(a) * r; o[3] = i * 0.5; o[4] = k * 4; o[5] = sst(0.45, 0.95, k + 0.3 * (hash(i, j) - 0.5)); o[6] = 1; o[7] = 0; }, (x, y, z) => [-x, 150, -z], true);
  const lake = () => net(40, 14, (i, j, o) => { const a = i / 40 * TAU, r = 480 * Math.pow(j / 14, 2); o[0] = Math.sin(a) * r; o[1] = 0; o[2] = -Math.cos(a) * r; o[3] = o[4] = 0; o[5] = o[6] = 1; o[7] = 0; }, () => [0, 1, 0]);

  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec3 aS; uniform mat3 uM; uniform vec3 uO; uniform float uPer; out vec3 vRp, vN, vS; out vec2 vT; out float vX;
  void main() { vec3 p = aP; p.z += float(gl_InstanceID) * uPer; vRp = uO + uM * p; vN = uM * aN; vT = aT; vS = aS; vX = aP.x; gl_Position = uVP * vec4(vRp, 1.0); }`;
  /* rock: the land's own, laid round the chimney once; moonlight falls down on the right, the left side is dark. uK: how dark it is kept, how violet it glows */
  const ROCK = `${SPK.GLSL_NZ} in vec3 vRp, vN, vS; in vec2 vT; in float vX; out vec4 outColor; uniform highp sampler2DArray uA, uN; uniform vec2 uK; uniform vec4 uShaft;
  void main() { vec3 N = normalize(vN), V = normalize(-vRp); vec4 a = texture(uA, vec3(vT, 2.0)), g = texture(uN, vec3(vT, 2.0)); vec3 t = normalize(cross(N, vec3(0.06, 0.97, 0.23))), b = cross(t, N); vec3 n = normalize(N + (t * (g.x * 2.0 - 1.0) + b * (g.y * 2.0 - 1.0)) * 0.9);
    float w = nzF(vT * 1.7), s = smoothstep(0.52, 0.70, vS.x * 0.80 + 0.35 * a.a + 0.40 * (w - 0.5)); vec3 alb = mix(a.rgb * a.rgb * vec3(1.5, 1.7, 2.1) * (0.55 + 0.9 * w), vec3(0.50, 0.60, 0.74), s); n = normalize(mix(n, N, s * 0.7));
    float sh = mix(1.0, smoothstep(-14.0, 9.0, vX + 6.0 * (w - 0.5)), uShaft.x), nl = max(dot(n, uSun), 0.0), ao = vS.y * mix(g.z, 1.0, s * 0.6), e = 1.0 - max(dot(n, V), 0.0);
    vec3 c = alb * (uSunCol * nl * sh + (mix(uGnd, uZen, 0.5 + 0.5 * n.y) * 1.3 + uHor * 0.55) * ao + lampLight(vRp, n) * vec3(0.55, 0.60, 0.72) * ao) + uSunCol * sh * e * e * e * 0.05 * ao; c += VS_VIOLET * uK.y * (0.10 + 0.9 * e * e + 0.30 * s); c = mix(c, uHor * 0.35, uK.x);
    outColor = vec4(finish(air(c, vRp)), 1.0); }`.replace('VS_VIOLET', 'vec3(0.34, 0.12, 0.85)');
  const CLOUD = `${SPK.GLSL_NZ} in vec3 vRp, vN, vS; in vec2 vT; in float vX; out vec4 outColor; void main() { float a = nzF(vT * 2.1), b = nzF(vT * 6.0 + a); vec3 n = normalize(vN + vec3(a - 0.5, 0.0, b - 0.5) * 0.9); float l = clamp(dot(n, uSun) * 0.62 + 0.38, 0.0, 1.0), e = 1.0 - clamp(dot(n, normalize(-vRp)), 0.0, 1.0);
    vec3 c = uSunCol * (l * l * 0.62 + 0.22 * e * e * l) * vS.y + (uZen * 0.9 + uHor * 0.9) * (0.25 + 0.75 * vS.y); c *= 0.78 + 0.4 * b; outColor = vec4(finish(mix(c, uHor * 1.6 + uSunCol * 0.05, smoothstep(90.0, 300.0, length(vRp)) * 0.85)), 1.0); }`;
  const SEA = `${SPK.GLSL_NZ} in vec3 vRp, vN, vS; in vec2 vT; in float vX; uniform float uPool; out vec4 outColor; void main() { vec2 p = vRp.xz + uCam.xz; float d = length(vRp), k = 1.0 / (1.0 + d * 0.012); vec2 g = vec2(nzF(p * 0.21 + uTime * 0.10), nzF(p.yx * 0.23 - uTime * 0.09)) - 0.5, h = vec2(nzV(p * 0.9 + uTime * 0.35), nzV(p.yx * 1.1 - uTime * 0.3)) - 0.5; vec2 m = vec2(nzV(p * 2.7 - uTime * 0.8), nzV(p.yx * 3.1 + uTime * 0.9)) - 0.5; vec3 n = normalize(vec3((g * 0.34 + h * 0.16 + m * 0.20) * (0.35 + 0.65 * k), 1.0)).xzy, v = -vRp / d, r = reflect(-v, n); r.y = abs(r.y);
    float f = 0.05 + 0.95 * five(1.0 - max(dot(n, v), 0.0)), q = max(dot(r, uSun), 0.0), s = q * q; s *= s; float s2 = s * s; s2 *= s2; float s3 = s2 * s2; s3 *= s3; vec3 c = mix(vec3(0.004, 0.018, 0.045), mix(uHor * 1.8, uZen, clamp(r.y * 1.6, 0.0, 1.0)), f) + uSunCol * (s2 * 0.12 + s3 * s2 * 3.0); if (uPool > 0.0) { float w = smoothstep(0.72, 1.0, dot(v, vec3(0.0, 0.9659, 0.2588))); c += uSunCol * uPool * (w * w * 0.16 + w * smoothstep(0.62, 0.92, nzV(p * 0.8 + g * 3.0)) * 0.7); } outColor = vec4(finish(mix(c, uHor * 1.5, smoothstep(120.0, 420.0, d) * 0.6)), 1.0); }`;
  /* see-through things, many small ones in one call. aA: place, size. aB: half its long side (0: round, facing you), what: 0 a soft dot, 1 a line, 2 a wisp of cloud, 3 a ring, 4 falling water. aC: colour, how dense */
  const DVS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; uniform vec3 uRt, uUp; out vec2 vQ, vW; out vec4 vC; out float vK; void main() { vec3 c = aA.xyz - uCam, p; float l = length(aB.xyz); if (l > 0.001) { vec3 s = cross(aB.xyz, c); s /= max(length(s), 0.001); p = c + aB.xyz * aQ.y + s * aQ.x * aA.w; } else p = c + (uRt * aQ.x + uUp * aQ.y) * aA.w; vQ = aQ; vW = vec2(aA.w, l); vC = aC; vK = aB.w; gl_Position = uVP * vec4(p, 1.0); }`;
  const DFS = `${SPK.GLSL_NZ} in vec2 vQ, vW; in vec4 vC; in float vK; out vec4 outColor; void main() { float r = dot(vQ, vQ), a, solid = 0.0; if (vK < 0.5) { a = max(1.0 - r, 0.0); a = a * a + 2.0 * max(1.0 - r * 12.0, 0.0); } else if (vK > 5.5) { vec2 m = vQ + vec2(0.3, 0.1); a = smoothstep(1.0, 0.94, r) * (0.80 + 0.35 * nzF(vQ * 2.2 + 3.0) - 0.18 * smoothstep(0.35, 0.15, dot(m, m))); solid = 1.0; } else if (vK > 4.5) { a = max(1.0 - r, 0.0); a *= a; } else if (vK < 1.5) { a = (1.0 - vQ.y * vQ.y) * max(1.0 - abs(vQ.x), 0.0); } else if (vK < 2.5) { a = max(1.0 - r, 0.0); a *= smoothstep(0.30, 0.75, nzF(vQ * 1.3 + vC.a * 40.0) + a * 0.25); solid = 0.8; } else if (vK < 3.5) { float q = (sqrt(r) - 0.80) * 9.0; a = exp(-q * q) + 0.10 * max(1.0 - r, 0.0); a *= smoothstep(1.0, 0.94, r); } else { vec2 u = vec2(vQ.x * 1.6, vQ.y * vW.y * 0.05); a = max(1.0 - vQ.x * vQ.x, 0.0) * smoothstep(0.18, 0.75, nzV(vec2(u.x * 5.0, u.y * 1.6 - uTime * 1.6)) * 0.6 + nzF(vec2(u.x * 2.0, u.y - uTime * 1.1)) * 0.6) * (1.0 - vQ.y * vQ.y); solid = 0.35; }
    a = min(a * fract(vC.a) * 1.0, 1.0); outColor = vec4(vC.rgb * a, a * solid); }`;
  const MOST = 230, buf = new Float32Array(MOST * 12); let n = 0, shown = 0, turn = 0; const dv = [], db = [];
  function put(x, y, z, size, lx, ly, lz, kind, col, k, dense) { if (n >= MOST || !(dense > 0.003)) return; let i = n++ * 12; buf[i++] = x; buf[i++] = y; buf[i++] = z; buf[i++] = size; buf[i++] = lx; buf[i++] = ly; buf[i++] = lz; buf[i++] = kind; buf[i++] = col[0] * k; buf[i++] = col[1] * k; buf[i++] = col[2] * k; buf[i] = Math.min(dense, 0.99); }

  const steps = [() => { rockP = SPK.program(VS, ROCK); cloudP = SPK.program(VS, CLOUD); }, () => { seaP = SPK.program(VS, SEA); dotP = SPK.program(DVS, DFS); }, () => { M.tube = hand(chimney()); M.shelf = [hand(shelf(-1, 1)), hand(shelf(1, 2))]; }, () => { M.cloud = hand(clouds()); M.hills = hand(hills()); M.lake = hand(lake()); },
    () => {
      const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); for (let k = 0; k < 3; k++) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); for (let e = 0; e < 3; e++) { gl.enableVertexAttribArray(1 + e); gl.vertexAttribPointer(1 + e, 4, gl.FLOAT, false, 48, e * 16); gl.vertexAttribDivisor(1 + e, 1); } dv.push(v); db.push(b); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
      const sh = A.shape().ball([0, 0, 0], [1, 1, 1], [0.27, 0.35, 0.50], 18); for (let i = 0; i < sh.k; i++) { const o = i * 3, [x, y, z] = [sh.p[o], sh.p[o + 1], sh.p[o + 2]], q = 1 + 0.13 * Math.sin(x * 3.1 + z * 2) * Math.cos(y * 3.4 + 1) + 0.07 * Math.sin(x * 6 + y * 5) * Math.sin(z * 7 + y * 2); sh.p[o] *= q; sh.p[o + 1] *= q; sh.p[o + 2] *= q; } M.lump = A.many(sh.smooth(), 90); const g = A.shape(), lf = [0.035, 0.13, 0.05], sn = [0.80, 0.87, 0.96]; for (const [x, y, z, r] of [[0, 0.5, 0, 1], [0.9, 0.35, 0.3, 0.7], [-0.8, 0.4, 0.4, 0.75], [0.1, 0.45, -0.9, 0.7]]) { g.ball([x, y, z], [r, r * 0.85, r], lf, 10); g.ball([x, y + r * 0.45, z], [r * 0.8, r * 0.5, r * 0.8], sn, 8); } M.bush = A.many(g.rough(0.10, 2.4), 14); built = true;
    }];

  /* ================================================= the light: the moon looks down into the chimney ================================================= */
  let oldSky = null; const LA = [-0.34, 0.24, -0.91], LB = [-0.60, 0.76, 0.24], LC = [-0.24, 0.27, -0.93]; function light() {
    if (!built || A.now !== act) return; const E = SPK.E, t = L.t, a = sst(TIP + 0.4, FALL, t), b = sst(OPEN - 0.2, OPEN + 1.4, t); let l = 0; for (let i = 0; i < 3; i++) { const v = lerp(lerp(LA[i], LB[i], a), LC[i], b); E.sun[i] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let i = 0; i < 3; i++) E.sun[i] /= l;
    const k = a * (1 - b); E.sunCol[0] = lerp(0.60, 0.40, k); E.sunCol[1] = lerp(0.78, 0.56, k); E.sunCol[2] = lerp(1.18, 0.92, k); E.hor[0] = lerp(0.022, 0.0065, k); E.hor[1] = lerp(0.048, 0.022, k); E.hor[2] = lerp(0.115, 0.062, k); E.zen[0] = 0.018; E.zen[1] = 0.034; E.zen[2] = 0.095; E.gnd[0] = 0.018; E.gnd[1] = 0.027; E.gnd[2] = 0.058; E.air[0] = lerp(0.0011, 0.0125, k); E.air[1] = 0; E.air[2] = 22; E.air[3] = 0.96; E.expo = 1.35;
  }

  /* ================================================= what happens ================================================= */
  const mateX = side => (A.duo ? (side ? 4 : -4) : 0), base = (side, t, o) => {   // (where a dragon is before the fall, and while it dives through the hole)
    const x = mateX(side); if (t < TIP) { o[0] = O[0] + x; o[1] = O[1] + 34 + 0.35 * Math.sin(t * 1.3 + side); o[2] = O[2] + 18 + 9 * (TIP - t); return o; } const u = clamp((t - TIP) / (FALL - TIP), 0, 1), e = u * u * (1.6 - 0.6 * u), q = 1 - e; o[0] = O[0] + x; o[1] = O[1] + q * q * 34 + 2 * q * e * 37; o[2] = O[2] + q * q * 18 + 2 * q * e * 2; return o; };
  const mood = k => { const b = SPK.me; if (b) { b.pose.mood = k; } }, free = k => (k.free || (k.free = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fold: 0, legs: 0, jaw: 0, mood: 'laugh', beat: 0 }));
  const say = (name, text, secs) => T.talk(name, text, secs), friendName = () => (A.friend ? A.friend.name : 'Dumpling'), friendSays = (t, s) => (A.friend ? say(A.friend.name, t, s) : A.says(1, t, s));
  const known = h => h.on && L.t < h.at && L.t > h.at - 2.9 && (h.c.said || A.sees(h.c) && h.k === 'ledge' && L.t > h.at - 2.2 || A.duo && A.sees(h.c) && L.t > h.at - 2.4);   // (may this child know about it by now?)
  let coming = null; const wayOut = h => (h.side < 0 ? 1 : -1);

  function start() {
    /* (80 lower than the stage of the others: places higher than 500 are refused by the other iPad) */
    O[0] = A.base[0]; O[1] = A.base[1] - 80; O[2] = A.base[2]; Object.assign(L, { x: 0, u: 0, d: 0, vx: 0, vu: 0, pw: 0, help: 0, doing: 0, safe: 0, side: A.side, vz: 0, open: 0, roll: 0, prev: -1, t: 0, held: false, big: 0, z: 0 }); Object.assign(pip, { x: 0, u: 4, d: 26, yaw: 0, pitch: 0, roll: 0, fold: 0, ring: 0, jaw: 0, beat: 0 }); coming = null;
    all.forEach((h, i) => { h.done = false; h.dark = 0; h.c = A.cue(h.go, h.at, h.to, {}); }); A.goats.push(L.goat = { x: O[0], y: O[1] - 400, z: O[2], yaw: 0, size: 1.7, id: 2, r: 7, shown: false }); SPK.sky.set('night', 0); SPK.sky.rain = 0; SPK.music.play(''); fly.gift = 'none'; const k = T.kids; for (const o of k) { o.joy = 0; if (o.at === 'hop' || o.at === 'toss') o.at = 'back'; }
    if (!oldSky && SPK.sky.step) { oldSky = SPK.sky.step; const f = oldSky; SPK.sky.step = dt => { f(dt); light(); }; }
  }
  function stop() { if (oldSky) { SPK.sky.step = oldSky; oldSky = null; } SPK.sky.set('storm', 0); const k = T.kids[0]; if (k && k.at === 'free') { k.at = 'back'; k.t = 0; } if (k && k.was0) { k.small = k.was0; k.was0 = 0; } L.goat = null; }

  /* your dragon: left, right, up and down on the picture; the big button folds the wings */
  function me(dt, t) {
    const I = fly.input, w = A.want, duo = A.duo, home = mateX(L.side); let tx = home * 0.5, tu = duo ? (L.side ? 2.2 : -2.2) : 0, pull = 0, sure = false; coming = null; const free_ = t > FALL - 0.4 && t < OPEN + 0.6;
    for (const h of all) { h.on = h.b ? (A.mine(h.c) ? kit.brave : false) || (duo && h.to !== A.side ? kit.braveMate : false) : true; h.c.at = h.on ? h.at : -9; h.c.silent = !duo && h.k === 'ledge' && kit.brave; h.c.by = !duo && h.k === 'ledge' ? 'Dumpling' : undefined; const hide = duo && h.on && !A.sees(h.c); h.dark = hide ? sst(h.at - 0.75, h.at - 1.05, t) : 0; if (h.on && t < h.at + 0.15 && t > h.at - 3 && !coming) coming = h; }
    if (coming) { const h = coming, g = wayOut(h); if (known(h)) { tx = 7 * g; sure = true; } const k = A.mine(h.c) ? (kit.brave ? 0 : (0.10 + 0.32 * L.help) * sst(h.at - 1.7, h.at - 0.7, t)) : 0.9 * sst(h.at - 2, h.at - 1, t); pull = k; const go = I.x * g; L.doing = go > 0.22 ? L.doing + dt : Math.max(0, L.doing - dt * 0.5); if (known(h) && L.doing > 0.12 && L.x * g < 6) L.vx += g * 26 * dt; L.vx += (7 * g - L.x) * k * 6 * dt; } else L.doing = 0;
    const meet = Math.max(bump(M1 - 2, M1 - 0.6, M1 + 0.7, M1 + 1.6, t), bump(M2 - 1.8, M2 - 0.6, M2 + 1.4, M2 + 2.2, t), bump(M3 - 1.7, M3 - 0.8, M3 + 1.4, M3 + 2.6, t)); if (meet > 0 && !sure) { const px = 0; L.vx += (px - L.x) * meet * 5 * dt; L.vu += (tu * 0.5 - L.u) * meet * 5 * dt; tx = tx * (1 - meet); }
    if (free_) { const slow = 1 - 0.75 * meet, sx = Math.sign(I.x) * Math.pow(Math.abs(I.x), 1.2), su = Math.sign(I.y) * Math.pow(Math.abs(I.y), 1.2); L.vx = ease(L.vx, sx * 15 * slow, 5.5, dt); L.vu = ease(L.vu, su * 11 * slow, 5.5, dt); }
    if (duo && kit.mate && kit.mate.n && free_) { const m = kit.mate.n, mx = m.x - O[0], mu = (m.y - O[1]) * U1 + (m.z - O[2]) * U2, dx = L.x - mx, du = L.u - mu, q = Math.hypot(dx, du * 0.8); if (q < 7.5 && q > 0.01) { L.vx += dx / q * (7.5 - q) * 5 * dt; L.vu += (Math.abs(du) > 0.3 ? Math.sign(du) : L.side ? 1 : -1) * (7.5 - q) * 7 * dt; } }
    L.x += L.vx * dt; L.u += L.vu * dt; if (Math.abs(L.x) > 10) { L.x = 10 * Math.sign(L.x); L.vx *= 0.5; } L.u = clamp(L.u, -5.5, 6.5); if (t < FALL - 0.4) { L.x = home; L.u = 0; }
    /* what a good child would do now */
    if (free_) { w.x = clamp((tx - L.x) * 0.45 - L.vx * 0.04, -1, 1); w.y = clamp((tu - L.u) * 0.3, -1, 1); if (Math.abs(w.x) < 0.12) w.x = 0; if (sure && L.x * Math.sign(tx) < 5.5) w.x = Math.sign(tx); } else w.x = w.y = 0; w.flap = t > OPEN - 0.7 && t < OPEN + 0.9; w.power = false;
    const press = I.power && !A.busy && t > FALL && t < OPEN - 0.5; L.pw = ease(L.pw, press ? 1 : 0, press ? 3 : 2.2, dt); if (press && !L.held) A.snd.whoosh(null, 0.8); L.held = press; kit.ui.pulse('power', !A.busy && (t > FALL + 0.2 && t < M1 - 1.5 && !(t > 9.5 && t < 12) || t > M3 - 5 && t < M3 - 0.8 && !coming)); kit.ui.pulse('flap', t > OPEN - 1 && t < OPEN + 1.4); if (t > 1) fly.gift = 'none';
    /* does something touch you? */
    for (const h of all) { if (h.done || t < h.at) continue; h.done = true; if (!h.on || t - h.at > 0.4) continue; const g = wayOut(h), out = L.x * g > 1.4 || L.doing > 0.14 || !A.mine(h.c); W(L.x, L.u, L.d, P0); if (!out && A.bonk(P0, true)) { L.help = Math.min(2.4, L.help + 1); if (h.k === 'snow') { A.snd.pfff(P0); A.wigAll(4, 'hat'); fx.burst('snow', P0, { size: 2.4, n: 16 }); L.vu -= 8; } else { A.snd.boing(P0); fx.burst('snow', P0, { size: 1.8, n: 14 }); L.vx = g * 24; } } else if (h.on) { sound.play('gust', { at: P0, loud: 0.8 }); A.shake(0.35); if (A.mine(h.c)) { A.joy(0.7); L.help = Math.max(0, L.help - 0.4); } } }
  }
  function pose(dt, t) {
    const I = fly.input; if (t < FALL) { base(L.side, t, P0); base(L.side, t + 0.05, P1); const pit = t < TIP - 0.05 ? 0.03 * Math.sin(t) : Math.atan2(P1[1] - P0[1], Math.max(0.02, -(P1[2] - P0[2]))), k = sst(TIP, TIP + 0.5, t); let roll = carrier() ? 0.30 * bump(1.8, 2.5, 3.1, 3.9, t) : 0; roll *= -1; const c = sst(FALL - 0.7, FALL, t); A.place({ x: P0[0], y: P0[1], z: P0[2], yaw: 0, pitch: lerp(Math.max(-1.35, pit), -0.32, c), roll, turn: 0, speed: lerp(8, 30, k), glide: 1, fold: 0.45 * k }); L.roll = 0; S.flap = 0.22; if (t > TIP) { S.flap = 0.22; } else { S.glide = 0.75 + 0.25 * sst(1.5, 2, t); S.flap = (t * 0.55) % 1; } return; }
    const w = sst(OPEN, OPEN + 1.6, t); if (w <= 0) {
      const eyes = bump(M2 - 0.5, M2 + 0.1, M2 + 1.3, M2 + 1.9, t); L.d = ease(L.d, 4.5 * L.pw, 4, dt); L.roll = ease(L.roll, clamp(-L.vx * 0.055, -0.7, 0.7), 7, dt); W(L.x, L.u, L.d + 0.35 * Math.sin(t * 2.3), P0); A.place({ x: P0[0], y: P0[1], z: P0[2], yaw: 0, pitch: -0.30 - 0.42 * L.pw + 0.05 * L.vu * 0.4 + 0.30 * eyes, roll: L.roll + 0.05 * Math.sin(t * 3.1), turn: L.vx * 0.05, speed: 30 + 4 * L.pw, glide: 1, fold: 0.40 + 0.42 * L.pw - 0.12 * eyes }); S.flap = 0.10 + 0.012 * Math.sin(t * 21); S.legs = 0.62 + 0.10 * Math.sin(t * 2.7); return;
    }
    /* out of the chimney: everybody opens the wings, and along over the silver water */
    if (I.flap && !L.flapped) { L.open = Math.min(1, L.open + 0.5); sound.play('gust', { loud: 0.7 }); } L.flapped = I.flap; const go = sst(OPEN + 0.4, OPEN + 2.2, t); L.vz = 34 * go; L.z -= L.vz * dt; const ix = Math.sign(I.x) * Math.pow(Math.abs(I.x), 1.2); L.vx = ease(L.vx, ix * 13 - (Math.abs(L.x) > 16 ? L.x * 0.8 : 0), 3, dt); L.x += L.vx * dt; L.roll = ease(L.roll, clamp(-L.vx * 0.06, -0.8, 0.8), 5, dt); const low = wl() + 4.0 + 0.5 * Math.sin(t * 1.7) + 3.4 * sst(END - 1.6, END, t) - 0.6 * bump(OPEN + 1.8, OPEN + 2.6, OPEN + 3, OPEN + 4, t);
    W(0, L.u * (1 - w), L.d * (1 - w), P0); A.place({ x: O[0] + L.x, y: lerp(P0[1], Math.max(low, wl() + 2.2), sst(0.35, 1, w)), z: P0[2] + L.z, yaw: -L.vx * 0.012, pitch: lerp(-0.45, 0.02, w) + 0.45 * bump(OPEN + 0.2, OPEN + 0.9, OPEN + 1.3, OPEN + 2.1, t), roll: L.roll, turn: L.vx * 0.05, speed: 30, glide: sst(OPEN + 1.2, OPEN + 2.2, t), fold: 0.4 * (1 - sst(OPEN - 0.1, OPEN + 0.5, t)) }); S.flap = (S.flap + dt * 1.5) % 1; S.legs = 1;
    if (t > OPEN + 1.9 && t < END - 0.3 && (L.spray = (L.spray || 0) - dt) < 0) { L.spray = 0.09; const c = Math.cos(L.roll), q = Math.sin(L.roll); for (let s = -1; s < 2; s += 2) { P1[0] = S.x + s * 5.4 * c; P1[1] = wl() + 0.15; P1[2] = S.z + 1; fx.burst('splash', P1, { size: 0.95 + 0.4 * s * q, n: 6 }); } }
  }
  const wl = () => O[1] - 11.6;   // (how high the lake lies, when everything has come to rest)
  const carrier = () => { const k = T.kids[0]; return !k || k.on !== 'mate' || !kit.mate; };   // (does Pip sit on your own back?)
  /* a place on the back of a dragon that hangs where the one of child `side` hangs before the fall: f forwards, r right, h up; roll as in pose() */
  function onBack(side, t, f, r, h, o) { base(side, t, o); const a = 0.30 * bump(1.8, 2.5, 3.1, 3.9, t), c = Math.cos(a), s = Math.sin(a); o[0] += r * c + h * s; o[1] += h * c - r * s; o[2] -= f; return o; }

  /* Pip */
  function pipStep(dt, t) {
    const k = T.kids[0]; if (!k) return; if (!k.was0) k.was0 = k.small; k.small = t > TIP && t < M3 + 1.05 ? (t > M2 - 1.2 && t < M2 + 1.45 ? 0.36 : t > M3 - 1.2 ? 0.52 : 0.78) : k.was0; const f = free(k), P = pip, side = carrier() ? L.side : 1 - L.side; f.mood = 'laugh'; f.beat = 0; f.legs = 0.3; P.ring = 0;
    if (t < TIP + 1.6) {   // he stands up on the neck, arms up; he slips; the wing is a slide
      if (k.at !== 'free') { if (k.at === 'ledge') return; k.at = 'free'; } const c = Math.sin(t * 7), slip = sst(1.7, 2.15, t), u = clamp((t - 2.0) / 1.55, 0, 1), e = u * u * (1.5 - 0.5 * u); f.fold = lerp(0.15, 0.05, u); f.jaw = 0.55 + 0.3 * Math.sin(t * 11); f.legs = slip;
      if (t < 3.55) { onBack(side, t, lerp(1.7, -0.7, sst(0, 0.4, u)), 0.4 * slip * (1 - u) + 6.4 * e, 3.05 + 0.25 * Math.abs(c) * (1 - slip) - 0.45 * sst(0, 0.25, u) - 0.75 * e, P3); f.x = P3[0]; f.y = P3[1]; f.z = P3[2]; f.yaw = lerp(0.2 * Math.sin(t * 2), -1.35, slip); f.pitch = lerp(0.55, 0.25, slip) + 0.12 * c * (1 - slip); f.roll = 0.22 * Math.sin(t * 5) * (1 - slip) + 0.5 * bump(1.6, 1.8, 1.95, 2.2, t); L.px = f.x; L.py = f.y; L.pz = f.z; }
      else { const q = t - 3.55; f.x = L.px + 5 * q - 1.6 * q * q; f.y = L.py + 2.2 * q - 20 * q * q; f.z = L.pz - 12 * q; f.pitch = -q * 7; f.roll = q * 2; f.yaw = -1.35; if (q > 1.15) { f.y = O[1] - 300; k.d.shown = false; } }
      return;
    }
    if (k.at !== 'free') { if (t > M3 + 1) return; k.at = 'free'; }
    /* he falls far below you and turns somersaults, laughing. Three times he comes */
    const a = t * 0.75, wx = L.x * 0.55 + 3.6 * Math.sin(a) + 1.5 * Math.sin(a * 2.3), wu = L.u * 0.5 + 5.4 + 1.5 * Math.cos(a * 1.4); let x = wx, u = wu, d = 25 - 8 * L.pw + 2 * Math.sin(a * 1.7) + 40 * sst(FALL + 1.4, FALL - 0.6, t); f.fold = 0.12 + 0.1 * Math.sin(t * 9); f.pitch = -t * 4.6; f.roll = 0.5 * Math.sin(t * 1.9); f.yaw = 0.7 * Math.sin(t * 1.1); f.jaw = 0.55 + 0.35 * Math.sin(t * 10); P.ring = 1;
    const m1 = bump(M1 - 1.5, M1 - 0.25, M1 + 0.7, M1 + 2.0, t), near2 = sst(M2 - 1.3, M2, t), m3 = sst(M3 - 1.6, M3 - 0.1, t);
    if (m1 > 0) { const clap = bump(M1 - 0.35, M1, M1 + 0.1, M1 + 0.5, t); x = lerp(x, L.x + 0.9, m1); u = lerp(u, L.u + 5.4 - 0.7 * clap, m1); d = lerp(d, L.d + 0.2, m1); f.pitch = lerp(f.pitch % TAU, 0.95, sst(0.3, 0.9, m1)); f.yaw = lerp(f.yaw, PI, sst(0.2, 0.8, m1)); f.roll *= 1 - m1; f.fold = lerp(f.fold, 0.35, m1); f.beat = 3 * m1; P.ring = 1 - 0.6 * m1; }
    else if (t > M2 - 1.3 && t < M2 + 1.5) {   // on your nose, eye to eye
      const h = dragon.spot(SPK.me, 'head'), kiss = bump(M2 + 0.75, M2 + 0.95, M2 + 1.1, M2 + 1.35, t), q = 0.95 - 0.28 * kiss; W(x, u, d, P1); P2[0] = h.p[0] + h.f[0] * q + h.u[0] * 0.25; P2[1] = h.p[1] + h.f[1] * q + h.u[1] * 0.25; P2[2] = h.p[2] + h.f[2] * q + h.u[2] * 0.25; const e = near2; f.x = lerp(P1[0], P2[0], e); f.y = lerp(P1[1], P2[1], e) + 2.5 * Math.sin(e * PI); f.z = lerp(P1[2], P2[2], e); f.yaw = PI * sst(0.3, 0.9, e); f.pitch = lerp(f.pitch % TAU, 0.02 - 0.35 * kiss, sst(0.4, 0.95, e)); f.roll *= 1 - e; f.fold = lerp(f.fold, 1, e); f.legs = 0.3 * (1 - e); f.jaw = lerp(f.jaw, 0.1 + 0.2 * Math.max(0, Math.sin(t * 6)), e); f.mood = e > 0.9 ? 'happy' : 'laugh'; P.ring = 1 - e; local(f, P); glow(P, f); return;
    } else if (t >= M2 + 1.5 && t < M2 + 4.6) {   // onto the bush, boing, up past you, and down past you once more, waving
      const b = BUSH, bx = 9.6, bu = 4; if (t < b) { const e = clamp((t - M2 - 1.5) / (b - M2 - 1.5), 0, 1); x = lerp(L.x + 0.5, bx, e); u = lerp(L.u + 5.5, bu, e); d = lerp(L.d - 1, -1.6, e) - 5 * Math.sin(PI * e); f.pitch = -TAU * e; } else { const q = t - b, e = clamp(q / 2.0, 0, 1); x = lerp(bx, L.x * 0.74 + 2.1, sst(0, 0.4, e)); x = lerp(x, wx, sst(0.6, 1, e)); u = lerp(bu, L.u * 0.62 + 4.9, sst(0, 0.4, e)); u = lerp(u, wu, sst(0.6, 1, e)); d = e < 0.4 ? -1.6 - 5.8 * Math.sin(e / 0.4 * PI / 2) : lerp(-7.4, d, Math.pow((e - 0.4) / 0.6, 1.5)); const wv = bump(0.15, 0.3, 0.62, 0.8, e); f.pitch = lerp(-q * 6 % TAU, 0.7, wv); f.yaw = PI * wv; f.roll = 0.35 * Math.sin(t * 9) * wv; f.beat = 3 * wv; f.fold = 0.1; } P.ring = sst(b + 0.9, b + 2, t);
    } else if (m3 > 0) {   // the catch: the others hang from your back in a chain; up he goes, and plop
      const q = sst(M3 + 0.15, M3 + 1.05, t), h = Math.sin(PI * q); x = lerp(x, L.x + 2.5, m3); u = lerp(u, L.u + 0.9, m3); d = lerp(d, L.d + 4.5, m3); f.pitch = lerp(f.pitch % TAU, 1.0, sst(0.4, 0.95, m3)); f.yaw = lerp(f.yaw, 1.4, sst(0.3, 0.9, m3)); f.roll *= 1 - m3; f.fold = lerp(f.fold, 0.2, m3); W(x, u, d, P1); if (q > 0) { const b = dragon.spot(SPK.me, 'back'); P2[0] = b.p[0] + b.f[0] * 1.2 + b.u[0] * 0.15; P2[1] = b.p[1] + b.f[1] * 1.2 + b.u[1] * 0.15; P2[2] = b.p[2] + b.f[2] * 1.2 + b.u[2] * 0.15; P1[0] = lerp(P1[0], P2[0], q); P1[1] = lerp(P1[1], P2[1], q) + 4.2 * h; P1[2] = lerp(P1[2], P2[2], q); f.pitch += TAU * q; f.yaw = lerp(1.4, 0, q); } f.x = P1[0]; f.y = P1[1]; f.z = P1[2]; P.ring = 1 - m3; local(f, P); glow(P, f);
      if (t > M3 + 1.05) { k.on === 'mate' && kit.mate ? T.hop(k, 'mate', 1.4) : (k.at = 'back'); k.t = 0; k.lean = 0.35; k.joy = 1; fx.burst('heart', P1, { size: 1.6, n: 12 }); sound.play('pop', { n: 0, at: P1 }); sound.play('hug'); A.joy(1.6); A.shake(0.25); for (const o of T.kids) if (o !== k && o.at === 'free') { o.at = 'back'; o.t = 0; o.joy = 1.2; o.asleep = false; } } return;
    }
    W(x, u, d, P1); f.x = P1[0]; f.y = P1[1]; f.z = P1[2]; P.x = x; P.u = u; P.d = d; glow(P, f);
  }
  const local = (f, P) => { P.x = f.x - O[0]; const y = f.y - O[1], z = f.z - O[2]; P.u = y * U1 + z * U2; P.d = y * D1 + z * D2; }, glow = (P, f) => { P1[0] = f.x; P1[1] = f.y + 0.8; P1[2] = f.z; SPK.light(P1, 26, GOLD, 1.1 * (0.35 + 0.65 * P.ring)); P.wx = f.x; P.wy = f.y + 0.7; P.wz = f.z; };
  /* the chain for the catch: the fat one holds on to your side, the sleepy one hangs from him, fast asleep */
  function chain(t) {
    const go = sst(M3 - 1.5, M3 - 0.7, t), back = sst(M3 + 0.35, M3 + 1.0, t); if (t < M3 - 1.5 || t > M3 + 1.05) return; let n = 0; for (const i of [1, 2]) { const k = T.kids[i]; if (!k || k.on === 'mate' && kit.mate || (k.at !== 'back' && k.at !== 'free')) continue; const f = free(k); if (k.at === 'back') { k.at = 'free'; f.sx = k.p.x - S.x; f.sy = k.p.y - S.y; f.sz = k.p.z - S.z; } const e = go * (1 - back), j = n++, sw = 0.25 * Math.sin(t * 5 - j); W(1.7 + 0.35 * j, 0.7 + sw * (0.5 + j), 0.3 + 1.9 * j, P2); W(0, 0, 0, P3); f.x = S.x + lerp(f.sx, P2[0] - P3[0], e); f.y = S.y + lerp(f.sy, P2[1] - P3[1], e) + 0.8 * Math.sin(PI * e); f.z = S.z + lerp(f.sz, P2[2] - P3[2], e); f.yaw = 1.3 * e; f.pitch = (j ? -1.2 : 1.1) * e + sw * 0.3; f.roll = 0; f.fold = 1 - 0.5 * e; f.legs = e; f.jaw = i === 2 ? 0 : 0.4; f.mood = i === 2 ? 'asleep' : 'surprised'; }
  }

  /* the friend beside you, when you are alone: he falls on his back, looks up and shouts what comes from above. What is under himself he does not see */
  function friend(dt, t) {
    if (!A.friend) return; const o = bud, g = all[3], sit = g.at; o.jaw = 0; o.look = 0; o.up = 0; o.mood = 'calm'; let rx = 0;
    if (t < FALL) { base(0, Math.max(0, t - 0.45), P1); const late = t - 0.45; P1[0] -= 11 - 3 * sst(TIP, FALL, t); P1[1] += 1.5; P1[2] -= 5; const q = late < TIP ? 0 : -1.2 * bump(TIP, TIP + 0.5, FALL - 0.3, FALL + 0.6, late); A.pal(dt, { x: P1[0], y: P1[1], z: P1[2], yaw: 0, pitch: q, roll: 0, glide: late < TIP ? 0.3 : 1, flapping: late < TIP ? 0.9 : 0, fold: late < TIP ? 0 : 0.5, look: -0.7 * bump(3.8, 4.2, 5.2, 5.6, t), lookUp: -0.25 * bump(3.8, 4.2, 5.2, 5.6, t), mood: t > 3.8 ? 'surprised' : 'calm' }); return; }
    if (t > OPEN) { const w = sst(OPEN, OPEN + 1.8, t); W(-9, 2, 0, P1); A.pal(dt, { x: O[0] - 10 + 0.4 * L.x, y: lerp(P1[1], wl() + 6.2, w), z: P1[2] + L.z - 5 * w, yaw: 0, pitch: lerp(-0.4, 0.03, w), roll: 0.1 * Math.sin(t * 1.4), flapping: 1.3, glide: 0.3, fold: 0.4 * (1 - w), mood: 'happy', look: -0.4 }); return; }
    const belly = Math.max(bump(FALL + 0.4, FALL + 1.2, sit + 9, sit + 10, t), 0), kick = Math.sin(t * 7); let x = 8.5 * Math.sin(t * 0.33 + 3.9), u = 8.2 + 0.8 * Math.sin(t * 0.9), d = 6 + Math.sin(t * 0.7), roll = PI * belly + 0.14 * Math.sin(t * 2.3), yaw = 0.25 * Math.sin(t * 0.8), pitch = 0.15 + 0.1 * Math.sin(t * 1.7), fold = 0.55, legs = 0.15 + 0.15 * kick, show = true; o.up = -0.75 * belly; o.mood = belly > 0.5 ? 'happy' : 'calm';
    x = -Math.sign(L.x + 0.01) * 0; x = lerp(-8.5, 8.8, sst(16.4, 17.8, t)) + 0.8 * Math.sin(t * 1.1);
    for (const h of all) if (h.k === 'snow' && h.on && t > h.at - 3 && t < h.at + 0.2) { o.mood = 'surprised'; o.jaw = 0.8 * bump(h.at - 2.8, h.at - 2.6, h.at - 0.8, h.at - 0.4, t) * (0.6 + 0.4 * Math.sin(t * 18)); }
    if (t > sit - 0.35 && t < sit + 1.1) { const e = t - sit; d = -0.8 - V * Math.max(0, e) - 3.0 * Math.max(0, -e) * -6; d = e < 0 ? lerp(6, -1.4, sst(-0.35, 0, e)) : -1.4 - V * e; x = 7.5; u = 7; roll = lerp(PI, 0, sst(0, 0.12, e)); fold = 0.6; o.mood = 'surprised'; o.up = 0.2; show = e < 0.55; }
    else if (t >= sit + 1.1 && t < 28.2) show = false; else if (t >= 28.2) { const w = sst(33, 34.2, t); x = lerp(9.5, 8.5, sst(28.2, 29.5, t)); x = lerp(x, -9, w); d = lerp(lerp(-24, 6, sst(28.2, 29.4, t)), 11, w); u = lerp(u, 9, w); roll = lerp(PI, 0, w); if (w > 0.5) { o.up = 0; o.mood = 'happy'; } }
    const tall = L.tall ? 0.62 : 1; W(x * tall, u, d, P1); A.pal(dt, { x: P1[0], y: P1[1], z: P1[2], yaw, pitch, roll, glide: 1, flapping: 0, fold, legs, look: o.look, lookUp: o.up, jaw: o.jaw, mood: o.mood, shown: show }); o.x = x; o.u = u; o.d = d;
  }

  /* the words and the sounds, each at its second */
  function story(dt, t) {
    const pal = !!A.friend, k = T.kids[0]; once(0.5, () => { A.says(0, 'Look! No hands!', 2); }); once(1.75, () => { sound.play('squeak', { n: 3 }); });
    once(2.1, () => { P1[0] = S.x; P1[1] = S.y; P1[2] = S.z; A.tone(1250, 620, 1.5, 0.10, { type: 'triangle', attack: 0.1 }); A.tone(640, 250, 1.6, 0.040, { type: 'triangle', attack: 0.05, wait: 1.45 }); A.tone(260, 170, 0.8, 0.012, { type: 'triangle', wait: 2.6 }); });
    once(4.35, () => friendSays('Was that Pip?', 1.6)); once(TIP + 0.35, () => { A.snd.whoosh(null, 1.3); A.joy(0.6); }); once(FALL - 0.3, () => { SPK.music.play('battle'); A.rush(200, 900, 1.6, 0.35, { q: 0.5, attack: 0.5 }); }); once(FALL + 0.5, () => { sound.play('squeak', { n: 3 }); });
    once(12.1, () => { if (!kit.brave) A.says(1, 'My cheeks!', 1.8); }); once(FALL + 0.15, () => A.says(0, 'Catch me!', 1.4));
    once(M1, () => { W(L.x + 0.7, L.u + 6.2, L.d - 0.5, P1); fx.burst('star', P1, { size: 1.6, n: 14 }); sound.play('chime'); sound.play('crystal', { n: 4 }); A.says(0, 'Hi!', 1.1); A.joy(1); A.shake(0.2); }); once(M1 + 0.9, () => { sound.play('squeak', { n: 2 }); sound.play('squeak', { n: 3 }); });
    if (pal) { once(20.15, () => say(A.friend.name, 'What is behind me?', 1.2)); once(all[3].at, () => { W(7.5, 7, -2, P1); A.snd.bonk(P1); fx.burst('dust', P1, { size: 1.6 }); fx.burst('star', P1, { size: 1.2, n: 8 }); fx.burst('snow', P1, { size: 1.6 }); }); once(22.2, () => say(A.friend.name, 'I found a goat.', 1.7)); }
    for (const h of all) if (h.k === 'snow' && h.on && pal) once(h.at + 0.05, () => { A.wig(A.friend.d, h.at < 20 ? 1.9 : 3.5, 'hat'); W(bud.x, bud.u, bud.d - 1, P1); fx.burst('snow', P1, { size: 1.8, n: 12 }); });
    once(M2, () => { sound.play('pop', { n: 2 }); }); once(M2 + 0.95, () => { const h = dragon.spot(SPK.me, 'head').p; fx.burst('heart', h, { size: 1.1, n: 7 }); sound.play('heart'); }); once(M2 + 1.4, () => A.says(0, 'Again!', 1.2)); once(BUSH, () => { W(9.6, 4, -2, P1); A.snd.boing(P1); fx.burst('snow', P1, { size: 1.6 }); }); once(BUSH + 0.8, () => { A.tone(500, 1300, 0.5, 0.07, { type: 'triangle' }); A.tone(1300, 420, 1.1, 0.06, { type: 'triangle', wait: 0.5 }); });
    once(M3, () => { P1[0] = pip.wx || S.x; P1[1] = pip.wy || S.y; P1[2] = pip.wz || S.z; fx.burst('star', P1, { size: 1.5, n: 12 }); sound.play('chime'); }); once(M3 + 1.5, () => A.says(0, 'AGAIN!', 1.2)); once(M3 + 2.75, () => { T.talk({ name: 'Everybody', tribe: 'mud', baby: 1 }, 'NO!', 1.2); sound.play('squeak', { n: 0 }); sound.play('grunt', { n: 1, loud: 0.6 }); A.shake(0.4); });
    once(OPEN - 0.5, () => friendSays('Wings!', 1.2)); once(OPEN + 0.25, () => { sound.play('gust', { loud: 1 }); fx.burst('wind', [S.x, S.y, S.z], { size: 2.4 }); SPK.music.play('friends'); }); once(OPEN + 2.1, () => { P1[0] = S.x; P1[1] = wl(); P1[2] = S.z - 8; fx.burst('splash', P1, { size: 2.2, n: 26 }); sound.play('splash'); A.shake(0.4); A.joy(2); }); once(OPEN + 3.4, () => { A.joy(2); sound.play('squeak', { n: 3 }); });
    if (t > END - 0.8) T.cover(sst(END - 0.8, END - 0.1, t), 3); if (t > M3 + 2 && k && k.at === 'back') k.joy = Math.max(k.joy, t > OPEN + 1 ? 0.9 : 0.4);
  }
  /* the goat: on every ledge, always there already */
  function goat(t) {
    const g = L.goat; if (!g) return; let b = Math.abs(t - BUSH + 0.8) < 2.6 ? HOP : null; for (const h of all) if (h.goat && t < h.at + 1.6 && t > h.at - 4 && (h.on || !h.b) && h.dark < 0.5) { b = h; break; } g.shown = !!b; if (!b) return; const d = V * (b.at - t) - 0.8; W(b === HOP ? 9.6 : b.side * 5.6, b === HOP ? 0.6 : -1.5, d, P1); g.x = P1[0]; g.y = P1[1]; g.z = P1[2]; g.yaw = b.side > 0 ? 1.1 : -1.1; g.head = -0.5; g.pitch = 0.45; g.done = g.done && t > b.at - 3 ? g.done : false;
  }
  A.sparkFall = () => { const h = all[3], t = L.t; if (A.now !== act || t < h.at - 2.6 || t > h.at + 2.4) return null; const d = V * (h.at - t) + 4.5, k = sst(h.at + 1.7, h.at + 2.4, t); return W(9.2, -3.5, Math.max(d, 0) - 30 * k * k, [0, 0, 0]); };

  /* ================================================= the camera ================================================= */
  function look(dt, as) {
    const t = L.t, tall = as < 1; L.tall = tall; const a = sst(TIP + 0.2, FALL + 0.1, t), b = sst(OPEN + 0.1, OPEN + 2.0, t), e = bump(M2 - 0.35, M2 + 0.35, M2 + 1.45, M2 + 2.1, t); let fov = 56, k = 9;
    /* before: close, from the side and behind: Pip on the neck, then the wing he slides down, then the hole */
    base(carrier() ? L.side : 1 - L.side, Math.min(t, TIP + 0.6), P2); const u = sst(1.6, 2.9, t), v = sst(3.7, 5.0, t); P0[0] = P2[0] + lerp(lerp(4.6, 8.2, u), 0, v); P0[1] = P2[1] + lerp(lerp(4.8, 5.6, u), 9.5, v); P0[2] = P2[2] + lerp(lerp(3.4, 7.2, u), 15, v) * (tall ? 1.45 : 1); P1[0] = P2[0] + lerp(lerp(0.2, 3.4, u), 0, v); P1[1] = P2[1] + lerp(lerp(3.3, 1.8, u), 0.5, v); P1[2] = P2[2] + lerp(lerp(-1.8, -1.6, u), -9, v); fov = lerp(tall ? 60 : 48, 58, v);
    if (a > 0) { const wide = tall ? 1.30 : 1, m = bump(M3 - 1.2, M3 - 0.3, M3 + 2.2, M3 + 3.2, t), m1 = bump(M1 - 1.3, M1 - 0.2, M1 + 0.6, M1 + 1.8, t), m2 = Math.max(0.95 * m1, 0.7 * m), h = -15.5 * wide - 1.6 * L.pw + 6.0 * m2; W(L.x * 0.74, L.u * 0.62 + 4.4 - 2.4 * m, h, P2); W(L.x * 0.74, L.u * 0.62 + 4.4 - 2.4 * m, h + 22, P3); if (t < FALL) { W(L.x, L.u, 0, Q1); base(L.side, t, Q2); const q = 0.8; for (let i = 0; i < 3; i++) { P2[i] += (Q2[i] - Q1[i]) * q; P3[i] += (Q2[i] - Q1[i]) * q; } } for (let i = 0; i < 3; i++) { P0[i] = lerp(P0[i], P2[i], a); P1[i] = lerp(P1[i], P3[i], a); } fov = lerp(fov, (tall ? 72 : 60) + 7 * L.pw, a); }
    if (e > 0) { const h = dragon.spot(SPK.me, 'head').p; W(3.3, 4.0, -1.5, P2); W(0, 0, 0, P3); for (let i = 0; i < 3; i++) { P0[i] = lerp(P0[i], h[i] + P2[i] - P3[i], e); P2[i] = h[i]; } W(0.1, 0.55, -0.30, P2); for (let i = 0; i < 3; i++) P1[i] = lerp(P1[i], h[i] + P2[i] - P3[i], e); fov = lerp(fov, tall ? 64 : 40, e); k = lerp(9, 16, e); }
    { const c = bump(M3 - 1.0, M3 - 0.3, M3 + 0.75, M3 + 1.5, t); if (c > 0) { W(L.x + 9.4, L.u + 5.4, L.d - 3.2, P2); W(L.x + 1.4, L.u + 0.6, L.d + 1.6, P3); for (let i = 0; i < 3; i++) { P0[i] = lerp(P0[i], P2[i], c); P1[i] = lerp(P1[i], P3[i], c); } fov = lerp(fov, tall ? 70 : 52, c); } }
    if (b > 0) { P2[0] = S.x - L.vx * 0.10; P2[1] = Math.max(S.y + 4.2, wl() + 3); P2[2] = S.z + (tall ? 21 : 16.5); P3[0] = S.x; P3[1] = S.y + 1.4; P3[2] = S.z - 16; for (let i = 0; i < 3; i++) { P0[i] = lerp(P0[i], P2[i], b); P1[i] = lerp(P1[i], P3[i], b); } fov = lerp(fov, tall ? 66 : 58, b); k = 14; }
    return A.cam(dt, P0, P1, fov, clamp(-L.vx * 0.004, -0.06, 0.06) * a, k);
  }

  /* ================================================= handed over and drawn ================================================= */
  const Q0 = [0, 0, 0], WHITE = [1, 1, 1], PALE = [1.0, 0.97, 0.88], ICE = [0.75, 0.88, 1.0], WORM = [0.22, 1.0, 0.62], HT = []; for (let i = 0; i < 26; i++) { const r = Math.sqrt(hash(i, 1)) * 8.4, a = i * 2.4; HT.push([Math.cos(a) * r * 0.9, Math.sin(a) * r * 1.15, (hash(i, 2) - 0.5) * 13, 0.7 + 2.0 * Math.pow(hash(i, 4), 1.5)]); }
  const STREAK = Array.from({ length: 46 }, (_, i) => [hash(i, 11) * TAU, 5 + 11 * Math.sqrt(hash(i, 12)), hash(i, 13) * 150, 1.3 + hash(i, 14)]), PUFF = Array.from({ length: 5 }, (_, i) => [i * 2.2 + 0.5, 11 + 4 * hash(i, 22), i * 46, 7 + 3 * hash(i, 23)]), WORMS = Array.from({ length: 56 }, (_, i) => [PI * 1.5 + (hash(i >> 3, 31) - 0.5) * 1.9 + (hash(i, 32) - 0.5) * 0.5, hash(i >> 3, 33) * 180 + hash(i, 34) * 14, 0.22 + 0.25 * hash(i, 35)]);
  function ready() {
    if (!built) return; n = 0; const t = A.t, sp = runs(t), s = run(t), inside = sst(TIP + 0.5, FALL, t) * sst(OPEN + 0.5, OPEN - 0.6, t);
    for (const h of all) { if (!h.on || h.k !== 'snow' && !h.goat && false) continue; const q = h.at - t; if (h.k === 'snow' && q < 0.75 && q > -2.4) { const d = -q * 33 + (q < 0 ? 6 * q * q : 0); for (let i = 0; i < HT.length; i++) { const o = HT[i]; W(h.side * 8.8 + o[0], o[1], d + o[2], Q0); M.lump.put(Q0[0], Q0[1], Q0[2], o[3], t * 2 + i, i, t * 3, null, WHITE, 0.02); if (i < 7) put(Q0[0], Q0[1], Q0[2], 4.6 + i * 0.3, 0, 0, 0, 2, MOON, 0.5, 0.5); } }
      if (h.k === 'ledge' && q < 4.5 && q > -1.2 && h.dark < 0.5) { for (let i = 0; i < 3; i++) { W(h.side * (9.5 + 2.4 * i), -9 + 8.5 * i, V * q - 0.9, Q0); M.bush.put(Q0[0], Q0[1], Q0[2], 1.5 - 0.2 * i, i * 2, 0.26, 0, null, WHITE, 0); } } }
    { const q = BUSH - t; if (q < 4 && q > -1.6) { W(9.8, 4, V * q - 0.4 - 0.9 * (q < 0 ? Math.sin(q * -18) * Math.exp(q * 3) : 0), Q0); M.bush.put(Q0[0], Q0[1], Q0[2], 1.8, 0, 0.26, 0, null, WHITE, 0.04); } }
    if (inside > 0) {
      for (const o of STREAK) { const d = 125 - ((s * o[3] + o[2]) % 150), len = (2 + 5.5 * sp + 5 * L.pw); W(Math.sin(o[0]) * o[1] + L.x * 0.5, Math.cos(o[0]) * o[1] + 2, d, Q0); put(Q0[0], Q0[1], Q0[2], 0.055, 0, D1 * len, D2 * len, 1, ICE, 1, inside * (0.26 + 0.3 * L.pw) * sst(125, 80, d) * sst(-24, -10, d)); }
      for (const o of PUFF) { const d = 170 - ((s * 1.06 + o[2]) % 230); if (d < -30) continue; const a = o[0] + Math.floor((s * 1.06 + o[2]) / 230) * 1.7; W(Math.sin(a) * o[1], Math.cos(a) * o[1] + 3, d, Q0); put(Q0[0], Q0[1], Q0[2], o[3], 0, 0, 0, 2, MOON, 0.55, inside * 0.55 * sst(170, 110, d) * sst(-16, -4, d)); }
      for (const o of WORMS) { let d = 175 - ((s + o[1]) % 200); if (d < -20) continue; W(Math.sin(o[0]) * 15.8, -Math.cos(o[0]) * 15.8, d, Q0); put(Q0[0], Q0[1], Q0[2], o[2] * (1 + d * 0.012), 0, 0, 0, 0, WORM, 1.1, inside * sst(175, 90, d) * (0.65 + 0.3 * Math.sin(t * 3 + o[1]))); }
      const left = STOP - s, lk = sst(26, 38, t); if (t > 28) { const g = sst(28, 38.0, t); W(0, 0, Math.min(140 - 40 * g, left + 8), Q0); put(Q0[0], Q0[1], Q0[2], 6 + 34 * g, 0, 0, 0, 5, MOON, 0.55, 0.75 * g * inside * sst(37.9, 37.2, t)); }
      { const w = bump(FALL + 1.5, FALL + 3, 23, 24, t) + bump(27, 28.5, 36, 38, t); W(12.6, 8.6, 50, Q0); put(Q0[0], Q0[1], Q0[2], 1.7, 0, D1 * 78, D2 * 78, 4, ICE, 0.55, 0.65 * w * inside); }
      W(0, 0, Math.min(150 - 30 * lk, left + 7), Q0); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (1.2 + 5.2 * lk) * Math.sqrt(i / 9), tw = 0.5 + 0.5 * Math.sin(t * (5 + i % 3) + i * 2); put(Q0[0] + Math.sin(a) * r, Q0[1] - Math.cos(a) * r * U1, Q0[2] - Math.cos(a) * r, 1.0 + 1.5 * tw + 2.2 * lk, 0, 0, 0, 0, MOON, 0.9, inside * (0.25 + 0.45 * tw)); }
      if (pip.ring > 0.02 && t > FALL - 0.4) { const r = pip.ring, z = 4.6 + 0.3 * Math.sin(t * 4); put(pip.wx, pip.wy, pip.wz, z, 0, 0, 0, 3, GOLD, 0.9, 0.75 * r * inside); put(pip.wx, pip.wy, pip.wz, z * 1.9, 0, 0, 0, 5, GOLD, 0.5, 0.45 * r * inside); }
    }
    /* what comes from above for the friend: shown only to whoever may see it */
    for (const h of all) { if (h.k !== 'snow' || !h.on || t > h.at + 0.2 || t < h.at - 3.3 || !(A.duo && A.sees(h.c) || A.seer)) continue; const k = sst(h.at - 3.3, h.at - 2.8, t) * (0.65 + 0.35 * Math.sin(t * 9)); let x = h.side * 8, u = 0; for (let i = 0; i < 5; i++) { const q = ((t * 1.6 + i / 5) % 1), r = 8.5 - 1.5 * q; W(x, u, -13 + 15 * q, Q0); put(Q0[0], Q0[1], Q0[2], r, 0, 0, 0, 3, VIOLET, 1.1, 0.55 * k * Math.sin(PI * q)); } W(x, u, -2, Q0); put(Q0[0], Q0[1], Q0[2], 9, 0, 0, 0, 0, VIOLET, 0.8, 0.30 * k); }
    /* on the easy way: soft gold light where it is good to be */
    if (coming && !kit.brave && A.mine(coming.c) && coming.c.said && t < coming.at) { const g = wayOut(coming), k = sst(coming.at - 2.6, coming.at - 2.2, t); for (let i = 0; i < 6; i++) { const q = (t * 1.1 + i / 6) % 1; W(lerp(L.x, 8 * g, q), L.u * (1 - q) + 1.2 * Math.sin(q * PI), 0.8, Q0); put(Q0[0], Q0[1], Q0[2], 0.45 + 0.35 * q, 0, 0, 0, 0, GOLD, 0.9, k * 0.8 * Math.sin(PI * q)); } W(8 * g, 0, 1, Q0); put(Q0[0], Q0[1], Q0[2], 4.6, 0, 0, 0, 5, GOLD, 0.6, 0.55 * k); }
    if (t > OPEN + 0.5 || t < FALL) { const o = t < FALL ? LA : LC, k = t < FALL ? 1 : sst(OPEN + 0.5, OPEN + 1.5, t); Q0[0] = SPK.cam[0] + o[0] * 1200; Q0[1] = SPK.cam[1] + o[1] * 1200; Q0[2] = SPK.cam[2] + o[2] * 1200; put(Q0[0], Q0[1], Q0[2], 62, 0, 0, 0, 6, PALE, 1, 0.98 * k); put(Q0[0], Q0[1], Q0[2], 330, 0, 0, 0, 5, MOON, 0.5, 0.35 * k); }
    /* the wing tips draw lines over the lake; whoever falls does so in the air */
    if (t > OPEN + 1.2) { const k = sst(OPEN + 1.4, OPEN + 2.2, t), c = Math.cos(S.roll), q = Math.sin(S.roll); for (let e = -1; e < 2; e += 2) for (let i = 0; i < 4; i++) { put(S.x + e * 6.1 * c + e * 0.35 * i, wl() + 0.12, S.z + 6 + 9 * i, 0.32 + 0.28 * i, 0, 0, 5.5, 1, ICE, 1.2, k * (0.62 - 0.13 * i)); } for (let e = -1; e < 2; e += 2) put(S.x + e * 6.2 * c, S.y + 1.3 + e * 6.2 * q, S.z + 5.5, 0.07, 0, 0, 5, 1, WHITE, 0.8, 0.5 * k); }
    shown = n; if (n) { turn = (turn + 1) % 3; gl.bindBuffer(gl.ARRAY_BUFFER, db[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * 12); }
  }
  const setO = (P, x, y, z) => gl.uniform3f(P.u('uO'), x - SPK.cam[0], y - SPK.cam[1], z - SPK.cam[2]), mesh = (m, k) => { gl.bindVertexArray(m.a); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, k || 1); };
  function draw() {
    if (!built || SPK.pass === 'shadow') return; const t = A.t, s = run(t); gl.disable(gl.CULL_FACE);
    {
      SPK.use(rockP); const m = SPK.land.mats(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.alb); gl.uniform1i(rockP.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.nrm); gl.uniform1i(rockP.u('uN'), 2); SPK.bindNoise(rockP, 4); gl.uniformMatrix3fv(rockP.u('uM'), false, LEAN); gl.uniform4f(rockP.u('uShaft'), 1, 0, 0, 0);
      gl.uniform1f(rockP.u('uPer'), 0); for (const h of all) { const d = V * (h.at - t); if (h.k !== 'ledge' || !h.on || d > 230 || d < -60 || h.dark > 0.98) continue; const seen = A.duo && !A.mine(h.c) && t < h.at ? sst(h.at - 3.6, h.at - 3, t) * (0.7 + 0.3 * Math.sin(t * 9)) : 0; gl.uniform2f(rockP.u('uK'), h.dark, seen); W(0, 0, d, P3); setO(rockP, P3[0], P3[1], P3[2]); mesh(M.shelf[h.side > 0 ? 1 : 0]); }
      if (Math.abs(BUSH - t) < 4) { gl.uniform2f(rockP.u('uK'), 0, 0); W(6.6, 0, V * (BUSH - t), P3); setO(rockP, P3[0], P3[1], P3[2]); mesh(M.shelf[1]); }
      if (t < OPEN + 2.6) { gl.uniform2f(rockP.u('uK'), 0, 0); const top = TOP - s, k = Math.max(0, Math.floor((-70 - top) / PER)), last = Math.min(LONG, Math.floor((245 - top) / PER) + 1); if (last > k) { W(0, 0, top + k * PER, P3); setO(rockP, P3[0], P3[1], P3[2]); gl.uniform1f(rockP.u('uPer'), PER); mesh(M.tube, last - k); } }
      if (t > OPEN - 2) { gl.uniformMatrix3fv(rockP.u('uM'), false, IDENT); gl.uniform1f(rockP.u('uPer'), 0); gl.uniform4f(rockP.u('uShaft'), 0, 0, 0, 0); gl.uniform2f(rockP.u('uK'), 0, 0); const y = O[1] - (STOP - s) * 0.9659 - 11.6; setO(rockP, O[0], y, O[2] - 90); mesh(M.hills); SPK.use(seaP); SPK.bindNoise(seaP, 4); gl.uniform1f(seaP.u('uPool'), sst(OPEN + 1.6, OPEN + 0.2, t)); gl.uniformMatrix3fv(seaP.u('uM'), false, IDENT); gl.uniform1f(seaP.u('uPer'), 0); setO(seaP, O[0], y, O[2] - 90); mesh(M.lake); }
    }
    if (t < FALL + 0.8) { SPK.use(cloudP); SPK.bindNoise(cloudP, 4); gl.uniformMatrix3fv(cloudP.u('uM'), false, IDENT); gl.uniform1f(cloudP.u('uPer'), 0); W(0, 0, SEA0 - s, P3); setO(cloudP, P3[0], P3[1] + 1, P3[2]); mesh(M.cloud); }
    gl.bindVertexArray(null); gl.enable(gl.CULL_FACE);
  }
  function clear() {
    if (!built || !shown) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); SPK.use(dotP); SPK.bindNoise(dotP, 4); const y = SPK.yaw, p = SPK.pitch; gl.uniform3f(dotP.u('uRt'), Math.cos(y), 0, -Math.sin(y)); gl.uniform3f(dotP.u('uUp'), Math.sin(y) * Math.sin(p), Math.cos(p), Math.cos(y) * Math.sin(p)); gl.bindVertexArray(dv[turn]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shown); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }

  const act = { secs: END, from: 2, floor: () => A.base[1] - 140, prepare: steps, start, stop, casts: false,
    step(dt, t) { L.prev = t < 0.01 ? -1 : L.t; L.t = t; me(dt, t); pose(dt, t); goat(t); story(dt, t); friend(dt, t); pipStep(dt, t); chain(t); }, look, ready, draw, clear, alone() { for (const h of all) h.c.sent = false; } };
  A.add('fall', act);
})();
/* ===== Act: the gorge, and THE ROCK AS BIG AS A HOUSE =====
   "In here we are safe!" A narrow, high, quiet gorge. Then a rock comes round the bend behind you that fills it from wall to wall. Three times something bars the way that is much too strong for you, but not
   for the rock: wait ... wait ... NOW! DOWN! and it hops over your nose and opens the way.
   Everything here follows from the clock t only: how far you are (U), where the rock is (rockAt), what lies across the way and when. So two iPads always show the same gorge, and nobody can fall behind.
      0  dark, then the gorge. "In here we are safe!"          4.8 an arch: DOWN          7.8 a fallen trunk: UP          8.4 "There is a rock."          12.9 DOWN
     18  the first bar (a huge tree)          21 "Bigger rock."          23.7 UP          25.5 the fork: it goes right, you go left. Silence. "It is gone." "Good night."
     29.9 it breaks out of the wall          32.7 DOWN          37 the second bar (ice)          43.8 the third (snow)          47 a dead end          50 it stops. Tock.
     52  the goat's bell          54 bonk          55.5 "Again!"          56 the crack runs up the wall. "Oh. Bigger." ===== */
(function () {
  'use strict';
  const SPK = window.SPK, A = SPK.a5, kit = SPK.kit, { S, fly, fx, sound, dragon, clamp, ease, sst, turnTo } = kit, T = SPK.chapters[5].lend, lerp = T.lerp, PI = Math.PI, TAU = PI * 2, rocks = SPK.rocks, V3 = SPK.v3;
  const SECS = 59.4, Y0 = A.base[1] - 7, BIG = 9.6, FLY = 7, can = n => typeof rocks[n] === 'function';
  const ARCH = 4.8, TRUNK = 7.8, FORK = 25.5, BURST = 29.9, BARS = [18, 37, 43.8], AHEAD = 21, TURN = 47, STOP = 50.1, BELL = 51.6, DROP = 52.5, BONK = 54.1, AGAIN = 55.6, CRACK = 56.0;

  /* ================================================= the way ================================================= */
  /* how fast you fly at which second; and from that how far you are */
  const PACE = [0, 9, 5, 10, 8.2, 11.5, 11, 13.5, 13.2, 14, 14.6, 0.7, 18.8, 0.7, 19.7, 17, 22, 15, 25.5, 14, 27, 9, 29.8, 8, 30.5, 18, 32.6, 15, 33.6, 0.7, 37.8, 0.7, 38.7, 17, 39.6, 14, 40.5, 0.7, 44.6, 0.7, 45.4, 19, 46.6, 20, 47.4, 17, 48.4, 0, 99, 0];
  const line = (K, t) => { let i = 0; while (i < K.length - 4 && K[i + 2] <= t) i += 2; return K[i + 1] + (K[i + 3] - K[i + 1]) * clamp((t - K[i]) / (K[i + 2] - K[i]), 0, 1); };
  const TB = new Float64Array(3100); for (let i = 1; i < TB.length; i++) TB[i] = TB[i - 1] + line(PACE, (i - 0.5) / 50) / 50;
  const U = t => { const q = clamp(t * 50, 0, TB.length - 1.001), i = q | 0; return TB[i] + (TB[i + 1] - TB[i]) * (q - i); };
  const END = U(SECS), MID = END - 7, ROUND = 22, UF = U(FORK), MOUTH = [UF - 11, UF + 12];   // (MID: the middle of the round shaft at the end; UF: the fork)
  /* the gorge winds: a point for every step. Where the fork is it bends to the left; a last sharp bend before the end */
  const N0 = 60, NP = Math.ceil(END + N0 + 60), PX = new Float64Array(NP), PZ = new Float64Array(NP), PA = new Float64Array(NP);
  { let a = 0; const bend = u => (0.60 * TAU / 150 * Math.cos((u - UF) * TAU / 150) + 0.16 * TAU / 67 * Math.cos((u - UF) * TAU / 67)) * (1 - sst(MID - 92, MID - 72, u)) + 1.2 / 42 * sst(MID - 78, MID - 64, u) * sst(MID - 22, MID - 36, u); for (let i = 1; i < NP; i++) { a += bend(i - 0.5 - N0); PA[i] = a; PX[i] = PX[i - 1] - Math.sin(a); PZ[i] = PZ[i - 1] - Math.cos(a); } const ox = PX[N0], oz = PZ[N0], oa = PA[N0], c = Math.cos(oa), s = Math.sin(oa); for (let i = 0; i < NP; i++) { const x = PX[i] - ox, z = PZ[i] - oz; PX[i] = A.base[0] + x * c - z * s; PZ[i] = A.base[2] + x * s + z * c; PA[i] -= oa; } }
  const at = (u, o) => { const q = clamp(u + N0, 0, NP - 1.001), i = q | 0, f = q - i; o.x = PX[i] + (PX[i + 1] - PX[i]) * f; o.z = PZ[i] + (PZ[i + 1] - PZ[i]) * f; o.a = PA[i] + (PA[i + 1] - PA[i]) * f; return o; };
  const spot = () => ({ x: 0, z: 0, a: 0 }), W = spot(), W2 = spot(), W3 = spot(), p3 = (u, side, h, o) => { at(u, W3); o[0] = W3.x + Math.cos(W3.a) * side; o[1] = Y0 + h; o[2] = W3.z - Math.sin(W3.a) * side; return o; };
  /* the branch to the right: from the mouth in the wall round a corner */
  const BL = 74, BX = new Float64Array(BL + 1), BZ = new Float64Array(BL + 1), BA = new Float64Array(BL + 1);
  { const q = p3(UF + 0.5, 9.5, 0, [0, 0, 0]); let a = W3.a - PI / 2; BX[0] = q[0]; BZ[0] = q[2]; BA[0] = a; for (let i = 1; i <= BL; i++) { a += i < 24 ? 0.95 / 24 : i < 60 ? -1.5 / 36 : 0; BA[i] = a; BX[i] = BX[i - 1] - Math.sin(a); BZ[i] = BZ[i - 1] - Math.cos(a); } }

  /* ================================================= what lies across it ================================================= */
  /* at: second; go; kind; more: only for the brave. Ahead of you it is seen by whoever looks ahead, and shouted to whoever looks back */
  const LIST = [{ at: ARCH, go: 'down', kind: 'arch' }, { at: TRUNK, go: 'up', kind: 'trunk' }, { at: 12.9, go: 'down', kind: 'teeth' }, { at: 21.9, go: 'down', kind: 'arch', more: 1 }, { at: 23.7, go: 'up', kind: 'trunk' }, { at: 32.7, go: 'down', kind: 'teeth', slow: 1 }, { at: 39.8, go: 'down', kind: 'teeth', more: 1 }];
  for (const h of LIST) h.u = U(h.at); const WALLS = BARS.map((t, i) => ({ t, u: U(t) + AHEAD, i }));

  /* ================================================= the rock ================================================= */
  /* how far before (+) or behind (-) you it is, at which second. Out of sight it takes a short cut, and is behind you again */
  const PASS = [-3.4, -62, -2.5, -46, -1.5, -27, -0.85, -14, -0.35, -4.5, 0.22, 2.6, 0.42, 6.5, 0.85, AHEAD, 1.6, 40, 2.2, 60], pass = (l, t) => { for (let i = 0; i < PASS.length; i += 2) l.push(t + PASS[i], PASS[i + 1]); return l; };
  const ROLL = [pass([8.2, -72, 9.2, -48, 10.6, -36, 12.4, -44], BARS[0]), [20.2, -76, 21.6, -46, 24, -32, 25.4, -25, 26.4, -9, 27.0, 11, 27.8, 40], pass([BURST - 0.1, -18, 30.6, -19, 31.4, -23, 32.4, -34], BARS[1]), pass([39.6, -72], BARS[2]), [47.2, -76, 48.2, -44, 49.1, -26, 49.7, -18.6, STOP, -16.2, STOP + 0.4, -16.0, 99, -16.0]];
  const TURNED = [BARS[0], 24, BARS[1], BARS[2], 99], FACE = [PI / 2, 0, PI / 2, PI / 2, 0];   // (its sleepy face looks down at you when it passes over you, and straight at you when it stops)
  const RK = { on: false, x: 0, y: 0, z: 0, yaw: 0, roll: 0, u: 0, rel: -99, seg: -1, v: 0, tip: 0 };
  function soft(K, t) { let i = 0; while (i < K.length - 4 && K[i + 2] <= t) i += 2; const a = K[i], b = K[i + 2], h = b - a, p = K[i + 1], q = K[i + 3], m = (q - p) / h, l = i > 0 ? (p - K[i - 1]) / (a - K[i - 2]) : m, r = i < K.length - 4 ? (K[i + 5] - q) / (K[i + 4] - b) : m, m0 = l * m <= 0 ? 0 : 2 * l * m / (l + m), m1 = r * m <= 0 ? 0 : 2 * r * m / (r + m), s = clamp((t - a) / h, 0, 1), s2 = s * s, s3 = s2 * s; return p * (2 * s3 - 3 * s2 + 1) + q * (3 * s2 - 2 * s3) + h * (m0 * (s3 - 2 * s2 + s) + m1 * (s3 - s2)); }
  function rockAt(t, o) {
    let g = -1; for (let i = 0; i < ROLL.length; i++) if (t >= ROLL[i][0] && t <= ROLL[i][ROLL[i].length - 2]) g = i; o.on = g >= 0; o.seg = g; if (g < 0) { o.rel = -99; return o; }
    const rel = soft(ROLL[g], t), r = U(t) + rel, tt = Math.min(TURNED[g], t > 60 ? t : 99), r1 = tt > 60 ? END - 16 : U(tt) + soft(ROLL[g], tt); o.rel = rel; o.u = r; o.roll = (r - r1) / BIG + FACE[g]; let side = 0, y = BIG * 0.985; at(r, W2); o.yaw = W2.a;
    if (g === 1 && r > UF - 14) {   // (into the branch: a curve from the middle of the gorge through the mouth)
      const k = r - UF + 14, q = 18; if (k < q) { const e = k / q, a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e; at(UF - 14, W2); at(UF - 3, W3); o.x = W2.x * a + W3.x * b + BX[1] * c; o.z = W2.z * a + W3.z * b + BZ[1] * c; o.yaw = W2.a + (BA[1] - W2.a) * e; } else { const i = Math.min(BL, Math.round(k - q + 1)); const f = clamp(k - q + 1, 0, BL - 1.01), j = f | 0; o.x = lerp(BX[j], BX[j + 1], f - j); o.z = lerp(BZ[j], BZ[j + 1], f - j); o.yaw = BA[i]; if (i > 60) o.on = false; }
    } else { if (g === 2) { const k = sst(BURST - 0.1, BURST + 0.75, t); side = 25 * (1 - k); y += 3 * Math.sin(k * PI); } o.x = W2.x + Math.cos(W2.a) * side; o.z = W2.z - Math.sin(W2.a) * side; }
    if (g !== 4 && g !== 1) { const T0 = g === 0 ? BARS[0] : g === 2 ? BARS[1] : BARS[2]; if (t > T0 - 3) y += 4.3 * sst(-36, -20, rel) * (1 - 0.7 * sst(6, AHEAD, rel)); }   // (the hop)
    y += 0.5 * Math.abs(Math.sin(r * 0.21)) * (g === 4 ? sst(-18, -40, rel) : 1); o.tip = 0; if (g === 4) { const w = t - STOP; if (w > 0) o.tip = 0.075 * Math.exp(-w * 1.7) * Math.sin(w * 9); o.roll += o.tip; } o.y = Y0 + y; o.v = 1; return o;
  }

  /* ================================================= making the shapes ================================================= */
  const hh = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const nz = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), q = (i, j, k) => hh(X + i, Y + j, Z + k); return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w); };
  /* what a point is made of */
  const ROCK = 0, FLOOR = 1, WOOD = 2, ICE = 3, SNOW = 4, CLEFT = 5;
  function Mesh() { this.p = []; this.n = []; this.f = []; this.u = []; this.k = []; this.i = []; this.c = 0; }
  Mesh.prototype = {
    pt(p, u, v, kind, ice, ao, x, fix) { this.p.push(p[0], p[1], p[2]); this.n.push(0, 0, 0); this.f.push(fix || 0); this.u.push(u, v); this.k.push(kind, ice || 0, ao === undefined ? 1 : ao, x || 0); return this.c++; },
    /* a cloth of rows x cols points; f(row, col) lays one point down. `up`: a direction towards which it must look, at point (0, 0) of it. skip(row, col): a hole */
    cloth(rows, cols, f, wrap, skip, turn) { const k0 = this.c, out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) f(r, c); const m = wrap ? cols : cols - 1; for (let r = 0; r < rows - 1; r++) { for (let c = 0; c < m; c++) { if (skip && skip(r, c)) continue; const a = k0 + r * cols + c, b = k0 + r * cols + (c + 1) % cols, d = a + cols, e = b + cols; if (turn) this.i.push(a, b, d, b, e, d); else this.i.push(a, d, b, b, d, e); } out.push(this.i.length); } return out; },
    ends() { const P = this.p, N = this.n, I = this.i; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } } for (let k = 0; k < this.c; k++) { const f = this.f[k]; if (f) { N[k * 3] = f[0]; N[k * 3 + 1] = f[1]; N[k * 3 + 2] = f[2]; } const l = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N[k * 3 + e] /= l; } },
    tube(P, n, kind, ao) { const k0 = this.c; P.forEach((p, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], d = V3.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = V3.norm(V3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = V3.cross(u, d); for (let i = 0; i < n; i++) { const e = i / n * TAU, r = p[3] * (kind === WOOD ? 1 + 0.10 * Math.sin(i * 2.4 + j * 0.7) : 1), x = Math.cos(e) * r, y = Math.sin(e) * r; this.pt([p[0] + u[0] * x + w[0] * y, p[1] + u[1] * x + w[1] * y, p[2] + u[2] * x + w[2] * y], i / n * 6, j * 1.4, kind, 0, ao === undefined ? 1 : ao, hh(j, i, 3)); } }); for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = k0 + j * n + i, b = k0 + j * n + (i + 1) % n; this.i.push(a, a + n, b, b, a + n, b + n); } },
    spike(p, r, l, lean) { const n = 5, k0 = this.c; for (let i = 0; i < n; i++) { const e = i / n * TAU; this.pt([p[0] + Math.cos(e) * r, p[1] + 0.5, p[2] + Math.sin(e) * r], i, 0, ICE, 1, 0.8, 0.2); } const e = this.pt([p[0] + (lean || 0), p[1] - l, p[2]], 0, l, ICE, 1, 1, 0.9); for (let i = 0; i < n; i++) this.i.push(k0 + i, k0 + (i + 1) % n, e); },
  };
  /* the wall from its foot to its rim: [how high, how far out]. Four ledges on which snow lies, each with a lip that hangs over */
  const PROF = [[0, 0, 0.5], [0.6, 0.5, 0.55], [1.6, 1.3, 0.65], [3.2, 1.9, 0.8], [5, 2.4, 0.9], [7, 2.8, 0.85], [8.6, 2.6, 0.55], [9.6, 1.5, 0.8], [10.0, 1.6, 1], [10.3, 3.2, 0.85], [12, 3.6, 0.95], [14.5, 3.4, 1], [17, 2.8, 0.8], [18.5, 1.4, 0.75], [19.1, 1.5, 1], [19.4, 3.1, 0.85], [22, 3.0, 1], [25, 2.2, 0.9], [27.4, 0.7, 0.75], [28.2, 0.6, 1], [28.6, 2.6, 0.85], [31, 3.1, 1], [34, 3.6, 0.95], [37, 3.2, 0.8], [37.7, 3.0, 1], [38.1, 5.2, 0.9], [42, 6.2, 1], [46, 7.4, 1], [50, 9, 1], [50.6, 16, 1]];
  const ARC = [0]; for (let i = 1; i < PROF.length; i++) ARC.push(ARC[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]) + (i < 5 ? 0.6 : 0)); const NW = PROF.length, NF = 11, COLS = NW * 2 + NF;
  /* one point of a wall: b: its foot, d: outwards (unit). Everything uneven in it follows from the place itself, so that pieces which meet fit */
  const wp = [0, 0, 0]; let wIce = 0; function wallAt(bx, bz, dx, dz, j, o) {
    const [h0, o0] = PROF[j], lift = j > 5 ? (nz(bx * 0.035, 3.3, bz * 0.035) - 0.5) * 7 * sst(5, 14, h0) : 0, h = h0 + lift, big = (nz(bx * 0.075 + 40, h * 0.05, bz * 0.075) - 0.5) * 6.5 * sst(0, 9, h0), small = (nz(bx * 0.24, h * 0.22, bz * 0.24 + 9) - 0.5) * 2.3 * sst(0, 3, h0), ice = sst(0.60, 0.72, nz(bx * 0.075 + 11, h * 0.018, bz * 0.075 + 5)) * sst(40, 30, h0), q = o0 + big + small - ice * (0.9 + 0.7 * Math.sin((bx * dz - bz * dx) * 1.7));
    wIce = ice; const out = j === 0 ? 0 : Math.max(q, -0.6 + 0.10 * h0 * (h0 < 12 ? 1 : 0)); o[0] = bx + dx * out; o[1] = Y0 + h; o[2] = bz + dz * out; return o;
  }
  const hollow = (u, s) => { let d = 0; for (const w of WALLS) d = Math.max(d, sst(13, 7.5, Math.abs(u - w.u + AHEAD - 0.5))); return -3.5 * d * sst(1, 0.72, Math.abs(s)); };
  let M = null, wallN = [], bits = {}; const RINGS = [];
  function rings() { for (let u = -56; u < MID - 21; u += 1.6) RINGS.push({ u, phi: 0 }); const a0 = Math.asin(9.5 / ROUND); for (let i = 0; i <= 26; i++) RINGS.push({ u: MID, phi: a0 + (PI - a0) * i / 26 }); }
  function foot(r, side, o) {   // (where the wall begins, and which way is outwards: o = [x, z, dx, dz])
    at(r.u, W); const c = Math.cos(W.a), s = -Math.sin(W.a); if (!r.phi) { const w = 9.5 * sst(-56, -46, r.u) + 0.2; o[0] = W.x + c * side * w; o[1] = W.z + s * side * w; o[2] = c * side; o[3] = s * side; return o; }
    const e = Math.sin(r.phi) * side, f = -Math.cos(r.phi); o[2] = c * e + s * f; o[3] = s * e - c * f; o[0] = W.x + o[2] * ROUND; o[1] = W.z + o[3] * ROUND; return o;
  }
  const FL = [0, 0, 0, 0], FR = [0, 0, 0, 0];
  function strip(list, feet, skip, uOf, floorY) {
    let v = 0; const base = M.c; return M.cloth(list.length, COLS, (r, c) => {
      if (c === 0) { feet(list[r], -1, FL); feet(list[r], 1, FR); v = uOf(list[r]); } const left = c < NW, right = c >= NW + NF;
      if (left || right) { const j = left ? NW - 1 - c : c - NW - NF, F = left ? FL : FR; wallAt(F[0], F[1], F[2], F[3], j, wp); M.pt(wp, v, ARC[j], ROCK, wIce, PROF[j][2], 0); }
      else { const e = (c - NW) / (NF - 1), x = lerp(FL[0], FR[0], e), z = lerp(FL[1], FR[1], e), s = e * 2 - 1, w = Math.hypot(FR[0] - FL[0], FR[1] - FL[1]) / 2, dip = floorY ? floorY(list[r], s) : 0; wp[0] = x; wp[1] = Y0 + dip + (nz(x * 0.3, 1, z * 0.3) - 0.5) * 0.25 + 0.5 * sst(0.75, 1, Math.abs(s)); wp[2] = z; const l = Math.hypot(FR[0] - FL[0], FR[1] - FL[1]) || 1; M.pt(wp, s * w, v, FLOOR, 0, (0.55 + 0.45 * sst(1, 0.7, Math.abs(s))) * (1 + dip * 0.12), clamp(-dip / 4, 0, 1), [(FR[0] - FL[0]) / l, 0.0001, (FR[1] - FL[1]) / l]); }
    }, false, skip, true) && base;
  }
  /* a line from one wall to the other at u */
  const cross = (u, s, h) => p3(u, s, h, [0, 0, 0]);
  function arch(u, low, high, thick, seed) {   // (a bridge of rock that the water has left)
    const n = 15, m = 16; M.cloth(n, m, (r, c) => { const s = lerp(-17, 17, r / (n - 1)), e = c / m * TAU, q = s / 12, lo = low - 2.6 * q * q + 0.6, hi = high + 1.2 * q * q, sx = Math.cos(e), sy = Math.sin(e), f = 1 / Math.pow(Math.pow(Math.abs(sx), 3) + Math.pow(Math.abs(sy), 3) + 1e-6, 1 / 3), x = u + sx * f * thick * (1 + 0.3 * q * q), y = lerp(lo, hi, 0.5 + 0.5 * sy * f), p = cross(x, s, y), k = (nz(p[0] * 0.33 + seed, p[1] * 0.33, p[2] * 0.33) - 0.5) * 2.2; p[1] += k * (sy < -0.3 ? 0.35 : 1); at(x, W); p[0] -= Math.sin(W.a) * sx * k; p[2] -= Math.cos(W.a) * sx * k; M.pt(p, s, c * 1.3, ROCK, 0, sy < -0.5 ? 0.6 : 1, 0); }, true);
  }
  function teeth(u, y, low, seed) { for (let i = 0; i < 17; i++) { const s = -10.5 + 21 * i / 16 + (hh(i, seed, 1) - 0.5), l = (y - low) * (0.62 + 0.38 * hh(i, seed, 2)) * (Math.abs(s) > 7 ? 1.15 : 1); M.spike(cross(u + (hh(i, seed, 3) - 0.5) * 3, s, y), 0.42 + 0.4 * hh(i, seed, 4), l); } }
  function trunk(u, r, y, seed) {
    const P = []; for (let i = 0; i <= 14; i++) { const s = lerp(-17, 17, i / 14), p = cross(u + 1.2 * Math.sin(i * 0.5 + seed), s, y - s * 0.09 + 0.5 * Math.sin(i * 0.9 + seed)); p.push(r * (1.15 - 0.022 * i)); P.push(p); } M.tube(P, 11, WOOD);
    for (let i = 0; i < 9; i++) { const s = -9.5 + 2.4 * i, down = i % 3 !== 1, a = cross(u, s, y - s * 0.09), b = cross(u + (hh(i, seed, 7) - 0.5) * 4, s + (hh(i, seed, 8) - 0.5) * 4, down ? y - r - 2.8 - 2 * hh(i, seed, 9) : y + r + 1.2), c = cross(u + (hh(i, seed, 5) - 0.5) * 6, s + (hh(i, seed, 6) - 0.5) * 7, down ? 0.4 : y + r + 1.9); a.push(0.55); b.push(0.38); c.push(0.12); M.tube([a, b, c], 5, WOOD, 0.8); } for (let i = 0; i < 9; i++) M.spike(cross(u - 0.4, -10 + i * 2.4 + hh(i, seed, 11), y - r * 0.8), 0.16, 1 + 1.4 * hh(i, seed, 12));
  }
  function bigTree(u) {
    const P = []; for (let i = 0; i <= 12; i++) { const s = lerp(-15, 15, i / 12), p = cross(u + 2 * Math.sin(i * 0.4), s, 7.5 + s * 0.12); p.push(5.4 - 0.16 * i); P.push(p); } M.tube(P, 16, WOOD); const P2 = []; for (let i = 0; i <= 10; i++) { const s = lerp(15, -15, i / 10), p = cross(u - 2.5 + 0.3 * i, s, 15.5 - s * 0.35 - 0.2 * i); p.push(2.4 - 0.11 * i); P2.push(p); } M.tube(P2, 10, WOOD);
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + hh(i, 1, 1), r = 7 + 5 * hh(i, 2, 1), c0 = cross(u - 2, -7, 8), c1 = cross(u - 4 - hh(i, 3, 1), -6.5 + Math.cos(a) * r * 0.5, 8 + Math.sin(a) * r * 0.55), c2 = cross(u - 4 - 2.4 * hh(i, 5, 1), -6 + Math.cos(a + 0.3) * r, Math.max(0.5, 8 + Math.sin(a + 0.3) * r)); c0.push(1.3); c1.push(0.75); c2.push(0.12); M.tube([c0, c1, c2], 6, WOOD, 0.85); }
    for (let i = 0; i < 13; i++) { const s = 0.5 + i * 0.85, a = cross(u - 1, s, 9), b = cross(u - 5 - 2 * hh(i, 6, 1), s + 3 * (hh(i, 7, 1) - 0.5), 4 + 14 * hh(i, 8, 1)), c = cross(u - 6 - 3 * hh(i, 9, 2), s + 6 * (hh(i, 7, 2) - 0.5), 1 + 20 * hh(i, 8, 2)); a.push(0.7); b.push(0.45); c.push(0.10); M.tube([a, b, c], 5, WOOD, 0.85); }
  }
  /* a wall right across, uneven: of ice or of snow with boulders in it */
  function plug(u, high, kind) { const n = 27, m = 19; M.cloth(m, n, (r, c) => { const s = lerp(14.5, -14.5, c / (n - 1)), y = r / (m - 1) * high, g = kind === ICE ? 0.9 * Math.abs(Math.sin(s * 1.15 + 0.6 * Math.sin(y * 0.3))) + 1.6 * nz(s * 0.4, y * 0.09, 4) : 4.5 * nz(s * 0.21, y * 0.24, 8) + 1.6 * nz(s * 0.6, y * 0.6, 2), lean = kind === SNOW ? 6.5 * Math.pow(y / high, 1.6) - 4 : 1.2 * Math.sin(y * 0.2), top = r === m - 1 ? 5 : 0; M.pt(cross(u + lean + top - g, s, y + (r === m - 1 ? (nz(s * 0.4, 3, 3) - 0.5) * 3 : 0)), s, y, kind, 1, 0.65 + 0.35 * sst(0, 6, y), kind === SNOW ? sst(0.56, 0.66, nz(s * 0.33, y * 0.33, 21)) : hh(r, c, 4)); }); }
  let cleft = 0, cleftAt = []; function crackLine() {   // (from the rock's nose over the ground to the left wall and up)
    const o = [0, 0, 0, 0], P = [], r = { u: MID, phi: 1.62 }; foot(r, -1, o); const a = p3(END - 6.5, 0, 0.12, [0, 0, 0]); for (let i = 0; i < 9; i++) { const e = i / 9; P.push([lerp(a[0], o[0], e) + (hh(i, 1, 9) - 0.5) * 1.6 * (i ? 1 : 0), Y0 + 0.35, lerp(a[2], o[1], e) + (hh(i, 2, 9) - 0.5) * 1.6 * (i ? 1 : 0), 0]); } const wq = [0, 0, 0]; for (let i = 0; i < 46; i++) { const h = i * 1.1; let j = 0; while (j < NW - 2 && PROF[j + 1][0] <= h) j++; const e = (h - PROF[j][0]) / (PROF[j + 1][0] - PROF[j][0]); r.phi = 1.62 + 0.10 * Math.sin(i * 0.55) + 0.05 * (i % 2) + 0.10 * (hh(i, 4, 4) - 0.5); foot(r, -1, o); wallAt(o[0], o[1], o[2], o[3], j, wp); wallAt(o[0], o[1], o[2], o[3], j + 1, wq); P.push([lerp(wp[0], wq[0], e) - o[2] * 0.95, lerp(wp[1], wq[1], e), lerp(wp[2], wq[2], e) - o[3] * 0.95, 1]); }
    cleftAt = P; const k0 = M.c; P.forEach((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], b = P[Math.max(0, i - 1)], w = 1.05 * (1 - 0.35 * i / P.length) * (0.7 + 0.6 * hh(i, 8, 8)), dx = q[0] - b[0], dy = q[1] - b[1], dz = q[2] - b[2], fl = p[3] < 0.5, tx = fl ? dz : o[3] * dy, ty = fl ? 0 : -(o[3] * dx - o[2] * dz), tz = fl ? -dx : -o[2] * dy, l = Math.hypot(tx, ty, tz) || 1; for (const s of [-1, 0, 1]) M.pt([p[0] + tx / l * w * s, p[1] + ty / l * w * s, p[2] + tz / l * w * s], s, i, CLEFT, 0, 1, 0, fl ? [0, 1, 0] : [-o[2], 0.01, -o[3]]); });
    cleft = M.i.length; for (let i = 0; i < P.length - 1; i++) for (let s = 0; s < 2; s++) { const a1 = k0 + i * 3 + s; M.i.push(a1, a1 + 3, a1 + 1, a1 + 1, a1 + 3, a1 + 4); }
  }
  /* everything into one pile, once */
  const PIECES = [];   // (pieces of the walls: { from, to: in the list of corners; u0, u1 })
  function shapes() {
    M = new Mesh(); rings(); const hole = (r, c) => { const g = RINGS[r]; return !g.phi && c >= NW + NF && g.u > MOUTH[0] && g.u + 1.6 < MOUTH[1] + 1.6; };
    strip(RINGS, foot, hole, r => r.u + (r.phi ? r.phi * 20 : 0), (r, s) => (r.phi ? 0 : hollow(r.u, s))); const per = []; { let n = 0; for (let r = 0; r < RINGS.length - 1; r++) { const a = n; for (let c = 0; c < COLS - 1; c++) if (!hole(r, c)) n += 6; per.push([a, n]); } }
    for (let r = 0; r < per.length; r += 12) { const e = Math.min(per.length, r + 12) - 1; PIECES.push({ from: per[r][0], n: per[e][1] - per[r][0], u0: RINGS[r].u, u1: RINGS[e + 1].phi ? MID + ROUND : RINGS[e + 1].u }); }
    /* the branch */
    { const first = RINGS.findIndex(g => g.u > MOUTH[0]), last = RINGS.findIndex(g => g.u + 1.6 >= MOUTH[1] + 1.6), a = [0, 0, 0, 0], b = [0, 0, 0, 0]; foot(RINGS[last], 1, a); foot(RINGS[first], 1, b); const w0 = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, cx = (a[0] + b[0]) / 2 - BX[0], cz = (a[1] + b[1]) / 2 - BZ[0], from = M.i.length, L = []; for (let s = 0; s <= BL - 2; s += 1.8) L.push(s);
      strip(L, (s, side, o) => { const i = Math.round(s), e = side < 0 ? a : b, k = sst(0, 9, s), w = lerp(w0, 9.5, sst(0, 14, s)) * sst(BL - 2, BL - 14, s) + 0.2, dx = Math.cos(BA[i]) * side, dz = -Math.sin(BA[i]) * side, x = BX[i] + cx * (1 - k) + dx * w, z = BZ[i] + cz * (1 - k) + dz * w; o[0] = lerp(e[0], x, sst(0, 4, s)); o[1] = lerp(e[1], z, sst(0, 4, s)); const X = lerp(e[2], dx, k), Z = lerp(e[3], dz, k), l = Math.hypot(X, Z) || 1; o[2] = X / l; o[3] = Z / l; return o; }, null, s => s + 700, null); PIECES.push({ from, n: M.i.length - from, u0: UF - 6, u1: UF + 26 }); }
    /* icicles along the lips of the walls */
    for (const p of PIECES.slice(0, -1)) { const from = M.i.length, o = [0, 0, 0, 0]; if (p.u1 < MID) for (let u = p.u0; u < p.u1; u += 0.9) { const s = hh(Math.round(u * 10), 5, 5) < 0.5 ? -1 : 1, j = [7, 13, 18][Math.floor(hh(Math.round(u * 10), 6, 5) * 3)]; if (s > 0 && u > MOUTH[0] - 2 && u < MOUTH[1] + 2) continue; if (nz(u * 0.12, s * 3, j) < 0.45) continue; foot({ u, phi: 0 }, s, o); wallAt(o[0], o[1], o[2], o[3], j, wp); M.spike([wp[0] + o[2] * 0.4, wp[1] + 0.3, wp[2] + o[3] * 0.4], 0.16 + 0.24 * hh(Math.round(u * 10), 7, 5), 1 + 3.2 * Math.pow(hh(Math.round(u * 10), 8, 5), 2)); } p.from2 = from; p.n2 = M.i.length - from; }
    /* what lies across the way */
    const piece = (o, f) => { o.from = M.i.length; f(); o.n = M.i.length - o.from; };
    LIST.forEach((h, i) => piece(h, () => { if (h.kind === 'arch') arch(h.u, 8.6, 17.5, 2.7, i * 7); else if (h.kind === 'trunk') trunk(h.u, 2.1, 7.8, i); else { arch(h.u, 13, 18, 2.2, i * 7 + 3); teeth(h.u, 13.6, 7.7, i); } })); piece(WALLS[0], () => bigTree(WALLS[0].u)); piece(WALLS[1], () => { plug(WALLS[1].u, 27, ICE); for (let i = 0; i < 20; i++) M.spike(cross(WALLS[1].u - 3.4, -10 + i + hh(i, 3, 3), 17 + 6 * hh(i, 3, 4)), 0.5, 4 + 9 * hh(i, 3, 5)); }); piece(WALLS[2], () => plug(WALLS[2].u, 23, SNOW)); piece(bits, crackLine); M.ends();
  }

  /* the rock itself: a ball, flattened here and there, with two dents and a mouth */
  function boulder() {
    const t = 1.618034, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V3.norm); let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let l = 0; l < 5; l++) { const mid = new Map(), m = (a, b) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); let q = mid.get(k); if (q === undefined) { q = P.length; P.push(V3.norm(V3.add(P[a], P[b]))); mid.set(k, q); } return q; }; F = F.flatMap(([a, b, c]) => { const x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
    const cut = []; for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996 + 0.4 * hh(i, 1, 1), s = Math.sqrt(1 - y * y); cut.push([Math.cos(a) * s, y, Math.sin(a) * s, 0.90 + 0.09 * hh(i, 2, 2)]); } const m = new Mesh(), dent = (d, x, y, r) => { if (d[2] > -0.1) return 0; const q = Math.hypot((d[0] - x) / r, (d[1] - y) / (r * 0.72)); return q < 1.5 ? sst(1, 0.45, q) - 0.45 * sst(1.45, 1.15, q) * sst(0.9, 1.1, q) : 0; };
    for (const d of P) { let r = 1; for (const c of cut) { const q = (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]); if (q > 0) r = Math.min(r, 1.06 * c[3] / q); } r *= 1 + 0.05 * (nz(d[0] * 3 + 5, d[1] * 3, d[2] * 3) - 0.5) + 0.03 * (nz(d[0] * 9 + 5, d[1] * 9, d[2] * 9) - 0.5); const e = dent(d, 0.33, 0.24, 0.23) + dent(d, -0.33, 0.24, 0.23), nose = d[2] < 0 ? sst(0.20, 0.05, Math.hypot(d[0] * 1.1, d[1] + 0.03)) : 0; r += -0.075 * e + 0.055 * nose; m.pt([d[0] * r * BIG, d[1] * r * BIG, d[2] * r * BIG], d[0], d[1], ROCK, 0, clamp(1 - 0.55 * e, 0.3, 1), 0); } for (const f of F) m.i.push(f[0], f[1], f[2]); m.ends(); return m;
  }

  /* ================================================= the shaders ================================================= */
  const COMMON = `${SPK.GLSL_NZ} uniform highp sampler2DArray uA, uN; uniform vec4 uMist, uRk, uMe, uPal; uniform float uFl; out vec4 outColor;
  /* light from the ribbon of sky above: the higher, the more of it; a cold beam that only reaches the upper part of the walls; warm lamps nearby */
  vec3 shade(vec3 alb, vec3 n, vec3 rp, float h, float ao) {
    float open = 0.40 + 1.5 * smoothstep(3.0, 44.0, h), beam = smoothstep(9.0, 36.0, h); vec3 r = rp - uRk.xyz; float q = uRk.w > 0.0 ? 1.0 - 0.78 * (1.0 - smoothstep(uRk.w * 0.75, uRk.w * 1.75, length(r.xz))) * smoothstep(uRk.w, -uRk.w, r.y) : 1.0;
    vec3 amb = mix(uHor, uZen, 0.35) * vec3(0.95, 1.05, 1.18) * (open * (0.55 + 0.45 * n.y) * 1.85) * ao * q, key = uSunCol * (max(dot(n, vec3(0.41, 0.80, 0.44)), 0.0) * beam * 0.95 * q); return alb * (amb + key + lampLight(rp, n) * (0.45 + 0.55 * ao));
  }
  vec3 fog(vec3 c, float d, float h) { float f = 1.0 - exp(-max(d - 9.0, 0.0) * uMist.w); return mix(c, uMist.rgb * (0.62 + 0.9 * smoothstep(0.0, 46.0, h)) + uHor * 0.10, f); }
  vec3 stone(vec2 p, float h, out float hi) { vec4 a = texture(uA, vec3(p * 0.17, 2.0)); hi = a.a; float w = nzF(p * vec2(0.055, 0.09)), y = h + 3.4 * w + 0.03 * p.x, b = nzV(vec2(y * 0.62, 3.0)), t = nzV(vec2(y * 2.7, 9.0)); vec3 c = mix(vec3(0.42, 0.45, 0.60), vec3(0.78, 0.58, 0.46), smoothstep(0.36, 0.62, b)); c = mix(c, vec3(0.86, 0.80, 0.74), smoothstep(0.68, 0.80, b)); c *= 0.62 + 0.62 * smoothstep(0.22, 0.55, t); return a.rgb * a.rgb * c * (0.75 + 0.8 * w); }`;
  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aK; out vec3 vRp, vN; out vec2 vU; out vec4 vK; void main() { vRp = aP - uCam; vN = aN; vU = aU; vK = aK; gl_Position = uVP * vec4(vRp, 1.0); }`;
  const FS = `in vec3 vRp, vN; in vec2 vU; in vec4 vK; uniform vec4 uGift; uniform float uGk; ` + COMMON + `
  vec3 iceOf(vec2 p, vec3 n, vec3 V, float x) {   // old blue ice: light deep inside, veins, white where it is thin
    float a = nzF(p * vec2(0.42, 0.10)), b = nzF(p * vec2(0.9, 0.22) + 7.0), vein = smoothstep(0.035, 0.0, abs(a - 0.5)), f = five(1.0 - max(dot(n, V), 0.0)); return mix(vec3(0.010, 0.060, 0.130), vec3(0.055, 0.27, 0.40), smoothstep(0.30, 0.68, b)) * (0.75 + 0.6 * x) + vec3(0.12, 0.34, 0.44) * vein * 0.5 + uHor * f * 2.2;
  }
  void main() {
    float d = length(vRp), h = vRp.y - uFl, k = floor(vK.x * 8.0 + 0.5), ao = vK.z, hi; vec3 V = -vRp / max(d, 0.01), N = normalize(vN), n = N, c;
    if (k < 0.5) {
      vec2 p = vU; if (abs(N.y) > 0.75) p.y += dot(vRp.xz + uCam.xz, vec2(0.7)); vec4 q = texture(uN, vec3(p * 0.17, 2.0)); vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), N + vec3(0.001, 0.0, 0.0))), alb = stone(p, h, hi); n = normalize(N + (t * (q.x * 2.0 - 1.0) + vec3(0.0, 1.0, 0.0) * (q.y * 2.0 - 1.0)) * 0.95); ao *= mix(1.0, q.z, 0.8);
      float w = nzF(vU * 0.21), sn = smoothstep(0.42, 0.62, N.y + 0.40 * (w - 0.5) + 0.22 * (hi - 0.5)); alb = mix(alb, vec3(0.62, 0.72, 0.86), sn); n = normalize(mix(n, N, sn * 0.7)); ao = mix(ao, 1.0, sn * 0.6); c = shade(alb, n, vRp, h, ao);
      float ic = smoothstep(0.30, 0.55, vK.y + (w - 0.5) * 0.7) * (1.0 - sn); if (ic > 0.0) { vec3 m = normalize(N + 0.35 * (n - N)); c = mix(c, iceOf(vU, m, V, 0.4) * (0.50 + 0.9 * smoothstep(0.0, 30.0, h)) + shade(vec3(0.10, 0.22, 0.30), m, vRp, h, 1.0), ic); }
      vec2 g = vU * vec2(0.42, 0.55), i = floor(g); float e = hash21(i); if (e > 0.80 && h < 27.0 && h > 1.5) { vec2 o = fract(g) - 0.25 - 0.5 * vec2(fract(e * 57.0), fract(e * 91.0)); float r = dot(o, o), s = 0.6 + 0.4 * sin(uTime * (0.7 + e) + e * 90.0); c += vec3(0.10, 0.95, 0.62) * (exp(-r * 900.0) * 1.6 + exp(-r * 60.0) * 0.10) * s * smoothstep(1.0, 0.0, max(abs(o.x), abs(o.y)) * 2.0) * (1.0 - ic); }   // (glow-worms)
    } else if (k < 1.5) {                                                   // ---- the frozen stream: it mirrors the walls and the ribbon of sky. (N holds the direction across)
      vec3 rt = N; vec2 p = vRp.xz + uCam.xz; float w = nzF(p * 0.16), w2 = nzF(p * 0.75 + 3.0); n = normalize(vec3((w2 - 0.5) * 0.10, 1.0, (nzF(p * 0.71 + 9.0) - 0.5) * 0.10)); vec3 r = reflect(-V, n); r.y = max(r.y, 0.02); float l = dot(r.xz, rt.xz), tw = ((l > 0.0 ? 11.5 : -11.5) - vU.x) / (abs(l) < 0.02 ? (l < 0.0 ? -0.02 : 0.02) : l), hy = h + r.y * tw;
      float band = nzF(vec2((vU.y + tw * 0.6) * 0.10, hy * 0.13)); vec3 wall = mix(uHor, uZen, 0.3) * (0.10 + 0.55 * band) * (0.4 + 1.5 * smoothstep(3.0, 44.0, hy)) * vec3(0.9, 0.85, 0.95), sky = uHor * 1.9; vec3 m = mix(fog(wall, d + tw, hy), sky, smoothstep(46.0, 56.0, hy)); float f = 0.10 + 0.90 * five(1.0 - max(dot(n, V), 0.0));
      float cr = smoothstep(0.018, 0.0, abs(nzF(p * 0.10 + 5.0) - 0.5)) + 0.6 * smoothstep(0.02, 0.0, abs(nzF(p * 0.23 + 1.0) - 0.47)); vec3 deep = mix(vec3(0.006, 0.030, 0.055), vec3(0.018, 0.10, 0.14), w); deep += vec3(0.10, 0.22, 0.27) * cr * 0.30; c = shade(deep * 1.7, n, vRp, h + 3.0, ao) + deep * 0.36 + m * f * 2.6 * ao;
      float sn = smoothstep(0.50, 0.64, w * 0.75 + 0.22 * w2 + 0.42 * smoothstep(5.5, 9.5, abs(vU.x)) - 0.12 + 0.10 * vK.w); if (sn > 0.0) c = mix(c, shade(vec3(0.62, 0.71, 0.84) * (0.8 + 0.4 * w2), n, vRp, h + 3.0, ao), sn);
      vec2 a = vRp.xz - uMe.xy, b = vRp.xz - uPal.xy; c *= (1.0 - uMe.w * exp(-dot(a, a) / (uMe.z * uMe.z))) * (1.0 - uPal.w * exp(-dot(b, b) / (uPal.z * uPal.z)));
    } else if (k < 2.5) { float b = nzV(vec2(vU.x * 3.0, vU.y * 0.6)), w = nzF(vU * vec2(1.6, 0.5)); vec3 alb = mix(vec3(0.075, 0.042, 0.026), vec3(0.26, 0.160, 0.095), smoothstep(0.25, 0.75, b)) * (0.6 + 0.8 * w); float sn = smoothstep(0.45, 0.70, N.y + 0.5 * (w - 0.5)); alb = mix(alb, vec3(0.64, 0.73, 0.86), sn); n = normalize(N + vec3(b - 0.5, 0.0, w - 0.5) * 0.8 * (1.0 - sn)); c = shade(alb, n, vRp, h + 8.0, ao); }
    else if (k < 3.5) { c = iceOf(vU, N, V, vK.w) * (0.7 + 0.5 * smoothstep(0.0, 26.0, h)) + shade(vec3(0.12, 0.25, 0.32), N, vRp, h + 6.0, 1.0);
      if (uGift.w > 0.0) { vec3 o = vRp - uGift.xyz; float q = length(o), w = nzF(vU * 0.9), g = uGift.w, e = q + (w - 0.5) * 4.0 - 6.5 * g;   // (fire melts a hole, frost makes flowers, venom drips, stripes make it shine in all colours)
        if (uGk < 1.5) { float m = smoothstep(0.6, -0.6, e); c = mix(c, vec3(0.012, 0.020, 0.030), m * 0.9); c += vec3(1.0, 0.42, 0.10) * g * (0.9 * exp(-e * e * 1.6) + 0.10 * exp(-max(e, 0.0) * 0.35)); }
        else if (uGk < 2.5) { float f = smoothstep(0.50, 0.75, abs(sin(vU.x * 1.3 + 3.0 * w) * sin(vU.y * 1.3 - 2.0 * w)) + 0.3 * w) * smoothstep(3.0, -3.0, e - 5.0); c = mix(c, vec3(0.40, 0.56, 0.72), f * 0.8); }
        else if (uGk < 3.5) { float m = smoothstep(0.8, -0.8, e + 1.5 * sin(vU.x * 4.0)); c = mix(c, vec3(0.10, 0.42, 0.06), m * 0.8); c += vec3(0.25, 0.9, 0.15) * g * 0.5 * exp(-e * e * 1.2); }
        else c += (0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + q * 0.09 - uTime * 0.6))) * vec3(0.34, 0.42, 0.50) * g * exp(-q * 0.05); } }
    else if (k < 4.5) { vec4 q = texture(uA, vec3(vU * 0.17, 2.0)); float w = nzF(vU * 0.30), s = smoothstep(0.22, 0.85, vK.w + 0.7 * (q.a - 0.5) - 0.15 * w); vec3 alb = mix(vec3(0.60, 0.70, 0.85) * (0.82 + 0.35 * w), q.rgb * q.rgb * vec3(0.75, 0.70, 0.75), s); n = normalize(N + vec3(w - 0.5, 0.0, q.a - 0.5) * 0.5); c = shade(alb, n, vRp, h + 6.0, ao); }
    else { float e = abs(vU.x); c = mix(vec3(0.0, 0.004, 0.010), vec3(0.30, 0.75, 1.0) * 0.8, exp(-e * e * 12.0)); }
    outColor = vec4(finish(fog(c, d, h)), 1.0);
  }`;
  const RVS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aK; uniform mat3 uRot; uniform vec3 uAt; out vec3 vRp, vN, vO, vL; out float vA; void main() { vec3 q = uRot * aP; vRp = q + uAt; vN = uRot * aN; vL = aN; vO = aP; vA = aK.z; gl_Position = uVP * vec4(vRp, 1.0); }`;
  const RFS = `in vec3 vRp, vN, vO, vL; in float vA; uniform mat3 uRot; uniform float uEm; ` + COMMON + `
  void main() {
    float d = length(vRp), h = vRp.y - uFl, hi = 0.0; vec3 U = normalize(vL), bw = U * U; bw *= bw; bw = max(bw / (bw.x + bw.y + bw.z) - 0.10, 0.0); bw /= bw.x + bw.y + bw.z; vec4 a = vec4(0.0); vec3 g = vec3(0.0); float s = 0.0;
    if (bw.x > 0.0) { vec3 u = vec3(vO.zy * 0.13, 2.0); vec4 q = texture(uN, u); a += texture(uA, u) * bw.x; g += vec3(0.0, q.y * 2.0 - 1.0, q.x * 2.0 - 1.0) * bw.x; s += q.z * bw.x; }
    if (bw.y > 0.0) { vec3 u = vec3(vO.xz * 0.13, 2.0); vec4 q = texture(uN, u); a += texture(uA, u) * bw.y; g += vec3(q.x * 2.0 - 1.0, 0.0, q.y * 2.0 - 1.0) * bw.y; s += q.z * bw.y; }
    if (bw.z > 0.0) { vec3 u = vec3(vO.xy * 0.13, 2.0); vec4 q = texture(uN, u); a += texture(uA, u) * bw.z; g += vec3(q.x * 2.0 - 1.0, q.y * 2.0 - 1.0, 0.0) * bw.z; s += q.z * bw.z; }
    vec3 D = normalize(vO), n = normalize(uRot * (U + g * 1.05)), V = -vRp / max(d, 0.01); float w = nzF(vO.xz * 0.17 + vO.y * 0.13), ao = vA * mix(1.0, s, 0.8); vec3 alb = a.rgb * a.rgb * mix(vec3(0.70, 0.62, 0.60), vec3(1.0, 0.86, 0.72), smoothstep(0.35, 0.65, w)) * 1.15;
    /* a sleepy face: closed lids in the two dents, and a crooked crack below them */
    float line = 0.0; if (D.z < 0.0) { float e = abs(D.x) - 0.33, lid = D.y - 0.165 - e * e * 2.4, m = D.y + 0.33 + 0.035 * sin(D.x * 17.0) - 0.16 * D.x * D.x - 0.05 * D.x; line = max((1.0 - smoothstep(0.012, 0.030, abs(lid))) * smoothstep(0.21, 0.17, abs(e)), (1.0 - smoothstep(0.012 + 0.02 * w, 0.040, abs(m))) * smoothstep(0.52, 0.40, abs(D.x))); }
    alb *= 1.0 - 0.93 * line; ao *= 1.0 - 0.6 * line; float sn = smoothstep(0.62, 0.80, w + 0.25 * (a.a - 0.5)) * (1.0 - line); alb = mix(alb, vec3(0.56, 0.64, 0.76), sn * 0.8);
    float open = 0.55 + 1.2 * smoothstep(2.0, 30.0, h), nl = max(dot(n, vec3(0.41, 0.80, 0.44)), 0.0), rim = five(1.0 - max(dot(n, V), 0.0)); vec3 c = alb * (mix(uHor, uZen, 0.35) * vec3(0.95, 1.05, 1.18) * (0.42 + 0.58 * n.y * 0.5 + 0.29) * open * 2.3 * ao + uSunCol * nl * 0.42 + lampLight(vRp, n) * (0.4 + 0.6 * ao));
    c += uMist.rgb * rim * 1.6 * (0.3 + 0.7 * max(n.y + 0.3, 0.0)); c += vec3(1.0, 0.33, 0.06) * uEm * smoothstep(-0.45, -1.0, n.y) * (0.25 + 0.75 * a.a) * 0.55;   // (stone grinds on stone: below it glows)
    outColor = vec4(finish(fog(c, d, h)), 1.0);
  }`;
  let built = false, P = null, PR = null, PS = null, va = null, vr = null, nR = 0; const ROT = new Float32Array(9);
  function lay(m, wide) {
    const b = new ArrayBuffer(m.c * 28), F = new Float32Array(b), I8 = new Int8Array(b), U8 = new Uint8Array(b); for (let i = 0; i < m.c; i++) { const o = i * 28, q = i * 7; F[q] = m.p[i * 3]; F[q + 1] = m.p[i * 3 + 1]; F[q + 2] = m.p[i * 3 + 2]; for (let e = 0; e < 3; e++) I8[o + 12 + e] = Math.round(m.n[i * 3 + e] * 127); F[q + 4] = m.u[i * 2]; F[q + 5] = m.u[i * 2 + 1]; const k = m.k; U8[o + 24] = Math.round(k[i * 4] / 8 * 255); for (let e = 1; e < 4; e++) U8[o + 24 + e] = Math.round(clamp(k[i * 4 + e], 0, 1) * 255); }
    const v = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); return v;
  }
  let planks = null, shards = null, balls = null;
  const PREP = [() => { shapes(); }, () => { va = lay(M); M = { size: M.c }; const b = boulder(); vr = lay(b); nR = b.i.length; }, () => { P = SPK.program(VS, FS); PR = SPK.program(RVS, RFS); PS = SPK.program(`layout(location=0) in vec3 aP; uniform mat3 uRot; uniform vec3 uAt; void main() { gl_Position = uVP * vec4(uRot * aP + uAt, 1.0); }`, 'out vec4 outColor; void main() { outColor = vec4(1.0); }'); },
    () => { A.program(); planks = A.many(A.shape().tube([[0, -1, 0, 0.16], [0.05, -0.4, 0, 0.30], [-0.03, 0.3, 0.02, 0.26], [0, 1, 0, 0.05]], [0.17, 0.10, 0.055], 6), 46, { shade: false }); shards = A.many(A.shape().tube([[0, -1, 0, 0.02], [0, -0.3, 0, 0.34], [0, 0.4, 0, 0.26], [0, 1, 0, 0.01]], [0.10, 0.36, 0.50, 0.25], 5), 60, { shade: false }); balls = A.many(A.shape().ball([0, 0, 0], [1, 1, 1], [0.24, 0.31, 0.44], 14).rough(0.10, 2), 60, { shade: false }); built = true; }];

  /* ================================================= playing ================================================= */
  const G = { u: 0, side: 0, vs: 0, h: FLY, vh: 0, turn: 0, flat: 0, front: 0, cut: false, stuck: -1, b: null, down: false, early: 0, held: false, ow: 0, wide: 0, grind: 0, ducked: false, off: 0, gift: 0, giftAt: 0, seen: 0, rung: 0, pebble: 0, mist: 1, knock: 0 };
  const goat = { x: 0, y: 0, z: 0, yaw: 0, size: 1.7, id: 3, r: 0, shown: false }, tmp = [0, 0, 0], tmp2 = [0, 0, 0], ro = Object.assign({}, RK), F = { u: 16, side: 3, h: 9, yaw: 0, jaw: 0, vs: 0 }, GOLD = [1.0, 0.72, 0.28], EMBER = [1.0, 0.42, 0.14], COLD = [0.30, 0.62, 1.0], GLOWING = [1.0, 0.72, 0.42]; let last = 0, cues = [], extra = false, lines = [], kicks = [], crash = -9, crashK = 0, rumble = 0, silence = false, wasRain = 0;
  const now = x => last < x && A.t >= x, back = () => A.duo && (A.side === 1) !== (A.t > 28.2);   // (back: does this child look back? First child 1, after the fork child 0)
  const who = () => (A.friend ? A.friend.name : 'Pip'), partOf = t => { for (const w of WALLS) if (t > w.t - 3.7 && t < w.t + 1.2) return w; return null; }, wants = h => (h.go === 'down' ? 1.1 : 14.4);
  /* what is said, and when. (alone: only for one child; who: 0 to 4 a little one, 'f' the friend) */
  const SAY = [[0.9, 'f', 'In here we are safe!', 2.2], [2.7, 'echo', 'Safe ... safe ... afe ...', 1.9], [8.6, 2, 'There is a rock.', 1.6], [14.3, 'f', 'Wait ... wait ...', 1.6], [19.7, 2, 'Bigger rock.', 1.2], [27.5, 0, 'It is gone.', 1.2], [28.6, 2, 'Good night.', 1.2], [33.3, 'f', 'Wait ... wait ...', 1.5], [38.7, 'f', 'How does it DO that?', 1.5], [40.2, 'f', 'Wait ... wait ...', 1.5], [47.2, 'f', 'No way out!', 1.6], [AGAIN, 0, 'Again!', 1.4], [57.6, 2, 'Oh. Bigger.', 1.5]];
  function say(l) { if (l[1] === 'echo') { T.tell(l[2], 2200); [0, 0.55, 1.1].forEach((w, i) => A.tone(620 - i * 40, 540 - i * 40, 0.45, 0.07 / (i + 1), { wait: w, to: 1200, attack: 0.05 })); } else if (l[1] === 'f') { if (A.friend) T.talk(A.friend.name, l[2], l[3]); else T.tell(l[2], l[3] * 1000); } else { const k = A.kid(l[1]); if (k) { k.open = 0.5; if (l[1] === 2) { k.dozing = false; k.nod = -3; } } A.says(l[1], l[2], l[3]); } }

  A.add('gorge', { secs: SECS, from: 4, floor: () => Y0 - 6, prepare: PREP, casts: true,
    start() {
      Object.assign(G, { u: 0, side: 0, vs: 0, h: FLY, vh: 0, turn: 0, flat: 0, front: back() ? 1 : 0, cut: false, stuck: -1, b: null, down: false, early: 0, held: false, ow: 0, wide: 0, grind: 0, ducked: false, off: 0, gift: 0, giftAt: 0, seen: 0, rung: 0, mist: 1, knock: 0 }); last = 0; crash = -9; rumble = 0; F.u = 15; F.side = 3; F.h = 9; F.yaw = 0; F.vs = 0; extra = kit.brave || !!kit.braveMate; for (const h of LIST) h.gone = h.done = false; for (const w of WALLS) { w.gone = w.done = false; w.open = 0; } cues = [];
      /* first what is the same on both iPads, then what only comes for the brave: so the numbers fit. Alone everything concerns you */
      for (const h of LIST) if (!h.more) h.cue = A.cue(h.go, h.at, h.at < 28 ? 1 : 0, { late: 1.9, silent: !!h.slow }); for (const w of WALLS) w.cue = A.cue('down', w.t, w.t < 28 ? 0 : 1, { silent: true, lead: 2.7 }); for (const h of LIST) if (h.more) h.cue = extra ? A.cue(h.go, h.at, h.at < 28 ? 1 : 0, { late: 1.9 }) : null;
      goat.shown = false; goat.done = false; goat.rung = 0; A.goats.push(goat); wasRain = SPK.sky.rain || 0; SPK.sky.rain = 0; SPK.sky.wind = 0; rocks.quake = 0; T.cover(1, 3); const k = A.kid(2); if (k) k.dozing = true; SPK.music.play(''); lines = SAY.map(() => false); fly.gift = 'none';
    },
    stop() { T.R.front = 0; SPK.sky.rain = wasRain || 1; SPK.sky.wind = 1; rocks.quake = 0; const k = A.kid(2); if (k) k.dozing = false; goat.shown = false; S.fold = 0; SPK.music.play('storm'); },
    step(dt, t) { if (t < last) last = t; play(dt, t); last = t; },
    look, ready, draw,
  });

  function play(dt, t) {
    const I = fly.input, w = A.want, duo = A.duo, bk = back(), easy = !kit.brave, L = A.lead; w.x = w.y = 0; w.power = w.slow = w.flap = false; rockAt(t, RK); const bar = partOf(t), end = t > TURN; G.b = bar;
    if (t < 1.4) T.cover(1 - sst(0.15, 1.3, t), 3); else if (duo && t > 27.6 && t < 28.9) T.cover(0.96 * sst(27.6, 28.05, t) * sst(28.85, 28.35, t), 3); else if (t > SECS - 0.7) T.cover(sst(SECS - 0.7, SECS - 0.12, t), 0); else if (bar && t > bar.t - 2) T.cover(0.34 * sst(-36, -10, RK.rel) * sst(9, 2, RK.rel), 3); else T.cover(0, 3);
    for (let i = 0; i < SAY.length; i++) if (!lines[i] && now(SAY[i][0])) { lines[i] = true; say(SAY[i]); }

    /* ---------- which way the picture looks ---------- */
    let f = 0; if (end) f = 0; else if (duo) f = bk ? 1 : 0; else f = Math.max(sst(8.2, 8.9, t) * sst(11.2, 10.5, t), sst(25.7, 26.3, t) * sst(31.2, 30.6, t)); G.cut = false;
    if (!end && !duo) for (const b of WALLS) { if (t > b.t - 3.6 && t < b.t + 0.32) f = sst(b.t - (b.i === 1 ? 3.2 : 3.6), b.t - (b.i === 1 ? 2.6 : 2.9), t); if (now(b.t + 0.32)) G.cut = true; } if (now(28.2) && duo) G.cut = true; if (now(TURN + 0.05)) G.cut = G.front > 0.5; G.front = f;   // (when the rock is right over the picture everything is dark: then it looks ahead again, and nobody notices the jump)
    T.R.front = ease(T.R.front, RK.on && RK.rel < 4 && RK.rel > -62 && !(t > STOP) ? 1 : 0, 5, dt); if (T.R.front < 0.01) T.R.front = 0; const z = A.kid(2); if (z && z.nod < -0.5) z.dozing = false; else if (z) z.dozing = t > 1 && !(t > AGAIN - 1.6);

    /* ---------- up, down and aside ---------- */
    const iy = clamp(I.y, -1, 1), ix = clamp(I.x, -1, 1), h0 = G.h; let to = iy > 0 ? FLY + 8 * iy : FLY + 6.2 * iy, rate = 3.4, aim = duo ? (A.side ? 5 : -5) : 0;
    for (const h of LIST) {
      if (h.more && !extra) continue; const left = h.at - t, c = h.cue; if (left < -0.6 || left > 4) continue; const told = !c || c.said || A.sees(c), mine = !(h.more && easy); if (h.slow && c && A.mine(c) && !c.said && left < 2.1 && left > 0) A.hear(c, who());
      if (left > -0.3 && left < 2.2 && mine && told) w.y = h.go === 'down' ? -1 : 1; if (left > -0.25 && left < 1.7) { const good = h.go === 'down' ? to < 2.6 : to > 12.4; if (easy && !good) to = lerp(to, wants(h), (h.more ? 1 : 0.62 + 0.13 * Math.min(A.bonks, 3)) * sst(1.7, 0.5, left)); }
      if (easy && !h.more && A.sees(c) && left > 0 && left < 3.2) glowWay(h, left);
      if (!h.done && left <= 0) { h.done = true; const bad = h.go === 'down' ? G.h > 4.5 : G.h < 10.0; if (bad && mine && (!c || !A.mine(c) || c.said)) { A.bonk(); p3(h.u, G.side, G.h + 2, tmp); fx.burst(h.kind === 'trunk' ? 'dust' : 'snow', tmp, { size: 1.6 }); if (h.kind !== 'arch') A.wig(SPK.me, 3.5, 'hat'); G.knock = h.go === 'down' ? 2.5 : 13; G.h = lerp(G.h, G.knock, 0.35); } else { A.joy(0.8); A.snd.whoosh(null, 1.2); if (h.at === TRUNK || h.at === 32.7) A.kid(0) && (A.kid(0).joy = 1.2); } }
    }
    G.wide = duo ? 6.6 : t > FORK - 1.6 && t < FORK + 0.5 && ix > 0.3 ? 10.5 : 5.2;
    if (!duo) aim = bar ? 3.6 : G.front > 0.4 && t > 25 && t < 32 ? 3.2 : end ? 1.5 : 0; let vs = ix * 11 + (Math.abs(ix) < 0.12 ? clamp((aim - G.side) * 1.8, -6, 6) : duo ? clamp((aim - G.side) * 2.5, -8, 8) : 0); G.vs = ease(G.vs, vs, 6, dt); G.side += G.vs * dt;
    if (Math.abs(G.side) > G.wide) { const e = Math.sign(G.side) * G.wide; G.side = ease(G.side, e, 9, dt); if (G.vs * e > 0) { G.vs *= Math.exp(-8 * dt); if (Math.abs(ix) > 0.5 && !bar && !end && (G.ow -= dt) < 0 && !duo) { G.ow = 2.6; const q = Math.sign(e); p3(G.u, G.side + 6 * q, G.h + 2.5, tmp); fx.burst('dust', tmp, { size: 1.1 }); fx.burst('spark', tmp, { size: 0.8 }); sound.play('crash', { at: tmp, loud: 0.2, n: 1 }); A.shake(0.3); T.tell('Ow, ow, ow!', 1300); } } }

    /* ---------- the bar across the way: wait, wait, NOW ---------- */
    const press = I.y < -0.35 || (I.power && !(bar && bar.i === 1 && t < bar.t - (easy ? 2.6 : 1.2))); G.off = 0;
    if (bar) {
      const left = bar.t - t, c = bar.cue, open = easy ? 2.6 : 1.12, told = c.said || c.sent, mineB = A.mine(c);
      if (mineB && !c.said && left < (easy ? 2.5 : 1.0) && left > 0) A.hear(c, who()); if (!mineB && left < open) w.y = left > -0.6 ? -1 : 0; if (told && left > -0.6) w.y = -1; if (now(bar.t - 1.05)) { A.tone(92, 34, 0.9, 0.8, { to: 300 }); rumble = 0; }   // (the drop in the rumble: always the same, just before)
      to = 4.4; rate = 5; if (left > -0.78) {
        if (easy) { if (press && (left < 2.6 || told)) G.down = true; if (left < 0.75) G.down = true; }   // (easy: whoever is late is drawn down softly)
        else if (press && (told || !G.held) && !G.down && left > -0.05 && G.early <= 0) { if (left < 1.15 || told) G.down = true; else { G.early = 0.62; A.snd.pfff(null); } }
        if (G.early > 0) { G.early -= dt; to = -2.2; rate = 9; if (G.early <= 0) { A.wig(SPK.me, 2.6, 'hat'); A.joy(1); sound.play('pop', { n: 1 }); p3(G.u, G.side, 2, tmp); fx.burst('snow', tmp, { size: 1.4 }); } }
        if (G.down) { to = -3.0; rate = easy ? 5 : 9; }
      } else { G.down = false; }
      if (!bar.done && left < 0.10) { bar.done = true; if (G.h > -0.6 && !G.down) { G.stuck = 0; A.snd.pfff(null); sound.play('squeak', { n: 2 }); sound.play('tumble'); } else { A.joy(1.4); sound.play('gasp', { loud: 0.7 }); } }
      if (!bar.gone && RK.on && RK.rel > AHEAD - 5.5 && t > bar.t) smash(bar, t);
    } else { G.down = false; G.early = 0; }
    G.held = press; if (end) to = 2.4 + 0.3 * Math.sin(S.t * 1.6); if (A.hurt < 0.6 && G.knock) { to = G.knock; rate = 12; } else G.knock = 0; G.h = ease(G.h, to, to < G.h ? rate * 1.15 : rate, dt); G.vh = (G.h - h0) / Math.max(dt, 0.001); G.flat = ease(G.flat, bar && G.h < -1 ? 1 : 0, 8, dt);

    /* ---------- where you are ---------- */
    G.u = U(t); at(G.u, W); at(G.u + 6, W2); const bend = turnTo(W.a, W2.a), face = end ? PI * sst(TURN, TURN + 1.3, t) : 0; G.turn = ease(G.turn, clamp(G.vs / 11, -1, 1) - bend * 1.6, 5, dt); const fl = S.t, x = W.x + Math.cos(W.a) * G.side, zz = W.z - Math.sin(W.a) * G.side;
    if (G.stuck >= 0) {   // stuck to it, flat as a pancake, once round
      G.stuck += dt; const e1 = G.stuck, k = e1 / 1.6, b = e1 < 0.35 ? lerp(0.35, 1.15, e1 / 0.35) : e1 < 1.15 ? lerp(1.15, 1.85, (e1 - 0.35) / 0.8) : lerp(1.85, 4.2, (e1 - 1.15) / 0.45), D = BIG + 0.35, a = -Math.sin(b) * D, y = -Math.cos(b) * D, q = sst(1, 0.86, k); A.place({ x: lerp(x, RK.x - Math.sin(RK.yaw) * a, q), y: Math.max(lerp(Y0 + G.h, RK.y + y, q), Y0 - 3), z: lerp(zz, RK.z - Math.cos(RK.yaw) * a, q), yaw: RK.yaw, pitch: PI - b, roll: 0, speed: 14, glide: 1, fold: 0 }); S.jaw = 0.8; if (k >= 1) { G.stuck = -1; G.h = 8; A.bonk(); A.snd.boing(null); A.says(0, 'Again!', 1.2); } S.flap = 0.25;
    } else A.place({ x, y: Y0 + G.h + 0.25 * Math.sin(fl * 1.4) * (1 - G.flat), z: zz, yaw: W.a + bend * 0.4 - clamp(G.vs * 0.03, -0.5, 0.5) + face, pitch: clamp(G.vh * 0.045, -0.6, 0.6) * (1 - G.flat), roll: -G.turn * 0.62 * (1 - G.flat), turn: G.turn * (1 - G.flat), speed: Math.max(5, line(PACE, t)), fold: 0.62 * G.flat }); if (bar || end) { S.slow = 0.7; if (G.stuck < 0) { S.flap = (S.flap + dt * 0.5) % 1; S.glide = ease(S.glide, G.flat, 6, dt); } }
    fly.gift = bar && !(bar.i === 1 && t < bar.t - (easy ? 2.6 : 1.2)) ? 'none' : kit.GIFTS[S.tribe][0]; if (bar && bar.i === 1 && !bar.gone) gifts(bar, dt);

    friend(dt, t, bar, end); rolling(dt, t); if (t > 20.6 && now(BURST)) burstOut(); if (end) finale(dt, t);
    SPK.light(p3(G.u + (G.front > 0.5 ? -9 : 14), 0, 16, tmp2), 30, COLD, 0.35);
  }
  /* a soft golden way through the gap, for the easy way */
  const TR = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; function glowWay(h, left) { const k = sst(3.2, 2.5, left) * sst(0, 0.5, left), y = h.go === 'down' ? 3.6 : 15; for (let i = 0; i < 5; i++) p3(h.u - 16 + i * 7, G.side * 0.5, lerp(FLY + 2, y, [0.15, 0.75, 1, 1, 0.8][i]), TR[i]); fx.trail(TR, GOLD, 0.9 * k); p3(h.u, 0, y, tmp); fx.glow(tmp, 3.2, GOLD, 0.35 * k); SPK.light(tmp, 15, GOLD, 0.7 * k); }
  /* what each tribe can do to the ice: only for fun */
  function gifts(bar, dt) { p3(bar.u - 3, 7, 9, tmp); S.aim = tmp; if (S.breath <= 0.2) return; G.gift = Math.min(1, G.gift + dt * 0.9); if ((G.giftAt -= dt) < 0) { G.giftAt = 0.22; const k = kit.GIFTS[S.tribe][0], p = [tmp[0], tmp[1] + (Math.random() - 0.5) * 4, tmp[2]]; fx.burst(k === 'fire' ? 'steam' : k === 'frost' ? 'snow' : k === 'venom' ? 'drip' : 'star', p, { size: 1 }); if (k === 'venom') sound.play('sizzle', { at: tmp }); else if (k === 'frost') sound.play('freeze', { at: tmp, loud: 0.3 }); } }

  /* ---------- the friend beside you: flies ahead, does everything first ---------- */
  const PAL = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, flapping: 1.1, jaw: 0, mood: '', look: 0, lookUp: 0, fold: 0 };
  function friend(dt, t, bar, end) {
    if (!A.friend) return; const front = !end && ((t > 7.5 && t < 10.7) || (t > 24.9 && t < 30.8)); const gone = front && t > 24; let u = bar ? 0.5 : gone ? -4 : front ? 0.5 : 15, side = gone ? -7.5 : bar ? -6.2 : front ? 6.0 : 3.2 * Math.sin(t * 0.55), h = 8.6 + Math.sin(t * 1.2); if (end) { u = 7; side = -9.5; h = 5.4 + 0.4 * Math.sin(t * 1.5); } F.u = ease(F.u, u, bar ? 2.6 : front ? 3.2 : 1.7, dt);
    if (!bar && !end) for (const q of LIST) { const d = q.u - G.u - F.u; if ((!q.more || extra) && d > -4 && d < 15) h = wants(q) + 0.6; } if (bar) { h = bar.t - t < (kit.brave ? 0.95 : 2.1) && t < bar.t + 0.75 ? -2.8 : 5.2; } const h0 = F.h; F.h = ease(F.h, h, 4, dt); const s0 = F.side; F.side = ease(F.side, side, 2.4, dt); F.vs = (F.side - s0) / Math.max(dt, 0.001); at(G.u + F.u, W2); PAL.x = W2.x + Math.cos(W2.a) * F.side; PAL.z = W2.z - Math.sin(W2.a) * F.side; PAL.y = Y0 + F.h; PAL.yaw = W2.a + (end ? PI * sst(TURN + 0.2, TURN + 1.5, t) : 0); PAL.pitch = clamp((F.h - h0) / Math.max(dt, 0.001) * 0.045, -0.6, 0.6) * (bar && F.h < -1 ? 0 : 1); PAL.roll = -clamp(F.vs * 0.08, -0.6, 0.6); PAL.turn = clamp(F.vs * 0.08, -1, 1); PAL.fold = bar && F.h < -1 ? 0.6 : 0; PAL.flapping = PAL.fold ? 0 : 1.15; PAL.mood = t > STOP + 0.4 ? 'surprised' : RK.on && RK.rel > -45 ? 'scared' : ''; PAL.jaw = bar && bar.t - t < 2.2 && t < bar.t + 0.5 ? 0.6 : 0; PAL.lookUp = t > CRACK ? 0.7 * sst(CRACK, CRACK + 1.2, t) : 0; A.pal(dt, PAL);
  }

  /* ---------- the rock: what it throws about, how it sounds ---------- */
  function rolling(dt, t) {
    const r = RK; if (!r.on) { rocks.quake = ease(rocks.quake, 0, 3, dt); return; } const d = Math.hypot(r.x - S.x, r.y - S.y, r.z - S.z), near = sst(75, 12, d), still = r.seg === 4 ? sst(STOP, STOP - 2.2, t) : 1; if (still > 0.02) { rocks.quake = ease(rocks.quake, 0.6 * near, 3, dt); fly.cam.shake = Math.max(fly.cam.shake, (0.12 + 0.42 * near * near) * still); } else rocks.quake = 0;
    if ((rumble -= dt) < 0 && still > 0.02) { rumble = 0.42; tmp[0] = r.x; tmp[1] = r.y; tmp[2] = r.z; const v = (0.25 + 0.75 * near) * still; A.rush(120 + 70 * near, 60, 0.95, 0.85 * v, { type: 'lowpass', attack: 0.18 }); A.tone(46 + 8 * Math.sin(t * 3), 32, 0.8, 0.5 * v, { attack: 0.15 }); if (Math.random() < 0.4) sound.play('crash', { at: tmp, loud: 0.12 + 0.2 * near, n: 1 }); }
    const fx_ = -Math.sin(r.yaw), fz = -Math.cos(r.yaw), rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw); tmp[0] = r.x + fx_ * 9; tmp[1] = Y0 + 2.2; tmp[2] = r.z + fz * 9; if (still > 0.1 && r.y < Y0 + 13) SPK.light(tmp, 24, EMBER, (0.85 + 0.2 * Math.sin(S.t * 17)) * still); if (t < 47) { tmp[0] = r.x - fx_ * 12; tmp[1] = Y0 + 21; tmp[2] = r.z - fz * 12; SPK.light(tmp, 26, COLD, 0.7); }
    if (can('puff') && still > 0.1) for (G.grind = Math.min(G.grind + dt * 24 * still, 4); G.grind >= 1; G.grind--) { const s = (Math.random() - 0.5) * 19, a = 3 + 6 * Math.random(); rocks.puff(r.x + rx * s + fx_ * a, Y0 + 0.6 + 2 * Math.random(), r.z + rz * s + fz * a, fx_ * 9 + rx * s * 0.3, 2 + 4 * Math.random(), fz * 9 + rz * s * 0.3, 0.8 + 0.5 * Math.random(), 1.0, 3.4, 0.45, 0.42); if (rocks.chip && Math.random() < 0.4) { const w = Math.random() < 0.5 ? -1 : 1; rocks.chip(r.x + rx * 9.5 * w, r.y + 5 * Math.random(), r.z + rz * 9.5 * w, fx_ * 12 - rx * 3 * w, 4 + 5 * Math.random(), fz * 12 - rz * 3 * w, 0.18 + 0.4 * Math.random(), 1.6, 0.4); } }
    if (r.seg !== 1 || r.u < UF - 14) for (const h of LIST) if (!h.gone && r.u > h.u - 7.5 && r.u < h.u + 20 && (!h.more || extra)) { h.gone = true; pieces(h.u, h.kind === 'trunk' ? 0 : h.kind === 'teeth' ? 1 : 3, 0.55); p3(h.u, 0, 9, tmp); sound.play('crash', { at: tmp, loud: 0.5 }); }   // (it takes along whatever lies across the way)
  }
  /* splinters: thrown out at one moment; where they are follows from the time since then */
  const KB = Array.from({ length: 40 }, (_, i) => ({ s: (hh(i, 1, 40) - 0.5) * 20, y: 2 + 15 * hh(i, 2, 40), a: (hh(i, 3, 40) - 0.62) * 30, v: 4 + 15 * hh(i, 4, 40), w: (hh(i, 5, 40) - 0.5) * 16, r: 0.5 + 1.1 * hh(i, 6, 40), t: 4 + 9 * hh(i, 7, 40) }));
  function pieces(u, kind, k) { kicks.push({ u, kind, k, t: A.t }); if (kicks.length > 4) kicks.shift(); if (rocks.chip) for (let i = 0; i < 26 * k; i++) { p3(u, (Math.random() - 0.5) * 16, 2 + 13 * Math.random(), tmp); const a = W3.a, f = 5 + 16 * Math.random(); rocks.chip(tmp[0], tmp[1], tmp[2], -Math.sin(a) * f + (Math.random() - 0.5) * 12, 3 + 11 * Math.random(), -Math.cos(a) * f + (Math.random() - 0.5) * 12, 0.15 + 0.6 * Math.random() * k, 2.2, kind ? 0.8 : 0.3); } if (can('puff')) for (let i = 0; i < 22 * k; i++) { p3(u - 2, (Math.random() - 0.5) * 18, 1 + 13 * Math.random(), tmp); rocks.puff(tmp[0], tmp[1], tmp[2], (Math.random() - 0.5) * 12, 2 + 5 * Math.random(), (Math.random() - 0.5) * 12, 0.8 + 0.8 * Math.random(), 1.6, 5.2, kind ? 0.9 : 0.35, 0.5); } }
  function smash(bar, t) { bar.gone = true; crash = t; pieces(bar.u, bar.i, 1); p3(bar.u, 0, 8, tmp); sound.play('crash', { at: tmp, loud: 1 }); sound.play('rockfall', { at: tmp, loud: 0.8 }); A.snd.boom(null, 1); if (bar.i === 1) { sound.play('freeze', { at: tmp }); A.snd.zing(null); } A.shake(1); A.joy(1.6); if (bar.i === 1) for (let i = 0; i < 3; i++) { p3(bar.u - 1, -5 + 5 * i, 8, tmp2); fx.burst('star', tmp2, { size: 1.8, n: 8, color: COLD }); } if (S.y < Y0 + 4) sound.play('squeak', { n: 3 }); }
  function burstOut() { p3(RK.u, 12, 9, tmp); A.shake(1); A.snd.boom(null, 1); sound.play('crash', { at: tmp, loud: 1 }); sound.play('rockfall', { at: tmp, loud: 1 }); if (rocks.chip) for (let i = 0; i < 34; i++) { p3(RK.u + (Math.random() - 0.5) * 16, 11, 1 + 17 * Math.random(), tmp2); const a = W3.a, f = 8 + 16 * Math.random(); rocks.chip(tmp2[0], tmp2[1], tmp2[2], -Math.cos(a) * f - Math.sin(a) * 6, 2 + 9 * Math.random(), Math.sin(a) * f - Math.cos(a) * 6, 0.25 + 0.9 * Math.random(), 2.2, 0.4); } if (can('puff')) for (let i = 0; i < 24; i++) { p3(RK.u + (Math.random() - 0.5) * 18, 10, 1 + 15 * Math.random(), tmp2); rocks.puff(tmp2[0], tmp2[1], tmp2[2], -Math.cos(W3.a) * 9, 3 * Math.random(), Math.sin(W3.a) * 9, 0.9 + 0.7 * Math.random(), 1.5, 5, 0.3, 0.55); } sound.play('squeak', { n: 3 }); for (let i = 0; i < 5; i++) { const k = A.kid(i); if (k) { k.joy = 1; k.dozing = false; } } }

  /* ---------- the end: it stops in front of your nose ---------- */
  const PB = [0, 0, 0]; function finale(dt, t) {
    const r = RK, k = A.kid(2); if (r.on && r.seg === 4) { goat.shown = true; goat.x = r.x; goat.z = r.z; goat.y = r.y + BIG * 0.985; goat.yaw = r.yaw - 0.25; if (t < STOP) goat.beat = ((goat.beat || 0) + dt * 1.6) % 1; }
    if (now(STOP)) { A.tone(180, 95, 0.16, 0.7, { type: 'triangle' }); A.tone(90, 60, 0.25, 0.5, {}); fly.cam.shake = 0.35; T.R.front = 0; p3(END - 7, 0, 0.6, tmp); fx.burst('dust', tmp, { size: 1.2 }); }
    if (t > BELL - 0.1 && t < DROP + 0.7 && !goat.done) { kit.ui.pulse('power', !A.busy); A.want.power = t > BELL + 0.3; S.aim = [goat.x, goat.y + 0.6, goat.z]; fly.gift = kit.GIFTS[S.tribe][0]; if (t > BELL && (fly.input.power || t > DROP + 0.5)) { goat.done = true; A.ring(goat); kit.ui.pulse('power', false); } } else if (t > BELL) kit.ui.pulse('power', false);
    if (t > DROP && t < AGAIN) {   // a tiny, tiny pebble from far above: tick, tick, bonk
      const a = p3(END - 2.2, -13.2, 0, tmp), ax = a[0], az = a[2], b = p3(END - 6.9, 0, 0, tmp2), e = clamp((t - DROP) / (BONK - DROP), 0, 1), q = e < 0.45 ? e / 0.45 : e < 0.72 ? (e - 0.45) / 0.27 : (e - 0.72) / 0.28, y0 = e < 0.45 ? 40 : e < 0.72 ? 19 : 13, y1 = e < 0.45 ? 19 : e < 0.72 ? 13 : 5.2, up = e < 0.45 ? 0 : e < 0.72 ? 2.5 : 5; PB[0] = lerp(ax, b[0], e * e); PB[2] = lerp(az, b[2], e * e); PB[1] = Y0 + lerp(y0, y1, q * q) + 4 * up * q * (1 - q); if (now(lerp(DROP, BONK, 0.45)) || now(lerp(DROP, BONK, 0.72))) A.snd.tick(PB, 1); if (now(BONK)) { A.snd.bonk(PB); fx.burst('star', PB, { size: 0.35, n: 3 }); RK.tip += 0.02; }
      if (t > BONK) { const s = t - BONK; PB[1] = Math.max(Y0 + 0.2, Y0 + 5.2 + 3 * s - 9 * s * s); PB[0] += Math.sin(r.yaw) * -1.2 * Math.min(s, 1); }
    }
    if (now(AGAIN - 0.5)) { for (let i = 0; i < 5; i++) if (i !== 2) { const q = A.kid(i); if (q) { q.joy = 1.2; q.open = 0.6; } } sound.play('squeak', { n: 0 }); sound.play('tickle', { loud: 0.4 }); } if (t > AGAIN - 0.4 && k) k.dozing = false;
    if (t > CRACK) { const u = (t - CRACK) * 6.2, i = Math.floor(u); if (i > Math.floor((last - CRACK) * 6.2) && last >= CRACK - 0.1) { const n = clamp(Math.floor(crackK(t) * (cleftAt.length || 55)), 0, 54), p = cleftAt[n]; if (p) { tmp[0] = p[0]; tmp[1] = p[1]; tmp[2] = p[2]; if (n > 9 && rocks.chip) rocks.chip(p[0], p[1], p[2], (Math.random() - 0.5) * 3, 1, (Math.random() - 0.5) * 3, 0.12 + 0.2 * Math.random(), 2, 0.3); } A.snd.tick(null, 0.75 + 0.012 * i); if (i % 3 === 0) A.shake(0.16 + 0.05 * i / 3); }
      if (now(58.3)) { sound.play('rumble', { loud: 1 }); sound.play('rockfall', { loud: 0.9 }); } if (t > 58) { A.shake(0.75 * sst(58, 59.2, t)); rocks.quake = sst(58, 59.2, t); }
      S.aimPitch = 0.55 * sst(CRACK + 0.1, CRACK + 1.3, t); for (const o of T.kids) if (o.at === 'back' || o.at === 'free') { if (o.at === 'back') { o.at = 'free'; o.free = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fold: 1, legs: 0, jaw: 0, mood: 'surprised', beat: 0 }; o.y0 = o.p.yaw; } T.seat(o, tmp); const q = o.free; q.x = tmp[0]; q.y = tmp[1]; q.z = tmp[2]; const e = sst(CRACK + 0.1 * o.i, CRACK + 0.9 + 0.1 * o.i, t); q.yaw = o.y0 + turnTo(o.y0, W.a + PI / 2 + 0.35) * e; q.pitch = 0.62 * e; q.jaw = o.i === 2 ? 0 : 0.35 * e; q.mood = o.i === 2 ? 'calm' : 'surprised'; } }
    if (now(57.6)) sound.play('gasp');
  }
  const crackK = t => { const k = clamp((t - CRACK) / 2.5, 0, 1); return clamp(k * 1.05 + 0.03 * Math.sin(k * 30), 0, 1); };

  /* ================================================= the picture ================================================= */
  const CP = [0, 0, 0], CA = [0, 0, 0], KP = spot(), KA = spot();
  function look(dt, aspect) {
    const t = A.t, C = fly.cam, tall = clamp(1.25 / aspect, 1, 1.75), f = G.front, phi = PI * f, bar = G.b; if (G.cut) C.snap = true;
    if (t > TURN + 0.05) return lookEnd(dt, t, tall);
    const e = (1 - Math.cos(phi)) / 2, room = RK.on && RK.seg === 2 && RK.rel < -5 && !bar ? Math.max(-15 * Math.pow(tall, 0.5), RK.rel + BIG + 2.2) : -15 * Math.pow(tall, 0.5), along = lerp(room, 12.5 * Math.pow(tall, 0.7), e), u = G.u + along, side = G.side * lerp(0.72, 0.55, e) + 7.5 * Math.sin(phi) + (A.duo ? 0 : e * -0.6); let y = lerp(G.h * 0.80 + 6.2, (bar ? 2.7 : 3.6) + Math.max(G.h, 0) * (bar ? 0.55 : 0.7), e), ya = lerp(G.h * 0.72 + 3.0, bar ? 2.6 + 4 * sst(-26, -8, RK.rel) : 2.6 + G.h * 0.92, e);
    y += 7.5 * Math.sin(phi) * (A.duo ? 0 : 1); if (bar && f < 0.5) { y = lerp(y, 3.4, sst(1.5, 0.8, Math.abs(bar.t - t - 0.1))); }   // (whoever looks ahead makes himself small too, while it hops over)
    for (const h of LIST) { if (h.gone || (h.more && !extra)) continue; const k = sst(11, 4.5, Math.abs(u - h.u)); if (k > 0) { const lim = h.go === 'down' ? Math.min(y, 6.2) : Math.max(y, 13.4); y = lerp(y, lim, k); } }
    at(u, KP); at(G.u + lerp(13, -13, e), KA); CP[0] = KP.x + Math.cos(KP.a) * side; CP[2] = KP.z - Math.sin(KP.a) * side; CP[1] = Y0 + y; const sa = G.side * lerp(0.6, 0.5, e); CA[0] = KA.x + Math.cos(KA.a) * sa; CA[2] = KA.z - Math.sin(KA.a) * sa; CA[1] = Y0 + ya - 5 * (tall - 1) * (0.4 + 0.6 * e);
    { const k = clamp(Math.abs(turnTo(KP.a, KA.a)) / 1.5, 0, 0.6) * Math.abs(1 - 2 * e); CA[0] = lerp(CA[0], S.x, k); CA[2] = lerp(CA[2], S.z, k); } if (G.stuck > 0.3) CA[1] += 5.5 * sst(0.3, 0.6, G.stuck); if (f > 0.02 && f < 0.98) { CA[0] = lerp(CA[0], S.x, Math.sin(phi)); CA[2] = lerp(CA[2], S.z, Math.sin(phi)); }
    return A.cam(dt, CP, CA, (56 + 4 * e) * Math.pow(tall, 0.42), -G.turn * 0.07 * (1 - 2 * e), f > 0.02 && f < 0.98 ? 16 : 10);
  }
  /* the end: over your shoulder at the rock that comes; then from the side, nose to nose; then up along the crack */
  function lookEnd(dt, t, tall) {
    const a = sst(TURN + 1.4, STOP - 0.2, t), up = sst(CRACK + 0.2, CRACK + 2.2, t); let u = lerp(END + 11.5, END + 1.2, a), s = lerp(6, 18.2, a), y = lerp(6.8, 7.5, a); p3(u, s, y, CP); p3(lerp(END - 20, END - 7.2, a), lerp(0, -4, a), lerp(6.5, 9.0, a) - 3 * (tall - 1), CA);
    if (up > 0) { const n = Math.floor(clamp(crackK(t - 0.15), 0, 1) * 54), p = cleftAt[n]; if (p) for (let i = 0; i < 3; i++) CA[i] = lerp(CA[i], i === 1 ? Math.max(p[1] - 4, Y0 + 8) : p[i], up * 0.72); } return A.cam(dt, CP, CA, 64 * Math.pow(tall, 0.62), 0, 4.5);
  }

  /* ================================================= put into the picture ================================================= */
  const ST = [1, 1, 1], TINT = [1, 1, 1]; let order = [], glowG = 0;
  function ready(dt) {
    if (!built) return; const t = A.t; for (const k of kicks) { const e = t - k.t; if (e < 0 || e > 2.6) continue; at(k.u, W2); const c = Math.cos(W2.a), s = -Math.sin(W2.a), n = k.k < 1 ? 16 : 40; for (let i = 0; i < n; i++) { const q = KB[i], sd = q.s * 0.8 + q.w * e, al = (q.a - (k.k < 1 ? 2 : 6)) * e * 0.9, y = q.y + q.v * e - 13 * e * e; if (y < -1) continue; const x = W2.x + c * sd + s * al * 1, z = W2.z + s * sd - c * al * 1, z2 = 1 - 0.3 * e; const m = k.kind === 0 ? planks : k.kind === 1 ? shards : balls; ST[1] = k.kind === 0 ? 1.9 : 1.5; if (k.kind > 1) ST[1] = 1; const dark = k.kind === 3 ? 0.35 : 1; TINT[0] = TINT[1] = TINT[2] = dark; m.put(x, Y0 + y, z, q.r * z2 * (k.kind === 0 ? 1.3 : 1), q.t * e, q.t * 0.7 * e, i, ST, TINT, 0); } }
    if (t > DROP && t < AGAIN + 0.4) { ST[1] = 1; TINT[0] = 0.55; TINT[1] = 0.5; TINT[2] = 0.5; balls.put(PB[0], PB[1], PB[2], 0.24, t * 5, t * 3, 0, ST, TINT, 0.25); } ST[1] = 1;
    if (RK.on) { const cy = Math.cos(RK.yaw), sy = Math.sin(RK.yaw), ca = Math.cos(RK.roll), sa = -Math.sin(RK.roll); ROT[0] = cy; ROT[1] = 0; ROT[2] = -sy; ROT[3] = sy * sa; ROT[4] = ca; ROT[5] = cy * sa; ROT[6] = sy * ca; ROT[7] = -sa; ROT[8] = cy * ca; }
  }
  /* the pieces of the gorge that can be seen, the nearest first, so that what lies behind them is not painted */
  const GP = [0, 0, 0], seq = []; function draw() {
    if (!built) return; const c = SPK.cam, sh = SPK.pass === 'shadow'; if (sh) { if (!RK.on) return; SPK.use(PS); gl.uniformMatrix3fv(PS.u('uRot'), false, ROT); gl.uniform3f(PS.u('uAt'), RK.x - c[0], RK.y - c[1], RK.z - c[2]); gl.bindVertexArray(vr); gl.drawElements(gl.TRIANGLES, nR, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); return; }
    const E = SPK.E, m = SPK.land.mats(), t = A.t; for (const Q of [PR, P]) {
      if (Q === PR && !RK.on) continue; SPK.use(Q); SPK.bindNoise(Q, 4); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.alb); gl.uniform1i(Q.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.nrm); gl.uniform1i(Q.u('uN'), 2); gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(Q.u('uMist'), E.hor[0] * 1.10, E.hor[1] * 1.28, E.hor[2] * 1.36, 0.0165); gl.uniform4f(Q.u('uRk'), RK.x - c[0], RK.y - c[1], RK.z - c[2], RK.on ? BIG : 0); gl.uniform1f(Q.u('uFl'), Y0 - c[1]);
      if (Q === PR) { gl.uniformMatrix3fv(Q.u('uRot'), false, ROT); gl.uniform3f(Q.u('uAt'), RK.x - c[0], RK.y - c[1], RK.z - c[2]); gl.uniform1f(Q.u('uEm'), RK.y < Y0 + 13 && t < STOP - 0.6 ? 1 : 0); gl.bindVertexArray(vr); gl.drawElements(gl.TRIANGLES, nR, gl.UNSIGNED_SHORT, 0); continue; }
      gl.uniform4f(Q.u('uMe'), S.x - c[0], S.z - c[2], 4.2, clamp(0.75 - (S.y - Y0) * 0.045, 0, 0.7)); const f = A.friend ? A.friend.p : kit.mate ? kit.mate.n : null; gl.uniform4f(Q.u('uPal'), f ? f.x - c[0] : 0, f ? f.z - c[2] : 0, 4.2, f ? clamp(0.75 - (f.y - Y0) * 0.045, 0, 0.7) : 0); { p3(WALLS[1].u - 2, 7, 9, GP); gl.uniform4f(Q.u('uGift'), GP[0] - c[0], GP[1] - c[1], GP[2] - c[2], G.gift); const q = kit.GIFTS[S.tribe][0]; gl.uniform1f(Q.u('uGk'), q === 'fire' ? 1 : q === 'frost' ? 2 : q === 'venom' ? 3 : 4); }
      gl.bindVertexArray(va); const part = (from, n) => { if (n > 0) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2); }; const cu = G.u + (t > TURN ? 6 : lerp(-15, 12.5, G.front)), dir = t > TURN ? 0 : G.front > 0.5 ? -1 : 1;
      for (const h of LIST) if (!h.gone && (!h.more || extra) && (dir === 0 || (h.u - cu) * dir > -8) && Math.abs(h.u - cu) < 130) part(h.from, h.n); for (const w of WALLS) if (!w.gone && (w.u - cu) * dir > -8 && Math.abs(w.u - cu) < 130) part(w.from, w.n); if (t > CRACK) part(bits.from, Math.floor(crackK(t) * bits.n / 6) * 6);
      seq.length = 0; for (const p of PIECES) { const near = Math.max(p.u0 - cu, cu - p.u1, 0), side = dir === 0 ? 1 : ((p.u0 + p.u1) / 2 - cu) * dir; if (near > 150 || (near > 12 && side < 0)) continue; p.d = near; let i = seq.length; seq.push(p); while (i > 0 && seq[i - 1].d > near) { seq[i] = seq[i - 1]; i--; } seq[i] = p; } for (const p of seq) { part(p.from, p.n); if (p.n2) part(p.from2, p.n2); }
    } gl.bindVertexArray(null);
  }
  A.sparkGorge = () => p3(LIST[1].u, 0, 18.2, [0, 0, 0]); A.sparkFork = () => p3(UF + 1, 13, 9, [0, 0, 0]); A.gorge = { U, at, PX, PZ, N0, NP, LIST, WALLS, rockAt, G, RK, END, MID, UF, BX, BZ, mesh: () => M };
})();
/* everything above is made only once */
if (window.SPK.a5) window.SPK.a5.once();
