/* ===== Build a village: a wide meadow by the water where the children put nests, huts, lanterns and bridges. This file has everything of it, in sections:
   what stands there (and how it is remembered), the shapes and how they are drawn, the pieces, the tray and the fingers, who lives there, and two iPads ===== */
(function () {
  'use strict';
  const SPK = window.SPK, PI = Math.PI, TAU = PI * 2, SEA = 28.9, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  /* the place: C its middle, R how far from it one can build. MAX: how many pieces */
  const V = SPK.village = { C: [138, 58], R: 40, MAX: 250, SEA, N: 8, all: [], kinds: {}, order: [], chests: ['home', 'light', 'way', 'garden', 'fun', 'land'], steps: [], building: false, ghost: null, theirs: null, picked: null, guest: false, ears: [], rev: 0, dusk: 0 };
  V.on = f => { V.ears.push(f); }; const tell = (what, p, mine) => { V.rev++; for (const f of V.ears) f(what, p, mine); };

  /* ---------- the kinds. V.kind('nest', { code, chest, name, r, top, ... make(Y) }); see the list at the pieces ---------- */
  const codes = {}; V.kind = function (id, o) { if (codes[o.code]) throw new Error('village: number ' + o.code + ' twice'); o.id = id; codes[o.code] = o; o.r = o.r || 2; o.top = o.top || 2; o.hues = o.hues || [[1, 1, 1]]; V.kinds[id] = o; if (o.chest) V.order.push(id); return o; }; V.codeOf = n => (codes[n] ? codes[n].id : null);

  /* ---------- the ground: the land itself, and the little hills somebody has put on it ---------- */
  V.HILL = [6.5, 2.7]; const hills = []; const land = (x, z) => SPK.land.H(x, z) + 1;
  V.land = land; V.ground = function (x, z) { let y = land(x, z); for (let i = 0; i < hills.length; i++) { const h = hills[i], s = h.size, dx = x - h.x, dz = z - h.z, q = (dx * dx + dz * dz) / (V.HILL[0] * V.HILL[0] * s * s); if (q < 1) y += V.HILL[1] * s * (1 - q) * (1 - q); } return y; };
  V.floor = (x, z) => Math.max(V.ground(x, z), SEA); V.inside = (x, z, m) => Math.hypot(x - V.C[0], z - V.C[1]) < V.R - (m || 0);
  V.SIZES = [0.62, 0.8, 1, 1.28, 1.6];
  /* everything about a piece that follows from where it stands: how high, how it leans, whether it needs a raft of planks because there is water */
  const settle = V.settle = function (p) {
    const K = V.kinds[p.k]; p.K = K; p.size = V.SIZES[p.s] * (K.big || 1); p.r = K.r * p.size; p.yaw = p.a / 64 * TAU; p.raft = false; p.tx = p.tz = 0; p.slope = 0; p.long = 1; const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    if (K.long) {   // (a bridge: from bank to bank)
      const L = Math.max(p.l / 4, 3), x = c * L / 2, z = -s * L / 2, a = V.floor(p.x - x, p.z - z), b = V.floor(p.x + x, p.z + z); p.y = (a + b) / 2; p.long = L / K.long / p.size; p.slope = (b - a) / K.long / p.size; p.r = L / 2; return p;
    }
    const e = K.under ? p.r * 0.85 : Math.min(p.r * 0.75, 4), h = V.ground(p.x, p.z), G = K.under ? land : V.ground, x1 = G(p.x + c * e, p.z - s * e), x0 = G(p.x - c * e, p.z + s * e), z1 = G(p.x + s * e, p.z + c * e), z0 = G(p.x - s * e, p.z - c * e), mean = (h * 2 + x0 + x1 + z0 + z1) / 6;
    if (K.swims) { p.y = Math.max(h, SEA); if (h >= SEA) { p.tx = (x1 - x0) / 2 / e / p.size; p.tz = (z1 - z0) / 2 / e / p.size; } return p; }
    if (Math.min(h, mean) < SEA + 0.12) { p.raft = !K.lies; p.y = p.raft ? SEA + 0.62 : SEA + 0.02; return p; }
    p.y = K.under ? land(p.x, p.z) : lerp(mean, h, 0.3); if (K.tilt) { p.tx = K.tilt * (x1 - x0) / 2 / e / p.size; p.tz = K.tilt * (z1 - z0) / 2 / e / p.size; p.y = K.under ? lerp(land(p.x, p.z), (x0 + x1 + z0 + z1) / 4, 0.3) : h; } else if (K.high) p.y = Math.max(h, x0, x1, z0, z1); return p;
  };
  function regroup() { hills.length = 0; for (const p of V.all) if (p.k === 'hill') { p.size = V.SIZES[p.s]; hills.push(p); } for (const p of V.all) settle(p); links(); }

  /* ---------- strings of lanterns and of little flags: posts that stand near each other join by themselves (each with its two nearest) ---------- */
  V.strings = []; const pairs = []; function links() {
    V.strings.length = 0; for (const k of V.order) { const K = V.kinds[k]; if (!K.joins) continue; const P = V.all.filter(p => p.k === k), n = P.map(() => 0), id = p => p.id; pairs.length = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z); if (d < 13.5 && d > 1.5) pairs.push([d + (id(P[i]) < id(P[j]) ? 1e-4 : 0), i, j]); }
      pairs.sort((a, b) => a[0] - b[0]); for (const [d, i, j] of pairs) { if (n[i] > 1 || n[j] > 1) continue; n[i]++; n[j]++; const a = P[i], b = P[j], S = V.kinds[K.joins], ya = a.y + K.hook * a.size, yb = b.y + K.hook * b.size; V.strings.push({ K: S, k: S.id, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (ya + yb) / 2, yaw: Math.atan2(-(b.z - a.z), b.x - a.x), size: 1, long: Math.floor(d) / S.long + (d - Math.floor(d)) / S.long, slope: (yb - ya) / S.long, tx: 0, tz: 0, c: a.c, seed: (i * 7 + j * 3) % 10, r: d / 2, born: Math.max(a.born, b.born), a, b }); } }
  }

  /* ---------- where a piece fits: the place somebody points at, put right. o: { a: which way it looks, s: size, but: a piece that does not count } -> { x, z, a, l } ---------- */
  const fit = { x: 0, z: 0, a: 0, l: 0 }; V.fit = function (k, x, z, o) {
    const K = V.kinds[k], s = V.SIZES[o && o.s !== undefined ? o.s : 2] * (K.big || 1), r = K.r * s; let a = o && o.a !== undefined ? o.a : -1; { const dx = x - V.C[0], dz = z - V.C[1], d = Math.hypot(dx, dz), m = V.R - Math.min(r, 6); if (d > m) { x = V.C[0] + dx / d * m; z = V.C[1] + dz / d * m; } } fit.l = 0;
    if (K.long) {   // (the shortest way over the water; on dry land a small one that stands on the grass)
      let best = 1e9, ba = a < 0 ? 0 : a, bx = x, bz = z; if (land(x, z) < SEA + 0.25) for (let i = 0; i < 32; i++) { const q = i / 64 * TAU, c = Math.cos(q), n = -Math.sin(q), go = e => { let t = 0; while (t < 17 && V.ground(x + c * t * e, z + n * t * e) < SEA + 0.35) t += 0.5; return t; }, f = go(1), b = go(-1), L = f + b; if (f < 17 && b < 17 && L < best) { best = L; ba = i; bx = x + c * (f - b) / 2; bz = z + n * (f - b) / 2; } }
      if (best < 30) { x = bx; z = bz; a = ba; fit.l = Math.round((best + 2.5) * 4); } else { a = ba; fit.l = Math.round(K.long * s * 4); }
    }
    /* pieces that lie in a row (fence, planks): the end jumps to the end of the next one */
    let joined = false; if (K.row && !K.long) { const L = K.row * s; let bd = 2.6 * 2.6; for (const p of V.all) { if (p === (o && o.but) || p.k !== k) continue; const c = Math.cos(p.yaw), n = -Math.sin(p.yaw), l = K.row * p.size; for (const e of [-1, 1]) for (const f of [-1, 1]) { const ex = p.x + c * l / 2 * e, ez = p.z + n * l / 2 * e, q = a < 0 ? p.a : a, qa = q / 64 * TAU, nx = ex - Math.cos(qa) * L / 2 * f, nz = ez + Math.sin(qa) * L / 2 * f, d = (nx - x) * (nx - x) + (nz - z) * (nz - z); if (d < bd && Math.hypot(nx - p.x, nz - p.z) > L * 0.4) { bd = d; fit.x = nx; fit.z = nz; fit.a = q; joined = true; } } } if (joined) { x = fit.x; z = fit.z; a = fit.a; } }
    if (a < 0) a = turnFor(K, x, z);
    /* not into each other: a little to the side, until there is room (small things may stand close) */
    if (!joined && !K.long && !K.under) for (let n = 0; n < 8; n++) { let px = 0, pz = 0; for (const p of V.all) { if (p === (o && o.but) || p.K.under || p.K.long || p.K.flat || K.flat) continue; const need = (Math.min(r, p.r) < 1.1 ? 0.62 : 0.86) * (r + p.r), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < need) { const q = d > 0.05 ? (need - d) / d : 0; px += d > 0.05 ? dx * q : need * Math.cos(n + r * 7); pz += d > 0.05 ? dz * q : need * Math.sin(n + r * 7); } } if (Math.hypot(px, pz) < 0.05) break; x += px * 0.8; z += pz * 0.8; const dx = x - V.C[0], dz = z - V.C[1], d = Math.hypot(dx, dz); if (d > V.R) { x = V.C[0] + dx / d * V.R; z = V.C[1] + dz / d * V.R; } }
    fit.x = Math.round(x * 20) / 20; fit.z = Math.round(z * 20) / 20; fit.a = ((Math.round(a) % 64) + 64) % 64; return fit;
  };
  /* which way it looks when nobody has said it: homes look at the middle of the village (or the fire), everything else at whoever is building */
  function turnFor(K, x, z) { let tx = V.C[0], tz = V.C[1]; if (K.chest === 'home') { let bd = 400; for (const p of V.all) if (p.k === 'fire' || p.k === 'pond') { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < bd) { bd = d; tx = p.x; tz = p.z; } } } else { tx = SPK.cam[0]; tz = SPK.cam[2]; } if (Math.hypot(tx - x, tz - z) < 3) { tx = SPK.cam[0]; tz = SPK.cam[2]; } const a = Math.atan2(tx - x, tz - z) / TAU * 64 + (K.askew || 0); return Math.round(a / 2) * 2; }

  /* ---------- what is done to the village. Every piece has a name (id) and a count of how often it was changed (n, by whom: w); the newer one counts, so everything may arrive late or twice ---------- */
  const by = V.by = new Map(), gone = V.gone = new Map(); V.me = 'a'; let lamport = 1, serial = 0; V.tick = n => { if (n > lamport) lamport = n; }; const stamp = p => { p.n = ++lamport; p.w = V.me; };
  const int = (v, a, b) => (Number.isFinite(v) ? clamp(Math.round(v), a, b) : null), num = (v, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : null);
  /* a piece as plain data that has been looked over, or null: from the other iPad, or from what was remembered */
  V.clean = function (q) { if (!q || typeof q !== 'object') return null; const K = typeof q.k === 'string' && Object.prototype.hasOwnProperty.call(V.kinds, q.k) ? V.kinds[q.k] : null, x = num(q.x, V.C[0] - V.R, V.C[0] + V.R), z = num(q.z, V.C[1] - V.R, V.C[1] + V.R), a = int(q.a, 0, 63), c = int(q.c, 0, 15), s = int(q.s, 0, 4), l = int(q.l, 0, 160); return !K || K.auto || x === null || z === null || a === null || c === null || s === null || l === null ? null : { k: q.k, x, z, a, c: c % K.hues.length, s, l }; };
  V.plain = p => ({ id: p.id, k: p.k, x: p.x, z: p.z, a: p.a, c: p.c, s: p.s, l: p.l, n: p.n, w: p.w });
  const older = (n, w, p) => n < p.n || (n === p.n && w <= p.w);
  /* hears of a piece as it is now (gone: it is not there any more). True when that was news */
  V.take = function (q, quiet) {
    const id = typeof q.id === 'string' && /^[a-z][0-9a-z]{1,9}$/.test(q.id) ? q.id : null, n = int(q.n, 0, 1e9), w = typeof q.w === 'string' ? q.w.slice(0, 1) : ''; if (!id || n === null || !w) return false; V.tick(n); const p = by.get(id), g = gone.get(id); if ((p && older(n, w, p)) || (g && older(n, w, g))) return false;
    if (q.gone) { gone.set(id, { n, w }); if (!p) return false; drop(p, quiet, false); return true; }
    const r = V.clean(q); if (!r || (!p && V.all.length >= V.MAX + 20)) return false; gone.delete(id); if (p) { const moved = p.x !== r.x || p.z !== r.z; Object.assign(p, r, { n, w }); regroup(); if (!quiet) { p.hop = moved ? 1 : 0.5; tell(moved ? 'move' : 'look', p, false); } return true; }
    put_(Object.assign(r, { id, n, w }), quiet ? -9 : SPK.time); if (!quiet) tell('add', by.get(id), false); return true;
  };
  function put_(p, born) { p.born = born; p.hop = 0; p.amp = 0; p.act = 0; p.seed = (p.id.charCodeAt(p.id.length - 1) * 7 + p.id.length) % 32 / 5; V.all.push(p); by.set(p.id, p); regroup(); return p; }
  function drop(p, quiet, mine) { const i = V.all.indexOf(p); if (i >= 0) V.all.splice(i, 1); by.delete(p.id); if (V.picked === p) V.picked = null; if (!quiet) { p.left = 0.3; V.leaving.push(p); } regroup(); if (!quiet) tell('gone', p, mine); } V.leaving = [];
  /* one step back: what I have done myself, up to 30 of them */
  const past = V.past = []; const note = f => { past.push(f); if (past.length > 30) past.shift(); };
  V.full = () => V.all.length >= V.MAX;
  V.add = function (k, x, z, o) { o = o || {}; if (V.full()) return null; const f = V.fit(k, x, z, o), p = { id: V.me + (Date.now() % 46656).toString(36) + (serial = (serial + 1) % 1296).toString(36), k, x: f.x, z: f.z, a: f.a, l: f.l, c: (o.c || 0) % V.kinds[k].hues.length, s: o.s === undefined ? 2 : o.s }; while (by.has(p.id) || gone.has(p.id)) p.id += 'x'; stamp(p); put_(p, SPK.time); note(() => { const q = by.get(p.id); if (q) take_(q); }); tell('add', p, true); V.keep(); return p; };
  V.move = function (p, x, z, o) { if (!by.has(p.id)) return; const was = V.plain(p), f = V.fit(p.k, x, z, { a: o && o.a !== undefined ? o.a : V.kinds[p.k].long ? undefined : p.a, s: p.s, but: p }); p.x = f.x; p.z = f.z; p.a = f.a; if (V.kinds[p.k].long) p.l = f.l; stamp(p); p.hop = 1; regroup(); note(() => back(was)); tell('move', p, true); V.keep(); };
  /* o: { a, c, s } */
  V.change = function (p, o) { if (!by.has(p.id)) return; const was = V.plain(p); for (const k in o) p[k] = o[k]; p.a = ((p.a % 64) + 64) % 64; p.c %= V.kinds[p.k].hues.length; p.s = clamp(p.s, 0, 4); stamp(p); p.hop = 0.6; regroup(); note(() => back(was)); tell('look', p, true); V.keep(); };
  const take_ = p => { stamp(p); gone.set(p.id, { n: p.n, w: p.w }); drop(p, false, true); V.keep(); };
  V.remove = function (p) { if (!by.has(p.id)) return; const was = V.plain(p); take_(p); note(() => back(was)); };
  function back(was) { const p = by.get(was.id), r = V.clean(was); if (!r) return; if (p) { Object.assign(p, r); stamp(p); p.hop = 1; regroup(); tell('move', p, true); } else { if (V.full()) return; gone.delete(was.id); const q = Object.assign(r, { id: was.id }); stamp(q); put_(q, SPK.time); tell('add', q, true); } V.keep(); }
  V.undo = function () { const f = past.pop(); if (!f) return false; const n = past.length; f(); past.length = n; return true; };
  V.clear = function () { V.all.length = 0; by.clear(); gone.clear(); past.length = 0; V.leaving.length = 0; V.picked = V.ghost = V.theirs = null; regroup(); };

  /* ---------- what this iPad remembers: up to three villages, each a row of numbers (six and a half for a piece), and which presents have come. box.build = { v: 1, at: 0..2, s: [[...], ...], g: presents, b: pieces ever built } ---------- */
  const box = () => (SPK.book && SPK.book.box) || (V.spare = V.spare || {}), state = () => { const b = box(); let q = b.build; if (!q || typeof q !== 'object' || q.v !== 1 || !Array.isArray(q.s)) q = b.build = { v: 1, at: 0, s: [[]], g: 0, b: 0 }; q.at = int(q.at, 0, 2) || 0; q.g = int(q.g, 0, 99) || 0; q.b = int(q.b, 0, 1e6) || 0; for (let i = 0; i < 3; i++) if (!Array.isArray(q.s[i])) q.s[i] = []; q.s.length = 3; return q; }; V.state = state;
  V.write = () => { const o = []; for (const p of V.all) o.push(p.K.code, Math.round((p.x - V.C[0]) * 20), Math.round((p.z - V.C[1]) * 20), p.a, p.c, p.s, p.l); return o; };
  V.read = function (row) { const o = []; if (!Array.isArray(row)) return o; for (let i = 0; i + 6 < row.length && o.length < V.MAX; i += 7) { const q = V.clean({ k: V.codeOf(row[i]), x: V.C[0] + row[i + 1] / 20, z: V.C[1] + row[i + 2] / 20, a: row[i + 3], c: row[i + 4], s: row[i + 5], l: row[i + 6] }); if (q) o.push(q); } return o; };
  V.fill = function (list) { V.clear(); list.forEach((q, i) => { const p = Object.assign(q, { id: 's' + i.toString(36).padStart(2, '0'), n: 1, w: '0', born: -9, hop: 0, amp: 0, act: 0, seed: i * 7 % 32 / 5 }); V.all.push(p); by.set(p.id, p); }); lamport = Math.max(lamport, 2); regroup(); tell('load', null, false); };
  V.load = function (i) { const q = state(); if (i !== undefined) { q.at = clamp(i | 0, 0, 2); } V.fill(V.read(q.s[q.at])); };
  let due = 0; V.keep = () => { due = due || 0.8; }; V.save = function () { due = 0; if (!V.guest) { const q = state(); q.s[q.at] = V.write(); } try { SPK.book.save(); } catch (e) { /* not remembered, then */ } };
  V.steps.push(dt => { if (due > 0 && (due -= dt) <= 0) V.save(); for (const p of V.all) if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 2.2); for (let i = V.leaving.length - 1; i >= 0; i--) if ((V.leaving[i].left -= dt) <= 0) V.leaving.splice(i, 1); });
  if (typeof document !== 'undefined' && document.addEventListener) { const now = () => { if (due > 0) V.save(); }; document.addEventListener('visibilitychange', now); if (window.addEventListener) window.addEventListener('pagehide', now); }

  /* ---------- from the glass to the ground and to the pieces. sx, sy: -1..1, right and up ---------- */
  const dir = [0, 0, 0]; V.ray = function (sx, sy) { const m = SPK.vp, k = 1 / (m[0] * m[0] + m[4] * m[4] + m[8] * m[8]), q = 1 / (m[1] * m[1] + m[5] * m[5] + m[9] * m[9]); for (let i = 0; i < 3; i++) dir[i] = m[3 + 4 * i] + m[4 * i] * k * sx + m[1 + 4 * i] * q * sy; const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; for (let i = 0; i < 3; i++) dir[i] /= l; return dir; };   // (the first three rows of the matrix are the camera's right, up and forwards, stretched)
  const hit = [0, 0, 0]; V.spotAt = function (sx, sy) { const d = V.ray(sx, sy), c = SPK.cam; let t = 0, was = 0; for (let i = 0; i < 90; i++) { const x = c[0] + d[0] * t, y = c[1] + d[1] * t, z = c[2] + d[2] * t, h = y - V.floor(x, z); if (h <= 0.02) { let a = was, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (c[1] + d[1] * m - V.floor(c[0] + d[0] * m, c[2] + d[2] * m) > 0) a = m; else b = m; } t = b; hit[0] = c[0] + d[0] * t; hit[1] = c[1] + d[1] * t; hit[2] = c[2] + d[2] * t; return hit; } was = t; t += Math.max(0.25, h * 0.7); if (t > 260) break; } return null; };
  /* the piece under a finger: the one whose body the line of sight passes nearest (measured against how thick it is, and never harder to hit than a thumb is wide) */
  V.pieceAt = function (sx, sy) { const d = V.ray(sx, sy), c = SPK.cam, g = V.spotAt(sx, sy), far = g ? Math.hypot(g[0] - c[0], g[1] - c[1], g[2] - c[2]) : 1e9; let best = null, bv = 1; for (const p of V.all) { const h = p.K.top * p.size, y = p.y + h * 0.45, dx = p.x - c[0], dy = y - c[1], dz = p.z - c[2], t = dx * d[0] + dy * d[1] + dz * d[2]; if (t < 1) continue; const ex = dx - d[0] * t, ey = dy - d[1] * t, ez = dz - d[2] * t, thumb = t * 0.022, wide = Math.max(p.K.long ? 2 : p.r * 0.8, thumb), tall = Math.max(h * 0.55, thumb); let v = Math.hypot(Math.hypot(ex, ez) / wide, ey / tall); if (p.K.long && g) { const cx = Math.cos(p.yaw), sx_ = -Math.sin(p.yaw), u = clamp((g[0] - p.x) * cx + (g[2] - p.z) * sx_, -p.r, p.r); v = Math.hypot(g[0] - p.x - cx * u, g[2] - p.z - sx_ * u) / 2.4; } if (t - Math.max(p.r, h) > far + 1) continue; if (p.K.under || p.K.flat) v = v * 0.7 + 0.3; if (v < bv) { bv = v; best = p; } } return best; };
  Object.assign(V, { sst, lerp, clamp, TAU, land, tell });
})();
/* ===== the village: the shapes, and how they are drawn ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, v3 = SPK.v3, { sst, lerp, clamp, TAU } = V, PI = Math.PI;
  /* what a thing is made of */
  const M = V.M = { WOOD: 0, WEAVE: 1, STRAW: 2, CLOTH: 3, PANE: 4, LAMP: 5, STONE: 6, PAINT: 7, SHINY: 8, LEAF: 9, TURF: 10, WATER: 11, SAND: 12, CRYSTAL: 13, HIDE: 14, GOLD: 15 };
  /* how it moves. SPIN, ROCK, TURN: round the z, x, y axis through its pin by as much as the piece says (amp); LEAN: like SPIN; WAVE: cloth; SWAY: a lantern on a string; FLOAT: swims in a circle round the middle of the piece; WIND: leaves; PRESS: pushed down by amp, most in the middle (the pin's y is how wide); BEAT: grows and shrinks a little; NOD: nods by itself */
  const A = V.A = { NONE: 0, SPIN: 1, ROCK: 2, TURN: 3, WAVE: 4, SWAY: 5, FLOAT: 6, WIND: 7, PRESS: 8, BEAT: 9, NOD: 10 };
  /* the builder. Seen from the piece: y up from the grass, its front towards +z */
  function Yard() { this.p = []; this.v = []; this.u = []; this.n = []; this.i = []; this.j = []; this.count = 0; this.fine = false; this.dye = 0; this.how = 0; this.pin = [0, 0, 0]; this.at(0, 0, 0); }
  Yard.prototype.at = function (x, y, z, yaw, k) { this.o = [x, y, z]; this.c = Math.cos(yaw || 0); this.s = Math.sin(yaw || 0); this.k = k || 1; return this; };
  /* what follows moves like this, round this pin (in the piece's own places) */
  Yard.prototype.move = function (how, pin) { this.how = how || 0; this.pin = pin || [0, 0, 0]; return this; };
  Yard.prototype.world = function (p) { const k = this.k; return [this.o[0] + (p[0] * this.c + p[2] * this.s) * k, this.o[1] + p[1] * k, this.o[2] + (-p[0] * this.s + p[2] * this.c) * k]; };
  /* a cloth of points. f(u, v, i, j) gives [x, y, z, red, green, blue, stuff, U, V, shade]; seen from outside u runs to the right and v upwards. ring: the last column is the first one again.  Colours are linear light, 0..1.  this.dye = 1: the colour is multiplied by the colour the child has chosen */
  Yard.prototype.sheet = function (nu, nv, f, ring) {
    const b = this.count, W = nu + 1, P = [], N = new Float32Array(W * (nv + 1) * 3), I = this.fine ? this.j : this.i; let thin = false;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv, i, j), w = this.world(q), O = this.pin; P.push(w); this.p.push(w[0], w[1], w[2]); this.v.push(O[0], O[1], O[2], this.how + 16 * this.dye); if (q[6] === M.CLOTH || q[6] === M.LEAF && !ring) thin = true; this.u.push(q[3], q[4], q[5], q[6] || 0, q[9] === undefined ? 1 : q[9], q[7] || 0, q[8] || 0); this.count++; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, B = a + 1, c = a + W, d = c + 1; for (const t of [[a, B, d], [a, d, c]]) { const p = P[t[0]], q = P[t[1]], r = P[t[2]], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-12) continue; I.push(b + t[0], b + t[1], b + t[2]); if (thin) I.push(b + t[0], b + t[2], b + t[1]); for (const e of t) { N[e * 3] += x; N[e * 3 + 1] += y; N[e * 3 + 2] += z; } } }
    if (ring) for (let j = 0; j <= nv; j++) { const a = j * W * 3, e = a + nu * 3; for (let k = 0; k < 3; k++) N[a + k] = N[e + k] = N[a + k] + N[e + k]; }
    for (let i = 0; i < P.length; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; this.n.push(N[i * 3] / l, N[i * 3 + 1] / l, N[i * 3 + 2] / l); } return this;
  };
  /* turned on a wheel: prof = [radius, height, shade] from the bottom up (the inside of a bowl: from the rim inwards and down). col, stuff; ru, rv: how often its pattern goes round and up. o: { x, y, z, bend(a, y) -> factor, tint(a, y, col) -> colour, lean(y) -> [x, z], off, squash: z times this } */
  Yard.prototype.wheel = function (prof, n, col, stuff, ru, rv, o) { o = o || {}; const sq = o.squash || 1; return this.sheet(n, prof.length - 1, (u, v, i, j) => { const p = prof[j], a = u * TAU + (o.off || 0), r = p[0] * (o.bend ? o.bend(a, p[1]) : 1), c = o.tint ? o.tint(a, p[1], col) : col, w = o.lean ? o.lean(p[1]) : [0, 0]; return [(o.x || 0) + Math.sin(a) * r + w[0], (o.y || 0) + p[1], (o.z || 0) + Math.cos(a) * r * sq + w[1], c[0], c[1], c[2], stuff, (o.u0 || 0) + u * (ru || 1), (j / (prof.length - 1)) * (rv || 1), p[2]]; }, true); };
  /* a branch, a rope, a frame: along points [x, y, z], as thick as r(t) (or a number), n sides */
  Yard.prototype.rod = function (P, n, r, col, stuff, o) {
    o = o || {}; let up = o.up || [0, 1, 0]; const m = P.length - 1, R = P.map((p, k) => { const d = v3.norm(v3.sub(P[Math.min(m, k + 1)], P[Math.max(0, k - 1)])); let s = v3.cross(d, up); if (v3.len(s) < 0.1) s = v3.cross(d, [1, 0, 0.1]); s = v3.norm(s); const u = v3.cross(s, d); up = u; return { p, s, u }; }); let L = 0;
    return this.sheet(n, m, (u, v, i, j) => { const q = R[j], a = -(i % n) / n * TAU, t = j / m, k = typeof r === 'function' ? r(t) : r, x = Math.cos(a) * k, y = Math.sin(a) * k; if (i === 0 && j) L += v3.len(v3.sub(P[j], P[j - 1])); return [q.p[0] + q.s[0] * x + q.u[0] * y, q.p[1] + q.s[1] * x + q.u[1] * y, q.p[2] + q.s[2] * x + q.u[2] * y, col[0], col[1], col[2], stuff, u, L * 0.6, o.dim || 1]; }, true);
  };
  /* a ball (sy, sz: squashed), a rounded box w x h x d standing on y */
  Yard.prototype.ball = function (x, y, z, r, col, stuff, o) { o = o || {}; const n = o.n || 12, m = o.m || 7, sy = o.sy || 1, prof = []; for (let j = 0; j <= m; j++) { const a = -PI / 2 + PI * j / m; prof.push([Math.cos(a) * r, Math.sin(a) * r * sy, 0.72 + 0.28 * (j / m)]); } return this.wheel(prof, n, col, stuff, o.ru || 3, o.rv || 2, Object.assign({ x, y, z, squash: o.sz || 1 }, o)); };
  Yard.prototype.box = function (x, y, z, w, h, d, col, stuff, o) {
    o = o || {}; const e = Math.min(o.round === undefined ? 0.06 : o.round, w / 2, h / 2, d / 2), P = [[0.96, 0], [1, e], [1, h - e], [0.96, h]]; const side = (u, X, Z) => { const q = u * 4 % 4, k = Math.floor(q), f = q - k, c = [[-1, 1], [1, 1], [1, -1], [-1, -1]], a = c[k], b = c[(k + 1) % 4]; return [lerp(a[0], b[0], f) * X, lerp(a[1], b[1], f) * Z]; };
    for (let k = 0; k < 4; k++) this.sheet(1, 3, (u, v, i, j) => { const q = side((k + u * 0.99999) / 4, w / 2 * P[j][0], d / 2 * P[j][0]); return [x + q[0], y + P[j][1], z + q[1], col[0], col[1], col[2], stuff, o.flip ? u * (k % 2 ? d : w) : v * h, o.flip ? v * h : u * (k % 2 ? d : w), j ? 1 : 0.7]; });
    this.sheet(1, 1, (u, v) => [x + (u - 0.5) * w * 0.96, y + h, z - (v - 0.5) * d * 0.96, col[0], col[1], col[2], stuff, w > d ? v * d : u * w, w > d ? u * w : v * d, 1]); if (o.under) this.sheet(1, 1, (u, v) => [x + (u - 0.5) * w * 0.96, y, z + (v - 0.5) * d * 0.96, col[0], col[1], col[2], stuff, u * w, v * d, 0.6]); return this;
  };
  V.line = (P, Q, n, sag) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([lerp(P[0], Q[0], t), lerp(P[1], Q[1], t) - (sag || 0) * 4 * t * (1 - t), lerp(P[2], Q[2], t)]); } return o; };
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  V.smooth = (P, n) => { const m = P.length - 1, o = []; for (let i = 0; i <= n; i++) { const x = i / n * m, k = Math.min(m - 1, Math.floor(x)), f = x - k, g = e => P[clamp(e, 0, m)]; o.push([0, 1, 2].map(e => cr(g(k - 1)[e], g(k)[e], g(k + 1)[e], g(k + 2)[e], f))); } return o; };
  /* chance that is always the same: the pieces look alike on every iPad */
  V.dice = seed => { let a = seed | 0; return (p, q) => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return p === undefined ? r : p + (q - p) * r; }; };
  V.Yard = Yard;

  /* ---------- the picture programs ---------- */
  const VS = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aV; layout(location=2) in vec4 aN; layout(location=3) in vec4 aC; layout(location=4) in vec2 aT; layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; layout(location=8) in vec4 iD; out vec3 vRp, vN, vO; out vec4 vC, vT;
  void turn(inout vec2 p, float a) { float c = cos(a), s = sin(a); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
  void main() {
    float m = floor(aC.a * 255.0 / 16.0 + 0.5), how = aV.w < 0.0 ? aV.w + 128.0 : aV.w, dye = step(15.5, how); how -= 16.0 * dye; vec3 p = aP.xyz / 256.0, pin = aV.xyz / 8.0, n = aN.xyz; vO = p; vec3 q = p - pin; float t = uTime, e = iB.z, a = iB.w;
    if (how > 0.5) {
      if (how < 1.5) { turn(q.xy, a); turn(n.xy, a); } else if (how < 2.5) { turn(q.yz, a); turn(n.yz, a); } else if (how < 3.5) { turn(q.zx, a); turn(n.zx, a); }
      else if (how < 4.5) { float l = min(length(q), 3.0), w = t * 4.2 + e - l * 2.6; q += vec3(0.06, 0.03, 0.12) * l * sin(w) + n * 0.05 * l * sin(w * 1.31 + 1.0); n = normalize(n + vec3(0.25 * cos(w), 0.0, 0.0)); }
      else if (how < 5.5) { float s = 0.10 * sin(t * 1.1 + e + pin.x * 1.7); turn(q.xy, s); }
      else if (how < 6.5) { float s = -t * 0.17 - e; q += pin; turn(q.zx, s); turn(n.zx, s); q -= pin; q.y += 0.05 * sin(t * 1.7 + pin.x * 3.0); }
      else if (how < 7.5) { float w = t * 1.3 + iA.x * 0.35 + iA.z * 0.21; q.xz += vec2(0.030, 0.022) * max(p.y, 0.0) * vec2(sin(w), cos(w * 0.8)) + 0.03 * sin(t * 2.7 + p.x * 3.0 + p.z * 2.0); }
      else if (how < 8.5) { float d = length(q.xz) / max(pin.y, 0.1); q = p - pin; q.y += a * max(1.0 - d * d, 0.0); }
      else if (how < 9.5) q *= 1.0 + 0.07 * sin(t * 2.4 + e + pin.x); else { float s = 0.14 * sin(t * 1.5 + e); turn(q.yz, s); turn(n.yz, s); }
    }
    p = q + vec3(pin.x * iD.x, pin.yz); p.y += iD.y * pin.x + iD.z * p.x + iD.w * p.z; n = normalize(n * vec3(1.0, iB.x / max(iB.y, 0.01), 1.0) - vec3(iD.z, 0.0, iD.w) * n.y); p *= vec3(iB.x, iB.y, iB.x); float c = cos(iA.w), s = sin(iA.w); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);
    vRp = iA.xyz - uCam + p; vN = n; vC = vec4(mix(aC.rgb, aC.rgb * iC.rgb, dye), m); vT = vec4(aT / 256.0, max(aN.w, 0.0), iC.w); gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO; in vec4 vC, vT; out vec4 outColor; uniform float uDusk, uGhost; uniform highp sampler2DArray uA, uN; const mat2 TW = mat2(0.8, 0.6, -0.6, 0.8);
  vec4 ground(float l, float s, float far, vec2 p) { return mix(texture(uA, vec3(p / s, l)), texture(uA, vec3(TW * p / (s * 4.3), l)), far); }
  vec4 groundN(float l, float s, float far, vec2 p) { return mix(texture(uN, vec3(p / s, l)), texture(uN, vec3(TW * p / (s * 4.3), l)), far); }
  void main() {
    float m = floor(vC.a + 0.5), ao = vT.z, rough = 0.9, f0 = 0.03, d = length(vRp); vec3 n = normalize(vN), v = -vRp / max(d, 0.001), a = vC.rgb * vC.rgb, glow = vec3(0.0), W = vRp + uCam; vec2 q = vT.xy; if ((abs(m - 3.0) < 0.5 || abs(m - 9.0) < 0.5) && dot(n, v) < 0.0) n = -n;
    if (m < 0.5) { float s = nzV(vec2(q.x * 7.0, q.y * 1.3) + vO.xz * 0.4), w = nzF(vO.xz * 0.8 + vO.y); a *= 0.62 + 0.62 * s + 0.25 * (w - 0.45); }   // wood
    else if (m < 1.5) {   // branches woven in and out of upright ones
      float row = floor(q.y), y = fract(q.y) - 0.5, fw = fwidth(q.y), near = 1.0 - smoothstep(0.22, 0.75, fw), over = sin(3.14159 * (q.x + row)), h = hash21(vec2(row, 3.1)), k = 0.5 + 0.5 * over, gap = smoothstep(0.26, 0.50, abs(y)); vec3 up = vec3(0.0, 1.0, 0.0), sd = normalize(cross(up, n) + 0.0001);
      n = normalize(n + near * (up * y * 1.15 + sd * cos(3.14159 * (q.x + row)) * 0.42)); a *= mix(1.0, (0.66 + 0.46 * k) * (1.0 - 0.62 * gap) * (0.75 + 0.5 * h), near); a *= 0.72 + 0.56 * nzV(vec2(q.x * 2.2 + h * 9.0, q.y * 7.0)); a = mix(a, a * vec3(1.35, 1.12, 0.75), step(0.72, h)); ao *= mix(1.0, 1.0 - 0.55 * gap, near); }
    else if (m < 2.5) { float s = nzV(vec2(q.x * 9.0, q.y * 0.9) + vO.y * 0.2), w = nzF(vO.xz * 0.5 + vO.y * 0.3); a *= 0.55 + 0.80 * s; a = mix(a, vec3(0.060, 0.105, 0.022), smoothstep(0.56, 0.76, w) * 0.45 * smoothstep(-0.2, 0.6, n.y)); n = normalize(n + (s - 0.5) * 0.55 * vec3(n.z, 0.0, -n.x)); glow = a * uSunCol * 0.05; }   // straw, with moss on it
    else if (m < 3.5) { a *= 0.85 + 0.3 * nzV(vO.xy * 9.0); glow = a * uSunCol * 0.35 * max(dot(-n, uSun), 0.0); }   // cloth, with light shining through
    else if (m < 4.5) { bool door = q.y > 4.0; vec2 p = door ? q - vec2(0.0, 9.0) : q; float r = length(p), bars = door ? 0.0 : max(smoothstep(0.13, 0.07, abs(p.x)), smoothstep(0.13, 0.07, abs(p.y))), low = door ? smoothstep(0.9, -0.7, p.y) : smoothstep(1.1, -0.2, r); a = vec3(0.10, 0.06, 0.03); rough = 0.3; glow = vC.rgb * vC.rgb * mix(0.35, 1.0, low) * mix(0.55, 1.55 / uExpo, uDusk) * (0.94 + 0.06 * sin(uTime * 7.0 + W.x * 3.0)) * (1.0 - 0.93 * bars) * (1.0 - 0.45 * smoothstep(0.75, 1.0, r)); }   // a warm window (q: -1..1) or a door (q.y + 9)
    else if (m < 5.5) { float rib = q.x > 8.0 ? 1.0 : 0.82 + 0.18 * abs(sin(q.x * 3.14159)), e = max(dot(n, v), 0.0); glow = vC.rgb * vC.rgb * (0.45 + 0.75 * e) * rib * mix(0.75, 2.0 / uExpo, uDusk) * (0.93 + 0.07 * sin(uTime * 5.3 + W.x * 5.0 + W.z * 3.0)); glow += vec3(1.0, 0.75, 0.40) * e * e * e * 0.36 / uExpo * uDusk; a *= 0.6; rough = 0.6; }   // a paper lantern
    else if (m < 6.5) { float w = nzF(W.xz * 0.9 + vO.y * 0.7), s = nzV(vO.xy * 3.0 + W.z * 2.0); a *= 0.55 + 0.9 * w * (0.6 + 0.8 * s); n = normalize(n + (vec3(nzV(vO.yz * 2.6), nzV(vO.zx * 2.6 + 3.0), nzV(vO.xy * 2.6 + 7.0)) - 0.5) * 0.7); a = mix(a, vec3(0.085, 0.110, 0.040), smoothstep(0.50, 0.80, w + n.y * 0.16) * 0.55); rough = 0.85; }   // stone
    else if (m < 7.5) { rough = 0.38; f0 = 0.045; a *= 0.92 + 0.16 * nzF(vO.xz * 1.3 + vO.y); }   // paint
    else if (m < 8.5) { rough = 0.25; f0 = 0.06; a *= 0.8 + 0.3 * nzV(q * 3.0); }   // wet or polished
    else if (m < 9.5) { float w = nzF(vO.xz * 0.9 + vO.y * 0.6), s = nzV(vO.xz * 5.0 + vO.y * 4.0 + n.xy); n = normalize(n + (vec3(nzV(vO.yz * 4.0), nzV(vO.zx * 4.0 + 3.0), nzV(vO.xy * 4.0 + 7.0)) - 0.5) * 1.1); a *= (0.50 + 0.75 * w) * (0.62 + 0.70 * s); ao *= 0.75 + 0.35 * s; float b = max(dot(-n, uSun), 0.0); glow = a * uSunCol * (0.10 + 0.22 * b) * ao; }   // leaves
    else if (m < 10.5) { float far = 0.30 + 0.55 * smoothstep(12.0, 90.0, d); vec4 t = ground(0.0, 3.4, far, W.xz), g = groundN(0.0, 3.4, far, W.xz); vec3 b = pow(t.rgb, vec3(2.2)) * (0.80 + 0.46 * nzF(W.xz * 0.012 + 3.0)); b = mix(b, b * vec3(1.22, 1.06, 0.72), smoothstep(0.42, 0.72, nzF(W.xz * 0.021 + 9.0)) * 0.5); a = 0.92 * b * a / vec3(0.115, 0.205, 0.035); n = normalize(n + vec3(g.x * 2.0 - 1.0, 0.0, g.y * 2.0 - 1.0) * 0.75 * (1.0 - 0.6 * smoothstep(30.0, 140.0, d))); ao *= g.z; rough = 0.93; }   // grass: just what the meadow is made of
    else if (m < 11.5) { vec2 g = W.xz * 0.9 + uTime * vec2(0.10, 0.07); float x = nzV(g) - nzV(g + vec2(0.35, 0.0)), z = nzV(g * 1.1 + 5.0) - nzV(g * 1.1 + vec2(5.0, 5.35)); n = normalize(vec3(x * 0.30, 1.0, z * 0.30)); rough = 0.10; f0 = 0.05; a *= 0.75 + 0.5 * vT.z; ao = 1.0; vec3 h = reflect(-v, n); h.y = abs(h.y); glow = skyCol(h) * (0.05 + 0.75 * five(1.0 - max(dot(n, v), 0.0))); }   // water
    else if (m < 12.5) { vec4 t = ground(1.0, 3.8, 0.35, W.xz), g = groundN(1.0, 3.8, 0.35, W.xz); a *= pow(t.rgb, vec3(2.2)) / vec3(0.62, 0.47, 0.27); n = normalize(n + vec3(g.x * 2.0 - 1.0, 0.0, g.y * 2.0 - 1.0) * 0.6); ao *= g.z; }   // sand, the same as on the beach
    else if (m < 13.5) { float e = five(1.0 - max(dot(n, v), 0.0)), w = nzF(vO.xy * 0.9 + vO.z); rough = 0.14; f0 = 0.08; glow = a * (0.35 + 0.9 * w) * mix(0.30, 1.35 / uExpo, uDusk) + vec3(0.7, 0.85, 1.0) * e * 0.25; a *= 0.75; }   // crystal and ice
    else if (m < 14.5) { rough = 0.42; f0 = 0.05; vec2 g = q * vec2(1.0, 1.0); float r = floor(g.y); vec2 k = vec2(fract(g.x + 0.5 * mod(r, 2.0)) - 0.5, fract(g.y) - 0.35); float s = smoothstep(0.62, 0.25, length(k * vec2(1.0, 0.8))), near = 1.0 - smoothstep(0.3, 0.9, fwidth(g.y)); a *= mix(1.0, 0.72 + 0.42 * s, near); }   // scales of a statue
    else { rough = 0.24; f0 = 0.0; float e = max(dot(n, v), 0.0); vec3 r = reflect(-v, n); a *= 0.55; glow = vC.rgb * vC.rgb * (skyCol(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))) * 0.75 + uSunCol * pow(max(dot(r, uSun), 0.0001), 40.0) * 0.9 * shadowAt(vRp, n)) * ao; }   // brass and gold
    vec3 c = lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)) + glow; float e = 1.0 - max(dot(n, v), 0.0); c += vT.w * (vec3(1.0, 0.80, 0.35) * (0.10 + 0.75 * e * e) / uExpo);
    vec3 o = finish(air(c, vRp)); outColor = uGhost > 0.0 ? vec4(mix(o, vec3(1.0, 0.97, 0.82), 0.16 + 0.50 * e * e), 1.0) * (uGhost * (0.62 + 0.30 * e)) : vec4(o, 1.0);
  }`;
  const SHADE = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';
  /* soft light round lanterns and windows, drawn as little discs that always face you */
  const HVS = `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform vec3 uRt, uUp; out vec2 vQ; out vec3 vK; out vec3 vRp; void main() { int k = int(gl_VertexID); vec2 q = vec2(k == 1 || k == 3 ? 1.0 : -1.0, k > 1 ? 1.0 : -1.0); vQ = q; vK = aB.rgb; vec3 p = aA.xyz - uCam; float d = length(p); p -= p / max(d, 0.1) * min(aB.a, d * 0.5); vRp = p; gl_Position = uVP * vec4(p + (uRt * q.x + uUp * q.y) * aA.w, 1.0); }`;
  const HFS = `in vec2 vQ; in vec3 vK, vRp; out vec4 outColor; void main() { float r = 1.0 - min(length(vQ), 1.0), k = r * r * (0.45 + 0.9 * r * r); vec3 c = vK * k * exp(-length(vRp) * 0.004); outColor = vec4(c, 0.0); }`;

  /* ---------- the store: all shapes in one, and a row of numbers for every piece ---------- */
  const PER = 16, ROOM = 1100, D = new Float32Array(PER * ROOM), HMAX = 620, HD = new Float32Array(8 * HMAX), WHITE = [1, 1, 1]; let P = null, S = null, HP = null, vao = null, hao = null, ibs = [], hbs = [], turn = 0, wide = false, hn = 0, made = false; const list = V.stat = { draws: 0, tris: 0, points: 0, pieces: 0 };
  const runs = [];   // [kind, first, how many in the picture, how many that only throw a shadow]
  function bake(todo) {
    let N = 0, I = 0; for (const [, Y] of todo) { N += Y.count; I += Y.i.length + Y.j.length; } wide = N > 65535; const buf = new ArrayBuffer(N * 24), I16 = new Int16Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf), ix = wide ? new Uint32Array(I) : new Uint16Array(I); let o = 0, f = 0;
    for (const [K, Y] of todo) {
      K.from = f; K.core = Y.i.length; K.whole = Y.i.length + Y.j.length; for (const l of [Y.i, Y.j]) for (let i = 0; i < l.length; i++) ix[f++] = l[i] + o;
      for (let i = 0; i < Y.count; i++) { const b = (o + i) * 24, s = b / 2, k = i * 7; for (let e = 0; e < 3; e++) { I16[s + e] = clamp(Math.round(Y.p[i * 3 + e] * 256), -32767, 32767); I8[b + 8 + e] = clamp(Math.round(Y.v[i * 4 + e] * 8), -127, 127); I8[b + 12 + e] = Math.round(Y.n[i * 3 + e] * 127); U8[b + 16 + e] = 255 * Math.sqrt(clamp(Y.u[k + e], 0, 1)); } I8[b + 11] = Y.v[i * 4 + 3]; I8[b + 15] = Math.round(clamp(Y.u[k + 4], 0, 1) * 127); U8[b + 19] = Y.u[k + 3] * 16; I16[s + 10] = clamp(Math.round(Y.u[k + 5] * 256), -32767, 32767); I16[s + 11] = clamp(Math.round(Y.u[k + 6] * 256), -32767, 32767); } o += Y.count;
    }
    list.points = N; list.bytes = buf.byteLength + ix.byteLength; vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); const at = (l, n, t, nrm, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nrm, 24, off); }; at(0, 4, gl.SHORT, false, 0); at(1, 4, gl.BYTE, false, 8); at(2, 4, gl.BYTE, true, 12); at(3, 4, gl.UNSIGNED_BYTE, true, 16); at(4, 2, gl.SHORT, false, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); ibs = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); return b; }); for (let l = 5; l < 9; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, PER * 4, (l - 5) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    hbs = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, HD.byteLength, gl.DYNAMIC_DRAW); return b; }); hao = hbs.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let l = 0; l < 2; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return v; }); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  /* made in small steps, so that nothing stops for long */
  const todo = [], STEPS = []; let step_ = -1; V.ready_ = () => made; V.sheets = [];
  function plan() { const all = Object.values(V.kinds); for (let i = 0; i < all.length; i += 3) STEPS.push(() => { for (const K of all.slice(i, i + 3)) { const Y = new Yard(); K.make(Y); K.points = Y.count; todo.push([K, Y]); } }); STEPS.push(() => { P = SPK.program(VS, FS); }, () => { S = SPK.program(VS, SHADE); HP = SPK.program(HVS, HFS); }, () => { bake(todo); todo.length = 0; }, () => { made = true; }, ...V.sheets); }
  /* does the next bit; true when everything is there */
  V.buildStep = function () { if (step_ < 0) { plan(); step_ = 0; } if (step_ < STEPS.length) STEPS[step_++](); return step_ >= STEPS.length; }; V.build = () => { while (!V.buildStep()) { /* on */ } }; V.progress = () => (step_ < 0 ? 0 : step_ / STEPS.length);

  /* ---------- once a picture: who is in it, and how each is just now ---------- */
  const planes = new Float32Array(24), PL = [1, 1, 1, 1, 1, 1], seen = (x, y, z, r) => { for (let p = 0, o = 0; p < 6; p++, o += 4) if (planes[o] * x + planes[o + 1] * y + planes[o + 2] * z + planes[o + 3] < -r * PL[p]) return false; return true; }; V.seen = (x, y, z, r) => seen(x - SPK.cam[0], y - SPK.cam[1], z - SPK.cam[2], r);
  /* it grows out of the ground like something springy: k 0..1 -> [how wide, how high] */
  const G = [1, 1]; function spring(p) { const t = SPK.time - p.born; G[0] = G[1] = 1; if (t < 0.9 && t >= 0) { const e = Math.exp(-t * 6.5), w = Math.cos(t * 17); G[1] = Math.max(1 - e * w, 0.02); G[0] = Math.max((1 - Math.exp(-t * 11)) * (1 + 0.28 * e * w), 0.02); } if (p.hop > 0) { const u = 1 - p.hop, w = Math.sin(u * PI * 3) * p.hop * 0.16; G[1] *= 1 + w; G[0] *= 1 - w * 0.6; } if (p.left !== undefined) { const u = clamp(p.left / 0.3, 0.01, 1); G[0] *= u * (1.5 - 0.5 * u); G[1] *= u; } return G; }
  function put(o, p, K, y, g0, g1, hue, hi) { const k = p.size; D[o] = p.x; D[o + 1] = y; D[o + 2] = p.z; D[o + 3] = p.yaw; D[o + 4] = k * g0; D[o + 5] = k * g1; D[o + 6] = p.seed || 0; D[o + 7] = K.amp ? K.amp(p, SPK.time) : p.amp || 0; D[o + 8] = Math.sqrt(hue[0]); D[o + 9] = Math.sqrt(hue[1]); D[o + 10] = Math.sqrt(hue[2]); D[o + 11] = hi || 0; D[o + 12] = p.long || 1; D[o + 13] = p.slope || 0; D[o + 14] = p.tx || 0; D[o + 15] = p.tz || 0; }
  V.hue = p => { const K = p.K || V.kinds[p.k]; return K.hue ? K.hue(p) : K.hues[(p.c || 0) % K.hues.length]; };
  const raft = { x: 0, z: 0, yaw: 0, size: 1, seed: 0 }, dummy = { size: 1 }; let ghostN = 0, ghostAt = 0, ghostK = []; const groups = {}; let busy = [];
  V.ready = function () {
    runs.length = 0; hn = 0; ghostN = 0; ghostK.length = 0; if (!made || SPK.place !== 'bay') return; const c = SPK.cam; if (!V.all.length && !V.ghost && !V.theirs && !V.leaving.length) return; if (Math.hypot(c[0] - V.C[0], c[2] - V.C[1]) > 420) return;
    frustumPlanes(SPK.vp, planes); for (let p = 0; p < 6; p++) PL[p] = Math.hypot(planes[p * 4], planes[p * 4 + 1], planes[p * 4 + 2]); const reach = SPK.reach || 0, S_ = SPK.fly.s; let o = 0; V.dusk += (clamp((SPK.sky.dark || 0) * 1.15 + (SPK.sky.name === 'sunset' || SPK.sky.name === 'dawn' ? 0.45 : SPK.sky.name === 'gold' ? 0.2 : SPK.sky.name === 'storm' ? 0.8 : 0), 0, 1) - V.dusk) * 0.1; const low = SPK.Q.grass < 0.3 ? 0.72 : 1;
    for (const k in groups) groups[k].length = 0; const into = p => { const x = p.x - c[0], z = p.z - c[2], h = p.K.top * p.size, y = p.y + h * 0.5 - c[1], r = Math.max(p.K.long ? p.r : p.r * 1.25, h * 0.7) + 0.6, far = Math.hypot(x, y, z), see = far < (p.r < 1.3 ? 170 : 300) * low && seen(x, y, z, r), cast = far < 200 && Math.hypot(p.x - S_.x, p.z - S_.z) < reach * 1.5 + r + 12 || (V.building && see); if (!see && !cast) return; p.see = see; p.casts = cast; p.far = far; (groups[p.k] || (groups[p.k] = [])).push(p); if (p.raft) (groups.raft || (groups.raft = [])).push(p); };
    for (let i = 0; i < V.all.length; i++) into(V.all[i]); for (let i = 0; i < V.leaving.length; i++) into(V.leaving[i]); for (let i = 0; i < V.strings.length; i++) into(V.strings[i]);
    for (const k in groups) { const l = groups[k]; if (!l.length) continue; const K = V.kinds[k], first = o / PER; let a = 0, b = 0; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < l.length && o < D.length - PER * 8; i++) { const p = l[i]; if (p.see !== (pass === 0)) continue; if (p === V.picked && V.lifted) continue; const g = spring(p); if (k === 'raft' && p.k !== 'raft') { raft.x = p.x; raft.z = p.z; raft.yaw = p.yaw; raft.size = Math.max(p.r, 1) / V.kinds.raft.r; put(o, raft, K, p.y - 0.02, g[0], 1, WHITE, 0); } else put(o, p, K, p.y, g[0], g[1], V.hue(p), p === V.picked ? 0.55 + 0.45 * Math.sin(SPK.time * 5) : 0); o += PER; if (pass) b++; else a++; } runs.push([K, first, a, b]); }
    /* what is being carried: see-through */
    ghostAt = o / PER; for (const p of [V.ghost, V.theirs]) if (p && V.kinds[p.k]) { if (!p.K || p.K.id !== p.k || p.dirty !== false) { V.settle(p); p.dirty = false; } const u = 1 + 0.03 * Math.sin(SPK.time * 6); put(o, p, p.K, p.y + (p.lift || 0), u, u, V.hue(p), 0.35); ghostK.push(p.K); o += PER; if (p.raft && V.kinds.raft) { raft.x = p.x; raft.z = p.z; raft.yaw = p.yaw; raft.size = Math.max(p.r, 1) / V.kinds.raft.r; put(o, raft, V.kinds.raft, p.y, 1, 1, WHITE, 0.2); ghostK.push(V.kinds.raft); o += PER; } }
    ghostN = ghostK.length; turn = (turn + 1) % 3; if (o) { gl.bindBuffer(gl.ARRAY_BUFFER, ibs[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, o); } list.pieces = o / PER;
    if (V.dusk > 0.02) { const add = (p, l) => { if (hn >= HMAX) return; const s = p.size, x = l[0] * (p.long || 1), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), e = hn++ * 8, h = l[6] ? V.hue(p) : null, k = V.dusk * (l[7] || 0.42) * (0.94 + 0.06 * Math.sin(SPK.time * 5 + x + p.x)); HD[e] = p.x + (x * cy + l[2] * sy) * s; HD[e + 1] = p.y + (l[1] + (p.slope || 0) * l[0]) * s; HD[e + 2] = p.z + (-x * sy + l[2] * cy) * s; HD[e + 3] = l[3] * s; HD[e + 4] = (h ? h[0] : l[4][0]) * k; HD[e + 5] = (h ? h[1] : l[4][1]) * k; HD[e + 6] = (h ? h[2] : l[4][2]) * k; HD[e + 7] = l[5] === undefined ? 0.5 : l[5]; };
      for (const k in groups) { const K = V.kinds[k]; if (!K.glow) continue; for (const p of groups[k]) if (p.see && p.far < 220 && !(p === V.picked && V.lifted)) for (const l of K.glow) add(p, l); } if (hn) { gl.bindBuffer(gl.ARRAY_BUFFER, hbs[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, HD, 0, hn * 8); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  };
  V.asleep = () => { runs.length = 0; ghostN = hn = 0; };
  const mats = Q => { const m = SPK.land.mats(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.alb); gl.uniform1i(Q.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.nrm); gl.uniform1i(Q.u('uN'), 2); SPK.bindNoise(Q, 4); gl.activeTexture(gl.TEXTURE0); };
  const rows = first => { gl.bindBuffer(gl.ARRAY_BUFFER, ibs[turn]); for (let l = 5; l < 9; l++) gl.vertexAttribPointer(l, 4, gl.FLOAT, false, PER * 4, first * PER * 4 + (l - 5) * 16); };
  V.draw = function (wet) {
    if (!runs.length || wet) return; const sh = SPK.pass === 'shadow', Q = sh ? S : P, w = wide ? 4 : 2, type = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; SPK.use(Q); if (!sh) { list.draws = list.tris = 0; gl.uniform1f(Q.u('uDusk'), V.dusk); gl.uniform1f(Q.u('uGhost'), 0); mats(Q); } gl.bindVertexArray(vao);
    for (let i = 0; i < runs.length; i++) { const r = runs[i], K = r[0], n = sh ? r[2] + r[3] : r[2]; if (!n || (sh && K.noShade)) continue; rows(r[1]); const c = sh || SPK.Q.grass < 0.3 ? K.core : K.whole; if (!c) continue; gl.drawElementsInstanced(gl.TRIANGLES, c, type, K.from * w, n); if (!sh) { list.draws++; list.tris += c / 3 * n; } }
    gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(null);
  };
  /* see-through things, after the land: what is being carried, and the soft light at dusk */
  V.clearDraw = function (wet) {
    if (!made || wet || (!ghostN && !hn)) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (ghostN) { const w = wide ? 4 : 2, type = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, all = () => { for (let i = 0; i < ghostN; i++) { rows(ghostAt + i); gl.drawElementsInstanced(gl.TRIANGLES, ghostK[i].whole, type, ghostK[i].from * w, 1); } }; SPK.use(P); mats(P); gl.uniform1f(P.u('uDusk'), V.dusk); gl.uniform1f(P.u('uGhost'), 0.88); gl.bindVertexArray(vao); gl.colorMask(false, false, false, false); all(); gl.colorMask(true, true, true, true); all(); gl.bindBuffer(gl.ARRAY_BUFFER, null); list.draws += 2 * ghostN; }
    if (hn) { gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); const m = SPK.vp, a = Math.hypot(m[0], m[4], m[8]) || 1, b = Math.hypot(m[1], m[5], m[9]) || 1; SPK.use(HP); gl.uniform3f(HP.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(HP.u('uUp'), m[1] / b, m[5] / b, m[9] / b); gl.bindVertexArray(hao[turn]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, hn); gl.depthMask(true); gl.enable(gl.CULL_FACE); list.draws++; }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  };

  /* ---------- a little picture of every piece for the tray: the piece itself, drawn once and kept ---------- */
  const icons = {}, SIDE = 288; let fb = null; V.icon = k => icons[k] || null;
  function iconsOf(l) {
    if (typeof document === 'undefined') return; if (!fb) { fb = { f: gl.createFramebuffer(), t: gl.createTexture(), d: gl.createRenderbuffer(), px: new Uint8Array(SIDE * SIDE * 4) }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SIDE, SIDE); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindRenderbuffer(gl.RENDERBUFFER, fb.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SIDE, SIDE); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fb.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fb.d); }
    const cam = SPK.cam, vp = SPK.vp.slice(), E = SPK.E, yaw = SPK.yaw, pitch = SPK.pitch, time = SPK.time, snow = SPK.snow, was = SPK.pass, noon = SPK.env(0.105); noon.sun = v3.norm([-0.55, 0.72, 0.62]); noon.expo = 0.78; SPK.E = noon; SPK.snow = 0; SPK.time = 3;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f); gl.viewport(0, 0, SIDE, SIDE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.enable(gl.SCISSOR_TEST);
    for (const K of l) {
      const Q = { k: K.id, K, x: 0, z: 0, yaw: K.pose === undefined ? 0.5 : K.pose, size: 1, c: 0, seed: 1, long: 1, born: -99, hop: 0, amp: 0 }; let lo = [1e9, 1e9], hi = [-1e9, -1e9]; const Y = new Yard(); K.make(Y); const cy = Math.cos(Q.yaw), sy = Math.sin(Q.yaw), el = 0.42, ce = Math.cos(el), se = Math.sin(el); for (let i = 0; i < Y.count; i++) { const x = Y.p[i * 3], y = Math.max(Y.p[i * 3 + 1], -0.1), z = Y.p[i * 3 + 2], X = x * cy + z * sy, Z = -x * sy + z * cy, u = X, v = y * ce - Z * se; lo[0] = Math.min(lo[0], u); hi[0] = Math.max(hi[0], u); lo[1] = Math.min(lo[1], v); hi[1] = Math.max(hi[1], v); }
      const mu = (lo[0] + hi[0]) / 2, mv = (lo[1] + hi[1]) / 2, half = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 1.06, fov = 22, dist = half / Math.tan(fov * PI / 360) + 1.5, at = [mu, 1000 + mv * ce, -mv * se]; SPK.look([at[0], at[1] + se * dist, at[2] + ce * dist], at, fov, 1, 0); put(0, Q, K, 1000, 1, 1, V.hue(Q), 0); gl.bindBuffer(gl.ARRAY_BUFFER, ibs[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, PER); turn = 0;
      gl.scissor(0, 0, SIDE, SIDE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); SPK.use(P); gl.uniform1f(P.u('uShOn'), 0); gl.uniform4f(P.u('uAir'), 0, 0, 999, 0); gl.uniform1f(P.u('uDusk'), 0.35); gl.uniform1f(P.u('uGhost'), 0); mats(P); gl.bindVertexArray(vao); rows(0); gl.drawElementsInstanced(gl.TRIANGLES, K.whole, wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, K.from * (wide ? 4 : 2), 1); gl.bindVertexArray(null); gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, fb.px);
      const c = document.createElement('canvas'), g = c.getContext('2d'), I = g.createImageData(SIDE, SIDE), d = I.data; c.width = c.height = SIDE; for (let y = 0; y < SIDE; y++) d.set(fb.px.subarray((SIDE - 1 - y) * SIDE * 4, (SIDE - y) * SIDE * 4), y * SIDE * 4); g.putImageData(I, 0, 0); const s = document.createElement('canvas'), h = s.getContext('2d'); s.width = s.height = SIDE / 2; h.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in h) h.imageSmoothingQuality = 'high'; h.drawImage(c, 0, 0, SIDE / 2, SIDE / 2); c.width = c.height = 1; icons[K.id] = s;
    }
    gl.disable(gl.SCISSOR_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); SPK.cam = cam; SPK.vp.set(vp); SPK.E = E; SPK.yaw = yaw; SPK.pitch = pitch; SPK.time = time; SPK.snow = snow; SPK.pass = was;
  }
  V.iconSteps = () => { const l = V.order.map(k => V.kinds[k]), o = []; for (let i = 0; i < l.length; i += 3) o.push(() => iconsOf(l.slice(i, i + 3))); o.push(() => { if (fb) { gl.deleteFramebuffer(fb.f); gl.deleteTexture(fb.t); gl.deleteRenderbuffer(fb.d); fb = null; } }); return o; };
})();
/* ===== the village: the pieces that belong to everything: rafts, hills, posts and their strings ===== */
(function () {
  'use strict';
  const V = window.SPK.village, { M, A, TAU, sst, lerp } = V, PI = Math.PI;
  /* colours that fit together. All linear light */
  const C = V.INK = { TWIG: [0.30, 0.185, 0.095], BARK: [0.17, 0.105, 0.060], PLANK: [0.42, 0.27, 0.14], HAY: [0.40, 0.255, 0.075], ROCK: [0.24, 0.22, 0.20], LEAF: [0.10, 0.22, 0.04], TURF: [0.115, 0.205, 0.035], SAND: [0.62, 0.47, 0.27], WATER: [0.035, 0.20, 0.23], CREAM: [0.80, 0.70, 0.50], IRON: [0.10, 0.10, 0.11], GOLD: [0.95, 0.62, 0.16], WARM: [1.0, 0.46, 0.11] };
  /* the colours a child can choose from by tapping (most painted things take these) */
  V.PAINTS = [[0.80, 0.09, 0.05], [0.95, 0.52, 0.05], [0.96, 0.78, 0.12], [0.14, 0.52, 0.10], [0.03, 0.42, 0.46], [0.06, 0.20, 0.70], [0.42, 0.12, 0.62], [0.90, 0.26, 0.48], [0.86, 0.84, 0.78]];
  V.GLOWS = [[1.0, 0.42, 0.08], [1.0, 0.16, 0.05], [0.98, 0.17, 0.38], [0.50, 0.25, 1.0], [0.10, 0.45, 1.0], [0.08, 0.80, 0.50], [1.0, 0.72, 0.20]];

  /* a raft of planks on short legs: comes by itself under everything that is put into the water */
  V.kind('raft', { code: 1, auto: true, name: 'Raft', r: 3, top: 0.3, make(Y) { const n = 11, R = 3.5; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2 * R / n, l = Math.sqrt(Math.max(R * R - x * x, 0.6)) * 2; Y.box(x, -0.26 - (i % 3) * 0.02, 0, 2 * R / n - 0.06, 0.24, l + (i % 2) * 0.3, C.PLANK, M.WOOD, { round: 0.03 }); } for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, x = Math.cos(a) * R * 0.82, z = Math.sin(a) * R * 0.82; Y.rod([[x, -4.2, z], [x, 0.05 + 0.25 * (k % 2), z]], 6, 0.19, C.BARK, M.WOOD); } } });

  /* a hill, exactly as high as V.ground says */
  V.kind('hill', { code: 2, chest: 'land', name: 'Hill', r: V.HILL[0], top: V.HILL[1], under: true, tilt: 1, noShade: true, make(Y) { Y.wheel([1.22, 1.08, 0.97, 0.86, 0.76, 0.64, 0.50, 0.34, 0.17, 0].map(q => [q * V.HILL[0], (q < 1 ? V.HILL[1] * (1 - q * q) * (1 - q * q) : 0) - 0.02 - 2.6 * (q - 0.97) * sst(0.97, 1.2, q) - 0.10 * sst(0.8, 1.0, q), 1]), 36, C.TURF, M.TURF, 1, 1); } });

  /* a string of lanterns between two posts. It is as long as it has to be: every lantern hangs on its own pin */
  V.kind('string', { code: 3, auto: true, name: 'Lights', long: 9, r: 4.5, top: 1, glow: [-3.6, -1.8, 0, 1.8, 3.6].map((x, i) => [x, -0.95 * (1 - (x / 4.5) * (x / 4.5)) - 0.55, 0, 1.7, V.GLOWS[(i * 3) % 7], 0.4]), make(Y) {
    const L = 9, y = x => -0.95 * (1 - (x / (L / 2)) * (x / (L / 2))); for (let i = 0; i < 12; i++) { const a = -L / 2 + L * i / 12, b = a + L / 12; Y.move(0, [0, 0, 0]); Y.rope(a, b, y); }
    [-3.6, -1.8, 0, 1.8, 3.6].forEach((x, i) => { const c = V.GLOWS[(i * 3) % 7]; Y.move(A.SWAY, [x, y(x), 0]); Y.wheel([[0.09, -0.80, 0.8], [0.23, -0.72, 1], [0.32, -0.52, 1], [0.31, -0.34, 1], [0.20, -0.16, 1], [0.09, -0.09, 0.8]], 10, c, M.LAMP, 6, 1, { x, y: y(x) }); Y.wheel([[0.13, -0.13, 0.7], [0.12, -0.04, 0.9], [0.0, 0.02, 1]], 8, C.BARK, M.WOOD, 1, 1, { x, y: y(x) }); });
  } });
  /* a piece of rope from x = a to x = b that can be stretched: each end has a pin of its own */
  V.Yard.prototype.rope = function (a, b, y, r, col) { r = r || 0.035; col = col || [0.20, 0.15, 0.10]; this.sheet(4, 1, (u, v, i, j) => { const x = j ? b : a, q = -(i % 4) / 4 * TAU; this.pin = [x, 0, 0]; return [x, y(x) + Math.sin(q) * r, Math.cos(q) * r, col[0], col[1], col[2], M.WOOD, u, x, 1]; }, true); this.pin = [0, 0, 0]; return this; };

  /* a lantern on a crooked post. Two of them near each other: a string of lights between them */
  V.kind('post', { code: 4, chest: 'light', name: 'Lantern', r: 0.7, top: 5.4, hues: V.GLOWS, joins: 'string', hook: 4.9, glow: [[0.95, 3.9, 0, 2.6, C.WARM, 0.6, 1]], light: [0.95, 3.9, 0, 15, C.WARM, 0.8], make(Y) {
    Y.rod(V.smooth([[0, -1.2, 0], [0.10, 1.5, 0.05], [-0.10, 3.4, 0], [0.05, 5.0, 0]], 8), 7, t => 0.20 - 0.08 * t, C.BARK, M.WOOD); Y.rod(V.smooth([[-0.02, 4.4, 0], [0.45, 5.0, 0], [0.92, 4.95, 0], [1.02, 4.65, 0]], 7), 6, t => 0.10 - 0.05 * t, C.BARK, M.WOOD); for (let k = 0; k < 5; k++) { const a = k * 1.26, r = 0.34; Y.ball(Math.sin(a) * r, 0, Math.cos(a) * r, 0.2, C.ROCK, M.STONE, { n: 7, m: 4 }); }
    Y.dye = 1; Y.move(A.SWAY, [0.98, 4.62, 0]); Y.wheel([[0.12, 3.28, 0.8], [0.40, 3.42, 1], [0.54, 3.78, 1], [0.50, 4.12, 1], [0.32, 4.40, 1], [0.12, 4.48, 0.8]], 14, [1, 1, 1], M.LAMP, 8, 1, { x: 0.98 }); Y.dye = 0; Y.wheel([[0.18, 4.42, 0.7], [0.16, 4.56, 0.9], [0, 4.62, 1]], 8, C.BARK, M.WOOD, 1, 1, { x: 0.98 }); Y.move();
  } });
})();
/* ===== the village: the homes and the lights. Each home has an outline of its own from above: a ring, a braid, a crooked straw hat, a spotted cap, a striped star, a tree, a stair that winds, a dome with a woollen hat ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, { M, A, TAU, sst, lerp, clamp } = V, C = V.INK, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const DOOR = [1.0, 0.46, 0.11], WIN = [1.0, 0.52, 0.14], WHITE = [1, 1, 1], WOOL = [0.86, 0.80, 0.66], BLACK = [0.02, 0.018, 0.02], BRICK = [0.42, 0.16, 0.09], ICE = [0.50, 0.74, 0.90], P = V.PAINTS, back = (i, l) => l.concat(l).slice(i, i + l.length);

  /* ---------- small things that several homes have ---------- */
  /* a round window or an arched door: a pane of warm light and a frame of wood round it. wall(y): how far out the wall is at this height (o.flat: a flat wall that far in front). a: on which side */
  function hole(Y, a, hy, w, h, arch, wall, o) {
    o = o || {}; const s = sin(a), d = cos(a), x0 = o.x || 0, z0 = o.z || 0, n = arch ? 14 : 12, c = arch ? DOOR : WIN, put = (q, e, out) => { const X = cos(q) * w * e, y = hy + (arch ? Math.max(sin(q) * h, -h * 0.92) : sin(q) * h) * e, W = wall(y), R = (o.flat ? W : Math.sqrt(Math.max(W * W - X * X, 0.05))) + out; return [x0 + X * d + R * s, y, z0 - X * s + R * d]; };
    Y.sheet(n, 2, (u, v) => { const q = u * TAU, e = 1 - v, p = put(q, e, 0.05); return [p[0], p[1], p[2], c[0], c[1], c[2], M.PANE, cos(q) * e, sin(q) * e + (arch ? 9 : 0), 1]; }, true); const F = []; for (let i = 0; i <= n; i++) F.push(put(i / n * TAU, 1.05, 0.08)); Y.rod(F, 5, o.frame || (arch ? 0.15 : 0.10), o.col || C.BARK, M.WOOD, { up: [s, 0, d] });
  }
  /* a crooked chimney of bricks with a little hat on it. Gives back where its smoke comes out */
  function chimney(Y, x, y, z, h, r, tilt) { Y.rod(V.smooth([[x, y, z], [x + tilt * 0.2, y + h * 0.5, z], [x + tilt, y + h, z]], 4), 8, t => r * (1.08 - 0.14 * t), BRICK, M.STONE); Y.wheel([[r * 0.9, -0.05, 0.6], [r * 1.35, 0.02, 0.8], [r * 1.35, 0.20, 1], [r * 0.85, 0.22, 0.5], [0, 0.10, 0.1]], 8, C.ROCK, M.STONE, 2, 1, { x: x + tilt, y: y + h, z }); }
  /* a snail that is out for a walk. a: which way it goes */
  function snail(Y, x, y, z, a, k, col) {
    const o = Y.o, c = Y.c, s = Y.s, q = Y.k; Y.at(o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c, a, k); Y.rod([[0, 0.10, -0.62], [0, 0.12, -0.1], [0, 0.13, 0.40], [0, 0.36, 0.62], [0, 0.44, 0.74]], 6, t => 0.05 + 0.13 * sin(PI * Math.min(t * 0.8 + 0.12, 1)), [0.62, 0.45, 0.26], M.SHINY);
    Y.ball(0, 0.46, -0.10, 0.40, col, M.PAINT, { n: 10, m: 6, rv: 1 }); Y.fine = true; for (const e of [-1, 1]) { Y.rod([[0.05 * e, 0.42, 0.66], [0.15 * e, 0.74, 0.78]], 4, 0.03, [0.62, 0.45, 0.26], M.SHINY); Y.ball(0.15 * e, 0.77, 0.79, 0.07, BLACK, M.SHINY, { n: 5, m: 4 }); Y.rod(V.line([0.40 * e, 0.46, -0.10], [0.40 * e, 0.46, -0.10], 9).map((p, i) => { const t = i * 0.95, r = 0.27 * (1 - i / 11); return [p[0] * (1.02 - 0.1 * i / 9) + 0.03 * e * (i / 9), p[1] + sin(t) * r, p[2] + cos(t) * r]; }), 4, 0.032, WOOL, M.PAINT); } Y.fine = false; Y.at(o[0], o[1], o[2], 0, q); Y.c = c; Y.s = s;
  }
  /* a little egg with a coloured pattern */
  const egg = (Y, x, y, z, k, col) => Y.wheel([[0, 0, 0.4], [0.27, 0.10, 0.6], [0.37, 0.34, 0.9], [0.31, 0.66, 1], [0.15, 0.90, 1], [0, 0.98, 1]].map(p => [p[0] * k, p[1] * k, p[2]]), 10, col, M.PAINT, 3, 2, { x, y, z });
  /* a cushion */
  const pillow = (Y, x, y, z, r, col, h) => Y.wheel([[0, 0, 0.5], [r * 0.7, 0, 0.55], [r, h * 0.5, 0.85], [r * 0.72, h * 0.95, 1], [r * 0.1, h * 0.86, 0.8], [0, h * 0.84, 0.7]], 12, col, M.PAINT, 1, 1, { x, y, z, bend: a => 1 + 0.10 * Math.pow(Math.abs(sin(a * 2 + PI / 2)), 3) });
  /* a small flag that waves. It hangs on the pole at x, y, z and flies to the side */
  const pennant = (Y, x, y, z, l, h, col) => { Y.move(A.WAVE, [x, y, z]); Y.sheet(5, 1, (u, v) => [x + u * l, y + (v - 0.5) * h * (1 - u * 0.92), z, col[0], col[1], col[2], M.CLOTH, u, v, 1]); Y.move(); };
  /* a strip of cloth laid over a row of places [out, up]: one piece for every stripe, so that the edges are sharp */
  const strip = (Y, L, a, w, col) => Y.sheet(2, L.length - 1, (u, v, i, j) => { const p = L[L.length - 1 - j], x = a + (u - 0.5) * w, s = sin(x / Math.max(p[0], 1.6)), c = cos(x / Math.max(p[0], 1.6)); return [p[0] < 1.6 ? x : s * p[0], p[1], p[0] < 1.6 ? p[0] * 1 : c * p[0], col[0], col[1], col[2], M.CLOTH, u, v, 0.75 + 0.25 * v]; });

  /* ================================================= homes ================================================= */
  /* a nest like a big basket: woven outside, straw inside, a blanket over the edge, and two eggs that somebody looks after */
  V.kind('nest', { code: 10, chest: 'home', name: 'Nest', r: 3.2, top: 1.9, hues: P, use: [{ do: 'sleep', at: [0, 1.16, 0], turn: 0.5 }], make(Y) {
    const r = 3.0, any = V.dice(5), wob = a => 1 + 0.035 * sin(a * 5 + 1) + 0.02 * sin(a * 11);
    Y.wheel([[r * 0.72, -1.2, 0.3], [r * 0.80, 0, 0.4], [r * 0.95, 0.45, 0.75], [r * 1.02, 0.95, 0.95], [r * 1.03, 1.40, 1], [r * 0.97, 1.66, 1], [r * 0.86, 1.62, 0.9], [r * 0.78, 1.36, 0.6]], 26, C.TWIG, M.WEAVE, 26, 8, { bend: wob }); Y.wheel([[r * 0.82, 1.46, 0.55], [r * 0.66, 1.18, 0.8], [r * 0.36, 1.12, 1], [0, 1.14, 1]], 18, [0.62, 0.42, 0.13], M.STRAW, 14, 3);
    for (let k = 0; k < 15; k++) { const a = k / 15 * TAU + any(-0.1, 0.1), t = any(0.3, 0.7) * (k % 2 ? 1 : -1), h = any(0.5, 1.6), s = i => { const q = a + t * i, w = r * (1 + 0.09 * i * i); return [sin(q) * w, h + 0.28 * i * i * (k % 3 ? 1 : 0.2), cos(q) * w]; }; Y.rod([s(-1), s(-0.3), s(0.4), s(1)], 4, u => 0.085 * (1 - 0.6 * u), k % 3 ? C.TWIG : C.BARK, M.WOOD); }
    const L = [[-1.0, 1.22], [0.2, 1.22], [1.2, 1.24], [2.05, 1.34], [2.45, 1.70], [2.85, 1.82], [3.22, 1.60], [3.32, 1.05], [3.28, 0.55]]; for (let k = 0; k < 5; k++) { Y.dye = k % 2 ? 0 : 1; strip(Y, L, (k - 2) * 0.46, 0.46, k % 2 ? WOOL : WHITE); } Y.dye = 1; pillow(Y, -1.35, 1.12, -1.25, 0.85, WHITE, 0.5); Y.dye = 0;
    egg(Y, 1.75, 1.12, -1.05, 1.05, [0.62, 0.80, 0.86]); egg(Y, 1.10, 1.12, -1.65, 0.9, [0.85, 0.60, 0.44]);
    Y.fine = true; for (let k = 0; k < 7; k++) { const a = k * 2.4; Y.ball(1.75 + sin(a) * 0.36, 1.12 + 0.28 + 0.07 * k, -1.05 + cos(a) * 0.36, 0.075, [0.10, 0.40, 0.55], M.PAINT, { n: 6, m: 3 }); }
    /* a twig of the basket has begun to grow again */
    Y.rod(V.smooth([[-2.6, 1.5, 1.1], [-3.0, 2.1, 1.3], [-2.9, 2.6, 1.3]], 4), 4, 0.06, C.LEAF, M.WOOD); for (const e of [-1, 1]) Y.sheet(2, 2, (u, v) => { const w = (u - 0.5) * 0.5 * sin(PI * (v * 0.94 + 0.03)); return [-2.9 + e * v * 0.75, 2.55 + 0.35 * v - 0.3 * v * v + Math.abs(u - 0.5) * 0.12, 1.3 + w, 0.20, 0.46, 0.06, M.LEAF, u, v, 1]; }); Y.fine = false;
  } });

  /* for somebody very big: the edge is a fat plait of three strands, and there is a lantern on a bent branch to fall asleep by */
  V.kind('bignest', { code: 11, chest: 'home', name: 'Big nest', r: 5.6, top: 2.6, hues: P, glow: [[-3.5, 4.3, -3.9, 2.4, C.WARM, 0.5]], use: [{ do: 'sleep', at: [0, 0.98, 0], turn: 0.4 }], make(Y) {
    const R = 4.65, any = V.dice(9), W = [WHITE, WOOL, C.HAY]; Y.wheel([[R * 0.95, -1.2, 0.3], [R * 1.05, 0.0, 0.5], [R * 1.10, 0.8, 0.8], [R * 1.05, 1.3, 0.7]], 26, C.BARK, M.WEAVE, 34, 6); Y.wheel([[R * 0.98, 1.25, 0.45], [R * 0.72, 0.98, 0.8], [R * 0.38, 0.94, 1], [0, 0.97, 1]], 20, [0.62, 0.42, 0.13], M.STRAW, 20, 4);
    for (let k = 0; k < 3; k++) { const n = 54, L = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = a * 8 + k * TAU / 3; L.push([sin(a) * (R + 0.46 * cos(q)), 1.42 + 0.34 * sin(q * 2), cos(a) * (R + 0.46 * cos(q))]); } Y.dye = k === 0 ? 1 : 0; Y.rod(L, 6, 0.46, W[k], M.STRAW); } Y.dye = 0;
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + any(-0.12, 0.12), h = any(0.1, 0.5), t = k % 2 ? 0.42 : -0.42; Y.rod([[sin(a - t) * R * 1.13, h, cos(a - t) * R * 1.13], [sin(a) * R * 1.12, h + 0.35, cos(a) * R * 1.12], [sin(a + t) * R * 1.24, h + 1.0, cos(a + t) * R * 1.24]], 5, u => 0.17 - 0.06 * u, k % 3 ? C.TWIG : C.BARK, M.WOOD); }
    Y.dye = 1; pillow(Y, -1.5, 0.92, -2.5, 1.5, WHITE, 0.85); Y.dye = 0; pillow(Y, 1.3, 0.92, -2.8, 1.15, WOOL, 0.7); Y.ball(3.0, 1.42, -1.6, 0.5, [0.95, 0.52, 0.05], M.PAINT, { n: 10, m: 6 });   // (and a ball that has rolled in)
    Y.rod(V.smooth([[-4.1, -1.2, -4.3], [-4.3, 2.6, -4.5], [-4.2, 4.9, -4.4], [-3.6, 5.4, -4.0], [-3.45, 5.05, -3.9]], 9), 6, t => 0.24 - 0.17 * t, C.BARK, M.WOOD); Y.move(A.SWAY, [-3.45, 5.05, -3.9]); Y.wheel([[0.10, 3.72, 0.8], [0.42, 3.86, 1], [0.58, 4.25, 1], [0.44, 4.66, 1], [0.14, 4.80, 0.8], [0, 5.05, 0.6]], 12, V.GLOWS[6], M.LAMP, 7, 1, { x: -3.45, z: -3.9 }); Y.move();
  } });

  /* a round hut. Its straw roof is far too long and hangs over like a nightcap, and on the line there are four socks, because a dragon has four feet */
  const hut = { r: 3.0 }; hut.H = hut.r * 1.0; hut.lean = y => { const t = clamp((y - hut.H) / (hut.r * 1.6), 0, 1.3); return [1.9 * t * t * t, 0.45 * t * t]; };
  V.kind('hut', { code: 12, chest: 'home', name: 'Hut', r: 4.0, top: 8.6, hues: P, smoke: [-1.75, 7.35, -1.0], glow: [[0, 1.3, 3.2, 2.6, DOOR, 0.6], [2.5, 1.75, 1.7, 1.9, WIN, 0.5], [-2.5, 1.75, 1.7, 1.9, WIN, 0.5]], use: [{ do: 'sit', at: [0, 0, 6.2], turn: 0 }], make(Y) {
    const r = hut.r, H = hut.H, lean = hut.lean; Y.wheel([[r * 0.88, -1.2, 0.3], [r * 0.90, 0, 0.45], [r * 0.99, H * 0.22, 0.8], [r * 1.02, H * 0.48, 1], [r * 0.99, H * 0.75, 0.85], [r * 0.90, H * 1.05, 0.45]], 26, C.TWIG, M.WEAVE, 30, 10);
    /* the roof: five skirts, straw and coloured straw in turn, each a little askew */
    const Rf = t => r * (1.36 - 1.28 * Math.pow(t, 0.72)), hf = t => H * 0.86 + r * 1.86 * (0.16 * t + 0.84 * Math.pow(t, 1.15));
    for (let k = 0; k < 5; k++) { const a = k / 5, b = Math.min((k + 1.4) / 5, 1), m = lerp(a, b, 0.5); Y.dye = k % 2 ? 1 : 0; Y.wheel([[Rf(a) * 0.90, hf(a) - 0.02 * r, 0.35], [Rf(a) * 1.05, hf(a) - 0.08 * r, 0.8], [Rf(a) * 1.04, hf(a) + 0.04 * r, 1], [Rf(m) + 0.03 * r, hf(m), 1], [Rf(b) + (k > 3 ? 0 : 0.02 * r), hf(b), 0.7]], 22, k % 2 ? [1, 0.95, 0.85] : [0.66, 0.44, 0.13], M.STRAW, 22, 1.4, { lean, bend: (q, e) => 1 + 0.035 * sin(q * 7 + k * 2) + 0.03 * sin(q * 2 + k) }); }
    const e = hf(1), l = lean(e); Y.dye = 1; Y.ball(l[0] + 0.18, e + 0.12, l[1], 0.42, WHITE, M.STRAW, { n: 10, m: 6, ru: 9 }); Y.dye = 0;
    const wall = y => r * (1.02 - 0.12 * Math.pow(Math.abs(y / H - 0.48) * 1.9, 2)); hole(Y, 0, 1.25, 0.86, 1.36, true, wall); for (const a of [0.97, -0.97, 2.7]) hole(Y, a, H * 0.56, 0.54, 0.54, false, wall);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, s = sin(a), c = cos(a); Y.rod([[s * r * 0.95, -0.3, c * r * 0.95], [s * r * 1.06, H * 0.45, c * r * 1.06], [s * r * 0.96, H * 1.02, c * r * 0.96]], 5, 0.10, C.BARK, M.WOOD); }
    chimney(Y, -1.45, 4.4, -1.0, 2.6, 0.44, -0.3); Y.dye = 1; Y.sheet(4, 2, (u, v) => { const x = (u - 0.5) * 2.2, z = 3.35 + (1 - v) * 1.15; return [x * (1 - 0.12 * Math.abs(v - 0.5)), 0.16, z, 1, 1, 1, M.CLOTH, u, v, 0.8 + 0.2 * (v === 0.5)]; }); Y.dye = 0;
    /* the washing line */
    const q0 = [3.0, 2.75, -0.6], q1 = [4.5, 2.6, 3.4], at = t => [lerp(q0[0], q1[0], t), lerp(q0[1], q1[1], t) - 1.0 * t * (1 - t), lerp(q0[2], q1[2], t)]; Y.rod([[4.45, -1.2, 3.4], [4.6, 1.2, 3.4], [4.5, 2.75, 3.4]], 5, 0.09, C.BARK, M.WOOD); Y.rod([0, 0.25, 0.5, 0.75, 1].map(at), 3, 0.03, C.CREAM, M.WOOD);
    for (let k = 0; k < 4; k++) { const p = at(0.2 + k * 0.2), c = P[[0, 2, 4, 7][k]]; Y.move(A.WAVE, [p[0], p[1], p[2]]); Y.rod([[p[0], p[1] + 0.03, p[2]], [p[0], p[1] - 0.45, p[2]], [p[0] + 0.02, p[1] - 0.72, p[2] + 0.05], [p[0] + 0.05, p[1] - 0.78, p[2] + 0.36]], 5, t => 0.13 + 0.03 * sin(t * PI), c, M.PAINT); } Y.move();
  } });

  /* a house in a mushroom: a coloured cap with cream spots, a round window that looks out of it like an eye, and a snail on its way over the top */
  const capAt = (a, s, up) => { const q = s * 1.62, k = 1 + 0.035 * sin(a * 3 + 1) + 0.02 * sin(a * 5), R = (4.15 + (up || 0)) * sin(Math.min(q, 1.57)) * k * (q > 1.57 ? 1 - (q - 1.57) * 0.6 : 1), y = 3.15 + (3.3 + (up || 0)) * cos(q) + 0.5 * Math.pow(Math.max(1 - s * 1.6, 0), 2); return [sin(a) * R + 0.13 * (y - 3) - 0.1, y - 0.10 * sin(a) * R, cos(a) * R]; };
  V.kind('mushhome', { code: 13, chest: 'home', name: 'Mushroom house', r: 4.2, top: 7.2, hues: back(0, P), smoke: [2.75, 7.5, -1.3], glow: [[0, 1.4, 2.6, 2.6, DOOR, 0.6], [0, 5.0, 3.6, 2.0, WIN, 0.5], [2.1, 2.0, 1.2, 1.7, WIN, 0.5]], use: [{ do: 'sit', at: [0, 0, 6.4], turn: 0 }], make(Y) {
    const S = [[2.0, -1.2], [2.35, 0], [2.30, 0.8], [2.02, 1.8], [1.86, 2.7], [1.95, 3.4]], wall = y => { for (let i = 1; i < S.length; i++) if (y <= S[i][1]) return lerp(S[i - 1][0], S[i][0], (y - S[i - 1][1]) / (S[i][1] - S[i - 1][1])); return 1.95; }; Y.wheel(S.map((p, i) => [p[0], p[1], [0.4, 0.7, 0.95, 1, 0.85, 0.5][i]]), 20, [0.78, 0.68, 0.50], M.PAINT, 8, 3);
    Y.sheet(26, 1, (u, v) => { const a = u * TAU, p = capAt(a, 1, 0), k = 1 - v; return v < 0.5 ? [1.7 * sin(a), 3.55, 1.7 * cos(a), 0.72, 0.56, 0.38, M.WOOD, u * 30, 0, 0.35] : [p[0], p[1], p[2], 0.80, 0.66, 0.46, M.WOOD, u * 30, 1 + k, 0.7]; }, true);
    Y.dye = 1; Y.sheet(26, 8, (u, v) => { const p = capAt(u * TAU, 1 - v); return [p[0], p[1], p[2], 1, 1, 1, M.PAINT, u * 6, v * 4, 0.62 + 0.38 * sst(0, 0.35, v)]; }, true); Y.dye = 0;
    for (const [a, s, d] of [[0.75, 0.58, 0.62], [-0.72, 0.62, 0.70], [1.75, 0.68, 0.74], [2.75, 0.55, 0.66], [3.75, 0.70, 0.60], [-1.65, 0.50, 0.52], [-0.05, 0.16, 0.60], [2.3, 0.86, 0.42], [4.55, 0.84, 0.46], [1.25, 0.88, 0.40], [0.32, 0.88, 0.36]]) Y.sheet(10, 2, (u, v) => { const q = u * TAU, e = [1, 0.86, 0][Math.round(v * 2)] * d, p = capAt(a + sin(q) * e / (4.15 * sin(s * 1.57)), s - cos(q) * e / 5.6, [0.0, 0.09, 0.14][Math.round(v * 2)]); return [p[0], p[1], p[2], 0.92, 0.86, 0.70, M.PAINT, u, v, 0.8 + 0.2 * v]; }, true);
    /* the eye: a short pipe out of the cap, with a window in it and a lid of the same colour */
    Y.rod([[0.2, 4.95, 1.4], [0.12, 4.95, 3.35]], 12, 0.92, [0.78, 0.68, 0.50], M.PAINT); hole(Y, 0, 4.95, 0.74, 0.74, false, () => 3.33, { flat: true, x: 0.12, frame: 0.15 }); Y.dye = 1; Y.sheet(8, 2, (u, v) => { const q = (u - 0.5) * 2.7, R = 1.12 + 0.05 * v; return [0.16 + sin(q) * R, 4.95 + cos(q) * R, 3.72 - v * 2.0, 1, 1, 1, M.PAINT, u, v, 0.9]; }); Y.dye = 0;
    hole(Y, 0, 1.25, 0.84, 1.32, true, wall); for (const a of [1.05, -1.05]) hole(Y, a, 1.95, 0.46, 0.46, false, wall); chimney(Y, 2.35, 4.4, -1.3, 2.75, 0.40, 0.35);
    const t = capAt(4.0, 0.36, 0); snail(Y, t[0], t[1] - 0.05, t[2], 0.9, 0.95, [0.95, 0.52, 0.05]);
    /* its child stands beside it, and is the letter box */
    Y.wheel([[0.34, -1.2, 0.5], [0.36, 0, 0.7], [0.28, 0.9, 1], [0.26, 1.2, 0.6]], 9, [0.78, 0.68, 0.50], M.PAINT, 3, 1, { x: 2.75, z: 2.75 }); Y.dye = 1; Y.wheel([[0.24, 1.12, 0.4], [0.84, 1.05, 0.7], [0.80, 1.34, 1], [0.48, 1.70, 1], [0, 1.84, 1]], 12, WHITE, M.PAINT, 3, 1, { x: 2.75, z: 2.75 }); Y.dye = 0; Y.fine = true; for (let k = 0; k < 5; k++) { const a = k * 1.3; Y.ball(2.75 + sin(a) * 0.56, 1.56, 2.75 + cos(a) * 0.56, 0.13, [0.92, 0.86, 0.70], M.PAINT, { n: 6, m: 4 }); } for (let k = 0; k < 4; k++) Y.ball((k % 2 ? 0.25 : -0.2), 0.02, 3.2 + k * 0.72, 0.36, C.ROCK, M.STONE, { n: 7, m: 4, sy: 0.35 }); Y.fine = false;
  } });

  /* a striped tent whose front is propped up like the peak of a cap. In front of it: four slippers, very tidy */
  V.kind('tent', { code: 14, chest: 'home', name: 'Tent', r: 3.6, top: 6.6, hues: P, glow: [[0, 1.7, 1.6, 3.0, C.WARM, 0.8]], use: [{ do: 'sit', at: [0, 0, 6.6], turn: 0 }], make(Y) {
    const N = 12, B = [[3.0, -0.6], [2.95, 0.0], [2.85, 1.7], [2.05, 2.75], [1.25, 3.85], [0.62, 5.0], [0.16, 6.05]], D = [[3.12, 1.62], [3.0, 1.95]], pan = (k, L, col, stuff) => Y.sheet(2, L.length - 1, (u, v, i, j) => { const a = (k - 0.5 + u) / N * TAU, p = L[j], q = p[0] * (1 - 0.035 * sin(PI * u) * (j > 1 ? 1 : 0)); return [sin(a) * q, p[1] - 0.10 * sin(PI * u) * (j > 1 && j < L.length - 1 ? 1 : 0), cos(a) * q, col[0], col[1], col[2], stuff, u, v, 0.72 + 0.28 * Math.min(j / 2, 1)]; });
    for (let k = 0; k < N; k++) { Y.dye = k % 2 ? 0 : 1; const c = k % 2 ? WOOL : WHITE, open = k < 2 || k === N - 1; pan(k, open ? B.slice(3) : B, c, M.CLOTH); if (!open) { const a = k / N * TAU; Y.dye = k % 2 ? 1 : 0; Y.sheet(4, 1, (u, v) => { const q = a + (u - 0.5) / N * TAU, r = 2.98 + 0.06 * v - 0.02; return [sin(q) * r, 1.86 - (1 - v) * (0.18 + 0.42 * sin(PI * u)), cos(q) * r, ...(k % 2 ? WHITE : WOOL), M.CLOTH, u, v, 1]; }); } }
    /* the peak over the door on two poles */
    for (let k = -1; k < 2; k++) { Y.dye = k ? 0 : 1; const c = k ? WOOL : WHITE; Y.sheet(2, 3, (u, v) => { const a = (k - 0.5 + u) / N * TAU, x = sin(a), z = cos(a), t = 1 - v, R = lerp(2.05, 4.9, t); return [x * R * lerp(1, 0.86, t), 2.75 + 0.42 * t - 0.45 * sin(PI * t) - (t === 1 ? 0.0 : 0), z * R, c[0], c[1], c[2], M.CLOTH, u, v, 1]; }); Y.dye = k ? 1 : 0; Y.sheet(4, 1, (u, v) => { const a = (k - 0.5 + u) / N * TAU, R = 4.9; return [sin(a) * R * 0.86, 3.17 - (1 - v) * (0.12 + 0.36 * sin(PI * u)), cos(a) * R + 0.01, ...(k ? WHITE : WOOL), M.CLOTH, u, v, 1]; }); } Y.dye = 0;
    for (const e of [-1, 1]) { Y.rod([[e * 2.85, -1.2, 3.45], [e * 2.92, 3.42, 3.42]], 6, 0.09, C.PLANK, M.WOOD); Y.ball(e * 2.92, 3.50, 3.42, 0.17, C.GOLD, M.GOLD, { n: 8, m: 5 }); }
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.5; Y.rod([[sin(a) * 0.42, 5.2, cos(a) * 0.42], [-sin(a) * 0.30, 6.55 + 0.12 * k, -cos(a) * 0.30]], 5, 0.07, C.PLANK, M.WOOD); } Y.rod([[0, 5.9, 0], [0.05, 8.0, 0]], 5, 0.055, C.PLANK, M.WOOD); Y.dye = 1; pennant(Y, 0.05, 7.6, 0, 1.6, 0.85, WHITE); Y.dye = 0;
    /* inside: a round carpet, a cushion, a lamp */
    Y.wheel([[2.75, 0.02, 0.6], [2.75, 0.10, 0.9], [0, 0.10, 1]], 18, WOOL, M.CLOTH, 1, 1); Y.dye = 1; Y.wheel([[2.2, 0.12, 0.9], [0, 0.13, 1]], 16, WHITE, M.CLOTH, 1, 1); pillow(Y, 0.7, 0.12, -0.9, 0.95, [1, 0.9, 0.8], 0.6); Y.dye = 0; Y.move(A.SWAY, [0, 4.2, 0.5]); Y.rod([[0, 4.2, 0.5], [0, 3.0, 0.5]], 3, 0.03, C.BARK, M.WOOD); Y.ball(0, 2.7, 0.5, 0.42, C.WARM, M.LAMP, { n: 10, m: 6, ru: 6 }); Y.move();
    Y.fine = true; for (let k = 0; k < 6; k++) { const a = PI / 2 + (k + 0.5) / 6 * PI + (k > 2 ? 0.12 : -0.12), s = sin(a), c = cos(a); Y.rod([[s * 2.9, 1.8, c * 2.9], [s * 4.1, 0.1, c * 4.1]], 3, 0.028, C.CREAM, M.WOOD); Y.rod([[s * 4.0, 0.35, c * 4.0], [s * 4.2, -0.6, c * 4.2]], 4, 0.07, C.BARK, M.WOOD); }
    for (let k = 0; k < 4; k++) { const x = -0.75 + k * 0.5, z = 3.7 + (k === 3 ? 0.18 : 0); Y.ball(x, 0.16, z, 0.21, P[k < 2 ? 0 : 0], M.PAINT, { n: 8, m: 5, sz: 1.6, sy: 0.75 }); Y.ball(x, 0.27, z + 0.30, 0.09, WOOL, M.PAINT, { n: 6, m: 4 }); } Y.fine = false;
  } });

  /* a roof with two slopes, made of rows of shingles; the ridge (along x) sags in the middle. Its colour comes from Y.dye */
  function gable(Y, w, d, h, rows) { for (const e of [1, -1]) { for (let k = 0; k < rows; k++) Y.sheet(4, 2, (u, v, i, j) => { const t0 = k / rows, t1 = Math.min((k + 1.25) / rows, 1), t = j < 2 ? t0 : t1, x = (u - 0.5) * w * e, lift = [0.02, 0.15, 0.03][j], sag = 0.22 * (2 * u - 1) * (2 * u - 1), c = k % 2 ? 0.70 : 1; return [x * (1 + 0.06 * (1 - t)), h * t + lift + sag + (j < 2 ? 0.05 * ((i + k) % 2) : 0), (d / 2 * (1 - t) + 0.08 * (j === 1)) * e, c, c, c, M.PAINT, u * 4, v, [0.55, 0.95, 1][j]]; }); Y.sheet(2, 1, (u, v) => [(0.5 - u) * w * e, h * v - 0.02 + 0.22 * (2 * u - 1) * (2 * u - 1), d / 2 * (1 - v) * e, 0.35, 0.35, 0.35, M.WOOD, u, v, 0.4]); } }

  /* a house in a tree, with a ladder, a bucket on a rope and a swing */
  V.kind('treehouse', { code: 15, chest: 'home', name: 'Tree house', r: 3.6, top: 11, hues: back(0, P), smoke: [1.55, 8.6, 0.7], glow: [[0, 5.4, 3.0, 2.3, DOOR, 0.6], [1.7, 5.5, 1.6, 1.7, WIN, 0.5]], use: [{ do: 'sit', at: [0, 0, 6.6], turn: 0 }], make(Y) {
    const h = 4.1; Y.rod(V.smooth([[0.1, -1.2, -0.9], [0, 0.6, -0.9], [0.25, 3.2, -1.0], [-0.1, 6.2, -1.2], [0, 9.0, -1.3]], 8), 10, t => 1.05 * (1 - 0.55 * t) + 0.5 * Math.pow(1 - t, 6), C.BARK, M.WOOD); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.3; Y.rod([[sin(a) * 0.5, 0.9, -0.9 + cos(a) * 0.5], [sin(a) * 1.4, 0.15, -0.9 + cos(a) * 1.4], [sin(a) * 2.1, -0.6, -0.9 + cos(a) * 2.1]], 5, t => 0.34 - 0.2 * t, C.BARK, M.WOOD); }
    Y.wheel([[0.35, h - 0.30, 0.4], [2.72, h - 0.30, 0.5], [2.86, h - 0.15, 0.9], [2.80, h, 1], [0.40, h + 0.01, 0.95]], 20, C.PLANK, M.WOOD, 14, 2, { z: 0.5 }); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + 0.62; Y.rod([[sin(a) * 0.5, h - 2.1, -0.8 + cos(a) * 0.5], [sin(a) * 2.2, h - 0.25, 0.5 + cos(a) * 2.2]], 5, 0.14, C.BARK, M.WOOD); }
    const rail = a => [sin(a) * 2.62, 0, 0.5 + cos(a) * 2.62]; for (let k = 0; k < 9; k++) { const p = rail(0.62 + k * 0.63); Y.rod([[p[0], h, p[2]], [p[0] * 1.02, h + 0.95, p[2]]], 5, 0.08, C.BARK, M.WOOD); } Y.rod(Array.from({ length: 19 }, (_, i) => { const p = rail(0.62 + i * 0.28); return [p[0], h + 0.92 + 0.05 * sin(i * 2), p[2]]; }), 5, 0.07, C.TWIG, M.WOOD);
    /* the house stands a little crooked */
    Y.at(0.05, h, 0.7, 0.14); Y.box(0, 0, 0, 2.9, 2.0, 2.5, [0.62, 0.42, 0.22], M.WOOD, { flip: true }); for (const e of [-1, 1]) Y.sheet(1, 1, (u, v) => { const q = (u - 0.5) * 2.5 * (1 - v); return [e * 1.45, 2.0 + v * 1.45, -q * e, 0.62, 0.42, 0.22, M.WOOD, q, v * 2, 0.8]; });
    hole(Y, 0, 0.98, 0.56, 0.96, true, () => 1.25, { flat: true, frame: 0.11 }); for (const e of [-1, 1]) hole(Y, e * PI / 2, 1.1, 0.44, 0.44, false, () => 1.45, { flat: true }); Y.at(0.05, h + 1.86, 0.7, 0.14); Y.dye = 1; gable(Y, 3.7, 3.7, 1.95, 4); Y.dye = 0; Y.rod([[-1.95, 2.24, 0], [-0.9, 2.05, 0], [0, 2.0, 0], [0.9, 2.05, 0], [1.95, 2.24, 0]], 5, 0.13, C.BARK, M.WOOD); Y.at(0, 0, 0); chimney(Y, 1.35, h + 2.2, 0.45, 2.0, 0.24, 0.2);
    /* the crown, behind the house and over it */
    Y.move(A.WIND, [0, 6, 0]); const G = [[0, 9.7, -2.2, 2.7], [-2.3, 8.4, -1.7, 2.0], [2.4, 8.3, -2.1, 2.1], [-0.3, 7.6, -3.7, 2.2], [0.6, 11.0, -1.3, 1.6], [-2.9, 6.7, -2.9, 1.3]]; G.forEach((g, i) => Y.ball(g[0], g[1], g[2], g[3], [0.12 + 0.03 * (i % 3), 0.31 + 0.03 * (i % 2), 0.045], M.LEAF, { n: 12, m: 7, sy: 0.8, bend: (a, y) => 1 + 0.08 * sin(a * 5 + i) + 0.05 * sin(y * 4 + a * 2) })); Y.move();
    Y.fine = true; Y.move(A.WIND, [0, 6, 0]); for (let k = 0; k < 9; k++) { const g = G[k % 5], a = k * 2.4, s = g[3] * 0.9; Y.ball(g[0] + sin(a) * s * 0.8, g[1] + s * 0.42, g[2] + cos(a) * s * 0.8, 0.22, [0.80, 0.07, 0.04], M.PAINT, { n: 7, m: 5 }); } Y.move(); Y.fine = false;   // (apples)
    for (const e of [-1, 1]) Y.rod([[e * 0.48 - 0.2, -0.8, 4.5], [e * 0.42, h + 0.6, 2.9]], 5, 0.085, C.BARK, M.WOOD); for (let k = 0; k < 7; k++) { const t = (k + 0.9) / 7.6, y = lerp(-0.4, h + 0.1, t), z = lerp(4.40, 3.05, t); Y.rod([[-0.62 - 0.1 * (k % 2), y, z], [0.5, y + 0.06 * (k % 3 - 1), z]], 4, 0.07, C.PLANK, M.WOOD); }
    /* the bucket */
    Y.rod([[-2.0, h + 0.05, 1.2], [-3.35, h + 1.0, 1.9]], 5, 0.09, C.BARK, M.WOOD); Y.move(A.SWAY, [-3.3, h + 0.95, 1.9]); Y.rod([[-3.3, h + 0.95, 1.9], [-3.3, 1.75, 1.9]], 3, 0.03, C.CREAM, M.WOOD); Y.dye = 1; Y.wheel([[0, 0.98, 0.5], [0.30, 1.0, 0.6], [0.42, 1.62, 1], [0.34, 1.60, 0.6], [0.0, 1.45, 0.3]], 10, WHITE, M.PAINT, 1, 1, { x: -3.3, z: 1.9 }); Y.dye = 0; Y.move();
  } });

  /* a tower to look out from: a stair winds round it, and on top there is a big brass telescope under a crooked parasol */
  const TW = 7.6, tower = y => 1.95 - 0.55 * sst(-0.5, 5.5, y) + 0.25 * sst(5.6, TW, y), lean = y => [0.32 * sin(y * 0.55) * clamp(y / 3, 0, 1), 0.12 * sin(y * 0.8 + 1) * clamp(y / 3, 0, 1)];
  V.kind('tower', { code: 16, chest: 'home', name: 'Look-out', r: 3.1, top: 11.5, hues: P, glow: [[0.1, 1.3, 2.1, 2.3, DOOR, 0.5], [0.3, 4.6, 1.8, 1.6, WIN, 0.5]], use: [{ do: 'look', at: [lean(TW)[0], TW + 0.05, -0.75], turn: 0, small: true }, { do: 'look', at: [0, 0, 6.0], turn: 0 }], make(Y) {
    const H = TW, S = [-1.2, 0, 1.3, 2.8, 4.3, 5.8, 6.8, H - 0.1], l = lean(H); Y.wheel(S.map((y, i) => [tower(y), y, [0.4, 0.7, 0.95, 1, 1, 1, 0.8, 0.45][i]]), 18, [0.50, 0.44, 0.36], M.STONE, 8, 5, { lean });
    Y.fine = true; const any = V.dice(3); for (let k = 0; k < 18; k++) { const y = any(0.4, 6.6), a = any(0.5, 5.8), r = tower(y), w = lean(y); Y.ball(w[0] + sin(a) * r, y, w[1] + cos(a) * r, any(0.22, 0.36), k % 3 ? [0.36, 0.32, 0.28] : [0.60, 0.50, 0.38], M.STONE, { n: 6, m: 4, sy: 0.7 }); } Y.fine = false;
    const hl = (a, y, w, h, arch) => { const o = lean(y); hole(Y, a, y, w, h, arch, tower, { x: o[0], z: o[1] }); }; hl(0, 1.2, 0.72, 1.24, true); hl(0.12, 4.75, 0.42, 0.5, false); hl(2.4, 3.6, 0.40, 0.46, false); hl(4.0, 5.4, 0.40, 0.46, false);
    /* the stair: once round and a little more */
    const n = 17, st = i => { const t = i / (n - 1), a = 0.85 + t * 6.5, y = 0.15 + t * (H - 0.35), r = tower(y), w = lean(y); return { a, y, r, w }; }, out = (q, d, u) => [q.w[0] + sin(q.a) * (q.r + d), q.y + u, q.w[1] + cos(q.a) * (q.r + d)]; for (let i = 0; i < n; i++) { const q = st(i); Y.rod([out(q, -0.2, 0), out(q, 1.15, 0.03 * (i % 3 - 1))], 4, 0.25, i % 3 ? C.PLANK : [0.52, 0.34, 0.17], M.WOOD, { up: [0, 1, 0] }); const e = out(q, 1.13, 0); Y.rod([[e[0], e[1] - 0.02, e[2]], [e[0], e[1] + 0.13, e[2]]], 4, t => 0.13 * (1 - t) + 0.02, C.BARK, M.WOOD); if (i % 2 === 0) Y.rod([out(q, 1.02, 0), out(q, 1.08, 1.0)], 4, 0.06, C.BARK, M.WOOD); } Y.rod(Array.from({ length: n * 2 - 1 }, (_, i) => out(st(i / 2), 1.08, 0.98)), 4, 0.06, C.CREAM, M.WOOD);
    /* the top */
    Y.wheel([[1.5, H - 0.45, 0.35], [2.45, H - 0.22, 0.5], [2.62, H - 0.12, 0.9], [2.58, H + 0.04, 1], [0, H + 0.05, 1]], 20, C.PLANK, M.WOOD, 12, 2, { x: l[0], z: l[1] }); const b = a => [l[0] + sin(a) * 2.42, 0, l[1] + cos(a) * 2.42]; for (let k = 0; k < 10; k++) { const p = b(1.35 + k * 0.555); Y.rod([[p[0], H, p[2]], [p[0], H + 0.9, p[2]]], 5, 0.09, C.BARK, M.WOOD); } Y.dye = 1; Y.rod(Array.from({ length: 21 }, (_, i) => { const p = b(1.35 + i * 0.25); return [p[0], H + 0.92, p[2]]; }), 5, 0.10, WHITE, M.PAINT); Y.dye = 0;
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; Y.rod([[l[0] + sin(a) * 0.55, H, l[1] + 0.75 + cos(a) * 0.55], [l[0], H + 1.25, l[1] + 0.75]], 4, 0.07, C.BARK, M.WOOD); } const T = t => [l[0] + 0.15 * t, H + 1.4 + 0.75 * t, l[1] + 0.75 + 1.9 * t]; Y.rod([T(-0.75), T(-0.55), T(-0.55), T(0.1), T(0.1), T(0.85), T(0.85), T(1.0)], 12, t => [0.17, 0.17, 0.26, 0.26, 0.35, 0.37, 0.47, 0.47][Math.round(t * 7)], C.GOLD, M.GOLD); Y.at(...T(1.0), 0.08); Y.sheet(10, 1, (u, v) => { const a = u * TAU, r = 0.46 * (1 - v); return [-sin(a) * r * -1, cos(a) * r * -0.93, 0.02 - cos(a) * r * -0.37, 0.20, 0.45, 0.62, M.SHINY, u, v, 1]; }, true); Y.at(0, 0, 0);
    /* the parasol: eight fields */
    const px = l[0] - 0.7, pz = l[1] - 1.1; Y.rod([[px, H, pz], [px - 0.25, H + 3.4, pz - 0.15]], 5, 0.08, C.PLANK, M.WOOD); for (let k = 0; k < 8; k++) { Y.dye = k % 2 ? 0 : 1; const c = k % 2 ? WOOL : WHITE; Y.sheet(2, 3, (u, v) => { const a = (k + u) / 8 * TAU, t = 1 - v, r = 2.15 * sin(t * 1.35) * (1 - 0.06 * sin(PI * u) * t), y = 1.0 * cos(t * 1.45) + 0.10 * sin(PI * u) * t * t; return [px - 0.25 + sin(a) * r, H + 2.6 + y - 0.16 * sin(a) * r + 0.10 * cos(a) * r, pz - 0.15 + cos(a) * r, c[0], c[1], c[2], M.CLOTH, u, v, 1]; }); } Y.dye = 0; Y.ball(px - 0.25, H + 3.66, pz - 0.15, 0.16, C.GOLD, M.GOLD, { n: 8, m: 5 });
  } });

  /* a house of ice blocks. It feels the cold: it wears a woollen hat. Next to it somebody has built a snow dragon */
  V.kind('igloo', { code: 17, chest: 'home', name: 'Igloo', r: 4.0, top: 5.4, hues: P, glow: [[0, 1.1, 4.9, 2.4, DOOR, 0.4], [2.6, 1.5, 1.6, 1.6, WIN, 0.5], [-2.6, 1.5, 1.6, 1.6, WIN, 0.5]], use: [{ do: 'sit', at: [0, 0, 7.4], turn: 0 }], make(Y) {
    const R = 3.3, any = V.dice(12), dome = (a, q, up) => [sin(a) * cos(q) * (R + up), sin(q) * (R + up) * 0.98, cos(a) * cos(q) * (R + up)]; Y.wheel([[R * 1.0, -1.2, 0.4], [R * 0.985, 0, 0.5], [R * 0.90, R * 0.40, 0.6], [R * 0.68, R * 0.70, 0.6], [R * 0.3, R * 0.93, 0.6]], 18, [0.16, 0.38, 0.56], M.PAINT, 1, 1);
    for (let k = 0; k < 5; k++) { const q0 = k * 0.235 - 0.02, q1 = q0 + 0.215, n = [15, 15, 13, 11, 8][k]; for (let i = 0; i < n; i++) { const a0 = (i + (k % 2) * 0.5) / n * TAU, g = 0.05 / cos(q0), a1 = a0 + TAU / n - g, m = (a0 + a1) / 2, s = any(0.80, 1), up = 0.10 + any(0, 0.05); if (k < 3 && Math.abs(Math.atan2(sin(m), cos(m))) < 0.22) continue; Y.sheet(3, 1, (u, v) => { const e = u > 0.1 && u < 0.9 ? up : up - 0.09, p = dome(lerp(a0, a1, u < 0.1 ? 0 : u > 0.9 ? 1 : u < 0.5 ? 0.10 : 0.90), lerp(q0, q1, v), e); return [p[0], p[1], p[2], 0.74 * s, 0.87 * s, 0.96, M.PAINT, u, v, 0.86 + 0.14 * v]; }); } }
    /* the way in: three arches, each a little bigger */
    for (let k = 0; k < 3; k++) { const z = 2.7 + k * 0.72, r = 1.28 + 0.07 * k, n = 7; for (let i = 0; i < n; i++) { const a0 = -PI / 2 - 0.25 + i / n * (PI + 0.5), a1 = a0 + (PI + 0.5) / n - 0.035, s = any(0.82, 1); Y.sheet(1, 2, (u, v, _, j) => { const a = lerp(a0, a1, u), w = [r - 0.30, r + 0.10, r + 0.10][j], zz = [z + 0.68, z + 0.68, z][j]; return [sin(a) * w, 0.25 + cos(a) * w * 1.08, zz, 0.74 * s, 0.87 * s, 0.96, M.PAINT, u, v, [0.7, 1, 0.9][j]]; }); } }
    hole(Y, 0, 0.98, 0.92, 1.12, true, () => 4.45, { flat: true, frame: 0.06, col: [0.16, 0.38, 0.56] }); for (const a of [1.02, -1.02, 2.6, -2.6]) hole(Y, a, 1.45, 0.50, 0.50, false, y => Math.sqrt(R * R - y * y) + 0.14, { frame: 0.13, col: [0.20, 0.46, 0.66] });
    /* the hat */
    const hl = y => [0.35 * Math.pow(clamp((y - 2.9) / 2, 0, 1.2), 2), 0]; Y.dye = 1; Y.wheel([[2.34, 2.62, 0.7], [2.06, 3.05, 0.95], [1.78, 3.62, 1], [1.25, 4.22, 1], [0.60, 4.60, 1], [0.15, 4.72, 0.9]], 22, WHITE, M.WEAVE, 26, 9, { lean: hl }); Y.dye = 0; Y.wheel([[2.20, 2.36, 0.4], [2.50, 2.34, 0.7], [2.62, 2.58, 1], [2.48, 2.86, 1], [2.16, 2.88, 0.7]], 24, WOOL, M.WEAVE, 34, 3); Y.ball(0.34, 5.05, 0, 0.62, WOOL, M.STRAW, { n: 12, m: 7, ru: 12, bend: a => 1 + 0.05 * sin(a * 6) });
    /* the snow dragon */
    Y.at(3.9, 0, 3.0, -0.5); const SN = [0.86, 0.90, 0.95]; Y.ball(0, 0.45, 0, 0.88, SN, M.PAINT, { n: 12, m: 7, sy: 0.9 }); Y.ball(0, 1.50, 0.08, 0.56, SN, M.PAINT, { n: 12, m: 7 }); Y.ball(0, 1.40, 0.55, 0.32, SN, M.PAINT, { n: 9, m: 5, sz: 1.3, sy: 0.8 }); Y.dye = 1; Y.wheel([[0.44, 0.94, 0.6], [0.66, 0.98, 0.9], [0.66, 1.18, 1], [0.44, 1.24, 0.8]], 12, WHITE, M.WEAVE, 16, 2); Y.rod([[0.35, 1.08, 0.50], [0.44, 0.72, 0.78], [0.46, 0.30, 0.88]], 4, 0.15, WHITE, M.WEAVE); Y.dye = 0; Y.fine = true; for (const e of [-1, 1]) { Y.ball(e * 0.24, 1.66, 0.52, 0.085, BLACK, M.SHINY, { n: 6, m: 4 }); Y.ball(e * 0.13, 1.46, 0.95, 0.045, BLACK, M.SHINY, { n: 5, m: 3 }); Y.rod([[e * 0.24, 1.92, -0.02], [e * 0.42, 2.35, -0.25], [e * 0.40, 2.62, -0.52]], 5, t => 0.09 - 0.06 * t, C.TWIG, M.WOOD); Y.rod([[e * 0.75, 0.75, -0.1], [e * 1.35, 1.35, -0.35], [e * 1.75, 1.20, -0.45]], 4, 0.055, C.TWIG, M.WOOD); Y.rod([[e * 1.35, 1.35, -0.35], [e * 1.55, 0.85, -0.30]], 4, 0.045, C.TWIG, M.WOOD); } Y.fine = false; Y.at(0, 0, 0);
  } });

  /* ================================================= lights ================================================= */
  /* a fire with stones round it, three logs with cushions to sit on, and marshmallows on sticks. The flame itself comes from 8life.js */
  V.kind('fire', { code: 20, chest: 'light', name: 'Camp fire', r: 3.1, top: 1.6, hues: P, flame: [0, 0.55, 0, 1.1], light: [0, 1.4, 0, 22, [1.0, 0.42, 0.10], 1.1], glow: [[0, 0.9, 0, 3.4, [1.0, 0.40, 0.08], 0.3, 0, 0.5]], use: [0, 1, 2].map(k => { const a = k * TAU / 3 + PI; return { do: 'warm', at: [sin(a) * 5.0, 0, cos(a) * 5.0], turn: a + PI }; }), make(Y) {
    const any = V.dice(4); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, s = any(0.32, 0.44); Y.wheel([[s * 0.7, -0.7, 0.5], [s, -0.1, 0.6], [s * 1.05, 0.22, 0.9], [s * 0.6, 0.50, 1], [0, 0.56, 1]], 7, k % 3 ? [0.34, 0.31, 0.28] : [0.48, 0.42, 0.35], M.STONE, 1, 1, { x: sin(a) * 1.35, z: cos(a) * 1.35, bend: q => 1 + 0.16 * sin(q * 3 + k) }); }
    Y.wheel([[1.2, 0.05, 0.6], [0.5, 0.16, 0.9], [0, 0.20, 1]], 12, [0.05, 0.04, 0.04], M.STONE, 1, 1); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; Y.rod([[sin(a) * 1.05, 0.14, cos(a) * 1.05], [sin(a) * -0.12, 0.95, cos(a) * -0.12]], 6, 0.15, [0.10, 0.06, 0.035], M.WOOD); Y.ball(sin(a + 0.5) * 0.42, 0.18, cos(a + 0.5) * 0.42, 0.20, [1.0, 0.26, 0.03], M.LAMP, { n: 6, m: 4, u0: 9 }); }
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; Y.at(sin(a) * 2.75, 0, cos(a) * 2.75, a + 0.12); Y.rod([[-1.15, 0.30, 0], [1.15, 0.33, 0]], 9, 0.40, C.BARK, M.WOOD); for (const e of [-1, 1]) Y.sheet(9, 1, (u, v) => { const q = u * TAU * e, r = 0.40 * (1 - v); return [e * 1.16, 0.315 + sin(q) * r, -cos(q) * r, 0.62, 0.42, 0.22, M.WOOD, v * 2, 0, 1]; }, true); Y.dye = 1; pillow(Y, k === 1 ? 0.35 : -0.35, 0.62, 0, 0.55, WHITE, 0.30); Y.dye = 0; }
    Y.at(0, 0, 0); for (let k = 0; k < 2; k++) { const a = PI / 3 + k * 2.2, s = sin(a), c = cos(a), e = [s * 0.62, 1.75, c * 0.62]; Y.rod([[s * 2.2, -0.5, c * 2.2], [s * 1.6, 0.75, c * 1.6], e], 4, 0.05, C.TWIG, M.WOOD); Y.ball(e[0], e[1] + 0.02, e[2], 0.19, k ? [0.75, 0.48, 0.22] : [0.92, 0.86, 0.80], M.PAINT, { n: 8, m: 5, sy: 1.2 }); }
  } });

  /* a big paper moon that sleeps on a bent pole, with two stars */
  V.kind('moon', { code: 21, chest: 'light', name: 'Paper moon', r: 1.5, top: 7.2, hues: back(6, V.GLOWS), glow: [[1.35, 4.5, 0, 4.2, C.WARM, 0.9, 1, 0.36]], light: [1.35, 4.4, 0, 18, [1.0, 0.75, 0.38], 0.8], make(Y) {
    Y.rod(V.smooth([[-0.9, -1.2, 0], [-1.25, 1.6, 0], [-1.35, 4.4, 0], [-0.55, 6.9, 0], [0.75, 7.55, 0], [1.42, 7.1, 0]], 12), 7, t => 0.24 - 0.15 * t, C.BARK, M.WOOD); for (let k = 0; k < 6; k++) { const a = k * 1.05; Y.ball(-0.95 + sin(a) * 0.42, 0, cos(a) * 0.42, 0.26, C.ROCK, M.STONE, { n: 7, m: 4 }); }
    const X = 1.35, H = 4.55, pin = [1.40, 7.1, 0]; Y.move(A.SWAY, pin); Y.rod([[1.40, 7.1, 0], [1.25, 6.45, 0]], 3, 0.035, C.CREAM, M.WOOD);
    /* between two circles, tipped back so that it can be seen from above */
    const n = 18, L = [], W = []; for (let i = 0; i <= n; i++) { const a = -2.42 + 4.84 * i / n, ox = -cos(a) * 1.9, oy = sin(a) * 1.9, b = clamp(a / 2.42, -1, 1), ix = 0.98 - Math.sqrt(Math.max(1.0 - b * b, 0)) * 1.48, iy = Math.sin(b * PI / 2) * 1.28; L.push([(ox + ix) / 2, (oy + iy) / 2]); W.push(Math.max(Math.hypot(ox - ix, oy - iy) / 2, 0.02)); }
    const put = (x, y, z) => { const c = cos(0.22), s = sin(0.22), e = cos(-0.30), f = sin(-0.30), x1 = x * c - y * s, y1 = x * s + y * c; return [X + x1, H + y1 * e - z * f * -1, y1 * f + z * e]; };
    Y.dye = 1; Y.sheet(10, n, (u, v, i, j) => { const q = -u * TAU, j0 = Math.max(j - 1, 0), j1 = Math.min(j + 1, n), dx = L[j1][0] - L[j0][0], dy = L[j1][1] - L[j0][1], l = Math.hypot(dx, dy) || 1, w = cos(q) * W[j], p = put(L[j][0] - dy / l * w, L[j][1] + dx / l * w, sin(q) * Math.min(W[j], 0.62) * -1); return [p[0], p[1], p[2], 1, 1, 1, M.LAMP, 9 + u, v, 1]; }, true); Y.dye = 0;
    /* its face: an eye that is shut, a cheek, a smile */
    const zf = 0.60, arc = (x, y, r, a, b, k) => Y.rod(Array.from({ length: 6 }, (_, i) => { const q = lerp(a, b, i / 5); return put(x + cos(q) * r, y + sin(q) * r, zf); }), 4, k, [0.16, 0.07, 0.05], M.PAINT); arc(-0.92, 0.55, 0.26, PI * 1.08, PI * 1.92, 0.05); arc(-0.72, -0.42, 0.34, PI * 1.12, PI * 1.72, 0.055); { const p = put(-1.24, -0.12, zf - 0.02); Y.ball(p[0], p[1], p[2], 0.17, [0.95, 0.25, 0.22], M.PAINT, { n: 8, m: 5, sz: 0.4 }); }
    /* the stars */
    for (const [x, y, k] of [[0.55, 0.55, 0.44], [0.75, -0.55, 0.32]]) { const p = put(x, y, 0.1); Y.fine = true; Y.rod([[p[0], p[1], p[2]], [pin[0] - 0.05, 6.4, 0]], 3, 0.02, C.CREAM, M.WOOD); Y.fine = false; for (const e of [1, -1]) Y.sheet(10, 1, (u, v, i) => { const a = u * TAU * e, r = (i % 2 ? 0.45 : 1) * k * (1 - v); return [p[0] + sin(a) * r, p[1] + cos(a) * r, p[2] + e * 0.14 * v, 1, 0.72, 0.20, M.LAMP, 9, 0, 1]; }); } Y.move();
  } });

  /* mushrooms that shine in the dark, and a snail that reads by their light */
  const CAPS = [[0, 0, 2.7, 1.20, 0.10], [-1.15, 0.45, 1.75, 0.82, -0.25], [1.05, 0.65, 1.35, 0.70, 0.25], [0.55, -0.95, 1.95, 0.75, 0.2], [-0.60, -0.95, 1.10, 0.52, -0.15], [-0.35, 1.20, 0.72, 0.40, -0.05], [1.55, -0.35, 0.70, 0.36, 0.1]];
  V.kind('glowcap', { code: 22, chest: 'light', name: 'Glow mushrooms', r: 1.7, top: 3.4, hues: back(4, V.GLOWS), glow: [[0.1, 2.9, 0, 3.0, C.WARM, 0.8, 1, 0.42], [-1.4, 1.9, 0.45, 1.8, C.WARM, 0.6, 1, 0.34], [1.3, 1.5, 0.65, 1.7, C.WARM, 0.6, 1, 0.34]], light: [0, 2.4, 0, 14, [0.4, 0.7, 1.0], 0.6], make(Y) {
    CAPS.forEach(([x, z, h, r, l], k) => { const n = k < 4 ? 14 : 10; Y.rod(V.smooth([[x, -1.0, z], [x - l * 0.6, h * 0.45, z], [x + l, h, z]], 4), 7, t => r * (0.26 - 0.09 * t), [0.80, 0.76, 0.66], M.PAINT); const o = { x: x + l, y: h - 0.05, z, lean: y => [-0.25 * l * y, 0] }; Y.wheel([[r * 0.12, 0.08 * r, 0.6], [r * 0.95, -0.10 * r, 0.8]], n, [0.95, 0.90, 0.78], M.LAMP, 12, 1, o); Y.dye = 1; Y.wheel([[r * 0.95, -0.10 * r, 0.8], [r * 1.02, 0.05 * r, 1], [r * 0.88, 0.38 * r, 1], [r * 0.52, 0.68 * r, 1], [0, 0.80 * r, 1]], n, WHITE, M.LAMP, 1, 1, Object.assign({ u0: 9 }, o)); Y.dye = 0;
      if (k < 4) for (let i = 0; i < 6; i++) { const a = i * 1.26 + k, q = i < 5 ? 0.74 : 0, d = r * (i < 5 ? 0.14 : 0.19), y = h - 0.05 + r * (i < 5 ? 0.50 : 0.78); Y.ball(x + l + sin(a) * r * q - 0.25 * l * (y - h), y, z + cos(a) * r * q, d, [0.98, 0.95, 0.85], M.LAMP, { n: 7, m: 4, u0: 9, sy: 0.6 }); } });
    snail(Y, 0.95, 0.02, 1.75, -1.1, 0.8, [0.80, 0.09, 0.05]); Y.fine = true; for (const e of [-1, 1]) Y.sheet(1, 1, (u, v) => [0.10 + e * (e > 0 ? u : 1 - u) * 0.34, 0.12 + v * 0.42 + 0.0, 2.06 + (e > 0 ? u : 1 - u) * 0.12 - v * 0.12, 0.92, 0.88, 0.76, M.CLOTH, u, v, 1]); for (let k = 0; k < 9; k++) { const a = k * 0.7, R = 1.5 + 0.2 * (k % 2); Y.sheet(1, 2, (u, v) => [sin(a) * R + (u - 0.5) * 0.12 * (1 - v), -0.1 + v * 0.65, cos(a) * R + 0.25 * v * v, 0.13, 0.30, 0.05, M.LEAF, u, v, 0.6 + 0.4 * v]); } Y.fine = false;
  } });

  /* crystals that have grown out of a stone. Six flat sides each, so that every one catches the light */
  function prism(Y, x, z, h, r, tx, tz, col, tw) { const at = (a, R, y) => [x + sin(a) * R + tx * y, y - (tx * sin(a) + tz * cos(a)) * R, z + cos(a) * R + tz * y], top = r * 0.95; for (let k = 0; k < 6; k++) { const a = k * PI / 3 + tw, b = a + PI / 3, s = 0.82 + 0.18 * (k % 2); Y.sheet(1, 1, (u, v) => { const p = at(u ? b : a, r * (0.78 + 0.22 * v), v ? h : -0.5); return [p[0], p[1], p[2], col[0] * s, col[1] * s, col[2] * s, M.CRYSTAL, u, v, 0.6 + 0.4 * v]; }); Y.sheet(1, 1, (u, v) => { const p = v ? at(a, 0.02, h + top * 1.25) : at(u ? b : a, r, h); const q = 1 - 0.25 * ((k + 1) % 2); return [p[0], p[1], p[2], q, q, q, M.CRYSTAL, u, v, 1]; }); } }
  V.kind('crystal', { code: 23, chest: 'light', name: 'Crystals', r: 1.8, top: 4.6, hues: back(3, V.GLOWS), glow: [[0, 2.4, 0, 3.4, C.WARM, 0.8, 1, 0.44], [0.9, 1.0, 0.8, 1.8, C.WARM, 0.6, 1, 0.3]], light: [0, 2.2, 0, 14, [0.7, 0.55, 1.0], 0.6], make(Y) {
    Y.wheel([[1.75, -1.2, 0.4], [1.80, 0, 0.7], [1.45, 0.38, 0.95], [0.7, 0.58, 0.8], [0, 0.6, 0.6]], 12, [0.34, 0.31, 0.30], M.STONE, 2, 1, { bend: a => 1 + 0.10 * sin(a * 3 + 1) + 0.06 * sin(a * 5) }); Y.dye = 1; [[0, -0.1, 3.4, 0.62, 0.03, -0.02], [0.75, 0.25, 2.1, 0.46, 0.30, 0.06], [-0.75, 0.15, 2.5, 0.44, -0.24, 0.05], [0.15, 0.85, 1.4, 0.40, 0.05, 0.36], [0.30, -0.85, 1.8, 0.42, 0.10, -0.28], [-0.65, 0.95, 0.75, 0.26, -0.25, 0.30], [1.15, -0.55, 0.85, 0.28, 0.42, -0.2], [-0.95, -0.75, 1.0, 0.30, -0.4, -0.3]].forEach((q, k) => prism(Y, ...q, k % 3 ? [0.9, 0.9, 0.95] : WHITE, k * 0.7)); Y.dye = 0;
    Y.fine = true; for (let k = 0; k < 7; k++) { const a = k * 0.95 + 0.4; Y.ball(sin(a) * 1.75, 0.02, cos(a) * 1.75, 0.16 + 0.05 * (k % 3), C.ROCK, M.STONE, { n: 6, m: 4 }); } Y.fine = false;
  } });
})();
/* ===== the village: ways, the garden, and what belongs to the land ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, v3 = SPK.v3, { M, A, TAU, lerp } = V, C = V.INK, PI = Math.PI, W1 = [1, 1, 1], mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const SOIL = [0.115, 0.070, 0.038], STEM = [0.10, 0.24, 0.035], PETAL = [[0.96, 0.22, 0.36], [0.98, 0.72, 0.06], [0.86, 0.06, 0.045], [0.36, 0.17, 0.86], [0.92, 0.90, 0.84], [0.98, 0.36, 0.05]], YOLK = [0.98, 0.60, 0.05], ICE = [0.95, 0.90, 0.74];

  /* ---------- shapes that are used again and again ---------- */
  /* a ball with an uneven outline: crowns of trees, bushes, boulders. o: { n, m, sy, sz, rough, seed, lo: how dark underneath, spot: how much its colour varies, puff: made of little cushions, like leaves in bunches (n even) } */
  function blob(Y, x, y, z, r, col, stuff, o) {
    o = o || {}; const n = o.n || 11, m = o.m || 7, s = o.seed || 0, k = o.rough === undefined ? 0.13 : o.rough, lo = o.lo === undefined ? 0.5 : o.lo, spot = o.spot === undefined ? 0.16 : o.spot;
    const P = o.puff || 0, D = P ? V.dice(Math.round(s * 100) + 7) : null, H = P ? Array.from({ length: n * (m + 1) }, () => D(0.4, 1)) : null;
    return Y.sheet(n, m, (u, v, i, j) => { const e = P && j && j < m ? H[(i % n) + n * j] * ((i + j) % 2 ? 1 : -1) : 0, b = -PI / 2 + PI * v, a = u * TAU, c = Math.cos(b), dx = Math.sin(a) * c, dy = Math.sin(b), dz = Math.cos(a) * c, w = Math.sin(dx * 3.3 + s) * Math.sin(dy * 3.1 + s * 2.3) + 0.8 * Math.sin(dz * 4.4 + s * 3.7 + dx * 2.2), q = r * (1 + k * w + P * e), t = 1 + e * P * 1.5 + spot * Math.sin(dx * 5 + s * 5 + dy * 3) * Math.cos(dz * 4 + s); return [x + dx * q, y + dy * q * (o.sy || 1), z + dz * q * (o.sz || 1), col[0] * t, col[1] * t, col[2] * t, stuff, u * 3, v * 2, lerp(lo, 1, 0.5 + 0.5 * dy) * (1 + Math.min(e, 0) * P * 3)]; }, true);
  }
  /* a round thing that looks towards n: flowers, lily pads, eyes. rows: [radius, how far forward, shade, colour] from the outside in; shape(angle, row) -> factor */
  function face(Y, c, n, rows, N, col, stuff, shape, turn) {
    n = v3.norm(n); let e = v3.cross(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n); e = v3.norm(e); const f = v3.cross(n, e);   // (e to the right, f up, n at you)
    return Y.sheet(N, rows.length - 1, (u, v, i, j) => { const R = rows[j], a = u * TAU, r = R[0] * (shape ? shape(a, j) : 1), b = a + (turn || 0), x = Math.cos(b) * r, y = Math.sin(b) * r, k = R[3] || col; return [c[0] + e[0] * x + f[0] * y + n[0] * R[1], c[1] + e[1] * x + f[1] * y + n[1] * R[1], c[2] + e[2] * x + f[2] * y + n[2] * R[1], k[0], k[1], k[2], stuff, u, v, R[2]]; }, true);
  }
  const five_ = k => (a, j) => (j ? 1 : Math.cos(a * k + PI / 3) > 0 ? 1 : 0.64);   // (three points to a petal: broad, with a notch between two)
  /* an open flower: petals (in the chosen colour, or in one of their own) and a yellow middle */
  function flower(Y, c, n, r, col, o) { o = o || {}; const k = o.k || 5, d = Y.dye; if (!col) { Y.dye = 1; col = o.pale ? [0.98, 0.98, 0.98] : W1; } face(Y, c, n, [[r, 0.02, 1], [r * 0.30, -r * 0.16, 0.62]], k * 3, col, M.PAINT, five_(k)); Y.dye = 0; n = v3.norm(n); face(Y, [c[0] - n[0] * r * 0.12, c[1] - n[1] * r * 0.12, c[2] - n[2] * r * 0.12], n, [[r * 0.34, 0, 0.8], [r * 0.26, r * 0.20, 1], [0, r * 0.27, 1]], 6, o.mid || YOLK, M.PAINT); Y.dye = d; }
  const star = a => 0.70 + 0.30 * Math.cos(a * 5);
  /* a blade or a leaf: from p, as long as l, bent over towards (dx, dz) */
  function blade(Y, x, y, z, l, w, dx, dz, col, o) { o = o || {}; const n = o.n || 3, bend = o.bend === undefined ? 0.5 : o.bend, h = Math.hypot(dx, dz) || 1, X = dx / h, Z = dz / h; return Y.sheet(1, n, (u, v, i, j) => { const t = j / n, e = (i - 0.5) * w * (o.leaf ? Math.sin(PI * Math.min(0.08 + t * 0.92, 1)) + 0.02 : 1 - t * t * 0.94), s = l * bend * t * t; return [x + X * s + Z * e, y + l * t * (1 - 0.35 * bend * t) - (o.drop || 0) * t * t, z + Z * s - X * e, col[0], col[1], col[2], M.LEAF, u, t * 2, lerp(o.lo || 0.45, 1, t)]; }); }
  /* a flat stone or a boulder that goes into the ground */
  function slab(Y, x, z, r, h, col, seed, o) { o = o || {}; const b = a => 1 + 0.13 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 3 + seed * 2.1); return Y.wheel([[r * 0.96, o.low || -1.2, 0.5], [r, h - 0.10, 0.85], [r * 0.90, h, 1], [0, h + 0.05, 1]], o.n || 9, col, M.STONE, 3, 1, { x, z, bend: b }); }
  /* a board that stands up with a pointed top; front towards +z */
  function picket(Y, x, z, w, d, y0, y1, tip, col) { const P = (s, t) => (t < 1 ? [s * w / 2, y0] : t < 2 ? [s * w / 2, y1] : [s * 0.03, y1 + tip]); for (const f of [1, -1]) Y.sheet(1, 2, (u, v, i, j) => { const p = P((i * 2 - 1) * f, j); return [x + p[0], p[1], z + f * d / 2, col[0], col[1], col[2], M.PAINT, u, v, j ? 1 : 0.6]; }); for (const f of [1, -1]) Y.sheet(1, 2, (u, v, i, j) => { const p = P(f, j); return [x + p[0], p[1], z - (i - 0.5) * d * f, col[0], col[1], col[2], M.PAINT, u, v, j ? 0.9 : 0.5]; }); }
  /* a bird on the water, made round (x, z), looking along yaw. big: about 1 */
  function duck(Y, x, y, z, yaw, k, body, head, o) {
    o = o || {}; const at = Y.at(x, y, z, yaw, k); Y.sheet(8, 5, (u, v) => { const b = -PI / 2 + PI * v, a = u * TAU, c = Math.cos(b), dx = Math.sin(a) * c, dy = Math.sin(b), dz = Math.cos(a) * c, tail = Math.max(-dz - 0.45, 0); return [dx * 0.44 * (1 - tail * 0.7), 0.16 + dy * 0.36 + tail * 0.52, dz * 0.72, body[0], body[1], body[2], M.PAINT, u, v, lerp(0.55, 1, 0.5 + 0.5 * dy)]; }, true);
    for (const s of [-1, 1]) Y.ball(s * 0.36, 0.26, -0.10, 0.30, o.wing || mul(body, 0.86), M.PAINT, { n: 5, m: 3, sy: 0.62, sz: 1.45 });
    Y.rod([[0, 0.34, 0.42], [0, 0.62, 0.52], [0, 0.80, 0.54]], 6, t => 0.21 - 0.05 * t, o.neck || head, M.PAINT); Y.ball(0, 0.92, 0.58, 0.27, head, M.PAINT, { n: 7, m: 4 });
    Y.sheet(5, 2, (u, v, i, j) => { const a = u * TAU, r = [0.14, 0.15, 0.02][j]; return [Math.cos(a) * r, 0.88 + Math.sin(a) * r * (j ? 0.35 : 0.7), 0.76 + [0, 0.22, 0.32][j], 0.98, 0.38, 0.03, M.PAINT, u, v, 1]; }, true);
    for (const s of [-1, 1]) face(Y, [s * 0.215, 0.99, 0.715], [s, 0.25, 0.8], [[0.062, 0, 1], [0, 0.03, 1]], 4, [0.01, 0.01, 0.012], M.SHINY); at.at(0, 0, 0);
  }
  /* a lily pad with its notch; and a water lily in the chosen colour */
  function pad(Y, x, y, z, r, turn) { face(Y, [x, y, z], [0, 1, 0], [[r, 0.03, 0.9], [r * 0.9, 0.01, 1], [0, 0, 0.8]], 12, [0.085, 0.235, 0.050], M.SHINY, (a, j) => (Math.abs(((a - turn) % TAU + TAU) % TAU - PI) > PI - 0.28 && j < 2 ? 0.25 : 1)); }
  function lily(Y, x, y, z, r) { Y.dye = 1; for (let q = 0; q < 2; q++) { const n = 7, k = q ? 0.68 : 1; face(Y, [x, y, z], [0, 1, 0], [[r * k, r * (q ? 0.62 : 0.30), 1], [r * 0.55 * k, r * 0.10, 0.8], [0, 0, 0.55]], n * 2, q ? [0.98, 0.98, 0.98] : [0.86, 0.86, 0.86], M.PAINT, (a, j) => (j ? 1 : 0.62 + 0.38 * Math.cos(a * n + q * 3))); } Y.dye = 0; Y.ball(x, y + r * 0.16, z, r * 0.2, YOLK, M.PAINT, { n: 6, m: 3 }); }
  const cattail = (Y, x, z, h, lx, lz, low) => { const P = V.smooth([[x, low, z], [x + lx * 0.3, h * 0.55, z + lz * 0.3], [x + lx, h, z + lz]], 4), e = P[4], d = v3.norm(v3.sub(P[4], P[3])), q = k => [e[0] + d[0] * k, e[1] + d[1] * k, e[2] + d[2] * k]; Y.rod(P, 4, 0.045, STEM, M.LEAF); Y.rod([q(-0.04), q(0.04), q(0.62), q(0.70)], 6, t => (t < 0.1 || t > 0.95 ? 0.05 : 0.135), [0.20, 0.085, 0.035], M.WEAVE === 1 ? M.LEAF : 0); Y.rod([q(0.68), q(0.95)], 3, 0.022, C.HAY, M.STRAW); };

  /* ---------- ways ---------- */
  /* the bridge. It is as long as the water is wide: both edges of every plank have their own pin, so planks grow broader and the gaps between them stay as they are */
  const BL = 4, rise = x => 0.24 + 1.05 * (1 - (x / BL) * (x / BL)), BW = 1.55;
  /* something that runs along the whole bridge (beam, rail, rope): y(x), z; w, h thick */
  function along(Y, n, y, z, h, w, col, stuff, sides, shade) { const N = sides || 4; Y.sheet(N, n, (u, v, i, j) => { const x = Math.round((-BL + 2 * BL * j / n) * 8) / 8, q = -((i % N) + 0.5) / N * TAU; Y.pin = [x, 0, 0]; return [x, y(x) + Math.sin(q) * h, z + Math.cos(q) * w, col[0], col[1], col[2], stuff, i / N, x, (shade || 1) * (Math.sin(q) < -0.1 ? 0.7 : 1)]; }, true); Y.pin = [0, 0, 0]; }
  V.kind('bridge', { code: 30, mow: 2, chest: 'way', name: 'Bridge', r: 4, long: 8, top: 3, hues: [V.PAINTS[0], V.PAINTS[4], V.PAINTS[1], V.PAINTS[8], V.PAINTS[5], V.PAINTS[3], V.PAINTS[6]], glow: [-4, 4].map(x => [x, 2.55, BW, 1.5, C.WARM, 0.4]).concat([-4, 4].map(x => [x, 2.55, -BW, 1.5, C.WARM, 0.4])), make(Y) {
    const D = V.dice(30), n = 32, w = 2 * BL / n; for (let k = 0; k < n; k++) {
      const a = -BL + k * w, b = a + w, g = 0.022, up = D(0, 0.035), t = D(0.74, 1.2), c = [C.PLANK[0] * t, C.PLANK[1] * t, C.PLANK[2] * t * D(0.9, 1.15)], l = BW + D(0.02, 0.18), r = BW + D(0.02, 0.18), s = D(0, 9);
      const q = (e, z, y, u, v, sh) => { Y.pin = [e ? b : a, 0, 0]; return [e ? b - g : a + g, rise(e ? b : a) + up + y, z, c[0], c[1], c[2], M.WOOD, u + s, v + s, sh]; };
      Y.sheet(1, 1, (u, v, i, j) => q(i, j ? -l : r, 0, i * w * 1.6, j * 3, 1)); Y.sheet(1, 1, (u, v, i, j) => q(i, r, j ? 0 : -0.16, i * w, j * 0.1, j ? 0.9 : 0.55)); Y.sheet(1, 1, (u, v, i, j) => q(1 - i, -l, j ? 0 : -0.16, i * w, j * 0.1, j ? 0.9 : 0.55));
    }
    for (const d of [1, -1]) Y.sheet(16, 1, (u, v, i, j) => { const x = -BL + i * 0.5; Y.pin = [x, 0, 0]; return [x, rise(x) - (d > 0 ? 0.07 : 0.2), (j ? -1 : 1) * d * BW, 0.07, 0.045, 0.026, M.WOOD, x, v, 0.5]; }); Y.pin = [0, 0, 0];
    for (const s of [-1, 1]) {
      along(Y, 16, x => rise(x) - 0.26, s * (BW - 0.12), 0.20, 0.15, C.BARK, M.WOOD); Y.dye = 1; along(Y, 16, x => rise(x) + 1.42, s * BW, 0.105, 0.125, W1, M.PAINT, 6); Y.dye = 0;
      const P = [-4, -2.625, -1.375, 0, 1.375, 2.625, 4]; P.forEach((x, i) => { const end = i === 0 || i === 6, y = rise(x); Y.pin = [x, 0, 0]; Y.dye = 1; Y.wheel(end ? [[0.17, y - 1.4, 0.6], [0.17, y + 1.68, 1], [0.23, y + 1.72, 1], [0.20, y + 1.84, 1], [0, y + 1.86, 1]] : [[0.10, y - 0.1, 0.6], [0.10, y + 1.52, 1], [0.16, y + 1.60, 1], [0, y + 1.74, 1]], end ? 8 : 6, W1, M.PAINT, 1, 1, { x, z: s * BW }); Y.dye = 0; });
      /* a rope swings from post to post */
      for (let i = 0; i < 6; i++) { const a = P[i], b = P[i + 1], N = 4, f = t => rise(lerp(a, b, t)) + 0.86 - 0.24 * 4 * t * (1 - t); Y.sheet(3, N, (u, v, k, j) => { const x = Math.round(lerp(a, b, j / N) * 8) / 8, q = -(k % 3) / 3 * TAU; Y.pin = [x, 0, 0]; return [x, f(j / N) + Math.sin(q) * 0.05, s * BW + Math.cos(q) * 0.05, 0.46, 0.34, 0.18, M.STRAW, u, x, 1]; }, true); }
      /* little lanterns on the four posts at the ends */
      for (const x of [-4, 4]) { Y.pin = [x, 0, 0]; const y = rise(x) + 1.86; Y.wheel([[0.12, y, 0.8], [0.25, y + 0.12, 1], [0.27, y + 0.32, 1], [0.13, y + 0.5, 1]], 7, C.WARM, M.LAMP, 4, 1, { x, z: s * BW }); Y.wheel([[0.32, y + 0.46, 0.7], [0.12, y + 0.62, 1], [0, y + 0.74, 1]], 6, C.BARK, M.WOOD, 1, 1, { x, z: s * BW }); }
    }
    for (const x of [-2.75, -1.25, 1.25, 2.75]) { Y.pin = [x, 0, 0]; const y = rise(x) - 0.3; for (const s of [-1, 1]) Y.rod([[x, -5, s * (BW + 0.18)], [x, y, s * (BW - 0.22)]], 6, 0.17, C.BARK, M.WOOD); Y.rod([[x, y - 0.12, -BW - 0.1], [x, y - 0.12, BW + 0.1]], 5, 0.14, C.BARK, M.WOOD); }
    Y.move();
  } });
  V.kind('stones', { code: 31, mow: 1.2, chest: 'way', name: 'Stones', r: 3.2, top: 0.4, flat: true, lies: true, tilt: 1, row: 7, noShade: true, hues: [[0.56, 0.52, 0.46], [0.74, 0.56, 0.34], [0.62, 0.32, 0.24], [0.30, 0.42, 0.54], [0.84, 0.82, 0.76]], make(Y) { const D = V.dice(4); Y.dye = 1; [[-2.8, 0.25, 0.78], [-1.4, -0.42, 0.66], [0.05, 0.28, 0.82], [1.45, -0.30, 0.68], [2.8, 0.22, 0.76]].forEach((p, i) => slab(Y, p[0], p[1], p[2], 0.17, mul(W1, D(0.8, 1)), i * 1.7, { n: 10 })); Y.dye = 0; Y.fine = true; [[-2.1, 0.75], [-0.6, 0.95], [0.75, -0.6], [2.1, 0.7]].forEach((p, i) => { for (let k = 0; k < 3; k++) blade(Y, p[0] + k * 0.1, -0.05, p[1], 0.5, 0.13, Math.sin(k * 2.2 + i), Math.cos(k * 2.2 + i), STEM); }); Y.fine = false; } });
  V.kind('planks', { code: 32, mow: 1.9, chest: 'way', name: 'Planks', r: 2.2, top: 0.4, flat: true, lies: true, tilt: 1, row: 4, hues: [[0.44, 0.28, 0.15], [0.62, 0.46, 0.28], [0.24, 0.15, 0.09], [0.56, 0.54, 0.50], [0.50, 0.16, 0.09], [0.12, 0.34, 0.38]], make(Y) {
    const D = V.dice(9), n = 8, w = 4 / n; Y.dye = 1; for (let k = 0; k < n; k++) { const x = -2 + (k + 0.5) * w; Y.box(x, 0.10 + D(0, 0.03), D(-0.08, 0.08), w - 0.05, 0.16, 2.9 + D(-0.1, 0.2), mul(W1, D(0.72, 1)), M.WOOD, { round: 0.03 }); } Y.dye = 0; for (const s of [-1, 1]) { Y.box(0, -0.14, s * 1.05, 4, 0.24, 0.24, C.BARK, M.WOOD, { round: 0.02 }); for (const x of [-1, 1]) Y.rod([[x, -4.2, s * 1.22], [x, 0.42, s * 1.22]], 6, 0.12, C.BARK, M.WOOD); }
  } });
  V.kind('fence', { code: 33, chest: 'way', name: 'Fence', r: 1.9, top: 2, tilt: 1, row: 4, hues: [V.PAINTS[8], V.PAINTS[0], V.PAINTS[2], V.PAINTS[4], V.PAINTS[5], V.PAINTS[7], [0.42, 0.27, 0.14]], make(Y) {
    const D = V.dice(12); Y.dye = 1; for (let k = 0; k < 5; k++) picket(Y, -1.6 + k * 0.8, 0.06, 0.50, 0.13, -1.2, 1.42 + 0.16 * Math.cos((k - 2) * 1.4), 0.32, mul(W1, D(0.88, 1))); for (const y of [0.40, 1.08]) Y.box(0, y, -0.09, 4, 0.18, 0.12, mul(W1, 0.8), M.PAINT, { round: 0.02 }); Y.dye = 0;
    /* a daisy looks through */
    for (const [x, h, c] of [[-1.2, 0.95, ICE], [0.42, 0.72, YOLK]]) { Y.rod([[x, -0.2, 0.32], [x + 0.05, h, 0.40]], 4, 0.035, STEM, M.LEAF); flower(Y, [x + 0.05, h, 0.42], [0.1, 0.8, 0.6], 0.27, c, { mid: c === YOLK ? [0.5, 0.16, 0.03] : YOLK }); } for (let k = 0; k < 5; k++) blade(Y, -1.5 + k * 0.6 + (k % 2) * 0.2, -0.1, 0.25, 0.62, 0.17, Math.sin(k * 2.4), 0.7, STEM);
  } });
  /* flowers grow all over it. A grown dragon fits through */
  V.kind('arch', { code: 34, chest: 'way', name: 'Flower arch', r: 2.9, top: 6.4, hues: [PETAL[0], PETAL[4], PETAL[1], PETAL[3], PETAL[2], PETAL[5]], glow: [[0, 4.25, 0, 1.9, C.WARM, 0.5]], light: [0, 4.2, 0, 11, C.WARM, 0.55], use: [{ do: 'sit', at: [0, 0, 0.4], turn: 0 }], make(Y) {
    const P = t => { const a = PI * t, k = Math.pow(Math.abs(Math.cos(a)), 0.55) * Math.sign(Math.cos(a)); return [-2.75 * k, t < 0.02 || t > 0.98 ? -1.2 : 5.65 * Math.pow(Math.sin(a), 0.62), 0]; }, D = V.dice(77);
    for (const z of [-0.5, 0.5]) Y.rod(Array.from({ length: 15 }, (q, i) => { const p = P(i / 14); return [p[0] * 0.90, p[1] * (p[1] > 0 ? 0.965 : 1), z]; }), 5, 0.10, [0.62, 0.52, 0.38], M.WOOD);
    Y.move(A.WIND, [0, 0, 0]); const n = 24; Y.sheet(9, n, (u, v, i, j) => { const t = lerp(0.014, 0.986, j / n), c = P(t), e = P(t + 0.01), f = P(t - 0.01), d = v3.norm([e[0] - f[0], e[1] - f[1], 0]), a = (i % 9) / 9 * TAU, w = (0.47 + 0.13 * Math.sin(j * 1.9) + 0.13 * Math.sin((i % 9) * 2.1 + j * 1.3)) * (j === 0 || j === n ? 0.05 : 1), o = Math.cos(a) * w, z = Math.sin(a) * w * 1.15, out = Math.cos(a) > 0 ? 1 : 0.62, k = 0.9 + 0.25 * Math.sin(j * 2.3 + i * 4); return [c[0] - d[1] * o * 1, c[1] + d[0] * o, z, C.LEAF[0] * k, C.LEAF[1] * k, C.LEAF[2] * k, M.LEAF, u * 3, v * 9, out]; }, true);
    for (let k = 0; k < 24; k++) { const t = lerp(0.04, 0.96, (k + D(0, 0.6)) / 24), c = P(t), l = Math.hypot(c[0], c[1] - 1.6) || 1, s = [1, 0.1, -1][k % 3], q = [c[0] / l, (c[1] - 1.6) / l]; flower(Y, [c[0] + q[0] * (s ? 0.18 : 0.66), c[1] + q[1] * (s ? 0.18 : 0.66), s * 0.74], [q[0] * 0.6, q[1] * 0.6 + 0.15, s], D(0.34, 0.46), k % 4 === 3 ? ICE : null); }
    Y.move(A.SWAY, [0, 5.1, 0]); Y.rod([[0, 5.3, 0], [0, 4.6, 0]], 4, 0.03, C.BARK, M.WOOD); Y.wheel([[0.14, 3.85, 0.8], [0.36, 4.02, 1], [0.40, 4.28, 1], [0.30, 4.52, 1], [0.10, 4.62, 0.8]], 10, C.WARM, M.LAMP, 6, 1); Y.move();
  } });
  /* the jetty: from the land (behind) out over the water (front), with a little boat that rocks */
  V.kind('jetty', { code: 35, chest: 'way', name: 'Jetty', r: 3.8, top: 2.4, lies: true, hues: [V.PAINTS[0], V.PAINTS[4], V.PAINTS[2], V.PAINTS[5], V.PAINTS[1], V.PAINTS[8]], glow: [[1.25, 2.1, 4.0, 1.5, C.WARM, 0.4]], use: [{ do: 'look', at: [0, 0.85, 2.2], turn: 0 }], make(Y) {
    const D = V.dice(35), n = 15; for (let k = 0; k < n; k++) Y.box(D(-0.07, 0.07), 0.68 + D(0, 0.03), -4.1 + k * 0.58, 2.7 + D(0, 0.2), 0.17, 0.53, mul(C.PLANK, D(0.78, 1.2)), M.WOOD, { round: 0.03 }); for (const s of [-1, 1]) { Y.box(s * 1.05, 0.44, -0.05, 0.22, 0.24, 8.4, C.BARK, M.WOOD, { round: 0.02 }); [-3.6, -1.1, 1.5, 4.05].forEach((z, i) => { Y.wheel([[0.19, -4.5, 0.6], [0.18, i === 3 ? 1.75 : 1.15, 1], [0.12, i === 3 ? 1.82 : 1.22, 1], [0, i === 3 ? 1.84 : 1.24, 1]], 7, C.BARK, M.WOOD, 1, 3, { x: s * 1.34, z }); }); }
    Y.rod(V.line([-1.34, 1.55, 4.05], [-1.34, 0.98, 1.5], 5, 0.25), 4, 0.05, C.HAY, M.STRAW); Y.wheel([[0.14, 1.84, 0.8], [0.25, 1.98, 1], [0.26, 2.2, 1], [0.12, 2.38, 1]], 8, C.WARM, M.LAMP, 4, 1, { x: 1.34, z: 4.05 }); Y.wheel([[0.32, 2.34, 0.7], [0, 2.6, 1]], 8, C.BARK, M.WOOD, 1, 1, { x: 1.34, z: 4.05 });
    Y.move(A.NOD, [2.7, 0, 1.4]); const B = (u, k) => { const z = (u - 0.5) * 2, w = 0.86 * Math.pow(Math.max(1 - z * z * z * z, 0), 0.6); return [w * k, z * 1.75, 0.62 + 0.26 * z * z]; };
    for (const s of [1, -1]) for (const inn of [0, 1]) { if (!inn) Y.dye = 1; Y.sheet(8, 3, (u, v, i, j) => { const t = (s > 0) === !inn ? 1 - u : u, k = [0, 0.72, 0.98, 1.06][j] * (inn ? 0.93 : 1), p = B(t, k), h = [-0.28, -0.12, 0.30, 1][j]; return [2.7 + s * p[0], h < 0 ? h + (inn ? 0.1 : 0) : h * p[2], 1.4 + p[1], inn ? 0.34 : 0.96, inn ? 0.22 : 0.96, inn ? 0.12 : 0.96, inn ? M.WOOD : M.PAINT, u * 3, v, inn ? 0.55 + 0.4 * v : 0.6 + 0.4 * v]; }); Y.dye = 0; }
    for (const z of [0.7, 2.0]) Y.box(2.7, 0.30, z, 1.44, 0.09, 0.42, C.PLANK, M.WOOD, { round: 0.02 }); Y.rod([[2.35, 0.46, 0.5], [3.05, 0.60, 2.75]], 5, t => (t > 0.8 ? 0.13 : 0.05), C.CREAM, M.WOOD); Y.move();
  } });
  V.kind('sign', { code: 36, chest: 'way', name: 'Signpost', r: 0.8, top: 4.6, hues: [V.PAINTS[4], V.PAINTS[0], V.PAINTS[2], V.PAINTS[3], V.PAINTS[7], V.PAINTS[5]], use: [{ do: 'look', at: [0, 0, 3.6], turn: PI }], make(Y) {
    Y.rod(V.smooth([[0, -1.2, 0], [0.08, 1.4, 0], [-0.07, 3.0, 0], [0.04, 4.5, 0]], 7), 7, t => 0.24 - 0.07 * t, C.BARK, M.WOOD); blob(Y, 0.04, 4.5, 0, 0.2, C.BARK, M.WOOD, { n: 7, m: 4, rough: 0.05 }); for (let k = 0; k < 5; k++) blob(Y, Math.sin(k * 1.26) * 0.38, 0.02, Math.cos(k * 1.26) * 0.38, 0.24, C.ROCK, M.STONE, { n: 6, m: 4, seed: k });
    /* three boards that point to somewhere: to the fish, to the flowers, to the stars */
    [[3.75, 0.25, 1, [1, 1, 1], 1], [2.85, -0.2, -1, C.CREAM, 0], [1.98, 0.12, 1, [0.62, 0.62, 0.62], 1]].forEach(([y, t, s, c, dye], k) => {
      const z = 0.27, L = 1.62, sh = [[-0.72, -0.30], [L - 0.55, -0.30], [L, 0], [L - 0.55, 0.30], [-0.72, 0.30]], g = (p, zz, sd) => { const x = p[0] * s, yy = p[1]; return [x * Math.cos(t * 0.6) - yy * 0.1 * t, y + yy + x * t * 0.32, z + zz, c[0], c[1], c[2], M.PAINT, x, yy, sd]; };
      Y.dye = dye; for (const f of [1, -1]) Y.sheet(2, 1, (u, v, i, j) => { const q = (s > 0) === (f > 0) ? i : 2 - i, lo = [sh[0], sh[1], sh[2]][q], hi = [sh[4], sh[3], sh[2]][q]; return g(j ? hi : lo, f * 0.06, 1); }); Y.sheet(5, 1, (u, v, i, j) => { const q = sh[(s > 0 ? i : 5 - i) % 5]; return g(q, j ? 0.06 : -0.06, 0.7); }); Y.dye = 0;
      const at = [s * 0.32 * Math.cos(t * 0.6), y + s * 0.32 * t * 0.32, z + 0.075], n = [0, 0, 1]; if (k === 0) face(Y, at, n, [[0.24, 0, 1], [0, 0.05, 1]], 10, YOLK, M.PAINT, star, PI / 2); else if (k === 1) flower(Y, [at[0], at[1], at[2] + 0.02], n, 0.25, PETAL[0]); else { face(Y, at, n, [[0.24, 0, 1], [0, 0.04, 1]], 10, ICE, M.PAINT, a => 0.55 + 0.45 * Math.abs(Math.cos(a))); face(Y, [at[0] - 0.29, at[1], at[2]], n, [[0.15, 0, 1], [0, 0.01, 1]], 6, ICE, M.PAINT, a => 0.6 + 0.4 * Math.cos(a * 3 + PI)); }
    });
    Y.rod([[0.62, -0.1, 0.35], [0.66, 0.62, 0.42]], 4, 0.035, STEM, M.LEAF); flower(Y, [0.66, 0.64, 0.43], [0.2, 0.8, 0.5], 0.26, ICE); for (let k = 0; k < 4; k++) blade(Y, 0.5 + k * 0.07, -0.05, 0.35, 0.6, 0.15, Math.sin(k * 2), Math.cos(k * 2), STEM);
  } });

  /* ---------- the garden ---------- */
  /* a whole cushion of big flowers: one must be able to tell their colour from far above */
  V.kind('flowers', { code: 40, mow: 1.6, chest: 'garden', name: 'Flowers', r: 1.7, top: 1, flat: true, tilt: 1, hues: PETAL, make(Y) {
    const D = V.dice(5); blob(Y, 0, -0.12, 0, 1.55, C.LEAF, M.LEAF, { n: 12, m: 5, sy: 0.30, puff: 0.07, rough: 0.05, lo: 0.4 }); Y.move(A.WIND, [0, 0, 0]);
    for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.40 * Math.sqrt(k + 0.2), x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.86 - r * 0.24 + D(-0.08, 0.12), w = k % 5 === 3; Y.rod([[x * 0.8, 0.1, z * 0.8], [x, h - 0.03, z]], 3, 0.035, STEM, M.LEAF); flower(Y, [x, h, z], [x * 0.35, 1, z * 0.35 + 0.15], w ? 0.30 : D(0.37, 0.46), w ? ICE : null); }
    Y.fine = true; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.3; blade(Y, Math.sin(a) * 1.25, 0, Math.cos(a) * 1.25, 0.75, 0.2, Math.sin(a), Math.cos(a), STEM, { bend: 0.8 }); } Y.fine = false; Y.move();
  } });
  V.kind('sunflower', { code: 41, chest: 'garden', name: 'Sunflower', r: 0.9, top: 5, hues: [[1.0, 0.66, 0.03], [0.98, 0.34, 0.03], [0.72, 0.09, 0.03], [0.96, 0.88, 0.52], [0.94, 0.34, 0.50]], make(Y) {
    const one = (x, z, h, r, smile) => { Y.move(A.NOD, [x, 0, z]); const P = V.smooth([[x, -1.2, z], [x + 0.1, h * 0.4, z - 0.12], [x, h * 0.86, z], [x, h, z + 0.12 * r]], 6), c = [x, h, z + 0.22 * r], n = v3.norm([0, 0.42, 1]), N = 15; Y.rod(P, 6, t => (0.13 - 0.04 * t) * (0.6 + 0.4 * r), STEM, M.LEAF);
      for (let k = 0; k < (smile ? 4 : 2); k++) blade(Y, x, h * (0.16 + k * 0.15), z, 1.35 * r, 0.78 * r, (k % 2 ? -1 : 1), 0.45, mul(STEM, 0.95), { leaf: true, bend: 0.95, drop: 0.35, lo: 0.8, n: 4 });
      Y.dye = 1; face(Y, c, n, [[0, -0.16 * r, 0.5], [0.62 * r, -0.10 * r, 0.6], [1.12 * r, 0.10 * r, 0.9], [0.5 * r, 0.06 * r, 0.75]], N * 2, W1, M.PAINT, (a, j) => (j === 2 ? 0.86 + 0.14 * Math.cos(a * N) : 1)); face(Y, [c[0], c[1] + n[1] * 0.05, c[2] + n[2] * 0.05], n, [[0.93 * r, 0.16 * r, 1], [0.45 * r, 0.08 * r, 0.7]], N * 2, mul(W1, 0.9), M.PAINT, (a, j) => (j ? 1 : 0.84 - 0.16 * Math.cos(a * N))); Y.dye = 0;
      face(Y, [c[0] + n[0] * 0.08, c[1] + n[1] * 0.1, c[2] + n[2] * 0.1], n, [[0.56 * r, 0, 0.7], [0.50 * r, 0.14 * r, 0.95], [0, 0.20 * r, 1]], 14, [0.20, 0.085, 0.025], M.STRAW);
      if (smile) { const e = [1, 0, 0], f = v3.cross(n, e), o = (a, b, d) => [c[0] + e[0] * a + f[0] * b + n[0] * d, c[1] + e[1] * a + f[1] * b + n[1] * d + 0.0, c[2] + e[2] * a + f[2] * b + n[2] * d]; for (const s of [-1, 1]) { face(Y, o(s * 0.2 * r, 0.13 * r, 0.27 * r), n, [[0.105 * r, 0, 1], [0, 0.04, 1]], 8, ICE, M.SHINY); face(Y, o(s * 0.19 * r, 0.12 * r, 0.32 * r), n, [[0.055 * r, 0, 1], [0, 0.03, 1]], 6, [0.01, 0.01, 0.01], M.SHINY); } Y.rod([-1, -0.5, 0, 0.5, 1].map(q => o(q * 0.24 * r, (-0.10 - 0.13 * (1 - q * q)) * r, 0.29 * r)), 4, 0.035 * r, [0.80, 0.22, 0.08], M.PAINT); } };
    one(0, 0, 4.1, 1.02, true); one(-0.62, -0.35, 2.7, 0.62, false); Y.move();
  } });
  V.kind('mushroom', { code: 42, chest: 'garden', name: 'Mushroom', r: 1.9, top: 4.2, hues: [V.PAINTS[0], V.PAINTS[1], V.PAINTS[6], V.PAINTS[5], V.PAINTS[4], V.PAINTS[7], V.PAINTS[2]], make(Y) {
    const D = V.dice(42), cap = (x, z, h, r, dots) => { const cy = h - r * 0.62, L = y => [0.12 * Math.sin(y * 1.1) * r * 0.5, 0], f = t => [Math.pow(1 - t, 0.52) * r, cy + r * 0.66 * Math.pow(t, 0.8)], prof = [[r * 0.24, cy - r * 0.02, 0.45], [r * 0.90, cy - r * 0.14, 0.62], [r * 1.0, cy - r * 0.10, 0.85]].concat([0.02, 0.2, 0.42, 0.65, 0.86, 1].map(t => [f(t)[0], f(t)[1], 0.9 + 0.1 * t])); Y.wheel([[r * 0.42, -1.2, 0.5], [r * 0.36, 0.1, 0.75], [r * 0.24, h * 0.35, 1], [r * 0.25, cy, 0.7]], 10, C.CREAM, M.PAINT, 3, 2, { x, z }); Y.wheel([[r * 0.27, cy - r * 0.42, 0.7], [r * 0.40, cy - r * 0.44, 0.9], [r * 0.24, cy - r * 0.24, 1]], 10, ICE, M.PAINT, 1, 1, { x, z, bend: (a, y) => 1 + 0.07 * Math.sin(a * 5) });
      Y.wheel(prof.slice(0, 3), dots > 9 ? 18 : 12, C.CREAM, M.PAINT, 9, 1, { x, z }); Y.dye = 1; Y.wheel(prof.slice(2), dots > 9 ? 18 : 12, W1, M.PAINT, 3, 2, { x, z }); Y.dye = 0; for (let k = 0; k < dots; k++) { const t = k ? 0.22 + 0.5 * ((k * 0.382) % 1) : 0.97, a = k * 2.4 + 0.4, q = f(t), e = f(Math.min(t + 0.03, 1)), g = f(t - 0.03), nn = v3.norm([e[1] - g[1], g[0] - e[0]]), R = r * D(0.12, 0.21), n = [Math.sin(a) * nn[0], Math.max(nn[1], 0.2), Math.cos(a) * nn[0]]; face(Y, [x + Math.sin(a) * q[0], q[1], z + Math.cos(a) * q[0]], n, [[R, -0.04, 0.85], [R * 0.86, 0.035 * r, 1], [0, 0.05 * r, 1]], 9, ICE, M.PAINT); } };
    cap(0, 0, 3.9, 1.95, 11); cap(1.45, 1.0, 1.55, 0.72, 5); cap(-1.35, 0.95, 1.0, 0.5, 4);
    /* a snail on its way up */
    Y.at(0.75, 3.18, 1.28, 0.5, 1); Y.ball(0, 0.30, -0.06, 0.32, [0.95, 0.56, 0.10], M.PAINT, { n: 9, m: 6, sz: 1, sy: 1 }); Y.rod([[0, 0.03, -0.48], [0, 0.08, 0.05], [0, 0.14, 0.38], [0, 0.34, 0.50]], 6, t => (t < 0.1 ? 0.03 : 0.12), [0.90, 0.72, 0.44], M.PAINT); for (const q of [-1, 1]) { Y.rod([[q * 0.05, 0.38, 0.50], [q * 0.12, 0.62, 0.60]], 3, 0.022, [0.90, 0.72, 0.44], M.PAINT); Y.ball(q * 0.12, 0.64, 0.60, 0.05, [0.02, 0.02, 0.02], M.SHINY, { n: 5, m: 3 }); } Y.at(0, 0, 0);
    for (let k = 0; k < 7; k++) { const a = k * 0.9; blade(Y, Math.sin(a) * 0.85, -0.05, Math.cos(a) * 0.85, 0.8, 0.2, Math.sin(a), Math.cos(a), STEM); }
  } });
  /* a tree in bloom. Its crown takes the chosen colour: pink, white, and those of autumn */
  const BLOOM = [[0.96, 0.38, 0.47], [0.95, 0.84, 0.76], [0.95, 0.42, 0.05], [0.78, 0.10, 0.04], [0.95, 0.66, 0.08], [0.24, 0.42, 0.07], [0.56, 0.32, 0.80]];
  V.kind('blossom', { code: 43, chest: 'garden', name: 'Blossom tree', r: 2.6, top: 9, hues: BLOOM, use: [{ do: 'sleep', at: [0.4, 0, 4.6], turn: 0.5 }], make(Y) {
    const D = V.dice(43), B = [0.20, 0.125, 0.085]; Y.wheel([[0.95, -1.2, 0.5], [0.72, 0, 0.7], [0.48, 0.6, 0.9]], 9, B, M.WOOD, 2, 1, { bend: a => 1 + 0.18 * Math.sin(a * 4) }); Y.rod(V.smooth([[0, 0.4, 0], [0.30, 1.8, 0.05], [0.05, 3.3, 0], [-0.10, 5.2, 0]], 8), 8, t => 0.50 - 0.28 * t, B, M.WOOD); for (const p of [[[0.12, 2.6, 0], [1.1, 3.8, 0.4], [1.9, 4.8, 0.6]], [[0.1, 3.0, 0], [-1.2, 4.0, 0.3], [-2.0, 4.9, 0.2]], [[0.05, 3.2, 0], [0.2, 4.2, -1.0], [0.2, 5.2, -1.6]]]) Y.rod(V.smooth(p, 4), 6, t => 0.24 - 0.12 * t, B, M.WOOD);
    Y.dye = 1; Y.move(A.WIND, [0, 0, 0]); const L = [[0, 6.95, 0, 1.9, 0], [1.85, 5.65, 0.65, 1.5, 1], [-1.85, 5.75, 0.45, 1.6, 2], [0.35, 5.55, -1.6, 1.55, 3], [0.1, 5.2, 1.65, 1.28, 4], [-0.95, 7.7, -0.5, 1.1, 5], [1.35, 7.25, -0.45, 1.15, 6]]; L.forEach(b => { const k = 0.80 + 0.03 * b[4] * (b[4] % 2 ? 1 : 0.4) + (b[1] - 5) * 0.05; blob(Y, b[0], b[1], b[2], b[3], mul(W1, Math.min(k, 0.98)), M.LEAF, { n: 12, m: 7, puff: 0.085, sy: 0.84, rough: 0.08, seed: b[4] * 1.7 + 0.6, lo: 0.42 }); });
    /* single blossoms that stand out from it, seen when one comes near */
    for (let k = 0, m = 0; k < 120 && m < 34; k++) { const b = L[Math.floor(D(0, 6.99))], a = D(0, TAU), t = D(-0.5, 0.97), s = Math.sqrt(1 - t * t), q = [Math.sin(a) * s, t, Math.cos(a) * s], c = [b[0] + q[0] * b[3] * 1.09, b[1] + q[1] * b[3] * 0.93, b[2] + q[2] * b[3] * 1.09]; if (L.some(e => e !== b && Math.hypot(c[0] - e[0], (c[1] - e[1]) / 0.84, c[2] - e[2]) < e[3] * 1.05)) continue; m++; face(Y, c, q, [[D(0.24, 0.36), 0.05, 1], [0, -0.08, 0.8]], 10, W1, M.LEAF, a2 => 0.74 + 0.26 * Math.cos(a2 * 5)); }
    /* petals on the grass */
    Y.move(); Y.fine = true; for (let k = 0; k < 12; k++) { const a = k * 2.4, r = 1.0 + 0.55 * Math.sqrt(k); face(Y, [Math.sin(a) * r, 0.10, Math.cos(a) * r], [D(-0.2, 0.2), 1, D(-0.2, 0.2)], [[D(0.12, 0.2), 0, 1], [0, 0.02, 1]], 5, W1, M.PAINT); } Y.fine = false; Y.dye = 0;
    /* somebody lives here: a little house on a string */
    Y.move(A.SWAY, [1.75, 4.6, 1.2]); Y.rod([[1.75, 4.7, 1.2], [1.75, 3.7, 1.2]], 3, 0.03, C.HAY, M.STRAW); Y.box(1.75, 2.95, 1.2, 0.62, 0.58, 0.56, [0.10, 0.38, 0.44], M.PAINT); for (const s of [-1, 1]) Y.sheet(1, 1, (u, v, i, j) => { return [1.75 + s * (j ? 0 : 0.46), j ? 3.86 : 3.44, 1.2 + s * (0.42 - 0.84 * i), 0.80, 0.12, 0.06, M.CLOTH, u, v, 1]; }); face(Y, [1.75, 3.26, 1.485], [0, 0, 1], [[0.15, 0, 1], [0, 0.005, 1]], 8, [0.02, 0.012, 0.01], M.PAINT); Y.move();
  } });
  /* a fir with little lamps in it: the lamps are lit at dusk */
  const firs = []; for (let k = 0; k < 15; k++) firs.push([k * 2.4 + 0.3, 1.75 + 5.1 * (k + 0.5) / 15, k % 5]);
  const firR = y => { const T = [[1.1, 2.55, 1.95], [2.75, 2.10, 1.75], [4.25, 1.60, 1.55], [5.6, 1.08, 1.5]]; let r = 0; for (const q of T) if (y >= q[0] && y < q[0] + q[2]) r = Math.max(r, q[1] * (1 - 0.72 * (y - q[0]) / q[2])); return r; }, LAMPS = [[1.0, 0.13, 0.05], [1.0, 0.62, 0.10], [0.10, 0.45, 1.0], [0.98, 0.17, 0.42], [0.10, 0.80, 0.42]];
  V.kind('fir', { code: 44, chest: 'garden', name: 'Fir tree', r: 2.2, top: 8, hues: [[0.075, 0.185, 0.045], [0.045, 0.165, 0.125], [0.20, 0.27, 0.05], [0.62, 0.70, 0.74]], glow: firs.filter((q, i) => i % 2 === 0).map(q => { const r = firR(q[1]) + 0.05; return [Math.sin(q[0]) * r, q[1], Math.cos(q[0]) * r, 0.75, LAMPS[q[2]], 0.3, 0, 0.5]; }).concat([[0, 7.75, 0, 1.6, C.GOLD, 0.3, 0, 0.5]]), light: [0, 4, 0, 10, [1, 0.6, 0.3], 0.35], make(Y) {
    Y.wheel([[0.42, -1.2, 0.5], [0.34, 0.4, 0.8], [0.26, 1.5, 0.5]], 8, C.BARK, M.WOOD, 1, 1); Y.dye = 1; Y.move(A.WIND, [0, 0, 0]);
    [[1.1, 2.55, 1.95], [2.75, 2.10, 1.75], [4.25, 1.60, 1.55], [5.6, 1.08, 1.5]].forEach(([y, r, h], k) => { const n = 18 - k * 2, z = (a, w) => 1 + w * Math.cos(a * (n / 2)) + 0.05 * Math.sin(a * 2 + k); Y.sheet(n, 4, (u, v, i, j) => { const a = u * TAU + k * 0.5, R = [0.12, 0.86, 1, 0.60, 0.10][j], H = [0.42, 0.06, -0.10, 0.42, 1][j], w = [0, 0.05, 0.13, 0.05, 0][j], q = r * R * z(a, w), t = [0.6, 0.7, 1.0, 0.88, 1][j], b = 0.92 + 0.08 * Math.sin(i * 2.6 + k); return [Math.sin(a) * q + 0.05 * k, y + h * H + (j === 2 ? 0.10 * Math.cos(a * n / 2) * -1 : 0), Math.cos(a) * q, t * b, t * b, t * b, M.LEAF, u * 3, v * 2, [0.25, 0.4, 0.85, 0.75, 0.85][j]]; }, true); });
    Y.dye = 0; for (const q of firs) { const r = firR(q[1]) + 0.05; Y.ball(Math.sin(q[0]) * r + 0.08, q[1], Math.cos(q[0]) * r, 0.155, LAMPS[q[2]], M.LAMP, { n: 6, m: 4, ru: 0, rv: 0 }); } for (const f of [1, -1]) face(Y, [0.15, 7.5, 0], [0, 0, f], [[0.66, 0, 1], [0, 0.16, 1]], 10, [1.0, 0.62, 0.07], M.LAMP, star, PI / 2); Y.move();
  } });
  V.kind('berries', { code: 45, chest: 'garden', name: 'Berry bush', r: 1.5, top: 2, hues: [[0.82, 0.03, 0.04], [0.10, 0.13, 0.72], [0.95, 0.42, 0.03], [0.46, 0.05, 0.50], [0.94, 0.30, 0.46], [0.94, 0.72, 0.10]], use: [{ do: 'eat', at: [0, 0, 3.3], turn: PI }], make(Y) {
    const L = [[0, 0.95, 0, 1.12], [0.85, 0.55, 0.35, 0.80], [-0.82, 0.60, 0.30, 0.85], [0.1, 0.55, -0.8, 0.8]], D = V.dice(45); L.forEach((b, i) => blob(Y, b[0], b[1], b[2], b[3], mul(C.LEAF, 0.9 + i * 0.07), M.LEAF, { n: 12, m: 7, puff: 0.10, rough: 0.06, seed: i * 2 + 1, sy: 0.9, lo: 0.4 })); Y.dye = 1; for (let k = 0, m = 0; k < 90 && m < 26; k++) { const b = L[k % 4], a = k * 2.4 + D(0, 1), t = D(-0.05, 0.95), s = Math.sqrt(1 - t * t), r = b[3] * 1.05, c = [b[0] + Math.sin(a) * s * r, b[1] + t * r * 0.9, b[2] + Math.cos(a) * s * r]; if (L.some(e => e !== b && Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) < e[3] * 1.05)) continue; m++; Y.ball(c[0], c[1], c[2], D(0.14, 0.19), W1, M.SHINY, { n: 6, m: 4 }); } Y.dye = 0;
  } });
  V.kind('pumpkin', { code: 46, chest: 'garden', name: 'Pumpkin', r: 1.5, top: 2.4, hues: [[0.95, 0.32, 0.02], [0.96, 0.62, 0.06], [0.86, 0.80, 0.66], [0.26, 0.40, 0.09], [0.78, 0.12, 0.03]], glow: [[0, 0.9, 1.1, 1.5, C.WARM, 0.5]], make(Y) {
    const one = (x, z, r, off) => { Y.dye = 1; const n = 27, prof = []; for (let j = 0; j <= 8; j++) { const b = -PI / 2 + PI * j / 8; prof.push([Math.max(Math.cos(b), 0) * r * (j === 7 ? 0.86 : 1), r * 0.76 * (1 + Math.sin(b)) - 0.12 - (j === 8 ? r * 0.16 : 0), 0.62 + 0.38 * j / 8]); } Y.wheel(prof, n, W1, M.PAINT, 3, 2, { x, z, off, bend: a => 0.95 + 0.075 * Math.cos((a - off) * 9), tint: a => mul(W1, 0.80 + 0.16 * Math.cos((a - off) * 9)) }); Y.dye = 0; const h = r * 1.36 - 0.12; Y.rod(V.smooth([[x, h - 0.06, z], [x + 0.05 * r, h + 0.22 * r, z], [x + 0.28 * r, h + 0.42 * r, z + 0.05]], 4), 6, t => r * (0.15 - 0.06 * t), [0.17, 0.22, 0.05], M.WOOD); };
    one(0, 0, 1.38, 0); one(1.55, 0.85, 0.66, 0.6);
    /* it smiles */
    const R = (a, b) => { const c = Math.cos(b), k = 1.38 * (0.95 + 0.075 * Math.cos(a * 9)) + 0.03; return [Math.sin(a) * c * k, 1.05 * (1 + Math.sin(b)) - 0.12, Math.cos(a) * c * k]; }, P = (a0, b0, w, h, f) => Y.sheet(6, 2, (u, v, i, j) => { const q = f(u, j / 2), p = R(a0 + q[0] * w, b0 + q[1] * h); return [p[0], p[1], p[2], C.WARM[0], C.WARM[1], C.WARM[2], M.LAMP, 9, 0, 1]; }); for (const s of [-1, 1]) P(s * 0.34, 0.22, 0.13, 0.17, (u, v) => { const x = u * 2 - 1; return [x, (v * 2 - 1) * Math.sqrt(Math.max(1 - x * x, 0))]; }); P(0, -0.10, 0.52, 0.2, (u, v) => { const x = u * 2 - 1; return [x, x * x - (1 - v) * 0.75 * (1 - x * x) - 0.2]; });
    Y.rod(V.smooth([[0.2, 0.02, 1.7], [-0.8, 0.10, 1.75], [-1.6, 0.05, 0.9], [-1.75, 0.08, -0.4]], 8), 4, 0.05, STEM, M.LEAF); for (const [x, z, a] of [[-1.1, 1.65, 0.3], [-1.75, 0.2, -1.2], [0.55, 1.75, 0.8]]) face(Y, [x, 0.30, z], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4], [[0.62, -0.08, 1], [0, 0.03, 0.7]], 10, STEM, M.LEAF, q => 0.82 + 0.18 * Math.cos(q * 5));
  } });
  /* ducks swim round and round, and lilies lie on the water. The rim of stones goes deep into the ground because the ground slopes */
  const swimmer = (Y, a, r, y, k, body, head, o) => { Y.move(A.FLOAT, [a, 0, 0]); duck(Y, Math.sin(a) * r, y, Math.cos(a) * r, Math.atan2(-Math.cos(a), Math.sin(a)), k, body, head, o); Y.move(); };
  V.kind('pond', { code: 47, mow: 3.9, chest: 'garden', name: 'Duck pond', r: 4.2, top: 1.2, high: true, hues: [PETAL[0], PETAL[4], PETAL[1], PETAL[3], PETAL[5]], use: [{ do: 'see', at: [0, 0, 6.8], turn: PI }, { do: 'see', at: [-6.8, 0, 0], turn: PI / 2 }, { do: 'splash', at: [0, 0.05, 0], turn: 0, small: true }], make(Y) {
    const D = V.dice(47), y = 0.24; Y.wheel([[4.05, -1.2, 0.5], [3.95, 0.20, 0.8], [3.55, 0.34, 0.9], [3.2, 0.05, 0.6]], 28, mul(C.ROCK, 0.8), M.STONE, 9, 1); face(Y, [0, y, 0], [0, 1, 0], [[3.5, 0, 0.15], [2.6, 0, 0.55], [1.2, 0, 0.95], [0, 0, 1]], 28, [0.022, 0.120, 0.135], M.WATER);
    const n = 15; for (let k = 0; k < n; k++) { const a = (k + D(-0.12, 0.12)) / n * TAU, r = D(0.70, 0.88), t = D(0.85, 1.5); blob(Y, Math.sin(a) * 3.72, 0.16, Math.cos(a) * 3.72, r, [C.ROCK[0] * t * 1.25, C.ROCK[1] * t * 1.22, C.ROCK[2] * t * 1.15], M.STONE, { n: 7, m: 4, sy: 0.60, rough: 0.08, seed: k * 1.3, lo: 0.4 }); }
    for (const [x, z, r, t] of [[0.45, 0.35, 0.62, 1], [-0.55, 0.15, 0.50, 3], [0.05, -0.62, 0.55, 5], [2.35, 1.75, 0.45, 2], [-2.5, 1.5, 0.42, 4]]) pad(Y, x, y + 0.02, z, r, t); lily(Y, -0.02, y + 0.04, 0.05, 0.52); lily(Y, 2.6, y + 0.04, 1.45, 0.34);
    swimmer(Y, 0.2, 1.95, y, 1.05, [0.88, 0.86, 0.80], [0.88, 0.86, 0.80]); swimmer(Y, 1.0, 2.1, y, 0.56, [0.98, 0.72, 0.10], [0.98, 0.76, 0.14]); swimmer(Y, 2.35, 1.9, y, 1.0, [0.42, 0.33, 0.25], [0.02, 0.26, 0.13], { neck: [0.86, 0.84, 0.78], wing: [0.26, 0.19, 0.14] }); swimmer(Y, 4.4, 2.05, y, 0.95, [0.46, 0.27, 0.13], [0.40, 0.22, 0.10], { wing: [0.30, 0.17, 0.08] });
    for (const [x, z] of [[-3.0, -2.75], [-3.55, -2.0]]) cattail(Y, x, z, 2.1 + x * 0.12 + 0.5, 0.15, 0.1, -0.4); for (let k = 0; k < 9; k++) blade(Y, -3.3 + D(-0.5, 0.5), 0, -2.4 + D(-0.6, 0.6), D(1.2, 2.1), 0.2, D(-1, 1), D(-1, 1), STEM, { bend: 0.35 });
  } });
  V.kind('reeds', { code: 48, chest: 'garden', name: 'Reeds', r: 1.2, top: 3.4, lies: true, tilt: 1, hues: [[0.30, 0.16, 0.80], [0.96, 0.70, 0.06], [0.92, 0.26, 0.48], [0.90, 0.88, 0.82], [0.06, 0.34, 0.80]], make(Y) {
    const D = V.dice(48); Y.move(A.WIND, [0, 0, 0]); for (let k = 0; k < 20; k++) { const a = k * 2.4, r = 0.22 * Math.sqrt(k), t = D(0.8, 1.3); blade(Y, Math.sin(a) * r, -1.4, Math.cos(a) * r, D(3.0, 4.6), 0.24, Math.sin(a), Math.cos(a), mul(STEM, t), { bend: 0.36, n: 4 }); } for (const [x, z, h, u, w] of [[0.1, 0.1, 3.0, 0.2, 0.1], [-0.45, 0.2, 2.5, -0.25, 0.15], [0.5, -0.25, 2.65, 0.3, -0.1], [-0.1, -0.5, 2.2, -0.1, -0.25]]) cattail(Y, x, z, h, u, w, -1.4);
    for (const [x, z, h] of [[0.75, 0.55, 1.75], [-0.7, 0.75, 1.45], [0.2, 0.95, 1.2]]) { Y.rod([[x * 0.8, -1.2, z * 0.8], [x, h, z]], 4, 0.045, STEM, M.LEAF); Y.dye = 1; face(Y, [x, h, z], [x * 0.3, 1, z * 0.3], [[0.42, -0.10, 1], [0.20, 0.10, 0.9], [0, 0, 0.6]], 12, W1, M.PAINT, (q, j) => (j ? 1 : 0.62 + 0.38 * Math.cos(q * 3))); face(Y, [x, h + 0.05, z], [0, 1, 0], [[0.16, 0.32, 1], [0.12, 0, 0.7]], 6, mul(W1, 0.95), M.CLOTH, q => 0.8 + 0.2 * Math.cos(q * 3)); Y.dye = 0; Y.ball(x, h + 0.05, z, 0.08, YOLK, M.PAINT, { n: 5, m: 3 }); } Y.move();
  } });

  /* ---------- the land ---------- */
  /* a dip with water in it. One cannot dig here, so it is a soft ring of grass that holds a little water */
  V.kind('hollow', { code: 90, mow: 4.3, chest: 'land', name: 'Water hole', r: 4.6, top: 0.9, high: true, noShade: true, hues: [[0.30, 0.16, 0.80], [0.96, 0.70, 0.06], [0.92, 0.26, 0.48], [0.90, 0.88, 0.82]], use: [{ do: 'bathe', at: [0, -0.35, 0], turn: 0 }, { do: 'splash', at: [0, 0, 5.8], turn: PI }], make(Y) {
    const D = V.dice(90), y = 0.20, B = a => 1 + 0.045 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 3 + 2.4); Y.wheel([[5.9, -1.2, 1], [5.3, -0.42, 1], [4.75, 0.08, 1], [4.3, 0.36, 1], [3.95, 0.42, 1], [3.6, 0.32, 0.95], [3.3, 0.06, 0.8]], 32, C.TURF, M.TURF, 1, 1, { bend: B }); Y.wheel([[3.62, 0.31, 0.9], [3.2, 0.02, 0.6]], 32, mul(C.SAND, 0.55), M.SAND, 1, 1, { bend: B }); face(Y, [0, y, 0], [0, 1, 0], [[3.55, 0, 0.1], [2.7, 0, 0.6], [1.3, 0, 0.95], [0, 0, 1]], 32, [0.022, 0.120, 0.130], M.WATER);
    for (const [x, z, h] of [[-2.9, -2.3, 2.6], [-3.3, -1.6, 2.2], [-2.35, -2.8, 2.1]]) cattail(Y, x, z, h, D(-0.2, 0.2), D(-0.2, 0.2), -0.3); Y.move(A.WIND, [0, 0, 0]); for (let k = 0; k < 14; k++) { const a = 3.95 + D(-0.45, 0.35), r = D(3.2, 3.9); blade(Y, Math.sin(a) * r, 0, Math.cos(a) * r, D(1.3, 2.4), 0.22, D(-1, 1), D(-1, 1), mul(STEM, D(0.85, 1.25)), { bend: 0.4 }); }
    for (let k = 0; k < 10; k++) { const a = 0.6 + (k % 2) * 0.5 + k * 0.62; if (Math.abs(a - 3.95) < 0.5) continue; blade(Y, Math.sin(a) * 3.8, 0.3, Math.cos(a) * 3.8, 0.75, 0.24, D(-1, 1), D(-1, 1), STEM); }
    Y.move(); for (const [a, r] of [[1.9, 3.9], [2.15, 4.15], [5.4, 3.95], [5.15, 4.2], [0.45, 4.1]]) { const x = Math.sin(a) * r, z = Math.cos(a) * r; Y.rod([[x, 0.2, z], [x, 0.92, z]], 3, 0.04, STEM, M.LEAF); flower(Y, [x, 0.94, z], [x * 0.05, 1, z * 0.05 + 0.2], 0.36, null); }
    for (const [x, z, r, t] of [[1.9, -1.9, 0.60, 1], [2.55, -1.15, 0.45, 3], [-2.35, 1.5, 0.50, 5]]) pad(Y, x, y + 0.02, z, r, t); lily(Y, 1.95, y + 0.04, -1.85, 0.42); for (const [a, r] of [[0.9, 0.5], [1.05, 0.36], [4.9, 0.42]]) blob(Y, Math.sin(a) * 3.6, 0.2, Math.cos(a) * 3.6, r, mul(C.ROCK, 1.4), M.STONE, { n: 8, m: 5, sy: 0.7, seed: a * 9 });
  } });
  V.kind('sand', { code: 91, mow: 3.7, chest: 'land', name: 'Sand pit', r: 3.7, top: 1.5, tilt: 1, hues: [V.PAINTS[0], V.PAINTS[5], V.PAINTS[2], V.PAINTS[3], V.PAINTS[7], V.PAINTS[6]], use: [{ do: 'dig', at: [0.3, 0.2, 0.5], turn: 0.4 }], make(Y) {
    const D = V.dice(91); Y.wheel([[3.45, 0.02, 0.6], [3.1, 0.16, 0.9], [2.2, 0.24, 1], [1.2, 0.20, 1], [0, 0.26, 1]], 22, C.SAND, M.SAND, 1, 1); const n = 12; for (let k = 0; k < n; k++) { const a = k / n * TAU, R = 3.5, x = Math.sin(a) * R, z = Math.cos(a) * R; const b = a + PI / n, h = 0.44 + (k % 3) * 0.07, g = 0.28 + (k % 2) * 0.07, top = H => (q, y, c) => (y > H ? [0.62, 0.44, 0.26] : c); Y.wheel([[0.45, -1.2, 0.5], [0.45, h, 0.95], [0.37, h + 0.08, 1], [0, h + 0.09, 1]], 7, [0.34, 0.215, 0.12], M.WOOD, 2, 1, { x, z, tint: top(h + 0.05) }); Y.wheel([[0.43, -1.2, 0.5], [0.43, g, 0.95], [0.35, g + 0.08, 1], [0, g + 0.09, 1]], 7, mul([0.34, 0.215, 0.12], D(1, 1.3)), M.WOOD, 2, 1, { x: Math.sin(b) * R, z: Math.cos(b) * R, tint: top(g + 0.05) }); }
    /* a castle of sand with a flag, a bucket and a spade */
    const S2 = mul(C.SAND, 1.1), T = (x, z, r, h) => { Y.wheel([[r * 1.2, 0.1, 0.6], [r, h * 0.55, 0.9], [r * 0.92, h, 1], [r * 1.1, h + 0.02, 1], [r * 1.05, h + 0.2, 1], [r * 0.6, h + 0.12, 0.8], [0, h + 0.10, 0.85]], 10, S2, M.SAND, 1, 1, { x, z }); }; T(-1.15, -1.1, 0.62, 1.05); T(-2.0, -0.35, 0.40, 0.72); T(-0.2, -1.75, 0.40, 0.72); Y.wheel([[0.40, 1.15, 0.8], [0.20, 1.5, 1], [0, 1.85, 1]], 9, S2, M.SAND, 1, 1, { x: -1.15, z: -1.1 }); Y.rod([[-1.15, 1.7, -1.1], [-1.15, 2.45, -1.1]], 4, 0.03, C.BARK, M.WOOD); Y.dye = 1; Y.move(A.WAVE, [-1.125, 2.25, -1.125]); Y.sheet(3, 1, (u, v, i, j) => [-1.15 + u * 0.72, 2.25 + (j ? 1 : -1) * 0.20 * (1 - u * 0.9), -1.1, 1, 1, 1, M.CLOTH, u, v, 1]); Y.move();
    Y.wheel([[0.30, 0.18, 0.7], [0.40, 0.80, 1], [0.44, 0.82, 1]], 10, W1, M.PAINT, 1, 1, { x: 1.55, z: -1.0 }); Y.dye = 0; Y.wheel([[0.40, 0.81, 0.9], [0.28, 0.92, 1], [0, 1.02, 1]], 10, C.SAND, M.SAND, 1, 1, { x: 1.55, z: -1.0 }); Y.rod(V.smooth([[1.13, 0.82, -1.0], [1.3, 1.25, -1.0], [1.8, 1.25, -1.0], [1.97, 0.82, -1.0]], 6), 4, 0.03, C.IRON, M.SHINY); Y.rod([[1.75, 0.2, 1.0], [1.45, 1.25, 0.75]], 5, 0.06, C.CREAM, M.WOOD); Y.rod([[1.30, 1.28, 0.95], [1.60, 1.24, 0.55]], 5, 0.06, C.CREAM, M.WOOD); Y.dye = 1; Y.box(1.78, 0.05, 1.03, 0.42, 0.42, 0.08, W1, M.PAINT); Y.dye = 0;
    Y.fine = true; face(Y, [0.2, 0.30, 1.9], [0, 1, 0], [[0.36, 0, 0.9], [0, 0.10, 1]], 10, [0.92, 0.42, 0.20], M.PAINT, a => 0.68 + 0.32 * Math.cos(a * 5)); Y.fine = false;
  } });
  V.kind('rock', { code: 92, chest: 'land', name: 'Rocks', r: 2.3, top: 2.7, hues: [[0.52, 0.49, 0.45], [0.72, 0.52, 0.32], [0.60, 0.29, 0.20], [0.30, 0.38, 0.48], [0.82, 0.80, 0.76]], make(Y) {
    /* boulders: a ball that has been cut flat here and there */
    const cut = (x, y, z, r, sy, seed, n, m) => { const D = V.dice(seed), P = []; for (let i = 0; i < 15; i++) { const u = D(-0.6, 1), a = D(0, TAU), s = Math.sqrt(1 - u * u); P.push([Math.sin(a) * s, u, Math.cos(a) * s, D(0.62, 0.92)]); } Y.sheet(n, m, (u, v) => { const b = -PI / 2 + PI * v, a = u * TAU, c = Math.cos(b), d = [Math.sin(a) * c, Math.sin(b), Math.cos(a) * c]; let q = 1; for (const p of P) { const e = d[0] * p[0] + d[1] * p[1] + d[2] * p[2]; if (e > 0.05) q = Math.min(q, p[3] / e); } const t = 0.86 + 0.1 * Math.sin(d[0] * 4 + seed); return [x + d[0] * q * r, y + d[1] * q * r * sy, z + d[2] * q * r, t, t, t, M.STONE, u * 3, v * 2, lerp(0.45, 1, v)]; }, true); };
    Y.dye = 1; cut(-0.2, 0.75, -0.2, 2.25, 1.15, 5, 20, 12); cut(1.4, 0.35, 0.9, 1.35, 0.95, 8, 13, 8); cut(-1.5, 0.15, 1.15, 0.95, 0.9, 13, 11, 7); Y.dye = 0;
    /* moss, and a small flower that has found a place up there */
    for (let k = 0; k < 8; k++) { const a = k * 0.85 + 0.3; blade(Y, Math.sin(a) * 1.95, -0.05, Math.cos(a) * 1.95, 0.85, 0.2, Math.sin(a), Math.cos(a), STEM); } for (const [x, z, h] of [[0.2, 1.95, 0.8], [2.35, 0.2, 0.7], [-0.75, 1.9, 0.62]]) { Y.rod([[x, -0.1, z], [x, h, z]], 3, 0.035, STEM, M.LEAF); flower(Y, [x, h, z], [0, 1, 0.4], 0.27, x > 2 ? PETAL[3] : x > 0 ? PETAL[1] : ICE); }
  } });
})();
/* ===== the village: what is fun: slide, swing, trampoline, bell, drums, flags, windmill, market, statue, hot spring, seesaw, picnic ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, { M, A, TAU, lerp, clamp } = V, C = V.INK, PI = Math.PI, ONE = [1, 1, 1], DARK = [0.012, 0.010, 0.012], WHITE = [0.86, 0.84, 0.78], BRASS = [0.86, 0.40, 0.045];
  /* the paints, beginning with number i: every piece starts in the colour that suits it best */
  const from = i => V.PAINTS.map((_, k) => V.PAINTS[(k + i) % V.PAINTS.length]);
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /* a number out of a row of numbers, t 0..1 */
  const along = (l, t) => { const x = clamp(t, 0, 1) * (l.length - 1), k = Math.min(l.length - 2, Math.floor(x)); return lerp(l[k], l[k + 1], x - k); };
  /* a sheet that can be seen from both sides (paint and hide are only seen from outside) */
  const two = (Y, nu, nv, f) => { Y.sheet(nu, nv, f); Y.sheet(nu, nv, (u, v, i, j) => f(1 - u, v, nu - i, j)); };
  /* a round thing that looks to the front: r at the rim, nothing in the middle */
  const face = (Y, x, y, z, r, n, col, stuff, q) => Y.sheet(n, 1, (u, v) => { const a = u * TAU, k = 1 - v; return [x + Math.sin(a) * r * k, y - Math.cos(a) * r * k, z, col[0], col[1], col[2], stuff, q ? Math.sin(a) * k : u, q ? -Math.cos(a) * k : v]; }, true);
  const disc = (Y, x, y, z, r, n, col, stuff) => Y.wheel([[r, 0, 1], [0, 0, 1]], n, col, stuff, 1, 1, { x, y, z });
  const post = (Y, x, z, h, r, col, n) => { Y.rod([[x, -1.2, z], [x, h, z]], n || 6, r, col || C.BARK, M.WOOD); disc(Y, x, h, z, r, n || 6, C.PLANK, M.WOOD); };
  /* goes over what was made since point b: f(x, y, z, nx, ny, nz) gives how light it is; su, sv: how fine its pattern */
  const over = (Y, b, f, su, sv) => { for (let k = b; k < Y.count; k++) { const g = f ? f(Y.p[k * 3], Y.p[k * 3 + 1], Y.p[k * 3 + 2], Y.n[k * 3], Y.n[k * 3 + 1], Y.n[k * 3 + 2]) : 1; for (let e = 0; e < 3; e++) Y.u[k * 7 + e] *= g; Y.u[k * 7 + 5] *= su || 1; Y.u[k * 7 + 6] *= sv || 1; } };
  /* a fish, its nose towards +x, its middle at x, y, z; lie: on its side */
  function fish(Y, x, y, z, yaw, k, col, lie) {
    Y.at(x, y, z, yaw, k); const put = (a, b, c) => (lie ? [a, c * 0.8 + 0.12, -b] : [a, b, c]), R = [0.05, 0.22, 0.34, 0.33, 0.20, 0.02];
    Y.sheet(8, 5, (u, v) => { const a = -u * TAU, r = along(R, v), s = Math.sin(a), q = put(lerp(-0.62, 0.72, v), s * r, Math.cos(a) * r * 0.55), l = lerp(1, 0.62, clamp(s, 0, 1)); return [q[0], q[1], q[2], lerp(0.75, col[0], l), lerp(0.75, col[1], l), lerp(0.72, col[2], l), M.SHINY, u * 5, v * 4]; }, true);
    two(Y, 2, 1, (u, v) => { const q = put(lerp(-0.56, -1.05 + 0.18 * (1 - Math.abs(2 * u - 1)), 1 - v), (u - 0.5) * lerp(0.86, 0.14, v), 0); return [q[0], q[1], q[2], col[0] * 0.7, col[1] * 0.7, col[2] * 0.7, M.SHINY, u, v]; });
    for (const s of lie ? [1] : [1, -1]) { const q = put(0.44, 0.07, 0.13 * s); Y.ball(q[0], q[1], q[2], 0.075, DARK, M.PAINT, { n: 5, m: 3 }); } Y.at(0, 0, 0);
  }

  /* ---------- a slide with a turn. Its gate is a friendly dragon's face, and the slide is its tongue ---------- */
  const CHUTE = V.smooth([[-2.3, 4.55, -2.5], [-0.6, 4.4, -2.65], [1.4, 3.65, -2.25], [2.55, 2.65, -0.5], [2.2, 1.75, 1.5], [1.1, 1.05, 3.0], [-0.2, 0.85, 4.3]], 15);
  V.kind('slide', { code: 60, chest: 'fun', name: 'Slide', r: 4.4, top: 6.6, pose: 0.35, hues: from(0), use: [{ do: 'slide', at: [-2.9, 4.6, -2.5], turn: PI / 2, small: true, path: [[-2.9, 4.62, -2.5]].concat(CHUTE.map(p => [p[0], p[1] + 0.06, p[2]]), [[-1.1, 0.42, 5.3]]) }], make(Y) {
    const G = [[1.10, 0.52], [1.16, 0.08], [0.70, -0.30], [-0.70, -0.30], [-1.16, 0.08], [-1.10, 0.52], [-0.90, 0.48], [-0.76, 0.10], [0, 0], [0.76, 0.10], [0.90, 0.48]], n = G.length, m = CHUTE.length - 1;
    Y.dye = 1; Y.sheet(n, m, (u, v, i, j) => { const p = CHUTE[j], a = CHUTE[Math.max(0, j - 1)], b = CHUTE[Math.min(m, j + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, g = G[i % n], k = i % n > 6 && i % n < 10 ? 1 : 0.8; return [p[0] - dz / l * g[0], p[1] + g[1], p[2] + dx / l * g[0], k, k, k, M.PAINT, u, v, k < 1 ? 0.95 : 0.88]; }, true); Y.dye = 0;
    for (const k of [6, 10]) { const p = CHUTE[k]; Y.rod([[p[0], -1.2, p[2]], [p[0], p[1] - 0.25, p[2]]], 6, 0.17, C.BARK, M.WOOD); }
    for (const x of [-4.0, -2.0]) for (const z of [-3.65, -1.35]) post(Y, x, z, x < -3 ? 5.7 : 4.5, 0.17);
    Y.box(-3.0, 4.28, -2.5, 2.4, 0.24, 2.7, C.PLANK, M.WOOD); for (const z of [-3.65, -1.35]) Y.rod([[-4.0, 5.5, z], [-2.0, 5.5, z]], 5, 0.09, C.TWIG, M.WOOD);
    /* the ladder */
    for (const z of [-3.15, -1.85]) Y.rod([[-5.5, -0.9, z], [-4.05, 5.2, z]], 5, 0.12, C.BARK, M.WOOD); for (let i = 0; i < 6; i++) { const t = (i + 1) / 7.2; Y.rod([[lerp(-5.28, -4.05, t), lerp(0, 5.2, t), -3.2], [lerp(-5.28, -4.05, t), lerp(0, 5.2, t), -1.8]], 5, 0.10, C.PLANK, M.WOOD); }
    /* the gate: cheeks, eyes and little horns */
    Y.dye = 1; const arc = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; arc.push([-1.85, 4.3 + Math.sin(a) * 1.9, -2.5 - Math.cos(a) * 1.42]); } Y.rod(arc, 7, 0.30, ONE, M.PAINT, { up: [1, 0, 0] }); for (const s of [-1, 1]) Y.ball(-1.85, 4.28, -2.5 + s * 1.42, 0.40, ONE, M.PAINT, { n: 8, m: 5 }); Y.dye = 0;
    for (const s of [-1, 1]) { Y.ball(-1.75, 6.25, -2.5 + s * 0.66, 0.46, WHITE, M.PAINT, { n: 9, m: 6 }); Y.ball(-1.42, 6.34, -2.5 + s * 0.60, 0.21, DARK, M.PAINT, { n: 6, m: 4 }); Y.rod(V.smooth([[-2.0, 6.05, -2.5 + s * 1.12], [-2.3, 6.6, -2.5 + s * 1.4], [-2.35, 7.0, -2.5 + s * 1.25]], 4), 5, t => 0.19 * (1 - t) + 0.01, C.CREAM, M.PAINT); }
    Y.wheel([[2.2, -0.45, 1], [1.8, 0.16, 1], [1.0, 0.34, 1], [0, 0.40, 1]], 14, C.SAND, M.SAND, 1, 1, { x: -0.9, z: 5.0 });
  } });

  /* ---------- a swing on the arm of an old crooked tree ---------- */
  const BOUGH = [0.625, 6.125, 0.5];
  V.kind('swing', { code: 61, chest: 'fun', name: 'Swing', r: 3.4, top: 7.6, pose: 0.4, hues: from(1), amp: (p, t) => 0.05 * Math.sin(t * 1.1 + (p.seed || 0)) + (p.act || 0) * 0.55 * Math.sin(t * 2.2), use: [{ do: 'swing', at: [BOUGH[0], 1.32, BOUGH[2]], turn: 0, small: true }],
    make(Y) {
      Y.rod(V.smooth([[-2.7, -1.2, -0.3], [-2.75, 0.6, -0.3], [-3.1, 2.6, -0.4], [-2.6, 4.8, -0.2], [-1.0, 6.1, 0.3], [0.8, 6.3, 0.5], [2.3, 5.95, 0.4], [3.4, 6.5, 0.2]], 16), 8, t => lerp(0.62, 0.16, Math.pow(t, 0.75)), C.BARK, M.WOOD); Y.rod(V.smooth([[-2.8, 4.1, -0.2], [-3.7, 5.4, -0.6], [-3.6, 6.6, -0.9]], 5), 6, t => 0.32 - 0.2 * t, C.BARK, M.WOOD);
      for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; Y.rod([[-2.7 + Math.sin(a) * 0.3, 0.7, -0.3 + Math.cos(a) * 0.3], [-2.7 + Math.sin(a) * 1.15, -0.4, -0.3 + Math.cos(a) * 1.15]], 5, t => 0.27 - 0.12 * t, C.BARK, M.WOOD); }
      Y.move(A.WIND); for (const [x, y, z, r, k] of [[-3.5, 6.9, -1.2, 1.65, 1], [-1.9, 7.1, -1.2, 1.35, 1.25], [-4.3, 5.9, -0.3, 1.1, 0.85], [3.5, 6.8, 0, 1.0, 1.15]]) Y.ball(x, y, z, r, shade(C.LEAF, k), M.LEAF, { n: 10, m: 6, sy: 0.8, bend: a => 1 + 0.10 * Math.sin(a * 3 + x) }); Y.move();
      const [x0, y0, z0] = BOUGH; for (const s of [-1, 1]) Y.rod([[x0 + s * 1.15, y0 - 0.25, z0], [x0 + s * 1.15, y0 + 0.28, z0]], 7, 0.32, C.HAY, M.WOOD);
      Y.move(A.ROCK, BOUGH); for (const s of [-1, 1]) { Y.rod([[x0 + s * 1.15, 1.1, z0], [x0 + s * 1.15, y0, z0]], 5, 0.075, C.HAY, M.WOOD); Y.dye = 1; Y.ball(x0 + s * 1.15, 3.0, z0, 0.26, ONE, M.PAINT, { n: 6, m: 4 }); Y.dye = 0; } Y.dye = 1; Y.box(x0, 1.0, z0, 2.9, 0.30, 1.35, ONE, M.PAINT, { round: 0.12, under: true }); Y.dye = 0; Y.move();
    } });

  /* ---------- a trampoline, big enough for a big one. The star in its middle goes down with whoever lands on it: there p.act is how deep ---------- */
  V.kind('trampoline', { code: 62, chest: 'fun', name: 'Trampoline', r: 4.1, top: 1.8, high: true, hues: from(5), amp: p => -(p.act || 0) * 0.95, use: [{ do: 'bounce', at: [0, 1.5, 0], turn: 0 }], make(Y) {
    const R = 3.375, H = 1.5, n = 30, star = a => { const q = (a / TAU * 5 % 1 + 1) % 1; return lerp(2.1, 0.95, 1 - Math.abs(2 * q - 1)); }, rows = [[0, 0], [0, 0.5], [0, 1], [1, 0], [1, 0.34], [1, 0.68], [1, 1]].reverse();
    Y.move(A.PRESS, [0, R, 0]); Y.sheet(n, 6, (u, v, i, j) => { const a = i / n * TAU, [ring, k] = rows[j], r = ring ? lerp(star(a), R, k) : star(a) * k, c = ring ? [0.035, 0.045, 0.11] : [0.98, 0.70, 0.14]; return [Math.sin(a) * r, H, Math.cos(a) * r, c[0], c[1], c[2], M.PAINT, u, v]; }, true); Y.move();
    Y.dye = 1; Y.wheel([[3.36, H - 0.30, 0.6], [4.0, H - 0.26, 0.8], [4.16, H - 0.04, 1], [4.0, H + 0.20, 1], [3.65, H + 0.27, 1], [3.32, H + 0.16, 1], [3.28, H - 0.02, 0.8]], 30, ONE, M.PAINT, 1, 1); Y.dye = 0;
    for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU, s = Math.sin(a), c = Math.cos(a), t = [c * 0.20, -s * 0.20]; Y.sheet(1, 2, (u, v, i, j) => { const r = [4.17, 3.98, 3.36][j], y = [H, H + 0.225, H + 0.20][j], w = (u - 0.5) * 2; return [s * r + t[0] * w, y, c * r + t[1] * w, WHITE[0], WHITE[1], WHITE[2], M.PAINT, u, v]; }); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, s = Math.sin(a), c = Math.cos(a); Y.rod([[s * 3.95, -1.9, c * 3.95], [s * 3.8, H - 0.1, c * 3.8]], 6, 0.17, C.BARK, M.WOOD); }
  } });

  /* ---------- a big bell in a frame, with a rope to pull ---------- */
  V.kind('bell', { code: 63, chest: 'fun', name: 'Bell', r: 2.9, top: 6.7, pose: 0.4, hues: from(0), amp: (p, t) => 0.03 * Math.sin(t * 1.3 + (p.seed || 0)) + (p.act || 0) * 0.52 * Math.sin(t * 3.4), use: [{ do: 'ring', at: [0.6, 0, 3.2], turn: PI }], glow: [[0, 3.2, 0.6, 2.2, C.GOLD, 0.8, 0, 0.22]], make(Y) {
    for (const s of [-1, 1]) { Y.rod([[s * 2.55, -1.2, 0], [s * 2.2, 5.6, 0]], 8, t => 0.32 - 0.06 * t, C.TWIG, M.WOOD); for (const e of [-1, 1]) Y.rod([[s * 2.5, -0.6, e * 1.5], [s * 2.36, 2.3, 0]], 6, 0.17, C.TWIG, M.WOOD); Y.ball(s * 2.5, 0, 0, 0.62, C.ROCK, M.STONE, { n: 8, m: 4, sy: 0.7 }); }
    Y.rod([[-2.6, 4.75, 0], [2.6, 4.75, 0]], 6, 0.17, C.BARK, M.WOOD);
    /* the beam on top is bent like a smile and painted */
    Y.dye = 1; Y.sheet(4, 10, (u, v, i, j) => { const x = lerp(-3.4, 3.4, v), q = Math.abs(x / 3.4), y = 5.55 + 0.75 * q * q * q, w = 0.55 + 0.12 * q, g = [[1, 0], [-1, 0], [-0.72, 0.52], [0.72, 0.52]][i % 4], k = i % 4 > 1 ? 1 : 0.8; return [x, y + g[1], g[0] * w, k, k, k, M.PAINT, u, v]; }, true); for (const s of [-1, 1]) Y.ball(s * 3.4, 6.55, 0, 0.44, ONE, M.PAINT, { n: 8, m: 5 }); Y.dye = 0;
    Y.move(A.ROCK, [0, 4.75, 0]); Y.rod([[0, 3.9, 0], [0, 4.95, 0]], 6, 0.20, BRASS, M.GOLD); Y.wheel([[1.30, 2.10, 0.75], [1.52, 1.90, 1], [1.56, 2.04, 1], [1.24, 2.50, 1], [1.10, 2.95, 1], [1.06, 3.05, 0.6], [1.10, 3.14, 1], [1.00, 3.60, 1], [0.76, 3.95, 1], [0.38, 4.14, 1], [0, 4.18, 1]], 18, BRASS, M.GOLD, 1, 1); Y.wheel([[1.14, 2.4, 0.35], [1.36, 1.95, 0.6]], 12, shade(BRASS, 0.35), M.GOLD, 1, 1); Y.ball(0, 1.72, 0, 0.32, C.IRON, M.SHINY, { n: 7, m: 4 });
    Y.rod([[0, 0.95, 0], [0, 1.7, 0]], 5, 0.06, C.HAY, M.WOOD); Y.dye = 1; Y.wheel([[0.30, 0.40, 0.8], [0.20, 0.72, 1], [0.12, 1.0, 1], [0, 1.08, 1]], 7, ONE, M.PAINT, 1, 1); Y.dye = 0; Y.move();
  } });

  /* ---------- three drums. Their skins give way under the paws ---------- */
  V.kind('drums', { code: 64, chest: 'fun', name: 'Drums', r: 3.0, top: 2.7, hues: from(0), amp: (p, t) => -(p.act || 0) * 0.28 * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), use: [{ do: 'drum', at: [0, 0, -3.4], turn: 0 }, { do: 'drum', at: [0.2, 0, 3.7], turn: PI, small: true }], make(Y) {
    const drum = (x, z, r, h, col, dye) => {
      const n = 16, belly = [0.90, 1.02, 1.08, 1.08, 1.08, 1.05, 0.98], hs = [-1.2, 0.24, 0.30, 0.42, 0.58, 0.72, 0.86], zig = [0, 0, 0.10, 0.10, -0.10, -0.10, 0];
      /* the zigzag: a pale band whose edges go up and down from one point to the next */
      for (const [a, b, c, k] of [[0, 1, C.BARK, 0.9], [2, 4, col, 1], [4, 5, WHITE, 1], [5, 6, col, 1]]) { Y.dye = dye && c === col ? 1 : 0; Y.sheet(n, 1, (u, v, i, j) => { const e = j ? b : a, q = i / n * TAU, z0 = e === 4 || e === 5 ? (i % 2 ? 0.075 : -0.075) : 0, y = (e < 1 ? -1.2 : (e === 1 ? 0.16 : e === 2 ? 0.16 : hs[e] - 0.06 + z0) * h), R = r * (e === 2 ? belly[1] : belly[e]); return [x + Math.sin(q) * R, y, z + Math.cos(q) * R, c[0] * k, c[1] * k, c[2] * k, c === C.BARK ? M.WOOD : M.PAINT, u * 6, v, e < 2 ? 0.75 : 1]; }, true); }
      Y.dye = 0; Y.wheel([[r * 0.99, h * 0.78, 0.7], [r * 1.12, h * 0.82, 1], [r * 1.13, h * 0.98, 1], [r * 1.03, h * 1.03, 1], [r * 0.96, h * 0.99, 0.8]], n, C.HAY, M.WOOD, 1, 1, { x, z }); Y.move(A.PRESS, [x, Math.round(r * 8) / 8, z]);
      Y.sheet(n, 4, (u, v, i, j) => { const q = i / n * TAU, k = [1, 0.7, 0.42, 0.42, 0][j], c = j < 3 ? [0.86, 0.74, 0.53] : [0.60, 0.36, 0.17]; return [x + Math.sin(q) * r * k, h, z + Math.cos(q) * r * k, c[0], c[1], c[2], M.PAINT, u, v, j ? 1 : 0.8]; }, true); Y.move();
    };
    drum(-1.25, -0.375, 1.75, 2.0, ONE, 1); drum(1.625, -0.75, 1.125, 2.6, [0.96, 0.66, 0.08], 0); drum(1.25, 1.5, 1.0, 1.35, [0.03, 0.42, 0.46], 0);
    for (const [x, z, a] of [[-1.7, -0.1, 0.5], [-0.8, -0.2, -0.35]]) { const s = Math.sin(a) * 0.95, c = Math.cos(a) * 0.95; Y.rod([[x - s, 2.12, z - c], [x + s, 2.2, z + c]], 5, 0.085, C.PLANK, M.WOOD); Y.ball(x + s, 2.24, z + c, 0.24, [0.80, 0.09, 0.05], M.PAINT, { n: 7, m: 4 }); }
  } });

  /* ---------- a flag. Two of them near each other: a string of little flags between them ---------- */
  V.kind('flag', { code: 65, chest: 'fun', name: 'Flag', r: 0.8, top: 8.0, pose: 0.2, hues: from(0), joins: 'bunting', hook: 5.1, use: [{ do: 'look', at: [0.5, 0, 3.4], turn: PI }], make(Y) {
    Y.rod([[0, -1.2, 0], [0, 7.7, 0]], 7, t => 0.19 - 0.07 * t, WHITE, M.PAINT); Y.ball(0, 7.85, 0, 0.30, BRASS, M.GOLD, { n: 9, m: 6 }); for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3; Y.ball(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4, 0.27, C.ROCK, M.STONE, { n: 7, m: 4 }); } Y.rod([[0, 4.95, 0], [0, 5.25, 0]], 7, 0.20, C.HAY, M.WOOD);
    Y.dye = 1; Y.move(A.WAVE, [0, 6.375, 0]); Y.sheet(9, 4, (u, v, i, j) => { const e = Math.abs(2 * v - 1); return [0.1 + u * lerp(2.9, 3.9, e), 5.45 + v * 2.0, 0, 1, 1, 1, M.CLOTH, u, v]; }); Y.dye = 0;
    /* a paw on it, so that everybody knows whose village this is */
    for (const s of [1, -1]) for (const [x, y, r] of [[1.55, 6.22, 0.42], [1.02, 6.72, 0.17], [1.38, 6.94, 0.18], [1.76, 6.93, 0.18], [2.10, 6.69, 0.17]]) Y.sheet(8, 1, (u, v) => { const a = u * TAU * s, k = (1 - v) * r; return [x + Math.sin(a) * k * 1.1, y - Math.cos(a) * k, 0.045 * s, WHITE[0], WHITE[1], WHITE[2], M.PAINT, u, v]; }, true); Y.move();
  } });
  V.kind('bunting', { code: 79, auto: true, name: 'Flags', long: 9, r: 4.5, top: 1, make(Y) {
    const L = 9, y = x => -0.95 * (1 - (x / (L / 2)) * (x / (L / 2))), O = [0, 2, 4, 7, 3, 1, 5, 8, 6]; for (let i = 0; i < 12; i++) { const a = -L / 2 + L * i / 12; Y.move(); Y.rope(a, a + L / 12, y, 0.04, [0.7, 0.62, 0.45]); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.96, c = V.PAINTS[O[i]], h = y(x); Y.move(A.WAVE, [x, h, 0]); Y.sheet(2, 2, (u, v) => { const X = (u - 0.5) * 0.80 * (0.02 + 0.98 * v); return [x + X, h - 1.05 * (1 - v) + (v > 0.99 ? y(x + X) - h : 0), 0, c[0], c[1], c[2], M.CLOTH, u, v]; }); } Y.move();
  } });

  /* ---------- a windmill: turns all the time, and faster when somebody plays with it. How far it has turned is kept with the piece, so that it never jumps ---------- */
  const mill = (p, t) => { const d = t - p.millT; p.millT = t; p.mill = ((p.mill || 0.4) + (d > 0 && d < 0.2 ? d : 0) * (0.55 + 2.6 * (p.act || 0))) % TAU; return -p.mill; };
  V.kind('windmill', { code: 66, chest: 'fun', name: 'Windmill', r: 2.8, top: 9.4, pose: 0.4, hues: from(0), amp: mill, use: [{ do: 'look', at: [1.4, 0, 5.2], turn: PI }], glow: [[0, 3.3, 1.7, 1.5, C.WARM, 0.5]], make(Y) {
    Y.wheel([[2.45, -1.2, 0.6], [2.38, 0.35, 0.8], [2.22, 0.80, 1], [2.02, 0.84, 1]], 16, C.ROCK, M.STONE, 1, 1); Y.wheel([[2.06, 0.7, 0.7], [1.86, 2.0, 1], [1.62, 3.8, 1], [1.46, 5.3, 1], [1.40, 5.75, 0.7]], 16, [0.82, 0.74, 0.58], M.PAINT, 1, 1);
    Y.dye = 1; Y.wheel([[1.35, 5.62, 0.6], [1.86, 5.48, 0.8], [1.80, 5.78, 1], [1.50, 6.55, 1], [0.98, 7.25, 1], [0.38, 7.72, 1], [0, 7.80, 1]], 16, ONE, M.PAINT, 1, 1); Y.dye = 0; Y.ball(0, 7.98, 0, 0.25, BRASS, M.GOLD, { n: 7, m: 5 });
    /* door and window */
    Y.sheet(6, 3, (u, v) => { const w = (u - 0.5) * 1.5, y = 0.1 + v * (1.7 + 0.55 * Math.cos((u - 0.5) * PI)); return [w, y, 2.46 - 0.28 * y / 1.0 * 0.55 - w * w * 0.16, 0.30, 0.15, 0.06, M.WOOD, u * 1.5, y]; }); Y.ball(0.42, 1.05, 2.22, 0.10, BRASS, M.GOLD, { n: 5, m: 3 });
    face(Y, 0, 3.3, 1.79, 0.62, 12, WHITE, M.PAINT); face(Y, 0, 3.3, 1.84, 0.47, 12, C.WARM, M.PANE, true);
    /* the wings: two painted, two pale */
    const z = 2.5; Y.rod([[0, 6.0, 1.2], [0, 6.0, z]], 7, 0.20, C.BARK, M.WOOD); Y.move(A.SPIN, [0, 6, 0]); Y.wheel([[0.44, -0.25, 1], [0.44, 0.1, 1], [0, 0.1, 1]], 8, C.BARK, M.WOOD, 1, 1, {}); for (let i = Y.count - 27; i < Y.count; i++) { const a = Y.p[i * 3 + 1], b = Y.p[i * 3 + 2]; Y.p[i * 3 + 1] = 6 - b; Y.p[i * 3 + 2] = z + 0.1 + a; const c = Y.n[i * 3 + 1]; Y.n[i * 3 + 1] = -Y.n[i * 3 + 2]; Y.n[i * 3 + 2] = c; }
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = Math.cos(a), s = Math.sin(a), at = (r, w, d) => [c * r - s * w, 6 + s * r + c * w, z + d]; Y.rod([at(0.2, 0, 0), at(4.2, 0, 0)], 5, 0.10, C.BARK, M.WOOD); Y.dye = k % 2 ? 0 : 1; const q = k % 2 ? [0.88, 0.82, 0.66] : ONE; Y.sheet(1, 3, (u, v) => { const e = at(lerp(0.95, 4.1, v), lerp(1.25, 0.04, u), 0.05 - 0.22 * (1 - u)); return [e[0], e[1], e[2], q[0], q[1], q[2], M.CLOTH, u, v]; }); Y.dye = 0; Y.fine = true; for (let i = 0; i < 4; i++) Y.rod([at(1.1 + i * 0.95, 0, 0.10), at(1.1 + i * 0.95, 1.25, -0.10)], 4, 0.045, C.TWIG, M.WOOD); Y.fine = false; } Y.move();
  } });

  /* ---------- a market stall: a striped roof, a fish on top so that everybody finds it, and boxes full of fruit and fish ---------- */
  V.kind('market', { code: 67, chest: 'fun', name: 'Market', r: 3.5, top: 6.8, pose: 0.4, hues: from(0), use: [{ do: 'eat', at: [0, 0, 5.6], turn: PI }], make(Y) {
    for (const s of [-1, 1]) { post(Y, s * 2.7, -2.3, 5.1, 0.17); post(Y, s * 2.7, 0.1, 3.9, 0.15); }
    /* the roof: every stripe is a piece of its own, so that the colours do not run into each other */
    const n = 8, W = 6.6; for (let k = 0; k < n; k++) { const d = k % 2 === 0, c = d ? ONE : [0.90, 0.86, 0.74]; Y.dye = d ? 1 : 0; Y.sheet(2, 5, (u, v, i, j) => { const P = [[1.0, 3.18], [0.92, 3.75], [0.1, 4.15], [-1.2, 4.75], [-2.55, 5.25], [-2.85, 4.6]][j], x = -W / 2 + (k + u) * W / n; return [x, P[1] - (j ? 0 : (i === 1 ? 0.18 : -0.08)), P[0], c[0], c[1], c[2], M.CLOTH, u, v, j ? 1 : 0.9]; }); } Y.dye = 0;
    fish(Y, 0, 6.0, -1.9, 0, 1.7, [0.06, 0.36, 0.62]); for (const x of [-0.5, 0.5]) Y.rod([[x, 4.9, -1.9], [x, 5.7, -1.9]], 5, 0.09, C.BARK, M.WOOD);
    /* the table in front, and three boxes that lean towards you */
    Y.box(0, -1.2, 2.3, 6.2, 2.35, 1.9, C.TWIG, M.WOOD); const top = z => 1.95 - (z - 1.4) * 0.34; for (let k = 0; k < 3; k++) { const x = (k - 1) * 2.08; Y.sheet(4, 3, (u, v, i, j) => { const e = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i % 4], w = [0.90, 1.0, 1.02, 0.88][j], X = x + e[0] * w, Z = 2.4 + e[1] * 1.12 * w; return [X, [1.1, top(Z) + 0.1, top(Z) + 0.16, top(Z) - 0.08][j], Z, C.PLANK[0], C.PLANK[1], C.PLANK[2], M.WOOD, u * 4, v, j === 3 ? 0.5 : 1]; }, true); Y.sheet(1, 1, (u, v) => { const Z = 2.4 + (0.5 - v) * 2.0; return [x + (u - 0.5) * 1.8, top(Z) - 0.02, Z, 0.16, 0.10, 0.05, M.WOOD, u, v, 0.6]; }); }
    const pile = (x, c, r) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j % 2; i++) { const z = 1.72 + j * 0.62; Y.ball(x + (i - (2 - j % 2) / 2) * 0.58, top(z) + 0.16, z, r, shade(c, 0.85 + 0.2 * ((i + j) % 2)), M.PAINT, { n: 6, m: 4 }); } }; pile(-2.08, [0.82, 0.07, 0.04], 0.31); pile(2.08, [0.96, 0.44, 0.03], 0.31);
    [[0.30, 0.52, 0.60], [0.75, 0.30, 0.20], [0.30, 0.52, 0.60]].forEach((c, i) => { const z = 1.82 + i * 0.58; fish(Y, 0.08 * (i % 2 ? 1 : -1), top(z) + 0.02, z, i % 2 ? PI : 0, 0.88, c, true); });
    /* a barrel with something in it that looks out */
    Y.wheel([[0.72, -1.2, 0.6], [0.74, 0.05, 0.8], [0.92, 0.8, 1], [0.80, 1.55, 1], [0.70, 1.55, 0.8], [0.66, 1.3, 0.5], [0, 1.3, 0.6]], 12, C.PLANK, M.WOOD, 6, 1, { x: 4.0, z: 0.9 }); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.5; Y.ball(4.0 + Math.sin(a) * 0.32, 1.5, 0.9 + Math.cos(a) * 0.32, 0.33, [0.20, 0.50, 0.07], M.PAINT, { n: 7, m: 4 }); } Y.ball(4.0, 1.85, 0.9, 0.34, [0.95, 0.72, 0.10], M.PAINT, { n: 7, m: 4 });
  } });

  /* ---------- a statue of the child's own dragon, sitting on a stone. A tap gives it other colours, the last one is gold ---------- */
  const OWN = { sky: [0.70, 0.10, 0.025], sea: [0.03, 0.32, 0.44], ice: [0.42, 0.66, 0.84], rain: [0.06, 0.50, 0.17], sand: [0.68, 0.43, 0.15], night: [0.15, 0.08, 0.42], mud: [0.36, 0.17, 0.06] }, MINE = [1, 1, 1], GOLDEN = [1.0, 0.60, 0.10], LOOKS = [OWN.sky].concat(V.PAINTS, [GOLDEN]);
  V.kind('statue', { code: 68, chest: 'fun', name: 'Statue', r: 2.9, top: 7.4, pose: 0.45, hues: LOOKS, hue(p) { if (p.c) return LOOKS[p.c % LOOKS.length]; const s = SPK.fly && SPK.fly.s, b = s && s.look && s.look.body, o = (s && OWN[s.tribe]) || OWN.sky; for (let i = 0; i < 3; i++) MINE[i] = b ? clamp(+b[i] || 0, 0.012, 1.2) : o[i]; return MINE; }, use: [{ do: 'see', at: [0.8, 0, 5.4], turn: PI }], make(Y) {
    Y.wheel([[2.75, -1.2, 0.6], [2.75, 0.3, 0.8], [2.55, 0.52, 1], [2.45, 0.56, 1]], 14, C.ROCK, M.STONE, 1, 1, { bend: a => 1 + 0.03 * Math.sin(a * 5) }); Y.wheel([[2.42, 0.4, 0.7], [2.30, 1.05, 1], [2.15, 1.2, 1], [0, 1.2, 1]], 14, shade(C.ROCK, 1.35), M.STONE, 1, 1, { bend: a => 1 + 0.03 * Math.sin(a * 4 + 1) });
    const H = M.HIDE, k = 1.18; Y.at(0, 1.2, -0.15, 0, k); Y.dye = 1; let b = Y.count; const B = [0.62, 0.62, 0.62];
    const body = [0.35, 0.86, 1.02, 0.92, 0.70, 0.46, 0.38, 0.36]; Y.rod(V.smooth([[0, 0.65, -1.75], [0, 0.85, -1.05], [0, 1.25, -0.42], [0, 1.95, 0.0], [0, 2.65, 0.06], [0, 3.25, 0.10], [0, 3.72, 0.32], [0, 3.90, 0.72]], 14), 12, t => along(body, t), B, H, { up: [0, 0.4, 1] });
    over(Y, b, (x, y, z, nx, ny, nz) => (nz > 0.45 && Math.abs(nx) < 0.62 ? 1.6 : ny > 0.55 || nz < -0.5 ? 0.8 : 1), 9, 5); b = Y.count;
    const head = [0.10, 0.44, 0.52, 0.44, 0.33, 0.30, 0.20, 0.02]; Y.rod([[0, 4.0, 0.30], [0, 4.03, 0.42], [0, 4.02, 0.75], [0, 3.92, 1.10], [0, 3.80, 1.45], [0, 3.72, 1.80], [0, 3.68, 2.0], [0, 3.66, 2.06]], 10, t => along(head, t), B, H); over(Y, b, null, 7, 4); b = Y.count;
    for (const s of [-1, 1]) {
      Y.rod(V.smooth([[s * 0.55, 1.75, 0.35], [s * 0.72, 1.0, 0.78], [s * 0.62, 0.12, 0.95]], 4), 7, t => 0.40 - 0.16 * t, B, H); Y.ball(s * 0.62, 0.14, 1.15, 0.33, B, H, { n: 7, m: 4, sy: 0.6, sz: 1.35 });
      Y.ball(s * 0.88, 0.72, -0.72, 0.78, B, H, { n: 9, m: 6, sy: 1.0, sz: 1.2, ru: 8, rv: 5 }); Y.ball(s * 1.08, 0.15, 0.18, 0.33, B, H, { n: 7, m: 4, sy: 0.6, sz: 1.6 });
    }
    Y.rod(V.smooth([[0, 0.62, -1.5], [-0.75, 0.36, -1.95], [-1.65, 0.22, -1.35], [-1.92, 0.18, -0.2], [-1.55, 0.17, 0.95], [-0.55, 0.16, 1.62], [0.2, 0.22, 1.62]], 14), 7, t => 0.46 * (1 - t) + 0.07, B, H); over(Y, b, null, 1, 3);
    two(Y, 2, 2, (u, v) => { const w = [0.10, 0.36, 0][Math.round(v * 2)]; return [0.15 + v * 0.75, 0.24 + 0.05 * (1 - Math.abs(2 * u - 1)), 1.62 - (u - 0.5) * 2 * w, 1, 1, 1, H, u * 2, v * 2]; });
    /* the wings, half open: a skin between the fingers, with a hollow edge from tip to tip */
    for (const s of [-1, 1]) {
      const sh = [s * 0.55, 2.35, -0.35], wr = [s * 1.75, 4.15, -0.75], tips = [[s * 3.55, 4.35, -1.35], [s * 3.45, 2.95, -1.75], [s * 2.55, 1.85, -1.85], [s * 0.62, 1.55, -1.15]], edge = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const t = j / 4, q = 0.20 * 4 * t * (1 - t); edge.push([0, 1, 2].map(e => lerp(lerp(tips[i][e], tips[i + 1][e], t), wr[e], q))); } edge.push(tips[3]);
      two(Y, 12, 2, (u, v, i) => { const e = edge[s > 0 ? 12 - i : i], q = 1 - v, r = u === (s > 0 ? 0 : 1) ? 1 : 0; const o = lerp(0, 1, (s > 0 ? 1 - u : u)) > 0.70 ? ((s > 0 ? 1 - u : u) - 0.70) / 0.30 : 0, w = [0, 1, 2].map(m => lerp(wr[m], sh[m], o)), l = 0.78 + 0.22 * q; return [lerp(w[0], e[0], q), lerp(w[1], e[1], q), lerp(w[2], e[2], q) - 0.10 * Math.sin(q * PI), l, l, l, H, u * 14 + r * 0, v * 6]; });
      b = Y.count; Y.rod([sh, [s * 1.0, 3.35, -0.75], wr], 6, t => 0.24 - 0.08 * t, B, H); for (let i = 0; i < 3; i++) Y.rod(V.line(wr, tips[i], 2, -0.06), 5, t => 0.12 - 0.09 * t, B, H); over(Y, b, null, 5, 3);
    }
    /* a comb down its back; eyes, horns and claws are not painted */
    for (let i = 0; i < 7; i++) { const t = i / 6, P = [[0, 4.55, 0.42], [0, 4.25, 0.0], [0, 3.55, -0.30], [0, 2.85, -0.62], [0, 2.20, -1.05], [0, 1.60, -1.50], [0, 1.02, -1.90]][i], r = 0.34 - 0.06 * Math.abs(t - 0.5), c = [0, 0.9, -0.55]; Y.rod([[0, P[1] - 0.22, P[2] + 0.15], [0, P[1] + c[1] * r, P[2] + c[2] * r - 0.15]], 4, q => 0.17 * (1 - q) + 0.01, ONE, M.PAINT); } Y.dye = 0;
    for (const s of [-1, 1]) { Y.ball(s * 0.36, 4.22, 0.92, 0.155, BRASS, M.GOLD, { n: 7, m: 5 }); Y.ball(s * 0.43, 4.23, 1.0, 0.085, DARK, M.PAINT, { n: 5, m: 3 }); Y.rod(V.smooth([[s * 0.26, 4.35, 0.50], [s * 0.48, 4.85, 0.05], [s * 0.52, 5.12, -0.55]], 5), 6, t => 0.155 * (1 - t) + 0.015, C.CREAM, M.PAINT); Y.fine = true; Y.ball(s * 0.14, 3.92, 1.96, 0.045, DARK, M.PAINT, { n: 5, m: 3 }); Y.fine = false; }
    Y.at(0, 0, 0);
  } });

  /* ---------- a hot spring: warm bright water between round stones. steam: where the little clouds rise [x, y, z, how wide] ---------- */
  V.kind('spring', { code: 69, chest: 'fun', name: 'Hot spring', r: 4.6, top: 1.9, high: true, hues: [[0.06, 0.62, 0.60], [0.08, 0.34, 0.80], [0.86, 0.34, 0.52], [0.40, 0.24, 0.80], [0.30, 0.66, 0.18]], steam: [[0, 0.7, 0, 2.6], [-1.6, 0.7, -1.0, 1.2], [1.7, 0.7, 0.7, 1.2]], glow: [[0, 0.9, 0, 4.0, C.WATER, 0.6, 1, 0.34]], use: [{ do: 'bathe', at: [0, -0.75, 0], turn: 0 }, { do: 'warm', at: [0, 0, 6.6], turn: PI }], make(Y) {
    const D = V.dice(691), rim = a => 1 + 0.06 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 3 + 2); Y.wheel([[4.75, -1.2, 0.6], [4.55, 0.02, 1], [4.1, 0.36, 1], [3.4, 0.30, 0.7]], 24, C.TURF, M.TURF, 1, 1, { bend: rim });
    Y.dye = 1; const ring = [[4.05, 1.0], [3.5, 1.0], [2.9, 0.62], [1.6, 0.44], [0, 0.36]]; Y.sheet(24, 4, (u, v, i, j) => { const a = u * TAU, r = ring[j][0] * rim(a), k = ring[j][1]; return [Math.sin(a) * r, 0.74, Math.cos(a) * r, k, k, k, M.WATER, u, v, 1]; }, true); Y.dye = 0;
    const N = 17; for (let i = 0; i < N; i++) { const a = (i + D(-0.12, 0.12)) / N * TAU, r = 3.98 * rim(a), s = D(0.66, 0.92) * (i % 5 === 2 ? 1.22 : 1), q = D(0, 6), g = D(0.95, 1.5); Y.ball(Math.sin(a) * r, 0.42 + s * 0.12, Math.cos(a) * r, s, shade([0.19, 0.178, 0.17], g), M.STONE, { n: 8, m: 4, sy: 0.72, bend: e => 1 + 0.10 * Math.sin(e * 2 + q) }); }
    /* fresh hot water runs in through a hollow cane; beside it a pail and a towel */
    const cane = [0.40, 0.44, 0.12]; Y.rod([[-2.5, -0.6, -4.0], [-2.5, 2.05, -4.0]], 7, 0.22, cane, M.PAINT); disc(Y, -2.5, 2.05, -4.0, 0.22, 7, shade(cane, 0.5), M.PAINT); Y.rod([[-2.72, 1.85, -4.35], [-1.55, 1.42, -2.45]], 7, 0.19, shade(cane, 1.25), M.PAINT); Y.rod(V.smooth([[-1.56, 1.42, -2.46], [-1.40, 1.15, -2.22], [-1.36, 0.60, -2.14]], 4), 6, 0.13, [0.62, 0.86, 0.86], M.SHINY); Y.wheel([[0.5, 0, 1], [0.24, 0.05, 1], [0, 0.05, 1]], 10, [0.72, 0.90, 0.88], M.WATER, 1, 1, { x: -1.36, y: 0.75, z: -2.14 });
    Y.wheel([[0.46, 0.2, 0.7], [0.60, 1.05, 1], [0.50, 1.05, 0.8], [0.46, 0.85, 0.5], [0, 0.85, 0.6]], 10, C.PLANK, M.WOOD, 5, 1, { x: 4.25, z: 2.05 }); Y.box(2.85, 1.02, -2.9, 1.15, 0.18, 0.75, [0.90, 0.26, 0.48], M.PAINT, { round: 0.08 }); Y.box(2.85, 1.20, -2.9, 1.05, 0.16, 0.66, WHITE, M.PAINT, { round: 0.07 });
  } });

  /* ---------- a seesaw for two little ones ---------- */
  const AXLE = 1.5, TIP = 0.27; V.kind('seesaw', { code: 70, chest: 'fun', name: 'Seesaw', r: 3.6, top: 2.8, pose: 0.3, hues: from(2), amp: (p, t) => lerp(TIP * 0.9, TIP * Math.sin(t * 2.0), clamp(p.act || 0, 0, 1)), use: [{ do: 'ride', at: [3.2, AXLE + 0.36, 0], turn: -PI / 2, small: true }, { do: 'ride', at: [-3.2, AXLE + 0.36, 0], turn: PI / 2, small: true }],
    make(Y) {
      for (const s of [-1, 1]) Y.rod([[-0.95, -1.0, s * 0.85], [0, AXLE + 0.12, s * 0.62], [0.95, -1.0, s * 0.85]], 6, 0.19, C.BARK, M.WOOD, { up: [0, 0, 1] }); Y.rod([[0, AXLE, -0.95], [0, AXLE, 0.95]], 7, 0.17, C.TWIG, M.WOOD); for (const s of [-1, 1]) face(Y, 0, AXLE, 0.95, 0.17, 7, C.TWIG, M.WOOD);
      Y.move(A.SPIN, [0, AXLE, 0]); Y.dye = 1; Y.box(0, AXLE + 0.05, 0, 8.4, 0.26, 1.25, ONE, M.PAINT, { round: 0.08, under: true }); Y.dye = 0;
      for (const s of [-1, 1]) { Y.box(s * 3.3, AXLE + 0.30, 0, 1.5, 0.14, 1.12, WHITE, M.PAINT, { round: 0.07 }); const arc = []; for (let i = 0; i <= 6; i++) { const a = PI * i / 6; arc.push([s * 2.15, AXLE + 0.28 + Math.sin(a) * 0.95, -Math.cos(a) * 0.5]); } Y.rod(arc, 6, 0.10, C.BARK, M.WOOD, { up: [1, 0, 0] }); Y.box(s * 1.2, AXLE + 0.30, 0, 0.45, 0.03, 1.18, WHITE, M.PAINT, { round: 0.01 }); } Y.move();
    } });

  /* ---------- a table for a picnic, with a checked cloth and good things on it ---------- */
  V.kind('picnic', { code: 71, chest: 'fun', name: 'Picnic', r: 3.5, top: 2.8, pose: 0.4, hues: from(0), use: [{ do: 'eat', at: [0, 0, 5.4], turn: PI }, { do: 'eat', at: [0, 0, -5.4], turn: 0 }, { do: 'eat', at: [4.3, 0, 0], turn: -PI / 2, small: true }], make(Y) {
    const nx = 8, nz = 5, q = 0.68, T = 1.62, W = nx * q, D = nz * q, cream = [0.90, 0.86, 0.76]; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const d = (i + j) % 2 === 0, c = d ? ONE : cream; Y.dye = d ? 1 : 0; Y.sheet(1, 1, (u, v) => [(i + u) * q - W / 2, T, D / 2 - (j + v) * q, c[0], c[1], c[2], M.PAINT, u, v]); }
    /* the edge of the cloth hangs down in points */
    for (const [n, w, d, yaw] of [[nx, W, D, 0], [nz, D, W, PI / 2], [nx, W, D, PI], [nz, D, W, -PI / 2]]) { Y.at(0, 0, 0, yaw); for (let i = 0; i < n; i++) { const e = i % 2 === 0, c = e ? ONE : cream; Y.dye = e ? 1 : 0; Y.sheet(2, 1, (u, v, k) => [(i + u) * q - w / 2, v ? T : T - (k === 1 ? 0.62 : 0.34), d / 2 + (v ? 0 : 0.10), c[0] * 0.9, c[1] * 0.9, c[2] * 0.9, M.CLOTH, u, v]); } } Y.at(0, 0, 0); Y.dye = 0;
    for (const s of [-1, 1]) { for (const e of [-1, 1]) Y.rod([[s * 1.9, -1.2, e * 1.35], [s * 1.9, T - 0.05, e * 0.5]], 6, 0.15, C.BARK, M.WOOD); Y.rod([[-2.7, 0.55, s * 2.55], [2.7, 0.55, s * 2.55]], 8, 0.36, C.TWIG, M.WOOD); for (const e of [-1, 1]) { Y.rod([[e * 1.8, -1.2, s * 2.55], [e * 1.8, 0.4, s * 2.55]], 6, 0.22, C.BARK, M.WOOD); Y.sheet(8, 1, (u, v) => { const a = u * TAU, r = 0.36 * (1 - v); return [e * 2.7, 0.55 + -Math.cos(a) * r, s * 2.55 - e * Math.sin(a) * r, 0.52, 0.36, 0.20, M.WOOD, u, v]; }, true); } }
    /* a cake with berries, half a melon, a pie, a fish on a plate and a jug */
    Y.wheel([[0.86, 0, 0.8], [0.88, 0.06, 1], [0, 0.07, 1]], 14, WHITE, M.PAINT, 1, 1, { y: T }); Y.wheel([[0.66, 0.05, 0.8], [0.68, 0.36, 1], [0.70, 0.38, 1]], 14, [0.62, 0.34, 0.14], M.PAINT, 1, 1, { y: T }); Y.wheel([[0.72, 0.34, 0.9], [0.75, 0.62, 1], [0.64, 0.74, 1], [0, 0.76, 1]], 14, [0.95, 0.42, 0.55], M.PAINT, 1, 1, { y: T, bend: (a, y) => (y < 0.4 ? 1 + 0.05 * Math.sin(a * 7) : 1) }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; Y.ball(Math.sin(a) * 0.48, T + 0.82, Math.cos(a) * 0.48, 0.14, [0.75, 0.04, 0.05], M.PAINT, { n: 6, m: 3 }); }
    Y.wheel([[0.22, 0, 0.7], [0.48, 0.14, 0.9], [0.61, 0.38, 1], [0.64, 0.62, 1]], 12, [0.05, 0.26, 0.04], M.PAINT, 1, 1, { x: -1.75, y: T, z: 0.55 }); Y.wheel([[0.64, 0, 1], [0.54, 0.01, 1]], 12, [0.80, 0.84, 0.60], M.PAINT, 1, 1, { x: -1.75, y: T + 0.62, z: 0.55 }); Y.wheel([[0.54, 0.01, 1], [0, 0.04, 1]], 12, [0.86, 0.08, 0.07], M.PAINT, 1, 1, { x: -1.75, y: T + 0.62, z: 0.55 }); Y.fine = true; for (let k = 0; k < 5; k++) Y.ball(-1.75 + Math.sin(k * 1.26) * 0.3, T + 0.65, 0.55 + Math.cos(k * 1.26) * 0.3, 0.05, DARK, M.PAINT, { n: 4, m: 2 }); Y.fine = false;
    Y.wheel([[0.78, 0, 0.8], [0.82, 0.06, 1], [0, 0.07, 1]], 12, WHITE, M.PAINT, 1, 1, { x: 1.75, y: T, z: 0.55 }); fish(Y, 1.8, T + 0.06, 0.55, 0.5, 0.66, [0.92, 0.40, 0.08], true);
    Y.wheel([[0.30, 0, 0.7], [0.38, 0.25, 1], [0.30, 0.62, 1], [0.24, 0.80, 1], [0.30, 0.95, 1], [0.22, 0.93, 0.7], [0, 0.72, 0.4]], 10, [0.04, 0.30, 0.55], M.SHINY, 1, 1, { x: 1.5, y: T, z: -0.95 }); Y.wheel([[0.46, 0, 0.8], [0.60, 0.22, 1], [0.50, 0.24, 1], [0.44, 0.34, 1], [0, 0.42, 1]], 12, [0.72, 0.38, 0.10], M.PAINT, 1, 1, { x: -1.5, y: T, z: -0.85 });
  } });
})();
/* ===== the village: everything the fingers do. The tray with its six chests, putting pieces down, moving and changing them, the camera above the meadow, presents, the shelf with three villages, and the chapter itself ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, { clamp, sst, lerp, TAU } = V, PI = Math.PI, fly = SPK.fly, S = fly.s, doc = typeof document !== 'undefined' && document.createElement ? document : null, $ = id => doc.getElementById(id);
  const T = () => window.FLYTEST || {}, ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), turnTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }, play = (n, o) => { try { SPK.sound.play(n, o); } catch (e) { /* silent, then */ } };
  const tell = t => { try { SPK.scene.voice.say(t, ''); } catch (e) { /* silent, then */ } }, bubble = (t, ms) => { try { SPK.ui.say(t, ms); } catch (e) { /* no page */ } };
  let on = false, ui = null, prep = false, open_ = 0, sel = null, joy = 0, plain = null, calm = 0;   // (on: the camera is ours. prep: behind the curtain. open_: the chest that is open. sel: the kind that was tapped in the tray)

  /* ---------- the camera: looks at a place on the ground (x, z) from `dist` away. yaw PI/4: it stands in the south-east, so the sea is on the left and the sun is on everything ---------- */
  const NEAR = 20, HOME = PI / 4, FOV = 45, TAN = Math.tan(FOV * PI / 360), cam = { x: V.C[0], y: 33, z: V.C[1], yaw: HOME, dist: 34, turn: 0, vx: 0, vz: 0, far: 58 }, used = { x: 0, z: 0 }, from = { pos: [0, 0, 0], at: [0, 0, 0], fov: 50, t: 1, T: 1 };
  const out = { pos: [0, 0, 0], at: [0, 0, 0], fov: FOV, roll: 0, focus: { x: 0, y: 0, z: 0 } }, L = { W: 1180, H: 820, top: 620, row: 30, rowW: 1100, cell: 102, tray: 190, right: 90, head: 0 };
  function home() { let x = V.C[0], z = V.C[1], n = 1; for (const p of V.all) { x += p.x; z += p.z; n++; } cam.x = lerp(V.C[0], x / n, 0.7); cam.z = lerp(V.C[1], z / n, 0.7); cam.y = V.floor(cam.x, cam.z); cam.yaw = HOME; cam.turn = cam.vx = cam.vz = 0; cam.far = L.W < L.H ? 74 : 60; cam.dist = L.W < L.H ? 47 : 37; }
  function view(dt, aspect) {
    if (cam.turn) { const d = Math.abs(cam.turn) < 0.002 ? cam.turn : cam.turn * (1 - Math.exp(-6 * dt)); cam.yaw += d; cam.turn -= d; } cam.y = ease(cam.y, V.floor(cam.x, cam.z), 3, dt);
    const el = lerp(35, 45, clamp((cam.dist - NEAR) / (cam.far - NEAR), 0, 1)) * PI / 180, c = Math.cos(el), s = Math.sin(el), hx = Math.sin(cam.yaw), hz = Math.cos(cam.yaw), low = cam.dist * TAN * clamp(L.tray / L.H, 0, 0.5) / s;   // (low: the tray hides the lowest part of the picture, so the middle is a little higher)
    used.x = cam.x; used.z = cam.z; const p = out.pos, a = out.at; a[0] = cam.x + hx * low; a[1] = cam.y + 1; a[2] = cam.z + hz * low; p[0] = a[0] + hx * c * cam.dist; p[1] = a[1] + s * cam.dist; p[2] = a[2] + hz * c * cam.dist; p[1] = Math.max(p[1], fly.floor(p[0], p[2]) + 3); out.fov = FOV;
    if (from.t < 1) { from.t = Math.min(1, from.t + dt / from.T); const k = sst(0, 1, from.t); for (let i = 0; i < 3; i++) { p[i] = lerp(from.pos[i], p[i], k); a[i] = lerp(from.at[i], a[i], k); } p[1] = Math.max(p[1], fly.floor(p[0], p[2]) + 1.5); out.fov = lerp(from.fov, FOV, k); }
    out.focus.x = cam.x; out.focus.z = cam.z; out.focus.y = fly.floor(cam.x, cam.z) + (cam.dist > 50 ? 36 : 16); return out;   // (as if somebody flew that high: so wide are the shadows spread)
  }
  function look(dt, aspect) { if (on && !prep && S.mode !== 'film') V.close(); return on ? view(dt, aspect) : (plain || look0).call(fly, dt, aspect); } const look0 = fly.look;   // (somebody else has taken the dragon: a friend opened a chapter, the book was opened)

  /* ---------- the child's own dragon sits at the edge and watches ---------- */
  const seat = { x: 0, z: 0, yaw: 0 }, G = { t: 9, T: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, far: false }; let sitK = 0, ay = 0, ap = 0;
  function choose(x0, z0) {   // (flat dry grass where nothing stands, to the right of the middle and a little behind it; or near x0, z0)
    const tall = L.W < L.H, u = tall ? 7 : 15, v = tall ? 13 : 6, c = Math.cos(HOME), s = Math.sin(HOME), gx = x0 === undefined ? V.C[0] + c * u - s * v : x0, gz = x0 === undefined ? V.C[1] - s * u - c * v : z0; let best = 1e9;
    for (let r = 10; r <= 32; r += 4.4) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = V.C[0] + Math.cos(a) * r, z = V.C[1] + Math.sin(a) * r, y = V.ground(x, z); let q = Math.hypot(x - gx, z - gz) * 0.6; if (y < V.SEA + 0.7) q += 60; for (let k = 0; k < 4; k++) q += Math.abs(V.ground(x + (k - 1.5) * 1.6, z + (k % 2 ? 2 : -2)) - y) * 5; if (fly.tops(x, z) > y + 3) q += 40; for (const p of V.all) { const d = Math.hypot(p.x - x, p.z - z) - p.r * (p.K.flat ? 0.6 : 1); if (d < 5) q += (5 - d) * 9; } if (q < best) { best = q; seat.x = x; seat.z = z; } }
    const cx = Math.sin(HOME), cz = Math.cos(HOME), mx = V.C[0] - seat.x, mz = V.C[1] - seat.z, l = Math.hypot(mx, mz) || 1; seat.yaw = Math.atan2(-(cx + mx / l * 0.75), -(cz + mz / l * 0.75));
  }
  const slope = () => { const f = V.ground(seat.x, seat.z), x = Math.sin(seat.yaw), z = Math.cos(seat.yaw); return Math.atan2(f - V.ground(seat.x + x * 2.2, seat.z + z * 2.2), 2.2) * 0.8; };
  function glide(secs) { const a = Math.sin(S.yaw), b = Math.cos(S.yaw), far = Math.hypot(S.x - seat.x, S.z - seat.z), t = secs || clamp(far / 12, 2.2, 4.6); G.T = t; G.t = 0; G.x = S.x; G.y = S.y; G.z = S.z; G.vx = -a * S.speed * t; G.vy = Math.sin(S.pitch) * S.speed * t; G.vz = -b * S.speed * t; G.yaw = S.yaw; G.pitch = S.pitch; G.roll = S.roll; G.far = far > 3; sitK = 0; }
  function perch(dt) {
    const D = fly.pose; S.turn = 0; S.lift = 0; S.slow = 0; S.speed = 0; if (G.t < G.T + 0.8) {
      G.t += dt; const u = clamp(G.t / G.T, 0, 1), e = u * u * (3 - 2 * u), h1 = u * (1 - u) * (1 - u), h2 = u * u * (u - 1), y1 = V.floor(seat.x, seat.z); S.x = G.x + (seat.x - G.x) * e + G.vx * h1; S.z = G.z + (seat.z - G.z) * e + G.vz * h1; S.y = Math.max(G.y + (y1 - G.y) * e + G.vy * h1 - 9 * h2, V.floor(S.x, S.z) + (fly.tops(S.x, S.z) + 1.5 - V.floor(S.x, S.z)) * (1 - sst(0.35, 0.7, u)) * sst(0, 0.2, u));
      const go = G.far ? Math.atan2(G.x - seat.x, G.z - seat.z) : seat.yaw, mid = G.yaw + turnTo(G.yaw, go) * sst(0, 0.45, u); S.yaw = mid + turnTo(mid, seat.yaw) * sst(0.45, 0.94, u); S.roll = G.roll * (1 - sst(0, 0.4, u)); S.pitch = G.pitch * (1 - sst(0, 0.4, u)) + 0.42 * sst(0.35, 0.75, u) * (1 - sst(0.8, 1, u)) + slope() * sst(0.8, 1, u); S.legs = 1 - sst(0.62, 0.93, u); S.glide = u < 0.5 ? 0.8 * (1 - u * 2) : 0; S.fold = sst(0.93, 1, u) * 0.4 + 0.6 * sst(G.T, G.T + 0.7, G.t); S.beat = 1.1 + 0.5 * u; if (u >= 1 && G.t - dt < G.T) { play('land'); try { SPK.fx.burst('dust', [S.x, S.y + 0.2, S.z], { size: 1.6, n: 10 }); } catch (e) { /* no dust */ } }
    } else { S.x = seat.x; S.z = seat.z; S.y = V.floor(S.x, S.z); S.yaw = seat.yaw; S.pitch = slope(); S.roll = 0; S.legs = 0; S.fold = 1 - 0.75 * Math.min(1, joy * 1.4); S.beat = joy > 0 ? 1.5 : 0; sitK = ease(sitK, joy > 0.05 ? 0 : 0.9, 4, dt); }
    joy = Math.max(0, joy - dt / 1.6); D.sit = sitK; D.cheer = 0.75 * sst(0, 0.35, joy) * (1 - 0.35 * Math.abs(Math.sin(S.t * 7))); D.mood = joy > 0.02 ? 'laugh' : undefined; D.moodK = Math.min(1, joy * 3);
    /* its head follows what is being carried (or what was touched last, or the middle of the village) */
    const g = V.ghost || V.picked, x = g ? g.x : V.C[0], z = g ? g.z : V.C[1], y = g ? (g.y || 33) + 1 : 34, dx = x - S.x, dz = z - S.z; ay = ease(ay, clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.35, 1.35) + (g ? 0 : 0.25 * Math.sin(S.t * 0.6)), g ? 5 : 1.5, dt); ap = ease(ap, clamp(Math.atan2(y - S.y - 3, Math.hypot(dx, dz)), -0.6, 0.4), 4, dt); S.aimYaw = ay; S.aimPitch = ap;
  }

  /* ---------- opening and closing ---------- */
  function mine() { if (fly.look !== look) plain = fly.look; fly.look = look; on = true; S.mode = 'film'; for (const n of ['speed', 'turn', 'breath', 'jaw', 'slow', 'brake', 'lift', 'hide', 'park', 'whirl', 'admire', 'side', 'round']) if (typeof S[n] === 'number') S[n] = n === 'speed' ? S.speed : 0; S.aim = null; S.near = S.hang = false; joy = 0; }
  function show(yes) { V.building = yes; if (!doc || !doc.body) return; doc.body.classList.toggle('vbuild', yes); if (ui) ui.box.hidden = !yes; }
  /* from: 'begin' (behind the curtain), 'start' (the curtain has just gone up), or nothing (out of the air) */
  V.open = function (how) {
    if (fly.wet || (how === undefined && (S.mode !== 'fly' || !V.here()))) return false; dress(); layout(); if (on) V.close(); const air = how !== 'begin' && how !== 'start', c = SPK.cam;
    if (air) { const cy = Math.cos(SPK.pitch), d = 24; for (let i = 0; i < 3; i++) from.pos[i] = c[i]; from.at[0] = c[0] - Math.sin(SPK.yaw) * cy * d; from.at[1] = c[1] + Math.sin(SPK.pitch) * d; from.at[2] = c[2] - Math.cos(SPK.yaw) * cy * d; from.fov = clamp(fly.cam.fov || 50, 20, 100); }
    mine(); home(); choose(); prep = how === 'begin';
    if (air) { from.t = 0; from.T = 2.0; glide(); play('leap'); }
    else if (prep) { from.t = 1; S.x = seat.x; S.z = seat.z; S.y = V.floor(S.x, S.z); S.yaw = seat.yaw; S.speed = 0; G.t = 99; sitK = 0.9; perch(0); return true; }
    else { const k = cam.yaw - 0.55, d = cam.dist * 1.75; from.t = 0; from.T = 2.8; from.fov = FOV; from.at[0] = cam.x; from.at[1] = cam.y + 5; from.at[2] = cam.z; from.pos[0] = cam.x + Math.sin(k) * d * 0.88; from.pos[1] = cam.y + d * 0.42; from.pos[2] = cam.z + Math.cos(k) * d * 0.88; const a = HOME + 0.9; S.x = seat.x + Math.sin(a) * 30; S.z = seat.z + Math.cos(a) * 30; S.y = V.floor(seat.x, seat.z) + 17; S.yaw = a; S.pitch = -0.2; S.roll = 0; S.speed = 12; S.fold = 0; S.legs = 1; glide(3.2); }
    prep = false; sel = null; V.picked = V.ghost = null; V.lifted = false; show(true); chest(open_); marks(); calm = 0; helpT = 0; said = false; return true;
  };
  /* up: takes off, and the camera glides after it. Otherwise everything is put back at once */
  V.close = function (up) {
    if (!on) return; on = prep = false; drop(); V.ghost = V.picked = null; V.lifted = false; sel = null; show(false); shelf(false); if (gift.t >= 0) arrived(); hand(false); const D = fly.pose; delete D.sit; delete D.cheer; delete D.mood; delete D.moodK; S.beat = undefined; S.aimYaw = S.aimPitch = 0; if (fly.look === look) fly.look = plain || look0;
    if (S.mode === 'film') { const C = fly.cam; if (up) { for (let i = 0; i < 3; i++) { C.pos[i] = out.pos[i]; C.at[i] = out.at[i]; } C.fov = out.fov; C.snap = true; C.side = C.p = C.q = 0; S.mode = 'stand'; fly.takeOff(); play('takeoff'); } else { S.mode = 'fly'; S.speed = 9; S.y += 5; S.fold = 0; S.legs = 1; S.pitch = S.roll = 0; C.snap = true; } }
    if (V.save) V.save();
  };

  /* ---------- the hour. The land was lit for one hour when it was made; so that one is put back when the chapter is over ---------- */
  const HOURS = ['noon', 'gold', 'sunset', 'night', 'dawn'], plainHour = h => HOURS.includes(h); let hour0 = null;
  V.setHour = function (name) { if (!plainHour(name) || !plainHour(SPK.sky.name) || name === SPK.sky.name) return false; if (hour0 === null) hour0 = SPK.sky.name; SPK.sky.set(name, 5); return true; };
  const over = () => { if (on) V.close(); if (hour0 !== null) { const h = hour0; hour0 = null; if (plainHour(SPK.sky.name)) SPK.sky.set(h, 0); } };
  if (SPK.story && SPK.story.stop) { const stop0 = SPK.story.stop; SPK.story.stop = function () { try { over(); } catch (e) { /* the story goes on */ } return stop0.apply(this, arguments); }; }   // (however it ends: menu, book, a friend's chapter)

  /* ---------- the chapter ---------- */
  let pics = null, picN = 0, picWait = 0; const iconStep = () => { if (!pics) pics = V.iconSteps ? V.iconSteps() : []; if (picN < pics.length) { pics[picN++](); if (picN >= pics.length && ui) paint(); } return picN >= pics.length; }, ready = () => V.ready_() && pics && picN >= pics.length;
  SPK.chapters[V.N] = {
    name: 'Build a village', short: 'Build a village for the dragons', place: 'bay', get hour() { const h = SPK.book && SPK.book.hour; return plainHour(h) ? h : 'noon'; },
    get prepare() { if (ready()) return []; const l = []; for (let i = 0; i < 44; i++) l.push(() => { if (!V.ready_()) V.buildStep(); }); l.push(() => { V.build(); }); for (let i = 0; i < 34; i++) l.push(iconStep); l.push(() => { while (!iconStep()) { /* the rest */ } }); return l; },
    job: () => 'Build a village for the dragons', begin() { V.open('begin'); }, start() { try { SPK.kit.phase('free'); SPK.kit.mood('hope'); SPK.music.play('bay'); } catch (e) { /* quiet, then */ } V.open('start'); },
    step() { /* V.steps does it, in free flight too */ }, stop() { over(); }, share: () => null, heard() { /* 8net.js listens itself */ }, news() { /* so too */ }, alone() { /* the village stays */ }, more() { /* there is no end */ },
  };

  /* ---------- presents: after so many pieces another one comes ---------- */
  const AFTER = [4, 9, 15, 22, 30, 39, 49, 60, 72, 85, 99, 114]; let gifts = null, undoing = false; const list = () => gifts || (gifts = V.order.filter(k => V.kinds[k].gift).sort((a, b) => V.kinds[a].gift - V.kinds[b].gift)), got = k => !V.kinds[k].gift || list().indexOf(k) < V.state().g;
  const due = () => { const q = V.state(); let n = 0; while (n < AFTER.length && q.b >= AFTER[n]) n++; return Math.min(n, list().length) > q.g; };
  V.on((what, p, me) => { if (what === 'add' && me && !undoing) V.state().b++; if (on && what === 'add' && p && G.t > G.T + 0.8 && !p.K.flat && Math.hypot(p.x - S.x, p.z - S.z) < p.r + 3.2) { choose(S.x, S.z); S.speed = 0; glide(1.5); } if (what === 'load') { if (V.picked && !V.by.has(V.picked.id)) V.picked = null; } marksDue = true; }); let marksDue = false;   // (somebody builds where the dragon sits: it hops aside)
  const gift = { t: -1, k: null };
  function unwrap() { const k = list()[V.state().g]; if (!k || gift.t >= 0) return; V.state().g++; V.keep(); gift.t = 0; gift.k = k; copy(ui.gpic, k); ui.gift.hidden = false; ui.gift.className = ''; ui.gpic.style.transform = ''; play('fanfare'); joy = 1; tell(V.kinds[k].name + '!'); marks(); }
  function arrived() { gift.t = -1; ui.gift.hidden = true; const K = V.kinds[gift.k], i = V.chests.indexOf(K.chest); if (i < 0) return; for (const c of chests) for (const b of c.cells) b.classList.toggle('fresh', b.kind === gift.k); fill(chests[i]); chest(i); const c = chests[i], n = c.shown.indexOf(gift.k); if (n >= 0) slide(c, n * L.cell - L.rowW / 2 + L.cell / 2); play('chime'); }
  function giving(dt) { const was = gift.t; gift.t += dt; if (was < 2.9 && gift.t >= 2.9) { const i = V.chests.indexOf(V.kinds[gift.k].chest), r = chests[i].tab.getBoundingClientRect(); ui.gift.className = 'go'; ui.gpic.style.transform = `translate(${(r.left + r.width / 2 - L.W / 2).toFixed(0)}px, ${(r.top + r.height / 2 - L.H * 0.4).toFixed(0)}px) scale(.18)`; play('gust'); } if (gift.t > 3.6) arrived(); }

  /* ---------- the tray, the buttons and all that lies over the picture ---------- */
  const s_ = (d, f, m) => `<path d="${d}" fill="${f}" ${m || ''}/>`, l_ = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, pic = (b, n) => `<svg viewBox="0 0 ${n || 48} ${n || 48}" aria-hidden="true">${b}</svg>`, hutAt = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">` + s_('M-13 0V-15H13V0Z', '#f6dfae', 'stroke="#6b3a12" stroke-width="2.4"') + s_('M-19 -13Q-5 -20 0 -35Q5 -20 19 -13Q0 -7 -19 -13Z', '#d9782a', 'stroke="#6b3a12" stroke-width="2.4" stroke-linejoin="round"') + s_('M-4 0V-6A4 4 0 0 1 4 -6V0Z', '#6b3a12') + '</g>';
  const I = {
    wing: () => s_('M4 42C3 27 6 16 14 8C24 4 35 4 45 8C41 12 40 17 41 24C36 21 31 23 30 31C25 27 20 30 19 37C14 34 8 36 4 42Z', '#fff8e2', 'stroke="#7a4408" stroke-width="2.8" stroke-linejoin="round"') + l_('M14 8L40 22M14 8L29 29M14 8L18 35', '#d9922a', 2.4),
    go: () => hutAt(20, 43, 1.02) + `<g transform="rotate(38 36 20)">` + s_('M34 18H38V42H34Z', '#b9793a', 'stroke="#4a260c" stroke-width="1.6"') + s_('M27 8H42Q46 10 46 14V18H27Z', '#dfe6ec', 'stroke="#33414d" stroke-width="2" stroke-linejoin="round"') + '</g>',
    undo: () => l_('M16 9L6 19L16 29M8 19H28C37 19 42 24 42 31C42 38 36 41 29 41H21', '#7a4408', 6.4), view: () => hutAt(24, 32, 0.7) + l_('M8 26C3 34 12 42 25 42C36 42 45 37 42 29M42 29L35 32M42 29L46 35', '#ffe9b8', 4),
    turn: () => l_('M39 17A17 17 0 1 0 41 28M41 7V18H30', '#fff6dc', 5.4), drop: () => `<path class="drop" d="M24 4C30 14 39 21 39 30A15 15 0 0 1 9 30C9 21 18 14 24 4Z" fill="#d33" stroke="#fffaf0" stroke-width="3" stroke-linejoin="round"/>` + l_('M16 30C16 34 18 37 21 38', 'rgba(255,255,255,.75)', 3),
    big: () => hutAt(21, 42, 1.0) + l_('M40 25V7M33 14L40 7L47 14', '#ffe08a', 4.4), small: () => hutAt(17, 40, 0.62) + l_('M38 9V29M31 22L38 29L45 22', '#ffe08a', 4.4),
    away: () => l_('M42 5L26 22', '#e0a35c', 5) + s_('M29 18L16 25C15 33 11 38 5 41C14 45 26 44 31 34L34 24Z', '#ffd75e', 'stroke="#7a4408" stroke-width="2.4" stroke-linejoin="round"') + l_('M18 28L14 40M24 29L21 41M18 24L30 32', '#a8660f', 2) + s_('M41 28L43 33L48 35L43 37L41 42L39 37L34 35L39 33Z', '#fff'),
    noon: () => `<circle cx="24" cy="24" r="10" fill="#ffd13d"/>` + l_('M24 4V8M24 40V44M4 24H8M40 24H44M10 10L13 13M35 35L38 38M38 10L35 13M13 35L10 38', '#ffd13d', 4), gold: () => `<circle cx="30" cy="20" r="11" fill="#ffb02e"/>` + l_('M30 2V4M48 20H46M43 7L41 9M17 7L19 9', '#ffb02e', 3.6) + s_('M8 40A8 8 0 0 1 10 25A11 11 0 0 1 30 24A8 8 0 0 1 36 40Z', '#fff6e4'), sunset: () => s_('M10 30A14 14 0 0 1 38 30Z', '#ff8a3c') + l_('M3 31H45M9 37H39M16 43H32', '#8fd0e8', 3.6) + l_('M24 7V10M7 15L10 17M41 15L38 17', '#ff8a3c', 3.6),
    night: () => s_('M32 40A18 18 0 1 1 28 7A14.500 14.500 0 1 0 41 31A18 18 0 0 1 32 40Z', '#fff2b8') + s_('M37 8L39 13L44 15L39 17L37 22L35 17L30 15L35 13Z', '#fff'), dawn: () => s_('M11 32A13 13 0 0 1 37 32Z', '#ffc0a8') + l_('M3 33H45', '#ffe9d0', 3.6) + l_('M24 5V13M19 9L24 4L29 9M8 18L11 20M40 18L37 20', '#ffc0a8', 3.6),
    gift: () => s_('M10 28H54V56Q54 59 51 59H13Q10 59 10 56Z', '#e2543c', 'stroke="#6b1d10" stroke-width="2.6"') + s_('M6 18H58V30H6Z', '#f0694e', 'stroke="#6b1d10" stroke-width="2.6" stroke-linejoin="round"') + s_('M27 18H37V59H27Z', '#ffd45c') + s_('M32 18C20 18 12 13 16 7C21 2 30 9 32 18C34 9 43 2 48 7C52 13 44 18 32 18Z', '#ffd45c', 'stroke="#8a5208" stroke-width="2.4" stroke-linejoin="round"'), hand: () => s_('M20 46C15 41 10 34 8 29C7 25 12 23 14 27L18 32V8C18 3 25 3 25 8V21C34 21 41 23 41 31C41 38 38 42 37 46Z', '#fffaf0', 'stroke="#8a4a10" stroke-width="2.4" stroke-linejoin="round"') + l_('M25 22V29M31 23V30M36 25V31', '#c9925a', 2),
    arrow: () => l_('M16 7L33 24L16 41', '#fff6dc', 7), house: n => hutAt(32, 60, 1.62) + `<circle cx="32" cy="44" r="11" fill="#fffaf0" stroke="#6b3a12" stroke-width="2"/><text x="32" y="50.500" text-anchor="middle" font-size="18" font-weight="800" fill="#8a3d08">${n}</text>`,
  };
  const CSS = `body.vbuild #stick, body.vbuild #slow, body.vbuild #flap, body.vbuild #power, body.vbuild #speed, body.vbuild .snap-go, body.vbuild #vgo, body.vbuild #marks { display: none !important; } body.vbuild #play { isolation: isolate; } body.vbuild #menu, body.vbuild #say { z-index: 6; } body.vbuild #say { top: calc(84px + var(--safe-t)); }
#vgo { position: absolute; left: calc(12px + var(--safe-l)); top: calc(86px + var(--safe-t)); width: 78px; height: 78px; border-radius: 50%; background: radial-gradient(circle at 50% 28%, #7cc46a, #2b6a34); border: 3px solid var(--rim); box-shadow: 0 0 0 2px rgba(13, 33, 49, .55), 0 3px 12px rgba(0, 0, 0, .4); display: grid; place-items: center; pointer-events: auto; animation: vhop 1.5s ease-in-out infinite; } #vgo svg { width: 54px; height: 54px; } body.count #vgo { top: calc(138px + var(--safe-t)); }
#vl { position: absolute; inset: 0; z-index: 3; pointer-events: auto; touch-action: none; overflow: hidden; } #vl button { touch-action: none; } #vl canvas { display: block; pointer-events: none; }
.vb { position: absolute; width: 66px; height: 66px; border-radius: 50%; background: radial-gradient(circle at 50% 28%, #2f6b89, #12303f); border: 3px solid var(--rim); box-shadow: 0 0 0 2px rgba(13, 33, 49, .55), 0 3px 10px rgba(0, 0, 0, .35); display: grid; place-items: center; color: #fff6dc; } .vb svg { width: 44px; height: 44px; } .vb.on, #vgo:active { transform: scale(.92); }
#vl .side { right: calc(9px + var(--safe-r)); } #vhour { top: calc(84px + var(--safe-t)); } #vview { top: calc(162px + var(--safe-t)); } #vshelf { top: calc(240px + var(--safe-t)); }
#vfly { position: absolute; left: calc(14px + var(--safe-l)); top: calc(12px + var(--safe-t)); height: 74px; padding: 0 24px 0 14px; border-radius: 37px; display: flex; align-items: center; gap: 9px; font: 800 27px/1 var(--round); } #vfly svg { width: 50px; height: 50px; } #vfly.on { transform: translateY(3px); }
#vtray { position: absolute; left: calc(10px + var(--safe-l)); right: calc(10px + var(--safe-r)); bottom: calc(8px + var(--safe-b) * .8); max-width: 1260px; margin: 0 auto; }
#vtabs { position: relative; display: flex; align-items: flex-end; gap: 6px; height: 74px; padding: 0 14px; } #vtabs .tab { width: 82px; height: 66px; border-radius: 16px 16px 0 0; background: repeating-linear-gradient(92deg, rgba(60, 26, 6, .14) 0 2px, transparent 2px 9px), linear-gradient(180deg, #a56a33, #7c4820); box-shadow: inset 0 2px 0 rgba(255, 226, 170, .5), inset 0 0 0 3px rgba(70, 34, 8, .45), 0 -2px 8px rgba(6, 16, 26, .28); display: grid; place-items: center; transform: translateY(7px); transition: transform .22s cubic-bezier(.3, 1.8, .5, 1); } #vtabs .tab canvas { width: 58px; height: 58px; opacity: .92; }
#vtabs .tab.open { transform: none; background: linear-gradient(180deg, #ffe9a8, #ffcf57); box-shadow: 0 0 0 3px #fff6d8, inset 0 0 0 2px rgba(168, 102, 15, .5), 0 -3px 10px rgba(6, 16, 26, .3); } #vtabs .tab.on { transform: scale(.95); } #vtabs .gap { flex: 1; } #vundo { position: relative; width: 74px; height: 66px; border-radius: 20px; background: #fbf0d6; box-shadow: 0 3px 0 rgba(60, 28, 6, .6), 0 5px 12px rgba(6, 16, 26, .3); display: grid; place-items: center; margin-bottom: 7px; transition: opacity .25s; } #vundo svg { width: 42px; height: 42px; } #vundo.none { opacity: .45; } #vundo.on { transform: translateY(3px); }
#vpresent { width: 84px; height: 84px; margin-bottom: 4px; animation: vhop .9s ease-in-out infinite; filter: drop-shadow(0 4px 6px rgba(6, 16, 26, .4)); } #vpresent svg { width: 84px; height: 84px; } @keyframes vhop { 0%, 55%, 100% { transform: none; } 70% { transform: translateY(-13px) rotate(-5deg); } 85% { transform: translateY(0) scale(1.06, .93); } }
#vrow { position: relative; height: 116px; border-radius: 22px; overflow: hidden; background: repeating-linear-gradient(92deg, rgba(60, 26, 6, .16) 0 2px, transparent 2px 11px, rgba(255, 214, 150, .08) 11px 13px, transparent 13px 26px), linear-gradient(180deg, #b87a3e, #8c5426 55%, #6d3f1b); box-shadow: 0 12px 30px rgba(6, 16, 26, .45), inset 0 2px 0 rgba(255, 226, 170, .55), inset 0 0 0 3px rgba(70, 34, 8, .45); }
.vrun { position: absolute; left: 0; top: 11px; height: 94px; will-change: transform; } .vrun .cell { position: absolute; left: 0; top: 0; width: 92px; height: 94px; border-radius: 18px; background: radial-gradient(circle at 50% 38%, #fffaf0, #f3e2ba); box-shadow: 0 3px 0 rgba(60, 28, 6, .6); display: grid; place-items: center; } .vrun .cell canvas { width: 86px; height: 86px; } .vrun .cell b { font: 700 14px/1.1 var(--round); color: var(--ink); padding: 4px; }
.vrun .cell.sel { background: radial-gradient(circle at 50% 38%, #fffbe6, #ffcf57); box-shadow: inset 0 0 0 4px #fff6d8, inset 0 0 0 7px #d9922a, 0 3px 0 rgba(60, 28, 6, .6); } .vrun .cell.sel canvas { animation: vbob .7s ease-in-out infinite alternate; } @keyframes vbob { from { transform: scale(.96); } to { transform: scale(1.06) translateY(-2px); } } .vrun .cell.held canvas { opacity: .25; } .vrun .cell.fresh { animation: vfresh .6s ease-in-out 5 alternate; } @keyframes vfresh { to { background: #ffcf57; transform: scale(1.05); } }
.vmore { position: absolute; top: 3px; bottom: 3px; width: 46px; pointer-events: none; display: grid; place-items: center; transition: opacity .2s; opacity: 0; } .vmore svg { width: 34px; height: 34px; } .vmore.yes { opacity: 1; } .vmore.r { right: 3px; border-radius: 0 20px 20px 0; background: linear-gradient(90deg, rgba(80, 42, 14, 0), rgba(80, 42, 14, .92) 60%); } .vmore.l { left: 3px; border-radius: 20px 0 0 20px; background: linear-gradient(270deg, rgba(80, 42, 14, 0), rgba(80, 42, 14, .92) 60%); } .vmore.l svg { transform: scaleX(-1); }
#vlift { position: absolute; left: -70px; top: -70px; width: 140px; height: 140px; pointer-events: none; will-change: transform; } #vlift canvas { width: 140px; height: 140px; filter: drop-shadow(0 8px 8px rgba(6, 16, 26, .4)); }
#vring { position: absolute; left: 0; top: 0; width: 0; height: 0; will-change: transform; } #vring .vb { width: 72px; height: 72px; margin: -36px 0 0 -36px; } #vring .vb svg { width: 48px; height: 48px; } #vring .vb.no { opacity: .4; } #vring.pop .vb { animation: vpop .28s cubic-bezier(.3, 1.8, .5, 1) backwards; } @keyframes vpop { from { opacity: 0; transform: scale(.3); } }
#vbooks { position: absolute; right: calc(88px + var(--safe-r)); top: calc(170px + var(--safe-t)); display: flex; gap: 14px; padding: 16px; border-radius: 24px; background: linear-gradient(180deg, #b87a3e, #7c4820); box-shadow: 0 12px 30px rgba(6, 16, 26, .5), inset 0 2px 0 rgba(255, 226, 170, .55), inset 0 0 0 3px rgba(70, 34, 8, .45); } #vbooks button { width: 128px; height: 150px; border-radius: 18px; background: linear-gradient(180deg, #bfe4f4, #eaf4d8 60%, #9ccb6e); display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 8px 6px 9px; box-shadow: 0 4px 0 rgba(60, 28, 6, .6); } #vbooks button.open { box-shadow: 0 0 0 4px #fff6d8, 0 0 0 7px var(--gold2); } #vbooks button > svg { width: 88px; height: 88px; } #vbooks span { display: flex; flex-wrap: wrap; justify-content: center; height: 34px; } #vbooks span svg { width: 17px; height: 17px; } #vbooks button.on { transform: scale(.95); }
#vgift { position: absolute; inset: 0; z-index: 5; } #vgift::before { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at 50% 40%, rgba(255, 236, 170, .72), rgba(20, 40, 60, .52) 62%); animation: seep .4s both; } #vgift i { position: absolute; left: 50%; top: 40%; width: 640px; height: 640px; margin: -320px 0 0 -320px; border-radius: 50%; background: repeating-conic-gradient(rgba(255, 214, 90, .85) 0 12deg, rgba(255, 214, 90, 0) 12deg 30deg); -webkit-mask: radial-gradient(closest-side, #000 30%, transparent); mask: radial-gradient(closest-side, #000 30%, transparent); animation: vspin 9s linear infinite; } @keyframes vspin { to { transform: rotate(360deg); } } #vgift canvas { position: absolute; left: 50%; top: 40%; width: 300px; height: 300px; margin: -150px 0 0 -150px; animation: vburst .6s cubic-bezier(.3, 1.8, .5, 1); transition: transform .6s cubic-bezier(.5, 0, .7, .6); } @keyframes vburst { from { transform: scale(.1) rotate(-40deg); } } #vgift.go::before, #vgift.go i { opacity: 0; transition: opacity .4s; }
#vhand { position: absolute; left: 0; top: 0; pointer-events: none; z-index: 4; will-change: transform; } #vhand canvas { position: absolute; left: -62px; top: -128px; width: 124px; height: 124px; } #vhand svg { position: absolute; left: -22px; top: -8px; width: 78px; height: 78px; filter: drop-shadow(0 4px 5px rgba(6, 16, 26, .45)); }
@media (max-width: 800px) { #vtabs { gap: 4px; padding: 0 8px; } #vtabs .tab { width: 76px; } #vfly { height: 68px; font-size: 24px; } #vbooks { gap: 10px; padding: 12px; } #vbooks button { width: 112px; } }`;
  const TYPICAL = { home: 'hut', light: 'post', way: 'bridge', garden: 'flowers', fun: 'slide', land: 'hill' }, NAMES = { home: 'Houses', light: 'Lights', way: 'Paths and bridges', garden: 'Garden', fun: 'Things to play with', land: 'Hills and water' }, chests = [];
  const el = (t, c, h) => { const e = doc.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, put = (a, b) => { try { a.append(b); } catch (e) { /* (only in simulators) */ } }, btn = (v, c, h, name, id) => { const b = el('button', c, h); b.dataset.v = v; b.setAttribute('aria-label', name); if (id) b.id = id; return b; };
  const copy = (c, k) => { const i = V.icon && V.icon(k); try { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (i) g.drawImage(i, 0, 0, c.width, c.height); } catch (e) { /* (only in simulators) */ } }, small = () => { const c = doc.createElement('canvas'); c.width = c.height = 144; return c; };
  let go = null;
  function dress() {
    if (ui || !doc || !doc.body || !$('play')) return; const st = el('style'); st.textContent = CSS; doc.head.append(st); const box = el('div'); box.id = 'vl'; box.hidden = true; ui = { box, fly: btn('fly', 'gold', pic(I.wing()) + '<span>Fly!</span>', 'Fly!', 'vfly'), hour: btn('hour', 'vb side', '', 'Day and night', 'vhour'), view: btn('view', 'vb side', pic(I.view()), 'Look from another side', 'vview'), shelf: btn('shelf', 'vb side', pic(hutAt(14, 40, 0.62) + hutAt(34, 40, 0.62) + hutAt(24, 24, 0.55)), 'My villages', 'vshelf'), tray: el('div'), tabs: el('div'), row: el('div'), undo: btn('undo', '', pic(I.undo()), 'One step back', 'vundo'), present: btn('gift', '', pic(I.gift(), 64), 'A present!', 'vpresent'), left: el('div', 'vmore l', pic(I.arrow())), right: el('div', 'vmore r', pic(I.arrow())), lift: el('div'), lpic: small(), ring: el('div', 'pop'), books: el('div'), gift: el('div', '', '<i></i>'), gpic: small(), hand: el('div'), hpic: small() };
    ui.tray.id = 'vtray'; ui.tabs.id = 'vtabs'; ui.row.id = 'vrow'; ui.lift.id = 'vlift'; ui.ring.id = 'vring'; ui.books.id = 'vbooks'; ui.gift.id = 'vgift'; ui.gift.dataset.v = 'opened'; ui.hand.id = 'vhand'; ui.lift.hidden = ui.ring.hidden = ui.books.hidden = ui.gift.hidden = ui.hand.hidden = ui.present.hidden = true; put(ui.lift, ui.lpic); put(ui.gift, ui.gpic); put(ui.hand, ui.hpic); ui.hand.append(el('div', '', pic(I.hand())));
    V.chests.forEach((id, i) => { const c = { id, i, run: el('div', 'vrun'), cells: [], shown: [], x: 0, v: 0, max: 0, tab: btn('tab', 'tab', '', NAMES[id]), pic: small() }; c.tab.dataset.n = i; put(c.tab, c.pic); ui.tabs.append(c.tab); for (const k of V.order) if (V.kinds[k].chest === id) { const b = btn('piece', 'cell', '', V.kinds[k].name); b.kind = k; b.chest = c; b.pic = small(); put(b, b.pic); c.cells.push(b); c.run.append(b); } ui.row.append(c.run); chests.push(c); });
    ui.tabs.append(el('div', 'gap'), ui.present, ui.undo); ui.row.append(ui.left, ui.right); ui.tray.append(ui.tabs, ui.row);
    ui.acts = {}; [['turn', 'Turn it'], ['drop', 'Another colour'], ['big', 'Bigger'], ['small', 'Smaller'], ['away', 'Away with it']].forEach(([n, t], i) => { const b = btn(n, 'vb', pic(I[n]()), t), a = -PI / 2 + i / 5 * TAU; b.style.left = Math.round(Math.cos(a) * RING) + 'px'; b.style.top = Math.round(Math.sin(a) * RING) + 'px'; b.style.animationDelay = i * 0.035 + 's'; ui.acts[n] = b; ui.ring.append(b); });
    for (let i = 0; i < 3; i++) { const b = btn('slot', '', pic(I.house(i + 1), 64) + '<span></span>', 'Village ' + (i + 1)); b.dataset.n = i; ui.books.append(b); }
    box.append(ui.fly, ui.hour, ui.view, ui.shelf, ui.ring, ui.tray, ui.books, ui.lift, ui.hand, ui.gift); $('play').append(box); wire(box); paint(); if (window.addEventListener) window.addEventListener('resize', () => { drop(); setTimeout(layout, 60); setTimeout(layout, 500); });
  }
  const RING = 92;
  function paint() { for (const c of chests) { const t = c.cells.some(b => b.kind === TYPICAL[c.id]) ? TYPICAL[c.id] : c.cells.length ? c.cells[0].kind : null; if (t) copy(c.pic, t); for (const b of c.cells) copy(b.pic, b.kind); } }
  function layout() { if (!ui) return; const v = $('view'); L.W = v.clientWidth || 1180; L.H = v.clientHeight || 820; L.ok = false; L.cell = L.W < 800 ? 100 : 104; const hid = ui.box.hidden, r = (ui.box.hidden = false, ui.row.getBoundingClientRect()), t = ui.tabs.getBoundingClientRect(), f = ui.fly.getBoundingClientRect(); ui.box.hidden = hid; if (r.width > 50 && r.top > 50) { L.ok = true; L.row = r.left; L.rowW = r.width; L.rowY = r.top; L.top = t.top + 8; L.tray = L.H - t.top; L.head = f.top; } else { L.rowW = L.W - 20; L.top = L.H - 200; L.rowY = L.top + 70; L.tray = 190; } for (const c of chests) fill(c); }
  /* which pieces are in a chest just now (presents that have not come yet are not shown) */
  function fill(c) { c.shown.length = 0; for (const b of c.cells) { const y = got(b.kind); b.hidden = !y; if (y) { b.style.transform = `translate3d(${c.shown.length * L.cell}px, 0, 0)`; c.shown.push(b.kind); } } const w = c.shown.length * L.cell - (L.cell - 92); c.max = Math.max(0, w + 24 - L.rowW); c.pad = c.max > 0 ? 12 : (L.rowW - w) / 2; slide(c, c.x); }
  function slide(c, x) { c.x = clamp(x, 0, c.max); c.run.style.transform = `translate3d(${(c.pad - c.x).toFixed(1)}px, 0, 0)`; if (c.i === open_) { ui.left.classList.toggle('yes', c.x > 8); ui.right.classList.toggle('yes', c.x < c.max - 8); } }
  function chest(i) { if (!ui) return; open_ = i; for (const c of chests) { c.run.hidden = c.i !== i; c.tab.classList.toggle('open', c.i === i); } slide(chests[i], chests[i].x); }
  function select(k) { sel = k; for (const c of chests) for (const b of c.cells) { b.classList.toggle('sel', b.kind === k); if (k) b.classList.remove('fresh'); } }
  let hourShown = '';
  function marks() { marksDue = false; if (!ui) return; ui.undo.classList.toggle('none', !V.past.length); ui.present.hidden = !due() || gift.t >= 0; ui.shelf.hidden = !!V.guest; const h = SPK.sky.name; ui.hour.hidden = !plainHour(h); if (h !== hourShown && I[h]) { hourShown = h; ui.hour.innerHTML = pic(I[h]()); } }
  function shelf(yes) {
    if (!ui) return; ui.books.hidden = !yes; if (!yes) return; const q = V.state(); for (let i = 0; i < 3; i++) { const b = ui.books.children[i], row = i === q.at ? V.write() : q.s[i]; let n = 0; for (let k = 0; k + 6 < row.length; k += 7) n++; b.classList.toggle('open', i === q.at); b.lastElementChild.innerHTML = pic(hutAt(24, 44, 1.1)).repeat(n ? clamp(Math.ceil(n / 8), 1, 12) : 0); }
  }

  /* the ring of buttons round the piece that was touched: always completely on the screen */
  let ringP = null, ringX = -1, ringY = -1, ringC = -1; const srgb = v => Math.round(255 * Math.pow(clamp(v, 0, 1), 1 / 2.2));
  function ring() {
    const p = V.lifted ? null : V.picked; if (p !== ringP) { ringP = p; ringX = -1; ringC = -1; ui.ring.hidden = !p; if (p) { ui.ring.classList.remove('pop'); void ui.ring.offsetWidth; ui.ring.classList.add('pop'); } } if (!p) return;
    const m = SPK.vp, c = SPK.cam, x = p.x - c[0], y = p.y + p.K.top * p.size * 0.45 - c[1], z = p.z - c[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w > 0.5) { const e = RING + 42, sx = clamp(((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * L.W, e + 4, L.W - e - 78), sy = clamp((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * L.H, e + L.head, L.top - e + 16); if (Math.abs(sx - ringX) + Math.abs(sy - ringY) > 0.6) { ringX = sx; ringY = sy; ui.ring.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`; } }
    const k = p.c * 10 + p.s; if (k !== ringC) { ringC = k; const K = p.K, many = K.hues.length > 1 || !!K.hue; ui.acts.drop.hidden = !many; if (many) { const h = V.hue({ K, k: p.k, c: (p.c + 1) % K.hues.length, id: p.id, x: p.x, z: p.z }) || [1, 1, 1], d = ui.acts.drop.querySelector('.drop'); if (d) d.setAttribute('fill', `rgb(${srgb(h[0])}, ${srgb(h[1])}, ${srgb(h[2])})`); } ui.acts.big.classList.toggle('no', p.s > 3); ui.acts.small.classList.toggle('no', p.s < 1); }
  }

  /* ---------- building ---------- */
  const tone = {}; let climb = 0, climbT = 0; const at_ = [0, 0, 0], burst = (kind, x, y, z, o) => { at_[0] = x; at_[1] = y; at_[2] = z; try { SPK.fx.burst(kind, at_, o); } catch (e) { /* no dust */ } }, colour = k => { const t = tone[k]; return t === undefined ? 0 : t % V.kinds[k].hues.length; };
  function note() { play('tickle', { n: climb % 6 }); climb++; climbT = 5; }   // (six notes that always sound well together; they climb as long as somebody goes on building)
  function celebrate(p, k) { burst('dust', p.x, p.y + 0.3, p.z, { size: 0.8 + p.r * 0.28, n: 9 }); burst('star', p.x, p.y + p.K.top * p.size * 0.7, p.z, { size: 1, n: 7 }); play('pop', { n: k & 3 }); note(); joy = Math.max(joy, 0.75); }
  function build(k, x, z) {
    if (V.full()) { bubble('The village is full. How lovely!', 3500); return; } const p = V.add(k, x, z, { c: colour(k), s: 2 }); if (!p) return; celebrate(p, climb); if (V.kinds[k].chest === 'garden' && !(tone[k] >= 100)) tone[k] = (tone[k] || 0) + 1;   // (flowers come in all colours by themselves, until somebody has chosen one)
    const q = V.state(); if (!q.h) { q.h = 1; V.keep(); hand(false); tell('Wonderful! Build some more!'); } calm = 0; marks();
  }
  const pick = p => { V.picked = p; if (p) { play('tap'); tell(p.K.name); calm = 0; } };
  function act(b) {
    const v = b.dataset.v, p = V.picked; if (v !== 'shelf' && v !== 'slot') shelf(false); calm = 0;
    if (v === 'fly') { V.close(true); return; } if (v === 'tab') { const i = +b.dataset.n; play('page'); if (i !== open_) select(null); chest(i); tell(NAMES[V.chests[i]]); }
    else if (v === 'undo') { undoing = true; let ok = false; try { ok = V.undo(); } finally { undoing = false; } play(ok ? 'gust' : 'tap'); marks(); } else if (v === 'gift') unwrap(); else if (v === 'opened') { if (gift.t > 0.9 && gift.t < 2.9) gift.t = 2.899; }
    else if (v === 'hour') { const h = HOURS[(HOURS.indexOf(SPK.sky.name) + 1) % HOURS.length]; if (V.setHour(h)) { play('chime'); if (V.sendHour) V.sendHour(h); } marks(); } else if (v === 'view') { cam.turn += PI / 4; play('gust'); } else if (v === 'shelf') { play('page'); shelf(ui.books.hidden); }
    else if (v === 'slot') { const i = +b.dataset.n; if (!V.guest && i !== V.state().at) { V.save(); select(null); V.load(i); V.save(); play('page'); play('star'); cam.turn = 0; home(); for (const q of V.all) if (q.id.charCodeAt(2) % 3 === 0) burst('star', q.x, q.y + 2, q.z, { size: 0.8, n: 3 }); joy = 1; choose(); glide(1.6); } shelf(false); marks(); }
    else if (p) {
      if (v === 'turn') { V.change(p, { a: p.a + 8 }); play('tap'); } else if (v === 'drop') { V.change(p, { c: p.c + 1 }); tone[p.k] = 100 * V.kinds[p.k].hues.length + p.c; burst('star', p.x, p.y + p.K.top * p.size * 0.6, p.z, { size: 0.9, n: 5 }); play('tickle', { n: p.c % 6 }); }
      else if (v === 'big' || v === 'small') { const s = clamp(p.s + (v === 'big' ? 1 : -1), 0, 4); if (s !== p.s) V.change(p, { s }); play('pop', { n: v === 'big' ? 3 : 0 }); } else if (v === 'away') { away(p); } marks();
    }
  }
  function away(p) { burst('poof', p.x, p.y + 1.5, p.z, { size: 1 + p.r * 0.2 }); burst('dust', p.x, p.y + 0.4, p.z, { size: 1 + p.r * 0.2, n: 8 }); V.remove(p); V.picked = null; play('gust'); marks(); }

  /* ---------- fingers. Every finger that goes down gets something to do (role) and keeps it until it is lifted; so many at once cannot confuse each other ----------
     press: a button. row: a piece in the tray, or the tray, not yet clear what for. scroll. land: the open ground or a piece standing there, may still be a tap. pan, pinch: moves the land. carry: brings a piece. none */
  const fingers = new Map(), X = f => f.x / L.W * 2 - 1, Yy = (f, up) => 1 - (f.y - (up || 0)) / L.H * 2, ghost = { k: '', x: 0, z: 0, a: 0, c: 0, s: 2, l: 0, dirty: true }, how = { a: undefined, s: 2, but: null }; let carry = null;
  const hold = f => { const s = V.spotAt(X(f), Yy(f)); f.role = 'pan'; f.w = f.w || [0, 0, 0]; f.free = !s; if (s) { f.w[0] = s[0]; f.w[1] = s[1]; f.w[2] = s[2]; } cam.vx = cam.vz = 0; };
  function pinch(a, b) { a.role = b.role = 'pinch'; a.mate = b; b.mate = a; const f = a; f.lead = true; b.lead = false; f.d0 = Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)); f.a0 = Math.atan2(b.y - a.y, b.x - a.x); f.dist0 = cam.dist; f.yaw0 = cam.yaw; cam.turn = 0; f.w = f.w || [0, 0, 0]; const s = V.spotAt((X(a) + X(b)) / 2, (Yy(a) + Yy(b)) / 2); f.free = !s; if (s) { f.w[0] = s[0]; f.w[1] = s[1]; f.w[2] = s[2]; } V.picked = null; }
  /* a piece leaves the tray, or the ground */
  function lift(f, k, p) {
    if (carry) { f.role = 'none'; return; } carry = f; f.role = 'carry'; f.k = k; f.p = p || null; f.t = 0; f.over = undefined; f.ok = false; f.ox = f.oz = 0; if (p) { const s = V.spotAt(X(f), Yy(f)); if (s) { f.ox = p.x - s[0]; f.oz = p.z - s[2]; } V.picked = p; V.lifted = true; ghost.c = p.c; ghost.s = p.s; } else { ghost.c = colour(k); ghost.s = 2; V.picked = null; if (f.el) f.el.classList.add('held'); if (sel && sel !== k) select(null); }
    ghost.k = k; ghost.K = null; ghost.dirty = true; copy(ui.lpic, k); play('leap', { loud: 0.5 }); shelf(false); hand(false); calm = 0;
  }
  const overTray = f => f.y > L.top + (f.p ? 14 : 0);
  function carrying(f, dt) {
    f.t += dt; const tray = overTray(f); if (tray !== f.over) { f.over = tray; ui.lift.hidden = !tray; if (tray) V.ghost = null; } if (tray) { ui.lift.style.transform = `translate3d(${f.x.toFixed(1)}px, ${(f.y - 46).toFixed(1)}px, 0)`; return; }
    /* at the edge of the screen the land slides along */
    const e = 58, gx = f.x < e ? f.x - e : f.x > L.W - e ? f.x - L.W + e : 0, gy = f.y < e + 24 ? f.y - e - 24 : f.y > L.top - 26 && f.p ? f.y - L.top + 26 : 0; if ((gx || gy) && f.t > 0.35) { const v = 0.34 * dt * cam.dist / 34, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), a = clamp(gx, -e, e) * v, b = clamp(gy, -e, e) * v; cam.x += c * a + s * b; cam.z += -s * a + c * b; }
    const up = 54 * sst(0, 0.22, f.t), q = V.spotAt(X(f), Yy(f, up)); if (!q) return; const k = 1 - sst(0, 0.22, f.t), x = q[0] + f.ox * k, z = q[2] + f.oz * k; if (f.ok && Math.abs(x - f.rx) + Math.abs(z - f.rz) < 0.02) return; f.rx = x; f.rz = z; f.ok = true;
    how.a = f.p && !V.kinds[f.k].long ? f.p.a : undefined; how.s = ghost.s; how.but = f.p; const r = V.fit(f.k, x, z, how); ghost.x = r.x; ghost.z = r.z; ghost.a = r.a; ghost.l = r.l; ghost.dirty = true; V.ghost = ghost;
  }
  function letGo(f, keep) {   // (keep: false when the finger was taken away by something else: then nothing changes)
    const k = f.k, p = f.p, tray = overTray(f) || !f.ok; carry = null; V.ghost = null; V.lifted = false; ui.lift.hidden = true; if (f.el) f.el.classList.remove('held'); if (!keep) return;
    if (p) { if (!V.by.has(p.id)) return; if (overTray(f)) { away(p); return; } if (f.ok) { V.move(p, f.rx, f.rz, null); burst('dust', p.x, p.y + 0.3, p.z, { size: 0.8 + p.r * 0.28, n: 8 }); play('pop', { n: 1 }); joy = Math.max(joy, 0.4); marks(); } } else if (tray) play('tap'); else build(k, f.rx, f.rz);
  }
  function down(id, target, x, y) {
    if (fingers.has(id)) up(id, false); const b = target && target.closest ? target.closest('[data-v]') : null, f = { id, x, y, x0: x, y0: y, t: 0, role: 'none', el: null }; fingers.set(id, f); try { SPK.sound.wake(); } catch (e) { /* silent */ } calm = 0; if (gift.t >= 0) { if (b && b.dataset.v === 'opened') { f.role = 'press'; f.el = b; } return; }
    if (b && b.dataset.v !== 'piece') { f.role = 'press'; f.el = b; b.classList.add('on'); return; } if (target && target.closest && target.closest('#vtray')) { const c = chests[open_]; if (!target.closest('#vrow') && !b) { if (y < L.rowY - 4) landing(f); return; } f.role = 'row'; f.el = b; f.c = c; f.cx = c.x; c.v = 0; return; } if (target && target.closest && target.closest('#vbooks')) return; landing(f);
  }
  function landing(f) { let other = null; for (const g of fingers.values()) if (g !== f && (g.role === 'pan' || g.role === 'land')) other = g; if (other) { pinch(other, f); return; } for (const g of fingers.values()) if (g !== f && g.role === 'pinch') return; f.role = 'land'; f.p = V.pieceAt(X(f), Yy(f)); hold(f); f.role = 'land'; }
  function move(id, x, y) {
    const f = fingers.get(id); if (!f) return; const px = f.x; f.x = x; f.y = y; const dx = x - f.x0, dy = y - f.y0, far = Math.hypot(dx, dy); calm = 0;
    if (f.role === 'row') { const out = y < L.rowY - 6; if (f.el && (out || (-dy > 11 && -dy > Math.abs(dx) * 0.8) || (far > 13 && !(f.c.max > 0)))) lift(f, f.el.kind); else if (Math.abs(dx) > 11) { f.role = 'scroll'; f.vx = 0; } }
    else if (f.role === 'scroll') { if (f.el && (y < L.rowY - 14 || (-dy > 34 && -dy > Math.abs(dx) * 1.1))) lift(f, f.el.kind); else { slide(f.c, f.cx - dx); f.vx = f.vx * 0.6 + (px - x) * 0.4; } }
    else if (f.role === 'land' && far > 13) { const p = f.p; if (p && V.by.has(p.id) && (!p.K.under || p === V.picked) && !carry) lift(f, p.k, p); else hold(f); }
  }
  function up(id, keep) {
    const f = fingers.get(id); if (!f) return; fingers.delete(id); const r = f.role; if (r === 'press') { f.el.classList.remove('on'); if (keep && Math.hypot(f.x - f.x0, f.y - f.y0) < 46) act(f.el); return; }
    if (r === 'carry') { letGo(f, keep); return; } if (r === 'scroll') { if (keep) f.c.v = clamp(f.vx * 60, -2600, 2600); return; } if (r === 'pinch') { const m = f.mate; if (m && fingers.get(m.id) === m && m.role === 'pinch') hold(m); return; } if (!keep) return;
    if (r === 'row') { shelf(false); if (f.el) { const k = f.el.kind; if (sel === k) { select(null); play('tap'); } else { select(k); V.picked = null; play('tap'); tell(V.kinds[k].name); } } return; }
    if (r === 'land') { if (!ui.books.hidden) { shelf(false); return; } const p = f.p && V.by.has(f.p.id) ? f.p : null; if (sel && !(p && p.k !== sel && !p.K.under && !p.K.flat)) { const s = V.spotAt(X(f), Yy(f)); V.picked = null; if (s) build(sel, s[0], s[2]); return; } if (p) { if (p === V.picked) V.picked = null; else pick(p); return; } if (V.picked) V.picked = null; else { const s = V.spotAt(X(f), Yy(f)); if (s) burst(V.ground(s[0], s[2]) < V.SEA ? 'splash' : 'star', s[0], s[1] + 0.2, s[2], { size: 0.6, n: 4 }); } }
  }
  function drop() { for (const id of [...fingers.keys()]) up(id, false); carry = null; V.ghost = null; V.lifted = false; if (ui) ui.lift.hidden = true; }
  const steady = () => T().state === 'fly' && V.building;
  function wire(box) {
    const hard = { passive: false }, mine_ = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, sync = e => { for (const id of [...fingers.keys()]) { if (id === 'mouse') continue; let there = false; for (const t of e.touches) if (t.identifier === id) there = true; for (const t of e.changedTouches) if (t.identifier === id) there = true; if (!there) up(id, false); } };
    box.addEventListener('touchstart', e => { mine_(e); sync(e); if (!steady()) { drop(); return; } for (const t of e.changedTouches) down(t.identifier, t.target, t.clientX, t.clientY); }, hard);
    box.addEventListener('touchmove', e => { mine_(e); if (!steady()) { drop(); return; } for (const t of e.changedTouches) move(t.identifier, t.clientX, t.clientY); }, hard);
    box.addEventListener('touchend', e => { mine_(e); if (!steady()) { drop(); return; } for (const t of e.changedTouches) { move(t.identifier, t.clientX, t.clientY); up(t.identifier, true); } sync(e); }, hard); box.addEventListener('touchcancel', e => { mine_(e); for (const t of e.changedTouches) up(t.identifier, false); }, hard);
    box.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.pointerType !== 'mouse' || !steady()) return; e.preventDefault(); down('mouse', e.target, e.clientX, e.clientY); }); box.addEventListener('wheel', e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (steady()) cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0012), NEAR, cam.far); }, hard);
    window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && fingers.has('mouse')) move('mouse', e.clientX, e.clientY); }); window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') up('mouse', steady()); }); window.addEventListener('pointercancel', e => { if (e.pointerType === 'mouse') up('mouse', false); });
    box.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest && e.target.closest('[data-v]'); if (b && e.detail === 0 && steady() && e.isTrusted) act(b); });   // (only from a keyboard or a switch: fingers were heard before)
    window.addEventListener('blur', drop); doc.addEventListener('visibilitychange', () => { if (doc.hidden) drop(); });
  }

  /* ---------- a painted hand shows once how it goes ---------- */
  let helpT = 0, helpOn = false, said = false; function hand(yes) { if (helpOn === yes || !ui) return; helpOn = yes; helpT = 0; ui.hand.hidden = !yes; if (yes) { const c = chests[open_]; if (c.shown.length) copy(ui.hpic, c.shown[0]); } }
  function helping(dt) {
    helpT += dt; const t = helpT % 3.4, c = chests[open_], x0 = L.row + c.pad - c.x + 46, y0 = L.rowY + 66, x1 = L.W * 0.44, y1 = L.top * 0.56, k = sst(0.6, 1.9, t); ui.hand.style.transform = `translate3d(${lerp(x0, x1, k).toFixed(1)}px, ${(lerp(y0, y1, k) - 40 * Math.sin(PI * k)).toFixed(1)}px, 0) scale(${(t < 0.5 ? 1.15 - 0.15 * sst(0.2, 0.5, t) : t > 2.1 ? 1 + 0.15 * sst(2.1, 2.4, t) : 1).toFixed(3)})`; ui.hand.style.opacity = (sst(0, 0.25, t) * (1 - sst(2.7, 3.2, t))).toFixed(2); ui.hpic.style.opacity = t < 0.5 ? '0' : '1';
  }

  /* ---------- once a picture ---------- */
  const plane = (sx, sy, y, o) => { const d = V.ray(sx, sy), c = SPK.cam; if (d[1] > -0.04) return false; const t = Math.min((y - c[1]) / d[1], 170); if (!(t > 0)) return false; o[0] = c[0] + d[0] * t; o[2] = c[2] + d[2] * t; return true; }, hit = [0, 0, 0];
  function land(dt) {
    const x0 = cam.x, z0 = cam.z; let held = false; for (const f of fingers.values()) {
      f.t += f.role === 'carry' ? 0 : dt; if (f.role === 'carry') carrying(f, dt); else if (f.role === 'land') held = true; else if (f.role === 'pan') { held = true; if (!f.free && from.t >= 1 && plane(X(f), Yy(f), f.w[1], hit)) { cam.x = used.x + f.w[0] - hit[0]; cam.z = used.z + f.w[2] - hit[2]; } }
      else if (f.role === 'pinch' && f.lead) { held = true; const b = f.mate, d = Math.max(30, Math.hypot(f.x - b.x, f.y - b.y)), a = Math.atan2(b.y - f.y, b.x - f.x); cam.dist = clamp(f.dist0 * f.d0 / d, NEAR, cam.far); cam.yaw = f.yaw0 + turnTo(f.a0, a); if (!f.free && from.t >= 1 && plane((X(f) + X(b)) / 2, (Yy(f) + Yy(b)) / 2, f.w[1], hit)) { cam.x = used.x + f.w[0] - hit[0]; cam.z = used.z + f.w[2] - hit[2]; } }
    }
    if (held) { const k = Math.min(1, dt * 12), q = 1 / Math.max(dt, 0.004); cam.vx += (clamp((cam.x - x0) * q, -60, 60) - cam.vx) * k; cam.vz += (clamp((cam.z - z0) * q, -60, 60) - cam.vz) * k; } else if (cam.vx || cam.vz) { cam.x += cam.vx * dt; cam.z += cam.vz * dt; const k = Math.exp(-4.2 * dt); cam.vx *= k; cam.vz *= k; if (Math.abs(cam.vx) + Math.abs(cam.vz) < 0.05) cam.vx = cam.vz = 0; }
    const dx = cam.x - V.C[0], dz = cam.z - V.C[1], d = Math.hypot(dx, dz), m = V.R - 5; if (d > m) { const k = held ? m / d : lerp(1, m / d, 1 - Math.exp(-9 * dt)); cam.x = V.C[0] + dx * k; cam.z = V.C[1] + dz * k; }
  }
  let going = false, layT = 0; const near = () => S.mode === 'fly' && !fly.wet && T().state === 'fly' && Math.hypot(S.x - V.C[0], S.z - V.C[1]) < 78;
  V.steps.push(dt => {
    if (!on) {
      const here = doc && V.here() && !SPK.scene.on && Math.hypot(S.x - V.C[0], S.z - V.C[1]) < 130 && T().state === 'fly', yes = !!here && ready() && near(); if (here && !ready() && S.mode === 'fly' && (picWait -= dt) < 0) { picWait = 0.12; if (!V.ready_()) V.buildStep(); else iconStep(); }   // (made bit by bit on the way there)
      if (yes !== going) { going = yes; if (yes && !go) { dress(); go = el('button', '', pic(I.go())); go.id = 'vgo'; go.setAttribute('aria-label', 'Land and build'); let last = -9e9; const f = e => { if (performance.now() - last < 700) return; last = performance.now(); if (e.cancelable) e.preventDefault(); try { SPK.sound.wake(); } catch (e2) { /* silent */ } V.open(); }; go.addEventListener('touchend', f, { passive: false }); go.addEventListener('click', f); $('play').append(go); } if (go) go.hidden = !yes; } return;
    }
    if (prep) return; if (S.mode !== 'film' || !V.here()) { V.close(); return; } if (going) { going = false; if (go) go.hidden = true; }
    if (!ui) { perch(dt); return; } if (T().state === 'fly' && !steady()) drop(); if (!L.ok && (layT -= dt) < 0) { layT = 0.2; layout(); } land(dt); perch(dt); if (climbT > 0 && (climbT -= dt) <= 0) climb = 0; const c = chests[open_]; if (c && c.v) { slide(c, c.x + c.v * dt); c.v *= Math.exp(-4 * dt); if (Math.abs(c.v) < 8) c.v = 0; } ring(); if (gift.t >= 0) giving(dt); if (marksDue) marks(); else if (SPK.sky.name !== hourShown) marks(); if (!ready()) { if ((picWait -= dt) < 0) { picWait = 0.05; if (!V.ready_()) V.buildStep(); else iconStep(); } }
    calm += dt; if (!said && calm > 1.2 && from.t >= 1) { said = true; bubble(V.state().h ? 'What will you build today?' : 'Pull a piece onto the grass!', 4200); } if (helpOn) { if (carry) hand(false); else helping(dt); } else if (!V.state().h && !carry && calm > (V.all.length ? 25 : 2.4) && from.t >= 1 && gift.t < 0) hand(true);
  });

  /* ---------- the painted card for the book ---------- */
  let painted = ''; V.art = function () {
    const A = SPK.art; if (painted) return painted; if (!A || !A.pic) return '<svg viewBox="0 0 160 110"><rect width="160" height="110" fill="#f6b56a"/></svg>'; const { p, egg, ln, box, at, star4 } = A, lamps = ['#ffd45c', '#ff7a4a', '#ff8fb0', '#8fd8ff', '#ffd45c', '#a8e27a'];
    return painted = A.pic(B => box(0, 0, 160, 110, B.g([[0, '#4a4f9c'], [0.30, '#c9668a'], [0.50, '#ff9f5a'], [0.60, '#ffd98a']])) + B.glow(40, 58, 52, '#ffe9a0', 0.9) + egg(40, 57, 11, 11, '#fff3c0') + p('M-5 58C10 46 20 52 30 50C24 56 14 60 -5 62ZM60 60C80 44 96 52 112 40C130 50 150 44 165 52V66H60Z', '#6d4a80', 'opacity=".85"') + p(star4(18, 14, 4) + star4(64, 9, 3) + star4(142, 13, 4), '#fff6d0')
      + box(-5, 59, 170, 30, B.g([[0, '#ffc27a'], [0.35, '#d9738a'], [1, '#3a4f94']])) + p('M28 61H52L48 64H33ZM24 67H57L52 70H30ZM30 73H50L47 76H34Z', '#fff0b8', 'opacity=".9"') + p('M-5 92C18 80 44 86 66 80C92 72 128 70 165 76V115H-5Z', B.g([[0, '#8fbf55'], [0.5, '#4f8f46'], [1, '#255c3c']])) + p('M-5 93C18 81 44 87 66 81C92 73 128 71 165 77', 'none', 'stroke="#d8dc7c" stroke-width="1.6"')
      /* the hut */ + B.glow(112, 78, 34, '#ffc04a', 0.55) + p('M90 92V62H134V92Q112 97 90 92Z', B.g([[0, '#f8dca0'], [1, '#c98d4c']]), 'stroke="#5b3210" stroke-width="1.6"') + p('M80 65Q100 54 109 22Q112 18 115 22Q124 54 144 65Q112 75 80 65Z', B.g([[0, '#f29a3a'], [1, '#a8481c']]), 'stroke="#5b3210" stroke-width="1.6" stroke-linejoin="round"') + ln('M108 34Q105 50 95 64M112 30V68M116 34Q119 50 129 64', '#7a2f10', 1.1, 'opacity=".55"') + p('M105 94V80A7 7 0 0 1 119 80V94Q112 95.500 105 94Z', '#6b3a14', 'stroke="#4a260c" stroke-width="1.2"') + egg(97.5, 78, 4.6, 5, '#ffe27a', 'stroke="#5b3210" stroke-width="1.4"') + egg(126.5, 78, 4.6, 5, '#ffe27a', 'stroke="#5b3210" stroke-width="1.4"') + ln('M97.500 73V83M93 78H102M126.500 73V83M122 78H131', '#5b3210', 1)
      /* a post, and the lanterns between it and the roof */ + ln('M17 98Q15 70 19 40', '#4a2c14', 3.4) + ln('M19 41Q60 66 108 26', '#4a2c14', 1.1) + lamps.map((c, i) => { const t = (i + 0.7) / 6.6, x = (1 - t) * (1 - t) * 19 + 2 * t * (1 - t) * 60 + t * t * 108, y = (1 - t) * (1 - t) * 41 + 2 * t * (1 - t) * 66 + t * t * 26; return B.glow(x, y + 5, 10, c, 0.75) + egg(x, y + 5, 3.3, 4, c) + egg(x - 0.8, y + 4, 1.1, 1.6, '#fffbe6'); }).join('')
      /* the nest with somebody in it */ + egg(50, 101, 25, 6, '#1f4a30', 'opacity=".45"') + A.baby(B, 50, 86, 0.40) + p('M25 88Q50 97 75 88Q75 104 62 107H38Q25 104 25 88Z', B.g([[0, '#d9a04e'], [1, '#7a4a1a']])) + ln('M27 91Q50 101 73 91M29 97Q50 106 71 97M33 102Q50 108 67 102M30 89L40 102M46 95L36 106M54 95L64 105M70 89L60 103', '#5b3412', 1.2) + ln('M24 88Q50 98 76 88', '#f0c878', 2.4)
      + [[84, 101, '#ff6f91'], [92, 104, '#ffd45c'], [140, 99, '#ff6f91'], [148, 103, '#fff'], [10, 104, '#ffd45c'], [130, 104, '#c9a0ff']].map(q => at(q[0], q[1], 1, 0, egg(-2, 0, 1.7, 1.7, q[2]) + egg(2, 0, 1.7, 1.7, q[2]) + egg(0, -2, 1.7, 1.7, q[2]) + egg(0, 2, 1.7, 1.7, q[2]) + egg(0, 0, 1.3, 1.3, '#c96a10'))).join(''), 160, 110);
  };
  V.hands = { cam, fingers, layout, get on() { return on; }, get selected() { return sel; }, L };   // (for trying it out)
})();
/* ===== the village: who lives there. Eight friends move in one after the other, when a piece they love is there. At most four are out at a time; the others are at home (their windows are lit) and take turns.
   A place is a spot where somebody can do something (field `use` of a kind); between two places they walk a few steps or fly a short arc over everything, so nobody ever has to find a way round. Also here: fires, smoke, steam, the few real lights at dusk, quiet sounds, and the little hills that lift whoever flies low over the roofs ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, { M, A, sst, lerp, clamp, TAU, SEA } = V, PI = Math.PI, life = V.life = { stat: { ms: 0, out: 0 } };
  const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), turnTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }, dice = V.dice(4711), any = (a, b) => dice(a, b), stateOf = () => (window.FLYTEST || {}).state;
  /* ---------- who. love: what brings somebody here; fond: also good, when there is more of the village. n: its voice among the sounds ---------- */
  const R = [
    { name: 'Crumb', tribe: 'ice', baby: 1, size: 0.36, n: 6, love: ['slide', 'swing', 'trampoline', 'seesaw', 'nest'], fond: ['carousel', 'pond', 'hut'], likes: ['slide', 'swing', 'bounce', 'ride'],
      in: ['A slide? A swing? For ME?', 'I am little. I live here now!', 'Hello! Can we play now?'], moved: ['Wheee! My home can hop!'], near: ['Can I climb on it? Please?', 'Ooh! What does it do?', 'It is bigger than me!'] },
    { name: 'Rumble', tribe: 'mud', size: 1.18, n: 4, love: ['bignest'], fond: ['fire', 'hut', 'mushhome', 'nest'], likes: ['sleep', 'eat', 'warm'],
      in: ['Oh! A bed that fits my belly!', 'I will just try the bed. Snore!', 'Is there soup here? I am staying.'], moved: ['Careful! I was nearly asleep.'], near: ['Can one eat it?', 'Very nice. Now a little nap.', 'That is a fine thing. Yawn!'] },
    { name: 'Waffle', tribe: 'sky', size: 1, n: 0, love: ['spring', 'market'], fond: ['hut', 'fire', 'windmill', 'nest', 'balloon'], likes: ['bathe', 'eat', 'bounce'],
      in: ['I smelled something good. Hello!', 'Warm water? I am never leaving!', 'Best village ever! I live here now.'], moved: ['Hey, my house is flying too!'], near: ['You are a super builder!', 'That is even better than waffles!', 'Wow! I saw it from the clouds!'] },
    { name: 'Button', tribe: 'night', size: 0.84, n: 1, love: ['tower', 'telescope'], fond: ['moon', 'crystal', 'hut', 'starlamp', 'lighthouse'], likes: ['look', 'see', 'ring'],
      in: ['From here I can count every star!', 'I read that this place is great.', 'Hello! I brought my smallest book.'], moved: ['My stars have moved! Oh. My house.'], near: ['Interesting! I must write that down.', 'I counted. It is perfect.', 'How clever is that?'] },
    { name: 'Noodle', tribe: 'sea', size: 0.95, n: 5, love: ['pond', 'hollow', 'jetty'], fond: ['reeds', 'fountain', 'ship', 'stones', 'bridge', 'spring'], likes: ['bathe', 'splash'],
      in: ['Water! Lovely wet water!', 'Hello, ducks! I live here now.', 'My tail says: this is home.'], moved: ['Splash! My home went for a swim.'], near: ['Pretty! It needs more water.', 'My tail likes it very much.', 'Will it float? I hope so!'] },
    { name: 'Snowball', tribe: 'ice', size: 1, n: 6, love: ['igloo'], fond: ['crystal', 'fir', 'lighthouse', 'hut'], likes: ['see', 'sit', 'eat'],
      in: ['A cold house! How cosy!', 'Ahh. My nose is happy here.', 'Good day. I brought some snow.'], moved: ['My ice cube slid away!'], near: ['How very cool!', 'I like it. My ears wiggle.', 'Splendid! Simply splendid!'] },
    { name: 'Pickle', tribe: 'rain', size: 0.92, n: 4, love: ['treehouse', 'blossom', 'flowers'], fond: ['mushhome', 'berries', 'arch', 'rainbow', 'sunflower'], likes: ['swing', 'see', 'sit', 'ride'],
      in: ['So many colours! I am moving in!', 'It smells like flowers. Mine!', 'Look! I match the flowers!'], moved: ['Wheee! Do that again!'], near: ['I want to be that colour!', 'Ooh! Shiny! Do another one!', 'That tickles my eyes!'] },
    { name: 'Tumble', tribe: 'sand', size: 0.88, n: 2, love: ['sand', 'tent'], fond: ['drums', 'picnic', 'market', 'flag', 'castle'], likes: ['dig', 'drum', 'slide', 'bounce'],
      in: ['Sand! Oops. I fell in it.', 'Hello! Who wants to dig?', 'I tripped, and now I live here!'], moved: ['Oops! Did I bump my house?'], near: ['I will not bump into it. Promise!', 'Wow! Is that for us?', 'Can we dance on it?'] },
  ];
  /* what is said while doing something, and by whom ever it is */
  const SAY = {
    sleep: ['Five more minutes. Snore!', 'Good night, moon. Good night, toes.', 'Shh! I am dreaming of pancakes.'], bathe: ['Ahh! Even my tail is warm.', 'I wash behind both ears!', 'Bubbles! Who made the bubbles?'], slide: ['Wheeeee!', 'Again! Again!', 'My tail is faster than me!'], swing: ['Higher! Up to the clouds!', 'My tummy tickles!', 'Look! No wings!'],
    bounce: ['Boing! Boing! Boing!', 'I can nearly touch the moon!'], ring: ['Ding dong! Everybody hear that?', 'Ding! Dinner is ready! Is it?'], drum: ['Boom, boom, tickle, boom!', 'Dance! Dance with your tail!'], look: ['I can see you! Hello!', 'I see a very small cloud.', 'I see... my own nose!'], warm: ['Come and sit by the fire!', 'My toes are toasty now.', 'Who knows a funny story?'],
    eat: ['Mmm! One for me, one for me.', 'This fish is my favourite fish.', 'Crunch! Sorry, was that yours?'], dig: ['I found a stone! A great stone!', 'I am digging to the other side!'], splash: ['Splish! Now you are wet too.', 'The ducks think I am a duck!'], ride: ['Round and round! Wheee!', 'I am the captain now!'], hill: ['I am the king of the hill!', 'What a view! Hello down there!'],
  }, FIVE = ['Five of them! I counted twice!', 'One, two, three, four, FIVE!', 'Five! My favourite number!'], OOPS = ['Oh! Where did it go?', 'Hey! I was sitting there!', 'Oops! Everything is moving!'], CHASE = ['Wait for me!', 'Come back, you funny thing!'], HI = ['Hello up there!', 'Nice flying!', 'Do a loop! Please!'], CHEER = ['Hooray!', 'You did it!'], NIGHT = ['Look, all the lights are on!'];
  for (const r of R) Object.assign(r, { d: null, home: null, lives: false, st: 'none', t: 0, clock: any(0, 50), left: 0, stay: 0, rest: 0, place: null, piece: null, goes: 0, beat: 0, act: '', x: 0, y: 0, z: 0, yaw: 0, look: 0, up: 0, fold: 1, sit: 0, cheer: 0, jaw: 0, glee: 0, hi: 0, flap: 0, walk: 0, amt: 0, pitch: 0, roll: 0, then: null, news: false, last: null, x0: 0, y0: 0, z0: 0, cx: 0, cy: 0, cz: 0, x1: 0, y1: 0, z1: 0, yaw1: 0, T: 1, kind: '', oops: '', step: 0 });
  life.all = R;

  /* ---------- a spot of a piece, in the world: leaning, stretched and turned like the picture of it ---------- */
  const W = [0, 0, 0], at_ = (p, x, y, z, o) => { const k = p.size, c = Math.cos(p.yaw), s = Math.sin(p.yaw), X = x * (p.long || 1), Y = y + (p.slope || 0) * x + (p.tx || 0) * x + (p.tz || 0) * z; o[0] = p.x + (X * c + z * s) * k; o[1] = p.y + Y * k; o[2] = p.z + (-X * s + z * c) * k; return o; };
  /* which moving part of a piece (a swing's seat, a carousel) somebody stands on: looked up once in its shape, so nobody has to write it down */
  const parts = new Map(), GOES = { swing: 1, ride: 1, bounce: 1 };
  function part(K, u) {
    let m = parts.get(u); if (m !== undefined) return m; m = null; if (GOES[u.do] && V.Yard) try { const Y = new V.Yard(); K.make(Y); let b = u.do === 'bounce' ? 9 : 3.2; for (let i = 0; i < Y.count; i++) { const how = Y.v[i * 4 + 3] % 16; if (how !== A.SPIN && how !== A.ROCK && how !== A.TURN && how !== A.PRESS && how !== A.NOD) continue; const d = Math.hypot(Y.p[i * 3] - u.at[0], (Y.p[i * 3 + 1] - u.at[1]) * 0.7, Y.p[i * 3 + 2] - u.at[2]); if (d < b) { b = d; m = { how, x: Y.v[i * 4], y: Y.v[i * 4 + 1], z: Y.v[i * 4 + 2] }; } } } catch (e) { m = null; }
    parts.set(u, m); return m;
  }
  (V.sheets = V.sheets || []).push(() => { for (const k in V.kinds) for (const u of V.kinds[k].use || []) if (u && GOES[u.do]) lookUp.push([V.kinds[k], u]); }); const lookUp = []; for (let i = 0; i < 8; i++) V.sheets.push(() => { const n = lookUp.pop(); if (n) part(n[0], n[1]); });   // (found while everything is being made, so that nothing stops for it later)
  const seat = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, a: 0 };   // (where a place is just now, moving as the chip moves it)
  function sitOn(q) {
    const p = q.p, m = q.m, th = q.u.turn || 0; let x = q.u.at[0], y = q.u.at[1], z = q.u.at[2]; seat.pitch = seat.roll = seat.a = 0; seat.yaw = p.yaw + th + PI;
    if (!m) { seat.x = q.x; seat.y = q.y; seat.z = q.z; return seat; }
    let a = p.K.amp ? p.K.amp(p, SPK.time) : 0; if (m.how === A.NOD) a = 0.14 * Math.sin(SPK.time * 1.5 + (p.seed || 0)); if (!Number.isFinite(a)) a = 0; const c = Math.cos(a), s = Math.sin(a), X = x - m.x, Y = y - m.y, Z = z - m.z; seat.a = a;
    if (m.how === A.SPIN) { x = m.x + X * c - Y * s; y = m.y + X * s + Y * c; seat.pitch = Math.sin(th) * a; seat.roll = -Math.cos(th) * a; }
    else if (m.how === A.ROCK || m.how === A.NOD) { y = m.y + Y * c - Z * s; z = m.z + Y * s + Z * c; seat.pitch = -Math.cos(th) * a; seat.roll = -Math.sin(th) * a; }
    else if (m.how === A.TURN) { z = m.z + Z * c - X * s; x = m.x + Z * s + X * c; seat.yaw += a; }
    else if (m.how === A.PRESS) { const d = Math.hypot(X, Z) / Math.max(m.y, 0.1); y += a * Math.max(1 - d * d, 0); }
    at_(p, x, y, z, W); seat.x = W[0]; seat.y = W[1]; seat.z = W[2]; return seat;
  }

  /* ---------- what the village has just now: made anew only when something in it has changed ---------- */
  let places = [], lamps = [], fires = [], puffs = [], bells = [], mills = [], hums = [], solids = [], dirty = true, count = 0; const SECRET = [];
  const WARM = [0, 1, 2, 3].map(i => i / 4 * TAU + 0.6), HUM = { spring: ['bubbles', 0], pond: ['bubbles', 0], fountain: ['bubbles', 0], crystal: ['crystal', 4], musicbox: ['star', 0], starlamp: ['star', 0], giantegg: ['heart', 0], windmill: ['flap', 0] }, HILLY = { tower: 1, windmill: 1, castle: 1, lighthouse: 1 };
  const spots = f => (!f ? null : Array.isArray(f[0]) ? f : [f]), own = new Map();
  /* the places of a kind: its own; or those nearly everything has: one in front of it, from where one can look at it */
  function usesOf(K) {
    let l = own.get(K); if (l) return l; const r = K.r; if (K.use && K.use.length) l = K.use.filter(u => u && u.at); else if (K.id === 'fire') l = WARM.map(a => ({ do: 'warm', at: [Math.sin(a) * (r + 2.6), 0, Math.cos(a) * (r + 2.6)], turn: a + PI })); else if (K.id === 'hill') l = [{ do: 'hill', at: [0, 0, 0], turn: 0 }]; else l = []; if (!K.long && !K.under && !K.auto && !K.row) l = l.concat([{ do: 'see', at: [0, 0, r + 3], turn: PI, front: true }]); own.set(K, l); return l;
  }
  function place(p, u) {
    at_(p, u.at[0], u.at[1], u.at[2], W); const q = { p, u, do: u.do, x: W[0], y: W[1], z: W[2], ground: false, wet: false, m: part(p.K, u), path: null, long: 0, skip: 0 };
    if (u.at[1] < 0.15 && !q.m && !(p.raft && Math.hypot(q.x - p.x, q.z - p.z) < p.r * 1.12)) { const g = V.ground(q.x, q.z); q.ground = true; q.wet = g < SEA - 0.25; q.y = Math.max(g, SEA - (q.wet ? 1.0 : 0)); }
    if (u.path && u.path.length > 1) { q.path = u.path.map(a => at_(p, a[0], a[1], a[2], [0, 0, 0])); for (let i = 1; i < q.path.length; i++) q.long += Math.hypot(q.path[i][0] - q.path[i - 1][0], q.path[i][1] - q.path[i - 1][1], q.path[i][2] - q.path[i - 1][2]); if (q.do === 'slide') { q.x = q.path[0][0]; q.y = q.path[0][1]; q.z = q.path[0][2]; q.ground = false; q.wet = false; } } return q;
  }
  function survey() {
    dirty = false; hillsOff(); places = []; lamps = []; fires = []; puffs = []; bells = []; mills = []; hums = []; count = 0;
    for (const p of V.all) { const K = p.K; if (!K) continue; if (!K.auto) count++; for (const u of usesOf(K)) places.push(place(p, u));
      if (K.light) lamps.push({ p, k: 0, on: false, score: 0, tint: !!(K.glow && K.glow.some(g => g[6])), col: [1, 1, 1], at: at_(p, K.light[0], K.light[1], K.light[2], [0, 0, 0]) });
      if (K.flame || K.id === 'fire') { const f = K.flame || [0, 0.55, 0, 1.5]; fires.push({ p, at: at_(p, f[0], f[1], f[2], [0, 0, 0]), size: (f[3] || 1.5) * p.size }); }
      for (const w of ['smoke', 'steam']) for (const s of spots(K[w]) || []) puffs.push({ p, kind: w, at: at_(p, s[0], s[1], s[2], [0, 0, 0]), size: 0.55 * Math.sqrt(p.size) });
      if (K.id === 'bell') bells.push(p); if (K.id === 'windmill') mills.push(p); if (HUM[K.id]) hums.push(p);
      const h = K.top * p.size; if (K.solid || HILLY[K.id] || (K.chest === 'home' && h > 4.5)) solids.push([p.x, p.z, p.r + 3.2, p.y + h * 0.86]);
    }
    for (const l of lamps) for (const o of slots) if (o && o.p === l.p) { l.k = o.k; l.on = o.on; } for (let i = 0; i < 4; i++) if (slots[i]) slots[i] = lamps.find(l => l.p === slots[i].p) || null;
    /* everybody keeps the place where he is, as long as it is there */
    for (const r of R) { if (r.home && !V.by.has(r.home.id)) r.home = null; if (r.home && V.by.get(r.home.id) !== r.home) r.home = V.by.get(r.home.id); if (r.lives && !r.home) r.home = findHome(r, true); if (r.place) { const q = r.place; r.place = places.find(o => o.p === q.p && o.u === q.u) || null; } }
    if (awake) for (const h of solids) SPK.fly.solid.push(h);
  }
  function hillsOff() { const F = SPK.fly.solid; for (const h of solids) { const i = F.indexOf(h); if (i >= 0) F.splice(i, 1); } solids.length = 0; }

  /* ---------- who may live here, and where ---------- */
  const NEED = [2, 5, 9, 13, 18, 24, 31, 39], taken = (p, r) => p.K.chest === 'home' && R.some(o => o !== r && o.lives && o.home === p);
  function findHome(r, wide) { for (const l of wide ? [r.love, r.fond] : [r.love]) for (const k of l) for (const p of V.all) if (p.k === k && !taken(p, r)) return p; return null; }
  /* the next one who would like to come. (Nothing here that anybody loves, but already a little village: then the most curious one comes all the same) */
  function newcomer() {
    let n = 0; for (const r of R) if (r.lives) n++; if (n >= R.length || count < NEED[n]) return null; let best = null, bv = 0; for (let i = 0; i < R.length; i++) { const r = R[i]; if (r.lives) continue; const p = findHome(r, false), q = p || (count >= NEED[n] + 2 ? findHome(r, true) : null), v = p ? 3 + p.born * 1e-4 : q ? 2 : n === 0 && count > 2 ? 1 : 0; if (v > bv) { bv = v; best = r; r.next = q; } } return best;
  }

  /* ---------- talking: one line every quarter of a minute at most, and never what was said a moment ago ---------- */
  let lastSaid = -99; const said = []; const eye = [0, 0, 0], see = [0, 0, 0];   // (eye: the camera, see: the spot on the ground it looks at)
  function say(r, l, gap, mine) {
    if (!l || !l.length || !r.d || (V.guest && !mine) || SPK.time - lastSaid < (gap === undefined ? 15 : gap)) return false; const sc = SPK.scene; if (!sc || sc.on || (sc.voice && sc.voice.speaking) || Math.hypot(r.x - eye[0], r.y - eye[1], r.z - eye[2]) > 80) return false;
    let k = Math.floor(any(0, l.length - 0.001)); for (let i = 0; i < l.length && said.includes(l[k]); i++) k = (k + 1) % l.length; if (said.includes(l[k]) && l.length > 1 || said[said.length - 1] === l[k]) return false; said.push(l[k]); if (said.length > 14) said.shift(); lastSaid = SPK.time; sc.say(r.name, l[k]); return true;
  }
  const at = [0, 0, 0], NOTE = { at, n: 0, loud: 1 }, BURST = { size: 1, n: 0 };   // (handed over again and again, so nothing new is made)
  function sound(name, x, y, z, loud, n) { at[0] = x; at[1] = y; at[2] = z; NOTE.loud = loud === undefined ? 1 : loud; NOTE.n = n || 0; SPK.sound.play(name, NOTE); }
  function burst(kind, x, y, z, size, n) { at[0] = x; at[1] = y; at[2] = z; BURST.size = size; BURST.n = n || 0; SPK.fx.burst(kind, at, BURST); }

  /* ---------- letters in the air over somebody asleep, and notes over whoever drums: small solid things, drawn with the pieces ---------- */
  V.kind('zed', { code: 8, auto: true, name: 'z', r: 0.6, top: 1, noShade: true, hues: [[1, 1, 1]], make(Y) { const c = [0.55, 0.75, 1.0]; Y.rod([[-0.42, 0.95, 0], [0.42, 0.95, 0]], 6, 0.11, c, M.LAMP); Y.rod([[0.38, 0.95, 0], [-0.38, 0.05, 0]], 6, 0.11, c, M.LAMP); Y.rod([[-0.42, 0.05, 0], [0.42, 0.05, 0]], 6, 0.11, c, M.LAMP); } });
  V.kind('note', { code: 9, auto: true, name: 'note', r: 0.6, top: 1, noShade: true, hues: V.GLOWS, make(Y) { Y.dye = 1; Y.ball(-0.18, 0.18, 0, 0.24, [1, 1, 1], M.LAMP, { n: 8, m: 5, sy: 0.75, sz: 0.6 }); Y.rod([[0.02, 0.2, 0], [0.02, 1.05, 0]], 5, 0.06, [1, 1, 1], M.LAMP); Y.rod([[0.02, 1.02, 0], [0.24, 0.86, 0], [0.34, 0.62, 0]], 5, 0.07, [1, 1, 1], M.LAMP); Y.dye = 0; } });
  const bits = Array.from({ length: 9 }, (v, i) => ({ k: 'zed', K: V.kinds.zed, x: 0, y: 0, z: 0, yaw: 0, size: 0.1, big: 1, long: 1, slope: 0, tx: 0, tz: 0, c: i % 7, seed: i, r: 0.6, born: -99, hop: 0, amp: 0, act: 0, left: 1e9, raft: false, t: 9, dx: 0, dz: 0 }));
  function bit(k, x, y, z, big) { for (const b of bits) if (b.t > 2.6 && !V.leaving.includes(b)) { b.k = k; b.K = V.kinds[k]; b.x = x; b.y = y; b.z = z; b.big = big; b.t = 0; b.left = 1e9; b.size = 0.05; b.dx = any(-0.35, 0.35); b.dz = any(-0.35, 0.35); b.c = (b.c + 1) % 7; V.leaving.push(b); return; } }
  function stepBits(dt) { for (let i = 0; i < bits.length; i++) { const b = bits[i]; if (b.t > 2.6) continue; b.t += dt; b.y += dt * 0.95; b.x += (b.dx + 0.35 * Math.sin(b.t * 3 + i)) * dt; b.z += b.dz * dt; b.yaw = Math.atan2(eye[0] - b.x, eye[2] - b.z) + 0.25 * Math.sin(b.t * 2.4); b.size = b.big * (0.35 + 0.65 * sst(0, 1.5, b.t)) * Math.max(sst(2.6, 2.1, b.t), 0.02); if (b.t > 2.6) b.left = 0.001; } }

  /* ---------- a piece that is being used moves (p.act), and comes to rest again by itself ---------- */
  const acting = []; function press(p, k, secs) { p.want = k; p.hold = secs; if (!acting.includes(p)) acting.push(p); }
  function stepActing(dt) { for (let i = acting.length - 1; i >= 0; i--) { const p = acting[i]; p.hold -= dt; p.act = ease(p.act || 0, p.hold > 0 ? p.want : 0, 2.6, dt); if (p.hold <= 0 && p.act < 0.004) { p.act = 0; acting.splice(i, 1); } } }

  /* ---------- where is room? ---------- */
  const free = (r, x, z, mine) => {
    const s = r.size; for (let i = 0; i < V.all.length; i++) { const p = V.all[i], K = p.K; if (p === mine || K.flat || K.under || K.long || K.auto) continue; const dx = x - p.x, dz = z - p.z, d = p.r * 0.8 + s * 1.5; if (dx * dx + dz * dz < d * d) return false; }
    for (let i = 0; i < R.length; i++) { const o = R[i]; if (o === r || !o.d || o.st === 'away') continue; const X = o.st === 'air' || o.st === 'walk' ? o.x1 : o.x, Z = o.st === 'air' || o.st === 'walk' ? o.z1 : o.z, d = (s + o.size) * 2.3; if ((x - X) * (x - X) + (z - Z) * (z - Z) < d * d) return false; }
    const g = V.ghost; return !(g && Number.isFinite(g.x) && Math.hypot(g.x - x, g.z - z) < (g.r || 2) + s * 2.4);
  };
  /* a free spot of grass near (x, z): spot[0], spot[1]. ax, az: preferably this way */
  const spot = [0, 0]; function grass(r, x, z, lo, hi, ax, az) { let best = -9; const q = any(0, TAU); for (let i = 0; i < 14; i++) { const a = q + i * 2.4, d = any(lo, hi), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (!V.inside(X, Z, -4) || V.land(X, Z) < SEA + 0.3 || !free(r, X, Z, null)) continue; const v = Math.sin(a) * (ax || 0) + Math.cos(a) * (az || 0) + any(0, 0.3); if (v > best) { best = v; spot[0] = X; spot[1] = Z; } } return best > -9; }
  const DAY = { sleep: 0.15, sit: 0.5, bathe: 1.0, slide: 1.5, swing: 1.4, bounce: 1.4, ring: 0.9, drum: 1.1, look: 0.9, warm: 0.25, eat: 1.0, dig: 1.0, splash: 1.0, ride: 1.4, see: 0.35, hill: 0.6 }, LAST = { sleep: 24, sit: 8, bathe: 14, slide: 9, swing: 13, bounce: 10, ring: 4.5, drum: 8, look: 9, warm: 18, eat: 8, dig: 8, splash: 8, ride: 16, see: 4.5, hill: 9 };
  /* the place somebody would like best just now. p: only one of this piece */
  function choose(r, p) {
    const dark = V.dusk; for (let i = 0; i < places.length; i++) { const q = places[i]; q.skip = 0; if ((p && q.p !== p) || (q.u.small && !r.baby) || (!r.baby && q.p.size < 0.75 && q.do !== 'see') || (q.wet && q.do !== 'bathe' && q.do !== 'splash') || (q === r.last && !p) || (q.p === V.picked && V.lifted)) { q.skip = -1; continue; }
      let v = DAY[q.do] === undefined ? 0.4 : DAY[q.do]; if (q.do === 'warm') v += 2.4 * sst(0.25, 0.6, dark); if (q.do === 'sleep') { v += 0.9 * sst(0.6, 1, dark); if (q.p === r.home) v += r.name === 'Rumble' ? 1.6 : 0.5; } if (r.likes.includes(q.do)) v += 0.7; if (q.p === r.home) v += 0.4; if (r.last && r.last.do === q.do) v *= 0.35;
      v += 0.9 * sst(34, 8, Math.hypot(q.x - see[0], q.z - see[2])); q.skip = Math.max(v, 0.05) * any(0.45, 1); }
    for (let n = 0; n < 12; n++) { let b = null; for (let i = 0; i < places.length; i++) if (places[i].skip > (b ? b.skip : 0)) b = places[i]; if (!b) return null; if (!R.some(o => o !== r && o.d && o.place === b) && free(r, b.x, b.z, b.p)) return b; b.skip = -1; } return null;
  }

  /* ---------- from here to there ---------- */
  function high(x, z) { let t = 0; for (let i = 0; i < V.all.length; i++) { const p = V.all[i], dx = x - p.x, dz = z - p.z, d = p.r + 2; if (!p.K.long && dx * dx + dz * dz < d * d) t = Math.max(t, p.y + p.K.top * p.size); } return t; }
  /* flying: a curve from where it is to (x, y, z), over everything on the way */
  function fly(r, x, y, z, yaw, kind) {
    r.st = kind === 'away' ? 'away' : 'air'; r.kind = kind || 'hop'; r.t = 0; r.x0 = r.x; r.y0 = r.y; r.z0 = r.z; r.x1 = x; r.y1 = y; r.z1 = z; r.yaw1 = yaw; const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz), side = any(-0.1, 0.1) * d; let h = 1.6 * Math.sqrt(r.size) + 0.10 * d; for (let i = 1; i < 10; i++) { const u = i / 10, t = high(r.x + dx * u, r.z + dz * u); if (t) h = Math.max(h, (t + 1.6 * r.size - lerp(r.y, y, u)) / (4 * u * (1 - u))); } h = Math.min(h, 13);
    r.cx = (r.x + x) / 2 - dz / (d || 1) * side; r.cz = (r.z + z) / 2 + dx / (d || 1) * side; r.cy = (r.y + y) / 2 + 2 * h; r.T = 0.75 + d / 12 + h * 0.07;
    if (kind === 'come') { const s = any(0, 1) < 0.5 ? -1 : 1; r.cx = lerp(r.x, x, 0.72) - dz * 0.34 * s; r.cz = lerp(r.z, z, 0.72) + dx * 0.34 * s; r.cy = Math.max(y + 11, high(r.cx, r.cz) + 8); r.T = 2.2 + d / 17; } else if (kind === 'away') { r.cx = lerp(r.x, x, 0.25); r.cz = lerp(r.z, z, 0.25); r.cy = r.y + 24; r.T = 2 + d / 24; }
    if (kind !== 'come') sound('flap', r.x, r.y, r.z, 0.35 * r.size, 0);
  }
  function go(r, q) {
    r.place = q; r.piece = q.p; const yaw = q.p.yaw + (q.u.turn || 0) + PI, s = q.m ? sitOn(q) : q, d = Math.hypot(s.x - r.x, s.z - r.z); r.act = q.do; if (r.st !== 'use' && q.ground && !q.wet && d < 9 && Math.abs(q.y - r.y) < 1.4 && Math.abs(r.y - V.floor(r.x, r.z)) < 0.3) { let ok = true; for (let i = 1; i < 6 && ok; i++) ok = free(r, lerp(r.x, q.x, i / 6), lerp(r.z, q.z, i / 6), null); if (ok) { stroll(r, q.x, q.z, yaw); return; } }
    fly(r, s.x, s.y, s.z, yaw);
  }
  function stroll(r, x, z, yaw) { r.st = 'walk'; r.t = 0; r.x1 = x; r.z1 = z; r.yaw1 = yaw === undefined ? 99 : yaw; }
  function stand(r, secs) { r.st = 'stand'; r.t = 0; r.left = secs; r.place = null; r.piece = null; r.act = ''; }
  function next(r) {
    r.last = r.place || r.last; const here = r.place && r.place.ground; r.place = null; r.piece = null; if (r.then) { const p = r.then; r.then = null; if (V.by.get(p.id) === p) { const q = choose(r, p); if (q) { go(r, q); return; } } }
    if ((r.st === 'stand' || here) && any(0, 1) < (r.baby ? 0.4 : 0.22) && grass(r, r.x, r.z, 3, 7)) { r.st = 'stand'; let ok = true; for (let i = 1; i < 5 && ok; i++) ok = free(r, lerp(r.x, spot[0], i / 5), lerp(r.z, spot[1], i / 5), null); if (ok) { stroll(r, spot[0], spot[1]); return; } }
    const q = choose(r); if (q) { go(r, q); return; } if (grass(r, see[0], see[2], 4, 16)) fly(r, spot[0], V.floor(spot[0], spot[1]), spot[1], any(0, TAU)); else if (r.st !== 'stand') { r.kind = 'fall'; r.t = 0; aside(r, r.x, r.z); } else r.left = 4;
  }
  /* out of the way of (x, z) */
  function aside(r, x, z) { const dx = r.x - x, dz = r.z - z, l = Math.hypot(dx, dz) || 1; if (grass(r, r.x, r.z, 5, 10, dx / l, dz / l) || grass(r, r.x, r.z, 9, 18, dx / l, dz / l) || grass(r, V.C[0], V.C[1], 0, 38)) { r.place = null; r.piece = null; r.act = ''; fly(r, spot[0], V.floor(spot[0], spot[1]), spot[1], Math.atan2(x - spot[0], z - spot[1]) + PI); } else stand(r, 4); }
  /* what it stood on is gone: a hop of surprise, straight down on to the grass */
  function startle(r, why) { r.st = 'oops'; r.t = 0; r.oops = why; r.y0 = r.y; r.place = null; r.piece = null; r.act = ''; sound('gasp', r.x, r.y + 2, r.z, r.baby ? 0.35 : 0.5, 0); }

  /* ---------- in and out of the picture ---------- */
  let awake = false, fresh = 0, comeAt = 0, inAt = 0, sayAt = 0, lookAt = 0, humAt = 3, puffAt = 0, lampAt = 0, cheerAt = 0, quiet = false, wakeT = 0, makeAt = 0, nightSaid = false; const events = [];
  const mineIn = () => { let n = 0; for (const r of R) if (r.d) n++; return n; }, room = () => clamp(5 - (SPK.herd.length - mineIn()), 0, SPK.Q.grass < 0.3 ? 3 : 4);
  function make(r) { r.d = SPK.dragon.make({ tribe: r.tribe, baby: r.baby ? 1 : 0, light: 1 }); SPK.herd.push(r.d); const q = r.d.pose; r.stay = 0; r.hi = any(0, 4); r.cheer = r.jaw = r.glee = 0; q.t = r.clock; q.scale = r.size; q.x = r.x; q.y = r.y; q.z = r.z; q.yaw = r.yaw; }
  function drop(r) { if (!r.d) return; const i = SPK.herd.indexOf(r.d); if (i > 0) SPK.herd.splice(i, 1); SPK.dragon.drop(r.d); r.d = null; r.st = 'none'; r.place = r.piece = r.then = null; r.rest = 12; }
  /* a spot in the sky that the child does not see just now: seen from the village, round about and up */
  function sky(out, far) { let bv = -9; const q = any(0, TAU); for (let i = 0; i < 12; i++) { const a = q + i / 12 * TAU, x = see[0] + Math.sin(a) * far, z = see[2] + Math.cos(a) * far, y = Math.max(V.floor(x, z) + 16, see[1] + far * 0.42), hid = !V.seen(x, y, z, 9), v = (hid ? 2 : 0) + (hid ? -1 : 1) * Math.min(1, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) / 200); if (v > bv) { bv = v; out[0] = x; out[1] = y; out[2] = z; } } return out; }
  const sky_ = [0, 0, 0];
  function come(r, p) { const q = (p && choose(r, p)) || choose(r); sky(sky_, 62); r.x = sky_[0]; r.y = sky_[1]; r.z = sky_[2]; r.yaw = Math.atan2(r.x - see[0], r.z - see[2]); r.fold = 0; r.sit = 0; make(r); r.pop = V.seen(r.x, r.y, r.z, 9) ? 0 : 1; if (q) { r.place = q; r.piece = q.p; r.act = q.do; const s = q.m ? sitOn(q) : q; fly(r, s.x, s.y, s.z, q.p.yaw + (q.u.turn || 0) + PI, 'come'); } else if (grass(r, see[0], see[2], 2, 14) || grass(r, V.C[0], V.C[1], 0, 38)) fly(r, spot[0], V.floor(spot[0], spot[1]), spot[1], any(0, TAU), 'come'); else drop(r); }
  function away(r) { sky(sky_, 130); r.place = r.piece = r.then = null; fly(r, sky_[0], sky_[1], sky_[2], 0, 'away'); }
  /* already here when the picture begins */
  function already(r) { const q = choose(r, r.home && any(0, 1) < 0.6 ? r.home : null) || choose(r); if (q) { const s = q.m ? sitOn(q) : q; r.x = s.x; r.y = s.y; r.z = s.z; r.yaw = q.p.yaw + (q.u.turn || 0) + PI; make(r); begin(r, q); r.left *= any(0.4, 1); } else if (grass(r, see[0], see[2], 2, 16) || grass(r, V.C[0], V.C[1], 0, 38)) { r.x = spot[0]; r.z = spot[1]; r.y = V.floor(r.x, r.z); r.yaw = any(0, TAU); make(r); stand(r, 3); } else return; r.pop = 1; }

  function wake() { awake = true; fresh = 6; wakeT = 0; dirty = true; events.length = 0; comeAt = 6; inAt = 3; makeAt = 0; nightSaid = V.dusk > 0.4; }
  function sleep() { if (!awake) return; awake = false; for (const r of R) if (r.d) drop(r); for (const p of acting) { p.act = 0; p.hold = 0; } acting.length = 0; hillsOff(); events.length = 0; for (const b of bits) { b.t = 9; const i = V.leaving.indexOf(b); if (i >= 0) V.leaving.splice(i, 1); } for (const l of lamps) { l.k = 0; l.on = false; } slots.fill(null); hush(false); life.stat.out = 0; }
  life.sleep = sleep;
  /* the friends of the story live on the other meadow; while we are here they stay in, or there would be no room for ours. (life.quiet belongs to the story: only what we have put there is taken away again) */
  function hush(on) { const L = SPK.life; if (!L) return; if (on) { if (!(L.quiet >= 0.55)) { L.quiet = 0.55; quiet = true; } } else if (quiet) { if (L.quiet === 0.55) L.quiet = 0; quiet = false; } }

  V.on((what, p, mine) => { dirty = true; if (what === 'load') { for (const r of R) { drop(r); r.lives = false; r.home = null; r.news = false; } acting.length = 0; events.length = 0; if (awake) wake(); return; } if (awake && events.length < 12) events.push([what, p, mine]); });
  /* something in the village has changed: who has noticed? */
  function hear(e) {
    const [what, p, mine] = e, T = SPK.time; if (what === 'gone' || what === 'move') for (const r of R) { if (!r.d || r.st === 'away') continue; if (r.piece === p || (r.st === 'air' && r.then === p)) { if (r.st === 'air') { r.place = r.piece = null; aside(r, p.x, p.z); } else startle(r, what); if (what === 'move') r.then = p; say(r, r.home === p && what === 'move' ? r.moved : what === 'move' ? CHASE : OOPS, 5, mine); } else if (what === 'move' && r.home === p) { r.glee = 1.2; say(r, r.moved, 8, mine); } }
    if (what === 'look') { for (const r of R) if (r.d && r.piece === p && r.st === 'use' && !r.place) startle(r, 'move'); return; } if (what === 'gone') return;
    /* somebody sits just where the new piece has landed */
    const flat = p.K.flat || p.K.under || p.K.long; if (!flat) for (const r of R) if (r.d && r.piece !== p && (r.st === 'stand' || r.st === 'use' || r.st === 'walk') && Math.hypot(r.x - p.x, r.z - p.z) < p.r * 0.85 + r.size * 1.3) { r.then = null; aside(r, p.x, p.z); }
    if (what !== 'add') return; let n = 0, best = null, bd = 34; for (const q of V.all) if (q.k === p.k) n++;
    for (const r of R) { if (!r.d || r.st === 'away' || r.act === 'sleep') continue; const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < 26) { r.eyes = p; r.eyesT = 3.5; } if (d < bd && (r.st === 'stand' || r.st === 'walk' || (r.st === 'use' && r.t > 2 && r.act !== 'slide'))) { bd = d; best = r; } if (d < 15 && cheerAt <= 0 && r.st !== 'air') { r.glee = 1.7; } }
    if (best && cheerAt <= 0) { cheerAt = 4; if (n === 5 || n === 10) { say(best, FIVE, 4, mine); best.glee = 2.2; burst('star', p.x, p.y + p.K.top * p.size + 0.5, p.z, 1.1, 9); } else if (any(0, 1) < 0.7) say(best, any(0, 1) < 0.85 ? best.near : CHEER, 15, mine); best.then = p; best.left = Math.min(best.left, 1.1); if (best.st === 'walk') stand(best, 0.8); }
  }

  /* ---------- the real lights at dusk: only four things can shine in the whole picture, so the most important near ones do. One that has begun keeps on until another is clearly more important, and all come and go slowly ---------- */
  const slots = [null, null, null, null]; function stepLights(dt) {
    if ((lampAt -= dt) < 0) { lampAt = 0.35; for (let i = 0; i < lamps.length; i++) { const l = lamps[i], K = l.p.K, L = K.light, d = Math.hypot(l.at[0] - eye[0], l.at[1] - eye[1], l.at[2] - eye[2]), f = Math.hypot(l.at[0] - see[0], l.at[2] - see[2]); l.score = (L[5] || 0.7) * (L[3] || 14) * (K.id === 'fire' ? 1.5 : 1) * (l.on ? 1.45 : 1) / (16 + d * 0.6 + f) * (l.p === V.picked && V.lifted ? 0 : 1); l.top = false; }
      const most = SPK.Q.grass < 0.3 ? 3 : 4; for (let n = 0; n < most; n++) { let b = null; for (let i = 0; i < lamps.length; i++) if (!lamps[i].top && lamps[i].score > (b ? b.score : 0.02)) b = lamps[i]; if (b) b.top = true; }
      for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; if (l.on && !l.top) l.on = false; if (l.top && !l.on) { let s = slots.indexOf(l); if (s < 0) s = slots.indexOf(null); if (s >= 0) { slots[s] = l; l.on = true; } } } }
    for (let i = 0; i < 4; i++) { const l = slots[i]; if (!l) continue; l.k = l.on ? Math.min(1, l.k + dt * 1.4) : l.k - dt * 1.4; if (l.k <= 0) { l.k = 0; slots[i] = null; continue; } if (V.dusk < 0.04) continue; const L = l.p.K.light, h = l.tint ? V.hue(l.p) : L[4] || V.INK.WARM; for (let c = 0; c < 3; c++) l.col[c] = h[c]; const fl = l.p.K.id === 'fire' ? 0.90 + 0.10 * Math.sin(SPK.time * 11 + l.p.seed) : 1; SPK.light(l.at, (L[3] || 14) * Math.sqrt(l.p.size), l.col, (L[5] || 0.7) * l.k * V.dusk * fl); }
  }
  /* fires, smoke, steam and small sounds, only near the camera */
  function stepAir(dt) {
    let n = 0; for (let i = 0; i < fires.length && n < 4; i++) { const f = fires[i]; if (f.p === V.picked && V.lifted) continue; if (Math.hypot(f.at[0] - eye[0], f.at[2] - eye[2]) < 120 && V.seen(f.at[0], f.at[1] + 1.5, f.at[2], 4)) { SPK.fx.flame(f.at, f.size * sst(0, 0.8, SPK.time - f.p.born), 0.85); n++; } }
    if ((puffAt -= dt) < 0) { puffAt = 0.42; if (puffs.length) { const s = Math.floor(any(0, puffs.length)); for (let i = 0; i < puffs.length; i++) { const f = puffs[(s + i) % puffs.length]; if (Math.hypot(f.at[0] - eye[0], f.at[1] - eye[1], f.at[2] - eye[2]) < 75 && V.seen(f.at[0], f.at[1], f.at[2], 2) && !(f.p === V.picked && V.lifted)) { burst(f.kind, f.at[0], f.at[1], f.at[2], f.size, f.kind === 'steam' ? 2 : 1); break; } } } }
    if ((humAt -= dt) < 0) { humAt = any(4, 8); let b = null, bd = 30; for (let i = 0; i < hums.length; i++) { const p = hums[i], d = Math.hypot(p.x - see[0], p.z - see[2]) * any(0.6, 1.2); if (d < bd) { bd = d; b = p; } } if (b) { const h = HUM[b.k]; sound(h[0], b.x, b.y + 2, b.z, 0.22, h[1]); } }
  }
  /* bells ring and windmills run when somebody flies close by */
  function nearBy(x, y, z) { for (let i = 0; i < bells.length; i++) { const p = bells[i]; if (!(p.rung > SPK.time) && Math.hypot(p.x - x, p.z - z) < 8 && Math.abs(y - p.y - 4) < 9) { p.rung = SPK.time + 3.5; press(p, 1, 1.4); sound('chime', p.x, p.y + 4, p.z, 0.7, 0); } } for (let i = 0; i < mills.length; i++) { const p = mills[i]; if (Math.hypot(p.x - x, p.z - z) < 20 && Math.abs(y - p.y - 5) < 14) press(p, 1, 1.5); } }

  /* ---------- how somebody holds itself: what each doing wishes for, then everything glides there ---------- */
  const w = { sit: 0, fold: 1, look: 0, up: 0, jaw: 0, mood: 'happy', cheer: 0, pitch: 0, roll: 0, amt: 0, legs: 0, glide: 0, flap: 0, wing: 0, fast: 0 };
  /* where the head turns: who speaks looks at the child; everybody looks at what is being carried, at the newest piece, and at whoever flies by */
  function glance(r, dt) {
    const g = V.ghost && Number.isFinite(V.ghost.x) ? V.ghost : V.theirs && Number.isFinite(V.theirs.x) ? V.theirs : null, S = SPK.fly.s, flies = S.mode !== 'stand' && S.mode !== 'film' && S.mode !== 'follow'; let x = 0, y = 0, z = 0, on = false; r.eyesT = Math.max(0, (r.eyesT || 0) - dt);
    if (g && Math.hypot(g.x - r.x, g.z - r.z) < 45) { x = g.x; y = V.floor(g.x, g.z) + 2; z = g.z; on = true; } else if (r.eyesT > 0 && r.eyes) { x = r.eyes.x; y = r.eyes.y + r.eyes.K.top * r.eyes.size * 0.6; z = r.eyes.z; on = true; } else if (r.jaw > 0.05 || (V.building && Math.sin(r.clock * 0.31) > 0.25)) { x = eye[0]; y = eye[1]; z = eye[2]; on = true; } else if (flies && Math.hypot(S.x - r.x, S.z - r.z) < 60) { x = S.x; y = S.y; z = S.z; on = true; }
    if (on) { const d = Math.hypot(x - r.x, z - r.z); w.look = clamp(turnTo(r.yaw, Math.atan2(r.x - x, r.z - z)), -1.35, 1.35); w.up = clamp(Math.atan2(y - r.y - 2.2 * r.size, Math.max(d, 2)), -0.5, 0.85); } else { w.look = 0.6 * Math.sin(r.clock * 0.37) + 0.25 * Math.sin(r.clock * 0.83); w.up = 0.07 * Math.sin(r.clock * 0.6); }
    if (!V.building && flies && r.st !== 'air' && Math.hypot(S.x - r.x, S.y - r.y, S.z - r.z) < 34 && r.hi <= 0) { r.hi = 24; r.wave = 2.6; if (any(0, 1) < 0.5) say(r, HI); if (!r.baby) sound('hey', r.x, r.y + 2, r.z, 0.35, 0); }
  }
  /* it has got there */
  function begin(r, q) { r.st = 'use'; r.t = 0; r.beat = 0; r.step = 0; r.place = q; r.piece = q.p; r.act = q.do; r.left = (LAST[q.do] || 6) * any(0.8, 1.25); if (q.do === 'warm' && V.dusk > 0.5) r.left *= 1.6; if (q.do === 'sleep' && V.dusk < 0.3 && r.name !== 'Rumble') r.left *= 0.5; }
  function landed(r) {
    const q = r.place, new_ = r.kind === 'come' && r.news; if (r.baby ? r.t > 0 : true) { const wet = q ? q.wet || q.do === 'bathe' || q.do === 'splash' : false; if (wet) { burst('splash', r.x1, SEA_(q), r.z1, 0.6 * r.size + 0.15, 9); sound('splash', r.x1, r.y1, r.z1, 0.3); } else if (r.size > 0.5) { burst('dust', r.x1, r.y1 + 0.1, r.z1, 0.45 * r.size, 5); sound('land', r.x1, r.y1, r.z1, 0.3 * r.size); } else sound('tap', r.x1, r.y1, r.z1, 0.25); }
    if (new_) { r.news = false; r.glee = 2.2; burst('heart', r.x1, r.y1 + 3.6 * r.size, r.z1, 0.9, 5); say(r, r.in, 3); r.eyesT = 0; } if (q) begin(r, q); else stand(r, any(2, 4)); if (new_) r.left += 4;
  }
  const SEA_ = q => (q && !q.ground ? q.y + 0.8 : SEA);

  /* ---------- everything somebody can do at a place ---------- */
  const RHYTHM = [0, 0.5, 0.75, 1.0, 1.5, 2.0, 2.25, 2.5, 3.0, 3.5]; let slideU = 0;
  function use(r, dt) {
    const q = r.place, p = q.p, act = r.act, t = r.t, s = sitOn(q), c = r.clock, tick = dt; let x = s.x, y = s.y, z = s.z, yaw = s.yaw; w.pitch = s.pitch; w.roll = s.roll; w.sit = 1;
    if (act === 'sleep') { w.mood = t < 1.6 ? 'sleepy' : 'asleep'; w.look = 0.25; w.up = 0; w.fast = 1; if (t > 3 && c > r.beat) { r.beat = c + (r.baby ? 3.6 : 4.6); if (r.name === 'Rumble') { sound('snore', x, y + 1.5, z, 0.8, 0); burst('steam', x - Math.sin(yaw) * 3.6, y + 1.3, z - Math.cos(yaw) * 3.6, 0.22, 1); } else if (r.baby) sound('snore', x, y + 1, z, 0.6, 1); } if (t > 2.4) { r.zz = (r.zz || 0) - tick; if (r.zz < 0) { r.zz = 1.25; bit('zed', x - Math.sin(yaw) * 2.8 * r.size, y + 2.4 * r.size + 0.7, z - Math.cos(yaw) * 2.8 * r.size, 0.55 + 0.45 * r.size); } } }
    else if (act === 'bathe' || act === 'splash') { y += 0.05 * Math.sin(c * 1.6); w.fold = 0.75 + 0.2 * Math.sin(c * 0.7); w.wing = 0.1; w.jaw = 0.12; if (c > r.beat) { r.beat = c + (act === 'bathe' ? 1.5 : 1.3); if (act === 'bathe') burst('steam', x + any(-1.5, 1.5), y + 1, z + any(-1.5, 1.5), 0.45, 2); else { burst('splash', x + any(-1.2, 1.2) * r.size, SEA_(q), z + any(-1.2, 1.2) * r.size, 0.4, 6); r.flick = 0.6; if (any(0, 1) < 0.5) sound('splash', x, y, z, 0.2); } if (any(0, 1) < 0.35) sound('bubbles', x, y, z, 0.3); } if (act === 'splash') { w.sit = 0.4; r.flick = Math.max(0, (r.flick || 0) - dt); if (r.flick > 0) { w.fold = 0.35; w.fast = 1; r.flap = (r.flap + dt * 3) % 1; } } }
    else if (act === 'slide' && q.path) {   // (standing at the top, off it goes, rolls over the grass, and up again)
      const T = 0.7 + q.long / 7.5, go_ = 0.7, P = q.path, n = P.length; if (t < go_) { yaw = Math.atan2(P[0][0] - P[1][0], P[0][2] - P[1][2]); w.sit = 0.6; w.look = 0; w.up = -0.3; } else if (t < go_ + T) { if (r.step === 0) { r.step = 1; if (r.baby) sound('squeak', x, y, z, 0.7, r.goes % 3); if (r.goes === 0) say(r, SAY.slide); } const u = (t - go_) / T; let l = q.long * lerp(u * u, u, 0.3), i = 1; for (; i < n - 1; i++) { const a = P[i - 1], b = P[i], e = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l <= e) break; l -= e; } const a = P[i - 1], b = P[i], e = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, f = clamp(l / e, 0, 1), h = Math.hypot(b[0] - a[0], b[2] - a[2]); x = lerp(a[0], b[0], f); y = lerp(a[1], b[1], f) + 0.05; z = lerp(a[2], b[2], f); yaw = h > 0.05 ? Math.atan2(a[0] - b[0], a[2] - b[2]) : r.yaw; w.pitch = Math.atan2(b[1] - a[1], Math.max(h, 0.05)) * 0.8; w.fold = 0.3; w.up = 0.25; w.look = 0; w.jaw = 0.7; w.mood = 'laugh'; w.wing = 0.12; r.gone = r.yaw; }
      else { const u = clamp((t - go_ - T) / 0.95, 0, 1), a = P[n - 1], k = 1.7 * sst(0, 1, u); if (r.step === 1) r.step = 2; x = a[0] - Math.sin(r.yaw) * k; z = a[2] - Math.cos(r.yaw) * k; y = lerp(a[1], V.floor(x, z), sst(0, 0.5, u)) + 0.5 * Math.sin(PI * u); w.roll = r.baby ? TAU * sst(0, 0.95, u) : 0; yaw = r.yaw; w.fold = 0.5; w.mood = 'laugh'; w.jaw = 0.5; w.fast = 2; w.sit = 0; if (u >= 1) { r.x = x; r.y = y; r.z = z; r.roll = 0; w.roll = 0; if (r.goes++ < 2) { const y0 = Math.atan2(P[0][0] - P[1][0], P[0][2] - P[1][2]); fly(r, P[0][0], P[0][1], P[0][2], y0); return; } r.goes = 0; r.left = 0; r.st = 'stand'; return; } } r.left = 9; }
    else if (act === 'swing' || act === 'ride') { press(p, 1, 0.3); w.fold = 0.82 + 0.15 * Math.sin(c * 2.2); w.mood = act === 'swing' ? 'laugh' : 'happy'; w.jaw = 0.2 + 0.15 * Math.sin(c * 2.2); w.fast = 1; if (r.baby && c > r.beat) { r.beat = c + any(3.5, 6); if (r.t > 1) sound('squeak', x, y, z, 0.4, 2); } }
    else if (act === 'bounce') { const T = 1.05, k = 0.26, u = (t / T) % 1, h = r.baby ? 3.4 : 2.6; w.sit = 0; if (u < k) { const d = Math.sin(PI * u / k) * sst(0, 1.5, t); p.act = d; p.want = d; p.hold = 0.05; if (!acting.includes(p)) acting.push(p); w.fold = 0.6; y = sitOn(q).y; if (r.step) { r.step = 0; sound('prop', x, y, z, 0.35); } } else { p.act = 0; p.want = 0; const f = (u - k) / (1 - k); y = sitOn(q).y + h * sst(0, 1.5, t) * 4 * f * (1 - f); w.fold = 0.35; w.legs = 0.5 * Math.sin(PI * f); w.cheer = 0.6; r.step = 1; } yaw = s.yaw + 0.35 * t; r.flap = (r.flap + dt * 1.9) % 1; w.mood = 'laugh'; w.jaw = 0.4; w.fast = 3; }
    else if (act === 'ring') { w.sit = 0; w.up = 0.5; w.look = 0.1 * Math.sin(c * 6); if (c > r.beat && t > 0.4) { r.beat = c + 1.5; press(p, 1, 0.9); p.rung = SPK.time + 3; sound('chime', p.x, p.y + 4, p.z, 0.8, 0); bit('note', p.x, p.y + p.K.top * p.size * 0.8, p.z, 0.9); } w.pitch = 0.12 * Math.max(0, Math.sin((r.beat - c) * 4)); }
    else if (act === 'drum') { const b = (t * 1.7) % 4, i = r.step % RHYTHM.length; w.up = -0.35 + 0.12 * Math.sin(t * 10.6); w.look = 0.35 * Math.sin(t * 2.67); w.fold = 0.8; w.jaw = 0.2; if (t > 0.5 && b >= RHYTHM[i] && b < RHYTHM[i] + 0.4) { r.step++; press(p, 1, 0.09); sound(i % 3 ? 'tap' : 'land', x, y, z, i % 3 ? 0.3 : 0.55); y += 0.04; if (i % 4 === 0) bit('note', x + any(-1, 1), y + 3.2 * r.size, z + any(-1, 1), 0.9); } else if (b > RHYTHM[i] + 0.4 && !(i === 0 && b > 3.9)) r.step = b < 0.2 ? r.step : RHYTHM.findIndex(v => v > b) < 0 ? 0 : RHYTHM.findIndex(v => v > b); y += 0.10 * Math.abs(Math.sin(t * 5.34)); w.sit = 0.7; }
    else if (act === 'look') { press(p, 1, 0.4); w.sit = 0.3; w.up = 0.12 + 0.12 * Math.sin(c * 0.9); w.look = 0.5 * Math.sin(c * 0.5); if (t > 3) { w.look = clamp(turnTo(r.yaw, Math.atan2(r.x - eye[0], r.z - eye[2])), -1.2, 1.2); w.mood = 'surprised'; if (t > 5) w.mood = 'happy'; } }
    else if (act === 'warm') { w.up = -0.08 + 0.05 * Math.sin(c); w.look *= 0.5; w.fold = 0.9 + 0.08 * Math.sin(c * 0.8); if (V.dusk > 0.5 && Math.sin(c * 0.21) > 0.55) w.mood = 'sleepy'; }
    else if (act === 'eat') { const u = (t % 2.4) / 2.4, down = sst(0, 0.15, u) * sst(0.45, 0.3, u); w.sit = 0.5; w.up = -0.55 * down + 0.05; w.look *= 0.3; w.jaw = down > 0.4 ? 0.5 : u > 0.45 ? 0.16 + 0.16 * Math.sin(t * 17) : 0; w.fast = 2; if (c > r.beat) { r.beat = c + 7; if (t > 2) burst('heart', x, y + 3.6 * r.size, z, 0.6, 2); } }
    else if (act === 'dig') { w.sit = 0; w.up = -0.5; w.look = 0.2 * Math.sin(t * 3); w.amt = 0.9; r.walk = (r.walk + dt * 2.8) % 1; w.pitch = -0.12; if (c > r.beat) { r.beat = c + 0.75; burst('dust', x - Math.sin(yaw) * 2.4 * r.size, y + 0.2, z - Math.cos(yaw) * 2.4 * r.size, 0.4, 4); } if (r.left < 1.6) { w.amt = 0; w.pitch = 0; w.up = 0.2; w.cheer = 0.8; if (!r.step) { r.step = 1; burst('star', x - Math.sin(yaw) * 2.6, y + 1.2, z - Math.cos(yaw) * 2.6, 0.6, 6); sound('star', x, y, z, 0.4); } } }
    else if (act === 'see') { w.sit = t > 1.4 ? 1 : 0; const d = Math.hypot(p.x - x, p.z - z); if (t < 3) { w.look = 0.25 * Math.sin(t * 3); w.up = clamp(Math.atan2(p.K.top * p.size * (0.5 + 0.5 * Math.sin(t * 1.7)) - 2 * r.size, d), -0.4, 0.8); } }
    else { w.up += 0.05; }
    if (t > 1.2 && t < 1.3 + dt && act !== 'slide' && act !== 'see' && any(0, 1) < 0.65) say(r, SAY[act]);
    const k = act === 'swing' || act === 'ride' || act === 'bounce' || act === 'slide' ? 1 : 1 - Math.exp(-9 * dt); r.x += (x - r.x) * (t < 0.3 ? Math.max(k, 0.3) : k); r.y += (y - r.y) * k; r.z += (z - r.z) * (t < 0.3 ? Math.max(k, 0.3) : k); r.yaw += turnTo(r.yaw, yaw) * (act === 'slide' || act === 'ride' && t > 0.6 ? 1 - Math.exp(-14 * dt) : 1 - Math.exp(-5 * dt));
  }

  function live(r, dt) {
    const S = SPK.fly.s; r.t += dt; r.clock += dt; r.stay += dt; r.left -= dt; r.hi = Math.max(0, r.hi - dt); r.glee = Math.max(0, r.glee - dt); r.wave = Math.max(0, (r.wave || 0) - dt); w.sit = 0; w.fold = 1; w.jaw = 0; w.mood = 'happy'; w.cheer = 0; w.pitch = w.roll = w.amt = w.legs = w.glide = w.wing = w.fast = 0; const talk = SPK.scene.mouth(r.name); glance(r, dt);
    if (r.st === 'air' || r.st === 'away') {
      const u = clamp(r.t / r.T, 0, 1), s = r.kind === 'come' ? 1 - Math.pow(1 - u, 1.7) : r.kind === 'away' ? Math.pow(u, 1.6) : u * u * (3 - 2 * u), a = 1 - s, k0 = a * a, k1 = 2 * a * s, k2 = s * s; if (r.kind !== 'away' && r.place && r.place.m) { const q = sitOn(r.place); r.x1 = q.x; r.y1 = q.y; r.z1 = q.z; }
      const x = k0 * r.x0 + k1 * r.cx + k2 * r.x1, y = k0 * r.y0 + k1 * r.cy + k2 * r.y1, z = k0 * r.z0 + k1 * r.cz + k2 * r.z1, vx = 2 * a * (r.cx - r.x0) + 2 * s * (r.x1 - r.cx), vy = 2 * a * (r.cy - r.y0) + 2 * s * (r.y1 - r.cy), vz = 2 * a * (r.cz - r.z0) + 2 * s * (r.z1 - r.cz), h = Math.hypot(vx, vz), end = sst(r.kind === 'come' ? 0.80 : 0.72, 1, u), was = r.yaw;
      const to = h > 0.3 ? Math.atan2(-vx, -vz) : r.yaw; r.x = x; r.y = y; r.z = z; r.yaw += turnTo(r.yaw, r.kind === 'away' ? to : to + turnTo(to, r.yaw1) * end) * (1 - Math.exp(-(r.kind === 'come' ? 5 : 8) * dt)); const up = r.kind === 'away' ? 1 : sst(1, 0.88, u), low = r.kind === 'come' ? 1 : sst(0, 0.12, u); w.legs = low * up; w.fold = 1 - low * up; w.pitch = clamp(Math.atan2(vy, Math.max(h, 1)), -0.6, 0.6) * 0.7 * low * up + 0.35 * end * up * (r.kind === 'away' ? 0 : 1); w.roll = clamp(-turnTo(was, r.yaw) / Math.max(dt, 0.001) * 0.35, -0.7, 0.7) * up; w.glide = r.kind === 'come' ? sst(0.05, 0.2, u) * sst(0.72, 0.5, u) : 0; r.flap = (r.flap + dt * (r.baby ? 3 : 1.5 + 0.6 * end)) % 1; w.look *= 0.35; w.up = 0; w.fast = 2; if (u > 0.05) nearBy(x, y, z);
      if (u >= 1) { if (r.kind === 'away') { drop(r); return; } r.x = r.x1; r.y = r.y1; r.z = r.z1; landed(r); }
    } else if (r.st === 'walk') { const dx = r.x1 - r.x, dz = r.z1 - r.z, d = Math.hypot(dx, dz), v = Math.min(r.baby ? 4.2 : 3.2, 0.7 + d * 1.6) * sst(0, 0.4, r.t), to = Math.atan2(-dx, -dz), off = Math.abs(turnTo(r.yaw, to)); if (d > 0.12 && r.t < 9) { const g = Math.min(d, v * dt * sst(1.5, 0.5, off)); r.x += dx / d * g; r.z += dz / d * g; r.yaw += turnTo(r.yaw, to) * (1 - Math.exp(-6 * dt)); w.amt = 0.9; r.walk = (r.walk + dt * v * 0.30 / Math.sqrt(r.size)) % 1; } else { const s = r.place; if (s) begin(r, s); else stand(r, any(1.5, 3.5)); } r.y = ease(r.y, V.floor(r.x, r.z) + (r.baby ? 0.25 * Math.abs(Math.sin(r.clock * 9)) : 0), 14, dt); }
    else if (r.st === 'oops') { const u = clamp(r.t / 0.85, 0, 1), y1 = V.floor(r.x, r.z); r.y = lerp(r.y0, y1, sst(0.1, 0.9, u)) + 2.2 * Math.sqrt(r.size) * 4 * u * (1 - u); w.mood = 'surprised'; w.fold = 1 - 0.8 * Math.sin(PI * u); w.jaw = 0.4; w.fast = 3; r.flap = (r.flap + dt * 3) % 1; if (r.t > 1.5) { if (!free(r, r.x, r.z, null) || V.land(r.x, r.z) < SEA) { if (r.then) { r.st = 'stand'; next(r); } else aside(r, r.x + 0.1, r.z); } else stand(r, r.then ? 0.2 : 1.2); } }
    else if (r.st === 'use' && r.place) { if (r.place.p === V.picked && V.lifted) { const p = r.piece; startle(r, 'move'); r.then = p; } else { use(r, dt); if (r.st === 'use' && r.left < 0 && r.glee <= 0) next(r); } }
    else { if (r.st === 'use') stand(r, 1); w.sit = r.t > 1.5 && !r.baby ? 1 : 0; r.y = ease(r.y, V.floor(r.x, r.z), 12, dt); if (Math.abs(w.look) > 1.1 && !w.amt) r.yaw += Math.sign(w.look) * dt * 0.9; if (r.left < 0 && r.glee <= 0) next(r); }
    if (!r.d) return;
    /* the shadow of a carried piece comes too near: a hop to the side */
    const g = V.ghost; if (g && (r.st === 'stand' || r.st === 'use' || r.st === 'walk') && Number.isFinite(g.x) && r.act !== 'sleep' && Math.hypot(g.x - r.x, g.z - r.z) < (g.r || 2) * 0.9 + r.size * 1.4 && !(g.K && (g.K.flat || g.K.under || g.K.long))) { r.duck = (r.duck || 0) + dt; if (r.duck > 0.35) { r.duck = 0; aside(r, g.x, g.z); } } else r.duck = 0;
    if (r.act !== 'sleep' && r.st !== 'air' && r.st !== 'away' && r.st !== 'oops') { if (r.glee > 0) { w.cheer = Math.max(w.cheer, sst(0, 0.3, r.glee)); w.mood = 'laugh'; if (w.cheer > 0.3 && !(r.act === 'swing' || r.act === 'ride')) w.sit = 0; r.flap = (r.flap + dt * 1.8) % 1; } else if (r.wave > 0) { const u = sst(0, 0.5, 2.6 - r.wave) * sst(0, 0.6, r.wave); w.fold = Math.min(w.fold, 1 - 0.95 * u); r.flap = (r.flap + dt * 1.9) % 1; w.cheer = Math.max(w.cheer, 0.35 * u); w.jaw = Math.max(w.jaw, 0.4 * u); } }
    const q = r.d.pose; r.look = ease(r.look, w.look, 3.2 + w.fast * 2, dt); r.up = ease(r.up, w.up, 3.2 + w.fast * 3, dt); r.fold = ease(r.fold, w.fold, 8, dt); r.sit = ease(r.sit, w.sit, 5, dt); r.cheer = ease(r.cheer, w.cheer, 7, dt); r.jaw = ease(r.jaw, Math.max(w.jaw * 0.8, talk), 16, dt); r.pitch = ease(r.pitch, w.pitch, 9, dt); r.roll = r.act === 'slide' && r.st === 'use' ? w.roll : ease(r.roll, w.roll, 7, dt); r.amt = ease(r.amt, w.amt, 9, dt);
    r.pop = Math.min(1, (r.pop === undefined ? 1 : r.pop) + dt * 1.2); let big = r.size * Math.max(r.pop, 0.05); if (r.st === 'away' && r.t > r.T - 0.7) big *= Math.max(0.05, (r.T - r.t) / 0.7);
    q.t = r.clock; q.x = r.x; q.y = r.y; q.z = r.z; q.yaw = r.yaw; q.pitch = r.pitch; q.roll = r.roll; q.scale = big; q.fold = clamp(r.fold, 0, 1); q.sit = clamp(r.sit, 0, 1); q.legs = w.legs; q.glide = w.glide; q.flap = r.flap; q.walk = r.walk; q.walkAmt = clamp(r.amt, 0, 1); q.turn = 0; q.lookYaw = r.look; q.lookPitch = r.up; q.jaw = clamp(r.jaw, 0, 1); q.cheer = clamp(r.cheer, 0, 1); q.mood = w.mood; q.moodK = 1;
  }

  /* ---------- who is out just now ---------- */
  function turns(dt) {
    const most = room(); let out = 0, waits = null, wv = -1, old = null, ov = 0; for (let i = 0; i < R.length; i++) { const r = R[i]; if (r.d) { if (r.st !== 'away') out++; if (r.st !== 'air' && r.st !== 'away' && !r.news && r.stay > ov) { ov = r.stay; old = r; } } else if (r.lives) { r.rest = Math.max(0, r.rest - dt); const v = (r.news ? 100 : 0) + 20 - r.rest + (r.home ? sst(60, 5, Math.hypot(r.home.x - see[0], r.home.z - see[2])) * 8 : 0) + (r.baby ? 3 : 0); if (v > wv) { wv = v; waits = r; } } }
    life.stat.out = out; let all = 0; for (let i = 0; i < R.length; i++) if (R[i].d) all++;
    if (all > most) { let b = null, far = -1; for (let i = 0; i < R.length; i++) { const r = R[i]; if (!r.d) continue; const d = Math.hypot(r.x - eye[0], r.z - eye[2]) + (V.seen(r.x, r.y + 1.5, r.z, 7) ? 0 : 1000); if (d > far) { far = d; b = r; } } if (b && far > 1000) drop(b); else if (b && b.st !== 'away' && out > most) away(b); return; }
    /* at the very beginning they are there already; one for every picture or two, because each needs a moment */
    if (fresh > 0) { fresh -= dt * 3; if (all < most && waits) { if ((makeAt -= dt) <= 0) { makeAt = 0.05; already(waits); } } else fresh = 0; return; }
    if ((comeAt -= dt) > 0) return; comeAt = 1.2; if (all < most) { if (waits && (waits.news || waits.rest <= 0)) { come(waits, waits.news ? waits.home : null); comeAt = 3; } } else if (waits && old && (waits.news || ov > 75)) { away(old); comeAt = 2.5; }
  }
  /* somebody new moves in */
  function moving(dt) {
    if ((inAt -= dt) > 0) return; inAt = 1; const r = newcomer(); if (!r) return; r.lives = true; r.home = r.next || null; r.news = true; r.rest = 0; comeAt = 0.3; let n = 0; for (const o of R) if (o.lives) n++; inAt = n < 3 ? 18 : 28;
  }

  V.steps.push(dt => {
    if (!(dt > 0)) return; const st = stateOf(); if (st === 'menu' || st === 'card') return; const now = life.clock_ ? life.clock_() : 0; dt = Math.min(dt, 0.1); const c = SPK.cam; eye[0] = c[0]; eye[1] = c[1]; eye[2] = c[2]; const far = Math.hypot(c[0] - V.C[0], c[2] - V.C[1]);
    /* only while flying or building, and only near. (When the story begins it tidies its own list of dragons, so everything of ours goes too) */
    if (st !== 'fly' || !V.here() || !V.ready_() || far > (awake ? 185 : 170) || !(V.all.length || V.building)) { sleep(); return; } if (!awake) wake();
    { const f = clamp(c[1] - SEA, 6, 45), h = Math.cos(SPK.pitch || 0), d = clamp(f / Math.max(0.25, Math.tan(Math.max(0.2, -(SPK.pitch || 0)))), 8, 45); see[0] = c[0] - Math.sin(SPK.yaw) * d * (h ? 1 : 1); see[2] = c[2] - Math.cos(SPK.yaw) * d; const x = see[0] - V.C[0], z = see[2] - V.C[1], l = Math.hypot(x, z); if (l > V.R - 5) { see[0] = V.C[0] + x / l * (V.R - 5); see[2] = V.C[1] + z / l * (V.R - 5); } see[1] = V.floor(see[0], see[2]); }
    if (V.building) hush(true); else if (!quiet) { if (far < 80) { let shown = false; const G = SPK.life.guests || SECRET; for (let i = 0; i < G.length; i++) { const q = G[i].d.pose; if (V.seen(q.x, q.y + 2, q.z, 6)) shown = true; } if (!shown) hush(true); } } else if (far > 100) hush(false);
    if (dirty) { survey(); if (fresh === 6) { let r; for (let i = 0; i < 9 && (r = newcomer()); i++) { r.lives = true; r.home = r.next || null; r.news = false; r.rest = i; } } }
    for (let i = 0; i < R.length; i++) { const r = R[i]; if (r.d && !SPK.herd.includes(r.d)) drop(r); }
    while (events.length) hear(events.shift()); cheerAt -= dt; wakeT += dt;
    moving(dt); turns(dt); for (let i = 0; i < R.length; i++) if (R[i].d) live(R[i], dt); const S = SPK.fly.s; if (S.mode !== 'film' && S.mode !== 'stand') nearBy(S.x, S.y, S.z); stepActing(dt); stepBits(dt); stepAir(dt); stepLights(dt);
    if (!nightSaid && V.dusk > 0.5) { for (const r of R) if (!nightSaid && r.d && r.st === 'use') nightSaid = say(r, NIGHT); }
    if (life.clock_) life.stat.ms = life.clock_() - now;
  });
  Object.assign(life, { places: () => places, solids: () => solids, lamps: () => slots, choose, drop, press, R, SAY, sitOn });
})();
/* ===== the village on two iPads. Both build in the village of the one who opened the room. The guest's own village stays remembered as it is, and is there again afterwards.
   Every piece has a version (n, w), so a message may come late, twice or in the wrong order; and every three seconds both compare a short sum of the whole and mend what is missing.
   Messages { q, e, ... }. e: which village it is about (a bigger number is a newer one; what is said about another one is not listened to).
   q: 'hi' the guest would like to see the village. 'p' pieces as they are now. 'g' pieces that are gone. 'k' the sum. 'c' what somebody carries just now. 'h' the hour of the day ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, { clamp } = V, two = () => SPK.two || {}, state = () => (window.FLYTEST || {}).state, FEW = 12, MANY = 60;
  V.out = m => { const t = two(); if (t.on && t.send) t.send(Object.assign({ t: 'x', id: 'build' }, m)); };
  /* mate: who is on the other end (a new one each time they meet). e: the number of the village we see. there: the other iPad knows about villages too (an older page never answers, and is left in peace) */
  let mate = null, host = false, e = 0, there = false, loaded = false, own = false, clock = 0, top = 1, askAt = 0, asks = 0, sumAt = 0, bulkAt = 0, allAt = -99, wait = 6, differs = 0, soft = 0, changed = -99, filling = 0, copy = null;
  const fresh = new Set(), bulk = new Set(), number = (v, a, b) => typeof v === 'number' && v >= a && v <= b, many = f => (V.many ? V.many(f) : f());

  /* ---------- the sum of a village: the same on both sides when every piece has the same version, in whatever order they came ---------- */
  const sum = V.sum = () => { let h = 0; for (const p of V.all) { let q = 2166136261; for (let i = 0; i < p.id.length; i++) q = Math.imul(q ^ p.id.charCodeAt(i), 16777619); q = Math.imul(q ^ p.n, 16777619); q = Math.imul(q ^ (q >>> 13) ^ p.w.charCodeAt(0), 1540483477); h = (h + (q ^ (q >>> 15))) >>> 0; } return h; };

  /* ---------- meeting and parting ---------- */
  function look() { const t = two(), now = loaded && t.on ? t.mate || t : null; if (now === mate) return; if (mate) parted(); mate = now; if (now) met(!!t.host); }
  function reset() { fresh.clear(); bulk.clear(); there = false; differs = soft = asks = 0; askAt = 0; sumAt = 3; wait = 6; allAt = changed = -99; filling = 0; hand.k = null; V.theirs = null; carried = false; }
  function met(h) { host = h; reset(); offer = null; shut(); if (host) V.me = 'h'; }
  /* the guest now sees the village of the other one. Its own is written down first. Have the two just lost each other for a moment? Then what was built in the meantime is still there */
  function adopt(n) {
    if (!V.guest) V.save(); e = n; V.guest = true; V.me = 'g'; fresh.clear(); bulk.clear(); differs = soft = 0; hand.k = null; own = true;
    try { V.fill([]); if (copy && copy.e === n) { const l = copy; many(() => { for (const g of l.g) { V.gone.set(g[0], { n: g[1], w: g[2] }); V.tick(g[1]); } for (const q of l.l) V.take(q, true); }); everything(); } } finally { own = false; } copy = null; filling = 0.7; V.rev++;
  }
  function parted() {
    const g = V.guest, was = host; host = false; reset(); V.me = 'a'; if (!g || was) return; if (!e) { V.guest = false; V.load(); return; } const row = V.write(); copy = { e, l: V.all.map(V.plain), g: goneList() }; V.guest = false; V.load();
    if (row.length && !(home && home.e === copy.e && home.row === JSON.stringify(row) && kept())) offer = { row, e: copy.e };
  }
  const goneList = () => { const o = []; V.gone.forEach((g, id) => o.push([id, g.n, g.w])); return o; };
  V.on((what, p, mine) => {
    if (what === 'load') { loaded = true; if (own) return; fresh.clear(); bulk.clear(); if (V.guest) { e = 0; asks = 0; askAt = 0; return; }   // (somebody has opened a village of this iPad while visiting: then the one of the friend is fetched again)
      e = Math.max(e + 1, Date.now()); if (mate && host && there) everything(); return; }
    if (!mine) return; if (p && p.n > top) top = p.n; if (!mate || !(host ? there : V.guest)) return; changed = clock; fresh.add(p.id);
  });

  /* ---------- telling. What was changed goes first, then the whole village, bit by bit, so that the dragons go on flying smoothly ---------- */
  function everything() { for (const p of V.all) bulk.add(p.id); V.gone.forEach((g, id) => bulk.add(id)); allAt = clock; if (!bulk.size) V.out({ q: 'p', e, l: [] }); }
  function some(from, whole) { const l = [], g = []; for (const id of from) { const p = V.by.get(id), o = p ? null : V.gone.get(id); if (p) { if (l.length >= FEW) continue; l.push(V.plain(p)); } else if (o) { if (g.length >= MANY) continue; g.push([id, o.n, o.w]); } from.delete(id); if (l.length >= FEW && g.length >= MANY) break; } if (l.length) V.out({ q: 'p', e, l, b: whole ? 1 : 0 }); if (g.length) V.out({ q: 'g', e, l: g }); }
  const flush = () => { while (fresh.size) some(fresh, false); while (bulk.size) some(bulk, true); };
  let lastHour = '', hearing = false; V.sendHour = name => { if (hearing || typeof name !== 'string') return; lastHour = name; V.out({ q: 'h', e, h: name }); };

  /* ---------- hearing. Everything is looked over before it is believed ---------- */
  const isId = v => typeof v === 'string' && /^[a-z][0-9a-z]{1,9}$/.test(v), isW = v => typeof v === 'string' && /^[0a-z]$/.test(v), isN = v => Number.isInteger(v) && v > 0 && v < top + 1e6 && v < 9e8;
  const hear = (q, quiet) => {
    if (!isId(q.id) || !isN(q.n) || !isW(q.w)) return false; if (q.n > top) top = q.n;
    if (host && !q.gone && V.all.length >= V.MAX && !V.by.has(q.id) && V.clean(q)) {   // (both have put down the last piece at the same moment: the one who opened the room says that this one is too many)
      const g = V.gone.get(q.id); if (g && (q.n < g.n || (q.n === g.n && q.w <= g.w))) { fresh.add(q.id); return false; } const n = q.n + 1; V.tick(n); if (n > top) top = n; V.gone.set(q.id, { n, w: V.me }); fresh.add(q.id); return false; }
    const news = V.take(q, quiet); if (news && quiet) { const p = V.by.get(q.id); if (p) p.born = SPK.time; } return news;
  };
  V.news = function (m) {
    look(); if (!mate || !m || typeof m !== 'object') return; const q = m.q;
    if (q === 'hi') { if (!host) return; const first = !there; there = true; if (first || clock - allAt > 1.5) { everything(); if (lastHour) V.out({ q: 'h', e, h: lastHour }); } if (SPK.place !== 'bay') flush(); return; }
    if (!number(m.e, 1, 9e15)) return; if (host) there = true; else if (!V.guest || m.e > e) adopt(m.e); if (m.e !== e) return; asks = 0;
    if (q === 'p' || q === 'g') {
      if (!Array.isArray(m.l)) return; const l = m.l.slice(0, 100); let news = false, quiet = filling > 0 && !!m.b; many(() => { for (const x of l) { if (!x || typeof x !== 'object') continue; if (hear(q === 'p' ? { id: x.id, k: x.k, x: x.x, z: x.z, a: x.a, c: x.c, s: x.s, l: x.l, n: x.n, w: x.w } : { id: x[0], n: x[1], w: x[2], gone: 1 }, quiet)) news = true; } });
      if (news) { changed = clock; V.keep(); if (quiet) { V.rev++; filling = 0.7; } }
    } else if (q === 'k') compare(m); else if (q === 'c') carries(m);
    else if (q === 'h' && typeof m.h === 'string' && /^[a-z]{1,12}$/.test(m.h) && V.setHour && (!V.here || V.here())) { hearing = true; try { V.setHour(m.h); } finally { hearing = false; } }
    if (SPK.place !== 'bay') flush();
  };
  /* two sums: when they differ twice in a row while nobody is building (or for a long time while somebody is), each tells the other everything. If even that does not help (another kind of page), ask more and more seldom */
  function compare(m) {
    if (m.h === sum() && m.n === V.all.length) { differs = soft = 0; wait = 6; return; } if (m.a && clock - allAt > 4) { everything(); return; } if (m.b || clock - changed < 2) { if (++soft < 7) return; } else if (++differs < 2) return;
    if (clock - allAt < wait) return; differs = soft = 0; wait = Math.min(wait * 2, 60); everything(); tellSum(1);
  }
  const tellSum = a => V.out({ q: 'k', e, n: V.all.length, h: sum(), b: fresh.size || bulk.size || clock - changed < 2 ? 1 : 0, a: a || 0 });

  /* ---------- what the friend carries: comes eight times a second, and glides from place to place ---------- */
  const hand = { k: null, x: 0, z: 0, a: 0, c: 0, s: 2, l: 0, age: 0 }, show = { k: '', x: 0, z: 0, a: 0, c: 0, s: 2, l: 0, lift: 0, seed: 0, act: 0, amp: 0, hop: 0, born: -9, dirty: true, theirs: true }; let carried = false, carryAt = 0;
  function carries(m) { const q = m.k ? V.clean(m) : null; if (!q) { hand.k = null; V.theirs = null; return; } const near = V.theirs === show; Object.assign(hand, q); hand.age = 0; if (!near) { show.x = q.x; show.z = q.z; show.a = q.a; show.lift = 0; } show.k = q.k; show.c = q.c; show.s = q.s; show.l = q.l; V.settle(show); show.dirty = false; V.theirs = show; }
  function glide(dt) {
    if (!hand.k || V.theirs !== show) return; hand.age += dt; if (hand.age > 1.2) { hand.k = null; V.theirs = null; return; }
    const u = 1 - Math.exp(-10 * dt); let d = hand.a - show.a; d -= Math.round(d / 64) * 64; show.x += (hand.x - show.x) * u; show.z += (hand.z - show.z) * u; show.a += d * u; show.lift += (0.6 - show.lift) * u; V.settle(show); show.dirty = false;
  }
  const r2 = v => Math.round(v * 100) / 100;
  function tellHand(dt) {
    const g = V.ghost; carryAt -= dt; if (!g || !V.kinds[g.k]) { if (carried) { carried = false; V.out({ q: 'c', e }); } return; } if (carryAt > 0) return; carryAt = 0.125; carried = true;
    V.out({ q: 'c', e, k: g.k, x: r2(g.x), z: r2(g.z), a: Math.round(g.a || 0) & 63, c: g.c || 0, s: g.s === undefined ? 2 : g.s, l: g.l || 0 });
  }

  /* ---------- time passes ---------- */
  V.steps.push(dt => {
    clock += dt; look(); if (mate) {
      if (!host && !V.guest || (V.guest && !e)) { askAt -= dt; if (askAt <= 0) { V.out({ q: 'hi' }); askAt = ++asks > 8 ? 12 : 3; } }
      else if (host ? there : true) { if (fresh.size) some(fresh, false); bulkAt -= dt; if (bulk.size && bulkAt <= 0) { bulkAt = 0.05; some(bulk, true); } sumAt -= dt; if (sumAt <= 0) { sumAt = 3; tellSum(); } tellHand(dt); }
      glide(dt); if (filling > 0 && (filling -= dt) <= 0) { own = true; try { V.tell('load', null, false); } finally { own = false; } }   // (now the whole village is here: everybody may look at it afresh)
    }
    card(dt);
  });

  /* ---------- "Take our village home?" The guest may keep what both have built: in the first empty one of the three places on this iPad. If there is none, it chooses; nothing is ever replaced by itself ---------- */
  let offer = null, box = null, button = null, home = null, view = null, closeIn = 0;
  const kept = () => { const s = V.state().s[home.i]; return JSON.stringify(s) === home.row; };   // (what we took home before is still there, untouched: then the newer picture of the same village goes to the same place)
  const free = o => { const s = V.state().s; if (home && home.e === o.e && kept()) return home.i; const at = V.state().at; if (!s[at].length) return at; return s.findIndex(q => !q.length); };
  function take(i) { const o = view; if (!o) return; if (!V.guest) V.save(); const s = V.state(); i = clamp(i | 0, 0, 2); s.s[i] = o.row.slice(); home = { e: o.e, i, row: JSON.stringify(o.row) }; if (!V.guest && s.at === i) V.load(); else try { SPK.book.save(); } catch (err) { /* not remembered, then */ } return i; }
  V.takeHome = function () { if (!V.guest || typeof document === 'undefined') return; const row = V.write(); if (row.length) ask({ row, e }); };
  V.homeOffer = () => offer;   // (for the tests)
  V.homeTake = (o, i) => { view = o; const f = i === undefined ? free(o) : i; const r = f < 0 ? -1 : take(f); view = null; return r; };

  const HOUSE = '<path d="M14 58 L50 24 L86 58 L80 58 L80 90 L20 90 L20 58 Z" fill="#ffd27a" stroke="#8a4f17" stroke-width="4" stroke-linejoin="round"/><path d="M8 60 L50 20 L92 60" fill="none" stroke="#c0392b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>', HEART = '<path d="M50 82 C34 70 28 62 28 53 C28 46 33 42 39 42 C44 42 48 45 50 49 C52 45 56 42 61 42 C67 42 72 46 72 53 C72 62 66 70 50 82 Z" fill="#e8436a" stroke="#fff6e0" stroke-width="3"/>';
  const svg = (s, b) => `<svg viewBox="0 0 ${b || 100} ${b || 100}" aria-hidden="true">${s}</svg>`, YES = svg(HOUSE + HEART), NO = svg('<circle cx="50" cy="50" r="38" fill="#fff6e0" stroke="#b48f56" stroke-width="6"/><path d="M35 35 L65 65 M65 35 L35 65" stroke="#8a5a2a" stroke-width="10" stroke-linecap="round"/>'), BACK = svg('<path d="M58 24 L30 50 L58 76 M32 50 L74 50" fill="none" stroke="#8a5a2a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>');
  /* a village seen from far above: the meadow, the water, and a dot or a little house for every piece */
  let ground = ''; const css = c => 'rgb(' + c.map(v => Math.round(255 * Math.pow(clamp(v, 0, 1), 0.45))).join(',') + ')';
  function map(row) {
    if (!ground) { ground = '<circle cx="50" cy="50" r="48" fill="#8fc257"/>'; const N = 16; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i + 0.5) / N * 2 - 1, z = (j + 0.5) / N * 2 - 1; if (Math.hypot(x, z) < 0.97 && V.land(V.C[0] + x * V.R, V.C[1] + z * V.R) < V.SEA) ground += `<circle cx="${r2(50 + x * 48)}" cy="${r2(50 + z * 48)}" r="4.4" fill="#58b8d6"/>`; } }
    let s = ''; for (const q of V.read(row)) { const K = V.kinds[q.k], x = r2(50 + (q.x - V.C[0]) / V.R * 46), y = r2(50 + (q.z - V.C[1]) / V.R * 46), c = css(K.hues[q.c] || [1, 1, 1]), r = r2(clamp(K.r * V.SIZES[q.s] * 0.9, 1.6, 6)); s += K.chest === 'home' ? `<path d="M${x - 4} ${y + 4}v-4l4-4 4 4v4z" fill="#ffe3a0" stroke="#7c3f14" stroke-width="1"/><path d="M${x - 5} ${y}l5-5 5 5" fill="none" stroke="${c}" stroke-width="2.4"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#5a3b1c" stroke-width=".7"/>`; } return svg(ground + s + '<circle cx="50" cy="50" r="48" fill="none" stroke="#fffaf0" stroke-width="3"/>');
  }
  V.villageMap = map;
  const speak = t => { try { SPK.scene.voice.say(t, { name: '' }); } catch (err) { /* silent */ } }, tap = n => { try { SPK.sound.play(n || 'tap'); } catch (err) { /* silent */ } };
  function dom() {
    if (box) return; const st = document.createElement('style'); st.textContent = '#homing { position: fixed; inset: 0; z-index: 6; display: grid; place-items: center; padding: 20px; background: rgba(8, 24, 36, .62); overflow: auto; } #homing[hidden], #homebtn[hidden] { display: none; } #homing > div { position: relative; width: min(100%, 640px); box-sizing: border-box; background: linear-gradient(180deg, #fffaec, var(--paper, #f8edd3) 45%, var(--paper2, #ecd9b1)); color: var(--ink, #33241a); border-radius: 26px; padding: 22px 24px 26px; text-align: center; box-shadow: 0 0 0 3px #c89b4a, 0 0 0 10px #173c54, 0 0 0 12px #e2b765, 0 24px 60px rgba(4, 12, 20, .6); }'
      + ' #homing h2 { margin: 0 0 14px; } #homing .two, #homing .three { display: flex; gap: 16px; justify-content: center; } #homing button { flex: 1 1 0; min-width: 72px; min-height: 150px; border-radius: 22px; padding: 10px; background: #fffaf0; color: inherit; font: 800 21px/1.15 var(--round, sans-serif); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 0 0 2px #c9a873, 0 4px 0 1px #b48f56; } #homing button.yes { background: linear-gradient(180deg, #ffe08a, var(--gold, #ffc94d) 45%, #f0a52c); box-shadow: 0 0 0 2px #a8660f, 0 4px 0 1px #a8660f; } #homing button:active { transform: translateY(3px); } #homing button svg { width: 118px; height: 118px; max-width: 100%; } #homing .big svg { width: 190px; height: 190px; } #homing .big { display: grid; place-items: center; margin: 0 0 12px; } #homing .new { box-shadow: 0 0 0 5px #ffc94d, 0 0 26px 8px rgba(255, 190, 60, .7); } #homing .three + button { flex: none; min-height: 72px; margin: 18px auto 0; min-width: 150px; flex-direction: row; } #homing .three + button svg { width: 46px; height: 46px; } #homing .swap { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 0 0 14px; } #homing .swap svg { width: 130px; height: 130px; } #homing .swap svg:nth-child(2) { width: 54px; height: 54px; transform: scaleX(-1); }'
      + ' #homebtn { position: fixed; z-index: 3; top: calc(240px + env(safe-area-inset-top, 0px)); right: calc(6px + env(safe-area-inset-right, 0px)); width: 74px; height: 74px; border-radius: 22px; padding: 6px; background: #fffaf0; box-shadow: 0 0 0 2px #c9a873, 0 4px 0 1px #b48f56; } #homebtn svg { width: 64px; height: 64px; }'; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'homing'; box.hidden = true; box.appendChild(document.createElement('div')); document.body.appendChild(box); box.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('button'); if (b) pressed(b.dataset.v, +b.dataset.i); else if (closeIn > 0 && closeIn < 3) shut(); });
  }
  const put = html => { box.firstChild.innerHTML = html; box.hidden = false; }, but = (v, i, art, text, cls) => `<button data-v="${v}" data-i="${i}" class="${cls || ''}" aria-label="${text}">${art}<span>${text}</span></button>`;
  function shut() { view = null; closeIn = 0; if (box) box.hidden = true; }
  function ask(o) { dom(); view = o; closeIn = 0; put(`<h2>Take our village home?</h2><div class="big">${map(o.row)}</div><div class="two">${but('yes', 0, YES, 'Yes!', 'yes')}${but('no', 0, NO, 'No, thank you')}</div>`); speak('Take our village home?'); }
  function places(lit, v, cls) { const s = V.state().s; return `<div class="three">${[0, 1, 2].map(i => but(v, i, map(s[i]), i + 1, i === lit ? cls : '')).join('')}</div>`; }
  function done(i) { put(`<h2>Your village is home!</h2>${places(i, 'ok', 'new')}`); tap('chime'); speak('Your village is home!'); closeIn = 4; }
  function pressed(v, i) {
    if (!view) { shut(); return; } tap(); if (v === 'no' || v === 'ok') { shut(); return; } if (v === 'put') { const n = take(i); done(n); return; }
    if (v === 'yes') { if (!V.guest) V.save(); const f = free(view); if (f >= 0) { done(take(f)); return; } v = 'choose'; }
    if (v === 'choose') { put(`<h2>Which one may go?</h2>${places(-1, 'that')}${but('no', 0, NO, 'None')}`); speak('All three places are full. Which village may go?'); }
    else if (v === 'that') { put(`<h2>Swap them?</h2><div class="swap">${map(view.row)}${BACK}${map(V.state().s[clamp(i | 0, 0, 2)])}</div><div class="two">${but('put', i, YES, 'Yes, swap', 'yes')}${but('choose', 0, BACK, 'Back')}</div>`); speak('Swap them?'); }
  }
  /* the offer waits until nobody is in the middle of something. The small button is there while visiting at the place of the shelf, which a guest does not have */
  V.homeButton = function () { if (!button && typeof document !== 'undefined') { dom(); button = document.createElement('button'); button.id = 'homebtn'; button.hidden = true; button.setAttribute('aria-label', 'Take our village home'); button.innerHTML = YES; button.addEventListener('click', () => { tap(); V.takeHome(); }); document.body.appendChild(button); } return button; };
  function card(dt) {
    if (typeof document === 'undefined') return; if (closeIn > 0 && (closeIn -= dt) <= 0) shut(); const s = state(), calm = s === 'title' || (s === 'fly' && (!V.here || V.here()) && !(SPK.scene && SPK.scene.on));
    if (offer && !view && calm) { const o = offer; offer = null; ask(o); } if (view && !calm) { if (!V.guest && !closeIn) offer = view; shut(); } const want = V.guest && V.building && !view && s === 'fly'; if (want && !button) V.homeButton(); if (button && button.hidden === want) button.hidden = !want;
  }
})();
/* ===== the village: how it hangs together with the rest of the page ===== */
(function () {
  'use strict';
  const SPK = window.SPK, V = SPK.village, T = () => window.FLYTEST || {}; let wait = 1.2, loaded = false, bad = 0;
  /* whatever goes wrong here: the village goes to sleep, and the rest of the game goes on */
  const safe = f => a => { if (bad > 3) return; try { f(a); } catch (e) { bad++; if (SPK.notes.length < 12) SPK.notes.push('village ' + e.message + ' ' + String(e.stack).split('\n')[1]); if (window.console) console.error(e); if (bad > 3 && V.close) try { V.close(); } catch (e2) { /* asleep */ } } };
  const step = safe(dt => {
    const st = T().state; if (!loaded && SPK.book && st && st !== 'load') { loaded = true; V.load(); }
    if (!V.ready_() && loaded && (V.all.length || V.theirs) && (st === 'title' || st === 'fly') && (wait -= dt) < 0) { V.buildStep(); wait = 0.06; }   // (a village that is remembered is made bit by bit while the book is open)
    if (SPK.place !== 'bay') return; for (const f of V.steps) f(dt);
  });
  /* free flight, and building itself. In the story the meadow is as it always was */
  V.here = () => { const w = SPK.story.which, s = T().state; return SPK.place === 'bay' && (w === 0 || w === V.N) && s !== 'check' && s !== 'load'; };
  const X = { id: 'build', name: 'Build a village', line: 'Build a village for the dragons', n: V.N, badge: () => { let n = 0; try { n = V.guest ? 0 : V.all.length; } catch (e) { /* none */ } return n ? String(n) : ''; }, get art() { return V.art ? V.art() : ''; },
    step, ready: safe(dt => { if (V.here()) V.ready(dt); else V.asleep(); }), draw: safe(wet => { if (V.here()) V.draw(wet); }), cast: safe(() => { if (V.here()) V.draw(false); }), clear: safe(wet => { if (V.here()) V.clearDraw(wet); }), news: safe(m => { if (V.news) V.news(m); }) };
  (SPK.extras || (SPK.extras = [])).push(X);
})();
