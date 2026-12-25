/* ===== Longer chapters. An act is a piece of play of its own that is put between two parts of a chapter (the chapter waits meanwhile, on both iPads). Here is also what all
   chapters share: the brave way (each child for itself), three lost sparks to find in every chapter, the stars, and the places from which a chapter can go on another day ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, story = SPK.story, two = SPK.two, S = kit.S, fx = kit.fx, sound = kit.sound, GOLD = [1.0, 0.74, 0.28], BLUE = [0.35, 0.65, 1.0], num = v => typeof v === 'number' && Number.isFinite(v);
  const list = {}, acts = SPK.acts = { list, now: null, done: {}, about: {}, brave: false, theirs: false, from: 0, next: 0, sparks: [], clock: 0, fresh: 0 }; let after = {}, kept = null, feat = false, told = 0, over = 0;   // (over: the chapter that has just been finished)
  const box = () => (SPK.book && SPK.book.box) || null, pages = () => SPK.stars || {}, lights = () => { if (pages().lights) pages().lights(); };

  acts.TALES = [1, 2, 3, 4, 5, 6, 12]; acts.has = n => acts.TALES.includes(n);   // (the chapters that have stars, sparks and a brave way: the six of the story, and the winter tale)

  /* ---------- acts. acts.add(3, { id: 'wreck', start(), step(dt, t), stop(), share(), heard(w, c), news(m), alone(), base: true if the chapter's own step shall go on underneath }) ---------- */
  acts.add = (n, a) => { (list[n] = list[n] || {})[a.id] = a; return a; };
  /* the chapter has come to the place where act <id> belongs; next() is called when it is over, on both iPads. (The first of the two who gets there opens it for both; whoever has played it already goes straight on) */
  kit.act = function (id, next) { if (acts.done[id]) { next(); return; } after[id] = next; if (acts.now && acts.now.id === id) return; if (acts.now) { const go = after[acts.now.id]; after[acts.now.id] = () => { if (go) go(); kit.act(id, next); }; return; } open(id, true); };
  function open(id, tell) {
    const a = list[story.which] && list[story.which][id]; if (!a) { acts.done[id] = 1; const f = after[id]; delete after[id]; if (f) f(); return; }
    acts.now = a; acts.clock = 0; kept = [story.phase, story.clock, story.count]; story.phase = 'play'; story.clock = 0; story.count = 0; if (tell) two.send({ t: 'act', id, k: 1 }); a.start();
  }
  /* the act is over (say it on one iPad, the other one hears it) */
  kit.actDone = function (quiet) { const a = acts.now; if (!a) return; acts.now = null; acts.done[a.id] = 1; if (a.stop) a.stop(); if (!quiet) two.send({ t: 'act', id: a.id, k: 2 }); if (kept) { story.phase = kept[0]; story.clock = kept[1]; story.count = kept[2]; } kept = null; const f = after[a.id]; delete after[a.id]; if (f) f(); };

  /* called by story.js */
  acts.step = function (dt) { shine(dt); const a = acts.now; if (!a) return false; acts.clock += dt; a.step(dt, acts.clock); return !a.base; };   // (true: the chapter itself waits)
  acts.share = () => { const a = acts.now; return a ? { a: a.id, w: a.share ? a.share() : null } : null; };
  acts.heard = function (w, c) { if (!w || typeof w.a !== 'string') return false; if (!acts.now && !acts.done[w.a] && list[story.which] && list[story.which][w.a]) open(w.a, false); const a = acts.now; if (a && a.id === w.a && w.w && a.heard) a.heard(w.w, c); return true; };
  acts.news = function (m) {
    if (m.t === 'act') { if (m.k === 1) { if (!acts.now && !acts.done[m.id]) open(m.id, false); } else if (acts.now && acts.now.id === m.id) kit.actDone(true); else acts.done[m.id] = 1; return true; }
    if (m.t === 'spark') { if (num(m.i) && (m.b === undefined || !!m.b === acts.brave)) found(m.i | 0, true, m.o === 1); return true; } if (m.t === 'brave') { acts.theirs = !!m.v; if (!m.again) two.send({ t: 'brave', v: acts.brave ? 1 : 0, again: 1 }); return true; } if (m.t === 'feat') { if (m.b === undefined || !!m.b === acts.brave) kit.feat(true); return true; }   // (b: on which way it was found or done. What one child does on the brave way is not given to the other one on the easy way, nor the other way round)
    const a = acts.now; if (a && m.a === a.id) { if (a.news) a.news(m); return true; } return false;
  };
  /* from inside an act to the same act on the other iPad */
  kit.tell = m => { const a = acts.now; if (a) two.send(Object.assign({}, m, { a: a.id })); };
  acts.alone = () => { acts.theirs = false; const a = acts.now; if (a && a.alone) a.alone(); };
  acts.begin = function (n) { acts.end(); acts.from = n > 0 ? acts.next : 0; acts.next = 0; over = 0; acts.fresh = 0; hinted = false; const b = box(); acts.brave = !!(b && b.brave) && acts.awake(n); /* (acts.test = true: for whoever tries a brave way out by script) */ /* (what the friend flies may have arrived already: both tell it at every start) */ if (n > 0) { two.send({ t: 'brave', v: acts.brave ? 1 : 0 }); if (pages().began) pages().began(n); } };
  acts.end = function () { const a = acts.now; acts.now = null; if (a && a.stop) a.stop(); acts.done = {}; after = {}; kept = null; const had = acts.sparks.length; acts.sparks = []; feat = false; told = 0; acts.from = 0; if (had) lights(); };

  /* ---------- the brave way: kit.brave (this child), kit.braveMate (the other one). A child on the easy way must never be hindered because the other one is brave ---------- */
  Object.defineProperties(kit, { brave: { get: () => acts.brave }, braveMate: { get: () => !!kit.mate && acts.theirs }, sparksLeft: { get: () => acts.sparks.filter(q => !q.got).length } }); Object.defineProperty(acts, 'feated', { get: () => feat });

  /* ---------- three lost sparks in every chapter, a little off the way. kit.sparks([[x, y, z] or { at, r, when: () => can it be seen now }, ...]) ---------- */
  /* q: { i, at: its place, pos: where it is just now, r, when, got, t: its own clock, act: what it is doing (seconds since it has seen you, or -1), shy 0..1, x, y: where it looks } */
  kit.sparks = l => {
    const n = story.which, at = box() && box().at, mid = acts.from > 0 && at && at.n === n && !!at.b === acts.brave, bits = (mid ? at.s | 0 : 0) | (acts.stars(n) >> (acts.brave ? 3 : 0) & 2 ? 0 : acts.had(n, acts.brave)); if (mid && at.f === 1) feat = true;   // (whoever goes on in the middle keeps what it has found before. And what was found in an earlier flight stays found as long as the star is still missing: one today, two tomorrow)
    acts.sparks = l.slice(0, 3).map((q, i) => { const p = (Array.isArray(q) ? q : q.at).slice(); return { i, at: p, pos: p.slice(), r: (q.r || 5) * (acts.brave ? 1 : 1.2), when: q.when || null, got: !!(bits >> i & 1), t: i * 2.1, near: 0, act: -1, rest: 0, shy: 0, x: 0, y: 0, blink: 0, big: 0, seen: 0 }; }); told = acts.sparks.filter(q => q.got).length; toTell = told || feat ? 2 : 0; lights();
  };
  let toTell = 0, hinted = false;   // (going on in the middle: a moment later the friend is told what has been found before)
  /* which of the three have ever been found, on each way. Kept in book.box.sparks = { 1: bits } (1, 2, 4: the easy way, 8, 16, 32: the brave one) */
  acts.had = (n, brave) => { const o = box() && box().sparks; return acts.has(n) && o && typeof o === 'object' ? bitsIn(o[n]) >> (brave ? 3 : 0) & 7 : 0; };
  function keep(i) { const b = box(), n = story.which; if (!b || !acts.has(n)) return; if (!b.sparks || typeof b.sparks !== 'object' || Array.isArray(b.sparks)) b.sparks = {}; b.sparks[n] = bitsIn(b.sparks[n]) | 1 << i + (acts.brave ? 3 : 0); }
  const bitsOf = () => { let b = 0; for (const q of acts.sparks) if (q.got) b |= 1 << q.i; return b; };
  function found(i, theirs, old) {
    const q = acts.sparks[i]; if (!q || q.got) return; q.got = true; keep(i); const left = kit.sparksLeft, at = q.pos; if (old) { SPK.book.save(); lights(); return; }   /* (old: the friend found it in an earlier flight. Its light burns, and that is all) */ fx.burst('catch', at, { size: 0.2 }); fx.burst('star', at, { size: 1.3, n: 14 }); fx.burst('spark', at, { size: 1.2, n: 12 }); sound.play('crystal', { n: 5 - 2 * left }); if (!theirs) two.send({ t: 'spark', i, b: acts.brave ? 1 : 0 });
    const b = box(), new_ = b && !theirs && !(b.told & 8), mid = b && b.at && b.at.n === story.which && !!b.at.b === acts.brave; if (new_) b.told = (b.told | 0) | 8; /* (now it knows what they are) */ if (mid) b.at.s = bitsOf(); if (b) SPK.book.save(); if (pages().giggle) pages().giggle(acts.brave ? 1 : 0, 1); if (pages().flew) pages().flew(at);
    kit.ui.say(left ? (told++ ? (left > 1 ? 'Two more sparks!' : 'One more spark!') : theirs ? 'Your friend found a spark!' : 'You found a lost spark!') : 'All three sparks!', 2600); if (acts.onSpark) acts.onSpark(3 - left); if (!left && over && over === story.which) acts.finish(over, true);   // (whoever flies on after the end and finds the last one gets its star all the same)
  }
  /* they are alive: they bob, look at you, blink; and when you come near one it jumps, ducks and hides, peeps out again and laughs */
  const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; let lit = null;
  function shine(dt) {
    lit = null; if (toTell > 0 && (toTell -= dt) <= 0) { for (const q of acts.sparks) if (q.got) two.send({ t: 'spark', i: q.i, b: acts.brave ? 1 : 0, o: 1 }); if (feat) two.send({ t: 'feat', b: acts.brave ? 1 : 0 }); } let best = 1e9; for (const q of acts.sparks) {
      q.big = 0; if (q.got || (q.when && !q.when())) continue; q.t += dt; q.seen = Math.min(1, q.seen + dt * 1.6); const p = q.at, a = q.pos, dx = SPK.cam[0] - p[0], dy = SPK.cam[1] - p[1], dz = SPK.cam[2] - p[2], d = Math.hypot(dx, dy, dz); if (d > 260) continue; const m = Math.hypot(S.x - p[0], S.y + 1.6 - p[1], S.z - p[2]);
      if (q.act < 0) { if ((q.rest -= dt) < 0 && m < (acts.stars(story.which) & (acts.brave ? 8 : 1) ? 110 : 34)) { q.act = 0; if (!hinted && pages().nudge) hinted = pages().nudge(); if (pages().giggle) pages().giggle(acts.brave ? 1 : 0, 0.9, Math.max(0, m - 8), side(a, d)); else sound.play('crystal', { n: 9 + q.i, at: a, loud: 0.35 }); } } else if ((q.act += dt) > 2.4) { q.act = -1; q.rest = 2.6 + (q.t * 7.3) % 1.7; }
      const u = q.act, hop = u < 0 ? 0 : 0.9 * Math.sin(Math.PI * sst(0, 0.36, u)), duck = u < 0 ? 0 : sst(0.30, 0.48, u) * (1 - sst(1.0, 1.24, u)), pop = u < 0 ? 0 : Math.sin(Math.PI * sst(1.16, 1.60, u)), l = Math.hypot(dx, dz) || 1, near = 1 - sst(q.r, q.r + 7, m); q.shy = duck;
      a[0] = p[0] - dx / l * 0.9 * duck + (S.x - p[0]) * 0.35 * near; a[1] = p[1] + 0.45 * Math.sin(q.t * 1.7) + hop - 1.25 * duck + 0.55 * pop + (S.y + 1.6 - p[1]) * 0.35 * near; a[2] = p[2] - dz / l * 0.9 * duck + (S.z - p[2]) * 0.35 * near;   // (very near it comes to you by itself)
      q.blink = (q.t % 3.1) < 0.13 ? 1 : 0; q.laugh = u < 0 ? near : Math.max(near, sst(1.08, 1.2, u) * (1 - sst(2.1, 2.4, u))); q.wide = u >= 0 && u < 0.36 ? 1 : 0; q.big = q.seen * (1 + 0.22 * pop) * (1 + 0.85 * sst(60, 200, d)); q.far = d;
      fx.glow(a, 2.7 + 0.4 * Math.sin(q.t * 5), acts.brave ? BLUE : GOLD, 0.42 * q.seen); if (d < best) { best = d; lit = a; }
      if ((q.near -= dt) < 0) { q.near = 0.42; if (d < 80 && !SPK.fly.wet) fx.burst('spark', a, SP1); if (u < 0 && m > 34 && d < 70 && Math.random() < 0.13 && pages().giggle) pages().giggle(acts.brave ? 1 : 0, 0.6, d, side(a, d)); }
      const hit = o => o && Math.hypot(p[0] - o.x, p[1] - (o.y + 1.6), p[2] - o.z) < q.r; if (hit(S)) found(q.i);
    }
    if (lit) SPK.light(lit, 18, acts.brave ? BLUE : GOLD, 0.8);
  }
  const SP1 = { size: 0.5, n: 1 }, side = (p, d) => { const m = SPK.vp, c = SPK.cam; return ((p[0] - c[0]) * m[0] + (p[1] - c[1]) * m[4] + (p[2] - c[2]) * m[8]) / ((Math.hypot(m[0], m[4], m[8]) || 1) * (d || 1)); };   // (is it heard on the left or on the right?)
  /* one picture for each of them that is to be seen: a flame that licks and sways, with eyes that follow you. Everything is worked out by the graphics chip, there is no painted sheet */
  const VS = `layout(location=0) in vec2 aQ; uniform vec4 uAt; uniform vec3 uRt, uUp; uniform vec4 uDo; out vec2 vQ; out vec3 vRp; void main() { vec2 q = aQ; vRp = uAt.xyz + (uRt * q.x * (1.0 + 0.14 * uDo.y) + uUp * q.y * (1.0 - 0.26 * uDo.y)) * uAt.w; gl_Position = uVP * vec4(vRp, 1.0); vQ = aQ; }`;
  /* uDo: laugh, hide, blink, surprise.  uLook: where it looks, blue 0/1, its own time.  uWet: under water it sits in a bubble */
  const FS = `in vec2 vQ; in vec3 vRp; out vec4 outColor; uniform vec4 uDo, uLook; uniform float uWet;
  float dot_(vec2 p, vec2 r) { vec2 q = p / r; float d = dot(q, q); return 1.0 - smoothstep(0.80, 1.20, d); }
  void main() {
    float t = uLook.w, blue = uLook.z, r2 = dot(vQ, vQ); if (r2 >= 1.0) { outColor = vec4(0.0); return; }
    vec2 p = vQ * 1.55; float h = clamp((p.y + 0.66) / 1.54, 0.0, 1.0), lick = sin(t * 7.0 - p.y * 5.0) * 0.55 + sin(t * 11.3 - p.y * 8.0 + 1.7) * 0.45, x = p.x - (0.17 * lick + 0.06 * sin(t * 2.3)) * h * h, w = 1.44 * sqrt(h) * pow(max(1.0 - h, 0.0), 1.12) * (1.0 + 0.10 * h * sin(t * 13.0 + p.y * 14.0)); float e = abs(x) / max(w, 0.004), body = (1.0 - smoothstep(0.90, 1.05, e)) * step(-0.66, p.y) * (1.0 - smoothstep(0.93, 0.985, h)), heat = clamp(1.0 - e, 0.0, 1.0);
    /* two smaller tongues beside the big one */
    for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0, g = clamp((p.y + 0.42) / (0.84 + 0.16 * sin(t * 8.0 + s * 2.0) + 0.14 * blue), 0.0, 1.0), xx = p.x - s * (0.32 + 0.13 * g - 0.10 * g * g) - 0.09 * lick * g, ww = 0.52 * sqrt(g) * (1.0 - g), ee = abs(xx) / max(ww, 0.004), aa = (1.0 - smoothstep(0.86, 1.06, ee)) * (1.0 - smoothstep(0.90, 0.97, g)) * step(-0.42, p.y); heat = max(heat, clamp(1.0 - ee, 0.0, 1.0) * 0.62 * aa); body = max(body, aa); }
    heat = clamp(heat * 1.18, 0.0, 1.0) * (1.0 - 0.62 * h * h) + 0.16 * (1.0 - h); vec3 c0 = mix(vec3(0.93, 0.12, 0.01), vec3(0.03, 0.08, 0.72), blue), c1 = mix(vec3(1.35, 0.42, 0.02), vec3(0.05, 0.42, 1.35), blue), c2 = mix(vec3(1.62, 1.02, 0.20), vec3(0.42, 1.12, 1.66), blue), c3 = mix(vec3(1.62, 1.34, 0.62), vec3(0.85, 1.40, 1.66), blue); vec3 c = mix(c0, c1, smoothstep(0.12, 0.52, heat)); c = mix(c, c2, smoothstep(0.50, 0.90, heat)); c = mix(c, c3, smoothstep(0.80, 1.10, heat + 0.10 * (1.0 - h))) * 1.12;
    /* the face */
    vec2 f = p - vec2(0.0, -0.16); float laugh = uDo.x, shut = max(uDo.y, uDo.z), wide = uDo.w; vec3 ink = mix(vec3(0.16, 0.03, 0.01), vec3(0.01, 0.02, 0.16), blue); vec2 look = uLook.xy * 0.040;
    for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec2 q = f - vec2(s * 0.185, 0.02); float open_ = (1.0 - shut) * (1.0 - laugh), k = 1.0 + 0.25 * wide; float wh = dot_(q, vec2(0.125, 0.155) * k) * open_, pu = dot_(q - look, vec2(0.074, 0.098) * k) * open_, glint = dot_(q - look - vec2(-0.026, 0.038), vec2(0.026, 0.030)) * open_; c = mix(c, vec3(1.7), wh); c = mix(c, ink, pu); c = mix(c, vec3(1.9), glint);
      /* shut: a small bow downwards; laughing: a small bow upwards */
      float up = mix(-1.0, 1.0, step(shut, laugh)), arc = abs(length(q * vec2(1.0, 1.25) - vec2(0.0, -0.085 * up)) - 0.115), on = max(shut, laugh) * (1.0 - smoothstep(0.022, 0.042, arc)) * step(0.0, (q.y + 0.075 * up) * up); c = mix(c, ink, on);
      if (blue > 0.5) { vec2 b = q - vec2(0.0, i == 0 ? 0.185 : 0.235); float br = (1.0 - smoothstep(0.022, 0.044, abs(b.y + (i == 0 ? 0.34 * b.x : 5.0 * b.x * b.x - 0.02)))) * (1.0 - smoothstep(0.10, 0.13, abs(b.x))) * (1.0 - shut); c = mix(c, ink, br); }   /* (cheeky: one brow down, one up) */
      c = mix(c, mix(vec3(1.4, 0.30, 0.10), vec3(0.25, 0.45, 1.5), blue), 0.55 * dot_(f - vec2(s * 0.30, -0.13), vec2(0.075, 0.045))); }
    vec2 m = f - vec2(0.0, -0.165); float smile = (1.0 - smoothstep(0.018, 0.038, abs(length(m - vec2(0.0, 0.075)) - 0.105))) * step(m.y, 0.035) * (1.0 - laugh) * (1.0 - wide), big = dot_(m, vec2(0.130, 0.120)) * step(m.y, 0.034) * laugh, o = dot_(m + vec2(0.0, 0.01), vec2(0.045, 0.060)) * wide * (1.0 - laugh); c = mix(c, ink, max(smile, max(big, o))); c = mix(c, vec3(1.5, 0.35, 0.25), dot_(m + vec2(0.0, 0.078), vec2(0.070, 0.036)) * laugh);
    float glow = exp(-r2 * 5.5) * (1.0 - r2) * 0.55 * (0.9 + 0.1 * sin(t * 9.0)); vec3 gc = mix(vec3(1.0, 0.52, 0.14), vec3(0.25, 0.55, 1.0), blue); vec4 q4 = vec4(gc * glow, 0.0); q4 = q4 * (1.0 - body) + vec4(finish(air(c / max(uExpo, 0.2) * 0.62, vRp)), 1.0) * body;
    if (uWet > 0.5) { float r = sqrt(r2), ring_ = smoothstep(0.84, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r)), sh = dot_(vQ - vec2(-0.50, 0.56), vec2(0.13, 0.08)); q4 = q4 * (1.0 - 0.5 * ring_) + vec4(vec3(0.75, 0.95, 1.0) * (0.55 * ring_ + 0.8 * sh), 0.35 * ring_ + 0.6 * sh); }
    outColor = q4;
  }`;
  let prog = null, vao = null, first = 0; const some = q => q.big > 0 && !q.got;
  function build() { if (prog || typeof gl === 'undefined' || !gl) return; const b = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); prog = SPK.program(VS, FS); first = 6; }
  function paint(wet) {
    if (!prog || (!first && !acts.sparks.some(some)) || (SPK.scene.on && !first)) return; const m = SPK.vp, a = Math.hypot(m[0], m[4], m[8]) || 1, b = Math.hypot(m[1], m[5], m[9]) || 1, c = SPK.cam; SPK.use(prog); gl.uniform3f(prog.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(prog.u('uUp'), m[1] / b, m[5] / b, m[9] / b); gl.uniform1f(prog.u('uWet'), wet ? 1 : 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao);
    if (first) { first--; gl.uniform4f(prog.u('uAt'), 0, -500, 0, 0.001); gl.uniform4f(prog.u('uDo'), 0, 0, 0, 0); gl.uniform4f(prog.u('uLook'), 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }   // (drawn once so small that nobody sees it, while the page loads: then the chip has it ready)
    for (const q of acts.sparks) { if (!some(q)) continue; const p = q.pos, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; if (m[3] * x + m[7] * y + m[11] * z + m[15] < 0.5) continue; const ex = S.x - p[0], ey = S.y + 1.5 - p[1], ez = S.z - p[2], el = Math.hypot(ex, ey, ez) || 1; gl.uniform4f(prog.u('uAt'), x, y, z, 1.75 * q.big); gl.uniform4f(prog.u('uDo'), q.laugh || 0, q.shy, q.blink, q.wide || 0); gl.uniform4f(prog.u('uLook'), (ex * m[0] + ey * m[4] + ez * m[8]) / a / el, (ex * m[1] + ey * m[5] + ez * m[9]) / b / el, acts.brave ? 1 : 0, q.t + q.i * 3.7); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  if (story.prepare) story.prepare.push(build); (SPK.extras || (SPK.extras = [])).push({ id: 'sparks', clear: paint });

  /* ---------- stars. Three golden ones for every chapter (finished; all three sparks; its feat), and three blue ones for the same on the brave way. Kept in book.box.stars = { 1: bits, ... } ---------- */
  kit.feat = theirs => { if (feat) return; feat = true; if (theirs !== true) two.send({ t: 'feat', b: acts.brave ? 1 : 0 }); const b = box(); if (b && b.at && b.at.n === story.which && !!b.at.b === acts.brave) { b.at.f = 1; SPK.book.save(); } if (pages().feated) pages().feated(); if (over && over === story.which) acts.finish(over, true); };   // (the chapter's special feat has been done; say it whenever it is certain, at the end or even after it)
  const bitsIn = v => (typeof v === 'number' && v > 0 ? v & 63 : 0);
  /* does the blue flame of this chapter burn? When it has been finished once; and everywhere, as soon as one brave way has been flown to its end */
  acts.awake = n => acts.has(n) && (!!(SPK.book && SPK.book.done[n]) || !!acts.test || acts.TALES.some(k => acts.stars(k) & 8));
  acts.stars = n => { const b = box(); return acts.has(n) ? bitsIn(b && b.stars && b.stars[n]) : 0; };   // (a chapter that was finished before there were any stars has the first one all the same)
  acts.total = () => { let t = (box() && box().old) | 0; for (const n of acts.TALES) for (let b = acts.stars(n); b; b >>= 1) t += b & 1; return t; };
  acts.finish = function (n, more) { const b = box(); if (!b || !acts.has(n)) return 0; over = n; const was = acts.stars(n), now = was | 1 | ((1 | (acts.sparks.length === 3 && !kit.sparksLeft ? 2 : 0) | (feat ? 4 : 0)) << (acts.brave ? 3 : 0)), fresh = now & ~was; if (!b.stars || typeof b.stars !== 'object') b.stars = {}; b.stars[n] = now; if (b.at && b.at.n === n && !!b.at.b === acts.brave) delete b.at; { const w = acts.about[n], k = w && w.at ? w.at[acts.brave ? 1 : 0] : 0; if (k && !(now >> (acts.brave ? 3 : 0) & 4)) b.at = { n, k, d: Math.floor(Date.now() / 864e5), b: acts.brave ? 1 : 0, s: bitsOf(), f: 0, again: 1 }; } SPK.book.save(); acts.fresh = (more ? acts.fresh | 0 : 0) | fresh; return acts.fresh; };

  /* ---------- to go on another day: kit.reach(2) when the third part begins (0 is the beginning); the chapter's start(from) then begins there. (Who opens the chapter sets acts.next before) ---------- */
  kit.reach = function (k) { const b = box(); if (!b || !(k > 0) || !(story.which > 0)) return; const o = b.at, keep = acts.from > 0 && !acts.sparks.length && o && o.n === story.which && !!o.b === acts.brave;   /* (called before the sparks are there: what was found before stays) */ b.at = { n: story.which, k: k | 0, d: Math.floor(Date.now() / 864e5), b: acts.brave ? 1 : 0, s: keep ? o.s | 0 : bitsOf(), f: (keep ? o.f === 1 : feat) ? 1 : 0 }; SPK.book.save(); };
})();
