/* ===== Everything that lives in the bay: gulls, dolphins, a whale and her calf, fish, goats, deer, butterflies and fireflies; the waterfalls; what your own dragon stirs up
   (spray, a wake, leaves); and the village that grows round the meadow at the end of the story, with the friends who live there.
   Each kind of animal is one shape, made here while the page loads, and drawn many times in one call. The script only knows where an animal is and what it wants;
   legs, wings and tails are moved by the graphics chip ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, PI = Math.PI, TAU = PI * 2, SEA = 28.875, life = SPK.life = { village: 0, friends: [], quiet: 0, stats: { draws: 0, alive: 0, tris: 0 } };   // (quiet 0..1: a chapter that wants the picture for itself sends most of the animals away)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), soft = (a, b, rate, dt) => a + (b - a) * Math.min(1, rate * dt), turnTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  let dice = 20261224; const rnd = () => { dice ^= dice << 13; dice ^= dice >>> 17; dice ^= dice << 5; return (dice >>> 0) / 4294967296; }, any = (a, b) => a + (b - a) * rnd();   // (dice of our own: the same scene always gives the same picture)
  const ground = (x, z) => SPK.land.H(x, z) + 1;

  /* ================================================= shaping an animal =================================================
     It is a few soft tubes. Where they meet they melt into one another: every point is pulled onto the skin of all of them together, and faces the way that skin faces. So a leg grows out of a body without a seam */
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), FUR = 0, WET = 1, HORN = 2, EYE = 3, THIN = 4;
  function Clay(melt) { this.melt = melt; this.p = []; this.n = []; this.c = []; this.j = []; this.k = []; this.i = []; this.few = []; this.bits = []; this.soft = []; this.count = 0; }
  const NONE = [0, 0, 0, 0];
  /* P: places [x, y, z, half as wide, half as high]. o: { n: points round, m: rings, up, a and b: how much of the length is the round end, c(t, x, y, z, a): colour and stuff, j(t, x, y, z), k(t): what it hangs on, thin: something that does not melt: a fin, an ear, a wing, or a body all of one piece } */
  Clay.prototype.tube = function (P, o) {
    const n = o.n || 8, m = o.m || 8, q = P.length - 1, base = this.count, up = o.up || [0, 1, 0], R = [], S = this, row = [0, 0, 0, 0, 0], col = o.c, J = o.j, K = o.k;
    const at = t => { const x = clamp(t, 0, 1) * q, i = Math.min(q - 1, Math.floor(x)), f = x - i, g = e => P[clamp(e, 0, q)], A = g(i - 1), B = g(i), C = g(i + 1), D = g(i + 2); for (let e = 0; e < 5; e++) { const h = e === 4 && B.length < 5 ? 3 : e; row[e] = cr(A[h], B[h], C[h], D[h], f); } return row.slice(); };
    for (let k = 0; k <= m; k++) { const t = lerp(k / m, 0.5 - 0.5 * Math.cos(PI * k / m), o.a || o.b ? 0.55 : 0), r = at(t), a = o.a ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / o.a), 2))) : 1, b = o.b ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, (1 - t) / o.b), 2))) : 1; r[3] = Math.max(r[3], 0.002) * Math.min(a, b); r[4] = Math.max(r[4], 0.002) * Math.min(a, b); r.t = t; R.push(r); }
    for (let k = 0; k <= m; k++) {
      const r = R[k], b = R[Math.max(0, k - 1)], f = R[Math.min(m, k + 1)], d = v3.norm([f[0] - b[0], f[1] - b[1], f[2] - b[2]]), s = v3.norm(v3.cross(d, up)), u = v3.cross(s, d); r.s = s; r.u = u;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a) * r[3], e = Math.sin(a) * r[4], x = r[0] + s[0] * c + u[0] * e, y = r[1] + s[1] * c + u[1] * e, z = r[2] + s[2] * c + u[2] * e; S.p.push(x, y, z); S.n.push(0, 0, 0); const h = typeof col === 'function' ? col(r.t, x, y, z, a) : col; S.c.push(h[0], h[1], h[2], h[3] || 0); const g = J ? J(r.t, x, y, z) : NONE, w = K ? K(r.t, x, y, z) : NONE; S.j.push(g[0], g[1] || 0, g[2] || 0, g[3] || 0); S.k.push(w[0], w[1] || 0, w[2] || 0, w[3] || 0); S.soft.push(o.thin ? 0 : 1); S.count++; }
    }
    /* seen from outside, corners have to go round to the left. Which way this tube goes round is tried out in its middle */
    const id = (k, i) => base + k * n + i % n, h = m >> 1, A = id(h, 0) * 3, B = id(h, 1) * 3, C = id(h + 1, 0) * 3, p = this.p, e1 = [p[B] - p[A], p[B + 1] - p[A + 1], p[B + 2] - p[A + 2]], e2 = [p[C] - p[A], p[C + 1] - p[A + 1], p[C + 2] - p[A + 2]], out = v3.dot(v3.cross(e1, e2), [p[A] - R[h][0], p[A + 1] - R[h][1], p[A + 2] - R[h][2]]) > 0;
    const weave = (I, step) => { for (let k = 0; k < m; k += step) for (let i = 0; i < n; i += step) { const a = id(k, i), b = id(k, i + step), c = id(k + step, i), d = id(k + step, i + step); if (out) { if (R[k][3] > 0.003) I.push(a, b, c); if (R[k + step][3] > 0.003) I.push(b, d, c); } else { if (R[k][3] > 0.003) I.push(a, c, b); if (R[k + step][3] > 0.003) I.push(b, c, d); } } };
    weave(this.i, 1); if (m % 2 || n % 2 || o.fine) weave(o.fine === 2 ? [] : this.few, 1); else weave(this.few, 2);
    const hop = o.all ? 1 : 2; if (!o.thin) for (let k = 0; k < m; k += hop) { const a = R[k], b = R[Math.min(m, k + hop)], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; this.bits.push([a[0], a[1], a[2], x, y, z, 1 / Math.max(x * x + y * y + z * z, 1e-6), a[3], a[4], b[3], b[4], a.s[0], a.s[1], a.s[2], a.u[0], a.u[1], a.u[2]]); }
    return this;
  };
  /* both sides at once: f gets 1 and -1 */
  Clay.prototype.both = function (f) { f(1); f(-1); return this; };
  /* how far a place is outside the skin of everything together (below 0: inside) */
  Clay.prototype.skin = function (x, y, z) {
    const M = this.melt, B = this.flat || (this.flat = new Float64Array(this.bits.flat())), n = B.length; let D = 9;
    for (let i = 0; i < n; i += 17) {
      const px = x - B[i], py = y - B[i + 1], pz = z - B[i + 2]; let t = (px * B[i + 3] + py * B[i + 4] + pz * B[i + 5]) * B[i + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = px - B[i + 3] * t, qy = py - B[i + 4] * t, qz = pz - B[i + 5] * t, q2 = qx * qx + qy * qy + qz * qz, rx = Math.max(B[i + 7] + (B[i + 9] - B[i + 7]) * t, 0.01), ry = Math.max(B[i + 8] + (B[i + 10] - B[i + 8]) * t, 0.01), top = rx > ry ? rx : ry, far = D + M + top; if (far > 0 && q2 > far * far) continue;
      const low = rx < ry ? rx : ry, cs = qx * B[i + 11] + qy * B[i + 12] + qz * B[i + 13], cu = qx * B[i + 14] + qy * B[i + 15] + qz * B[i + 16], rest = Math.max(0, q2 - cs * cs - cu * cu), d = (Math.sqrt(cs * cs / (rx * rx) + cu * cu / (ry * ry) + rest / (low * low)) - 1) * low; if (d > D + M) continue; const h = Math.max(M - Math.abs(d - D), 0) / M; D = (d < D ? d : D) - h * h * M * 0.25;
    } return D;
  };
  Clay.prototype.done = function (big) {
    const p = this.p, n = this.n, I = this.i, e = 0.02 * big, g = [0, 0, 0], slope = (x, y, z) => { const a = this.skin(x + e, y - e, z - e), b = this.skin(x - e, y - e, z + e), c = this.skin(x - e, y + e, z - e), d = this.skin(x + e, y + e, z + e); g[0] = a - b - c + d; g[1] = -a - b + c + d; g[2] = -a + b - c + d; const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; };
    for (let i = 0; i < this.count; i++) if (this.soft[i]) { const o = i * 3, d = this.skin(p[o], p[o + 1], p[o + 2]); if (Math.abs(d) > this.melt * 0.7) continue; slope(p[o], p[o + 1], p[o + 2]); for (let k = 0; k < 3; k++) p[o + k] -= g[k] * d; }
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
    const N = this.count, buf = new ArrayBuffer(N * 28), F = new Float32Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf);
    for (let i = 0; i < N; i++) {
      const o = i * 3, f = i * 7, b = i * 28, q = i * 4; let ao = 1; if (this.soft[i]) { slope(p[o], p[o + 1], p[o + 2]); n[o] = g[0]; n[o + 1] = g[1]; n[o + 2] = g[2]; const h = 0.22 * big, s = this.skin(p[o] + g[0] * h, p[o + 1] + g[1] * h, p[o + 2] + g[2] * h); ao = clamp(0.45 + 0.55 * s / h, 0.35, 1); } const l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1;
      F[f] = p[o]; F[f + 1] = p[o + 1]; F[f + 2] = p[o + 2]; for (let k = 0; k < 3; k++) I8[b + 12 + k] = Math.round(n[o + k] / l * 127); I8[b + 15] = Math.round(ao * 127); for (let k = 0; k < 3; k++) U8[b + 16 + k] = 255 * Math.sqrt(clamp(this.c[q + k], 0, 1)); U8[b + 19] = this.c[q + 3] * 32; for (let k = 0; k < 4; k++) { U8[b + 20 + k] = 255 * clamp(this.j[q + k], 0, 1); U8[b + 24 + k] = 255 * clamp(this.k[q + k], 0, 1); }
    }
    return { buf, n: N, i: I, few: this.few };
  };
  const eye = (M, x, y, z, r, k, j) => M.tube([[x - r * 0.9, y, z, r], [x, y, z, r], [x + r * 0.9, y, z, r]], { n: 6, m: 4, a: 0.5, b: 0.5, c: [0.012, 0.010, 0.010, EYE], k: () => k || NONE, j: () => j || NONE, thin: true, fine: 1 });
  /* how far to the side the skin is at a height and a depth: eyes sit exactly on it */
  Clay.prototype.side = function (y, z, x) { for (let k = 0; k < 40 && this.skin(x, y, z) < 0; k++) x += 0.008; return x; };
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), a[3] || 0];

  /* ---------- the runners: legs hang on hips and knees, the neck bends, the head turns. What a point hangs on: j = [which leg (1 front left, 2 front right, 3 and 4 behind), hip, knee, neck], k = [head, ear, tail, antler] ---------- */
  const down = (hi, lo) => y => sst(hi, lo, y);
  function goat() {
    const M = new Clay(0.13), W = [0.80, 0.76, 0.68, FUR], D = [0.60, 0.53, 0.44, FUR], HOOF = [0.035, 0.030, 0.028, HORN], HO = [0.16, 0.12, 0.085, HORN], PINK = [0.62, 0.36, 0.30, THIN], coat = (t, x, y) => mix3(D, W, sst(0.75, 1.35, y));
    const neck = (t, x, y, z) => [0, 0, 0, sst(-0.42, -0.98, z) * 0.75 + 0.25 * sst(1.3, 1.9, y)], head = (t, x, y, z) => [0, 0, 0, 1], h1 = () => [1, 0, 0, 0];
    M.tube([[0, 1.18, -0.92, 0.27, 0.30], [0, 1.16, -0.60, 0.35, 0.40], [0, 1.11, -0.10, 0.40, 0.45], [0, 1.15, 0.38, 0.39, 0.43], [0, 1.22, 0.84, 0.31, 0.34]], { n: 14, m: 14, a: 0.24, b: 0.28, all: true, c: coat, j: (t, x, y, z) => [0, 0, 0, sst(-0.62, -0.95, z) * 0.25] });
    M.tube([[0, 1.18, -0.55, 0.22, 0.26], [0, 1.50, -0.78, 0.17, 0.21], [0, 1.86, -0.93, 0.155, 0.18]], { n: 10, m: 6, all: true, c: coat, j: neck });
    M.tube([[0, 1.96, -0.70, 0.17, 0.18], [0, 1.99, -0.93, 0.232, 0.230], [0, 1.91, -1.18, 0.188, 0.185], [0, 1.81, -1.42, 0.150, 0.135], [0, 1.77, -1.60, 0.128, 0.110]], { n: 12, m: 12, a: 0.20, b: 0.16, all: true, c: (t, x, y, z) => (z < -1.55 ? [0.40, 0.24, 0.20, FUR] : mix3(W, D, sst(-1.2, -1.42, z) * 0.6)), j: head, k: h1 });
    M.both(s => {
      M.tube([[s * 0.19, 1.16, -0.48, 0.15, 0.17], [s * 0.20, 0.84, -0.47, 0.105, 0.12], [s * 0.20, 0.55, -0.45, 0.068, 0.075], [s * 0.20, 0.26, -0.47, 0.050, 0.055], [s * 0.20, 0.10, -0.49, 0.060, 0.070], [s * 0.20, 0.0, -0.51, 0.074, 0.085]], { n: 6, m: 10, c: (t, x, y) => (y < 0.10 ? HOOF : coat(t, x, y)), j: (t, x, y) => [s > 0 ? 0.5 : 0.25, down(1.12, 0.86)(y), down(0.60, 0.46)(y), 0], up: [0, 0, 1], fine: 1 });
      M.tube([[s * 0.17, 1.20, 0.44, 0.17, 0.22], [s * 0.20, 0.90, 0.42, 0.125, 0.16], [s * 0.20, 0.60, 0.56, 0.070, 0.085], [s * 0.20, 0.30, 0.55, 0.050, 0.055], [s * 0.20, 0.10, 0.52, 0.060, 0.070], [s * 0.20, 0.0, 0.50, 0.074, 0.085]], { n: 6, m: 10, c: (t, x, y) => (y < 0.10 ? HOOF : coat(t, x, y)), j: (t, x, y) => [s > 0 ? 1 : 0.75, down(1.20, 0.90)(y), down(0.68, 0.50)(y), 0], up: [0, 0, 1], fine: 1 });
      M.tube([[s * 0.085, 2.10, -0.95, 0.060], [s * 0.11, 2.32, -0.90, 0.055], [s * 0.16, 2.50, -0.74, 0.044], [s * 0.22, 2.56, -0.54, 0.030], [s * 0.27, 2.52, -0.40, 0.010]], { n: 6, m: 8, b: 0.1, c: (t) => mix3(HO, [0.07, 0.055, 0.045, HORN], 0.5 + 0.5 * Math.sin(t * 40)), j: head, k: h1, thin: true, fine: 1 });
      M.tube([[s * 0.17, 2.02, -0.88, 0.050, 0.032], [s * 0.28, 1.99, -0.88, 0.095, 0.026], [s * 0.44, 1.92, -0.84, 0.080, 0.020], [s * 0.55, 1.86, -0.80, 0.020, 0.012]], { n: 6, m: 6, b: 0.1, c: (t, x, y, z, a) => (Math.sin(a) > 0.1 ? W : PINK), j: head, k: () => [1, s > 0 ? 1 : 0.5, 0, 0], thin: true, fine: 2 });
    }); { const x = M.side(2.00, -1.12, 0.1) - 0.018; M.both(s => eye(M, s * x, 2.00, -1.12, 0.066, [1, 0, 0, 0], [0, 0, 0, 1])); }
    M.tube([[0, 1.80, -1.36, 0.075], [0, 1.64, -1.40, 0.080], [0, 1.48, -1.40, 0.052], [0, 1.34, -1.36, 0.012]], { n: 6, m: 6, b: 0.1, up: [0, 0, 1], c: W, j: head, k: h1, thin: true, fine: 2 });
    M.tube([[0, 1.36, 0.70, 0.085, 0.06], [0, 1.54, 0.86, 0.095, 0.06], [0, 1.72, 0.92, 0.02, 0.02]], { n: 6, m: 5, b: 0.15, c: W, k: () => [0, 0, 1, 0], thin: true, fine: 2 });
    return Object.assign(M.done(1), { kind: 0, r: 1.7, hip: [1.08, -0.47, 1.12, 0.44], knee: [0.55, -0.45, 0.60, 0.56], neck: [1.24, -0.56, 1.92, -0.90], tail: [1.40, 0.70, 0.10, 0] });
  }
  function deer() {
    const M = new Clay(0.13), B = [0.33, 0.165, 0.075, FUR], L = [0.70, 0.56, 0.42, FUR], HOOF = [0.03, 0.026, 0.024, HORN], AN = [0.34, 0.24, 0.15, HORN], coat = (t, x, y) => mix3(L, B, sst(1.22, 1.52, y)), leg = (t, x, y) => mix3(coat(t, x, y), [0.24, 0.125, 0.065, FUR], sst(1.2, 0.9, y));
    const neck = (t, x, y, z) => [0, 0, 0, sst(1.62, 2.36, y)], head = () => [0, 0, 0, 1], h1 = () => [1, 0, 0, 0];
    M.tube([[0, 1.63, -0.95, 0.24, 0.29], [0, 1.58, -0.60, 0.30, 0.38], [0, 1.52, -0.05, 0.32, 0.38], [0, 1.56, 0.48, 0.32, 0.38], [0, 1.65, 0.94, 0.25, 0.29]], { n: 14, m: 14, a: 0.22, b: 0.26, all: true, c: coat });
    M.tube([[0, 1.62, -0.62, 0.18, 0.25], [0, 2.00, -0.86, 0.13, 0.18], [0, 2.52, -1.05, 0.115, 0.14]], { n: 10, m: 8, all: true, c: (t, x, y, z) => mix3(B, L, sst(-0.03, -0.12, z + 0.62 + (y - 1.62) * 0.55)), j: neck });
    M.tube([[0, 2.59, -0.88, 0.13, 0.14], [0, 2.61, -1.07, 0.178, 0.180], [0, 2.55, -1.29, 0.142, 0.140], [0, 2.46, -1.53, 0.100, 0.094], [0, 2.43, -1.71, 0.086, 0.076]], { n: 12, m: 12, a: 0.20, b: 0.16, all: true, c: (t, x, y, z) => (z < -1.66 ? [0.02, 0.017, 0.016, HORN] : y < 2.44 ? L : B), j: head, k: h1 });
    M.both(s => {
      M.tube([[s * 0.16, 1.60, -0.54, 0.13, 0.17], [s * 0.17, 1.22, -0.55, 0.085, 0.10], [s * 0.17, 0.78, -0.52, 0.050, 0.055], [s * 0.17, 0.36, -0.54, 0.036, 0.038], [s * 0.17, 0.13, -0.56, 0.044, 0.05], [s * 0.17, 0.0, -0.58, 0.055, 0.066]], { n: 6, m: 10, c: (t, x, y) => (y < 0.12 ? HOOF : leg(t, x, y)), j: (t, x, y) => [s > 0 ? 0.5 : 0.25, down(1.55, 1.22)(y), down(0.85, 0.68)(y), 0], up: [0, 0, 1], fine: 1 });
      M.tube([[s * 0.14, 1.62, 0.52, 0.16, 0.24], [s * 0.17, 1.24, 0.52, 0.105, 0.15], [s * 0.17, 0.84, 0.72, 0.052, 0.065], [s * 0.17, 0.40, 0.68, 0.038, 0.042], [s * 0.17, 0.13, 0.64, 0.044, 0.05], [s * 0.17, 0.0, 0.62, 0.055, 0.066]], { n: 6, m: 10, c: (t, x, y) => (y < 0.12 ? HOOF : leg(t, x, y)), j: (t, x, y) => [s > 0 ? 1 : 0.75, down(1.62, 1.26)(y), down(0.94, 0.72)(y), 0], up: [0, 0, 1], fine: 1 });
      M.tube([[s * 0.10, 2.66, -1.00, 0.045, 0.030], [s * 0.24, 2.76, -0.97, 0.105, 0.026], [s * 0.40, 2.84, -0.94, 0.085, 0.020], [s * 0.52, 2.88, -0.92, 0.015, 0.010]], { n: 6, m: 6, b: 0.1, c: (t, x, y, z, a) => (Math.sin(a) > 0.1 ? B : [0.70, 0.46, 0.38, THIN]), j: head, k: () => [1, s > 0 ? 1 : 0.5, 0, 0], thin: true, fine: 2 });
      /* antlers: one beam, three points. They are there on every one, but shrink to nothing on those that have none */
      const an = (P, r) => M.tube(P.map((p, i) => [s * p[0], p[1], p[2], r * (1 - 0.75 * i / (P.length - 1))]), { n: 5, m: 6, b: 0.12, c: (t) => mix3(AN, [0.62, 0.50, 0.36, HORN], t), j: head, k: () => [1, 0, 0, 1], thin: true, fine: 2 });
      an([[0.07, 2.72, -1.02], [0.20, 3.00, -0.90], [0.42, 3.26, -0.82], [0.50, 3.62, -0.96]], 0.046); an([[0.12, 2.86, -0.96], [0.14, 3.02, -1.16], [0.16, 3.22, -1.26]], 0.034); an([[0.32, 3.14, -0.86], [0.24, 3.36, -0.86], [0.22, 3.58, -0.92]], 0.034); an([[0.44, 3.30, -0.84], [0.62, 3.44, -0.74], [0.70, 3.62, -0.74]], 0.030);
    });
    { const x = M.side(2.61, -1.235, 0.08) - 0.016; M.both(s => eye(M, s * x, 2.61, -1.235, 0.060, [1, 0, 0, 0], [0, 0, 0, 1])); }
    M.tube([[0, 1.72, 0.80, 0.08, 0.05], [0, 1.66, 0.96, 0.10, 0.05], [0, 1.52, 1.02, 0.02, 0.02]], { n: 6, m: 5, b: 0.15, c: (t, x, y, z, a) => (Math.sin(a) > 0.2 ? B : [0.9, 0.88, 0.84, FUR]), k: () => [0, 0, 1, 0], thin: true, fine: 2 });
    return Object.assign(M.done(1), { kind: 0, r: 2.3, hip: [1.50, -0.54, 1.52, 0.52], knee: [0.78, -0.52, 0.84, 0.72], neck: [1.70, -0.62, 2.54, -0.98], tail: [1.72, 0.80, 1, 0] });
  }

  /* ---------- the swimmers: the whole body bends. j = [flipper, 0, 0, 0] ---------- */
  const fin = (M, P, col, o) => M.tube(P, Object.assign({ n: 8, m: 7, b: 0.10, thin: true, c: col, fine: 1 }, o));
  function dolphin() {
    const M = new Clay(0.10), BK = [0.022, 0.040, 0.066, WET], SD = [0.095, 0.155, 0.215, WET], BL = [0.80, 0.84, 0.86, WET], skinOf = (t, x, y, z) => { const h = y + 0.10 * Math.sin(z * 1.7 + 0.6); return h > 0.14 ? mix3(SD, BK, sst(0.14, 0.32, h)) : mix3(BL, SD, sst(-0.20, -0.02, h)); };
    M.tube([[0, -0.10, -2.42, 0.06, 0.05], [0, -0.09, -2.22, 0.105, 0.085], [0, -0.05, -1.98, 0.13, 0.115], [0, 0.06, -1.72, 0.29, 0.30], [0, 0.06, -1.30, 0.43, 0.45], [0, 0.03, -0.60, 0.52, 0.55], [0, 0.02, 0.10, 0.47, 0.52], [0, 0.03, 0.85, 0.31, 0.37], [0, 0.03, 1.55, 0.155, 0.21], [0, 0.02, 2.05, 0.075, 0.12], [0, 0.02, 2.38, 0.05, 0.05]], { n: 14, m: 24, a: 0.035, b: 0.03, thin: true, c: skinOf });
    fin(M, [[0, 0.36, -0.02, 0.36, 0.055], [0, 0.72, 0.20, 0.24, 0.040], [0, 0.98, 0.44, 0.11, 0.025], [0, 1.08, 0.62, 0.02, 0.012]], BK, { up: [1, 0, 0] });
    M.both(s => {
      fin(M, [[s * 0.38, -0.16, -0.95, 0.20, 0.055], [s * 0.66, -0.34, -0.76, 0.17, 0.042], [s * 0.92, -0.52, -0.48, 0.10, 0.028], [s * 1.02, -0.58, -0.30, 0.02, 0.012]], SD, { j: t => [t * (s > 0 ? 1 : 1), 0, 0, 0] });
      fin(M, [[s * 0.02, 0.02, 2.24, 0.17, 0.045], [s * 0.36, 0.02, 2.40, 0.17, 0.036], [s * 0.66, 0.02, 2.62, 0.09, 0.022], [s * 0.78, 0.02, 2.76, 0.02, 0.010]], BK);
      eye(M, s * 0.325, 0.03, -1.60, 0.040);
    });
    return Object.assign(M.done(1), { kind: 1, r: 2.9, hip: [4.9, -2.42, 0, 0], knee: [-0.3, -0.8, 0, 0], neck: NONE, tail: NONE });
  }
  function whale() {
    const M = new Clay(0.22), BK = [0.030, 0.043, 0.062, WET], SD = [0.060, 0.082, 0.108, WET], BL = [0.78, 0.82, 0.84, WET];
    M.tube([[0, -0.15, -6.70, 0.55, 0.28], [0, -0.10, -6.10, 1.00, 0.66], [0, 0.0, -5.0, 1.42, 1.16], [0, 0.0, -3.6, 1.66, 1.56], [0, 0.0, -1.8, 1.66, 1.66], [0, 0.05, 0.2, 1.40, 1.44], [0, 0.12, 2.2, 0.95, 1.05], [0, 0.18, 4.0, 0.52, 0.66], [0, 0.20, 5.5, 0.25, 0.38], [0, 0.20, 6.5, 0.14, 0.16]], { n: 18, m: 26, a: 0.05, b: 0.03, thin: true, c: (t, x, y, z) => { const h = y + 0.25 * Math.sin(z * 0.9) - 0.5 * sst(-2, 2.5, z) + 0.35 * sst(-5.4, -6.6, z); return h < -0.30 ? mix3(BL, SD, sst(-0.75, -0.30, h)) : mix3(SD, BK, sst(-0.30, 0.5, h)); } });
    fin(M, [[0, 1.10, 1.55, 0.50, 0.13], [0, 1.42, 1.95, 0.30, 0.09], [0, 1.58, 2.35, 0.06, 0.03]], BK, { up: [1, 0, 0], m: 5 });
    const pale = (t, x, y, z, a) => (Math.sin(a) < 0.0 ? mix3(BL, SD, 0.12 + 0.5 * sst(0.4, 0.0, t)) : mix3(BK, BL, 0.35 * sst(0.55, 1, t)));
    M.both(s => {
      fin(M, [[s * 1.25, -0.62, -3.55, 0.62, 0.17], [s * 2.35, -1.10, -2.95, 0.56, 0.13], [s * 3.45, -1.62, -2.05, 0.40, 0.09], [s * 4.20, -1.95, -1.10, 0.10, 0.04]], pale, { j: t => [t, 0, 0, 0], m: 9 });
      fin(M, [[s * 0.05, 0.20, 6.30, 0.46, 0.12], [s * 0.95, 0.20, 6.62, 0.58, 0.10], [s * 1.95, 0.20, 7.15, 0.40, 0.07], [s * 2.62, 0.20, 7.78, 0.05, 0.03]], (t, x, y, z, a) => (Math.sin(a) < 0 ? mix3(BL, BK, sst(0.62, 0.95, t)) : BK), { m: 9 });
      eye(M, s * 1.36, -0.28, -4.75, 0.13);
    });
    return Object.assign(M.done(2.4), { kind: 1, r: 8.2, hip: [13.6, -6.7, 0, 0], knee: [-0.8, -3.2, 0, 0], neck: NONE, tail: NONE });
  }
  function fish() {
    const M = new Clay(0.05), BK = [0.05, 0.19, 0.30, WET], SV = [0.62, 0.74, 0.80, WET];
    M.tube([[0, 0, -0.62, 0.03, 0.04], [0, 0, -0.42, 0.10, 0.16], [0, 0, -0.10, 0.13, 0.22], [0, 0, 0.25, 0.08, 0.14], [0, 0, 0.50, 0.03, 0.05]], { n: 8, m: 8, a: 0.1, b: 0.05, thin: true, c: (t, x, y) => mix3(SV, BK, sst(-0.02, 0.08, y)) });
    for (const s of [1, -1]) fin(M, [[0, s * 0.02, 0.44, 0.05, 0.015], [0, s * 0.17, 0.60, 0.07, 0.012], [0, s * 0.30, 0.76, 0.015, 0.006]], BK, { up: [1, 0, 0], m: 4, n: 6 }); fin(M, [[0, 0.17, -0.12, 0.10, 0.015], [0, 0.33, 0.04, 0.04, 0.008]], BK, { up: [1, 0, 0], m: 3, n: 6 }); M.both(s => eye(M, s * 0.085, 0.045, -0.45, 0.028));
    return Object.assign(M.done(0.4), { kind: 1, r: 0.9, hip: [1.3, -0.62, 1, 0], knee: NONE, neck: NONE, tail: NONE });
  }

  /* ---------- those with wings. j = [1 on a wing, how far out 0..1, 0, 0] ---------- */
  function gull() {
    const M = new Clay(0.05), W = [0.86, 0.87, 0.88, FUR], G = [0.30, 0.35, 0.41, FUR], BL = [0.030, 0.032, 0.036, FUR], YE = [0.86, 0.42, 0.045, HORN];
    M.tube([[0, 0.045, -0.50, 0.050, 0.05], [0, 0.060, -0.40, 0.088, 0.092], [0, 0.030, -0.27, 0.090, 0.095], [0, 0, -0.08, 0.135, 0.130], [0, 0, 0.14, 0.120, 0.105], [0, 0.015, 0.38, 0.060, 0.045]], { n: 8, m: 12, a: 0.09, b: 0.06, thin: true, c: (t, x, y, z) => (y > 0.06 && z > -0.2 ? G : W) });
    M.tube([[0, 0.040, -0.47, 0.030, 0.032], [0, 0.030, -0.57, 0.024, 0.026], [0, 0.010, -0.66, 0.006, 0.010]], { n: 6, m: 4, b: 0.1, c: YE, thin: true, fine: 1 });
    M.tube([[0, 0.02, 0.30, 0.07, 0.022], [0, 0.02, 0.48, 0.13, 0.016], [0, 0.02, 0.64, 0.16, 0.010], [0, 0.02, 0.68, 0.10, 0.006]], { n: 6, m: 5, c: W, thin: true, fine: 1 });
    M.both(s => {
      M.tube([[s * 0.06, 0.055, -0.04, 0.17, 0.026], [s * 0.34, 0.075, -0.08, 0.165, 0.022], [s * 0.66, 0.075, -0.10, 0.145, 0.018], [s * 0.98, 0.065, 0.00, 0.110, 0.014], [s * 1.26, 0.050, 0.16, 0.060, 0.010], [s * 1.44, 0.045, 0.30, 0.012, 0.006]], { n: 6, m: 10, b: 0.05, c: (t, x, y, z, a) => (Math.abs(x) > 1.16 ? BL : Math.sin(a) > 0 ? G : W), j: (t, x) => [1, clamp(Math.abs(x) / 1.44, 0, 1), 0, 0], thin: true, fine: 1 });
      eye(M, s * 0.078, 0.085, -0.43, 0.017); M.tube([[s * 0.05, -0.09, 0.06, 0.014], [s * 0.05, -0.20, 0.05, 0.012], [s * 0.05, -0.28, 0.03, 0.022]], { n: 4, m: 3, c: YE, thin: true, fine: 2, up: [0, 0, 1], j: () => [0, 0, 1, 0] });
    });
    return Object.assign(M.done(0.45), { kind: 2, r: 1.5, hip: [0.08, 0.62, 0.30, 0], knee: NONE, neck: NONE, tail: NONE });
  }
  /* a butterfly: four thin wings, each a fan of points inside its outline. Colours: the wing itself is white here and takes the colour of each butterfly; the rim is dark, with a row of light dots */
  function butterfly() {
    const M = new Clay(0.02), K = [0.02, 0.016, 0.018, FUR], RIM = [0.022, 0.016, 0.018, THIN], IN = [1, 1, 1, THIN], DOT = [0.95, 0.92, 0.85, THIN]; M.tube([[0, 0, -0.17, 0.014], [0, 0, -0.10, 0.026], [0, 0, 0.02, 0.022], [0, 0, 0.20, 0.010]], { n: 5, m: 6, a: 0.1, b: 0.1, c: K, thin: true, fine: 1 });
    const wing = (s, Q, c0) => { const O = []; for (let i = 0; i < Q.length; i++) for (const f of [0, 0.5]) { const g = k => Q[(i + k + Q.length) % Q.length]; O.push([cr(g(-1)[0], g(0)[0], g(1)[0], g(2)[0], f), cr(g(-1)[1], g(0)[1], g(1)[1], g(2)[1], f), f ? Math.min(g(0)[2], g(1)[2]) : g(0)[2]]); } const b = M.count, n = O.length, put = (x, z, col, lit) => { M.p.push(s * x, 0.004, z); M.n.push(0, 0, 0); M.c.push(col[0], col[1], col[2], col[3]); M.j.push(1, clamp(x / 0.5, 0, 1), 0, 0); M.k.push(lit, 0, 0, 0); M.soft.push(0); M.count++; };
      put(c0[0], c0[1], IN, 1); for (const q of [0.62, 0.78, 0.86, 1]) O.forEach((o, i) => put(c0[0] + (o[0] - c0[0]) * q, c0[1] + (o[1] - c0[1]) * q, q < 0.7 ? IN : q < 0.8 ? (o[2] ? IN : RIM) : q < 0.9 && i % 2 && o[2] ? DOT : RIM, q < 0.8 ? 1 : 0)); const tri = (x, y, z) => { if (s > 0) M.i.push(b + x, b + z, b + y); else M.i.push(b + x, b + y, b + z); }; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(0, 1 + i, 1 + j); for (let r = 0; r < 3; r++) { const u = 1 + r * n; tri(u + i, u + n + i, u + j); tri(u + j, u + n + i, u + n + j); } } };
    M.both(s => { wing(s, [[0.02, -0.05, 0], [0.10, -0.20, 0], [0.24, -0.33, 1], [0.40, -0.40, 1], [0.50, -0.37, 1], [0.51, -0.26, 1], [0.44, -0.13, 1], [0.34, -0.03, 1], [0.16, 0.02, 0], [0.02, 0.01, 0]], [0.16, -0.13]); wing(s, [[0.02, 0.00, 0], [0.16, -0.01, 0], [0.32, 0.04, 1], [0.39, 0.14, 1], [0.36, 0.26, 1], [0.26, 0.35, 1], [0.17, 0.33, 1], [0.09, 0.22, 1], [0.02, 0.08, 0]], [0.15, 0.12]); });
    M.few = M.i.slice(); return Object.assign(M.done(0.2), { kind: 2, r: 0.6, hip: [0.015, 9, 0.01, 1], knee: NONE, neck: NONE, tail: NONE });
  }

  /* ================================================= the animals on the graphics chip =================================================
     For each animal the script tells: aI place and size; aT which way it looks, nose up, leaning, and how far its beat has come (0..1 round); aU and aV what it is doing just now (see below) */
  const ANIMAL_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aJ; layout(location=4) in vec4 aK; layout(location=5) in vec4 aI; layout(location=6) in vec4 aT; layout(location=7) in vec4 aU; layout(location=8) in vec4 aV;
  uniform float uKind; uniform vec4 uHip, uKnee, uNeck, uTail; vec3 p, n;
  void tip(vec2 at, float a) { float c = cos(a), s = sin(a); vec2 q = p.yz - at; p.yz = at + vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }   // a turn about an axis from side to side: a foot goes forwards, a nose goes up
  void spin(vec2 at, float a) { float c = cos(a), s = sin(a); vec2 q = p.xz - at; p.xz = at + vec2(q.x * c + q.y * s, -q.x * s + q.y * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); }
  /* aU: how far it steps, how much it gallops, neck, head up. aV: head to the side, how young, antlers, its own number */
  void runner() {
    float leg = floor(aJ.x * 4.0 + 0.5), young = aV.y; if (leg > 0.5) {
      float hind = step(2.5, leg), left = step(0.5, mod(leg + hind, 2.0)), g = aU.y, w = aT.w * 6.28319, ph = w + mix(hind * 1.57 + left * 3.14159, hind * 2.5 + left * 0.45, g), sw = aU.x * mix(0.50, 0.95, g), k = max(0.0, cos(ph + mix(0.3, 0.1, g))) * aU.x * mix(0.9, 1.5, g);
      tip(mix(uKnee.xy, uKnee.zw, hind), aJ.z * mix(-k, k * 0.9, hind)); tip(mix(uHip.xy, uHip.zw, hind), aJ.y * (sin(ph) * sw + mix(0.55, -0.45, hind) * k * 0.55)); }
    if (aK.w > 0.5) { vec3 o = vec3(sign(p.x) * 0.1, uNeck.z + 0.1, uNeck.w); p = mix(o, p, aV.z); }
    if (aK.y > 0.01) { float s = sign(p.x), f = 0.25 * sin(uTime * 1.3 + aV.w * 40.0 + s) * step(0.93, sin(uTime * 0.7 + aV.w * 17.0 + s * 2.0)) - aU.z * 0.25; vec2 q = p.xy - vec2(s * 0.14, uNeck.z); p.xy = vec2(s * 0.14, uNeck.z) + vec2(q.x * cos(f) - s * q.y * sin(f), q.y * cos(f) + s * q.x * sin(f)); }
    if (aK.z > 0.01) { float a = 0.55 * sin(uTime * 13.0 + aV.w * 30.0) * smoothstep(0.2, 0.7, sin(uTime * 0.9 + aV.w * 23.0)) * p.y; p.x += (p.y - uTail.x) * a * 1.4; p.y += aU.y * 0.12 * uTail.z; }
    if (aK.x > 0.01) { p = vec3(0.0, uNeck.z, uNeck.w) + (p - vec3(0.0, uNeck.z, uNeck.w)) * (1.0 + 0.42 * young); spin(vec2(0.0, uNeck.w), aV.x * 0.62 * aK.x); tip(uNeck.zw, aU.w * aK.x); }
    if (aJ.w > 0.01) { spin(vec2(0.0, uNeck.y), aV.x * 0.38 * aJ.w); tip(uNeck.xy, aU.z * aJ.w); }
  }
  /* aU: how strongly the tail beats, how much the body is bent (one over the radius), flippers, water on its back. aV: a tint, and whether it is the calf */
  void swimmer() {
    float s = clamp((p.z - uHip.y) / uHip.x, 0.0, 1.0), a = aU.x * (0.06 + 0.94 * s * s) * uHip.x * 0.11, ph = aT.w * 6.28319 - s * 3.4, w = a * sin(ph), t = a * cos(ph) * -3.4 / uHip.x + aU.x * 0.21 * s * sin(ph);
    if (aJ.x > 0.01) { float f = aU.z * aJ.x, o = sign(p.x) * uKnee.x * -1.4; p.y -= sin(f) * aJ.x * uHip.x * 0.24; p.x *= 1.0 - 0.45 * f * f * aJ.x; p.z += abs(f) * 0.25 * aJ.x; }
    if (uHip.z > 0.5) { p.x += w; n.z -= n.x * t; } else { p.y += w; n.z -= n.y * t; }
    float d = p.z, k = aU.y; if (abs(k) > 0.0005) { float th = k * d, c = cos(th), e = sin(th); p.yz = vec2((1.0 - c) / k + p.y * c, e / k - p.y * e); n.yz = vec2(n.y * c + n.z * e, -n.y * e + n.z * c); }
  }
  /* aU: wings held up, how far they beat, how much the outer half hangs, folded (sitting). aV: its colour (butterflies), and 1 for legs that are tucked up */
  void flier() {
    if (aJ.x > 0.5) { float s = sign(p.x), x = abs(p.x) - uHip.x, el = uHip.y - uHip.x, b = aT.w * 6.28319, f = aU.x + aU.y * sin(b), g = f - aU.z + aU.y * 0.75 * sin(b - 1.2), fold = aU.w, e = min(x, el), o = max(x - el, 0.0), y = p.y; if (uHip.w > 0.5) g = f;
      vec2 q = vec2(cos(f), sin(f)) * e + vec2(cos(g), sin(g)) * o, m = vec2(-sin(o > 0.0 ? g : f), cos(o > 0.0 ? g : f)) * y; float back = x * 0.42 * fold; q = mix(q, vec2(0.05 + 0.02 * x, 0.03 + 0.03 * x), uHip.w > 0.5 ? 0.0 : fold); p = vec3(s * (uHip.x + q.x + m.x * (1.0 - fold)), q.y + m.y, p.z * (1.0 - 0.45 * fold * step(uHip.w, 0.5)) + (uHip.w > 0.5 ? 0.0 : back)); float r = o > 0.0 ? g : f; r *= 1.0 - fold * step(uHip.w, 0.5); n.xy = vec2(n.x * cos(r) - s * n.y * sin(r), n.y * cos(r) + s * n.x * sin(r)); }
    else if (aJ.z > 0.5) p.y = mix(p.y, -0.08, aV.w);
  }
  out vec3 vRp, vN, vO; out vec4 vC, vT;
  void main() {
    p = aP; n = aN.xyz; vO = aP; if (uKind < 0.5) runner(); else if (uKind < 1.5) swimmer(); else flier();
    float cy = cos(aT.x), sy = sin(aT.x), cp = cos(aT.y), sp = sin(aT.y), cr = cos(aT.z), sr = sin(aT.z); p *= aI.w;
    p.xy = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr); n.xy = vec2(n.x * cr - n.y * sr, n.x * sr + n.y * cr); p.yz = vec2(p.y * cp - p.z * sp, p.y * sp + p.z * cp); n.yz = vec2(n.y * cp - n.z * sp, n.y * sp + n.z * cp); p.xz = vec2(p.x * cy + p.z * sy, -p.x * sy + p.z * cy); n.xz = vec2(n.x * cy + n.z * sy, -n.x * sy + n.z * cy);
    vRp = aI.xyz - uCam + p; vN = n; vC = aC; vT = vec4(aN.w, aV.w, uKind > 0.5 && uKind < 1.5 ? step(9.0, uHip.x) : 0.0, uKind < 0.5 ? aV.y * uTail.z : 0.0); if (uKind > 1.5 && uHip.w > 0.5) vC.rgb = mix(vC.rgb, sqrt(aV.rgb), aK.x); else if (uKind < 0.5) vC.rgb *= mix(vec3(1.0), sqrt(vec3(0.42, 0.27, 0.16)), uTail.z < 0.5 ? smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(aP.z * 3.3 + aV.w * 31.0) * sin(aP.y * 3.7 + aV.w * 57.0 + aP.x)) * step(0.45, fract(aV.w * 7.3)) * (1.0 - step(1.5, floor(aC.a * 7.97 + 0.5))) : 0.0);
    gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const ANIMAL_FS = `in vec3 vRp, vN, vO; in vec4 vC, vT; out vec4 outColor; uniform float uKind;
  void main() {
    float m = floor(vC.a * 7.97 + 0.5), rough = 0.92, f0 = 0.025, d = length(vRp); vec3 n = normalize(vN), v = -vRp / max(d, 0.001), a = vC.rgb * vC.rgb, glow = vec3(0.0); if (m > 3.5 && dot(n, v) < 0.0) n = -n;
    if (m > 0.5 && m < 1.5) { rough = 0.30; f0 = 0.035; } else if (m > 1.5 && m < 2.5) { rough = 0.5; f0 = 0.04; } else if (m > 2.5 && m < 3.5) { rough = 0.10; f0 = 0.05; glow = vec3(0.9) * uHor * step(0.86, dot(reflect(-v, n), normalize(uSun + vec3(0.0, 0.8, 0.0)))); }
    if (vT.w > 0.5 && m < 0.5 && vO.y > 1.52 && vO.z > -0.75) { vec2 q = vec2(vO.z * 5.6, vO.y * 5.6 + abs(vO.x) * 4.4), i = floor(q); vec2 o = 0.5 + 0.24 * sin(vec2(dot(i, vec2(12.9, 78.2)), dot(i, vec2(39.3, 11.1)))); a = mix(a, vec3(0.80, 0.74, 0.64), smoothstep(0.27, 0.17, length(fract(q) - o))); }   // (a fawn has white spots)
    if (vT.z > 0.5 && vO.y < -0.10 && vO.z < 0.8 && vO.z > -6.3 && abs(vO.x) < 1.6) { float g = atan(vO.x, -vO.y + 0.01) * 15.0, w = fwidth(g); a *= 1.0 - 0.72 * smoothstep(0.30 + w, 0.12, abs(fract(g) - 0.5)) * smoothstep(0.8, 0.3, w) * smoothstep(-0.10, -0.45, vO.y) * smoothstep(0.8, -0.8, vO.z); }   // (the folds in a whale's throat)
    float sh = shadowAt(vRp, n), nv = max(dot(n, v), 0.0); vec3 c = lit(a, n, v, vRp, rough, f0, vT.x, sh);
    if (m < 0.5) c += a * (uSunCol * sh * 0.10 + uHor * 0.35) * (1.0 - nv) * (1.0 - nv) * (1.0 - nv);   // (light caught in soft hair and feathers)
    else if (m > 3.5) c += a * uSunCol * sh * 0.55 * max(dot(-n, uSun), 0.0);   // (and light that shines through ears and thin wings)
    outColor = vec4(finish(air(c + glow, vRp)), 1.0);
  }`;
  const SHADE_FS = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';

  const PER = 16, ROOM = 176, HERD = {}, order = []; let animalP = null, animalS = null, instB = [], turn = 0, loading = false; const AD = new Float32Array(ROOM * PER);
  /* a kind of animal: its shape, and room for so many of them in the list for the chip */
  function species(name, shape, most, far, both) {
    const from = order.length ? order[order.length - 1].from + order[order.length - 1].most : 0, S = HERD[name] = { shape, name, most, from, far, both, n: 0, near: 1e9, kind: shape.kind, r: shape.r, hip: shape.hip, knee: shape.knee, neck: shape.neck, tail: shape.tail, all: shape.i.length, few: shape.few.length, va: [], shade: shape.kind === 0 };
    const vb = gl.createBuffer(), ib = gl.createBuffer(), I = new Uint16Array(shape.i.length + shape.few.length); I.set(shape.i); I.set(shape.few, shape.i.length); if (from + most > ROOM) throw new Error('too many animals');
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, shape.buf, gl.STATIC_DRAW);
    for (let k = 0; k < 3; k++) {
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); const at = (l, s, t, o, nrm) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, t, nrm, 28, o); }; at(0, 3, gl.FLOAT, 0, false); at(1, 4, gl.BYTE, 12, true); at(2, 4, gl.UNSIGNED_BYTE, 16, true); at(3, 4, gl.UNSIGNED_BYTE, 20, true); at(4, 4, gl.UNSIGNED_BYTE, 24, true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!k) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, instB[k]); for (let e = 0; e < 4; e++) { gl.enableVertexAttribArray(5 + e); gl.vertexAttribPointer(5 + e, 4, gl.FLOAT, false, PER * 4, from * PER * 4 + e * 16); gl.vertexAttribDivisor(5 + e, 1); } S.va.push(v);
    }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); order.push(S); life.stats[name] = shape.i.length / 3; return S;
  }
  /* is a ball in the picture? (asked relative to the camera; far: how far away it is still worth drawing) */
  const planes = new Float32Array(24); let camX = 0, camY = 0, camZ = 0;
  function seen(x, y, z, r, far) { const X = x - camX, Y = y - camY, Z = z - camZ; if (X * X + Y * Y + Z * Z > far * far) return false; for (let p = 0; p < 24; p += 4) if (planes[p] * X + planes[p + 1] * Y + planes[p + 2] * Z + planes[p + 3] < -r * PL[p >> 2]) return false; return true; } const PL = new Float32Array(6);
  /* one animal into the list, if it can be seen */
  function show(S, x, y, z, size, yaw, pitch, roll, beat, a, b, c, d, e, f, g, h) {
    if (S.n >= S.most || !seen(x, y, z, S.r * size, S.far)) return false; const o = (S.from + S.n++) * PER; AD[o] = x; AD[o + 1] = y; AD[o + 2] = z; AD[o + 3] = size; AD[o + 4] = yaw; AD[o + 5] = pitch; AD[o + 6] = roll; AD[o + 7] = beat; AD[o + 8] = a; AD[o + 9] = b; AD[o + 10] = c; AD[o + 11] = d; AD[o + 12] = e; AD[o + 13] = f; AD[o + 14] = g; AD[o + 15] = h;
    const q = Math.hypot(x - camX, y - camY, z - camZ) / size; if (q < S.near) S.near = q; return true;
  }
  function drawAnimals() {
    const sh = SPK.pass === 'shadow'; let P = null, n = 0; for (const S of order) {
      if (!S.n || (sh && !loading && (!S.shade || S.near > SPK.reach + 20))) continue; if (!P) { P = sh ? animalS : animalP; SPK.use(P); } gl.uniform1f(P.u('uKind'), S.kind); gl.uniform4fv(P.u('uHip'), S.hip); gl.uniform4fv(P.u('uKnee'), S.knee); gl.uniform4fv(P.u('uNeck'), S.neck); gl.uniform4fv(P.u('uTail'), S.tail);
      if (S.both) gl.disable(gl.CULL_FACE); const few = S.near > S.r * (SPK.Q.grass < 0.3 ? 9 : 17); gl.bindVertexArray(S.va[turn]); gl.drawElementsInstanced(gl.TRIANGLES, few ? S.few : S.all, gl.UNSIGNED_SHORT, few ? S.all * 2 : 0, S.n); if (S.both) gl.enable(gl.CULL_FACE); n++; if (!sh) life.stats.tris += (few ? S.few : S.all) / 3 * S.n;
    } if (P) gl.bindVertexArray(null); if (!sh) life.stats.draws += n;
  }

  /* ================================================= what floats, falls and lies on the water =================================================
     Little soft pictures. Each is told only once where and how it begins; how it flies, turns, grows and fades is worked out by the graphics chip from its age */
  const MIST = 0, DROP = 1, LEAF = 2, FEATHER = 3, HALO = 4, FLY = 5, BOW = 7, RING = 10, FOAM = 11, DARK = 12;
  /* haze and film, as in core.js, but worked out at the corners only */
  const AIR = `vec3 skyC(vec3 d) { float e = max(d.y, 0.0), s = max(dot(d, uSun), 0.0); return mix(uHor, uZen, pow(smoothstep(0.0, 0.75, e), 0.62)) + uSunCol * (0.020 * pow(s, 6.0) + 0.055 * pow(s, 48.0)) * (0.35 + 0.65 * exp(-e * 3.0)); }
  vec4 haze(vec3 rp) { float d = length(rp), dy = rp.y, thin = abs(dy * uAir.y) < 0.001 ? 1.0 : (1.0 - exp(-dy * uAir.y)) / (dy * uAir.y); vec3 w = rp / max(d, 0.001); float f = 1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x * exp(-max(uCam.y - 48.0, 0.0) * uAir.y) * thin); return vec4(skyC(normalize(vec3(w.x, max(w.y, 0.03), w.z))), min(f, uAir.w)); }
  vec3 film(vec3 c) { c *= uExpo; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }`;
  /* aA: where it begins, when. aB: how fast it sets off, how long it lasts (below 0: again and again). aC: size at first and at last, what it is, its own number. aD: colour, how dense */
  const AIR_VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; layout(location=4) in vec4 aD; uniform vec3 uRt, uUp; uniform vec2 uHome; out vec2 vQ, vO; out vec4 vA, vB; ${AIR}
  void main() {
    float life = abs(aB.w), t = uTime - aA.w, k = aC.z, sd = aC.w, turn = 0.0; if (aB.w < 0.0) { turn = floor(t / life); t -= turn * life; sd = fract(sd + turn * 0.381); } float u = t / life; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vO = vec2(0.0); vA = vB = vec4(0.0); if (u < 0.0 || u > 1.0) return;
    float s = mix(aC.x, aC.y, k < 0.5 ? 1.0 - (1.0 - u) * (1.0 - u) : k > 9.5 ? sqrt(u) : u), q, a = aD.a, cover = 1.0; vec3 c = aA.xyz, v = aB.xyz, C = aD.rgb, p; vec2 e = vec2(1.0, 0.0);
    if (k < 0.5) { q = (1.0 - exp(-1.5 * t)) / 1.5; c += v * q + vec3(0.0, 0.30 * t, 0.0); if (aB.w < 0.0) c.xz += (vec2(fract(sd * 7.7), fract(sd * 13.3)) - 0.5) * aC.x * 3.0; }
    else if (k < 1.5) { c += v * t; c.y -= 10.5 * t * t; v.y -= 21.0 * t; a *= step(${SEA.toFixed(3)}, c.y); }
    else if (k < 3.5) { q = (1.0 - exp(-1.5 * t)) / 1.5; c += v * q; c.y -= (k < 2.5 ? 1.5 : 0.75) * (t - q); c.xz += vec2(sin(t * 2.3 + sd * 40.0), cos(t * 1.9 + sd * 23.0)) * (0.55 - 0.55 * exp(-t)); }
    else if (k < 4.5) a *= uHome.x * step(v.x * 0.77 + 0.10, uHome.y);
    else if (k < 5.5) { float w = uTime * 0.8 + sd * 90.0; c += vec3(sin(w * 0.43) * 1.7 + sin(w * 1.13 + 1.0) * 0.5, sin(w * 0.61 + 2.0) * 0.55 + sin(w * 1.7) * 0.2, cos(w * 0.37 + 0.6) * 1.7 + cos(w * 1.21) * 0.5); a *= smoothstep(-0.15, 0.75, sin(w * 1.9 + 3.0 * sin(w * 0.23))); }
    vec3 rp = c - uCam; float d = max(length(rp), 0.01); vec3 f = rp / d, amb = mix(uHor, uZen, 0.45) * 0.95 + uGnd * 0.3; vec4 hz = haze(rp); vec3 H = film(hz.rgb);
    if (k > 9.5) { float cs = cos(sd * 6.28319), sn = sin(sd * 6.28319); vec2 g = k > 11.5 ? normalize(v.xz + 0.0001) : vec2(cs, sn); if (k < 11.5) c.xz += v.xz * t; p = c - uCam + vec3(g.x * aQ.x - g.y * aQ.y * (k > 11.5 ? 0.30 : 1.0), 0.0, g.y * aQ.x + g.x * aQ.y * (k > 11.5 ? 0.30 : 1.0)) * s; vec3 w = uCam + p; vO = w.xz * 0.36; }   // (it lies on the water)
    else if (k > 1.5 && k < 3.5) {   // (a leaf or a feather, tumbling)
      float w = t * mix(3.0, 7.0, fract(sd * 5.1)) * (k > 2.5 ? 0.4 : 1.0), h = sd * 50.0, cw = cos(w), sw = sin(w), ch = cos(h + w * 0.4), sh = sin(h + w * 0.4); vec3 x = vec3(ch, 0.0, sh), y = vec3(-sh * cw, sw, ch * cw), n = cross(x, y); p = rp + (x * aQ.x + y * aQ.y) * s; float l = dot(n, uSun); C *= uSunCol * (abs(l) * 0.55 + 0.45 * max(l * dot(n, f), 0.0)) + amb; }
    else if (k > 6.5 && k < 7.5) { vec2 g = normalize(rp.xz + 0.0001); p = rp + (vec3(-g.y, 0.0, g.x) * aQ.x + vec3(0.0, 1.0, 0.0) * aQ.y) * s; a *= smoothstep(8.0, 26.0, d) * smoothstep(-0.1, 0.45, -dot(normalize(uSun.xz + 0.0001), g)) * smoothstep(1.2, 3.2, uSunCol.g); }
    else { float lg = 1.0; if (k > 0.5 && k < 1.5) { vec2 w = vec2(dot(v, uRt), dot(v, uUp)); float l = length(w); if (l > 0.001) e = w / l; s *= 0.42 + 0.42 * fract(sd * 17.3); lg += min(l * 0.024 / s, 3.4); s = max(s, d * 0.0010); } vec2 w = e * aQ.x * s * lg + vec2(-e.y, e.x) * aQ.y * s; p = rp + uRt * w.x + uUp * w.y; }
    vec4 P = uVP * vec4(p, 1.0); if (k < 0.5) { vec4 z = uVP * vec4(p - f * min(s * 0.7, d * 0.5), 1.0); if (P.w > 0.1 && z.w > 0.1) P.z = z.z / z.w * P.w; } gl_Position = P; vQ = aQ;
    if (k < 1.5) { C *= uSunCol * (k < 0.5 ? 0.34 : 0.55) + amb; a *= smoothstep(1.0 + s * 0.6, 3.0 + s * 2.2, d); }
    if (k < 0.5) { a *= smoothstep(0.0, 0.10, u) * (1.0 - smoothstep(0.55, 1.0, u)); vO = aQ * 0.9 + fract(vec2(sd * 7.13, sd * 13.7)) * 16.0; } else if (k < 1.5) a *= 1.0 - smoothstep(0.8, 1.0, u); else if (k < 3.5) a *= smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.8, 1.0, u));
    else if (k > 9.5) { a *= smoothstep(0.0, 0.08, u) * (1.0 - u) * smoothstep(320.0, 160.0, d); if (k < 11.5) C *= uSunCol * 0.30 + uHor * 0.75; else a *= 1.0; }
    if (k > 3.5 && k < 5.5) { cover = 0.0; vA.rgb = mix(C, H, hz.a * 0.4); s = 0.0; } else if (k > 6.5 && k < 7.5) { cover = 0.25; vA.rgb = vec3(1.0); } else vA.rgb = mix(film(C), H, hz.a);
    if (a < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // (cannot be seen: not painted either)
    vA.a = a; vB = vec4(k, u, cover, p.y + uCam.y - aA.y);
  }`;
  const AIR_FS = `${SPK.GLSL_NZ} in vec2 vQ, vO; in vec4 vA, vB; out vec4 outColor;
  void main() {
    float k = vB.x, u = vB.y, r2 = dot(vQ, vQ), a = 0.0; vec3 c = vA.rgb; if (r2 >= 1.0 && k < 6.5) { outColor = vec4(0.0); return; } float b = 1.0 - r2, r = sqrt(r2);
    if (k < 0.5) { float n = nzF(vO) - 0.485; a = smoothstep(-0.05, 1.05, b * 1.05 + n * 2.2 - 0.85 * u * u) * b * sqrt(b); }
    else if (k < 1.5) a = 1.0 - smoothstep(0.20, 1.0, r);
    else if (k < 2.5) { float w = 0.50 * (1.0 - vQ.x * vQ.x) * (0.85 - 0.25 * vQ.x), y = abs(vQ.y); a = 1.0 - smoothstep(w - 0.06, w + 0.02, y); c *= 0.75 + 0.5 * smoothstep(0.0, 0.08, y); }
    else if (k < 3.5) { float x = vQ.x, w = 0.24 * (1.0 - x * x * x * x) * (0.7 + 0.3 * x), y = abs(vQ.y - 0.12 * x * x); a = (1.0 - smoothstep(w - 0.05, w + 0.02, y)); c *= 0.88 + 0.12 * smoothstep(0.0, 0.05, y); }
    else if (k < 4.5) a = b * b * b * (0.20 + 0.80 * smoothstep(0.02, 0.36, r));   // (less in the middle, so that the lantern itself keeps its colour)
    else if (k < 5.5) { a = exp(-r2 * 26.0) + b * b * b * 0.30; c = mix(c, vec3(1.0, 1.0, 0.86), exp(-r2 * 34.0)); }
    else if (k < 7.5) { vec2 q = vQ - vec2(0.0, -0.62); float R = length(q * vec2(1.0, 1.02)), x = (R - 1.17) / 0.20; if (x < 0.0 || x > 1.0 || q.y < 0.0) { outColor = vec4(0.0); return; } c = clamp(vec3(smoothstep(0.42, 0.70, x) + 0.55 * smoothstep(0.20, 0.0, x), 1.0 - abs(x - 0.52) * 2.9, 1.0 - abs(x - 0.20) * 3.4), 0.0, 1.0); a = smoothstep(0.0, 0.25, x) * smoothstep(1.0, 0.75, x) * smoothstep(0.0, 0.55, q.y) * smoothstep(1.02, 0.75, abs(vQ.x)); }
    else if (r2 >= 1.0) { outColor = vec4(0.0); return; }
    else if (k < 10.5) { float n = nzF(vO * 1.7); a = smoothstep(0.50, 0.88, r) * (1.0 - smoothstep(0.88, 1.0, r)) * (0.10 + 0.95 * smoothstep(0.36, 0.64, n)); }
    else if (k < 11.5) { float n = nzF(vO) * 0.62 + nzF(vO * 2.7 + 5.0) * 0.38; a = smoothstep(0.42 + 0.32 * u, 0.62 + 0.30 * u, n + 0.20 * b) * smoothstep(0.0, 0.55, b); }
    else a = b * b;
    if (k < 0.5) a *= clamp(vB.w * 1.1 + 0.25, 0.0, 1.0); a *= vA.a; outColor = vec4(c * a, a * vB.z);
  }`;
  const AN = 16, FLATS = 150, AIRS = 400, GLOWS = 130, flat = new Float32Array(FLATS * AN), airy = new Float32Array(AIRS * AN), glows = new Float32Array(GLOWS * AN), OUT = new Float32Array((FLATS + AIRS + GLOWS) * AN); let fi = 0, ai = 0, airN = 0, airP = null, airV = [], quadB = null;
  function put(D, o, look, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, dense, sd, late) { D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = SPK.time + (late || 0); D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = life; D[o + 8] = s0; D[o + 9] = s1; D[o + 10] = look; D[o + 11] = sd; D[o + 12] = r; D[o + 13] = g; D[o + 14] = b; D[o + 15] = dense; }
  const lie = (look, x, z, vx, vz, life, s0, s1, dense, late) => { put(flat, fi * AN, look, x, SEA + 0.045 + 0.02 * rnd(), z, vx, 0, vz, life, s0, s1, look === DARK ? 0.004 : 0.86, look === DARK ? 0.020 : 0.90, look === DARK ? 0.034 : 0.92, dense, rnd(), late); fi = (fi + 1) % FLATS; };
  const float_ = (look, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, dense, late) => { put(airy, ai * AN, look, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, dense, rnd(), late); ai = (ai + 1) % AIRS; };
  /* something breaks through the water: drops, a little mist, a ring and a patch of foam. s: how big */
  function splash(x, z, s, vx, vz, n) {
    const q = SPK.Q.grass < 0.3 ? 0.6 : 1, m = Math.round((n || 12) * q); for (let k = 0; k < m; k++) { const a = rnd() * TAU, v = any(0.8, 3.4) * s; float_(DROP, x + Math.cos(a) * 0.4 * s, SEA + 0.1, z + Math.sin(a) * 0.4 * s, vx * 0.5 + Math.cos(a) * v, any(3.2, 8.5) * Math.sqrt(s), vz * 0.5 + Math.sin(a) * v, any(0.6, 1.2), any(0.05, 0.11) * s, 0.04 * s, 0.9, 0.96, 1.0, 0.9); }
    for (let k = 0; k < m / 3; k++) float_(MIST, x + any(-0.5, 0.5) * s, SEA + 0.1, z + any(-0.5, 0.5) * s, vx * 0.45 + any(-1.4, 1.4) * s, any(2.2, 5.0) * Math.sqrt(s), vz * 0.45 + any(-1.4, 1.4) * s, any(0.7, 1.3), 0.4 * s, any(1.0, 1.6) * s, 0.95, 0.98, 1.0, 0.6);
    lie(RING, x, z, 0, 0, 2.2, 0.5 * s, 4.6 * s, 0.7); lie(FOAM, x, z, vx * 0.05, vz * 0.05, 3.0, 0.9 * s, 2.2 * s, 0.8);
  }

  /* ================================================= water that runs: the wake behind you, and the waterfalls ================================================= */
  /* the wake: a ribbon through the last places where you touched the water. Its two arms drift apart as they get older. aA, aB: place and direction at both ends of a piece. aC: how old and how strong at both ends. aD: how wide, how fast it widens, 0 a wake or 1 a fine line drawn by a wing tip */
  const WAKE_VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; layout(location=4) in vec4 aD; out vec3 vRp; out vec4 vU; ${AIR} out vec4 vH;
  void main() { float v = aQ.y, age = mix(aC.x, aC.y, v), k = mix(aC.z, aC.w, v), w = aD.x + aD.y * (1.0 - exp(-age * 0.42)) / 0.42; vec2 c = mix(aA.xy, aB.xy, v), d = normalize(mix(aA.zw, aB.zw, v) + 0.0001); vec3 rp = vec3(c.x - d.y * aQ.x * w, ${(SEA + 0.05).toFixed(3)}, c.y + d.x * aQ.x * w) - uCam; vRp = rp; vU = vec4(aQ.x, w, age, k * aD.w); if (aD.z > 0.5) vU.y = -w; vec4 hz = haze(rp); vH = vec4(film(hz.rgb), hz.a); gl_Position = uVP * vec4(rp, 1.0); }`;
  const WAKE_FS = `${SPK.GLSL_NZ} in vec3 vRp; in vec4 vU, vH; out vec4 outColor; vec3 film(vec3 c) { c *= uExpo; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  float bell(float x) { return exp(-x * x); }   /* (not pow(x, 2.0): below nought that is not a number on iPads) */
  void main() {
    vec2 w = vRp.xz + uCam.xz; float e = abs(vU.x), age = vU.z, n = nzF(w * 0.55) - 0.485, m = nzF(w * 1.5 + 7.0) - 0.485, a, lit_ = 1.0, old = exp(-age * 0.55);
    if (vU.y < 0.0) a = (1.0 - smoothstep(0.25, 1.0, e)) * clamp(0.75 + (n + m) * 1.6, 0.0, 1.0) * exp(-age * 1.3);
    else {
      float x = (1.0 - e) * vU.y, arm = bell((x - 0.75) / (0.30 + 0.16 * age)), in2 = bell((x - 2.0 - 0.35 * age) / 0.42) * 0.55, in3 = bell((x - 3.4 - 0.7 * age) / 0.45) * 0.35, core = exp(-e * e * vU.y * vU.y * 0.9 / (0.5 + age)) * exp(-age * 1.0), low = bell((x - 1.35 - 0.16 * age) / 0.34) * 0.5;
      float white = arm * smoothstep(-0.16, 0.16, n + m * 0.6 + 0.16 * old) + core * smoothstep(-0.10, 0.20, n * 0.8 + m) * 1.1 + (in2 + in3) * 0.40; a = clamp(white, 0.0, 1.0) * old; float dark = low * old * (1.0 - a) * 0.55; lit_ = a / max(a + dark, 0.001); a += dark; }
    vec3 c = mix(vec3(0.010, 0.045, 0.070) * (uSunCol * 0.3 + uHor), vec3(0.84, 0.90, 0.92) * (uSunCol * 0.29 + uHor * 0.75), lit_); c = mix(film(c), vH.rgb, vH.a); a *= vU.w; if (vU.y > 0.0) a *= smoothstep(0.0, 0.17, age); outColor = vec4(c * a, a);
  }`;
  const NT = 44, tracks = [0, 1, 2, 3].map(() => ({ x: new Float32Array(NT), z: new Float32Array(NT), t: new Float32Array(NT).fill(-99), k: new Float32Array(NT), i: 0, n: 0, on: false, d: 0 })), WD = new Float32Array(4 * NT * AN);   // (0 your wake, 1 and 2 your wing tips, 3 the wake of your friend from the other iPad)
  let wakeN = 0, wakeP = null, wakeV = [];
  /* one more place on a track. k: how strongly the water is touched there (0 ends the ribbon) */
  function touch(T, x, z, k) {
    const l = (T.i + NT - 1) % NT, dx = x - T.x[l], dz = z - T.z[l], far = Math.hypot(dx, dz); if (T.n && T.on && k > 0 && far < 0.9) { T.k[l] = Math.max(T.k[l], k); return; } if (!T.on && !(k > 0)) return; if (far > 14) T.on = false;
    if (!T.on && T.n) { T.x[T.i] = x; T.z[T.i] = z; T.t[T.i] = -99; T.k[T.i] = 0; T.i = (T.i + 1) % NT; T.n = Math.min(NT, T.n + 1); } T.x[T.i] = x; T.z[T.i] = z; T.t[T.i] = SPK.time; T.k[T.i] = k; T.i = (T.i + 1) % NT; T.n = Math.min(NT, T.n + 1); T.on = k > 0;
  }
  const LONG = 5.2; function weaveWake() {
    wakeN = 0; const now = SPK.time; for (let q = 0; q < 4; q++) { const T = tracks[q], tip = q === 1 || q === 2; for (let k = T.n - 1; k > 0; k--) {
      const a = (T.i - 1 - k + NT * 2) % NT, b = (a + 1) % NT, A = now - T.t[a], B = now - T.t[b]; if (A > LONG || B < 0 || B > LONG || T.k[a] + T.k[b] <= 0) continue; const p = k < T.n - 1 ? (a + NT - 1) % NT : a, n = k > 1 ? (b + 1) % NT : b, pp = now - T.t[p] > LONG + 4 ? a : p; let ax = T.x[b] - T.x[pp], az = T.z[b] - T.z[pp], bx = T.x[n] - T.x[a], bz = T.z[n] - T.z[a]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; if (la > 40 || lb > 40) continue; ax /= la; az /= la; bx /= lb; bz /= lb;
      const o = wakeN++ * AN; WD[o] = T.x[a]; WD[o + 1] = T.z[a]; WD[o + 2] = ax; WD[o + 3] = az; WD[o + 4] = T.x[b]; WD[o + 5] = T.z[b]; WD[o + 6] = bx; WD[o + 7] = bz; WD[o + 8] = A; WD[o + 9] = B; WD[o + 10] = T.k[a] * sst(LONG, LONG * 0.6, A); WD[o + 11] = T.k[b] * sst(LONG, LONG * 0.6, B); WD[o + 12] = tip ? 0.18 : 1.1; WD[o + 13] = tip ? 0.06 : 5.2; WD[o + 14] = tip ? 1 : 0; WD[o + 15] = 1; } }
  }

  /* ---------- the waterfalls. The way of the water is found once: down the slope from its spring, over the edge, and then as it falls, until it meets the sea (or a pool). v is told in seconds since the spring, so the pattern that runs along with the time stretches by itself where the water gets faster ---------- */
  const FALL_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; out vec3 vRp; out vec4 vU, vH; ${AIR} void main() { vRp = aP - uCam; vU = aU; vec4 hz = haze(vRp); vH = vec4(film(hz.rgb), hz.a); gl_Position = uVP * vec4(vRp, 1.0); }`;
  const FALL_FS = `${SPK.GLSL_NZ} in vec3 vRp; in vec4 vU, vH; out vec4 outColor; vec3 film(vec3 c) { c *= uExpo; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  void main() {
    float x = vU.x * vU.w, t = vU.y - uTime, foam = vU.z, n1 = nzF(vec2(x * 0.55, t * 0.80)), n2 = nzF(vec2(x * 1.5 + 5.0, t * 1.5 + n1 * 0.6)), n3 = nzV(vec2(x * 4.2 + 3.0, t * 2.3)), s = n1 * 0.42 + n2 * 0.38 + n3 * 0.20;
    float white = smoothstep(0.64 - 0.52 * foam, 0.98 - 0.42 * foam, s + 0.10 + 0.10 * n3), rag = abs(vU.x) + (n2 - 0.5) * 0.75 * (0.35 + foam * 0.65), edge = 1.0 - smoothstep(0.62, 0.98, rag); float a = edge * mix(0.66, 0.46 + 0.60 * smoothstep(0.30, 0.56, s), foam);
    vec3 L = uSunCol * 0.27 + uHor * 0.62, c = mix(vec3(0.10, 0.30, 0.34) * (uSunCol * 0.22 + uHor) * (0.55 + 1.1 * n2), vec3(0.88, 0.95, 1.0) * L * (0.42 + 1.15 * s), white); c += vec3(0.5) * L * smoothstep(0.80, 0.95, n3) * 0.4; c = mix(film(c), vH.rgb, vH.a); a *= smoothstep(${(SEA - 0.05).toFixed(3)}, ${(SEA + 1.1).toFixed(3)}, vRp.y + uCam.y) * smoothstep(0.0, 1.3, vU.y); outColor = vec4(c * a, a);   // (it ends in the foam, not with an edge)
  }`;
  /* where they are: the spring and the way of the stream above, [x, z] each; the last one is the edge. go: which way it leaps, how fast; wide: half its width at the edge */
  const FALLS = [
    { way: [[-103, 13], [-101, 19], [-97.5, 25], [-94, 30], [-91.0, 34.3]], go: [0.5, 0.866], fast: 4.4, wide: 2.9, to: SEA, bow: 1 },
    { way: [[-20, 143], [-13, 142.5], [-6, 145], [-1, 147.5]], go: [0.86, 0.50], fast: 5.5, wide: 2.2, to: SEA, bow: 0 },
    { way: [[27.5, -207], [26.6, -204], [26, -202]], go: [-0.25, 0.97], fast: 4.0, wide: 1.2, to: 0, bow: 0 } ];
  let fallP = null, fallV = null, fallN = 0, foamV = [];
  function buildFalls() {
    const V = [], I = [], S = [], C = 7;
    for (const f of FALLS) {
      const P = []; let t = 0; const w = f.way, n = w.length, line = u => { const q = clamp(u, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(q)), g = k => w[clamp(k, 0, n - 1)]; return [cr(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0], q - i), cr(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1], q - i)]; };
      let L = 0; for (let i = 1; i < n; i++) L += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); const m = Math.max(6, Math.round(L / 1.1)); for (let i = 0; i <= m; i++) { const u = i / m, [x, z] = line(u); P.push({ x, z, y: ground(x, z) + 0.16, t, foam: 0.10 + 0.25 * sst(0.7, 1, u), w: f.wide * lerp(0.45, 1, sst(0, 0.8, u)), hug: 1 }); t += L / m / lerp(1.6, f.fast, u * u); }
      /* over the edge: it falls; where it touches the rock it slides on along it, and leaps again at the next edge. So it finds its own way down */
      let { x, y, z } = P[P.length - 1], vx = f.go[0] * f.fast, vz = f.go[1] * f.fast, vy = 0.4, foam = 0.4, k = 0; const dt = 0.05, y0 = y, hits = [];
      while (k++ < 420) {
        vy -= 11 * dt; x += vx * dt; y += vy * dt; z += vz * dt; t += dt; foam = Math.min(1, foam + dt * 1.7); let hug = 0; const g = ground(x, z) + 0.28; if (f.to && y < SEA) { P.push({ x, z, y: SEA, t, foam, w: f.wide * 1.3, hug: 0, vx, vz }); break; }
        if (y < g) { const e = 0.6, hx = (ground(x + e, z) - ground(x - e, z)) / 1.2, hz = (ground(x, z + e) - ground(x, z - e)) / 1.2, l = Math.hypot(hx, 1, hz), nx = -hx / l, ny = 1 / l, nz = -hz / l, vn = vx * nx + vy * ny + vz * nz; if (vn < -4.5 && hits.length < 5) hits.push([x, y, z, Math.min(1, -vn / 11)]); if (vn < 0) { vx -= nx * vn * 1.14; vy -= ny * vn * 1.14; vz -= nz * vn * 1.14; } y = g; hug = 1; const q = 1 - 1.1 * dt; vx *= q; vy *= q; vz *= q; }
        if (k % 2 === 0) P.push({ x, z, y, t, foam, w: f.wide * lerp(1, 1.3, Math.min(1, k * 0.02)), hug, vx, vz }); if (!f.to && (Math.hypot(vx, vy, vz) < 1.6 || y0 - y > 60)) break;
      }
      if (!f.to) for (const q of P) q.w *= sst(0, 1.1, t - q.t);
      const base = V.length / 7; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (let c = 0; c < C; c++) { const u = c / (C - 1) * 2 - 1, sx = p.x - dz * u * p.w, sz = p.z + dx * u * p.w, bulge = (1 - u * u) * (p.hug ? 0.10 : 0.45); let py = p.y + (p.hug ? 0 : -0.25 * u * u); if (p.hug) py = Math.max(ground(sx, sz) + 0.16, p.y - 0.5); V.push(sx + dx * bulge, py + bulge * 0.3, sz + dz * bulge, u, p.t, p.foam, p.w); } });
      const from = I.length; for (let i = 0; i + 1 < P.length; i++) for (let c = 0; c + 1 < C; c++) { const a = base + i * C + c; I.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
      const e = P[P.length - 1]; f.edge = [P[m].x, P[m].y, P[m].z]; f.foot = [e.x, e.y, e.z]; f.mid = [(P[m].x + e.x) / 2, (P[m].y + e.y) / 2, (P[m].z + e.z) / 2]; f.r = Math.hypot(P[0].x - e.x, P[0].y - e.y, P[0].z - e.z) * 0.6 + 6; f.high = P[m].y - e.y; f.from = from; f.n = I.length - from;
      /* mist and foam where it lands, and where it hits the rock on its way down */
      const s0 = S.length / AN, D = new Float32Array(AN), one = (...a) => { put(D, 0, ...a); for (let i = 0; i < AN; i++) S.push(D[i]); }, big = clamp(f.high / 14, 0.6, 1.3), W = f.wide * 1.2, nx = -f.go[1], nz = f.go[0];
      if (f.bow) one(BOW, e.x + f.go[0] * 3.0, e.y + 5.6, e.z + f.go[1] * 3.0, 0, 0, 0, -1e6, 8.5, 8.5, 1, 1, 1, 0.38, 0.5, -5);
      if (f.to) { for (let i = 0; i < 12; i++) { const u = any(-1, 1); one(FOAM, e.x + nx * u * W, SEA + 0.05, e.z + nz * u * W, f.go[0] * any(0.6, 2.2) + nx * u * 0.9, 0, f.go[1] * any(0.6, 2.2) + nz * u * 0.9, -any(3, 5), 1.4, any(3.0, 4.6), 0.86, 0.91, 0.93, 0.85, rnd(), -i * 0.37); } for (let i = 0; i < 4; i++) one(RING, e.x, SEA + 0.06, e.z, f.go[0] * 0.6, 0, f.go[1] * 0.6, -4.4, 2, 11, 0.86, 0.91, 0.93, 0.35, rnd(), -i * 1.1); }
      for (const h of hits) for (let i = 0; i < 4; i++) { const u = any(-1, 1); one(MIST, h[0] + nx * u * f.wide, h[1] + 0.2, h[2] + nz * u * f.wide, f.go[0] * any(1, 3), any(0.8, 2.2), f.go[1] * any(1, 3), -any(1.2, 2.2), 0.5, any(1.4, 2.4), 0.94, 0.98, 1.0, 0.40 * h[3], rnd(), -i * 0.4); }
      for (let i = 0; i < 22; i++) { const u = any(-1, 1), out = any(0.4, 2.6); one(MIST, e.x + nx * u * W, e.y + 0.2, e.z + nz * u * W, f.go[0] * out + nx * u * 1.6, any(1.2, 3.6) * big, f.go[1] * out + nz * u * 1.6, -any(2.0, 3.6), any(0.8, 1.5) * big, any(2.6, 4.8) * big, 0.94, 0.98, 1.0, 0.42, rnd(), -i * 0.23); }   // (last: the lightest level of quality leaves half of these out)
      f.s0 = s0; f.sn = S.length / AN - s0;
    }
    const buf = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
    fallV = gl.createVertexArray(); gl.bindVertexArray(fallV); buf(gl.ARRAY_BUFFER, new Float32Array(V)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); gl.bindVertexArray(null); fallN = I.length;
    const sb = buf(gl.ARRAY_BUFFER, new Float32Array(S)); foamV = FALLS.map(f => spriteVao(sb, f.s0 * AN * 4)); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  /* a list of sprites that lies in a buffer from `off` on */
  function spriteVao(b, off) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let e = 0; e < 4; e++) { gl.enableVertexAttribArray(1 + e); gl.vertexAttribPointer(1 + e, 4, gl.FLOAT, false, AN * 4, off + e * 16); gl.vertexAttribDivisor(1 + e, 1); } gl.bindVertexArray(null); return v; }

  /* ================================================= what they want =================================================
     you: where your dragon is, how fast it goes, how loud it is for the animals */
  const nobody = () => ({ on: true, floor: 0, x: 0, y: 0, z: 0, yaw: 0, v: 0, vx: 0, vz: 0, high: 99, flying: false, wet: false, still: 0, k: 0, spray: 0, under: false }), you = nobody(), pal = nobody(), HEAR = { at: [0, 0, 0], loud: 1, n: 0 };
  function say(name, x, y, z, loud, n) { HEAR.at[0] = x; HEAR.at[1] = y; HEAR.at[2] = z; HEAR.loud = loud === undefined ? 1 : loud; HEAR.n = n || 0; SPK.sound.play(name, HEAR); }
  const from = (x, z) => Math.hypot(x - you.x, z - you.z), eyeFar = (x, z) => Math.hypot(x - SPK.cam[0], z - SPK.cam[2]);
  /* which of the two dragons (yours, or your friend's from the other iPad) the animals at this place should mind */
  const nearer = (x, z) => (pal.on && Math.hypot(x - pal.x, z - pal.z) < from(x, z) ? pal : you);
  let night = 0, rough = 0, wind = 0;   // (night 0..1; rough: how stormy it is)

  /* ---------- gulls: some wheel over the water, some sit on the beach until you come ---------- */
  const flocks = [{ n: 17, sit: true, at: [57, 0, 4.5], up: [48, 47, 26], r: 24 }, { n: 15, sit: false, up: [-26, 66, 44], r: 27 }, { n: 12, sit: false, up: [30, 54, 142], r: 30 }], gulls = [];
  function hatch() {
    for (const f of flocks) for (let i = 0; i < f.n; i++) { const a = rnd() * TAU, r = f.r * any(0.45, 1.15), g = { f, a, r, w: any(0.24, 0.40) * (f.sit ? 1 : 1), h: any(-7, 7), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: rnd() * TAU, roll: 0, pitch: 0, beat: rnd(), flap: 0.5, fold: 0, air: 1, fear: 0, wait: 0, sx: 0, sy: 0, sz: 0, big: any(1.15, 1.45), own: rnd(), hop: 0 };
      if (f.sit) { for (let k = 0; k < 30; k++) { g.sx = f.at[0] + any(-15, 15); g.sz = f.at[2] + any(-5.5, 5.5) - (g.sx - f.at[0]) * 0.02; g.sy = ground(g.sx, g.sz); if (g.sy > SEA + 0.35 && g.sy < SEA + 2.3 && gulls.every(o => !o.f.sit || Math.hypot(o.sx - g.sx, o.sz - g.sz) > 1.5)) break; } g.x = g.sx; g.y = g.sy; g.z = g.sz; g.air = 0; g.fold = 1; } else { g.x = f.up[0] + Math.cos(a) * r; g.y = f.up[1] + g.h; g.z = f.up[2] + Math.sin(a) * r; } gulls.push(g); }
  }
  let cried = 0, odd = 0; function stepGulls(dt) {
    cried -= dt; odd ^= 1; const one = dt; for (const f of flocks) { const c = f.air > 0 || !f.sit ? f.up : f.at; const e = eyeFar(c[0], c[2]); f.who = nearer(c[0], c[2]); f.near = e < 230; f.far = e > 95 && Math.hypot(c[0] - f.who.x, c[2] - f.who.z) > 60; f.scare = Math.max(0, (f.scare || 0) - dt); f.air = 0; }
    for (let i = 0; i < gulls.length; i++) {
      const g = gulls[i], f = g.f; if (g.air > 0) f.air = 1; if (!f.near && g.air === (f.sit ? 0 : 1)) continue; if (f.far && g.air) { if ((i & 1) !== odd) continue; dt = one * 2; } else dt = one; const P = f.who, dx = g.x - P.x, dy = g.y - P.y - 1.5, dz = g.z - P.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      if (g.air === 0) {   // sitting on the sand
        const alarm = d < 21 + g.own * 13 && (P.v > 3 || d < 7) && P.flying; if (alarm || (f.scare > 2 && f.scare < 4 - g.own * 1.1)) { if (!f.scare || f.scare < 1) { f.scare = 4; if (cried < 0) { cried = 0.9; say('gull', g.x, g.y, g.z, 1, 1); } } g.air = 1; g.wait = any(13, 21); g.fear = any(1.8, 2.8); g.vy = any(5, 8); g.vx = dx / d * any(2, 6) + any(-2, 2); g.vz = dz / d * any(2, 6) + any(-2, 2); continue; }
        const a = Math.atan2(dx, dz); if (d < 60) g.yaw += clamp(turnTo(g.yaw, a + (g.own - 0.5) * 1.4) * 1.6, -2, 2) * dt; g.hop -= dt; if (g.hop < 0) g.hop = any(1.5, 7); g.y = g.sy + (g.hop < 0.25 ? Math.sin(g.hop / 0.25 * PI) * 0.16 : 0); g.fold = Math.min(1, g.fold + dt * 3); g.pitch = soft(g.pitch, 0.05, 6, dt); g.roll = soft(g.roll, 0, 6, dt); continue;
      }
      /* in the air: round and round, unless something big and loud comes through */
      if (d < 15 && P.flying && P.v > 5) { if (g.fear < 1) { if (cried < 0) { cried = 0.6; say('gull', g.x, g.y, g.z, 1, i % 3); } float_(FEATHER, g.x, g.y, g.z, dx / d * 3 + P.vx * 0.2, 1.5, dz / d * 3 + P.vz * 0.2, any(3, 5), 0.20, 0.20, 0.92, 0.93, 0.95, 1); if (rnd() < 0.5) float_(FEATHER, g.x, g.y, g.z, any(-3, 3), 1, any(-3, 3), any(3, 5), 0.16, 0.16, 0.90, 0.91, 0.94, 1); } g.fear = any(1.6, 2.6); const k = (15 - d) * 5.5 * dt; g.vx += dx / d * k; g.vy += (dy / d * 0.7 + 0.35) * k; g.vz += dz / d * k; }
      g.fear = Math.max(0, g.fear - dt); g.wait -= dt; const down_ = f.sit && g.wait < 0 && night < 0.9 && Math.hypot(f.at[0] - P.x, f.at[2] - P.z) > 48; let tx, ty, tz, top = 8.5; g.a += g.w * dt * (1 + g.fear);
      if (down_) { tx = g.sx; tz = g.sz; const e = Math.hypot(tx - g.x, tz - g.z); ty = g.sy + Math.min(16, e * 0.34); top = clamp(e * 0.7, 1.6, 8.5); if (e < 0.7 && g.y - g.sy < 0.6) { g.air = 0; g.x = g.sx; g.y = g.sy; g.z = g.sz; g.vx = g.vy = g.vz = 0; g.fold = 0.2; continue; } } else { const e = f.r / g.r; tx = f.up[0] + Math.cos(g.a) * g.r + Math.sin(g.a * 0.37 + g.own * 9) * 6; tz = f.up[2] + Math.sin(g.a) * g.r * 0.8; ty = f.up[1] + g.h * e + 3 * Math.sin(g.a * 1.3 + g.own * 20) - 14 * night; }
      let gx = tx - g.x, gy = ty - g.y, gz = tz - g.z; const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, want = (g.fear > 0 ? 13 : top) * Math.min(1, l / 4) / l, rate = 1 - Math.exp(-(g.fear > 0 ? 0.6 : down_ ? 2.4 : 1.5) * dt); g.vx += (gx * want - g.vx) * rate; g.vy += (gy * want - g.vy) * rate; g.vz += (gz * want - g.vz) * rate; g.x += g.vx * dt; g.y = Math.max(g.y + g.vy * dt, SEA + 0.7); g.z += g.vz * dt;
      const h = Math.hypot(g.vx, g.vz), to = h > 0.8 ? Math.atan2(-g.vx, -g.vz) : g.yaw, t = turnTo(g.yaw, to), s = clamp(t * 4, -3.4, 3.4) * dt; g.yaw += s; g.roll = soft(g.roll, clamp(s / Math.max(dt, 0.001) * 0.52, -1.1, 1.1), 4, dt); g.pitch = soft(g.pitch, clamp(Math.atan2(g.vy, Math.max(h, 3)) * 0.7, -0.6, 0.9), 4, dt);
      const work = g.fear > 0 || g.vy > 1.2 || (down_ && top < 4) ? 1 : sst(0.55, 0.85, Math.sin(SPK.time * 0.5 + g.own * 30)) * 0.8; g.flap = soft(g.flap, work, 5, dt); g.beat = (g.beat + dt * (1.9 + 2.0 * g.flap + (g.fear > 0 ? 1.4 : 0))) % 1; g.fold = Math.max(0, g.fold - dt * 5);
    }
  }
  function showGulls() { const S = HERD.gull, k = 1 - rough; for (const g of gulls) if (g.f.near && (g.own < k || g.air === 0) && g.own >= life.quiet) show(S, g.x, g.y + (g.air ? 0 : 0.28 * g.big), g.z, g.big, g.yaw, g.pitch, g.roll, g.beat, 0.14 - 0.10 * g.flap, 0.10 + 0.62 * g.flap, 0.16, g.fold, 1, 1, 1, g.air ? 1 : 0); }

  /* ---------- the dolphins: they play about in the middle of the bay. Fly low and fast over deep water and they race along with you ---------- */
  const pod = { x: 70, z: 150, yaw: 0, v: 6, a: 0, join: 0, low: 0, t: 0, n: 7 }, dolphins = [];
  const DEEP = 6.5, deepAt = (x, z) => SEA - ground(x, z);
  function stepDolphins(dt) {
    const low = you.flying && !you.wet && you.high < 13 && you.v > 9 && SEA - you.floor > DEEP && deepAt(you.x + you.vx * 1.6, you.z + you.vz * 1.6) > DEEP; pod.t += dt; pod.low = low ? pod.low + dt : 0;
    if (pod.join <= 0 && pod.low > 0.9 && pod.t > 2.5 && !rough) { pod.join = 1; pod.t = 0; const s = Math.sin(you.yaw), c = Math.cos(you.yaw); if (from(pod.x, pod.z) > 55) { pod.x = you.x - s * 9; pod.z = you.z - c * 9; pod.yaw = you.yaw; for (const d of dolphins) { d.wait = 0.15 + rnd() * 0.9; d.x = d.z = 0; d.u = 0.999; d.side = d.s1; d.on = d.a1 - 3; } } say('dolphin', pod.x, SEA, pod.z, 1); }
    if (pod.join > 0 && !low && you.high > 17) { pod.join = 0; pod.t = 0; } if (pod.join > 0 && deepAt(pod.x - Math.sin(pod.yaw) * 12, pod.z - Math.cos(pod.yaw) * 12) < DEEP - 1.5) { pod.join = 0; pod.t = -3; }
    if (pod.join > 0) { const s = Math.sin(you.yaw), c = Math.cos(you.yaw), k = 1 - Math.exp(-2.6 * dt); pod.x += you.vx * dt; pod.z += you.vz * dt; pod.x += (you.x - s * 11 - pod.x) * k; pod.z += (you.z - c * 11 - pod.z) * k; pod.yaw += turnTo(pod.yaw, you.yaw) * k; pod.v = soft(pod.v, Math.max(you.v, 10), 3, dt); }
    else { const a = SPK.time * 0.075, gx = 72 + Math.cos(a) * 44, gz = 156 + Math.sin(a) * 30, w = Math.atan2(-(gx - pod.x), -(gz - pod.z)); pod.v = soft(pod.v, 7.5, 0.8, dt); pod.yaw += clamp(turnTo(pod.yaw, w), -1, 1) * 0.9 * dt; pod.x -= Math.sin(pod.yaw) * pod.v * dt; pod.z -= Math.cos(pod.yaw) * pod.v * dt; }
    pod.near = eyeFar(pod.x, pod.z) < 260; if (!pod.near) return; const s = Math.sin(pod.yaw), c = Math.cos(pod.yaw), T = pod.join > 0 ? 2.05 : 2.9;
    for (const d of dolphins) {
      d.wait = Math.max(0, d.wait - dt); d.side = soft(d.side, pod.join > 0 ? d.s1 : d.s0, 1.2, dt); d.on = soft(d.on, pod.join > 0 ? d.a1 : d.a0, 1.2, dt); const ox = d.x, oz = d.z, gx = pod.x + c * d.side - s * d.on, gz = pod.z - s * d.side - c * d.on; if (!d.x) { d.x = gx; d.z = gz; } const k = 1 - Math.exp(-5 * dt); d.x += -s * pod.v * dt; d.z += -c * pod.v * dt; d.x += (gx - d.x) * k; d.z += (gz - d.z) * k; d.yaw = pod.yaw + clamp(turnTo(pod.yaw, Math.atan2(-(d.x - ox), -(d.z - oz))), -0.4, 0.4) * 0.6;
      if (d.wait <= 0) d.u += dt / (T * d.pace); const was = d.out, air = pod.join > 0 ? 0.56 : 0.46, high = (pod.join > 0 ? 3.1 : 1.7) * d.jump; if (d.u >= 1) { d.u -= 1; d.shallow = deepAt(d.x, d.z) < 3; d.jump = any(0.75, 1.25); d.twist = pod.join > 0 && rnd() < 0.3 ? (rnd() < 0.5 ? 1 : -1) : 0; if (d.shallow) d.jump = 0.1; } const u = d.u / air; d.out = u < 1;
      if (d.out) { const len = T * d.pace * air, h = 4 * u * (1 - u); d.y = SEA - 0.75 + (high + 0.75) * h; d.pitch = Math.atan2((high + 0.75) * 4 * (1 - 2 * u) / len, Math.max(pod.v, 5)); d.bend = -0.16 - 0.08 * h; d.roll = d.twist * TAU * sst(0.1, 0.9, u); d.kick = 0.35; } else { const q = (d.u - air) / (1 - air), h = Math.sin(q * PI); d.y = SEA - 0.75 - 1.5 * h; d.pitch = 0.5 * Math.cos(q * PI) * -1; d.bend = 0.05; d.roll = 0; d.kick = 1; } d.beat = (d.beat + dt * (d.out ? 0.8 : 1.9)) % 1;
      if (was !== d.out && !d.shallow) { const v = pod.v; splash(d.x, d.z, was ? 0.85 : 0.65, -s * v, -c * v, was ? 13 : 9); if (d.out && !you.wet && !(SPK.time < pod.hop) && from(d.x, d.z) < 60) { pod.hop = SPK.time + any(1.8, 3.4); say('leap', d.x, SEA, d.z, 0.5); } }
      if (!d.out) { if (rnd() < dt * 2.5) lie(FOAM, d.x, d.z, 0, 0, 1.8, 0.4, 1.3, 0.4); d.dark -= dt; if (d.dark < 0 && !d.shallow) { d.dark = 0.10; lie(DARK, d.x - s * 0.4, d.z - c * 0.4, -s * 0.02, -c * 0.02, 0.42, 2.5 * d.big, 2.5 * d.big, 0.36); } }   // (a dark shape under the water)
    }
  }
  function showDolphins() { if (!pod.near || life.quiet > 0.6) return; const S = HERD.dolphin; for (const d of dolphins) if (d.x && d.wait <= 0) show(S, d.x, d.y, d.z, d.big, d.yaw, d.pitch, d.roll, d.beat, d.kick, d.bend, d.out ? 0.5 : 0.1, 0, 1, 1, 1, 0); }

  /* ---------- far out a whale and her calf: they breathe, show their backs, lift their tails. Come close, and she leaps ---------- */
  const mum = { a: 0.6, t: 5, x: 0, z: 0, y: -20, yaw: 0, pitch: 0, roll: 0, bend: 0, beat: 0, flip: 0, act: 'swim', rest: 14, next: 0, near: false, was: -20 }, calf = { t: 2.2, x: 0, y: -20, z: 0, pitch: 0, bend: 0, beat: 0, roll: 0, act: 'swim', was: -20 }, WAY = [168, 198, 40], MUM = 1.55, CALF = 0.66;
  function blow(x, z, yaw, s) { const X = x - Math.sin(yaw) * 5.0 * s, Z = z - Math.cos(yaw) * 5.0 * s; for (let k = 0; k < 16; k++) float_(MIST, X, SEA + 1.0 * s, Z, any(-1.1, 1.1) * s, any(5, 13) * s, any(-1.1, 1.1) * s, any(1.6, 2.8), 0.5 * s, any(1.6, 3.0) * s, 1.0, 1.0, 1.0, 0.62, k * 0.022); for (let k = 0; k < 8; k++) float_(DROP, X, SEA + 1.0 * s, Z, any(-2, 2), any(7, 12) * s, any(-2, 2), 1.3, 0.09, 0.06, 0.95, 0.98, 1, 0.8, k * 0.02); if (from(x, z) < 190) say('blow', X, SEA, Z, 1); }
  function act(w, s, dt, ax, az) {   // one whale: what it does now, and where that puts its body
    w.t += dt; const t = w.t, fx = -Math.sin(mum.yaw), fz = -Math.cos(mum.yaw); w.x = ax; w.z = az; w.beat = (w.beat + dt * 0.24) % 1; w.roll = 0; w.flip = 0.15; let y = SEA - 9 * s, p = 0, b = 0;
    if (w.act === 'swim') { y = SEA - 1.25 * s - 3.4 * s * sst(0, 1, 0.5 - 0.5 * Math.cos(Math.max(0, t - 5.5) * 1.1)) * (t > 5.5 ? 1 : 0); if (t < 5.5) { const u = t / 5.5; y = SEA - 6 * s + 5.35 * s * Math.sin(PI * clamp(u * 1.25, 0, 1)); p = 0.22 * Math.cos(PI * u); b = -0.055 / s * Math.sin(PI * u); } else y = SEA - 7 * s; if (t - dt <= 1.55 && t > 1.55) blow(ax, az, mum.yaw, s); }
    else if (w.act === 'dive') { const u = t / 9; p = 0.20 * Math.cos(PI * clamp(u / 0.3, 0, 1)) * sst(0.30, 0.15, u) - 1.28 * sst(0.24, 0.56, u); b = -0.080 / s * sst(0.10, 0.34, u) * sst(0.70, 0.46, u); y = SEA - 7 * s + 6.2 * s * sst(0, 0.17, u) - 2.3 * s * sst(0.28, 0.54, u) - 11 * s * sst(0.64, 1, u); if (t - dt <= 1.5 && t > 1.5) blow(ax, az, mum.yaw, s); w.beat = 0.25 + 0.05 * Math.sin(t * 2); if (u > 0.40 && u < 0.80 && rnd() < dt * 30) { const k = 6.6 * s, tx = ax - fx * Math.cos(p) * k, tz = az - fz * Math.cos(p) * k, ty = y - Math.sin(p) * k; if (ty > SEA + 0.6) float_(DROP, tx + any(-2.4, 2.4) * s * Math.cos(mum.yaw), ty, tz - any(-2.4, 2.4) * s * Math.sin(mum.yaw), 0, 0, 0, 1.2, 0.11, 0.08, 0.95, 0.98, 1, 0.9); } if (u > 0.80 && !w.gone) { w.gone = true; splash(ax - fx * 2 * s, az - fz * 2 * s, 1.7 * s, 0, 0, 16); } }
    else if (w.act === 'leap') { const u = t / 3.5, h = u < 0.5 ? Math.sin(u * PI) : Math.sin(u * PI), up = SEA - 13 * s + 17.2 * s * Math.pow(Math.max(0, h), 0.8); y = up; p = lerp(1.22, -0.30, sst(0.25, 0.92, u)); w.roll = (w === mum ? 2.2 : -2.0) * sst(0.22, 0.85, u); b = 0.030 / s; w.flip = -0.9 * sst(0.2, 0.5, u); const go = 9 * s * (u - 0.5); w.x += fx * go; w.z += fz * go; if (u > 0.16 && !w.out) { w.out = true; splash(w.x + fx * 5 * s, w.z + fz * 5 * s, 2.0 * s, fx * 3, fz * 3, 26); say('whale', w.x, SEA + 4, w.z, 1); }
      if (u > 0.20 && u < 0.62 && rnd() < dt * 60) float_(DROP, w.x + any(-3, 3) * s, y + any(-1, 5) * s, w.z + any(-3, 3) * s, fx * 3 + any(-2, 2), any(-1, 3), fz * 3 + any(-2, 2), 1.4, 0.14, 0.08, 0.95, 0.98, 1, 0.9);
      if (u > 0.80 && !w.fell) { w.fell = true; const X = w.x + fx * 4 * s, Z = w.z + fz * 4 * s; for (let k = 0; k < 4; k++) splash(X + any(-4, 4) * s, Z + any(-4, 4) * s, any(1.6, 2.4) * s, any(-5, 5), any(-5, 5), 18); for (let k = 0; k < 20; k++) float_(MIST, X + any(-5, 5) * s, SEA, Z + any(-5, 5) * s, any(-6, 6), any(5, 12), any(-6, 6), any(1.6, 2.8), 1.6 * s, any(3.5, 6) * s, 0.95, 0.98, 1, 0.75); for (let k = 0; k < 3; k++) lie(RING, X, Z, 0, 0, 5, 3 * s, (15 + 7 * k) * s, 0.8, k * 0.3); for (let k = 0; k < 7; k++) lie(FOAM, X + any(-6, 6) * s, Z + any(-6, 6) * s, 0, 0, any(5, 8), 3 * s, any(4, 6) * s, 0.9); say('splash', X, SEA, Z, 1.6); if (from(X, Z) < 60) SPK.fly.cam.shake = Math.max(SPK.fly.cam.shake, 0.5); } }
    else { y = SEA - 11 * s; }
    w.y = y; w.pitch = p; w.bend = b; const wet = y > SEA - 3.2 * s; if (wet && rnd() < dt * 7) lie(FOAM, w.x + any(-2, 2) * s, w.z + any(-2, 2) * s, 0, 0, 3.2, 0.8 * s, 2.6 * s, 0.45); w.dark = (w.dark || 0) - dt; if (y > SEA - 8.5 * s && y < SEA - 1.7 * s && w.dark < 0) { w.dark = 0.13; lie(DARK, w.x, w.z, fx * 0.02, fz * 0.02, 0.55, 7.2 * s, 7.4 * s, 0.34 * sst(SEA - 8.5 * s, SEA - 4 * s, y)); } w.was = y;
  }
  const LASTS = { swim: 5.5, under: 4.5, dive: 9, leap: 3.6, away: 9 }, PLAN = ['swim', 'under', 'swim', 'under', 'dive', 'away'];
  function begin(w, a) { w.act = a; w.t = 0; w.gone = w.out = w.fell = false; }
  function stepWhales(dt) {
    mum.near = eyeFar(mum.x, mum.z) < 420; if (!mum.near && mum.x) { mum.rest += dt; return; } mum.a += dt * (mum.act === 'dive' || mum.act === 'leap' ? 0.012 : 0.05); mum.rest += dt; const c = Math.cos(mum.a), s = Math.sin(mum.a), x = WAY[0] + c * WAY[2], z = WAY[1] + s * WAY[2] * 0.72; mum.yaw = Math.atan2(s, -c * 0.72); act(mum, MUM, dt, x, z); const rx = Math.cos(mum.yaw), rz = -Math.sin(mum.yaw); act(calf, CALF, dt, x - rx * 7.5 - Math.sin(mum.yaw) * -2.5, z - rz * 7.5 - Math.cos(mum.yaw) * -2.5);
    const d = from(x, z); if (you.flying && !you.wet && d < 74 && d > 16 && you.y < SEA + 45 && mum.rest > 24 && !rough && (mum.act === 'under' || mum.act === 'away') && mum.t > 0.6) { mum.rest = 0; begin(mum, 'leap'); begin(calf, 'under'); calf.after = 2.6; return; }
    if (calf.after > 0) { calf.after -= dt; if (calf.after <= 0) begin(calf, 'leap'); } if (mum.t > LASTS[mum.act]) { if (mum.act === 'leap') { begin(mum, 'under'); mum.next = 0; } else { mum.next = (mum.next + 1) % PLAN.length; begin(mum, PLAN[mum.next]); } } if (calf.t > LASTS[calf.act] && !(calf.after > 0)) { const a = mum.act === 'dive' && mum.t < 2 ? 'dive' : calf.act === 'swim' || calf.act === 'dive' || calf.act === 'leap' ? 'under' : mum.act === 'away' ? 'away' : 'swim'; begin(calf, a); }
  }
  function showWhales() { if (!mum.near || life.quiet > 0.6) return; const S = HERD.whale; if (mum.y > SEA - 9.6 * MUM) show(S, mum.x, mum.y, mum.z, MUM, mum.yaw, mum.pitch, mum.roll, mum.beat, 0.55, mum.bend, mum.flip, 0, 1, 1, 1, 0); if (calf.y > SEA - 9.6 * CALF) show(S, calf.x, calf.y, calf.z, CALF, mum.yaw, calf.pitch, calf.roll, calf.beat, 0.8, calf.bend, calf.flip, 0, 1, 1, 1, 1); }

  /* ---------- fish: now and then a small school jumps out of the water in front of you ---------- */
  const school = Array.from({ length: 14 }, () => ({ x: 0, z: 0, vx: 0, vz: 0, t: 9, long: 1, high: 1, size: 1, wet: true })); let fishAt = 3;
  function stepFish(dt) {
    fishAt -= dt; if (fishAt < 0) { fishAt = any(3.5, 7.5); if (you.flying && !you.wet && you.high < 34 && !rough) { const ahead = any(20, 34) + you.v * 0.9, side = any(-9, 9), s = Math.sin(you.yaw), c = Math.cos(you.yaw), x = you.x - s * ahead + c * side, z = you.z - c * ahead - s * side; if (deepAt(x, z) > 1.8) { const go = you.yaw + (rnd() < 0.5 ? 1 : -1) * any(0.7, 1.5), n = 7 + Math.floor(rnd() * 7); for (let i = 0; i < n; i++) { const f = school[i], v = any(4.5, 6.5), a = go + any(-0.18, 0.18); f.t = -i * any(0.05, 0.11); f.vx = -Math.sin(a) * v; f.vz = -Math.cos(a) * v; f.x = x + any(-3.4, 3.4); f.z = z + any(-3.4, 3.4); f.long = any(0.85, 1.15); f.high = any(1.3, 2.5); f.size = any(0.85, 1.25); f.wet = true; } if (from(x, z) < 45) say('leap', x, SEA, z, 0.35); } } }
    for (const f of school) if (f.t < f.long) { const a = f.t; f.t += dt; if (f.t < 0) continue; if (a < 0 || f.wet) { f.wet = false; splash(f.x, f.z, 0.30, f.vx, f.vz, 5); } f.x += f.vx * dt; f.z += f.vz * dt; if (f.t >= f.long) { splash(f.x, f.z, 0.34, f.vx, f.vz, 5); f.wet = true; } }
  }
  function showFish() { const S = HERD.fish; for (const f of school) if (f.t >= 0 && f.t < f.long) { const u = f.t / f.long, v = Math.hypot(f.vx, f.vz); show(S, f.x, SEA - 0.2 + (f.high + 0.2) * 4 * u * (1 - u), f.z, f.size * 1.25, Math.atan2(-f.vx, -f.vz), Math.atan2(f.high * 4 * (1 - 2 * u) / f.long, v), 0, f.t * 4.5, 0.9, 0, 0, 0, 1, 1, 1, 0); } }

  /* ---------- goats on the slopes: they graze, look up when you come, then hop straight into the air with all four legs, and run ---------- */
  const herds = [{ at: [-82, -34], r: 13, n: 6, kids: 2 }, { at: [6, -46], r: 8, n: 0, kids: 0, deer: true }, { at: [98, -46], r: 10, n: 4, kids: 1 }], beasts = [];
  function settleHerds() {
    for (const h of herds) for (let i = 0; i < (h.deer ? 4 : h.n); i++) { const a = i * 2.4 + 0.6, r = h.r * Math.sqrt((i + 0.6) / (h.deer ? 4 : h.n)), young = h.deer ? (i > 1 ? 1 : 0) : i >= h.n - h.kids ? 1 : 0, b = { h, deer: !!h.deer, stag: h.deer && i === 0 ? 1 : 0, young, x: h.at[0] + Math.cos(a) * r, z: h.at[1] + Math.sin(a) * r, y: 0, yaw: rnd() * TAU, pitch: 0, beat: rnd(), step: 0, run: 0, neck: 0, head: 0, side: 0, act: 'eat', t: any(0, 6), v: 0, to: 0, hop: 0, hopT: 0, air: 0, own: rnd(), size: (h.deer ? (i === 0 ? 1.18 : 1.0) : any(0.95, 1.10)) * (young ? (h.deer ? 0.60 : 0.52) : 1) * 1.22, lift: 0, top: null, brave: rnd(), chk: 0, bad: false }; seat(b, 0); beasts.push(b); }
    /* one kid stands on its mother's back, because it can */
    for (const h of herds) if (h.kids) { const kid = beasts.find(b => b.h === h && b.young), big = beasts.find(b => b.h === h && !b.young); if (kid && big) kid.top = big; }
  }
  const fits = (b, x, z) => { const h = ground(x, z); return h > SEA + 2.5 && h < 92 && Math.abs(ground(x + 1, z) - ground(x - 1, z)) + Math.abs(ground(x, z + 1) - ground(x, z - 1)) < 2.6; };
  function seat(b, dt) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), l = 0.55 * b.size, f = ground(b.x - s * l, b.z - c * l), k = ground(b.x + s * l, b.z + c * l); b.y = (f + k) / 2; const p = Math.atan2(f - k, 2 * l); b.pitch = dt ? ease(b.pitch, p, 9, dt) : p; }
  let hour = ''; const EDGE = [6, -46], DAWN = [17.5, -34];
  function stepBeasts(dt) {
    if (SPK.sky.name !== hour) { hour = SPK.sky.name; const h = herds[1], to = hour === 'dawn' && life.village < 0.1 ? DAWN : EDGE; if (h.at[0] !== to[0]) { for (const b of beasts) if (b.h === h) { b.x += to[0] - h.at[0]; b.z += to[1] - h.at[1]; b.act = 'eat'; b.v = 0; seat(b, 0); } h.at[0] = to[0]; h.at[1] = to[1]; } }   // (early in the morning the deer come out onto the meadow)
    for (const h of herds) { h.who = nearer(h.at[0], h.at[1]); h.near = eyeFar(h.at[0], h.at[1]) < 190; h.scare = Math.max(0, (h.scare || 0) - dt); h.out = !h.deer || night < 0.75; }
    for (const b of beasts) {
      const h = b.h; if (!h.near || !h.out) continue; const P = h.who, d = Math.hypot(b.x - P.x, b.y - P.y, b.z - P.z), away = Math.atan2(-(b.x - P.x), -(b.z - P.z)); b.t -= dt; b.hopT = Math.max(0, b.hopT - dt);
      const watch = P.flying && d < 58, fright = P.flying && ((d < 23 + 8 * b.brave && P.v > 3.5) || (h.scare > 0 && b.act !== 'run' && b.act !== 'jump' && h.scare < 1.7 - b.brave * 0.8)); let neck = 0, head = 0, side = 0, v = 0, turn = 0;
      if (fright && b.act !== 'run' && b.act !== 'jump') { b.act = 'jump'; b.t = b.deer ? 0.28 : any(0.55, 0.95); b.hop = b.deer ? 0 : any(1.0, 1.9); b.hopL = b.t; if (h.scare <= 0) { h.scare = 2; say(b.deer ? 'deer' : 'goat', b.x, b.y, b.z, 1, 2); } b.top = null; }
      if (b.act === 'jump') { head = 0.25; neck = 0.25; if (b.t <= 0) { b.act = 'run'; b.t = any(2.2, 3.8); b.hop = 0; let to = away + any(-0.7, 0.7); for (let k = 0; k < 8 && !fits(b, b.x - Math.sin(to) * 9, b.z - Math.cos(to) * 9); k++) to = away + (k % 2 ? 1 : -1) * (0.5 + k * 0.33); b.to = to; if (from(h.at[0], h.at[1]) > 0 && Math.hypot(b.x - h.at[0], b.z - h.at[1]) > 34) b.to = Math.atan2(-(h.at[0] - b.x), -(h.at[1] - b.z)); } }
      else if (b.act === 'run') { v = (b.deer ? 11.5 : 9) * (b.young ? 0.92 : 1); turn = 5; neck = b.deer ? -0.35 : -0.15; if ((b.chk -= dt) < 0) { b.chk = 0.14; b.bad = !fits(b, b.x - Math.sin(b.yaw) * 3.5, b.z - Math.cos(b.yaw) * 3.5); } if (b.bad) b.to += 7 * dt * (b.own < 0.5 ? 1 : -1); if (b.t <= 0) { b.act = 'look'; b.t = any(2.5, 5); } }
      else if (watch || b.act === 'look') { b.act = watch ? 'look' : b.t > 0 ? 'look' : 'eat'; if (watch) b.t = Math.max(b.t, 1.2); const q = turnTo(b.yaw, Math.atan2(-(P.x - b.x), -(P.z - b.z))); side = clamp(q, -1.35, 1.35); head = clamp(Math.atan2(P.y - b.y - 2, Math.max(Math.hypot(P.x - b.x, P.z - b.z), 4)), -0.1, 0.65); if (Math.abs(q) > 1.5) { b.yaw += Math.sign(q) * 1.6 * dt; b.step = Math.max(b.step, 0.5); } if (b.t <= 0) { b.act = 'eat'; b.t = any(4, 9); } }
      else if (b.act === 'walk') { v = 1.3; turn = 1.6; neck = -0.35; if ((b.chk -= dt) < 0) { b.chk = 0.5; b.bad = !fits(b, b.x - Math.sin(b.yaw) * 2.5, b.z - Math.cos(b.yaw) * 2.5); } if (b.bad) b.to += 2 * dt; if (b.t <= 0) { b.act = 'eat'; b.t = any(4, 10); } }
      else { neck = b.deer ? -1.62 : -1.28; head = b.deer ? 0.42 : 0.30; neck += 0.05 * Math.sin(SPK.time * 3.1 + b.own * 20); side = 0.18 * Math.sin(SPK.time * 0.4 + b.own * 30); if (b.t <= 0) { b.act = rnd() < 0.55 ? 'walk' : 'eat'; b.t = any(1.5, 5); const home = Math.hypot(b.x - h.at[0], b.z - h.at[1]) > h.r ? 1 : 0; b.to = home ? Math.atan2(-(h.at[0] - b.x), -(h.at[1] - b.z)) : rnd() * TAU; if (!b.deer && rnd() < 0.10 && d < 80) say('goat', b.x, b.y, b.z, 0.5, 0); } }
      if (b.top) {   // on its mother's back
        const m = b.top; if (m.act === 'run' || m.act === 'jump') { b.top = null; b.act = 'jump'; b.t = b.hopL = 0.6; b.hop = 1.2; } else { b.x = m.x; b.z = m.z; b.y = m.y + 1.60 * m.size; b.yaw += turnTo(b.yaw, m.yaw + 1.2) * 2 * dt; b.pitch = 0; b.step = 0; b.run = 0; b.lift = 0; neck = 0; if (!watch) { side = 0.7 * Math.sin(SPK.time * 0.6); head = 0.1; } b.neck = soft(b.neck, neck, 4, dt); b.head = soft(b.head, head, 4, dt); b.side = soft(b.side, side, 4, dt); continue; } }
      if (v > 0) { b.yaw += clamp(turnTo(b.yaw, b.to) * 3, -turn, turn) * dt; } b.v = soft(b.v, v, v > b.v ? 5 : 7, dt); const moving = b.v > 0.05; if (moving) { b.x -= Math.sin(b.yaw) * b.v * dt; b.z -= Math.cos(b.yaw) * b.v * dt; seat(b, dt); } b.run = soft(b.run, b.v > 4 ? 1 : 0, 6, dt); b.step = soft(b.step, clamp(b.v / 1.3, 0, 1), 8, dt); b.beat = (b.beat + dt * (b.v > 4 ? (b.deer ? 1.75 : 2.3) : 0.35 + b.v * 0.62) * (b.young ? 1.25 : 1)) % 1;
      if (b.act === 'jump' && b.hop > 0) { const u = 1 - clamp(b.t / b.hopL, 0, 1); b.lift = b.hop * 4 * u * (1 - u); b.yaw += dt * 2.6 * (b.own < 0.5 ? 1 : -1) * (b.brave > 0.55 ? 1.8 : 0.3); } else b.lift = b.run * (b.deer ? 1.05 : 0.75) * Math.max(0, Math.sin(b.beat * TAU + 0.6)) * (b.v > 4 ? 1 : 0); const q = b.act === 'jump' ? 14 : 4.5; b.neck = soft(b.neck, neck, q, dt); b.head = soft(b.head, head, q, dt); b.side = soft(b.side, side, q, dt);
    }
  }
  function showBeasts() { for (const b of beasts) if (b.h.near && b.h.out && (b.deer || life.quiet < 0.9)) show(b.deer ? HERD.deer : HERD.goat, b.x, b.y + b.lift, b.z, b.size, b.yaw, b.pitch + b.run * 0.16 * Math.cos(b.beat * TAU + 0.6), 0, b.beat, b.act === 'jump' && b.hop ? 0 : b.step, b.run, b.neck, b.head, b.side, b.young, b.stag, b.own); }

  /* ---------- butterflies on the meadow. One of them likes to sit on your dragon's nose ---------- */
  const flies = [], WINGS = [[0.95, 0.30, 0.02], [0.10, 0.28, 0.85], [0.95, 0.70, 0.06], [0.90, 0.92, 0.86], [0.85, 0.16, 0.42], [0.20, 0.62, 0.72]], nose = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] };
  function flutter() { for (let i = 0; i < 40; i++) { let x = 0, z = 0; for (let k = 0; k < 20; k++) { const a = rnd() * TAU, r = i < 12 ? any(3, 11) : 5 + Math.sqrt(rnd()) * 26; x = 30 + Math.cos(a) * r; z = -12 + Math.sin(a) * r * 0.95; const g = ground(x, z); if (g > SEA + 2.6) break; } flies.push({ hx: x, hz: z, hy: ground(x, z), x, y: 0, z, t: any(0, 60), own: rnd(), col: WINGS[i % 6], yaw: 0, beat: rnd(), size: i ? any(0.58, 0.95) : 0.95, up: 0, sit: 0 }); } }
  function stepFlies(dt) {
    const near = eyeFar(30, -10) < 95; flies.near = near && night < 0.5 && !rough; if (!flies.near) return; const S = SPK.fly.s, still = S.mode === 'stand' && SPK.me && SPK.me.own;
    for (let i = 0; i < flies.length; i++) {
      const b = flies[i]; b.t += dt; const t = b.t, w = 0.75, ox = b.x, oz = b.z; let x = b.hx + 2.6 * Math.sin(t * 0.31 * w + b.own * 40) + 0.9 * Math.sin(t * 1.27 + b.own * 9), z = b.hz + 2.6 * Math.cos(t * 0.27 * w + b.own * 23) + 0.9 * Math.cos(t * 1.41 + b.own * 17), y = b.hy + 1.15 + 0.65 * Math.sin(t * 0.53 + b.own * 31) + 0.22 * Math.sin(t * 5.3 + b.own * 7); const d = Math.hypot(x - you.x, y - you.y - 1.5, z - you.z); if (you.flying && d < 11) b.up = Math.min(5, b.up + dt * 9); b.up *= Math.exp(-0.5 * dt); y += b.up;
      b.sit = ease(b.sit, i === 0 && still && you.still > 2.5 && you.still % 26 < 19 ? 1 : 0, i === 0 && still ? 1.1 : 3, dt); if (i === 0 && b.sit > 0.01) { SPK.dragon.spot(SPK.me, 'head', nose); const k = sst(0, 1, b.sit); x = lerp(x, nose.p[0] + nose.f[0] * 0.52, k); y = lerp(y, nose.p[1] + nose.f[1] * 0.52 + 0.10, k) + Math.sin(k * PI) * 0.5; z = lerp(z, nose.p[2] + nose.f[2] * 0.52, k); }
      b.x = x; b.y = y; b.z = z; const calm = b.sit > 0.97; if (calm) b.yaw += turnTo(b.yaw, S.yaw + PI + 0.5) * 2 * dt; else if (dt > 0) b.yaw += clamp(turnTo(b.yaw, Math.atan2(-(x - ox), -(z - oz))) * 6, -7, 7) * dt; b.beat = (b.beat + dt * (calm ? 0.45 : 6.5 + 3 * b.own)) % 1; b.calm = calm;
    }
  }
  /* (right in front of the camera they get smaller and vanish: nobody wants a butterfly as big as a dragon's face in a film) */
  function showFlies() { if (!flies.near) return; const S = HERD.butterfly; for (let i = 0; i < flies.length; i++) { const b = flies[i], c = b.col; if (SPK.Q.grass < 0.3 && i & 1) continue; const near = b.sit > 0.5 ? 1 : sst(2.2, 6.5, Math.hypot(b.x - camX, b.y - camY, b.z - camZ)); if (near < 0.05) continue; show(S, b.x, b.y, b.z, b.size * near, b.yaw, 0.25, 0, b.beat, 0.62, b.calm ? 0.55 : 0.85, 0, 0, c[0], c[1], c[2], b.own); } }

  /* ---------- fireflies over the grass at night: a cloud of them goes with you, each one stays where it is, and those left behind turn up again in front ---------- */
  const sparksAt = { n: 0, set: false }; function stepGlows() {
    const most = SPK.Q.grass < 0.3 ? 60 : GLOWS, on = night > 0.45 && !rough; sparksAt.n = on ? most : 0; if (!on) { sparksAt.set = false; return; } const R = 34, c = SPK.cam, fx = -Math.sin(SPK.yaw) * 20, fz = -Math.cos(SPK.yaw) * 20, cx = c[0] + fx, cz = c[2] + fz; let moved = 0;
    for (let i = 0; i < most; i++) { const o = i * AN, dx = glows[o] - cx, dz = glows[o + 2] - cz; if (sparksAt.set && dx * dx + dz * dz < R * R) continue; if (sparksAt.set && moved++ > 6) break; const a = rnd() * TAU, r = sparksAt.set ? R * any(0.75, 0.98) : R * Math.sqrt(rnd()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = ground(x, z), dry = h > SEA + 1.8 && h < 80; put(glows, o, FLY, x, h + any(0.6, 2.4), z, 0, 0, 0, 1e7, 0.34, 0.34, 0.72, 1.0, 0.24, dry ? 0.95 : 0, rnd(), -any(1, 90)); }
    sparksAt.set = true;
  }

  /* ---------- what you stir up yourself: spray and a wake over the water, leaves over the trees ---------- */
  const LEAVES = [[0.12, 0.24, 0.04], [0.34, 0.34, 0.05], [0.42, 0.20, 0.04]]; let leafN = 0;
  /* a dragon low over the water: its wake, the spray, and the splash when it dives in or comes out again */
  function skim(P, T, dt) {
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = P.flying && !P.wet && P.floor < SEA - 0.35 ? sst(9.0, 2.6, P.high) * sst(5, 13, P.v) : 0; P.k = ease(P.k, k, 6, dt); touch(T, P.x - s * 2.0, P.z - c * 2.0, k > 0.03 ? k : 0);
    if (P.wet !== P.under) { P.under = P.wet; if (P.v > 1) { splash(P.x, P.z, 1.9, P.vx, P.vz, 26); for (let e = 0; e < 3; e++) lie(RING, P.x, P.z, 0, 0, 3.4, 2, 9 + 4 * e, 0.6, e * 0.25); lie(FOAM, P.x, P.z, 0, 0, 5, 3, 6, 0.9); } }
    if (P.k <= 0.05) return; const q = SPK.Q.grass < 0.3 ? 0.5 : 1; for (P.spray += dt * 90 * P.k * q; P.spray >= 1; P.spray--) { const e = rnd() < 0.5 ? 1 : -1, l = any(0.4, 1.5), b = any(-1.5, 4.5); float_(DROP, P.x + s * b + c * e * l, SEA + 0.05, P.z + c * b - s * e * l, P.vx * any(0.30, 0.62) + c * e * any(1.5, 5), any(2.5, 6.5) * (0.6 + 0.4 * P.k), P.vz * any(0.30, 0.62) - s * e * any(1.5, 5), any(0.5, 1.0), any(0.05, 0.10), 0.05, 0.92, 0.97, 1.0, 0.85); }
    if (rnd() < dt * 26 * P.k * q) { const e = rnd() < 0.5 ? 1 : -1; float_(MIST, P.x + s * 3 + c * e * 0.8, SEA + 0.1, P.z + c * 3 - s * e * 0.8, P.vx * 0.5 + c * e * any(1, 4), any(1.2, 3.0), P.vz * 0.5 - s * e * any(1, 4), any(0.7, 1.2), 0.5, any(1.3, 2.2), 0.95, 0.98, 1.0, 0.34 * P.k); }
  }
  function stir(dt) {
    skim(you, tracks[0], dt); if (pal.on) skim(pal, tracks[3], dt); else { tracks[3].on = false; pal.under = false; } const s = Math.sin(you.yaw), c = Math.cos(you.yaw), sea = you.flying && !you.wet && you.floor < SEA - 0.35;
    /* the wing tips: they touch the water when you lean, or at the end of a deep beat */
    const D = SPK.fly.pose, sr = Math.sin(D.roll), cr_ = Math.cos(D.roll), gl_ = clamp(D.glide || 0, 0, 1), tipY = lerp(3.35 + 4.4 * Math.cos(((D.flap || 0) - 0.083) * TAU), 3.5, gl_) + (D.fold < 0.4 ? 0 : 9), span = lerp(5.5, 6.3, gl_) * (1 - 0.7 * (D.fold || 0));   // (where the wing tips are, as measured on the real dragon)
    for (let q = 1; q < 3; q++) { const e = q === 1 ? 1 : -1, y = you.high + e * span * sr + tipY * cr_, x = e * span * cr_ - tipY * sr, on = sea && y < 3.4 ? sst(3.4, 1.2, y) * sst(5, 10, you.v) : 0, px = you.x + c * x + s * 1.0, pz = you.z - s * x + c * 1.0; touch(tracks[q], px, pz, on); if (on > 0.25 && rnd() < dt * 34 * on) float_(DROP, px, SEA + 0.05, pz, you.vx * 0.35 + any(-1, 1), any(2, 5), you.vz * 0.35 + any(-1, 1), any(0.5, 0.9), 0.07, 0.05, 0.92, 0.97, 1.0, 0.9); }
    /* leaves: when you brush over the tops of the trees, or roar through between them */
    if (you.flying && !you.wet && you.v > 7 && you.floor > SEA + 1 && you.y - you.floor < 24) { const x = you.x - s * 1.5, z = you.z - c * 1.5, g = ground(x, z); if (you.y - g < 22 && g > SEA + 1) { const top = SPK.fly.tops(x, z), wood = top - g > 6, h = you.y - top, n = wood ? sst(8.5, 2.0, h) * sst(7, 16, you.v) : 0; if (n > 0.02 && !(SPK.snow > 0)) for (leafN += dt * 42 * n; leafN >= 1; leafN--) { const e = any(-4.5, 4.5), b = any(-1, 6), r = rnd(), col = LEAVES[r < 0.62 ? 0 : r < 0.85 ? 1 : 2]; float_(LEAF, x + c * e + s * b, top - any(0.5, 2.5), z - s * e + c * b, you.vx * any(0.15, 0.55) + c * e * 0.5 + any(-2, 2), any(3, 8), you.vz * any(0.15, 0.55) - s * e * 0.5 + any(-2, 2), any(2.4, 4.6), 0.24, 0.24, col[0], col[1], col[2], 1); } } }
  }

  /* ================================================= the village: "A home for everybody" =================================================
     All that stands still is one shape, drawn in one call. Every piece knows when its turn comes and out of which spot it grows, so the whole village comes out of the ground by itself while life.village goes from 0 to 1.
     The middle of the meadow stays free (14 blocks all round), and so does the way out to the north, above a height of 7 */
  const WOOD = 0, WEAVE = 1, STRAW = 2, CLOTH = 3, PANE = 4, LAMP = 5, STONE = 6, PAINT = 7, SHINY = 8;
  function Yard() { this.f = []; this.u = []; this.n = []; this.i = []; this.count = 0; this.o = [0, 0, 0]; this.c = 1; this.s = 0; this.k = 1; this.when = 0; }
  /* from here on everything is told as seen from this spot: turned by yaw, k times as large. when: 0..1, its turn to grow */
  Yard.prototype.at = function (x, y, z, yaw, k, when) { this.o = [x, y, z]; this.c = Math.cos(yaw || 0); this.s = Math.sin(yaw || 0); this.k = k || 1; this.when = when; this.pin = null; return this; };
  Yard.prototype.world = function (p) { const k = this.k; return [this.o[0] + (p[0] * this.c + p[2] * this.s) * k, this.o[1] + p[1] * k, this.o[2] + (-p[0] * this.s + p[2] * this.c) * k]; };
  /* a cloth of points. f(u, v) gives [x, y, z, red, green, blue, stuff, U, V, shade]; seen from outside u runs to the right and v upwards. ring: the last column is the first one again */
  Yard.prototype.sheet = function (nu, nv, f, ring) {
    const b = this.count, W = nu + 1, P = [], N = new Float32Array(W * (nv + 1) * 3), I = this.i, O = this.pin || this.o; let thin = false;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv, i, j), w = this.world(q); P.push(w); this.f.push(w[0], w[1], w[2], q[7] || 0, q[8] || 0, O[0], O[1], O[2], this.when); if (q[6] === CLOTH) thin = true; this.u.push(q[3], q[4], q[5], q[6] || 0, q[9] === undefined ? 1 : q[9]); this.count++; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, B = a + 1, c = a + W, d = c + 1; for (const t of [[a, B, d], [a, d, c]]) { const p = P[t[0]], q = P[t[1]], r = P[t[2]], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-12) continue; I.push(b + t[0], b + t[1], b + t[2]); if (thin) I.push(b + t[0], b + t[2], b + t[1]); for (const e of t) { N[e * 3] += x; N[e * 3 + 1] += y; N[e * 3 + 2] += z; } } }
    if (ring) for (let j = 0; j <= nv; j++) { const a = j * W * 3, e = a + nu * 3; for (let k = 0; k < 3; k++) N[a + k] = N[e + k] = N[a + k] + N[e + k]; }
    for (let i = 0; i < P.length; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; this.n.push(N[i * 3] / l, N[i * 3 + 1] / l, N[i * 3 + 2] / l); }
  };
  /* turned on a wheel: prof = [radius, height, shade] from the bottom up. col, stuff; ru, rv: how often its pattern goes round and up */
  Yard.prototype.wheel = function (prof, n, col, stuff, ru, rv, o) { o = o || {}; this.sheet(n, prof.length - 1, (u, v, i, j) => { const p = prof[j], a = u * TAU + (o.off || 0), r = p[0] * (o.bend ? o.bend(a, p[1]) : 1), c = o.tint ? o.tint(a, p[1], col) : col, w = o.lean ? o.lean(p[1]) : [0, 0]; return [(o.x || 0) + Math.sin(a) * r + w[0], (o.y || 0) + p[1], (o.z || 0) + Math.cos(a) * r + w[1], c[0], c[1], c[2], stuff, (o.u0 || 0) + u * ru, (j / (prof.length - 1)) * rv, p[2]]; }, true); };
  /* a branch, a rope, a frame: along points [x, y, z], as thick as r(t) */
  Yard.prototype.rod = function (P, n, r, col, stuff, o) {
    o = o || {}; let up = o.up || [0, 1, 0]; const m = P.length - 1, R = P.map((p, k) => { const d = v3.norm(v3.sub(P[Math.min(m, k + 1)], P[Math.max(0, k - 1)])); let s = v3.cross(d, up); if (v3.len(s) < 0.1) s = v3.cross(d, [1, 0, 0.1]); s = v3.norm(s); const u = v3.cross(s, d); up = u; return { p, s, u }; }); let L = 0;
    this.sheet(n, m, (u, v, i, j) => { const q = R[j], a = -(i % n) / n * TAU, t = j / m, k = typeof r === 'function' ? r(t) : r, x = Math.cos(a) * k, y = Math.sin(a) * k; if (i === 0 && j) L += v3.len(v3.sub(P[j], P[j - 1])); return [q.p[0] + q.s[0] * x + q.u[0] * y, q.p[1] + q.s[1] * x + q.u[1] * y, q.p[2] + q.s[2] * x + q.u[2] * y, col[0], col[1], col[2], stuff, u, L * 0.6, o.dim || 1]; }, true);
  };
  const line = (A, B, n, sag) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t) - (sag || 0) * 4 * t * (1 - t), lerp(A[2], B[2], t)]); } return o; };
  const smooth = (P, n) => { const m = P.length - 1, o = []; for (let i = 0; i <= n; i++) { const x = i / n * m, k = Math.min(m - 1, Math.floor(x)), f = x - k, g = e => P[clamp(e, 0, m)]; o.push([0, 1, 2].map(e => cr(g(k - 1)[e], g(k)[e], g(k + 1)[e], g(k + 2)[e], f))); } return o; };

  const TWIG = [0.30, 0.185, 0.095], BARK = [0.17, 0.105, 0.060], HAY = [0.40, 0.255, 0.075], GLOWS_ = [[1.0, 0.27, 0.03], [1.0, 0.47, 0.06], [1.0, 0.13, 0.05], [0.98, 0.17, 0.30], [0.08, 0.72, 0.50], [0.36, 0.23, 1.0]], KIN = [[0.72, 0.09, 0.03], [0.14, 0.08, 0.36], [0.86, 0.66, 0.24], [0.42, 0.20, 0.07], [0.03, 0.42, 0.40], [0.05, 0.22, 0.62], [0.72, 0.86, 0.95]];
  const lamps_ = [];   // (every lantern and window, for the soft light round it: [x, y, z, how wide, colour, when])
  /* a round hut of woven branches with a roof of straw, a door and three windows. r: how wide */
  function hut(Y, x, z, face, r, when, hue) {
    const y = ground(x, z) - 0.35, H = r * 0.98, lean = q => { const t = clamp((q - H) / (r * 1.25), 0, 1); return [0.42 * r * t * t * t, 0.16 * r * t * t]; }; Y.at(x, y, z, face, 1, when);
    Y.wheel([[r * 0.90, 0, 0.45], [r * 0.99, H * 0.22, 0.8], [r * 1.02, H * 0.48, 1], [r * 0.99, H * 0.75, 0.85], [r * 0.90, H * 1.05, 0.45]], 28, TWIG, WEAVE, 30, 9);
    /* the roof: four skirts of straw, one over the other */
    for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1.45) / 4, R = t => r * (1.36 - 1.30 * Math.pow(t, 0.80)), h = t => H * 0.86 + r * 1.62 * (0.16 * t + 0.84 * Math.pow(t, 1.25)); Y.wheel([[R(a) * 0.93, h(a) - 0.02 * r, 0.40], [R(a) * 1.03, h(a) - 0.05 * r, 0.85], [R(a) * 1.02, h(a) + 0.05 * r, 1], [R(lerp(a, Math.min(b, 1), 0.5)) + 0.03 * r, h(lerp(a, Math.min(b, 1), 0.5)), 1], [Math.max(R(Math.min(b, 1)), 0.0) + (k > 2 ? -0.05 * r : 0.02 * r), h(Math.min(b, 1)), 0.75]], 24, mix3(HAY, hue, 0.35 + 0.1 * k), STRAW, 22, 1.4, { lean, bend: (q, e) => 1 + 0.025 * Math.sin(q * 7 + k * 2) }); }
    const tip_ = lean(H * 0.86 + r * 1.62); Y.wheel([[0.10 * r, 0, 1], [0.13 * r, 0.05 * r, 1], [0.09 * r, 0.13 * r, 1], [0.0, 0.17 * r, 1]], 10, KIN[Math.floor(when * 40) % 7], PAINT, 1, 1, { x: tip_[0], z: tip_[1], y: H * 0.86 + r * 1.60 });
    const wall = q => r * (1.02 - 0.12 * Math.pow(Math.abs(q / H - 0.48) * 1.9, 2));
    const hole = (ang, hy, w, h, arch, c) => {   // a door or a window: a pane of warm light, and a frame of branches round it
      const put_ = (a, e, out) => { const X = Math.cos(a) * w * e, V = hy + (arch ? Math.max(Math.sin(a) * h, -h * 0.92) : Math.sin(a) * h) * e, R = Math.sqrt(Math.max(wall(V) * wall(V) - X * X, 0.1)) + out, s = Math.sin(ang), d = Math.cos(ang); return [X * d + R * s, V, -X * s + R * d]; };
      Y.sheet(16, 2, (u, v) => { const a = u * TAU, e = v, q = put_(a, 1 - e, 0.05 + 0.02 * (1 - e)); return [...q, c[0], c[1], c[2], PANE, Math.cos(a) * (1 - e), Math.sin(a) * (1 - e) + (arch ? 9 : 0), 1]; }); const F = []; for (let i = 0; i <= 16; i++) F.push(put_(i / 16 * TAU, 1.04, 0.09)); Y.rod(F, 6, 0.10 * (arch ? 1.5 : 1), BARK, WOOD, { up: [Math.sin(ang), 0, Math.cos(ang)] }); const q = Y.world(put_(0, 0, 0.5)); lamps_.push([q[0], q[1], q[2], arch ? 2.6 : 2.0, c, when + 0.15]); };
    hole(0, H * 0.42, r * 0.27, H * 0.46, true, [1.0, 0.46, 0.11]); for (const a of [0.95, -0.95, 2.6]) hole(a, H * 0.56, r * 0.17, r * 0.17, false, [1.0, 0.52, 0.14]);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.35; if (Math.abs(turnTo(a, 0)) < 0.3) continue; const R = r * 1.03, s = Math.sin(a), c = Math.cos(a); Y.rod([[s * R * 0.92, 0, c * R * 0.92], [s * R * 1.03, H * 0.45, c * R * 1.03], [s * R * 0.93, H * 1.02, c * R * 0.93]], 5, 0.085, BARK, WOOD); }   // (posts)
  }
  /* a nest like a big basket: woven outside, straw inside. SEAT: how high whoever lies in it is above the ground */
  const SEAT = 0.95; function nest(Y, x, z, r, when, eggs) {
    const y = ground(x, z) - 0.25; Y.at(x, y, z, x, 1, when); const wob = a => 1 + 0.035 * Math.sin(a * 5 + x) + 0.02 * Math.sin(a * 11);
    Y.wheel([[r * 0.80, 0, 0.4], [r * 0.95, 0.45, 0.75], [r * 1.02, 0.95, 0.95], [r * 1.03, 1.40, 1], [r * 0.97, 1.66, 1], [r * 0.86, 1.62, 0.9], [r * 0.78, 1.36, 0.6]], 26, TWIG, WEAVE, 26, 7, { bend: wob }); Y.wheel([[r * 0.80, 1.44, 0.6], [r * 0.66, 1.20, 0.8], [r * 0.36, 1.14, 1], [0.0, 1.16, 1]], 16, HAY, STRAW, 14, 3);
    for (let k = 0; k < 15; k++) { const a = k / 15 * TAU + any(-0.1, 0.1), t = any(0.3, 0.7) * (k % 2 ? 1 : -1), R = r * 1.0, h = any(0.5, 1.6), s = i => { const q = a + t * i, w = R * (1 + 0.09 * i * i); return [Math.sin(q) * w, h + 0.28 * i * i * (k % 3 ? 1 : 0.2), Math.cos(q) * w]; }; Y.rod([s(-1), s(-0.3), s(0.4), s(1)], 4, u => 0.065 * (1 - 0.6 * u), k % 3 ? TWIG : BARK, WOOD); }
    for (let k = 0; k < (eggs || 0); k++) { const a = k * 2.2 + 0.4; Y.wheel([[0, 0, 0.4], [0.27, 0.10, 0.6], [0.37, 0.34, 0.9], [0.31, 0.66, 1], [0.15, 0.90, 1], [0, 0.98, 1]], 14, [[0.62, 0.80, 0.86], [0.85, 0.60, 0.44], [0.70, 0.62, 0.86]][k % 3], PAINT, 3, 2, { x: Math.sin(a) * 0.62, z: Math.cos(a) * 0.62, y: 1.10 }); }
  }
  /* a string between two places, with lanterns or with little flags. Everything on it grows from the string */
  function garland(Y, A, B, when, flags) {
    const L = Math.hypot(A[0] - B[0], A[2] - B[2]), sag = L * 0.10, P = line(A, B, 14, sag); Y.at(0, 0, 0, 0, 1, when); Y.pin = [(A[0] + B[0]) / 2, Math.max(A[1], B[1]), (A[2] + B[2]) / 2]; Y.rod(P, 4, 0.032, [0.20, 0.15, 0.10], WOOD); const at = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sag * 4 * t * (1 - t), lerp(A[2], B[2], t)], yaw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]);
    if (flags) { const n = Math.round(L / 0.95); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), c = KIN[i % 7]; Y.at(p[0], p[1], p[2], yaw, 1, when + 0.10 + 0.10 * i / n); Y.sheet(2, 3, (u, v) => [(u - 0.5) * 0.62 * v, -0.78 * (1 - v), 0, c[0], c[1], c[2], CLOTH, u, 1 - v, 1]); } return; }
    const n = Math.max(3, Math.round(L / 1.75)); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), c = GLOWS_[(i * 5 + Math.round(A[0])) % 6], s = 0.86 + 0.28 * ((i * 7) % 3) / 2; Y.at(p[0], p[1], p[2], yaw + 0.4, s, when + 0.10 + 0.12 * i / n); Y.wheel([[0.09, -0.80, 0.8], [0.23, -0.72, 1], [0.32, -0.52, 1], [0.31, -0.34, 1], [0.20, -0.16, 1], [0.09, -0.09, 0.8]], 10, c, LAMP, 6, 1); Y.wheel([[0.13, -0.13, 0.7], [0.12, -0.04, 0.9], [0.0, 0.02, 1]], 8, BARK, WOOD, 1, 1); lamps_.push([p[0], p[1] - 0.45 * s, p[2], 1.7, c, when + 0.14 + 0.12 * i / n]); }
  }
  function pole(Y, x, z, h, when) { const y = ground(x, z) - 0.4, b = any(-0.35, 0.35), e = any(-0.3, 0.3); Y.at(x, y, z, 0, 1, when); Y.rod(smooth([[0, 0, 0], [b * 0.6, h * 0.35, e * 0.5], [b, h * 0.7, e], [0, h + 0.4, 0]], 7), 6, t => 0.17 - 0.08 * t, BARK, WOOD); Y.rod(smooth([[0, h + 0.15, 0], [0.25, h + 0.45, 0.1], [0.30, h + 0.85, 0.05]], 3), 4, t => 0.075 * (1 - 0.7 * t), BARK, WOOD); return [x, y + h + 0.3, z]; }
  /* the slide for the little ones: once round a tree, from a small house in its branches down to the grass. slideAt(t): where one is on the way down */
  const TREE = [40.5, -24.5], SLIDE = []; function slideWay() { const g = ground(TREE[0], TREE[1]); for (let i = 0; i <= 40; i++) { const t = i / 40, a = 0.31 + t * 5.05, r = 2.35 + 1.15 * t; SLIDE.push([TREE[0] + Math.sin(a) * r, g + 4.55 - 3.55 * (t * 0.86 + 0.14 * t * t), TREE[1] + Math.cos(a) * r]); } const e = SLIDE[40], p = SLIDE[39], dx = e[0] - p[0], dz = e[2] - p[2], l = Math.hypot(dx, dz); for (let i = 1; i <= 6; i++) { const x = e[0] + dx / l * i * 0.45, z = e[2] + dz / l * i * 0.45; SLIDE.push([x, Math.max(ground(x, z) + 0.75, e[1] - 0.06 * i * (1 - i / 14)), z]); } }
  const slideAt = (t, o) => { const x = clamp(t, 0, 1) * (SLIDE.length - 1), i = Math.min(SLIDE.length - 2, Math.floor(x)), f = x - i; for (let k = 0; k < 3; k++) o[k] = lerp(SLIDE[i][k], SLIDE[i + 1][k], f); return o; };
  function treeHouse(Y, when) {
    const g = ground(TREE[0], TREE[1]), h = 4.15; Y.at(TREE[0], g, TREE[1], 0, 1, when); Y.wheel([[0.35, h - 0.22, 0.4], [1.92, h - 0.22, 0.5], [2.02, h - 0.10, 0.9], [1.96, h, 1], [0.40, h + 0.02, 0.9]], 20, [0.40, 0.25, 0.13], WOOD, 10, 2); for (let k = 0; k < 6; k++) { const step_ = (TAU - 1.3) / 5, a = 0.65 + k * step_, s = Math.sin(a) * 1.9, c = Math.cos(a) * 1.9; Y.rod([[s, h, c], [s * 1.02, h + 0.95, c * 1.02]], 5, 0.07, BARK, WOOD); if (k < 5) Y.rod([0, 0.25, 0.5, 0.75, 1].map(t => { const q = a + t * step_; return [Math.sin(q) * 1.94, h + 0.90, Math.cos(q) * 1.94]; }), 5, 0.055, BARK, WOOD); Y.rod([[Math.sin(a) * 0.35, h - 1.7, Math.cos(a) * 0.35], [s * 0.93, h - 0.2, c * 0.93]], 5, 0.09, BARK, WOOD); }
    for (let k = 0; k < 8; k++) { const y = 0.45 + k * 0.52, a = -0.24, s = Math.sin(a), c = Math.cos(a), R = 2.6 - 0.09 * k; Y.rod([[s * R - c * 0.42, y, c * R + s * 0.42], [s * R + c * 0.42, y, c * R - s * 0.42]], 5, 0.055, TWIG, WOOD); } for (const e of [-1, 1]) { const a = -0.24, s = Math.sin(a), c = Math.cos(a); Y.rod([[s * 2.7 - c * 0.42 * e, 0, c * 2.7 + s * 0.42 * e], [s * 1.9 - c * 0.42 * e, h + 0.7, c * 1.9 + s * 0.42 * e]], 5, 0.07, BARK, WOOD); }   // (a ladder)
    const m = SLIDE.length - 1, side = j => { const a = SLIDE[Math.max(0, j - 1)], b = SLIDE[Math.min(m, j + 1)], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }; Y.at(0, 0, 0, 0, 1, when + 0.10); Y.pin = [TREE[0], g, TREE[1]];
    for (const inner of [1, 0]) Y.sheet(8, m, (u, v, i, j) => { const p = SLIDE[j], s = side(j), a = (u - 0.5) * 2.7, w = Math.sin(a) * (inner ? 0.72 : 0.80), d = (1 - Math.cos(a)) * (inner ? 0.62 : 0.66) - (inner ? 0 : 0.10), q = inner ? 1 : -1, stripe = Math.floor(v * m / 2.5) % 2; const c = stripe ? [0.03, 0.44, 0.46] : [0.95, 0.72, 0.18]; return [p[0] + s[0] * w * q, p[1] + d, p[2] + s[1] * w * q, c[0], c[1], c[2], PAINT, u, v * 20, inner ? 0.62 + 0.38 * Math.abs(u - 0.5) * 2 : 0.6]; });
    for (const e of [-1, 1]) Y.rod(SLIDE.map((p, j) => { const s = side(j); return [p[0] + s[0] * 0.75 * e, p[1] + 0.50, p[2] + s[1] * 0.75 * e]; }), 6, 0.09, [0.90, 0.32, 0.10], PAINT); for (const j of [9, 18, 27, 36]) { const p = SLIDE[j]; Y.rod([[p[0], ground(p[0], p[2]) - 0.3, p[2]], [p[0], p[1] - 0.06, p[2]]], 6, 0.10, BARK, WOOD); }
  }
  /* the long table: fish on wooden plates, bowls of berries, two candles */
  function table(Y, x, z, yaw, when) {
    const g = Math.max(ground(x - 3, z), ground(x + 3, z), ground(x, z)); Y.at(x, g, z, yaw, 1, when); const L = 4.6, W = 1.05, T = 1.62, C = [0.46, 0.29, 0.15]; Y.sheet(24, 4, (u, v) => { const a = u * TAU, e = [0.30, 1.0, 1.02, 0.98, 0.0][Math.round(v * 4)], y = [T - 0.22, T - 0.20, T - 0.08, T, T][Math.round(v * 4)], q = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), 1 / 6), X = Math.sin(a) * q * L * e, Z = Math.cos(a) * q * W * e; return [X, y, Z, C[0], C[1], C[2], WOOD, Z * 1.6, X * 0.5, v < 0.3 ? 0.5 : 1]; }, true);
    for (const e of [-1, 1]) for (const f of [-1, 1]) Y.rod([[e * 3.6, -0.4, f * 0.85], [e * 3.3, T - 0.15, f * 0.6]], 6, 0.13, BARK, WOOD);
    const SV = [[0.42, 0.60, 0.70], [0.85, 0.42, 0.24], [0.30, 0.55, 0.42]]; for (let k = 0; k < 6; k++) { const X = -3.85 + k * 1.54, Z = k % 2 ? 0.34 : -0.30, c = SV[k % 3], a = 0.5 - 0.35 * k; Y.wheel([[0.30, 0, 0.6], [0.50, 0.02, 0.8], [0.56, 0.09, 1], [0.46, 0.06, 0.9], [0, 0.05, 1]], 14, [0.30, 0.18, 0.09], WOOD, 3, 1, { x: X, z: Z, y: T });
      const ca = Math.cos(a), sa = Math.sin(a), put_ = (f, w, h) => [X + f * ca + w * sa, T + 0.17 + h, Z - f * sa + w * ca], prof = [[-0.62, 0.015], [-0.50, 0.09], [-0.22, 0.17], [0.10, 0.15], [0.36, 0.07], [0.48, 0.035]]; Y.sheet(8, 5, (u, v, i, j) => { const q = -u * TAU, p = prof[j], w = put_(p[0], Math.cos(q) * p[1], Math.sin(q) * p[1] * 0.62), hi = Math.sin(q) > 0; return [...w, hi ? c[0] : 0.75, hi ? c[1] : 0.78, hi ? c[2] : 0.78, SHINY, u * 4, v * 5, 1]; }, true); Y.sheet(2, 1, (u, v) => { const w = put_(0.44 + 0.30 * v, (u - 0.5) * 0.44 * v, 0.02); return [...w, c[0], c[1], c[2], SHINY, 0, 0, 1]; }); }
    for (const X of [-2.3, 0.75, 3.1]) { Y.wheel([[0.16, 0, 0.6], [0.32, 0.10, 0.9], [0.38, 0.26, 1], [0.33, 0.25, 0.8], [0.0, 0.20, 0.7]], 12, [0.55, 0.30, 0.16], PAINT, 1, 1, { x: X, z: 0.05, y: T }); for (let k = 0; k < 6; k++) { const a = k * 1.05, R = k < 5 ? 0.17 : 0; Y.wheel([[0, -0.09, 0.6], [0.085, 0, 0.9], [0, 0.09, 1]], 7, k % 2 ? [0.62, 0.03, 0.06] : [0.30, 0.05, 0.34], PAINT, 1, 1, { x: X + Math.cos(a) * R, z: 0.05 + Math.sin(a) * R, y: T + 0.30 + (k < 5 ? 0 : 0.10) }); } }
    for (const X of [-0.8, 2.2]) { Y.wheel([[0.09, 0, 0.8], [0.09, 0.42, 1], [0.0, 0.44, 1]], 8, [0.92, 0.86, 0.70], PAINT, 1, 1, { x: X, z: -0.42, y: T }); Y.wheel([[0.0, 0.42, 1], [0.06, 0.52, 1], [0.045, 0.62, 1], [0, 0.78, 1]], 7, [1.0, 0.62, 0.20], LAMP, 1, 1, { x: X, z: -0.42, y: T, u0: 9 }); const q = Y.world([X, T + 0.6, -0.42]); lamps_.push([q[0], q[1], q[2], 1.5, [1.0, 0.58, 0.20], when + 0.2]); }
  }
  function hearth(Y, x, z, when) { const g = ground(x, z); Y.at(x, g, z, 0, 1, when); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, r = 1.35, s = any(0.30, 0.42); Y.wheel([[0, -0.3, 0.5], [s, -0.1, 0.6], [s * 1.05, 0.22, 0.9], [s * 0.6, 0.50, 1], [0, 0.56, 1]], 7, [0.24, 0.22, 0.20], STONE, 1, 1, { x: Math.sin(a) * r, z: Math.cos(a) * r, bend: q => 1 + 0.16 * Math.sin(q * 3 + k) }); } for (let k = 0; k < 5; k++) { const a = k * 1.26; Y.rod([[Math.sin(a) * 1.0, 0.12, Math.cos(a) * 1.0], [Math.sin(a) * -0.15, 0.62, Math.cos(a) * -0.15]], 6, 0.13, [0.07, 0.045, 0.03], WOOD); } }
  /* a washing line. (A dragon needs four socks) */
  function washing(Y, A, B, when) {
    Y.at(0, 0, 0, 0, 1, when); Y.pin = [(A[0] + B[0]) / 2, A[1], (A[2] + B[2]) / 2]; Y.rod(line(A, B, 8, 0.35), 4, 0.03, [0.5, 0.42, 0.3], WOOD); const yaw = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), C = [[0.75, 0.10, 0.08], [0.06, 0.32, 0.62]], CR = [0.90, 0.84, 0.70];
    for (let k = 0; k < 4; k++) { const t = 0.14 + k * 0.145, p = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 1.4 * t * (1 - t), lerp(A[2], B[2], t)]; Y.at(p[0], p[1], p[2], yaw, 1, when + 0.1 + 0.02 * k); Y.sheet(2, 8, (u, v) => { const h = (1 - v) * 1.28, foot = sst(0.84, 1.0, h), w = lerp(0.24, 0.20, sst(0, 0.8, h)), c = Math.floor(h * 6.5) % 2 ? C[k % 2] : CR; return [(u - 0.5) * 2 * w + foot * (0.10 + 0.30 * u), -h, 0, c[0], c[1], c[2], CLOTH, u, h * 0.55, 1]; }); }
    { const t = 0.80, p = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 1.4 * t * (1 - t), lerp(A[2], B[2], t)]; Y.at(p[0], p[1], p[2], yaw, 1, when + 0.2); Y.sheet(6, 5, (u, v) => { const c = Math.floor(u * 6) % 2 ? [0.95, 0.70, 0.16] : [0.05, 0.42, 0.40]; return [(u - 0.5) * 1.5, -(1 - v) * 1.0, 0, c[0], c[1], c[2], CLOTH, u, (1 - v) * 0.8, 1]; }); }
  }
  /* mushrooms and flowers in little groups */
  function posy(Y, x, z, when) { for (let k = 0; k < 4; k++) { const a = rnd() * TAU, r = any(0.1, 0.9), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, h = any(0.55, 1.15), w = any(0.22, 0.44); Y.at(X, ground(X, Z) - 0.08, Z, a, 1, when + 0.03 * k); Y.rod([[0, 0, 0], [0.04, h * 0.6, 0], [0, h, 0.02]], 6, t => w * (0.30 - 0.08 * t), [0.82, 0.76, 0.64], PAINT); Y.wheel([[w * 0.30, h - 0.05, 0.5], [w * 0.98, h - 0.06, 0.7], [w * 1.02, h + 0.03, 1], [w * 0.80, h + w * 0.42, 1], [w * 0.40, h + w * 0.66, 1], [0, h + w * 0.72, 1]], 12, [[0.80, 0.07, 0.05], [0.88, 0.40, 0.07], [0.42, 0.22, 0.62]][Math.floor(rnd() * 3)], PAINT, 3, 2); } }
  const FIRE = [23.2, 0, -25.6];

  /* the falls stand among rocks: they are part of the same shape, but always there */
  function rocks_(Y) {
    const one = (x, z, r, h, sink) => { const g = ground(x, z), e = rnd() * 9; if (g < SEA) { h = Math.max(h, SEA - g + sink + 0.45 + 0.45 * rnd()); r = Math.max(r, h * 0.68); }   // (those in the water look a little out of it)
      Y.at(x, g - sink, z, rnd() * TAU, 1, -1); Y.wheel([[r * 0.75, -0.3, 0.4], [r, h * 0.22, 0.7], [r * 0.95, h * 0.52, 0.95], [r * 0.76, h * 0.79, 1], [r * 0.42, h * 0.95, 1], [0, h, 1]], 12, [0.23, 0.215, 0.195], STONE, 3, 2, { bend: (a, q) => 1 + 0.17 * Math.sin(a * 2 + e) + 0.10 * Math.sin(a * 5 + e * 2 + q * 2) }); };
    for (const f of FALLS) { const w = f.way, n = w.length, a = w[n - 1], b = w[n - 2], dx = -f.go[1], dz = f.go[0]; for (const e of [-1, 1]) { one(a[0] + dx * e * (f.wide + 1.1) - f.go[0] * 0.4, a[1] + dz * e * (f.wide + 1.1) - f.go[1] * 0.4, 1.35, 1.9, 0.5); one(a[0] + dx * e * (f.wide + 1.7) - f.go[0] * 2.4, a[1] + dz * e * (f.wide + 1.5) - f.go[1] * 2.4, 1.0, 1.2, 0.4); one(b[0] + dx * e * (f.wide + 0.9), b[1] + dz * e * (f.wide + 0.9), 0.75, 0.9, 0.3); } for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; one(w[0][0] + Math.cos(q) * f.wide * 0.8, w[0][1] + Math.sin(q) * f.wide * 0.8, any(0.6, 1.0), any(0.8, 1.3), 0.35); }
      for (const e of [-1, 1, 0.3]) one(f.foot[0] + dx * e * (f.wide + 1.0) + f.go[0] * (e === 0.3 ? 2.4 : 0.2), f.foot[2] + dz * e * (f.wide + 1.0) + f.go[1] * (e === 0.3 ? 2.4 : 0.2), any(0.9, 1.4), f.to ? any(2.0, 3.0) : any(1.0, 1.5), 0.6); }
  }

  const STILL_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in vec4 aB; layout(location=3) in vec4 aN; layout(location=4) in vec4 aC; uniform float uGrow; out vec3 vRp, vN, vO; out vec4 vC, vT;
  void main() {
    float m = floor(aC.a * 255.0 / 16.0 + 0.5), g = aB.w < 0.0 ? 1.0 : clamp((uGrow * 1.30 - aB.w) / 0.20, 0.0, 1.0), e = g - 1.0, s = g <= 0.0 ? 0.0 : 1.0 + 2.6 * e * e * e + 1.6 * e * e, t = e * e * 2.2; vec3 p = aP - aB.xyz, n = aN.xyz;
    if (m > 2.5 && m < 3.5) { float w = aT.y * aT.y, q = uTime * 4.2 + aB.x * 1.3 + aB.z; vec3 o = vec3(0.32 * sin(q * 0.31) + 0.12, 0.05, 0.25) * w; o += n * 0.10 * sin(q - aT.y * 2.6) * w; p += o; n = normalize(n + vec3(0.0, 0.45 * cos(q - aT.y * 2.6) * aT.y, 0.0)); }
    else if (m > 4.5 && m < 5.5 && aT.x < 8.0) { float a = 0.10 * sin(uTime * 1.1 + aB.x * 1.7 + aB.z); p.xy = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
    if (e < 0.0) { float c = cos(t), k = sin(t); p.xz = vec2(p.x * c + p.z * k, -p.x * k + p.z * c); n.xz = vec2(n.x * c + n.z * k, -n.x * k + n.z * c); p *= vec3(mix(0.7, 1.0, g), 1.0, mix(0.7, 1.0, g)) * s; }
    vO = aP; vRp = aB.xyz - uCam + p; vN = n; vC = vec4(aC.rgb, m); vT = vec4(aT, aN.w, 0.0); gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const STILL_FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO; in vec4 vC, vT; out vec4 outColor; uniform float uDusk;
  void main() {
    float m = floor(vC.a + 0.5), ao = vT.z, rough = 0.9, f0 = 0.03, d = length(vRp); vec3 n = normalize(vN), v = -vRp / max(d, 0.001), a = vC.rgb * vC.rgb, glow = vec3(0.0); vec2 q = vT.xy; if (m > 2.5 && m < 3.5 && dot(n, v) < 0.0) n = -n;
    if (m < 0.5) { float s = nzV(vec2(q.x * 7.0, q.y * 1.3) + vO.xz * 0.4), w = nzF(vO.xz * 0.8 + vO.y); a *= 0.62 + 0.62 * s + 0.25 * (w - 0.45); }   // wood
    else if (m < 1.5) {   // branches woven in and out of upright ones
      float row = floor(q.y), y = fract(q.y) - 0.5, fw = fwidth(q.y), near = 1.0 - smoothstep(0.22, 0.75, fw), over = sin(3.14159 * (q.x + row)), h = hash21(vec2(row, 3.1)), k = 0.5 + 0.5 * over, gap = smoothstep(0.26, 0.50, abs(y)); vec3 up = vec3(0.0, 1.0, 0.0), sd = normalize(cross(up, n) + 0.0001);
      n = normalize(n + near * (up * y * 1.15 + sd * cos(3.14159 * (q.x + row)) * 0.42)); a *= mix(1.0, (0.66 + 0.46 * k) * (1.0 - 0.62 * gap) * (0.75 + 0.5 * h), near); a *= 0.72 + 0.56 * nzV(vec2(q.x * 2.2 + h * 9.0, q.y * 7.0)); a = mix(a, a * vec3(1.35, 1.12, 0.75), step(0.72, h)); ao *= mix(1.0, 1.0 - 0.55 * gap, near); }
    else if (m < 2.5) { float s = nzV(vec2(q.x * 9.0, q.y * 0.9) + vO.y * 0.2), w = nzF(vO.xz * 0.5 + vO.y * 0.3); a *= 0.55 + 0.80 * s; a = mix(a, vec3(0.060, 0.105, 0.022), smoothstep(0.52, 0.72, w) * 0.65 * smoothstep(-0.2, 0.6, n.y)); n = normalize(n + (s - 0.5) * 0.55 * vec3(n.z, 0.0, -n.x)); glow = a * uSunCol * 0.05; }   // straw, with moss on it
    else if (m < 3.5) { a *= 0.85 + 0.3 * nzV(vO.xy * 9.0); glow = a * uSunCol * 0.35 * max(dot(-n, uSun), 0.0); }   // cloth, with light shining through
    else if (m < 4.5) { bool door = q.y > 4.0; vec2 p = door ? q - vec2(0.0, 9.0) : q; float r = length(p), bars = door ? 0.0 : max(smoothstep(0.13, 0.07, abs(p.x)), smoothstep(0.13, 0.07, abs(p.y))), low = door ? smoothstep(0.9, -0.7, p.y) : smoothstep(1.1, -0.2, r); a = vec3(0.10, 0.06, 0.03); rough = 0.3; glow = vC.rgb * vC.rgb * mix(0.35, 1.0, low) * mix(0.55, 1.55 / uExpo, uDusk) * (0.94 + 0.06 * sin(uTime * 7.0 + vO.x * 3.0)) * (1.0 - 0.93 * bars) * (1.0 - 0.45 * smoothstep(0.75, 1.0, r)); }
    else if (m < 5.5) { float rib = q.x > 8.0 ? 1.0 : 0.82 + 0.18 * abs(sin(q.x * 3.14159)), e = max(dot(n, v), 0.0); glow = vC.rgb * vC.rgb * (0.45 + 0.75 * e) * rib * mix(0.75, 2.0 / uExpo, uDusk) * (0.93 + 0.07 * sin(uTime * 5.3 + vO.x * 5.0 + vO.z * 3.0)); glow += vec3(1.0, 0.75, 0.40) * e * e * e * 0.36 / uExpo * uDusk; a *= 0.6; rough = 0.6; }   // a paper lantern
    else if (m < 6.5) { float w = nzF(vO.xz * 0.9 + vO.y * 0.7), s = nzV(vO.xy * 3.0 + vO.z * 2.0); a *= 0.55 + 0.9 * w * (0.6 + 0.8 * s); n = normalize(n + (vec3(nzV(vO.yz * 2.6), nzV(vO.zx * 2.6 + 3.0), nzV(vO.xy * 2.6 + 7.0)) - 0.5) * 0.7); a = mix(a, vec3(0.085, 0.110, 0.040), smoothstep(0.50, 0.80, w + n.y * 0.16) * 0.55); a *= mix(0.45, 1.0, smoothstep(28.6, 30.2, vO.y)); rough = vO.y < 31.0 ? 0.45 : 0.85; }
    else if (m < 7.5) { rough = 0.38; f0 = 0.045; a *= 0.92 + 0.16 * nzF(vO.xz * 1.3 + vO.y); if (q.x > 1.01 && q.x < 3.1 && q.y > 0.0) a *= 1.0 - 0.45 * smoothstep(0.60, 0.70, nzV(vO.xz * 5.0 + vO.y * 4.0)); }
    else { rough = 0.25; f0 = 0.06; a *= 0.8 + 0.3 * nzV(q * 3.0); }
    vec3 c = lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)); outColor = vec4(finish(air(c + glow, vRp)), 1.0);
  }`;
  let stillP = null, stillS = null, stillV = null, rockN = 0, homeN = 0, haloV = null, haloN = 0, smokeV = null, smokeN = 0, built = false; const CHIMNEYS = [[18.6, -29.0, 8.6], [38.7, -34.0, 8.0], [6.0, -16.0, 7.9]];
  function toYard(Y) {
    const N = Y.count, buf = new ArrayBuffer(N * 44), F = new Float32Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf); for (let i = 0; i < N; i++) { const f = i * 11, b = i * 44, s = i * 9, u = i * 5; for (let k = 0; k < 9; k++) F[f + k] = Y.f[s + k]; for (let k = 0; k < 3; k++) { I8[b + 36 + k] = Math.round(Y.n[i * 3 + k] * 127); U8[b + 40 + k] = 255 * Math.sqrt(clamp(Y.u[u + k], 0, 1)); } I8[b + 39] = Math.round(clamp(Y.u[u + 4], 0, 1) * 127); U8[b + 43] = Y.u[u + 3] * 16; }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); const at = (l, n, t, nrm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nrm, 44, o); }; at(0, 3, gl.FLOAT, false, 0); at(1, 2, gl.FLOAT, false, 12); at(2, 4, gl.FLOAT, false, 20); at(3, 4, gl.BYTE, true, 36); at(4, 4, gl.UNSIGNED_BYTE, true, 40); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, N > 65535 ? new Uint32Array(Y.i) : new Uint16Array(Y.i), gl.STATIC_DRAW); gl.bindVertexArray(null); return v;
  }
  function buildVillage() {
    const Y = new Yard(); rocks_(Y); rockN = Y.i.length; slideWay();
    hut(Y, 17.0, -30.5, Math.atan2(13, 20.5), 3.6, 0.00, [0.50, 0.30, 0.10]); hut(Y, 37.6, -35.2, Math.atan2(-7.6, 25.2), 3.3, 0.08, [0.30, 0.36, 0.12]); hut(Y, 4.8, -16.8, Math.atan2(25.2, 6.8), 3.2, 0.16, [0.55, 0.26, 0.12]); hut(Y, 51.6, -8.2, Math.atan2(-21.6, -1.8), 3.1, 0.22, [0.52, 0.34, 0.10]); hut(Y, 8.0, -31.5, Math.atan2(22, 21.5), 2.7, 0.28, [0.34, 0.34, 0.12]);
    nest(Y, 20.6, -23.8, 2.75, 0.12, 0); nest(Y, 12.3, -9.4, 2.6, 0.20, 0); nest(Y, 50.4, -16.6, 2.6, 0.26, 0); nest(Y, 12.6, -24.6, 1.9, 0.32, 3); nest(Y, 46.6, -0.8, 2.4, 0.36, 0);
    table(Y, 28.6, -30.2, 0.05, 0.34); hearth(Y, FIRE[0], FIRE[2], 0.30); treeHouse(Y, 0.42); FIRE[1] = ground(FIRE[0], FIRE[2]) + 0.45;
    for (const [x, z, w] of [[21.4, -31.2, 0.38], [12.4, -31.6, 0.40], [33.0, -36.4, 0.42], [42.2, -32.6, 0.44], [9.0, -13.4, 0.45], [47.2, -5.2, 0.46], [53.6, -13.2, 0.47], [34.0, -31.6, 0.41]]) posy(Y, x, z, w);
    const g = (x, z, h) => [x, ground(x, z) + h, z], p1 = pole(Y, 13.6, -14.6, 5.6, 0.48), p2 = pole(Y, 11.6, -27.2, 5.6, 0.50), p3 = pole(Y, 23.4, -34.0, 6.0, 0.52), p4 = pole(Y, 32.6, -33.6, 6.0, 0.54), p5 = pole(Y, 46.8, -10.8, 5.4, 0.56), p6 = pole(Y, 50.6, -1.8, 5.2, 0.58), t1 = g(TREE[0] - 0.6, TREE[1] - 0.3, 6.6), t2 = g(9.5, -1.5, 5.2), t3 = g(49.5, -22.5, 5.4), h1 = g(17.0, -30.5, 6.9);
    garland(Y, t2, p1, 0.62); garland(Y, p1, p2, 0.66); garland(Y, p2, h1, 0.69); garland(Y, h1, p3, 0.71); garland(Y, p3, p4, 0.74); garland(Y, p4, t1, 0.77); garland(Y, t1, t3, 0.80); garland(Y, t3, p5, 0.82); garland(Y, p5, p6, 0.84);
    garland(Y, [p2[0], p2[1] - 1.1, p2[2]], [p3[0], p3[1] - 0.9, p3[2]], 0.72, true); garland(Y, [p1[0], p1[1] - 0.9, p1[2]], g(4.8, -16.8, 5.4), 0.76, true); garland(Y, [p4[0], p4[1] - 1.0, p4[2]], g(37.6, -35.2, 5.6), 0.80, true); garland(Y, [p5[0], p5[1] - 0.9, p5[2]], g(51.6, -8.2, 5.2), 0.84, true); garland(Y, [t1[0], t1[1] - 1.2, t1[2]], [t3[0], t3[1] - 1.0, t3[2]], 0.88, true);
    washing(Y, g(50.4, -21.8, 3.5), g(57.0, -15.4, 3.3), 0.60);
    homeN = Y.i.length - rockN; stillV = toYard(Y); life.stats.village = Math.round(homeN / 3); life.stats.points = Y.count; stillP = SPK.program(STILL_VS, STILL_FS); stillS = SPK.program(STILL_VS, SHADE_FS); wide = Y.count > 65535;
    const S = new Float32Array(lamps_.length * AN); lamps_.forEach((l, i) => put(S.subarray(i * AN, i * AN + AN), 0, HALO, l[0], l[1], l[2], l[5], 0, 0, 1e7, l[3], l[3], l[4][0], l[4][1], l[4][2], 0.62, rnd(), -9)); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, S, gl.STATIC_DRAW); haloV = spriteVao(b, 0); haloN = lamps_.length; { const Q = [], D = new Float32Array(AN); for (const [x, z, h] of CHIMNEYS) for (let k = 0; k < 8; k++) { put(D, 0, MIST, x, ground(x, z) + h, z, 0.35, 0.95, 0.12, -7.2, 0.22, 1.5, 0.62, 0.62, 0.66, 0.34, rnd(), -k * 0.9); Q.push(...D); } const e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, e); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Q), gl.STATIC_DRAW); smokeV = spriteVao(e, 0); smokeN = Q.length / AN; } gl.bindBuffer(gl.ARRAY_BUFFER, null); built = true;
  } let wide = false;
  function drawStill() {
    const sh = SPK.pass === 'shadow', home = life.village > 0.001 && (sh ? loading || eyeFar(30, -16) < SPK.reach + 45 : homeSeen), rocks = !sh && FALLS.some(f => f.seen); if (!built || (!home && !rocks)) return; const P = sh ? stillS : stillP, type = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, w = wide ? 4 : 2; SPK.use(P); gl.uniform1f(P.u('uGrow'), life.village); if (!sh) { gl.uniform1f(P.u('uDusk'), dusk); SPK.bindNoise(P, 4); }
    gl.bindVertexArray(stillV); if (rocks && home) gl.drawElements(gl.TRIANGLES, rockN + homeN, type, 0); else if (rocks) gl.drawElements(gl.TRIANGLES, rockN, type, 0); else gl.drawElements(gl.TRIANGLES, homeN, type, rockN * w); gl.bindVertexArray(null); if (!sh) { life.stats.draws++; life.stats.tris += (rocks ? rockN : 0) / 3 + (home ? homeN : 0) / 3; }
  } let homeSeen = false;

  /* ---------- who lives there. life.friends = [{ tribe, name, baby }, ...] may be set at any time; the nearest ones are shown, at most four, and fewer when many dragons are about already ---------- */
  const HOUSES = [{ x: 20.6, z: -23.8, h: SEAT + 0.05, to: [31, 2] }, { x: 34.6, z: -26.6, h: 0, to: [32, 2] }, { x: 27.0, z: -34.4, h: 0, to: [29, 2] }, { x: 50.4, z: -16.6, h: SEAT + 0.05, to: [30, -8] }, { x: 12.3, z: -9.4, h: SEAT + 0.05, to: [30, -8] }, { x: 14.2, z: -19.6, h: 0, to: [30, -8] }, { x: 46.6, z: -0.8, h: SEAT + 0.05, to: [32, 6] }, { x: 21.0, z: -38.5, h: 0, to: [30, -10] }];
  const EVERYBODY = ['+', 'sky', 'night', 'sand', 'mud', 'rain', 'sea', 'ice'].map(k => (k === '+' ? { tribe: 'ice', baby: 1 } : { tribe: k }));   // (when nobody has said who lives there: all of them)
  const VOICES = ['sky', 'night', 'sand', 'mud', 'rain', 'sea', 'ice'];   // (as the sounds are numbered. The page has made the simple bodies of all of these while it loaded, and that of the ice baby)
  const guests = [], ready_ = new Set([...VOICES, 'ice+']), kin = f => f.tribe + (f.baby ? '+' : ''), toy = { t: 0, act: 'wait', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, n: 0 }, wayP = [0, 0, 0], wayQ = [0, 0, 0]; let swapAt = 0;
  function leave_(g) { const i = SPK.herd.indexOf(g.d); if (i > 0) { SPK.herd.splice(i, 1); SPK.dragon.drop(g.d); } guests.splice(guests.indexOf(g), 1); }
  /* a tribe whose body has not been made yet is only made while nobody is flying: it takes a moment */
  function prepared(f) { const k = kin(f); if (ready_.has(k)) return true; const st = window.FLYTEST && window.FLYTEST.state; if (st === 'fly' || st === 'check' || st === 'load') return false; SPK.dragon.prepare(f.tribe, { light: 1, baby: f.baby ? 1 : 0 }); ready_.add(k); return false; }
  const isChild = g => !!g.f.baby;
  /* somebody may hand over a new list with the same friends in it: then nobody has to get up. (In another place of the list means another house) */
  function known(g, F) {
    if (F.includes(g.f)) return true; let i = 0; for (const f of F) { const h = f.baby ? null : HOUSES[i++ % HOUSES.length]; if (f.tribe !== g.f.tribe || !f.baby !== !g.f.baby || h !== g.h || guests.some(o => o.f === f)) continue; g.f = f; g.d.look = f.look || null; return true; } return false;
  }
  function stepFriends(dt) {
    const C = SPK.story, F = life.friends && life.friends.length ? life.friends : life.village > 0.9 && !(C && C.on) ? EVERYBODY : life.friends || [], near = (life.village > 0.85 || life.village < 0.01) && F.length > 0 && you.x < 9e9 && eyeFar(30, -16) < 125 && !(SPK.deep.under > 0.5) && life.quiet < 0.5; for (let i = guests.length - 1; i >= 0; i--) { const g = guests[i]; if (!SPK.herd.includes(g.d)) { SPK.dragon.drop(g.d); guests.splice(i, 1); } else if (!near || !known(g, F) || (g.f.baby && C && C.which === 2)) leave_(g); }
    if (!near) return; const others = SPK.herd.length - guests.length, most = clamp(5 - others, 0, C && C.on ? 2 : 4); while (guests.length > most) leave_(guests[guests.length - 1]);
    if (guests.length < most) { let seat_ = 0, best = null, bd = 1e9, bh = null; for (const f of F) { if (f.baby && C && C.which === 2) continue; const h = f.baby ? null : HOUSES[seat_++ % HOUSES.length]; if (guests.some(g => g.f === f)) continue; const d = f.baby ? 0 : SPK.fly.s.mode === 'stand' ? seat_ : eyeFar(h.x, h.z); if (d < bd) { bd = d; best = f; bh = h; } } if (best && prepared(best)) { const d = SPK.dragon.make({ tribe: best.tribe, baby: best.baby ? 1 : 0, light: 1 }); if (best.look) d.look = best.look; SPK.herd.push(d); guests.push({ f: best, d, h: bh, t: any(0, 9), own: rnd(), yaw: 0, look: 0, up: 0, act: 'sit', left: any(2, 6), k: 0, jaw: 0, set: false }); } }
    /* when you fly round to the other side, those who live there come out, and those behind you go in. (Never while one of them is in the picture) */
    else if (SPK.fly.s.mode !== 'stand' && (swapAt -= dt) < 0) { swapAt = 0.7; let far = null, fd = 0, near_ = 1e9, seat_ = 0, hidden = false; for (const g of guests) if (g.h) { const d = eyeFar(g.h.x, g.h.z); if (d > fd) { fd = d; far = g; } } for (const f of F) { if (f.baby) continue; const h = HOUSES[seat_++ % HOUSES.length]; if (guests.some(g => g.f === f)) continue; const d = eyeFar(h.x, h.z); if (d < near_) { near_ = d; hidden = !seen(h.x, ground(h.x, h.z) + 2.5, h.z, 6, 400); } } if (far && hidden && near_ < fd - 12 && !seen(far.h.x, far.y + 2.5, far.h.z, 6, 400)) leave_(far); }
    for (const g of guests) { const q = g.d.pose; g.t += dt; g.left -= dt; q.t = g.t + g.own * 20; q.legs = 0; q.glide = 0; q.turn = 0; q.walkAmt = 0; q.walk = q.walk || 0; q.flap = q.flap || 0; q.scale = g.f.baby ? 0.36 : 1; if (g.f.baby) child(g, q, dt); else grown(g, q, dt); }
  }
  /* a grown-up: sits in its place, looks about, stretches, waves its wings when you come by */
  function grown(g, q, dt) {
    const h = g.h; if (!g.set) { g.set = true; g.y = ground(h.x, h.z) + (life.village > 0.5 ? h.h : 0); g.yaw = Math.atan2(-(h.to[0] - h.x), -(h.to[1] - h.z)); } const S = SPK.fly.s, d = Math.hypot(h.x - S.x, h.z - S.z), fly_ = S.mode !== 'stand' && S.mode !== 'follow'; let to = 0.55 * Math.sin(g.t * 0.37 + g.own * 9) + 0.25 * Math.sin(g.t * 0.83), up = 0.06 * Math.sin(g.t * 0.6), wave = 0, cheer = 0, sit = 1, fold = 1, quick = 2.2;
    if (g.left < 0) { const r = rnd(); g.act = g.act !== 'sit' ? 'sit' : r < 0.34 ? 'stretch' : r < 0.62 ? 'child' : 'sit'; g.left = g.act === 'stretch' ? 4.2 : g.act === 'child' ? 5 : any(3, 8); }
    if (g.act === 'stretch') { const u = sst(0, 0.9, 4.2 - g.left) * sst(0, 1.1, g.left); fold = 1 - 0.80 * u; up = 0.42 * u; g.jaw = ease(g.jaw, u > 0.5 ? 0.75 : 0, 4, dt); q.flap = 0.18; } else { g.jaw = ease(g.jaw, 0, 6, dt); }
    if (g.act === 'child' && toy.act !== 'wait' && guests.some(isChild)) { to = clamp(turnTo(g.yaw, Math.atan2(-(toy.x - h.x), -(toy.z - h.z))), -1.5, 1.5); up = clamp(Math.atan2(toy.y - g.y - 2, Math.hypot(toy.x - h.x, toy.z - h.z)), -0.5, 0.6); quick = 3.5; }
    if (fly_ && d < 62) { to = clamp(turnTo(g.yaw, Math.atan2(-(S.x - h.x), -(S.z - h.z))), -1.5, 1.5); up = clamp(Math.atan2(S.y - g.y - 1.5, Math.max(d, 3)), -0.3, 0.9); quick = 4; if (d < 40 && !g.hi) { g.hi = 26; g.wave = 2.8; say('roar', h.x, g.y + 2, h.z, 0.4, VOICES.indexOf(g.f.tribe)); } } else if (!fly_ && Math.sin(g.t * 0.29 + g.own * 7) > 0.1) { to = clamp(turnTo(g.yaw, Math.atan2(-(S.x - h.x), -(S.z - h.z))), -1.4, 1.4); up = 0; }
    g.hi = Math.max(0, (g.hi || 0) - dt); g.wave = Math.max(0, (g.wave || 0) - dt); if (g.wave > 0) { const u = sst(0, 0.5, 2.8 - g.wave) * sst(0, 0.6, g.wave); fold = 1 - 0.95 * u; q.flap = (q.flap + dt * 1.9) % 1; cheer = u; g.jaw = Math.max(g.jaw, 0.45 * u); }
    g.look = ease(g.look, to, quick, dt); g.up = ease(g.up, up, quick, dt); g.fold = ease(g.fold === undefined ? 1 : g.fold, fold, 7, dt); q.x = h.x; q.y = g.y; q.z = h.z; q.yaw = g.yaw; q.pitch = 0; q.roll = 0; q.fold = g.fold; q.sit = sit; q.lookYaw = g.look; q.lookPitch = g.up; q.jaw = g.jaw; q.mood = 'happy'; q.moodK = 0.8; q.cheer = 0.35 * cheer;
  }
  /* without a village there is no slide: then it runs round and round its friend on the grass */
  function romp(g, q, dt) {
    const T = toy, t = g.t, a = t * 0.55 + 0.9 * Math.sin(t * 0.31), r = 5.3 + 0.9 * Math.sin(t * 0.7), x = HOUSES[0].x + Math.cos(a) * r, z = HOUSES[0].z + Math.sin(a) * r, dx = x - T.x, dz = z - T.z, rest = Math.sin(t * 0.23) > 0.45; if (T.act !== 'romp') { T.act = 'romp'; T.x = x; T.z = z; T.y = ground(x, z); } const l = Math.hypot(dx, dz), v = rest ? 0 : Math.min(l * 2.5, 4.2); if (l > 0.02) { T.x += dx / l * v * dt; T.z += dz / l * v * dt; }
    const S = SPK.fly.s, look = Math.atan2(-(S.x - T.x), -(S.z - T.z)), hop = rest ? 0 : Math.abs(Math.sin(t * 4.4)); g.yaw += turnTo(g.yaw, v > 0.4 ? Math.atan2(-dx, -dz) : look) * (1 - Math.exp(-5 * dt)); T.y = ground(T.x, T.z) + 0.55 * hop * (v > 0.4 ? 1 : 0); q.x = T.x; q.y = T.y; q.z = T.z; q.yaw = g.yaw; q.pitch = 0.12 * hop; q.roll = 0; q.sit = rest ? 1 : 0; q.fold = 0.75 - 0.35 * hop; q.flap = (q.flap + dt * 2.6) % 1; q.walkAmt = v > 0.4 ? 0.8 : 0; q.walk = (q.walk + dt * 2.6) % 1; q.lookYaw = 0.3 * Math.sin(t * 2.3); q.lookPitch = 0.25; q.jaw = 0.25 + 0.2 * Math.sin(t * 7); q.mood = 'happy'; q.moodK = 1;
  }
  /* the little one: up to the tree house, down the slide, and again */
  const FOOT = [TREE[0] - 0.9, TREE[1] + 3.6], LAST = { climb: 1.7, top: 1.5, slide: 2.7, flop: 0.9, sit: 3.2, back: 1.7 }, NEXT = { climb: 'top', top: 'slide', slide: 'flop', flop: 'sit', sit: 'back', back: 'climb', wait: 'climb' };
  function child(g, q, dt) {
    if (life.village < 0.5) { romp(g, q, dt); return; } const T = toy, end = SLIDE[SLIDE.length - 1], gy = ground(TREE[0], TREE[1]), foot = FOOT, topY = gy + 4.17; if (T.act === 'wait' || T.act === 'romp') { T.act = 'climb'; T.t = 0; } T.t += dt; if (T.t > LAST[T.act]) { T.act = NEXT[T.act]; T.t = 0; if (T.act === 'slide') say('squeak', T.x, T.y, T.z, 0.8, 0); else if (T.act === 'sit') { T.n++; say('squeak', T.x, T.y, T.z, 0.7, 3); SPK.fx.burst('heart', [T.x, T.y + 1.4, T.z], { size: 0.7, n: 2 }); } }
    const u = clamp(T.t / LAST[T.act], 0, 1); let yaw = g.yaw, pitch = 0, roll = 0, fold = 1, sit = 0, look = 0, up = 0.1, legs = 0, jaw = 0.1; q.walkAmt = 0;
    if (T.act === 'climb') { const k = sst(0, 1, u); T.x = lerp(foot[0], TREE[0] + 0.35, k); T.z = lerp(foot[1], TREE[1] + 1.25, k); const y0 = ground(foot[0], foot[1]); T.y = lerp(y0, topY, sst(0, 0.75, u)) + 0.6 * Math.sin(PI * u); yaw = PI * 0.0 + 0.1; pitch = 0.6 * Math.sin(PI * u); fold = 1 - Math.sin(PI * u); legs = Math.sin(PI * u); q.flap = (q.flap + dt * 3.2) % 1; }
    else if (T.act === 'top') { T.x = TREE[0] + 0.35; T.z = TREE[1] + 1.25; T.y = topY; yaw = lerp(0.1, -PI * 0.62, sst(0.1, 0.9, u)); look = 0.8 * Math.sin(u * 7); fold = 0.7; q.walkAmt = 0.5; q.walk = (q.walk + dt * 1.6) % 1; }
    else if (T.act === 'slide') { const t = lerp(u * u, u, 0.35); slideAt(t, wayP); slideAt(Math.min(1, t + 0.02), wayQ); T.x = wayP[0]; T.y = wayP[1] + 0.06; T.z = wayP[2]; const dx = wayQ[0] - wayP[0], dy = wayQ[1] - wayP[1], dz = wayQ[2] - wayP[2], l = Math.hypot(dx, dz); if (l > 0.001) yaw = Math.atan2(-dx, -dz); else yaw = g.yaw; pitch = Math.atan2(dy, Math.max(l, 0.01)) * 0.8; roll = 0.28 * sst(0, 0.15, u) * sst(1, 0.85, u); fold = 0.25; sit = 1; up = 0.25; jaw = 0.8; q.flap = 0.12 + 0.05 * Math.sin(T.t * 9); g.yaw = yaw; }
    else if (T.act === 'flop') { const e = 1.6 * sst(0, 1, u), hx = -Math.sin(g.yaw), hz = -Math.cos(g.yaw); T.x = end[0] + hx * e; T.z = end[2] + hz * e; const y1 = ground(T.x, T.z); T.y = lerp(end[1], y1, sst(0, 0.5, u)) + 0.5 * Math.sin(PI * u); roll = TAU * sst(0, 0.95, u); fold = 0.4; jaw = 0.6; yaw = g.yaw; T.ex = T.x; T.ez = T.z; }
    else if (T.act === 'sit') { sit = 1; const S = SPK.fly.s; yaw = g.yaw + turnTo(g.yaw, Math.atan2(-(S.x - T.x), -(S.z - T.z))) * (1 - Math.exp(-3 * dt)); look = 0.5 * Math.sin(T.t * 2.1); up = 0.25; fold = 1 - 0.5 * Math.max(0, Math.sin(T.t * 5)) * sst(1.4, 0.4, T.t); jaw = 0.25 + 0.25 * Math.sin(T.t * 9); g.yaw = yaw; T.y = ground(T.x, T.z); }
    else { const k = u; T.x = lerp(T.ex, foot[0], k); T.z = lerp(T.ez, foot[1], k) + 1.1 * Math.sin(PI * k); T.y = ground(T.x, T.z) + 0.25 * Math.abs(Math.sin(T.t * 9)); yaw = Math.atan2(-(foot[0] - T.ex), -(foot[1] - T.ez + 1.1 * Math.cos(PI * k) * 3)); q.walkAmt = 1; q.walk = (q.walk + dt * 2.4) % 1; fold = 0.8; }
    if (T.act !== 'slide' && T.act !== 'flop' && T.act !== 'sit') g.yaw += turnTo(g.yaw, yaw) * (1 - Math.exp(-8 * dt)); q.x = T.x; q.y = T.y; q.z = T.z; q.yaw = g.yaw; q.pitch = pitch; q.roll = roll; q.fold = ease(q.fold === undefined ? 1 : q.fold, fold, 10, dt); q.sit = sit; q.lookYaw = look; q.lookPitch = up; q.legs = legs; q.jaw = jaw * (0.8 + 0.2 * Math.sin(g.t * 20)); q.mood = 'happy'; q.moodK = 1;
  }
  /* while the village stands, whoever flies low is lifted over its roofs, over the tree house and over those who sit there */
  const HILLS = [[17, -30.5, 7, 7.6], [37.6, -35.2, 6.5, 7.0], [4.8, -16.8, 6.4, 6.8], [51.6, -8.2, 6.4, 6.6], [8, -31.5, 5.6, 5.8], [40.5, -24.5, 6, 6.2], [20.6, -23.8, 5, 5.0], [28.6, -31.5, 6.5, 4.6], [12.3, -9.4, 4.6, 5.0], [50.4, -16.6, 4.6, 5.0]]; let hilly = false;
  function hills(on) { if (hilly === on) return; hilly = on; const F = SPK.fly.solid; for (const h of HILLS) { const i = F.indexOf(h); if (on && i < 0) { if (h[3] < 9) h[3] += ground(h[0], h[1]); F.push(h); } else if (!on && i >= 0) F.splice(i, 1); } }
  /* while the village grows, every piece comes with a pop, a little dust and a few stars. [when, x, z, how high, how big] */
  const SPROUT = [[0.00, 17, -30.5, 3, 2], [0.08, 37.6, -35.2, 3, 2], [0.12, 20.6, -23.8, 1, 1.2], [0.16, 4.8, -16.8, 3, 2], [0.22, 51.6, -8.2, 3, 2], [0.28, 8, -31.5, 2, 1.6], [0.34, 28.6, -30.2, 1.5, 1.6], [0.42, 40.5, -24.5, 3, 2], [0.62, 12, -8, 5, 1], [0.66, 12.6, -21, 5, 1], [0.74, 28, -33.8, 5, 1], [0.80, 45, -23.5, 5, 1], [0.84, 48.7, -6.3, 5, 1]], popAt = [0, 0, 0], POPS = { size: 1, n: 7 }; let grown_ = 0;
  function sprout() { const v = life.village; if (v === grown_) return; if (v > grown_ && v - grown_ < 0.12) for (let i = 0; i < SPROUT.length; i++) { const s = SPROUT[i]; if (v * 1.3 > s[0] + 0.03 && grown_ * 1.3 <= s[0] + 0.03) { popAt[0] = s[1]; popAt[1] = ground(s[1], s[2]) + s[3]; popAt[2] = s[2]; POPS.size = s[4]; POPS.n = 7; SPK.fx.burst('star', popAt, POPS); popAt[1] -= s[3] - 0.3; if (i < 8) { POPS.n = 10; SPK.fx.burst('dust', popAt, POPS); } say('pop', popAt[0], popAt[1], popAt[2], 0.8, i % 4); } } grown_ = v; }
  /* the fire, and the light of the lanterns on the grass and on everybody near */
  const WARM_ = [1.0, 0.52, 0.18], L2 = [35.5, 0, -23.5], L3 = [11, 0, -14], L4 = [49, 0, -9]; function stepVillage(dt) {
    hills(life.village > 0.5); sprout(); stepFriends(dt); if (life.village < 0.4 || eyeFar(30, -16) > 260) return; const k = sst(0.4, 0.8, life.village); SPK.fx.flame(FIRE, 1.7, 0.85 * k); if (dusk < 0.03) return; FIRE_[0] = FIRE[0]; FIRE_[1] = FIRE[1] + 1.6; FIRE_[2] = FIRE[2]; SPK.light(FIRE_, 26, WARM_, 1.4 * k * (0.93 + 0.07 * Math.sin(SPK.time * 11))); for (const l of L_) if (!l[1]) l[1] = ground(l[0], l[2]) + 5.0; SPK.light(L2, 24, WARM_, 0.75 * k); SPK.light(L3, 22, WARM_, 0.7 * k); SPK.light(L4, 22, WARM_, 0.7 * k);   // (four in all with the fire: more than four at once would take turns, and one would see it)
  } const FIRE_ = [0, 0, 0], L_ = [L2, L3, L4];

  /* ================================================= once per picture ================================================= */
  function lookAround(dt) {
    const S = SPK.fly.s, d = dt > 0 ? 1 / dt : 0, vx = (S.x - you.x) * d, vz = (S.z - you.z) * d, far = Math.hypot(S.x - you.x, S.z - you.z); if (far > 25 || !d) { you.vx = you.vz = 0; for (let q = 0; q < 3; q++) tracks[q].on = false; } else { you.vx = ease(you.vx, vx, 12, dt); you.vz = ease(you.vz, vz, 12, dt); }
    you.x = S.x; you.y = S.y; you.z = S.z; you.yaw = S.yaw; you.v = Math.hypot(you.vx, you.vz); you.flying = S.mode !== 'stand' && S.mode !== 'follow'; you.wet = !!SPK.fly.wet; you.floor = ground(S.x, S.z); you.high = S.y - Math.max(you.floor, SEA); you.still = S.mode === 'stand' ? you.still + dt : 0;
    const two = SPK.two, m = two && two.on && two.mate ? two.mate.now : null; pal.on = !!(m && m.seen && Number.isFinite(m.x + m.y + m.z + m.yaw)); if (pal.on) { const jump = Math.hypot(m.x - pal.x, m.z - pal.z); if (jump > 25 || !d) { pal.vx = pal.vz = 0; tracks[3].on = false; } else { pal.vx = ease(pal.vx, (m.x - pal.x) * d, 8, dt); pal.vz = ease(pal.vz, (m.z - pal.z) * d, 8, dt); } pal.x = m.x; pal.y = m.y; pal.z = m.z; pal.yaw = m.yaw; pal.v = Math.hypot(pal.vx, pal.vz); pal.flying = m.mode !== 'stand' && m.mode !== 'follow'; pal.wet = m.y < SEA - 0.6; pal.floor = ground(m.x, m.z); pal.high = m.y - Math.max(pal.floor, SEA); }   // (the dragon from the other iPad)
    const E = SPK.E, name = SPK.sky.name; night = ease(night, SPK.sky.hours ? +SPK.sky.dark || 0 : 1 - clamp((E.sunCol[0] + E.sunCol[1] - 0.7) / 2.6, 0, 1), 2.5, dt || 1); rough = name === 'storm' ? 1 : 0; dusk = clamp(night * 1.15 + (name === 'sunset' || name === 'dawn' ? 0.45 : name === 'gold' ? 0.2 : 0), 0, 1);
  }
  let dusk = 0, made = false;
  /* made in small steps, one after the other (start.js takes them one by one, so that nothing stands still for long) */
  const making = [() => {
    quadB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); instB = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, AD.byteLength, gl.DYNAMIC_DRAW); return b; });
  }, () => { species('gull', gull(), 46, 210, false); species('butterfly', butterfly(), 42, 70, true); }, () => species('dolphin', dolphin(), 8, 260, false), () => species('whale', whale(), 2, 460, false), () => { species('fish', fish(), 14, 110, false); species('goat', goat(), 12, 190, false); }, () => species('deer', deer(), 6, 190, false), () => {
    animalP = SPK.program(ANIMAL_VS, ANIMAL_FS); animalS = SPK.program(ANIMAL_VS, SHADE_FS); airP = SPK.program(AIR_VS, AIR_FS); wakeP = SPK.program(WAKE_VS, WAKE_FS); fallP = SPK.program(FALL_VS, FALL_FS); }, () => {
    airB = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, OUT.byteLength, gl.DYNAMIC_DRAW); return b; }); airV = airB.map(b => spriteVao(b, 0)); wakeB = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, WD.byteLength, gl.DYNAMIC_DRAW); return b; });
    const strip = gl.createBuffer(), q = []; for (let v = 0; v < 2; v++) for (let i = 0; i <= 8; i++) q.push(i / 4 - 1, v); const ix = []; for (let i = 0; i < 8; i++) ix.push(i, i + 9, i + 1, i + 1, i + 9, i + 10); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); const ib = gl.createBuffer();
    wakeV = wakeB.map((b, k) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!k) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let e = 0; e < 4; e++) { gl.enableVertexAttribArray(1 + e); gl.vertexAttribPointer(1 + e, 4, gl.FLOAT, false, AN * 4, e * 16); gl.vertexAttribDivisor(1 + e, 1); } gl.bindVertexArray(null); return v; });
  }, () => buildFalls(), () => buildVillage(), () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, null); flat.fill(0); airy.fill(0); for (let i = 0; i < FLATS; i++) { flat[i * AN + 3] = -99; flat[i * AN + 7] = 1; } for (let i = 0; i < AIRS; i++) { airy[i * AN + 3] = -99; airy[i * AN + 7] = 1; }
    hatch(); settleHerds(); flutter(); for (let i = 0; i < pod.n; i++) dolphins.push({ x: 0, z: 0, y: SEA - 2, yaw: 0, pitch: 0, roll: 0, bend: 0, beat: rnd(), kick: 1, u: i / pod.n, pace: any(0.92, 1.1), jump: any(0.8, 1.2), twist: 0, out: false, wait: 0, dark: 0, shallow: false, side: 0, on: 0, s0: (i - 3) * 2.6 + any(-0.8, 0.8), a0: any(-6, 6), s1: (i % 2 ? 1 : -1) * [7.2, 5.4, 9.6, 3.6][i >> 1], a1: [0.5, 9, 13, 20][i >> 1] + (i % 2) * 2.6, big: any(0.92, 1.12) }); dolphins[3].big = 0.66; made = true;
  }]; life.build = function () { for (const f of life.build.steps) f(); }; life.build.steps = making.map((f, i) => () => { if (making[i]) { const g = making[i]; making[i] = null; g(); } });
  let airB = [], wakeB = [];
  life.step = function (dt) { if (!made || !(dt > 0)) return; if (SPK.place !== 'bay') { while (guests.length) leave_(guests[guests.length - 1]); return; } dt = Math.min(dt, 0.1); lookAround(dt); stepGulls(dt); stepDolphins(dt); stepWhales(dt); stepFish(dt); stepBeasts(dt); stepFlies(dt); stepGlows(); stir(dt); stepVillage(dt); };
  /* what lives, copied close together, for the chip */
  function living(D, n, o) { const now = SPK.time; for (let i = 0, e = 0; i < n; i++, e += AN) { const t = now - D[e + 3]; if (t > D[e + 7] || D[e + 15] <= 0) continue; for (let k = 0; k < AN; k++) OUT[o + k] = D[e + k]; o += AN; } return o; }
  life.ready = function (dt) {
    if (!made) return; const c = SPK.cam; camX = c[0]; camY = c[1]; camZ = c[2]; frustumPlanes(SPK.vp, planes); for (let p = 0; p < 6; p++) PL[p] = Math.hypot(planes[p * 4], planes[p * 4 + 1], planes[p * 4 + 2]); for (const S of order) { S.n = 0; S.near = 1e9; } life.stats.draws = life.stats.tris = 0;
    if (!SPK.casters.includes(shade) && SPK.casters.length) SPK.casters.push(shade);   // (the land animals and the village throw shadows)
    if (SPK.deep.under > 0.5) { airN = wakeN = 0; return; } const st = window.FLYTEST && window.FLYTEST.state; loading = st === 'load'; if (life.zoo) life.zoo(HERD, show); else if (st !== 'check') { showGulls(); showDolphins(); showWhales(); showFish(); showBeasts(); showFlies(); } if (loading) rehearse();   // (the speed check measures the same flight every time, without animals)
    turn = (turn + 1) % 3; let most = 0, alive = 0; for (const S of order) if (S.n) { most = S.from + S.n; alive += S.n; } life.stats.alive = alive; if (most) { gl.bindBuffer(gl.ARRAY_BUFFER, instB[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, AD, 0, most * PER); }
    let o = living(flat, FLATS, 0); o = living(airy, AIRS, o); o = living(glows, sparksAt.n, o); airN = o / AN; if (airN) { gl.bindBuffer(gl.ARRAY_BUFFER, airB[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, OUT, 0, o); } weaveWake(); if (wakeN) { gl.bindBuffer(gl.ARRAY_BUFFER, wakeB[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, WD, 0, wakeN * AN); } gl.bindBuffer(gl.ARRAY_BUFFER, null); life.stats.sprites = airN; life.stats.wake = wakeN;
    for (const f of FALLS) f.seen = seen(f.mid[0], f.mid[1], f.mid[2], f.r, 430); homeSeen = life.village > 0.001 && seen(29, 36, -18, 27, 330);
  };
  /* while the page loads every program draws something, so that the chip has them ready before you fly */
  function rehearse() { for (const S of order) if (!S.n) { S.n = 1; S.near = 99; const o = S.from * PER; AD.fill(0, o, o + PER); AD[o] = camX; AD[o + 1] = camY - 900; AD[o + 2] = camZ; AD[o + 3] = 0.01; } }
  const shade = () => { if (made && SPK.place === 'bay' && !(SPK.deep.under > 0.5)) { drawAnimals(); if (loading) { const v = life.village; life.village = 0.002; drawStill(); life.village = v; } else drawStill(); } };
  life.draw = function () { if (made) { drawAnimals(); if (loading) { const v = life.village; life.village = 0.002; homeSeen = true; drawStill(); life.village = v; } else drawStill(); } };
  life.clear = function () {
    if (!made) return; const load = loading, falls = load || FALLS.some(f => f.seen), halo = homeSeen && built, smoky = halo && life.village > 0.7; if (!airN && !wakeN && !falls && !halo) return; const m = SPK.vp, a = Math.hypot(m[0], m[4], m[8]) || 1, b = Math.hypot(m[1], m[5], m[9]) || 1; let n = 0;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    if (wakeN || load) { SPK.use(wakeP); SPK.bindNoise(wakeP, 4); gl.bindVertexArray(wakeV[turn]); gl.drawElementsInstanced(gl.TRIANGLES, 48, gl.UNSIGNED_SHORT, 0, Math.max(wakeN, 1)); n++; }
    if (falls) { SPK.use(fallP); SPK.bindNoise(fallP, 4); gl.bindVertexArray(fallV); for (const f of FALLS) if (f.seen || load) { gl.drawElements(gl.TRIANGLES, f.n, gl.UNSIGNED_SHORT, f.from * 2); n++; } }
    if (falls || airN || halo) { SPK.use(airP); SPK.bindNoise(airP, 4); gl.uniform2f(airP.u('uHome'), dusk, life.village); gl.uniform3f(airP.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(airP.u('uUp'), m[1] / b, m[5] / b, m[9] / b); for (let i = 0; i < FALLS.length; i++) if (FALLS[i].seen && !load) { gl.bindVertexArray(foamV[i]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, FALLS[i].sn - (SPK.Q.grass < 0.3 ? 11 : 0)); n++; } if (smoky) { gl.bindVertexArray(smokeV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, smokeN); n++; } if (halo && dusk > 0.02) { gl.bindVertexArray(haloV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, haloN); n++; } if (airN || load) { gl.bindVertexArray(airV[turn]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.max(airN, 1)); n++; } }
    gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); life.stats.draws += n;
  };
  life.clean = function () { life.quiet = 0; for (const g of guests.slice()) leave_(g); };
  life.seats = HOUSES; life.guests = guests; life.dolphins = dolphins; life.beasts = beasts; life.gulls = gulls; life.toy = toy; life.wakeData = WD; life.herd = HERD; life.pod = pod; life.mum = mum; life.calf = calf; life.flocks = flocks; life.falls = FALLS; life.tracks = tracks;
})();
