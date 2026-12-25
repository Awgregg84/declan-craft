/* ===== A sky full of dragons: up to 200 at once, cheap, and still the very same animals as in dragon.js.
   While the page loads, the finished light dragons are asked for their points; a much plainer net is laid over them (three of them: near, middling and far), and where each of its
   points is at sixteen moments of a wing beat, gliding, stooping and sitting is written into one picture that only the graphics chip reads. So the script moves places, the chip moves wings.
   All seven tribes share one net, so all dragons of one distance go to the chip in a single call.
   New: the moods 'rush' (a.road, a.way: streaming along the way of a chase, with you or against you) and 'escort' (a lane of dragons left and right of a.at); army.part (they leave the view free between two places), army.gather, army.snap.
   And the mood 'dance' (a.dance: figures and moves that are exact in time), army.seat, army.scarf (who wears red, blue or both), army.also (others who want to be drawn along with the crowd).
   The file goes: reading, simplifying, the table of poses, shaders, how they fly, fire, handing over, drawing ===== */
(function () {
  'use strict';
  const SPK = window.SPK, TAU = Math.PI * 2, SEA = 28.9, MOST = 200, BEAT = 16, REST = 4, ROWS = BEAT + REST, MID_Y = 1.9;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const dice = new Int32Array([20261224]), rnd = () => { let d = dice[0]; d ^= d << 13; d ^= d >>> 17; d ^= d << 5; dice[0] = d; return (d >>> 0) / 4294967296; }, any = (a, b) => a + (b - a) * rnd();   // (dice of our own: the same scene always gives the same picture)
  /* the first four breathe fire; rain, sea and ice cheer in their own way */
  const TRIBE = ['sky', 'night', 'sand', 'mud', 'rain', 'sea', 'ice'], army = SPK.army = { list: [], also: [], stats: { draws: 0, tris: 0, shown: 0, bursts: 0 } }, list = army.list;

  /* ================================================= reading the finished dragons ================================================= */
  const FLAT = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flap: 0, glide: 1, fold: 0, legs: 1, walk: 0, walkAmt: 0, turn: 0, t: 0.4, lookYaw: 0, lookPitch: 0, jaw: 0, scale: 1 }, LIGHT = { light: 1 };
  const moment = k => Object.assign({}, FLAT, k < BEAT ? { flap: k / BEAT, glide: 0 } : k === BEAT ? {} : k === BEAT + 1 ? { fold: 0.44 } : k === BEAT + 2 ? { fold: 1, legs: 0, sit: 1 } : { fold: 0.10, legs: 0, sit: 1, glide: 0, flap: 0.02 });   // (a beat, gliding, stooping with half shut wings, sitting, sitting with the wings thrown up)
  /* the points of a finished body, asked back from the chip: dragon.js keeps none of them */
  function read(tribe) {
    const o = SPK.dragon.pose(tribe, FLAT, LIGHT); gl.bindVertexArray(o.G.body.vao); const A = []; for (let k = 0; k < 10; k++) A.push(gl.getVertexAttribOffset(k, gl.VERTEX_ATTRIB_ARRAY_POINTER));
    const st = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_STRIDE), b = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), ix = new Uint16Array(gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE) / 2); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, ix); gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); const raw = new ArrayBuffer(gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE)); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(raw)); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const R = { tribe, st, A, ix, n: raw.byteLength / st, F: new Float32Array(raw), U: new Uint8Array(raw), I8: new Int8Array(raw), I16: new Int16Array(raw), skin: o.G.skin }; R.parts = pieces(R); return R;
  }
  /* which triangles hang together: the body, and every horn, spine, claw and eye by itself */
  function pieces(R) {
    const up = new Int32Array(R.n); for (let i = 0; i < R.n; i++) up[i] = i; const top = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let i = 0; i < R.ix.length; i += 3) { up[top(R.ix[i])] = top(R.ix[i + 1]); up[top(R.ix[i + 2])] = top(R.ix[i + 1]); }
    const at = new Map(), out = []; for (let i = 0; i < R.n; i++) { const k = top(i); let c = at.get(k); if (!c) { const b = i * R.st; c = { v: [], mat: R.U[b + R.A[6]], limb: R.U[b + R.A[6] + 1] }; at.set(k, c); out.push(c); } c.v.push(i); } return out;
  }
  /* where point s of a body is in the pose o, and which way it faces */
  const P6 = new Float64Array(6);
  function carried(R, s, o) {
    const { F, U, I8, I16, A } = R, b = s * R.st, f = (b + A[0]) >> 2, d = (b + A[8]) >> 1, t = o.tuck, m = o.m, px = F[f] + I16[d] / 16383.5 * t, py = F[f + 1] + I16[d + 1] / 16383.5 * t, pz = F[f + 2] + I16[d + 2] / 16383.5 * t, n = b + A[1], q = b + A[9], nx = lerp(I8[n], I8[q], t), ny = lerp(I8[n + 1], I8[q + 1], t), nz = lerp(I8[n + 2], I8[q + 2], t);
    P6.fill(0); for (let j = 0; j < 4; j++) { const w = U[b + A[3] + j] / 255; if (!w) continue; const k = U[b + A[2] + j] * 12; for (let r = 0; r < 3; r++) { const e = k + r * 4; P6[r] += w * (m[e] * px + m[e + 1] * py + m[e + 2] * pz + m[e + 3]); P6[3 + r] += w * (m[e] * nx + m[e + 1] * ny + m[e + 2] * nz); } }
  }
  function carriedSkin(s, o) { const D = o.skin, R = o.root, k = s * 7; for (let r = 0; r < 3; r++) { const e = r * 4; P6[r] = R[e] * D[k] + R[e + 1] * D[k + 1] + R[e + 2] * D[k + 2] + R[e + 3]; P6[3 + r] = R[e] * D[k + 3] + R[e + 1] * D[k + 4] + R[e + 2] * D[k + 5]; } }

  /* ================================================= a plainer net =================================================
     Again and again the edge that can be spared most easily is closed: one of its ends moves onto the other. So every point that is left is one of the finished dragon's own, with its own bones.
     (How much harm it does is measured with the well known sums of squared distances to the planes that met there.) goals: how many triangles each net may have; own: how much a point matters */
  function simplify(P, T, own, goals) {
    const n = P.length / 3, m = T.length / 3, Q = new Float64Array(n * 10), tri = Int32Array.from(T), live = new Uint8Array(m).fill(1), of = [], stamp = new Int32Array(n), out = []; let left = m, size = 0; for (let i = 0; i < n; i++) of.push([]);
    const X = new Float64Array(3), face = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; X[0] = uy * vz - uz * vy; X[1] = uz * vx - ux * vz; X[2] = ux * vy - uy * vx; };
    for (let t = 0; t < m; t++) { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; face(a, b, c); const l = Math.hypot(X[0], X[1], X[2]) || 1e-9, x = X[0] / l, y = X[1] / l, z = X[2] / l, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const v of [a, b, c]) { of[v].push(t); for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * l; } }
    const CAP = 140000, hc = new Float64Array(CAP), ha = new Int32Array(CAP), hb = new Int32Array(CAP), hs = new Int32Array(CAP);
    const swap = (i, j) => { let t = hc[i]; hc[i] = hc[j]; hc[j] = t; t = ha[i]; ha[i] = ha[j]; ha[j] = t; t = hb[i]; hb[i] = hb[j]; hb[j] = t; t = hs[i]; hs[i] = hs[j]; hs[j] = t; };
    const push = (c, a, b) => { if (size >= CAP) return; let i = size++; hc[i] = c; ha[i] = a; hb[i] = b; hs[i] = stamp[a] + stamp[b]; while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; swap(i, p); i = p; } };
    const pop = () => { size--; swap(0, size); let i = 0; for (;;) { let c = i * 2 + 1; if (c >= size) break; if (c + 1 < size && hc[c + 1] < hc[c]) c++; if (hc[i] <= hc[c]) break; swap(i, c); i = c; } };
    const cost = (a, b) => { const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2], e = k => Q[a * 10 + k] + Q[b * 10 + k], dx = x - P[a * 3], dy = y - P[a * 3 + 1], dz = z - P[a * 3 + 2]; return (Math.max(0, e(0) * x * x + 2 * e(1) * x * y + 2 * e(2) * x * z + 2 * e(3) * x + e(4) * y * y + 2 * e(5) * y * z + 2 * e(6) * y + e(7) * z * z + 2 * e(8) * z + e(9)) + 2e-5 * (dx * dx + dy * dy + dz * dz)) * own[a]; };
    const offer = (a, b) => { const p = cost(a, b), q = cost(b, a); if (p <= q) push(p, a, b); else push(q, b, a); }, near = v => { const s = new Set(); for (const t of of[v]) if (live[t]) for (let k = 0; k < 3; k++) if (tri[t * 3 + k] !== v) s.add(tri[t * 3 + k]); return s; };
    for (let v = 0; v < n; v++) for (const w of near(v)) if (w > v) offer(v, w);
    for (const goal of goals) {
      while (left > goal && size) {
        const a = ha[0], b = hb[0], s = hs[0]; pop(); if (s !== stamp[a] + stamp[b] || stamp[a] < 0 || stamp[b] < 0) continue; let bad = false;
        for (const t of of[a]) if (live[t]) { const i = t * 3; if (tri[i] === b || tri[i + 1] === b || tri[i + 2] === b) continue; face(tri[i], tri[i + 1], tri[i + 2]); const x = X[0], y = X[1], z = X[2]; face(tri[i] === a ? b : tri[i], tri[i + 1] === a ? b : tri[i + 1], tri[i + 2] === a ? b : tri[i + 2]); if (x * X[0] + y * X[1] + z * X[2] < 0.05 * Math.hypot(x, y, z) * Math.hypot(X[0], X[1], X[2])) { bad = true; break; } } if (bad) continue;   // (no triangle may turn over)
        for (const t of of[a]) if (live[t]) { const i = t * 3; if (tri[i] === b || tri[i + 1] === b || tri[i + 2] === b) { live[t] = 0; left--; } else { for (let k = 0; k < 3; k++) if (tri[i + k] === a) tri[i + k] = b; of[b].push(t); } }
        for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; of[a] = []; stamp[a] = -1e9; stamp[b] += n + 1; for (const w of near(b)) offer(b, w);
      }
      const l = []; for (let t = 0; t < m; t++) if (live[t]) l.push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]); out.push(l);
    } return out;
  }

  /* ================================================= the table of poses ================================================= */
  const SKIN = 0, HORN = 1, EYE = 2, SHEET = 3, BAND = 4, COLLAR = 5;   // what a point belongs to
  const NET = { v: [], ix: [[], [], []], src: [] };   // v: for each point 8 numbers that all tribes share; ix: the triangles of the three nets; src: where each tribe takes the point from (0 and up: its body, below: its skins)
  let neckAt = [0, 0, 0], mouthAt = [0, 0, 0]; const done = { reads: [], cols: 0 };
  function lay(R) {   // R: all seven, the first is the one the net is made for
    const A = R[0], main = A.parts.reduce((a, b) => (b.v.length > a.v.length ? b : a)), o = SPK.dragon.pose(A.tribe, FLAT, LIGHT), n = main.v.length, S = A.skin, P = new Float64Array(n * 3), own = new Float64Array(n), T = [];
    for (const r of R) { const b = r.parts.reduce((x, y) => (y.v.length > x.v.length ? y : x)); if (b.v.length !== n || b.v[0] !== main.v[0]) throw new Error('army: the bodies differ'); }
    const U = A.U, st = A.st, at = main.v[0]; for (let i = 0; i < n; i++) { carried(A, at + i, o); for (let k = 0; k < 3; k++) P[i * 3 + k] = P6[k]; own[i] = 1 + 2.5 * U[(at + i) * st + A.A[6] + 2] / 255; } for (let i = 0; i < A.ix.length; i += 3) if (A.ix[i] >= at && A.ix[i] < at + n) T.push(A.ix[i] - at, A.ix[i + 1] - at, A.ix[i + 2] - at);
    let zNeck = 0, yNeck = 0, cNeck = 0, zNose = 9; const nets = simplify(P, T, own, [640, 230, 78]), col = new Map(), point = (sort, src, m) => { const k = NET.v.length / 8; NET.v.push(k, sort, m[0] || 0, m[1] || 0, m[2] || 0, m[3] || 0, m[4] || 0, m[5] || 0); for (let t = 0; t < 7; t++) NET.src[t].push(typeof src === 'number' ? src : src[t]); return k; };
    for (let t = 0; t < 7; t++) NET.src.push([]);
    /* how much a point follows the neck, or the tail: by how far along the body it is */
    const run = (y, z) => ({ neck: z < 0 ? sst(0.335, 0.115, y) : 0, tail: z > 0 ? sst(0.62, 1, y) : 0 }), body = i => { let k = col.get(i); if (k !== undefined) return k; const b = (at + i) * st, a = b + A.A[5], c = b + A.A[6], limb = U[c + 1] / 255, y = U[a + 1] / 255, w = run(y, P[i * 3 + 2]), free = 1 - sst(0.1, 0.5, limb); k = point(SKIN, at + i, [w.neck * free, w.tail * free, U[a] / 255, y, limb, U[a + 3] / 255]); col.set(i, k); return k; };
    nets.forEach((l, q) => { for (const i of l) NET.ix[q].push(body(i)); });
    for (let i = 0; i < n; i++) { const b = (at + i) * st, y = U[b + A.A[5] + 1] / 255; if (Math.abs(y - 0.335) < 0.02 && U[b + A.A[6] + 1] < 30) { yNeck += P[i * 3 + 1]; zNeck += P[i * 3 + 2]; cNeck++; } if (P[i * 3 + 2] < zNose) { zNose = P[i * 3 + 2]; mouthAt = [0, P[i * 3 + 1] - 0.05, zNose - 0.05]; } } neckAt = [0, yNeck / Math.max(cNeck, 1), zNeck / Math.max(cNeck, 1)];
    /* the skins are neat sheets of rows and columns: only some of them are taken. us, vs: which, for the three nets */
    const sheet = (k0, nu, nv, us, vs, flip) => { const seen = new Map(), p = (i, j) => { const s = k0 + i * (nv + 1) + j; let k = seen.get(s); if (k === undefined) { k = point(SHEET, -1 - s, [0, 0, S.uv[s * 2], S.wd[s * 2], S.at[s * 4], S.at[s * 4 + 1]]); if (S.wd[s * 2 + 1] > 0.5) NET.v[k * 8 + 4] = S.wd[s * 2 + 1] > 1.5 ? 0.5 : clamp(S.uv[s * 2], 0, 1) * 0.5; seen.set(s, k); } return k; };
      us.forEach((U_, q) => { const V_ = vs[q]; if (!V_) return; for (let a = 0; a + 1 < U_.length; a++) for (let b = 0; b + 1 < V_.length; b++) { const w = p(U_[a], V_[b]), x = p(U_[a + 1], V_[b]), y = p(U_[a + 1], V_[b + 1]), z = p(U_[a], V_[b + 1]); if (V_[b] || nv < 3 || flip) NET.ix[q].push(w, x, y); NET.ix[q].push(w, y, z); } }); };
    const some = (m, k) => { const l = []; for (let i = 0; i <= k; i++) l.push(Math.round(i * m / k)); return l; }, { FU, FV, IU, IV, LU, LV } = S;
    for (const h of S.sides) {
      for (let q = 0; q < 3; q++) sheet(h.f[q], FU, FV, [some(FU, Math.min(4, FU)), some(FU, 2), some(FU, 2)], [[0, Math.round(FV * 0.43), Math.round(FV * 0.72), FV], [0, Math.round(FV * 0.55), FV], [0, FV]]);
      sheet(h.inner, IU, IV, [some(IU, 4), some(IU, 2), some(IU, 2)], [some(IV, 3), [0, Math.round(IV * 0.5), IV], [0, IV]], 1); sheet(h.front, LU, LV, [some(LU, 4), some(LU, 2), some(LU, 1)], [[0, LV], [0, LV], [0, LV]], 1);
    }
    for (const k0 of [S.ear.k0, S.ear.k1]) { const k1 = NET.v.length / 8; sheet(k0, S.ear.nu, S.ear.nv, [some(S.ear.nu, 4), some(S.ear.nu, 2)], [[0, S.ear.nv], [0, S.ear.nv]], 1); for (let k = k1; k < NET.v.length / 8; k++) { NET.v[k * 8 + 2] = 1; NET.v[k * 8 + 6] *= 0.35; NET.v[k * 8 + 7] = 0.2; } }
    /* horns, spines, eyes, the barb: every one becomes a small pyramid or a single blade. Each tribe fills the same places with its own; what it does not have shrinks to nothing */
    const kit = R.map(r => { const uv = i => [r.F[(i * r.st + r.A[4]) >> 2], r.F[((i * r.st + r.A[4]) >> 2) + 1]], base = c => { const l = c.v.filter(i => uv(i)[0] < 1e-5).sort((a, b) => uv(a)[1] - uv(b)[1]); return l.slice(0, -1); }, tip = c => c.v.reduce((a, b) => (uv(b)[0] > uv(a)[0] ? b : a)), pl = SPK.dragon.pose(r.tribe, FLAT, LIGHT), where = i => { carried(r, i, pl); return [P6[0], P6[1], P6[2]]; }, H = [], X = [], E = [], B = [];
      for (const c of r.parts) { if (c.mat === 1 && c.v.length > 5) { c.b = base(c); c.t = tip(c); if (c.b.length < 3) continue; const p = where(c.b[0]), q = where(c.t); c.len = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); c.z = p[2]; if (c.limb > 128) X.push(c); else if (p[2] < -2.3 && Math.abs(p[0]) < 1.2) H.push(c); else if (Math.abs(q[0]) < 0.05 && c.z > 4) B.push(c); } else if (c.mat === 2) { const l = c.v.map(i => [i, r.F[(i * r.st + r.A[4]) >> 2], r.F[((i * r.st + r.A[4]) >> 2) + 1]]), most = f => l.reduce((a, b) => (f(b) > f(a) ? b : a))[0]; E.push([most(q => q[1]), most(q => q[2]), most(q => -q[1]), most(q => -q[2])]); } }
      H.sort((a, b) => b.len - a.len); X.sort((a, b) => a.z - b.z); return { H, X, E, B }; });
    const ring = (c, k) => c.b[Math.round(k * c.b.length) % c.b.length], none = at + (nets[2][0] || 0), slot = (sort, f, m) => point(sort, kit.map(q => { const v = f(q); return v === undefined ? none : v; }), m), tall = NET.tall = [];
    for (let h = 0; h < 2; h++) { const b = [0, 0.34, 0.67].map(k => slot(HORN, q => q.H[h] && ring(q.H[h], k), [1, 0, 0, 0, 0, 0.6])), t = slot(HORN, q => q.H[h] && q.H[h].t, [1, 0, 1, 0, 0, 1]); for (let k = 0; k < 3; k++) { NET.ix[0].push(b[k], b[(k + 1) % 3], t); NET.ix[1].push(b[k], b[(k + 1) % 3], t); } NET.ix[2].push(b[0], b[1], t); }
    for (let h = 2; h < 12; h++) { const a = slot(HORN, q => q.H[h] && ring(q.H[h], 0), [1, 0, 0, 0, 0, 0.6]), b = slot(HORN, q => q.H[h] && ring(q.H[h], 0.5), [1, 0, 0, 0, 0, 0.6]), t = slot(HORN, q => q.H[h] && q.H[h].t, [1, 0, 1, 0, 0, 1]); NET.ix[0].push(a, b, t); if (h < 4) NET.ix[1].push(a, b, t); }
    const every = 26; for (let j = 0; j < every; j++) { const pick = q => q.X[Math.min(q.X.length - 1, Math.round((j + 0.5) / every * q.X.length - 0.5))], z = pick(kit[0]).z, w = run(clamp((z + 4.2) / 9.8, 0, 1), z), a = slot(HORN, q => ring(pick(q), 0), [w.neck, w.tail, 0, 0, 1, 0.7]), b = slot(HORN, q => ring(pick(q), 0.5), [w.neck, w.tail, 0, 0, 1, 0.7]), t = slot(HORN, q => pick(q).t, [w.neck, w.tail, 1, 0, 1, 1]); tall.push([t, a, b, 1.35]); NET.ix[0].push(a, b, t); if (j % 2 && j < 20) NET.ix[1].push(a, b, t); }
    for (let e = 0; e < 2; e++) { const v = [0, 1, 2, 3].map(k => slot(EYE, q => q.E[e] && q.E[e][k], [1, 0, k === 0 ? 1 : k === 2 ? -1 : 0, k === 1 ? 1 : k === 3 ? -1 : 0, 0, 1])); NET.ix[0].push(v[0], v[1], v[2], v[0], v[2], v[3]); }
    { const v = [0, 0.4, 0.7].map(k => slot(HORN, q => q.B[0] && ring(q.B[0], k), [0, 1, 0, 0, 0, 0.8])), t = slot(HORN, q => q.B[0] && q.B[0].t, [0, 1, 1, 0, 0, 1]); for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) NET.ix[q].push(v[k], v[(k + 1) % 3], t); tall.push([t, v[0], v[1], 1.5]); }
    /* the scarf: a collar round the neck, and two long ends that stream behind (the shader lets them flutter; all their points hang on one spot on the nape) */
    const ringAt = y0 => { const l = []; let y = 9; for (let i = 0; i < n; i++) { const q = U[(at + i) * st + A.A[5] + 1] / 255; if (U[(at + i) * st + A.A[6] + 1] < 30 && Math.abs(q - y0) < Math.abs(y - y0)) y = q; } for (let i = 0; i < n; i++) { const q = U[(at + i) * st + A.A[5] + 1] / 255; if (U[(at + i) * st + A.A[6] + 1] < 30 && Math.abs(q - y) < 0.001) l.push(i); } let cy = 0; for (const i of l) cy += P[i * 3 + 1] / l.length; return l.sort((a, b) => Math.atan2(P[a * 3], P[a * 3 + 1] - cy) - Math.atan2(P[b * 3], P[b * 3 + 1] - cy)); };
    const r0 = ringAt(0.285), r1 = ringAt(0.325), K = 7, c0 = [], c1 = []; for (let k = 0; k < K; k++) { for (const [r, c, v] of [[r0, c0, -1], [r1, c1, 1]]) { const i = r[Math.round(k / K * r.length) % r.length], y = U[(at + i) * st + A.A[5] + 1] / 255; c.push(point(COLLAR, at + i, [run(y, -1).neck, 0, 0, v, 0, 1])); } } for (let k = 0; k < K; k++) { const a = c0[k], b = c0[(k + 1) % K], c = c1[(k + 1) % K], d = c1[k]; for (let q = 0; q < 2; q++) NET.ix[q].push(a, b, c, a, c, d); }
    const nape = r1.reduce((a, b) => (P[b * 3 + 1] > P[a * 3 + 1] ? b : a)), nw = run(U[(at + nape) * st + A.A[5] + 1] / 255, -1).neck; for (let e = 0; e < 2; e++) { const row = []; for (let i = 0; i <= 10; i++) row.push([-1, 1].map(v => point(BAND, at + nape, [nw, 0, i / 10, v, e, 1]))); [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 3, 6, 10]].forEach((l, q) => { for (let i = 0; i + 1 < l.length; i++) { const a = row[l[i]], b = row[l[i + 1]]; NET.ix[q].push(a[0], b[0], b[1], a[0], b[1], a[1]); } }); }
    done.cols = NET.v.length / 8;
  }
  /* all poses of one tribe, one row for each moment: place, and its facing folded into one number (two times twelve bits) */
  let table = null, tint = null;
  function bake(R, t) {
    const n = done.cols, src = NET.src[t], put = v => Math.round(clamp(v, -1, 1) * 2047.5 + 2047.5); if (!table) table = new Float32Array(n * ROWS * 7 * 4);
    for (let k = 0; k < ROWS; k++) {
      const o = SPK.dragon.pose(R.tribe, moment(k), LIGHT), row = (t * ROWS + k) * n * 4;
      for (let i = 0; i < n; i++) { const s = src[i]; if (s < 0) carriedSkin(-1 - s, o); else carried(R, s, o); const l = Math.abs(P6[3]) + Math.abs(P6[4]) + Math.abs(P6[5]) || 1; let x = P6[3] / l, y = P6[4] / l; if (P6[5] < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; } const e = row + i * 4; table[e] = P6[0]; table[e + 1] = P6[1] - MID_Y; table[e + 2] = P6[2]; table[e + 3] = put(x) * 4096 + put(y); }
      for (const [p, a, b, f] of NET.tall) for (let c = 0; c < 3; c++) { const m = (table[row + a * 4 + c] + table[row + b * 4 + c]) / 2, e = row + p * 4 + c; table[e] = m + (table[e] - m) * f; }
    }
  }
  /* the colours of one tribe, two for each point: what the shader of the finished dragon mixes from noise and tables is worked out here once */
  function paint(R, t) {
    const n = done.cols, T = SPK.dragon.TRIBES[R.tribe], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], src = NET.src[t]; if (!tint) tint = new Uint8Array(n * 14 * 4);
    for (let i = 0; i < n; i++) {
      const sort = NET.v[i * 8 + 1], s = src[i]; let a = [0, 0, 0], b = [0, 0, 0], ao = NET.v[i * 8 + 7];
      if (sort === SKIN) {
        const q = s * R.st, d0 = R.U[q + R.A[5]] / 255, y = R.U[q + R.A[5] + 1] / 255, pl = sst(0.42, 0.56, R.U[q + R.A[5] + 2] / 255), limb = R.U[q + R.A[6] + 1] / 255, head = R.U[q + R.A[6] + 2] / 255; ao = R.U[q + R.A[5] + 3] / 255; a = mix(T.back, T.mid, sst(0.05, 0.36, d0)); a = mix(a, T.side, sst(0.34, 0.62, d0)); a = mix(a, T.belly, sst(0.60, 0.82, d0) * 0.65 * (1 - limb)); a = mix(a, T.back, sst(0.45, 1, limb) * 0.72); a = mix(a, mix(T.belly, T.belly.map(x => x * x * 1.1), 0.4), pl); a = mix(a, T.accent, 0.30 * head * sst(0.50, 0.42, Math.abs(d0 - 0.42) * 3) * (1 - pl));
        if (T.shift) { const w = y * 7 + 0.6, k = 0.5 + 0.5 * Math.sin(w * 1.5 + 0.6), k3 = sst(0.55, 1, 0.5 + 0.5 * Math.sin(w * 1.5 + 2.7)); let c = mix([0.012, 0.20, 0.10], [0.01, 0.16, 0.30], k); c = mix(c, [0.22, 0.05, 0.26], k3 * 0.8); a = mix(a, c.map(x => x * (0.45 + 0.9 * sst(0, 0.6, d0))), 0.88 * (1 - pl)); }
        b = mix(a, T.back, 0.55);
      } else if (sort === HORN) { const k = NET.v[i * 8 + 4]; a = NET.v[i * 8 + 6] > 0.5 ? mix(mix(T.back, T.mid, 0.45), mix(T.side, T.accent, 0.65).map(x => x * 0.8), sst(0.25, 0.95, k)) : mix(T.horn, T.hornTip, sst(0.35, 1, k)); b = a; }
      else if (sort === EYE) { a = T.eye; b = T.eye2; } else if (sort === SHEET) { a = mix(T.deep, T.membEdge, 0.35); b = T.gold; }
      const e = (t * 2 * n + i) * 4; for (let k = 0; k < 3; k++) { tint[e + k] = Math.round(Math.sqrt(clamp(a[k], 0, 1)) * 255); tint[e + n * 4 + k] = Math.round(Math.sqrt(clamp(b[k], 0, 1)) * 255); } tint[e + 3] = clamp(ao, 0, 1) * 255; tint[e + n * 4 + 3] = 255;
    }
  }

  /* ================================================= the shaders ================================================= */
  /* aV: which point, what it belongs to, how much it follows the neck, how much the tail. aM: skins: across (0..1), width there, rim, nearness of a bone; body: back to belly, nose to tail, limb, shade; horns: root to tip; scarf: along, across, which end.
     iA: place (seen from the camera), size. iF: which way it flies, where in the wing beat it is. iU: which way its back is, how much it rests its wings. iP: which resting pose, tribe, scarf (0 none, 1 red, 2 blue, 3 one end red and one blue), a number of its own. iL: head sideways and up, fire on its face, speed. iS: how much it turns, special light, how bright its lantern is */
  const VS = `
  layout(location=0) in vec4 aV; layout(location=1) in vec4 aM; layout(location=2) in vec4 iA; layout(location=3) in vec4 iF; layout(location=4) in vec4 iU; layout(location=5) in vec4 iP; layout(location=6) in vec4 iL; layout(location=7) in vec4 iS;
  uniform highp sampler2D uPose; uniform vec4 uNet;   // uNet: how much fatter this net is made, how thick its edges must be at least, the neck's root
  vec3 rp, nw; float far_;
  void peek(int row, out vec3 p, out vec3 n) { vec4 t = texelFetch(uPose, ivec2(int(aV.x + 0.5), row), 0); p = t.xyz; float a = floor(t.w / 4096.0), b = t.w - a * 4096.0; n = vec3(a / 2047.5 - 1.0, b / 2047.5 - 1.0, 0.0); n.z = 1.0 - abs(n.x) - abs(n.y); float k = max(-n.z, 0.0); n.x += n.x < 0.0 ? k : -k; n.y += n.y < 0.0 ? k : -k; }
  void place() {
    int own = int(iP.y + 0.5) * ${ROWS}; vec3 p = vec3(0.0), n = vec3(0.0), a, b, c, d; float k = iU.w;
    if (k < 0.999) { float q = iF.w * ${BEAT}.0, i = floor(q); int r = int(i); peek(own + (r >= ${BEAT} ? 0 : r), a, c); peek(own + (r >= ${BEAT - 1} ? 0 : r + 1), b, d); p = mix(a, b, q - i) * (1.0 - k); n = mix(c, d, q - i) * (1.0 - k); }
    if (k > 0.001) { float q = clamp(iP.x, 0.0, ${REST - 1}.0), i = min(floor(q), ${REST - 2}.0); int r = own + ${BEAT} + int(i); peek(r, a, c); peek(r + 1, b, d); p += mix(a, b, q - i) * k; n += mix(c, d, q - i) * k; }
    float w = aV.z, sort = aV.y; if (w > 0.0) { float e = iL.x * w, g = iL.y * w, ce = cos(e), se = sin(e), cg = cos(g), sg = sin(g); vec3 o = vec3(0.0, uNet.z, uNet.w); p -= o; p.yz = vec2(p.y * cg - p.z * sg, p.y * sg + p.z * cg); n.yz = vec2(n.y * cg - n.z * sg, n.y * sg + n.z * cg); p.xz = vec2(p.x * ce + p.z * se, p.z * ce - p.x * se); n.xz = vec2(n.x * ce + n.z * se, n.z * ce - n.x * se); p += o; }   // (the neck bends to where it looks)
    w = aV.w; p.x += w * w * (0.55 * sin(uTime * 1.7 + iP.w * 40.0 - w * 3.2) - 1.5 * iS.x); p.y += w * w * 0.25 * sin(uTime * 1.3 + iP.w * 23.0 - w * 2.6);
    n = normalize(n + 1e-5); if (sort < 0.5) p += n * uNet.x; else if (sort > 4.5) p += n * 0.11;
    vec3 f = iF.xyz, u = iU.xyz, r = cross(f, u); nw = r * n.x + u * n.y - f * n.z; rp = iA.xyz + (r * p.x + u * p.y - f * p.z) * iA.w; far_ = length(iA.xyz);
    if (sort > 3.5 && sort < 4.5) {   // the ends of the scarf: they stream behind, hang down when it hovers, flutter, and never get so thin that they cannot be seen
      float x = aM.x, e = aM.z, s = iL.w, L = (e > 0.5 ? 6.6 : 8.6) * iA.w, h = iP.w * 6.2832 + e * 2.1, ph = x * (6.6 + e) - uTime * (4.6 + 3.4 * s) + h * 3.0, am = (0.06 + (0.62 + 0.35 * (1.0 - s)) * x) * iA.w; vec3 dir = normalize(mix(vec3(0.62 + 0.25 * sin(uTime * 0.7 + rp.x * 0.05), -0.62, 0.30), -f + u * 0.16, clamp(s, 0.0, 1.0)) + 1e-4), sd = normalize(cross(dir, u) + r * 0.05), up = cross(sd, dir); if (iP.z < 0.5) L = 0.0;
      float tw = 0.75 * sin(ph * 0.6 + h) * x, wd = max(0.46 * iA.w * (1.0 - 0.35 * x), far_ * uNet.y) * (iP.z < 0.5 ? 0.0 : 1.0); vec3 ac = sd * cos(tw) + up * sin(tw);
      rp += u * 0.05 * iA.w + dir * (L * x) + up * (sin(ph) * am + 0.9 * x * (1.0 - x) * iA.w) + sd * (cos(ph * 0.73 + h) * am * 0.7 + (e - 0.5) * (0.35 + 0.9 * x) * iA.w - iS.x * L * x * x * 0.5) + ac * (aM.y * wd); nw = normalize(up * cos(tw) - sd * sin(tw) - dir * cos(ph) * 0.55 * x);
    }
    if (sort > 3.5 && iP.z < 0.5) rp = iA.xyz;   // (no scarf: all its points lie in one spot inside the body, and nothing is drawn)
  }`;
  const VS_MAIN = VS + `
  uniform highp sampler2D uTint; out vec3 vRp, vN, vH; out vec4 vA, vB, vM, vK;
  void main() {
    place(); vRp = rp; vN = nw; gl_Position = uVP * vec4(rp, 1.0); int id = int(aV.x + 0.5), t = int(iP.y + 0.5) * 2; vA = texelFetch(uTint, ivec2(id, t), 0); vB = texelFetch(uTint, ivec2(id, t + 1), 0); vA.rgb *= vA.rgb; vB.rgb *= vB.rgb; vM = aM;
    vec3 m = iA.xyz + (iF.xyz * 5.2 + iU.xyz * 1.6) * iA.w - rp; float q = dot(m, m); float own = fract(iP.w * 7.31) - 0.5; vK = vec4(aV.y, iP.y, 0.0, iS.y); vH = vec3(1.0, 0.42, 0.10) * (5.0 * iL.z / (1.0 + q * 0.055)); if (iS.z > 0.0) { m = iA.xyz + (iF.xyz * 0.9 - iU.xyz * 1.7) * iA.w - rp; vH += (iP.z > 2.5 ? vec3(0.62, 0.46, 0.72) : iP.z > 1.5 ? vec3(0.16, 0.40, 1.0) : vec3(1.0, 0.46, 0.12)) * (iS.z * 1.5 / (1.0 + dot(m, m) * 0.22)); } float br = 1.0 + 0.34 * own; vA.rgb *= br; vB.rgb *= br;   // (no two are quite the same)
    if (aV.y > 3.5) { bool red = iP.z < 1.5 || (iP.z > 2.5 && aM.z < 0.5); vA.rgb = iP.z > 2.5 && aV.y > 4.5 ? vec3(0.30, 0.03, 0.52) : red ? vec3(0.80, 0.022, 0.018) : vec3(0.014, 0.10, 0.88); vB.rgb = red ? vec3(1.0, 0.42, 0.05) : vec3(0.45, 0.80, 1.0); }
  }`;
  const FS_MAIN = `${SPK.GLSL_NZ} in vec3 vRp, vN, vH; in vec4 vA, vB, vM, vK; out vec4 outColor;
  uniform float uFar;   // 1 for the plainest net, far away
  vec3 hues(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
  vec3 soft(vec3 l) { return l / (1.0 + 0.55 * max(l.r, max(l.g, l.b))); }   // (right beside somebody's fire they would turn white)
  /* light on something dull (skins, cloth, and everything far away): lit() of core.js without its shine, a good deal cheaper */
  vec3 dull(vec3 alb, vec3 n, float ao) { return alb * (uSunCol * max(dot(n, uSun), 0.0) + mix(uGnd, mix(uHor, uZen, 0.55), smoothstep(0.0, 1.0, n.y * 0.5 + 0.5)) * ao + soft(lampLight(vRp, n))); }
  void main() {
    vec3 V = normalize(-vRp), N = normalize(vN), c; float s = vK.x; vec3 heat = vH;
    if (s > 2.5 && s < 3.5) {                                               // the skins of the wings: dark along the bones, bright in between, and the sun shines through them
      bool under = dot(N, V) < 0.0; if (under) N = -N; float u = vM.x, d = min(u, 1.0 - u) * vM.y, rim = vM.z, mid = 1.0 - vM.w, w = fwidth(d), mot = nzF(vec2(u * vM.y, rim) * 1.7 + vA.a * 9.0), bone = (1.0 - smoothstep(0.035, 0.095 + w, d)) * clamp(0.13 / (w + 0.04), 0.22, 1.0);
      float lum = smoothstep(-0.10, 0.75, mid) * (0.58 + 0.90 * mot); vec3 alb = mix(vA.rgb, vB.rgb, clamp(lum, 0.0, 1.0)); alb = mix(alb, vA.rgb * 0.75, 0.75 * rim * rim); if (vK.w > 0.0 && vK.y > 3.5 && vK.y < 4.5) { vec3 h = hues(u * 0.4 + mot * 0.6 - uTime * 0.7); alb = mix(alb, h * h * 0.8, vK.w); } vec3 thin = alb; alb *= 1.0 - 0.72 * bone; c = dull(alb, N, 0.95); float thru = max(dot(-N, uSun), 0.0), fwd = pow(max(dot(-V, uSun), 0.0), 5.0); vec3 glass = thin * (0.45 + 0.55 * thin / (max(max(thin.r, thin.g), thin.b) + 0.001)); c += glass * uSunCol * (thru * 1.25 + fwd * 0.45) * (1.0 - 0.85 * bone) * mix(0.45, 1.0, smoothstep(0.0, 0.35, mid)) + glass * (uHor * 0.26 + uZen * 0.12); c += (thin * 0.8 + 0.02) * heat;
      if (vK.y > 0.5 && vK.y < 1.5 && under) { vec2 g = vec2(u * vM.y, rim * 3.0 + vA.a) * 4.0, i = floor(g); float h = hash21(i + 3.0); c += vec3(0.75, 0.82, 1.0) * step(0.72, h) * smoothstep(0.16, 0.04, length(fract(g) - 0.5)) * (1.0 - smoothstep(0.1, 0.5, fwidth(g.x))) * 0.8; }   // (a NightWing carries stars under its wings)
    } else if (s > 3.5) {                                                   // the scarf
      if (dot(N, V) < 0.0) N = -N; float e = s > 4.5 ? 0.0 : smoothstep(0.62, 0.74, abs(vM.y)); vec3 alb = mix(vA.rgb, vB.rgb, e * 0.75); c = dull(alb, N, 1.0) + alb * (uSunCol * 0.10 * max(dot(-V, uSun), 0.0) + 0.10 + uHor * 0.25) + alb * heat * 0.5;
    } else if (s > 1.5) { c = mix(vB.rgb, vA.rgb, 0.7) * (0.55 + uSunCol.g * 0.25); c = mix(c, vec3(0.004), smoothstep(0.34, 0.16, abs(vM.x))); }   // an eye
    else {
      float m = nzV(vec2(vM.y * 52.0, vM.x * 9.0)), k = s > 0.5 ? 0.0 : smoothstep(0.35, 0.85, m); vec3 alb = mix(vA.rgb, vB.rgb, k * 0.75) * (0.88 + 0.24 * m); if (s < 0.5) alb *= 0.70 + 0.62 * nzV(vec2(vM.y * 190.0, vM.x * 34.0 + vM.y * 40.0)); if (dot(N, V) < -0.2) N = -N; if (vK.w > 0.0 && vK.y > 3.5 && vK.y < 4.5 && s < 0.5) { vec3 h = hues(vM.y * 2.2 + m * 0.3 - uTime * 0.7); alb = mix(alb, h * h * 0.8, vK.w); }
      if (uFar > 0.5) c = dull(alb, N, vA.a); else { vec3 q = lampLight(vRp, N); c = lit(alb, N, V, vRp, 0.48, 0.045, vA.a, 1.0) - alb * (q - soft(q)); } c += alb * alb / max(max(alb.r, alb.g), max(alb.b, 0.01)) * 0.16 * vA.a * uHor; float e = 1.0 - max(dot(N, V), 0.0); c += alb * uSunCol * (0.10 * e * e) + alb * heat * (0.35 + 0.65 * max(N.y, 0.0));
      if (vK.y > 4.5 && vK.y < 5.5 && s < 0.5) { float st = smoothstep(0.05, 0.02, abs(vM.x - 0.44)) * smoothstep(0.25, 0.45, fract(vM.y * 24.0)) * smoothstep(0.16, 0.03, vM.z); c += vec3(0.05, 0.75, 0.62) * st * (0.5 + 4.0 * vK.w); }   // (a SeaWing's stripes shine)
    }
    outColor = vec4(finish(air(c, vRp)), 1.0);
  }`;

  /* fire (and frost, and water): every burst is one call's worth of soft balls that leave the mouth one after the other, a few sparks that fall from its end like fireworks, and a halo.
     aQ: corner, which one, sort (0 ball, 1 spark, 2 halo, 3 a lantern). bA: the mouth now, how long ago it began. bB: how the mouth moves, how long the breath lasts. bC: which way, kind (0 fire, 1 frost, 2 water). bD: chance number, size, strength, how many balls. bE: how the mouth's way bends. bF: where the sparks begin */
  const BALLS = 16, SPARKS = 13;
  const VF = `
  layout(location=0) in vec4 aQ; layout(location=1) in vec4 bA; layout(location=2) in vec4 bB; layout(location=3) in vec4 bC; layout(location=4) in vec4 bD; layout(location=5) in vec4 bE; layout(location=6) in vec4 bF; uniform vec3 uRt, uUp; out vec2 vQ; out vec4 vP, vO, vH;
  float h1(float x) { return fract(sin(x * 12.9898 + 4.1) * 43758.5453); }
  vec3 film(vec3 c) { c *= uExpo; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  void main() {
    float s = aQ.w, k = aQ.z, sd = bD.x * 91.0 + k * 3.7, h = h1(sd), g = h1(sd + 1.3), T = bB.w, size = bD.y, u = 0.0, R = 0.0, al = bD.z, t = bA.w; vec3 c = bA.xyz, j = vec3(h1(sd + 2.0), h1(sd + 3.0), h1(sd + 4.0)) - 0.5; vec2 e = vec2(1.0, 0.0), q = aQ.xy; float lg = 1.0; vP = vec4(s, 0.0, bC.w, 0.0); vO = vec4(0.0);
    if (s < 0.5) {
      float te = T * (k + 0.55 * h) / ${BALLS}.0, age = t - te, life = 0.70 + 0.34 * g; if (age <= 0.0 || age >= life || k >= bD.w) al = 0.0; u = clamp(age / life, 0.0, 1.0); float go = 14.0 * size * (1.0 - exp(-2.4 * u)) * 1.1;
      c += -bB.xyz * age * 0.62 + bE.xyz * (0.31 * age * age) + bC.xyz * go + j * (0.24 * go) + vec3(0.0, 1.8 * u * u * size, 0.0); R = size * (0.40 + 2.5 * u * (0.75 + 0.5 * g)); vec2 w = vec2(dot(bC.xyz, uRt), dot(bC.xyz, uUp)); float l = length(w); if (l > 0.01) e = w / l; lg = 1.0 + 2.4 * l * (1.0 - u) * (1.0 - u); al *= min(1.0, (1.0 - u) * 5.0); vO = vec4(h * 16.0, g * 16.0, 1.0, 0.0);
    } else if (s < 1.5) {
      float te = T * (0.25 + 0.75 * h), age = t - te, life = 1.0 + 0.85 * g; if (age <= 0.0 || age >= life) al = 0.0; u = clamp(age / life, 0.0, 1.0); vec3 d = normalize(j + 0.001); c = bF.xyz + bC.xyz * ((9.0 + 7.0 * g) * size) + d * (7.0 * size * (1.0 - exp(-1.6 * age))) + vec3(0.0, 1.5 * age - 2.6 * age * age, 0.0); R = max(0.19 * size, length(c) * 0.0027) * (1.0 - 0.5 * u); al *= (1.0 - u) * (0.55 + 0.45 * sin(age * 31.0 + h * 50.0));
    } else if (s < 2.5) { float on = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(T, T + 0.45, t)); al *= on * bE.w; if (on <= 0.0) al = 0.0; c += bC.xyz * (5.5 * size); R = 8.0 * size; }
    else { al = bA.w; R = max(bB.w, length(c) * 0.0045); vO = vec4(bB.xyz, 0.0); }
    float d = length(c); vec2 r = e * q.x * lg + vec2(-e.y, e.x) * q.y; vec3 p = c + (uRt * r.x + uUp * r.y) * R; gl_Position = uVP * vec4(p, 1.0); if (al <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); al *= smoothstep(1.5, 7.0, d); vQ = q; vP.y = u; vP.w = al;
    float f = min(1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x), uAir.w); vH = vec4(film(uHor), f * 0.5);
  }`;
  const FF = `${SPK.GLSL_NZ} in vec2 vQ; in vec4 vP, vO, vH; out vec4 outColor;
  vec3 hot(float h) { return vec3(smoothstep(-0.28, 0.40, h), smoothstep(0.10, 1.02, h) * 0.97, smoothstep(0.58, 1.38, h) * 0.90); }
  vec3 cold(float h) { return mix(mix(vec3(0.16, 0.42, 0.86), vec3(0.52, 0.80, 1.0), smoothstep(-0.3, 0.35, h)), vec3(0.97, 1.0, 1.0), smoothstep(0.25, 1.05, h)); }
  vec3 wet(float h) { return mix(vec3(0.02, 0.34, 0.46), vec3(0.55, 1.0, 0.92), smoothstep(-0.1, 0.95, h)); }
  void main() {
    float r2 = dot(vQ, vQ), s = vP.x, u = vP.y; if (r2 >= 1.0) { outColor = vec4(0.0); return; } float b = 1.0 - r2, a; vec3 c;
    if (s < 0.5) { float n = nzF(vQ * 0.95 + vO.xy - vec2(0.0, u * 1.4)) - 0.485, m = nzF(vQ * 2.2 + vO.yx + n * 1.6) - 0.485, h = 1.22 - 1.25 * u - r2 * 0.34 + n * 1.5 + m * 0.9; a = smoothstep(0.0, 0.7, b * 1.25 + n * 2.6 + m * 1.3 - 1.9 * u * u + 0.08) * smoothstep(0.0, 0.45, b); c = vP.z < 0.5 ? hot(h) : vP.z < 1.5 ? cold(h) : wet(h); c *= vP.z < 0.5 ? vec3(1.0) : vP.z < 1.5 ? vec3(0.62, 0.86, 1.0) : vec3(0.35, 0.88, 0.92); c = mix(c, vH.rgb, vH.a); a *= vP.w; outColor = vec4(c * a, a * (vP.z < 0.5 ? 0.72 : 0.8)); }
    else if (s < 1.5) { a = b * b * vP.w; c = vP.z < 0.5 ? mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.34, 0.06), u) : vP.z < 1.5 ? vec3(0.78, 0.92, 1.0) : vec3(0.45, 1.0, 0.88); outColor = vec4(c * a, a * 0.3); }
    else if (s < 2.5) { a = b * b * b * vP.w * 0.34; c = vP.z < 0.5 ? vec3(1.0, 0.40, 0.09) : vP.z < 1.5 ? vec3(0.32, 0.60, 1.0) : vec3(0.08, 0.80, 0.66); outColor = vec4(c * a, 0.0); }
    else { float e = exp(-r2 * 26.0); a = (b * b * b * 0.55 + e) * vP.w; c = mix(vO.rgb, vec3(1.0, 0.97, 0.86), min(e, 1.0) * 0.8); outColor = vec4(c * a, e * 0.4 * vP.w); }
  }`;


  /* ================================================= how they fly =================================================
     Every dragon steers for itself: its army's mood gives it a place to be and a way to go, the others near it, the ground, the towers, you and the camera push it aside, and what it may do in a moment is limited, as for
     a heavy animal. How it lies in the air follows from that: it banks into its turns, beats its wings where it climbs or hurries, and glides where it sinks. Plain lists of numbers, made once */
  const arr = () => new Float32Array(MOST), X = arr(), Y = arr(), Z = arr(), VX = arr(), VY = arr(), VZ = arr(), AX = arr(), AY = arr(), AZ = arr(), FX = arr(), FY = arr(), FZ = arr(), UX = arr(), UY = arr(), UZ = arr(), SX = arr(), SY = arr(), SZ = arr(),
    BEATS = arr(), REST_ = arr(), POSE = arr(), LY = arr(), LP = arr(), BEND = arr(), WARM = arr(), GROUND = arr(), CLOCK = arr(), SIZE = arr(), SHOW = arr(), HX = arr(), HY = arr(), HZ = arr(), HA = arr(), HOLD = arr(), FLUT = arr(), GLOW = arr();
  const STATE = new Uint8Array(MOST), KIND = new Uint8Array(MOST), OWN = new Float32Array(MOST * 8), LEAD = new Int16Array(MOST), RANK = new Int16Array(MOST), PLACE = new Int16Array(MOST), OF = new Array(MOST).fill(null), used = new Int16Array(MOST), SEEN = new Uint8Array(MOST), SCARF = new Uint8Array(MOST); let count = 0, tickNo = 0;
  /* what the mood wants of one dragon. 0-2 the place, 3-5 the way to go there, 6 how strongly it is drawn to the place, 7 how fast at most, 8 how hard it may turn, 9 hovering, 10-12 where it looks then, 13 the resting pose (-1: as it flies), 14 may it be pushed aside */
  const W = new Float64Array(16);
  const reset = () => { W[6] = 0.6; W[7] = 8; W[8] = 13; W[9] = 0; W[13] = -1; W[14] = 1; };

  /* two huge wheels: broad, in layers, a little tilted, so that they climb on one side (beating) and sink on the other (gliding). Everyone has a middle of its own, near the real one, and that wanders: so the ways cross and weave like those of real birds, and it is no merry-go-round. Most fly in small families, one leading, the others in a wedge behind it */
  const ring_ = u => (u < 0.12 ? 0.34 + 2.2 * u : u > 0.88 ? 1.18 + 3.5 * (u - 0.88) : 0.74 + 0.36 * Math.sqrt((u - 0.12) / 0.76));   // (how far out: most on the rim, a few inside, a few outriders on a wider and lower lane, who pass near whoever flies below)
  function circle(i, a) {
    const h = i * 8, l = LEAD[i], w = a.dir || (a.side === 1 ? -1 : 1), r = a.r; if (l !== i) { follow(i, l); return; }
    const p = OWN[h + 3] * TAU, q = OWN[h + 6] * TAU + a.t * 0.06, mx = a.at[0] + Math.sin(q) * r * 0.15, mz = a.at[2] + Math.cos(q) * r * 0.15, rr = r * ring_(OWN[h]) * (1 + 0.07 * Math.sin(a.t * 0.17 + p) + 0.05 * Math.sin(a.t * 0.43 + p * 3)), dx = X[i] - mx, dz = Z[i] - mz, d = Math.sqrt(dx * dx + dz * dz) || 1, s = 11 + 4.5 * OWN[h + 2], cl = Math.cos(a.lean), sl = Math.sin(a.lean), tip = 0.29 * rr, down = OWN[h] > 0.88 ? (0.28 + 0.45 * OWN[h + 5]) * r : 0;
    W[0] = mx + dx / d * rr; W[2] = mz + dz / d * rr; W[1] = a.at[1] - down + r * 0.42 * (OWN[h + 1] - 0.5) + tip * (dx * cl + dz * sl) / d + r * (0.05 * Math.sin(a.t * 0.31 + OWN[h + 4] * TAU) + 0.03 * Math.sin(a.t * 0.67 + p)); W[3] = w * dz / d * s; W[5] = -w * dx / d * s; W[4] = w * s * 0.29 * (dz * cl - dx * sl) / d;
  }
  function follow(i, l) {
    const k = RANK[i], row = (k + 1) >> 1, h = i * 8, v = Math.sqrt(VX[l] * VX[l] + VZ[l] * VZ[l]) || 1, fx = VX[l] / v, fz = VZ[l] / v, side = (k & 1 ? 1 : -1) * (row * 11.4 + 1.6 * Math.sin(SPK.time * 0.4 + OWN[h] * 9)), back = row * 8.4 + 3 * (OWN[h + 1] - 0.5);
    W[0] = X[l] - fz * side - fx * back; W[2] = Z[l] + fx * side - fz * back; W[1] = Y[l] + row * 0.8 + 5 * (OWN[h + 2] - 0.5); W[3] = VX[l]; W[4] = VY[l] * 0.8; W[5] = VZ[l]; W[6] = 0.75; W[7] = 7.5; W[8] = 16;
  }
  /* both armies stop in mid-air and stare: a great bent wall of dragons, row above row like the seats round a stage */
  const SEAT = new Float64Array(6);   // (a seat: its place; which way from the middle, how far, how far from the row's middle)
  function seat(a, j) {
    const n = a.who.length, cols = Math.max(3, Math.ceil(Math.sqrt(n * 2.5))), tall = Math.ceil(n / cols), row = Math.floor(j / cols), last = row === tall - 1 ? n - row * cols : cols, to = a.to || a.at, bx = a.at[0] - to[0], bz = a.at[2] - to[2], D = Math.max(Math.sqrt(bx * bx + bz * bz), 26), b = bx * bx + bz * bz < 1 ? a.yaw : Math.atan2(bx, bz), e = (j - row * cols - (last - 1) / 2 + (row & 1 ? 0.5 : 0)) * 12.4 / (D + row * 6), R = D + row * 6.5;
    SEAT[3] = b + e; SEAT[4] = R; SEAT[5] = e; SEAT[0] = to[0] + Math.sin(b + e) * R; SEAT[1] = a.at[1] + (row - (tall - 1) * 0.42) * 8.6 + e * e * 5; SEAT[2] = to[2] + Math.cos(b + e) * R;
  }
  /* everybody takes a seat not far from where it happens to be: so the wall stands in a moment */
  function sitDown(a) { const n = a.who.length; for (const i of a.who) PLACE[i] = -1; for (let j = 0; j < n; j++) { seat(a, j); let b = 1e18, k = -1; for (const i of a.who) if (PLACE[i] < 0) { const x = X[i] - SEAT[0], y = Y[i] - SEAT[1], z = Z[i] - SEAT[2], d = x * x + y * y + z * z; if (d < b) { b = d; k = i; } } if (k >= 0) PLACE[k] = j; } }
  function rows(i, a) {
    const h = i * 8, t = SPK.time + OWN[h + 2] * 9, w = 1 + 0.6 * OWN[h + 4], to = a.to || a.at; seat(a, PLACE[i]); const g = SEAT[3] + (OWN[h] - 0.5) * 5.5 / SEAT[4], R = SEAT[4] + 9 * (OWN[h + 1] - 0.5);
    W[0] = to[0] + Math.sin(g) * R; W[2] = to[2] + Math.cos(g) * R; W[1] = SEAT[1] + 5 * (OWN[h + 3] - 0.5) + 1.1 * Math.sin(t * w); W[3] = W[5] = 0; W[4] = 1.4 * Math.cos(t * w);
    W[6] = 1.0; W[7] = 21; W[8] = 26; W[9] = 1; W[10] = to[0]; W[11] = to[1]; W[12] = to[2]; if (a.since < 0.5) { W[0] = X[i]; W[1] = Y[i]; W[2] = Z[i]; W[8] = 40; }   // (first of all everybody brakes)
  }
  /* streaming at one spot from their own side; shortly before it they break like a wave, up and to the sides, and come round again */
  function charge(i, a) {
    const h = i * 8, to = a.to || a.at; let dx = to[0] + (OWN[h] - 0.5) * a.r * 0.7 - X[i], dy = to[1] + (OWN[h + 1] - 0.5) * a.r * 0.45 - Y[i], dz = to[2] + (OWN[h + 3] - 0.5) * a.r * 0.7 - Z[i], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; W[8] = 19; W[6] = 0;
    if (STATE[i] === 0) { W[3] = dx / d * 21; W[4] = dy / d * 21; W[5] = dz / d * 21; if (d < 24 + 16 * OWN[h + 4]) { STATE[i] = 1; CLOCK[i] = 0; } }
    else if (STATE[i] === 1) { const s = OWN[h + 5] < 0.5 ? 1 : -1, q = 1 / (Math.sqrt(dx * dx + dz * dz) || 1); W[3] = (dz * q * s * 0.9 - dx * q * 0.35) * 17; W[5] = (-dx * q * s * 0.9 - dz * q * 0.35) * 17; W[4] = (0.35 + 0.75 * OWN[h + 2]) * 14; W[8] = 26; if (CLOCK[i] > 2.2 + OWN[h + 6]) { STATE[i] = 2; CLOCK[i] = 0; } }
    else { dx = a.at[0] - X[i]; dy = a.at[1] + (OWN[h + 1] - 0.5) * a.r - Y[i]; dz = a.at[2] - Z[i]; d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; W[3] = dx / d * 17; W[4] = dy / d * 17; W[5] = dz / d * 17; if (d < a.r * 0.7 || CLOCK[i] > 7) { STATE[i] = 0; CLOCK[i] = 0; } }
  }
  /* wild with joy: first all of them shoot straight up into the sky together, then everybody turns loops of its own (standing ones, slanting ones, flat ones) while the whole crowd slowly goes round */
  function cheer(i, a, dt) {
    const h = i * 8, L = 6.5 + 4 * OWN[h + 5], s = 15 + 4 * OWN[h + 2]; if (a.since < 2.3) { const dx = X[i] - a.at[0], dz = Z[i] - a.at[2], d = Math.sqrt(dx * dx + dz * dz) || 1, k = sst(0, 0.7, a.since); STATE[i] = 0; W[3] = dx / d * 2.5; W[5] = dz / d * 2.5; W[4] = (12 + 7 * OWN[h + 2]) * k; W[6] = 0; W[8] = 41; return; }
    if (!STATE[i]) { STATE[i] = 1; HX[i] = X[i]; HY[i] = Y[i]; HZ[i] = Z[i]; HA[i] = Math.atan2(-VX[i], -VZ[i]); CLOCK[i] = 0; }
    HA[i] += dt * 0.16 * (OWN[h + 3] < 0.5 ? 1 : -1); { const dx = HX[i] - a.at[0], dz = HZ[i] - a.at[2], d = Math.sqrt(dx * dx + dz * dz) || 1, w = (a.side === 1 ? -1 : 1) * 3.2 * dt / d, out = d > a.r * 1.15 ? -dt * (d > a.r * 1.6 ? 11 : 5) / d : 0, up = a.at[1] + a.r * 0.65 * (OWN[h + 1] - 0.45) - HY[i]; HX[i] += dz * w + dx * out; HZ[i] += -dx * w + dz * out; HY[i] += clamp(up, -9, 4) * dt; }
    const lie = OWN[h + 4] < 0.5 ? 0.3 * OWN[h + 6] : 0.3 + 1.0 * OWN[h + 6], ph = CLOCK[i] * s / L, sp = Math.sin(ph), cp = Math.cos(ph), fx = -Math.sin(HA[i]), fz = -Math.cos(HA[i]), side = (OWN[h + 7] < 0.5 ? -1 : 1) * Math.sin(lie), up = Math.cos(lie), ex = -fz * side, ez = fx * side;   // (lie: 0 a standing loop, more: it leans over)
    W[0] = HX[i] + fx * L * sp + ex * L * (1 - cp); W[1] = HY[i] + up * L * (1 - cp); W[2] = HZ[i] + fz * L * sp + ez * L * (1 - cp); W[3] = s * (fx * cp + ex * sp); W[4] = s * up * sp; W[5] = s * (fz * cp + ez * sp); W[6] = 1.5; W[7] = 12; W[8] = 52; W[14] = 0.9;
  }
  /* one long loose stream, close together at the head and wide at the tail, winding a little like a river */
  function stream(i, a) {
    const n = a.who.length, h = i * 8, u = (PLACE[i] + 0.5) / n, t = a.t, long = a.r * 2.2 + n * 1.35, back = (u - 0.5) * long + 5 * Math.sin(t * 0.11 + OWN[h + 3] * TAU), wide = a.r * (0.10 + 0.46 * Math.sqrt(u)), wind = 0.17 * a.r * Math.sin(back * 0.036 + t * 0.10), side = (OWN[h] - 0.5) * 2 * wide + wind + 2.5 * Math.sin(t * 0.17 + OWN[h + 4] * TAU), up = (OWN[h + 1] - 0.45) * 1.05 * wide + 0.07 * a.r * Math.sin(back * 0.05 + t * 0.13 + 1) + 1.6 * Math.sin(t * 0.23 + OWN[h + 5] * TAU);
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw); W[0] = a.at[0] - fx * back - fz * side; W[1] = a.at[1] + up; W[2] = a.at[2] - fz * back + fx * side; W[3] = a.vx; W[4] = a.vy; W[5] = a.vz; W[6] = 0.6; W[7] = 9; W[8] = 13; W[9] = -1;   // (-1: however slowly it moves, it looks along the stream)
  }
  /* home, in all directions */
  function scatter(i, a) {
    const h = i * 8; if (a.since < 0.02 || !STATE[i]) { STATE[i] = 1; const dx = X[i] - a.at[0], dz = Z[i] - a.at[2]; HA[i] = Math.atan2(dx, dz) + (OWN[h] - 0.5) * 0.9; CLOCK[i] = -0.7 * OWN[h + 1]; } const s = CLOCK[i] < 0 ? 5 : 20 + 5 * OWN[h + 2]; W[3] = Math.sin(HA[i]) * s; W[5] = Math.cos(HA[i]) * s; W[4] = 6.5 + 3 * OWN[h + 3] - 0.55 * clamp(CLOCK[i], 0, 8); W[6] = 0; W[8] = 20; if (CLOCK[i] > 9) SHOW[i] = Math.max(0, SHOW[i] - W[15] * 0.35);
  }
  function beside(a, i, x, z) { let b = 99; for (const j of a.who) if (j !== i && STATE[j]) b = Math.min(b, Math.hypot(HX[j] - x, HZ[j] - z)); return b; }
  /* down on the ground round one place: a spot is looked for on dry, open, fairly level land */
  function land(i, a) {
    const h = i * 8; if (!STATE[i]) {
      const n = a.who.length, j = PLACE[i]; let best = -1e9; for (let k = 0; k < 7; k++) { const g = (j + k * n * 0.37) * 2.39996 + k, r = Math.sqrt((j + 1.5 + k) / n) * a.r * (1 + k * 0.10), x = a.at[0] + Math.sin(g) * r, z = a.at[2] + Math.cos(g) * r, y = SPK.land.H(x, z) + 1, tops = SPK.fly.tops(x, z), slope = Math.abs(SPK.land.H(x + 2, z) - SPK.land.H(x - 2, z)) + Math.abs(SPK.land.H(x, z + 2) - SPK.land.H(x, z - 2)), near = beside(a, i, x, z), v = (y < SEA + 0.6 ? -60 : 0) - slope * 5 - (tops - y) * 1.5 - k * 2 - Math.max(0, 10 - near) * 7; if (v > best) { best = v; HX[i] = x; HZ[i] = z; HY[i] = Math.max(y, SEA); } }
      STATE[i] = 1; HA[i] = Math.atan2(HX[i] - a.at[0], HZ[i] - a.at[2]) + (OWN[h] - 0.5) * 0.8; CLOCK[i] = -2.5 * OWN[h + 1];
    }
    const dx = HX[i] - X[i], dz = HZ[i] - Z[i], d = Math.sqrt(dx * dx + dz * dz), foot = HY[i] + MID_Y * SIZE[i]; W[0] = HX[i]; W[2] = HZ[i]; W[1] = foot + (STATE[i] > 1 ? 0 : clamp(d * 0.5, 0, 14) + 1.2 * sst(0.5, 4, d)); W[3] = W[4] = W[5] = 0; W[6] = STATE[i] > 1 ? 3 : 0.9; W[7] = 15; W[8] = 22; W[9] = 1; W[10] = X[i] - Math.sin(HA[i]) * 9; W[11] = Y[i]; W[12] = Z[i] - Math.cos(HA[i]) * 9;
    if (STATE[i] === 1 && d < 0.9 && Y[i] < foot + 1.4) { STATE[i] = 2; CLOCK[i] = 0; } if (STATE[i] > 1) { W[13] = 2 + sst(0.86, 0.95, Math.sin(SPK.time * 0.5 + OWN[h + 3] * 40)); W[14] = 0; }
  }
  /* a guest: now and then one of them comes over, flies beside you for a while, looks at you, salutes, and peels off again. a.visit 0..1: how often (while they cheer or fly along it happens by itself) */
  const GUEST = arr(), BESIDE = arr();
  function invite(a, dt) {
    const S = SPK.fly.s, often = a.visit === undefined ? (a.mood === 'cheer' || a.mood === 'fly' ? 0.6 : 0) : +a.visit || 0; if (!(often > 0) || S.mode !== 'fly' || SPK.scene && SPK.scene.on || (a.next -= dt * often) > 0) return; a.next = 3 + 2.5 * rnd(); const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); let best = 95, k = -1, side = 1;
    for (const i of a.who) { const dx = X[i] - S.x, dy = Y[i] - S.y, dz = Z[i] - S.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ahead = dx * fx + dz * fz; if (GUEST[i] > 0) return; if (d < 22 || ahead < -15 || SHOW[i] < 1) continue; if (d < best) { best = d; k = i; side = -dx * fz + dz * fx > 0 ? 1 : -1; } } if (k >= 0) { GUEST[k] = 6.5 + 2 * rnd(); BESIDE[k] = side; }
  }
  function visiting(i, a, dt) {
    const S = SPK.fly.s; if (S.mode !== 'fly') { GUEST[i] = 0; return; } const was = GUEST[i]; GUEST[i] -= dt; const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), q = BESIDE[i] * 13.5; W[0] = S.x + fx * 10 - fz * q; W[1] = S.y + 4.5 + Math.sin(SPK.time * 1.1); W[2] = S.z + fz * 10 + fx * q; W[3] = KEEP[10]; W[4] = KEEP[11]; W[5] = KEEP[12]; W[6] = 1.0; W[7] = 15; W[8] = 24; W[9] = 0; W[13] = -1; W[14] = 1; if (was > 1.7 && GUEST[i] <= 1.7) NEXT[i] = -9;   // (-9: a salute, whatever the others do)
  }
  /* a chase right through the middle of them. a.road: at(s, out) gives the place s blocks along a way through the air; .s where on it you are, .v how fast you go. This army flies along it (a.way 1: like you, but slower, so that you shoot past them)
     or towards you (-1), to the left, to the right and above, and always near you: whoever has been left behind is taken to the front again, far away, where nobody sees it come */
  const ROAD = [0, 0, 0], ROAD2 = [0, 0, 0];
  function rush(i, a, dt) {
    const h = i * 8, l = LEAD[i], R = a.road, way = a.way < 0 ? -1 : 1; if (!R) { circle(i, a); return; } if (l !== i) { follow(i, l); W[7] = 11; W[8] = 18; return; }
    const v = way > 0 ? Math.max(8, R.v * (0.50 + 0.22 * OWN[h + 2])) : 11 + 5 * OWN[h + 2]; let fresh = false; if (!STATE[i]) { STATE[i] = 1; HX[i] = -20 + 175 * OWN[h + 5]; } HX[i] += (way * v - R.v) * dt;
    if (HX[i] < -34 && way * v < R.v + 0.5 || HX[i] > 200) { fresh = true; HX[i] = HX[i] > 200 ? -32 : any(118, 175); OWN[h] = rnd(); OWN[h + 1] = rnd(); OWN[h + 3] = rnd(); }
    R.at(R.s + HX[i], ROAD); R.at(R.s + HX[i] + 3, ROAD2); const tx = ROAD2[0] - ROAD[0], ty = ROAD2[1] - ROAD[1], tz = ROAD2[2] - ROAD[2], q = Math.sqrt(tx * tx + tz * tz) || 1, m = Math.sqrt(q * q + ty * ty), sd = (OWN[h + 3] < 0.5 ? -1 : 1) * (12 + 40 * OWN[h] * Math.sqrt(OWN[h])) * (a.wide || 1), up = -7 + 40 * OWN[h + 1] + 2 * Math.sin(a.t * 0.6 + OWN[h + 4] * TAU);
    W[0] = ROAD[0] - tz / q * sd; W[1] = ROAD[1] + up; W[2] = ROAD[2] + tx / q * sd; W[3] = tx / m * way * v; W[4] = ty / m * way * v; W[5] = tz / m * way * v; W[6] = 0.9; W[7] = 15; W[8] = 19;
    const dx = X[i] - W[0], dz = Z[i] - W[2], off = dx * dx + dz * dz; if (fresh || (off > 3600 && !SEEN[i])) { jump(i, true); for (const k of a.who) if (LEAD[k] === i && k !== i) { const w0 = W[0], w1 = W[1], w2 = W[2], w3 = W[3], w4 = W[4], w5 = W[5]; reset(); follow(k, i); jump(k, true); W[0] = w0; W[1] = w1; W[2] = w2; W[3] = w3; W[4] = w4; W[5] = w5; W[6] = 0.9; W[7] = 15; W[8] = 19; } }
  }
  /* is put where it wants to be, at once; small: it grows there from nothing (so far away nobody notices) */
  function jump(i, small) { X[i] = W[0]; Z[i] = W[2]; Y[i] = Math.max(W[1], SPK.fly.tops(X[i], Z[i]) + 13); VX[i] = W[3]; VY[i] = 0; VZ[i] = W[5]; const v = Math.sqrt(W[3] * W[3] + W[5] * W[5]) || 1; FX[i] = W[3] / v; FY[i] = 0; FZ[i] = W[5] / v; UX[i] = UZ[i] = 0; UY[i] = 1; AX[i] = AY[i] = AZ[i] = SX[i] = SY[i] = SZ[i] = BEND[i] = 0; GROUND[i] = -1; GUEST[i] = 0; if (small) SHOW[i] = 0.02; }
  /* they fly with you: a wide open lane of dragons to your left and right, reaching far ahead, so that you see them in the corners of the picture (a.at, a.yaw: you; a.wide: how wide the picture is) */
  function escort(i, a) {
    const h = i * 8, j = PLACE[i], side = j & 1 ? 1 : -1, n = Math.max(1, a.who.length >> 1), u = ((j >> 1) + 0.6 * OWN[h]) / n, on = 13 + 84 * u, sd = side * (11 + 0.66 * on * (a.wide || 1) + 8 * OWN[h + 1] + 2 * Math.sin(a.t * 0.5 + OWN[h + 3] * TAU)), up = 1 + 17 * OWN[h + 2] + 0.10 * on + 1.5 * Math.sin(a.t * 0.8 + OWN[h + 4] * TAU), fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
    W[0] = a.at[0] + fx * on - fz * sd; W[1] = a.at[1] + up; W[2] = a.at[2] + fz * on + fx * sd; W[3] = a.vx; W[4] = a.vy; W[5] = a.vz; W[6] = 0.8; W[7] = 17; W[8] = 24; W[9] = -1; { const dx = X[i] - W[0], dz = Z[i] - W[2]; if (dx * dx + dz * dz > 8100 && !SEEN[i]) { W[0] -= fx * 40; W[2] -= fz * 40; jump(i, true); } }
  }
  const MOODS = { circle, rows, charge, cheer, fly: stream, scatter, land, rush, escort, dance: circle };   // (dance: as long as nobody has said how, they wheel)

  /* the crowd parts: a film (or a chase) wants a free view from one place to another. A cone, r0 wide at the eye and r1 at the place and `more` blocks behind it.
     now: whoever is in it is put beside it at once (at a cut nobody notices); otherwise they slip out of it */
  const LANE = { on: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, L: 1, r0: 0, r1: 0, more: 0, now: false };
  army.part = function (from, to, r0, r1, more, now) {
    if (!from) { LANE.on = false; return; } const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], L = Math.sqrt(x * x + y * y + z * z) || 1; LANE.on = true; LANE.x = from[0]; LANE.y = from[1]; LANE.z = from[2]; LANE.dx = x / L; LANE.dy = y / L; LANE.dz = z / L; LANE.L = L; LANE.r0 = r0; LANE.r1 = r1; LANE.more = more || 0; if (now) LANE.now = true;
    if (now) for (let p = 0; p < count; p++) if (!OF[used[p]].dancing) makeWay(used[p], 1, true);
  };
  function makeWay(i, k, now) {
    const o = LANE, rx = X[i] - o.x, ry = Y[i] - o.y, rz = Z[i] - o.z, t = rx * o.dx + ry * o.dy + rz * o.dz; if (t < -9 || t > o.L + o.more) return; const r = o.r0 + (o.r1 - o.r0) * clamp(t / o.L, 0, 1) + 4 * SIZE[i]; let px = rx - o.dx * t, py = ry - o.dy * t, pz = rz - o.dz * t, q = Math.sqrt(px * px + py * py + pz * pz); if (q >= r) return;
    if (q < 0.5) { px = -o.dz; py = 0.4; pz = o.dx; q = Math.sqrt(px * px + py * py + pz * pz) || 1; } const s = (now ? r - q + 7 * OWN[i * 8 + 1] : (r - q) * k) / q; X[i] += px * s; Y[i] += py * s; Z[i] += pz * s; if (now) GROUND[i] = -1;
  }

  /* where one is put when its army comes into the world (unless they are told to come from somewhere) */
  function settle(i, a) {
    const h = i * 8; STATE[i] = 0; CLOCK[i] = 0; HOLD[i] = 0; GUEST[i] = 0; SHOW[i] = 1; AX[i] = AY[i] = AZ[i] = SX[i] = SY[i] = SZ[i] = LY[i] = LP[i] = BEND[i] = WARM[i] = GLOW[i] = 0; REST_[i] = OWN[h + 5] < 0.5 ? 1 : 0; POSE[i] = 0; BEATS[i] = OWN[h + 6]; UX[i] = UZ[i] = 0; UY[i] = 1; GROUND[i] = -1; VX[i] = VY[i] = VZ[i] = 0; FLUT[i] = 0.8;
    if (a.from) { X[i] = a.from[0] + any(-1, 1) * a.r * 0.6; Y[i] = a.from[1] + any(-1, 1) * a.r * 0.35; Z[i] = a.from[2] + any(-1, 1) * a.r * 0.6; VX[i] = a.at[0] - a.from[0]; VZ[i] = a.at[2] - a.from[2]; }
    else if (a.mood === 'circle' || a.mood === 'cheer' || a.mood === 'charge' || a.mood === 'scatter' || a.mood === 'dance') {
      const l = LEAD[i]; if (l !== i) { X[i] = X[l]; Y[i] = Y[l]; Z[i] = Z[l]; VX[i] = VX[l]; VY[i] = VY[l]; VZ[i] = VZ[l]; reset(); follow(i, l); X[i] = W[0]; Y[i] = W[1]; Z[i] = W[2]; }
      else { const g = (PLACE[i] + 0.5 + 0.6 * (OWN[h + 7] - 0.5)) / a.who.length * TAU, r = a.r * ring_(OWN[h]); X[i] = a.at[0] + Math.sin(g) * r; Z[i] = a.at[2] + Math.cos(g) * r; Y[i] = a.at[1]; reset(); circle(i, a); X[i] = W[0]; Y[i] = W[1]; Z[i] = W[2]; VX[i] = W[3]; VY[i] = W[4]; VZ[i] = W[5]; }
    } else { X[i] = a.at[0]; Y[i] = a.at[1]; Z[i] = a.at[2]; const s = a.since; a.since = 9; reset(); MOODS[a.mood](i, a, 0); a.since = s; X[i] = W[0]; Y[i] = a.mood === 'land' ? HY[i] + MID_Y * SIZE[i] : W[1]; Z[i] = W[2]; VX[i] = W[3]; VY[i] = W[4]; VZ[i] = W[5]; }
    const v = Math.sqrt(VX[i] * VX[i] + VY[i] * VY[i] + VZ[i] * VZ[i]); if (v > 1) { const q = Math.min(1, 13 / v); VX[i] *= q; VY[i] *= q; VZ[i] *= q; FX[i] = VX[i] / (v * q); FY[i] = VY[i] / (v * q); FZ[i] = VZ[i] / (v * q); } else { FX[i] = -Math.sin(a.yaw); FY[i] = 0; FZ[i] = -Math.cos(a.yaw); if (W[9] > 0) { const dx = W[10] - X[i], dz = W[12] - Z[i], d = Math.sqrt(dx * dx + dz * dz) || 1; FX[i] = dx / d; FZ[i] = dz / d; } }
  }

  /* what everybody keeps clear of: you, the camera, and every other finished dragon in the picture. Eight numbers each: place, speed, how far */
  const KEEP = new Float32Array(10 * 7), was = new Float64Array(10 * 3); let keeps = 0, camAt = [0, 0, 0], camV = [0, 0, 0], fresh = true;
  function shy(k, x, y, z, r, dt) { const o = k * 7, p = k * 3, q = dt > 0 && !fresh ? 1 / dt : 0; let vx = (x - was[p]) * q, vy = (y - was[p + 1]) * q, vz = (z - was[p + 2]) * q; if (vx * vx + vy * vy + vz * vz > 3600) vx = vy = vz = 0; was[p] = x; was[p + 1] = y; was[p + 2] = z; KEEP[o] = x; KEEP[o + 1] = y; KEEP[o + 2] = z; KEEP[o + 3] += (vx - KEEP[o + 3]) * 0.3; KEEP[o + 4] += (vy - KEEP[o + 4]) * 0.3; KEEP[o + 5] += (vz - KEEP[o + 5]) * 0.3; KEEP[o + 6] = r; }
  function clearings(dt) { const c = SPK.cam, S = SPK.fly.s; shy(0, c[0], c[1], c[2], 11, dt); shy(1, S.x, S.y + 1.9, S.z, 11.5, dt); keeps = 2; for (let i = 1; i < SPK.herd.length && keeps < 10; i++) { const d = SPK.herd[i]; if (d.shown && d.pose.scale !== 0) shy(keeps++, d.pose.x, d.pose.y + 1.9, d.pose.z, 10, dt); } fresh = false; }

  function crowd(turn) {   // keeping apart: a third of them look round in each picture, at where the others are and at where they will be in half a second
    for (let p = turn; p < count; p += 3) {
      const i = used[p]; if (OF[i].dancing) continue; const x = X[i], y = Y[i], z = Z[i], vx = VX[i], vy = VY[i], vz = VZ[i]; let sx = 0, sy = 0, sz = 0; for (let q = 0; q < count; q++) {
        const j = used[q]; if (j === i) continue; const dx = x - X[j], dz = z - Z[j], dy = (y - Y[j]) * 1.7; if (dx > 32 || dx < -32 || dz > 32 || dz < -32) continue; const d2 = dx * dx + dy * dy + dz * dz, ex = dx + (vx - VX[j]) * 0.55, ey = dy + (vy - VY[j]) * 0.93, ez = dz + (vz - VZ[j]) * 0.55, e2 = ex * ex + ey * ey + ez * ez;
        if (d2 < 240) { const d = Math.sqrt(d2) + 0.01, k = 1 - d / 15.5, f = k * k * 36 / d; sx += dx * f; sy += dy * f * 0.8; sz += dz * f; } if (e2 < 150 && e2 < d2) { const d = Math.sqrt(e2) + 0.3, k = 1 - d / 12.6, f = k > 0 ? k * 24 / d : 0; sx += ex * f; sy += (ey + (i > j ? 1.5 : -1.5)) * f; sz += ez * f; }   // (head on, one slips over and the other under)
      }
      SX[i] = sx; SY[i] = sy; SZ[i] = sz;
      if (OF[i].mood === 'cheer' && STATE[i]) { const hx = HX[i], hy = HY[i], hz = HZ[i]; let mx = 0, my = 0, mz = 0; for (let q = 0; q < count; q++) { const j = used[q]; if (j === i || OF[j].mood !== 'cheer') continue; const dx = hx - HX[j], dy = hy - HY[j], dz = hz - HZ[j], d2 = dx * dx + dy * dy + dz * dz; if (d2 > 441) continue; const d = Math.sqrt(d2) + 0.1, f = (1 - d / 21) / d; mx += dx * f; my += dy * f; mz += dz * f; } HX[i] += mx * 0.35; HY[i] += my * 0.30; HZ[i] += mz * 0.35; }   // (and the middles of the loops move apart as well)
    }
  }
  /* the dance: no steering here. Where everybody is and how it lies in the air is worked out afresh for every picture from a.dance (see army.dance below), so it is right to the very beat. Everything is reckoned in the
     frame of the dance: r to the right, u up, f forwards from the middle. ST: a seat: its place, which way one looks there, which way the back is, how much that look counts, 1: it stands still in the world.
     DA, for each dragon: 0-2 where it was when the mood began (world), 3-5 how it flew then, 6-8 the seat it leaves, 9-11 how fast it was there, 12-14 where it is now (without moves), 15-17 how fast, 18-20 forwards, 21-23 back, 24 how far its seat is from the middle, 25 how many are nearer (0..1), 26 since when it changes seats, 27 how long that takes, 28 what its wings were ahead, 29 its gate, 30-32 which way it makes room, 33, 34 how far round the middle it has to go, 35-37 how far it has slipped aside */
  const PD = 38, DA = new Float64Array(MOST * PD), DS = new Int16Array(MOST), FIRED = new Float64Array(MOST), ST = new Float64Array(11), ALL = new Float64Array((MOST + 1) * 3), FR = new Float64Array(9), HUDDLE = 2.399963, soft = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10)), chance = (j, k) => { const s = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  let beatWas = 0, odd = 0;
  /* the frame: to the right 0-2, up 3-5, forwards 6-8 */
  function frame(yaw, pitch) { const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch); FR[0] = cy; FR[1] = 0; FR[2] = -sy; FR[3] = sy * sp; FR[4] = cp; FR[5] = cy * sp; FR[6] = -sy * cp; FR[7] = sp; FR[8] = -cy * cp; }
  /* seat j of a wedge: 0.. alternately on the two sides; behind eight rows a second wedge begins. d.fan: 1 the arms reach back, -1 they reach ahead; d.part: so much further apart; d.ahead: how far in front of the middle its point is */
  function wedge(d, sp, j) { const l = j >> 4, k = ((j & 15) >> 1) + 1, s = ((j & 1) ? -1 : 1) * (d.side > 0 ? 1 : -1), fan = d.fan === undefined ? 1 : +d.fan; ST[0] = j < 0 ? 0 : s * (k * 11 * sp + (+d.part || 0)); ST[1] = j < 0 ? 0 : k * 0.8 + l * 5; ST[2] = (d.ahead === undefined ? (fan < 0 ? 0 : 16) : +d.ahead) - (j < 0 ? 0 : k * 8 + l * 20) * sp * fan; }
  /* seat j of n; q of m: which of the armies that share this figure */
  function place(a, d, j) {
    const n = a.who.length, sp = a.dsp, hole = a.dho, set = a.dhs, m = a.dm, q = a.dq, form = a.form; ST[3] = ST[4] = 0; ST[5] = 1; ST[6] = ST[8] = 0; ST[7] = 1; ST[9] = 14; ST[10] = 0;
    if (form === 'vee') wedge(d, sp, j);
    else if (form === 'ring') {
      const N = n * m, big = Math.max(set + 8, N * 11.4 / (TAU * 9)), R = (big + hole - set) * sp, lines = Math.max(1, Math.round(N * 11.4 / (TAU * big))), w = j % lines, c = Math.ceil((n - w) / lines), k = (j - w) / lines, arc = TAU / m, b = Math.floor(w * 3 / lines), g = Math.PI + arc * (q + (k + (w & 1 ? 0.75 : 0.25)) / c) + (+d.turn || 0);   // (up to nine circles one behind the other, in three bands)
      ST[0] = Math.sin(g) * R; ST[1] = Math.cos(g) * R; ST[2] = lines === 1 ? 24 : -10 + 9.5 * w + b * clamp((90 - 9.5 * (lines - 1)) / 2, 3, 35); ST[6] = -1.0 * Math.sin(g); ST[7] = 1.3 - 1.0 * Math.cos(g);
    } else if (form === 'helix') {
      const lay = n > 40 ? 2 : 1, l = j % lay, c = Math.ceil(n / lay), k = (j - l) / lay, big = set + 14, R = (hole + 14) * sp, g = Math.PI * 1.5 + TAU * q / m + (+d.turn || 0) + (k + 0.5 * l) * 12 / big, long = clamp(c * 12 / (TAU * big) * 36, 30, 98);   // (each army one ribbon, two dragons wide: two armies make a double screw)
      ST[0] = Math.sin(g) * R; ST[1] = Math.cos(g) * R; ST[2] = -12 + long * (k + 0.5) / c + 8.5 * l; ST[3] = 0.5 * Math.cos(g); ST[4] = -0.5 * Math.sin(g); ST[6] = -1.0 * Math.sin(g); ST[7] = 1.3 - 1.0 * Math.cos(g);
    } else if (form === 'gate' && a.dance.gates && j >> 3 < Math.min(a.dance.gates.length, 26, n >> 3)) {
      const o = a.dance.gates[j >> 3], c = +d.clock || 0, g = ((j & 7) + 0.5) * TAU / 8 + (+o.turn || 0), R = 11 * (o.open === undefined ? 1 : Math.max(0.35, o.open)), yaw = +o.yaw || 0, p = +o.pitch || 0, sy = Math.sin(yaw), cy = Math.cos(yaw), sn = Math.sin(p), cp = Math.cos(p), sg = Math.sin(g), cg = Math.cos(g);
      /* out: from the gate's middle to this one; on: round the hoop */
      const ox = cy * sg + sy * sn * cg, oy = cp * cg, oz = -sy * sg + cy * sn * cg, tx = cy * cg - sy * sn * sg, ty = -cp * sg, tz = -sy * cg - cy * sn * sg, bx = sy * cp, by = -sn, bz = cy * cp, z = 0.5 * Math.sin(c * 1.3 + j), wx = o.at[0] + ox * R + bx * z - d.at[0], wy = o.at[1] + oy * R + by * z - d.at[1], wz = o.at[2] + oz * R + bz * z - d.at[2], hx = tx * 0.97 + bx * 0.24, hy = ty * 0.97 + by * 0.24, hz = tz * 0.97 + bz * 0.24, qx = ox * 0.84 + bx * 0.54, qy = oy * 0.84 + by * 0.54, qz = oz * 0.84 + bz * 0.54;   // (they lean a little towards whoever comes, or one would see their wings only edge on)
      ST[0] = wx * FR[0] + wy * FR[1] + wz * FR[2]; ST[1] = wx * FR[3] + wy * FR[4] + wz * FR[5]; ST[2] = wx * FR[6] + wy * FR[7] + wz * FR[8]; ST[3] = hx * FR[0] + hy * FR[1] + hz * FR[2]; ST[4] = hx * FR[3] + hy * FR[4] + hz * FR[5]; ST[5] = hx * FR[6] + hy * FR[7] + hz * FR[8]; ST[6] = qx * FR[0] + qy * FR[1] + qz * FR[2]; ST[7] = qx * FR[3] + qy * FR[4] + qz * FR[5]; ST[8] = qx * FR[6] + qy * FR[7] + qz * FR[8]; ST[9] = 30; ST[10] = 1;
    } else if (form === 'gate') { const s = j & 1 ? -1 : 1, k = j >> 1; ST[0] = s * (26 + 9 * (k % 3) + 5 * chance(j, 1)) * sp; ST[1] = -7 + 26 * chance(j, 2); ST[2] = -8 + 13 * Math.floor(k / 3) % 130 + 5 * chance(j, 3); }
    else if (form === 'huddle') {   // (points spread evenly over balls one round the other, which tumble)
      let k = j * m + q, N = n * m, R = 0, c = 0; for (let l = 0; l < 6; l++) { R = hole + 7 + 13 * l; c = Math.round(12.6 * (R + set - hole) * (R + set - hole) / 210); if (k < c || N <= c) break; k -= c; N -= c; } c = Math.min(c, N); const y = 1 - 2 * (k + 0.5) / c, h = Math.sqrt(Math.max(0, 1 - y * y)), t = +d.clock || 0, g = k * HUDDLE + t * 5 / R, e = 0.5 * Math.sin(t * 0.23), x = Math.sin(g) * h, z = Math.cos(g) * h; R *= sp;
      ST[0] = (x * Math.cos(e) - y * Math.sin(e)) * R; ST[1] = (x * Math.sin(e) + y * Math.cos(e)) * R * 0.8; ST[2] = z * R; ST[9] = 5;
    } else {   // the wall: like the seats round a stage, higher rows further out; the far end bends in a little, so that it closes the street
      const rows_ = clamp(Math.round(Math.sqrt(n * 0.72)), 2, 8), cols = Math.ceil(n / rows_), w = j % rows_, c = (j - w) / rows_, s = d.side < 0 ? -1 : 1, step_ = clamp(110 / cols, 10.4, 13), f = -14 + step_ * (c + (w & 1 ? 0.5 : 0)), e = Math.max(0, f - 40);
      ST[0] = s * (hole + (1.6 * w + 0.5 * w * w - e * e * 0.0025) * sp); ST[1] = (-9 + 6.9 * w) * sp; ST[2] = f * sp; ST[6] = -s * 0.10 * (1 + w * 0.3);
    }
  }
  /* which seats are taken, each by somebody near it: first one after the other, then whoever gains by it changes places. Then who is near the middle */
  function seats(a, d) {
    const who = a.who, n = who.length, gap = a.form === 'vee' && d.gap >= 0 ? d.gap : -1; for (let k = 0; k < n; k++) DS[who[k]] = -1; for (let j = 0; j < n; j++) { place(a, d, gap >= 0 && j >= gap ? j + 1 : j); ALL[j * 3] = ST[0]; ALL[j * 3 + 1] = ST[1]; ALL[j * 3 + 2] = ST[2]; }
    const far = (i, j) => { const o = i * PD + 12, x = DA[o] - ALL[j * 3], y = DA[o + 1] - ALL[j * 3 + 1], z = DA[o + 2] - ALL[j * 3 + 2]; return x * x + y * y + z * z; };
    for (let j = 0; j < n; j++) { let b = Infinity, w = -1; for (let k = 0; k < n; k++) if (DS[who[k]] < 0) { const v = far(who[k], j); if (v < b) { b = v; w = who[k]; } } if (w >= 0) DS[w] = j; }
    for (let t = 0, more = true; t < 3 && more; t++) { more = false; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const i = who[p], k = who[q], x = DS[i], y = DS[k]; if (far(i, y) + far(k, x) < far(i, x) + far(k, y) - 0.01) { DS[i] = y; DS[k] = x; more = true; } } }
    if (gap >= 0) for (let k = 0; k < n; k++) if (DS[who[k]] >= gap) DS[who[k]]++; a.gapWas = gap;
  }
  /* from one place to another round the middle: distance and angle change evenly. DA[k] remembers which way round, so that nobody changes its mind on the way */
  const AB = new Float64Array(2); function round(x, y, r, u, w, k) { const l = lerp(Math.sqrt(x * x + y * y), Math.sqrt(r * r + u * u), w), g = Math.atan2(x, y); let b = Math.atan2(r, u) - g; b -= Math.round((b - DA[k]) / TAU) * TAU; DA[k] = b; AB[0] = Math.sin(g + b * w) * l; AB[1] = Math.cos(g + b * w) * l; }
  const leave = (i, t) => { const e = i * PD; for (let k = 0; k < 3; k++) { DA[e + 6 + k] = DA[e + 12 + k]; DA[e + 9 + k] = clamp(DA[e + 15 + k], -25, 25); } DA[e + 26] = DA[e + 33] = 0; DA[e + 27] = t; };
  const ORD = new Float64Array(MOST);
  function nearness(a, d) { const who = a.who, n = who.length; for (let k = 0; k < n; k++) { place(a, d, DS[who[k]]); ORD[k] = Math.sqrt(ST[0] * ST[0] + ST[1] * ST[1] + ST[2] * ST[2]); } for (let k = 0; k < n; k++) { let c = 0; for (let q = 0; q < n; q++) if (ORD[q] < ORD[k] || (ORD[q] === ORD[k] && q < k)) c++; const e = who[k] * PD; DA[e + 24] = ORD[k]; DA[e + 25] = c / n; } }
  /* the crowd parts here too, but as part of the figure: nobody is pushed twice, everybody comes back by itself, and each remembers to which side it slipped (30-32), or whoever is just in the middle would jump to and fro */
  function aside(i, dt) {
    const o = LANE, e = i * PD + 30, rx = X[i] - o.x, ry = Y[i] - o.y, rz = Z[i] - o.z, t = rx * o.dx + ry * o.dy + rz * o.dz, r = o.r0 + (o.r1 - o.r0) * clamp(t / o.L, 0, 1) + 4 * SIZE[i], px = rx - o.dx * t, py = ry - o.dy * t, pz = rz - o.dz * t, q = Math.sqrt(px * px + py * py + pz * pz), on = sst(-14, -6, t) * sst(o.L + o.more + 8, o.L + o.more, t);
    if (q > 0.5) { const k = q >= r || on <= 0 || (!DA[e] && !DA[e + 1] && !DA[e + 2]) ? 1 : px * DA[e] + py * DA[e + 1] + pz * DA[e + 2] <= 0 ? 0 : Math.min(1, dt * 3), x = DA[e] + (px / q - DA[e]) * k, y = DA[e + 1] + (py / q - DA[e + 1]) * k, z = DA[e + 2] + (pz / q - DA[e + 2]) * k, l = Math.sqrt(x * x + y * y + z * z); if (l > 0.1) { DA[e] = x / l; DA[e + 1] = y / l; DA[e + 2] = z / l; } } else if (!DA[e] && !DA[e + 2]) { const l = Math.sqrt(o.dx * o.dx + o.dz * o.dz) || 1; DA[e] = -o.dz / l; DA[e + 2] = o.dx / l; }
    let s = 0; if (o.on && q < r && on > 0) { const b = px * DA[e] + py * DA[e + 1] + pz * DA[e + 2]; s = (Math.sqrt(b * b + r * r - q * q) - b) * on; } const k = o.now ? 1 : 1 - Math.exp(-5 * dt); for (let c = 0; c < 3; c++) DA[e + 5 + c] += (DA[e + c] * s - DA[e + 5 + c]) * k; X[i] += DA[e + 5]; Y[i] += DA[e + 6]; Z[i] += DA[e + 7];
  }
  function dance(a, dt) {
    const d = a.dance, who = a.who, n = who.length, sp = clamp(d.spread === undefined ? 1 : +d.spread, 0.3, 3), hole = d.hole === undefined ? 18 : +d.hole || 0, form = d.form || 'walls'; if (!n) return; frame(+d.yaw || 0, +d.pitch || 0); const begins = !a.dancing;
    let m = 1, q = 0; if (form === 'ring' || form === 'helix' || form === 'huddle') for (let k = 0, mine = list.indexOf(a); k < list.length; k++) { const b = list[k]; if (b === a || b.mood !== 'dance' || !b.dance || b.dance.form !== form || !b.who.length) continue; m++; if ((+b.dance.side || 0) < (+d.side || 0) || ((+b.dance.side || 0) === (+d.side || 0) && k < mine)) q++; }
    if (begins) {   // (where everybody is, seen from the middle; which way it looks)
      a.dancing = true; a.dsp = sp; a.dho = hole; a.form = ''; a.turnV = 0; a.yawWas = +d.yaw || 0; if (!a.gx) a.gx = new Float64Array(78); for (let k = 0; k < n; k++) { const i = who[k], e = i * PD, x = X[i] - d.at[0], y = Y[i] - d.at[1], z = Z[i] - d.at[2]; DA[e] = X[i]; DA[e + 1] = Y[i]; DA[e + 2] = Z[i]; DA[e + 3] = VX[i]; DA[e + 4] = VY[i]; DA[e + 5] = VZ[i]; for (let r = 0; r < 3; r++) { const o = r * 3; DA[e + 12 + r] = x * FR[o] + y * FR[o + 1] + z * FR[o + 2]; DA[e + 15 + r] = 0; DA[e + 18 + r] = FX[i] * FR[o] + FY[i] * FR[o + 1] + FZ[i] * FR[o + 2]; DA[e + 21 + r] = UX[i] * FR[o] + UY[i] * FR[o + 1] + UZ[i] * FR[o + 2]; } DA[e + 26] = 99; DA[e + 27] = 1; for (let r = 30; r < PD; r++) DA[e + r] = 0; DA[e + 28] = BEATS[i]; DA[e + 29] = 0; FIRED[i] = -1e9; SX[i] = SY[i] = SZ[i] = AX[i] = AY[i] = AZ[i] = 0; GUEST[i] = 0; HOLD[i] = 0; }
    }
    { const k = 1 - Math.exp(-3 * dt); a.dsp += (sp - a.dsp) * k; a.dho += (hole - a.dho) * k; }
    const back = form === 'vee' && d.fan < 0; if (form !== a.form || back !== a.back || m !== a.dm || q !== a.dq || (d.side || 0) !== a.ds) { a.form = form; a.dm = m; a.dq = q; a.ds = d.side || 0; a.back = back; a.dhs = hole; seats(a, d); a.fresh = true; if (!begins) for (let k = 0; k < n; k++) leave(who[k], 1.7 + 0.35 * OWN[who[k] * 8 + 5]); }
    else if (form === 'vee' && (d.gap >= 0 ? d.gap : -1) !== a.gapWas) { const g = d.gap >= 0 ? d.gap : -1; for (let k = 0; k < n; k++) if (DS[who[k]] === g) { DS[who[k]] = a.gapWas >= 0 ? a.gapWas : n; leave(who[k], 1.6); } a.gapWas = g; a.fresh = true; }   // (only the one who sat there moves)
    const gates = form === 'gate' && d.gates ? Math.min(d.gates.length, 26, n >> 3) : 0; let jumped = 0; for (let g = 0; g < gates; g++) { const p = d.gates[g].at, o = g * 3, x = p[0] - a.gx[o], y = p[1] - a.gx[o + 1], z = p[2] - a.gx[o + 2]; if (x * x + y * y + z * z > 100) jumped |= 1 << g; a.gx[o] = p[0]; a.gx[o + 1] = p[1]; a.gx[o + 2] = p[2]; }   // (a gate that is wanted somewhere else: its eight fly there)
    const clock = +d.clock || 0, moves = d.moves || [], step_ = dt > 0 ? 1 / dt : 0; let busy = false; for (let k = 0; k < moves.length; k++) { const v = moves[k]; if (v.kind && clock >= v.at - 0.2 && clock < v.at + (v.dur || 0.85) + (v.wave || 0) * 2.2) busy = true; } if (a.fresh && (!busy || begins)) { a.fresh = false; nearness(a, d); }   // (who joins, and when the wave gets there, never changes in the middle of a move)
    { let y = ((+d.yaw || 0) - a.yawWas) % TAU; if (y > Math.PI) y -= TAU; else if (y < -Math.PI) y += TAU; a.yawWas = +d.yaw || 0; a.turnV += (clamp(y * step_, -1.5, 1.5) - a.turnV) * (1 - Math.exp(-4 * dt)); }
    const w0 = a.vx * FR[0] + a.vy * FR[1] + a.vz * FR[2], w1 = a.vx * FR[3] + a.vy * FR[4] + a.vz * FR[5], w2 = a.vx * FR[6] + a.vy * FR[7] + a.vz * FR[8], come = a.there ? 1 : clamp(d.k === undefined ? 1 : +d.k, 0, 1), flap = 0.5 + (odd + clamp(+d.beat || 0, 0, 1)) * 0.5, ease_ = 1 - Math.exp(-5 * dt), since = a.since, coast = 1.2 * (1 - Math.exp(-since / 1.2));
    for (let p = 0; p < n; p++) {
      const i = who[p], h = i * 8, e = i * PD, g = gates && DS[i] >> 3 < gates ? (DS[i] >> 3) + 1 : 0; place(a, d, DS[i]); if (SHOW[i] < 1) SHOW[i] = Math.min(1, SHOW[i] + dt * 0.7); GROUND[i] = -1; CLOCK[i] += dt;
      if (g !== DA[e + 29] || (g && jumped >> (g - 1) & 1)) { DA[e + 29] = g; if (!begins && DA[e + 26] > 0.05) { const x = DA[e + 12] - ST[0], y = DA[e + 13] - ST[1], z = DA[e + 14] - ST[2]; leave(i, clamp(Math.sqrt(x * x + y * y + z * z) / 45, 1.7, 3.5)); } }
      /* the seat, with some life in it */
      const o1 = OWN[h] * TAU, o2 = OWN[h + 1] * TAU, o3 = OWN[h + 2] * TAU, lively = g ? 0.25 : form === 'vee' ? 0.6 : 1, still = g || form === 'vee' || form === 'ring' ? 0.3 : 1; let r = ST[0] + lively * 0.7 * Math.sin(clock * 0.71 + o1) + still * 2.4 * (OWN[h + 3] - 0.5), u = ST[1] + lively * 0.8 * Math.sin(clock * 0.93 + o2) + still * 1.6 * (OWN[h + 4] - 0.5), f = ST[2] + lively * 1.1 * Math.sin(clock * 0.57 + o3) + still * 2.4 * (OWN[h + 5] - 0.5), stay = ST[10];
      /* on the way from an old seat, or from wherever it was: round the middle, not through it */
      let way = 0, w = DA[e + 26] / DA[e + 27]; DA[e + 26] += dt; if (w < 1) { const t = DA[e + 26], c = 0.7 * (1 - Math.exp(-t / 0.7)); w = soft(w); way = 4 * w * (1 - w); const x = DA[e + 6] + DA[e + 9] * c, y = DA[e + 7] + DA[e + 10] * c, z = DA[e + 8] + DA[e + 11] * c; round(x, y, r, u, w, e + 33); r = AB[0]; u = AB[1]; f = lerp(z, f, w); } else DA[e + 33] = 0;
      w = soft(come * 1.3 - 0.3 * OWN[h + 7]); if (w < 1) { const x = DA[e] + DA[e + 3] * coast - d.at[0], y = DA[e + 1] + DA[e + 4] * coast - d.at[1], z = DA[e + 2] + DA[e + 5] * coast - d.at[2], x1 = x * FR[0] + y * FR[1] + z * FR[2], y1 = x * FR[3] + y * FR[4] + z * FR[5], z1 = x * FR[6] + y * FR[7] + z * FR[8]; way = Math.max(way, 4 * w * (1 - w)); round(x1, y1, r, u, w, e + 34); r = AB[0]; u = AB[1] + (OWN[h + 6] - 0.5) * 10 * way; f = lerp(z1, f, w); }
      if (way > 0 && f < 22 && f > -22) { const b = Math.sqrt(r * r + u * u), l = 10 * (1 - f * f / 484) * way; if (b < l) { if (b < 0.1) u = l; else { r *= l / b; u *= l / b; } } }
      const v0 = clamp((r - DA[e + 12]) * step_, -60, 60), v1 = clamp((u - DA[e + 13]) * step_, -60, 60), v2 = clamp((f - DA[e + 14]) * step_, -60, 60), k0 = begins || dt <= 0 ? 0 : 1 - Math.exp(-14 * dt); DA[e + 12] = r; DA[e + 13] = u; DA[e + 14] = f; const b0 = DA[e + 15], b1 = DA[e + 16]; DA[e + 15] += (v0 - b0) * k0; DA[e + 16] += (v1 - b1) * k0; DA[e + 17] += (v2 - DA[e + 17]) * k0;
      const sr = DA[e + 15], su = DA[e + 16], sf = DA[e + 17], bias = ST[9], a0 = clamp((sr - b0) * step_, -30, 30);
      /* how it lies there: it looks where it is going, seen from the ground */
      { let x = ST[3] * bias + sr + stay * w0, y = ST[4] * bias + su + stay * w1, z = ST[5] * bias + sf + stay * w2, l = Math.sqrt(x * x + y * y + z * z) || 1, k = a.there && begins ? 1 : ease_; x = DA[e + 18] + (x / l - DA[e + 18]) * k; y = DA[e + 19] + (y / l - DA[e + 19]) * k; z = DA[e + 20] + (z / l - DA[e + 20]) * k; l = Math.sqrt(x * x + y * y + z * z); if (l > 0.05) { x /= l; y /= l; z /= l; DA[e + 18] = x; DA[e + 19] = y; DA[e + 20] = z; } x = DA[e + 18]; y = DA[e + 19]; z = DA[e + 20];
        let ax = DA[e + 21] + (ST[6] + a0 * 0.03 - a.turnV * 0.45 - DA[e + 21]) * k, ay = DA[e + 22] + (ST[7] - DA[e + 22]) * k, az = DA[e + 23] + (ST[8] - DA[e + 23]) * k; const s = ax * x + ay * y + az * z; ax -= x * s; ay -= y * s; az -= z * s; l = Math.sqrt(ax * ax + ay * ay + az * az); if (l > 0.05) { DA[e + 21] = ax / l; DA[e + 22] = ay / l; DA[e + 23] = az / l; } }
      let fr = DA[e + 18], fu = DA[e + 19], ff = DA[e + 20], ur = DA[e + 21], uu = DA[e + 22], uf = DA[e + 23], nose = 0, bank = 0, spread_ = 0, head = 0, glow = 0;
      /* the moves it is in just now. x: how far through it is */
      if (busy) for (let k = 0; k < moves.length; k++) {
        const v = moves[k], kind = v.kind; if (!kind || DA[e + 25] >= (v.share === undefined ? 1 : v.share)) continue; const dur = v.dur || 0.85, t = clock - v.at - (v.wave || 0) * DA[e + 24] / 100, amp = v.amp === undefined ? 1 : v.amp; if (t < (kind === 'fire' ? -0.2 : 0) || t >= dur) continue; const x = t / dur;
        if (kind === 'up' || kind === 'down') { const y = Math.pow(x, 0.8), s = Math.sin(Math.PI * y), c = Math.sin(TAU * y), z = kind === 'up' ? 1 : -1; u += z * 7 * amp * s * s; nose += z * amp * (c > 0 ? 0.85 : 0.4) * c; spread_ = Math.max(spread_, z < 0 ? s * s : 0); }
        else if (kind === 'left' || kind === 'right') { const z = kind === 'right' ? 1 : -1, s = Math.sin(Math.PI * x), c = Math.sin(TAU * x); r += z * 7 * amp * s * s; bank += z * amp * (1.05 * s * s + 0.38 * c * s); spread_ = Math.max(spread_, s * s); }
        else if (kind === 'roll') { const g_ = TAU * sst(0, 1, x), s = 1.5 * amp * Math.sin(g_), c = 1.5 * amp * (1 - Math.cos(g_)), rr = fu * uf - ff * uu, ru = ff * ur - fr * uf, rf = fr * uu - fu * ur; bank += g_; r += rr * s + ur * c; u += ru * s + uu * c; f += rf * s + uf * c; spread_ = Math.max(spread_, sst(0, 0.15, x) * sst(1, 0.85, x)); }
        else if (kind === 'loop') { const g_ = TAU * sst(0, 1, x), s = 7 * amp * Math.sin(g_), c = 7 * amp * (1 - Math.cos(g_)); nose += g_; r += fr * s + ur * c; u += fu * s + uu * c; f += ff * s + uf * c; spread_ = Math.max(spread_, 0.7 * sst(0, 0.2, x) * sst(1, 0.8, x)); }
        else if (kind === 'fire') { const s = sst(-0.2, 0.05, t) * sst(dur, dur * 0.7, t); head = Math.max(head, s); nose += 0.32 * s * amp; glow = Math.max(glow, s); if (t >= 0 && FIRED[i] !== v.at) { FIRED[i] = v.at; if (KIND[i] !== 4 && SHOW[i] > 0.6) burst(i, clamp(dur * 0.85, 0.4, 1.4), t, amp * 0.74, MOSTF); } }
      }
      if (nose) { const c = Math.cos(nose), s = Math.sin(nose), x = fr, y = fu, z = ff; fr = fr * c + ur * s; fu = fu * c + uu * s; ff = ff * c + uf * s; ur = ur * c - x * s; uu = uu * c - y * s; uf = uf * c - z * s; } if (bank) { const c = Math.cos(bank), s = Math.sin(bank), x = fu * uf - ff * uu, y = ff * ur - fr * uf, z = fr * uu - fu * ur; ur = ur * c + x * s; uu = uu * c + y * s; uf = uf * c + z * s; }
      X[i] = d.at[0] + r * FR[0] + u * FR[3] + f * FR[6]; Y[i] = d.at[1] + r * FR[1] + u * FR[4] + f * FR[7]; Z[i] = d.at[2] + r * FR[2] + u * FR[5] + f * FR[8]; aside(i, dt); if (Y[i] < SEA + 3) Y[i] = SEA + 3; FX[i] = fr * FR[0] + fu * FR[3] + ff * FR[6]; FY[i] = fr * FR[1] + fu * FR[4] + ff * FR[7]; FZ[i] = fr * FR[2] + fu * FR[5] + ff * FR[8]; UX[i] = ur * FR[0] + uu * FR[3] + uf * FR[6]; UY[i] = ur * FR[1] + uu * FR[4] + uf * FR[7]; UZ[i] = ur * FR[2] + uu * FR[5] + uf * FR[8];
      { let x = w0 + sr, y = w1 + su, z = w2 + sf; const l = Math.sqrt(x * x + y * y + z * z); if (l > 27) { const k = 27 / l; x *= k; y *= k; z *= k; } VX[i] = x * FR[0] + y * FR[3] + z * FR[6]; VY[i] = x * FR[1] + y * FR[4] + z * FR[7]; VZ[i] = x * FR[2] + y * FR[5] + z * FR[8]; }   // (for the flames, and for the mood after this one)
      /* wings: all together, down on the beat; they are held wide in a roll and a swoop. Heads: up to breathe, else now and then at whoever is in the middle */
      if (begins) { let x = BEATS[i] - flap; DA[e + 28] = x - Math.round(x); } DA[e + 28] *= Math.exp(-1.8 * dt); { const x = flap + DA[e + 28] + 0.03 * (OWN[h + 6] - 0.5); BEATS[i] = x - Math.floor(x); } REST_[i] += (spread_ - REST_[i]) * (1 - Math.exp(-12 * dt)); POSE[i] += (0 - POSE[i]) * ease_; BEND[i] += (clamp(-a0 * 0.03 + a.turnV * 0.5, -0.7, 0.7) - BEND[i]) * ease_; FLUT[i] += ((g ? 0.45 : 1) - FLUT[i]) * ease_;
      { const s = form === 'vee' || g ? 0 : sst(0.1, 0.9, Math.sin(clock * 0.45 + o3)) * 0.55, y = head > 0 || HOLD[i] > 0 ? 0 : (r < 0 ? -s : s) - 0.4 * BEND[i], z = head > 0 ? 0.8 * head : HOLD[i] > 0 ? 0.8 : 0, k = 1 - Math.exp(-(head > 0 ? 16 : 5) * dt); LY[i] += (y - LY[i]) * k; LP[i] += (z - LP[i]) * k; } if (glow > 0 && (KIND[i] === 4 || KIND[i] === 5)) GLOW[i] = Math.max(GLOW[i], glow);
    } a.there = false;
  }
  function think(dt) {
    for (let q = 0; q < list.length; q++) { const d = list[q].mood === 'dance' && list[q].dance; if (d) { const b = +d.beat || 0; if (b < beatWas - 0.3) odd ^= 1; beatWas = b; break; } }   // (two beats are one beat of the wings; the same one for all armies)
    tickNo++; clearings(dt); crowd(tickNo % 3);
    for (let q = 0; q < list.length; q++) {
      const a = list[q]; if (a.mood !== a.was) { a.was = a.mood; a.since = 0; for (const i of a.who) { STATE[i] = 0; CLOCK[i] = 0; if (a.mood !== 'scatter') SHOW[i] = Math.max(SHOW[i], 0.001); } if (a.mood === 'rows') sitDown(a); } const d = a.mood === 'dance' ? a.dance : null; if (d && d.at) { a.at[0] = d.at[0]; a.at[1] = d.at[1]; a.at[2] = d.at[2]; a.yaw = +d.yaw || 0; } else a.dancing = false; a.t += dt; a.since += dt; if (a.speed && !d) { a.at[0] -= Math.sin(a.yaw) * a.speed * dt; a.at[2] -= Math.cos(a.yaw) * a.speed * dt; }
      { const k = dt > 0 ? 1 / dt : 0, e = 1 - Math.exp(-3 * dt); let vx = (a.at[0] - a.px) * k, vy = (a.at[1] - a.py) * k, vz = (a.at[2] - a.pz) * k; if (vx * vx + vy * vy + vz * vz > 2500) vx = vy = vz = 0; a.vx += (vx - a.vx) * e; a.vy += (vy - a.vy) * e; a.vz += (vz - a.vz) * e; a.px = a.at[0]; a.py = a.at[1]; a.pz = a.at[2]; }
      if (d && d.at) { dance(a, dt); continue; } invite(a, dt); const go = MOODS[a.mood] || circle, who = a.who; for (let k = 0; k < who.length; k++) step(who[k], a, go, dt);
    }
    LANE.now = false; breathing(dt);
  }
  function step(i, a, go, dt) {
    const h = i * 8, g = 9.8; reset(); W[15] = dt; CLOCK[i] += dt; if (a.mood !== 'scatter' && SHOW[i] < 1) SHOW[i] = Math.min(1, SHOW[i] + dt * 0.7); go(i, a, dt); if (GUEST[i] > 0) visiting(i, a, dt); const sit = W[13] >= 2, x = X[i], y = Y[i], z = Z[i], vx = VX[i], vy = VY[i], vz = VZ[i];
    /* the way it would like to go */
    let wx = (W[0] - x) * W[6], wy = (W[1] - y) * W[6], wz = (W[2] - z) * W[6]; { const l = Math.sqrt(wx * wx + wy * wy + wz * wz), k = l > W[7] ? W[7] / l : 1; wx = wx * k + W[3]; wy = wy * k + W[4]; wz = wz * k + W[5]; }
    const gasp = clamp(+a.gasp || 0, 0, 1); if (gasp > 0 && !sit) { const k = 1 - 0.65 * gasp; wx *= k; wz *= k; wy = wy * k + 5 * gasp; }   // (a.gasp: everybody starts back for a moment)
    /* the ground: looked up now and then (it is slow to ask for), here and where it will be soon */
    if (W[14] > 0) { if ((i + tickNo) % 16 === 0 || GROUND[i] < 0) { const t0 = SPK.fly.tops(x, z), t1 = SPK.fly.tops(x + vx * 1.4, z + vz * 1.4); GROUND[i] = Math.max(t0, t1, SEA + 0.01); } const low = GROUND[i] + 11 - y - vy * 0.6; if (low > 0 && a.mood !== 'land') wy = Math.max(wy, Math.min(low * 1.2, 13)); }
    let ax = (wx - vx) * 1.7, ay = (wy - vy) * 1.7, az = (wz - vz) * 1.7; const most = W[8] * W[8], l2 = ax * ax + ay * ay + az * az; if (l2 > most) { const k = W[8] / Math.sqrt(l2); ax *= k; ay *= k; az *= k; } ax += SX[i] * W[14]; ay += SY[i] * W[14]; az += SZ[i] * W[14];
    /* you, the camera and the others: whoever would come too close within the next moment and a half slips aside in time, and has a look at you */
    let peer = gasp > 0.2 ? 1 : 0; if (!sit) for (let k = 0; k < keeps; k++) {
      const o = k * 7, rx = x - KEEP[o], ry = y - KEEP[o + 1], rz = z - KEEP[o + 2], r = KEEP[o + 6] * (0.55 + 0.45 * SIZE[i]), d2 = rx * rx + ry * ry + rz * rz; if (d2 > 4600) continue; const ux = vx - KEEP[o + 3], uy = vy - KEEP[o + 4], uz = vz - KEEP[o + 5], u2 = ux * ux + uy * uy + uz * uz, t = u2 > 1 ? clamp(-(rx * ux + ry * uy + rz * uz) / u2, 0, 1.6) : 0; let cx = rx + ux * t, cy = ry + uy * t, cz = rz + uz * t, c = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (k === 1 && d2 < 1500) peer = 1; if (c < r) { if (c < 0.6) { cx = -uz; cy = 3; cz = ux; c = Math.sqrt(cx * cx + 9 + cz * cz); } const f = (1 - Math.min(c, r) / r) * 60 * (1 - 0.45 * t / 1.6) / c; ax += cx * f; ay += cy * f + (c < r * 0.5 ? 4 : 0); az += cz * f; }
      if (d2 < r * r * 0.5) { const d = Math.sqrt(d2) + 0.01, k = (r * 0.7 - d) * Math.min(1, dt * 5) / d; if (k > 0) { X[i] += rx * k; Y[i] += ry * k; Z[i] += rz * k; } }
    }
    let nx = vx + ax * dt, ny = vy + ay * dt, nz = vz + az * dt; const v = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-4, top = W[8] > 40 ? 24 : 27; if (v > top) { const k = top / v; nx *= k; ny *= k; nz *= k; } VX[i] = nx; VY[i] = ny; VZ[i] = nz; X[i] += nx * dt; Y[i] += ny * dt; Z[i] += nz * dt; if (LANE.on && !sit) makeWay(i, Math.min(1, dt * 2.6), false); if (sit && Math.abs(W[1] - Y[i]) < 0.02) { X[i] = W[0]; Y[i] = W[1]; Z[i] = W[2]; }
    /* how it lies in the air. e: how much of what it does now is remembered */
    const e = 1 - Math.exp(-5.5 * dt); AX[i] += (ax - AX[i]) * e; AY[i] += (ay - AY[i]) * e; AZ[i] += (az - AZ[i]) * e; const slow = W[9] > 0 ? 1 - sst(3, 9, v) : 0; let fx = nx / v, fy = ny / v, fz = nz / v; const slant = 0.42;
    if (W[9] < 0) { fx = -Math.sin(a.yaw) * 14 + (nx - a.vx) * 0.9; fy = ny * 0.9; fz = -Math.cos(a.yaw) * 14 + (nz - a.vz) * 0.9; const k = 1 / (Math.sqrt(fx * fx + fy * fy + fz * fz) || 1); fx *= k; fy *= k; fz *= k; }
    else if (slow > 0) { let dx = W[10] - x, dz = W[12] - z; const d = Math.sqrt(dx * dx + dz * dz) || 1; dx /= d; dz /= d; fx = fx * (1 - slow) + dx * slow; fz = fz * (1 - slow) + dz * slow; fy = fy * (1 - slow) + (sit ? 0 : slant) * slow; } else if (W[8] < 40) fy = clamp(fy, -0.75, 0.6);
    { const k = 1 - Math.exp(-(W[8] > 40 ? 11 : 4.5) * dt), px = FX[i], pz = FZ[i]; let qx = px + (fx - px) * k, qy = FY[i] + (fy - FY[i]) * k, qz = pz + (fz - pz) * k; const l = Math.sqrt(qx * qx + qy * qy + qz * qz); if (l > 0.05) { qx /= l; qy /= l; qz /= l; const turn = dt > 0 ? (pz * qx - px * qz) / Math.max(dt, 0.001) : 0; BEND[i] += (clamp(turn * 0.7, -0.8, 0.8) - BEND[i]) * (1 - Math.exp(-3 * dt)); FX[i] = qx; FY[i] = qy; FZ[i] = qz; } }
    fx = FX[i]; fy = FY[i]; fz = FZ[i]; { const lean = sit ? 0 : 1 - 0.75 * slow, bx = AX[i] * 1.25 * lean, by = g + (W[8] > 40 ? AY[i] : AY[i] * 0.3) * lean, bz = AZ[i] * 1.25 * lean, k = 1 - Math.exp(-(W[8] > 40 ? 10 : 4) * dt); let ux = UX[i] + (bx / g - UX[i]) * k, uy = UY[i] + (by / g - UY[i]) * k, uz = UZ[i] + (bz / g - UZ[i]) * k; const s = ux * fx + uy * fy + uz * fz; ux -= fx * s; uy -= fy * s; uz -= fz * s; const l = Math.sqrt(ux * ux + uy * uy + uz * uz); if (l > 0.02) { UX[i] = ux / l; UY[i] = uy / l; UZ[i] = uz / l; } }
    /* the wings: work = climbing, hurrying, holding a tight turn, and now and then just so */
    const work = 0.34 + ny * 0.085 + (AX[i] * fx + AY[i] * fy + AZ[i] * fz) * 0.05 + Math.sqrt(AX[i] * AX[i] + AZ[i] * AZ[i]) * 0.012 + 0.42 * Math.sin(SPK.time * (0.42 + 0.34 * OWN[h + 5]) + OWN[h + 6] * TAU), rest = sit ? 1 : slow > 0.4 || gasp > 0.2 ? 0 : 1 - sst(0.18, 0.55, work); REST_[i] += (rest - REST_[i]) * (1 - Math.exp(-(sit ? 3 : 2.6) * dt)); const pose = sit ? W[13] : ny < -7 && v > 13 ? 1 : 0; POSE[i] += (pose - POSE[i]) * (1 - Math.exp(-3.5 * dt));
    BEATS[i] += dt * (slow > 0.4 ? 1.12 + 0.2 * OWN[h + 7] : 0.66 + 0.45 * clamp(work, 0, 1.1)) * (0.9 + 0.2 * OWN[h + 4]) / Math.sqrt(SIZE[i]) * (REST_[i] > 0.98 ? 0.2 : 1); BEATS[i] -= Math.floor(BEATS[i]); FLUT[i] += ((sit ? 0.05 : clamp(v / 13, 0.15, 1)) - FLUT[i]) * (1 - Math.exp(-2.5 * dt));
    /* the head: at what everybody looks at, at you when you come near, up when it breathes, else into the turn */
    let ly = -0.55 * BEND[i], lp = 0; if (HOLD[i] > 0) { lp = 0.95 - fy * 0.8; ly = 0; } else if (slow > 0.3 || peer) { const s = peer ? 1 : 0, dx = (s ? KEEP[7] : W[10]) - X[i], dy = (s ? KEEP[8] : W[11]) - Y[i], dz = (s ? KEEP[9] : W[12]) - Z[i], rx = fy * UZ[i] - fz * UY[i], ry = fz * UX[i] - fx * UZ[i], rz = fx * UY[i] - fy * UX[i], lx = dx * rx + dy * ry + dz * rz, lu = dx * UX[i] + dy * UY[i] + dz * UZ[i], lf = dx * fx + dy * fy + dz * fz; if (!sit || s) { ly = clamp(-Math.atan2(lx, lf), -1.15, 1.15); lp = clamp(Math.atan2(lu, Math.sqrt(lx * lx + lf * lf)), -0.8, 0.8); } }
    { const k = 1 - Math.exp(-4 * dt); LY[i] += (ly - LY[i]) * k; LP[i] += (lp - LP[i]) * k; }
  }


  /* ================================================= fire ================================================= */
  const MOSTF = 176, USUAL = 104, FI = new Int16Array(MOSTF).fill(-1), FT = new Float32Array(MOSTF).fill(99), FL = new Float32Array(MOSTF), FK = new Uint8Array(MOSTF), FS = new Float32Array(MOSTF), FN = new Float32Array(MOSTF), FO = new Float32Array(MOSTF * 3), NEXT = arr(), M6 = new Float64Array(6);
  /* where the mouth of dragon i is (0-2) and which way it breathes (3-5) */
  function mouth(i) {
    const cg = Math.cos(LP[i]), sg = Math.sin(LP[i]), ce = Math.cos(LY[i]), se = Math.sin(LY[i]), oy = mouthAt[1] - neckAt[1], oz = mouthAt[2] - neckAt[2], y0 = oy * cg - oz * sg, z0 = oy * sg + oz * cg, px = z0 * se, py = y0 + neckAt[1] - MID_Y, pz = z0 * ce + neckAt[2], fx = FX[i], fy = FY[i], fz = FZ[i], ux = UX[i], uy = UY[i], uz = UZ[i], rx = fy * uz - fz * uy, ry = fz * ux - fx * uz, rz = fx * uy - fy * ux, s = SIZE[i] * SHOW[i];
    M6[0] = X[i] + (rx * px + ux * py - fx * pz) * s; M6[1] = Y[i] + (ry * px + uy * py - fy * pz) * s; M6[2] = Z[i] + (rz * px + uz * py - fz * pz) * s; const dx = -cg * se, dy = sg, dz = -cg * ce; let x = rx * dx + ux * dy - fx * dz, y = ry * dx + uy * dy - fy * dz, z = rz * dx + uz * dy - fz * dz; x *= 0.62; z *= 0.62; y = Math.max(y, -0.2) * 0.62 + 0.75; const l = Math.sqrt(x * x + y * y + z * z) || 1; M6[3] = x / l; M6[4] = y / l; M6[5] = z / l;
  }
  /* a breath begins: T seconds long, t seconds ago. top: how many places they may use (when a whole army breathes on one beat it needs more than usual) */
  function burst(i, T, t, big, top) { for (let s = 0; s < top; s++) if (FI[s] < 0) { FI[s] = i; FT[s] = t; FL[s] = T; FK[s] = KIND[i] === 5 ? 2 : KIND[i] === 6 ? 1 : 0; FS[s] = SIZE[i] * big * (0.85 + 0.35 * rnd()); FN[s] = rnd(); FO[s * 3] = NaN; return true; } return false; }
  function breathing(dt) {
    for (let k = 0; k < MOSTF; k++) if (FI[k] >= 0) { FT[k] += dt; if (FT[k] > FL[k] + 1.9) FI[k] = -1; }
    for (let q = 0; q < list.length; q++) {
      const a = list[q], on = clamp(+a.fire || 0, 0, 1), who = a.who; if (on > 0 && !a.hot) { a.hot = true; for (const i of who) NEXT[i] = (Math.atan2(X[i] - a.at[0], Z[i] - a.at[2]) / TAU + 0.5) * 1.1 + 0.25 * rnd(); } else if (on <= 0) a.hot = false;   // (the first salute runs once round the wheel)
      for (let k = 0; k < who.length; k++) {
        const i = who[k], kind = KIND[i]; if (HOLD[i] > 0) HOLD[i] -= dt; let glow = 0; if (on > 0) { NEXT[i] -= dt; if (kind === 4 || kind === 5) glow = on; }
        const salute = NEXT[i] <= -9; if ((on > 0 || salute) && NEXT[i] <= 0 && SHOW[i] > 0.6) {
          if (kind === 4 ? true : salute ? false : rnd() > on * 1.25 || (a.mood === 'cheer' && FY[i] < 0.2 && !(GUEST[i] > 0))) NEXT[i] = kind === 4 ? 9 : 0.12 + 0.2 * rnd(); else {
            const T = 0.75 + 0.5 * rnd(); NEXT[i] = T + 0.3 + 0.9 * rnd() + (1 - on) * 3; if (burst(i, T, -0.22, 1, USUAL)) HOLD[i] = T + 0.25; }
        }
        GLOW[i] += (glow - GLOW[i]) * (1 - Math.exp(-2 * dt)); WARM[i] *= Math.exp(-5 * dt);
      }
    }
    for (let k = 0; k < MOSTF; k++) { const i = FI[k]; if (i < 0 || !OF[i]) { FI[k] = -1; continue; } if (FK[k] === 0 && FT[k] > 0 && FT[k] < FL[k] + 0.2) WARM[i] = Math.max(WARM[i], 0.75 + 0.25 * Math.sin(SPK.time * 41 + FN[k] * 50)); }
  }

  /* ================================================= handing over, drawing ================================================= */
  const PER = 24, SHADE = 30, D = new Float32Array((MOST * 3 + SHADE) * PER), num = [0, 0, 0, 0], FPER = 24, FD = new Float32Array(MOSTF * FPER), LD = new Float32Array(MOST * 8), planes = new Float32Array(24), dark = new Float32Array(24), BLACK = [0, 0, 0]; let nF = 0, nL = 0, halo = 90, turn = 0, prog = null, progS = null, progF = null, texPose = null, texTint = null, sets = null, sizes = [0, 0, 0], fires = null, lamps = null, warmUp = 8, pending = false;
  function put(e, i, x, y, z, big) {
    D[e] = x; D[e + 1] = y; D[e + 2] = z; D[e + 3] = SIZE[i] * SHOW[i] * big; D[e + 4] = FX[i]; D[e + 5] = FY[i]; D[e + 6] = FZ[i]; D[e + 7] = BEATS[i]; D[e + 8] = UX[i]; D[e + 9] = UY[i]; D[e + 10] = UZ[i]; D[e + 11] = REST_[i]; D[e + 12] = POSE[i]; D[e + 13] = KIND[i]; D[e + 14] = SCARF[i]; D[e + 15] = OWN[i * 8 + 7]; D[e + 16] = LY[i]; D[e + 17] = LP[i]; D[e + 18] = WARM[i]; D[e + 19] = FLUT[i]; D[e + 20] = BEND[i]; D[e + 21] = GLOW[i]; D[e + 22] = OF[i].lights; D[e + 23] = 0;
  }
  const EMBER = [1.0, 0.46, 0.13], RIME = [0.35, 0.62, 1.0], AQUA = [0.10, 0.85, 0.72], at3 = [0, 0, 0], room = [16, 52, MOST];
  /* whoever wants to be drawn along with the crowd: { ready(dt), draw(), flames() }. One that fails is left out from then on */
  let asked = false; function others(what, dt) { for (let k = 0; k < army.also.length; k++) { const o = army.also[k]; if (o.off || !o[what]) continue; try { o[what](dt); } catch (e) { o.off = true; SPK.notes.push('also: ' + String(e && e.message).slice(0, 90)); console.warn(e); } } }
  army.ready = function (dt) { ready(dt); asked = army.also.length > 0; others('ready', dt); }; army.draw = function () { draw(); others('draw', 0); }; army.flames = function () { flames(); if (asked) { asked = false; others('flames', 0); } };
  function ready(dt) {
    dt = dt > 0 ? Math.min(dt, 0.1) : 0; pending = false; if (dt > 0 && count) think(dt); if (!sets) return; const c = SPK.cam, m = SPK.vp, S = army.stats; num[0] = num[1] = num[2] = num[3] = 0; nF = nL = 0; S.shown = 0; if ((!count && warmUp <= 0) || (SPK.deep && SPK.deep.under > 0.5) || (count && SPK.place === 'cave')) return;   // (under water and in the mountain nobody sees them)
    frustumPlanes(m, planes); const zoom = Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]) / 2.14 || 1, shady = !SPK.Q.noShadow && SPK.casters.length > 0 && SPK.E.sunCol[0] + SPK.E.sunCol[2] > 0.25; if (shady) frustumPlanes(SPK.shVP, dark); const fine = SPK.Q.detail < 1.2 ? 0.7 : 1;
    for (let p = 0; p < count; p++) {
      const i = used[p], a = OF[i]; if (!a.shown || SHOW[i] < 0.01) continue; const x = X[i] - c[0], y = Y[i] - c[1], z = Z[i] - c[2], r = 9 * SIZE[i], d = Math.sqrt(x * x + y * y + z * z) / zoom; SEEN[i] = 0;
      if (boxInFrustum(planes, x - r, y - r, z - r, x + r, y + r, z + r)) { SEEN[i] = 1;
        let q = army.only >= 0 ? army.only : d < 48 * fine ? 0 : d < 120 * fine ? 1 : 2; while (num[q] >= room[q]) q++; put((q * MOST + num[q]++) * PER, i, x, y, z, 1 + 0.25 * sst(110, 320, d)); S.shown++;
        if (a.lights > 0) { const e = nL++ * 8, k = SIZE[i], w = 0.86 + 0.14 * Math.sin(SPK.time * 7 + i * 2.7); LD[e] = x - UX[i] * 1.55 * k + FX[i] * 0.9 * k; LD[e + 1] = y - UY[i] * 1.55 * k + FY[i] * 0.9 * k; LD[e + 2] = z - UZ[i] * 1.55 * k + FZ[i] * 0.9 * k; LD[e + 3] = a.lights * SHOW[i] * w; if (SCARF[i] === 2) { LD[e + 4] = 0.42; LD[e + 5] = 0.72; LD[e + 6] = 1.0; } else if (SCARF[i] === 3) { LD[e + 4] = 0.95; LD[e + 5] = 0.66; LD[e + 6] = 0.90; } else { LD[e + 4] = 1.0; LD[e + 5] = 0.55; LD[e + 6] = 0.16; } LD[e + 7] = 1.7 * k; }
      }
      if (shady && num[3] < SHADE && boxInFrustum(dark, x - r, y - r, z - r, x + r, y + r, z + r)) put((3 * MOST + num[3]++) * PER, i, x, y, z, 1);
    }
    let l0 = -1, l1 = -1, b0 = 1e9, b1 = 1e9, near_ = 0; for (let k = 0; k < MOSTF; k++) {
      const i = FI[k]; if (i < 0 || FT[k] <= 0) continue; mouth(i); const x = M6[0] - c[0], y = M6[1] - c[1], z = M6[2] - c[2], s = FS[k], t = FT[k], T = FL[k], r = 17 * s; if (FO[k * 3] !== FO[k * 3]) { FO[k * 3] = M6[0]; FO[k * 3 + 1] = M6[1]; FO[k * 3 + 2] = M6[2]; }
      const d = Math.sqrt(x * x + y * y + z * z); if (t < T + 0.4) { if (d < b0) { b1 = b0; l1 = l0; b0 = d; l0 = k; } else if (d < b1) { b1 = d; l1 = k; } } if (!OF[i].shown || !boxInFrustum(planes, x - r, y - r, z - r, x + r, y + r + 4, z + r)) continue;
      const e = nF++ * FPER; FD[e] = x; FD[e + 1] = y; FD[e + 2] = z; FD[e + 3] = t; FD[e + 4] = VX[i]; FD[e + 5] = VY[i]; FD[e + 6] = VZ[i]; FD[e + 7] = T; FD[e + 8] = M6[3]; FD[e + 9] = M6[4]; FD[e + 10] = M6[5]; FD[e + 11] = FK[k]; FD[e + 12] = FN[k]; FD[e + 13] = s; FD[e + 14] = 1; FD[e + 15] = BALLS; FD[e + 16] = AX[i]; FD[e + 17] = AY[i]; FD[e + 18] = AZ[i]; FD[e + 19] = d < halo ? 1 : 0; near_ += d < halo ? 1 : 0; FD[e + 20] = FO[k * 3] - c[0]; FD[e + 21] = FO[k * 3 + 1] - c[1]; FD[e + 22] = FO[k * 3 + 2] - c[2]; FD[e + 23] = 0;
    }
    halo = clamp(halo * (near_ > 12 ? 0.97 : near_ < 9 ? 1.03 : 1), 25, 260);
    if (dt > 0) for (let q = 0; q < 2; q++) { const k = q ? l1 : l0; if (k < 0 || (q ? b1 : b0) > 120) continue; mouth(FI[k]); const t = FT[k], T = FL[k], s = FS[k]; for (let j = 0; j < 3; j++) at3[j] = M6[j] + M6[3 + j] * 5 * s; SPK.light(at3, 38 * s, FK[k] === 0 ? EMBER : FK[k] === 1 ? RIME : AQUA, 1.5 * sst(0, 0.2, t) * (1 - sst(T, T + 0.4, t)) * (0.85 + 0.15 * Math.sin(SPK.time * 37))); }   // (the two nearest bursts really light up land and trees)
    if (warmUp > 0) { warmUp--; if (!num[0]) { for (let q = 0; q < 4; q++) { D.fill(0, (q * MOST) * PER, (q * MOST + 1) * PER); num[q] = 1; const e = q * MOST * PER; D[e + 2] = -9; D[e + 6] = -1; D[e + 9] = 1; } } if (!nF) { FD.fill(0, 0, FPER); nF = 1; } if (!nL) { LD.fill(0, 0, 8); nL = 1; } }   // (while the page is loading: something nobody sees, so that the chip gets its programs ready)
    turn = (turn + 1) % 3; const o = sets[turn]; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); for (let q = 0; q < 4; q++) if (num[q]) gl.bufferSubData(gl.ARRAY_BUFFER, q * MOST * PER * 4, D, q * MOST * PER, num[q] * PER); if (nF) { gl.bindBuffer(gl.ARRAY_BUFFER, fires[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, FD, 0, nF * FPER); } if (nL) { gl.bindBuffer(gl.ARRAY_BUFFER, lamps[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LD, 0, nL * 8); } gl.bindBuffer(gl.ARRAY_BUFFER, null); pending = nF + nL > 0; S.bursts = nF;
  }
  const FAT = [0, 0.018, 0.055];   // (a plainer net lies inside the shape it stands for: it is made this much fatter)
  function begin(P) { SPK.use(P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texPose); gl.uniform1i(P.u('uPose'), 1); if (P === prog) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texTint); gl.uniform1i(P.u('uTint'), 2); SPK.bindNoise(P, 4); } gl.activeTexture(gl.TEXTURE0); }
  function draw() {
    if (!sets) return; const sh = SPK.pass === 'shadow', S = army.stats; if (sh ? !num[3] : !(num[0] + num[1] + num[2])) { if (!sh) S.draws = S.tris = 0; return; } const P = sh ? progS : prog, dot = 0.0011 * (sh ? 0 : 1); begin(P); gl.disable(gl.CULL_FACE); let n = 0, t = 0;
    for (let q = sh ? 3 : 0; q < (sh ? 4 : 3); q++) { if (!num[q]) continue; const net = q === 3 ? 2 : q; if (!sh) gl.uniform1f(P.u('uFar'), q === 2 ? 1 : 0); gl.uniform4f(P.u('uNet'), FAT[net], dot, neckAt[1] - MID_Y, neckAt[2]); gl.bindVertexArray(sets[turn].v[q]); gl.drawElementsInstanced(gl.TRIANGLES, sizes[net], gl.UNSIGNED_SHORT, 0, num[q]); n++; t += sizes[net] / 3 * num[q]; }
    gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); if (!sh) { S.draws = n + (nF ? 1 : 0) + (nL ? 1 : 0); S.tris = t; }
  }
  /* the flames and the lanterns, after everything solid and the sky (they are see-through). Called by whoever draws the picture; if nobody does, it rides along with SPK.fx.draw */
  function flames() {
    if (!pending || !progF) return; pending = false; const P = progF, m = SPK.vp, a = Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]) || 1, b = Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]) || 1; SPK.use(P); SPK.bindNoise(P, 4); gl.uniform3f(P.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(P.u('uUp'), m[1] / b, m[5] / b, m[9] / b);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); if (nL) { gl.bindVertexArray(lamps[turn].v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nL); } if (nF) { gl.bindVertexArray(fires[turn].v); gl.drawArraysInstanced(gl.TRIANGLES, 0, (BALLS + SPARKS + 1) * 6, nF); } gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  /* ================================================= making it ================================================= */
  function upload() {
    const n = done.cols, tex = (w, h, inner, type, data) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, inner, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); return t; };
    texPose = tex(n, ROWS * 7, gl.RGBA32F, gl.FLOAT, table); texTint = tex(n, 14, gl.RGBA8, gl.UNSIGNED_BYTE, tint); army.stats.points = n; army.stats.nets = NET.ix.map(l => l.length / 3); army.stats.bytes = table.byteLength + tint.byteLength + D.byteLength * 3;
    const still = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, still); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(NET.v), gl.STATIC_DRAW); const index = NET.ix.map(l => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(l), gl.STATIC_DRAW); return b; }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); sizes = NET.ix.map(l => l.length);
    const on = (l, st, off, each) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, st, off); if (each) gl.vertexAttribDivisor(l, 1); }; sets = []; fires = []; lamps = [];
    const Q = []; const quad = (k, s) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) Q.push(x, y, k, s); }; quad(0, 2); for (let k = 0; k < BALLS; k++) quad(k, 0); for (let k = 0; k < SPARKS; k++) quad(k, 1); quad(0, 3); const corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Q), gl.STATIC_DRAW); const lampAt = (BALLS + SPARKS + 1) * 6 * 16;
    for (let c = 0; c < 3; c++) {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); const v = []; for (let q = 0; q < 4; q++) { const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, still); on(0, 32, 0); on(1, 32, 16); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < 6; k++) on(2 + k, PER * 4, q * MOST * PER * 4 + k * 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index[q === 3 ? 2 : q]); v.push(o); } sets.push({ b, v }); gl.bindVertexArray(null);
      const f = { b: gl.createBuffer(), v: gl.createVertexArray() }; gl.bindVertexArray(f.v); gl.bindBuffer(gl.ARRAY_BUFFER, corners); on(0, 16, 0); gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.bufferData(gl.ARRAY_BUFFER, FD.byteLength, gl.DYNAMIC_DRAW); for (let k = 0; k < 6; k++) on(1 + k, FPER * 4, k * 16, 1); fires.push(f);
      const l = { b: gl.createBuffer(), v: gl.createVertexArray() }; gl.bindVertexArray(l.v); gl.bindBuffer(gl.ARRAY_BUFFER, corners); on(0, 16, lampAt); gl.bindBuffer(gl.ARRAY_BUFFER, l.b); gl.bufferData(gl.ARRAY_BUFFER, LD.byteLength, gl.DYNAMIC_DRAW); on(1, 32, 0, 1); on(2, 32, 16, 1); lamps.push(l); gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(null); table = tint = null; NET.v = NET.src = NET.tall = null; done.reads = null;
  }
  const steps = [...TRIBE.map(t => () => { SPK.dragon.prepare(t, LIGHT); done.reads.push(read(t)); }), () => lay(done.reads), ...TRIBE.map((t, k) => () => { bake(done.reads[k], k); paint(done.reads[k], k); }), upload,
    () => { prog = SPK.program(VS_MAIN, FS_MAIN); progS = SPK.program(VS + ' void main() { place(); gl_Position = uVP * vec4(rp, 1.0); }', 'out vec4 outColor; void main() { outColor = vec4(1.0); }'); }, () => { progF = SPK.program(VF, FF); const was = SPK.fx.draw; SPK.fx.draw = function () { was(); army.flames(); }; }]; let next = 0;
  /* everything at once, or (build.steps) one little piece after the other */
  const one = () => { if (next < steps.length) try { steps[next++](); } catch (e) { next = steps.length; sets = null; SPK.notes.push('no crowd: ' + String(e && e.message).slice(0, 90)); console.warn(e); } };   // (whatever goes wrong here: the page goes on without the crowd)
  army.build = function () { while (next < steps.length) one(); }; army.build.steps = steps.map(() => one);

  /* ================================================= what the others use ================================================= */
  army.add = function (o) {
    o = o || {}; const a = Object.assign({ n: 20, side: -1, at: [0, 90, 0], r: 45, yaw: 0, to: null, tribes: null, mood: 'circle', fire: 0, lights: 0, shown: true, speed: 0, from: null, size: 1 }, o); a.at = a.at.slice(); a.who = []; a.t = any(0, 40); a.since = 9; a.lean = o.lean === undefined ? Math.atan2(SPK.fly.s.z - a.at[2], SPK.fly.s.x - a.at[0]) : o.lean; a.was = a.mood; a.vx = a.vy = a.vz = 0; a.px = a.at[0]; a.py = a.at[1]; a.pz = a.at[2]; a.hot = false; a.next = 2; if (!MOODS[a.mood]) a.mood = a.was = 'circle'; a.dancing = false; a.there = a.mood === 'dance' && !a.from;
    const kinds = (Array.isArray(a.tribes) && a.tribes.length ? a.tribes : TRIBE.includes(a.tribes) ? [a.tribes] : TRIBE).map(t => Math.max(0, TRIBE.indexOf(t))), n = clamp(Math.round(a.n), 0, MOST - count); let lead = -1, left = 0, rank = 0, last = -1;
    for (let k = 0; k < n; k++) {
      let i = 0; while (OF[i]) i++; OF[i] = a; a.who.push(i); PLACE[i] = k; for (let q = 0; q < 8; q++) OWN[i * 8 + q] = rnd(); let t = kinds[Math.floor(rnd() * kinds.length)]; if (t === last && kinds.length > 2) t = kinds[Math.floor(rnd() * kinds.length)]; last = t; KIND[i] = t; SCARF[i] = a.side === 0 ? 1 : a.side === 1 ? 2 : 0; SIZE[i] = a.size * any(0.86, 1.12) * (t === 3 ? 1.08 : t === 2 ? 0.95 : 1); NEXT[i] = rnd() * 1.5;
      if (left <= 0) { lead = i; rank = 0; const q = rnd(); left = q < 0.30 ? 0 : q < 0.65 ? 2 : q < 0.88 ? 4 : 1; LEAD[i] = i; RANK[i] = 0; } else { left--; LEAD[i] = lead; RANK[i] = ++rank; }
    }
    list.push(a); recount(); for (const i of a.who) settle(i, a); if (a.test) for (const i of a.who) { BEATS[i] = a.test.beat; REST_[i] = 0; SIZE[i] = 1; OWN[i * 8 + 7] = 0.0684; } if (!a.test) for (let k = 0; k < 3; k++) crowd(k); if (!a.from && !a.test) roll(a); return a;
  };
  function recount() { count = 0; for (let i = 0; i < MOST; i++) if (OF[i]) used[count++] = i; }
  /* puts everybody at once where the mood wants them (for a film, when the picture jumps) */
  army.snap = function (a) { if (!a || !a.who.length) return; a.was = a.mood = MOODS[a.mood] ? a.mood : 'circle'; a.since = 9; for (const i of a.who) settle(i, a); a.dancing = false; a.there = a.mood === 'dance'; roll(a); };
  /* its middle has jumped far away: whoever is out of the picture just now is taken there at once and grows from nothing; the others fly there */
  army.gather = function (a) { if (a.dancing) return; for (const i of a.who) if (!SEEN[i]) { settle(i, a); SHOW[i] = 0.02; GROUND[i] = -1; } };
  function roll(a) { if (a.mood === 'scatter' || a.mood === 'land' || (a.mood === 'dance' && a.dance)) return; clearings(0); for (let k = 0; k < 60; k++) { crowd(tickNo++ % 3); for (const i of a.who) step(i, a, MOODS[a.mood], 0.05); } }
  army.remove = function (a) { const i = list.indexOf(a); if (i < 0) return; list.splice(i, 1); for (const k of a.who) OF[k] = null; a.who.length = 0; for (let k = 0; k < MOSTF; k++) if (FI[k] >= 0 && !OF[FI[k]]) FI[k] = -1; recount(); };
  army.clear = function () { while (list.length) army.remove(list[0]); fresh = true; LANE.on = LANE.now = false; };
  /* that share (0..1) of an army wears the scarf `kind` (1 red, 2 blue, 3 one end of each), the others their own. Who comes first is drawn by lot once for each seed: a growing share only adds some */
  army.scarf = function (a, share, kind, seed) {
    const n = a.who.length, m = Math.round(clamp(+share || 0, 0, 1) * n); seed = +seed || 0; if (a.lot && a.lotSeed === seed && a.lot.length === n) { if (a.lotN === m && a.lotKind === kind) return; } else { a.lotSeed = seed; a.lot = a.who.slice().sort((p, q) => chance(p + 1, seed + 0.37) - chance(q + 1, seed + 0.37)); }
    a.lotN = m; a.lotKind = kind; const own = a.side === 0 ? 1 : a.side === 1 ? 2 : 0; for (let k = 0; k < n; k++) SCARF[a.lot[k]] = k < m ? kind : own;
  };
  /* the place in the world of seat j of the wedge that a.dance describes (0.. alternately on both sides; -1: its point, where the leader flies) */
  army.seat = function (a, j, out) { const d = a.dance, o = out || [0, 0, 0]; if (!d) return null; frame(+d.yaw || 0, +d.pitch || 0); wedge(d, a.dancing ? a.dsp : d.spread === undefined ? 1 : +d.spread, j); for (let k = 0; k < 3; k++) o[k] = d.at[k] + ST[0] * FR[k] + ST[1] * FR[3 + k] + ST[2] * FR[6 + k]; return o; };
  army.count = () => count; army.peek = () => ({ nF, nL, FI: Array.from(FI).filter(x => x >= 0).length, next: Array.from(NEXT).slice(0, 8), hot: list.map(a => [a.hot, a.fire]) });   // (for the tests)
  /* the nearest one's middle, as [x, y, z] (with .far, how far away it is, and .i, which one), or null */
  army.near = function (at, out) { let b = 1e18, k = -1; for (let p = 0; p < count; p++) { const i = used[p], x = X[i] - at[0], y = Y[i] - at[1], z = Z[i] - at[2], d = x * x + y * y + z * z; if (d < b && SHOW[i] > 0.5) { b = d; k = i; } } if (k < 0) return null; const o = out || [0, 0, 0]; o[0] = X[k]; o[1] = Y[k]; o[2] = Z[k]; o.far = Math.sqrt(b); o.i = k; return o; };
  /* where number k of an army is now, and which way it flies: for a camera that wants to follow one */
  army.spot = function (a, k) { const i = a && a.who.length ? a.who[k % a.who.length] : -1; return i < 0 ? null : { at: [X[i], Y[i], Z[i]], f: [FX[i], FY[i], FZ[i]], u: [UX[i], UY[i], UZ[i]], v: [VX[i], VY[i], VZ[i]], tribe: TRIBE[KIND[i]] }; };
})();
