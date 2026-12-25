/* ===== The solid things of the two missions: the great lamps, the perch, the nest and its net, a guard's lantern, the burning
   branch, the crack in the mountain and the two armies far away. Every shape is made here once, while the page loads, and handed over
   once. What moves later (a net that slips, a crack that opens) is bent into place by the graphics chip from a few numbers ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, PI2 = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const BOWL = 13.2, PERCH = 0.5, NEST = 0.7, RIM = 1.15, KX = 2.36, KY = RIM + 0.12, GRAIN = 4.4;   // foot of a lamp's flame; the top of a perch; the straw in a nest, and its rim; where the net's knots are; blocks for one picture of rock
  const list = [], things = SPK.things = { list, BOWL, PERCH, NEST, LIP: [3.05, 13.66], stats: { draws: 0, tris: 0, meshes: {} } };

  /* ================================================= making shapes ================================================= */
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, some = (a, b) => a + (b - a) * rnd();
  const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const lump = (x, y, z) => {   // soft noise in space, 0..1
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), q = (i, j, k) => hash(X + i, Y + j, Z + k);
    return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w);
  };
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  /* a smooth line through some points; t 0..1 along it */
  const along = (P, t) => { const m = P.length - 1, x = clamp(t, 0, 1) * m, i = Math.min(m - 1, Math.floor(x)), g = k => P[clamp(k, 0, m)]; return P[0].map((_, k) => cr(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], x - i)); };

  /* what a point is made of */
  const STONE = 0, SIGNS = 1, BLOCKS = 2, COAL = 3, WOOD = 4, STRAW = 5, ROPE = 6, CORD = 7, IRON = 8, GLASS = 9, ICE = 10, DEEP = 11;
  /* a pile of points and triangles. A point carries: its place, its normal and shade, colour and stuff, four weights (k) and four numbers for the pattern on it (u) */
  function Pile() { this.p = []; this.n = []; this.t = []; this.k = []; this.u = []; this.s = []; this.i = []; this.c = 0; }
  Pile.prototype.pt = function (p, m, c, u, k) { this.p.push(p[0], p[1], p[2]); this.n.push(0, 1, 0); this.t.push(Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2]), m); this.u.push(u[0], u[1], u[2] || 0, u[3] || 0); if (k) this.k.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0); else this.k.push(0, 0, 0, 0); this.s.push(1); return this.c++; };
  /* a cloth of points; seen from outside, u runs to the right and v upwards */
  Pile.prototype.sheet = function (nu, nv, f, all) {
    const k = this.c, P = this.p, W = nu + 1, near = (a, b) => !all && Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) f(i / nu, j / nv, i, j);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * W + i, b = a + 1, c = a + W, d = c + 1; if (!near(a, b) && !near(b, d)) this.i.push(a, b, d); if (!near(a, c) && !near(c, d)) this.i.push(a, d, c); }
  };
  /* normals: every triangle pulls as strongly as it is big, so flat faces stay flat and small bevels turn soft. Points in the same place share one */
  Pile.prototype.smooth = function (k0, i0) {
    const P = this.p, N = this.n, I = this.i, same = new Map(), to = [];
    for (let k = k0; k < this.c; k++) { const key = Math.round(P[k * 3] * 2000) + '_' + Math.round(P[k * 3 + 1] * 2000) + '_' + Math.round(P[k * 3 + 2] * 2000), q = same.get(key); if (q === undefined) same.set(key, k); to.push(q === undefined ? k : q); N[k * 3] = N[k * 3 + 1] = N[k * 3 + 2] = 0; }
    for (let i = i0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { const q = to[I[i + e] - k0] * 3; N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
    for (let k = k0; k < this.c; k++) { const q = to[k - k0] * 3, o = k * 3; if (q === o) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; N[q] /= l; N[q + 1] /= l; N[q + 2] /= l; } else { N[o] = N[q]; N[o + 1] = N[q + 1]; N[o + 2] = N[q + 2]; } }
  };
  /* old stone is never quite even: every point is pushed in or out a little */
  Pile.prototype.wear = function (k0, i0, deep, size) { this.smooth(k0, i0); for (let k = k0; k < this.c; k++) { const o = k * 3, x = this.p[o], y = this.p[o + 1], z = this.p[o + 2], d = deep * (lump(x / size + 9, y / size, z / size) + 0.5 * lump(x / size * 2.3, y / size * 2.3 + 5, z / size * 2.3) - 0.75); for (let e = 0; e < 3; e++) this.p[o + e] += this.n[o + e] * d; } this.smooth(k0, i0); };
  /* a shape turned on a wheel. prof: [radius, height, how worn its edge is] from the bottom up, over the lip and down again inside.
     o: { n: sides, m, c, k(a, r, y, j): weights, bend(a, r, y, e, j): [r, y], turn(y): twist, rep: how often the grain goes round, uv(u, r, y, j): two more pattern numbers, tint(a, y), s(a, y): colour and shade of its own, hex: six flat sides, wear, size } */
  function lathe(M, prof, o) {
    const k0 = M.c, i0 = M.i.length, big = Math.max(...prof.map(p => p[0])), rep = o.rep || Math.max(1, Math.round(big * PI2 / GRAIN)); let L = 0; const len = prof.map((p, j) => (j ? (L += Math.hypot(p[0] - prof[j - 1][0], p[1] - prof[j - 1][1])) : 0));
    M.sheet(o.n, prof.length - 1, (u, v, i, j) => { const [r0, y0, e = 0] = prof[j], a0 = o.hex ? ((i >> 1) % 6) / 6 * PI2 + (i & 1 ? o.hex : -o.hex) : (i % o.n) / o.n * PI2, [r, y] = o.bend ? o.bend(a0, r0, y0, e, j) : [r0, y0], a = a0 + (o.turn ? o.turn(y0) : 0) + (o.off || 0), x = o.uv ? o.uv(u, r0, y0, j) : [0, 0], w = (1 + 0.55 * e) * (o.tint ? o.tint(a0, y0) : 1); M.pt([Math.sin(a) * r, y, Math.cos(a) * r], o.m || STONE, o.c.map(q => q * w), [u * rep, len[j] / GRAIN, x[0], x[1]], o.k && o.k(a, r0, y0, j)); if (o.s) M.s[M.c - 1] = o.s(a0, y0); });
    if (o.wear) M.wear(k0, i0, o.wear, o.size || 0.9); else M.smooth(k0, i0);
  }
  /* a tube along points. o: { r(t): thickness or [across, thick], n: sides, m, c(t) or c, k(t), out: the way its back faces, shape(a, t): bends the round, uv: [round, along], cap: rounded ends (0 none, 1 the end, 2 both), blunt: a plainer end, rope: true (keeps the middle line and the thickness apart, so that it can be bent later) } */
  function tube(M, pts, o) {
    const n = pts.length - 1, k0 = M.c, i0 = M.i.length, rows = []; let up = o.out || [0, 1, 0], L = 0; const col = t => (typeof o.c === 'function' ? o.c(t) : o.c), rad = t => { const r = o.r(t); return r.length ? r : [r, r]; }, U = o.uv || [1, 1 / GRAIN];
    for (let j = 0; j <= n; j++) { const d = v3.norm(v3.sub(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)])), s2 = v3.norm(v3.sub(up, v3.mul(d, v3.dot(up, d)))), s1 = v3.cross(d, s2); if (j) L += v3.len(v3.sub(pts[j], pts[j - 1])); rows.push({ c: pts[j], d, s1, s2, L, t: j / n, q: 1 }); up = s2; }
    if (o.cap) { const f = (row, s, h, q) => Object.assign({}, row, { c: v3.add(row.c, v3.mul(row.d, s * h * rad(row.t)[0])), q, L: row.L + s * h * rad(row.t)[0] }), a = rows[0], b = rows[n]; if (o.cap > 1) rows.unshift(f(a, -1, 0.55, 0), f(a, -1, 0.42, 0.68)); if (o.blunt) rows.push(f(b, 1, 0.30, 0)); else rows.push(f(b, 1, 0.42, 0.68), f(b, 1, 0.55, 0)); }
    M.sheet(o.n, rows.length - 1, (u, v, i, j) => {
      const w = rows[j], a = (i % o.n) / o.n * PI2, [rx, ry] = rad(w.t), q = (o.shape ? o.shape(a, w.t) : 1) * w.q, x = Math.sin(a) * rx * q, y = Math.cos(a) * ry * q, off = v3.add(v3.mul(w.s1, x), v3.mul(w.s2, y)), k = o.k && o.k(w.t, a, w.c);
      if (o.rope) { const c = M.pt(w.c, o.m, col(w.t), [u, w.L, rx, o.sag ? o.sag(w.t) : 0], k), d = v3.norm(v3.add(off, v3.mul(w.d, (1 - w.q) * (w.t < 0.5 ? -1 : 1) * rx))); M.n[c * 3] = d[0]; M.n[c * 3 + 1] = d[1]; M.n[c * 3 + 2] = d[2]; } else M.pt(v3.add(w.c, off), o.m, col(w.t), o.pat ? o.pat(u, w.t, a, w.L) : [u * U[0], w.L * U[1], 0, 0], k); }, o.rope);
    if (!o.rope) { if (o.wear) M.wear(k0, i0, o.wear, o.size || 0.5); else M.smooth(k0, i0); }
  }
  /* a flat stone: its outline seen from above (going round to the right as seen from outside), and [how far in, how high] from the bottom up */
  function slab(M, poly, prof, o) {
    const n = poly.length, k0 = M.c, i0 = M.i.length, c = poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), tip = o.tip || (() => 0), round = [0], off = some(0, 1); for (let i = 1; i <= n; i++) round.push(round[i - 1] + Math.hypot(poly[i % n][0] - poly[i - 1][0], poly[i % n][1] - poly[i - 1][1]));
    M.sheet(n, prof.length, (u, v, i, j) => { const p = poly[i % n], q = prof[Math.min(j, prof.length - 1)], d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, s = j === prof.length ? 0 : Math.max(0, 1 - q[0] / d), x = c[0] + (p[0] - c[0]) * s, z = c[1] + (p[1] - c[1]) * s, y = q[1] + tip(x, z), e = 1 + 0.5 * (q[2] || 0), side = q[1] < prof[prof.length - 1][1] - 0.09; M.pt([x, y, z], o.m || STONE, o.c.map(w => w * e), side ? [round[i] / GRAIN + off, y / GRAIN + off * 0.7] : [x / GRAIN + off, z / GRAIN], o.k); });
    if (o.wear) M.wear(k0, i0, o.wear, o.size || 0.9); else M.smooth(k0, i0);
  }
  /* a loose stone */
  function pebble(M, at, r, o) { const k0 = M.c, i0 = M.i.length, s = some(0, 99); M.sheet(6, 4, (u, v, i, j) => { const a = (i % 6) / 6 * PI2, b = (v - 0.5) * Math.PI, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], q = r * (0.62 + 0.75 * lump(d[0] * 1.4 + s, d[1] * 1.4, d[2] * 1.4)); M.pt([at[0] + d[0] * q, at[1] + d[1] * q * 0.74, at[2] + d[2] * q], o.m || STONE, o.c, [u * 0.6, v * 0.4, 0, 0], o.k); }); M.smooth(k0, i0); }
  /* how much light finds its way to each point past the rest of the thing: solid parts are marked in a box of little cells, then every point looks out in 26 directions until it meets one */
  function shade(M, cell, steps, dark, floor) {
    const P = M.p, N = M.n, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const e = i % 3; if (P[i] < lo[e]) lo[e] = P[i]; if (P[i] > hi[e]) hi[e] = P[i]; }
    const D = [0, 1, 2].map(e => Math.ceil((hi[e] - lo[e]) / cell) + 3), G = new Uint8Array(D[0] * D[1] * D[2]), at = (x, y, z) => { const i = Math.floor((x - lo[0]) / cell) + 1, j = Math.floor((y - lo[1]) / cell) + 1, k = Math.floor((z - lo[2]) / cell) + 1; return i < 0 || j < 0 || k < 0 || i >= D[0] || j >= D[1] || k >= D[2] ? -1 : (k * D[1] + j) * D[0] + i; };
    for (let i = 0; i < M.i.length; i += 3) { const a = M.i[i] * 3, b = M.i[i + 1] * 3, c = M.i[i + 2] * 3, l = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[b] - P[c], P[b + 1] - P[c + 1], P[b + 2] - P[c + 2])), m = Math.max(1, Math.ceil(l / cell * 1.5)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const p = u / m, q = v / m, r = 1 - p - q, g = at(P[a] * r + P[b] * p + P[c] * q, P[a + 1] * r + P[b + 1] * p + P[c + 1] * q, P[a + 2] * r + P[b + 2] * p + P[c + 2] * q); if (g >= 0) G[g] = 1; } }
    const dirs = []; for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, s = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * s, y, Math.sin(a) * s]); }
    for (let k = 0; k < M.c; k++) { const o = k * 3, nx = N[o], ny = N[o + 1], nz = N[o + 2], x = P[o] + nx * cell * 1.3, y = P[o + 1] + ny * cell * 1.3, z = P[o + 2] + nz * cell * 1.3; let sum = 0, all = 0; for (const d of dirs) { const w = d[0] * nx + d[1] * ny + d[2] * nz; if (w < 0.1) continue; all += w; for (let s = 1; s <= steps; s++) { const t = s * cell, py = y + d[1] * t, g = at(x + d[0] * t, py, z + d[2] * t); if ((g >= 0 && G[g]) || (floor !== undefined && py < floor)) { sum += w * (1 - (s - 1) / steps); break; } } } M.s[k] *= clamp(1 - dark * sum / (all || 1), 0.05, 1); }
  }

  /* ============================================= handing the shapes over ============================================= */
  const ST = 40, kinds = {};
  function pack(M) { const b = new ArrayBuffer(M.c * ST), F = new Float32Array(b), I8 = new Int8Array(b), U8 = new Uint8Array(b), by = x => Math.round(clamp(x, 0, 1) * 255); for (let k = 0; k < M.c; k++) { const o = k * ST, f = o / 4; for (let e = 0; e < 3; e++) { F[f + e] = M.p[k * 3 + e]; I8[o + 12 + e] = Math.round(M.n[k * 3 + e] * 127); U8[o + 16 + e] = by(M.t[k * 4 + e]); } I8[o + 15] = Math.round(clamp(M.s[k], 0, 1) * 127); U8[o + 19] = M.t[k * 4 + 3]; for (let e = 0; e < 4; e++) { U8[o + 20 + e] = by(M.k[k * 4 + e]); F[f + 6 + e] = M.u[k * 4 + e]; } } return b; }
  function toGpu(M, name) {
    if (M.c > 65535) throw new Error('too many points'); const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, pack(M), gl.STATIC_DRAW);
    const on = (l, n, t, nrm, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nrm, ST, off); }; on(0, 3, gl.FLOAT, false, 0); on(1, 4, gl.BYTE, true, 12); on(2, 4, gl.UNSIGNED_BYTE, true, 16); on(3, 4, gl.UNSIGNED_BYTE, true, 20); on(4, 4, gl.FLOAT, false, 24);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(M.i), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); things.stats.meshes[name] = M.i.length / 3; return { vao, vb, n: M.i.length, pile: M };
  }

  /* ================================================= the great lamp ================================================= */
  const GREY = [0.094, 0.104, 0.120], PALE = [0.128, 0.136, 0.147], HORN = [0.235, 0.226, 0.206];
  const shaftR = y => 1.08 + 0.30 * Math.pow(Math.abs(y - 6.3) / 4.2, 2), TURN = y => 2.1 * sst(1.0, 10.6, y);
  function lampMesh(q) {   // q: 1 for close by, 0 a plain one for far away
    const M = new Pile(), pick = (P, drop) => (q ? P : P.filter((_, j) => !drop.includes(j))), at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    /* the foot: three steps of fitted blocks, eight-sided and rounded by the weather. The lowest goes deep, because the ground is never level */
    const oct = (a, s) => { const c = Math.PI / 4, d = (((a + s) % c) + c) % c - c / 2; return lerp(1, 0.955 / Math.cos(d), 0.62); };
    const step = (r, y0, y1, s, stones, id) => lathe(M, id ? pick([[r + 0.03, y0], [r, y1 - 0.22], [r - 0.05, y1 - 0.09, 0.7], [r - 0.17, y1 - 0.01, 0.7], [r - 0.42, y1 + 0.02, 0.1], [r - 1.1, y1 + 0.05]], [2, 4]) : pick([[r + 0.55, y0], [r + 0.32, -3.2], [r + 0.12, -1.5], [r, y1 - 0.22], [r - 0.06, y1 - 0.08, 0.7], [r - 0.2, y1, 0.7], [r - 0.45, y1 + 0.03, 0.1], [r - 1.2, y1 + 0.06]], [1, 2, 4, 6]),
      { n: q ? 40 : 16, m: BLOCKS, c: GREY, uv: (u, r0, y) => [u * stones + s * 3, y > 0 ? 0.5 : 0.5 + y / 1.5], wear: q ? 0.13 : 0, size: 0.8, bend: (a, r0, y, e) => { const c = e ? Math.max(0, lump(a * 2.6 + id * 7, id, 3) - 0.60) * 1.5 : 0; return [r0 * oct(a, s) - c * 0.9, y - c * 0.75]; } });
    step(3.80, -5.6, 0.46, 0, 11, 0); step(3.02, 0.3, 1.18, 0.35, 9, 1); step(2.34, 1.0, 1.86, 0.1, 7, 2);
    lathe(M, pick([[1.86, 1.7], [2.02, 1.90], [2.05, 2.10], [1.94, 2.32, 0.4], [1.70, 2.44, 0.3], [1.36, 2.48]], [1, 3]), { n: q ? 32 : 12, c: PALE, wear: q ? 0.07 : 0 });
    /* the shaft: six thick strands wound round one another */
    const ys = q ? 21 : 7, sp = [], fold = (a, n) => Math.pow(Math.abs(Math.sin(a * n / 2)), 0.62); for (let j = 0; j <= ys; j++) { const y = 2.2 + 7.6 * j / ys; sp.push([shaftR(y), y]); }
    lathe(M, sp, { n: q ? 36 : 12, c: GREY, rep: 2, turn: TURN, wear: q ? 0.05 : 0, size: 0.7, bend: (a, r, y) => [r * (0.77 + 0.28 * fold(a, 6)), y], tint: a => 0.62 + 0.62 * fold(a, 6), k: () => [0, 0, 0.45], s: a => 0.30 + 0.70 * Math.pow(fold(a, 6), 0.9) });
    /* carved collars with the seven signs */
    const band = (y0, y1, r, c) => lathe(M, pick([[r - 0.14, y0 - 0.05], [r + 0.06, y0], [r + 0.15, y0 + 0.08, 0.6], [r + 0.17, y0 + 0.19], [r + 0.17, y1 - 0.19], [r + 0.15, y1 - 0.08, 0.6], [r + 0.06, y1], [r - 0.14, y1 + 0.05]], [1, 2, 5, 6]), { n: q ? 28 : 10, m: SIGNS, c: PALE, turn: () => TURN((y0 + y1) / 2), uv: (u, r0, y) => [u * 7, (y - y0 - 0.14) / (y1 - y0 - 0.28)], wear: q ? 0.03 : 0 });
    band(2.50, 3.72, shaftR(3.1) * 1.03); band(5.55, 6.72, 1.12); band(8.30, 9.50, shaftR(8.9) * 1.03);
    /* the wrist, and the bowl: petals outside, a lip with signs, black inside */
    lathe(M, pick([[1.10, 9.40], [1.40, 9.52, 0.3], [1.52, 9.72, 0.4], [1.46, 9.95, 0.2], [1.20, 10.16]], [1, 3]), { n: q ? 28 : 10, c: PALE, wear: q ? 0.04 : 0 });
    lathe(M, pick([[0.8, 10.12], [1.24, 10.28], [1.84, 10.64], [2.40, 11.22], [2.80, 11.92], [3.02, 12.62]], [1, 3]), { n: q ? 50 : 20, c: GREY, turn: () => TURN(10.2), k: (a, r, y) => [sst(11.8, 13.6, y) * 0.7, 0, 0.8], bend: (a, r, y) => { const k = 0.13 * sst(10.0, 10.9, y); return [r * (1 - k * (1 - fold(a, 10))), y + 0.10 * fold(a, 10) * sst(12.0, 12.6, y)]; }, tint: a => 0.66 + 0.62 * fold(a, 10), s: a => 0.36 + 0.64 * Math.pow(fold(a, 10), 0.8), wear: q ? 0.02 : 0 });
    const lip = pick([[2.40, 12.52], [3.05, 12.54], [3.16, 12.64, 0.5], [3.20, 12.78], [3.23, 13.42], [3.19, 13.57, 0.6], [3.03, 13.68, 0.6], [2.84, 13.64, 0.2], [2.70, 13.42], [2.50, 12.9], [2.1, 12.4]], [1, 3, 6, 9]), inside = lip.findIndex(p => p[0] === 2.84);
    lathe(M, lip, { n: q ? 40 : 18, m: SIGNS, c: PALE, turn: () => TURN(10.2), k: (a, r, y, j) => [j >= inside ? 1 : 0.20 + 0.40 * sst(13.2, 13.7, y), j >= inside ? 1 : 0.10], uv: (u, r, y, j) => [u * 21, j >= inside - 1 ? 1.4 : (y - 12.66) / 0.88], bend: (a, r, y) => [r, y - Math.max(0, lump(a * 1.9 + 2.2, 4, 8) - 0.70) * 2.6 * sst(12.9, 13.6, y)], wear: q ? 0.03 : 0 });
    /* icicles under the lip. They melt as soon as the lamp gets warm: the chip draws them up into the stone */
    seed = 63; for (let k = 0; k < (q ? 24 : 0); k++) { const a = k / 24 * PI2 + some(-0.17, 0.17), r = some(2.84, 2.98), l = some(0.26, 0.62) + (k % 3 ? 0 : 0.50), w = 0.065 + l * 0.075; tube(M, [at(a, r, 12.60), at(a, r + 0.01, 12.56 - l * 0.42), at(a, r, 12.54 - l)], { n: 5, m: ICE, c: [0.30, 0.44, 0.58], out: at(a, 1, 0), r: t => w * (1 - t) + 0.004, pat: () => [0, 0, 12.60, 0] }); }
    /* four great claws, each a toe with knuckles and a talon, reach up from the wrist and hold the bowl */
    const PATH = [[0.70, 9.62], [1.48, 9.98], [2.28, 10.46], [3.00, 11.28], [3.40, 12.24], [3.50, 13.10]], TAL = [[3.44, 12.70], [3.58, 13.45], [3.55, 14.20], [3.28, 14.92], [2.80, 15.45]], swing = t => TURN(10.2) + 0.28 * t, bump = (t, w) => Math.exp(-Math.pow((t - w) / 0.070, 2));
    for (let c = 0; c < 4; c++) {
      const a0 = (c + 0.5) / 4 * PI2, m = q ? 14 : 5, nt = q ? 7 : 3, pts = [], tal = [], put = ([r, y], t) => at(a0 + swing(t), r, y), back = at(a0 + swing(0.4), 1, -0.6); for (let j = 0; j <= m; j++) pts.push(put(along(PATH, j / m), j / m * 0.72)); for (let j = 0; j <= nt; j++) tal.push(put(along(TAL, j / nt), 0.70 + 0.30 * j / nt));
      tube(M, pts, { n: q ? 12 : 5, m: STONE, c: t => v3.mul(GREY, 1.12 + 0.40 * (bump(t, 0.40) + bump(t, 0.73))), out: back, cap: q, r: t => { const k = 0.53 * (1 - 0.10 * t) * (1 + 0.24 * bump(t, 0.40) + 0.26 * bump(t, 0.73) - 0.08 * bump(t, 0.57) + 0.06 * bump(t, 1.0)); return [k * 1.02, k * 0.95]; }, shape: a => 1 + 0.10 * Math.pow(Math.max(0, Math.cos(a)), 3), k: (t, a, p) => [sst(12.2, 13.8, p[1]) * 0.5, sst(12.6, 13.8, p[1]) * (0.5 - 0.5 * Math.cos(a))], pat: (u, t, a, L) => [u * 1, L / GRAIN, t * 11 + 0.55 * Math.cos(a), sst(-0.1, 0.65, Math.cos(a))], wear: q ? 0.025 : 0 });
      tube(M, tal, { n: q ? 9 : 5, m: STONE, c: t => v3.mul(HORN, lerp(0.62, 1.25, t)), out: at(a0 + swing(0.8), 1, 0), r: t => { const k = 0.40 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), 0.8) + 0.012; return [k * 0.84, k]; }, k: (t, a) => [0.15, lerp(0.35, 1, 0.5 - 0.5 * Math.cos(a)), 0.8], uv: [1, 0.12] });
    }
    /* what burnt in it: a bed of coals and charred logs leaning together */
    lathe(M, q ? [[2.62, 12.55], [2.35, 12.78], [1.7, 12.98], [0.9, 13.12], [0.0, 13.16]] : [[2.62, 12.6], [0, 13.6]], { n: q ? 18 : 8, m: COAL, c: [0.0085, 0.0078, 0.0075], rep: 3, k: () => [1, 1], wear: q ? 0.20 : 0, size: 0.42 });
    seed = 77; for (let k = 0; k < (q ? 15 : 0); k++) { const a = k * 2.4, r = 0.35 + 2.0 * Math.sqrt((k + 0.5) / 15); pebble(M, at(a, r, 13.12 - 0.09 * r * r + 0.05), some(0.26, 0.42), { m: COAL, c: v3.mul([0.010, 0.009, 0.0085], some(0.7, 1.8)), k: [1, 1] }); }
    for (let k = 0; k < (q ? 7 : 0); k++) { const a = k / 7 * PI2 + some(-0.2, 0.2), b = a + Math.PI + some(-0.5, 0.5), r = some(0.17, 0.27), A = at(a, some(2.2, 2.55), 12.95 + some(0, 0.15)), B = at(b, some(0.3, 0.8), some(13.85, 14.45)), mid = v3.add(v3.mix(A, B, 0.5), [some(-0.12, 0.12), some(-0.1, 0.1), some(-0.12, 0.12)]); tube(M, [0, 0.25, 0.5, 0.75, 1].map(t => along([A, mid, B], t)), { n: 7, m: COAL, c: [0.013, 0.0105, 0.0095], r: t => r * (1 - 0.25 * t), k: () => [1, 1], uv: [1, 0.6], cap: 2, wear: 0.07, size: 0.3 }); }
    shade(M, q ? 0.24 : 0.4, q ? 9 : 6, 0.95); return M;
  }

  /* ================================================= perch and nest ================================================= */
  const OLD = [0.128, 0.121, 0.106];
  function perchMesh() {   // made for a radius of 5, with its upper side at height 0; lifted by PERCH at the end
    const M = new Pile(); seed = 4711; const G = 0.045, tilt = (a, k) => { const x = Math.sin(a) * k, z = Math.cos(a) * k; return (px, pz) => px * x + pz * z; };
    const ring = (r, n, w) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * PI2, q = r * (1 + (lump(Math.sin(a) * 2 + 7, Math.cos(a) * 2, w) - 0.5) * 0.16); p.push([Math.sin(a) * q, Math.cos(a) * q]); } return p; };
    slab(M, ring(1.72, 14, 1), [[0.02, -0.7], [0, -0.12], [0.05, -0.03, 0.8], [0.16, 0.02, 0.5], [0.22, 0.03]], { c: v3.mul(OLD, 1.12) }); lathe(M, [[1.60, 0.00], [1.52, 0.045], [0.72, 0.055], [0.66, 0.02]], { n: 24, m: SIGNS, c: v3.mul(OLD, 1.2), uv: (u, r) => [u * 7, (1.52 - r) / 0.80] });   // (the signs stand upright for somebody who looks in from outside)
     slab(M, ring(0.70, 12, 2), [[0.02, 0.0], [0.05, 0.045, 0.4], [0.13, 0.06], [0.3, 0.062]], { c: v3.mul(OLD, 1.1) });
    const N = 9, LONG = [4.95, 5.05, 4.2, 4.9, 5.1, 4.75, 5.0, 3.5, 4.9], SINK = [0, 0.02, -0.10, 0.03, 0, -0.03, 0.05, -0.22, -0.02];
    for (let k = 0; k < N; k++) {
      const a0 = (k + 0.12 * (lump(k, 3, 3) - 0.5)) / N * PI2, a1 = (k + 1 + 0.12 * (lump((k + 1) % N, 3, 3) - 0.5)) / N * PI2, R = LONG[k], poly = [], at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], g = r => G / r;
      for (let i = 0; i <= 5; i++) { const t = i / 5, a = lerp(a0 + g(R), a1 - g(R), t), c = (i === 0 || i === 5 ? 0.06 : 0) + Math.max(0, lump(a * 3.1, k, 5) - 0.55) * (R < 4.5 ? 1.9 : 0.8); poly.push(at(a, R - c)); }
      poly.push(at(a1 - g(3.4), 3.4)); for (let i = 0; i <= 2; i++) poly.push(at(lerp(a1 - g(1.8), a0 + g(1.8), i / 2), 1.80)); poly.push(at(a0 + g(3.4), 3.4));
      slab(M, poly, [[0.02, -0.72], [0, -0.14], [0.05, -0.04, 0.8], [0.17, 0.01, 0.5], [0.55, 0.02]], { c: v3.mul(OLD, some(0.86, 1.14)), tip: ((t, s) => (x, z) => t(x, z) + s)(tilt(some(0, 6), 0.012), SINK[k]), wear: 0.07, size: 0.7 });
    }
    /* below: rings of fitted blocks, each a little smaller, down into the rock */
    const ringOf = (r, y0, y1, n, s) => lathe(M, [[r - 0.55, y0 - 0.1], [r - 0.12, y0], [r, y0 + 0.14, 0.4], [r + 0.03, y1 - 0.16], [r - 0.05, y1 - 0.03, 0.7], [r - 0.5, y1]], { n: 22, m: BLOCKS, c: v3.mul(OLD, 0.9), uv: (u, r0, y) => [u * n + s, 0.5], wear: 0.16, size: 0.7 });
    lathe(M, [[1.5, -6.2], [2.5, -4.4], [3.0, -2.6]], { n: 14, c: v3.mul(OLD, 0.7), wear: 0.3 }); ringOf(3.25, -3.1, -2.05, 9, 0.3); ringOf(3.85, -2.1, -1.35, 11, 0); ringOf(4.42, -1.4, -0.68, 13, 0.6);
    /* what is left of a low wall along the edge, and some rubble */
    for (let k = 0; k < 4; k++) { const a = 2.55 + k * 0.36, w = 0.165, h = [0.62, 0.78, 0.5, 0.24][k], p = []; for (let i = 0; i <= 3; i++) p.push([Math.sin(a - w + 2 * w * i / 3) * 4.86, Math.cos(a - w + 2 * w * i / 3) * 4.86]); for (let i = 3; i >= 0; i--) p.push([Math.sin(a - w + 2 * w * i / 3) * 4.18, Math.cos(a - w + 2 * w * i / 3) * 4.18]); slab(M, p, [[0, -0.1], [0, h - 0.13], [0.05, h - 0.04, 0.8], [0.15, h, 0.6], [0.3, h + 0.01]], { c: v3.mul(OLD, some(1.0, 1.25)), wear: 0.12, size: 0.5 }); }
    for (const [a, r, s] of [[3.98, 4.45, 0.30], [4.2, 4.1, 0.19], [2.3, 4.3, 0.24], [5.25, 3.9, 0.22], [5.4, 3.55, 0.13], [1.2, 4.6, 0.16]]) pebble(M, [Math.sin(a) * r, s * 0.3, Math.cos(a) * r], s, { c: v3.mul(OLD, 1.05) });
    for (let k = 0; k < M.c; k++) M.p[k * 3 + 1] += PERCH; shade(M, 0.2, 8, 0.9); return M;
  }
  function nestMesh() {
    const M = new Pile(); seed = 90210; const BARK = [[0.082, 0.050, 0.028], [0.110, 0.073, 0.045], [0.060, 0.041, 0.029], [0.125, 0.090, 0.058], [0.098, 0.058, 0.030], [0.075, 0.062, 0.050]], GOLD = [[0.40, 0.275, 0.085], [0.50, 0.365, 0.140], [0.31, 0.20, 0.060], [0.56, 0.44, 0.20]];
    /* the body: a dark tangle outside, straw inside */
    lathe(M, [[2.2, -0.55], [2.62, -0.35], [2.86, 0.1], [2.88, 0.55], [2.80, 0.92], [2.62, RIM - 0.04]], { n: 24, m: WOOD, c: [0.020, 0.013, 0.008], rep: 5, wear: 0.25, size: 0.5 });
    lathe(M, [[2.76, RIM - 0.20], [2.58, RIM - 0.04], [2.36, 0.98], [2.02, 0.84], [1.45, NEST + 0.04], [0.7, NEST - 0.03], [0, NEST - 0.04]], { n: 22, m: STRAW, c: [0.30, 0.200, 0.060], k: () => [0, 1], rep: 5, wear: 0.20, size: 0.45 });
    /* a branch that touches the ring in its middle; one end is tucked in, the other sticks out */
    const branch = (a, r, y, l, th, tilt, out, bend, col) => { const R = [Math.sin(a), 0, Math.cos(a)], D = v3.norm([Math.cos(a) * Math.cos(tilt) + R[0] * out, Math.sin(tilt), -Math.sin(a) * Math.cos(tilt) + R[2] * out]), pts = []; for (let i = 0; i <= 3; i++) { const t = i / 3 - 0.5, q = t * t * 4; pts.push([R[0] * (r - q * bend) + D[0] * l * t + some(-0.04, 0.04), y + D[1] * l * t + some(-0.05, 0.05), R[2] * (r - q * bend) + D[2] * l * t + some(-0.04, 0.04)]); } tube(M, pts, { n: 5, m: WOOD, c: col, r: t => th * (1.12 - 0.55 * t), uv: [1, 0.5], cap: 1, blunt: 1 }); };
    for (let k = 0; k < 70; k++) { const lay = (k + 0.5) / 70, y = lerp(-0.34, 0.98, lay), swell = 1 - 0.30 * Math.pow(Math.abs(y - 0.45) / 1.0, 2), s = rnd() < 0.5 ? 1 : -1; branch(k * 2.39996 + some(-0.2, 0.2), 2.98 * swell + some(0, 0.22), y, some(1.9, 3.6), some(0.070, 0.135), s * some(0.02, 0.42), some(-0.14, 0.20), some(0.05, 0.32), BARK[k % 6]); }
    for (let k = 0; k < 24; k++) { const s = rnd() < 0.5 ? 1 : -1; branch(k / 24 * PI2 + some(-0.1, 0.1), some(2.60, 2.95), RIM + some(-0.10, 0.14), some(1.7, 2.9), some(0.060, 0.110), s * some(0, 0.20), some(-0.16, 0.18), some(0.10, 0.40), BARK[(k * 5) % 6]); }
    for (let k = 0; k < 15; k++) { const a = k / 15 * PI2 + some(-0.2, 0.2), y = some(0.1, RIM + 0.05), l = some(0.7, 1.5), up = some(0.0, 0.85), s = some(-1.2, 1.2), D = v3.norm([Math.sin(a + s * 0.6), up, Math.cos(a + s * 0.6)]), A = [Math.sin(a) * 2.8, y, Math.cos(a) * 2.8]; tube(M, [A, v3.add(v3.add(A, v3.mul(D, l * 0.5)), [some(-0.08, 0.08), some(-0.02, 0.08), some(-0.08, 0.08)]), v3.add(A, v3.mul(D, l))], { n: 5, m: WOOD, c: BARK[(k * 3) % 6], r: t => 0.062 * (1.3 - t), uv: [1, 0.5], cap: 1, blunt: 1 }); }
    /* soft straw, thick in the middle, some of it hanging over the rim */
    for (let k = 0; k < 190; k++) { const a = rnd() * PI2, r = Math.sqrt(rnd()) * 2.78, y = NEST + 0.02 + 0.46 * Math.pow(r / 2.62, 3) + some(0, 0.11), b = rnd() * PI2, l = some(0.45, 1.05), rise = some(-0.02, 0.26) + (r > 2.2 ? some(0, 0.25) : 0), d = [Math.sin(b) * l / 2, rise * 0.5, Math.cos(b) * l / 2], c = [Math.sin(a) * r, y, Math.cos(a) * r]; tube(M, [v3.sub(c, d), v3.add(c, d)], { n: 3, m: STRAW, c: GOLD[k % 4], r: t => 0.034 * (1.15 - 0.7 * t), uv: [1, 0.5] }); }
    shade(M, 0.16, 7, 0.95, -0.35); return M;
  }

  /* ===================================================== the net ===================================================== */
  const KNOT = [[-KX, -KX], [KX, -KX], [-KX, KX], [KX, KX]];
  function netMesh() {   // ropes keep their middle line and their thickness apart; the chip puts them together after it has moved the line
    const M = new Pile(); seed = 1234; const HEMP = [0.270, 0.185, 0.088], HEMP2 = [0.215, 0.143, 0.066], N = 12, TR = 0.088;
    const dome = (s, a) => { const c = Math.pow(Math.abs(Math.sin(a * 2)), 1.5), r = 3.02 * Math.pow(Math.max(0, Math.cos(s * Math.PI / 2)), 0.80), low = Math.pow(1 - s, 3); return [Math.sin(a) * (r + low * (c * 0.32 - 0.12)), RIM + 0.05 + 2.65 * Math.pow(Math.sin(s * Math.PI / 2), 0.92) + low * (1 - c) * 0.34, Math.cos(a) * (r + low * (c * 0.32 - 0.12))]; };
    const hold = p => { const l = Math.hypot(p[0], p[2]) || 1, h = clamp((p[1] - RIM) / 2.7, 0, 1), f = Math.min(1, l / 1.4) * Math.pow(1 - h, 0.55); return KNOT.map(k => f * sst(0.36, 0.97, (p[0] * k[0] + p[2] * k[1]) / (l * KX * Math.SQRT2))); };   // (how strongly each of the four knots holds a spot)
    const S = [0, 0.17, 0.335, 0.49, 0.64], node = (j, k) => { const a = (k + 0.5 + (j & 1) * 0.5) / N * PI2, p = dome(S[j], a); return v3.add(p, v3.mul([lump(j, k, 1) - 0.5, lump(j, k, 2) - 0.5, lump(j, k, 3) - 0.5], 0.10)); }, wrap = k => (k + N) % N;
    const rope = (a, b, r, c, m, sag) => { const pts = [], out = v3.norm([a[0] + b[0], a[1] + b[1] - 1, a[2] + b[2]]); for (let i = 0; i <= m; i++) { const t = i / m, p = v3.mix(a, b, t), l = Math.hypot(p[0], p[1] - RIM, p[2]) || 1, puff = 4 * t * (1 - t) * 0.045; pts.push(v3.add(p, [p[0] / l * puff, (p[1] - RIM) / l * puff, p[2] / l * puff])); } tube(M, pts, { rope: true, n: 5, m: ROPE, c, r: () => r, out, k: (t, q, p) => hold(p), sag: t => 4 * t * (1 - t) * (sag || 1) }); };
    const bead = (p, r, n = 5) => { const k = hold(p); M.sheet(n, n - 2, (u, v, i, j) => { const a = (i % n) / n * PI2, b = (v - 0.5) * Math.PI, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], q = M.pt(p, ROPE, HEMP2, [u, v * 0.4, r, 0], k); for (let e = 0; e < 3; e++) M.n[q * 3 + e] = d[e]; }, true); };
    for (let j = 0; j < 4; j++) for (let k = 0; k < N; k++) { const a = node(j, k); if (j) bead(a, 0.150); rope(a, node(j + 1, j & 1 ? wrap(k + 1) : k), TR, HEMP, 3); rope(a, node(j + 1, j & 1 ? k : wrap(k - 1)), TR, HEMP, 3); }
    for (let k = 0; k < N; k++) { bead(node(4, k), 0.150); rope(node(4, k), node(4, wrap(k + 1)), 0.095, HEMP2, 2); rope(node(0, k), node(0, wrap(k + 1)), 0.130, HEMP2, 3, 1.6); }   // (the hoop near the top, and the thick rope round the edge)
    const top = [0, RIM + 2.70, 0]; for (let k = 0; k < N; k += 2) rope(node(4, k), v3.add(top, [Math.sin((k + 0.5) / N * PI2) * 0.12, 0, Math.cos((k + 0.5) / N * PI2) * 0.12]), TR, HEMP, 3, 0.4); bead(top, 0.27, 9);
    /* the four great knots: thick rope wound three ways round a peg, and a bright cord round that */
    KNOT.forEach((K, i) => {
      const w = [0, 0, 0, 0]; w[i] = 1; const o = v3.norm([K[0], 0, K[1]]), s = [o[2], 0, -o[0]], up = [0, 1, 0], c = [K[0], KY, K[1]], loop = (x, y, r, tr, n, sides, m, col, sh, z) => { const pts = [], ax = v3.cross(x, y); for (let e = 0; e <= n; e++) { const a = e / n * PI2; pts.push(v3.add(c, v3.add(v3.mul(ax, sh || 0), v3.add(v3.mul(x, Math.cos(a) * r), v3.mul(y, Math.sin(a) * (z || r)))))); } tube(M, pts, { rope: true, n: sides, m, c: col, r: () => tr, out: ax, k: () => w, sag: () => -1 }); };
      const mixd = (a, b, t) => v3.norm(v3.add(v3.mul(a, Math.cos(t)), v3.mul(b, Math.sin(t))));
      loop(mixd(s, o, 0.55), up, 0.36, 0.185, 10, 6, ROPE, HEMP, 0.02, 0.33); loop(mixd(s, o, -0.65), up, 0.35, 0.180, 10, 6, ROPE, HEMP2, 0, 0.33); loop(s, mixd(o, up, 0.35), 0.38, 0.175, 10, 6, ROPE, HEMP, 0);
      const RED = [0.82, 0.075, 0.022], SUN = [0.95, 0.36, 0.03]; loop(mixd(s, up, 0.45), mixd(o, up, 0.1), 0.555, 0.076, 13, 4, CORD, RED, 0.05); loop(mixd(s, up, -0.55), mixd(o, up, -0.1), 0.555, 0.076, 13, 4, CORD, RED, -0.04); loop(mixd(s, up, 0.45), mixd(o, up, 0.1), 0.535, 0.072, 13, 4, CORD, SUN, 0.22);
      for (const e of [-1, 1]) { const b = v3.add(c, v3.mul(o, 0.58)), P = [b, v3.add(b, v3.add(v3.mul(s, 0.20 * e), [o[0] * 0.10, 0.06, o[2] * 0.10])), v3.add(b, v3.add(v3.mul(s, 0.34 * e), [o[0] * 0.13, -0.20, o[2] * 0.13])), v3.add(b, v3.add(v3.mul(s, 0.33 * e), [o[0] * 0.10, -0.50, o[2] * 0.10]))]; tube(M, P, { rope: true, n: 4, m: CORD, c: RED, r: t => 0.070 + (t > 0.9 ? 0.024 : 0), out: o, k: () => w, sag: () => -1 }); }   // (its two loose ends)
      const P = [v3.add(c, v3.add(v3.mul(o, -0.22), [0, -1.0, 0])), c, v3.add(c, v3.add(v3.mul(o, 0.10), [0, 0.42, 0])), v3.add(c, v3.add(v3.mul(o, 0.13), [0, 0.50, 0]))]; tube(M, P, { rope: true, n: 7, m: WOOD, c: t => (t > 0.9 ? [0.26, 0.18, 0.10] : [0.12, 0.074, 0.040]), r: t => (t > 0.9 ? 0.125 : 0.155 + 0.012 * Math.sin(t * 9)), out: o, k: () => w, sag: () => -2, cap: 1, blunt: 1 });
    });
    /* its shade: worked out on the finished shape */
    const thin = M.p.slice(); for (let k = 0; k < M.c; k++) for (let e = 0; e < 3; e++) M.p[k * 3 + e] += M.n[k * 3 + e] * M.u[k * 4 + 2]; shade(M, 0.11, 6, 0.85); M.p = thin; return M;
  }

  /* ============================================= lantern and burning branch ============================================= */
  const HUB = -0.88;
  function lanternMesh() {   // hangs from the top of its ring by a wire; it can tip inside the wire, so its eye can look up and down
    const M = new Pile(); seed = 5; const IR = [0.040, 0.038, 0.040], BR = [0.42, 0.245, 0.075], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], B = () => [1], C = PI2 / 12;
    const hoop = (c, x, y, r, tr, n, sides, col) => { const p = []; for (let e = 0; e <= n; e++) { const a = e / n * PI2; p.push(v3.add(c, v3.add(v3.mul(x, Math.cos(a) * r), v3.mul(y, Math.sin(a) * r)))); } tube(M, p, { n: sides, m: IRON, c: col, r: () => tr, out: v3.cross(x, y) }); };
    hoop([0, -0.16, 0], X, Y, 0.120, 0.040, 14, 6, IR);
    const wire = []; for (let e = 0; e <= 14; e++) { const t = e / 14 * 2 - 1, a = Math.abs(t), k = Math.sin(Math.min(1, (1 - a) * 1.5) * Math.PI / 2); wire.push([Math.sign(t) * lerp(0.56, 0.62, k * (1 - k) * 4) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 3))), lerp(HUB, -0.285, k), 0]); } tube(M, wire, { n: 5, m: IRON, c: IR, r: () => 0.030, out: Z });
    for (const s of [-1, 1]) tube(M, [[s * 0.36, HUB, 0], [s * 0.62, HUB, 0]], { n: 7, m: IRON, c: BR, r: () => 0.052, cap: 2, k: B });
    const hex = (prof, d, col) => lathe(M, prof.map(p => [p[0], p[1] + HUB, p[2]]), { n: 12, hex: d, off: C, m: IRON, c: col || IR, rep: 2, k: B });
    hex([[0, -0.42], [0.27, -0.42], [0.41, -0.40, 0.6], [0.445, -0.36, 0.8], [0.42, -0.32, 0.5], [0.30, -0.30]], 0.10);
    hex([[0.34, 0.12], [0.53, 0.115], [0.575, 0.145, 0.9], [0.52, 0.18, 0.4], [0.38, 0.245], [0.255, 0.33], [0.175, 0.42], [0.10, 0.47]], 0.08);
    lathe(M, [[0.13, 0.42], [0.175, 0.44, 0.5], [0.175, 0.475, 0.4], [0.09, 0.50], [0.10, 0.525], [0.085, 0.56], [0, 0.575]].map(p => [p[0], p[1] + HUB, p[2]]), { n: 10, m: IRON, c: BR, k: B });
    for (let k = 0; k < 6; k++) {
      const a = k * PI2 / 6 + C, put = (r, y, b) => [Math.sin(a + (b || 0)) * r, HUB + y, Math.cos(a + (b || 0)) * r]; tube(M, [put(0.355, -0.33), put(0.385, -0.08), put(0.415, 0.15)], { n: 5, m: IRON, c: IR, r: () => 0.034, out: put(1, -HUB), k: B }); tube(M, [put(0.52, 0.14), put(0.60, 0.165), put(0.655, 0.25)], { n: 5, m: IRON, c: IR, r: t => 0.042 * (1 - 0.9 * t), out: [0, 1, 0.01], k: B });   // (posts, and little horns at the corners of the hat)
      const b = (k + 1) * PI2 / 6, k0 = M.c, i0 = M.i.length; if (k !== 2) { M.sheet(2, 2, (u, v) => { const w = 0.60 * (u - 0.5) * (1 + 0.14 * v), r = lerp(0.300, 0.350, v), y = HUB + lerp(-0.32, 0.13, v); M.pt([Math.sin(b) * r + Math.cos(b) * w * 0.62, y, Math.cos(b) * r - Math.sin(b) * w * 0.62], GLASS, [1, 1, 1], [u * 2 - 1, v * 2 - 1, 0], [1]); }); M.smooth(k0, i0); }
    }
    /* the snout with its round eye in front (it looks along -z) */
    const ring = (prof, f) => { const k0 = M.c, i0 = M.i.length; M.sheet(20, prof.length - 1, (u, v, i, j) => { const a = -(i % 20) / 20 * PI2; f(Math.cos(a), Math.sin(a), prof[j], u, v, j); }); M.smooth(k0, i0); };
    ring([[0.235, 0.24], [0.245, 0.40], [0.275, 0.42], [0.325, 0.55], [0.335, 0.585], [0.305, 0.59], [0.262, 0.52]], (c, q, [r, z], u, v, j) => M.pt([c * r, HUB + q * r, -z], IRON, j > 2 && j < 6 ? BR : IR, [u * 2, z], [1]));
    ring([[0.272, 0.500], [0.235, 0.528], [0.15, 0.552], [0, 0.565]], (c, q, [r, z]) => M.pt([c * r, HUB + q * r, -z], GLASS, [1, 1, 1], [c * r / 0.272, q * r / 0.272, 1], [1]));
    shade(M, 0.07, 6, 0.75); return M;
  }
  function branchMesh() {   // its middle is held; it points along -z, where it burns
    const M = new Pile(); seed = 31; const P = [[0.05, 0.02, 1.40], [-0.04, -0.05, 0.85], [0.03, 0.01, 0.25], [-0.03, 0.05, -0.35], [0.04, 0.0, -0.9], [0.0, 0.05, -1.38]], C = z => sst(0.1, -0.85, z), BARK = [0.150, 0.092, 0.050], col = z => v3.mix(BARK, [0.028, 0.022, 0.020], C(z)), pts = []; for (let i = 0; i <= 12; i++) pts.push(along(P, i / 12));
    const zAt = t => along(P, t)[2]; tube(M, pts, { n: 9, m: WOOD, c: t => col(zAt(t)), r: t => 0.115 + 0.022 * Math.sin(t * 17) + 0.035 * Math.exp(-Math.pow((t - 0.32) / 0.05, 2)) + 0.03 * Math.exp(-Math.pow((t - 0.72) / 0.05, 2)), k: t => [C(zAt(t))], uv: [1, 0.55], cap: 2, wear: 0.05, size: 0.18 });
    const twig = (t, d, l, r) => { const b = along(P, t), n = v3.norm(d), e = v3.add(b, v3.mul(n, l)), m = v3.add(v3.mix(b, e, 0.55), [0.03, 0.05, 0.02]); tube(M, [b, m, e], { n: 6, m: WOOD, c: () => col(b[2]), r: q => r * (1 - 0.5 * q), k: () => [C(b[2])], uv: [1, 0.55], cap: 1 }); };
    twig(0.32, [0.7, 0.6, -0.5], 0.42, 0.065); twig(0.72, [-0.8, 0.5, -0.6], 0.40, 0.06); twig(0.90, [0.7, 0.35, -0.8], 0.44, 0.065); twig(0.96, [-0.5, 0.75, -0.9], 0.36, 0.055); twig(0.12, [-0.6, -0.3, 0.6], 0.22, 0.05);
    shade(M, 0.06, 5, 0.6); return M;
  }

  /* ============================================= the crack in the mountain ============================================= */
  const HALF = 4.6;
  /* across (x), above the ground (y), along (z). u: how far along (0 in the middle, 1 at the ends), height of the ground (filled in when it is added), and the way back to where the point is while the crack is shut. k: the grain, and how far out (for the snow) */
  function crackMesh() {
    const M = new Pile(); seed = 2024; const n = 13, mid = [], wide = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; mid.push([(i & 1 ? 1 : -1) * some(0.12, 0.42) * (1 - 0.4 * t * t) + 0.5 * Math.sin(t * 2.2), t * HALF + some(-0.12, 0.12)]); wide.push(i === 0 || i === n ? 0.02 : 0.60 * Math.pow(1 - Math.pow(Math.abs(t), 2.4), 0.7) * some(0.72, 1.25)); }
    const sideOf = i => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(n, i + 1)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]); return [d[1] / l, -d[0] / l]; }, end = z => Math.min(1, Math.abs(z) / HALF);
    /* the dark inside: only a strip that lies on the ground; how deep it looks is worked out for every dot */
    for (let i = 0; i < n; i++) M.sheet(4, 3, (u, v) => { const s0 = sideOf(i), s1 = sideOf(i + 1), s = [lerp(s0[0], s1[0], v), lerp(s0[1], s1[1], v)], w = lerp(wide[i], wide[i + 1], v) + 0.06, x = 1 - u * 2, z = lerp(mid[i][1], mid[i + 1][1], v); M.pt([lerp(mid[i][0], mid[i + 1][0], v) + s[0] * w * x, 0.06, z + s[1] * w * x], DEEP, [0, 0, 0], [end(z), 0, -s[0] * w * x, -s[1] * w * x], [1 - u, w, s[0] * 0.5 + 0.5, s[1] * 0.5 + 0.5]); });
    /* slabs of rock heaved up along both sides */
    const R0 = [0.150, 0.138, 0.122];
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const s0 = sideOf(i), s1 = sideOf(i + 1), a = mid[i], b = mid[i + 1], w0 = wide[i], w1 = wide[i + 1], t = 1 - Math.pow(Math.abs((i + 0.5) / n * 2 - 1), 2), h = (0.22 + 0.46 * t) * some(0.65, 1.4), out = (0.55 + 0.75 * t) * some(0.75, 1.3), c = v3.mul(R0, some(0.82, 1.18)), lean = some(-0.35, 0.35) * h, k0 = M.c, i0 = M.i.length, off = some(0, 3), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const base = [[a[0] + s0[0] * sd * w0, a[1] + s0[1] * sd * w0], [b[0] + s1[0] * sd * w1, b[1] + s1[1] * sd * w1]], far = [[a[0] + s0[0] * sd * (w0 + out), a[1] + s0[1] * sd * (w0 + out)], [b[0] + s1[0] * sd * (w1 + out * some(0.7, 1.2)), b[1] + s1[1] * sd * (w1 + out)]], q = (e, f) => { const p = v3.mix([base[0][0], 0, base[0][1]], [base[1][0], 0, base[1][1]], e), r = v3.mix([far[0][0], 0, far[0][1]], [far[1][0], 0, far[1][1]], e); return v3.mix(p, r, f); };
      const rows = [[0.03, -0.35], [0.0, h * 0.62], [0.05, h * 0.98], [0.30, h * 1.0], [0.66, h * 0.55], [1.0, -0.14]], W = 3; let V = 0; const round = rows.map((r, j) => (j ? (V += Math.hypot((r[0] - rows[j - 1][0]) * out, r[1] - rows[j - 1][1])) : 0));   // (the grain runs round each slab, so it is never stretched)
      M.sheet(W, rows.length - 1, (u, v, x, y) => { const e = sd > 0 ? u : 1 - u, [f, hh] = rows[y], edge = x === 0 || x === W, p = q(lerp(0.03, 0.97, e), f), j = (lump(p[0] * 2.2 + 5, i, p[2] * 2.2) - 0.5), top = y > 0 && y < 5 ? (edge ? -0.12 * h : 0.04) + j * 0.34 * h + lean * (e - 0.5) : 0, s = v3.mix([s0[0], 0, s0[1]], [s1[0], 0, s1[1]], e), w = lerp(w0, w1, e); M.pt([p[0] + j * 0.10, hh + top, p[2]], STONE, v3.mul(c, y === 2 ? 1.3 : 1), [end(p[2]), 0, -s[0] * sd * w, -s[2] * sd * w], [(off + u * long * 0.3) / 4, (off + round[y] * 0.3) / 4, f]); }); M.smooth(k0, i0);
    }
    for (let k = 0; k < 18; k++) { const i = 1 + Math.floor(rnd() * (n - 1)), s = sideOf(i), sd = rnd() < 0.5 ? -1 : 1, d = wide[i] + some(0.5, 1.9), r = some(0.09, 0.30), x = mid[i][0] + s[0] * sd * d, z = mid[i][1] + s[1] * sd * d + some(-0.3, 0.3), c = M.c; pebble(M, [x, r * 0.32, z], r, { c: v3.mul(R0, some(0.8, 1.2)) }); for (let q = c; q < M.c; q++) { M.k[q * 4] = M.u[q * 4] * 0.15; M.k[q * 4 + 1] = M.u[q * 4 + 1] * 0.15; M.k[q * 4 + 2] = 0.35; M.u[q * 4] = end(z); M.u[q * 4 + 1] = 0; M.u[q * 4 + 2] = -s[0] * sd * 0.4; M.u[q * 4 + 3] = -s[1] * sd * 0.4; } }
    shade(M, 0.14, 6, 0.9, 0.0); for (let k = 0; k < M.c; k++) if (M.t[k * 4 + 3] === DEEP) { M.s[k] = 1; M.n[k * 3] = M.n[k * 3 + 2] = 0; M.n[k * 3 + 1] = 1; } return M;
  }
  /* the ground as it is drawn: heights at whole numbers, and between them the same triangles as the land's own */
  const _H = new Map(), high = (i, j) => { const k = i * 65536 + j; let h = _H.get(k); if (h === undefined) _H.set(k, h = SPK.land.H(i, j) + 1); return h; };
  const ground = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, a = high(i, j), b = high(i + 1, j), c = high(i, j + 1), d = high(i + 1, j + 1); if ((i + j) & 1) return u + w < 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w); return u > w ? a + (b - a) * u + (d - b) * w : a + (d - c) * u + (c - a) * w; };
  /* lays the crack onto the ground where it stands, a few points in every picture, so that no picture has to wait for it; then hands it over, before anything is drawn. (Only one crack at a time: the newest) */
  const lay = { t: null, k: 0, x: 0, y: 0, z: 0, yaw: 0, done: false };
  function layCrack(t) {
    if (lay.x !== t.at[0] || lay.y !== t.at[1] || lay.z !== t.at[2] || lay.yaw !== t.yaw) { lay.k = 0; lay.done = false; lay.x = t.at[0]; lay.y = t.at[1]; lay.z = t.at[2]; lay.yaw = t.yaw; _H.clear(); } if (lay.done) return;
    const G = kinds.crack, n = G.pile.c, c = Math.cos(t.yaw), s = Math.sin(t.yaw), P = G.pile.p, end = Math.min(n, lay.k + 280);
    for (let k = lay.k; k < end; k++) { const x = P[k * 3], z = P[k * 3 + 2], X = lay.x + x * c + z * s, Z = lay.z - x * s + z * c, e = Math.min(0.32, G.pile.k[k * 4 + 1] * 0.7); let h = ground(X, Z); if (G.pile.t[k * 4 + 3] === DEEP) h = Math.max(h, ground(X - e, Z - e), ground(X + e, Z - e), ground(X - e, Z + e), ground(X + e, Z + e)); G.data[k * 10 + 7] = h - lay.y; }   // (the dark strip must stay above every little ridge)
    lay.k = end; if (end < n) return; lay.done = true; gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.bufferData(gl.ARRAY_BUFFER, G.data, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null);   // (new memory each time, so nothing the chip may still be reading is written over)
  }

  /* ================================================= the carved signs ================================================= */
  let texSg = null;
  /* seven signs, one for each tribe, painted once: how deep they are cut (r), the slope of the cut (g, b) and a soft halo (a) */
  function paintSigns() {
    const S = 128, W = S * 7, cv = document.createElement('canvas'); cv.width = W; cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, S); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9.5; g.lineCap = g.lineJoin = 'round';
    const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, bow = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }, path = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.stroke(); };
    [ () => { path(0, 36, -34, 28, -24, -2, -16, -16, -4, -38, 0, -14, 14, -22, 30, 4, 0, 36); path(0, 26, -12, 14, 0, 0, 12, 14, 0, 26); },                                  // a flame
      () => { for (const y of [-20, 4, 28]) path(-36, y, -26, y - 20, -12, y - 2, -2, y + 10, 10, y - 4, 22, y - 18, 36, y); },                                             // waves
      () => { path(-26, 30, -34, -22, 28, -34, 34, 22, -26, 30); line(-34, 38, 14, -18); line(-8, 8, -10, -12); line(-2, 0, 18, 2); },                                       // a leaf
      () => { g.beginPath(); g.arc(-4, 0, 33, 0.75, 5.53); g.quadraticCurveTo(-6, 0, 20, 23); g.stroke(); dot(27, -6, 7); dot(16, 6, 3.5); },                                 // the moon and a star
      () => { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a); line(-c * 36, -s * 36, c * 36, s * 36); for (const e of [-1, 1]) { const x = c * 22 * e, y = s * 22 * e; for (const f of [-0.75, 0.75]) line(x, y, x + Math.cos(a + f) * 13 * e, y + Math.sin(a + f) * 13 * e); } } },   // ice
      () => { bow(0, 12, 17, Math.PI, 0); for (let k = 0; k < 5; k++) { const a = Math.PI + (k + 0.5) / 5 * Math.PI, c = Math.cos(a), s = Math.sin(a); line(c * 28, 12 + s * 28, c * 41, 12 + s * 41); } path(-38, 30, -18, 16, 0, 28, 18, 38, 38, 24); },   // the sun over a dune
      () => { bow(0, 18, 15, 0, 7); for (const [a, l] of [[-0.62, 40], [0, 46], [0.62, 40]]) { const s = Math.sin(a), c = Math.cos(a); line(s * 25, 18 - c * 25, s * l, 18 - c * l); dot(s * (l + 8), 18 - c * (l + 8), 3); } } ]   // a foot in the mud
      .forEach((f, k) => { g.save(); g.translate(k * S + S / 2, S / 2); g.scale(0.86, 0.86); f(); g.restore(); for (const y of [-7, 0, 7]) dot(k * S, S / 2 + y * 3.4, y ? 3 : 5); });
    dot(W, S / 2, 5); dot(W, S / 2 - 24, 3); dot(W, S / 2 + 24, 3); g.lineWidth = 5; line(0, 6, W, 6); line(0, S - 6, W, S - 6);
    const im = g.getImageData(0, 0, W, S).data, h = new Float32Array(W * S); for (let y = 0; y < S; y++) for (let x = 0; x < W; x++) h[(S - 1 - y) * W + x] = im[(y * W + x) * 4] / 255;
    const soft = (a, r) => { for (let q = 0; q < 4; q++) { const b = new Float32Array(W * S), up = q & 1, m = up ? S : W, k = 1 / (2 * r + 1); for (let l = 0; l < (up ? W : S); l++) { const o = up ? l : l * W, st = up ? W : 1, get = i => (up ? (i < 0 || i >= S ? 0 : a[o + i * st]) : a[o + (i + W) % W]); let sum = 0; for (let i = -r; i <= r; i++) sum += get(i); for (let i = 0; i < m; i++) { b[o + i * st] = sum * k; sum += get(i + r + 1) - get(i - r); } } a = b; } return a; };   // (sideways it goes round and round)
    const cut = soft(h, 2), halo = soft(h, 7), px = new Uint8Array(W * S * 4), at = (x, y) => cut[clamp(y, 0, S - 1) * W + (x + W) % W];
    for (let y = 0; y < S; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, sl = v => Math.round(clamp(v * 3.2 * 0.5 + 0.5, 0, 1) * 255), end = y < 2 || y > S - 3; px[o] = end ? 0 : 255 * cut[y * W + x]; px[o + 1] = end ? 128 : sl(at(x + 1, y) - at(x - 1, y)); px[o + 2] = end ? 128 : sl(at(x, y + 1) - at(x, y - 1)); px[o + 3] = end ? 0 : 255 * Math.min(1, halo[y * W + x] * 1.6); }
    texSg = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /* ================================================= the shaders ================================================= */
  const f1 = x => x.toFixed(3);
  /* where a point is, by the kind of thing. uB0..2: turn, size and place, seen from the camera. uKind: 0 stiff, 1 lamp, 2 net, 3 crack, 4 lantern, 5 branch. uV, uW, uX: what changes */
  const PLACE = `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aT; layout(location=3) in vec4 aK; layout(location=4) in vec4 aU;
uniform vec4 uB0, uB1, uB2, uV, uW, uX; uniform float uKind;
vec3 p, n; vec4 ex, pat;   // place, normal; (soot, sees the flame, how strongly it glows, -); the pattern
void lamp() {   // every lamp is wound a little more or less, and leans its own way in the middle
  float a = uV.y * smoothstep(1.6, 10.2, p.y), c = cos(a), s = sin(a), k = clamp((p.y - 1.9) / 9.0, 0.0, 1.0);
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s) + uV.zw * (16.0 * k * k * (1.0 - k) * (1.0 - k)); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); ex = vec4(aK.xyz, 0.0); if (aT.w * 255.0 > 9.5) p.y = mix(p.y, aU.z, smoothstep(0.02, 0.36, uV.x));   // (icicles)
}
void net() {
  vec4 loose = smoothstep(vec4(0.55), vec4(1.0), uV); float g = uW.x, all = loose.x * loose.y * loose.z * loose.w, m = dot(aK, uV), r = aU.z; ex = vec4(0.0);
  if (aU.w < -0.5) {                                                       // a knot, or its peg: every point belongs to one of the four
    vec3 k = vec3(dot(aK, vec4(-${f1(KX)}, ${f1(KX)}, -${f1(KX)}, ${f1(KX)})), ${f1(KY)}, dot(aK, vec4(-${f1(KX)}, -${f1(KX)}, ${f1(KX)}, ${f1(KX)})));
    float q = smoothstep(0.0, 1.0, m), wob = m * (1.0 - m) * 4.0; bool peg = aU.w < -1.5;
    if (peg) { p.y -= smoothstep(0.6, 1.0, g) * 1.9; ex.x = q * 0.45; r *= 1.0 - smoothstep(0.85, 1.0, g); }
    else { float s = 1.0 - 0.74 * q; p = k + (p - k) * vec3(s, s * (1.0 - 0.25 * q), s); p.y -= 0.30 * q * q; p.xz += k.xz * 0.018 * wob * sin(uTime * 31.0 + aU.y * 9.0); r *= s; ex.x = m; ex.z = smoothstep(0.0, 0.06, m) * smoothstep(1.0, 0.85, m); float e = 1.0 - smoothstep(0.0, 0.35, g); r *= e; }
  } else {                                                                 // the ropes: a side whose knot is gone springs up and hangs loose
    float slack = clamp(dot(aK, loose), 0.0, 1.0), l = max(length(p.xz), 0.001), h = clamp((p.y - ${f1(RIM)}) / 2.7, 0.0, 1.0), a = atan(p.x + 0.0007, p.z + 0.0011), up = slack * (1.0 - 0.55 * all); vec2 o = p.xz / l;
    p.y -= aU.w * (0.045 + 0.20 * slack); p.y += up * (1.20 + 0.20 * sin(a * 5.0 + 1.0)) - all * h * 0.75; p.xz -= o * up * (0.42 + 0.16 * sin(a * 7.0)); p.xz += o * slack * 0.10 * sin(a * 11.0 + p.y * 3.0); p.y += 0.05 * slack * sin(uTime * 1.9 + a * 3.0) + 0.55 * dot(aK, uX) * (1.0 - 0.6 * h);   // (uX: the bounce after a knot has burst)
    ex.x = smoothstep(0.55, 1.0, m) * smoothstep(0.35, 0.0, h) * 0.8;
    if (g > 0.0) {                                                         // it slides over the rim on one side, bunches up and drops
      vec2 d = uW.yz; float t = 10.5 * g * g, x = dot(p.xz, d), y = dot(p.xz, vec2(-d.y, d.x)), b = smoothstep(0.0, 0.75, g), v = (p.y - ${f1(RIM)}) * (1.0 - 0.72 * b); x += t; float w = max(x - 3.1, 0.0);
      x = min(x, 3.1) + 0.55 * min(w, 1.3) + 0.95 * clamp(w - 1.3, 0.0, 1.6) + 0.12 * max(w - 2.9, 0.0); v -= 0.80 * min(w, 1.3) + 0.95 * max(w - 2.9, 0.0); y *= 1.0 - 0.62 * b;
      vec3 f = b * 0.30 * vec3(sin(p.z * 4.1 + p.y * 3.0), sin(p.x * 5.3 + p.z * 2.0), sin(p.y * 5.0 + p.x * 3.7)); p = vec3(d.x * x - d.y * y, ${f1(RIM)} + v, d.y * x + d.x * y) + f; r *= 1.0 - smoothstep(0.70, 1.0, g);
    }
  }
  p += n * r;
}
void crack() {   // it runs from the middle to both ends; what it lifts comes up out of the ground
  float o = smoothstep(0.0, 1.0, clamp(uV.x * 1.9 - aU.x * 0.9, 0.0, 1.0)), y = p.y; bool deep = aT.w * 255.0 > 10.5; p.xz += aU.zw * (1.0 - o); p.y = aU.y + uV.z + (deep ? p.y : y * o - 0.42 * (1.0 - o)); ex = vec4(0.0);
  pat = vec4(aK.xy * 4.0, 0.0, 0.0); ex.y = aK.z; if (deep) { pat = vec4((aK.x * 2.0 - 1.0) * aK.y * o, max(aK.y * o, 0.012), aP.z, o); n = vec3(aK.z * 2.0 - 1.0, 0.0, aK.w * 2.0 - 1.0); }
}
void main() {
  p = aP; n = aN.xyz; pat = aU; ex = vec4(aK.xy, 0.0, 0.0); if (uKind < 0.5) n.xz *= uV.x;   // (a perch can be wider or narrower than it was made)
  if (uKind > 4.5) { ex.z = 1.0; } else if (uKind > 3.5) { if (aK.x > 0.5) { p.y -= ${f1(HUB)}; p.yz = vec2(p.y * uV.x - p.z * uV.y, p.y * uV.y + p.z * uV.x); p.y += ${f1(HUB)}; n.yz = vec2(n.y * uV.x - n.z * uV.y, n.y * uV.y + n.z * uV.x); } ex = vec4(0.0); }
  else if (uKind > 2.5) crack(); else if (uKind > 1.5) net(); else if (uKind > 0.5) lamp();
  vec4 q = vec4(p, 1.0); q = vec4(dot(uB0, q), dot(uB1, q), dot(uB2, q), 1.0); gl_Position = uVP * q;`;
  const VS = PLACE + `
  vRp = q.xyz; vN = vec3(dot(uB0.xyz, n), dot(uB1.xyz, n), dot(uB2.xyz, n)); vO = p; vT = vec4(aT.rgb, aT.w * 255.0); vU = pat; vS = vec4(aN.w, ex.xyz);
}`;
  const FS = `${SPK.GLSL_NZ}
in vec3 vRp, vN, vO; in vec4 vT, vU, vS; out vec4 outColor; uniform highp sampler2DArray uA, uN; uniform sampler2D uSg; uniform vec4 uV, uFl; uniform float uKind, uSeed;   // uFl: the middle of the flame seen from the camera, and how bright it is
void main() {
  float m = floor(vT.w + 0.5), ao = vS.x, rough = 0.88, f0 = 0.03, soot = vS.y; vec3 N = normalize(vN), V = normalize(-vRp), n = N, alb = vT.rgb * vT.rgb, glow = vec3(0.0); bool isLamp = uKind > 0.5 && uKind < 1.5;
  if (m > 10.5) {                                                          // looking down into the crack: two walls that meet far below, worked out instead of built
    float x = vU.x, w = vU.y, dx = dot(-V, N), e = max(abs(dot(V, normalize(cross(dFdx(vRp), dFdy(vRp)) + 1e-9))), 0.10), k = w * e / 2.4, a = dx + k, b = k - dx, t1 = a > 0.001 ? (w - x) / a : 99.0, t2 = b > 0.001 ? (w + x) / b : 99.0, t = min(t1, t2), z = t * e; vec4 r = texture(uA, vec3((vU.z + t * 0.4) * 0.35, z * 0.35, 2.0));
    vec3 wall = (t1 < t2 ? -N : N) * 0.9 + vec3(0.0, 0.25, 0.0); float sun = max(dot(normalize(wall), uSun), 0.0) * smoothstep(0.55, 0.0, z); vec3 c = r.rgb * r.rgb * 1.5 * (uSunCol * sun * shadowAt(vRp, vec3(0.0, 1.0, 0.0)) + vec3(1.0, 0.94, 0.88) * dot(uHor, vec3(0.28)) * exp(-z * 2.5)) * (0.25 + 0.75 * exp(-z * 1.6)); c += vec3(1.0, 0.22, 0.03) * uV.y * smoothstep(0.5, 2.0, z) * (0.8 + 0.2 * sin(uTime * 1.7 + vU.z));
    outColor = vec4(finish(air(c, vRp)), 1.0); return;
  }
  vec3 p1 = dFdx(vRp), p2 = dFdy(vRp); vec2 d1 = dFdx(vU.xy), d2 = dFdy(vU.xy); vec3 q1 = cross(N, p1), q2 = cross(p2, N), T = q2 * d1.x + q1 * d2.x, B = q2 * d1.y + q1 * d2.y; float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-14)); T *= inv; B *= inv;   // (the way the pattern runs over the surface)
  if (uKind > 2.5 && uKind < 3.5) { vec3 fl = cross(p1, p2); N = normalize(mix(N, fl * inversesqrt(max(dot(fl, fl), 1e-14)), 0.65)); }   // (freshly broken rock has flat faces)
  if (m < 3.5) {                                                           // ---- stone, and burnt wood
    vec4 a = texture(uA, vec3(vU.xy, 2.0)), g = texture(uN, vec3(vU.xy, 2.0)); vec2 sl = g.xy * 2.0 - 1.0; vec3 r = a.rgb * a.rgb * 7.6; float w1 = nzF(vO.xz * 0.37 + vO.y * 0.29 + uSeed), w2 = nzF(vec2(vO.x + vO.z, vO.y) * 1.1 + uSeed * 3.0);
    if (m > 2.5) {                                                         // coals and charred logs: the fire sits in the cracks
      alb *= 0.45 + 1.1 * a.a; alb = mix(alb, vec3(0.17, 0.21, 0.27), smoothstep(0.86, 1.12, N.y * 0.5 + w2) * 0.7 * (1.0 - uV.x)); n = normalize(N + (T * sl.x + B * sl.y) * 1.3); float b = 0.75 + 0.25 * sin(uTime * 2.1 + w1 * 14.0 + vO.x), e = smoothstep(0.70, 0.22, a.a + (w1 - 0.5) * 0.9) * uV.x; glow = mix(vec3(0.75, 0.06, 0.004), vec3(1.9, 0.62, 0.10), e * b) * e * 3.6 * b; ao *= g.z;
    } else {
      alb *= mix(vec3(1.0), r, isLamp ? 0.42 * (1.0 - 0.6 * vS.w) : 0.60); alb *= 0.76 + 0.48 * w1; ao *= mix(1.0, g.z, 0.7); float cutIn = 0.0, seen = 0.0, rug = isLamp ? 0.36 * (1.0 - 0.75 * vS.w) : 0.75;
      if (m > 1.5) {                                                       // fitted blocks: a groove between them, and each its own shade
        vec2 id = floor(vU.zw), j = 0.5 - abs(fract(vU.zw) - 0.5), fw = max(fwidth(vU.zw), 0.0005); float gx = 1.0 - smoothstep(0.012, 0.034 + fw.x, j.x), gy = 1.0 - smoothstep(0.014, 0.045 + fw.y, j.y), h = hash21(id * 0.37 + uSeed + 2.3); float q = max(gx, gy); alb *= 0.80 + 0.42 * h; alb *= 1.0 - 0.62 * q; ao *= 1.0 - 0.6 * q; sl += vec2(sign(fract(vU.z) - 0.5) * gx, 0.0) * 0.8;
      } else if (m > 0.5) { vec4 s = texture(uSg, vec2(vU.z / 7.0, vU.w)); cutIn = s.r; seen = s.a; sl = sl * 0.7 + (s.gb * 2.0 - 1.0) * 3.4; alb *= 1.0 - 0.55 * cutIn; ao *= 1.0 - 0.45 * cutIn; }
      else if (vU.w > 0.0) {                                               // plates across the back of a claw, each lying over the next like a roof tile
        float f = fract(vU.z), nr = vU.w * (1.0 - smoothstep(0.25, 0.7, fwidth(vU.z))), gr = smoothstep(0.20, 0.02, f); sl.y += (f - 0.45) * 1.5 * nr - gr * 0.8 * nr; alb *= 1.0 - 0.45 * gr * nr; alb *= 1.0 + 0.30 * smoothstep(0.55, 0.95, f) * nr; ao *= 1.0 - 0.35 * gr * nr;
      }
      n = normalize(N + (T * sl.x + B * sl.y) * rug);
      if (isLamp) {
        float low = clamp((${f1(BOWL + 0.5)} - vO.y) / 13.0, 0.0, 1.0), warm = smoothstep(low * 0.68, low * 0.68 + 0.32, uV.x), cold = 1.0 - warm, front = warm * cold * 4.0;
        alb = mix(alb * vec3(0.88, 0.98, 1.12), alb * vec3(1.12, 1.0, 0.84), warm); float black = clamp(soot * (0.70 + 1.0 * w2) - 0.10, 0.0, 1.0); alb = mix(alb, vec3(0.010, 0.0095, 0.010), black * 0.95);
        float fr = smoothstep(0.66, 1.05, N.y * 0.60 + w2 * 0.85) * cold * (1.0 - black); alb = mix(alb, vec3(0.42, 0.54, 0.70), fr * 0.60); rough = mix(rough, 0.55, fr);
        alb *= mix(vec3(0.62, 0.66, 0.56), vec3(1.0), smoothstep(-0.6, 2.4, vO.y + (w2 - 0.5) * 2.4));   // (darker and damp near the ground)
        vec3 blue = vec3(0.10, 0.34, 0.85) * (0.34 + 0.12 * sin(uTime * 1.1 + vO.y * 0.5)), fire = vec3(1.0, 0.36, 0.055) * (2.4 * uFl.w + 3.5 * front); glow = mix(blue, fire, warm) * (cutIn * cutIn + 0.10 * seen);
        alb *= 1.0 - 0.5 * cutIn * warm;
      } else if (uKind > 2.5) { float sn = smoothstep(86.0, 98.0, vRp.y + uCam.y) * smoothstep(0.35, 0.75, N.y + (w2 - 0.5) * 0.7) * smoothstep(0.62, 1.0, vS.z + (w1 - 0.5) * 0.4); alb = mix(alb, vec3(0.74, 0.80, 0.88), sn * 0.9); rough = mix(rough, 0.62, sn);
      } else { float ms = smoothstep(0.50, 0.78, w1 + 0.32 * N.y - 0.10) * smoothstep(-0.1, 0.6, N.y); if (uKind < 0.5) { alb = mix(alb, vec3(0.085, 0.105, 0.030) * (0.6 + 0.9 * a.a), ms * 0.72); alb = mix(alb, vec3(0.46, 0.44, 0.34), smoothstep(0.66, 0.78, w2) * 0.5); } }
    }
    if (isLamp && uV.x > 0.0) {                                            // the light of the fire: straight from the flame, and a warm breath on everything near the bowl
      vec3 L = uFl.xyz - vRp; float d2 = dot(L, L); L *= inversesqrt(max(d2, 0.01)); float hit = max((dot(n, L) + 0.22) / 1.22, 0.0) * vS.z, near = exp(-max(${f1(BOWL)} - vO.y, 0.0) * 0.34); glow += alb * vec3(1.0, 0.40, 0.095) * uFl.w * min(1.0, 0.45 / uExpo) * (m > 2.5 ? 0.25 : 1.0) * (hit * 34.0 / (1.0 + d2 * 0.16) + near * (0.45 + 0.55 * max(n.y, 0.0)) * 1.5 * ao);
    }
  } else if (m < 4.5) {                                                    // ---- branches: bark that runs along them, black and glowing where they burnt
    vec4 a = texture(uA, vec3(vU.x, vU.y * 0.55, 2.0)), g = texture(uN, vec3(vU.x, vU.y * 0.55, 2.0)); vec3 r = a.rgb * a.rgb * 7.6; alb *= mix(vec3(1.0), r, 0.60) * 1.15; n = normalize(N + (T * (g.x * 2.0 - 1.0) + B * (g.y * 2.0 - 1.0) * 0.4) * 0.9); ao *= mix(1.0, g.z, 0.7); alb = mix(alb, vec3(0.014, 0.012, 0.012), soot * 0.85); glow = alb * uHor * 0.35 * ao;
    if (vS.w > 0.0) { float w = nzF(vec2(vU.x * 2.0, vU.y * 1.5) + 3.0), b = 0.7 + 0.3 * sin(uTime * 3.1 + w * 20.0), e = smoothstep(0.62, 0.25, a.a + (w - 0.5) * 0.7) * smoothstep(0.35, 1.0, soot) * uV.x; glow += mix(vec3(0.8, 0.07, 0.005), vec3(2.0, 0.7, 0.12), e * b) * e * 4.0 * b; }
  } else if (m < 5.5) {                                                    // ---- straw: fine lines, and light that shines through it a little
    float s; if (vS.z > 0.5) { vec2 q = vO.xz; s = max(nzV(vec2(q.x + q.y * 0.6, q.y - q.x * 0.6) * vec2(11.0, 1.3)), max(nzV(vec2(q.x * 0.8 - q.y, q.y * 0.8 + q.x) * vec2(10.0, 1.2) + 5.0), nzV(vec2(q.x, q.y + q.x * 0.2) * vec2(1.4, 12.0) + 9.0))); alb *= 0.12 + 1.15 * s * s; } else s = nzV(vec2(vU.x * 3.0, vU.y * 7.0) + vO.xz * 1.5), alb *= 0.72 + 0.56 * s; rough = 0.7; glow = alb * ao * (uSunCol * (0.07 + 0.10 * pow(max(dot(-V, uSun), 0.0), 3.0)) + uHor * 0.55);   // (light that has found its way in between the straws: the baby must be easy to see against it)
  } else if (m < 7.5) {                                                    // ---- rope and cord: three strands wound round one another
    float q = vU.x * 3.0 + vU.y * (m > 6.5 ? 5.5 : 3.4), fw = fwidth(q), near = 1.0 - smoothstep(0.25, 0.8, fw), f = fract(q) - 0.5, gr = 4.0 * f * f; vec3 along = normalize(T * 0.8 + B * 0.6 + 1e-5); n = normalize(N + along * f * 1.5 * near); alb *= mix(1.0, 1.18 - 0.72 * gr, near); alb *= 0.82 + 0.36 * nzV(vec2(vU.x * 9.0 + q * 2.0, vU.y * 14.0)); ao *= mix(1.0, 1.0 - 0.5 * gr * gr, near); rough = 0.9;
    glow = alb * (m > 6.5 ? uHor * 0.55 + uSunCol * 0.04 + 0.06 : uHor * 0.30);   // (the cord shines a little by itself, so that you see where to aim)
    if (soot > 0.0) {                                                      // venom: black patches grow, with a green shine along their edge, and it bubbles
      float e = 0.72 * nzV(vO.xy * 3.1 + vO.z * 2.3) + 0.28 * nzV(vO.zy * 8.0 + 4.0), k = smoothstep(e - 0.07, e + 0.07, soot * 1.3 - 0.12), bub = smoothstep(0.66, 0.80, nzV(vO.xy * 7.0 + vec2(vO.z * 6.0, -uTime * 1.6))); alb = mix(alb, vec3(0.013, 0.011, 0.010), k); glow *= 1.0 - k; glow += vec3(0.34, 1.0, 0.05) * (k * (1.0 - k) * 4.0 * (0.35 + 0.9 * vS.w) + bub * k * vS.w * 0.9);
    }
  } else if (m < 8.5) {                                                    // ---- iron, and the brass parts
    float w = nzF(vO.xy * 2.3 + vO.z * 1.9), brass = smoothstep(0.10, 0.25, alb.r); alb = mix(alb, vec3(0.20, 0.085, 0.035), smoothstep(0.52, 0.72, w) * 0.45 * (1.0 - brass)); rough = mix(0.52, 0.34, brass) + 0.25 * (w - 0.4); f0 = mix(0.09, 0.32, brass); n = normalize(N + (vec3(nzV(vO.xy * 9.0), nzV(vO.yz * 9.0 + 3.0), nzV(vO.zx * 9.0 + 7.0)) - 0.5) * 0.16);
    glow = alb * vec3(1.0, 0.55, 0.18) * uV.z * 1.6 * smoothstep(0.45, 0.10, abs(vO.y - ${f1(HUB)}));
  } else if (m < 9.5) {                                                    // ---- glass
    bool eye = vU.z > 0.5; float r = length(vU.xy * (eye ? vec2(1.0) : vec2(1.0, 0.8)) + vec2(0.0, eye ? 0.0 : 0.25)), hot = exp(-r * r * 2.6), fl = 0.92 + 0.08 * sin(uTime * 11.0 + sin(uTime * 7.3) * 2.0); alb = vec3(0.13, 0.085, 0.035); rough = 0.12; f0 = 0.06; glow = eye ? mix(vec3(1.7, 0.66, 0.11), vec3(5.5, 4.4, 2.6), hot) : mix(vec3(0.75, 0.24, 0.035), vec3(2.6, 1.35, 0.38), hot); glow *= uV.z * fl;
    if (!eye) { vec2 q = abs(fract(vec2(vU.x * 0.9 + vU.y * 0.75, vU.x * 0.9 - vU.y * 0.75) + 0.5) - 0.5); float w = fwidth(vU.x) + 0.03, lead = smoothstep(0.045 + w, 0.045 - w * 0.5, min(q.x, q.y)); alb = mix(alb, vec3(0.03), lead); glow *= 1.0 - 0.92 * lead; }   // (small panes set in lead)
    else glow *= 1.0 - 0.16 * smoothstep(0.30, 0.42, abs(fract(r * 3.5) - 0.5));   // (rings ground into the lens)
  } else {                                                                 // ---- ice
    rough = 0.16; f0 = 0.05; glow = alb * (uHor * 0.30 + uSunCol * 0.10 * pow(max(dot(-V, uSun), 0.0), 2.0));
  }
  vec3 c = lit(alb, n, V, vRp, clamp(rough, 0.08, 1.0), f0, ao, shadowAt(vRp, N)); if (isLamp) c -= alb * lampLight(vRp, n) * 0.85 * smoothstep(0.8, 1.3, uExpo); outColor = vec4(finish(air(c + glow, vRp)), 1.0);
}`;

  /* ================================================= the two armies ================================================= */
  const MOST = 24; let flockP = null, flockV = null, flockN = 0;
  /* the armies wheel in opposite directions, each on layers of its own (13 blocks lie between any two), so they pass through one another for ever and never touch. When they leave, an army
     only spreads out while it moves, and the layers move apart, so nobody comes any closer then either. I: where on the wheel, how far in or out, how high, which army */
  const FLY = `vec3 lane(vec4 I, float r, float t, float t0, float s, out vec3 f, out float bank) {
    float w = I.w < 0.5 ? 1.0 : -1.0, v = w * 13.0 / max(r, 1.0), e = clamp((s - 0.12 * I.w) * 1.14, 0.0, 1.0), a = I.x + v * t, m = 2.07 + 2.4 * I.w + v * t, R = r + I.y, wide = 1.0 + 2.4 * e * e, to = uGo.x - 0.36 * w; vec2 c = vec2(sin(a), cos(a)) * R, mid = vec2(sin(m), cos(m)) * r;
    float h0 = I.x + v * t0 + w * 1.5708, d = to - h0, k = smoothstep(0.0, 0.24, e), h; d -= 6.28319 * floor(d / 6.28319 + 0.5); h = a + w * 1.5708; h += k * (h0 + d - h); f = vec3(sin(h), 0.05 * k, cos(h)); bank = -0.32 * w * (1.0 - k) - clamp(d, -1.5, 1.5) * 1.6 * k * (1.0 - k);
    c = mid + (c - mid) * wide + vec2(sin(to), cos(to)) * 640.0 * e * e * (1.35 - 0.35 * e); return vec3(c.x, 25.5 + (I.z - 25.5) * (1.0 + 1.3 * s * s) + 34.0 * smoothstep(0.0, 0.8, s) + 0.5 * sin(t * 0.23 + I.x * 5.0), c.y); }`;
  function flockMesh() {
    const body = [[0, 0.75, -6.6], [0.45, 1.05, -5.6], [-0.45, 1.05, -5.6], [0, 0.45, -5.3], [0.95, 0.0, -1.1], [-0.95, 0.0, -1.1], [0, 0.65, -0.8], [0, -0.75, -0.6], [0, 0.0, 3.6], [0.70, 0.02, 6.4], [-0.70, 0.02, 6.4], [0, 0.0, 8.0]], wing = [[0.55, 0.2, -1.8], [3.4, 0, -3.3], [9.0, 0, -0.6], [6.4, 0, 0.5], [5.9, 0, 2.6], [4.1, 0, 1.5], [3.2, 0, 3.4], [1.9, 0, 2.1], [0.5, 0.1, 2.6]], V = [], I = [];
    for (const p of body) V.push(...p, 0); I.push(0, 2, 1, 1, 2, 6, 1, 6, 4, 2, 5, 6, 4, 6, 8, 5, 8, 6, 0, 1, 3, 3, 4, 7, 5, 3, 7, 4, 8, 7, 5, 7, 8, 8, 9, 11, 8, 11, 10); for (const s of [1, -1]) { const k = V.length / 4; for (const p of wing) V.push(p[0] * s, p[1], p[2], 1); for (let e = 2; e < 8; e++) I.push(k + 1, k + e, k + e + 1); I.push(k, k + 1, k + 8); }
    const inst = []; seed = 77; for (let k = 0; k < MOST; k++) { const g = k & 1, j = k >> 1; inst.push(1.2 + g * 2.4 + (j % 7) * 0.29 + (j > 6 ? 0.145 : 0) + some(-0.05, 0.05), [-8, 24, 8, -24][(j * 3 + 2) % 4], [6, 32, 58][(j * 2 + 1) % 3] - 13 * g, g); }
    flockV = gl.createVertexArray(); gl.bindVertexArray(flockV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); flockN = I.length; things.stats.meshes.flock = I.length / 3; things.lanes = inst;
    flockP = SPK.program(`layout(location=0) in vec4 aP; layout(location=1) in vec4 aI; uniform vec4 uAt, uGo; out vec3 vRp; out float vArmy; ${FLY}
      void main() { vec3 f; float ro; vec3 c = lane(aI, uAt.w, uTime, uGo.y, uGo.z, f, ro), r = normalize(vec3(-f.z, 0.0, f.x)), u = cross(r, f); float b = uTime * (3.3 + fract(aI.x * 3.7) * 0.7) + aI.x * 9.0, x = abs(aP.x), fl = 0.10 + 0.48 * sin(b), tip = 0.50 * sin(b - 0.9);
        vec3 q = aP.xyz; if (aP.w > 0.5) { float a = min(x, 3.4), o = max(x - 3.4, 0.0); q = vec3(sign(aP.x) * (a * cos(fl) + o * cos(fl + tip)), aP.y + a * sin(fl) + o * sin(fl + tip), aP.z); } q.y -= 0.45 * sin(b); q *= 1.0 - smoothstep(0.93, 1.0, uGo.z);
        q.xy = vec2(q.x * cos(ro) - q.y * sin(ro), q.x * sin(ro) + q.y * cos(ro)); vRp = uAt.xyz + c + r * q.x + u * q.y - f * q.z; vArmy = aI.w; gl_Position = uVP * vec4(vRp, 1.0); }`,
      `in vec3 vRp; in float vArmy; out vec4 outColor; void main() { vec3 n = normalize(cross(dFdx(vRp), dFdy(vRp)) + 1e-6); n *= sign(dot(n, -vRp) + 1e-6); vec3 a = mix(vec3(0.050, 0.020, 0.016), vec3(0.018, 0.022, 0.048), step(0.5, vArmy)), c = a * (uSunCol * max(dot(n, uSun), 0.0) + mix(uGnd, uHor, n.y * 0.5 + 0.5)) + a * uSunCol * 0.5 * max(dot(-n, uSun), 0.0); outColor = vec4(finish(air(c, vRp)), 1.0); }`);
  }

  /* ================================================= the list of things ================================================= */
  const KIND = { lamp: 1, perch: 0, nest: 0, net: 2, lantern: 4, branch: 5, crack: 3, flock: 9 }, BIG = { lamp: [5, 11.5], perch: [-2, 7], nest: [0.6, 4.6], net: [0.8, 5.5], lantern: [-0.7, 1.3], branch: [0, 1.7], crack: [0, 6.5] };   // (BIG: height of the middle, and how far it reaches from there: to know whether it can be seen)
  let P = null, PS = null;
  /* (in small steps, so that the page never stands still for long while it is being made) */
  const making = [() => paintSigns(), () => { P = SPK.program('out vec3 vRp, vN, vO; out vec4 vT, vU, vS;' + VS, FS); PS = SPK.program(PLACE + '\n}', 'out vec4 outColor; void main() { outColor = vec4(1.0); }'); },
    ...Object.entries({ lamp: () => lampMesh(1), lampFar: () => lampMesh(0), perch: perchMesh, nest: nestMesh, net: netMesh, lantern: lanternMesh, branch: branchMesh }).map(([k, f]) => () => { kinds[k] = toGpu(f(), k); }), () => {
    const c = crackMesh(); kinds.crack = toGpu(c, 'crack'); kinds.crack.data = new Float32Array(pack(c)); flockMesh(); for (const k in kinds) if (k !== 'crack') kinds[k].pile = null;
  }]; things.build = function () { for (const f of making) f(); }; things.build.steps = making;
  /* besides what every kind has (at, yaw, shown): lamp lit | perch r | net melt, gone, slip (which way it slides off, an angle like yaw) | lantern dir, glow | branch dir, ember (how much its end glows) | crack open, warm (a glow deep down) | flock r, n, scatter (yaw: where they go when they leave; 0 is over the mountains) */
  things.add = function (kind, at, o) {
    const t = Object.assign({ kind, at, yaw: 0, shown: true }, kind === 'lamp' ? { lit: 0 } : kind === 'perch' ? { r: 5 } : kind === 'net' ? { melt: [0, 0, 0, 0], gone: 0, slip: 0.6, since: [0, 0, 0, 0], bounce: [0, 0, 0, 0] } : kind === 'lantern' ? { dir: [0, 0, -1], glow: 0 } : kind === 'branch' ? { dir: [0, 0, -1], ember: 1 } : kind === 'crack' ? { open: 0, warm: 0 } : kind === 'flock' ? { r: 60, n: 14, scatter: 0, left: -1 } : {}, o);
    if (KIND[kind] === undefined) throw new Error('no such thing: ' + kind); const h = Math.sin(at[0] * 12.9898 + at[2] * 78.233) * 43758.5453; t.own = h - Math.floor(h); t.fire = 0; t.B = new Float32Array(12); if (kind === 'crack') { lay.t = t; lay.k = 0; lay.done = false; lay.x = NaN; } list.push(t); return t;
  };
  things.remove = function (t) { const i = list.indexOf(t); if (i >= 0) list.splice(i, 1); }; things.clear = function () { list.length = 0; lay.t = null; };
  /* where knot i (0..3) of a net is; give an array as `out` to have it filled instead of getting a new one */
  things.knot = function (net, i, out) { const c = Math.cos(net.yaw), s = Math.sin(net.yaw), x = KNOT[i][0], z = KNOT[i][1], o = out || [0, 0, 0]; o[0] = net.at[0] + x * c + z * s; o[1] = net.at[1] + KY; o[2] = net.at[2] - x * s + z * c; return o; };

  /* turn, size and place of a thing, without the camera (three rows of four) */
  function frame(t) {
    const B = t.B, k = t.kind; if (k === 'branch') {   // -z of the shape goes along dir
      const d = t.dir, l = Math.hypot(d[0], d[1], d[2]) || 1, x = -d[0] / l, y = -d[1] / l, z = -d[2] / l; let ax = z, az = -x, q = Math.hypot(ax, az); if (q < 0.02) { ax = Math.cos(t.yaw); az = -Math.sin(t.yaw); q = 1; } ax /= q; az /= q;   // (across: level)
      B[0] = ax; B[1] = y * az; B[2] = x; B[4] = 0; B[5] = z * ax - x * az; B[6] = y; B[8] = az; B[9] = -y * ax; B[10] = z; return; }
    let yaw = t.yaw, sx = 1; if (k === 'lantern') { const d = t.dir; if (Math.hypot(d[0], d[2]) > 0.02 * Math.abs(d[1])) t.face = Math.atan2(-d[0], -d[2]); yaw = t.face || 0; } else if (k === 'perch') sx = t.r / 5; const c = Math.cos(yaw), s = Math.sin(yaw); B[0] = c * sx; B[2] = s * sx; B[5] = 1; B[8] = -s * sx; B[10] = c * sx;
    if (k === 'lantern') { const a = 0.055 * Math.sin(SPK.time * 2.3 + t.own * 9) + 0.03 * Math.sin(SPK.time * 3.7 + t.own * 5), u = Math.cos(a), v = Math.sin(a); B[0] = c * u; B[1] = -c * v; B[4] = v; B[5] = u; B[8] = -s * u; B[9] = s * v; }   // (it sways a little on its ring)
  }
  things.ready = function (dt) {
    let n = 0; for (let i = 0; i < list.length; i++) { const t = list[i]; if (!t.shown) continue; n++; if (t.kind === 'flock') { if (t.scatter <= 0) t.left = -1; else if (t.left < 0) t.left = SPK.time; continue; } frame(t); if (t === lay.t) layCrack(t);
      if (t.kind === 'lamp') { const w = SPK.time + t.own * 40; t.fire = t.lit * (0.86 + 0.085 * Math.sin(w * 7.9) + 0.06 * Math.sin(w * 13.7 + 1.3) + 0.05 * Math.sin(w * 3.1 + Math.sin(w * 1.7) * 2)); }   // (the breathing of the fire)
      else if (t.kind === 'net') for (let e = 0; e < 4; e++) { const free = t.melt[e] >= 1; t.since[e] = free ? t.since[e] + (dt || 0) : 0; t.bounce[e] = free ? Math.sin(t.since[e] * 11) * Math.exp(-t.since[e] * 2.4) : 0; } }
    things.stats.shown = n;
  };
  const planes = new Float32Array(24);
  function send(P, t, G) {   // the numbers of one thing, then the call
    const B = t.B, c = SPK.cam, x = t.at[0] - c[0], y = t.at[1] - c[1], z = t.at[2] - c[2], k = t.kind; gl.uniform4f(P.u('uB0'), B[0], B[1], B[2], x); gl.uniform4f(P.u('uB1'), B[4], B[5], B[6], y); gl.uniform4f(P.u('uB2'), B[8], B[9], B[10], z); gl.uniform1f(P.u('uKind'), KIND[k]);
    if (k === 'lamp') { const a = t.own * 6.283, w = SPK.time + a; gl.uniform4f(P.u('uV'), t.lit, (t.own - 0.5) * 1.1, Math.cos(a * 7) * 0.20, Math.sin(a * 7) * 0.20); if (P === PS) { gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0); return; } gl.uniform4f(P.u('uFl'), x + 0.35 * Math.sin(w * 2.3), y + BOWL + 1.75 + 0.3 * Math.sin(w * 3.7), z + 0.35 * Math.cos(w * 2.9), t.fire); }
    else if (k === 'net') { const e = t.melt; gl.uniform4f(P.u('uV'), clamp(e[0], 0, 1), clamp(e[1], 0, 1), clamp(e[2], 0, 1), clamp(e[3], 0, 1)); gl.uniform4f(P.u('uW'), clamp(t.gone, 0, 1), Math.sin(t.slip), Math.cos(t.slip), 0); const b = t.bounce; gl.uniform4f(P.u('uX'), b[0], b[1], b[2], b[3]); }
    else if (k === 'crack') gl.uniform4f(P.u('uV'), t.open, t.warm, clamp((Math.hypot(x, y, z) - 40) * 0.012, 0, 0.6), 0); else if (k === 'lantern') { const d = t.dir, l = Math.hypot(d[0], d[2]), q = Math.hypot(l, d[1]); gl.uniform4f(P.u('uV'), q > 0 ? l / q : 1, q > 0 ? d[1] / q : 0, t.glow, 0); } else gl.uniform4f(P.u('uV'), k === 'branch' ? t.ember : k === 'perch' ? 25 / Math.max(t.r * t.r, 0.01) : 1, 0, 0, 0);
    gl.uniform1f(P.u('uSeed'), t.own * 9); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0);
  }
  /* the big program with its pictures: rock (1, 2), signs (3), noise (4) */
  let mats = null; function begin(sh) {
    const Q = sh ? PS : P; SPK.use(Q); if (sh) return Q; const m = mats || (mats = SPK.land.mats()); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.alb); gl.uniform1i(P.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, m.nrm); gl.uniform1i(P.u('uN'), 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texSg); gl.uniform1i(P.u('uSg'), 3); SPK.bindNoise(P, 4); return Q;
  }
  /* while the page loads every program draws one thing of no size at all: the chip makes it ready then, and not in the middle of a flight */
  function rehearse(sh) {
    const Q = begin(sh), G = kinds.lampFar; gl.uniform4f(Q.u('uB0'), 0, 0, 0, 0); gl.uniform4f(Q.u('uB1'), 0, 0, 0, 0); gl.uniform4f(Q.u('uB2'), 0, 0, 0, 0); gl.uniform1f(Q.u('uKind'), 0); gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0);
    if (!sh) { SPK.use(flockP); gl.uniform4f(flockP.u('uAt'), 0, 0, 0, 60); gl.uniform4f(flockP.u('uGo'), 0, 0, 1, 0); gl.disable(gl.CULL_FACE); gl.bindVertexArray(flockV); gl.drawElementsInstanced(gl.TRIANGLES, flockN, gl.UNSIGNED_SHORT, 0, 1); gl.enable(gl.CULL_FACE); } gl.bindVertexArray(null);
  }
  things.draw = function () {
    const sh = SPK.pass === 'shadow', c = SPK.cam, S = things.stats, page = window.FLYTEST; if (page && page.state === 'load') rehearse(sh); if (!list.length) return;
    frustumPlanes(sh ? SPK.shVP : SPK.vp, planes); let Q = null, tris = 0, draws = 0, armies = false;
    for (let i = 0; i < list.length; i++) {
      const t = list[i], k = t.kind; if (!t.shown) continue; if (k === 'flock') { armies = true; continue; } if (k === 'net' && t.gone >= 1) continue; if (k === 'crack' && (t.open <= 0 || t !== lay.t || !lay.done)) continue;
      const b = BIG[k], r = b[1] * (k === 'perch' ? Math.max(1, t.r / 5) : k === 'net' && t.gone > 0 ? 2.4 : 1), x = t.at[0] - c[0], y = t.at[1] - c[1] + b[0], z = t.at[2] - c[2]; if (!boxInFrustum(planes, x - r, y - r, z - r, x + r, y + r, z + r)) continue;
      const G = k === 'lamp' && Math.hypot(x, y, z) > (sh ? 45 : 105) ? kinds.lampFar : kinds[k]; if (!Q) Q = begin(sh);
      if (k === 'crack' && !sh) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -6); } send(Q, t, G); if (k === 'crack' && !sh) gl.disable(gl.POLYGON_OFFSET_FILL); tris += G.n / 3; draws++;
    }
    if (armies && !sh) {
      SPK.use(flockP); gl.disable(gl.CULL_FACE); gl.bindVertexArray(flockV);
      for (let i = 0; i < list.length; i++) { const t = list[i]; if (t.kind !== 'flock' || !t.shown || t.scatter >= 1) continue; const n = clamp(Math.round(t.n), 0, MOST); gl.uniform4f(flockP.u('uAt'), t.at[0] - c[0], t.at[1] - c[1], t.at[2] - c[2], t.r); gl.uniform4f(flockP.u('uGo'), t.yaw + Math.PI, t.left < 0 ? SPK.time : t.left, clamp(t.scatter, 0, 1), 0); gl.drawElementsInstanced(gl.TRIANGLES, flockN, gl.UNSIGNED_SHORT, 0, n); draws++; tris += flockN / 3 * n; }
      gl.enable(gl.CULL_FACE);
    }
    gl.bindVertexArray(null); if (!sh) { S.draws = draws; S.tris = tris; } else { S.shadowDraws = draws; S.shadowTris = tris; }
  };
})();
