/* ===== Longer chapters. An act is a piece of play of its own that is put between two parts of a chapter (the chapter waits meanwhile, on both iPads). Here is also what all
   chapters share: the brave way (each child for itself), three lost sparks to find in every chapter, the stars, and the places from which a chapter can go on another day ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, story = SPK.story, two = SPK.two, S = kit.S, fx = kit.fx, sound = kit.sound, GOLD = [1.0, 0.74, 0.28], BLUE = [0.35, 0.65, 1.0], num = v => typeof v === 'number' && Number.isFinite(v);
  const list = {}, acts = SPK.acts = { list, now: null, done: {}, about: {}, brave: false, theirs: false, from: 0, next: 0, sparks: [], clock: 0 }; let after = {}, kept = null, feat = false, told = 0;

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
    if (m.t === 'spark') { found(m.i | 0, true); return true; } if (m.t === 'brave') { acts.theirs = !!m.v; return true; } if (m.t === 'feat') { feat = true; return true; }
    const a = acts.now; if (a && m.a === a.id) { if (a.news) a.news(m); return true; } return false;
  };
  /* from inside an act to the same act on the other iPad */
  kit.tell = m => { const a = acts.now; if (a) two.send(Object.assign({}, m, { a: a.id })); };
  acts.alone = () => { acts.theirs = false; const a = acts.now; if (a && a.alone) a.alone(); };
  acts.begin = function (n) { acts.end(); acts.from = n > 0 ? acts.next : 0; acts.next = 0; const b = SPK.book && SPK.book.box; acts.brave = !!(b && b.brave) && n > 0 && n < 7; acts.theirs = false; if (n > 0) two.send({ t: 'brave', v: acts.brave ? 1 : 0 }); };
  acts.end = function () { const a = acts.now; acts.now = null; if (a && a.stop) a.stop(); acts.done = {}; after = {}; kept = null; acts.sparks = []; feat = false; told = 0; acts.from = 0; };

  /* ---------- the brave way: kit.brave (this child), kit.braveMate (the other one). A child on the easy way must never be hindered because the other one is brave ---------- */
  Object.defineProperties(kit, { brave: { get: () => acts.brave }, braveMate: { get: () => !!kit.mate && acts.theirs }, sparksLeft: { get: () => acts.sparks.filter(q => !q.got).length } });

  /* ---------- three lost sparks in every chapter, a little off the way. kit.sparks([[x, y, z] or { at, r, when: () => can it be seen now }, ...]) ---------- */
  kit.sparks = l => { acts.sparks = l.slice(0, 3).map((q, i) => ({ i, at: (Array.isArray(q) ? q : q.at).slice(), r: q.r || 5, when: q.when || null, got: false, t: i * 2.1, near: 0 })); };
  function found(i, theirs) {
    const q = acts.sparks[i]; if (!q || q.got) return; q.got = true; const left = kit.sparksLeft; fx.burst('catch', q.at, { size: 0.7 }); fx.burst('star', q.at, { size: 1.3, n: 14 }); sound.play('crystal', { n: 4 + (3 - left) * 3 }); if (!theirs) two.send({ t: 'spark', i });
    kit.ui.say(left ? (told++ ? (left > 1 ? 'Two more sparks!' : 'One more spark!') : 'You found a lost spark!') : 'All three sparks!', 2600); if (acts.onSpark) acts.onSpark(3 - left);
  }
  function shine(dt) {
    for (const q of acts.sparks) {
      if (q.got || (q.when && !q.when())) continue; q.t += dt; const p = q.at, y = p[1] + 0.5 * Math.sin(q.t * 1.7), d = Math.hypot(p[0] - SPK.cam[0], y - SPK.cam[1], p[2] - SPK.cam[2]); if (d > 260) continue;
      const a = [p[0], y, p[2]]; if (!SPK.fly.wet) fx.flame(a, 0.55, 1); fx.glow(a, 2.4 + 0.5 * Math.sin(q.t * 5), acts.brave ? BLUE : GOLD, 0.9); SPK.light(a, 16, acts.brave ? BLUE : GOLD, 0.7);
      if ((q.near -= dt) < 0 && d < 55) { q.near = 2.6; sound.play('crystal', { n: 9 + q.i, at: a, loud: 0.35 }); }
      const hit = o => o && Math.hypot(p[0] - o.x, y - (o.y + 1.6), p[2] - o.z) < q.r; if (hit(S)) found(q.i); else if (kit.mate && kit.mate.n.seen && !two.on) found(q.i);
    }
  }

  /* ---------- stars. Three golden ones for every chapter (finished; all three sparks; its feat), and three blue ones for the same on the brave way. Kept in book.box.stars = { 1: bits, ... } ---------- */
  kit.feat = () => { if (feat) return; feat = true; two.send({ t: 'feat' }); };   // (the chapter's special feat has been done; say it whenever it is certain, or at the end)
  acts.stars = n => { const b = SPK.book && SPK.book.box; return (b && b.stars && b.stars[n]) | 0; };
  acts.total = () => { let t = 0; for (let n = 1; n < 7; n++) for (let b = acts.stars(n); b; b >>= 1) t += b & 1; return t; };
  acts.finish = function (n) { const b = SPK.book && SPK.book.box; if (!b || n < 1 || n > 6) return 0; const was = acts.stars(n), now = was | ((1 | (acts.sparks.length === 3 && !kit.sparksLeft ? 2 : 0) | (feat ? 4 : 0)) << (acts.brave ? 3 : 0)); if (now !== was) { if (!b.stars) b.stars = {}; b.stars[n] = now; } if (b.at && b.at.n === n) delete b.at; SPK.book.save(); acts.fresh = now & ~was; return acts.fresh; };

  /* ---------- to go on another day: kit.reach(2) when the third part begins (0 is the beginning); the chapter's start(from) then begins there. (Who opens the chapter sets acts.next before) ---------- */
  kit.reach = function (k) { const b = SPK.book && SPK.book.box; if (!b || !(k > 0)) return; b.at = { n: story.which, k, d: Math.floor(Date.now() / 864e5) }; SPK.book.save(); };
})();
