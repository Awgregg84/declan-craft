/* ===== Playing together on two iPads. One opens a room and shows a picture and a number; the other picks the same two; the first lets it in.
   After that the two iPads talk to each other directly (net.js, which is the block game's own connection, does the finding and the talking).
   Each iPad flies its own dragon and tells the other where it is, about twenty times a second. What they tell each other is only that: places,
   the kind of dragon, and what happens in a mission. No names, nothing about anybody ===== */
(function () {
  'use strict';
  const SPK = window.SPK, N = SPK.net, PROTO = 2, PREFIX = 'dragonbay-v1-', PI2 = Math.PI * 2, TRIBES = ['mud', 'sand', 'sky', 'sea', 'rain', 'ice', 'night'], clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rnd = n => Math.floor(Math.random() * n);
  /* the pictures of a room, so that a child who cannot read yet can find the right one */
  const PICS = [['Apple', 0x1F34E], ['Bear', 0x1F43B], ['Bee', 0x1F41D], ['Boat', 0x26F5], ['Cake', 0x1F382], ['Cat', 0x1F431], ['Cow', 0x1F42E], ['Crab', 0x1F980], ['Duck', 0x1F986], ['Fish', 0x1F41F], ['Fox', 0x1F98A], ['Frog', 0x1F438], ['Horse', 0x1F434], ['Lion', 0x1F981], ['Moon', 0x1F319], ['Mouse', 0x1F42D], ['Owl', 0x1F989], ['Panda', 0x1F43C], ['Pig', 0x1F437], ['Dog', 0x1F436], ['Star', 0x2B50], ['Tiger', 0x1F42F], ['Tree', 0x1F333], ['Balloon', 0x1F388]];
  /* state: 'off' | room: 'opening' 'open' 'asked' | looking for one: 'looking' 'linking' 'asking' | 'on' | 'failed' (why says what went wrong) */
  const two = SPK.two = { PICS, state: 'off', why: '', host: false, on: false, code: null, mate: null, changed() { /* the screen puts itself in here */ }, event() { /* and the story */ } };
  let sig = null, link = null, waiting = null, links = [], token = '', had = false, tries = 0, reopen = 0, patience = 0, sent = 0, serial = 0;
  const idOf = c => PREFIX + PICS[c[0]][0].toLowerCase() + c[1], /* a dragon's own colours: only numbers get through */
  hue = c => (Array.isArray(c) && c.length === 3 && c.every(v => typeof v === 'number' && v >= 0 && v <= 4) ? c : null), look = l => { if (!l || typeof l !== 'object') return null; const o = { pattern: Math.max(0, Math.min(5, l.pattern | 0)) }; for (const k of ['body', 'second', 'belly', 'wing', 'horn']) o[k] = hue(l[k]); return o; }, mine = () => SPK.fly.s.look || null,
  set = (state, why) => { two.state = state; two.why = why || ''; two.changed(); }, can = () => !!(window.RTCPeerConnection && window.WebSocket);
  const later = (ms, f) => { clearTimeout(patience); patience = setTimeout(f, ms); };
  function clean() { clearTimeout(reopen); clearTimeout(patience); const s = sig, all = links; sig = link = waiting = null; links = []; two.on = two.host = false; two.mate = null; letGo(); if (s) s.close(); setTimeout(() => { for (const l of all) l.close('bye'); }, 400); }   // (a moment for the last words to arrive)
  const fail = why => { clean(); set('failed', why); };
  two.leave = function () { if (two.state === 'off') return; const was = two.on; if (link) link.send({ t: 'bye' }); clean(); set('off'); if (was) two.event({ t: 'gone' }); };

  /* an iPad that builds a chapter, or sleeps for a moment, is silent for a while. The connection itself gives up after 20 seconds without a word; this one waits 45,
     and the time in which this page itself stood still does not count (or it would look at the clock before it has read what came in the meantime) */
  function patient(l) { const plain = l.keepAlive; let at = performance.now(); l.keepAlive = function () { const now = performance.now(), stood = now - at - 1000; at = now; if (stood > 1500) l.lastRx = Math.min(now, l.lastRx + stood); if (l.ready && !l.closed && now - l.lastRx > 19000 && now - l.lastRx < 45000) { if (now - l.lastTx > 2500) l.send({ t: 'ping' }); return; } plain.call(l); }; }

  /* ---------- opening a room ---------- */
  two.open = function () { clean(); if (!can()) { set('failed', 'browser'); return; } two.host = true; tries = 0; room(true); };
  function room(fresh) {
    if (fresh || !two.code) { two.code = [rnd(PICS.length), 2 + rnd(8)]; token = N.randomId(12); had = false; } set('opening');
    const s = sig = new N.Signal(idOf(two.code), {
      onOpen() { if (sig !== s) return; had = true; tries = 0; if (two.state === 'opening') set('open'); }, onSignal(m) { if (sig === s) knock(m); },
      onClose(why) { if (sig !== s || !two.host || two.on) return; if (why === 'taken' && tries++ < 6) { room(true); return; } if (waiting) return; tries++; set('opening', why); clearTimeout(reopen); reopen = setTimeout(() => { if (sig === s && !two.on) room(false); }, 5000); },
    }, token, idOf(two.code), had);
  }
  function knock(m) {   // somebody has picked the same picture and number
    const cid = m.payload && m.payload.connectionId; if (!cid || !m.src) return; let l = links.find(x => x.cid === cid && x.remote === m.src);
    if (!l) { if (m.type !== 'OFFER' || links.length >= 4 || two.on) return; l = new N.Link(sig, m.src, cid, false, { onOpen() { /* it speaks first */ }, onMessage: hear, onClose: closed }); patient(l); links.push(l); } l.onSignal(m);
  }
  const deny = (l, why) => { l.send({ t: 'no', why }); setTimeout(() => l.close('no'), 600); };
  two.letIn = function (yes) { const l = waiting; waiting = null; if (!l || l.closed) { if (two.state === 'asked') set('open'); return; } if (!yes) { deny(l, 'no'); set('open'); return; } link = l; l.send({ t: 'welcome', v: PROTO, tribe: SPK.fly.s.tribe, look: mine() }); begin(l.tribe, l.look); };

  /* ---------- finding a room ---------- */
  two.join = function (code) {
    clean(); two.code = code; if (!can()) { set('failed', 'browser'); return; } const to = idOf(code); let stage = 'service', unknown = false; set('looking');
    const s = sig = new N.Signal(PREFIX + 'g' + N.randomId(10), {
      onOpen() {
        if (sig !== s) return; stage = 'find'; later(20000, () => fail('none'));
        link = new N.Link(s, to, 'dc_' + N.randomId(10), true, { onRemote() { if (stage !== 'find') return; stage = 'link'; set('linking'); later(25000, () => fail('link')); }, onOpen(l) { stage = 'wait'; set('asking'); l.send({ t: 'hello', v: PROTO, tribe: SPK.fly.s.tribe, look: mine() }); later(150000, () => fail('answer')); }, onMessage: hear, onClose: closed }); patient(link); links.push(link);
      },
      onSignal(m) { if (sig === s && link) link.onSignal(m); },
      onGone(src) { if (sig !== s || two.on || src !== to || stage !== 'find') return; unknown = true; if (!s.backupAlive()) fail('none'); },
      onClose() { if (sig !== s || two.on || stage === 'link' || stage === 'wait') return; fail(stage === 'find' && unknown ? 'none' : 'service'); },
    }, null, to); later(20000, () => fail('service'));
  };

  /* ---------- talking ---------- */
  function hear(l, m) {
    if (l === link && two.on) { if (m.t === 'p') { if (two.mate) two.mate.take(m); } else if (m.t === 'hug') embrace(m); else if (m.t === 'roll') giggle(); else if (m.t === 'bye') l.close('bye'); else if (m.t === 'tribe') { if (TRIBES.includes(m.k) && two.mate) { two.mate.tribe = m.k; two.mate.look = look(m.look); two.changed(); two.event(m); } } else two.event(m); return; }
    if (two.host) { if (m.t !== 'hello' || l.asked) return; l.asked = true; if (m.v !== PROTO) { deny(l, 'version'); return; } if (waiting || two.on) { deny(l, 'full'); return; } l.tribe = TRIBES.includes(m.tribe) ? m.tribe : 'sky'; l.look = look(m.look); waiting = l; set('asked'); return; }
    if (l !== link) return; if (m.t === 'no') fail(m.why === 'version' ? 'version' : m.why === 'full' ? 'full' : 'no'); else if (m.t === 'welcome') { if (m.v !== PROTO) { fail('version'); return; } begin(TRIBES.includes(m.tribe) ? m.tribe : 'sky', look(m.look)); }
  }
  function begin(tribe, colours) { clearTimeout(patience); two.mate = new Ghost(); two.mate.tribe = tribe; two.mate.look = colours || null; two.on = true; sent = serial = 0; const s = sig, mine = link; setTimeout(() => { if (s && sig === s && two.on && link === mine) { sig = null; s.close(); links = links.filter(l => l === mine); mine.sig = null; } }, 15000); set('on'); two.event({ t: 'met' }); }   // (the meeting place is not needed any more once they talk directly)
  function closed(l, why) { links = links.filter(x => x !== l); if (l === waiting) { waiting = null; if (two.state === 'asked') set('open'); return; } if (l !== link) return; const was = two.on, stage = two.state; clean(); if (was) { set('off', 'gone'); two.event({ t: 'gone', why }); } else set('failed', stage === 'asking' ? 'answer' : 'link'); }
  two.send = m => { if (two.on && link) link.send(m); };
  /* for trying it out without a real line. out: where the messages go */
  two.useWire = f => { link = { send: f }; }; two.hear = m => hear(link, m); two.trial = (host, tribe, out) => { clean(); const l = link = { send: out, close() { /* nothing to close */ } }; two.host = host; begin(tribe); return { hear: m => hear(l, m), lose: () => closed(l, 'lost') }; };

  /* ---------- a dragon that is flown on the other iPad (or by the other iPad's computer). Its places come about twenty times a second but never quite evenly, so it is shown a tenth of a second late: then there is nearly always a next place to glide to ---------- */
  const F = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'flap', 'glide', 'fold', 'legs', 'turn', 'lookYaw', 'lookPitch', 'jaw', 'hide', 'breath'], ROUND = [0, 0, 0, PI2, 0, PI2, 1], LATE = 0.12;
  function Ghost() { this.list = []; this.now = { mode: 'stand', aim: null, seen: false }; for (const k of F) this.now[k] = 0; this.off = null; this.tribe = 'sky'; this.last = 0; this.away = false; this.jit = this.to = this.low = this.n = this.at = 0; this.late = LATE; }   // (off, to: the difference of the two clocks. late: how long ago the place is that is shown just now)
  two.Ghost = Ghost; const number = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
  two.pack = (q, hide, breath) => [q.x, q.y, q.z, q.yaw, q.pitch, q.roll, q.flap, q.glide, q.fold, q.legs, q.turn, q.lookYaw, q.lookPitch, q.jaw, hide, breath].map((v, i) => Math.round((v || 0) * (i < 3 ? 100 : 1000)) / (i < 3 ? 100 : 1000));
  const good = s => Array.isArray(s) && s.length === F.length && s.every(v => number(v, -5000, 5000)) && Math.abs(s[0]) < 4500 && Math.abs(s[2]) < 1500 && s[1] > -50 && s[1] < 500, point = a => (Array.isArray(a) && a.length === 3 && a.every(v => number(v, -5000, 5000)) ? a : null);
  /* c: the other iPad's clock when it was there. here: our own clock */
  Ghost.prototype.put = function (c, s, mode, aim, here) { if (!number(c, 0, 1e7) || !good(s)) return; const L = this.list, e = here - c; if (this.off === null || Math.abs(e - this.to) > 1.5) { if (this.off === null) this.off = e; this.to = this.low = e; this.n = 0; }   // (how far apart the two clocks are: the quickest message of the last two seconds tells it best)
    this.low = Math.min(this.low, e); if (e < this.to) this.to = e; if (++this.n >= 40) { this.to = this.low; this.low = 1e9; this.n = 0; } const j = Math.min(0.5, e - this.to); this.jit += (j - this.jit) * (j > this.jit ? 0.5 : 0.008);   // (jit: how late the slow ones come. On a bad line it is shown a little later still, and moves evenly)
    if (L.length && c <= L[L.length - 1].c) { if (c > L[L.length - 1].c - 2) return; L.length = 0; } L.push({ c, s, mode: String(mode || 'fly').slice(0, 8), aim: point(aim) }); if (L.length > 18) L.shift(); this.last = here; };
  /* works out where it is just now */
  Ghost.prototype.show = function (here) {
    const L = this.list, n = this.now; if (!L.length) { n.seen = false; return n; } const dt = clamp(here - this.at, 0, 0.1), w = this.to + clamp(this.jit + 0.06, LATE, 0.45) - this.off - this.late; this.at = here; if (Math.abs(w) > 1.2) { this.off = this.to; this.late = LATE; } else this.late += clamp(w, -(0.06 + Math.abs(w)) * dt, (0.1 + Math.abs(w)) * dt); const t = here - this.off - this.late; let i = L.length - 1; while (i > 0 && L[i - 1].c > t) i--; const b = L[i], a = i > 0 ? L[i - 1] : b; let u = b === a ? 1 : clamp((t - a.c) / (b.c - a.c), 0, 1); if (i === L.length - 1 && t > b.c && b !== a) u = 1 + Math.min(t - b.c, 0.25) / (b.c - a.c);   // (nothing newer has come: it glides on for a quarter of a second)
    if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 25) u = 1;   // (a jump: it started afresh)
    for (let k = 0; k < F.length; k++) { let d = b.s[k] - a.s[k]; const r = ROUND[k]; if (r) d -= Math.round(d / r) * r; n[F[k]] = a.s[k] + d * (k > 2 && !r ? Math.min(u, 1) : u); } n.flap -= Math.floor(n.flap); n.mode = b.mode; n.aim = b.aim; n.seen = !this.away; return n;
  };
  /* one message with everything that changes all the time. n: which chapter the other iPad is in. When one has gone back to the book and the other plays on, its dragon is not there (away), and nobody waits for that iPad to fly the guards */
  Ghost.prototype.take = function (m) { const here = SPK.fly.s.t, last = this.last; this.put(m.c, m.s, m.m, m.a, here); this.away = number(m.n, 0, 99) && m.n !== SPK.story.which; if (this.away) this.last = last; const f = Array.isArray(m.f) && m.f.length === 5 && m.f.every(v => number(v, 0, 99)) ? m.f : null; this.mood = f ? moods()[f[0]] || 'calm' : 'calm'; this.moodK = f ? Math.min(1, f[1]) : 0; this.cheer = f ? Math.min(1, f[2]) : 0; this.hug = f ? Math.min(1, f[3]) : 0; this.sit = f ? Math.min(1, f[4]) : 0; if (m.w && !this.away) SPK.story.heard(m.w, m.c); };
  const moods = () => SPK.dragon.MOODS || ['calm'], feelings = q => { const k = Math.max(0, moods().indexOf(q.mood || 'calm')), a = q.moodK === undefined ? 1 : q.moodK, r = v => Math.round((v || 0) * 100) / 100; return (k && a > 0.02) || q.cheer > 0.02 || q.hug > 0.02 || q.sit > 0.02 ? [k, r(a), r(q.cheer), r(q.hug), r(q.sit)] : undefined; };   // (what its face and its arms do; nothing at all most of the time)
  two.step = function () {
    if (!two.on || !link) return; const S = SPK.fly.s, dt = clamp(S.t - before, 0, 0.1); before = S.t; if (dt > 0) friends(dt); if (S.t - sent < 0.048 && S.t >= sent) return; sent = S.t; if (link.dc && link.dc.bufferedAmount > 6000) return;   // (a slow line: rather leave one out than let them pile up)
    const r3 = v => Math.round(v * 1000) / 1000; link.send({ t: 'p', n: SPK.story.which, c: r3(S.t), s: two.pack(SPK.fly.pose, S.hide, S.breath), m: S.mode, a: S.breath > 0 && S.aim ? S.aim.map(r3) : null, f: feelings(SPK.fly.pose), w: SPK.story.share() });
  };

  /* ---------- good friends. Two dragons that hover nose to nose for a moment, or stand on the meadow together, hug by themselves; and when one of them rolls over for fun (Flap twice), the other one looks at it and laughs.
     The iPad that opened the room sees when it is time for a hug and says where; then each iPad flies its own dragon there and shows the other one exactly where it belongs, so that both see the same hug ---------- */
  const NEAR = 2.2, LET = 2.9, END = 3.9, H = { t: -1, near: 0, rest: 0, done: false, stood: 0, x: 0, y: 0, z: 0, a: 0, mode: '', push: 0, look: 1, n: 0, me: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, it: { x: 0, y: 0, z: 0, yaw: 0 } }, HEART = { size: 1.7, n: 9 }, heartAt = [0, 0, 0]; let before = 0, laugh = 0, rolling = false, fast = 9, ox = 0, oz = 0;
  const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turnTo = (a, b) => { const d = b - a; return d - Math.round(d / PI2) * PI2; }, free = () => !SPK.story.which && !SPK.story.on && !SPK.scene.on, page = () => (window.FLYTEST ? window.FLYTEST.state : 'fly');
  /* time for a hug? In the air: close together, both slow, face to face (and after a while also when they are not quite facing each other: they turn by themselves). On the meadow: once, when both have come there and stood for a moment */
  function meeting(S, n, dt) {
    const dx = n.x - S.x, dz = n.z - S.z, d = Math.hypot(dx, dz); fast = ease(fast, Math.min(40, Math.hypot(n.x - ox, n.z - oz) / dt), 4, dt); ox = n.x; oz = n.z; H.rest = Math.max(0, H.rest - dt); if (!two.host || H.t >= 0 || !free() || !n.seen) { H.near = H.stood = 0; if (H.t < 0) H.done = false; return; }
    if (S.mode === 'stand' && n.mode === 'stand' && page() === 'title') { H.stood += dt; H.near = 0; if (H.stood > 2.2 && !H.done && d < 14) begin_(S, n, dx, dz, true); return; } H.stood = 0; H.done = false; if (S.mode !== 'fly' || n.mode !== 'fly' || H.rest > 0 || d > 15 || Math.abs(n.y - S.y) > 6 || S.speed > 10 || fast > 11 || (n.y < SPK.fly.sea - 0.6) !== SPK.fly.wet) { H.near = 0; return; }
    const a = Math.atan2(-dx, -dz), mine = Math.abs(turnTo(S.yaw, a)), its = Math.abs(turnTo(n.yaw, a + Math.PI)); H.near += dt * (mine < 0.95 && its < 0.95 ? 1 : mine < 0.95 || its < 0.95 ? 0.4 : 0.22); if (H.near > 0.7) begin_(S, n, dx, dz, false);
  }
  function begin_(S, n, dx, dz, stand) { const m = { t: 'hug', p: [(S.x + n.x) / 2, (S.y + n.y) / 2, (S.z + n.z) / 2].map(v => Math.round(v * 100) / 100), a: Math.round(Math.atan2(-dx, -dz) * 1000) / 1000, g: stand ? 1 : 0 }; two.send(m); embrace(m); }
  /* (a: which way the dragon of the one who opened the room looks) */
  function embrace(m) {
    const S = SPK.fly.s, k = SPK.kit && SPK.kit.mate; if (m.off) { if (H.t >= 0 && H.t < LET) H.t = LET; return; } const p = point(m.p); if (!p || !number(m.a, -10, 10) || !k || !k.n.seen || !free() || H.t >= 0 || S.mode !== (m.g ? 'stand' : 'fly') || Math.hypot(S.x - p[0], S.z - p[2]) > 14) return; const o = H.me, q = H.it;
    H.t = 0; H.n = 0; H.push = 0; H.mode = S.mode; H.x = p[0]; H.y = p[1]; H.z = p[2]; H.a = m.a + (two.host ? 0 : Math.PI); o.x = S.x; o.y = S.y; o.z = S.z; o.yaw = S.yaw; o.pitch = S.pitch; q.x = k.n.x; q.y = k.n.y; q.z = k.n.z; q.yaw = k.n.yaw; const sun = SPK.E.sun, s = Math.sin(H.a), c = Math.cos(H.a); H.look = sun && sun[0] * c - sun[2] * s < 0 ? -1 : 1; laugh = 0;
  }
  /* where one of the two is, t seconds after it began. way: 1 for the one who looks along H.a, -1 for the other */
  function place(o, q, way, t, stand) {
    const k = sst(0, 1.15, t), out = sst(LET, END, t), gap = NEAR / 2 + (stand ? 0 : 3.6 * out), x = H.x + Math.sin(H.a) * gap * way, z = H.z + Math.cos(H.a) * gap * way, b = stand ? k * (1 - out) : k, f = SPK.fly; q.x = o.x + (x - o.x) * b; q.z = o.z + (z - o.z) * b; q.yaw = o.yaw + turnTo(o.yaw, H.a + (way < 0 ? Math.PI : 0)) * (stand ? sst(0, 0.7, t) * (1 - sst(LET + 0.3, END, t)) : sst(0, 0.8, t));
    q.y = stand ? f.floor(q.x, q.z) + 0.02 : Math.max(o.y + (H.y - o.y) * b, f.tops(q.x, q.z) + 1.4);
  }
  const over = () => { const f = SPK.fly, k = SPK.kit && SPK.kit.mate; H.t = -1; if (H.mode === 'stand') H.done = true; else H.rest = 12; H.near = H.stood = 0; f.pose.hug = 0; f.pose.walkAmt = 0; if (page() !== 'title') { f.pose.mood = 'calm'; f.pose.moodK = 0; } if (k) { k.d.pose.hug = 0; k.d.pose.walkAmt = 0; f.other = k.n; } };
  function letGo() { if (H.t >= 0) over(); if (laugh > 0) { laugh = 0; SPK.fly.pose.mood = 'calm'; SPK.fly.pose.moodK = 0; } }   // (one of the two has gone)
  const spotNow = { x: 0, y: 0, z: 0, yaw: 0 };
  function hugging(S, k, dt) {
    const f = SPK.fly, I = f.input, D = f.pose, q = k.d.pose, stand = H.mode === 'stand', p = spotNow, was = H.t, t = H.t += dt, at = v => was < v && t >= v; if (S.mode !== H.mode || !free() || !k.n.seen || t > END || (t > 1.5 && k.n.mode !== H.mode) || (stand && page() !== 'title')) { if (stand && S.mode === 'stand') { S.x = H.me.x; S.z = H.me.z; S.y = H.me.y; S.yaw = H.me.yaw; S.pitch = H.me.pitch; } over(); return; }
    const hug = sst(0.35, 1.5, t) * (1 - sst(LET, END - 0.25, t)), w = sst(0, 0.8, t) * (1 - sst(END - 0.5, END, t)); f.other = null;
    place(H.me, p, 1, t, stand); S.x = p.x; S.y = p.y - (stand ? 0.02 : 0); S.z = p.z; S.yaw = p.yaw; S.hide = Math.max(0, S.hide - 3 * dt); D.hug = hug; D.mood = 'happy'; D.moodK = Math.max(D.moodK || 0, sst(0, 0.5, t)); S.pitch = H.me.pitch * (1 - sst(0, 1, t) * (stand ? 1 - sst(LET, END, t) : 1)) + 0;
    if (stand) { const step = sst(0, 0.25, t) * (1 - sst(0.9, 1.2, t)) + sst(LET, LET + 0.25, t) * (1 - sst(END - 0.2, END, t)); D.walkAmt = q.walkAmt = 0.8 * step; D.walk = q.walk = (t * 1.5) % 1; } else { S.speed = 5; S.turn = 0; S.roll *= 1 - Math.min(1, 6 * dt); S.lift = 0; S.glide = 0; S.slow = Math.min(S.slow, 1 - 0.9 * hug); const O = f.orbit; if (!O.held && t < LET + 0.4) { O.yaw = ease(O.yaw, H.look * 1.2, 2.6, dt); O.pitch = ease(O.pitch, 0, 2, dt); O.idle = 0; } H.push = Math.hypot(I.x, I.y) > 0.6 || I.flap ? H.push + dt : 0; if (H.push > 0.45 && t > 1 && t < LET) { H.t = LET; two.send({ t: 'hug', off: 1 }); } }   // (whoever wants to fly on just flies on)
    /* the friend: from where it really is to where it belongs */
    place(H.it, p, -1, t, stand); q.x += (p.x - q.x) * w; q.y += (p.y - q.y) * w; q.z += (p.z - q.z) * w; q.yaw += turnTo(q.yaw, p.yaw) * w; if (!stand) { q.pitch *= 1 - w; q.roll *= 1 - w; } q.hug = hug; q.mood = 'happy'; q.moodK = Math.max(q.moodK || 0, sst(0, 0.5, t));
    heartAt[0] = H.x; heartAt[1] = H.y + 5; heartAt[2] = H.z; if (at(0.7)) SPK.sound.play('hug', { at: heartAt }); if (at(1.25) || at(1.8) || at(2.4)) SPK.fx.burst('heart', heartAt, HEART);
  }
  /* the friend has just rolled over right beside you: how funny! */
  function giggle() { const S = SPK.fly.s, k = SPK.kit && SPK.kit.mate; if (!k || !k.n.seen || S.mode !== 'fly' || SPK.scene.on || H.t >= 0 || laugh > 0 || Math.hypot(k.n.x - S.x, k.n.y - S.y, k.n.z - S.z) > 55) return; laugh = 2.3; }
  function friends(dt) {
    const S = SPK.fly.s, D = SPK.fly.pose, k = SPK.kit && SPK.kit.mate; if (!k || !k.g) { if (H.t >= 0) over(); return; } const n = k.n, q = k.d.pose; q.mood = k.g.mood || 'calm'; q.moodK = ease(q.moodK || 0, k.g.moodK || 0, 9, dt); q.cheer = ease(q.cheer || 0, k.g.cheer || 0, 9, dt); q.sit = ease(q.sit || 0, k.g.sit || 0, 9, dt); if (H.t < 0) q.hug = ease(q.hug || 0, 0, 9, dt);
    meeting(S, n, dt); if (H.t >= 0) { hugging(S, k, dt); return; }
    if (S.whirl && !rolling && S.mode === 'fly' && n.seen && n.mode === 'fly' && !SPK.scene.on && Math.hypot(n.x - S.x, n.y - S.y, n.z - S.z) < 45) two.send({ t: 'roll' }); rolling = !!S.whirl;
    if (laugh > 0) {
      const old = laugh; laugh = S.mode === 'fly' && !SPK.scene.on ? Math.max(0, laugh - dt) : 0; if (old === 2.3) SPK.sound.play('tickle', { n: 1, loud: 0.6 }); D.mood = laugh > 0 ? 'laugh' : 'calm'; D.moodK = laugh > 0 ? sst(2.3, 2.0, laugh) * sst(0, 0.3, laugh) : 0;
      if (laugh > 0 && !S.breath && !(S.aim && S.near) && n.seen) { const dx = n.x - S.x, dz = n.z - S.z, e = 1 - Math.exp(-12 * dt), u = sst(0, 0.5, laugh); S.aimYaw += (clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.35, 1.35) * u - S.aimYaw) * e; S.aimPitch += (clamp(Math.atan2(n.y - S.y, Math.hypot(dx, dz)) - S.pitch, -0.6, 0.6) * u - S.aimPitch) * e; }
    }
  }
})();
