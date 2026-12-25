/* ===== Under the sea. Everything that is only seen when the camera is under water: the water itself and the surface from below, corals, kelp, fish, the big animals, the
   sunken lamp's own fire, the glow-jellies and Madame Blub the octopus. Every shape is made here once, while loading. What repeats is drawn with instancing, and what moves is
   bent by the graphics chip from a few numbers. (The moving net of light on everything, and how the light dies away in the deep, are in core.js: inSea, shafts, waterCol) ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, SEA = 28.9, TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LAMP = [71, -27.7, 300], BOWL = 13.2, HAT = 13.35;   // (the foot of the sunken lamp; how high above it the fire burns; where the octopus sits)
  const deep = SPK.deep = {
    under: 0, glow: 0, burn: 0, place: 0, world: null, more: null, LAMP, ready() { /* below */ },
    PATH: [[60, 26.5, 184], [57, 18.5, 197], [63, 11, 210], [76, 3.5, 221], [88, -4, 233], [91, -11, 248], [83, -18, 262], [75, -20, 278], [72, -15.5, 289]],
    JELLIES: [[64, 3.0, 222], [86, -4.6, 224], [97, -11, 242], [73, -25.5, 261], [98, -26.5, 288]],
    SPRINGS: [[60, 0, 198], [76, 0, 220], [91, 0, 247], [84, 0, 284], [58, 0, 296], [40, 0, 100], [66, 0, 138], [28, 0, 158], [104, 0, 160], [-24, 0, 78], [58, 0, 92], [14, 0, 182], [128, 0, 196], [-84, 0, 62]],
    stats: { draws: 0, tris: 0, seen: 0 },
  };
  const JC = [[1.0, 0.28, 0.62], [1.0, 0.66, 0.12], [0.30, 1.0, 0.45], [0.30, 0.62, 1.0], [0.75, 0.36, 1.0]];   // (the jellies' colours)
  deep.jelly = deep.JELLIES.map((p, i) => ({ at: p.slice(), awake: 0, glow: 0.35, shown: true, k: i, col: JC[i], size: 1 }));
  deep.octopus = { at: [LAMP[0], LAMP[1] + HAT, LAMP[2]], sit: 1, laugh: 0, look: null, shown: true, yaw: null };
  deep.whales = { t: 0, shown: false };
  const sea = SPK.sea, jelly = deep.jelly, octo = deep.octopus;

  /* ================================================= making shapes ================================================= */
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, some = (a, b) => a + (b - a) * rnd(), PLAIN = [1, 1, 1];
  /* a pile of points and triangles. A point carries its place, its normal, how much light reaches it (ao), a colour, what it is made of (m), and four weights (k) */
  function Pile() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; this.m = 0; }
  Pile.prototype.pt = function (x, y, z, c, m, k, ao) { this.p.push(x, y, z); this.n.push(0, 1, 0, ao === undefined ? 1 : ao); this.c.push(c[0], c[1], c[2], m || 0); if (k) this.k.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0); else this.k.push(0, 0, 0, 0); return this.m++; };
  /* a cloth of points; seen from outside, u runs to the right and v upwards */
  Pile.prototype.sheet = function (nu, nv, f) {
    const a0 = this.m, W = nu + 1, P = this.p, same = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) f(i / nu, j / nv, i, j);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = a0 + j * W + i, b = a + 1, c = a + W, d = c + 1; if (!same(a, b) && !same(b, d)) this.i.push(a, b, d); if (!same(a, c) && !same(c, d)) this.i.push(a, d, c); }
  };
  /* normals: every triangle pulls as strongly as it is big; points in the same place share one */
  Pile.prototype.smooth = function (k0, i0) {
    const P = this.p, N = this.n, I = this.i, at = new Map(), to = [];
    for (let k = k0; k < this.m; k++) { const key = Math.round(P[k * 3] * 900) + '_' + Math.round(P[k * 3 + 1] * 900) + '_' + Math.round(P[k * 3 + 2] * 900), q = at.get(key); if (q === undefined) at.set(key, k); to.push(q === undefined ? k : q); N[k * 4] = N[k * 4 + 1] = N[k * 4 + 2] = 0; }
    for (let i = i0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { const q = to[I[i + e] - k0] * 4; N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
    for (let k = k0; k < this.m; k++) { const q = to[k - k0] * 4, o = k * 4; if (q === o) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; N[q] /= l; N[q + 1] /= l; N[q + 2] /= l; } else { N[o] = N[q]; N[o + 1] = N[q + 1]; N[o + 2] = N[q + 2]; } }
    return this;
  };
  const val = (f, a, b, c) => (typeof f === 'function' ? f(a, b, c) : f);
  /* a tube along points. r(t): how thick. o: { c, m, k, ao: a value or a function of (t, angle), tip: closed with a point, up: the way its first side faces, squash } */
  function tube(M, pts, r, n, o) {
    const L = pts.length - 1, k0 = M.m, i0 = M.i.length, rows = [], q = o || {}; let up = q.up || [0.13, 0.2, 1];
    for (let j = 0; j <= L; j++) { const d = v3.norm(v3.sub(pts[Math.min(L, j + 1)], pts[Math.max(0, j - 1)])); let s = v3.sub(up, v3.mul(d, v3.dot(up, d))); if (v3.len(s) < 1e-3) s = v3.sub([1, 0, 0], v3.mul(d, d[0])); s = v3.norm(s); rows.push([pts[j], v3.cross(d, s), s, j / L, r(j / L)]); up = s; if (j === L && q.tip) { const e = r(1); if (q.tip > 1) rows.push([v3.add(pts[j], v3.mul(d, e * 0.55)), v3.cross(d, s), s, 1, e * 0.74]); rows.push([v3.add(pts[j], v3.mul(d, e * 0.9)), v3.cross(d, s), s, 1, 0]); } }
    M.sheet(n, rows.length - 1, (u, v, i, j) => { const w = rows[j], a = (i % n) / n * TAU, x = Math.sin(a) * w[4], y = Math.cos(a) * w[4] * (q.squash || 1), c = w[0], s = w[1], e = w[2]; M.pt(c[0] + s[0] * x + e[0] * y, c[1] + s[1] * x + e[1] * y, c[2] + s[2] * x + e[2] * y, val(q.c || PLAIN, w[3], a), q.m, val(q.k, w[3], a, c), val(q.ao, w[3], a)); });
    return M.smooth(k0, i0);
  }
  /* a shape turned on a wheel. prof: [radius, height] from the bottom up. bend(angle, r, y, j) may move a point */
  function lathe(M, prof, n, o) {
    const k0 = M.m, i0 = M.i.length; M.sheet(n, prof.length - 1, (u, v, i, j) => { const a = (i % n) / n * TAU, p = prof[j], q = o.bend ? o.bend(a, p[0], p[1], j) : p, at = o.at || [0, 0, 0]; M.pt(at[0] + Math.sin(a) * q[0], at[1] + q[1], at[2] + Math.cos(a) * q[0], val(o.c || PLAIN, v, a, j), o.m, val(o.k, v, a, j), val(o.ao, v, a, j)); }); return M.smooth(k0, i0);
  }
  /* a ball, or anything round: f(direction) gives how far out the skin is there */
  function ball(M, c, r, nu, nv, o) {
    const k0 = M.m, i0 = M.i.length, R = Array.isArray(r) ? r : [r, r, r]; M.sheet(nu, nv, (u, v, i, j) => { const a = (i % nu) / nu * TAU, b = (v - 0.5) * Math.PI * (o.to || 1) - (o.down || 0), d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], q = o.f ? o.f(d) : 1; M.pt(c[0] + d[0] * R[0] * q, c[1] + d[1] * R[1] * q, c[2] + d[2] * R[2] * q, val(o.c || PLAIN, d), o.m, val(o.k, d), val(o.ao, d)); }); return M.smooth(k0, i0);
  }
  /* a flat ribbon through points, seen from both sides. w(t): half its width */
  function ribbon(M, pts, side, w, o) {
    const L = pts.length - 1, k0 = M.m, i0 = M.i.length; M.sheet(1, L, (u, v, i, j) => { const p = pts[j], q = w(j / L) * (i ? 1 : -1), s = Array.isArray(side[0]) ? side[j] : side; M.pt(p[0] + s[0] * q, p[1] + s[1] * q, p[2] + s[2] * q, val(o.c || PLAIN, v), o.m, val(o.k, v, i), val(o.ao, v)); }); return M.smooth(k0, i0);
  }
  const lumpy = (x, y, z) => Math.sin(x * 1.9 + 1.3 * Math.sin(y * 1.7 + z)) * 0.5 + Math.sin(z * 2.3 + 1.1 * Math.sin(x * 1.4)) * 0.35 + Math.sin(y * 2.9 + x) * 0.25;   // (-1..1, soft)

  /* what a point is made of (the number is also the shader's) */
  const POLYP = 0, BRAIN = 1, ROCK = 2, LEAF = 3, SPONGE = 4, BULB = 5, PETAL = 6, TABLE = 7;
  /* ---- corals and plants. k: how much of the second colour, how much it sways, how much it glows in lamp light ---- */
  const MAKE = {   // (far: the same shape with as few points as possible, for more than 26 blocks away)
    branch(far) {   // a bush of thick rounded twigs with pale tips
      const M = new Pile(); seed = 11; const N = far ? 3 : 4;
      const twig = (p, d, len, r, lv, y0) => { const b = v3.norm([d[0] + some(-0.3, 0.3), d[1] + some(0.05, 0.35), d[2] + some(-0.3, 0.3)]), m = v3.add(p, v3.mul(d, len * 0.5)), q = v3.add(m, v3.mul(b, len * 0.5)); tube(M, lv && !far ? [p, m, q] : [p, q], t => (far && !lv ? r * (1.1 - 0.9 * t) : r * (1 - 0.26 * t)), far ? 3 : lv ? 5 : 4, { tip: lv || far ? 0 : 1, k: t => [lv ? 0.20 * t : 0.25 + 0.75 * t, 0, lv ? 0 : t], ao: t => clamp(0.35 + 0.35 * (y0 + t * 0.6), 0.3, 1) }); if (lv) for (let i = 0; i < N; i++) { const a = i / N * TAU + rnd(), k = some(0.5, 0.85); twig(v3.mix(m, q, i ? some(0.3, 1) : 1), v3.norm([b[0] + Math.sin(a) * k, b[1] + 0.35, b[2] + Math.cos(a) * k]), len * some(0.42, 0.66), r * 0.66, lv - 1, y0 + 1); } };
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + some(-0.3, 0.3), k = i ? some(0.45, 0.95) : 0.1; twig([Math.sin(a) * 0.15, -0.15, Math.cos(a) * 0.15], v3.norm([Math.sin(a) * k, 1, Math.cos(a) * k]), some(1.0, 1.45), 0.19, 1, 0); } return M;
    },
    fan(far) {   // flat like a hand, a net of fine ribs that sways in the current
      const M = new Pile(); seed = 23; const z = (x, y) => 0.16 * Math.sin(x * 1.3) - 0.07 * x * x + 0.05 * Math.sin(y * 3 + x * 2);
      const rib = (x, y, a, len, w, lv) => { const x1 = x + Math.sin(a) * len, y1 = y + Math.cos(a) * len, c = Math.cos(a) , s = -Math.sin(a); ribbon(M, [[x, y, z(x, y)], [x1, y1, z(x1, y1)]], [c, s, 0], t => w * (1 - 0.32 * t), { m: LEAF, k: t => { const h = y + (y1 - y) * t; return [clamp(h / 2.9, 0, 1), 0.10 * h * h / 3, clamp((h - 1.2) / 2, 0, 1)]; }, ao: 0.9 }); if (lv) { const n = lv > 3 ? 3 : 2, sp = lv > 3 ? 0.62 : 0.34; for (let i = 0; i < n; i++) rib(x1, y1, clamp(a + (i - (n - 1) / 2) * sp * 2 / (n - 0.4) + some(-0.10, 0.10), -1.55, 1.55), len * some(0.72, 0.92), w * 0.70, lv - 1); } };
      rib(0, -0.2, 0, far ? 0.80 : 0.72, far ? 0.17 : 0.15, far ? 4 : 5); return M;
    },
    brain(far) { const M = new Pile(); lathe(M, far ? [[1.2, -0.3], [1.21, 0.22], [0.98, 0.65], [0.52, 0.94], [0, 1.02]] : [[1.18, -0.35], [1.24, 0.05], [1.16, 0.38], [0.95, 0.68], [0.62, 0.89], [0.28, 0.99], [0, 1.02]], far ? 10 : 16, { m: BRAIN, k: (v, a, j) => [far ? ((Math.round(a * 10 / TAU) + j) % 2 ? 0.05 : 0.75) : v * 0.4, 0, 0.5], ao: v => 0.45 + 0.55 * sst(0, 0.5, v), bend: (a, r, y) => { const q = 1 + 0.07 * lumpy(Math.sin(a) * 1.7, y * 1.5, Math.cos(a) * 1.7); return [r * q, y * q]; } }); return M; },
    tubes(far) {   // sponges like organ pipes
      const M = new Pile(); seed = 37; for (let i = 0; i < 5; i++) { const a = i * 2.4, d = 0.62 * Math.sqrt(i / 5), h = 2.3 - 0.32 * i + some(-0.1, 0.2), r = some(0.30, 0.38), x = Math.sin(a) * d * 1.3, z = Math.cos(a) * d * 1.3, lx = Math.sin(a) * 0.20 * i / 5, lz = Math.cos(a) * 0.20 * i / 5; lathe(M, far ? [[r * 0.8, -0.2], [r * 1.16, h * 0.96], [r * 0.80, h], [0, h * 0.72]] : [[r * 0.74, -0.2], [r * 1.02, h * 0.55], [r * 1.16, h * 0.96], [r * 0.98, h], [r * 0.70, h * 0.90], [0, h * 0.5]], far ? 6 : 8, { m: SPONGE, at: [x, 0, z], k: (v, b, j) => (far ? [[0.1, 0.8, 1, 0][j]] : [j > 3 ? 0 : j / 3, 0, j === 3 ? 1 : 0]), ao: (v, b, j) => (far ? [0.45, 0.9, 1, 0.06][j] : j > 4 ? 0.05 : j > 3 ? 0.4 : 0.4 + 0.2 * j), bend: (b, q, y) => [q * (1 + 0.06 * Math.sin(b * 3 + i)), y + lx * Math.sin(b) + lz * Math.cos(b)] }); } return M;
    },
    table(far) { const M = new Pile(), w = a => 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2) + (far ? 0 : 0.035 * Math.sin(a * 9)); lathe(M, [[0.52, -0.3], [0.34, 0.45], [0.55, 0.86], [1.45, 1.12], [2.10, 1.27], [2.20, 1.36], [2.08, 1.43], [1.2, 1.37], [0, 1.30]].filter((p, j) => !far || j === 0 || j === 2 || j === 5 || j === 7 || j === 8), far ? 16 : 32, { m: TABLE, c: (v, a, j) => { const q = !far || j < 2 ? 1 : j < 3 ? 0.93 + 0.07 * Math.sin(a * 8) : j < 4 ? 0.74 + 0.16 * Math.sin(a * 5 + 2) : 0.62; return [q, q, q]; }, k: (v, a, j) => (far ? [j < 2 ? 0.1 : j < 3 ? 1 : j < 4 ? 0.40 + 0.22 * Math.sin(a * 5) : 0.05] : [j < 4 ? 0.1 : j < 7 ? 1 : j < 8 ? 0.5 : 0.1, 0, j === 5 || j === 6 ? 1 : 0.2]), ao: (v, a, j) => (far ? (j < 2 ? 0.34 : j < 3 ? 1 : 0.8) : j < 4 ? 0.34 : j === 4 ? 0.6 : 1), bend: (a, r, y, j) => [r > 1 ? r * w(a) : r, y + (r > 1 ? 0.07 * Math.sin(a * 5) * r / 2 : 0)] }); return M; },
    anemone(far) {   // a cushion with many soft fingers
      const M = new Pile(), N = far ? 15 : 26; seed = 53; lathe(M, far ? [[0.6, -0.2], [0.62, 0.44], [0, 0.5]] : [[0.62, -0.25], [0.55, 0.12], [0.66, 0.40], [0.45, 0.52], [0, 0.46]], far ? 5 : 10, { m: PETAL, k: () => [0, 0, 0], ao: v => 0.4 + 0.5 * v });
      for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N), a = i * 2.39996, o = [Math.sin(a), 0, Math.cos(a)], l = some(0.75, 1.10), p = v3.add([0, 0.42, 0], v3.mul(o, 0.60 * q)), up = 1.15 - 0.85 * q, d = v3.norm([o[0] * q, up, o[2] * q]), m = v3.add(p, v3.mul(d, l * 0.55)), e = v3.add(m, v3.mul(v3.norm([o[0] * q * 1.3, up * 0.7, o[2] * q * 1.3]), l * 0.45)); tube(M, far ? [p, e] : [p, m, e], t => (far ? 0.10 + (t > 0.9 ? 0.050 : 0) : t < 0.3 ? 0.080 : t < 0.9 ? 0.062 : 0.090), far ? 3 : 5, { tip: far ? 1 : 2, m: PETAL, k: t => [t * t, 0.06 + 0.42 * t * t, t > 0.9 ? 1 : 0], ao: t => 0.45 + 0.55 * t }); } return M;
    },
    rose(far) {   // leaves of stone, curled into one another like a big flower
      const M = new Pile(); seed = 61; for (let s = 0; s < 5; s += far ? 1.3 : 1) { const n = far ? 10 : 20, a0 = s * 1.9, r0 = 0.10 + 0.21 * s, h = 1.12 - 0.12 * s, k0 = M.m, i0 = M.i.length; M.sheet(n, far ? 1 : 2, (u, v, i, j) => { const a = a0 + u * 4.6, r = r0 + v * (0.26 + 0.10 * s) + 0.08 * u, f = v * v * 0.11 * Math.sin(u * 25 + s * 2); M.pt(Math.sin(a) * (r + f), -0.12 + (h * (0.35 + 0.65 * v) + f * 0.8) * (0.72 + 0.28 * Math.sin(Math.PI * u)), Math.cos(a) * (r + f), PLAIN, PETAL, [v * v, 0.02 * v, v > 0.9 ? 1 : 0], 0.30 + 0.70 * v); }); M.smooth(k0, i0); } return M;
    },
    grass() { const M = new Pile(); seed = 71; for (let i = 0; i < 11; i++) { const a = some(0, TAU), d = 0.5 * Math.sqrt(rnd()), f = some(0, TAU), h = some(0.9, 1.9), l = some(0.1, 0.5), x = Math.sin(a) * d, z = Math.cos(a) * d, w = some(0.05, 0.085); ribbon(M, [0, 0.35, 0.7, 1].map(t => [x + Math.sin(f) * l * t * t, h * t - 0.1, z + Math.cos(f) * l * t * t]), [Math.cos(f), 0, -Math.sin(f)], t => w * (1 - 0.85 * t * t), { m: LEAF, k: t => [t, 0.5 * t * t * h / 1.9, 0.4 * t], ao: t => 0.4 + 0.6 * t }); } return M; },
    rock(far) { const M = new Pile(); ball(M, [0, 0.12, 0], [1.5, 0.95, 1.3], far ? 9 : 13, far ? 5 : 8, { m: ROCK, f: d => 1 + 0.17 * lumpy(d[0] * 1.6 + 3, d[1] * 1.6, d[2] * 1.6 + 1), k: d => [far ? clamp(0.5 + 0.7 * lumpy(d[0] * 5, d[1] * 5, d[2] * 5), 0, 1) : sst(0.2, 0.9, d[1]), 0, 0], ao: d => 0.4 + 0.6 * sst(-0.5, 0.6, d[1]) }); return M; },
    lantern(far) {   // a plant that carries its own little lamp
      const M = new Pile(); seed = 83; const stem = [[0, -0.2, 0], [0.05, 0.9, 0], [0.18, 1.9, 0], [0.52, 2.65, 0], [1.02, 2.85, 0], [1.38, 2.52, 0]]; tube(M, far ? [stem[0], stem[2], stem[4], stem[5]] : stem, t => 0.105 - 0.055 * t, far ? 3 : 6, { m: PETAL, k: t => [0.15 + 0.5 * t, 0.10 * t * t, 0], ao: t => 0.5 + 0.5 * t });
      ball(M, [1.42, 1.95, 0], [0.50, 0.60, 0.50], far ? 8 : 10, far ? 5 : 7, { m: BULB, k: () => [1, 0.11, 1] }); lathe(M, far ? [[0.56, 2.14], [0.34, 2.50], [0, 2.64]] : [[0.54, 2.18], [0.40, 2.46], [0.12, 2.62], [0, 2.64]], far ? 8 : 9, { at: [1.42, 0, 0], m: PETAL, k: () => [0.72, 0.11, 0], ao: 0.8 });
      for (let i = 0; i < (far ? 2 : 4); i++) { const a = i / 4 * TAU + 0.5, o = [Math.sin(a), 0, Math.cos(a)]; ribbon(M, (far ? [0, 0.55, 1] : [0, 0.4, 0.75, 1]).map(t => [o[0] * t * 1.15, 0.75 * Math.sin(t * 2.4) * 0.9 - 0.05, o[2] * t * 1.15]), [o[2], 0, -o[0]], t => 0.20 * Math.sin(Math.PI * clamp(0.12 + t * 0.88, 0, 1)), { m: LEAF, k: t => [t, 0.05 * t, 0], ao: t => 0.4 + 0.6 * t }); } return M;
    },
    star() { const M = new Pile(); lathe(M, [[1.0, -0.02], [0.96, 0.10], [0.52, 0.20], [0, 0.27]], 20, { m: POLYP, k: v => [v * 0.8, 0, 0.3], bend: (a, r, y) => { const q = Math.pow(0.5 + 0.5 * Math.cos(a * 5), 1.4); return [r * (0.34 + 0.72 * q), y * (0.55 + 0.45 * (1 - q * 0.5))]; } }); return M; },
    /* it opens when you come near and shows you its pearl. (The fourth weight is the hinge: the upper shell) */
    clam() {
      const M = new Pile(), sheet = (up, r0, r1, m, k, ao, y0) => { const k0 = M.m, i0 = M.i.length; M.sheet(14, 3, (u, v) => { const a = (u - 0.5) * 2.7, r = lerp(r0, r1, v) * (1 - 0.10 * Math.pow(Math.abs(u - 0.5) * 2, 3)), f = 0.13 * v * Math.cos(u * 5 * TAU), x = Math.sin(a) * r * 1.25, z = Math.cos(a) * r - 0.55, y = y0 + (0.42 * (1 - Math.pow(clamp(r / 1.15, 0, 1), 2.4))) ; M.pt(up ? x : -x, up ? y + f * 0.8 : -y * 0.8 + f * 0.8, z, PLAIN, m, [k + (m === PETAL ? 0.3 * Math.cos(u * 40) * v : 0.35 * v), 0, m === PETAL ? 0.7 : 0, up ? 1 : 0], ao * (0.6 + 0.4 * v)); }); M.smooth(k0, i0); };
      sheet(0, 0.05, 1.2, SPONGE, 0.0, 0.9, 0.02); sheet(1, 0.05, 1.2, SPONGE, 0.0, 1, 0.02); sheet(0, 0.55, 1.12, PETAL, 0.75, 1, -0.10); sheet(1, 0.55, 1.12, PETAL, 0.75, 0.9, -0.10); ball(M, [0, 0.02, 0.10], 0.24, 9, 6, { m: BULB, k: () => [1, 0, 1, 0] }); return M;
    },
    /* a cluster of crystals (they shine when you come near), and the same hanging from a roof; stone that has grown from the floor, and from the roof */
    shard(far) { return shards(1, far); }, hang(far) { return shards(-1, far); }, spire(far) { return stones(1, far); }, icicle(far) { return stones(-1, far); },
    /* a great arch of rock, one long from foot to foot */
    arch() {
      const M = new Pile(); tube(M, Array.from({ length: 61 }, (_, i) => { const t = i / 60 * 1.12 - 0.06; return [t - 0.5, 0.92 * t * (1 - t) + 0.012 * Math.sin(t * 17), 0.030 * Math.sin(t * 6.3)]; }), t => 0.050 + 0.055 * Math.pow(Math.abs(t * 2 - 1), 2.2) + 0.010 * Math.sin(t * 31 + 1), 28, { m: ROCK, up: [0, 1, 0], k: (t, a) => [sst(-0.2, 0.8, Math.cos(a)), 0, 0], ao: (t, a) => 0.45 + 0.55 * sst(-0.9, 0.5, Math.cos(a)) });
      for (let k = 0; k < M.m; k++) { const o = k * 3, d = 0.013 * lumpy(M.p[o] * 26, M.p[o + 1] * 30, M.p[o + 2] * 26 + 2) + 0.008 * lumpy(M.p[o] * 71, M.p[o + 1] * 60, M.p[o + 2] * 64); for (let e = 0; e < 3; e++) M.p[o + e] += M.n[k * 4 + e] * d; } return M.smooth(0, 0);
    },
    /* as high as a house. Its height is 1 here (it is drawn out later), its leaves are as long as they are */
    kelp(far) {
      const M = new Pile(); seed = 97; const at = y => [0.30 * Math.sin(y * 9), y, 0.30 * Math.cos(y * 7 + 1) - 0.16], sw = y => Math.pow(clamp(y, 0, 1), 1.35) * 0.85; tube(M, Array.from({ length: far ? 6 : 13 }, (_, i) => at(i / (far ? 5 : 12))), t => 0.085 * (1 - 0.55 * t), far ? 3 : 4, { tip: far ? 0 : 1, m: LEAF, k: (t, a, c) => [0.2 + 0.4 * t, sw(c[1]), 0], ao: 0.8 });
      const n = far ? 17 : 30; for (let i = 0; i < n; i++) { const y = 0.05 + 0.93 * Math.pow(i / (n - 1), 0.9), a = i * 2.39996, o = [Math.sin(a), 0, Math.cos(a)], p = at(y), l = lerp(1.7, 3.0, Math.sin(Math.PI * y)) * some(0.8, 1.2), top = i > n - 4 ? 0.10 : 0; ribbon(M, (far ? [0, 0.45, 1] : [0, 0.3, 0.65, 1]).map(t => [p[0] + o[0] * l * t, y + 0.075 * Math.sin(t * 2.2) - 0.050 * t * t + top * t, p[2] + o[2] * l * t]), [o[2], 0.016, -o[0]], t => (far ? 0.35 : 0.29) * Math.sin(Math.PI * Math.pow(clamp(0.05 + t * 0.95, 0, 1), 0.7)), { m: LEAF, k: t => [0.25 + 0.75 * t * (0.4 + 0.6 * y), sw(y) + 0.10 * t, 0.3 * t], ao: 0.55 + 0.45 * y }); } return M;
    },
  };
  /* what is planted: how far it is seen, how far it sways (blocks), seen from both sides, throws a shadow */
  const KINDS = [['branch', 62, 0.5, 0, 1], ['fan', 66, 1.6, 1, 1], ['brain', 62, 0, 0, 1], ['tubes', 60, 0, 0, 1], ['table', 82, 0, 0, 1], ['anemone', 44, 0.9, 0, 1], ['rose', 52, 0.6, 1, 1], ['grass', 36, 1.1, 1, 0], ['rock', 84, 0, 0, 1], ['lantern', 84, 1.8, 1, 1], ['star', 30, 0, 0, 0], ['kelp', 92, 2.9, 1, 1], ['clam', 48, 0, 1, 1], ['shard', 96, 0, 0, 1], ['hang', 96, 0, 0, 0], ['spire', 80, 0, 0, 1], ['icicle', 90, 0, 0, 0], ['arch', 150, 0, 0, 1]].map(([name, far, sway, two, cast], i) => ({ name, i, far, sway, two, cast, all: 0, lists: [] })), K = {}; for (const k of KINDS) K[k.name] = k;

  const STRIDE = 24, by = x => Math.round(clamp(x, 0, 1) * 255);
  /* place: 3 numbers; normal and shade: 4 bytes; colour (as roots, so that dark ones stay fine) and stuff: 4 bytes; weights: 4 bytes */
  function pack(M) { const b = new ArrayBuffer(M.m * STRIDE), F = new Float32Array(b), I8 = new Int8Array(b), U8 = new Uint8Array(b); for (let k = 0; k < M.m; k++) { const o = k * STRIDE; for (let e = 0; e < 3; e++) { F[o / 4 + e] = M.p[k * 3 + e]; I8[o + 12 + e] = Math.round(M.n[k * 4 + e] * 127); U8[o + 16 + e] = by(Math.sqrt(M.c[k * 4 + e])); } I8[o + 15] = Math.round(clamp(M.n[k * 4 + 3], 0, 1) * 127); U8[o + 19] = M.c[k * 4 + 3]; for (let e = 0; e < 4; e++) U8[o + 20 + e] = by(M.k[k * 4 + e]); } return b; }
  function shape(M) { const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, pack(M), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(M.i), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); return { vb, ib, n: M.i.length }; }
  function layout(s) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, s.vb); for (const [i, n, t, q, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, q, STRIDE, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ib); return v; }
  const single = M => { const s = shape(M); s.vao = layout(s); gl.bindVertexArray(null); return s; };

  /* ================================================= where everything grows ================================================= */
  const CELL = 24, cells = [], PER = 10;   // (numbers for each plant: place and size, turn and height and the way it leans, two colours)
  const HUES = [['#ff3f7a', '#ffb3cf'], ['#ff6a2b', '#ffd27a'], ['#a23be0', '#efb8ff'], ['#ffb21f', '#fff0a8'], ['#13b8b0', '#b6fff0'], ['#ff4a4a', '#ffc2a8'], ['#4a7dff', '#bfe0ff'], ['#8fd12a', '#f2ffb0'], ['#e83fb8', '#ffe0f6'], ['#ff8a5a', '#fff1d8']].map(p => p.map(h => SPK.lin(h)));
  const GREENS = [[[0.09, 0.20, 0.03], [0.44, 0.60, 0.10]], [[0.15, 0.18, 0.03], [0.66, 0.54, 0.09]], [[0.06, 0.21, 0.08], [0.28, 0.62, 0.22]]], STONES = [[[0.20, 0.17, 0.16], [0.42, 0.14, 0.26]], [[0.17, 0.18, 0.20], [0.20, 0.34, 0.16]], [[0.22, 0.17, 0.14], [0.46, 0.26, 0.10]]], GLOWS = [[0.10, 0.95, 0.85], [0.25, 0.65, 1.0], [0.75, 0.45, 1.0], [0.35, 1.0, 0.55]];
  const GRID = 2.5, GX = -240, GZ = 0, GW = 224, GH = 160; let high = null;   // (how high something solid stands above the sea floor, in squares of 2.5 blocks)
  let sown = null, sowRow = 0; const bed = new Float32Array(169);
  const wave2 = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.071 + 1.7 * Math.sin(z * 0.053 + 1)) * Math.cos(z * 0.083 + 1.3 * Math.sin(x * 0.041));   // (0..1: patches)
  function sow(rows) {   // some rows of cells at a time
    const bay = SPK.land.bay, H = bay.H; if (!sown) { sown = KINDS.map(() => []); high = new Float32Array(GW * GH); }
    for (let r = 0; r < rows && sowRow < 16; r++, sowRow++) for (let cx = -9; cx < 13; cx++) {
      const x0 = cx * CELL, z0 = sowRow * CELL, south = z0 + CELL > 176, mid = H(x0 + 12, z0 + 12); seed = 1 + ((cx + 40) * 7919 + sowRow * 104729) % 2147483000; for (let i = 0; i < 4; i++) rnd(); if (mid > 34 && H(x0, z0) > 30 && H(x0 + CELL, z0 + CELL) > 30) continue;
      const far = south ? Math.hypot(x0 + 12 - 68, Math.max(0, Math.abs(z0 + 12 - 262) - 62)) : 0, tries = south ? (far < 46 ? 68 : far < 80 ? 36 : 16) : 34, cell = { x: x0, z: z0, lo: 99, hi: -99, v: KINDS.map(() => null) }; let any = false;
      const G = south && far < 80 ? 12 : 6, gs = CELL / G, g1 = G + 1; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) bed[j * g1 + i] = H(x0 + i * gs, z0 + j * gs) + 1; const low = (x, z) => { const u = Math.min((x - x0) / gs, G - 0.001), v = Math.min((z - z0) / gs, G - 0.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * g1 + i; return (bed[k] * (1 - p) + bed[k + 1] * p) * (1 - q) + (bed[k + g1] * (1 - p) + bed[k + g1 + 1] * p) * q; };   // (heights in a coarse net, because working them out one by one takes long)
      for (let t = 0; t < tries; t++) {
        const x = x0 + rnd() * CELL, z = z0 + rnd() * CELL, y = low(x, z), dep = SEA - y, pick = rnd(), big = rnd(), tint = rnd(), turn = rnd() * TAU; if (dep < 2.4) continue;
        const gx = (low(Math.min(x + 1, x0 + CELL), z) - low(Math.max(x - 1, x0), z)) / 2, gz = (low(x, Math.min(z + 1, z0 + CELL)) - low(x, Math.max(z - 1, z0))) / 2, l = Math.hypot(gx, 1, gz), steep = 1 / l, nx = -gx / l, nz = -gz / l, wall = steep < 0.62, way = Math.hypot(x - LAMP[0], z - LAMP[2]), p1 = wave2(x, z), p2 = wave2(x * 1.7 + 50, z * 1.7), dark = dep > 34; let k = null, s = 1, st = 1, lean = 0.35, a = HUES[Math.floor(clamp(wave2(x * 0.9 + 7, z * 0.9) * 1.25 - 0.12 + (tint - 0.5) * 0.22, 0, 0.999) * HUES.length)], b = null;
        if (way < 7.5) continue;
        if (wall) { lean = 0.92; if (pick < 0.30) { k = K.fan; s = lerp(1.0, 2.1, big); lean = 0.55; } else if (pick < 0.44) { k = K.tubes; s = lerp(0.8, 1.6, big); lean = 0.45; } else if (pick < 0.62) { k = K.anemone; s = lerp(0.9, 1.9, big); } else if (pick < 0.76) { k = K.rose; s = lerp(0.6, 1.3, big); } else if (pick < 0.86) { k = K.branch; s = lerp(0.6, 1.1, big); lean = 0.6; } else if (dark && pick < 0.93) { k = K.lantern; s = lerp(0.8, 1.2, big); lean = 0.35; } }
        else if (dark) { if (pick < 0.19) { k = K.lantern; s = lerp(0.9, 2.1, big * big); lean = 0.1; } else if (pick < 0.27) { k = K.anemone; s = lerp(1.0, 2.3, big); } else if (pick < 0.38) { k = K.tubes; s = lerp(0.9, 2.2, big * big); } else if (pick < 0.47) { k = K.brain; s = lerp(0.8, 2.3, big * big); } else if (pick < 0.56) { k = K.rose; s = lerp(0.9, 1.8, big); } else if (pick < 0.65) { k = K.rock; s = lerp(0.5, 2.1, big * big); } else if (pick < 0.73) { k = K.fan; s = lerp(1.1, 2.1, big); } else if (pick < 0.83) { k = K.branch; s = lerp(0.8, 1.6, big); } else if (pick < 0.86) { k = K.clam; s = lerp(1.0, 1.9, big); } if (k && way > 34 && pick > 0.4 && p1 < 0.36) k = null; }
        else if (south || p1 > 0.60) {   // a garden
          const deepish = dep > 7.5;
          if (deepish && south && dep > 13 && (x < 48 || x > 92) && z < 236 && p2 > 0.34 && pick < 0.52) k = K.kelp; else if (!south && dep > 13 && p2 > 0.72 && pick < 0.45) k = K.kelp;
          else if (pick < 0.20) { k = K.branch; s = lerp(0.8, 1.9, big * big); } else if (pick < 0.28) { k = K.fan; s = lerp(0.9, 1.8, big); lean = 0.1; } else if (pick < 0.36) { k = K.brain; s = lerp(0.7, 2.0, big * big); } else if (pick < 0.44) { k = K.tubes; s = lerp(0.8, 1.7, big); } else if (pick < 0.50) { k = K.table; s = lerp(0.8, 1.7, big * big); lean = 0.15; } else if (pick < 0.62) { k = K.anemone; s = lerp(0.8, 1.9, big); } else if (pick < 0.74) { k = K.rose; s = lerp(0.6, 1.4, big); } else if (pick < 0.86) { k = K.grass; s = lerp(0.8, 1.5, big); } else if (pick < 0.90) { k = K.rock; s = lerp(0.5, 1.5, big); } else if (pick < 0.94) { k = K.star; s = lerp(0.45, 0.85, big); } else if (pick < 0.965) { k = K.clam; s = lerp(0.9, 1.9, big * big); lean = 0.6; }
          if (!deepish && k && k !== K.grass && k !== K.star && k !== K.rock) s *= 0.55; if (!south && k !== K.kelp && pick > p1 * 1.25 && pick > 0.1) k = K.grass;
        } else if (pick < 0.30 + 0.35 * sst(0.45, 0.2, p2)) { k = K.grass; s = lerp(0.8, 1.6, big); } else if (pick < 0.70) { k = K.star; s = lerp(0.4, 0.8, big); if (rnd() < 0.45) k = null; } else if (pick < 0.78) { k = K.rock; s = lerp(0.4, 1.5, big * big); } else if (pick < 0.81) { k = K.brain; s = lerp(0.6, 1.5, big); }
        if (!k) continue; if (k === K.kelp) { s = lerp(0.9, 1.5, big); st = clamp((dep - lerp(0.6, 4.5, tint)) / s, 5, 19); lean = 0; a = GREENS[tint > 0.6 ? 1 : 0]; if (steep < 0.75) continue; } else if (k === K.grass) { a = GREENS[Math.floor(tint * 3)]; st = lerp(0.8, 1.5, rnd()); } else if (k === K.rock) { a = STONES[Math.floor(tint * 3)]; st = lerp(0.7, 1.3, rnd()); } else if (k === K.lantern) { a = [[0.05, 0.16, 0.13], GLOWS[Math.floor(Math.abs(Math.fround(x) * 7.3)) & 3]]; } else if (k === K.clam) { a = [[0.30, 0.17, 0.20], [[0.10, 0.45, 1.0], [0.45, 0.20, 1.0], [0.05, 0.85, 0.75]][Math.floor(tint * 3)]]; } else st = lerp(0.85, 1.2, rnd());
        if (k !== K.kelp && k !== K.grass) { const tall = s * st * (k === K.branch ? 1.9 : k === K.fan ? 3 : k === K.tubes ? 2.2 : k === K.lantern ? 2.8 : k === K.table ? 1.5 : 1.1); if (y + tall > SEA - 1.6) { s *= clamp((SEA - 1.6 - y) / tall, 0.2, 1); } }
        const L = sown[k.i]; L.push([cell, x, H(x, z) + 1 - 0.12 * s, z, s, turn, st, nx * lean, nz * lean, a[0], a[1], 0.86 + 0.28 * rnd()]); any = true; const h = k === K.rock ? 1.0 * s * st : k === K.table ? 1.45 * s * st : k === K.brain ? s * st : 0; if (y < cell.lo) cell.lo = y; if (y + s * st * 3 > cell.hi) cell.hi = Math.min(SEA, y + s * st * 3);
        if (h > 0.9 && !wall) { const R = s * (k === K.table ? 2.1 : 1.3); for (let gz2 = Math.floor((z - R - GZ) / GRID); gz2 <= (z + R - GZ) / GRID; gz2++) for (let gx2 = Math.floor((x - R - GX) / GRID); gx2 <= (x + R - GX) / GRID; gx2++) if (gx2 >= 0 && gz2 >= 0 && gx2 < GW && gz2 < GH) high[gz2 * GW + gx2] = Math.max(high[gz2 * GW + gx2], h); }
      }
      if (any) cells.push(cell);
    }
  }
  /* two arches of rock over the canyon: from here, to there, how high above that line. You swim through underneath */
  const ARCHES = [[[42, 11.5, 218], [93, 11, 206]], [[66, -1, 250], [108, -3, 246]]].map(([a, b]) => ({ a, b, l: Math.hypot(b[0] - a[0], b[2] - a[2]), yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }));
  const archAt = (A, t, out) => { const h = 0.92 * t * (1 - t) * A.l; for (let e = 0; e < 3; e++) out[e] = A.a[e] + (A.b[e] - A.a[e]) * t; out[1] += h; return 0.062 * A.l; };
  const cellNo = c => { if (c.no === undefined) { const i = cells.indexOf(c); c.no = i >= 0 ? i : 1e5 + (c.n || 0); } return c.no; };
  function growArches() {
    seed = 4242; const p = [0, 0, 0], q = [0, 0, 0], L = sown[K.arch.i]; for (const A of ARCHES) { L.push([null, (A.a[0] + A.b[0]) / 2, (A.a[1] + A.b[1]) / 2, (A.a[2] + A.b[2]) / 2, A.l, A.yaw, 1, 0, 0, STONES[1][0], STONES[0][1], 1.1]);
      for (let i = 0; i < 46; i++) { const t = some(0.10, 0.90), r = archAt(A, t, p); archAt(A, t + 0.01, q); const d = v3.norm(v3.sub(q, p)), a = some(-1.9, 1.9), s1 = v3.norm([-d[2], 0, d[0]]), up = v3.norm(v3.cross(s1, d)), u = up[1] < 0 ? v3.mul(up, -1) : up, n = v3.add(v3.mul(u, Math.cos(a)), v3.mul(s1, Math.sin(a))), k = [K.anemone, K.rose, K.fan, K.branch, K.tubes, K.fan, K.anemone, K.brain][i % 8], c = HUES[Math.floor(rnd() * HUES.length)], cell = cells.find(g => p[0] >= g.x && p[0] < g.x + CELL && p[2] >= g.z && p[2] < g.z + CELL); if (!cell) continue; const th = r * (0.74 + 0.75 * Math.pow(Math.abs(t * 2 - 1), 2.2)), at = v3.add(p, v3.mul(n, th)), ny = Math.max(0.08, n[1]), l = Math.hypot(n[0], ny, n[2]); sown[k.i].push([cell, at[0], at[1], at[2], k === K.rose ? some(0.6, 1.0) : some(0.8, 1.7), some(0, TAU), 1, n[0] / l, n[2] / l, c[0], c[1], 1]); cell.hi = Math.max(cell.hi, at[1] + 3); }
    }
    for (const L2 of sown) L2.sort((x, y) => (x[0] ? cellNo(x[0]) : 1e9) - (y[0] ? cellNo(y[0]) : 1e9));
  }
  function shards(way, far) {
    const M = new Pile(); seed = way > 0 ? 131 : 137; const n = far ? 3 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, tilt = i ? some(0.25, 0.62) : 0.05, h = i ? some(0.9, 1.7) : 2.5, r = h * some(0.13, 0.17), d = v3.norm([Math.sin(a) * tilt, way, Math.cos(a) * tilt]), s = v3.norm(v3.cross(d, [0.3, 0.1, 1])), e = v3.cross(d, s), o = [Math.sin(a) * 0.25, -0.15 * way, Math.cos(a) * 0.25], P = (t, w) => (u) => { const q = u / 5 * TAU; return [0, 1, 2].map(k => o[k] + d[k] * h * t + (s[k] * Math.cos(q) + e[k] * Math.sin(q)) * r * w); };
      const rings = [P(0, 0.8), P(0.72, 1), P(1, 0)]; for (let j = 0; j < 2; j++) for (let u = 0; u < 5; u++) { const A = rings[j](u), B = rings[j](u + 1), C = rings[j + 1](u), D = rings[j + 1](u + 1), nn = v3.norm(v3.cross(v3.sub(B, A), v3.sub(C, A))), k0 = M.m, tone = 0.75 + 0.25 * ((u * 2 + j + i) % 3) / 2; for (const [q, t] of [[A, j ? 0.72 : 0], [B, j ? 0.72 : 0], [C, j ? 1 : 0.72], [D, j ? 1 : 0.72]]) { M.pt(q[0], q[1], q[2], [tone, tone, tone], BULB, [1, 0, 0.18 + 0.36 * t, 0], 0.5 + 0.5 * t); const z = (M.m - 1) * 4; M.n[z] = nn[0]; M.n[z + 1] = nn[1]; M.n[z + 2] = nn[2]; } M.i.push(k0, k0 + 1, k0 + 2); if (!j) M.i.push(k0 + 1, k0 + 3, k0 + 2); } } return M;
  }
  function stones(way, far) { const M = new Pile(); seed = way > 0 ? 151 : 157; for (let i = 0; i < 3; i++) { const a = i * 2.2, d = i ? 0.75 : 0, h = i ? some(1.0, 1.9) : 3.2, r = i ? 0.34 : 0.55, x = Math.sin(a) * d, z = Math.cos(a) * d, n = far ? 5 : 9, L = far ? 2 : 6; tube(M, Array.from({ length: L + 1 }, (_, j) => [x + 0.06 * Math.sin(j * 1.7 + i), way * (h * j / L - 0.3), z + 0.06 * Math.cos(j * 2.1)]), t => r * (1.25 - 1.12 * Math.pow(t, 0.72)) * (1 + 0.10 * Math.sin(t * 21 + i)), n, { m: ROCK, k: t => [t * 0.6, 0, 0], ao: t => 0.45 + 0.55 * t, tip: 1 }); } return M; }
  const PLAINER = ['shard', 'hang', 'spire', 'icicle', 'branch', 'fan', 'brain', 'tubes', 'table', 'anemone', 'rose', 'rock', 'lantern', 'kelp'], CLOSE = 33;   // (these have a plain sister; how close the fine one is used)
  function sownToGpu() {
    growArches(); if (deep.more) deep.more((name, cell, x, y, z, s, turn, st, lx, lz, a, b, bright) => { const k = K[name]; if (k) sown[k.i].push([cell, x, y, z, s, turn, st, lx, lz, a, b, bright === undefined ? 1 : bright]); }, () => KINDS.map(() => null));   // (places of their own, a3.js: their plants stand in cells of their own and use the same shapes)
    let most = 0; for (const k of KINDS) {
      const L = sown[k.i], b = new ArrayBuffer(Math.max(1, L.length) * PER * 4), F = new Float32Array(b), U = new Uint8Array(b); let n = 0; k.all = L.length;
      for (let at = 0; at < L.length;) { const from = n, cell = L[at][0]; for (; at < L.length && L[at][0] === cell; at++) { const q = L[at], o = n * PER; F[o] = q[1]; F[o + 1] = q[2]; F[o + 2] = q[3]; F[o + 3] = q[4]; F[o + 4] = q[5]; F[o + 5] = q[6]; F[o + 6] = q[7]; F[o + 7] = q[8]; for (let e = 0; e < 3; e++) { U[(o + 8) * 4 + e] = by(Math.sqrt(q[9][e] * q[11])); U[(o + 9) * 4 + e] = by(Math.sqrt(q[10][e])); } U[(o + 8) * 4 + 3] = U[(o + 9) * 4 + 3] = 255; n++; } if (cell) cell.v[k.i] = F.subarray(from * PER, n * PER); else k.always = F; }
      k.room = Math.min(L.length, 900) || 1; const M = MAKE[k.name](false), m = shape(M), f = PLAINER.includes(k.name) ? shape(MAKE[k.name](true)) : null; most = Math.max(most, M.m);
      /* two lists: those close by (with the fine shape, and a plain one for their shadows) and those further away. Three copies of each, which take turns */
      const list = () => ({ n: 0, near: 0, data: new Float32Array(k.room * PER), bufs: [], fine: [], plain: [] }), ways = [[4, 4, gl.FLOAT, false, 0], [5, 4, gl.FLOAT, false, 16], [6, 4, gl.UNSIGNED_BYTE, true, 32], [7, 4, gl.UNSIGNED_BYTE, true, 36]]; k.mesh = m; k.low = f || m; k.lists = f ? [list(), list()] : [list()];
      for (const l of k.lists) for (let i = 0; i < 3; i++) { const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, k.room * PER * 4, gl.DYNAMIC_DRAW); l.bufs.push(ib); for (const [to, sh] of [[l.fine, m], [l.plain, k.low]]) { const v = layout(sh); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (const [a, c, t, q, o] of ways) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, c, t, q, PER * 4, o); gl.vertexAttribDivisor(a, 1); } to.push(v); } } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    } sown = null; if (most > 65535) throw new Error('a coral with too many points');
  }
  /* how much higher than the sea floor something solid stands there */
  deep.tops = function (x, z) { if (!high) return 0; const i = Math.floor((x - GX) / GRID), j = Math.floor((z - GZ) / GRID); let h = i >= 0 && j >= 0 && i < GW && j < GH ? high[j * GW + i] : 0; const d = Math.hypot(x - LAMP[0], z - LAMP[2]); if (d < 6.5) h = Math.max(h, 13.5 * sst(6.5, 3.5, d)); return h; };

  /* ================================================= the big animals: made once, bent by the chip ================================================= */
  /* in all of them x is to their left, y up and z forwards. k: weights that say what moves (see BEAST_VS) */
  const SHELL = 0, SKIN = 1, RAY = 2, WHALE = 3, EYE = 4;
  function turtleMesh() {
    const M = new Pile(), G = [0.10, 0.20, 0.09], Y = [0.55, 0.50, 0.24];
    ball(M, [0, 0.10, 0], [0.86, 0.50, 1.12], 22, 9, { m: SHELL, c: d => (d[1] > -0.12 ? [0.17, 0.10, 0.035] : [0.62, 0.54, 0.30]), f: d => (d[1] < 0 ? 0.92 : 1) * (1 + 0.05 * Math.max(0, d[1]) * Math.max(0, -d[0] * d[0] + 0.2)), k: () => [0, 0, 0, 0], ao: d => (d[1] < -0.3 ? 0.6 : 1) });
    tube(M, [[0, 0.10, 0.92], [0, 0.17, 1.22], [0, 0.24, 1.44]], () => 0.20, 9, { m: SKIN, c: G, up: [0, 1, 0] }); ball(M, [0, 0.28, 1.60], [0.235, 0.215, 0.33], 12, 8, { m: SKIN, c: d => (d[1] < -0.25 ? Y : G) }); for (const s of [-1, 1]) ball(M, [s * 0.185, 0.335, 1.72], 0.074, 8, 6, { m: EYE, c: [0.006, 0.005, 0.004] });
    /* flippers: k = [how far out, 1 for the front pair, left or right] */
    for (const s of [-1, 1]) for (const front of [1, 0]) { const k0 = M.m, i0 = M.i.length, L = front ? 1.75 : 0.72, P = t => (front ? [0.62 + L * Math.sin(1.9 * t) * 0.72, 0.02 - 0.05 * t, 0.62 + 0.42 * Math.sin(t * 2.2) - 1.35 * t * t] : [0.52 + L * t * 0.72, 0.0, -0.78 - 0.62 * t]), w = t => (front ? 0.30 * Math.pow(Math.sin(Math.PI * clamp(0.12 + 0.86 * t, 0, 1)), 0.7) : 0.24 * Math.pow(Math.sin(Math.PI * clamp(0.14 + 0.82 * t, 0, 1)), 0.7)); M.sheet(8, 7, (u, v) => { const a = u * TAU, c = P(v), q = w(v), x = Math.cos(a) * q, y = Math.sin(a) * q * 0.22; M.pt(s * (c[0] - (front ? 0.45 : -0.2) * x * v), c[1] + y, c[2] - x * 0.95, Math.sin(a) < -0.2 ? Y : G, SKIN, [v, front, s > 0 ? 1 : 0], 1); }); if (s < 0) for (let i = i0; i < M.i.length; i += 3) { const t = M.i[i]; M.i[i] = M.i[i + 1]; M.i[i + 1] = t; } M.smooth(k0, i0); }
    return M;
  }
  function rayMesh() {   // a manta: a flying blanket
    const M = new Pile(), D = [0.030, 0.042, 0.070], W = [0.70, 0.74, 0.76], lead = u => 0.62 - 0.86 * Math.pow(u, 1.5) - 0.10 * Math.exp(-Math.pow((u - 0.12) / 0.10, 2)), back = u => -0.62 + 0.42 * Math.pow(u, 0.7) - 0.52 * Math.pow(u, 3), thick = (u, v) => (0.17 * Math.pow(1 - u, 1.4) + 0.012) * Math.pow(Math.sin(Math.PI * clamp(0.04 + 0.94 * v, 0, 1)), 0.6);
    for (const up of [1, -1]) { const k0 = M.m, i0 = M.i.length; M.sheet(28, 8, (a, v) => { const x = (a * 2 - 1) * up, u = Math.abs(x), z = lerp(back(u), lead(u), v), h = thick(u, v); M.pt(-x * 1.62, up * h * (up > 0 ? 1.15 : 0.6), z, up > 0 ? D : W, RAY, [u, 0, 0, 0], 1); }); M.smooth(k0, i0); }
    for (const s of [-1, 1]) tube(M, [[s * 0.25, 0.0, 0.52], [s * 0.28, -0.03, 0.72], [s * 0.20, -0.10, 0.90]], t => 0.066 * (1 - 0.3 * t), 6, { m: RAY, c: D, k: () => [0.15], tip: 1, squash: 0.5 }); for (const s of [-1, 1]) ball(M, [s * 0.335, 0.035, 0.52], 0.040, 7, 5, { m: EYE, c: [0.008, 0.008, 0.008], k: () => [0.2] });
    tube(M, Array.from({ length: 9 }, (_, i) => [0, 0.03, -0.55 - 1.45 * i / 8]), t => 0.030 * (1 - 0.8 * t), 5, { m: RAY, c: D, k: t => [0, t] }); return M;
  }
  const GIRTH = [[-0.47, 0.012], [-0.42, 0.018], [-0.34, 0.030], [-0.24, 0.050], [-0.12, 0.076], [0, 0.099], [0.12, 0.113], [0.24, 0.115], [0.34, 0.105], [0.42, 0.083], [0.47, 0.054], [0.495, 0.026], [0.5, 0]], bodyOf = z => { let i = 0; while (i < GIRTH.length - 2 && GIRTH[i + 1][0] < z) i++; const a = GIRTH[i], b = GIRTH[i + 1]; return lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); };   // (how thick a whale is, from the tail -0.5 to the nose 0.5)
  function whaleMesh() {   // one long: from nose to tail
    const M = new Pile(), B = [0.030, 0.058, 0.095], W = [0.40, 0.47, 0.52]; let k0 = M.m, i0 = M.i.length;
    M.sheet(26, 36, (u, v) => { const z = -0.47 + 0.97 * (v < 0.9 ? v * 0.94 / 0.9 : 0.94 + (v - 0.9) * 0.6), a = u * TAU, r = bodyOf(z), s = Math.sin(a), c = -Math.cos(a), head = sst(0.12, 0.42, z), jaw = c < 0 ? 1 + 0.18 * head * -c : 1 - 0.20 * head * c, under = sst(-0.18, -0.66, c - 0.16 * Math.sin(z * 9) * (1 - head)), q = 1 - 0.25 * sst(-0.20, -0.46, z); M.pt(s * r * (1 + 0.05 * head) * q, c * r * 0.96 * jaw + 0.012 * head - 0.01 + 0.014 * sst(-0.1, -0.44, z), z, v3.mix(B, W, under), WHALE, [0, 0, 0, 0], c < -0.6 ? 0.8 : 1); }); M.smooth(k0, i0);
    /* flippers, long and thin like wings; the tail; the small fin on its back; eyes */
    for (const s of [-1, 1]) { k0 = M.m; i0 = M.i.length; M.sheet(8, 9, (u, v) => { const a = -u * TAU * s, w = 0.034 * Math.pow(Math.sin(Math.PI * clamp(0.20 + 0.79 * v, 0, 1)), 0.6) * (1 + 0.10 * Math.sin(v * 24)), x = Math.cos(a) * w, y = Math.sin(a) * w * 0.20; M.pt(s * (0.085 + 0.235 * v), -0.045 - 0.055 * v + y, 0.215 - 0.02 * v - 0.16 * v * v + x, Math.sin(a) < -0.1 || v > 0.75 ? W : B, WHALE, [v, 0, 0, 0], 1); }); M.smooth(k0, i0); }
    for (const s of [-1, 1]) { k0 = M.m; i0 = M.i.length; M.sheet(8, 6, (u, v) => { const a = -u * TAU * s, w = 0.050 * Math.pow(1 - v, 0.55) * (0.65 + 0.8 * Math.sin(Math.PI * Math.min(1, v + 0.25))) + 0.002, x = Math.cos(a) * w, y = Math.sin(a) * w * 0.17; M.pt(s * 0.165 * v, 0.004 + y, -0.455 - 0.045 * v - 0.055 * v * v + x * 0.9 + 0.012, Math.sin(a) < -0.1 ? W : B, WHALE, [0, 0, 0, 0], 1); }); M.smooth(k0, i0); }
    tube(M, [[0, 0.075, -0.13], [0, 0.098, -0.165], [0, 0.106, -0.195]], t => 0.020 * (1 - 0.6 * t), 6, { m: WHALE, c: B, tip: 1 }); for (const s of [-1, 1]) { ball(M, [s * 0.1075, -0.018, 0.300], 0.0085, 9, 6, { m: EYE, c: [0.012, 0.010, 0.010] }); }
    return M;
  }
  function fishMesh() {   // small and simple: there are hundreds of them
    const M = new Pile(); let k0 = M.m, i0 = M.i.length; const R = [[-0.42, 0.030], [-0.26, 0.085], [-0.02, 0.165], [0.22, 0.165], [0.42, 0.085], [0.52, 0.0]]; M.sheet(6, R.length - 1, (u, v, i, j) => { const a = (i % 6) / 6 * TAU, r = R[j]; M.pt(Math.sin(a) * r[1] * 0.52, -Math.cos(a) * r[1] * -1.25 * -1, r[0], PLAIN, 0, [0, 0, 0, 0], 1); }); M.smooth(k0, i0);
    const fin = (a, b, c, d) => { const o = M.m; for (const p of [a, b, c, d]) M.pt(p[0], p[1], p[2], PLAIN, 0, [1, 0, 0, 0], 1); M.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); for (let e = 0; e < 4; e++) { M.n[(o + e) * 4] = 0.35; M.n[(o + e) * 4 + 1] = 0.94; M.n[(o + e) * 4 + 2] = 0; } };
    fin([0, 0.02, -0.38], [0, 0.24, -0.66], [0, -0.02, -0.38], [0, -0.24, -0.66]); fin([0, 0.18, 0.20], [0, 0.31, -0.02], [0, 0.14, -0.06], [0, 0.20, -0.20]); return M;
  }
  /* ---- Madame Blub. Parts: 0 body, 1 arm, 2 eyeball, 3 upper lid, 4 lower lid, 5 lash, 6 pearl, 7 the star in her hair (that she has none does not worry her) ---- */
  const JOINTS = 28, ARMS = 8;
  function octoMesh() {
    const M = new Pile(); const R = [[0, -1.75], [2.4, -1.75], [3.9, -1.62], [4.55, -1.25], [4.75, -0.70], [4.55, 0.05], [3.95, 0.95], [3.55, 1.9], [3.72, 2.9], [4.25, 4.0], [4.85, 5.3], [5.05, 6.6], [4.75, 7.9], [3.95, 9.1], [2.75, 10.0], [1.35, 10.55], [0, 10.7]], bump = (a, y) => { let s = 0; for (const e of [-0.56, 0.56]) { let d = a - e; d -= TAU * Math.round(d / TAU); s += Math.exp(-(d * d) / 0.11 - (y - 3.15) * (y - 3.15) / 1.5); } return s; };
    lathe(M, R, 36, { m: 0, bend: (a, r, y) => [r + 0.75 * bump(a, y), y], ao: v => 0.55 + 0.45 * sst(0, 0.3, v) });
    for (let i = 0; i < ARMS; i++) { const n = 10, k0 = M.m; M.sheet(n, JOINTS - 1, (u, v, a, j) => { M.pt(u * TAU - Math.PI, j, i, PLAIN, 1, null, 1); });   // (the seam is underneath)
      for (let k = k0; k < M.m; k++) M.n[k * 4 + 1] = 1; }
    for (const s of [0, 1]) {   // (eyes: told in the eye's own directions, x across, y up, z out of the head)
      ball(M, [0, 0, 0], 1.32, 20, 12, { m: 2, k: () => [s] });
      for (const lo of [0, 1]) { const k0 = M.m, i0 = M.i.length; M.sheet(16, 7, (u, v) => { const a = u * TAU, b = lo ? (v - 1) * 1.5708 : v * 1.5708, r = lo ? 1.415 : 1.44; M.pt(Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r + (lo ? 0.0 : 0), Math.cos(a) * Math.cos(b) * r, PLAIN, 3 + lo, [s, lo ? v : 1 - v], 1); }); M.smooth(k0, i0); }
      for (let q = 0; q < 5; q++) { const a = (q - 2) * 0.36, o = [Math.sin(a), 0, Math.cos(a)], p = e => [o[0] * (1.40 + e * 0.75) + Math.sin(a) * e * 0.2, 0.05 + 0.55 * e * e, o[2] * (1.40 + e * 0.75)]; tube(M, [p(0), p(0.5), p(1)], t => 0.085 * (1 - 0.75 * t), 5, { m: 5, k: () => [s], tip: 1 }); }
    }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, d = Math.min(a, TAU - a) / 0.36, h = Math.exp(-d * d), r = 4.42 + 0.30 * h; ball(M, [Math.sin(a) * r, 0.42 + 0.10 * Math.cos(a * 2) - 0.85 * h, Math.cos(a) * r], 0.46, 8, 6, { m: 6, k: () => [0] }); }
    { const k0 = M.m, i0 = M.i.length, c = [4.72, 5.6, 1.2], o = v3.norm([1, 0.18, 0.28]), a = v3.norm(v3.cross([0, 1, 0], o)), b = v3.cross(o, a); M.sheet(20, 3, (u, v, i, j) => { const t = (i % 20) / 20 * TAU, q = 0.42 + 0.70 * Math.pow(0.5 + 0.5 * Math.cos(t * 5), 1.3), r = [1, 0.92, 0.5, 0][j] * q * 1.25, h = [0.0, 0.16, 0.30, 0.42][j]; const x = -Math.sin(t) * r, y = Math.cos(t) * r; M.pt(c[0] + a[0] * x + b[0] * y + o[0] * h, c[1] + a[1] * x + b[1] * y + o[1] * h, c[2] + a[2] * x + b[2] * y + o[2] * h, PLAIN, 7, [0, j / 3], 1); }); M.smooth(k0, i0); }
    return M;
  }
  function jellyMesh() {   // a bell with a frilly rim, soft arms and long threads. k: how near the rim, how far down a thread, which thread
    const M = new Pile(); lathe(M, [[1.02, -0.10], [1.10, 0.02], [1.08, 0.24], [0.98, 0.52], [0.78, 0.80], [0.48, 1.00], [0.20, 1.08], [0, 1.10]], 24, { m: 0, k: v => [1 - v, 0, 0], bend: (a, r, y, j) => [r * (j < 2 ? 1 + 0.05 * Math.sin(a * 12) : 1), y - (j === 0 ? 0.06 * Math.sin(a * 12) : 0)] });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, o = [Math.sin(a), 0, Math.cos(a)]; ribbon(M, [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [o[0] * 0.22, 0.35 - 2.1 * t, o[2] * 0.22]), [o[2], 0, -o[0]], t => 0.24 * (1 - 0.7 * t) * (0.8 + 0.4 * Math.sin(t * 20)), { m: 1, k: t => [0.2, t, i / 5] }); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, o = [Math.sin(a), 0, Math.cos(a)]; ribbon(M, [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1].map(t => [o[0] * 0.98, -0.08 - 3.3 * t * (i % 2 ? 0.75 : 1), o[2] * 0.98]), [o[2], 0, -o[0]], t => 0.040 * (1 - 0.6 * t), { m: 2, k: t => [1, t, i / 12] }); } return M;
  }

  /* ================================================= the shaders ================================================= */
  const POINT = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aK;`;
  /* the water's colour and haze, worked out at the corners of a shape. (For what is near it is as good as dot by dot, and far cheaper) */
  const HAZE_VS = `vec4 seaHaze(vec3 rp) {
    float far = length(rp); vec3 d = rp / max(far, 0.001); float e = max(d.y, 0.0), s = max(dot(d, uSun), 0.0); vec3 c = mix(uHor, uZen, pow(smoothstep(0.0, 0.75, e), 0.62)) + uSunCol * (0.020 * pow(s, 6.0) + 0.055 * pow(s, 48.0)) * (0.35 + 0.65 * exp(-e * 3.0));
    return vec4(shafts(mix(c, uGnd, smoothstep(0.0, 0.72, -d.y)), d, far), min(1.0 - exp(-max(far - uAir.z, 0.0) * uAir.x), uAir.w)); }`;
  const LIGHT_VS = `vec3 plainLight(vec3 rp, vec3 n, float ao, float thin) {   // sun, water and the burning lamp, without shadows and without the moving net
    float dep = max(uDeepA.y - rp.y, 0.0); vec3 l = uSunCol * exp(-dep * vec3(0.046, 0.023, 0.018) - max(dep - 27.0, 0.0) * 0.070) * (thin > 0.5 ? 0.20 + 0.42 * abs(dot(n, uSun)) : 1.12 * max(dot(n, uSun), 0.0)) + mix(uGnd, mix(uHor, uZen, 0.55), smoothstep(0.0, 1.0, n.y * 0.5 + 0.5)) * (0.55 + 0.45 * ao) * ao * 1.45 * exp(clamp(rp.y * 0.042, -4.0, 0.35));
    if (uDeepB.w > 0.0) { vec3 d = vec3(uDeepB.x - rp.x, uDeepA.w - rp.y, uDeepB.y - rp.z); float q = length(d), g = uDeepB.w * (1.0 - smoothstep(uDeepB.z - 16.0, uDeepB.z, length(d.xz))); l += vec3(1.05, 1.22, 1.05) * (g * (0.16 + 1.20 * max(dot(n, d) / (q + 0.1), 0.0)) * (0.05 + 19.0 / (19.0 + 1.5 * q))); } return l; }
  vec3 film(vec3 c) { c *= uExpo; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }`;
  const REEF = plain => `${POINT} ${plain ? HAZE_VS + LIGHT_VS : HAZE_VS} layout(location=4) in vec4 aI; layout(location=5) in vec4 aJ; layout(location=6) in vec4 aA; layout(location=7) in vec4 aB;
  uniform vec4 uHow; uniform vec3 uYou; ${plain ? 'out vec3 vC;' : 'out vec4 vHz; out vec3 vRp, vN, vO, vA, vB; out vec4 vK;'}   // (uHow: how far it sways, how far away it is drawn, folds away in front of the camera, seen from both sides. uYou: your dragon, seen from the camera)
  void main() {
    vec3 b = aI.xyz - uCam; float far = length(b), low = smoothstep(27.0, 40.0, uDeepA.y - b.y), l = length(b.xz - uDeepB.xy), on = uDeepB.w * (1.0 - smoothstep(uDeepB.z - 9.0, uDeepB.z, l)), front = uDeepB.w * exp(-(l - uDeepB.z + 14.0) * (l - uDeepB.z + 14.0) * 0.012);   // (in the dark everything is closed and grey; it opens when the lamp's light comes by)
    float live = mix(1.0, on, low), s = aI.w * (1.0 - smoothstep(uHow.y * 0.80, uHow.y, far)) * mix(1.0, smoothstep(2.5, 8.0, far), uHow.z) * mix(0.72, 1.0, live) * (1.0 + 0.30 * front * low), c = cos(aJ.x), q = sin(aJ.x);
    vec3 p = aP, n = aN.xyz; if (aK.w > 0.5) { float a = -0.10 - 0.95 * smoothstep(17.0, 7.0, distance(b, uYou)) - 0.05 * sin(uTime * 0.8 + aI.x), e = cos(a), g = sin(a); p.z += 0.55; p = vec3(p.x, p.y * e - p.z * g, p.z * e + p.y * g); p.z -= 0.55; n = vec3(n.x, n.y * e - n.z * g, n.z * e + n.y * g); }   // (a clam opens)
    p *= vec3(s, s * aJ.y, s); vec3 u = vec3(aJ.z, sqrt(max(1.0 - dot(aJ.zw, aJ.zw), 0.0)), aJ.w), k = vec3(u.z, 0.0, -u.x); p = vec3(p.x * c + p.z * q, p.y, p.z * c - p.x * q); n = vec3(n.x * c + n.z * q, n.y, n.z * c - n.x * q);
    p += cross(k, p) + cross(k, cross(k, p)) / (1.0 + u.y); n += cross(k, n) + cross(k, cross(k, n)) / (1.0 + u.y);
    float w = aK.y * uHow.x; p.xz += w * (vec2(sin(uTime * 0.85 + aI.x * 0.31 + aI.z * 0.17 + p.y * 0.22), cos(uTime * 0.66 + aI.z * 0.27 + p.y * 0.18)) + vec2(0.45, 0.25)); vec3 y = b + p - uYou; float d = length(y); p.xz += y.xz / (d + 0.5) * min(aK.y * 3.6, 3.0) * exp(-d * d * 0.022);   // (it sways, and makes way for you)
    if (uHow.x > 2.5) { float e = dot(uYou.xz, uYou.xz), t = clamp(dot(b.xz, uYou.xz) / max(e, 1.0), 0.0, 1.0); e = smoothstep(1.0, 6.5, length(b.xz - uYou.xz * t)) * smoothstep(2.0, 9.0, length(b.xz)); p.xz = mix(aK.y * uHow.x * vec2(0.5), p.xz, 0.08 + 0.92 * e); }   // (kelp that stands between your eyes and your dragon folds its leaves in)\n    float grey = dot(aA.rgb * aA.rgb, vec3(0.3, 0.5, 0.2)); vec3 A = mix(mix(vec3(grey * 0.55), aA.rgb * aA.rgb, 0.35 + 0.65 * live), mix(vec3(grey), aB.rgb * aB.rgb, 0.35 + 0.65 * live), aK.x) * aC.rgb * aC.rgb, B = aB.rgb * aB.rgb; bool bulb = aC.w * 255.0 > 4.5 && aC.w * 255.0 < 5.5;
    float shine = aK.z * (bulb ? 0.42 + 0.9 * smoothstep(34.0, 9.0, distance(b, uYou)) + 0.7 * on * low : 0.95 * on * low + 1.2 * front * low);
    ${plain ? `if (aC.w * 255.0 > 5.5 && aC.w * 255.0 < 6.5) A *= 0.74; vec3 q3 = b + p; n = normalize(n + 0.00001); if (uHow.w > 0.5 && dot(n, q3) > 0.0) n = -n; vec4 hz = seaHaze(q3); float e3 = max(-dot(n, normalize(q3)), 0.0); vec3 c3 = bulb ? (0.10 + shine) * (B * mix(B * 0.4, vec3(1.0), e3 * e3) * (0.35 + 1.1 * e3) + vec3(0.80, 0.90, 0.85) * pow(e3, 5.0)) : A * (plainLight(q3, n, aN.w, uHow.w) + (shine * 1.1 + 0.22 * on * low)); vC = film(mix(c3, hz.rgb, hz.a)); gl_Position = uVP * vec4(q3, 1.0);` : `vRp = b + p; vN = n; vO = aP; vA = A; vB = B; vK = vec4(shine, aN.w, aC.w * 255.0, on * low); vHz = seaHaze(vRp); gl_Position = uVP * vec4(vRp, 1.0);`}
  }`;
  const REEF_FS = `${SPK.GLSL_NZ} uniform highp sampler2DArray uA, uN; in vec3 vRp, vN, vO, vA, vB; in vec4 vK, vHz; out vec4 outColor;
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(-vRp), alb = vA, glow = vec3(0.0); float ao = vK.y, m = vK.z, rough = 0.62, f0 = 0.05, thin = 0.0;
    if (m < 0.5) { float q = nzV(vec2(vO.x * 7.0 + vO.y * 5.0, vO.z * 7.0 - vO.y * 3.0)); alb *= 0.72 + 0.56 * q; }
    else if (m < 1.5) { float q = nzV(vO.xz * 2.6 + vO.y * vec2(1.7, -1.1)), a = abs(fract(q * 4.5) * 2.0 - 1.0), g = smoothstep(0.10, 0.62, a); alb = mix(alb * 0.30, mix(alb, vB, 0.55 * g), g); ao *= 0.55 + 0.45 * g; }
    else if (m < 2.5) { vec3 w = vRp + uCam, an = abs(n); bool top = an.y > 0.66, sx = an.x > an.z; vec3 k = vec3((top ? w.xz : sx ? w.zy : w.xy) / 6.5, 2.0), r = texture(uA, k).rgb, g = texture(uN, k).xyz; g.xy = g.xy * 2.0 - 1.0; float e = nzF(w.xz * 0.16 + w.y * 0.11), h = nzV(w.xz * 0.8 + w.y * 0.6); alb = r * r * 1.3 * mix(vec3(1.0), mix(vec3(2.3, 1.15, 1.8), vec3(1.1, 1.8, 1.25), smoothstep(0.42, 0.60, e)) * (0.7 + 0.7 * h), 0.75) * (0.7 + 0.6 * vA / (dot(vA, vec3(0.34)) + 0.02)); n = normalize(n + (top ? vec3(g.x, 0.0, g.y) : sx ? vec3(0.0, g.y, g.x) : vec3(g.x, g.y, 0.0))); ao *= g.z; rough = 0.85; f0 = 0.03; }
    else if (m < 3.5) { thin = 0.46; alb *= (0.55 + 0.66 * nzV(vO.xy * vec2(6.0, 60.0) + vO.z * 5.0)) * (0.62 + 0.38 * smoothstep(0.15, 0.95, vO.y)); rough = 0.45; }
    else if (m < 4.5) { float q = nzV(vec2(atan(vO.x, vO.z + 0.00001) * 5.0, vO.y * 7.0)); alb *= 0.55 + 0.75 * q; }
    else if (m < 5.5) { float e = max(dot(n, v), 0.0); glow = vK.x * (vB * mix(vB * 0.4, vec3(1.0), e * e) * (0.35 + 1.1 * e) + vec3(0.80, 0.90, 0.85) * pow(e, 5.0)); alb = vB * 0.3; rough = 0.25; }
    else if (m < 6.5) { thin = 0.30; alb *= (0.60 + 0.36 * nzV(vO.xz * 6.0 + vO.y * 4.0)) * (0.80 + 0.20 * abs(dot(n, v))); }
    else { float r = length(vO.xz), g = 0.5 + 0.5 * sin(r * 12.0 + 6.0 * nzV(vO.xz * 1.3)); alb *= (0.50 + 0.62 * g) * (0.52 + 0.90 * nzV(vO.xz * 8.0)) * (0.62 + 0.38 * smoothstep(0.2, 1.7, r)); ao *= 0.8 + 0.2 * g; }
    if (m < 4.5 || m > 5.5) glow = alb * (vK.x * 1.1 + 0.22 * vK.w);
    vec3 c = lit(alb, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)); if (thin > 0.0) c += alb * uSunCol * exp(-max(uDeepA.y - vRp.y, 0.0) * vec3(0.052, 0.027, 0.021)) * (thin * ao * (0.24 + 1.2 * pow(max(dot(-v, uSun), 0.0), 3.0)) * step(0.0, uDeepA.y - vRp.y));   // (light that shines through thin leaves)
    outColor = vec4(finish(mix(ring(c + glow, vRp), vHz.rgb, vHz.a)), 1.0);
  }`, PLAIN_FS = `in vec3 vC; out vec4 outColor; void main() { outColor = vec4(vC, 1.0); }`, DEPTH_FS = `out vec4 outColor; void main() { outColor = vec4(1.0); }`;

  /* fish. A school swims round a loop, every fish a little later than the one before it; so it bends round corners like a river. Whoever comes near (uYou, uTwo) is given room */
  const FISH_VS = `${POINT} layout(location=4) in vec4 aS; uniform vec4 uS0, uS1, uS2; uniform vec3 uYou, uTwo; out vec3 vRp, vN, vO; out float vL;   // (uS0: middle of the loop, seen from the camera; which way round. uS1: how wide it is, how long the school. uS2: how thick, size of a fish, where it is now)
  vec3 way(float a) { return uS0.xyz + vec3(uS1.x * cos(a) + uS1.x * 0.16 * cos(a * 2.0 + 1.0), uS1.y * sin(a * 2.0 + 0.7), uS1.z * sin(a) + uS1.z * 0.13 * sin(a * 3.0)); }
  void room(inout vec3 p, inout vec3 f, inout float hurry, vec3 who) { vec3 d = p - who; d.y *= 1.25; float q = length(d), e = 1.0 - smoothstep(1.0, 12.5, q); e *= e; vec3 o = d / max(q, 0.3); p += o * e * 10.5; f = f + o * e * 1.6; hurry += e; }
  void main() {
    float a = uS2.w - aS.x * uS1.w * uS0.w, g = aS.y * 6.2832 + uTime * (0.15 + 0.22 * aS.w), r = sqrt(aS.z) * (0.35 + 0.65 * sin(3.1416 * clamp(aS.x * 0.94 + 0.05, 0.0, 1.0))), hurry = 0.0; vec3 c = way(a), f = normalize(way(a + 0.03 * uS0.w) - c), l = normalize(vec3(f.z, 0.0, -f.x) + 0.0001), u = cross(f, l);
    vec3 p = c + (l * cos(g) * uS2.x + u * sin(g) * uS2.y) * r + 0.35 * vec3(sin(uTime * 1.3 + aS.w * 40.0), cos(uTime * 1.1 + aS.y * 50.0), sin(uTime * 0.9 + aS.z * 60.0)); room(p, f, hurry, uYou); room(p, f, hurry, uTwo); { float l = dot(uYou, uYou); vec3 y = p - uYou * (l < 2500.0 ? clamp(dot(p, uYou) / max(l, 0.1), 0.0, 1.0) : 0.0); float q = length(y), e = 1.0 - smoothstep(1.0, 9.0, q); p += y / max(q, 0.3) * e * e * 8.0; }   // (nobody swims into your eye, and between your eyes and your dragon the school opens like a curtain)
   
    f = normalize(f + 0.12 * vec3(sin(uTime * 0.9 + aS.y * 30.0), 0.7 * sin(uTime * 0.8 + aS.w * 20.0), 0.0)); l = normalize(vec3(f.z, 0.0, -f.x) + 0.0001); u = cross(f, l); float s = uS2.z * (0.70 + 0.6 * aS.w); vec3 m = aP; m.x += sin(m.z * 3.6 + uTime * (9.0 + 4.0 * aS.w) + hurry * 14.0 * sin(uTime * 3.0) + aS.x * 60.0) * (0.60 - m.z) * (0.10 + 0.05 * hurry);
    p += (l * m.x + u * m.y + f * m.z) * s; vRp = p; vN = l * aN.x + u * aN.y + f * aN.z; vO = vec3(aP.yz, aS.w); vL = aK.x; gl_Position = uVP * vec4(p, 1.0);
  }`;
  const FISH_FS = `in vec3 vRp, vN, vO; in float vL; out vec4 outColor; uniform vec3 uFa, uFb, uFc; uniform vec4 uFs;   // (colours: back, belly, stripe. uFs: kind of stripe, how silvery, how much it glows in the dark)
  void main() {
    vec3 n = normalize(vN), v = normalize(-vRp), a = mix(uFb, uFa, smoothstep(-0.04, 0.07, vO.x)); float s = uFs.x < 0.5 ? smoothstep(0.035, 0.015, abs(vO.x - 0.02)) : uFs.x < 1.5 ? smoothstep(0.35, 0.65, abs(fract(vO.y * 2.6 + 0.3) * 2.0 - 1.0)) : uFs.x < 2.5 ? smoothstep(-0.10, -0.24, vO.y) : 0.0; a = mix(a, uFc, s); a = mix(a, uFa * 0.9 + uFb * 0.25, vL * 0.8);
    vec2 e = vec2(vO.x - 0.035, vO.y - 0.36); float q = dot(e, e) + step(0.5, vL); vec3 c = lit(a, n, v, vRp, mix(0.6, 0.22, uFs.y), mix(0.04, 0.40, uFs.y), 1.0, 1.0); c += a * uHor * 0.9 * uFs.y + (uFc * s * 1.6 + a * 0.10) * uFs.z; if (q < 0.0020) c = vec3(0.004); else if (q < 0.0048) c = vec3(0.7) * (uHor + 0.05); outColor = vec4(finish(air(c, vRp)), 1.0);
  }`;

  /* turtle, rays and whales. uAt: where, seen from the camera; uBm: their left, up and forwards; uBk: which one, where it is in its beat, how hard it beats */
  const BEAST_VS = `${POINT} uniform vec3 uAt; uniform mat3 uBm; uniform vec4 uBk; out vec3 vRp, vN, vO, vA; out vec2 vM;
  void main() {
    vec3 p = aP, n = aN.xyz; float t = uBk.y, h = uBk.z;
    if (uBk.x < 0.5) { if (aK.x > 0.0) { float s = aK.z > 0.5 ? 1.0 : -1.0, f = aK.y, a = (f > 0.5 ? (0.75 * sin(t) + 0.10) * h : 0.35 * sin(t + 2.0) * h) * (0.35 + 0.65 * aK.x), x = abs(p.x) - 0.5, c = cos(a), q = sin(a); p.y += x * q; p.x = s * (0.5 + x * c); p.z += f * x * 0.30 * cos(t) * h; n = vec3(n.x * c - s * n.y * q, n.y * c + s * n.x * q, n.z); } p.y += 0.04 * sin(t + 1.2) * h; }
    else if (uBk.x < 1.5) { float u = aK.x, a = 0.60 * h * sin(t - u * 1.9); p.y += a * pow(u, 1.55) * 1.35; p.x *= 1.0 - 0.10 * u * abs(a); n.x -= sign(p.x) * a * 1.1 * u * n.y; p.xy += aK.y * aK.y * vec2(0.22 * sin(t * 0.6 - aK.y * 3.0), 0.10 * sin(t * 0.8 - aK.y * 2.0)); }
    else { float w = clamp(0.42 - p.z, 0.0, 1.0); float a = 0.115 * h * w * w; p.y += a * sin(t + p.z * 5.0); n.z -= a * 5.0 * cos(t + p.z * 5.0) * n.y; float f = aK.x; if (f > 0.0) { p.y += f * f * 0.055 * sin(t * 0.5 + 1.0); p.z += f * f * 0.03 * sin(t * 0.5); } }
    vRp = uAt + uBm * p; vN = uBm * n; vO = aP; vA = aC.rgb * aC.rgb; vM = vec2(aC.w * 255.0, aN.w); gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const BEAST_FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO, vA; in vec2 vM; out vec4 outColor; uniform vec4 uBk;
  float hexes(vec2 p, out float id) { const vec2 r = vec2(1.0, 1.732); vec2 a = mod(p, r) - r * 0.5, b = mod(p - r * 0.5, r) - r * 0.5, g = dot(a, a) < dot(b, b) ? a : b; id = hash21(floor((p - g) * 3.0 + 0.5)); g = abs(g); return 0.5 - max(dot(g, normalize(r)), g.x); }
  void main() {
    vec3 n = normalize(vN), v = normalize(-vRp), a = vA; float m = vM.x, rough = 0.5, f0 = 0.05, ao = vM.y; vec3 glow = vec3(0.0);
    if (m < 0.5) { if (vO.y > 0.06) { float id, e = hexes(vec2(vO.x * 1.75, vO.z * 1.55 + 0.35), id), k = smoothstep(0.015, 0.06, e); float ray = nzV(vO.xz * vec2(9.0, 5.0)); a = mix(vec3(0.62, 0.42, 0.14), mix(vec3(0.17, 0.085, 0.025), vec3(0.44, 0.24, 0.06), id * 0.6 + ray * 0.5), k); rough = 0.28; ao *= 0.7 + 0.3 * k; } }
    else if (m < 1.5) { float q = nzV(vO.xz * 9.0 + vO.y * 5.0), e = abs(fract(q * 3.0) * 2.0 - 1.0); a = mix(a * 0.8, vec3(0.62, 0.56, 0.26), smoothstep(0.72, 0.95, e) * 0.75); }
    else if (m < 2.5) { a *= 0.8 + 0.4 * nzF(vO.xz * 3.0); if (vO.y > 0.0 && a.g < 0.3) { vec2 q = vec2((abs(vO.x) - 0.42) * 2.4, (vO.z - 0.20 + 0.42 * abs(vO.x)) * 5.0); a = mix(a, vec3(0.62, 0.68, 0.72), smoothstep(1.15, 0.65, length(q) + 0.5 * nzV(vO.xz * 9.0))); } if (vO.y < 0.0 && a.g > 0.3) { float g = smoothstep(0.012, 0.004, abs(fract(vO.z * 9.0) - 0.5) * 0.11) * step(abs(abs(vO.x) - 0.17), 0.075) * step(abs(vO.z - 0.27), 0.22); a = mix(a, vec3(0.05), g * 0.8 * step(n.y, 0.2)); } rough = 0.42; }
    else if (m < 3.5) { float w = smoothstep(0.35, 0.55, a.g), r = abs(fract(atan(vO.x, 0.00001 - vO.y) * 9.0) * 2.0 - 1.0), th = smoothstep(-0.02, 0.10, vO.z) * w * step(abs(vO.x), 0.13); a = mix(a * (0.75 + 0.5 * nzF(vO.zx * 8.0 + vO.y * 6.0)), a * (0.45 + 0.55 * smoothstep(0.10, 0.45, r)), th); float s = nzV(vO.zx * 38.0 + vO.y * 30.0); a = mix(a, vec3(0.60, 0.66, 0.70), smoothstep(0.80, 0.90, s) * 0.55 * (1.0 - w)); a *= mix(0.32, 0.86, w); rough = 0.36; f0 = 0.06; float e = 1.0 - max(dot(n, v), 0.0); glow = a * uHor * 0.20 + uZen * (e * e * e * 0.55 * smoothstep(-0.25, 0.75, n.y)); }
    else { rough = 0.06; f0 = 0.10; vec3 h = normalize(v + vec3(0.25, 0.8, 0.1)); glow = vec3(0.9) * smoothstep(0.955, 0.985, dot(n, h)) * (uZen + 0.06); }
    vec3 c = lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)); outColor = vec4(finish(air(c + glow, vRp)), 1.0);
  }`;

  /* Madame Blub. Her arms are worked out joint by joint in script (uJ: a small picture, one row for each arm: place of the joint and how thick it is there) */
  const OCTO_VS = `${POINT} uniform highp sampler2D uJ; uniform vec3 uAt; uniform mat3 uBm; uniform vec4 uMood, uLid; out vec3 vRp, vN, vO; out vec4 vM; out vec3 vE;   // (uMood: laughing, asleep, breath, how far her head hangs over. uLid: upper lids, lower lids, sway, sway)
  vec3 J(int i, int a) { return texelFetch(uJ, ivec2(clamp(i, 0, ${JOINTS - 1}), a), 0).xyz; }
  vec3 soft(vec3 p) { float h = max(p.y - 2.4, 0.0), k = smoothstep(2.0, 6.5, p.y); p.xz *= 1.0 + (0.045 * uMood.z + 0.05 * uMood.x * sin(uTime * 13.0 + p.y * 1.2)) * k; p.y += 0.10 * uMood.x * h * sin(uTime * 13.0); p.z -= 0.040 * h * h * (0.6 + 0.8 * uMood.w); p.x += 0.034 * h * h * uMood.w; p.xz += h * h * 0.010 * uLid.zw; return p; }
  void main() {
    float m = aC.w * 255.0, side = aK.x > 0.5 ? 1.0 : -1.0; vec3 p = aP, n = aN.xyz; vO = aP; vE = vec3(0.0); vM = vec4(m, aN.w, aK.y, side);
    if (m > 0.5 && m < 1.5) {
      int j = int(aP.y + 0.5), a = int(aP.z + 0.5); vec4 q = texelFetch(uJ, ivec2(j, a), 0); vec3 t = normalize(J(j + 1, a) - J(j - 1, a) + vec3(0.0, 0.0001, 0.0)); float z = (aP.z + 0.5) * ${(TAU / ARMS).toFixed(6)}; vec3 e = uBm * vec3(cos(z), 0.0, -sin(z)); vec3 s = normalize(e - t * dot(e, t) + 0.0001), o = cross(t, s), d = o * cos(aP.x) - s * sin(aP.x);
      vRp = uAt + q.xyz + d * q.w; vN = d; vO = vec3(aP.x, aP.y, q.w); gl_Position = uVP * vec4(vRp, 1.0); return;
    }
    if (m > 1.5 && m < 5.5) {
      vec3 g = normalize(vec3(side * 0.50, 0.10, 0.86)), h = normalize(vec3(g.z, 0.0, -g.x)), w = cross(g, h), c = vec3(side * 2.10, 3.30, 3.22); vE = g;
      if (m > 2.5) { float a = m > 3.5 && m < 4.5 ? uLid.y : uLid.x, k = cos(a), q = sin(a); p = vec3(p.x, p.y * k - p.z * q, p.z * k + p.y * q); n = vec3(n.x, n.y * k - n.z * q, n.z * k + n.y * q); }
      vO = p; p = c + h * p.x + w * p.y + g * p.z; n = h * n.x + w * n.y + g * n.z;
    }
    p = soft(p); vRp = uAt + uBm * p; vN = uBm * n; gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const OCTO_FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO, vE; in vec4 vM; out vec4 outColor; uniform vec4 uMood; uniform vec3 uGaze;   // (uGaze: where she looks, in the eye's own directions)
  vec3 hue(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
  void main() {
    vec3 n = normalize(vN), v = normalize(-vRp), a, glow = vec3(0.0); float m = vM.x, ao = vM.y, rough = 0.34, f0 = 0.06, L = uMood.x;
    if (m < 1.5 || (m > 2.5 && m < 4.5)) {
      float arm = m > 0.5 && m < 1.5 ? 1.0 : 0.0, up = arm > 0.5 ? vO.y * 0.64 : m > 2.5 ? -vO.y - 3.3 : -vO.y; vec2 q = arm > 0.5 ? vec2(vO.x * vO.z, vO.y * 0.68) : m < 0.5 ? vec2(atan(vO.x, vO.z + 0.00001) * 4.0, vO.y) : vO.xy * 1.2; float s1 = nzV(q * 1.15 + 3.0), s2 = nzF(q * 0.42 + 7.0);
      float hi = arm > 0.5 ? smoothstep(1.0, 25.0, vO.y) : smoothstep(1.5, 9.5, vO.y); vec3 base = mix(mix(vec3(1.0, 0.15, 0.10), vec3(0.86, 0.08, 0.32), smoothstep(0.0, 0.5, hi)), vec3(0.36, 0.08, 0.60), smoothstep(0.45, 1.0, hi)); if (m > 2.5) base = vec3(0.44, 0.10, 0.52); base *= 0.72 + 0.6 * s2;
      vec2 cq = q * 0.95 + 0.6 * (s1 - 0.5), ci = floor(cq), cf = fract(cq) - 0.5; float ch0 = hash21(ci + 3.0), ch1 = hash21(ci.yx + 11.0), spot = smoothstep(0.02, -0.05, length(cf - (vec2(ch0, ch1) - 0.5) * 0.45) - 0.09 - 0.17 * ch0 * ch1) * step(m, 2.5); base = mix(base, vec3(1.0, 0.62, 0.36), spot * 0.80);
      vec3 wild = hue(up * 0.085 + s2 * 0.35 - uTime * 0.85); wild = wild * wild * 1.1; a = mix(base, wild, L * smoothstep(0.18, 0.55, 0.5 + 0.5 * sin(up * 0.9 - uTime * 7.0) + L * 0.5)); glow = a * (0.085 + 0.36 * L) + vec3(1.0, 0.50, 0.28) * spot * 0.10 * (1.0 + 0.7 * uMood.z);
      if (arm > 0.5) {   // under each arm two rows of suckers
        float x = 3.14159 - abs(vO.x), un = smoothstep(1.55, 1.15, x); a = mix(a, vec3(0.95, 0.66, 0.60), un * 0.80 * (1.0 - 0.5 * L)); float y = vO.y * 1.15, r = length(vec2((x - 0.48) * 1.9, (fract(y + step(0.0, vO.x) * 0.5) - 0.5) * 1.25)); float sk = smoothstep(0.50, 0.44, r) * un; a = mix(a, mix(vec3(0.35, 0.05, 0.12), vec3(1.0, 0.80, 0.72), smoothstep(0.17, 0.27, r)), sk); ao *= mix(1.0, 0.6 + 0.4 * smoothstep(0.10, 0.30, r), sk);
      } else if (m < 0.5) {   // a small mouth, rosy cheeks
        float g = atan(vO.x, vO.z + 0.00001), x = g * 3.9, w = 1.0 + 0.55 * L, u = x / w, y = vO.y - 1.42, h = L * 1.05 * max(1.0 - u * u, 0.0), c = -0.20 + (0.24 + 0.20 * L) * u * u, k = abs(y - c + h * 0.5) - h * 0.5; float in_ = smoothstep(0.075, 0.035, k) * step(abs(u), 1.0); vec3 tongue = mix(vec3(0.10, 0.008, 0.025), vec3(0.85, 0.20, 0.24), smoothstep(-0.10, -0.30, y - c + h * 0.45) * step(0.2, h)); a = mix(a, tongue, in_); glow = glow * (1.0 - in_) + tongue * (in_ * 0.30 * L);
        vec2 ch = vec2((abs(g) - 0.98) * 3.7, vO.y - 1.75); a = mix(a, vec3(1.0, 0.22, 0.28), 0.65 * exp(-dot(ch, ch) * 1.6)); ao *= 0.6 + 0.4 * smoothstep(-1.3, 0.2, vO.y);
      } else { a *= 0.92 - 0.34 * L; glow *= 1.0 - 0.4 * L; if (m < 3.5) a = mix(a, vec3(0.30, 0.10, 0.62), 0.55 * smoothstep(1.1, 0.1, abs(vO.y)) * (1.0 - L)); float e = smoothstep(0.915, 0.945, vM.z); a = mix(a, vec3(0.035, 0.008, 0.035), e); glow *= 1.0 - e; }   // (each lid has a dark rim: when she laughs the two meet in a high round line)
    } else if (m < 2.5) {   // her eye: gold, with a broad black slit, and a spark in it
      vec3 d = normalize(vO), g = normalize(uGaze + vec3(-0.40 * vM.w, 0.0, 0.0)), rx = normalize(vec3(g.z, 0.0, -g.x)), ry = cross(g, rx); vec2 e = vec2(dot(d, rx), dot(d, ry)); float r = length(e), fr = step(0.0, dot(d, g)); a = vec3(0.92, 0.90, 0.84); float ir = smoothstep(0.64, 0.60, r) * fr; vec3 ic = mix(vec3(0.98, 0.62, 0.05), vec3(0.62, 0.16, 0.02), smoothstep(0.24, 0.62, r)) * (0.8 + 0.4 * nzV(vec2(atan(e.y, e.x + 0.00001) * 5.0, 2.0))); a = mix(a, ic, ir); a = mix(a, vec3(0.02, 0.01, 0.01), smoothstep(0.045, 0.0, abs(r - 0.62)) * fr);
      vec2 b = abs(e) - vec2(0.27 + 0.06 * L, 0.05 + 0.06 * (1.0 - uMood.y) + 0.05 * L); float pu = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0); a = mix(a, vec3(0.003), smoothstep(0.105, 0.075, pu) * fr); glow = a * 0.10; vec3 hl = normalize(vec3(-0.28, 0.46, 0.84)); glow += vec3(1.0) * (smoothstep(0.972, 0.982, dot(d, hl)) + 0.5 * smoothstep(0.990, 0.995, dot(d, normalize(vec3(0.24, -0.18, 0.95))))) * (0.18 + uHor.g * 1.5); rough = 0.05; f0 = 0.05;
    } else if (m < 5.5) { a = vec3(0.010, 0.006, 0.012); rough = 0.4; }
    else if (m < 6.5) { float fr = 1.0 - max(dot(n, v), 0.0); a = mix(vec3(0.86, 0.84, 0.80), hue(fr * 0.9 + 0.1) * 0.9, 0.35 * fr); glow = a * 0.10; rough = 0.12; f0 = 0.09; }
    else { a = mix(vec3(1.0, 0.42, 0.05), vec3(1.0, 0.80, 0.30), vM.z); glow = a * 0.10; rough = 0.6; }
    vec3 c = lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)); float fr = 1.0 - max(dot(n, v), 0.0); if (m < 1.5) c += a * (uHor * 0.9 + 0.012) * fr * fr;   // (soft skin: its edge shines a little)
    outColor = vec4(finish(air(c + glow, vRp)), 1.0);
  }`;

  /* a glow-jelly. uJm: how awake, how bright, where it is in its beat, how big. It shows you its face */
  const JELLY_VS = `${POINT} uniform vec3 uAt; uniform mat3 uBm; uniform vec4 uJm; out vec3 vRp, vN, vO; out vec4 vK;
  void main() {
    vec3 p = aP; float m = aC.w * 255.0, w = 0.5 + 0.5 * sin(uJm.z), sq = mix(0.10, 0.34, uJm.x) * w; float r = 1.0 - sq * aK.x * 0.62; p.xz *= r; p.y = p.y * (1.0 + sq * 0.35) + 0.10 * sin(uJm.z + 0.8) * uJm.x;
    if (m > 0.5) { float t = aK.y, z = aK.z * 6.2832; vec2 o = vec2(sin(uTime * 1.3 - t * 4.5 + z), cos(uTime * 1.1 - t * 4.0 + z * 1.7)); p.xz = aP.xz * r * (1.0 - 0.25 * t) + o * t * (m > 1.5 ? 0.34 : 0.22) * (0.4 + 0.6 * uJm.x); p.y = mix(aP.y * 0.32, aP.y, 0.25 + 0.75 * uJm.x) - 0.12 * w * t; p.xz += normalize(aP.xz + 0.0001) * t * (1.0 - uJm.x) * 0.9; }   // (asleep it lies down with its threads round it)
    vRp = uAt + uBm * (p * uJm.w); vN = uBm * aN.xyz; vO = aP; vK = vec4(aK.xyz, m); gl_Position = uVP * vec4(vRp, 1.0);
  }`;
  const JELLY_FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO; in vec4 vK; out vec4 outColor; uniform vec4 uJm; uniform vec3 uJc;
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(-vRp); float fr = 1.0 - max(dot(n, v), 0.0), g = uJm.y, a = 0.0, far = length(vRp); vec3 c;
    if (vK.w < 0.5) { float an = atan(vO.x, vO.z + 0.00001), rib = smoothstep(0.75, 1.0, cos(an * 12.0)) * smoothstep(0.02, 0.35, 1.0 - vO.y * 0.6), core = smoothstep(0.95, 0.0, length(vec3(vO.x, vO.y - 0.35, vO.z)) - 0.15); c = uJc * uJc * (0.07 + 0.62 * fr * fr + 0.26 * rib + 0.26 * vK.x * vK.x) * g + mix(uJc, vec3(1.0), 0.35) * (0.45 * fr * fr * fr + 0.30 * smoothstep(0.86, 0.98, dot(n, normalize(v + vec3(-0.2, 0.9, 0.1))))) * (0.35 + 0.65 * g); a = 0.22 + 0.45 * fr; 
      if (gl_FrontFacing) { vec2 e = vec2((abs(an) - 0.40) * 0.95, vO.y - 0.43); float open = smoothstep(0.35, 0.65, uJm.x) * step(0.06, fract(uTime * 0.21 + uJc.r) ), ey = mix(smoothstep(0.035, 0.015, abs(length(e + vec2(0.0, -0.05)) - 0.125)) * step(e.y, 0.03), smoothstep(0.128, 0.105, length(e * vec2(1.0, 0.78))), open), mo = smoothstep(0.030, 0.012, abs(length(vec2(an * 0.95, vO.y - 0.36)) - 0.10)) * step(vO.y, 0.335) * step(abs(an), 1.0); float ink = clamp(ey + mo, 0.0, 1.0) * step(abs(an), 1.2); c = mix(c, vec3(0.004, 0.004, 0.012), ink * 0.95); a = max(a, ink * 0.95); float sp = smoothstep(0.052, 0.034, length(e - vec2(-0.035, 0.05))) * open; c += vec3(0.9) * sp * (0.25 + g); } }
    else { float t = vK.y; c = uJc * (vK.w > 1.5 ? 0.6 : 0.36) * (1.0 - 0.75 * t) * g * (0.65 + 0.6 * smoothstep(0.7, 1.0, sin(t * 26.0 - uTime * 4.0))); a = 0.30 * (1.0 - t); }
    float f = exp(-max(far - uAir.z, 0.0) * uAir.x); f *= smoothstep(3.0, 10.0, far); c = finish(c * 0.9) * f; outColor = vec4(c, a * f * 0.8);
  }`;

  /* small see-through things that face you. aP: place and size; aL: look, how much it covers, chance number, drawn out; aT: colour. Looks: 0 bubble, 1 glowing speck, 2 ice crystal, 3 soft light, 4 foam, 5 ring of light, 6 a shaft of sunlight (as long as `drawn out` says, along the way the light falls) */
  const DOT_VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aT; layout(location=3) in vec4 aL; uniform vec3 uRt, uUp; out vec2 vQ; out vec4 vT; out vec3 vL;
  void main() { vec3 c = aP.xyz - uCam; vQ = aQ; if (aL.x > 5.5) { vec3 ax = vec3(0.330, 0.928, 0.176), o = c - ax * dot(c, ax); float l = length(o); vT = vec4(aT.rgb, aL.y * smoothstep(3.0, 14.0, l) * exp(-max(l - uAir.z, 0.0) * uAir.x)); vL = vec3(aL.x, aL.z, l); gl_Position = uVP * vec4(c + cross(ax, o / max(l, 0.01)) * (aQ.x * aP.w) + ax * (aQ.y * aP.w * aL.w), 1.0); return; }
    float d = length(c), s = max(aP.w, d * 0.0010), f = exp(-max(d - uAir.z, 0.0) * uAir.x); vQ = aQ; vec2 w = aQ * vec2(1.0, aL.w); if (aL.x > 1.5 && aL.x < 2.5) { float a = aL.z * 6.0 + uTime * 0.6, k = cos(a), q = sin(a); w = vec2(w.x * k - w.y * q, w.x * q + w.y * k); } vT = vec4(aT.rgb, aL.y * f * smoothstep(0.6, 2.2, d)); vL = vec3(aL.x, aL.z, d); gl_Position = uVP * vec4(c + (uRt * w.x + uUp * w.y) * s, 1.0); }`;
  const DOT_FS = `in vec2 vQ; in vec4 vT; in vec3 vL; out vec4 outColor;
  void main() {
    float r2 = dot(vQ, vQ), k = vL.x; if (k > 5.5) { float w = 1.0 - vQ.x * vQ.x, e = 0.80 + 0.20 * sin(vQ.x * 7.0 + vL.y * 40.0 + uTime * 0.5); outColor = vec4(vT.rgb * (w * w * e * smoothstep(-1.0, 0.7, vQ.y) * smoothstep(1.0, 0.92, vQ.y) * vT.a), 0.0); return; } if (r2 >= 1.0) { outColor = vec4(0.0); return; } float r = sqrt(r2), a, b = 1.0 - r2; vec3 c;
    if (k < 0.5) { float rim = smoothstep(0.40, 0.93, r) * smoothstep(1.0, 0.92, r), h = smoothstep(0.30, 0.12, length((vQ - vec2(-0.34, 0.42)) * vec2(1.0, 1.35))), h2 = smoothstep(0.20, 0.08, length(vQ - vec2(0.40, -0.42))); a = 0.07 + 0.55 * rim * (0.65 + 0.35 * vQ.y) + 0.95 * h + 0.35 * h2; c = mix(vT.rgb, vec3(1.0), clamp(h + 0.6 * h2 + 0.25 * rim, 0.0, 1.0)) * a; a *= 0.75; }
    else if (k < 1.5) { a = b * b; c = mix(vT.rgb, vec3(1.0), 0.5 * a * a) * a; a = 0.0; }
    else if (k < 2.5) { vec2 q = abs(vQ); float s = max(smoothstep(0.10, 0.03, min(q.x, q.y)), smoothstep(0.12, 0.04, abs(q.x - q.y))) * smoothstep(1.0, 0.55, r); a = s * 0.9 + 0.25 * b * b; c = mix(vT.rgb, vec3(1.0), 0.65) * a; a *= 0.6; }
    else if (k < 3.5) { a = b * b * b; c = vT.rgb * a; a = 0.0; }
    else if (k < 4.5) { a = b * b * 0.85; c = vT.rgb * a; }
    else { a = smoothstep(0.62, 0.90, r) * smoothstep(1.0, 0.92, r); c = vT.rgb * a; a = 0.0; }
    outColor = vec4(c, a) * vT.a;
  }`;

  /* the surface seen from below: a bright round window straight above, through which you see the sky; round it the sea is a silver mirror */
  const TOP_VS = `layout(location=0) in vec2 aP; out vec3 vRp; void main() { vRp = vec3(aP.x, uDeepA.y, aP.y); gl_Position = uVP * vec4(vRp, 1.0); }`;
  const TOP_FS = `${SPK.GLSL_NZ} in vec3 vRp; out vec4 outColor; uniform highp sampler2DArray uN; uniform vec3 uSh, uSz, uSn, uSc;   // (the sky above: level, overhead; where the sun is, and its colour)
  void main() {
    float far = length(vRp); vec3 d = vRp / far; vec2 p = vRp.xz + uCam.xz; float calm = 1.0 / (1.0 + far * 0.014); float f = min(1.0 - exp(-max(far - uAir.z, 0.0) * uAir.x), 1.0); vec3 hz = shafts(waterCol(d), d, far); if (f > 0.985) { outColor = vec4(finish(hz), 1.0); return; }
    vec2 g = ((texture(uN, vec3(p / 7.5 + uTime * vec2(0.034, 0.020), 5.0)).xy - 0.5) * 0.55 + (texture(uN, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 18.0 - uTime * vec2(0.017, 0.024), 5.0)).xy - 0.5) * 0.85) * calm + (texture(uN, vec3(p / 60.0 + uTime * vec2(0.006, -0.007), 5.0)).xy - 0.5) * (0.30 + 0.60 * calm);
    vec3 n = normalize(vec3(g.x * 0.62, 1.0, g.y * 0.62)); float c = max(dot(d, n), 0.0), k = 1.0 - 1.33 * (1.0 - c * c);   // (the window is a little wider than in nature, so that one sees it without looking straight up)
    vec3 r = reflect(d, n); float net = texture(uDeepN, p * 0.055 + g * 0.35 + uTime * 0.01).r; vec3 col = mix(waterCol(vec3(r.x, -abs(r.y) - 0.10, r.z)), uZen, 0.30) * (0.72 + 2.6 * net * net + 0.8 * net); float edge = smoothstep(-0.10, 0.0, k) * smoothstep(0.14, 0.0, k);
    if (k > 0.0) { vec3 t = 1.1533 * d + (sqrt(k) - 1.1533 * c) * n; t.y = max(t.y, 0.0); float s = max(dot(normalize(t), uSn), 0.0), cl = nzF(t.xz / (t.y + 0.22) * 0.9 + uTime * 0.004); vec3 sky = mix(uSh, uSz, sqrt(t.y)) * 1.15; sky = mix(sky, vec3(dot(uSh, vec3(0.45))) + uSc * 0.13, smoothstep(0.52, 0.80, cl) * 0.8); sky += uSc * (0.16 * pow(s, 14.0) + 1.3 * pow(s, 160.0) + 14.0 * smoothstep(0.9965, 0.9985, s)); col = mix(col, sky, smoothstep(0.0, 0.16, k)); }
    col += (uZen + uSc * 0.05) * edge * 0.9; outColor = vec4(finish(mix(col, hz, f)), 1.0);
  }`;
  /* the water far away, where nothing else is */
  const FAR_VS = `out vec2 vN; void main() { int k = int(gl_VertexID); vec2 p = vec2(k == 1 ? 3.0 : -1.0, k == 2 ? 3.0 : -1.0); vN = p; gl_Position = vec4(p, 1.0, 1.0); }`;
  const FAR_FS = `uniform mat4 uInv; in vec2 vN; out vec4 outColor; void main() { vec4 q = uInv * vec4(vN, 1.0, 1.0); vec3 d = normalize(q.xyz / q.w); outColor = vec4(finish(shafts(waterCol(d), d, 90.0)), 1.0); }`;
  /* the moment when you break through the surface: foam that tears open, with bubbles racing past. uVl: how long ago (0..1), 1 for going in and 0 for coming out, width by height */
  const VEIL_VS = `out vec2 vUv; void main() { int k = int(gl_VertexID); vec2 p = vec2(k == 1 ? 2.0 : 0.0, k == 2 ? 2.0 : 0.0); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  const VEIL_FS = `${SPK.GLSL_NZ} in vec2 vUv; out vec4 outColor; uniform vec4 uVl; uniform vec3 uVc;
  float bub(vec2 p, float s, float few) { p.x += 0.37 * floor(p.y); vec2 i = floor(p), f = fract(p) - 0.5; float h = hash21(i + s), h2 = hash21(i.yx + s * 3.1), r = 0.05 + 0.24 * h2 * h2; f -= (vec2(fract(h * 7.3), fract(h2 * 9.1)) - 0.5) * (0.96 - 2.0 * r); float l = length(f) / r; return step(few, h) * (0.10 * smoothstep(1.0, 0.9, l) + 0.62 * smoothstep(0.62, 0.95, l) * smoothstep(1.04, 0.95, l) + 0.9 * smoothstep(0.30, 0.10, length(f / r - vec2(-0.38, 0.42)))); }
  void main() {
    float t = uVl.x, in_ = uVl.y; vec2 p = (vUv - 0.5) * vec2(uVl.z, 1.0), q = p * (1.0 - 0.35 * t); float dir = mix(1.0, -1.0, in_); vec2 fl = vec2(0.0, dir * t); float n = nzF(q * 2.4 + fl * 1.5) * 0.62 + nzF(q * 6.5 + fl * 3.2 + 5.0) * 0.38, r = length(p), k = t * 1.45 - 0.18 + (0.42 - r) * 0.42 * in_ + (vUv.y - 0.5) * 0.30 * (1.0 - in_);
    float foam = smoothstep(k - 0.05, k + 0.16, n) * smoothstep(1.0, 0.70, t), lace = smoothstep(k - 0.12, k + 0.02, n) * smoothstep(k + 0.12, k + 0.02, n) * smoothstep(1.0, 0.6, t); float b = (bub(q * 3.4 + fl * 2.6 + 9.0, 4.0, 0.62) + bub(q * 7.5 + fl * 6.0, 1.0, 0.50) + bub(q * 15.0 + fl * 11.0 + 3.0, 7.0, 0.35) * 0.8) * smoothstep(1.0, 0.5, t) * mix(0.35, 1.0, in_);
    float a = clamp(foam * 0.97 + lace * 0.45, 0.0, 1.0); vec3 c = mix(uVc * 0.72, vec3(0.97, 1.0, 1.0), smoothstep(0.30, 0.68, n)); outColor = vec4(c * a + vec3(0.92, 1.0, 1.0) * b * 0.75, clamp(a + b * 0.35, 0.0, 1.0));
  }`;
  /* the blue-green fire in the sunken lamp */
  const FIRE_VS = `uniform vec3 uAt, uRt; uniform vec2 uFz; out vec2 vQ; void main() { int k = int(gl_VertexID); vec2 q = vec2(k == 1 || k == 4 || k == 5 ? 1.0 : -1.0, k == 2 || k == 3 || k == 5 ? 1.0 : 0.0); vQ = q; vec3 p = uAt + uRt * q.x * uFz.x + vec3(0.0, q.y * uFz.y - uFz.y * 0.06, 0.0); gl_Position = uVP * vec4(p, 1.0); }`;
  const FIRE_FS = `${SPK.GLSL_NZ} in vec2 vQ; out vec4 outColor; uniform float uFp; void main() { float y = clamp(vQ.y, 0.0001, 1.0), n = nzF(vec2(vQ.x * 1.3, y * 1.9 - uTime * 0.95)) - 0.485, m = nzF(vec2(vQ.x * 2.7 + 4.0, y * 4.2 - uTime * 1.9)) - 0.485; float x = vQ.x + (n * 1.25 + m * 0.45) * (0.06 + 0.75 * y) + 0.10 * y * sin(uTime * 1.3 + y * 3.0), w = (0.23 + 0.20 * smoothstep(0.0, 0.24, y)) * pow(1.0 - y, 0.62) + 0.01, t = nzF(vec2(vQ.x * 3.4 - 2.0, y * 2.3 - uTime * 1.35)) - 0.485;
    float q = 1.0 - abs(x) / w, h = q * 0.95 + (n + t) * 1.15 + m * 0.5 - y * 0.42, a = smoothstep(0.0, 0.22, q + n * 0.7 + m * 0.3) * smoothstep(1.0, 0.74, y + m * 0.4) * smoothstep(1.0, 0.86, abs(vQ.x)) * smoothstep(0.0, 0.05, vQ.y);
    vec3 c = mix(mix(mix(vec3(0.10, 0.20, 0.80), vec3(0.04, 0.62, 0.86), smoothstep(-0.05, 0.22, h)), vec3(0.32, 0.98, 0.76), smoothstep(0.20, 0.50, h)), vec3(1.0, 1.0, 0.86), smoothstep(0.50, 0.88, h)); a *= uFp * (0.55 + 0.45 * smoothstep(-0.05, 0.35, h)); outColor = vec4(c * a, a * 0.92); }`;

  /* ================================================= who swims about ================================================= */
  const C = h => SPK.lin(h);
  /* schools of fish. at: the middle of their loop, wide: how far it reaches (x, y, z), way: which way round, long: how much of the loop the school fills, thick: to the side and up, size: of one fish, speed: blocks a second, n: how many. st: 0 a line along the body, 1 bars, 2 the tail, 3 none */
  const SCHOOLS = [
    { at: [55.2, 20, 196.1], wide: [19, 1.4, 21.8], way: 1, long: 1.55, thick: [3.4, 2.4], size: 1.25, speed: 4.6, n: 230, a: C('#5fa9d8'), b: C('#eaf6ff'), c: C('#fff3c2'), st: 0, silver: 1, glow: 0 },
    { at: [47.1, 17.3, 202.6], wide: [9, 1.2, 8.8], way: -1, long: 1.7, thick: [2.0, 1.5], size: 1.55, speed: 2.6, n: 70, a: C('#ffc400'), b: C('#fff27a'), c: C('#1a1420'), st: 1, silver: 0.1, glow: 0 },
    { at: [83, 18.6, 221.5], wide: [8.3, 1.3, 11.7], way: 1, long: 1.9, thick: [2.2, 1.8], size: 1.25, speed: 3.0, n: 110, a: C('#ff6a2a'), b: C('#ffb27a'), c: C('#c43be0'), st: 2, silver: 0.15, glow: 0 },
    { at: [82.3, 8.3, 228.8], wide: [10.8, 2, 11.3], way: -1, long: 1.8, thick: [2.4, 1.8], size: 1.5, speed: 3.4, n: 90, a: C('#1238d8'), b: C('#3f8cff'), c: C('#ffd21a'), st: 2, silver: 0.15, glow: 0.06 },
    { at: [89.3, -8.7, 252.6], wide: [7.5, 2, 10.1], way: 1, long: 1.9, thick: [1.7, 1.4], size: 0.95, speed: 3.0, n: 90, a: C('#123a4a'), b: C('#1d4c5a'), c: C('#3dffe0'), st: 0, silver: 0.2, glow: 1 },
    { at: [72, -14, 299], wide: [21, 3, 19], way: -1, long: 1.5, thick: [2.6, 2.4], size: 1.1, speed: 3.6, n: 150, a: C('#1a2560'), b: C('#24306e'), c: C('#7fb4ff'), st: 0, silver: 0.2, glow: 1 },
    { at: [98.4, 21.6, 240.9], wide: [8.8, 1.2, 16.3], way: 1, long: 1.6, thick: [2.4, 1.9], size: 1.2, speed: 3.8, n: 110, a: C('#d83a8a'), b: C('#ffc6dc'), c: C('#ffffff'), st: 0, silver: 0.3, glow: 0 },
    { at: [57, 17.5, 130.1], wide: [25.3, 2, 16.7], way: 1, long: 1.3, thick: [3.4, 2.5], size: 1.25, speed: 4.6, n: 230, a: C('#4f9fc8'), b: C('#f2fbff'), c: C('#ffe48a'), st: 0, silver: 1, glow: 0 },
    { at: [36.1, 17.1, 152], wide: [15.7, 2, 16.8], way: -1, long: 1.4, thick: [2.2, 2.0], size: 1.45, speed: 3.2, n: 90, a: C('#ff8a1a'), b: C('#ffc36a'), c: C('#ffffff'), st: 1, silver: 0.1, glow: 0 },
    { at: [-31.3, 20.3, 80.5], wide: [8.2, 1.5, 9], way: 1, long: 1.8, thick: [1.7, 1.5], size: 1.2, speed: 2.6, n: 80, a: C('#ffd21a'), b: C('#fff6b0'), c: C('#2a5cff'), st: 2, silver: 0.2, glow: 0 },
    { at: [16.2, 20.1, 92.9], wide: [12.2, 1.5, 11], way: -1, long: 1.7, thick: [2.0, 1.7], size: 1.2, speed: 3.0, n: 90, a: C('#2f7fd8'), b: C('#d8f0ff'), c: C('#ff5a7a'), st: 0, silver: 0.6, glow: 0 },
  ];
  for (const s of SCHOOLS) s.rate = s.speed / ((s.wide[0] + s.wide[2]) / 2);
  /* the big ones that swim round by themselves. kind 0 turtle, 1 manta */
  const BEASTS = [
    { kind: 0, at: [55.6, 21.3, 200.8], wide: [18.5, 1, 15.4], way: 1, off: 0.9, speed: 3.4, size: 2.5, beat: 1.7 }, { kind: 0, at: [65.6, 18, 133.1], wide: [19, 2, 17.2], way: -1, off: 2, speed: 3.2, size: 2.3, beat: 1.6 },
    { kind: 1, at: [86.2, 22.0, 251.6], wide: [14.9, 1, 25], way: -1, off: 0, speed: 5.2, size: 3.4, beat: 1.35 }, { kind: 1, at: [86.2, 21.0, 251.6], wide: [14.9, 1, 25], way: -1, off: 0.42, speed: 5.2, size: 2.7, beat: 1.6 }, { kind: 1, at: [86.2, 22.4, 251.6], wide: [14.9, 1, 25], way: -1, off: 0.72, speed: 5.2, size: 2.0, beat: 1.9 },
    { kind: 1, at: [62.5, 18, 136], wide: [37.5, 1.5, 21.2], way: -1, off: 0, speed: 5.0, size: 3.0, beat: 1.4 },
  ];

  /* ================================================= small see-through things: bubbles, specks of light, ice ================================================= */
  const BUBBLE = 0, SPECK = 1, CRYSTAL = 2, SOFT = 3, FOAM = 4, RING = 5, PER_DOT = 12, MOST = 880, dots = new Float32Array(MOST * PER_DOT); let nDots = 0;
  const dot = (x, y, z, s, r, g, b, a, look, chance, long) => { if (nDots >= MOST) return; const o = nDots++ * PER_DOT; dots[o] = x; dots[o + 1] = y; dots[o + 2] = z; dots[o + 3] = s; dots[o + 4] = r; dots[o + 5] = g; dots[o + 6] = b; dots[o + 7] = 1; dots[o + 8] = look; dots[o + 9] = a; dots[o + 10] = chance; dots[o + 11] = long || 1; };
  /* those with a life of their own (from a mouth, from wing tips, from a splash) */
  const POOL = 330, X = new Float32Array(POOL), Y = new Float32Array(POOL), Z = new Float32Array(POOL), U = new Float32Array(POOL), V = new Float32Array(POOL), W = new Float32Array(POOL), AGE = new Float32Array(POOL), LIFE = new Float32Array(POOL), S0 = new Float32Array(POOL), S1 = new Float32Array(POOL), LOOK = new Uint8Array(POOL), HUE = new Uint8Array(POOL), ODD = new Float32Array(POOL); let next = 0;
  const TINT = [[0.55, 0.92, 1.0], [0.62, 0.86, 1.0], [1.0, 0.52, 0.16], [0.35, 1.0, 0.85], [0.95, 1.0, 1.0], [0.42, 1.0, 0.16], [0.30, 0.62, 1.0], [0.46, 1.0, 0.30], [1.0, 0.76, 0.22], [0.86, 0.91, 1.0], [0.74, 0.46, 1.0], [1.0, 0.26, 0.28], [1.0, 0.60, 0.14], [1.0, 0.94, 0.30], [0.32, 1.0, 0.42], [0.30, 0.70, 1.0], [0.82, 0.42, 1.0]],   // (bubbles, ice, warm, sea light, foam, a RainWing's green; then the treasures of gear.js: blue, green, gold, moon, violet, and six of the rainbow)
    dyed = (own, kind, plain) => (!own ? plain : own === 4 ? 11 + Math.floor(roll() * 6) : own === 5 ? 9 : own === 1 ? (kind === 'frost' || kind === 'flash' ? 10 : 6) : 5 + own);
  const roll = (() => { let d = 20261224; return () => { d ^= d << 13; d ^= d >>> 17; d ^= d << 5; return (d >>> 0) / 4294967296; }; })();
  function free(look, tint, x, y, z, u, v, w, life, s0, s1) { const i = next; next = (next + 1) % POOL; X[i] = x; Y[i] = y; Z[i] = z; U[i] = u; V[i] = v; W[i] = w; AGE[i] = 0; LIFE[i] = life; S0[i] = s0; S1[i] = s1; LOOK[i] = look; HUE[i] = tint; ODD[i] = roll(); }
  function drift(dt) {
    for (let i = 0; i < POOL; i++) {
      if (AGE[i] >= LIFE[i]) continue; AGE[i] += dt; const k = LOOK[i], q = Math.exp(-(k === BUBBLE ? 1.9 : k === CRYSTAL ? 1.4 : 2.2) * dt), rise = k === BUBBLE || k === FOAM ? 3.4 + 2.2 * S1[i] : k === CRYSTAL ? -0.7 : 0.3; U[i] *= q; W[i] *= q; V[i] = rise + (V[i] - rise) * q; const t = AGE[i] * 5 + ODD[i] * 40; X[i] += (U[i] + (k === BUBBLE ? 0.7 * Math.sin(t) : 0)) * dt; Y[i] += V[i] * dt; Z[i] += (W[i] + (k === BUBBLE ? 0.7 * Math.cos(t * 1.13) : 0)) * dt;
      if (Y[i] > SEA - 0.15) { Y[i] = SEA - 0.15; LIFE[i] = Math.min(LIFE[i], AGE[i] + 0.25); }
    }
  }
  const SEEDS = 250, seeds = new Float32Array(SEEDS * 4), BOX = 46; for (let i = 0; i < SEEDS * 4; i++) seeds[i] = roll();
  const PLANKTON = [[0.10, 0.95, 0.80], [0.20, 0.55, 1.0], [0.55, 0.35, 1.0], [0.30, 1.0, 0.45]];

  /* ================================================= getting ready ================================================= */
  let reefP, reefF, reefS, fishP, beastP, beastS, octoP, octoS, jellyP, dotP, topP, farP, veilP, fireP, turtle, ray, whale, fishM, octoM, jellyM, topV, plainV, dotV = [], dotB = [], turn3 = 0, armTex = [], built = false; const joints = new Float32Array(JOINTS * ARMS * 4);
  let netPx = null, netSeed = 77;
  function makeNet(ch) {   // the light that falls through moving water, worked out as it is: 262,000 rays, each bent by a dozen waves (and that twice: two layers)
    const N = 256, Q = 2, F = 3.2, px = netPx || (netPx = new Uint8Array(N * N * 4)), n2 = N * Q, T = new Float32Array(n2); for (let i = 0; i < n2; i++) T[i] = Math.cos(i / n2 * TAU); seed = netSeed;
    {
      const D = new Float32Array(N * N), KX = [], KY = [], A = [], PH = []; while (A.length < 12) { const kx = Math.round((rnd() - 0.5) * 12), ky = Math.round((rnd() - 0.5) * 12), l = Math.hypot(kx, ky); if (l < 1.5 || l > 6) continue; KX.push(kx); KY.push(ky); A.push((0.75 + rnd() * 0.5) / Math.pow(l, 1.25) * F); PH.push(Math.floor(rnd() * n2) + n2 * 64); }
      for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { let x = i / Q + N * 4, y = j / Q + N * 4; for (let q = 0; q < 12; q++) { const c = T[(KX[q] * i + KY[q] * j + PH[q]) & (n2 - 1)] * A[q]; x += KX[q] * c; y += KY[q] * c; } const ix = x | 0, iy = y | 0, u = x - ix, v = y - iy, a = (iy & 255) * N, b = ((iy + 1) & 255) * N, c = ix & 255, d = (ix + 1) & 255; D[a + c] += (1 - u) * (1 - v); D[a + d] += u * (1 - v); D[b + c] += (1 - u) * v; D[b + d] += u * v; }
      for (let k = 0; k < N * N; k++) px[k * 4 + ch] = 255 * Math.min(1, Math.pow(D[k] / (Q * Q) * 0.21, 0.92));
    }
    netSeed = seed; if (!ch) return; netPx = null; for (let k = 0; k < N * N; k++) px[k * 4 + 3] = 255; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, N, N); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); sea.tex = t;
  }
  function makeDots() {
    const q = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, MOST * PER_DOT * 4, gl.DYNAMIC_DRAW); for (const [a, o] of [[1, 0], [2, 16], [3, 32]]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, PER_DOT * 4, o); gl.vertexAttribDivisor(a, 1); } dotV.push(v); dotB.push(b); }
    /* the surface: a big round sheet, finer near you */
    topV = gl.createVertexArray(); gl.bindVertexArray(topV); const b = gl.createBuffer(), p = [], ring = [0, 30, 110, 420, 2500], M = 24; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < ring.length - 1; k++) for (let i = 0; i < M; i++) { const a0 = i / M * TAU, a1 = (i + 1) / M * TAU, A = [Math.cos(a0) * ring[k], Math.sin(a0) * ring[k]], B = [Math.cos(a1) * ring[k], Math.sin(a1) * ring[k]], E = [Math.cos(a1) * ring[k + 1], Math.sin(a1) * ring[k + 1]], G = [Math.cos(a0) * ring[k + 1], Math.sin(a0) * ring[k + 1]]; p.push(...A, ...E, ...G); if (k) p.push(...A, ...B, ...E); } topV.n = p.length / 2; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); plainV = gl.createVertexArray();
  }
  function makeAnimals() {
    turtle = single(turtleMesh()); ray = single(rayMesh()); whale = single(whaleMesh()); octoM = single(octoMesh()); jellyM = single(jellyMesh());
    fishM = shape(fishMesh()); fishM.vao = layout(fishM); const b = gl.createBuffer(), s = new Float32Array(240 * 4); for (let i = 0; i < s.length; i++) s[i] = roll(); for (let i = 0; i < 240; i++) s[i * 4] = (i + 0.5) / 240; const order = Array.from({ length: 240 }, (_, i) => (i * 89) % 240), s2 = new Float32Array(s.length); order.forEach((o, i) => { for (let e = 0; e < 4; e++) s2[i * 4 + e] = s[o * 4 + e]; }); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, s2, gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(4, 1); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);   // (mixed, so that half a school is still a whole one, only thinner)
    for (let i = 0; i < 3; i++) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, JOINTS, ARMS); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); armTex.push(t); } gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  }
  const P = (v, f) => SPK.program(v, f);
  const steps = [() => makeNet(0), () => makeNet(1), ...Array.from({ length: 16 }, () => () => sow(1)), sownToGpu, makeDots, makeAnimals, () => { reefP = P(REEF(0), REEF_FS); reefF = P(REEF(1), PLAIN_FS); reefS = P(REEF(1), DEPTH_FS); }, () => { fishP = P(FISH_VS, FISH_FS); beastP = P(BEAST_VS, BEAST_FS); beastS = P(BEAST_VS, DEPTH_FS); }, () => { octoP = P(OCTO_VS, OCTO_FS); octoS = P(OCTO_VS, DEPTH_FS); jellyP = P(JELLY_VS, JELLY_FS); }, () => { dotP = P(DOT_VS, DOT_FS); topP = P(TOP_VS, TOP_FS); farP = P(FAR_VS, FAR_FS); }, () => { veilP = P(VEIL_VS, VEIL_FS); fireP = P(FIRE_VS, FIRE_FS); built = true; }, () => rehearse(4), () => rehearse(2)];
  let done_ = 0; deep.build = function () { while (done_ < steps.length) steps[done_++](); };   // (safe to call twice)
  deep.build.steps = steps.map(() => () => { if (done_ < steps.length) steps[done_++](); });
  /* If nobody built it while the page was loading (only chapter 3 asks for it, but you can dive at any time), it is made by and by, between two pictures: one step now and then while the book lies open or while you fly. If you dive before it is done, the rest is made at once */
  let pause = 1.5, asked = false; const REAL = steps.length - 2, page = () => (SPK.place === 'bay' && !gl.isContextLost() && window.FLYTEST) || PLAIN;   // (the last two steps are the rehearsal)
  const bit = () => { const T = page(); asked = false; if (done_ >= steps.length || T.busy || (T.state !== 'title' && T.state !== 'fly')) return; if (done_ >= REAL && T.state === 'fly') done_ = steps.length; else steps[done_++](); };
  function byAndBy(dt) { const T = page(); if (T.state === 'fly' && (deep.under || SPK.fly.s.mode === 'plunge')) { while (done_ < REAL) steps[done_++](); done_ = steps.length; return; } if (T.busy || (T.state !== 'title' && T.state !== 'fly')) return; pause -= dt; if (pause < 0 && !asked) { pause = T.state === 'title' ? 0.2 : 0.45; asked = true; setTimeout(bit, 0); } }

  /* ================================================= the light down there ================================================= */
  /* the water by depth: how deep; its colour level, upwards and downwards; how thick it is */
  const WATER = [[0, 0.040, 0.360, 0.440, 0.130, 0.620, 0.680, 0.010, 0.120, 0.190, 0.0108], [12, 0.024, 0.260, 0.365, 0.076, 0.470, 0.585, 0.006, 0.076, 0.150, 0.0120], [24, 0.012, 0.145, 0.245, 0.030, 0.275, 0.405, 0.003, 0.036, 0.088, 0.0150], [36, 0.0035, 0.047, 0.104, 0.010, 0.115, 0.215, 0.0015, 0.012, 0.038, 0.0175], [48, 0.0012, 0.015, 0.042, 0.0035, 0.044, 0.096, 0.0006, 0.005, 0.016, 0.0185], [64, 0.0008, 0.0085, 0.026, 0.0022, 0.024, 0.058, 0.0004, 0.003, 0.010, 0.0175]], WR = new Float32Array(11);
  const LIT = [0.0055, 0.095, 0.145, 0.020, 0.215, 0.300, 0.008, 0.050, 0.066];   // (the same where the lamp shines)
  const mine = { sun: [0.547, 0.785, 0.291], sunCol: [0, 0, 0], zen: [0, 0, 0], hor: [0, 0, 0], gnd: [0, 0, 0], air: [0, 0, 0, 0] }, theirs = { sun: null, sunCol: null, zen: null, hor: null, gnd: null, air: null, expo: 1 }; let changed = false, day = 1;
  const reach = () => 6 + clamp(deep.glow, 0, 1) * 235;   // (how far the lamp's light has run)
  const lit = (x, z) => (deep.glow > 0 && !deep.place ? sst(reach(), reach() - 30, Math.hypot(x - LAMP[0], z - LAMP[2])) : 0);
  deep.dark = (x, y, z) => deep.place ? deep.world.dark(x, y, z) : sst(25, 47, SEA - y) * (1 - lit(x, z));
  deep.light = function (E) {   // called for every picture under water, after the sky has worked out the light above
    for (const k in mine) { theirs[k] = E[k]; E[k] = mine[k]; } theirs.expo = E.expo; E.over = theirs.sun; changed = true;
    const c = SPK.cam, dep = clamp(SEA - c[1], 0, 64), S = theirs.sunCol, b = (S[0] + S[1] + S[2]) * 0.045 + (theirs.hor[0] + theirs.hor[1] + theirs.hor[2]) * 0.32; day = Math.pow(clamp(b / 1.12, 0.02, 1.15), 0.62); let i = 0; while (i < WATER.length - 2 && WATER[i + 1][0] < dep) i++; const A = WATER[i], B = WATER[i + 1], t = clamp((dep - A[0]) / (B[0] - A[0]), 0, 1), g = lit(c[0], c[2]) * sst(14, 34, dep) * 0.9, m = Math.max(S[0], S[1], S[2], 0.001);
    for (let k = 0; k < 11; k++) WR[k] = A[k] + (B[k] - A[k]) * t; for (let k = 0; k < 3; k++) { const tint = lerp(1, S[k] / m, 0.45) * day; mine.hor[k] = lerp(WR[1 + k] * tint, LIT[k], g); mine.zen[k] = lerp(WR[4 + k] * tint, LIT[3 + k], g); mine.gnd[k] = lerp(WR[7 + k] * tint, LIT[6 + k], g); mine.sunCol[k] = S[k] * 1.15; }
    mine.air[0] = lerp(WR[10], 0.0100, g); if (deep.place) deep.world.light(mine, day); mine.air[1] = 0.00001; mine.air[2] = 3; mine.air[3] = 1; E.expo = theirs.expo * (1 + 0.55 * sst(18, 50, dep) * (1 - g)); if (theirs.sunCol[2] > theirs.sunCol[0] * 1.2) E.expo *= 1; sea.net = clamp(m / 1.6, 0, 1) * (deep.place ? deep.world.net : 1);
  };

  /* ================================================= every picture ================================================= */
  let fresh = true, eyeX = 0, eyeZ = 0, crossT = 9, crossIn = 1, breathT = 0, tipT = 0, snore = 0, sleepy = 1, armT = 0, lidK = 1, blink = 0, hello = 0, idle = false, laughK = 0, swam = 0; const you = [0, 0, 0], two = [0, 0, 0], NOBODY = 9e3, gaze = [0, 0, 1], moods = [0, 0, 0, 0], lids = [0, 0, 0, 0], RT = [1, 0, 0], UP = [0, 1, 0], tmp = [0, 0, 0], col = [0, 0, 0];
  const home = () => { jelly.forEach((j, i) => { for (let e = 0; e < 3; e++) j.at[e] = deep.JELLIES[i][e]; j.awake = 0; j.glow = 0.35; j.shown = true; j.size = 1; }); octo.at[0] = LAMP[0]; octo.at[1] = LAMP[1] + HAT; octo.at[2] = LAMP[2]; octo.sit = 1; octo.laugh = 0; octo.look = null; octo.follow = false; octo.shown = true; };   // (follow: in her sleep she turns towards you, so that you always see her face)
  const finished = () => !!(SPK.book && SPK.book.done && SPK.book.done[3]);
  deep.clean = function () { if (deep.world) deep.world.leave(); octo.bub = -1; octo.gold = 0; octo.reach = null; octo.face = null; home(); idle = false; deep.whales.t = 0; deep.whales.shown = false; deep.ring = deep.room = 0; deep.glow = deep.burn = finished() ? 1 : 0; };
  deep.clear_ = () => { LIFE.fill(0); AGE.fill(0); };
  const back_ = () => { if (!changed) return; const E = SPK.E; for (const k in mine) if (E[k] === mine[k]) E[k] = theirs[k]; E.expo = theirs.expo; E.over = null; changed = false; };   // (the light above is given back as it was)
  deep.step = function (dt) {
    back_(); if (!hung) hang();
    const c = SPK.cam, now = SPK.place === 'bay' && c[1] < SEA ? 1 : 0, S = SPK.fly && SPK.fly.s; if (now !== deep.under) { deep.under = now; if (!fresh && SPK.place === 'bay') { crossT = dt > 0 ? (Math.hypot(c[0] - eyeX, c[2] - eyeZ) > 30 ? 0.42 : 0) : 9; crossIn = now; if (now) plop(); } } fresh = false; eyeX = c[0]; eyeZ = c[2];   // (no veil on a still picture, and only a little one when a film cuts to another place)
    if (SPK.place !== 'bay') { sea.on = 0; fresh = true; return; }
    if (deep.ring > 0.01) { const w = SPK.wave; w.x = LAMP[0]; w.z = LAMP[2]; w.r = reach() - 8; w.k = deep.ring; }   // (deep.ring, 0..1, is set by the chapter: a bright ring runs along where the lamp's light has just arrived)
    sea.on = now; crossT += dt; sea.x = LAMP[0]; sea.y = LAMP[1] + BOWL + 4; sea.z = LAMP[2]; sea.r = reach(); sea.k = deep.glow > 0 && !deep.place ? clamp(0.25 + deep.glow * 9, 0, 1) : 0; if (!S) return; if (dt > 0 && done_ < steps.length) byAndBy(dt);
    if (finished() && deep.glow >= 1 && SPK.story && SPK.story.which !== 3) resting(dt); else if (idle) { idle = false; home(); }
    if (!SPK.fly.wet) return; const inAir = S.air; if (!deep.place) {
    for (const q of deep.SPRINGS) if (Math.abs(q[0] - S.x) < 5.5 && Math.abs(q[2] - S.z) < 5.5 && S.y > q[1] - 2) { S.air = Math.min(1, S.air + dt * 1.4); if (inAir < 0.97 || swam <= 0) { if (swam <= 0 && SPK.sound) SPK.sound.play('bubbles', { at: [S.x, S.y, S.z], loud: 0.8 }); swam = 3; } } swam -= dt;
    keepOff(S, dt); }
    /* bubbles from your nose now and then, and from your wing tips when you hurry */
    breathT -= dt; if (breathT < 0 && S.mode === 'fly') { breathT = 1.7 + roll() * 1.6; const a = S.yaw, f = Math.cos(S.pitch), x = S.x - Math.sin(a) * 4.6 * f, y = S.y + 2.2 + Math.sin(S.pitch) * 4.6, z = S.z - Math.cos(a) * 4.6 * f; for (let i = 0; i < 6; i++) free(BUBBLE, 0, x + (roll() - 0.5) * 0.6, y + roll() * 0.4, z + (roll() - 0.5) * 0.6, (roll() - 0.5) * 2, 1 + roll() * 2, (roll() - 0.5) * 2, 1.6 + roll() * 1.6, 0.06, 0.12 + roll() * 0.22); }
    tipT -= dt * (S.speed > 11 ? 1 : 0); if (tipT < 0) { tipT = 0.045; const s = roll() < 0.5 ? -1 : 1, a = S.yaw, w = 5.4 - 2 * S.fold, y = S.y + 2 + Math.sin(S.flap * TAU) * 2.2; free(BUBBLE, 0, S.x + Math.cos(a) * w * s, y, S.z - Math.sin(a) * w * s, (roll() - 0.5), roll(), (roll() - 0.5), 0.9 + roll() * 0.9, 0.05, 0.08 + roll() * 0.13); }
  };
  /* nobody swims through the two arches or through Madame Blub: you slide off, softly */
  const slide = (S, x, y, z, r, dt) => { const dx = S.x - x, dy = S.y + 1.5 - y, dz = S.z - z, d = Math.hypot(dx, dy, dz) || 0.1, k = (r - d) * Math.min(1, dt * 6); if (k > 0) { S.x += dx / d * k; S.y += dy / d * k; S.z += dz / d * k; } };
  function keepOff(S, dt) { if (S.mode !== 'fly') return; for (const A of ARCHES) { const t = clamp(((S.x - A.a[0]) * (A.b[0] - A.a[0]) + (S.z - A.a[2]) * (A.b[2] - A.a[2])) / (A.l * A.l), 0, 1), r = archAt(A, t, tmp) * (0.8 + 0.7 * Math.pow(Math.abs(t * 2 - 1), 2.2)); slide(S, tmp[0], tmp[1], tmp[2], r + 3.6, dt); } if (octo.shown) slide(S, spot3[0], spot3[1] + 5, spot3[2], 7.6, dt); }
  /* after chapter 3 the lamp burns for good: she keeps it company, and the jellies dance round it */
  function resting(dt) {
    if (!idle) { idle = true; home(); } const t = SPK.time; octo.sit = 0; octo.at[0] = LAMP[0] - 15 + 1.5 * Math.sin(t * 0.13); octo.at[1] = LAMP[1] + 12 + 1.4 * Math.sin(t * 0.35); octo.at[2] = LAMP[2] + 2 + 2 * Math.cos(t * 0.17); const S = SPK.fly.s, near = Math.hypot(S.x - octo.at[0], S.y - octo.at[1], S.z - octo.at[2]); octo.look = near < 60 ? you3(S) : null; octo.laugh = near < 13 ? Math.min(1, octo.laugh + dt) : Math.max(0, octo.laugh - dt * 0.5);
    jelly.forEach((j, i) => { const a = t * 0.22 + i / 5 * TAU, r = 10 + 2 * Math.sin(t * 0.3 + i * 2); j.at[0] = LAMP[0] + Math.sin(a) * r; j.at[1] = LAMP[1] + 14 + 4 * Math.sin(t * 0.41 + i * 1.7); j.at[2] = LAMP[2] + Math.cos(a) * r; j.awake = 1; j.glow = 1; });
  }
  const yours = [0, 0, 0], you3 = S => { yours[0] = S.x; yours[1] = S.y + 2; yours[2] = S.z; return yours; };
  function plop() { const S = SPK.fly && SPK.fly.s; if (!S) return; for (let i = 0; i < 90; i++) { const a = roll() * TAU, r = 5 * Math.sqrt(roll()); free(i % 4 ? BUBBLE : FOAM, i % 4 ? 0 : 4, S.x + Math.sin(a) * r, SEA - 0.4 - roll() * 3.5, S.z + Math.cos(a) * r, Math.sin(a) * 2, -9 * roll() - 2, Math.cos(a) * 2, 1.2 + roll() * 1.8, 0.10, i % 4 ? 0.14 + roll() * roll() * 0.65 : 0.5 + roll() * 0.8); } }
  /* breathing out under water */
  const PULSE = [0.3, 1.0, 0.85];
  deep.puff = function (at, dir, dt, kind) {
    const green = kind === 'venom' ? 5 : 0, own = SPK.fx.dyes ? SPK.fx.dyes.of(null, at) : 0; breathT = 1; tipT = Math.max(tipT, 0); const n = kind === 'flash' ? 0 : (kind === 'frost' ? 34 : 30) * dt; let k = Math.floor(n) + (roll() < n % 1 ? 1 : 0); if (kind === 'flash') { if (roll() < dt * 2.2) free(RING, dyed(own, kind, 3), at[0], at[1], at[2], 0, 0, 0, 1.0, 1, 11); return; }
    for (; k > 0; k--) { const s = kind === 'frost' ? 0.16 : 0.30, v = kind === 'frost' ? 15 + 7 * roll() : 10 + 9 * roll(), u = dir[0] + (roll() - 0.5) * s, w = dir[1] + (roll() - 0.5) * s, q = dir[2] + (roll() - 0.5) * s, big = roll();
      if (kind === 'frost') { free(roll() < 0.72 ? CRYSTAL : BUBBLE, dyed(own, kind, 1), at[0], at[1], at[2], u * v, w * v, q * v, 1.5 + roll() * 1.4, 0.10, 0.22 + 0.42 * big); } else { free(BUBBLE, dyed(own, kind, green), at[0] + dir[0] * 0.5, at[1] + dir[1] * 0.5, at[2] + dir[2] * 0.5, u * v, w * v, q * v, 1.5 + roll() * 1.5, 0.12, 0.22 + 1.15 * big * big); if (roll() < 0.30) free(SOFT, dyed(own, kind, green || 2), at[0] + dir[0], at[1] + dir[1], at[2] + dir[2], u * v * 0.5, w * v * 0.5, q * v * 0.5, 0.35, 0.5, 1.5); } }
    if (kind !== 'frost') { tmp[0] = at[0] + dir[0] * 2; tmp[1] = at[1] + dir[1] * 2; tmp[2] = at[2] + dir[2] * 2; SPK.light(tmp, 12, TINT[dyed(own, kind, green || 2)], 0.5); } else { tmp[0] = at[0] + dir[0] * 5; tmp[1] = at[1] + dir[1] * 5; tmp[2] = at[2] + dir[2] * 5; SPK.light(tmp, 14, TINT[dyed(own, kind, 1)], 0.35); }
  };
  deep.pulse = function (at) { free(RING, 3, at[0], at[1], at[2], 0, 0, 0, 1.3, 1, 13); free(SOFT, 3, at[0], at[1], at[2], 0, 0, 0, 0.8, 2, 7); };

  /* ---- Madame Blub: what her eight arms, her eyelids and her head are doing. Each arm is a chain of joints: it leaves her skirt, bends a little more at every joint, and never goes through the lamp or into the sand ---- */
  const LAMPS_OWN = h => (h > 15.6 || h < -1 ? 0 : h > 9.4 ? 3.55 : h > 2.4 ? 1.75 : lerp(4.4, 2.2, clamp(h / 2.4, 0, 1)));   // (how thick the lamp is at that height)
  const LONG = [1.0, 0.82, 1.08, 0.90, 1.12, 0.86, 1.02, 0.94], spin = new Float32Array(9);
  function basis(m, yaw, pitch, roll_, s) {   // left, up and forwards of something that looks along yaw
    const cp = Math.cos(pitch), fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cp, n = Math.hypot(fz, fx) || 1, lx = fz / n, lz = -fx / n, ux = fy * lz, uy = fz * lx - fx * lz, uz = -fy * lx, c = Math.cos(roll_), q = Math.sin(roll_);
    m[0] = (lx * c + ux * q) * s; m[1] = uy * q * s; m[2] = (lz * c + uz * q) * s; m[3] = (ux * c - lx * q) * s; m[4] = uy * c * s; m[5] = (uz * c - lz * q) * s; m[6] = fx * s; m[7] = fy * s; m[8] = fz * s;
  }
  function arms(dt) {
    const t = armT, L = laughK, sit = clamp(octo.sit, 0, 1), A = octo.at, hat = LAMP[1] + HAT, bx = lerp(A[0], LAMP[0], sit), by = lerp(A[1], hat, sit) + 0.25 * L * Math.abs(Math.sin(t * 13)), bz = lerp(A[2], LAMP[2], sit), beat = t * 1.75, up = 0.5 + 0.5 * Math.sin(beat); spot3[0] = bx; spot3[1] = by + (1 - sit) * 0.5 * Math.sin(beat - 0.8); spot3[2] = bz; if (octo.bed === undefined || Math.abs(octo.bx - bx) + Math.abs(octo.bz - bz) > 2) { octo.bx = bx; octo.bz = bz; octo.bed = SPK.land.H(bx, bz) + 1; }
    /* octopus.reach = [{ at, k }, ...]: an arm stretches out to each of these places (k: how far, 0 to 1) and wiggles there, because it wants to be tickled. It stays the same arm until k is 0 again */
    const R = octo.reach; if (R) for (const q of R) { if (!(q.k > 0.01)) q.arm = -1; else if (!(q.arm >= 0)) q.arm = ((Math.round((Math.atan2(q.at[0] - bx, q.at[2] - bz) - octo.yaw - Math.PI) / TAU * ARMS - 0.5) % ARMS) + ARMS) % ARMS; }
    for (let i = 0; i < ARMS; i++) {
      const go = R && R[0] && R[0].arm === i ? R[0] : R && R[1] && R[1].arm === i ? R[1] : null;
      const a0 = octo.yaw + Math.PI + (i + 0.5) / ARMS * TAU, long = lerp(17.5, 15.5, sit) * LONG[i]; let x = spot3[0] + Math.sin(a0) * 3.5, y = spot3[1] - 0.75, z = spot3[2] + Math.cos(a0) * 3.5; const wave = hello * (i === 1 || i === 6 ? 1 : 0) * (1 - L * 0.6), curl = 2.6 + 1.5 * Math.sin(t * 0.43 + i * 1.9), c2 = 1.6 + 1.2 * Math.sin(t * 0.6 + i * 2.3);
      for (let j = 0; j < JOINTS; j++) {
        const s = STEP[j], seg = (STEP[Math.min(j + 1, JOINTS - 1)] - s) * long, o = (i * JOINTS + j) * 4, end = Math.max(0, s - 0.55) / 0.45, r = 1.42 * Math.pow(1 - s, 0.85) + 0.13;
        const hang = 0.30 - 1.75 * sst(0.0, 0.24, s) + 0.22 * Math.sin(t * 0.7 + i * 1.7 - s * 4) * s + (curl + 0.5 * Math.sin(t * 1.1 + i)) * end * end * 1.15, swim = -0.25 - lerp(1.15, 0.25, up) * sst(0, 0.5, s) + 0.55 * Math.sin(beat - s * 3.4 - 0.6) * s + c2 * end * end * 0.9 * (0.4 + 0.6 * (1 - up)), high = 0.9 + 0.5 * s + 0.9 * Math.sin(t * 3.2 + (i === 1 ? 0 : 1.6)) * s * s;
        let up_ = lerp(swim, hang, sit); up_ = lerp(up_, high, wave) + L * 0.55 * Math.sin(t * 12.5 - s * 8 + i * 1.3) * sst(0.1, 0.6, s); let side = a0 + (0.42 * Math.sin(t * 0.52 + i * 1.3 - s * 3.2) + L * 0.55 * Math.cos(t * 10 - s * 7 + i * 2)) * s;
        if (go) { const gx = go.at[0] - x, gy = go.at[1] - y, gz = go.at[2] - z, h = Math.hypot(gx, gz), k = go.k * sst(0.02, 0.3, s), n = sst(1, 3.5, Math.hypot(h, gy)); side += (wrap(Math.atan2(gx, gz) - side) * n + (1 - n) * 0.9 * Math.sin(t * 7 + s * 9)) * k; up_ = lerp(up_, Math.atan2(gy, h) * n + (1 - n) * (1.1 + 0.8 * Math.sin(t * 6.3 + s * 8)), k); }   // (towards the place, and once it is there the tip curls and wiggles)
        joints[o] = x - spot3[0]; joints[o + 1] = y - spot3[1]; joints[o + 2] = z - spot3[2]; joints[o + 3] = r * (1 + 0.10 * L * Math.sin(t * 15 + s * 20)); const k = Math.cos(up_) * seg; x += Math.sin(side) * k; z += Math.cos(side) * k; y += Math.sin(up_) * seg;
        const dx = x - LAMP[0], dz = z - LAMP[2], d = Math.hypot(dx, dz) || 0.1, w = LAMPS_OWN(y - LAMP[1]) + r * 0.85; if (w > r && d < w) { x = LAMP[0] + dx / d * w; z = LAMP[2] + dz / d * w; } const g = octo.bed + r * 0.7; if (y < g) y = g;
      }
    }
  }
  const STEP = Array.from({ length: JOINTS }, (_, j) => Math.pow(j / (JOINTS - 1), 1.22));   // (joints lie closer together where an arm is thick and bends most)
  const spot3 = [0, 0, 0], wrap = a => a - TAU * Math.round(a / TAU);
  function think(dt) {   // sleeping, blinking, looking
    armT += dt * (1 + 0.25 * laughK); laughK += (clamp(octo.laugh, 0, 1) - laughK) * (1 - Math.exp(-6 * dt)); const awake = octo.look || octo.laugh > 0.04 || octo.sit < 0.6 ? 1 : 0; sleepy += ((awake ? 0 : 1) - sleepy) * (1 - Math.exp(-(awake ? 3.5 : 0.9) * dt)); hello += ((octo.look && octo.laugh < 0.1 ? 1 : 0) - hello) * (1 - Math.exp(-1.6 * dt));
    blink -= dt; if (blink < -0.16) blink = 2.2 + roll() * 3; const L = octo.look, S = SPK.fly.s, x = spot3[0], y = spot3[1] + 3.3, z = spot3[2], T = L || (sleepy < 0.8 || octo.follow ? you3(S) : null); let want = Math.atan2(-(88 - LAMP[0]), -(262 - LAMP[2])); if (T) want = Math.atan2(-(T[0] - x), -(T[2] - z)); if (typeof octo.face === 'number') want = octo.face; if (octo.yaw === null) octo.yaw = want; octo.yaw += clamp(wrap(want - octo.yaw), -1, 1) * (1 - Math.exp(-(T ? 1.5 : 0.7) * dt)); let gx = 0, gy = -0.12, gz = 1; if (T) { const a = wrap(Math.atan2(-(T[0] - x), -(T[2] - z)) - octo.yaw), d = Math.hypot(T[0] - x, T[2] - z); gx = clamp(a * 1.2, -0.5, 0.5); gy = clamp(Math.atan2(T[1] - y, d) - 0.1, -0.4, 0.45); } const e = 1 - Math.exp(-5 * dt); gaze[0] += (gx - gaze[0]) * e; gaze[1] += (gy - gaze[1]) * e; gaze[2] = 1;
    const shut = blink < 0 ? 1 : 0; lids[0] = lerp(lerp(-0.42, 0.10, 0.35 * octo.sit), 1.05, Math.max(sleepy, shut)); lids[0] = lerp(lids[0], -0.50, laughK); lids[1] = lerp(0.55, -0.55, laughK); if (sleepy > 0.4) lids[1] = lerp(lids[1], 0.12, sleepy); lids[2] = Math.sin(armT * 0.8) * (1 + 2 * laughK); lids[3] = Math.cos(armT * 0.67) * (1 + 2 * laughK);
    snore += dt * lerp(1.7, 1.05, sleepy); moods[0] = laughK; moods[1] = sleepy; moods[2] = Math.sin(snore); moods[3] = 0.35 + 0.65 * sleepy; basis(spin, octo.yaw, 0, 0.05 * Math.sin(armT * 0.5) + 0.05 * laughK * Math.sin(armT * 9), 1);
  }

  /* ---- which plants can be seen from here; handed over before anything is drawn ---- */
  const planes = new Float32Array(24), lamps2 = [0, 1].map(() => ({ d: 1e9, x: 0, y: 0, z: 0, c: [0, 0, 0] })), half = () => (SPK.Q && SPK.Q.grass === 0 ? 1 : 0); let slot3 = 0;
  function gather() {
    const c = SPK.cam, VP = SPK.vp, pl = frustumPlanes(VP, planes), few = half(), field = deep.place && deep.world ? deep.world.cells : cells, S = SPK.fly.s, HALOS = few ? 30 : 64; slot3 = (slot3 + 1) % 3; nHalo = 0; const close = few ? 20 : CLOSE; for (const k of KINDS) for (const l of k.lists) l.n = 0; lamps2[0].d = lamps2[1].d = 1e9;
    const S0 = SPK.reach ? 46 : -1; for (let turn = 0; turn < 2; turn++) { if (turn) for (const k of KINDS) for (const l of k.lists) l.near = l.n; for (let i = 0; i < field.length; i++) {   // (first those near enough to your dragon to throw a shadow, then the others)
      const g = field[i]; if ((Math.hypot(Math.max(g.x - S.x, 0, S.x - g.x - CELL), Math.max(g.z - S.z, 0, S.z - g.z - CELL)) < S0) !== !turn) continue; const x0 = g.x - c[0], z0 = g.z - c[2], dx = Math.max(x0, 0, -x0 - CELL), dz = Math.max(z0, 0, -z0 - CELL), d = Math.hypot(dx, dz); if (d > 96 || !boxInFrustum(pl, x0 - 3, g.lo - 2 - c[1], z0 - 3, x0 + CELL + 3, g.hi + 2 - c[1], z0 + CELL + 3)) continue;
      for (let q = 0; q < KINDS.length; q++) { const k = KINDS[q], v = g.v[q]; if (!v || d > (few ? k.far * 0.72 : k.far)) continue; const n = v.length / PER, A = k.lists[0], B = k.lists[1];
        if (!B || d > close || d + CELL * 1.42 < close) { const l = B && d > close ? B : A; if (l.n + n <= k.room) { l.data.set(v, l.n * PER); l.n += n; } }
        else for (let o = 0; o < v.length; o += PER) { const x = v[o] - c[0], y = v[o + 1] - c[1], z = v[o + 2] - c[2], l = x * x + y * y * 0.5 + z * z < close * close ? A : B; if (l.n >= k.room) continue; const D = l.data; let e = l.n++ * PER; for (let i = 0; i < PER; i++) D[e++] = v[o + i]; }
        if (k === K.lantern) for (let o = 0; o < v.length; o += PER) { if (nHalo < HALOS && (deep.place || v[o + 1] < SEA - 26)) { const s = v[o + 3], a = v[o + 4], hx = v[o] + Math.cos(a) * 1.42 * s, hy = v[o + 1] + 2.05 * s * v[o + 5], hz = v[o + 2] - Math.sin(a) * 1.42 * s, rx = hx - c[0], ry = hy - c[1], rz = hz - c[2], w = VP[3] * rx + VP[7] * ry + VP[11] * rz + VP[15]; if (w > 1 && w < 66 && Math.abs(VP[0] * rx + VP[4] * ry + VP[8] * rz + VP[12]) < w * 1.2 && Math.abs(VP[1] * rx + VP[5] * ry + VP[9] * rz + VP[13]) < w * 1.25) { const q = nHalo++ * 7, G = GLOWS[Math.floor(Math.abs(v[o] * 7.3)) & 3]; halos[q] = hx; halos[q + 1] = hy; halos[q + 2] = hz; halos[q + 3] = s * sst(66, 50, w); halos[q + 4] = G[0]; halos[q + 5] = G[1]; halos[q + 6] = G[2]; } } const e = Math.hypot(v[o] - S.x, v[o + 1] - S.y, v[o + 2] - S.z), l = e < lamps2[0].d ? lamps2[0] : e < lamps2[1].d ? lamps2[1] : null; if (!l) continue; if (l === lamps2[0]) { const a = lamps2[0], b = lamps2[1]; b.d = a.d; b.x = a.x; b.y = a.y; b.z = a.z; } l.d = e; const s = v[o + 3], a = v[o + 4]; l.x = v[o] + Math.cos(a) * 1.42 * s; l.y = v[o + 1] + 2.0 * s; l.z = v[o + 2] - Math.sin(a) * 1.42 * s; } }
    } }
    const A = K.arch.lists[0]; A.data.set(K.arch.always); A.n = A.near = deep.place ? 0 : ARCHES.length;   // (they are wider than a cell)
    for (const k of KINDS) for (const l of k.lists) if (l.n) { gl.bindBuffer(gl.ARRAY_BUFFER, l.bufs[slot3]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.data, 0, l.n * PER); } gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  /* bubbles, specks and foam for this picture */
  function sprinkle(dt) {
    const c = SPK.cam, t = SPK.time, S = SPK.fly.s, few = half() ? 2 : 1, m = SPK.vp, dk = Math.max(deep.dark(c[0], c[1], c[2]), 0.85 * lit(c[0], c[2]) * sst(18, 34, SEA - c[1])), bright = 0.25 + 0.75 * day; nDots = 0; drift(dt); let l = Math.hypot(m[0], m[4], m[8]); RT[0] = m[0] / l; RT[1] = m[4] / l; RT[2] = m[8] / l; l = Math.hypot(m[1], m[5], m[9]); UP[0] = m[1] / l; UP[1] = m[5] / l; UP[2] = m[9] / l;
    for (let i = 0; i < SEEDS; i += few) {   // (specks that drift in the water all round you: dust in the sun, and in the dark plankton that shines, brighter where you stir it)
      const o = i * 4, h = seeds[o + 3]; let x = seeds[o] + (0.35 * t * (0.5 + h)) / BOX - c[0] / BOX, y = seeds[o + 1] + 0.4 * Math.sin(t * 0.3 + h * 40) / BOX - c[1] / BOX, z = seeds[o + 2] + 0.22 * t / BOX - c[2] / BOX; x = (x - Math.floor(x) - 0.5) * BOX; y = (y - Math.floor(y) - 0.5) * BOX; z = (z - Math.floor(z) - 0.5) * BOX; const d = Math.hypot(x, y, z); if (d > 23 || y + c[1] > SEA - 0.2) continue; const a = sst(23, 14, d), wx = x + c[0], wy = y + c[1], wz = z + c[2], q = Math.hypot(wx - S.x, wy - S.y - 1.5, wz - S.z), stir = Math.exp(-q * q / 42), p = PLANKTON[i & 3], w = dk * (0.45 + 0.35 * Math.sin(t * 1.7 + h * 50) + 1.6 * stir), g = (1 - dk) * 0.42 * bright;
      dot(wx, wy, wz, dk > 0.3 ? 0.07 + 0.08 * h + 0.06 * stir : 0.045 + 0.035 * h, p[0] * w + 0.75 * g, p[1] * w + 0.95 * g, p[2] * w + g, a, SPECK, h);
    }
    for (const s of deep.place ? deep.world.springs : deep.SPRINGS) { const d = Math.hypot(s[0] - c[0], s[2] - c[2]); if (d > 80) continue; const n = (d < 40 ? 34 : 18) / few; for (let i = 0; i < n; i++) { const h = seeds[i * 4 + 1], h2 = seeds[i * 4 + 2], top = SEA - 0.3 - s[1], u0 = t * (0.13 + 0.05 * h) * 24 / Math.max(top, 8) + h2, u = u0 - Math.floor(u0), a = h * 40 + t * (0.7 + h), r = (0.35 + 1.7 * u) * (0.3 + h2); dot(s[0] + Math.sin(a) * r, s[1] + u * top, s[2] + Math.cos(a) * r, (0.13 + 0.42 * h * h2 + 0.10 * h) * (0.65 + 0.7 * u) * sst(0, 0.04, u), 0.45 * bright + 0.25 * dk, 0.95 * bright + 0.25, 1.0 * bright + 0.25, 0.95, BUBBLE, h); } if (dk > 0.2) dot(s[0], s[1] + 1.5, s[2], 5, 0.05 * dk, 0.32 * dk, 0.36 * dk, 1, SOFT, 0); }
    for (let i = 0; i < POOL; i++) { if (AGE[i] >= LIFE[i]) continue; const u = AGE[i] / LIFE[i], k = LOOK[i], q = TINT[HUE[i]], b = k === CRYSTAL || k === SOFT || k === RING ? 1 : 0.35 + 0.65 * bright * (1 - 0.6 * dk), pop = k === BUBBLE && u > 0.93 ? 1 + (u - 0.93) * 7 : 1; dot(X[i], Y[i], Z[i], (S0[i] + (S1[i] - S0[i]) * (k === RING ? 1 - (1 - u) * (1 - u) : Math.min(1, u * 4))) * pop, q[0] * b, q[1] * b, q[2] * b, (k === BUBBLE ? sst(1, 0.92, u) : k === RING ? (1 - u) * 0.9 : k === SOFT ? (1 - u) * 0.8 : 1 - u * u) * sst(0, 0.05, u + 0.02), k, ODD[i]); }
    for (let i = 0; i < nHalo; i++) { const o = i * 7, e = Math.hypot(halos[o] - S.x, halos[o + 1] - S.y, halos[o + 2] - S.z), b = (0.32 + 0.20 * sst(34, 9, e)) * sst(3, 15, Math.hypot(halos[o] - c[0], halos[o + 1] - c[1], halos[o + 2] - c[2])) * (1 - 0.5 * lit(halos[o], halos[o + 2])) * (1 - 0.6 * deep.burn) * (0.9 + 0.1 * Math.sin(t * 2.1 + i)); dot(halos[o], halos[o + 1], halos[o + 2], halos[o + 3] * (2.5 + 0.8 * sst(34, 9, e)), halos[o + 4] * b, halos[o + 5] * b, halos[o + 6] * b, 1, SOFT, 0); }
    for (const j of jelly) if (j.shown && j.glow > 0.02) { const q = JC[j.k % 5], b = 0.30 * Math.min(j.glow, 1.2) * sst(5, 17, Math.hypot(j.at[0] - c[0], j.at[1] - c[1], j.at[2] - c[2])); if (b > 0.01) dot(j.at[0], j.at[1] + 0.8, j.at[2], 4.2 + 1.4 * j.awake, q[0] * b, q[1] * b, q[2] * b, 1, SOFT, 0); }   // (right in front of your eyes they fade away, or they would hide everything)
    if (deep.burn > 0.01 && !deep.place) { const f = deep.burn * (1 - 0.5 * deep.glow) * (0.9 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13)); dot(LAMP[0], LAMP[1] + BOWL + 3.6, LAMP[2], 17, 0.03 * f, 0.34 * f, 0.36 * f, 1, SOFT, 0); dot(LAMP[0], LAMP[1] + BOWL + 3, LAMP[2], 7, 0.10 * f, 0.34 * f, 0.26 * f, 0.9, SOFT, 0); for (let i = 0; i < 26 / few; i++) { const h = seeds[i * 4], h2 = seeds[i * 4 + 1], u0 = t * (0.16 + 0.12 * h) + h2, u = u0 - Math.floor(u0), a = h2 * 40 + t * 1.3; dot(LAMP[0] + Math.sin(a) * (1.6 - 0.6 * u) * (0.4 + h), LAMP[1] + BOWL + 1 + u * 15, LAMP[2] + Math.cos(a) * (1.6 - 0.6 * u) * (0.4 + h), 0.10 + 0.10 * h, 0.35, 1.0, 0.8, f * (1 - u), SPECK, h); } }
    if (octo.shown && !deep.place && sleepy > 0.5 && octo.sit > 0.5 && !(octo.bub >= 0)) { const u = 0.5 - 0.5 * Math.cos(snore), r = 0.25 + 1.45 * u, e = basisPt(0.85 + 0.35 * r, 1.55 + 0.30 * r, 3.75 + 0.95 * r); dot(e[0], e[1], e[2], r, 0.35, 0.75, 0.85, 0.95 * sst(0.5, 0.8, sleepy), BUBBLE, 0.2); }   // (the bubble she blows while she sleeps)
    if (octo.shown && !deep.place && octo.bub > 0.05) { const r = octo.bub, g = octo.gold || 0, e = basisPt(0.85 + 0.35 * r, 1.55 + 0.30 * r, 3.75 + 0.95 * r); dot(e[0], e[1], e[2], r, 0.35 + 0.65 * g, 0.75 + 0.10 * g, 0.85 - 0.55 * g, 0.95, BUBBLE, 0.2); if (g > 0.02) dot(e[0], e[1], e[2], r * 2.1, 0.55 * g, 0.36 * g, 0.08 * g, 1, SOFT, 0); octo.bubAt = octo.bubAt || [0, 0, 0]; octo.bubAt[0] = e[0]; octo.bubAt[1] = e[1]; octo.bubAt[2] = e[2]; } if (deep.place) deep.world.dots(dot, t, few); if (deep.under && deep.shafts && !deep.place) for (let i = 0; i < SHAFTS.length; i += few) { const q = SHAFTS[i], x = q[0] - c[0], z = q[1] - c[2]; if (x * x + z * z > 7200) continue; const h = SEA + 1 - q[2], k = q[4] * (0.62 + 0.38 * Math.sin(t * 0.31 + i * 2.3)) * bright * bright * (1 - 0.55 * lit(q[0], q[1])), y = (SEA + 1 + q[2]) / 2; if (k > 0.02) dot(q[0], y, q[1], q[3], 0.10 * k, 0.40 * k, 0.42 * k, 1, SHAFT, i * 0.13, h / 2 / 0.928 / q[3]); }   // (they come and go, as clouds pass and waves run)
    if (nDots) { gl.bindBuffer(gl.ARRAY_BUFFER, dotB[slot3]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, nDots * PER_DOT); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
  }
  deep.shafts = 1;   // (0: none, for comparing)
  /* shafts of sunlight: middle x, z; how far down they reach; half as wide as that; how strong. (The last two fall on Madame Blub, like the light in a theatre) */
  const SHAFT = 6, SHAFTS = [[57, 207, 4, 2.6, 0.8], [66, 214, 0, 3.6, 1], [46, 215, 4, 2.2, 0.7], [79, 224, -4, 3.0, 0.9], [73, 208, 6, 1.9, 0.7], [92, 234, -12, 3.4, 0.9], [84, 243, -14, 2.4, 0.8], [98, 252, -18, 2.8, 0.7], [79, 262, -24, 3.2, 0.8], [66, 233, 2, 2.4, 0.6], [73, 299, -24, 5.0, 1.25], [80, 306, -26, 2.6, 0.8]];
  const pt3 = [0, 0, 0], basisPt = (x, y, z) => { for (let e = 0; e < 3; e++) pt3[e] = spot3[e] + spin[e] * x + spin[3 + e] * y + spin[6 + e] * z; return pt3; };
  const LAMPC = [0.36, 0.95, 1.0], SOFTC = [0.30, 0.62, 0.80];
  let force = false; const halos = new Float32Array(64 * 7); let nHalo = 0; const near = (x, y, z, r) => { if (force) return true; const c = SPK.cam; return boxInFrustum(planes, x - r - c[0], y - r - c[1], z - r - c[2], x + r - c[0], y + r - c[1], z + r - c[2]) && Math.hypot(x - c[0], y - c[1], z - c[2]) < 130; };
  let octoSeen = false, roomy = 0;   // (roomy: how far the school round the lamp swims out, so that nobody swims in front of Madame Blub's face. deep.room, 0..1, is set by the chapter)
  deep.ready = function (dt) {
    if (!deep.under || !built) return; gather(); const S = SPK.fly.s, c = SPK.cam, H = SPK.land.H;
    if (deep.SPRINGS[0][1] === 0) for (const s of deep.SPRINGS) s[1] = H(s[0], s[2]) + 0.8; you[0] = S.x - c[0]; you[1] = S.y + 1.8 - c[1]; you[2] = S.z - c[2]; const m = SPK.kit && SPK.kit.mate, n = m && m.n; if (n && n.x !== undefined) { two[0] = n.x - c[0]; two[1] = n.y + 1.8 - c[1]; two[2] = n.z - c[2]; } else two[0] = NOBODY;
    roomy += (clamp(deep.room || 0, 0, 1) - roomy) * (1 - Math.exp(-1.6 * dt)); for (const s of SCHOOLS) s.seen = (s.p || 0) === deep.place && !s.off && near(s.at[0], s.at[1], s.at[2], Math.max(s.wide[0], s.wide[2]) * 1.15 + 3) && Math.hypot(s.at[0] - c[0], s.at[2] - c[2]) < 95;
    octoSeen = false; if (octo.shown && !deep.place) { think(dt); if (near(octo.at[0], octo.at[1], octo.at[2], 20)) { arms(dt); octoSeen = true; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, armTex[slot3]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, JOINTS, ARMS, gl.RGBA, gl.FLOAT, joints); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); } }
    sprinkle(dt);
    /* real light: the lamp, the jellies, the two lantern plants next to you, and a little of your own, so that nobody loses himself in the dark */
    const dk = deep.dark(S.x, S.y, S.z); if (deep.burn > 0.01 && !deep.place) { tmp[0] = LAMP[0]; tmp[1] = LAMP[1] + BOWL + 5; tmp[2] = LAMP[2]; SPK.light(tmp, clamp(reach() + 8, 20, 60), LAMPC, 1.1 * deep.burn); } if (deep.place) deep.world.ready(dt); else for (const j of jelly) if (j.shown && j.glow > 0.05) { tmp[0] = j.at[0]; tmp[1] = j.at[1] + 1; tmp[2] = j.at[2]; SPK.light(tmp, 15, JC[j.k % 5], 0.62 * Math.min(j.glow, 1.3)); }
    if (dk > 0.05 && !deep.place) { tmp[0] = S.x + Math.sin(S.yaw) * 1; tmp[1] = S.y + 6; tmp[2] = S.z + Math.cos(S.yaw) * 1; SPK.light(tmp, 22, SOFTC, 0.42 * dk); for (const l of lamps2) if (l.d < 40) { tmp[0] = l.x; tmp[1] = l.y; tmp[2] = l.z; SPK.light(tmp, 13, GLOWS[0], 0.55 * dk); } }
    if (dk > 0.05) for (const d of SPK.herd) if (d.tribe === 'sea' && !d.baby && d.flash < 0.5 * dk) d.flash = 0.5 * dk;   // (the stripes of a SeaWing shine by themselves in the dark)
    if (deep.whales.shown && !deep.place) whalesGo();
  };
  /* the family: she in front, he behind and higher, the little one now beside her, now over her */
  const pod = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1, beat: 0 })), ROUTE = [[-46, 15, 322], [12, 17.5, 308], [70, 19, 295], [126, 18.5, 276], [186, 16, 262]];
  const way = (u, e) => { const n = ROUTE.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, x | 0), t = x - i, a = ROUTE[Math.max(0, i - 1)][e], b = ROUTE[i][e], c = ROUTE[i + 1][e], d = ROUTE[Math.min(n, i + 2)][e]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
  function whalesGo() {
    const t = clamp(deep.whales.t, 0, 1), T = SPK.time; for (let i = 0; i < 3; i++) {
      const w = pod[i], u = 0.06 + t * 0.94 - [0, 0.15, 0.055][i], a = clamp(u, 0, 1), b = clamp(a + 0.012, 0, 1), x = way(a, 0), z = way(a, 2), dx = way(b, 0) - x, dz = way(b, 2) - z, l = Math.hypot(dx, dz) || 1, side = [0, -13, 11 + 3 * Math.sin(T * 0.4)][i], y = way(a, 1) + [0, 1.5, 2.5 + 1.6 * Math.sin(T * 0.6)][i];
      w.x = x + dz / l * side; w.z = z - dx / l * side; w.y = Math.min(y + 0.8 * Math.sin(T * 0.5 + i * 2), SEA - [5.6, 4.9, 2.6][i]); if (l > 0.01 && b > a) w.yaw = Math.atan2(-dx, -dz); w.pitch = 0.06 * Math.sin(T * 0.5 + i * 2 + 1.2); w.roll = i === 2 ? 0.45 * Math.sin(T * 0.45) : 0.10 * Math.sin(T * 0.3 + i); w.size = [46, 40, 17][i]; w.beat = T * [1.15, 1.25, 2.3][i] + i; w.on = u > 0.0 && u < 1.0;
    }
  }

  /* ================================================= drawing ================================================= */
  const mat = new Float32Array(9);
  function beast(Q, G, kind, x, y, z, yaw, pitch, roll_, size, beat, hard) { const c = SPK.cam; basis(mat, yaw, pitch, roll_, size); gl.uniform3f(Q.u('uAt'), x - c[0], y - c[1], z - c[2]); gl.uniformMatrix3fv(Q.u('uBm'), false, mat); gl.uniform4f(Q.u('uBk'), kind, beat, hard, 0); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0); deep.stats.draws++; deep.stats.tris += G.n / 3; }
  const loopAt = (b, a, e) => (e === 0 ? b.at[0] + b.wide[0] * Math.cos(a) + b.wide[0] * 0.16 * Math.cos(a * 2 + 1) : e === 1 ? b.at[1] + b.wide[1] * Math.sin(a * 2 + 0.7) : b.at[2] + b.wide[2] * Math.sin(a) + b.wide[2] * 0.13 * Math.sin(a * 3));
  /* how far something at (x, y, z) has to move aside, so that it does not swim between your eyes and your dragon */
  const away = [0, 0, 0]; function aside(x, y, z, r) { const c = SPK.cam, S = SPK.fly.s, vx = S.x - c[0], vy = S.y + 1.8 - c[1], vz = S.z - c[2], l = vx * vx + vy * vy + vz * vz + 0.01, u = clamp(((x - c[0]) * vx + (y - c[1]) * vy + (z - c[2]) * vz) / l, 0, l < 3000 ? 1 : 0), dx = x - c[0] - vx * u, dy = y - c[1] - vy * u + 1.5, dz = z - c[2] - vz * u, d = Math.hypot(dx, dy, dz) || 0.1, k = d < r ? (r - d) * (1 - 0.35 * d / r) / d : 0; away[0] = dx * k; away[1] = Math.min(dy * k, Math.max(0, SEA - 1.5 - y)); away[2] = dz * k; }
  function drawBeasts(sh) {
    let Q = null; const t = SPK.time;
    for (const b of BEASTS) { if ((b.p || 0) !== deep.place) continue; const a = b.way * (t * b.speed / ((b.wide[0] + b.wide[2]) / 2)) + b.off, x = loopAt(b, a, 0), y = loopAt(b, a, 1), z = loopAt(b, a, 2); if (!near(x, y, z, b.size * 2) || (sh && Math.hypot(x - SPK.fly.s.x, z - SPK.fly.s.z) > 50)) continue; if (!Q) SPK.use(Q = sh ? beastS : beastP), noise(Q, sh); const a2 = a + b.way * 0.05, dx = loopAt(b, a2, 0) - x, dy = loopAt(b, a2, 1) - y, dz = loopAt(b, a2, 2) - z; aside(x, y, z, b.size * 1.7 + 6.5); const a3 = a + b.way * 0.25, turn = wrap(Math.atan2(-(loopAt(b, a3, 0) - x), -(loopAt(b, a3, 2) - z)) - Math.atan2(-dx, -dz)); beast(Q, b.kind ? ray : turtle, b.kind, x + away[0], y + away[1], z + away[2], Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), clamp(turn * 1.6, -0.6, 0.6), b.size, t * b.beat + b.off * 9, 0.8 + 0.2 * Math.sin(t * 0.3 + b.off)); }
    if (deep.whales.shown && !sh && !(deep.place === 1)) for (const w of pod) { if (!w.on || !boxInFrustum(planes, w.x - 24 - SPK.cam[0], w.y - 12 - SPK.cam[1], w.z - 24 - SPK.cam[2], w.x + 24 - SPK.cam[0], w.y + 12 - SPK.cam[1], w.z + 24 - SPK.cam[2])) continue; if (!Q) SPK.use(Q = beastP), noise(Q, sh); beast(Q, whale, 2, w.x, w.y, w.z, w.yaw, w.pitch, w.roll, w.size, w.beat, 1); }
  }
  const noise = (Q, sh) => { if (!sh) SPK.bindNoise(Q, 4); };
  function drawOcto(sh) {
    if (!octoSeen) return; const Q = sh ? octoS : octoP, c = SPK.cam; SPK.use(Q); noise(Q, sh); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, armTex[slot3]); gl.uniform1i(Q.u('uJ'), 1); gl.activeTexture(gl.TEXTURE0); gl.uniform3f(Q.u('uAt'), spot3[0] - c[0], spot3[1] - c[1], spot3[2] - c[2]); gl.uniformMatrix3fv(Q.u('uBm'), false, spin); gl.uniform4f(Q.u('uMood'), moods[0], moods[1], moods[2], moods[3]); gl.uniform4f(Q.u('uLid'), lids[0], lids[1], lids[2], lids[3]); if (!sh) gl.uniform3f(Q.u('uGaze'), gaze[0], gaze[1], gaze[2]);
    gl.bindVertexArray(octoM.vao); gl.drawElements(gl.TRIANGLES, octoM.n, gl.UNSIGNED_SHORT, 0); deep.stats.draws++; deep.stats.tris += octoM.n / 3;
  }
  function drawReef(sh) {
    for (let far = 0; far < 2; far++) {   // (first those close by, with everything; then those further away, plain)
      const Q = sh ? reefS : far ? reefF : reefP, few = half(); if (!sh || !far) { SPK.use(Q); gl.uniform3f(Q.u('uYou'), you[0], you[1], you[2]); if (!sh && !far) { noise(Q, sh); const m = SPK.land.mats(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.alb); gl.uniform1i(Q.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.nrm); gl.uniform1i(Q.u('uN'), 2); gl.activeTexture(gl.TEXTURE0); } }
      for (const k of KINDS) { const l = k.lists[far]; if (!l) continue; const n = sh ? (k.cast ? l.near : 0) : l.n, m = sh || far ? k.low : k.mesh; if (!n) continue; if (k.two) gl.disable(gl.CULL_FACE); gl.uniform4f(Q.u('uHow'), k.sway, few ? k.far * 0.72 : k.far, k === K.arch || k === K.kelp ? 0 : 1, k.two); gl.bindVertexArray((sh || far ? l.plain : l.fine)[slot3]); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); if (k.two) gl.enable(gl.CULL_FACE); deep.stats.draws++; deep.stats.tris += m.n / 3 * n; if (!sh) deep.stats.seen += n; }
    }
  }
  function drawFish() {
    let Q = null; const c = SPK.cam, few = half(); for (const s of SCHOOLS) { if (!s.seen) continue; if (!Q) { SPK.use(Q = fishP); gl.uniform3f(Q.u('uYou'), you[0], you[1], you[2]); gl.uniform3f(Q.u('uTwo'), two[0], two[1], two[2]); gl.disable(gl.CULL_FACE); gl.bindVertexArray(fishM.vao); }
      gl.uniform4f(Q.u('uS0'), s.at[0] - c[0], s.at[1] - c[1], s.at[2] - c[2], s.way); { const g = s === SCHOOLS[5] ? 1 + 0.62 * roomy : 1; gl.uniform4f(Q.u('uS1'), s.wide[0] * g, s.wide[1], s.wide[2] * g, s.long); } gl.uniform4f(Q.u('uS2'), s.thick[0], s.thick[1], s.size, (SPK.time * s.rate * s.way) % TAU); gl.uniform3fv(Q.u('uFa'), s.a); gl.uniform3fv(Q.u('uFb'), s.b); gl.uniform3fv(Q.u('uFc'), s.c); gl.uniform4f(Q.u('uFs'), s.st, s.silver, s.glow, 0); const n = few ? s.n >> 1 : s.n; gl.drawElementsInstanced(gl.TRIANGLES, fishM.n, gl.UNSIGNED_SHORT, 0, n); deep.stats.draws++; deep.stats.tris += fishM.n / 3 * n; }
    if (Q) gl.enable(gl.CULL_FACE);
  }
  function drawTop() {   // before the ground is painted: whatever rises out of the sea is hidden behind the surface and need not be painted at all
    const Q = topP, E = theirs; SPK.use(Q); noise(Q); const n = SPK.land.mats(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, n.nrm); gl.uniform1i(Q.u('uN'), 2); gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(Q.u('uSh'), E.hor || SPK.E.hor); gl.uniform3fv(Q.u('uSz'), E.zen || SPK.E.zen); gl.uniform3fv(Q.u('uSn'), E.sun || SPK.E.sun); gl.uniform3fv(Q.u('uSc'), E.sunCol || SPK.E.sunCol); gl.disable(gl.CULL_FACE); gl.bindVertexArray(topV); gl.drawArrays(gl.TRIANGLES, 0, topV.n); gl.enable(gl.CULL_FACE); deep.stats.draws++;
  }
  deep.draw = function () {
    if (deep.place === 1 && SPK.pass === 'shadow') return;   // (no sun gets into the grotto, so nothing throws a shadow there)
    if (!built || !deep.under) return; const sh = SPK.pass === 'shadow'; if (!sh) { deep.stats.draws = deep.stats.tris = deep.stats.seen = 0; } drawOcto(sh); drawBeasts(sh); drawReef(sh); if (!sh) { drawFish(); if (!deep.place || deep.world.top) drawTop(); } if (deep.world) deep.world.draw(sh); gl.bindVertexArray(null);
  };
  deep.back = function () {
    if (!built) return; SPK.use(farP); gl.uniformMatrix4fv(farP.u('uInv'), false, SPK.invert(SPK.vp)); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(plainV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); deep.stats.draws++;
  };
  deep.clear = function () {
    if (!built) return; const c = SPK.cam; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); let Q = null;
    for (const j of jelly) { if (!j.shown || !near(j.at[0], j.at[1], j.at[2], 6)) continue; if (!Q) { SPK.use(Q = jellyP); noise(Q); gl.bindVertexArray(jellyM.vao); } const x = c[0] - j.at[0], z = c[2] - j.at[2]; basis(mat, Math.atan2(-x, -z), 0.10 * Math.sin(SPK.time * 0.7 + j.k), 0.12 * Math.sin(SPK.time * 0.9 + j.k * 2), 1); gl.uniform3f(Q.u('uAt'), -x, j.at[1] - c[1], -z); gl.uniformMatrix3fv(Q.u('uBm'), false, mat); gl.uniform4f(Q.u('uJm'), j.awake, Math.max(0.08, j.glow), SPK.time * lerp(1.1, 3.0, j.awake) + j.k * 1.7, lerp(1.7, 1.4, j.awake) * j.size); gl.uniform3fv(Q.u('uJc'), JC[j.k % 5]); gl.drawElements(gl.TRIANGLES, jellyM.n, gl.UNSIGNED_SHORT, 0); deep.stats.draws++; deep.stats.tris += jellyM.n / 3; }
    if (deep.world) deep.world.clear(); if (deep.burn > 0.01 && !deep.place) { SPK.use(Q = fireP); noise(Q); const y = LAMP[1] + BOWL; gl.uniform3f(Q.u('uAt'), LAMP[0] - c[0], y - c[1], LAMP[2] - c[2]); gl.uniform3f(Q.u('uRt'), RT[0], 0, RT[2]); gl.uniform2f(Q.u('uFz'), 12.5, 19 * (0.45 + 0.55 * deep.burn)); gl.uniform1f(Q.u('uFp'), clamp(deep.burn * 1.2, 0, 1) * (0.22 + 0.78 * sst(6, 17, Math.hypot(LAMP[0] - c[0], LAMP[2] - c[2])))); gl.bindVertexArray(plainV); gl.drawArrays(gl.TRIANGLES, 0, 6); deep.stats.draws++; }
    if (nDots) { SPK.use(Q = dotP); gl.uniform3fv(Q.u('uRt'), RT); gl.uniform3fv(Q.u('uUp'), UP); gl.bindVertexArray(dotV[slot3]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nDots); deep.stats.draws++; }
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); veil();
  };
  /* foam and bubbles right in front of your eyes, for a moment, whenever the camera goes through the surface */
  function veil() {
    const T = crossIn ? 1.05 : 0.8; if (crossT > T || !built) return; const Q = veilP; SPK.use(Q); noise(Q); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.uniform4f(Q.u('uVl'), crossT / T, crossIn, SPK.vp ? Math.hypot(SPK.vp[1], SPK.vp[5], SPK.vp[9]) / Math.max(0.01, Math.hypot(SPK.vp[0], SPK.vp[4], SPK.vp[8])) : 1.4, 0); const b = 0.35 + 0.65 * day; gl.uniform3f(Q.u('uVc'), 0.45 * b, 0.85 * b, 0.92 * b); gl.bindVertexArray(plainV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  /* one of everything, drawn once very small while the curtain is down: a graphics chip makes a program ready the first time it is used, and that must not be the moment of the first dive */
  function rehearse(samples, eye, at) {
    if (!SPK.land.mats || !SPK.E || !SPK.fly) return; const cam = SPK.cam, yaw = SPK.yaw, pitch = SPK.pitch, S = SPK.fly.s, was = [deep.under, deep.glow, deep.burn, deep.whales.shown, deep.whales.t, crossT, SPK.casters]; if (octo.yaw === null) octo.yaw = 0;
    force = true; SPK.look(eye || [60, 21, 186], at || [60, 12, 210], 55, 1.4, 0); deep.under = 1; deep.glow = 0.4; deep.burn = 1; deep.whales.shown = true; deep.whales.t = 0.5; crossT = 0.1; sea.on = 1; if (S) { free(BUBBLE, 0, 60, 18, 192, 0, 0, 0, 1, 0.1, 0.3); deep.light(SPK.E); deep.ready(0); SPK.shadowAim([60, 15, 200], 38, 1024); SPK.casters = [deep.draw]; SPK.shadowPass((SPK.Q && SPK.Q.shadow) || 1024); SPK.begin(72, 48, SPK.noSmooth ? 0 : samples); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); deep.draw(); SPK.land.bed(); deep.back(); deep.clear(); deep.under = 0; crossT = 0.1; if (!eye) deep.over(); }
    force = false; [deep.under, deep.glow, deep.burn, deep.whales.shown, deep.whales.t, crossT, SPK.casters] = was; back_(); LIFE.fill(0); AGE.fill(0); octo.yaw = null; sea.on = 0; SPK.cam = cam; SPK.yaw = yaw; SPK.pitch = pitch; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /* what a3.js (the grotto, the whale road) builds with */
  deep.make = { Pile, tube, lathe, ball, ribbon, single, shape, layout, basis, lumpy, MAKE, KINDS, K, SCHOOLS, BEASTS, POINT, DEPTH_FS, HUES, GLOWS, STONES, GREENS, pod, free, near, rehearse, turtleMesh, beast, noise, spot3, spin, basisPt, C, lamps2, get beastP() { return beastP; }, get beastS() { return beastS; }, BUBBLE, SPECK, CRYSTAL, SOFT, FOAM, RING, planes, octoYaw: () => octo.yaw };
  let overAt = -1, hung = false; deep.over = function () { if (!deep.under && SPK.place === 'bay' && overAt !== SPK.time) { overAt = SPK.time; veil(); } };   // (last of all when the camera is above the water: the water runs off as you leap out. It hangs itself behind the sky's own last layer; calling it as well does no harm)
  function hang() { const s = SPK.sky; if (hung || !s || !s.over) return; hung = true; const was = s.over; s.over = function () { was.apply(s, arguments); deep.over(); }; }
})();
