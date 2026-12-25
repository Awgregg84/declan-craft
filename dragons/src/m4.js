/* ===== Chapter 4: The Two Captains. How it goes for an ordinary child who plays alone (seconds):
     0  film: your dragon on the grass at sunset, and the sky above it full of dragons. Two captains in painted masks shout at each other, nearer and nearer, until the masks bump
    20  you fly at the Red Captain, who hangs in the air and waits for you: "You? So small?" Then off he goes, right through the crowd
    28  right through the crowd: his army streams along with you, the other one comes towards you, left and right and overhead. Close behind him, the button held down: the first strap is open ("Hey! That tickles!"), and he dives down to the sea
    40  the second: his mask slips over his eyes. He hides among his army, wings round himself: "I am not here."
    50  the third. A film: high in front of the evening sun the mask trembles, whirls away, and a big friendly face says "Oh! Hello. I am Rumble." From now on he flies beside you, and his whole army with you, in a lane to your left and right
    62  the Blue Captain, small and quick, out over the open sea: a loop right over your nose, then round and round until he is dizzy. "Oops. I am Tumble."
    95  film: silence. Ninety dragons stop in the air and stare. "Rumble?!" "Tumble?!" Two little dragons on a rock in the evening sun: best friends, from when they were small. "You still owe me a fish!" And there they sit again, on the same rock, the big one's wing round the small one. Fire, sparks, and night falls
   122  you fly through the happy crowd. Breathe, and they all answer. Little Crumb has found the red mask, and rides on Rumble's back from now on
   140  a deep rumble. "Was that your tummy?" A lamp goes out. The mountain coughs. "It was never YOU." "It was never US." The card
   Who takes the thumb off the stick follows the captain by itself. Who does nothing at all is helped more and more, until a friend opens the straps.
   Two children: each chases one captain; whoever is done helps the other. The iPad of the child who chases a captain decides where that captain flies ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, lamps, GIFTS, VOICE, steer, pilot, put } = kit, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, any = (a, b) => a + (b - a) * Math.random(), pick = l => l[Math.floor(Math.random() * l.length)];
  const RED = [1.0, 0.14, 0.05], BLUE = [0.08, 0.36, 1.0], HOT = [[1.6, 0.9, 0.5], [0.7, 1.1, 1.8]], WARM = kit.WARM, TOUCH = { fire: [1.0, 0.45, 0.10], venom: [0.45, 1.0, 0.25], frost: [0.50, 0.80, 1.0], flash: [0.20, 0.95, 0.85] }, HILL = [-60, -163];
  const MID = [10, 94, 62], STRAP = 1.05, REACH = 27;   // (MID: where the two armies meet.  STRAP: how many seconds of breath one strap takes; there are three)

  /* ---------- the two captains, and the ways they fly: closed loops round the bay. low: from which corner to which one he runs after the first strap. wheel: where his army wheels when the chase begins ---------- */
  const KIND = [
    { key: 'red', tribe: 'mud', size: 1.45, col: RED, mask: 'Red Captain', name: 'Rumble', home: [-40, 101, 78], wheel: [-40, 119, 78], swing: 3.5, most: 30, low: [5, 9], way: [[-8, 88, 50], [-44, 108, 76], [-84, 94, 108], [-92, 80, 154], [-54, 74, 192], [2, 62, 196], [40, 38, 168], [44, 33.5, 124], [24, 33.5, 80], [8, 35, 38], [-2, 48, -2], [22, 66, -36], [66, 86, -32], [90, 96, 8], [70, 99, 44], [32, 95, 50]] },
    { key: 'blue', tribe: 'sand', size: 0.90, col: BLUE, mask: 'Blue Captain', name: 'Tumble', home: [62, 103, 66], wheel: [28, 58, 98], swing: 6.5, most: 36, low: [5, 10], way: [[24, 98, 148], [58, 95, 186], [104, 86, 188], [136, 74, 146], [134, 62, 92], [112, 53, 44], [72, 38, 28], [36, 33.5, 40], [24, 33.5, 84], [22, 34, 126], [34, 48, 172], [18, 72, 214], [-26, 90, 214], [-52, 100, 172], [-40, 104, 124], [-8, 104, 116]] }];
  /* a smooth closed way through the corners, cut into equal pieces of about three blocks */
  function pave(c) {
    const n = c.length, raw = [], out = [], mark = []; let L = 0; for (let i = 0; i < n; i++) { const a = c[(i + n - 1) % n], b = c[i], e = c[(i + 1) % n], f = c[(i + 2) % n]; mark.push(L); for (let k = 0; k < 20; k++) { const t = k / 20, q = [0, 1, 2].map(j => 0.5 * (2 * b[j] + (e[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * e[j] - f[j]) * t * t + (3 * b[j] - a[j] - 3 * e[j] + f[j]) * t * t * t)); if (raw.length) { const o = raw[raw.length - 1]; L += hyp(q[0] - o[0], q[1] - o[1], q[2] - o[2]); if (k === 0) mark[i] = L; } q.push(L); raw.push(q); } }
    const z = raw[raw.length - 1]; L += hyp(raw[0][0] - z[0], raw[0][1] - z[1], raw[0][2] - z[2]); raw.push([raw[0][0], raw[0][1], raw[0][2], L]); const m = Math.round(L / 3); let k = 0; for (let i = 0; i < m; i++) { const s = i / m * L; while (raw[k + 1][3] < s) k++; const a = raw[k], b = raw[k + 1], u = (s - a[3]) / Math.max(b[3] - a[3], 0.001); out.push(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); } return { L, m, p: new Float32Array(out), mark };
  }
  for (const K of KIND) K.way = pave(K.way);
  const on = (w, s, o) => { const k = ((s / w.L) % 1 + 1) % 1 * w.m, i = Math.floor(k) % w.m, j = (i + 1) % w.m, u = k - Math.floor(k); for (let c = 0; c < 3; c++) o[c] = w.p[i * 3 + c] + (w.p[j * 3 + c] - w.p[i * 3 + c]) * u; return o; };
  /* a ring of light runs over the land. (kit.wave means something else now: help.js) */
  let ringT = 9; const ringOf = at => { ringT = 0; SPK.wave.x = at[0]; SPK.wave.z = at[2]; }; SPK.extras.push({ id: 'ring4', ready(dt) { if (ringT > 3.4) return; ringT += dt; const w = SPK.wave; if (ringT > 3.4 || SPK.story.which !== 4) { ringT = 9; w.k = 0; return; } w.r = 6 + 34 * ringT + 26 * ringT * ringT; w.k = sst(0, 0.15, ringT) * sst(3.4, 0.9, ringT); } });
  const nearest = (w, p) => { let b = 0, d = 1e9; for (let i = 0; i < w.m; i++) { const e = hyp(w.p[i * 3] - p.x, w.p[i * 3 + 1] - p.y, w.p[i * 3 + 2] - p.z); if (e < d) { d = e; b = i; } } return b / w.m * w.L; };

  const ME = [0, 0, 0]; let shape = 1.44, seeing = 0, goalWas = '', wore, hushed = false, caps = [], armies = [], pal = null, crack = null, began = 0, idle = 0, told = {}, meeting = false, answers = 0, reply = 0, blew = false, since = 0, rockT = 0, night = false, whoosh = 0, streak = 0, roarT = 0, crowdT = 0, boomed = false, sleepy = 0; const A = [0, 0, 0], B = [0, 0, 0], O = fly.orbit, HEAD = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, MOUTH = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] };

  /* ---------- who says what. One after the other, never two at once, never the same line twice in a row; what comes too late is not said at all ---------- */
  const X = {};   // (what a4.js puts in here: the new tricks of the longer chapter. Each may say true: I have done it)
  const talk = []; let busy = 0, last = '';
  function say(who, text, secs, now) { if (now) { talk.length = 0; busy = 0; } if (text !== last && !talk.some(o => o.text === text)) talk.push({ who, text, secs: secs || 2.4, till: S.t + 4, now }); }
  const tell = (text, secs, now) => say(null, text, secs || 3, now), mouthOf = who => caps.find(c => who === c.K.mask || who === c.K.name);
  function speak(o) { last = o.text; busy = o.secs * 0.92; if (o.who === null) kit.ui.say(o.text, o.secs * 1000); else busy = Math.max(busy, ((o.now && SPK.scene.shout ? SPK.scene.shout(o.who, o.text, o.secs) : SPK.scene.say(o.who, o.text, o.secs)) || 0) * 0.95); const c = mouthOf(o.who); if (c) c.talk = o.secs * 0.75; }
  function chat(dt) { busy -= dt; if (busy < -5.5 && pal && !talk.length && kit.phase_ === 'chase' && pal.lines < CHAT.length && S.mode === 'fly') say(pal.name, CHAT[pal.lines++], 2.4); while (busy <= 0 && talk.length) { const o = talk.shift(); if (S.t <= o.till && o.text !== last) speak(o); } }

  /* in the speech bubble the two captains show their masks, not their faces: nobody knows yet who they are */
  const PAINT = { red: ['#dd2a1e', '#ffd23e', '#8d1310'], blue: ['#1f78d8', '#8fe0ff', '#0c3b80'] };
  function mask(k) {
    const [m, y, d] = PAINT[k], leaf = (a, i) => `<path d="M50 50 L${i ? 41 : 39} 15 L50 ${i ? 5 : -2} L${i ? 59 : 61} 15Z" transform="rotate(${a} 50 56)" fill="${i ? '#fff' : i === 0 ? y : m}" stroke="${d}" stroke-width="2.2" stroke-linejoin="round"/><path d="M50 40 L45 18 L50 9 L55 18Z" transform="rotate(${a} 50 56)" fill="${m}"/>`, eye = (x, s) => `<circle cx="${x}" cy="52" r="12.500" fill="#fff" stroke="#1b1012" stroke-width="3"/><circle cx="${x + 3 * s}" cy="54" r="5" fill="#1b1012"/><circle cx="${x + 3 * s - 1.8}" cy="52" r="1.600" fill="#fff"/><path d="M${x - 15 * s} 34 L${x + 13 * s} 45 L${x + 12 * s} 50 L${x - 16 * s} 41Z" fill="#1b1012"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${[-96, 96, -72, 72, -48, 48, -24, 24, 0].map((a, i) => leaf(a, i % 2 ? 0 : i % 4 ? 1 : 0)).join('')}<path d="M20 50 Q22 26 50 25 Q78 26 80 50 Q79 72 62 82 L38 82 Q21 72 20 50Z" fill="${m}" stroke="${d}" stroke-width="2.500"/><path d="M50 27 L58 40 L50 51 L42 40Z" fill="${y}"/><path d="M24 64 L36 67 L27 74ZM76 64 L64 67 L73 74Z" fill="#fff"/>${eye(34, 1)}${eye(66, -1)}<g class="sc-jaw"><path d="M36 82 Q50 98 64 82Z" fill="#7a2320"/></g><path d="M33 74 Q35 63 50 63 Q65 63 67 74 Q66 85 50 85 Q34 85 33 74Z" fill="${k === 'red' ? '#a8713a' : '#e3bf72'}" stroke="${d}" stroke-width="1.800"/><ellipse cx="44" cy="71" rx="2.600" ry="3.200" fill="#3a2015"/><ellipse cx="56" cy="71" rx="2.600" ry="3.200" fill="#3a2015"/></svg>`;
  }
  if (SPK.scene.cast && SPK.scene.face) { const face_ = SPK.scene.face, C = SPK.scene.cast; SPK.scene.face = (k, baby) => { const m = PAINT[baby] ? baby : k === 'maskred' ? 'red' : k === 'maskblue' ? 'blue' : null; return m ? mask(m) : face_(k, baby); }; C['Red Captain'] = Object.assign({ tribe: 'mud', pitch: 0.6, rate: 0.95, deep: 1 }, C['Red Captain'], { baby: 'red' }); C['Blue Captain'] = Object.assign({ tribe: 'sand', pitch: 1.5, rate: 1.08 }, C['Blue Captain'], { baby: 'blue' }); }

  /* ---------- a captain ---------- */
  function cap(i) {
    const K = KIND[i], d = kit.add({ tribe: K.tribe, light: 1 }), w = on(K.way, 0, []), p = pilot(w[0], w[1], w[2], PI); Object.assign(d, { mask: K.key, ribbon: K.key, loose: 0 });
    return { i, K, d, p, base: { pose: {} }, at: [w[0], w[1] + 1.8, w[2]], buckle: w.slice(), hold: w.slice(), tail: Array.from({ length: 12 }, () => w.slice()), tailT: 0, s: 0, v: 14, my: 0, their: 0, n: 0, loose: 0, safe: 0, since: 0, age: 0, gust: 0, how: 'wait', t: 0, off: false, talk: 0, loop: 0, mood: 'cross', hug: 0, hide: 0, dizzy: 0, squint: 0, dash: 0, easy: 0, g: null, heard: -9, hot: 0, turnA: 0, skip: 0, oof: 0 };
  }
  const gapTo = (q, p) => hyp(q.x - p.x, q.y - p.y, q.z - p.z), bearing = (q, p) => Math.atan2(-(p.x - q.x), -(p.z - q.z));
  /* with two children the iPad of the one who chases a captain decides where he flies; when that one is silent, this iPad does */
  const mine = c => !kit.mate || c.i === (two.host ? 0 : 1), keep = c => !kit.mate || mine(c) || !c.g || S.t - c.heard > 1.5;
  /* who is after him: his own child, or the other one when it is close */
  function hunter(c) { const n = kit.mate && kit.mate.n.seen ? kit.mate.n : null; if (!n) return S; const a = mine(c) ? S : n, b = mine(c) ? n : S, db = gapTo(b, c.p); return db < 40 && db < gapTo(a, c.p) ? b : a; }

  /* in the air, on one spot. face: which way he looks. soft: how gently he gets there (0: at once) */
  function hover(p, x, y, z, face, dt, soft) { const k = soft ? 1 - Math.exp(-soft * dt) : 1; p.x += (x - p.x) * k; p.y += (y + 0.35 * Math.sin(p.t * 1.6) - p.y) * k; p.z += (z - p.z) * k; p.vx = p.vy = p.vz = 0; const was = p.yaw; p.yaw += turnTo(p.yaw, face) * (soft ? 1 - Math.exp(-3.2 * dt) : 1); p.turn = soft ? ease(p.turn, clamp(-turnTo(was, p.yaw) / Math.max(dt, 0.001), -1, 1), 5, dt) : 0; p.pitch = soft ? ease(p.pitch, 0.30, 3, dt) : 0.30; p.roll = soft ? ease(p.roll, 0.05 * Math.sin(p.t * 1.1) - p.turn * 0.3, 4, dt) : 0; p.glide = ease(p.glide, 0, 4, dt); p.flap = (p.flap + dt * 1.12) % 1; p.fold = 0; p.legs = 1; p.t += dt; p.spin = 0; }

  /* how a masked captain flies */
  function flee(c, dt) {
    const p = c.p, K = c.K, w = K.way, q = hunter(c), gap = gapTo(q, p), alone = !kit.mate && target() !== c && gap > 45; c.t += dt; c.dash = Math.max(0, c.dash - dt); p.face = null; p.spin = 0; p.look = 0; p.lookUp = 0; if (X.flee && X.flee(c, q, gap, dt)) return;
    if (c.how === 'wait') {   // he hangs in the air, looks at whoever comes, and is rude
      steer(p, c.hold[0], c.hold[1] + 1.2 * Math.sin(c.t * 1.3), c.hold[2], 9, 1.8, dt); p.face = bearing(p, q); if (alone) { run(c); return; } if (gap < 60 && !c.rude && S.mode === 'fly' && mine(c)) { c.rude = 1; say(K.mask, c.i ? 'Too slow! Too slow!' : 'You? So small? Ha ha!', 2.4); }
      if (gap < 46 && q.mode !== 'film') { run(c); if (mine(c)) { say(K.mask, c.i ? 'Catch me? Never!' : 'Nobody catches me!', 2.2); sound.play('roar', { n: VOICE[K.tribe], at: c.at }); } }
    } else if (c.how === 'run') {
      /* he keeps a little way ahead of you, whatever you do: slower when you fall back, quicker when you come too close. (The longer it takes, the less) */
      const like = 15 - 5 * c.easy, fast = q === S ? S.speed : 19; let v = alone ? 15 : clamp(fast + (like - gap) * (gap > like ? 0.27 + 0.4 * c.easy : 1.3), 7, K.most); if (c.dash > 0) v = Math.max(v, (K.most + 3) * (1 - 0.45 * c.easy)); if (gap < 45 && (p.x - q.x) * -Math.sin(q.yaw) + (p.z - q.z) * -Math.cos(q.yaw) < 4) v = Math.max(v, Math.min(fast + 9, 40));   // (and when you have shot past him he comes past you again)
      if (c.rest > 0) { c.rest -= dt; v = 7; }
      c.v = ease(c.v, v, c.dash > 0 ? 5 : 2.4, dt); on(w, c.s, A); on(w, c.s + 2, B); const tx = B[0] - A[0], ty = B[1] - A[1], tz = B[2] - A[2], l = hyp(tx, ty, tz) || 1, dx = p.x - A[0], dy = p.y - A[1], dz = p.z - A[2], off = hyp(dx, dy, dz), step = (dx * tx + dy * ty + dz * tz) / l; if (off < 24) c.s += clamp(step, -0.3, 2.4);
      const far = off < 24 ? 8 + c.v * 0.85 : 6; on(w, c.s + far, B); const sw = K.swing * (1 - 0.8 * c.easy) * sst(24, 8, off), a = Math.sin(c.t * 1.55) * sw, h = hyp(tx, tz) || 1; steer(p, B[0] - tz / h * a, Math.max(B[1] + Math.sin(c.t * 1.1 + 1) * sw * 0.5, 32.4), B[2] + tx / h * a, c.v, 2.7, dt);
      /* now and then he looks back over his shoulder, to see whether you are still there */
      const back = Math.max(0, Math.sin(c.t * 0.9 - 0.6)); p.look = clamp(turnTo(p.yaw, bearing(p, q)), -1.5, 1.5) * sst(0.55, 0.9, back) * (gap < 60 ? 1 : 0);
      if (gap > 78 && !alone && c.dash <= 0 && (c.lost = (c.lost || 0) + dt) > 1.2) { c.lost = 0; c.how = 'wait'; c.rude = 0; c.hold = [p.x + p.vx * 0.7, Math.max(p.y + 4, 46), p.z + p.vz * 0.7]; } else if (gap < 60) c.lost = 0;
    } else if (c.how === 'hide') {   // among his army, with his wings round himself: if he cannot see you, you cannot see him
      shy(c, q, dt); const x = c.hold[0], y = c.hold[1], z = c.hold[2], d = hyp(p.x - x, p.y - y, p.z - z); if (d > 5) { steer(p, x, y, z, 31, 2.6, dt); c.hide = ease(c.hide, 0, 3, dt); } else { hover(p, x, y, z, bearing(p, q), dt, 1.6); c.hide = ease(c.hide, 1, 2.4, dt); if (c.hide > 0.5 && !c.hid) { c.hid = c.t; if (mine(c)) say(K.mask, 'I am not here.', 2.4, true); } if (c.hid && c.t - c.hid > 7) { c.hid = c.t; if (mine(c)) say(K.mask, pick(['Nobody here. Only a cloud.', 'I am a cloud. Go away.']), 2.6); } }
      if (c.hide < 0.5 && c.t > 9) c.hide = 1;
    } else if (c.how === 'spin') {   // round and round
      shy(c, q, dt); c.turnA += dt; const T = 3.3, k = clamp(c.turnA / T, 0, 1), W = 3.7, yaw = c.yaw0 - W * c.turnA; if (k < 1) { const r = 8.5; p.x = ease(p.x, c.hold[0] - Math.cos(yaw) * r, 9, dt); p.z = ease(p.z, c.hold[2] + Math.sin(yaw) * r, 9, dt); p.y = ease(p.y, c.hold[1] + 1.5 * Math.sin(c.turnA * 3), 4, dt); p.yaw = yaw; p.turn = 1; p.roll = ease(p.roll, -0.95, 5, dt); p.pitch = ease(p.pitch, 0, 4, dt); p.glide = 0; p.flap = (p.flap + dt * 1.6) % 1; p.t += dt; p.vx = p.vy = p.vz = 0; }
      else { if (!c.dizzy) { c.dizzy = 0.01; if (mine(c)) say(K.mask, 'Ooh. Why is the sky turning?', 2.8, true); } c.dizzy = ease(c.dizzy, 1, 3, dt); hover(p, c.hold[0] + 1.6 * Math.sin(c.t * 1.7), c.hold[1] + Math.sin(c.t * 2.3), c.hold[2] + 1.6 * Math.cos(c.t * 1.4), p.yaw + 0.5, dt, 2); p.roll = 0.42 * Math.sin(c.t * 2.9); p.look = 0.7 * Math.sin(c.t * 2.3); p.lookUp = 0.25 * Math.sin(c.t * 3.1); }
    }
    if (c.loop > 0) { c.loop += dt / 2.0; if (c.loop >= 1) { c.loop = 0; if (mine(c) && !c.peeped && S.mode === 'fly' && !SPK.scene.on && gapTo(S, p) < 70) { c.peeped = 1; peep(c); } } }
    /* the big one is too heavy to skim over the sea: he bounces like a flat stone. Oof! */
    const wet = !c.i && c.how === 'run' && p.y < 38 && fly.bed(p.x, p.z) < fly.sea - 1.5; if (wet || c.skip > 0) { const n = Math.floor(c.skip); c.skip += dt / 1.05; if (Math.floor(c.skip) > n) { if (wet) { bounce(c); } else c.skip = 0; } }
  }
  function bounce(c) { const p = c.p; B[0] = p.x; B[1] = fly.sea + 0.3; B[2] = p.z; fx.burst('splash', B, { size: 4.4, n: 40 }); fx.burst('steam', B, { size: 4.2, n: 9 }); sound.play('splash', { at: [p.x, fly.sea, p.z], loud: 1 }); if (gapTo(S, p) < 45) fly.cam.shake = Math.max(fly.cam.shake, 0.3); if (++c.oof === 1 && (mine(c) || gapTo(S, p) < 45)) say(c.K.mask, 'Oof! Oof! Too low!', 2.2, true); }
  /* low over the sea his wings whip up the water */
  function skim(c, dt) { if ((c.wet = (c.wet || 0) - dt) < 0 && c.p.y < 40 && hyp(c.p.x - S.x, c.p.z - S.z) < 90 && fly.bed(c.p.x, c.p.z) < fly.sea - 1) { c.wet = 0.14; fx.burst('splash', [c.p.x - Math.sin(c.p.yaw) * -3 + any(-3, 3), fly.sea + 0.25, c.p.z - Math.cos(c.p.yaw) * -3 + any(-3, 3)], { size: 1.5 * c.K.size, n: 6 }); } }
  /* where he hangs he keeps a little away from you, so that you never end up inside each other */
  function shy(c, q, dt) { const h = c.hold, dx = h[0] - q.x, dz = h[2] - q.z, d = hyp(dx, h[1] - q.y, dz), l = hyp(dx, dz) || 1, far = c.how === 'spin' && c.dizzy < 0.3 ? 19 : 13; if (d < far) { const k = (far - d) * 1.6 * dt / l; h[0] += dx * k; h[2] += dz * k; } }
  function run(c) { c.how = 'run'; c.ran = true; c.t = 0; c.dash = 1.8; c.lost = 0; c.s = c.fresh ? nearest(c.K.way, c.p) : 0; c.fresh = true; }
  /* a strap is open: he squeals, and tries something new to get rid of you */
  function trick(c) {
    const p = c.p, w = c.K.way; c.dash = (c.n === 1 ? 2.5 : 1.9) - 1.5 * c.easy; if (X.trick && X.trick(c)) return; if (c.n === 1) { const [a, b] = c.K.low, s = ((c.s % w.L) + w.L) % w.L; c.how = 'run'; if (s < w.mark[a] || s > w.mark[b]) c.s = w.mark[a]; if (c.i) { c.loop = 0.001; c.dash = 3.4 - 2 * c.easy; } } else if (c.i === 0) { const q = hunter(c), a = armies[0].at, dx = a[0] - q.x, dz = a[2] - q.z, l = hyp(dx, dz) || 1, far = Math.max(95, l), x = q.x + dx / l * far, z = q.z + dz / l * far; c.how = 'hide'; c.t = 0; c.hid = 0; c.hold = [x, Math.max(90, fly.tops(x, z) + 34), z]; }   /* (far enough away that nobody has to climb straight up) */ else { c.how = 'spin'; c.t = c.turnA = 0; c.yaw0 = p.yaw; c.hold = [p.x + Math.cos(p.yaw) * 8.5, Math.max(p.y + 3, 48), p.z - Math.sin(p.yaw) * 8.5]; }
  }

  /* the mouth goes with the words. (A single word is over at once: then the mouth stays open a moment longer) */
  function lips(o, name, dt) { const m = SPK.scene.mouth ? SPK.scene.mouth(name) : 0; o.lip = m > 0 ? 0.42 : Math.max(0, (o.lip || 0) - dt); return m > 0 ? 0.14 + m : o.lip > 0 ? 0.30 + 0.24 * Math.sin(S.t * 19) : 0; }
  /* his dragon takes on what he does: where he is, how he looks, his mask, his scarf */
  function dress(c, dt) {
    const p = c.p, q = c.d.pose, K = c.K; c.talk = Math.max(0, c.talk - dt); const m = lips(c, c.off ? K.name : K.mask, dt); p.jaw = ease(p.jaw, m || (c.talk > 0 && !SPK.scene.on ? 0.32 + 0.30 * Math.sin(p.t * 17) : c.gasp || 0), 20, dt); put(c.base, p, K.size); Object.assign(q, c.base.pose); if (m || c.talk > 0) q.lookPitch = (q.lookPitch || 0) + 0.07 * Math.sin(p.t * 9); q.roll += c.dizzy * 0.1 * Math.sin(p.t * 5);
    if (c.loop > 0) { const u = c.loop, a = TAU * (u - 0.10 * Math.sin(TAU * u)), R = 8.5; q.x -= Math.sin(p.yaw) * Math.sin(a) * R; q.z -= Math.cos(p.yaw) * Math.sin(a) * R; q.y += R * (1 - Math.cos(a)); q.pitch = p.pitch + a; q.roll = 0; }
    if (c.skip > 0) { const u = c.skip % 1; q.y += (6.2 * Math.sin(PI * u) - 3.0) * sst(0, 0.5, c.skip); q.pitch += 0.42 * Math.cos(PI * u); }
    q.mood = c.mood; q.moodK = ease(q.moodK || 0, 1, 5, dt); q.hug = Math.max(c.hug, c.hide * 0.9); q.cheer = c.cheer || 0; q.sit = c.sit || 0; c.loose = ease(c.loose, clamp((c.my + c.their) / 3, 0, 1) * 0.92, 6, dt); c.d.loose = c.off ? 0 : clamp(c.loose + (c.safe > 0.6 ? 0.10 * Math.sin(p.t * 22) * c.safe : 0) + c.dizzy * 0.06 * Math.sin(p.t * 7), 0, 1);
    const h = dragon.spot(c.d, 'head', HEAD); for (let k = 0; k < 3; k++) c.buckle[k] = h.p[k] - h.f[k] * 0.95 * K.size + h.u[k] * 0.10; c.at[0] = p.x; c.at[1] = p.y + 1.8 * K.size; c.at[2] = p.z;
    if ((c.tailT += dt) > 0.24) { c.tailT = 0; const t = c.tail, z = t[0]; for (let k = 0; k < 11; k++) t[k] = t[k + 1]; t[11] = z; } const e = c.tail[11]; e[0] = q.x + Math.sin(q.yaw) * 2 * K.size; e[1] = q.y + 2.2 * K.size; e[2] = q.z + Math.cos(q.yaw) * 2 * K.size;
  }
  /* his colour in the air: a long trail of little lights from his scarf, a soft shine round him, and real light on whoever is near */
  function shine(c) { const film = SPK.scene.on; if (!c.off && !(c.how === 'which' && kit.brave)) { if (!film) { fx.trail(c.tail, c.K.col, 0.85); fx.glow(c.at, 6.5 * c.K.size, c.K.col, 0.42 + 0.10 * Math.sin(S.t * 5)); fx.glow(c.buckle, 1.1 * c.K.size, HOT[c.i], 0.9); } SPK.light(c.at, 22, c.K.col, 0.8); } if (c.dizzy > 0.3 && !c.off && Math.random() < 0.05) { B[0] = c.buckle[0]; B[1] = c.buckle[1] + 1.4; B[2] = c.buckle[2]; fx.burst('star', B, { size: 0.75, n: 2 }); } }

  /* ---------- the straps ---------- */
  const total = c => c.my + c.their, straps = () => caps.reduce((n, c) => n + c.n, 0), open = () => caps.filter(c => c.off).length;
  let aimed = null; const target = () => aimed;
  /* whom this child is after: with two children its own captain first, alone the red one first; but whoever has another one right in front of the nose may have that one */
  function choose() { const [r, b] = caps, o = aimed === r ? b : r; if (!aimed || aimed.off) { aimed = r.off && b.off ? null : r.off ? b : b.off ? r : mine(r) ? r : b; return; } if (!o.off && gapTo(S, o.p) < 24 && gapTo(S, aimed.p) > 60) { aimed = o; if (o.how === 'wait') o.rude = 0; } }
  function loosen(dt) {
    const kind = GIFTS[S.tribe][0], flash = kind === 'flash'; let best = null, bd = 99; for (const c of caps) { c.safe = Math.max(c.how === 'seek' || (c.how === 'hide' && c.hide < 0.5) || (c.how === 'spin' && c.dizzy < 0.4) || (!c.i && c.n === 1 && c.oof < 3 && c.age < 10) ? 0.7 : 0, c.safe - dt);   // (first the joke, then the strap)
      c.hot = Math.max(0, c.hot - dt * 2); if (c.off) continue; const d = hyp(c.buckle[0] - S.x, c.buckle[1] - S.y - 1.5, c.buckle[2] - S.z), a = Math.abs(turnTo(S.yaw, Math.atan2(-(c.buckle[0] - S.x), -(c.buckle[2] - S.z)))); if (d < bd && d < REACH + 4 + 10 * c.easy && a < (flash ? 1.9 : 1.15 + 0.4 * c.easy)) { bd = d; best = c; } }
    const c = S.mode === 'fly' ? best : null; S.aim = c ? c.buckle : null; S.near = false; if (!c) return null;
    fx.glow(c.buckle, 1.5 * c.K.size, TOUCH[kind], 0.35 + 0.2 * Math.sin(S.t * 7) + c.hot * 0.5); if (!(kit.held > 0.22 && S.breath > 0) || c.safe > 0) return c;
    c.my = Math.min(c.my + dt / STRAP * (1 + 0.6 * c.easy), Math.max(c.my, c.n + 1.02 - c.their)); c.since = 0; c.hot = 1; if (flash) { fx.glow(c.buckle, 4.5, TOUCH.flash, 0.5 + 0.4 * Math.sin(S.t * 11)); c.squint = 1; } SPK.light(c.buckle, 13, TOUCH[kind], 0.9);
    if (Math.floor(S.t * 11) !== Math.floor((S.t - dt) * 11)) fx.burst(kind === 'fire' ? 'spark' : kind === 'venom' ? 'drip' : kind === 'frost' ? 'snow' : 'star', c.buckle, { size: 0.55, n: 2 }); if (Math.floor(kit.held * 2.4) !== Math.floor((kit.held - dt) * 2.4)) sound.play(kind === 'frost' ? 'crystal' : 'sizzle', { at: c.buckle, n: c.n + 1 }); return c;
  }
  const SQUEAL = [['Hey! That tickles!', 'Who turned off the light?'], ['Eek! My pretty mask!', 'Wheeeee! Round and round!']];
  /* has a strap just come open? (Each iPad finds out for itself: what both children have done is added up) */
  function straps_(c) {
    if (c.off || total(c) < c.n + 1 - 1e-6) return; c.n++; c.safe = 3.2 - 1.6 * c.easy; c.since = c.age = 0; story(); const near = gapTo(S, c.p) < 60; fx.burst('pop', c.buckle, { size: 1.1 * c.K.size }); fx.burst('star', c.buckle, { size: 1.1, n: 6 }); sound.play('pop', { n: c.n - 1, at: c.at }); sound.play('mask', { n: c.n, at: c.at }); for (const a of armies) a.gasp = 0.9; if (near) { fly.cam.shake = Math.max(fly.cam.shake, 0.35); }
    if (c.n < 3) { if (keep(c)) trick(c); if (mine(c) || near) say(c.K.mask, SQUEAL[c.i][c.n - 1], 2.2, true); else c.talk = 1.5; return; } unmask(c, near);
  }
  function story() { kit.count = straps(); if (aimed) kit.ui.marks('knot', aimed.n, 3); }
  function unmask(c, near) {
    c.off = true; c.offT = S.t; c.mood = 'surprised'; c.how = 'free'; c.loop = 0; c.friend = !kit.mate || near ? S : kit.mate.n; seats(armies[c.i], c.i);
    if (near && S.mode !== 'film') unveil(c); else { if (dragon.toss) dragon.toss(c.d); c.d.mask = null; sound.play('mask', { at: c.at, n: 4 }); sound.play('gasp', { at: c.at }); tell(c.i ? 'The blue mask is off!' : 'The red mask is off!', 2.8); } choose(); if (aimed) { kit.reach(2); story(); if (!SPK.scene.on) next(); }
  }
  /* an army that has stopped: it hangs in the air like the seats round a stage and stares at the middle. (Towards the sun there is a gap) */
  function seats(a, i) { if (!a) return; a.mood = 'rows'; a.to = MID; a.fire = 0; a.r = 40; a.at[0] = MID[0] + (i ? 66 : -66); a.at[1] = MID[1] + 2; a.at[2] = MID[2] + 35; }
  const next = () => { say(aimed.K.mask, aimed.i ? 'Ha ha! He lost his mask!' : 'Ha! He lost his mask!', 2.4); tell(kit.mate && !mine(aimed) ? 'Now help your friend!' : aimed.i ? 'Now catch the Blue Captain!' : 'Now catch the Red Captain!', 3); };

  /* ---------- the child behind him ---------- */
  function chase(dt) {
    const c = aimed, I = fly.input, push = hyp(I.x, I.y), goal = c ? c.i + ':' + c.n + c.how : ''; if (goal !== goalWas) { goalWas = goal; idle = 0; } idle = push < 0.12 ? idle + dt : 0; X.idle = idle; sleepy = push > 0.12 || I.power || I.flap || I.slow ? 0 : sleepy + dt; if (!c || S.mode !== 'fly') { fly.anchor = null; S.hang = false; return; } if (X.chase && X.chase(c, dt)) return;
    const still = (c.how === 'hide' && gapTo(c.p, { x: c.hold[0], y: c.hold[1], z: c.hold[2] }) < 9) || c.how === 'spin', p = c.how === 'spin' ? middle : c.p; if (still && c.how === 'spin') { p.x = heart[0] = c.hold[0]; p.y = c.hold[1]; heart[1] = p.y + 2; p.z = heart[2] = c.hold[2]; }   // (while he goes round and round you look at the middle, or you would get dizzy too)
    const d = gapTo(S, p), want = bearing(S, p), off = turnTo(S.yaw, want), kind = GIFTS[S.tribe], b = c.buckle; kit.lead(c.how === 'spin' ? heart : c.at, dt, c.K.col, 70); S.hang = still && d < 17 && !I.flap;
    /* the wind behind him carries you along, a little; and when the thumb has been off the stick for four seconds: after him */
    const k = (push < 0.12 && !kit.hint ? 0.1 : 0.32 + 0.35 * c.easy) + (kit.hint ? 0.9 : sst(4, 5.5, idle) * 0.9), steerOn = S.park < 0.02 ? 1 : 0; if (steerOn) { S.turn += clamp(-off * 1.5, -1, 1) * k * 3.4 * dt; const up = clamp(Math.atan2(p.y - 5.2 * sst(6, 14, d) - S.y, Math.max(hyp(p.x - S.x, p.z - S.z), 6)), -0.7, 0.6); S.pitch += (up - S.pitch) * clamp(0.5 + k, 0, 1.3) * 2.4 * dt * (Math.abs(I.y) > 0.2 ? 0.35 : 1); }
    if (!still && Math.abs(off) < 1.1 && d > 11 && !I.slow) S.speed += 6 * 0.75 * dt; if (d < 11 && Math.abs(off) < 1.2 && !still) S.speed += (c.v - S.speed) * Math.min(1, 4 * dt) * sst(11, 6, d); if (still && d < 36) S.speed += (Math.max(5, d * 0.7) - S.speed) * Math.min(1, (I.flap ? 5 : 2.2) * dt);
    if (still && d < 40) { spot.at[0] = p.x; spot.at[1] = p.y; spot.at[2] = p.z; spot.up = c.how === 'spin' ? -5 : 0.6; fly.anchor = spot; } else fly.anchor = null;
    /* the camera helps to keep him in the picture: from a little higher and from beside, so that your own head does not hide him, and turned a little towards him */
    const cam = fly.cam, by = still && d < 34 ? 0 : sst(80, 45, d) * sst(2.4, 1.2, Math.abs(off)); seeing = ease(seeing, by, 1.5, dt); cam.side = Math.max(cam.side, 0.62 * seeing); if (!O.held && d < 80) { O.idle = 0; O.yaw = ease(O.yaw, clamp(turnTo(cam.yaw, want) * 0.32, -0.42, 0.42) * by, 1.6, dt); O.pitch = ease(O.pitch, clamp(clamp(-0.03 + 0.72 * Math.atan2(p.y - S.y, Math.max(d, 8)), -0.30, 0.75) - cam.pitch, -0.28, 0.42) * by, 2.4, dt); }
    /* streaks of air rush past, and where he skims the sea it splashes */
    if ((streak -= dt) < 0 && S.speed > 16) { streak = 0.15; const x = Math.cos(S.yaw), z = -Math.sin(S.yaw), sd = (Math.random() < 0.5 ? -1 : 1) * any(4, 12), fx_ = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); fx.burst('wind', [S.x + fx_ * 24 + x * sd, S.y + any(-4, 8), S.z + fz * 24 + z * sd], { size: 1.0, n: 1, dir: [-fx_, 0, -fz] }); }
    /* right behind his tail for too long: he beats his wings, and you turn head over heels. Once */
    if (d < 19 && Math.abs(off) < 0.7 && c.how === 'run' && c.safe <= 0 && !c.gusted && c.easy < 0.4 && c.hot <= 0 && S.breath === 0) c.gust += dt; else c.gust = Math.max(0, c.gust - dt); if (c.gust > 2.6) { c.gusted = true; c.gust = 0; c.rest = 2.6; fx.burst('wind', [S.x, S.y + 1.5, S.z], { size: 1.8, dir: kit.v3.norm([S.x - p.x, 0.1, S.z - p.z]) }); sound.play('gust', { at: c.at }); sound.play('tumble'); fly.tumble([p.x, p.y, p.z]); fly.cam.shake = 0.8; say(c.K.mask, c.i ? 'Whoops! Was that my tail?' : 'Whoosh! Watch my wings!', 2.4, true); }
    /* which button now? */
    const inReach = S.aim === b, ui = kit.ui; ui.pulse('power', !!(inReach && S.breath === 0 && c.safe < 0.6)); if (inReach && S.breath === 0 && c.safe <= 0) c.since += dt * 0.7; const slow = d > 42 && !I.flap && Math.abs(off) < 0.9 && c.how === 'run' && c.dash <= 0; since = slow ? since + dt : 0; ui.pulse('flap', since > 0.8);
    if (inReach && !told.now && c.safe <= 0) { told.now = 1; told.at = S.t; tell('Now! Hold ' + kind[1] + '!', 3, true); } else if (inReach && S.breath === 0 && told.now && S.t - told.at > 7.5) { told.at = S.t; tell(still ? 'There he is! Hold ' + kind[1] + '!' : 'Hold ' + kind[1] + ' close behind him!', 3); } if (S.breath > 0) told.at = S.t; if (since > 4 && !told.flap) { told.flap = 1; tell('Hold Flap to catch up!', 3); }
    if (c.how === 'hide' && c.hid && !told.hide) { told.hide = 1; tell('He hides! Follow the red lights', 3); }
  }
  const spot = { at: [0, 0, 0], r: 13, up: 0.6 }, middle = { x: 0, y: 0, z: 0 }, heart = [0, 0, 0];
  /* the longer nothing happens, the easier it gets; in the end a friend opens the strap */
  function help(dt) {
    for (const c of caps) {
      if (c.off) continue; const after = !kit.mate ? aimed === c : true; if (after && S.mode !== 'film') { c.since += dt; c.age += dt; } const quick = sleepy > 8 && mine(c); c.easy = Math.max(clamp((c.since - (quick ? 6 : 9)) / (quick ? 10 : 22), 0, 1), clamp((c.age - 24) / 20, 0, 1)); const wait = c.age > 46 ? 0 : quick ? 14 : 36;   /* (since: how long nothing has happened. age: how long this strap has taken so far) */ if (!keep(c) || !after) continue;
      const f = pal && pal.with === c ? pal : null; if (c.since > wait && c.safe <= 0) { c.my = Math.min(c.my + dt / 3.4, Math.max(c.my, c.n + 1.02 - c.their)); c.hot = 1; if (f) f.help = 0.5; if (Math.floor(S.t * 6) !== Math.floor((S.t - dt) * 6)) fx.burst(f && f.d.tribe === 'rain' ? 'drip' : 'spark', c.buckle, { size: 0.6, n: 2 }); if (total(c) >= c.n + 1 - 1e-6) straps_(c); }
    }
  }

  /* ---------- a friend of yours, when you are alone: it keeps the other captain busy, and helps when you cannot get on ---------- */
  const CHAT = ['I nearly had him! Nearly!', 'My wings need a snack.'];
  function hire() { const tribe = S.tribe === 'sky' ? 'rain' : 'sky'; pal = { d: kit.add({ tribe, light: 1 }), name: tribe === 'sky' ? 'Waffle' : 'Pickle', p: pilot(S.x + 16, S.y + 4, S.z - 6, PI), with: null, t: 0, breath: 0, puff: 3, help: 0, lines: 0 }; put(pal.d, pal.p, 1); }
  function friend(dt) {
    const f = pal, p = f.p, d = f.d, [r, b] = caps, c = r.off ? (b.off ? null : b) : b.off ? r : aimed === r ? b : r; f.with = c; f.t += dt; f.puff -= dt; f.help = Math.max(0, f.help - dt); let blow = false; p.spin = 0; p.look = 0; p.face = null;
    if (c && kit.phase_ === 'chase') {
      const q = c.p; if (X.palTo) steer(p, X.palTo[0], X.palTo[1], X.palTo[2], 34, 2.8, dt); else if (c === aimed) { const y = bearing(S, q), sd = f.help > 0 ? 9 : 17, up = f.help > 0 ? 2 : 7; steer(p, q.x + Math.cos(y) * sd - Math.sin(y) * 3, q.y + up + Math.sin(f.t * 0.9), q.z - Math.sin(y) * sd - Math.cos(y) * 3, 33, 2.2, dt); }   // (beside him, never between him and you)
      else steer(p, q.x + Math.sin(q.yaw) * 12 + Math.cos(q.yaw) * 3, q.y + 2.5 + 2 * Math.sin(f.t * 0.9), q.z + Math.cos(q.yaw) * 12 - Math.sin(q.yaw) * 3, 33, 2.2, dt);
      if (f.help > 0) { blow = true; p.look = clamp(turnTo(p.yaw, bearing(p, q)), -1.2, 1.2); } else { blow = f.puff < 0; if (f.puff < -1.2) { f.puff = any(3.5, 6); f.roll = 0.001; } } if (f.roll) { f.roll += dt / 0.9; p.spin = TAU * sst(0, 1, f.roll); if (f.roll >= 1) f.roll = 0; }
    } else beside(p, S, 0, dt, f.t);
    if (X.quiet) blow = false; f.breath = blow ? Math.min(1, f.breath + dt * 5) : 0; p.jaw = ease(p.jaw, blow ? 1 : lips(f, f.name, dt), 14, dt); d.warm = ease(d.warm, blow && d.tribe === 'sky' ? 1 : 0, 8, dt); put(d, p, 1); if (blow) { const m = dragon.spot(d, 'mouth', MOUTH), venom = d.tribe === 'rain', aim = f.help > 0 && c && gapTo(p, c.p) < 30 ? c.buckle : null; fx.stream(venom ? 'venom' : 'fire', m.p, aim ? kit.v3.norm(kit.v3.sub(aim, m.p)) : m.f, aim, dt, f.breath, f); if (!f.spat) { f.spat = true; sound.play(venom ? 'spit' : 'roar', { n: VOICE[d.tribe], at: m.p }); } } else f.spat = false;
  }
  /* flying along with somebody. k: 0 behind, 1 on the left, 2 on the right, 3 far on the left. (shape: how wide the picture is; on an upright iPad they come closer, or they would not be seen) */
  function beside(p, q, k, dt, t) { const a = q.yaw, sd = (k === 1 ? -13.5 : k === 2 ? 12 : k === 3 ? -24 : 5) * clamp(shape / 1.2, 0.68, 1), fw = k === 3 ? 2 : k ? 9 : -13, sp = q.speed === undefined ? 18 : q.speed; p.face = null; steer(p, q.x + Math.cos(a) * sd - Math.sin(a) * fw, q.y + (k ? 1.5 : 6) + 1.5 * Math.sin(t * 0.8 + k), q.z - Math.sin(a) * sd - Math.cos(a) * fw, Math.max(20, sp + 9), 2.3, dt); }

  /* at the party they fly to your left and right. But while you go round by yourself you are seen from outside the ring: then they fly on its inside, one before and one behind you, or the big one would hide you altogether */
  function company(c, i, dt) { const k = sst(0.05, 0.6, S.round || 0); if (k <= 0) { beside(c.p, S, i + 1, dt, S.t); return; } const x = MID[0] - S.x, z = MID[2] - S.z, d = hyp(x, z) || 1, fw = i ? -15 : 15, in_ = i ? 9 : 12, a = S.yaw, sd = (i ? 12 : -13.5) * (1 - k), f0 = 9 * (1 - k) + fw * k; c.p.face = null; steer(c.p, S.x + x / d * in_ * k + Math.cos(a) * sd - Math.sin(a) * f0, S.y + 1.5 + 1.5 * k + 1.5 * Math.sin(S.t * 0.8 + i), S.z + z / d * in_ * k - Math.sin(a) * sd - Math.cos(a) * f0, Math.max(20, S.speed + 9), 2.3, dt); }

  /* while a mask falls the others wait behind you, out of the picture */
  function aside(c, dt, now) { const b = S.yaw + PI, x = S.x - Math.sin(b) * 24, z = S.z - Math.cos(b) * 24, put_ = (p, k) => hover(p, x + Math.cos(b) * k, S.y + 7, z - Math.sin(b) * k, S.yaw, dt, now ? 0 : 1.5); if (pal) { pal.t += dt; put_(pal.p, 13); pal.breath = 0; pal.p.jaw = 0; put(pal.d, pal.p, 1); pal.d.shown = !SPK.scene.on || gapTo(S, pal.p) > 18; } for (const o of caps) if (o !== c && o.off) { put_(o.p, -13); dress(o, dt); o.d.shown = !SPK.scene.on || gapTo(S, o.p) > 18; } }

  /* ---------- the crowd ---------- */
  /* the way of the chase, for the crowd: everybody streams along it, the captain's own army with him and with you, the other one against you. So dragons shoot past you all the time, left and right and overhead */
  const road = { w: KIND[0].way, s: 0, v: 14, at(s, o) { return on(road.w, s, o); } };
  function crowd(dt) {
    const t = aimed, on_ = kit.phase_ === 'chase' && t && !t.off, still = on_ && (t.how === 'hide' || t.how === 'spin'), runs = on_ && (t.ran || t.how === 'run'); if (runs) { if (!keep(t)) t.s = nearest(t.K.way, t.p); const to = t.s - Math.min(gapTo(S, t.p), 70); if (road.w !== t.K.way || Math.abs(to - road.s) > 40) { road.w = t.K.way; road.s = to; } road.s = ease(road.s, to, 3, dt); road.v = ease(road.v, S.speed, 2, dt); }
    if (on_ && !SPK.scene.on && S.mode === 'fly') { if (t.how === 'spin') part(SPK.cam, heart, 5, 17, 45); else part(SPK.cam, t.at, 2, 6, 3); } else if (!SPK.scene.on) { if (kit.phase_ === 'party' && S.mode === 'fly') { ME[0] = S.x; ME[1] = S.y + 2; ME[2] = S.z; part(SPK.cam, ME, 10, 16, 5); } else part(null); }   // (nor anybody's fire right before your eyes)   // (nobody gets between you and him)
    /* (now and then somebody breathes a flame into the sky, to look dangerous.) Until he runs the two armies wheel over the bay. Round a captain who hides his army draws close together, and the other one goes round them all in a wide ring. The army of a captain who has lost his mask flies with you from then on: a lane of dragons to your left and right */
    if (kit.phase_ === 'chase' && !hushed && !(X.crowd && X.crowd(on_ ? t : null, dt))) for (let i = 0; i < armies.length; i++) {
      const a = armies[i], c = caps[i], K = KIND[i], h = on_ ? t.hold : c.hold; a.gasp = Math.max(0, (a.gasp || 0) - dt); a.fire = ease(a.fire || 0, runs && !SPK.scene.on && !c.off ? 0.09 : 0, 1.5, dt); if (a.fire < 0.01) a.fire = 0; a.wide = clamp(shape / 1.44, 0.55, 1.1);
      if (c.off && !still) { if (on_ && !SPK.scene.on && S.mode !== 'film') { a.mood = 'escort'; a.at[0] = S.x; a.at[1] = S.y; a.at[2] = S.z; a.yaw = S.yaw; } else if (a.mood === 'escort' && !on_) seats(a, i); continue; }
      if (still) { const came = a.still === t; a.still = t; a.mood = 'circle'; a.r = c === t ? (t.how === 'hide' ? 25 : 42) : 62; a.at[0] = h[0]; a.at[1] = h[1] + (c === t ? (t.how === 'spin' ? 24 : 3) : 16); a.at[2] = h[2]; if (!came && SPK.army.gather) SPK.army.gather(a); continue; }   // (they are there before you)
      a.still = null; if (runs) { a.mood = 'rush'; a.road = road; a.way = c === t ? 1 : -1; }
      else { a.mood = 'circle'; a.r = 42; a.at[0] = K.wheel[0]; a.at[1] = K.wheel[1]; a.at[2] = K.wheel[2]; }
    }
    if ((crowdT -= dt) < 0) { crowdT = any(5, 7.5); if (kit.phase_ === 'chase' && !SPK.scene.on) sound.play('crowd', { at: armies.length ? armies[Math.random() < 0.5 ? 0 : 1].at : MID, loud: 0.7 }); }
    /* somebody shoots past close by: a whoosh */
    whoosh -= dt; if (S.mode === 'fly' && whoosh < 0 && SPK.army.near) { A[0] = S.x; A[1] = S.y + 1; A[2] = S.z; const n = SPK.army.near(A); if (n && hyp(n[0] - S.x, n[1] - S.y, n[2] - S.z) < 9) { whoosh = 0.9; sound.play('gust', { at: [n[0], n[1], n[2]], loud: 0.45 }); fly.cam.shake = Math.max(fly.cam.shake, 0.22); } }
  }
  /* fireworks: a ball of coloured light high in the air, sparks, and for a moment everything round it is lit up */
  const flash = { at: [0, 0, 0], col: WARM, t: 9 }, PARTY = [[1.0, 0.45, 0.12], [1.0, 0.20, 0.14], [0.20, 0.50, 1.0], [1.0, 0.80, 0.30], [0.35, 1.0, 0.65], [0.95, 0.35, 0.85]];
  function rocket(x, y, z, big) { const col = pick(PARTY), at = [x, y, z], s = big || 1; fx.burst('poof', at, { size: 2.6 * s, n: 11, color: col }); fx.burst('spark', at, { size: 2.6 * s, n: 12 }); sound.play('firework', { at, loud: 0.8 }); flash.at = at; flash.col = col; flash.t = 0; }
  function rockets(dt) { flash.t += dt; if (flash.t < 0.7) SPK.light(flash.at, 75, flash.col, (SPK.sky.dark > 0.5 ? 2.2 : 1.2) * (1 - flash.t / 0.7)); }
  /* anywhere above the heads of the crowd, but where it can be seen: in front of whoever plays */
  function shoot(n) { for (let i = 0; i < n; i++) { const a = S.yaw + any(-0.55, 0.55), r = any(34, 62); rocket(S.x - Math.sin(a) * r, clamp(S.y + any(6, 24), 74, 150), S.z - Math.cos(a) * r, any(0.8, 1.3)); } }
  const ring = { at: [0, 0, 0], r: 36, y: 99 };
  /* little Crumb has found the red mask, and it is far too big for him. He pops up right in front of you, flies backwards and is very proud; then he hops onto Rumble's back, and there he stays */
  let imp = null; const PROUD = 5.4, HOP = 1.3;
  function crumb(dt) {
    if (!imp) { if (kit.phase_ !== 'party' || kit.clock < 3.4 || SPK.scene.on || S.mode !== 'fly') return; imp = { d: kit.add({ tribe: 'ice', light: 1, baby: 1, mask: 'red' }), p: pilot(S.x - Math.sin(S.yaw) * 22, S.y - 16, S.z - Math.cos(S.yaw) * 22, S.yaw), t: 0, from: [0, 0, 0], said: 0 }; }
    const k = imp, p = k.p; k.t += dt; p.t += dt; p.turn = p.look = p.lookUp = p.glide = 0; p.flap = (p.flap + dt * 2.6) % 1;
    if (k.t < PROUD) { const a = S.yaw, fw = 7 * clamp(shape / 1.3, 0.6, 1), sd = -4.4, w = 1 - Math.exp(-6 * dt), up = 4.6 + 0.8 * Math.sin(k.t * 5) - 14 * sst(0.7, 0, k.t); p.x += (S.x - Math.sin(a) * fw + Math.cos(a) * sd - p.x) * w; p.y += (S.y + up - p.y) * w; p.z += (S.z - Math.cos(a) * fw - Math.sin(a) * sd - p.z) * w; const c = SPK.cam || [S.x, S.y, S.z]; p.yaw += turnTo(p.yaw, Math.atan2(-(c[0] - p.x), -(c[2] - p.z))) * w; p.pitch = 0.12; p.roll = 0.16 * Math.sin(k.t * 6.3); p.legs = 1; p.fold = 0; k.from[0] = p.x; k.from[1] = p.y; k.from[2] = p.z;
      if (k.t > 0.55 && !k.said) { k.said = 1; sound.play('squeak', { n: 3, at: [p.x, p.y, p.z] }); fx.burst('star', [p.x, p.y + 1, p.z], { size: 0.8, n: 5 }); say('Crumb', 'Boo! I am the captain now!', 2.6, true); }
    } else { const b = dragon.spot(caps[0].d, 'back').p, u = sst(PROUD, PROUD + HOP, k.t), h = Math.sin(PI * clamp((k.t - PROUD) / HOP, 0, 1)), r = caps[0].d.pose; p.x = k.from[0] + (b[0] - k.from[0]) * u; p.y = k.from[1] + (b[1] - k.from[1]) * u + 4 * h; p.z = k.from[2] + (b[2] - k.from[2]) * u; p.yaw += turnTo(p.yaw, r.yaw) * (1 - Math.exp(-6 * dt)); p.pitch = u < 1 ? 0.3 * h : r.pitch; p.roll = u < 1 ? 0 : r.roll; p.fold = 1 - 0.96 * h; p.legs = h; if (u >= 1) { p.look = 0.7 * Math.sin(k.t * 0.8); p.flap = 0; } }
    p.jaw = lips(k, 'Crumb', dt); put(k.d, p, 0.75); k.d.pose.mood = 'happy'; k.d.pose.moodK = 1; k.d.loose = 0.35 + 0.2 * Math.sin(k.t * 9);
  }
  function party(dt) {
    const m = kit.mate && kit.mate.n, blow = (S.breath > 0.3 && S.mode === 'fly') || !!(m && m.seen && m.breath > 0.3); if (blow && !blew) { answers++; reply = 1.6; A[0] = S.x; A[1] = S.y; A[2] = S.z; ringOf(A); } blew = blow; if (blow) { reply = Math.max(reply, 0.7); since += dt; if (since > 1.7) { since = 0; answers++; } } else since = 0; reply -= dt; if (reply > 0) idle = 0;
    const on_ = reply > 0; for (let i = 0; i < 2; i++) if (armies[i]) armies[i].fire = ease(armies[i].fire || 0, on_ ? 1 : 0.16, on_ ? 7 : 2, dt); if ((rockT -= dt) < 0) { rockT = on_ ? any(0.25, 0.5) : any(1.3, 2.4); shoot(1); } if (on_ && S.t - roarT > 3) { roarT = S.t; sound.play('crowdcheer', { at: MID }); }
    /* the crowd comes along wherever you go; and a thumb off the stick means: round and round in the middle of it */
    fly.stage = ring; ring.at[0] = MID[0]; ring.at[1] = ring.y; ring.at[2] = MID[2]; const in_ = sst(0.05, 0.6, S.round || 0), ox = S.x - MID[0], oz = S.z - MID[2], od = hyp(ox, oz) || 1; armies.forEach((a, i) => { const k = 1 - Math.exp(-(0.5 + 0.9 * in_) * dt), y = S.yaw, sd = i ? 26 : -26, x0 = S.x + Math.cos(y) * sd - Math.sin(y) * 16, z0 = S.z - Math.sin(y) * sd - Math.cos(y) * 16, x1 = MID[0] - ox / od * 13 + (i ? 12 : -12), z1 = MID[2] - oz / od * 13; a.r = 42 - 16 * in_; a.at[0] += (x0 + (x1 - x0) * in_ - a.at[0]) * k; a.at[1] += (clamp(S.y + 2 - 14 * in_, 78, 134) - a.at[1]) * k; a.at[2] += (z0 + (z1 - z0) * in_ - a.at[2]) * k; });
    /* the two friends fly beside you, and the small one cannot stop doing loops */
    caps.forEach((c, i) => { c.t += dt; c.mood = 'happy'; c.hug = ease(c.hug, 0, 3, dt); if (i && !c.loop && c.t > 5) { c.t = 0; c.loop = 0.001; } company(c, i, dt); if (c.loop > 0) { c.loop += dt / 2; if (c.loop >= 1) c.loop = 0; } c.fire = on_ && !c.loop ? Math.min(1, (c.fire || 0) + dt * 5) : 0; c.gasp = c.fire; c.p.lookUp = 0.55 * sst(0, 1, c.fire); c.d.warm = ease(c.d.warm, c.fire, 8, dt); dress(c, dt);
      if (c.fire > 0.05) { const m = dragon.spot(c.d, 'mouth', MOUTH); fx.stream('fire', m.p, m.f, null, dt, c.fire, c); } else if (Math.random() < dt * 0.5) fx.burst('heart', c.at, { size: 1, n: 2 }); }); rockets(dt);
  }

  /* ================================================= the films ================================================= */
  const mix = kit.v3.mix, look3 = (yaw, r) => [-Math.sin(yaw) * r, -Math.cos(yaw) * r], wide = (a, k) => Math.max(1, Math.pow(1.35 / a, k || 0.8));   // (wide: on an upright iPad the camera steps back)
  /* a shot may have a lamp: a soft light above the camera, so that a face with the sun behind it can be seen. (By day such lights hardly show, so it has to be strong) */
  const LAMP = [1.0, 0.82, 0.62];   // (near: a small lamp close to the faces, which leaves the rock under them in the evening light)
  function film(shots, done, keep) { S.hang = false; fly.stage = null; talk.length = 0; busy = 0; idle = sleepy = 0; fly.anchor = null; S.aim = null; S.near = false; kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); for (const s of shots) { const f = s.cam, go = s.start, w = s.free || [5, 9, 8]; let live = 0; s.start = () => { live = 1; if (go) go(); }; s.cam = (t, u, a) => { const c = f(t, u, a || 1.44); c.pos[1] = Math.max(c.pos[1], fly.tops(c.pos[0], c.pos[2]) - 8, fly.floor(c.pos[0], c.pos[2]) + 1.5); if (!live) return c;   // (not yet: scene.js only asks beforehand which land will be seen)
      shape = a || 1.44; part(c.pos, c.at, w[0], w[1], w[2], live === 1); live = 2; if (s.lamp) { const k = Math.min(1, (s.near || 28) / (hyp(c.pos[0] - c.at[0], c.pos[1] - c.at[1], c.pos[2] - c.at[2]) || 1)); for (let i = 0; i < 3; i++) A[i] = c.at[i] + (c.pos[i] - c.at[i]) * k; A[1] += s.near ? 7 : 8; const dx = c.at[0] - c.pos[0], dz = c.at[2] - c.pos[2], l = hyp(dx, dz) || 1, q = s.near ? 0 : 9; A[0] += dz / l * q; A[2] -= dx / l * q; SPK.light(A, s.near ? 18 : 46, LAMP, s.lamp * (s.near ? 1 : 0.65)); } return c; }; } SPK.scene.play({ shots, keep: !!keep }, () => { part(null); done(); }); }
  /* the crowd leaves the view free between two places: a cone, r0 wide at the eye, r1 at the place and `more` blocks behind it. (Every shot may say how wide: free: [r0, r1, more]) */
  const part = (from, to, r0, r1, more, now) => { if (SPK.army.part) SPK.army.part(from, to, r0, r1, more, now); };
  /* your dragon in a film: in the air on one spot, looking at something */
  function pose(x, y, z, yaw, dt, o) { S.mode = 'film'; const soft = o && o.soft, k = soft ? 1 - Math.exp(-soft * dt) : 1; S.x += (x - S.x) * k; S.y += (y + 0.3 * Math.sin(S.t * 1.4) - S.y) * k; S.z += (z - S.z) * k; S.yaw += turnTo(S.yaw, yaw) * k; S.speed = 0; S.turn = ease(S.turn, 0, 4, dt); S.roll = ease(S.roll, 0.04 * Math.sin(S.t), soft ? 4 : 60, dt); S.pitch = ease(S.pitch, 0, soft ? 3 : 60, dt); S.slow = ease(S.slow, 0.8, soft ? 2 : 60, dt); S.lift = S.brake = S.park = S.windy = S.dip = 0; S.glide = ease(S.glide, 0, 3, dt); S.fold = 0; S.legs = 1; S.hide = ease(S.hide, 0, 3, dt); S.beat = 1.05; }
  const sit = () => { S.mode = 'film'; Object.assign(S, { x: fly.home[0], z: fly.home[1], y: fly.floor(fly.home[0], fly.home[1]), yaw: PI + 0.25, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, lift: 0, brake: 0, fold: 1, legs: 0, glide: 0, hide: 0, beat: 0 }); };
  /* back to flying. (Also when the film was skipped after a tenth of a second: everything is said here once more) */
  function off_(x, y, z, yaw, speed) { Object.assign(S, { mode: 'fly', x, y, z, yaw, pitch: 0.05, roll: 0, turn: 0, speed, slow: 0, lift: 0, brake: 0, admire: 0, hang: false, park: 0, parked: 0, fold: 0, legs: 1, spin: 0, whirl: 0, push: 0, aim: null, near: false, windy: 0, dip: 0 }); }
  /* how your own dragon feels in a film. (The storybook leaves moodK at 0) */
  const feel = m => { fly.pose.mood = m; fly.pose.moodK = m ? 1 : 0; };
  const both = dt => { for (const c of caps) dress(c, dt); };
  const afresh = () => { const C = fly.cam; C.p = C.q = C.k = C.side = 0; C.snap = true; };   // (the usual camera must not remember where you hovered before the film: it would look there, and not at you)
  /* the two captains nose to nose. gap: how far apart their middles are. sd: -1 changes sides (so that in the hug both faces look towards us). The small one comes up a little higher, or the big one would hide him */
  function nose(gap, dt, soft, y, sd) { const [r, b] = caps, h = y || 0, k = sd || 1; hover(r.p, MID[0] - k * gap * 0.55, MID[1] + h, MID[2], -k * PI / 2, dt, soft); hover(b.p, MID[0] + k * gap * 0.45, MID[1] + h + (k < 0 ? 0.9 + 2.1 * sst(12, 4, gap) : 0.9 * sst(4, 12, gap)), MID[2], k * PI / 2, dt, soft); }

  /* the camera close to a face. r: how near, turn: how far round to the side (0: straight in front), up: how much higher */
  function face(c, r, turn, up, a, fov, roll) { const h = dragon.spot(c.d, 'head', HEAD).p, y = c.d.pose.yaw, k = r * wide(a, 0.6), s = c.K.size; return { pos: [h[0] - Math.sin(y + turn) * k, h[1] + up, h[2] - Math.cos(y + turn) * k], at: [h[0] + Math.sin(y) * 0.8 * s, h[1] - 0.35 * s, h[2] + Math.cos(y) * 0.8 * s], fov: fov || 40, roll: roll || 0 }; }

  /* the camera from which the setting sun stands exactly behind a place. r: how far away from it, lift: how much higher than that line, side: how far beside it */
  function against(at, r, lift, side) { const q = SPK.sky.sun('sunset'), h = hyp(q[0], q[2]) || 1, x = q[0] / h, z = q[2] / h; return { pos: [at[0] - x * r + z * (side || 0), at[1] - 0.091 * r + (lift || 0), at[2] - z * r - x * (side || 0)], at: at.slice(), fov: 44, roll: 0 }; }
  const M1 = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, M2 = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, noses = () => { const a = dragon.spot(caps[0].d, 'mouth', M1).p, b = dragon.spot(caps[1].d, 'mouth', M2).p; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };

  /* film 1: the quarrel */
  function quarrel(done) {
    const [r, b] = caps, RC = r.K.mask, BC = b.K.mask, hx = fly.middle[0], hz = fly.middle[1], hy = fly.floor(hx, hz), up = (who, h) => { who.p.lookUp = h; }; let bump = 0;
    film([
      { secs: 4.6, free: [9, 9, -70], start() { sit(); nose(24, 0, 0); }, step(t, dt) { nose(24, dt, 4); both(dt); S.aim = MID; S.near = true; S.fold = 1 - 0.5 * sst(2.2, 3.4, t); }, say: [[0.5, '', 'That evening the sky was full of dragons.']],
        cam: (t, u, a) => ({ pos: [hx + 6.5 - 2 * u, hy + 1.6 + 5.5 * sst(0.1, 1, u), hz - 13 * wide(a) - 1.5 * u], at: mix([hx - 3, hy + 5, hz + 12], [MID[0] + 2, MID[1] - 14, MID[2] + 10], sst(0.12, 0.8, u)), fov: 52, roll: 0 }) },
      { secs: 3.4, lamp: 7, start() { nose(27, 0, 0); both(0.001); }, step(t, dt) { nose(27, dt, 5); r.p.x += 1.6 * sst(0.4, 0.8, t) * sst(2.9, 2.2, t); up(r, 0.1); both(dt); }, say: [[0.45, RC, 'You put out our lamps!']],
        cam: (t, u, a) => face(r, 9.5 - 1.5 * u, 0.50 - 0.06 * u, -0.9, a, 42, -0.05 + 0.03 * u) },
      { secs: 2.7, lamp: 6, start() { nose(27, 0, 0); both(0.001); }, step(t, dt) { nose(27, dt, 5); b.p.x -= 1.6 * sst(0.35, 0.7, t) * sst(2.5, 1.9, t); up(b, 0.12); both(dt); }, say: [[0.35, BC, 'No, YOU did!']],
        cam: (t, u, a) => face(b, 6.6 - 0.8 * u, -0.62 + 0.1 * u, 0.3, a, 40, 0.05) },
      { secs: 6.4, lamp: 3, free: [7, 15, 55], start() { nose(20, 0, 0); both(0.001); bump = 0; }, step(t, dt) { const g = t < 1.1 ? 20 : t < 2.2 ? 17.4 : t < 3.2 ? 15.2 : t < 4.5 ? 12.6 : 15.8; nose(g, dt, t < 4.5 ? 7 : 2.5); if (t > 4.15 && !bump) { bump = 1; const at = noses(); sound.play('mask', { n: 3, at }); fx.burst('star', at, { size: 1.3, n: 9 }); fly.cam.shake = 0.5; } r.p.roll = b.p.roll = 0; if (t > 4.6) { r.p.roll = 0.10 * Math.sin(t * 9) * sst(6.2, 4.8, t); b.p.roll = -r.p.roll; } both(dt); },
        say: [[0.3, RC, 'Did not!'], [1.35, BC, 'Did too!'], [2.4, RC, 'Did NOT!'], [3.35, BC, 'Did THREE!'], [4.9, RC, 'Three?']],
        cam: (t, u, a) => against(noses(), (25 - 6 * u) * wide(a), 0.4) },
      { secs: 3.6, start() { sit(); S.fold = 0.4; r.how = b.how = 'wait'; }, step(t, dt) { const k = sst(0.2, 3.5, t), st = home(); S.mode = 'film'; S.beat = 1.35; S.fold = 0.4 * (1 - sst(0, 0.4, t)); S.legs = sst(0.4, 1.2, t); S.yaw = PI; S.pitch = 0.42 * Math.sin(PI * clamp(t / 3.6, 0, 1)); S.x = fly.home[0] + (st[0] - fly.home[0]) * k; S.z = fly.home[1] + (st[2] - fly.home[1]) * k; S.y = Math.max(hy + (st[1] - hy) * k, fly.floor(S.x, S.z) + 0.02); S.aim = MID; S.near = true; away(dt); both(dt); }, say: [[0.2, '', 'A mask hides a friend. Take them off!']],
        cam: (t, u, a) => ({ pos: [S.x + 5.5 - 5 * u, S.y + 4.5, S.z - 15 * wide(a, 0.5)], at: [S.x - 2 * (1 - u), S.y + 5 + 4 * u, S.z + 14], fov: 52, roll: 0 }) },
    ], done);
  }
  /* where the play begins: in the air over the beach, the armies ahead */
  const home = () => [30 + (two.on ? (two.host ? 6 : -6) : 0), 62, -4];
  function away(dt) { for (const c of caps) { const w = c.K.way.p, x = kit.mate || !c.i ? w[0] : c.K.home[0] + 20; hover(c.p, x, w[1], w[2], c.i ? PI / 2 : bearing(c.p, S), dt, 1.6); c.hold = [x, w[1], w[2]]; } }

  /* the oldest joke of all: where is he? He is behind you */
  function peep(c) {
    c.how = 'film'; const p = c.p, yaw = S.yaw, fx_ = -Math.sin(yaw), fz = -Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw); let top = 0, side = 1; for (let k = 0; k < 14; k++) top = Math.max(top, fly.tops(S.x + fx_ * k * 7, S.z + fz * k * 7)); const y1 = Math.max(S.y, top + 12), v = 13;
    const go = (dt, look) => { S.mode = 'film'; S.x += fx_ * v * dt; S.z += fz * v * dt; S.y += (y1 - S.y) * (1 - Math.exp(-1.6 * dt)); S.yaw = yaw; S.pitch = ease(S.pitch, 0.04, 3, dt); S.roll = ease(S.roll, 0, 4, dt); S.turn = ease(S.turn, 0, 4, dt); S.slow = ease(S.slow, 0, 3, dt); S.speed = v; S.lift = S.brake = S.park = 0; S.glide = ease(S.glide, 0.2, 2, dt); S.fold = 0; S.legs = 1; S.beat = 0.9; S.near = false; S.aim = null; S.aimYaw = ease(S.aimYaw, look, 7, dt); };
    const lurk = (k, back, up, dt, soft) => { side = ease(side, k, 5, dt); const w = 1 - Math.exp(-(soft || 9) * dt); p.x += (S.x - fx_ * back + sx * side * 3.4 - p.x) * w; p.y += (S.y + up - p.y) * w; p.z += (S.z - fz * back + sz * side * 3.4 - p.z) * w; p.yaw += turnTo(p.yaw, yaw) * w; p.vx = fx_ * v; p.vy = 0; p.vz = fz * v; p.pitch = 0.05; p.roll = 0.12 * Math.sin(p.t * 6); p.turn = 0; p.spin = 0; p.glide = 0; p.flap = (p.flap + dt * 1.7) % 1; p.fold = 0; p.legs = 1; p.t += dt; };
    const others = (dt, now) => { if (now) for (const o of [pal, ...caps]) if (o && o !== c && (o === pal || o.off)) { const k = o === pal ? 20 : -20; Object.assign(o.p, { x: S.x - fx_ * 40 + sx * k, y: S.y + 14, z: S.z - fz * 40 + sz * k, yaw, vx: 0, vy: 0, vz: 0 }); } if (pal) { pal.t += dt; steer(pal.p, S.x - fx_ * 40 + sx * 20, S.y + 14, S.z - fz * 40 + sz * 20, 24, 2, dt); pal.p.jaw = 0; put(pal.d, pal.p, 1); } for (const o of caps) if (o !== c && o.off) { steer(o.p, S.x - fx_ * 40 - sx * 20, S.y + 14, S.z - fz * 40 - sz * 20, 24, 2, dt); dress(o, dt); } };
    const front = (r, up, a) => ({ pos: [S.x + fx_ * r * wide(a) + sx * 1.5, S.y + up, S.z + fz * r * wide(a) + sz * 1.5], at: [S.x - fx_ * 2, S.y + 3.2, S.z - fz * 2], fov: 44, roll: 0 });
    film([
      { secs: 3.7, lamp: 5, start() { side = 1; lurk(1, 8.5, 2.6, 9, 99); others(0.001, true); }, step(t, dt) { go(dt, t < 0.5 ? 0 : t < 1.7 ? 0.95 : t < 2.9 ? -0.95 : 0); lurk(t < 1.5 ? 1 : -1, 8.5, 2.6 + 0.4 * Math.sin(t * 5), dt); others(dt); c.p.look = 0; dress(c, dt); }, say: [[0.4, '', 'Where did he go?'], [2.2, c.K.mask, 'Hee hee!']], cam: (t, u, a) => front(17 - 2.5 * u, 4.4, a) },
      { secs: 1.9, lamp: 5, step(t, dt) { go(dt, t < 0.9 ? 1.25 : 0.4); lurk(-1.1 - 1.3 * sst(0.7, 1.4, t), 6.5 - 26 * sst(0.75, 1.8, t), 3.4, dt, 14); feel('surprised'); others(dt); dress(c, dt); if (t > 0.35 && !c.boo) { c.boo = 1; sound.play('roar', { n: VOICE.sand, at: c.at }); } }, say: [[0.2, c.K.mask, 'BOO!']], cam: (t, u, a) => front(14, 3.8, a) },
    ], () => { feel(); S.aimYaw = 0; off_(S.x, S.y, S.z, yaw, 17); c.loop = 0; c.how = 'run'; c.dash = 2.2; c.safe = 2.2; const w = c.K.way, s = nearest(w, p), [a, b] = c.K.low; c.s = s < w.mark[a] || s > w.mark[b] ? w.mark[a] : s; });
  }

  /* the last strap is open. High over the bay, with the evening sky behind him and the sun beside his head: the mask trembles, slips, whirls away, and a big friendly face looks at you. (He is taken there at the cut: wherever you catch him, this picture is always the same) */
  function unveil(c) {
    const p = c.p, K = c.K, name = K.name, i = c.i, X = MID[0] + (two.on ? (two.host ? -18 : 30) : 14), Y = MID[1] + 5, Z = MID[2] + 10, to = 0.12 + (i ? 0.34 : -0.34), fx_ = -Math.sin(to), fz = -Math.cos(to), sx = Math.cos(to), sz = -Math.sin(to), my = [X + fx_ * 17, Y - 0.6, Z + fz * 17], side = i ? -1 : 1; let gone = false; hushed = true; armies.forEach(seats);
    const others = v => { if (pal) pal.d.shown = v; for (const o of caps) if (o !== c && o.off) o.d.shown = v; }, drop = () => { if (gone) return; gone = true; if (c.d.mask && dragon.toss) dragon.toss(c.d); c.d.mask = null; c.d.loose = 0; sound.play('mask', { at: c.at, n: 4 }); sound.play('gasp', { at: c.at }); };
    const act = (t, dt, soft, far) => { c.dizzy = ease(c.dizzy, 0, 4, dt); c.hide = c.skip = 0; const k = far || 0; pose(my[0] + fx_ * k, my[1], my[2] + fz * k, to + PI, dt, { soft }); aside(c, dt); others(false); S.aim = c.buckle; S.near = true; hover(p, X, Y, Z, to, dt, soft); };
    film([
      { secs: 5.6, lamp: 4, free: [6, 13, 30], start() { act(0, 0, 0, 14); dress(c, 0.001); c.d.loose = 0.86; if (SPK.army.snap) armies.forEach(SPK.army.snap); }, step(t, dt) { act(t, dt, 6, 14); const w = sst(0, 0.7, t) * (gone ? 0 : 1); p.look = 0.22 * Math.sin(t * 21) * w + (gone ? 0.14 * Math.sin((t - 0.95) * 2.2) : 0); p.lookUp = gone ? -0.10 : 0.10 * Math.sin(t * 17) * w; c.gasp = gone ? 0.30 * sst(2.0, 1.2, t) : 0; c.mood = gone ? (t < 2.3 ? 'surprised' : 'happy') : 'cross'; if (t > 0.95) drop(); dress(c, dt); if (!gone) c.d.loose = 0.86 + 0.14 * Math.sin(t * 23); }, say: [[2.0, name, i ? 'Oops. Hello. I am Tumble.' : 'Oh! Hello. I am Rumble.']],
        cam: (t, u, a) => face(c, (8.4 - 3.0 * sst(0.7, 2.4, t) - 0.4 * u) * (0.35 + 0.65 * K.size), side * (0.10 - 0.42 * sst(0.6, 5.6, t)), 0.35 - 0.2 * u, a, 42, 0.03 * side) },
      { secs: 2.9, lamp: 4, free: [9, 21, 70], start() { hover(p, X, Y, Z, to, 0, 0); }, step(t, dt) { act(t, dt, 6); const q = side * 13.2; S.x = X - sx * q; S.z = Z - sz * q; S.y = Y + 0.3 + 0.3 * Math.sin(S.t * 1.4); S.yaw = to; p.look = -side * 0.62 * sst(0.1, 0.5, t) * sst(2.7, 2.2, t); p.lookUp = 0; c.mood = 'happy'; feel('happy'); dress(c, dt); }, say: [[0.2, name, i ? 'Please do not laugh at my nose.' : 'That mask made me so grumpy.']],
        cam: (t, u, a) => { const q = side * 5.6, r = (23.5 - 1.6 * u) * wide(a, 0.9); return { pos: [X - sx * q + fx_ * r, Y + 3.2, Z - sz * q + fz * r], at: [X - sx * q, Y + 2.0, Z - sz * q], fov: 44, roll: 0 }; } },
    ], () => { SPK.scene.stop(); afresh(); hushed = false; drop(); feel(); for (const o of caps) o.d.shown = true;   /* (stop: a cut to behind your dragon. The camera used to fly back, and your own wing hung in the picture) */
      if (pal) pal.d.shown = true; c.dizzy = c.hide = c.gasp = 0; c.mood = 'happy'; off_(my[0], my[1], my[2], to + PI, 14); choose(); if (aimed) { if (!kit.mate) { const q = aimed.p, y = S.yaw + 0.35 * side, x = S.x - Math.sin(y) * 60, z = S.z - Math.cos(y) * 60, h = S.y + 3; Object.assign(q, { x, y: h, z, vx: 0, vy: 0, vz: 0, yaw: y + PI }); aimed.how = 'wait'; aimed.hold = [x, h, z]; aimed.rude = 0; aimed.fresh = true; } else S.yaw = bearing(S, aimed.p); aimed.since = 0; story(); next(); } });
  }

  /* the rock on which they sat as children, with the evening sun behind it. (Seen from the land side the sun stands exactly behind them) */
  const ROCK = [97.8, 60], rockAt = [97.8, 56, 60]; let kids = [];
  /* somebody sits on it. sd: how far to the left of its middle (as we see it), turn: how far he turns to the other one */
  function perch(p, sd, turn, dt) { p.x = ROCK[0] + sd; p.z = ROCK[1]; p.y = kit.ground(p.x, p.z) + 0.02; p.yaw = 0.12 + turn; p.pitch = p.roll = p.turn = p.vx = p.vy = p.vz = p.spin = p.flap = p.glide = p.legs = 0; p.fold = 1; p.t += dt; }
  function children() { kids = [['mud', 'red', 1.25, 0.74], ['sand', 'blue', -1.05, 0.58]].map(([tribe, ribbon, sd, size], i) => ({ d: kit.add({ tribe, ribbon, light: 1, baby: 1, shown: false }), p: pilot(ROCK[0], 60, ROCK[1], 0), sd, size, i })); }
  function remember(t, dt) { for (const k of kids) { const q = k.d.pose, s = k.i ? -1 : 1, near = sst(1.2, 2.2, t); perch(k.p, k.sd - s * 0.25 * near, 0, dt); k.p.look = s * 0.75 * sst(0.4, 0.9, t) * (1 - 0.55 * near); k.p.lookUp = 0.05 + (k.i ? 0.14 : -0.12) * near; put(k.d, k.p, k.size); q.sit = 1; q.mood = near > 0.6 ? 'laugh' : 'happy'; q.moodK = 1; q.roll = -s * 0.14 * near; } }
  /* film 2: they know each other */
  function reunion() {
    kit.phase('film2'); const [r, b] = caps; for (const c of caps) { c.dizzy = c.hide = c.gasp = c.hug = c.sit = c.skip = 0; c.loop = 0; c.mood = 'surprised'; c.d.mask = null; c.d.ribbon = c.K.key; } let hugged = false; music(''); children();
    const st = two.on ? (two.host ? 3.5 : -3.5) : 0, stage = (dt, soft, by) => { pose(MID[0] + st + (by ? 21 : 0), MID[1] - 3, MID[2] - (by ? 15 : 21), PI + (by ? 0.7 : 0), dt, { soft }); S.aim = MID; S.near = true; }, stare = to => armies.forEach((a, i) => { seats(a, i); if (to) { a.to = to; a.at[0] = to[0] + (i ? 66 : -66); a.at[1] = to[1] + 26; a.at[2] = to[2] + 44; } if (SPK.army.snap) SPK.army.snap(a); });
    const embrace = () => { if (hugged) return; hugged = true; music('friends'); sound.play('hug', { at: rockAt }); SPK.sky.set('night', 12); fx.burst('heart', [rockAt[0], rockAt[1] + 5, rockAt[2]], { size: 1.8, n: 12 }); };
    /* side by side on their rock; the small one leans on the big one, and the big one spreads his wing behind him */
    const cuddle = (t, dt) => { for (const c of caps) { const s = c.i ? -1 : 1, near = sst(0.5, 1.5, t); perch(c.p, s * (c.i ? 2.5 : 1.8) - s * (c.i ? 1.3 : 0.5) * near, -s * 0.10 * near, dt); c.p.look = s * 0.8 * sst(0.1, 0.5, t) * (1 - 0.45 * near); c.p.lookUp = (c.i ? -0.30 : -0.75) * near; c.p.roll = -s * (c.i ? 0.20 : 0.08) * near; c.sit = 1; c.hug = c.i ? 0 : 0.5 * sst(1.1, 2.1, t); c.mood = near > 0.7 ? 'laugh' : 'happy'; dress(c, dt); } };
    const left = two.on && !two.host, guest = (dt, soft) => pose(ROCK[0] + (left ? 15 : -13.5), rockAt[1] + 4.5, ROCK[1] + 2, 0.12 + (left ? -0.75 : 0.75), dt, { soft });   // (you are there too: in the air beside them)
    let hushed_ = false; film([
      { secs: 2.6, free: [10, 26, 0], start() { nose(17, 0, 0, 0, -1); stage(0, 0); if (SPK.acts.done.dance) armies.forEach((a, i) => { if (a.mood === 'dance' && a.dance) { a.dance.at[0] = MID[0]; a.dance.at[1] = MID[1] - 4; a.dance.at[2] = MID[2]; a.dance.yaw = PI; a.dance.form = 'helix'; a.dance.hole = 24; a.dance.clock = 0; for (const m of a.dance.moves) m.at = -99; if (SPK.army.snap) SPK.army.snap(a); } else stare(); }); else stare(); }, step(t, dt) { stage(dt, 5); nose(17 + 10 * sst(0.5, 1.1, t), dt, 6, 0, -1); both(dt); if (t > 0.5 && !hushed_) { hushed_ = true; sound.play('gasp', { at: MID }); } },
        cam: (t, u, a) => ({ pos: [MID[0] - 5, MID[1] + 5 - 2 * u, MID[2] - (36 - 6 * u) * wide(a, 1.05)], at: [MID[0] + 1, MID[1] + 2.5, MID[2]], fov: 54, roll: 0 }) },
      { secs: 2.2, lamp: 6, free: [5, 10, 26], start() { stare(); nose(27, 0, 0, 0, -1); both(0.001); }, step(t, dt) { nose(27, dt, 4, 0, -1); b.gasp = 0.2; b.p.look = 0.14 * Math.sin(t * 5); both(dt); }, say: [[0.35, 'Tumble', 'Rumble?!']], cam: (t, u, a) => face(b, 5.4 - 0.7 * u, 0.5, 0.2, a, 42, -0.03) },
      { secs: 2.2, lamp: 7, free: [6, 13, 26], start() { nose(27, 0, 0, 0, -1); both(0.001); }, step(t, dt) { nose(27, dt, 4, 0, -1); b.gasp = 0; r.gasp = 0.25; r.p.lookUp = 0.06; both(dt); }, say: [[0.35, 'Rumble', 'Tumble?!']], cam: (t, u, a) => face(r, 8.2 - 1.1 * u, -0.5, -0.2, a, 42, 0.03) },
      /* and all at once both of them see it before them again: two little dragons on a rock, in the evening sun */
      { secs: 5.0, lamp: 3.6, near: 8, fade: 0.8, free: [14, 26, 200], start() { r.gasp = 0; for (const c of caps) c.d.shown = false; if (pal) pal.d.shown = false; for (const k of kids) k.d.shown = true; remember(0, 0); music('friends'); }, step(t, dt) { remember(t, dt); stage(dt, 0); if (t > 2.6 && t - dt <= 2.6) { fx.burst('heart', [rockAt[0], kids[0].p.y + 3.2, rockAt[2]], { size: 0.7, n: 4 }); sound.play('hug', { at: rockAt }); } }, say: [[1.1, '', 'Best friends, from when they were small.']],
        cam: (t, u, a) => { rockAt[1] = kids[0].p.y; const c = against([ROCK[0], rockAt[1] + 1.35, ROCK[1]], (13 - 2.4 * u) * wide(a), 0.35); c.fov = 34; return c; } },
      { secs: 4.8, lamp: 3, fade: 0.5, free: [8, 20, 10], start() { for (const k of kids) k.d.shown = false; for (const c of caps) c.d.shown = true; if (pal) pal.d.shown = true; nose(20, 0, 0, 0, -1); r.gasp = b.gasp = 0; stage(0, 0, 1); }, step(t, dt) { stage(dt, 5, 1); nose(20 - 3.4 * sst(0.4, 3, t), dt, 4, 0, -1); r.mood = b.mood = t > 3.4 ? 'laugh' : 'happy'; if (t > 3.6) { const k = Math.sin(t * 15) * 0.09; r.p.pitch = 0.3 + k; b.p.pitch = 0.3 - k; } both(dt); }, say: [[0.35, 'Rumble', 'You still owe me a fish!'], [2.6, 'Tumble', 'I ate it. Sorry!']],
        cam: (t, u, a) => against(noses(), (25 - 2 * u) * wide(a), 0.6) },
      /* the same rock, the same sun, the same two */
      { secs: 6.4, lamp: 4, near: 9, free: [16, 26, 110], start() { stare([ROCK[0], 62, ROCK[1]]); cuddle(0, 0); guest(0, 0); }, step(t, dt) { cuddle(t, dt); feel('happy'); guest(dt, 5); S.aim = rockAt; S.near = true; if (t > 1.1) embrace(); if (t > 3.0) glad(dt, sst(3.0, 4.0, t), rockAt); },
        cam: (t, u, a) => { rockAt[1] = r.p.y; const c = against([ROCK[0], rockAt[1] + 3.95 + 0.7 * sst(2.8, 5.8, t), ROCK[1]], (21 - 2.5 * sst(0, 2.4, t) + 13.5 * sst(2.8, 6.2, t)) * wide(a), 0.6); c.fov = 38 + 8 * sst(2.8, 6.2, t); return c; } },   // (near, while it is quiet; and back when the whole sky bursts out)
      { secs: 5.2, lamp: 2.4, near: 11, free: [8, 9, -3], start() { cuddle(9, 0); }, step(t, dt) { cuddle(9, dt); guest(dt, 5); glad(dt, 1, rockAt); }, cam: (t, u, a) => ({ pos: [ROCK[0] - 9 + 5 * u, rockAt[1] - 5 + 3 * u, ROCK[1] - 21 * wide(a, 0.4)], at: [ROCK[0] - 1, rockAt[1] + 9 + 4 * u, ROCK[1]], fov: 60, roll: 0.02 }) },
    ], () => { feel(); embrace(); music('friends'); SPK.sky.set('night', 7); for (const k of kids) kit.leave(k.d); kids = []; const at = [MID[0] + st * 3, MID[1] - 4, MID[2] - 46]; for (const c of caps) { c.d.shown = true; c.sit = c.hug = 0; c.mood = 'happy'; c.gasp = 0; c.t = 0; Object.assign(c.p, { x: at[0] + (c.i ? -13 : 14), y: at[1] + 3, z: at[2] + 10, yaw: PI, fold: 0, legs: 1, look: 0, lookUp: 0 }); } if (pal) { pal.d.shown = true; Object.assign(pal.p, { x: at[0] + 6, y: at[1] + 7, z: at[2] - 12, yaw: PI }); } night = true; cheers(); if (SPK.army.snap) for (const a of armies) SPK.army.snap(a); off_(at[0], at[1], at[2], PI, 15); afresh(); kit.phase('party'); answers = 0; reply = 0; since = 0; rockT = 0.5; told.party = 0; kit.ui.marks(null); });
  }
  function cheers() { armies.forEach((a, i) => { a.mood = 'cheer'; a.r = 32; a.lights = 1; a.at[0] = MID[0] + (i ? 18 : -18); a.at[1] = MID[1] - 7; a.at[2] = MID[2] + 4; }); }
  /* the crowd breaks out in cheers: everybody breathes fire into the sky, and it bangs and glitters */
  function glad(dt, k, at) { const M = at || MID; if (!night) { night = true; armies.forEach(a => { a.mood = 'cheer'; a.r = 44; a.lights = 1; }); sound.play('crowdcheer', { at: M }); ringOf(M); } for (const a of armies) a.fire = k; if ((rockT -= dt) < 0) { rockT = any(0.28, 0.6); const a = any(0, TAU), r = any(14, 46); rocket(M[0] + Math.sin(a) * r, M[1] + any(12, 42), M[2] + 16 + Math.cos(a) * r * 0.7, any(0.8, 1.4)); } A[0] = M[0]; A[1] = M[1] + 26; A[2] = M[2] - 18; SPK.light(A, 80, WARM, 0.5 * k); rockets(dt); if (Math.random() < dt * 4) fx.burst('heart', [M[0], M[1] + 6, M[2]], { size: 1.2, n: 2 }); }

  /* film 3: it was the mountain. (lineUp: the two friends and you side by side, looking at it. They stay like that behind the end card) */
  let lineUp = null, glows = false; const EMBER = [1.0, 0.36, 0.08], hillAt = [HILL[0] - 2, 0, HILL[1] - 1];
  function tremble() {
    kit.phase('film3'); const [r, b] = caps, L = lamps[3], hy = kit.ground(HILL[0], HILL[1]); hillAt[1] = hy + 4; music(''); boomed = glows = false; for (const c of caps) { c.loop = 0; c.hug = 0; c.gasp = 0; c.d.warm = 0; } let relit = false, seen_ = 0; const st = two.on ? (two.host ? 4.5 : -4.5) : 0;
    const row = lineUp = (dt, soft) => { hover(r.p, MID[0] - 9.5, MID[1] + 0.6, MID[2] - 2, 0.12, dt, soft); hover(b.p, MID[0] + 9.5, MID[1] + 1.4, MID[2] - 2, -0.12, dt, soft); pose(MID[0] + st, MID[1], MID[2] + 3, 0, dt, { soft }); S.aim = hillAt; S.near = true; if (pal) { pal.breath = pal.p.jaw = 0; hover(pal.p, MID[0] + 22, MID[1] - 2.4, MID[2] + 1, -0.2, dt, soft); put(pal.d, pal.p, 1); pal.d.shown = true; } if (glows) { fx.glow([HILL[0], hy + 5, HILL[1]], 26, EMBER, 0.55 + 0.18 * Math.sin(S.t * 2.1)); fx.beam([HILL[0], hy - 2, HILL[1]], 46, 6, EMBER, 0.42 + 0.12 * Math.sin(S.t * 2.1)); SPK.light(hillAt, 60, WARM, 1.2); } };
    const hush = (y, z, now) => armies.forEach((a, i) => { if (now && SPK.army.remove) { SPK.army.remove(a); a = armies[i] = SPK.army.add({ n: 45, side: i, at: [MID[0] + (i ? 46 : -46), MID[1] + y, MID[2] + z], r: 40, mood: 'rows', lights: 1, to: hillAt }); } a.mood = 'rows'; a.fire = 0; a.to = hillAt; a.at[0] = MID[0] + (i ? 46 : -46); a.at[1] = MID[1] + y; a.at[2] = MID[2] + z; a.r = 40; });   // (first behind you, then below and in front: ninety heads, all turned to the mountain)
    const when = 2.0 + ((sound.when && sound.when.cough) || 2) - 1.4, again = () => { if (relit) return; relit = true; L.lit = true; L.heat = 1; L.size = 0.15; fx.burst('catch', L.bowl, { size: 1 }); ringOf(L.bowl); sound.play('catch', { n: 3, at: L.bowl }); };
    film([
      { secs: 6.2, lamp: 2.6, free: [10, 20, 34], start() { row(0, 0); both(0.001); sound.play('rumble', { at: hillAt }); hush(12, 58, true); L.lit = false; }, step(t, dt) { row(dt, 5); fly.cam.shake = Math.max(fly.cam.shake, 0.75 * sst(0, 0.8, t) * sst(4.2, 2.6, t)); for (const l of lamps) if (l !== L) l.dip = Math.max(l.dip, 0.55 * sst(3, 0.4, t)); r.mood = b.mood = 'surprised'; if (t > 1.6) { b.p.look = 0.9 * sst(1.6, 2.1, t) * sst(4.4, 3.8, t); r.p.look = -0.8 * sst(3.5, 4.0, t) * sst(5.9, 5.3, t); } both(dt); }, say: [[1.9, 'Tumble', 'Rumble? Was that your tummy?'], [4.3, 'Rumble', 'No. That was not me.']],
        cam: (t, u, a) => ({ pos: [MID[0] + 2.5 - 3 * u, MID[1] + 4.6, MID[2] - (31 - 3 * u) * wide(a)], at: [MID[0], MID[1] + 2.6, MID[2]], fov: 46, roll: 0.02 * Math.sin(t * 3) }) },
      { secs: when + 3.4, start() { row(0, 0); hush(-31, -34); }, step(t, dt) { row(dt, 5); both(dt); if (!boomed && t > 0.6) { boomed = true; sound.play('cough', { at: hillAt }); } const boom = when + 0.6; if (crack) { crack.open = sst(boom - 1.6, boom, t); crack.warm = sst(boom - 1.4, boom, t) * sst(boom + 2.6, boom + 0.5, t); if (crack.warm > 0.01) SPK.light(hillAt, 60, WARM, 1.8 * crack.warm); } fly.cam.shake = Math.max(fly.cam.shake, 0.55 * sst(boom - 1.4, boom, t) * sst(boom + 0.8, boom, t)); if (t >= boom && t - dt < boom) { fx.burst('cough', [HILL[0], hy + 0.5, HILL[1]], { size: 1.5 }); fly.cam.shake = 1.3; for (const l of lamps) l.dip = 1; glows = true; } if (t > boom + 1.6) again(); },
        cam: (t, u, a) => { const k = sst(0.7, 1.9, t), e = [MID[0] + 5, MID[1] + 11, MID[2] + 26 * wide(a, 0.5)]; return { pos: mix(e, [HILL[0] + 44, hy + 26, HILL[1] + 62 * wide(a, 0.6)], k), at: mix([MID[0] - 6, MID[1] + 4, MID[2] - 40], [HILL[0], hy + 10, HILL[1]], sst(0.3, 1.5, t)), fov: 50, roll: 0 }; } },
      { secs: 4.9, lamp: 2.6, free: [9, 14, 8], start() { again(); row(0, 0); both(0.001); seen_ = 0; }, step(t, dt) { seen_++; row(dt, 5); r.mood = b.mood = 'calm'; r.p.look = 0.9 * -sst(0.2, 0.7, t) * sst(4.9, 4.4, t); b.p.look = 0.9 * sst(2.4, 2.9, t) * sst(4.9, 4.4, t); both(dt); }, say: [[0.4, 'Rumble', 'It was never you.'], [2.7, 'Tumble', 'It was never US.']],
        cam: (t, u, a) => ({ pos: [MID[0] + 2, MID[1] + 4.6, MID[2] - (29 - 2 * u) * wide(a)], at: [MID[0], MID[1] + 2.8, MID[2]], fov: 46, roll: 0 }) },
      /* (a cut to behind their backs, and slowly nearer to what they all look at) */
      { secs: 3.8, lamp: 2.6, free: [9, 14, 8], start() { row(0, 0); r.p.look = b.p.look = 0; both(0.001); }, step(t, dt) { seen_++; row(dt, 5); r.mood = b.mood = 'surprised'; both(dt); }, say: [[0.35, '', 'It was the MOUNTAIN.']],
        cam: (t, u, a) => ({ pos: [MID[0] + 7, MID[1] + 8.5, MID[2] + (30 - 3 * u) * wide(a, 0.6)], at: [MID[0] - 18, MID[1] + 1, MID[2] - 60], fov: 54 - 2 * u, roll: 0 }) },
    ], () => { again(); glows = true; if (seen_ < 40) hush(-31, -34, true); if (crack) { crack.open = 1; crack.warm = 0.25; } for (const c of caps) c.p.look = 0; row(0, 0); kit.phase('end'); }, true);
  }

  /* ================================================= once for every picture ================================================= */
  const music = n => SPK.music.play(n);
  function stepChase(dt) {
    choose(); loosen(dt); for (const c of caps) straps_(c); help(dt); chase(dt);
    for (const c of caps) {
      if (c.off) { if (S.mode !== 'film') { c.t += dt; c.mood = 'happy'; beside(c.p, c.friend || S, S.hang || S.park > 0.02 ? 3 : c.i + 1, dt, S.t); dress(c, dt); } } else if (c.how !== 'film') { if (keep(c)) { if (c.far) seize(c); flee(c, dt); } else watch(c, dt); dress(c, dt); skim(c, dt); }
    }
    if (pal && S.mode !== 'film') friend(dt); crowd(dt); const [r, b] = caps; if (r.off && b.off && !SPK.scene.on && S.mode !== 'film') { const ago = S.t - Math.max(r.offT, b.offT); if (ago > 0.9 && (meeting || ago > 11 || !(kit.mate && kit.mate.n.seen && kit.mate.n.mode === 'film'))) dance(); }   // (with two children the film begins for both at the same moment)
  }
  /* both masks are off, but the armies are crosser than ever: the great dance (a4.js), and out of the dance the two friends see each other */
  function dance() { fly.anchor = null; S.hang = false; S.aim = null; S.near = false; talk.length = 0; kit.reach(3); if (SPK.acts.done.dance) { reunion(); return; } kit.act('dance', () => { kit.reach(4); reunion(); }); }
  /* a captain who is flown on the other iPad */
  function watch(c, dt) { const n = c.g.show(S.t), p = c.p; if (!n.seen) return; if (hyp(n.x - p.x, n.z - p.z) > 60) { p.x = n.x; p.y = n.y; p.z = n.z; } p.x = ease(p.x, n.x, 16, dt); p.y = ease(p.y, n.y, 16, dt); p.z = ease(p.z, n.z, 16, dt); p.yaw += turnTo(p.yaw, n.yaw) * (1 - Math.exp(-16 * dt)); p.pitch = n.pitch; p.roll = n.roll; p.flap = n.flap; p.glide = n.glide; p.turn = n.turn; p.look = n.lookYaw; p.lookUp = n.lookPitch; p.fold = 0; p.legs = 1; p.spin = 0; p.t += dt; c.loop = c.loopTo || 0; if (Math.floor(c.skipTo || 0) > Math.floor(c.skip)) bounce(c); c.skip = c.skipTo || 0; c.hide = ease(c.hide, c.how === 'hide' ? 1 : 0, 2, dt); c.dizzy = ease(c.dizzy, c.dizzyTo || 0, 3, dt); c.far = true; }
  /* the other iPad has gone quiet: from now on he is flown here, from where he is just now */
  function seize(c) { const p = c.p, a = p.yaw; c.far = false; c.t = 0; c.v = 14; c.lost = c.hid = 0; c.gasp = 0; if (c.how === 'which' || c.how === 'cloud' || c.how === 'boo' || c.how === 'seek') { c.how = 'run'; c.mood = 'cross'; } c.s = nearest(c.K.way, p); c.yaw0 = a; c.turnA = c.dizzy > 0.3 ? 9 : 0; if (c.how === 'wait' || c.how === 'hide') c.hold = [p.x, Math.max(p.y, 46), p.z]; else if (c.how === 'spin') c.hold = c.turnA ? [p.x, p.y, p.z] : [p.x + Math.cos(a) * 8.5, p.y, p.z - Math.sin(a) * 8.5]; }
  const r3 = v => Math.round(v * 1000) / 1000, num = v => typeof v === 'number' && Number.isFinite(v), HOWS = ['wait', 'run', 'hide', 'spin', 'dizzy', 'which', 'cloud', 'boo', 'seek'];

  /* the hunt begins: the captains hang in the air and wait (h: where you are) */
  function hunt(k) { kit.reach(k); if (!kit.mate && !pal) hire(); const h = home(); off_(h[0], h[1], h[2], PI, 15); for (const c of caps) if (!c.off) { c.how = 'wait'; c.fresh = !kit.mate && c.i === 1; const w = c.K.way.p, x = kit.mate || !c.i ? w[0] : c.K.home[0] + 20; Object.assign(c.p, { x, y: w[1], z: w[2] }); c.hold = [x, w[1], w[2]]; } kit.phase('chase'); choose(); story(); tell(aimed.i ? 'Catch the Blue Captain!' : 'Catch the Red Captain!', 3.4, true); sound.play('horn', { at: MID }); if (pal) { Object.assign(pal.p, { x: h[0] + 30, y: h[1] + 8, z: h[2] + 8, yaw: PI - 0.9 }); say(pal.name, 'I will keep the blue one busy!', 2.6); } }
  /* going on another day. 1: the Red Captain, 2: the Blue Captain, 3: the dance, 4: the two friends see each other */
  let came = 0, called = 0; const beckon = dt => { if (called > 0 && two.on && Math.floor(called) !== Math.floor(called -= dt)) kit.send({ t: 'from4', k: came }); };   // (two children: the other one is asked to begin at the same place)
  function again(k) {
    came = k; called = two.on ? 14.01 : 0;
    SPK.acts.done.row = 1; const h = home(); off_(h[0], h[1], h[2], PI, 15); if (k < 3 && kit.mate) k = 1; const bare = c => { c.off = true; c.offT = S.t; c.n = 3; c.my = 3; c.how = 'free'; c.mood = 'happy'; c.friend = S; c.d.mask = null; c.d.loose = 0; Object.assign(c.p, { x: h[0] + (c.i ? 13 : -14), y: h[1] + 2, z: h[2] + 12, yaw: PI }); };
    if (k === 1) { hunt(1); return; } bare(caps[0]); if (k === 2) { hunt(2); return; } bare(caps[1]); kit.count = 6; kit.phase('chase'); if (pal) Object.assign(pal.p, { x: h[0] + 20, y: h[1] + 8, z: h[2] - 6, yaw: PI }); if (k === 3) { dance(); return; } SPK.acts.done.dance = 1; reunion();
  }

  /* chapter 2 has four knots, this one has three straps, and both look the same: so before and after this chapter the little pictures at the top have to be drawn anew */
  function icons() { const tag = typeof document === 'undefined' ? null : document.getElementById('marks'); if (tag && tag.dataset) tag.dataset.kind = ''; }

  const bare = () => { if (wore) { SPK.me.mask = wore[0]; SPK.me.ribbon = wore[1]; wore = undefined; } };
  SPK.chapters[4] = {
    name: 'The Two Captains', short: 'Stop the last battle', hour: 'sunset',
    job: (tribe, other) => (other ? 'You each chase a captain' : 'Catch the two captains'),
    prepare: [() => dragon.prepare('mud', { light: 1, gear: 1 }), () => dragon.prepare('sand', { light: 1, gear: 1 }), () => dragon.prepare('mud', { light: 1, baby: 1 }), () => dragon.prepare('sand', { light: 1, baby: 1 }), () => dragon.prepare('ice', { light: 1, baby: 1, gear: 1 })], T: { get caps() { return caps; }, get armies() { return armies; }, get kids() { return kids; }, X, get pal() { return pal; }, get aimed() { return aimed; }, get night() { return night; }, get busy() { return busy; }, get road() { return road; }, beckon, KIND, pave, on, nearest, say, tell, chat, hover, dress, shine, film, part, home, off_, feel, beside, bearing, gapTo, mine, keep, hunter, shy, bounce, lips, wide, against, face, seats, rockets, rocket, music, cap, ROCK, MID, clean(b) { armies = b; } },   // (T: for the tests)
    begin() { const h = home(); off_(h[0], h[1], h[2], PI, 14); fly.wet = false; if (wore === undefined) wore = [SPK.me.mask || null, SPK.me.ribbon || null]; SPK.me.mask = SPK.me.ribbon = 'red'; },   // (behind the curtain you wear a mask and a scarf yourself: so both have been drawn once before the film begins)
    start(from) {
      bare();
      came = called = 0; began = S.t; hushed = false; idle = sleepy = since = 0; told = {}; talk.length = 0; busy = 0; last = ''; answers = 0; meeting = false; imp = null; seeing = 0; crack = null; night = false; boomed = false; aimed = null; pal = null;  fly.dive = false; kit.murk(0, 1);
      icons();
      armies = KIND.map((K, i) => SPK.army.add({ n: 45, side: i, at: K.home.slice(), r: 42, mood: 'circle', fire: 0, lights: 0, to: MID })); caps = [cap(0), cap(1)]; if (!kit.mate) hire(); music('battle'); kit.phase('film');
      if (X.start) X.start(); if (from > 0) { again(from); return; } quarrel(() => { const h = home(); off_(h[0], h[1], h[2], PI, 15); kit.act('row', () => hunt(1)); });
    },
    step(dt) {
      const ph = kit.phase_, c = kit.clock; if (!caps.length) return; beckon(dt); if (!SPK.scene.on) chat(dt); for (const o of caps) shine(o);
      if (ph === 'chase') stepChase(dt); else if (ph === 'film') { if (pal) { pal.t += dt; hover(pal.p, home()[0] + 15, home()[1] + 3, home()[2] + 5, PI, dt, 1); put(pal.d, pal.p, 1); pal.d.shown = false; } } if (pal && ph !== 'film') pal.d.shown = ph !== 'film2' && !X.quiet; if (ph === 'chase' && !SPK.scene.on && caps[0].off) caps[0].d.shown = !X.quiet; if (ph === 'film2' && pal) { beside(pal.p, { x: MID[0] - 16, y: MID[1] - 6, z: MID[2] - 14, yaw: PI, speed: 0 }, 0, dt, S.t); put(pal.d, pal.p, 1); }
      if (ph === 'party') {
        party(dt); if (pal) friend(dt); crowd(dt); if (!crack) crack = kit.thing('crack', [HILL[0], kit.ground(HILL[0], HILL[1]), HILL[1]], { open: 0, yaw: 0.6 }); if (kit.at(0.7, dt)) tell('Breathe! They all answer you!', 3.6, true); kit.ui.pulse('power', S.breath === 0 && answers < 3 && c > 0.8); if (kit.at(9.5, dt)) say('Tumble', 'I will catch you ten fish!', 2.6); if (kit.at(12.5, dt)) say('Rumble', 'This is the best day!', 2.4); if ((c > 14.5 && answers >= 3 && reply < 0) || c > 26) { kit.ui.pulse('power', false); tremble(); }
      } else if (ph === 'end') { lineUp(dt, 5); for (const o of caps) dress(o, dt); if (kit.at(0.5, dt)) { sound.play('fanfare'); music('friends'); } if (kit.at(1.4, dt)) kit.finish('Best friends!', 'Two captains, two masks, and one old secret.', [['m5', 'Next chapter'], ['on', 'Fly on'], ['title', 'Back to the book']]); }
      else if (ph === 'after') { if (kit.at(6, dt)) say('Tumble', 'Here comes fish number one!', 2.6); if (kit.at(9.5, dt)) say('Rumble', 'Good. Only nine more.', 2.4); party(dt); if (pal) friend(dt); crowd(dt); }
      if (ph === 'party' || imp) crumb(dt);
    },
    stop() { bare(); if (X.stop) X.stop(); icons(); part(null); imp = null; armies = []; caps = []; kids = []; feel(); pal = crack = aimed = null; talk.length = 0; fly.dive = true; S.beat = undefined; },
    more() { off_(S.x, S.y, S.z, S.yaw, 14); fly.dive = true; cheers(); kit.phase('after'); music('friends'); for (const c of caps) { c.t = 0; c.gasp = 0; } rockT = 1; since = 0; },
    share() { const o = { q: [0, 0], c: [], f: kit.phase_ === 'chase' || kit.phase_ === 'film' ? 0 : 1 }; for (const c of caps) { o.q[c.i] = r3(c.my); if (!c.off && kit.phase_ === 'chase' && mine(c)) o.c.push([c.i, HOWS.indexOf(c.dizzy > 0.3 ? 'dizzy' : c.how), r3(c.loop), two.pack(c.base.pose, 0, 0), r3(c.skip), c.how === 'hide' || c.how === 'spin' ? c.hold.map(Math.round) : 0]); } return o; },
    heard(w, k) {
      if (S.t - began < 2 || !caps.length || !Array.isArray(w.q) || !Array.isArray(w.c)) return; for (const c of caps) if (num(w.q[c.i])) c.their = clamp(Math.max(c.their, w.q[c.i]), 0, 3.2);   // (just after the start old news may still be on its way)
      if (w.f) meeting = true;
      for (const e of w.c) { if (!Array.isArray(e) || (e[0] !== 0 && e[0] !== 1)) continue; const c = caps[e[0]]; if (mine(c)) continue; if (!c.g) c.g = new two.Ghost(); c.g.put(k, e[3], 'fly', null, S.t); c.heard = S.t; if (!keep(c)) { const h = HOWS[e[1]] || 'run', q = e[5]; c.how = h === 'dizzy' ? 'spin' : h; c.dizzyTo = h === 'dizzy' ? 1 : 0; if (Array.isArray(q) && q.length === 3 && q.every(num)) for (let j = 0; j < 3; j++) c.hold[j] = clamp(q[j], -400, 400); } c.loopTo = num(e[2]) ? clamp(e[2], 0, 1) : 0; c.skipTo = num(e[4]) ? clamp(e[4], 0, 99) : 0; }
    },
    news(m) { if (m.t !== 'from4' || came || !(m.k > 0 && m.k < 5) || S.t - began > 40) return; if (SPK.acts.now) { const a = SPK.acts.now; SPK.acts.now = null; a.stop(); } SPK.scene.stop(); again(m.k | 0); called = 0; },   // (else nothing here happens only once: what both children have done to the straps is told again and again)
    alone() { if (kit.phase_ === 'chase' && !pal) hire(); for (const c of caps) { c.friend = S; c.since = 0; } choose(); if (aimed && kit.phase_ === 'chase') story(); },
  };
})();
