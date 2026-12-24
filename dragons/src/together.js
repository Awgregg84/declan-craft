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
  function clean() { clearTimeout(reopen); clearTimeout(patience); const s = sig, all = links; sig = link = waiting = null; links = []; two.on = two.host = false; two.mate = null; if (s) s.close(); setTimeout(() => { for (const l of all) l.close('bye'); }, 400); }   // (a moment for the last words to arrive)
  const fail = why => { clean(); set('failed', why); };
  two.leave = function () { if (two.state === 'off') return; const was = two.on; if (link) link.send({ t: 'bye' }); clean(); set('off'); if (was) two.event({ t: 'gone' }); };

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
    if (!l) { if (m.type !== 'OFFER' || links.length >= 4 || two.on) return; l = new N.Link(sig, m.src, cid, false, { onOpen() { /* it speaks first */ }, onMessage: hear, onClose: closed }); links.push(l); } l.onSignal(m);
  }
  const deny = (l, why) => { l.send({ t: 'no', why }); setTimeout(() => l.close('no'), 600); };
  two.letIn = function (yes) { const l = waiting; waiting = null; if (!l || l.closed) { if (two.state === 'asked') set('open'); return; } if (!yes) { deny(l, 'no'); set('open'); return; } link = l; l.send({ t: 'welcome', v: PROTO, tribe: SPK.fly.s.tribe, look: mine() }); begin(l.tribe, l.look); };

  /* ---------- finding a room ---------- */
  two.join = function (code) {
    clean(); if (!can()) { set('failed', 'browser'); return; } two.code = code; const to = idOf(code); let stage = 'service', unknown = false; set('looking');
    const s = sig = new N.Signal(PREFIX + 'g' + N.randomId(10), {
      onOpen() {
        if (sig !== s) return; stage = 'find'; later(20000, () => fail('none'));
        link = new N.Link(s, to, 'dc_' + N.randomId(10), true, { onRemote() { if (stage !== 'find') return; stage = 'link'; set('linking'); later(25000, () => fail('link')); }, onOpen(l) { stage = 'wait'; set('asking'); l.send({ t: 'hello', v: PROTO, tribe: SPK.fly.s.tribe, look: mine() }); later(150000, () => fail('answer')); }, onMessage: hear, onClose: closed }); links.push(link);
      },
      onSignal(m) { if (sig === s && link) link.onSignal(m); },
      onGone(src) { if (sig !== s || two.on || src !== to || stage !== 'find') return; unknown = true; if (!s.backupAlive()) fail('none'); },
      onClose() { if (sig !== s || two.on || stage === 'link' || stage === 'wait') return; fail(stage === 'find' && unknown ? 'none' : 'service'); },
    }, null, to); later(20000, () => fail('service'));
  };

  /* ---------- talking ---------- */
  function hear(l, m) {
    if (l === link && two.on) { if (m.t === 'p') { if (two.mate) two.mate.take(m); } else if (m.t === 'bye') l.close('bye'); else if (m.t === 'tribe') { if (TRIBES.includes(m.k) && two.mate) { two.mate.tribe = m.k; two.mate.look = look(m.look); two.changed(); two.event(m); } } else two.event(m); return; }
    if (two.host) { if (m.t !== 'hello' || l.asked) return; l.asked = true; if (m.v !== PROTO) { deny(l, 'version'); return; } if (waiting || two.on) { deny(l, 'full'); return; } l.tribe = TRIBES.includes(m.tribe) ? m.tribe : 'sky'; l.look = look(m.look); waiting = l; set('asked'); return; }
    if (l !== link) return; if (m.t === 'no') fail(m.why === 'version' ? 'version' : m.why === 'full' ? 'full' : 'no'); else if (m.t === 'welcome') { if (m.v !== PROTO) { fail('version'); return; } begin(TRIBES.includes(m.tribe) ? m.tribe : 'sky', look(m.look)); }
  }
  function begin(tribe, colours) { clearTimeout(patience); two.mate = new Ghost(); two.mate.tribe = tribe; two.mate.look = colours || null; two.on = true; sent = serial = 0; const s = sig, mine = link; setTimeout(() => { if (s && sig === s && two.on && link === mine) { sig = null; s.close(); links = links.filter(l => l === mine); mine.sig = null; } }, 15000); set('on'); two.event({ t: 'met' }); }   // (the meeting place is not needed any more once they talk directly)
  function closed(l, why) { links = links.filter(x => x !== l); if (l === waiting) { waiting = null; if (two.state === 'asked') set('open'); return; } if (l !== link) return; const was = two.on, stage = two.state; clean(); if (was) { set('off', 'gone'); two.event({ t: 'gone', why }); } else set('failed', stage === 'asking' ? 'answer' : 'link'); }
  two.send = m => { if (two.on && link) link.send(m); };
  /* for trying it out without a real line. out: where the messages go */
  two.useWire = f => { link = { send: f }; }; two.trial = (host, tribe, out) => { clean(); const l = link = { send: out, close() { /* nothing to close */ } }; two.host = host; begin(tribe); return { hear: m => hear(l, m), lose: () => closed(l, 'lost') }; };

  /* ---------- a dragon that is flown on the other iPad (or by the other iPad's computer). Its places come about twenty times a second but never quite evenly, so it is shown a tenth of a second late: then there is nearly always a next place to glide to ---------- */
  const F = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'flap', 'glide', 'fold', 'legs', 'turn', 'lookYaw', 'lookPitch', 'jaw', 'hide', 'breath'], ROUND = [0, 0, 0, PI2, 0, PI2, 1], LATE = 0.12;
  function Ghost() { this.list = []; this.now = { mode: 'stand', aim: null, seen: false }; for (const k of F) this.now[k] = 0; this.off = null; this.tribe = 'sky'; this.last = 0; }
  two.Ghost = Ghost; const number = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
  two.pack = (q, hide, breath) => [q.x, q.y, q.z, q.yaw, q.pitch, q.roll, q.flap, q.glide, q.fold, q.legs, q.turn, q.lookYaw, q.lookPitch, q.jaw, hide, breath].map((v, i) => Math.round((v || 0) * (i < 3 ? 100 : 1000)) / (i < 3 ? 100 : 1000));
  const good = s => Array.isArray(s) && s.length === F.length && s.every(v => number(v, -5000, 5000)) && Math.abs(s[0]) < 4500 && Math.abs(s[2]) < 1500 && s[1] > -50 && s[1] < 500, point = a => (Array.isArray(a) && a.length === 3 && a.every(v => number(v, -5000, 5000)) ? a : null);
  /* c: the other iPad's clock when it was there. here: our own clock */
  Ghost.prototype.put = function (c, s, mode, aim, here) { if (!number(c, 0, 1e7) || !good(s)) return; const L = this.list, e = here - c, d = this.off === null ? 9 : e - this.off; this.off = d < 0 || d > 1.5 ? e : this.off + d * (d > 0.2 ? 0.08 : 0.01);   // (how far apart the two clocks are: the quickest message tells it best)
    if (L.length && c <= L[L.length - 1].c) { if (c > L[L.length - 1].c - 2) return; L.length = 0; } L.push({ c, s, mode: String(mode || 'fly').slice(0, 8), aim: point(aim) }); if (L.length > 12) L.shift(); this.last = here; };
  /* works out where it is just now */
  Ghost.prototype.show = function (here) {
    const L = this.list, n = this.now; if (!L.length) { n.seen = false; return n; } const t = here - this.off - LATE; let i = L.length - 1; while (i > 0 && L[i - 1].c > t) i--; const b = L[i], a = i > 0 ? L[i - 1] : b; let u = b === a ? 1 : clamp((t - a.c) / (b.c - a.c), 0, 1); if (i === L.length - 1 && t > b.c && b !== a) u = 1 + Math.min(t - b.c, 0.25) / (b.c - a.c);   // (nothing newer has come: it glides on for a quarter of a second)
    if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 25) u = 1;   // (a jump: it started afresh)
    for (let k = 0; k < F.length; k++) { let d = b.s[k] - a.s[k]; const r = ROUND[k]; if (r) d -= Math.round(d / r) * r; n[F[k]] = a.s[k] + d * (k > 2 && !r ? Math.min(u, 1) : u); } n.flap -= Math.floor(n.flap); n.mode = b.mode; n.aim = b.aim; n.seen = true; return n;
  };
  /* one message with everything that changes all the time */
  Ghost.prototype.take = function (m) { const here = SPK.fly.s.t; this.put(m.c, m.s, m.m, m.a, here); if (m.w) SPK.story.heard(m.w, m.c); };
  two.step = function () {
    if (!two.on || !link) return; const S = SPK.fly.s; if (S.t - sent < 0.048 && S.t >= sent) return; sent = S.t; if (link.dc && link.dc.bufferedAmount > 6000) return;   // (a slow line: rather leave one out than let them pile up)
    const r3 = v => Math.round(v * 1000) / 1000; link.send({ t: 'p', c: r3(S.t), s: two.pack(SPK.fly.pose, S.hide, S.breath), m: S.mode, a: S.breath > 0 && S.aim ? S.aim.map(r3) : null, w: SPK.story.share() });
  };
})();
