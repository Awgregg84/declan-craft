/* ===== The test bay: how high the ground is at any spot, and where the trees stand =====
   Self-contained on purpose: it runs on the page and, as text, inside the background workers. */
function bayModule() {
  'use strict';
  const SEED = 777, SEA = 28, TOP = 118, c01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sst = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  function rng(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash3(a, b, c) {
    let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x3c6ef372, 0x165667b1) ^ Math.imul((c | 0) - 0x61c88647, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; return h >>> 0;
  }
  const h01 = (x, z, k) => { let n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(k | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  /* seeded simplex noise (after Stefan Gustavson, public domain) */
  const G3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]), F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  function noise(seed) {
    const rnd = rng(seed >>> 0), p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    const perm = new Uint8Array(512), pm = new Uint8Array(512); for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm[i] = perm[i] % 12; }
    return function (xin, yin) {
      const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s), t = (i + j) * G2, x0 = xin - (i - t), y0 = yin - (j - t), i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255; let n = 0, tt;
      tt = 0.5 - x0 * x0 - y0 * y0; if (tt > 0) { const g = pm[ii + perm[jj]] * 3; tt *= tt; n += tt * tt * (G3[g] * x0 + G3[g + 1] * y0); }
      tt = 0.5 - x1 * x1 - y1 * y1; if (tt > 0) { const g = pm[ii + i1 + perm[jj + j1]] * 3; tt *= tt; n += tt * tt * (G3[g] * x1 + G3[g + 1] * y1); }
      tt = 0.5 - x2 * x2 - y2 * y2; if (tt > 0) { const g = pm[ii + 1 + perm[jj + 1]] * 3; tt *= tt; n += tt * tt * (G3[g] * x2 + G3[g + 1] * y2); }
      return 70 * n;
    };
  }
  const nC = noise(SEED ^ 0x1a2b3c), nE = noise(SEED ^ 0x2b3c4d), nR = noise(SEED ^ 0x3c4d5e), nD = noise(SEED ^ 0x4d5e6f), nT = noise(SEED ^ 0x5e6f70), nM = noise(SEED ^ 0x6f7081);
  function fbm(n, x, z, oct) { let s = 0, a = 1, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += a * n(x * f, z * f); t += a; a *= 0.5; f *= 2.03; } return s / t; }
  const PEAKS = [[-70, -170, 58, 0.98], [40, -226, 70, 1.10], [-196, -196, 70, 0.95], [172, -186, 56, 0.80], [-60, -400, 110, 0.95], [310, -180, 70, 0.75], [-350, -180, 80, 0.9], [140, -400, 90, 0.95]];
  const ISLES = [[70, 74, 24, 11, 0.8], [-34, 128, 34, 19, 0.85], [104, 46, 7.5, 19, 0.42], [119, 60, 5.5, 13, 0.42], [92, 66, 4.5, 9, 0.42], [-120, 190, 60, 24, 0.9],
    [-30, 58, 7.6, 27, 0.42, 25], [-56, 66, 7.8, 17.5, 0.42, 15.5], [-8, 76, 7.8, 19.5, 0.42, 17.5]];   // (the last three are the tall sea rocks of the second mission: cut off flat at the last number, so that a nest and two guards can sit on them)
  /* open places without trees: where you start, the five great lamps, the three sea rocks. [x, z, how far] */
  const CLEAR = [[30, -10, 17], [15, -91, 14], [-95, 6, 13], [-18, 153, 13], [68, 75, 13], [-70, -170, 16], [-30, 58, 15], [-56, 66, 14], [-8, 76, 14]];
  const open = (x, z) => { let o = 0; for (const c of CLEAR) { const d = Math.hypot(x - c[0], z - c[1]); if (d < c[2]) o = Math.max(o, 1 - sst(c[2] * 0.6, c[2], d)); } return o; };
  /* fills out: [height, how far inland, how much it wants to be forest]; returns the height */
  const S = [0, 0, 0];
  function spot(x, z, out) {
    const wx = x + 20 * nE(x * 0.0065, z * 0.0065) + 6 * nD(x * 0.023, z * 0.023), wz = z + 20 * nR(x * 0.0065 + 9, z * 0.0065) + 6 * nT(x * 0.023, z * 0.023 + 5);
    const coast = 8 + 92 * sst(48, 170, Math.abs(wx - 14)) - 30 * sst(170, 420, Math.abs(wx - 14)), e = coast - wz, hill = fbm(nM, x * 0.011, z * 0.011, 4), fine = fbm(nC, x * 0.045, z * 0.045, 3);
    let h;
    if (e < 0) h = SEA + 0.4 + Math.max(-27, e * 0.17 - 0.0011 * e * e) + fine * Math.min(1.6, -e * 0.05);
    else h = SEA + 0.4 + 2.4 * sst(0, 16, e) + e * 0.045 + (hill * 7 + 2.2) * sst(12, 70, e) + fine * 1.1 * sst(8, 40, e);
    const cl = sst(-52, -96, wx) * (1 - sst(150, 260, e)); h += cl * (13 + 5 * hill) * sst(1.5, 8.5, e);
    const m = sst(40, 168, e);
    if (m > 0) {
      let sum = 0, b = 1, dx = 0, dz = 0, px = x * 0.0058 + 3.7, pz = z * 0.0058 - 2.2;
      for (let k = 0; k < 6; k++) { const n0 = nR(px, pz), gx = (nR(px + 0.02, pz) - n0) * 50, gz = (nR(px, pz + 0.02) - n0) * 50; dx += gx * 0.62; dz += gz * 0.62; sum += b * n0 / (1 + dx * dx + dz * dz); b *= 0.54; const qx = px * 1.62 - pz * 1.18; pz = px * 1.18 + pz * 1.62; px = qx; }
      let mass = 0.05; for (const [cx, cz, r, k] of PEAKS) { const d = Math.hypot(x - cx, z - cz) / r; mass += k * Math.exp(-d * d * 1.3) * (0.75 + 0.25 / (0.25 + d * 1.6)); }
      let rg = 0, ra = 0.55, rf = 0.0125; for (let k = 0; k < 4; k++) { const v = 1 - Math.abs(nT(x * rf + k * 5.3 + 0.5 * sum, z * rf - k * 2.9)); rg += ra * v * v; ra *= 0.5; rf *= 2.1; }
      h += m * (2 + 92 * Math.pow(mass, 1.25) * (0.66 + 0.56 * sum + 0.34 * (rg - 0.42)) + 11 * Math.max(-0.7, sum));
    }
    for (const [cx, cz, rad, hh, sharp, cap] of ISLES) { const d = cap ? Math.hypot(x - cx, z - cz) / rad : Math.hypot(wx - cx, wz - cz) / rad; if (d < 1.5) { const q = SEA - 7 + (hh + 7) * Math.pow(c01(1.5 - d) / 1.5, sharp) * (1.45 - 0.25 * hill) + fine * 1.2; h = Math.max(h, cap ? Math.min(q + fine * 1.5, SEA + cap + fine * 0.25) : q); } }
    const vd = Math.hypot(x - 430, z + 430); if (vd < 270) { const cone = 72 * Math.pow(1 - vd / 270, 1.5), crater = 20 * (1 - sst(12, 30, vd)); h = Math.max(h, SEA + 4 + cone * 1.12 - crater + fine * 1.5); }
    if (h > 100) h = 100 + 17.5 * (1 - Math.exp(-(h - 100) / 30));
    h = h < 8 ? 8 : h > TOP ? TOP : h;
    if (out) { out[0] = h; out[1] = e; out[2] = nT(x * 0.012 + 3, z * 0.012) + 0.35 * nD(x * 0.05, z * 0.05); }
    return h;
  }
  const H = (x, z) => spot(x, z, null);
  /* what kind of place: 0 sea, 1 beach, 2 meadow, 3 forest, 6 high rock */
  const kindOf = o => { const r = Math.round(o[0]); return r < SEA ? 0 : r <= SEA + 2 && o[1] < 30 ? 1 : r >= 90 ? 6 : o[2] > -0.12 && r > SEA + 3 && r < 74 ? 3 : 2; };

  /* 1 where the sun reaches, 0 behind a mountain, soft in between */
  function sunAt(x, y, z, sun) { let t = 5, s = 1; for (let i = 0; i < 11; i++) { s = Math.min(s, 0.5 + (y + sun[1] * t - H(x + sun[0] * t, z + sun[2] * t)) / (t * 0.075)); if (s <= 0) return 0; t *= 1.42; } return sst(0, 1, s); }
  /* one square of ground, ready to draw. Each point: place (3 floats), normal and shade (4 bytes), sand / rock / snow / forest floor (4 bytes), sun (1 byte, 3 spare) */
  const N = 32;
  function tile(x0, z0, size, sun) {
    const st = size / N, W = N + 3, hs = new Float32Array(W * W), wood = new Uint8Array(W * W), nv = (N + 1) * (N + 1) + 4 * (N + 1), buf = new ArrayBuffer(nv * 24), F = new Float32Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf);
    let lo = 1e9, hi = -1e9, v = 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i; hs[k] = spot(x0 + (i - 1) * st, z0 + (j - 1) * st, S); wood[k] = kindOf(S) === 3 ? 255 : 0; }
    const G = size > 256 ? 16 : 8, sg = new Float32Array((G + 1) * (G + 1)), gs = size / G; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const x = x0 + i * gs, z = z0 + j * gs; sg[j * (G + 1) + i] = sunAt(x, H(x, z) + 1.6, z, sun); }
    const lit = (i, j) => { const u = i * G / N, w = j * G / N, a = Math.min(G - 1, u | 0), b = Math.min(G - 1, w | 0), p = u - a, q = w - b, k = b * (G + 1) + a; return (sg[k] * (1 - p) + sg[k + 1] * p) * (1 - q) + (sg[k + G + 1] * (1 - p) + sg[k + G + 2] * p) * q; };
    const put = (i, j, drop) => {
      const k = (j + 1) * W + i + 1, y = hs[k], nx = hs[k - 1] - hs[k + 1], nz = hs[k - W] - hs[k + W], l = Math.hypot(nx, 2 * st, nz), o = v * 24, f = v * 6, cur = (hs[k - 1] + hs[k + 1] + hs[k - W] + hs[k + W]) * 0.25 - y, x = x0 + i * st, z = z0 + j * st, ny = 2 * st / l;
      F[f] = i * st; F[f + 1] = y - drop + 1; F[f + 2] = j * st;
      I8[o + 12] = 127 * nx / l; I8[o + 13] = 127 * ny; I8[o + 14] = 127 * nz / l; I8[o + 15] = 127 * Math.max(0.35, Math.min(1, 0.86 - cur / st * 0.55));
      const q = h01(Math.floor(x * 0.5), Math.floor(z * 0.5), 5) - 0.5, steep = 1 - ny, sand = 1 - sst(SEA + 1.6, SEA + 3.4, y + q * 0.5), rock = Math.max(sst(0.15, 0.33, steep + q * 0.05), sst(66, 84, y + q * 6) * 0.72), snow = sst(84, 96, y + q * 6 - steep * 22) * sst(0.56, 0.26, steep);
      U8[o + 16] = 255 * sand * (1 - rock * 0.9); U8[o + 17] = 255 * rock; U8[o + 18] = 255 * snow; U8[o + 19] = wood[k]; U8[o + 20] = 255 * lit(i, j); if (y - drop < lo) lo = y - drop; if (y > hi) hi = y; v++;
    };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) put(i, j, 0);
    const D = st * 1.6 + 0.4; for (let i = 0; i <= N; i++) put(i, 0, D); for (let i = 0; i <= N; i++) put(i, N, D); for (let j = 0; j <= N; j++) put(0, j, D); for (let j = 0; j <= N; j++) put(N, j, D);   // (skirts: they hide the seams between big and small squares)
    return { buf, lo, hi: hi + 1 };
  }
  /* the trees of one 64 x 64 region, sorted by kind (0 broad, 1 birch, 2 fir); 8 numbers each: place, size, turn, stretch, colour number,
     colour number + 31 x how much sun gets past the mountains */
  function trees(rx, rz, sun) {
    const out = [[], [], []]; let lo = 999, hi = 0;
    for (let cz = rz * 4; cz < rz * 4 + 4; cz++) for (let cx = rx * 4; cx < rx * 4 + 4; cx++) {
      const tr = rng(hash3(SEED + 7, cx, cz));
      for (let k = 0; k < 8; k++) {
        const x = cx * 16 + ((tr() * 16) | 0), z = cz * 16 + ((tr() * 16) | 0), roll = tr(), kr = tr(), hr = tr(); spot(x, z, S); const th = Math.round(S[0]), tb = kindOf(S);
        if (th <= SEA || th > 108 || CLEAR.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
        const dens = tb === 3 ? 0.8 : tb === 2 ? 0.07 : tb === 6 && th < 96 ? 0.05 : 0; if (roll >= dens) continue;
        const kind = tb === 3 ? (kr < c01((th - 40) / 18) + 0.12 ? 2 : kr > 0.8 ? 1 : 0) : tb === 2 ? (kr < 0.15 ? 1 : 0) : 2;
        const sl = Math.abs(H(x + 1.5, z + 0.5) - H(x - 0.5, z + 0.5)) + Math.abs(H(x + 0.5, z + 1.5) - H(x + 0.5, z - 0.5)); if (sl > 2.6) continue;
        const y = H(x + 0.5, z + 0.5) + 1; out[kind].push(x + 0.5, y - 0.15, z + 0.5, 0.82 + hr * 0.42, h01(x, z, 1) * 6.283, 0.9 + h01(x, z, 2) * 0.25, h01(x, z, 3), h01(x, z, 4) * 0.98 + 0.01 + Math.round(31 * sunAt(x + 0.5, y + 5, z + 0.5, sun))); if (y < lo) lo = y; if (y > hi) hi = y;
      }
    }
    return { a: out.map(a => new Float32Array(a)), lo: lo - 1, hi: hi + 16 };
  }
  /* tufts of grass for one 8 x 8 cell; 8 numbers each: place, turn, size, slope, slope, colour */
  function grass(cx, cz) {
    const out = [], a0 = cx * 16, b0 = cz * 16;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const a = a0 + i, b = b0 + j, x = cx * 8 + (i + h01(a, b, 1)) * 0.5, z = cz * 8 + (j + h01(a, b, 2)) * 0.5; spot(x, z, S); const y = S[0], wood = kindOf(S) === 3; if (y < SEA + 2.9 || y > 66 || h01(a, b, 3) < (wood ? 0.62 : 0.08)) continue;
      const sx = H(x + 0.5, z) - H(x - 0.5, z), sz = H(x, z + 0.5) - H(x, z - 0.5); if (Math.hypot(sx, sz) > 0.62) continue;
      out.push(x, y + 0.97, z, h01(a, b, 4) * 6.283, (0.75 + h01(a, b, 5) * 0.65) * (wood ? 0.8 : 1), sx, sz, h01(a >> 3, b >> 3, 6));
    }
    return new Float32Array(out);
  }
  /* a coarse map of heights, some rows at a time (for the sea's depth and the mountains' long shadows) */
  function rows(x0, z0, step, n, r0, r1) { const d = new Float32Array(n * (r1 - r0)); for (let z = r0; z < r1; z++) for (let x = 0; x < n; x++) d[(z - r0) * n + x] = H(x0 + (x + 0.5) * step, z0 + (z + 0.5) * step); return d; }
  return { SEA, H, spot, open, kindOf, tile, trees, grass, rows, N };
}
/* the background worker's own few lines */
function bayWorker() {
  const bay = bayModule();
  onmessage = e => { const m = e.data; let r, t = [];
    if (m.k === 'tile') { r = bay.tile(m.x, m.z, m.s, m.sun); t = [r.buf]; } else if (m.k === 'trees') { r = bay.trees(m.x, m.z, m.sun); t = r.a.map(a => a.buffer); } else if (m.k === 'grass') { r = bay.grass(m.x, m.z); t = [r.buffer]; } else if (m.k === 'rows') { r = bay.rows(m.x, m.z, m.s, m.n, m.a, m.b); t = [r.buffer]; }
    postMessage({ id: m.id, r }, t); };
}
