/* ===== Smooth dragons made by subdivision: a low-polygon control cage built in code (torso, neck, forked head, tail, legs
   with toes, wing arms), smoothed with two rounds of Catmull-Clark; bone weights, scale coordinates and colours ride
   along through the smoothing. Horns, claws, spines, teeth, eyes and finger bones are small extra meshes. A second cage with
   the legs tucked up gives them a shape of their own for flying; the wing skins are stretched between the bones for each pose.
   There can be many at once: your own with everything, the others with a light body of a quarter as many triangles (the same shape,
   colours and bones), and babies, which are the same animal with other sizes. RainWings can fade into what is behind them.
   What a dragon can have besides its tribe, its pose, hide, flash and warm:
     look      its own colours: { body, second, belly, wing, horn } each [r, g, b] (linear) or null, and pattern 0 to 5 (see PATTERNS). Any choice is made to go together
     pose.mood and pose.moodK (0 to 1)   how it feels (see MOODS). The face glides there by itself; ears, neck, mouth and tail join in
     pose.hug  pose.cheer  pose.sit (0 to 1)   arms and wings round somebody (two of the same size stand 2.1 apart, face to face; a smaller one should hang 5.5 times the difference of their scales higher, so that their heads are level); up on the hind legs with the wings in the air; sitting on its haunches
     pose.shy  pose.peek (0 to 1, -1 to 1)   both front paws over its eyes while it sits (grown-up ones only); one paw sinks, so that it can peep
     mask, loose, ribbon   a painted wooden mask 'red' or 'blue', how loosely it sits, and a scarf. toss(d) makes the mask fly off. spot(d, 'knot') is the bow at the back of the head
   The file goes: bones, looks, spine, cage, smoothing, small parts, skins, moving, shaders, building, many dragons, drawing, masks and scarves, places ===== */
(function () {
  'use strict';
  const SPK = window.SPK, D2R = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  /* ================================================= the bones ================================================= */
  const MID = ['pel', 'sp', 'chest', 'n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'head', 'jaw', 'tu', 'tl', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'];
  const SIDE = ['ua', 'fa', 'ha', 'to', 'th', 'sh', 'me', 'ht', 'wu', 'wf', 'wh', 'f1a', 'f1b', 'f2a', 'f2b', 'f3a', 'f3b', 'f4a', 'f4b', 'ear'];
  const BI = {}; MID.forEach((n, i) => { BI[n] = i; }); SIDE.forEach((n, i) => { BI[n] = MID.length + i; BI[n + 'L'] = MID.length + SIDE.length + i; });
  const NB = MID.length + SIDE.length * 2, mirB = i => i < MID.length ? i : i < MID.length + SIDE.length ? i + SIDE.length : i - SIDE.length;
  /* the face has a few more, which only ride on the head and the jaw: brow, eye, corner of the mouth above and below, each right and left. While a dragon is calm they do just what head and jaw do */
  const BROW = NB, EYES = NB + 2, LIPU = NB + 4, LIPL = NB + 6, MASK = NB + 8, NT = NB + 9, NODES = 9, WIDTH = NT * 3 + NODES * 4;   // (MASK: a wooden mask, which may slip. Behind the bones there is room for the two ends of a scarf: NODES places each, with the way it is wide there)
  /* weights are little lists [bone, w, bone, w ...] */
  const W = o => { const r = []; for (const k in o) r.push(BI[k], o[k]); return r; };
  const wMix = (a, b, t) => { const m = {}; for (let i = 0; i < a.length; i += 2) m[a[i]] = (m[a[i]] || 0) + a[i + 1] * (1 - t); for (let i = 0; i < b.length; i += 2) m[b[i]] = (m[b[i]] || 0) + b[i + 1] * t; const r = []; for (const k in m) r.push(+k, m[k]); return r; };

  /* ============================================ the looks of the tribes ============================================ */
  const C = SPK.lin;
  const TRIBES = {
    sky: { back: C('#3a0705'), mid: C('#8a1206'), side: C('#c23a08'), belly: C('#eba93c'), accent: C('#ffa31f'), horn: C('#2c1a16'), hornTip: C('#caa77a'), memb: C('#cf5c14'), membEdge: C('#7a1006'), deep: C('#a11a06'), gold: C('#dd7a12'), glow: C('#ff7a1c'), eye: C('#ffc21a'), eye2: C('#e8560a'), wing: 1.06 },
    sea: { back: C('#07264d'), mid: C('#0f5c86'), side: C('#1c8f8f'), belly: C('#9fdcc0'), accent: C('#4de0d0'), horn: C('#143044'), hornTip: C('#9fd0d8'), memb: C('#146f8f'), membEdge: C('#0a2f66'), deep: C('#0b4a86'), gold: C('#30b09e'), glow: C('#38d8c8'), eye: C('#8ff0c0'), eye2: C('#128a8a'), wing: 0.97, webs: 1, stripes: 1, fin: 1 },
    ice: { back: C('#4f7ea8'), mid: C('#86aecb'), side: C('#a9c5da'), belly: C('#cfdfea'), accent: C('#7fc4f0'), horn: C('#6f93b5'), hornTip: C('#dff0fa'), memb: C('#7fb0d6'), membEdge: C('#3f78b4'), deep: C('#5b93c9'), gold: C('#bcdff2'), glow: C('#a8dcff'), eye: C('#9fe4ff'), eye2: C('#2a7fd0'), wing: 0.98, whip: 1, spikes: 1 },
    rain: { back: C('#0d6b3c'), mid: C('#1f9e4a'), side: C('#26a99a'), belly: C('#f2d25a'), accent: C('#e0409a'), horn: C('#3a2a55'), hornTip: C('#d9c0f0'), memb: C('#a8336f'), membEdge: C('#3f2a9a'), deep: C('#6f2496'), gold: C('#dc4f86'), glow: C('#ff8f3a'), eye: C('#c8f04a'), eye2: C('#2a9a3a'), wing: 0.97, frill: 1, curl: 1, shift: 1 },
    sand: { back: C('#8a5f28'), mid: C('#b98c45'), side: C('#cda965'), belly: C('#e6cf98'), accent: C('#c0883a'), horn: C('#5a4128'), hornTip: C('#e8d2a4'), memb: C('#cf9f56'), membEdge: C('#8c5f2c'), deep: C('#a06a2e'), gold: C('#dfb970'), glow: C('#ffcf7a'), eye: C('#15110f'), eye2: C('#050404'), wing: 1.0, barb: 1 },
    night: { back: C('#0c0a18'), mid: C('#1d1538'), side: C('#33235e'), belly: C('#5b4a92'), accent: C('#8a6fe0'), horn: C('#15121e'), hornTip: C('#a9a3c8'), memb: C('#2a1c5a'), membEdge: C('#0d0a22'), deep: C('#190f3e'), gold: C('#4c3199'), glow: C('#7a4fe0'), eye: C('#b9a4ff'), eye2: C('#5a34d0'), wing: 1.02, stars: 1 },
    mud: { back: C('#3d2413'), mid: C('#6b4020'), side: C('#8f5a28'), belly: C('#d69a45'), accent: C('#e0922c'), horn: C('#2a1c12'), hornTip: C('#b98f5a'), memb: C('#8a4f20'), membEdge: C('#4a2812'), deep: C('#68330f'), gold: C('#bd752b'), glow: C('#e88a2a'), eye: C('#ffb43a'), eye2: C('#9a5410'), wing: 0.94, bulk: 1, flat: 1 },
  };

  /* ================================= the spine: rings from the skull base to the tail tip ================================= */
  /*           z      y     half-width  up   down */
  const SPINE = [
    [-2.90, 3.62, .182, .185, .205], [-2.69, 3.66, .186, .192, .212], [-2.46, 3.62, .194, .204, .230], [-2.23, 3.48, .208, .222, .255], [-2.03, 3.25, .230, .246, .288],
    [-1.84, 2.96, .262, .282, .335], [-1.62, 2.66, .310, .325, .400], [-1.33, 2.38, .378, .385, .490], [-1.00, 2.15, .448, .440, .590],
    [-.68, 1.99, .515, .478, .680], [-.33, 1.90, .545, .490, .715], [.02, 1.87, .530, .480, .690], [.36, 1.87, .485, .450, .610], [.75, 1.89, .435, .415, .490],
    [1.12, 1.91, .400, .390, .415], [1.47, 1.92, .405, .390, .400], [1.82, 1.91, .395, .375, .385], [2.15, 1.87, .335, .330, .345],
    [2.48, 1.80, .272, .275, .280], [2.83, 1.71, .225, .230, .230], [3.18, 1.59, .190, .195, .195], [3.53, 1.46, .160, .165, .165], [3.87, 1.32, .134, .138, .138], [4.20, 1.18, .111, .115, .115],
    [4.52, 1.06, .090, .094, .094], [4.82, .97, .070, .074, .074], [5.10, .92, .052, .055, .055], [5.36, .91, .036, .038, .038], [5.60, .93, .018, .020, .020]];
  const NR = SPINE.length, LAST = NR - 1;
  /* where one bone hands over to the next, in ring numbers */
  const CHAIN = [['head', 0], ['n5', 1.4], ['n4', 2.8], ['n3', 4.2], ['n2', 5.6], ['n1', 7.0], ['n0', 8.4], ['chest', 12.6], ['sp', 14.2], ['pel', 17.4], ['t0', 19], ['t1', 20.2], ['t2', 21.4], ['t3', 22.5], ['t4', 23.6], ['t5', 24.7], ['t6', 25.8], ['t7', 26.9], ['t8', 99]];
  function spineW(r) {
    const o = []; let rest = 1;
    for (let i = 0; i < CHAIN.length; i++) { const e = i < CHAIN.length - 1 ? sst(CHAIN[i][1] - .85, CHAIN[i][1] + .85, r) : 0, w = rest * (1 - e); if (w > 0.002) o.push(BI[CHAIN[i][0]], w); rest *= e; if (rest < 0.002) break; }
    return o;
  }
  const cr = (a, b, c, d, t) => .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function makeSpine(T) {
    const S = SPINE.map((r, i) => {
      let [z, y, w, u, d] = r; if (z < -1) z = -1 + (z + 1) * .915;
      if (T.bulk) { const k = sst(4, 9, i) * (1 - sst(16, 22, i)); w *= 1 + .30 * k; u *= 1 + .05 * k; d *= 1 + .16 * k; const n = 1 - sst(6, 10, i); w *= 1 + .26 * n; u *= 1 + .14 * n; d *= 1 + .14 * n; if (i > 17) { w *= 1.12; } }
      if (T.whip && i > 17) { const k = 1 - .42 * sst(17, 24, i); w *= k; u *= k; d *= k; }
      return [z, y, w, u, d];
    });
    const val = (r, k) => { const i = clamp(Math.floor(r), 0, LAST - 1), t = r - i, g = j => S[clamp(j, 0, LAST)][k]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), t); };
    const at = r => { const e = .04, z = val(r, 0), y = val(r, 1), a = [0, val(r - e, 1), val(r - e, 0)], b = [0, val(r + e, 1), val(r + e, 0)], tan = norm(sub(r < e ? [0, y, z] : a, b).map(v => -v)); return { c: [0, y, z], tan, up: [0, tan[2], -tan[1]], w: val(r, 2), u: val(r, 3), d: val(r, 4) }; };
    return { S, at };
  }

  /* ================================================= the cage ================================================= */
  /* what a cage point carries: 0-2 place, 3-4 scale coordinates, 5 back-to-belly, 6 nose-to-tail, 7 belly plates, 8-9 which way the
     scales lie, 10 mouth, 11 limb, 12 head, then one weight per bone */
  const NA = 13, STR = NA + NB;
  function Cage() { this.v = []; this.f = []; this.fine = []; this.crease = new Map(); this.mid = []; }
  Cage.prototype.pt = function (p, a, w, centre) { const r = new Float32Array(STR); r[0] = p[0]; r[1] = p[1]; r[2] = p[2]; r[3] = a.uv[0]; r[4] = a.uv[1]; r[5] = a.d; r[6] = a.l || 0; r[7] = a.b || 0; r[8] = a.fl ? a.fl[0] : 1; r[9] = a.fl ? a.fl[1] : 0; r[10] = a.m || 0; r[11] = a.li || 0; r[12] = a.h || 0; for (let i = 0; i < w.length; i += 2) r[NA + w[i]] += w[i + 1]; this.v.push(r); this.mid.push(!!centre); return this.v.length - 1; };
  Cage.prototype.face = function (q, fine) { this.f.push(q); this.fine.push(fine ? 1 : 0); };
  Cage.prototype.sharp = function (list, s, closed) { for (let i = 0; i + (closed ? 0 : 1) < list.length; i++) { const a = list[i], b = list[(i + 1) % list.length]; this.crease.set(a < b ? a * 65536 + b : b * 65536 + a, s); } };
  Cage.prototype.P = function (i) { const r = this.v[i]; return [r[0], r[1], r[2]]; };
  Cage.prototype.strip = function (A, B, fine, skip) { for (let i = 0; i + 1 < A.length; i++) if (!skip || !skip(i)) this.face([A[i], B[i], B[i + 1], A[i + 1]], fine); };   // A in front of B, both listed top to bottom
  Cage.prototype.sleeve = function (p, q, fine) { const n = p.length; for (let i = 0; i < n; i++) this.face([p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]], fine); };    // q further out than p, listed anticlockwise seen from outside
  Cage.prototype.mirror = function () {
    const n = this.v.length, map = []; for (let i = 0; i < n; i++) { if (this.mid[i]) { this.v[i][0] = 0; map.push(i); const r = this.v[i]; for (let b = MID.length; b < MID.length + SIDE.length; b++) { const m = (r[NA + b] + r[NA + b + SIDE.length]) / 2; r[NA + b] = r[NA + b + SIDE.length] = m; } } else { const r = this.v[i].slice(); r[0] = -r[0]; for (let b = 0; b < NB; b++) r[NA + mirB(b)] = this.v[i][NA + b]; map.push(this.v.length); this.v.push(r); } }
    const m = this.f.length; for (let i = 0; i < m; i++) { this.f.push(this.f[i].map(k => map[k]).reverse()); this.fine.push(this.fine[i]); }
    for (const [k, s] of [...this.crease]) { const a = map[Math.floor(k / 65536)], b = map[k % 65536]; this.crease.set(a < b ? a * 65536 + b : b * 65536 + a, s); }
  };

  /* which edges a mesh has (from ea to eb, between the faces f1 and f2), and which edges and faces meet in each point: those of point v are le[pe[v]] up to le[pe[v + 1]], and the same for faces with lf, pf */
  function edges(M) {
    const F = M.f, n = M.n; let c = 0; for (const f of F) c += f.length; const eid = new Map(), ea = new Int32Array(c), eb = new Int32Array(c), f1 = new Int32Array(c).fill(-1), f2 = new Int32Array(c).fill(-1), es = new Float64Array(c), pe = new Int32Array(n + 1), pf = new Int32Array(n + 1); let ne = 0;
    const fe = F.map((f, fi) => { const m = f.length, o = new Array(m); for (let i = 0; i < m; i++) { const x = f[i], y = f[i + 1 < m ? i + 1 : 0], a = x < y ? x : y, b = x < y ? y : x, k = a * 65536 + b; let e = eid.get(k); if (e === undefined) { e = ne++; eid.set(k, e); ea[e] = a; eb[e] = b; f1[e] = fi; es[e] = M.crease.get(k) || 0; pe[a + 1]++; pe[b + 1]++; } else f2[e] = fi; o[i] = e; pf[x + 1]++; } return o; });
    for (let v = 0; v < n; v++) { pe[v + 1] += pe[v]; pf[v + 1] += pf[v]; } const le = new Int32Array(pe[n]), lf = new Int32Array(pf[n]), at = pe.slice(), bt = pf.slice(); for (let e = 0; e < ne; e++) { le[at[ea[e]]++] = e; le[at[eb[e]]++] = e; } F.forEach((f, i) => { for (const a of f) lf[bt[a]++] = i; });
    return { fe, ne, ea, eb, f1, f2, es, pe, le, pf, lf };
  }
  const blend = (O, d, V, s, k, a, b) => { for (let i = a; i < b; i++) O[d + i] += V[s + i] * k; };
  /* how sharp a point is: 0 smooth, 1 it stays on the creases that run through it (sharpN of them) */
  let sharpN = 0; function sharpness(E, v) { let m = 0, c = 0; for (let i = E.pe[v]; i < E.pe[v + 1]; i++) { const e = E.le[i]; if (E.es[e] > 0 || E.f2[e] < 0) { m++; c += E.f2[e] < 0 ? 9 : E.es[e]; } } sharpN = m; return m >= 2 ? Math.min(1, c / m) : 0; }
  /* one round of Catmull-Clark with half-sharp creases; every number a point carries is smoothed the same way */
  function subdivide(M) {
    const nv = M.n, V = M.v, F = M.f, S = M.s, E = M.e || edges(M), { fe, ne, ea, eb, f1, f2, es, pe, le, pf, lf } = E, nf = F.length, n = nv + nf + ne, O = new Float32Array(n * S), fo = nv, eo = nv + nf;
    const put = (d, s, k) => blend(O, d * S, V, s * S, k, 0, S), putO = (d, s, k) => blend(O, d * S, O, s * S, k, 0, S);
    for (let i = 0; i < nf; i++) for (const a of F[i]) put(fo + i, a, 1 / F[i].length);
    for (let e = 0; e < ne; e++) { const s = f2[e] >= 0 ? Math.min(1, es[e]) : 1; if (s < 1) { put(eo + e, ea[e], .25 * (1 - s)); put(eo + e, eb[e], .25 * (1 - s)); putO(eo + e, fo + f1[e], .25 * (1 - s)); putO(eo + e, fo + f2[e], .25 * (1 - s)); } if (s > 0) { put(eo + e, ea[e], .5 * s); put(eo + e, eb[e], .5 * s); } }
    for (let v = 0; v < nv; v++) {
      const k = pe[v + 1] - pe[v], g = pf[v + 1] - pf[v], s = sharpness(E, v);
      if (s < 1) { const q = 1 - s; put(v, v, q * (k - 3) / k); for (let i = pf[v]; i < pf[v + 1]; i++) putO(v, fo + lf[i], q / (k * g)); for (let i = pe[v]; i < pe[v + 1]; i++) { const e = le[i]; put(v, ea[e], q / (k * k)); put(v, eb[e], q / (k * k)); } }
      if (s > 0) { if (sharpN === 2) { put(v, v, .75 * s); for (let i = pe[v]; i < pe[v + 1]; i++) { const e = le[i]; if (es[e] > 0 || f2[e] < 0) put(v, ea[e] === v ? eb[e] : ea[e], .125 * s); } } else put(v, v, s); }
    }
    const G = [], fine = [], crease = new Map();
    F.forEach((f, i) => { const m = f.length; for (let j = 0; j < m; j++) { G.push([f[j], eo + fe[i][j], fo + i, eo + fe[i][(j + m - 1) % m]]); fine.push(M.fine[i]); } });
    for (let e = 0; e < ne; e++) if (es[e] > 1) { const c = eo + e; crease.set(Math.min(ea[e], c) * 65536 + Math.max(ea[e], c), es[e] - 1); crease.set(Math.min(eb[e], c) * 65536 + Math.max(eb[e], c), es[e] - 1); }
    return { n, v: O, s: S, f: G, fine, crease, eo, fo, fe };
  }
  /* only where a mesh's own points go in the next round (that round's new points are not made): the first b numbers of each */
  function settle(M, E, b) {
    const V = M.v, S = M.s, F = M.f, O = V.slice(), { ea, eb, f2, es, pe, le, pf, lf } = E; for (let v = 0; v < M.n; v++) {
      const d = v * S, k = pe[v + 1] - pe[v], s = sharpness(E, v); for (let i = 0; i < b; i++) O[d + i] = 0;
      if (s < 1) { const q = 1 - s, w = q / (k * k), g = q / (k * (pf[v + 1] - pf[v])); blend(O, d, V, d, q * (k - 3) / k + w * k, 0, b); for (let i = pe[v]; i < pe[v + 1]; i++) { const e = le[i]; blend(O, d, V, (ea[e] === v ? eb[e] : ea[e]) * S, w, 0, b); } for (let i = pf[v]; i < pf[v + 1]; i++) { const p = F[lf[i]]; for (let j = 0; j < p.length; j++) blend(O, d, V, p[j] * S, g / p.length, 0, b); } }
      if (s > 0) { if (sharpN === 2) { blend(O, d, V, d, .75 * s, 0, b); for (let i = pe[v]; i < pe[v + 1]; i++) { const e = le[i]; if (es[e] > 0 || f2[e] < 0) blend(O, d, V, (ea[e] === v ? eb[e] : ea[e]) * S, .125 * s, 0, b); } } else blend(O, d, V, d, s, 0, b); }
    } return O;
  }

  /* ======================================= a pile of finished triangles ======================================= */
  function Pile() { this.p = []; this.n = []; this.b = []; this.w = []; this.uv = []; this.a = []; this.c = []; this.i = []; this.k = 0; this.d = []; this.m = []; }
  /* a: [back-to-belly, nose-to-tail, belly plates, darkening], c: [material, limb, head, flow angle, mouth, billow, x, x] all 0..1 */
  Pile.prototype.add = function (p, n, w, uv, a, c) {
    const l = []; for (let i = 0; i < w.length; i += 2) if (w[i + 1] > 0) l.push([w[i], w[i + 1]]); l.sort((x, y) => y[1] - x[1]); if (l.length > 4) l.length = 4; let s = 0; for (const q of l) s += q[1];
    let left = 255; for (let i = 0; i < 4; i++) { const q = l[i]; this.b.push(q ? q[0] : 0); const z = i === 0 ? 0 : q ? Math.round(q[1] / s * 255) : 0; this.w.push(z); left -= z; } this.w[this.w.length - 4] = left;
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(uv[0], uv[1]); this.a.push(...a); this.c.push(...c); this.d.push(0, 0, 0); this.m.push(n[0], n[1], n[2]); return this.k++;
  };
  Pile.prototype.mirrorFrom = function (k0, i0) {   // copy everything added since (k0, i0) to the other side
    const k1 = this.k, i1 = this.i.length, d = k1 - k0;
    for (let k = k0; k < k1; k++) { this.p.push(-this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]); this.n.push(-this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2]); for (let j = 0; j < 4; j++) { this.b.push(mirB(this.b[k * 4 + j])); this.w.push(this.w[k * 4 + j]); this.a.push(this.a[k * 4 + j]); } for (let j = 0; j < 8; j++) this.c.push(this.c[k * 8 + j]); this.uv.push(this.uv[k * 2], this.uv[k * 2 + 1]); for (const q of ['d', 'm']) this[q].push(-this[q][k * 3], this[q][k * 3 + 1], this[q][k * 3 + 2]); this.k++; }
    for (let i = i0; i < i1; i += 3) this.i.push(this.i[i] + d, this.i[i + 2] + d, this.i[i + 1] + d);
  };
  const MSKIN = 0, MHORN = 1, MEYE = 2, MMOUTH = 3, MTOOTH = 4;
  /* a tapering tube along points; r: [across, thick] per point; side: which way is "across" */
  function tube(P, pts, r, side, sides, w, o) {
    const n = pts.length, rows = [], mat = o.mat === undefined ? MHORN : o.mat; let L = 0; const ls = [0]; for (let i = 1; i < n; i++) { L += len(sub(pts[i], pts[i - 1])); ls.push(L); }
    for (let i = 0; i < n; i++) {
      const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), u = norm(cross(t, side)), s = norm(cross(u, t)), dr = (r[Math.min(n - 1, i + 1)][0] - r[Math.max(0, i - 1)][0]) / (ls[Math.min(n - 1, i + 1)] - ls[Math.max(0, i - 1)] || 1), row = [], ww = typeof w === 'function' ? w(i, ls[i] / L) : w;
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), pw = o.sharp ? Math.pow(Math.abs(c), 1.0) : 1, x = c * r[i][0], y = q * r[i][1] * (o.sharp ? (1 - o.sharp * pw * pw) : 1);
        const nn = norm(add(add(mul(s, c * r[i][1]), mul(u, q * r[i][0])), mul(t, -dr * Math.min(r[i][0], r[i][1]))));
        row.push(P.add(add(pts[i], add(mul(s, x), mul(u, y))), nn, ww, o.uv ? o.uv(ls[i] / L, j / sides, ls[i]) : [ls[i] / L, j / sides], o.a ? o.a(ls[i] / L, j / sides) : [.2, .5, 0, lerp(.55, 1, sst(0, .25, ls[i] / L))], [mat, o.li || 0, o.h || 0, 0, 0, 0, 0, 0]));
      }
      rows.push(row);
    }
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j]; P.i.push(a, b, c); if (i + 2 < n || !o.point) P.i.push(a, c, d); }
  }
  /* a curved spike: from p, heading d, bending towards b, length l, thickness r */
  function spike(P, p, d, bend, l, r, side, sides, n, w, o) { const pts = [], rr = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(add(add(p, mul(d, l * t)), mul(bend, l * t * t))); const k = Math.pow(1 - t, o && o.pow || .8); rr.push([Math.max(r[0] * k, .0012), Math.max(r[1] * k, .0012)]); } tube(P, pts, rr, side, sides, w, Object.assign({ point: 1 }, o)); }

  /* ================================================= putting it together ================================================= */
  const HEADO = [0, 3.62, -2.768], HP = -13 * D2R;      // where the skull starts, and how much it points down
  const HS = 1.24;
  const HC = Math.cos(HP), HSn = Math.sin(HP);
  let childish = false;   // (true while a baby is being built)
  const hp = q => { const p = childish ? childFace(q) : q, y = p[1] * HS, z = p[2] * HS; return [p[0] * HS, HEADO[1] + y * HC - z * HSn, HEADO[2] + y * HSn + z * HC]; };   // head space to body space
  const hd = d => [d[0], d[1] * HC - d[2] * HSn, d[1] * HSn + d[2] * HC];
  const eye = (c, r, d) => { const u = norm(sub([-.06, 1, .10], mul(d = norm(d), dot([-.06, 1, .10], d)))); return { c, r, d, u, s: cross(u, d) }; };   // c: its middle, r: how big, d: where it looks, u: up, s: towards the back of the head
  const EYE = eye([.112, .102, -.530], .104, [.93, .09, -.34]), EYEB = eye([.116, .092, -.548], .104, [.80, .10, -.60]), EYEF = eye([.126, .068, -.548], .104, [.80, .10, -.60]);   // (a baby's look more to the front; the last one is for a baby with a broad flat skull)
  const eyeOf = T => T.baby ? T.flat ? EYEF : EYEB : EYE, EYEEND = [.88, .90, .97, 1.02, 1.08, 1.18, 1.22, 1.08, .94, .90, .90, .82];   // where a baby's eyeball ends, all around from the nose side over the top: just behind its lids (measured), so that its edge never comes through the skin
  /* a child's face, by pulling the grown-up one about: a short round snout, a high round forehead, full cheeks, big eyes. Everything that belongs to the head goes through here, so it all stays together */
  function childFace(p) {
    let [x, y, z] = p; const s = x < 0 ? -1 : 1; x = Math.abs(x);
    { const d = -.64 - z; if (d > 0) { const k = .24, w = .07, t = sst(0, .24, d), u = sst(0, .5, d); z = -.64 - (d * k + (1 - k) * w * (1 - Math.exp(-d / w))); x *= 1 + .55 * u; if (y > -.09) y = -.09 + (y + .09) * lerp(1, .74, t) * (1 + .20 * u); else y = -.09 + (y + .09) * (1 + .25 * u); if (y > -.09) y += .035 * sst(.30, .55, d); } }
    { const g = Math.exp(-Math.pow((z + .34) / .27, 2)); if (y > 0) y = y * (1 + .50 * g) - 1.9 * x * x * g * sst(.10, .24, y); x *= 1 + .16 * g; }
    { const g = Math.exp(-Math.pow((z + .46) / .18, 2) - Math.pow((y + .11) / .10, 2)); x *= 1 + .22 * g; }
    { const c = EYEB.c, dx = x - c[0], dy = y - c[1], dz = z - c[2], r = Math.hypot(dx, dy, dz) / .33; if (r < 1) { const g = .56 * (1 - r * r) * (1 - r * r); x += dx * g * (dx < 0 ? sst(0, .06, x) : 1); y += dy * g; z += dz * g; } }
    { const g = Math.exp(-Math.pow((z + .50) / .13, 2) - Math.pow((y + .09) / .07, 2)) * sst(.10, .19, x); y += .062 * g; }   // the corners of the mouth go up
    return [x * s, y, z];
  }
  /* the wing in its spread shape */
  const WS = [.42, 2.20, .06], WE = [1.55, 2.38, .60], WW = [2.95, 2.46, -.46];
  const FING = [[[4.70, 2.52, -.42], [6.20, 2.38, .62]], [[4.42, 2.50, .72], [5.62, 2.34, 2.42]], [[3.82, 2.48, 1.32], [4.28, 2.32, 3.22]], [[3.02, 2.46, 1.35], [2.72, 2.30, 3.05]]];
  const LEG = {
    f: { j: [[.44, 1.66, -.34], [.53, 1.08, -.05], [.50, .46, -.27], [.52, .13, -.46]], sh: [.55, .17], b: ['ua', 'fa', 'ha', 'to'] },
    h: { j: [[.36, 1.78, 1.84], [.58, 1.10, 1.44], [.53, .60, 2.14], [.56, .14, 1.86]], b: ['th', 'sh', 'me', 'ht'] },
  };

  /* the feet, standing [0] and tucked up for flying [1]: c the ball of the foot, a the way the toes run, u the top of the foot, sq how close together, ang how far the toes curl from root to tip */
  const FOOT = {
    f: { wd: .150, b0: 'ha', b1: 'to', top: 'chest', toes: [[-.24, .40], [0, .46], [.26, .39]], at: [{ c: [.52, .135, -.485], a: [0, 0, -1], sq: 1, ang: [0, 0] }, { c: [.462, .965, -.455], a: norm([0, -.93, .36]), sq: .80, ang: [.30, 1.95] }] },
    h: { wd: .165, b0: 'me', b1: 'ht', top: 'pel', toes: [[-.23, .44], [0, .51], [.25, .43]], at: [{ c: [.56, .135, 1.83], a: [0, 0, -1], sq: 1, ang: [0, 0] }, { c: [.575, 1.215, 3.70], a: norm([0, -.16, .98]), sq: .78, ang: [-.05, .40] }] },
  };
  for (const k in FOOT) for (const q of FOOT[k].at) q.u = [0, q.a[2] * -1, q.a[1]];
  /* a spot along toe n (0..1): place on its middle line, the way it runs, its top side */
  function toe(ft, k, n, t) {
    const q = ft.at[k], [spl, l] = ft.toes[n], X = [1, 0, 0], a0 = norm(add(q.a, mul(X, spl * q.sq))); let p = add(add(q.c, mul(X, (n - 1) * ft.wd * 1.02 * q.sq)), add(mul(q.u, -.060), mul(q.a, .02))); const m = 8, an = x => lerp(q.ang[0], q.ang[1], x), dir = b => add(mul(a0, Math.cos(b)), mul(q.u, -Math.sin(b)));
    for (let i = 0; i < m; i++) p = add(p, mul(dir(an(t * (i + .5) / m)), l * t / m)); const b = an(t); return { p, d: dir(b), u: add(mul(q.u, Math.cos(b)), mul(a0, Math.sin(b))) };
  }
  function buildCage(T, SP, tk) {   // tk: 0 standing, 1 the same cage with the legs tucked up
    const K = new Cage(), S = SP.S, PSI = [0, 27, 53, 80, 105, 130, 155, 180].map(a => a * D2R), rings = [];
    /* the length of the scale coordinate: small scales on the face, big on the back */
    const freq = r => lerp(27, 17, sst(0, 9, r)) + 11 * sst(18, 28, r);
    const along = [0]; for (let i = 1; i < NR; i++) { const a = S[i], b = S[i - 1]; along.push(along[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]) * (freq(i) + freq(i - 1)) / 2); }
    for (let r = 0; r < NR; r++) {
      const q = SP.at(r), f = freq(r), ids = []; let arc = 0, last = null;
      for (let i = 0; i < 8; i++) {
        const a = PSI[i], keel = r > 7 && r < 14 ? 1 : 0; let x = Math.sin(a) * q.w, y = Math.cos(a) * (i < 4 ? q.u : q.d);
        if (i === 3) y = Math.cos(a) * q.u;
        if (keel && i === 6) x *= .92;                           // a deep, slightly keeled chest
        const p = add(q.c, add(mul(q.up, y), [x, 0, 0])); if (last) arc += len(sub(p, last)); last = p;
        ids.push(K.pt(p, { uv: [along[r], arc * f], d: a / Math.PI, l: .1 + .9 * r / LAST, b: i === 7 ? 1 : i === 6 ? .92 : 0 }, spineW(r), i === 0 || i === 7));
      }
      rings.push(ids);
    }
    /* the holes the limbs grow out of */
    const FLEG = r => r === 9 || r === 10, HLEG = r => r === 15 || r === 16, WING = r => r === 10 || r === 11;
    for (let r = 0; r + 1 < NR; r++) K.strip(rings[r], rings[r + 1], r > 8 && r < 17, i => (FLEG(r) && (i === 4 || i === 5)) || (HLEG(r) && (i === 3 || i === 4)) || (WING(r) && (i === 1 || i === 2)));
    { const t = rings[LAST]; K.face([t[7], t[6], t[1], t[0]]); K.face([t[6], t[5], t[2], t[1]]); K.face([t[5], t[4], t[3], t[2]]); }
    const hole = (r, i) => [rings[r][i + 1], rings[r][i], rings[r + 1][i], rings[r + 2][i], rings[r + 2][i + 1], rings[r + 2][i + 2], rings[r + 1][i + 2], rings[r][i + 2]];
    const drop = [];
    /* limbs: rings of eight; F: which way is the front of the limb, O: which way is its outside */
    const tri = a => { let t = ((a / 90) % 4 + 4) % 4; return t < 1 ? t - 1 : t < 2 ? t - 1 : t < 3 ? 3 - t : 3 - t; };
    function limb(hol, list, o) {
      let prev = hol, L = 0, lastC = null; const uv0 = o.uv, f = 18, out = [];
      for (const g of list) {
        const c = g.c, F = norm(g.F), O = norm(g.O), k = 1.09, ids = []; if (lastC) L += len(sub(c, lastC)); else L = o.l0 || .1; lastC = c;
        for (let i = 0; i < 8; i++) {
          const a = i * 45 + (g.tw || 0), ca = Math.cos(a * D2R), sa = Math.sin(a * D2R), rf = (ca > 0 ? g.rf : (g.rb || g.rf)) * k, ro = (sa > 0 ? g.ro : (g.ri || g.ro)) * k;
          let p = add(c, add(mul(F, ca * rf), mul(O, sa * ro))); if (g.fix) p = g.fix(i, p);
          ids.push(K.pt(p, { uv: [uv0[0] + tri(a) * (g.rf + g.ro) * .78 * f * (o.fr || 1), uv0[1] + L * f * (o.fr || 1)], d: o.wing ? .30 - .22 * sa : .42 - .24 * sa, l: o.al, fl: [0, 1], li: g.li || 0 }, g.w || []));
        }
        K.sleeve(prev, ids, o.fine); prev = ids; out.push(ids);
      }
      return out;
    }
    const uvOf = (i) => [K.v[i][3], K.v[i][4]];
    const legF = d => [0, -d[2], d[1]];   // the front of a leg that runs along d
    const lring = (c, d, ro, rf, w, x) => Object.assign({ c, F: legF(norm(d)), O: [1, 0, 0], ro, rf, w }, x || {});
    const bk = T.bulk ? 1.24 : 1;
    /* ---- front legs ---- */
    let h = hole(9, 4), u = uvOf(rings[10][5]);
    let R = limb(h, tk ? [
      lring([.470, 1.50, -.24], [.1, -.80, .60], .215 * bk, .275, 0, { tw: 4, ri: .15 }),
      lring([.525, 1.375, -.035], [.05, -.62, .78], .176 * bk, .205, 0, { tw: 12, ri: .14 }),
      lring([.548, 1.300, .150], [0, -1, -.05], .138 * bk, .145, 0, { tw: 20, rb: .152 }),
      lring([.532, 1.262, -.020], [-.08, -.18, -.98], .134 * bk, .124, 0, { tw: 22.5, rb: .140 }),
      lring([.500, 1.235, -.260], [-.12, -.12, -.99], .100 * bk, .104, 0, { tw: 22.5 }),
      lring([.475, 1.195, -.480], [-.03, -.76, -.65], .090 * bk, .102, 0, { tw: 22.5, rb: .080 }),
      lring([.466, 1.080, -.510], [0, -.99, .14], .106 * bk, .088, 0, { tw: 22.5 }),
    ] : [
      lring([.485, 1.48, -.29], [.1, -1, .30], .225 * bk, .315, W({ chest: .30, ua: .70 }), { tw: 4, li: .1, ri: .15 }),
      lring([.525, 1.27, -.16], [.05, -1, .50], .182 * bk, .240, W({ ua: 1 }), { tw: 12, li: .25, ri: .14 }),
      lring([.53, 1.08, -.075], [0, -1, .05], .138 * bk, .180, W({ ua: .5, fa: .5 }), { tw: 20, li: .4 }),
      lring([.52, .90, -.105], [0, -1, -.30], .142 * bk, .172, W({ fa: 1 }), { tw: 22.5, li: .5 }),
      lring([.505, .68, -.190], [0, -1, -.34], .102 * bk, .118, W({ fa: 1 }), { tw: 22.5, li: .65 }),
      lring([.50, .48, -.262], [0, -1, -.30], .092 * bk, .100, W({ fa: .5, ha: .5 }), { tw: 22.5, li: .8 }),
      lring([.505, .29, -.33], [0, -1, -.50], .115 * bk, .092, W({ ha: 1 }), { tw: 22.5, li: .9 }),
    ], { uv: u, al: .42, l0: .12 });
    foot(R[R.length - 1], FOOT.f, u, .42);
    /* ---- hind legs ---- */
    h = hole(15, 3); u = uvOf(rings[16][4]);
    R = limb(h, tk ? [
      lring([.460, 1.655, 1.93], [.28, -.72, .70], .235 * bk, .385, 0, { tw: 4, ri: .15, rb: .33 }),
      lring([.540, 1.475, 2.13], [.16, -.66, .75], .205 * bk, .270, 0, { tw: 12, ri: .15, rb: .235 }),
      lring([.590, 1.300, 2.35], [.04, -.45, .90], .150 * bk, .175, 0, { tw: 20, rb: .180 }),
      lring([.595, 1.245, 2.59], [0, -.05, 1], .126 * bk, .148, 0, { tw: 22.5 }),
      lring([.590, 1.275, 2.90], [0, .12, .99], .092 * bk, .106, 0, { tw: 22.5 }),
      lring([.585, 1.310, 3.17], [0, -.02, 1], .083 * bk, .096, 0, { tw: 22.5, rb: .108 }),
      lring([.580, 1.290, 3.37], [0, -.16, .98], .080 * bk, .080, 0, { tw: 22.5 }),
      lring([.578, 1.255, 3.54], [0, -.18, .98], .104 * bk, .084, 0, { tw: 22.5 }),
    ] : [
      lring([.475, 1.62, 1.75], [.35, -1, -.45], .25 * bk, .50, W({ pel: .30, th: .70 }), { tw: 4, li: .08, ri: .15, rb: .40 }),
      lring([.555, 1.34, 1.60], [.2, -1, -.60], .225 * bk, .375, W({ th: 1 }), { tw: 12, li: .2, ri: .16, rb: .31 }),
      lring([.585, 1.10, 1.485], [0, -1, .12], .158 * bk, .205, W({ th: .5, sh: .5 }), { tw: 20, li: .35, rb: .21 }),
      lring([.575, .925, 1.68], [0, -.75, .8], .130 * bk, .165, W({ sh: 1 }), { tw: 22.5, li: .5 }),
      lring([.555, .755, 1.92], [0, -.70, .8], .092 * bk, .112, W({ sh: 1 }), { tw: 22.5, li: .62 }),
      lring([.545, .60, 2.09], [0, -1, .22], .084 * bk, .105, W({ sh: .5, me: .5 }), { tw: 22.5, li: .75, rb: .12 }),
      lring([.545, .41, 2.055], [0, -1, -.38], .083 * bk, .083, W({ me: 1 }), { tw: 22.5, li: .85 }),
      lring([.55, .25, 1.985], [0, -1, -.62], .112 * bk, .090, W({ me: 1 }), { tw: 22.5, li: .92 }),
    ], { uv: u, al: .68, l0: .15 });
    foot(R[R.length - 1], FOOT.h, u, .68);
    function foot(prev, ft, uv, al) {
      const { b0, b1 } = ft, wd = ft.wd * bk, q0 = ft.at[tk ? 1 : 0], c = q0.c, k = K.v[prev[0]], mk = (p, i, w, dd) => K.pt(p, { uv: [uv[0] + (p[0] - c[0]) * 24, k[4] + 1.4 + (c[2] - p[2]) * 24], d: dd, l: al, fl: [0, 1], li: 1 }, w);
      const xs = { 6: -1.5, 7: -.5, 0: .5, 1: 1.5, 5: -1.5, 4: -.5, 3: .5, 2: 1.5 }, ring = [], sq = lerp(1, q0.sq, .8);
      for (let i = 0; i < 8; i++) { const top = i < 2 || i > 5, x = xs[i], ed = Math.abs(x) > 1; ring.push(mk(add(add(c, [x * wd * .72 * sq, 0, 0]), add(mul(q0.u, top ? (ed ? .045 : .085) : -.125), mul(q0.a, -(ed ? .055 : 0) - (top ? .05 : 0)))), i, W({ [b0]: .55, [b1]: .45 }), top ? .2 : .8)); }
      K.sleeve(prev, ring);
      const quads = [[4, 5, 6, 7], [0, 3, 4, 7], [0, 1, 2, 3]];
      quads.forEach((q, n) => {
        let p0 = q.map(i => ring[i]);
        for (const [t, hw, up, dn] of [[.20, .067, .098, .087], [.45, .062, .095, .088], [.70, .047, .034, .088], [1.0, .043, .026, .083]]) {   // how far, half-width, top and underside: a knuckle at the second
          const m = toe(ft, tk ? 1 : 0, n, t), ids = [];
          q.forEach((i) => { const top = i < 2 || i > 5, side = (n === 0 ? { 6: -1, 5: -1, 7: 1, 4: 1 } : n === 1 ? { 7: -1, 4: -1, 0: 1, 3: 1 } : { 0: -1, 3: -1, 1: 1, 2: 1 })[i]; ids.push(mk(add(m.p, add([side * hw, 0, 0], mul(m.u, top ? up : -dn))), i, W({ [b1]: 1 }), top ? .2 : .85)); });
          K.sleeve(p0, ids); p0 = ids;
        }
        K.face(p0);
      });
      drop.push(ft);
    }
    /* ---- wing arms ---- */
    h = hole(10, 1); u = uvOf(rings[11][2]);
    const ad = norm(sub(WE, WS)), bd = norm(sub(WW, WE)), wr = (c, d, ro, rf, w, li, x) => { const F = norm(cross([0, 1, 0], d)); return Object.assign({ c, F: mul(F, 1), O: norm(cross(d, F)), ro, rf, w, li }, x || {}); };
    const WU = t => add(WS, mul(sub(WE, WS), t)), WF = t => add(WE, mul(sub(WW, WE), t));
    const wingR = limb(h, [
      wr(add(WU(.17), [0, .035, 0]), [1, .1, .30], .205, .285, W({ chest: .45, wu: .55 }), .1),
      wr(WU(.42), ad, .150, .185, W({ chest: .06, wu: .94 }), .2),
      wr(WU(.72), ad, .108, .130, W({ wu: 1 }), .3),
      wr(WE, [1, .05, 0], .092, .118, W({ wu: .5, wf: .5 }), .45, { rb: .15 }),
      wr(WF(.22), bd, .094, .118, W({ wf: 1 }), .5),
      wr(WF(.58), bd, .070, .080, W({ wf: 1 }), .6),
      wr(WF(.88), bd, .058, .064, W({ wf: .8, wh: .2 }), .7),
      wr(add(WW, [.05, 0, -.01]), [1, .02, -.15], .075, .085, W({ wf: .25, wh: .75 }), .8),
      wr(add(WW, [.16, 0, .03]), [1, 0, .15], .042, .055, W({ wh: 1 }), .85),
    ], { uv: u, al: .45, l0: .25, wing: 1 });
    K.face(wingR[wingR.length - 1]);

    /* ---- the head: two jaws fork from the ring behind the eyes ---- */
    const fl = T.flat ? .86 : 1, bw = T.flat ? 1.14 : 1, HF = 30;
    const hv = (x, y, z, at, w, centre) => K.pt(hp([x * bw, y * fl, z]), Object.assign({ l: .09 + z * .07, h: 1 }, at), w || W({ head: 1 }), centre);
    let arcBase = z => (z - .06) * HF * HS;
    function hring(z, pts, w, dz) { let arc = 0, last = null; return pts.map((p, i) => { if (last) arc += Math.hypot(p[0] - last[0], p[1] - last[1]) * HS; last = p; return hv(p[0], p[1], z + (dz ? dz[i] || 0 : 0), { uv: [arcBase(z + (dz ? dz[i] || 0 : 0)), arc * HF], d: [0, .10, .30, .42, .55, .72, .9, 1][i], b: i >= 6 ? .92 : 0 }, w ? w(i) : null, i === 0 || i === 7); }); }
    const jw = k => W({ head: 1 - k, jaw: k });
    const S0 = hring(-.07, [[0, .205], [.105, .20], [.180, .115], [.205, 0], [.195, -.105], [.150, -.185], [.080, -.225], [0, -.235]], i => i > 4 ? wMix(jw(.12), spineW(.4), .3) : W({ head: 1 }));
    const S1 = hring(-.26, [[0, .232], [.125, .238], [.220, .135], [.258, .005], [.255, -.115], [.205, -.205], [.105, -.232], [0, -.228]], i => jw([0, 0, 0, 0, .15, .4, .45, .45][i]));
    const S2 = hring(-.43, [[0, .222], [.192, .248], [.205, .130], [.226, .000], [.206, -.080], [.190, -.185], [.105, -.218], [0, -.212]], i => jw([0, 0, 0, 0, .5, .85, .88, .88][i]), [.02, 0, 0, 0, 0, .02, .02, .02]);
    const upper = (z, a) => { const ids = []; let arc = 0, last = null; a.forEach((p, i) => { if (last) arc += Math.hypot(p[0] - last[0], p[1] - last[1]) * HS; last = p; ids.push(hv(p[0], p[1], z + (p[2] || 0), { uv: [arcBase(z - (p[3] || 0)), (p[4] === undefined ? arc : p[4] * HS) * HF], d: [0, .10, .30, .42, .55, .5, .5][i], m: i > 4 && z > -1.15 ? 1 : 0 }, null, i === 0 || i === 6)); }); return ids; };
    const lower = (z, a) => { const ids = []; let arc = .62; a.forEach((p, i) => { ids.push(hv(p[0], p[1], z + (p[2] || 0), { uv: [arcBase(z), (arc + i * .07) * HF], d: [.5, .5, .60, .74, .9, 1][i], b: i > 3 ? .92 : 0, m: i < 2 && z > -1.12 ? 1 : 0 }, W({ jaw: 1 }), i === 0 || i === 5)); }); return ids; };
    const T1 = hv(.12, -.062, -.40, { uv: [arcBase(-.4), 9], d: .5, m: 1 }, jw(.5)), T0 = hv(0, -.055, -.39, { uv: [arcBase(-.4), 10], d: .5, m: 1 }, jw(.5), true);
    const U = [
      S2.slice(0, 5).concat(T1, T0),
      upper(-.63, [[0, .165], [.154, .200], [.150, .092], [.170, .000], [.166, -.092], [.095, -.055], [0, -.045]]),
      upper(-.80, [[0, .112], [.074, .128], [.118, .070], [.146, -.010], [.142, -.098], [.080, -.065], [0, -.055]]),
      upper(-.97, [[0, .080], [.058, .083], [.100, .048], [.116, -.022], [.115, -.106], [.066, -.078], [0, -.068]]),
      upper(-1.08, [[0, .058], [.054, .061], [.090, .028], [.099, -.028], [.098, -.108], [.056, -.084], [0, -.075]]),
      upper(-1.17, [[0, .012, .0, 0, 0], [.039, .009, 0, 0, .042], [.064, -.012, 0, 0, .080], [.073, -.050, 0, .006, .112], [.071, -.107, .0, .016, .145], [.041, -.092, 0, .02, .12], [0, -.084, 0, .02, .10]]),
      upper(-1.235, [[0, -.047, .016, 0, 0], [.020, -.049, .017, .002, .022], [.033, -.058, .014, .012, .042], [.041, -.070, .008, .032, .058], [.038, -.103, .004, .062, .062], [.021, -.101, -.012, .068, .030], [0, -.099, -.018, .068, 0]]),
    ];
    const isEye = r => r === 0, isNos = r => r === 4;
    for (let r = 0; r + 1 < U.length; r++) K.strip(U[r + 1], U[r], 1, i => (isEye(r) && (i === 1 || i === 2)) || (isNos(r) && i === 1));
    { const t = U[U.length - 1]; K.face([t[0], t[1], t[5], t[6]], 1); K.face([t[1], t[2], t[3], t[4], t[5]], 1); }
    const Lo = [
      [T0, T1, S2[4], S2[5], S2[6], S2[7]],
      lower(-.63, [[0, -.135], [.095, -.128], [.166, -.098], [.158, -.160], [.092, -.198], [0, -.196]]),
      lower(-.80, [[0, -.140], [.080, -.133], [.137, -.104], [.130, -.158], [.074, -.188], [0, -.186]]),
      lower(-.97, [[0, -.146], [.066, -.138], [.114, -.114], [.107, -.158], [.060, -.184], [0, -.182]]),
      lower(-1.08, [[0, -.140], [.052, -.133], [.093, -.112], [.087, -.150], [.048, -.172], [0, -.170]]),
      lower(-1.165, [[0, -.124], [.038, -.119], [.067, -.108], [.062, -.140], [.035, -.158], [0, -.157]]),
      lower(-1.228, [[0, -.098, -.016], [.019, -.100, -.009], [.034, -.103, .010], [.030, -.126, .014], [.018, -.138, .004], [0, -.139, -.002]]),
    ];
    for (let r = 0; r + 1 < Lo.length; r++) K.strip(Lo[r + 1], Lo[r], 1);
    { const t = Lo[Lo.length - 1]; K.face([t[0], t[1], t[4], t[5]], 1); K.face([t[1], t[2], t[3], t[4]], 1); }
    K.strip(S0, rings[0], 1); K.strip(S1, S0, 1); K.strip(S2, S1, 1);
    /* sharp-ish lines: lips, brow, jaw */
    for (let r = 1; r + 1 < U.length; r++) { K.sharp([U[r][4], U[r + 1][4]], 2.2); if (Lo[r + 1]) K.sharp([Lo[r][2], Lo[r + 1][2]], 2.2); } K.sharp([S2[4], U[1][4]], 1.4); K.sharp([S2[4], Lo[1][2]], 1.4); K.sharp([U[6][4], U[6][5], U[6][6]], 1.5); K.sharp([Lo[6][2], Lo[6][1], Lo[6][0]], 1.5);
    if (!T.baby) K.sharp([S1[1], S2[1], U[1][1], U[2][1]], 1.3); K.sharp([S1[5], S2[5], Lo[1][3], Lo[2][3]], .7);
    /* the eyelids: a loop on the eyeball, then a wall going in */
    const per = [U[1][2], U[1][1], S2[1], S2[2], S2[3], U[1][3]], lid = T.baby ? [[-.90, .04], [-.46, .74], [.44, .72], [.92, .08], [.46, -.62], [-.46, -.64]] : [[-.97, -.16], [-.46, .32], [.40, .54], [.98, .20], [.42, -.42], [-.44, -.56]];   // [towards the back, up] in eye radii
    const E = eyeOf(T), eyeAt = (a, b, k) => { const q = Math.hypot(a, b), z = Math.sqrt(Math.max(.05, 1 - q * q)); return add(E.c, mul(norm(add(add(mul(E.s, -a), mul(E.u, b)), mul(E.d, z))), E.r * k)); };
    const through = d => { const c = d.map(q => q.slice()); for (let it = 0; it < 12; it++) d.forEach((q, i) => { const a = c[(i + 5) % 6], b = c[(i + 1) % 6]; for (let k = 0; k < 3; k++) c[i][k] += q[k] - (a[k] + 4 * c[i][k] + b[k]) / 6; }); return c; };   // so the smoothed loop goes through the wanted points
    const lp = (p, i, at) => { const o = { uv: [K.v[per[i]][3], K.v[per[i]][4]], d: .3, li: 0, m: at, l: .09 + p[2] * .07, h: 1 }; return T.baby ? K.pt(hp(p), o, W({ head: 1 })) : hv(p[0], p[1], p[2], o, null); };
    const rim = through(lid.map(q => eyeAt(q[0], q[1], T.baby ? 1.08 : 1.06))), ring1 = T.baby ? rim.map((p, i) => K.pt(add(mix(K.P(per[i]), hp(p), .60), mul(hd(E.d), .012)), { uv: [K.v[per[i]][3], K.v[per[i]][4]], d: .3, l: .05, h: 1 }, W({ head: 1 }))) : through(lid.map(q => add(eyeAt(q[0] * 1.10, q[1] * 1.45, 1.10), mul(E.s, q[0] * -.022)))).map((p, i) => lp(p, i, 0));   // (a baby's lies between the skin and the rim, so no stern brow can fold over its big eyes)
    const ring2 = rim.map((p, i) => lp(p, i, 0)), ring3 = lid.map((q, i) => lp(eyeAt(q[0] * 1.05, q[1] * 1.05, .70), i, .3));
    K.sleeve(per, ring1, 1); K.sleeve(ring1, ring2, 1); K.sleeve(ring2, ring3, 1); K.face(ring3, 1); K.sharp(ring2, 3, true); K.sharp(ring1, .6, true);
    /* nostrils */
    const np = [U[5][2], U[5][1], U[4][1], U[4][2]], nc = np.map(i => K.P(i)).reduce((a, b) => add(a, mul(b, .25)), [0, 0, 0]), nn = hd(norm([.88, .42, -.22]));
    const n1 = np.map((i, k) => { const p = add(mix(K.P(i), nc, .22), mul(nn, .013)); return K.pt(p, { uv: uvOf(i), d: .3, h: 1, l: .02 }, W({ head: 1 })); }), n2 = np.map(i => { const p = add(mix(K.P(i), nc, .42), mul(nn, -.055)); return K.pt(p, { uv: uvOf(i), d: .3, h: 1, l: .02, m: T.baby ? 0 : 1 }, W({ head: 1 })); });
    K.sleeve(np, n1, 1); K.sleeve(n1, n2, 1); K.face(n2, 1);
    K.feet = drop; K.along = along; K.freq = freq;
    return K;
  }

  /* muscles: soft swellings laid on after the smoothing. [from, to, reach, how much] on the right side */
  const MUSCLE = [
    [[.40, 1.98, 1.74], [.44, 1.72, 1.80], .30, .085], [[.44, 2.00, -.36], [.50, 1.70, -.34], .24, .050],
    [[.50, 1.86, -.46], [.52, 1.40, -.26], .20, .045], [[.50, 1.62, .02], [.52, 1.24, .02], .13, .030], [[.42, 1.72, -.72], [.46, 1.40, -.48], .14, .022],
    [[.52, .98, -.04], [.52, .72, -.14], .09, .018], [[.44, 1.92, 1.55], [.60, 1.32, 1.42], .20, .045], [[.46, 1.76, 2.06], [.56, 1.28, 1.76], .18, .036], [[.58, 1.0, 1.66], [.56, .80, 1.86], .09, .018],
    [[.34, 2.16, .36], [.42, 2.10, .72], .18, .028], [[.45, 2.34, -.06], [.95, 2.36, .28], .15, .025], [[1.6, 2.42, .50], [2.2, 2.46, .10], .10, .014],
  ];
  /* the face, in head space */
  const FACE = [
    [[.105, .200, -.74], [.190, .250, -.40], .050, .020], [[.190, .25, -.40], [.175, .235, -.18], .055, .012],          // brow
    [[.150, .010, -.74], [.232, .035, -.42], .045, .015], [[.232, .035, -.42], [.250, .07, -.16], .050, .014],              // cheekbone
    [[.235, -.10, -.27], [.215, -.13, -.18], .085, .020], [[.215, -.04, -.40], [.19, -.045, -.60], .045, -.010],               // jaw muscle, and the hollow in front of it
    [[.140, .085, -.76], [.115, .050, -.98], .042, -.012], [[.045, .125, -.80], [.050, .100, -1.04], .026, .008], [[.064, .010, -1.17], [.088, .034, -1.08], .034, .009],
    [[.14, -.088, -.68], [.10, -.10, -1.14], .024, .006], [[.0, .22, -.36], [0, .22, -.24], .06, .008],
  ].map(([a, b, r, h]) => [hp(a), hp(b), r * HS, h * HS]);
  const CHUBBY = [[[.20, -.06, -.40], [.17, -.09, -.60], .10, .030], [[.10, .20, -.20], [.10, .21, -.36], .16, .012]];   // (a baby's: round cheeks instead of all that)
  const TUCK = { f: [-.45, 1.50, -1.72, -1.10, 0], h: [-1.32, .60, -1.19, -1.14, .05] };   // how far each leg joint turns when tucked: upper, lower, foot, toes; and outwards
  /* which way a smoothed mesh faces in each of its points */
  function facing(M, V, S, nrm) { nrm.fill(0); for (const f of M.f) { const a = f[0] * S, b = f[1] * S, c = f[2] * S, d = f[3] * S, x1 = V[c] - V[a], y1 = V[c + 1] - V[a + 1], z1 = V[c + 2] - V[a + 2], x2 = V[d] - V[b], y2 = V[d + 1] - V[b + 1], z2 = V[d + 2] - V[b + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const i of f) { nrm[i * 3] += nx; nrm[i * 3 + 1] += ny; nrm[i * 3 + 2] += nz; } } for (let i = 0; i < M.n; i++) { const q = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; nrm[i * 3] /= q; nrm[i * 3 + 1] /= q; nrm[i * 3 + 2] /= q; } }
  /* the muscles and the face, laid on along the way each point faces (V: standing, V2: with the legs tucked) */
  function swell(V, V2, nrm, nr2, n, face, strong) {
    for (let i = 0; i < n; i++) {
      const o = i * STR, x = Math.abs(V[o]), y = V[o + 1], z = V[o + 2]; let d = 0;
      for (const [a, b, r, h] of V[o + 12] > .5 ? face : MUSCLE) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), q = Math.hypot(x - (a[0] + ux * t), y - (a[1] + uy * t), z - (a[2] + uz * t)) / r; if (q < 2.4) d += h * Math.exp(-q * q); }
      if (V[o + 12] <= .5) d *= strong; if (d) for (let k = 0; k < 3; k++) { V[o + k] += nrm[i * 3 + k] * d; V2[i * 3 + k] += nr2[i * 3 + k] * d; }
    }
  }
  /* how much of the sky a point cannot see because of these plates. (Small functions of their own, because a browser makes those fast much sooner than one long one) */
  function hidden(list, pl, px, py, pz, nx, ny, nz) {
    let s = 0; for (let j = 0, m = list.length; j < m; j++) { const k = list[j], dx = pl[k] - px, dy = pl[k + 1] - py, dz = pl[k + 2] - pz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 1.6) continue; const c = dx * nx + dy * ny + dz * nz; if (c <= 0) continue; const q = -(dx * pl[k + 3] + dy * pl[k + 4] + dz * pl[k + 5]); if (q <= 0) continue; const ar = pl[k + 6]; s += ar * c * q / (d2 * (3.1416 * d2 + ar)); } return s;
  }
  function weightsAt(V, o) { const w = []; for (let b = 0; b < NB; b++) { const x = V[o + b]; if (x > .004) w.push(b, x); } return w; }
  /* K: the cage standing, K2: with its legs tucked up. far: the light body, for everybody who is not the player. That one keeps points of the very same smooth shape, only fewer:
     where the full one has the second round's points (torso, head) the light one has the first round's, and elsewhere just the cage's own. So it has the same outline, colours and bones */
  function smoothBody(P, K, K2, tb, face, far, strong) {
    K.mirror(); K2.mirror();
    const n0 = K.v.length, v0 = new Float32Array(n0 * STR), v2 = new Float32Array(n0 * 3); K.v.forEach((r, i) => v0.set(r, i * STR)); K2.v.forEach((r, i) => { v2[i * 3] = r[0]; v2[i * 3 + 1] = r[1]; v2[i * 3 + 2] = r[2]; });
    const M0 = { n: n0, v: v0, s: STR, f: K.f, fine: K.fine, crease: K.crease }; M0.e = edges(M0); const M1 = subdivide(M0), N1 = subdivide(Object.assign({}, M0, { v: v2, s: 3 })), e1 = edges(M1), M2 = far ? M1 : subdivide(Object.assign(M1, { e: e1 })), n = M2.n, nrm = new Float32Array(n * 3), nr2 = new Float32Array(n * 3);
    const V = far ? settle(M1, e1, NA) : M2.v, V2 = far ? settle(N1, e1, 3) : subdivide(Object.assign(N1, { e: e1 })).v, used = new Uint8Array(n), E = [], flat = [];
    /* which points survive, and which triangles they make. A plain face next to a fine one takes that one's points along the edge they share, so no gap opens */
    { const C = far ? M0 : M1, fe = far ? M1.fe : M2.fe, eo = M2.eo, fo = M2.fo, rich = new Uint8Array(n); C.f.forEach((f, i) => { if (C.fine[i]) for (const e of fe[i]) rich[eo + e] = 1; });
      C.f.forEach((f, i) => { const m = f.length, c = fo + i, q = fe[i]; if (C.fine[i]) { for (let j = 0; j < m; j++) { const a = f[j], b = eo + q[j], d = eo + q[(j + m - 1) % m]; E.push(a, b, c, a, c, d); } } else { const poly = []; for (let j = 0; j < m; j++) { poly.push(f[j]); if (rich[eo + q[j]]) poly.push(eo + q[j]); } if (poly.length === 4) { if (far) flat.push(i); else E.push(poly[0], poly[1], poly[2], poly[0], poly[2], poly[3]); } else for (let j = 0; j < poly.length; j++) E.push(c, poly[j], poly[(j + 1) % poly.length]); } }); }
    if (far) {   // cut each plain face along the diagonal that lies nearer to the smooth shape
      for (const i of flat) { const f = K.f[i], c = (M1.fo + i) * STR; let p = 0, q = 0; for (let k = 0; k < 3; k++) { const x = V[c + k] * 2, u = V[f[0] * STR + k] + V[f[2] * STR + k] - x, v = V[f[1] * STR + k] + V[f[3] * STR + k] - x; p += u * u; q += v * v; } if (p <= q) E.push(f[0], f[1], f[2], f[0], f[2], f[3]); else E.push(f[1], f[2], f[3], f[1], f[3], f[0]); }
    }
    for (const i of E) used[i] = 1;
    facing(M2, V, STR, nrm); facing(M2, V2, 3, nr2); swell(V, V2, nrm, nr2, n, face, strong); facing(M2, V, STR, nrm); facing(M2, V2, 3, nr2);
    /* darkening where parts meet: every cage face is a little plate that hides some of the sky from every point */
    const plates = []; for (let f = 0; f < K.f.length; f++) { const q = M1.fo + f, idx = q; const o = idx * STR, qd = K.f[f]; let ar = 0; const P0 = K.P(qd[0]); for (let i = 1; i + 1 < qd.length; i++) ar += len(cross(sub(K.P(qd[i]), P0), sub(K.P(qd[i + 1]), P0))) / 2; plates.push(V[o], V[o + 1], V[o + 2], nrm[idx * 3], nrm[idx * 3 + 1], nrm[idx * 3 + 2], ar * .85); }
    if (far) {   // two flat triangles lie inside the round shape they stand for: their corners are pushed out by half of what is missing, and the outline is as wide as before
      const out = new Float32Array(n), many = new Uint8Array(n); for (const i of flat) { const f = K.f[i], c = M1.fo + i; let d = 0; for (let k = 0; k < 3; k++) d += (V[c * STR + k] - (V[f[0] * STR + k] + V[f[1] * STR + k] + V[f[2] * STR + k] + V[f[3] * STR + k]) / 4) * nrm[c * 3 + k]; d = clamp(d, 0, .05); for (const a of f) { out[a] += d; many[a]++; } }
      for (let i = 0; i < n; i++) if (many[i]) { const d = out[i] / many[i] * .5; for (let k = 0; k < 3; k++) { V[i * STR + k] += nrm[i * 3 + k] * d; V2[i * 3 + k] += nr2[i * 3 + k] * d; } }
    }
    const ao = new Float32Array(n), np = plates.length, pl = Float64Array.from(plates), near = []; for (let b = 0; b < 60; b++) near.push([]); for (let k = 0; k < np; k += 7) for (let b = Math.max(0, Math.floor((pl[k + 2] + 3.48) * 4) + 1), e = Math.min(60, Math.ceil((pl[k + 2] + 6.27) * 4)); b < e; b++) near[b].push(k);   // (only plates near enough to matter are asked)
    for (let i = 0; i < n; i++) if (used[i]) { const o = i * STR, a = i * 3, z = V[o + 2] + nrm[a + 2] * .01; ao[i] = clamp(1.04 - hidden(near[clamp(Math.floor((z + 5) * 4), 0, 59)], pl, V[o] + nrm[a] * .01, V[o + 1] + nrm[a + 1] * .01, z, nrm[a], nrm[a + 1], nrm[a + 2]) * 1.15, .16, 1); }
    const map = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) if (used[i]) { const o = i * STR, w = weightsAt(V, o + NA); map[i] = P.add([V[o], V[o + 1], V[o + 2]], [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]], w, [V[o + 3], V[o + 4]], [clamp(V[o + 5], 0, 1), clamp(V[o + 6], 0, 1), clamp(V[o + 7], 0, 1), ao[i]], [MSKIN, clamp(V[o + 11], 0, 1), clamp(V[o + 12], 0, 1), clamp(Math.atan2(V[o + 9], V[o + 8]) / 1.5708, 0, 1), clamp(V[o + 10], 0, 1), 0, 0, 0]); if (V[o + 11] > .002 || Math.abs(V2[i * 3 + 1] - V[o + 1]) + Math.abs(V2[i * 3 + 2] - V[o + 2]) > .002) tuckTo(P, map[i], tb, [V2[i * 3], V2[i * 3 + 1], V2[i * 3 + 2]], [nr2[i * 3], nr2[i * 3 + 1], nr2[i * 3 + 2]]); }
    for (const i of E) P.i.push(map[i]);
  }

  /* remember where a point must be when the legs are tucked, undoing what its bones will do to it then */
  function tuckTo(P, k, tb, p2, n2) {
    const a = new Array(12).fill(0); for (let j = 0; j < 4; j++) { const w = P.w[k * 4 + j] / 255, m = tb[P.b[k * 4 + j]]; if (w) for (let i = 0; i < 12; i++) a[i] += m[i] * w; }
    const c = [a[5] * a[10] - a[6] * a[9], a[6] * a[8] - a[4] * a[10], a[4] * a[9] - a[5] * a[8]], q = 1 / (a[0] * c[0] + a[1] * c[1] + a[2] * c[2]), iv = [c[0] * q, (a[2] * a[9] - a[1] * a[10]) * q, (a[1] * a[6] - a[2] * a[5]) * q, c[1] * q, (a[0] * a[10] - a[2] * a[8]) * q, (a[2] * a[4] - a[0] * a[6]) * q, c[2] * q, (a[1] * a[8] - a[0] * a[9]) * q, (a[0] * a[5] - a[1] * a[4]) * q];
    const u = v => [iv[0] * v[0] + iv[1] * v[1] + iv[2] * v[2], iv[3] * v[0] + iv[4] * v[1] + iv[5] * v[2], iv[6] * v[0] + iv[7] * v[1] + iv[8] * v[2]], p = u([p2[0] - a[3], p2[1] - a[7], p2[2] - a[11]]), m = norm(u(n2)); for (let i = 0; i < 3; i++) { P.d[k * 3 + i] = p[i] - P.p[k * 3 + i]; P.m[k * 3 + i] = m[i]; }
  }
  /* how finely everything is made. NEAR: for your own dragon; FAR: for everybody else (from a dozen blocks away they look the same). spine, horn, claw, ...: how many sides, how many pieces along */
  const NEAR = { skin: { FU: 8, FV: 15, IU: 14, IV: 14, LU: 12, LV: 4, ARM: 24, EU: 16, EV: 5, WB: 4 }, spine: [6, 4], horn: [9, 1], eye: [7, 16], claw: [7, 5], finger: [6, 13], barb: [8, 8], tongue: [8, 8], teeth: 1 };
  const FAR = { skin: { FU: 4, FV: 7, IU: 8, IV: 6, LU: 8, LV: 2, ARM: 8, EU: 8, EV: 2, WB: 2 }, spine: [4, 2], horn: [5, .4], eye: [3, 12], claw: [4, 2], finger: [4, 6], barb: [5, 4], tongue: [4, 3], teeth: 0 };
  const wide = n => Math.PI / (n * Math.sin(Math.PI / n));   // (a tube with few flat sides looks thinner than a round one: this much)
  /* ---- the small hard parts ---- */
  function addParts(P, T, K, SP, tb, Z) {
    const X = [1, 0, 0], headW = W({ head: 1 }), jawW = W({ jaw: 1 }), upW = W({ tu: 1 }), loW = W({ tl: 1 });
    const fat = (n, full) => n < full ? wide(n) / wide(full) : 1;
    /* spines down the back */
    const list = []; { let r = .1; while (r < LAST - .9) { const q = SP.at(r), sz = r < 9 ? lerp(.20, .30, sst(0, 5, r)) : r < 17 ? lerp(.28, .20, sst(9, 17, r)) : lerp(.20, .05, sst(17, LAST, r)); list.push([r, sz * (T.spikes ? 1.3 : 1) * (T.bulk ? .7 : 1) * (T.baby ? .62 : 1)]); const step = sz * .82 / Math.max(.12, len(sub(SP.at(Math.min(r + .5, LAST)).c, SP.at(Math.max(0, r - .5)).c))); r += Math.max(.35, step); } }
    for (const [r, sz] of list) { const q = SP.at(r), up = q.up, base = add(q.c, mul(up, q.u * .93 - sz * .16)), d = norm(add(mul(up, .82), mul(q.tan, .55))); spike(P, base, d, mul(q.tan, .42), sz * 1.18, [sz * .36 * fat(Z.spine[0], 6), sz * .17 * fat(Z.spine[0], 6)], q.tan, Z.spine[0], Z.spine[1], spineW(r), { pow: .74, li: 1, a: t => [.1, .5, 0, lerp(.45, 1, sst(.1, .4, t))] }); }
    let k0 = P.k, i0 = P.i.length;
    /* horns */
    const horn = (b, dirs, r0, n0, side) => { if (T.baby) { dirs = dirs.map(q => mul(q, .30)); r0 *= .72; } const pts = [], rr = [], n = Math.max(2, Math.round(n0 * Z.horn[1])), f = fat(Z.horn[0], 9); for (let i = 0; i <= n; i++) { const t = i / n, a = 1 - t; const q = add(add(mul(dirs[0], a * a * a), mul(dirs[1], 3 * a * a * t)), add(mul(dirs[2], 3 * a * t * t), mul(dirs[3], t * t * t))); pts.push(hp(add(b, q))); const k = r0 * HS * (Math.pow(1 - t, .72) * (1 + .22 * Math.exp(-t * 14))); rr.push([Math.max(k * f, .002), Math.max(k * f, .002)]); } tube(P, pts, rr, side || [0, 0, 1], Z.horn[0], headW, { point: 1 }); };
    horn([.104, .140, -.215], T.flat ? [[0, 0, 0], [.09, .06, .20], [.17, .06, .42], [.13, .22, .62]] : [[0, 0, 0], [.06, .17, .20], [.19, .13, .66], [.12, .42, .97]], .064, 16);
    horn([.215, .045, -.17], [[0, 0, 0], [.05, .03, .10], [.09, .05, .24], [.07, .12, .38]], .030, 7);
    horn([.215, -.115, -.17], [[0, 0, 0], [.05, -.01, .09], [.08, -.02, .19], [.07, .03, .30]], .026, 7);
    if (T.spikes) { horn([.17, .12, -.12], [[0, 0, 0], [.06, .10, .10], [.12, .16, .26], [.12, .28, .44]], .034, 8); horn([.16, -.18, -.24], [[0, 0, 0], [.03, -.05, .06], [.05, -.10, .16], [.04, -.12, .28]], .022, 6); }
    const b0 = P.k; if (!T.baby) horn([.165, .215, -.43], [[0, 0, 0], [.015, .04, .03], [.03, .07, .08], [.03, .10, .17]], .024, 6); const b1 = P.k;      // brow points
    if (!T.baby) horn([0.0001, .064, -1.03], [[0, 0, 0], [0, .035, -.004], [0, .062, .012], [0, .088, .048]], .023, 5);           // a little nose horn
    /* teeth, neat and small */
    const tooth = (p, down, l, w) => { const b = hp(p); spike(P, b, hd([.10, down, -.10]), hd([0, 0, .25]), l, [.016, .013], X, 5, 2, w, { mat: MTOOTH, a: () => [0, 0, 0, .9] }); };
    const lipU = [[.148, -.084, -.70], [.126, -.090, -.86], [.106, -.096, -.98], [.092, -.097, -1.08], [.060, -.095, -1.16], [.028, -.092, -1.218]], lipL = [[.140, -.115, -.66], [.120, -.118, -.79], [.102, -.123, -.91], [.086, -.123, -1.03], [.058, -.120, -1.12], [.026, -.115, -1.200]];
    const onCurve = (c, t) => { const f = t * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)); return mix(c[i], c[i + 1], f - i); };
    if (Z.teeth) { for (let i = 0; i < 9; i++) { const t = (i + .5) / 9; tooth(add(onCurve(lipU, t), [-.004, .006, 0]), -1, i === 6 ? .070 : .030 + .012 * (i % 2), upW); } for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; tooth(add(onCurve(lipL, t), [-.012, -.004, 0]), 1, i === 6 ? .056 : .027 + .011 * (i % 2), loW); } }
    /* eye: the front half of a ball */
    { const E = eyeOf(T), c = E.c, r = E.r, rows = [], [n, m] = Z.eye; for (let i = 0; i <= n; i++) { const row = []; for (let j = 0; j <= m; j++) { const b = j / m * Math.PI * 2, a = i / n * (T.baby ? EYEEND[j * 12 / m % 12] - (T.flat && j === m / 4 ? .05 : 0) : 1.5), x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = Math.cos(a), d = add(add(mul(E.s, x), mul(E.u, y)), mul(E.d, z)); row.push(P.add(hp(add(c, mul(d, r))), hd(d), headW, [x, y], [.3, 0, 0, 1], [MEYE, 0, 1, 0, 0, 0, 0, 0])); } rows.push(row); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = rows[i][j], b = rows[i][j + 1], d = rows[i + 1][j + 1], e = rows[i + 1][j]; if (i) P.i.push(a, d, b); P.i.push(a, e, d); } }
    /* claws */
    const claw = (p, d, l, r, w, b) => spike(P, p, norm(d), [0, b || -.42, 0], l, [r * cf, r * 1.15 * cf], norm(cross(d, [0, 1, 0])), Z.claw[0], Z.claw[1], w, { pow: .75 }), cf = fat(Z.claw[0], 7);
    const both = f => { const k0 = P.k; f(P, 0); const Q = new Pile(); f(Q, 1); for (let k = 0; k < Q.k; k++) tuckTo(P, k0 + k, tb, [Q.p[k * 3], Q.p[k * 3 + 1], Q.p[k * 3 + 2]], [Q.n[k * 3], Q.n[k * 3 + 1], Q.n[k * 3 + 2]]); };
    for (const f of K.feet) f.toes.forEach((_, n) => both((G, k) => { const q = toe(f, k, n, .87), d = norm(add(q.d, mul(q.u, .46))); spike(G, add(q.p, mul(q.u, -.012)), d, mul(q.u, k ? -.80 : -.66), k ? .19 : .24, [.036 * cf, .042 * cf], [1, 0, 0], Z.claw[0], Z.claw[1], W({ [f.b1]: 1 }), { pow: .75 }); }));
    if (Z.teeth) for (const f of K.feet) both((G, k) => { const q = f.at[k], b = add(q.c, add([-.055, 0, 0], add(mul(q.u, .15), mul(q.a, -.20)))), d = norm(add(add(mul(q.a, -.9), mul(q.u, -.08)), [-.35, 0, 0])); spike(G, k ? add(q.c, add(mul(q.a, -.13), mul(q.u, .01))) : b, d, mul(q.u, -.42), k ? .02 : .15, k ? [.01, .01] : [.030, .034], [1, 0, 0], 7, 5, W({ [f.b0]: 1 }), { pow: .75 }); });
    claw(add(WW, [0, 0, -.015]), [.10, .35, -1], .33, .046, W({ wh: 1 }));
    /* wing fingers */
    const FC = fingers(T);
    FC.forEach((F, i) => { const [m, n] = Z.finger, ff = fat(m, 6), pts = [], rr = [], ws = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push(F.at(t * 1.012)); const g = Math.exp(-Math.pow((t - .5) / .05, 2)), r = lerp(.050, .012, Math.pow(t, .75)) * (1 + .30 * g) * (i === 0 ? 1.12 : 1) * ff; rr.push([r, r]); ws.push(F.w(t)); } tube(P, pts, rr, [0, 1, 0], m, k => ws[k], { mat: MSKIN, uv: (t, a, l) => [Math.abs(a - .5) * 6, l * 14], li: .8, a: () => [.12, .5, 0, .85] });
      if (Z.teeth) { const e = F.at(1), d = norm(sub(F.at(1), F.at(.93))); spike(P, e, d, mul(sub(F.at(1), F.at(.86)), -.1), .11, [.013, .013], [0, 1, 0], 5, 2, F.w(1), {}); } });
    /* tail barb */
    { const d = P.k - k0; P.mirrorFrom(k0, i0); P.brow = [b0, b1, b0 + d, b1 + d]; }
    if (T.barb) { const q = SP.at(LAST - .3); spike(P, q.c, norm(add(q.tan, [0, .5, 0])), [0, .55, -.35], .55, [.060, .060], X, Z.barb[0], Z.barb[1], spineW(LAST), { pow: .7 }); }
    /* tongue */
    { const pts = [], rr = []; const [m, n] = Z.tongue; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(hp([0, lerp(-.118, -.112, t) + .012 * Math.sin(t * 3.1), lerp(-.46, -1.04, t)])); const k = t > .85 ? .55 : 1; rr.push([.050 * k * lerp(1, .6, t), .016 * k]); } tube(P, pts, rr, X, m, jawW, { mat: MMOUTH, a: () => [.5, 0, 0, .7] }); }
  }
  /* gives the points of the face to the little bones of the face, by where they lie: over the eye, round the eye, at the corner of the mouth. How much of a point hangs on the head and on the jaw stays the same, so a calm face stays the very same face */
  const LIPS = [[.206, -.080, -.43], [.166, -.092, -.63], [.142, -.098, -.80]];
  function faceBones(P, T) {
    const inHead = p => { const y = p[1] - HEADO[1], z = p[2] - HEADO[2]; return [Math.abs(p[0]) / HS, (y * HC + z * HSn) / HS, (z * HC - y * HSn) / HS]; }, E = eyeOf(T), mid = hp(E.c), c = inHead(mid), r = E.r * (T.baby ? 1.5 : 1), lip = LIPS.map(q => hp([q[0] * (T.flat ? 1.14 : 1), q[1] * (T.flat ? .86 : 1), q[2]])), L = lip.map(inHead), horns = P.brow;
    for (let k = 0; k < P.k; k++) {
      let h = 0, j = 0; for (let n = 0; n < 4; n++) { const b = P.b[k * 4 + n]; if (b === BI.head) h += P.w[k * 4 + n]; else if (b === BI.jaw) j += P.w[k * 4 + n]; } if (h + j < 30) continue; const p = [P.p[k * 3], P.p[k * 3 + 1], P.p[k * 3 + 2]], q = inHead(p), sd = p[0] < 0 ? 1 : 0, d = sub(q, c), a = dot(d, E.s) / r, b = dot(d, E.u) / r, far = len(d) / r;
      let br = sst(.30, .85, b) * (1 - sst(1.9, 3.0, b)) * (1 - sst(1.2, 2.2, Math.abs(a))) * sst(.01, .06, q[0]), ey = 1 - sst(1.25, 2.1, far), co = 0; if (P.c[k * 8] === MEYE) { br = 0; ey = 1; } else if (P.c[k * 8] !== MSKIN) br = ey = 0; if (horns && ((k >= horns[0] && k < horns[1]) || (k >= horns[2] && k < horns[3]))) { br = 1; ey = 0; }
      if (P.c[k * 8] === MSKIN) for (let n = 0; n < 2; n++) { const u = sub(L[n + 1], L[n]), t = clamp(dot(sub(q, L[n]), u) / dot(u, u), 0, 1), g = (1 - sst(.02, .125, len(sub(q, add(L[n], mul(u, t)))))) * (n ? .5 * (1 - t) : 1 - .5 * t); co = Math.max(co, g); }
      const hb = h * br, he = (h - hb) * ey, hc = (h - hb - he) * co, jc = j * co; if (hb + he + hc + jc < 3) continue;
      const was = []; for (let n = 0; n < 4; n++) { const o = P.b[k * 4 + n], w = P.w[k * 4 + n]; if (w && o !== BI.head && o !== BI.jaw) was.push([o, w]); } const parts = [[BROW + sd, hb, 0], [EYES + sd, he, 0], [LIPU + sd, hc, 0], [LIPL + sd, jc, 1]].filter(x => x[1] >= 1.5).sort((x, y) => y[1] - x[1]); let H = h, J = j; const list = was.slice();
      for (const x of parts) { const w = Math.round(x[1]), left = x[2] ? J : H; if (!w) continue; const needs = list.length + 1 + (H - (x[2] ? 0 : w) > 0 ? 1 : 0) + (J - (x[2] ? w : 0) > 0 ? 1 : 0); if (needs > 4 || w > left) continue; list.push([x[0], w]); if (x[2]) J -= w; else H -= w; } if (H > 0) list.push([BI.head, H]); if (J > 0) list.push([BI.jaw, J]);
      for (let n = 0; n < 4; n++) { P.b[k * 4 + n] = list[n] ? list[n][0] : 0; P.w[k * 4 + n] = list[n] ? list[n][1] : 0; }
    }
    return { eye: mid, out: hd(E.d), up: hd(E.u), fore: hd(E.s), lift: hd([0, 1, 0]), back: hd([0, 0, 1]), r: r * HS };
  }
  /* finger curves (spread shape) and their weights */
  function fingers(T) {
    const k = T.wing || 1;
    return FING.map(([m0, t0], i) => {
      const w0 = add(WW, [.06, 0, -.01]), m = add(WW, mul(sub(m0, WW), k)), t = add(WW, mul(sub(t0, WW), k)), a = 'f' + (i + 1) + 'a', b = 'f' + (i + 1) + 'b';
      const at = u => { const c = u * 2; const q = i2 => i2 < 0 ? sub(mul(w0, 2), m) : i2 === 0 ? w0 : i2 === 1 ? m : i2 === 2 ? t : add(t, sub(t, m)); const s = Math.min(1, Math.floor(c)), f = c - s; const A = q(s - 1), B = q(s), Cc = q(s + 1), D = q(s + 2); return [0, 1, 2].map(j => cr(A[j], B[j], Cc[j], D[j], f)); };
      return { at, m, t, w: u => { const e = sst(.38, .62, u), h = 1 - sst(0, .10, u); return W({ wh: h * .5, [a]: (1 - e) * (1 - h * .5), [b]: e }); } };
    });
  }

  /* ---- the membranes: sheets one point thick. What never changes (veins, edges, shade) is made here once; where the points are
     is worked out afresh for every pose, stretched between the posed bones, so a wing can fold without crumpling ---- */
  const top4 = w0 => { let l = []; for (let i = 0; i < w0.length; i += 2) if (w0[i + 1] > .002) l.push([w0[i], w0[i + 1]]); l.sort((x, y) => y[1] - x[1]); l = l.slice(0, 4); const t = l.reduce((x, y) => x + y[1], 0), o = []; for (const q of l) o.push(q[0], q[1] / t); return o; };
  const some = (n, f) => { const o = new Float64Array(n + 1); for (let i = 0; i <= n; i++) o[i] = f(i / n); return o; };
  function buildSkins(T, K, SP, Z, G) {
    const { FU, FV, IU, IV, LU, LV, ARM, EU, EV, WB } = Z, uv = [], at = [], wd = [], ix = [], webs = []; let n = 0;   // uv: how far across a panel (0..1), and how far out from the wrist or arm; at: rim, bone nearness, a number, shade; wd: how wide the panel is there, and which sort it is
    const grid = (nu, nv, f) => { const k0 = n; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); uv.push(q.uv[0], q.uv[1]); at.push(q.e || 0, q.th || 0, q.id || 0, q.ao === undefined ? 1 : q.ao); wd.push(q.wide || 1, q.sort || 0); n++; } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k0 + i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } return k0; };
    const FC = fingers(T), F4 = FC[3], A0 = F4.at(0), A1 = [.40, 2.14, .30], hip = [.22, 1.95, 2.06], rN = spineW(8.6);
    const line = t => t < .5 ? mix(A0, WE, t * 2) : mix(WE, A1, t * 2 - 1), lineW = t => { if (t < .5) return wMix(F4.w(0), W({ wf: 1 - .5 * sst(.38, .5, t), wu: .5 * sst(.38, .5, t) }), sst(0, .10, t)); const e = sst(.5, .62, t), c = sst(.80, 1, t); return W({ wf: .5 * (1 - e), wu: (.5 + .5 * e) * (1 - c), chest: c }); };
    const curve = (m, p, w) => { const o = []; for (let k = 0; k <= m; k++) { const u = k / m; o.push({ p: p(u), w: top4(w(u)) }); } return o; };
    /* a list of points that ride on bones, as plain rows of numbers (sd -1: for the other side; from: count the bones from here on) */
    const rows = (c, sd, from) => { const o = { n: c.length, p: new Float64Array(c.length * 3), b: new Int16Array(c.length * 4), w: new Float64Array(c.length * 4) }; c.forEach((q, k) => { o.p[k * 3] = q.p[0] * sd; o.p[k * 3 + 1] = q.p[1]; o.p[k * 3 + 2] = q.p[2]; for (let i = 0; i < q.w.length; i += 2) { o.b[k * 4 + i / 2] = ((sd > 0 ? q.w[i] : mirB(q.w[i])) - (from || 0)) * 12; o.w[k * 4 + i / 2] = q.w[i + 1]; } }); return o; };
    const cf = FC.map(F => curve(FV, F.at, F.w)), arm = curve(ARM, line, lineW), flank = curve(IV, t => mix(A1, hip, t), t => spineW(lerp(11, 17.4, t))), lead = [{ p: [.36, 2.16, -.62], w: top4(rN) }, { p: [.29, 2.33, -1.10], w: top4(spineW(7.8)) }, { p: add(WW, [0, 0, -.03]), w: top4(W({ wf: .6, wh: .4 })) }];
    const span = [0, 1, 2].map(i => cf[i].map((q, k) => len(sub(q.p, cf[i + 1][k].p)))), sides = [];   // how wide each panel is when it is spread
    const ek = T.frill ? 1.75 : T.fin ? 1.35 : 1, ribs = [[.09, .30, .40], [.14, .19, .56], [.16, .01, .58], [.14, -.15, .46], [.08, -.22, .28]], eb = [.205, -.02, -.12], ear = { nu: EU, nv: EV, n: (EU + 1) * (EV + 1), p: [], w: [] };
    const out = FC.map(F => { const l = [0]; for (let k = 1; k <= 20; k++) l.push(l[k - 1] + len(sub(F.at(k / 20), F.at((k - 1) / 20)))); return v => { const x = clamp(v, 0, 1) * 20, i = Math.min(19, Math.floor(x)); return lerp(l[i], l[i + 1], x - i); }; });
    for (const sd of [1, -1]) {
      const o = { sd, f: [], arm: rows(arm, sd), flank: rows(flank, sd), lead: rows(lead, sd) };
      for (let i = 0; i < 3; i++) o.f.push(grid(FU, FV, (u, v) => { const vv = v * (1 - DEP[i] * Math.pow(Math.sin(Math.PI * u), .8)); return { uv: [u, lerp(out[i](vv), out[i + 1](vv), u)], e: sst(.62, 1, v), th: 1 - Math.min(1, 4 * u * (1 - u)) * sst(0, .22, v), id: i / 4, wide: len(sub(FC[i].at(vv), FC[i + 1].at(vv))), sort: 0 }; }));
      o.inner = grid(IU, IV, (u, v) => ({ uv: [u, out[3](v)], e: sst(.62, 1, v) * sst(1, .75, u), th: 1 - Math.min(1, u * 3.4) * Math.min(1, (1 - u) * 2.3) * Math.min(1, .18 + v * 2.6), id: .75, ao: lerp(1, .5, sst(.86, 1, u)), wide: lerp(2.5, 2.7, v), sort: 1 }));
      o.front = grid(LU, LV, (u, v) => ({ uv: [u, v * .9], e: sst(.55, 1, v) * .7, th: 1 - Math.min(1, v * 1.7) * .62 * sst(0, .35, u) * sst(1, .75, u), id: .8, ao: .9, wide: 2.4, sort: 2 }));
      /* the loose ones ride on their bones: ear-fins behind the jaw (a small fan on ribs), and webs between the toes */
      const k0 = grid(EU, EV, (u, v) => { const f = u * (ribs.length - 1), i = Math.min(ribs.length - 2, Math.floor(f)), t = f - i, d = mix(ribs[i], ribs[i + 1], t), sc = 1 - .20 * Math.sin(Math.PI * t) * (v > .5 ? 1 : v * 2), q = [0, lerp(.075, -.095, u) * (1 - v * .3), 0], w = top4(W({ ear: sst(0, .35, v), head: 1 - sst(0, .35, v) })); let g = 0; for (let k = 0; k < w.length; k += 2) if (w[k] === BI.ear) g = w[k + 1]; if (sd > 0) { ear.p.push(...hp(add(add(eb, q), mul(d, v * .74 * ek * sc)))); ear.w.push(g); } return { uv: [f * .5, v * 1.2], e: sst(.55, 1, v), th: Math.max(Math.pow(Math.abs(2 * t - 1), 5), 1 - v * 1.6), id: .9, ao: lerp(.45, 1, v), sort: 3 }; });
      ear[sd > 0 ? 'k0' : 'k1'] = k0;
      if (T.webs && WB) for (const f of K.feet) for (let m = 0; m < 2; m++) {
        const spot = k => { const l = []; for (let i = 0; i <= WB; i++) for (let j = 0; j <= WB; j++) { const u = i / WB, v = j / WB, vv = .86 * v * (1 - .30 * Math.sin(Math.PI * u)), q = i => { const t = toe(f, k, i, vv); return add(t.p, mul(t.u, -.02 * v)); }; l.push({ p: mix(q(m), q(m + 1), u), w: top4(k ? W({ [f.top]: 1 }) : W({ [f.b1]: 1 })) }); } return rows(l, sd); };
        webs.push({ k0: grid(WB, WB, (u, v) => ({ uv: [u, v], e: v * .8, th: .1, id: .5, ao: .8, sort: 3 })), nu: WB, nv: WB, sd, a: spot(0), b: spot(1) });
      }
      sides.push(o);
    }
    ear.p = Float64Array.from(ear.p); ear.w = Float64Array.from(ear.w);
    /* what a folded wing must stay outside of: how far out the body reaches at a height and a distance along it */
    const bk = T.bulk ? 1.24 : 1, girth = []; for (let r = 5; r < 26; r += .25) { const q = SP.at(r); if (!G.S) girth.push([q.c[2], q.c[1], q.w, q.u, q.d]); else { const w = spineW(r), c = G.rest(w, q.c), z = G.rest(w, add(q.c, [q.w, 0, 0])), u = G.rest(w, add(q.c, mul(q.up, q.u))), d = G.rest(w, add(q.c, mul(q.up, -q.d))); girth.push([girth.length ? Math.max(c[2], girth[girth.length - 1][0] + .001) : c[2], c[1], z[0], len(sub(u, c)), len(sub(d, c))]); } }
    const gn = girth.length, gz = Float64Array.from(girth, g => g[0]), gy = Float64Array.from(girth, g => g[1]), gw = Float64Array.from(girth, g => g[2]), gu = Float64Array.from(girth, g => g[3]), gd = Float64Array.from(girth, g => g[4]), z0 = gz[0], z1 = gz[gn - 1], bins = 128, first = new Int16Array(bins + 1);
    for (let b = 0, i = 1; b <= bins; b++) { const z = z0 + (z1 - z0) * b / bins; while (i < gn - 1 && gz[i] < z) i++; first[b] = i; }
    const LM = [[.44, 1.66, 1.78, .36 * bk, .46, .52], [.42, 1.72, -.32, .24 * bk, .42, .42]]; if (G.S) ['th', 'ua'].forEach((b, i) => { const c = G.rest([BI[b], 1], LM[i]), [al, ac] = CHILD[b]; LM[i] = [c[0], c[1], c[2], LM[i][3] * ac, LM[i][4] * (al + ac) / 2, LM[i][5] * (al + ac) / 2]; });
    const reach = (y, z) => {
      let x = 0; if (z > z0 && z < z1) { let i = first[Math.floor((z - z0) / (z1 - z0) * bins)]; while (gz[i] < z) i++; const h = i - 1, t = (z - gz[h]) / (gz[i] - gz[h]), dy = y - (gy[h] + (gy[i] - gy[h]) * t), q = dy / (dy > 0 ? gu[h] + (gu[i] - gu[h]) * t : gd[h] + (gd[i] - gd[h]) * t); if (q * q < 1) x = (gw[h] + (gw[i] - gw[h]) * t) * Math.sqrt(1 - q * q); }
      for (let k = 0; k < 2; k++) { const L = LM[k], a = (y - L[1]) / L[4], b = (z - L[2]) / L[5], q = 1 - a * a - b * b; if (q > 0) x = Math.max(x, L[0] + L[3] * Math.sqrt(q)); } return x;
    };
    /* what the moving part looks up: how the sheets bulge and pleat across (by i) and along (by j) */
    const S = { n, uv, at, wd, ix, FU, FV, IU, IV, LU, LV, ARM, sides, ear, webs, reach, fing: cf.map(c => rows(c, 1, SH)), span: span.map(a => Float64Array.from(a)), open: null, shut: null, some: null }, sn = u => Math.sin(Math.PI * u);
    S.sin = some(FU, sn); S.bow = some(FU, u => Math.pow(Math.max(0, sn(u)), .8)); S.pleat = some(FU, u => 1 - Math.abs(((u * 2) % 1) * 2 - 1)); S.root = some(FV, v => sst(0, .16, v)); S.puff = some(FV, v => (.35 + .65 * Math.sin(Math.min(1, v * 1.02) * 2.4)) * (1 - .6 * sst(.6, 1, v)));
    S.isin = some(IU, u => Math.max(0, sn(Math.min(1, u * 1.02)))); S.ibow = S.isin.map(x => Math.pow(x, .78)); S.ifold = some(IU, u => .030 * Math.sin(u * 22) * sst(0, .12, u) * sst(1, .8, u)); S.ishade = some(IU, u => (.20 + .14 * Math.sin(u * 22 + 1.57)) * sst(0, .12, u)); S.iedge = some(IU, u => sst(.93, .75, u));
    S.jpuff = some(IV, v => Math.sin(v * 3.0) - .12 * v * v * v); S.jroot = some(IV, v => sst(0, .3, v)); S.jsn = some(IV, v => Math.sin(v * 9)); S.jcn = some(IV, v => Math.cos(v * 9)); S.i4 = some(IV, v => Math.min(FV - 1, Math.floor(v * FV)) * 3); S.t4 = some(IV, v => v * FV - Math.min(FV - 1, Math.floor(v * FV)));
    S.lsin = some(LU, u => .10 * sn(u)); S.lbow = some(LU, u => Math.pow(Math.max(0, sn(u)), .8)); S.lpuff = some(LV, v => v * (1 - v) * 4); S.lsn = some(LV, v => Math.sin(v * 3)); S.lcn = some(LV, v => Math.cos(v * 3));
    return S;
  }
  /* ================================================= moving =================================================
     All of this works in long lists of numbers that are made once and used again and again: nothing new is made for a picture, so the
     browser never has to stop and tidy up. What belongs to one dragon is in its own `o` (see numbers()), the rest is only borrowed while one is worked out */
  const TP = Math.PI * 2, RS = MID.length, LS = RS + SIDE.length, SH = BI.wu, NW = 11;   // (RS, LS: where the bones of the right and the left side start; the wing's eleven bones follow each other from SH on)
  const Q = new Float64Array(NB * 9), F = new Float64Array(NB * 9);            // how each bone is turned: seen from the one it hangs on, and seen from the whole body
  const Wq = new Float64Array(NW * 9), Qa = [0, 0, 0, 1], Qb = [0, 0, 0, 1];   // the wing, seen from its shoulder (the same for both sides; where its bones are is kept in o.arm, because the skins are only stretched later, when other dragons have moved in between)
  /* turns written straight into place i: yx = about y, then x; yzx = y, z, x; wq (for the wing's own list) = z, y, x */
  function yx(i, y, x) { i *= 9; const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x); Q[i] = a; Q[i + 1] = b * d; Q[i + 2] = b * c; Q[i + 3] = 0; Q[i + 4] = c; Q[i + 5] = -d; Q[i + 6] = -b; Q[i + 7] = a * d; Q[i + 8] = a * c; }
  function yzx(i, y, z, x) { i *= 9; const a = Math.cos(y), b = Math.sin(y), e = Math.cos(z), f = Math.sin(z), c = Math.cos(x), d = Math.sin(x); Q[i] = a * e; Q[i + 1] = b * d - a * f * c; Q[i + 2] = a * f * d + b * c; Q[i + 3] = f; Q[i + 4] = e * c; Q[i + 5] = -e * d; Q[i + 6] = -b * e; Q[i + 7] = b * f * c + a * d; Q[i + 8] = a * c - b * f * d; }
  function wq(i, sweep, lift, x) { i *= 9; const a = Math.cos(sweep), b = -Math.sin(sweep), c = Math.cos(x), d = Math.sin(x), e = Math.cos(lift), f = Math.sin(lift); Wq[i] = e * a; Wq[i + 1] = e * b * d - f * c; Wq[i + 2] = e * b * c + f * d; Wq[i + 3] = f * a; Wq[i + 4] = f * b * d + e * c; Wq[i + 5] = f * b * c - e * d; Wq[i + 6] = -b; Wq[i + 7] = a * d; Wq[i + 8] = a * c; }
  function other(i) { i *= 9; Q[i + 1] = -Q[i + 1]; Q[i + 2] = -Q[i + 2]; Q[i + 3] = -Q[i + 3]; Q[i + 6] = -Q[i + 6]; }   // the same turn on the other side of the body
  /* bone i in its place: turned as Q says about its joint, wherever the bone it hangs on has carried that joint. F is the turn alone, K also has the bone's own size (small and plump ones have that) */
  function hang(o, i) {
    const G = o.G, K = o.K, J = G.J, S = G.S, p = G.par[i], a = p * 9, b = p * 12, q = i * 9, k = i * 12, j = i * 3, x = J[j], y = J[j + 1], z = J[j + 2];
    const a0 = F[a], a1 = F[a + 1], a2 = F[a + 2], a3 = F[a + 3], a4 = F[a + 4], a5 = F[a + 5], a6 = F[a + 6], a7 = F[a + 7], a8 = F[a + 8], q0 = Q[q], q1 = Q[q + 1], q2 = Q[q + 2], q3 = Q[q + 3], q4 = Q[q + 4], q5 = Q[q + 5], q6 = Q[q + 6], q7 = Q[q + 7], q8 = Q[q + 8];
    let r0 = F[q] = a0 * q0 + a1 * q3 + a2 * q6, r1 = F[q + 1] = a0 * q1 + a1 * q4 + a2 * q7, r2 = F[q + 2] = a0 * q2 + a1 * q5 + a2 * q8, r3 = F[q + 3] = a3 * q0 + a4 * q3 + a5 * q6, r4 = F[q + 4] = a3 * q1 + a4 * q4 + a5 * q7, r5 = F[q + 5] = a3 * q2 + a4 * q5 + a5 * q8, r6 = F[q + 6] = a6 * q0 + a7 * q3 + a8 * q6, r7 = F[q + 7] = a6 * q1 + a7 * q4 + a8 * q7, r8 = F[q + 8] = a6 * q2 + a7 * q5 + a8 * q8;
    if (S) { const s0 = S[q], s1 = S[q + 1], s2 = S[q + 2], s3 = S[q + 3], s4 = S[q + 4], s5 = S[q + 5], s6 = S[q + 6], s7 = S[q + 7], s8 = S[q + 8]; let u = r0, v = r1, w = r2; r0 = u * s0 + v * s3 + w * s6; r1 = u * s1 + v * s4 + w * s7; r2 = u * s2 + v * s5 + w * s8; u = r3; v = r4; w = r5; r3 = u * s0 + v * s3 + w * s6; r4 = u * s1 + v * s4 + w * s7; r5 = u * s2 + v * s5 + w * s8; u = r6; v = r7; w = r8; r6 = u * s0 + v * s3 + w * s6; r7 = u * s1 + v * s4 + w * s7; r8 = u * s2 + v * s5 + w * s8; }
    const X = K[b] * x + K[b + 1] * y + K[b + 2] * z + K[b + 3], Y = K[b + 4] * x + K[b + 5] * y + K[b + 6] * z + K[b + 7], Z = K[b + 8] * x + K[b + 9] * y + K[b + 10] * z + K[b + 11];
    K[k] = r0; K[k + 1] = r1; K[k + 2] = r2; K[k + 3] = X - (r0 * x + r1 * y + r2 * z); K[k + 4] = r3; K[k + 5] = r4; K[k + 6] = r5; K[k + 7] = Y - (r3 * x + r4 * y + r5 * z); K[k + 8] = r6; K[k + 9] = r7; K[k + 10] = r8; K[k + 11] = Z - (r6 * x + r7 * y + r8 * z);
  }
  const SITNECK = [.26, .16, .12, .08, .06, .06, .26], REAR = .82, HUGNECK = [.10, -.03, -.14, -.24, -.22, -.14, -.10], HUGSIDE = [.12, .12, .06, -.02, -.08, -.10, -.14], PAWUP = [.62, 1.05, -.80, -.55, .22], PAWHUG = [.50, .42, -.50, -.90, .16], PAWSHY = [2.77, -.88, .04, -.55, .17], SHYNECK = [.70, .56, .02, -.56, -.62, -.56, .22], WIDE = [.0253, .1473, .1673, .9745], AIRUP = [.16, .06, .02, -.02, -.05, -.08, -.10, -.08, -.06], REST = [.02, .02, .0, .0, .0, .02, .04, .04, .04], ROUND = [.03, .06, .08, .10, .12, .14, .16, .18, .2], NECK = [-.59, .07, .0, .03, .05, .16], FAN = [0, -.10, -.20, -.34];
  /* the numbers of a pose, in the order they are kept in o.v (kept to notice that nothing has changed) */
  function put(o, i, x) { if (o.v[i] !== x) { o.v[i] = x; o.moved = true; } }
  function take(o, s) {
    put(o, 0, +s.x || 0); put(o, 1, +s.y || 0); put(o, 2, +s.z || 0); put(o, 3, +s.yaw || 0); put(o, 4, +s.pitch || 0); put(o, 5, +s.roll || 0); put(o, 6, +s.flap || 0); put(o, 7, +s.glide || 0); put(o, 8, +s.fold || 0); put(o, 9, +s.legs || 0); put(o, 10, +s.walk || 0); put(o, 11, +s.walkAmt || 0); put(o, 12, +s.turn || 0); put(o, 13, +s.t || 0); put(o, 14, +s.lookYaw || 0); put(o, 15, +s.lookPitch || 0); put(o, 16, +s.jaw || 0); put(o, 17, s.scale === undefined ? 1 : +s.scale || 0); put(o, 18, s.sit === undefined ? -1 : clamp(+s.sit || 0, 0, 1)); put(o, 19, clamp(+s.hug || 0, 0, 1)); put(o, 20, clamp(+s.cheer || 0, 0, 1)); put(o, 21, clamp(+s.shy || 0, 0, 1)); put(o, 22, clamp(+s.peek || 0, -1, 1));
  }
  /* ---- how somebody feels. For each mood, what the face and the body do: [brow up (blocks), brow tilted (inner end up +, down -), upper lid shut 0..1, lid slanting (down towards the nose -), lower lid up 0..1, pupil larger, pupil rounder, corners of the mouth up (blocks), ears up, ears spread, head up, neck up, mouth open, tail wagging, eyes larger, trembling, shaking with laughter, eyes shut for joy] */
  /* the lids: every few seconds, never quite as often as one expects, now and then twice in a row; shut in a wink, open more slowly */
  const wink = x => x < 0 || x > .27 ? 0 : x < .07 ? x / .07 : x < .10 ? 1 : 1 - (x - .10) / .17;
  function blinking(t) { const c = Math.floor(t / 3.3), x = t - c * 3.3, q = Math.sin(c * 12.9898 + 4.1) * 43758.5453, h = q - Math.floor(q), k = h * 57 - Math.floor(h * 57), a = .2 + h * 2.4; return Math.max(wink(x - a), k > .70 ? wink(x - a - .32) : 0); }
  /* the eyes: now and then they dart somewhere else, and when the head turns they are there first */
  const chance = n => { const q = Math.sin(n * 78.233 + 1.7) * 43758.5453; return q - Math.floor(q); }, aims = (c, k) => chance(c * 3 + k) < .42 ? 0 : (chance(c * 3 + k + .5) - .5) * (k ? .16 : .42);
  function gazing(o, a) { const t = o.v[13] / 1.3, c = Math.floor(t), k = Math.min(1, (t - c) * 16), F = o.face, on = still || o.mask ? 0 : 1 - Math.min(1, F[2]); a[22] = on * (aims(c - 1, 0) * (1 - k) + aims(c, 0) * k + clamp((o.eyes - o.v[14]) * .8, -.26, .26)); a[23] = on * (aims(c - 1, 1) * (1 - k) + aims(c, 1) * k) - .14 * Math.max(0, -F[10]) * 2; }
  let still = false;   // (only for the tests: without breathing and the like, everything is as it was)
  const NF = 18, CALM = new Float64Array(NF), MOODS = {
    happy: [.050, .16, .10, 0, .62, .30, .55, .085, .42, .12, .12, .12, .16, 1, .06, 0, 0, 0],
    laugh: [.055, .14, .10, 0, .62, .30, .55, .095, .45, .15, .24, .12, .46, 1, 0, 0, 1, 1],
    cross: [-.062, -.58, .46, -.62, .24, -.18, 0, -.055, -.22, .62, -.10, -.22, .04, .35, -.02, 0, 0, 0],
    sad: [.032, .62, .42, .50, .10, .34, .45, -.075, -.95, -.22, -.24, -.44, 0, 0, .05, 0, 0, 0],
    scared: [.085, .56, 0, .30, .10, -.30, .60, -.060, -.85, -.25, -.10, .16, .12, 0, .20, 1, 0, 0],
    surprised: [.130, .10, 0, 0, 0, -.40, .80, -.012, .62, .42, .12, .34, .50, 0, .26, 0, 0, 0],
    sleepy: [-.004, .34, .66, .36, .16, .10, .3, -.008, -.62, -.12, -.14, -.34, 0, 0, 0, 0, 0, 0],
    asleep: [-.030, .10, 1, 0, 1, 0, 0, .022, -.75, -.20, -.18, -.80, 0, 0, 0, 0, 0, 0],
  }, NECKMOOD = [.52, .30, .18, .06, -.04, -.12];
  /* the face glides into a new mood by itself, once for every picture (at once: no gliding) */
  function feel(o, s, at) {
    const dt = SPK.time - o.when; if (dt === 0 && !at) return; o.when = SPK.time; const M = MOODS[s.mood] || CALM, k = s.moodK === undefined ? 1 : clamp(+s.moodK || 0, 0, 1), f = o.face, q = at || !(dt > 0 && dt < .5) ? 1 : 1 - Math.exp(-dt * 11); o.eyes += (o.v[14] - o.eyes) * (q === 1 ? 1 : 1 - Math.exp(-dt * 5));
    for (let i = 0; i < NF; i++) { const t = M[i] * k; if (f[i] !== t) { const x = f[i] + (t - f[i]) * q; f[i] = Math.abs(t - x) < 1e-4 ? t : x; o.moved = true; } }
  }
  /* bone i = the bone p, after the spot c has been turned by the angle a about the way n points, made k times as large and moved by (x, y, z). sd: 1 right, -1 the mirror image */
  function act(o, i, p, c, n, a, k, x, y, z, sd) {
    const K = o.K, b = p * 12, d = i * 12, s = Math.sin(a), e = Math.cos(a), t = 1 - e, X = n[0], Y = n[1], Z = n[2], r0 = (t * X * X + e) * k, r1 = (t * X * Y - s * Z) * k * sd, r2 = (t * X * Z + s * Y) * k * sd, r3 = (t * X * Y + s * Z) * k * sd, r4 = (t * Y * Y + e) * k, r5 = (t * Y * Z - s * X) * k, r6 = (t * X * Z - s * Y) * k * sd, r7 = (t * Y * Z + s * X) * k, r8 = (t * Z * Z + e) * k, cx = c[0] * sd, px = cx + x * sd - (r0 * cx + r1 * c[1] + r2 * c[2]), py = c[1] + y - (r3 * cx + r4 * c[1] + r5 * c[2]), pz = c[2] + z - (r6 * cx + r7 * c[1] + r8 * c[2]);
    for (let r = 0; r < 12; r += 4) { const A = K[b + r], B = K[b + r + 1], C = K[b + r + 2]; K[d + r] = A * r0 + B * r3 + C * r6; K[d + r + 1] = A * r1 + B * r4 + C * r7; K[d + r + 2] = A * r2 + B * r5 + C * r8; K[d + r + 3] = A * px + B * py + C * pz + K[b + r + 3]; }
  }
  /* breathing: ribs and belly get a little wider and narrower about the spine */
  function swellUp(o, i, k) { const K = o.K, J = o.G.J, d = i * 12, y = J[i * 3 + 1], e = 1 - k; for (let r = 0; r < 12; r += 4) { const b = K[d + r + 1]; K[d + r] *= k; K[d + r + 1] = b * k; K[d + r + 3] += b * y * e; } }
  function makeFace(o) {
    const K = o.K, f = o.face, A = o.G.act; let any = 0; if (A) for (let i = 0; i < 8; i++) any += Math.abs(f[i]); if (A) any += Math.abs(f[14]);
    if (o.mask) { const l = o.loose, t = o.v[13], w = l * (.16 * Math.sin(t * 9.1) + .10 * Math.sin(t * 5.3 + 1)); act(o, MASK, BI.head, MASKO, hd([0, 0, -1]), .42 * l + w, 1, .06 * l, -.10 * l, -.16 * l, 1); act(o, MASK, MASK, MASKO, [1, 0, 0], -.20 * l + .5 * l * w, 1, 0, 0, 0, 1); }   // (loose, it slips down over the nose, crooked, and wobbles)
    if (!any) { for (let i = 0; i < 6; i++) for (let k = 0; k < 12; k++) K[(BROW + i) * 12 + k] = K[BI.head * 12 + k]; for (let i = 0; i < 2; i++) for (let k = 0; k < 12; k++) K[(LIPL + i) * 12 + k] = K[BI.jaw * 12 + k]; return; }
    const U = A.up, L = A.lift, N = A.out, B = A.back, h = f[0], c = f[7], big = 1 + f[14], w = Math.abs(f[1]) * .02 + Math.max(0, -h) * .35; for (let sd = 1, i = 0; i < 2; sd = -1, i++) {
      act(o, BROW + i, BI.head, A.eye, N, f[1], 1 + Math.abs(f[1]) * .12, U[0] * h + N[0] * w, U[1] * h + N[1] * w, U[2] * h + N[2] * w, sd); act(o, EYES + i, BI.head, A.eye, N, 0, big, 0, 0, 0, sd);
      const b = Math.abs(c) * .55, u = Math.max(0, c) * .35; act(o, LIPU + i, BI.head, A.eye, N, 0, 1, u, L[1] * c + B[1] * b, L[2] * c + B[2] * b, sd); act(o, LIPL + i, BI.jaw, A.eye, N, 0, 1, u, L[1] * c + B[1] * b, L[2] * c + B[2] * b, sd); }
  }
  function bones(o) {
    const G = o.G, v = o.v, M = o.face, hov = still ? 0 : o.hover, K = o.K, sin = Math.sin, cos = Math.cos;
    const hug = v[19], cheer = v[20], shy = v[21], flap = v[6], glide = v[7] * (1 - cheer), fold = v[8] * (1 - sst(0, .55, hug)) * (1 - cheer), air = v[9] * G.dangle, walk = v[10], wa = v[11], turn = v[12], t = v[13], ly = v[14], lp = v[15] + M[10], jaw = Math.max(v[16], M[12] + M[16] * .16 * sin(t * 15), cheer * (.42 + .10 * sin(t * 8.5))), sc = v[17], beat = (1 - glide) * (1 - fold), br = sin(t * 1.7);
    /* sitting down like a cat: a baby does so whenever it stands still with its wings shut, others only when asked to */
    const sit = (v[18] < 0 ? (G.baby ? sst(.45, .95, v[8]) * (1 - cheer) : 0) : v[18]) * (1 - air) * (1 - wa), Z = G.sit, float = G.baby * air * (1 - glide), rear = (1 - air) * (1 - .92 * sit) * Math.max(cheer, .92 * hug), lean = sit * Z.lean + float * .38 + rear * REAR + air * (.42 * cheer + .72 * hug), paw = Math.max(hug, cheer);   // (rear: up on the hind legs)
    /* the spine */
    yx(BI.sp, turn * .06 + M[15] * .010 * sin(t * 43), .03 * beat * sin(flap * TP) + sit * .10); yx(BI.chest, turn * .08, .012 * br - sit * .10);
    /* standing: the neck's own S. flying: stretched out forward with the head level. (sitting: bent forward again, so that it looks ahead and not at the sky) */
    const hb = -.05 * beat * cos((flap - .1) * TP), reach = air * G.neck, nod = M[11] * (1 - .6 * G.baby * M[2]);   // (a sleeping child's head sinks less far, or one would see nothing of its face)
    for (let i = 0; i < 6; i++) yx(BI.n0 + i, turn * .13 + ly * .07 + hug * HUGSIDE[i], NECK[i] * reach + hb * (i < 3 ? 1 : -1) + .012 * sin(t * .9 + i * .7) * (1 - air) - lean * SITNECK[i] + nod * NECKMOOD[i] + hug * HUGNECK[i] + shy * SHYNECK[i] + cheer * (.05 + .03 * sin(t * 8.5 - i * .5)) + M[16] * .022 * sin(t * 15 - i * .5) + M[15] * .012 * sin(t * 43 + i * 1.3));
    yx(BI.head, turn * .12 + ly * .58 + hug * HUGSIDE[6] + hov * (.13 * sin(t * .83) + .06 * sin(t * 1.9)), .30 * reach + lp + .02 * sin(t * .8) - lean * SITNECK[6] + hug * HUGNECK[6] + shy * SHYNECK[6] + cheer * .16 + M[16] * .05 * sin(t * 15 - 3) + M[15] * .02 * sin(t * 43)); yx(BI.jaw, 0, -.62 * jaw);
    const curl = G.T.curl ? 1 : 0;
    for (let i = 0; i < 9; i++) { const sw = sin(t * 1.15 - i * .55) * (.030 + .010 * i) * (1 - .5 * sit) + turn * -.10 + M[13] * sin(t * 7.5 - i * .6) * (.05 + .012 * i) + hov * .055 * sin(t * 1.7 - i * .5), up = air * AIRUP[i] - (1 - air) * REST[i] * (1 - sit) * (1 - rear) + sit * Z.tail[i] + rear * Z.prop[i], lag = .05 * beat * sin((flap - .06 * i) * TP); yx(BI.t0 + i, sw + (1 - air) * ROUND[i] * .9 * (1 - sit) + sit * Z.round, up + lag + curl * (i > 4 ? -.55 : 0) * (1 - .8 * sit)); }
    /* ears */
    o.ear = .10 + .05 * sin(t * 1.3) - .25 * air + M[9]; o.earUp = M[8] + .10 * M[13] * sin(t * 5.2); yx(BI.ear, o.ear, 0); yx(BI.ear + SIDE.length, o.ear, 0); other(BI.ear + SIDE.length);
    /* the whole body in the world: turned about the middle of the chest (a baby on somebody's back: about the spot it sits on). G.low: how much lower short legs let it stand */
    const ph = flap * TP, bob = beat * -.13 * cos(ph - .6) + (1 - air) * (.010 * br + wa * .03 * cos(walk * TP * 2)) - .25 * air, R = o.root, U = o.up, cy = G.low ? lerp(G.low, 1.9, air) : 1.9, cl = cos(lean), sl = sin(lean), PY = 1.90, PZ = 1.55, sink = sit * Z.down;
    { const a = cos(v[3]), b = sin(v[3]), c = cos(v[4]), d = sin(v[4]), e = cos(v[5]), f = sin(v[5]), y0 = c * f, y1 = c * e, z0 = d * f, z1 = d * e;
      const r0 = a * e + b * z0, r1 = b * z1 - a * f, r2 = b * c, r3 = y0, r4 = y1, r5 = -d, r6 = a * z0 - b * e, r7 = b * f + a * z1, r8 = a * c, uy = PY - (cl * PY - sl * PZ) - sink - cy, uz = PZ - (sl * PY + cl * PZ) - G.mid;
      R[0] = r0 * sc; R[1] = (r1 * cl + r2 * sl) * sc; R[2] = (r2 * cl - r1 * sl) * sc; R[3] = (r1 * uy + r2 * uz) * sc; R[4] = r3 * sc; R[5] = (r4 * cl + r5 * sl) * sc; R[6] = (r5 * cl - r4 * sl) * sc; R[7] = (r4 * uy + r5 * uz + cy - G.low + bob) * sc; R[8] = r6 * sc; R[9] = (r7 * cl + r8 * sl) * sc; R[10] = (r8 * cl - r7 * sl) * sc; R[11] = (r7 * uy + r8 * uz) * sc;
      /* the body itself: from here to the end everything is seen from the root, so K[pel] only has a size */
      F.fill(0, 0, 9); F[0] = F[4] = F[8] = 1; K.fill(0, 0, 12); K[0] = K[5] = K[10] = 1; if (G.S) { const S = G.S; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) K[i * 4 + j] = S[i * 3 + j]; K[i * 4 + 3] = (i === 1 ? PY : i === 2 ? PZ : 0) - S[i * 3 + 1] * PY - S[i * 3 + 2] * PZ; } }
      U[0] = r3; U[1] = r4; U[2] = r5; }   // (which way the sky is, seen from the ground it stands on)
    for (let i = 1; i < RS; i++) if (i !== BI.tu && i !== BI.tl) hang(o, i);
    /* the wings. In the wing's own flat plane: sweep turns it back (+) or forward (-); then it is lifted (+) or lowered (-) */
    const sp = sin(ph), cp = cos(ph), up = Math.max(0, -sp) * beat, dn = Math.max(0, sp) * beat;
    if (fold < 1) {
      const up2 = .98 + .24 * sin(t * 8.5), lift = lerp(lerp(.20 + .67 * cp, .11 + .02 * sin(t * .8), glide), up2, cheer), bend = lerp(beat * (.18 * sp + .12 * cos(ph - .9) + .03) + glide * .02, .10 * sin(t * 8.5 - 1), cheer), tipb = beat * (.22 * sp + .05 * cos(ph - 1.2)) + glide * .05;
      wq(0, .02 - .10 * dn + .22 * up, lift, -.10 * dn + .16 * up); wq(1, -.34 * up, bend, 0); wq(2, .46 * up, bend * .6, 0); for (let i = 0; i < 4; i++) { wq(3 + i * 2, FAN[i] * up, tipb * .5, 0); wq(4 + i * 2, .05 * up, tipb * .8 + glide * .05, 0); }
      for (let i = 1; i < NW; i++) mul3(Wq, WPAR[i] * 9, i * 9);
      if (fold > 0) for (let i = 0; i < NW; i++) { toQ4(Wq, i * 9, Qa); const b = i * 4, f = G.fq; Qb[0] = f[b]; Qb[1] = f[b + 1]; Qb[2] = f[b + 2]; Qb[3] = f[b + 3]; glideQ(Qa, Qb, fold); toM3(Qa, Wq, i * 9); }   // every part glides from where it is to its own place in the folded wing (as seen from the chest)
    } else for (let i = 0; i < NW; i++) { const b = i * 4, f = G.fq; Qa[0] = f[b]; Qa[1] = f[b + 1]; Qa[2] = f[b + 2]; Qa[3] = f[b + 3]; toM3(Qa, Wq, i * 9); }
    if (hug > 0) { const a = sst(0, .55, hug), c = sst(.38, 1, hug); for (let i = 0; i < NW; i++) { toQ4(Wq, i * 9, Qa); for (let k = 0; k < 4; k++) Qb[k] = WIDE[k]; glideQ(Qa, Qb, a); if (c > 0) { for (let k = 0; k < 4; k++) Qb[k] = G.hq[i * 4 + k]; glideQ(Qa, Qb, c); } toM3(Qa, Wq, i * 9); } }   // (first the arms are thrown wide open, then they close round somebody)
    const Wk = o.arm; for (let i = 0; i < NW; i++) {   // the joints follow from the turns
      const q = i * 9, k = i * 12, j = (SH + i) * 3, J = G.J, x = J[j], y = J[j + 1], z = J[j + 2]; let X = 0, Y = 0, Z = 0; if (i) { const p = WPAR[i] * 12; X = Wk[p] * x + Wk[p + 1] * y + Wk[p + 2] * z + Wk[p + 3]; Y = Wk[p + 4] * x + Wk[p + 5] * y + Wk[p + 6] * z + Wk[p + 7]; Z = Wk[p + 8] * x + Wk[p + 9] * y + Wk[p + 10] * z + Wk[p + 11]; }
      const a = Wk[k] = Wq[q], b = Wk[k + 1] = Wq[q + 1], c = Wk[k + 2] = Wq[q + 2], d = Wk[k + 4] = Wq[q + 3], e = Wk[k + 5] = Wq[q + 4], f = Wk[k + 6] = Wq[q + 5], g = Wk[k + 8] = Wq[q + 6], h = Wk[k + 9] = Wq[q + 7], l = Wk[k + 10] = Wq[q + 8]; Wk[k + 3] = X - (a * x + b * y + c * z); Wk[k + 7] = Y - (d * x + e * y + f * z); Wk[k + 11] = Z - (g * x + h * y + l * z);
    }
    spread(o, 1); spread(o, -1);
    /* legs: tucked, or (walking, and standing still while the body breathes) each foot reached to its spot with a two-bone bend; a blend of the two while it takes off and lands */
    for (let n = 0; n < 2; n++) for (let sd = 1; sd > -2; sd -= 2) {
      const tk = n ? TUCK.h : TUCK.f, i0 = (sd > 0 ? RS : LS) + n * 4, sw = n ? sd * turn * air * -.13 : 0;   // (in a turn the trailing hind legs swing with the tail, so no heel touches it)
      let out, x0, x1, x2, x3; if (air >= 1) { out = tk[4] * air; x0 = air * tk[0] + air * .06 * sin(t * 1.5 + sd); x1 = air * tk[1]; x2 = air * tk[2]; x3 = air * tk[3]; if (hov > 0) { const k = sin(t * 2.3 + sd * 1.25 + n * 1.9); if (n) { x0 += hov * (.50 + .16 * k); x1 -= hov * (.10 + .14 * k); } else { x0 += hov * .16 * k; x1 -= hov * (.12 + .10 * k); } } }
      else {
        const p0 = walk + (n ? .75 : 0) + (sd > 0 ? 0 : .5), p = p0 - Math.trunc(p0), st = .62, L = G.leg, l = n * 9, stride = .62 * wa * G.step, a = L[l], c = L[l + 1]; let dz, dy = 0;
        if (p < st) dz = lerp(-.5, .5, p / st) * stride; else { const q = (p - st) / (1 - st); dz = lerp(.5, -.5, q * q * (3 - 2 * q)) * stride; dy = sin(q * Math.PI) * .24 * wa * G.step; }
        /* where the ankle should be: on the ground, whatever the body does; then as seen from the body, and from the bone the leg hangs on */
        const wy = lerp(L[l + 5], L[l + 7], sit) + dy - bob * U[1] + sink - PY, wz = lerp(L[l + 6], L[l + 8], sit) + dz - bob * U[2] - PZ, k = (n ? BI.pel : BI.chest) * 12, f = k * .75, j = i0 * 3, J = G.J, x = J[j], y = J[j + 1], z = J[j + 2];
        const X = J[j + 6] - bob * U[0] - (K[k] * x + K[k + 1] * y + K[k + 2] * z + K[k + 3]), Y = cl * wy + sl * wz + PY - (K[k + 4] * x + K[k + 5] * y + K[k + 6] * z + K[k + 7]) + (n ? sit * Z.hip : 0), Zz = cl * wz - sl * wy + PZ - (K[k + 8] * x + K[k + 9] * y + K[k + 10] * z + K[k + 11]);
        const ty = F[f + 1] * X + F[f + 4] * Y + F[f + 7] * Zz, tz = F[f + 2] * X + F[f + 5] * Y + F[f + 8] * Zz, D = clamp(Math.sqrt(ty * ty + tz * tz), Math.abs(a - c) + .01, (a + c) * .999), kn = n ? 1 : -1;
        const dir0 = Math.atan2(tz, ty) - L[l + 2], dir = Math.atan2(sin(dir0), cos(dir0)), A = dir + kn * (Math.acos(clamp((a * a + D * D - c * c) / (2 * a * D), -1, 1)) - L[l + 3]), Kk = kn * (L[l + 4] - Math.acos(clamp((a * a + c * c - D * D) / (2 * a * c), -1, 1))), e = 1 - air, flatF = n ? sit * Z.sole : 0;
        out = tk[4] * air + (n ? sit * Z.knee : 0); x0 = A * e + tk[0] * air; x1 = -Kk * e + tk[1] * air; x2 = (-(A - Kk) - lean + flatF + (p >= st ? -.22 * sin((p - st) / (1 - st) * Math.PI) * wa : 0)) * e + tk[2] * air; x3 = tk[3] * air - flatF * e;
      }
      if (paw > 0 && !n) { const a = cheer > hug ? PAWUP : PAWHUG, w = cheer * .22 * sin(t * 8.5 + sd * 1.1); out += (a[4] - out) * paw; x0 += (a[0] + w - x0) * paw; x1 += (a[1] + w - x1) * paw; x2 += (a[2] - x2) * paw; x3 += (a[3] - x3) * paw; }   // the front paws go up, or round somebody
      if (shy > 0 && !n) { const a = PAWSHY, p = Math.max(0, v[22] * sd), w = shy * (1 - .55 * p); out += (a[4] - out) * w; x0 += (a[0] - .25 * p - x0) * w; x1 += (a[1] - x1) * w; x2 += (a[2] - x2) * w; x3 += (a[3] - x3) * w; }   // (hide and seek: both front paws over the eyes; peek: one of them, 1 the right, -1 the left, sinks a little)
      yzx(i0, sw, out, x0); yx(i0 + 1, 0, x1); yx(i0 + 2, 0, x2); yx(i0 + 3, 0, x3);
      for (let i = 0; i < 4; i++) { if (sd < 0) other(i0 + i); hang(o, i0 + i); if (n && i === 0 && sit > 0) K[i0 * 12 + 7] -= sit * Z.hip; }   // (sitting, the hips sink into the body a little, or the turned thighs would stick out of the back)
    }
    hang(o, BI.ear); hang(o, BI.ear + SIDE.length); makeFace(o); if (!still) { const deep = .028 + .035 * Math.max(0, M[2] - .6) * 2.5, b = sin(t * (M[2] > .9 ? 1.25 : 1.7)); swellUp(o, BI.sp, 1 + deep * b); swellUp(o, BI.chest, 1 + deep * .7 * b); }
    flat(o, BI.tu, BI.head, G.gum[0], jaw); flat(o, BI.tl, BI.jaw, G.gum[1], jaw);
    /* what the graphics chip gets: every bone in the world (without the place itself, which is added there) */
    const m = o.m; for (let i = 0; i < NT * 12; i += 12) {
      const a = K[i], b = K[i + 1], c = K[i + 2], d = K[i + 3], e = K[i + 4], f = K[i + 5], g = K[i + 6], h = K[i + 7], p = K[i + 8], q = K[i + 9], r = K[i + 10], s = K[i + 11];
      m[i] = R[0] * a + R[1] * e + R[2] * p; m[i + 1] = R[0] * b + R[1] * f + R[2] * q; m[i + 2] = R[0] * c + R[1] * g + R[2] * r; m[i + 3] = R[0] * d + R[1] * h + R[2] * s + R[3];
      m[i + 4] = R[4] * a + R[5] * e + R[6] * p; m[i + 5] = R[4] * b + R[5] * f + R[6] * q; m[i + 6] = R[4] * c + R[5] * g + R[6] * r; m[i + 7] = R[4] * d + R[5] * h + R[6] * s + R[7];
      m[i + 8] = R[8] * a + R[9] * e + R[10] * p; m[i + 9] = R[8] * b + R[9] * f + R[10] * q; m[i + 10] = R[8] * c + R[9] * g + R[10] * r; m[i + 11] = R[8] * d + R[9] * h + R[10] * s + R[11];
    }
    let f = fold * fold * (3 - 2 * fold); if (f < 1e-6) f = 0; else if (f > 1 - 1e-6) f = 1; o.fold = f; o.tuck = air; o.bil0 = lerp(-.05, .15, glide) + .45 * dn - .75 * up; o.bil1 = .05 * (1 - fold) * air; o.blink = still ? Math.max(0, 1 - Math.abs(((t + 1.3) % 4.1) - .1) * 9) : blinking(t);
  }
  const WPAR = [0, 0, 1, 2, 3, 2, 5, 2, 7, 2, 9];   // what each wing bone hangs on: arm, forearm, hand, then two bones for each finger
  function mul3(M, a, b) { const a0 = M[a], a1 = M[a + 1], a2 = M[a + 2], a3 = M[a + 3], a4 = M[a + 4], a5 = M[a + 5], a6 = M[a + 6], a7 = M[a + 7], a8 = M[a + 8], q0 = M[b], q1 = M[b + 1], q2 = M[b + 2], q3 = M[b + 3], q4 = M[b + 4], q5 = M[b + 5], q6 = M[b + 6], q7 = M[b + 7], q8 = M[b + 8]; M[b] = a0 * q0 + a1 * q3 + a2 * q6; M[b + 1] = a0 * q1 + a1 * q4 + a2 * q7; M[b + 2] = a0 * q2 + a1 * q5 + a2 * q8; M[b + 3] = a3 * q0 + a4 * q3 + a5 * q6; M[b + 4] = a3 * q1 + a4 * q4 + a5 * q7; M[b + 5] = a3 * q2 + a4 * q5 + a5 * q8; M[b + 6] = a6 * q0 + a7 * q3 + a8 * q6; M[b + 7] = a6 * q1 + a7 * q4 + a8 * q7; M[b + 8] = a6 * q2 + a7 * q5 + a8 * q8; }   // b becomes a times b
  /* turns as four numbers, so one can glide into another */
  function toQ4(M, i, q) {
    const a = M[i], b = M[i + 1], c = M[i + 2], d = M[i + 3], e = M[i + 4], f = M[i + 5], g = M[i + 6], h = M[i + 7], k = M[i + 8], t = a + e + k; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; q[0] = (h - f) / s; q[1] = (c - g) / s; q[2] = (d - b) / s; q[3] = s / 4; } else if (a > e && a > k) { s = Math.sqrt(1 + a - e - k) * 2; q[0] = s / 4; q[1] = (b + d) / s; q[2] = (c + g) / s; q[3] = (h - f) / s; } else if (e > k) { s = Math.sqrt(1 + e - a - k) * 2; q[0] = (b + d) / s; q[1] = s / 4; q[2] = (f + h) / s; q[3] = (c - g) / s; } else { s = Math.sqrt(1 + k - a - e) * 2; q[0] = (c + g) / s; q[1] = (f + h) / s; q[2] = s / 4; q[3] = (d - b) / s; }
  }
  function toM3(q, M, i) { const x = q[0], y = q[1], z = q[2], w = q[3]; M[i] = 1 - 2 * (y * y + z * z); M[i + 1] = 2 * (x * y - z * w); M[i + 2] = 2 * (x * z + y * w); M[i + 3] = 2 * (x * y + z * w); M[i + 4] = 1 - 2 * (x * x + z * z); M[i + 5] = 2 * (y * z - x * w); M[i + 6] = 2 * (x * z - y * w); M[i + 7] = 2 * (y * z + x * w); M[i + 8] = 1 - 2 * (x * x + y * y); }
  function glideQ(a, b, t) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1, u = 1 - t, v = t; if (d < 0) { d = -d; s = -1; } if (d < .9995) { const h = Math.acos(d), k = Math.sin(h); u = Math.sin(u * h) / k; v = Math.sin(v * h) / k; } v *= s; const x = a[0] * u + b[0] * v, y = a[1] * u + b[1] * v, z = a[2] * u + b[2] * v, w = a[3] * u + b[3] * v, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); a[0] = x * l; a[1] = y * l; a[2] = z * l; a[3] = w * l; }
  /* the wing as seen from its shoulder, put onto the right (sd 1) or the left (-1) shoulder. o.wing keeps how: a turn and a place, for the skins */
  function spread(o, sd) {
    const G = o.G, K = o.K, Wk = o.arm, J = G.J, c = BI.chest * 12, f = BI.chest * 9, s = G.ws, j = (SH + (sd > 0 ? 0 : SIDE.length)) * 3, w = o.wing, e = sd > 0 ? 0 : 12, x = J[j], y = J[j + 1], z = J[j + 2];
    w[e] = F[f] * s * sd; w[e + 1] = F[f + 1] * s; w[e + 2] = F[f + 2] * s; w[e + 4] = F[f + 3] * s * sd; w[e + 5] = F[f + 4] * s; w[e + 6] = F[f + 5] * s; w[e + 8] = F[f + 6] * s * sd; w[e + 9] = F[f + 7] * s; w[e + 10] = F[f + 8] * s; for (let r = 0; r < 12; r += 4) w[e + r + 3] = K[c + r] * x + K[c + r + 1] * y + K[c + r + 2] * z + K[c + r + 3];
    for (let i = 0; i < NW; i++) { const a = i * 12, b = ((sd > 0 ? SH : SH + SIDE.length) + i) * 12; for (let r = 0; r < 12; r += 4) { const u = w[e + r], v = w[e + r + 1], q = w[e + r + 2]; K[b + r] = (u * Wk[a] + v * Wk[a + 4] + q * Wk[a + 8]) * sd; K[b + r + 1] = u * Wk[a + 1] + v * Wk[a + 5] + q * Wk[a + 9]; K[b + r + 2] = u * Wk[a + 2] + v * Wk[a + 6] + q * Wk[a + 10]; K[b + r + 3] = u * Wk[a + 3] + v * Wk[a + 7] + q * Wk[a + 11] + w[e + r + 3]; } }
  }
  /* with the mouth shut the teeth are gone into the gums: squashed flat against the lip */
  function flat(o, i, p, y, jaw) {
    const K = o.K, a = p * 12, b = i * 12, k = lerp(.04, 1, sst(.01, .14, jaw)) - 1, h = GUMD[1] * y[1] + GUMD[2] * y[2];
    for (let r = 0; r < 12; r += 4) { const c = K[a + r + 1] * GUMD[1] + K[a + r + 2] * GUMD[2]; K[b + r] = K[a + r]; K[b + r + 1] = K[a + r + 1] + k * c * GUMD[1]; K[b + r + 2] = K[a + r + 2] + k * c * GUMD[2]; K[b + r + 3] = K[a + r + 3] - k * c * h; }
  }
  const GUMD = hd([0, 1, 0]);
  const DEP = [.13, .15, .15];
  /* every point and normal of the skins for one pose, in the body's own space: place, normal, shade (seven numbers a point, in o.skin). The three panels between the
     fingers only ride on the wing's own bones, so they are worked out once, as seen from the shoulder, and put on both sides; what does not change with the pose is looked up */
  const MOST = 400, P = new Float64Array(MOST * 3), N = new Float64Array(MOST * 3), H = new Float64Array(MOST), A = new Float64Array(MOST), Lf = [0, 1, 2, 3].map(() => new Float64Array(60)), La = new Float64Array(90), Lk = new Float64Array(60), Ll = new Float64Array(12), Lp = new Float64Array(400), Lq = new Float64Array(400), v0 = new Float64Array(3), v1 = new Float64Array(3), v2 = new Float64Array(3), pull = new Float64Array(3);
  /* a curve carried by its bones */
  function lay(c, K, o) {
    const p = c.p, b = c.b, w = c.w, n = c.n; for (let k = 0, i = 0; k < n; k++, i += 3) { const px = p[i], py = p[i + 1], pz = p[i + 2]; let x = 0, y = 0, z = 0; for (let j = k * 4, e = j + 4; j < e; j++) { const f = w[j]; if (f === 0) break; const m = b[j]; x += f * (K[m] * px + K[m + 1] * py + K[m + 2] * pz + K[m + 3]); y += f * (K[m + 4] * px + K[m + 5] * py + K[m + 6] * pz + K[m + 7]); z += f * (K[m + 8] * px + K[m + 9] * py + K[m + 10] * pz + K[m + 11]); } o[i] = x; o[i + 1] = y; o[i + 2] = z; }
  }
  const on = (c, n, u, o) => { const x = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = i * 3; o[0] = c[a] * (1 - t) + c[a + 3] * t; o[1] = c[a + 1] * (1 - t) + c[a + 4] * t; o[2] = c[a + 2] * (1 - t) + c[a + 5] * t; };   // a spot on a laid curve of n pieces
  function normals(nu, nv, sg) {   // which way a sheet faces at each point, from its neighbours. (where all points lie in one spot, at the wrist, it takes the next one's)
    const w = (nv + 1) * 3; for (let i = 0, r = 0; i <= nu; i++, r += w) { const up = i < nu ? w : 0, dn = i > 0 ? w : 0; for (let j = nv, k = r + nv * 3; j >= 0; j--, k -= 3) {
      const a = k + up, b = k - dn, c = j < nv ? k + 3 : k, d = j > 0 ? k - 3 : k, ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2], bx = P[c] - P[d], by = P[c + 1] - P[d + 1], bz = P[c + 2] - P[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z);
      if (l < 1e-6 && j < nv) { N[k] = N[k + 3]; N[k + 1] = N[k + 4]; N[k + 2] = N[k + 5]; } else { const q = sg / (l || 1); N[k] = x * q; N[k + 1] = y * q; N[k + 2] = z * q; } } }
  }
  function lift(m) { for (let k = 0, i = 0; k < m; k++, i += 3) { const h = H[k]; P[i] += N[i] * h; P[i + 1] += N[i + 1] * h; P[i + 2] += N[i + 2] * h; } }
  function keep(D, k0, m) { for (let k = 0, i = 0, o = k0 * 7; k < m; k++, i += 3, o += 7) { D[o] = P[i]; D[o + 1] = P[i + 1]; D[o + 2] = P[i + 2]; D[o + 3] = N[i]; D[o + 4] = N[i + 1]; D[o + 5] = N[i + 2]; D[o + 6] = A[k]; } }
  function carry(D, k0, m, w, e, s) {   // the same, carried by a turn and a place (w from e on; s: how much larger it makes things, for the normals)
    const a = w[e], b = w[e + 1], c = w[e + 2], d = w[e + 3], f = w[e + 4], g = w[e + 5], h = w[e + 6], l = w[e + 7], p = w[e + 8], q = w[e + 9], r = w[e + 10], t = w[e + 11], u = 1 / s;
    for (let k = 0, i = 0, o = k0 * 7; k < m; k++, i += 3, o += 7) { const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i] * u, ny = N[i + 1] * u, nz = N[i + 2] * u; D[o] = a * x + b * y + c * z + d; D[o + 1] = f * x + g * y + h * z + l; D[o + 2] = p * x + q * y + r * z + t; D[o + 3] = a * nx + b * ny + c * nz; D[o + 4] = f * nx + g * ny + h * nz; D[o + 5] = p * nx + q * ny + r * nz; D[o + 6] = A[k]; }
  }
  /* what the finger panels only need to know about how far the wing is folded: open and shut are kept, anything between is worked out as it comes */
  function panels(S, f) {
    let X = f === 0 ? S.open : f === 1 ? S.shut : S.some; if (X && X.f === f) return X; const { FU, FV } = S, n = 3 * (FU + 1) * (FV + 1);
    if (!X) { X = { f: -1, i: new Int16Array(n), t: new Float64Array(n), w: new Float64Array(n), h: new Float64Array(n), g: new Float64Array(n), sn: new Float64Array(n), cn: new Float64Array(n) }; if (f === 0) S.open = X; else if (f === 1) S.shut = X; else S.some = X; }
    let k = 0; for (let q = 0; q < 3; q++) for (let i = 0; i <= FU; i++) { const d = 1 - lerp(DEP[q], .09, f) * S.bow[i], s = S.sin[i]; for (let j = 0; j <= FV; j++, k++) { const vv = j / FV * d, x = clamp(vv, 0, 1) * FV, a = Math.min(FV - 1, Math.floor(x)), S0 = S.span[q][Math.min(FV, Math.round(vv * FV))]; X.i[k] = a * 3; X.t[k] = x - a; X.w[k] = 1 / Math.max(S0, .02); X.h[k] = s * Math.min(1, S0 / 1.2) * S.puff[j]; X.g[k] = S.pleat[i] * Math.min(.085, S0 * .10 + .01); X.sn[k] = Math.sin(vv * 10.2); X.cn[k] = Math.cos(vv * 10.2); } }
    X.f = f; return X;
  }
  function stretch(o) {
    const G = o.G, S = G.skin, D = o.skin, K = o.K, f = o.fold, e = 1 - f, { FU, FV, IU, IV, LU, LV, ARM } = S, bil = .30, b0 = .8 + o.bil0, b1 = o.bil1, t5 = o.v[13] * 5, s5 = Math.sin(t5), c5 = Math.cos(t5), ws = G.ws;
    /* ---- between the fingers ---- */
    for (let q = 0; q < 4; q++) lay(S.fing[q], o.arm, Lf[q]);
    { const X = panels(S, f), Xi = X.i, Xt = X.t, Xw = X.w, Xh = X.h, Xg = X.g, sn = X.sn, cn = X.cn, m = (FU + 1) * (FV + 1); let g = 0;
      for (let q = 0; q < 3; q++) {
        const a = Lf[q], b = Lf[q + 1]; let k = 0;
        for (let i = 0; i <= FU; i++) { const u = i / FU, pl = S.pleat[i]; for (let j = 0; j <= FV; j++, k++, g++) {
          const c = Xi[g], t = Xt[g], r = 1 - t, ax = a[c] * r + a[c + 3] * t, ay = a[c + 1] * r + a[c + 4] * t, az = a[c + 2] * r + a[c + 5] * t, bx = b[c] * r + b[c + 3] * t, by = b[c + 1] * r + b[c + 4] * t, bz = b[c + 2] * r + b[c + 5] * t, dx = ax - bx, dy = ay - by, dz = az - bz;
          let z = (1 - Math.sqrt(dx * dx + dy * dy + dz * dz) * Xw[g] - .35) / .45; z = z < 0 ? 0 : z > 1 ? 1 : z; const shut = z * z * (3 - 2 * z) * S.root[j], n = k * 3;   // (how far this panel is closed: then it folds in pleats, two to a panel, in between the bones)
          P[n] = ax * (1 - u) + bx * u; P[n + 1] = ay * (1 - u) + by * u; P[n + 2] = az * (1 - u) + bz * u;
          H[k] = bil * Xh[g] * (b0 + b1 * (sn[g] * c5 + cn[g] * s5)) * (1 - shut) + shut * Xg[g]; A[k] = 1 - shut * pl * .55;
        } }
        normals(FU, FV, 1); lift(m); normals(FU, FV, 1); carry(D, S.sides[0].f[q], m, o.wing, 0, ws); carry(D, S.sides[1].f[q], m, o.wing, 12, ws);
      } }
    for (let h = 0; h < 2; h++) {
      const O = S.sides[h], sd = O.sd, W = o.wing, we = h * 12, F4 = Lf[3]; lay(O.arm, K, La); lay(O.flank, K, Lk); lay(O.lead, K, Ll);
      for (let i = 0; i <= FV; i++) { const a = i * 3, x = F4[a], y = F4[a + 1], z = F4[a + 2]; Lp[a] = W[we] * x + W[we + 1] * y + W[we + 2] * z + W[we + 3]; Lp[a + 1] = W[we + 4] * x + W[we + 5] * y + W[we + 6] * z + W[we + 7]; Lp[a + 2] = W[we + 8] * x + W[we + 9] * y + W[we + 10] * z + W[we + 11]; }   // (the last finger, on this side)
      { /* from the last finger and the arm to the flank: a patch with four curved sides */
        const tip = FV * 3, hip = IV * 3, end = ARM * 3; on(La, ARM, .5, v0); on(La, ARM, .7, v1); on(Lp, FV, .62, v2); let k = 0;
        for (let c = 0; c < 3; c++) { const m0 = v0[c] + (v1[c] - v0[c]) * .5, m1 = v2[c] + (v0[c] - v2[c]) * .35; pull[c] = m0 + (m1 - m0) * f - (Lp[tip + c] + (Lk[hip + c] - Lp[tip + c]) * .5); }
        for (let i = 0; i <= IU; i++) {
          const u = i / IU, w = 1 - u, pw = lerp(.52, .66, f) * S.ibow[i], sl = S.isin[i] * bil * .765 * e * ws, fo = f * S.ifold[i] * ws, sh = f * S.ishade[i], out = f > 0 && u < .93, ex = f * S.iedge[i]; on(La, ARM, u, v0);
          const cx = v0[0] - (La[0] * w + La[end] * u), cy = v0[1] - (La[1] * w + La[end + 1] * u), cz = v0[2] - (La[2] * w + La[end + 2] * u), qx = pull[0] * pw, qy = pull[1] * pw, qz = pull[2] * pw;
          for (let j = 0; j <= IV; j++, k++) {
            const v = j / IV, a = S.i4[j], t = S.t4[j], r = 1 - t, l = j * 3, n = k * 3; let x = (1 - v) * cx + v * qx + w * (Lp[a] * r + Lp[a + 3] * t) + u * Lk[l]; const y = (1 - v) * cy + v * qy + w * (Lp[a + 1] * r + Lp[a + 4] * t) + u * Lk[l + 1], z = (1 - v) * cz + v * qz + w * (Lp[a + 2] * r + Lp[a + 5] * t) + u * Lk[l + 2];
            if (out) { const X = S.reach(y, z) + .03, d = x * sd - X; if (X > .03 && d < .25) x += (sd * (X + .5 * (d + Math.sqrt(d * d + .0036))) - x) * ex; }   // (folded, it stays outside the body)
            P[n] = x; P[n + 1] = y; P[n + 2] = z; H[k] = sl * S.jpuff[j] * (b0 + b1 * (S.jsn[j] * c5 + S.jcn[j] * s5)) + fo * S.jroot[j]; A[k] = 1 - sh * S.jroot[j];
          } }
        normals(IU, IV, sd); lift(k); normals(IU, IV, sd); keep(D, O.inner, k);
      }
      { /* the skin in front of the arm */
        let k = 0; const hf = lerp(.27, .30, f), l0 = Ll[3] + (Ll[0] - Ll[3]) * f, l1 = Ll[4] + (Ll[1] - Ll[4]) * f, l2 = Ll[5] + (Ll[2] - Ll[5]) * f;
        for (let i = 0; i <= LU; i++) { const u = i / LU, w = 1 - u, hh = S.lbow[i] * hf; on(La, ARM, w, v0); const bx = v0[0], by = v0[1], bz = v0[2]; let lx = l0 * w + Ll[6] * u, ly = l1 * w + Ll[7] * u, lz = l2 * w + Ll[8] * u; lx += (bx - lx) * hh; ly += (by - ly) * hh; lz += (bz - lz) * hh;
          for (let j = 0; j <= LV; j++, k++) { const v = j / LV, r = 1 - v, n = k * 3; P[n] = bx * r + lx * v; P[n + 1] = by * r + ly * v; P[n + 2] = bz * r + lz * v; H[k] = S.lsin[i] * S.lpuff[j] * (b0 + b1 * (S.lsn[j] * c5 + S.lcn[j] * s5)) * e * ws; A[k] = 1; } }
        normals(LU, LV, sd); if (e > 0) { lift(k); normals(LU, LV, sd); } keep(D, O.front, k);
      }
    }
    /* the ear-fins ride on the head, both alike; the webs between the toes on each foot */
    { const E = S.ear, J = G.J, j = BI.ear * 3, m = E.n, p = E.p, w = E.w, jx = J[j], jz = J[j + 2], a = Math.cos(o.ear) - 1, b = Math.sin(o.ear), c = -b, d = a, jy = J[j + 1], eu = Math.sin(o.earUp), ev = Math.cos(o.earUp); for (let k = 0, n = 0; k < m; k++, n += 3) { const x = p[n] - jx, y0 = p[n + 1] - jy, z0 = p[n + 2] - jz, z = z0 * ev - y0 * eu, g = w[k]; P[n] = p[n] + g * (a * x + b * z); P[n + 1] = p[n + 1] + g * (z0 * eu + y0 * ev - y0); P[n + 2] = p[n + 2] + g * (c * x + d * z + (z - z0)); A[k] = 1; }
      normals(E.nu, E.nv, 1); const h = BI.head * 12; for (let k = 0; k < 12; k++) { v12[k] = K[h + k]; v12[12 + k] = k & 3 ? K[h + k] : -K[h + k]; } carry(D, E.k0, m, v12, 0, G.hs); carry(D, E.k1, m, v12, 12, G.hs); }
    for (const q of S.webs) { const m = q.a.n; lay(q.a, K, P); if (o.tuck > 0) { lay(q.b, K, Lq); for (let k = m * 3 - 1; k >= 0; k--) P[k] += (Lq[k] - P[k]) * o.tuck; } for (let k = 0; k < m; k++) A[k] = 1; normals(q.nu, q.nv, q.sd); keep(D, q.k0, m); }
  }
  const v12 = new Float64Array(24);

  /* ================================================= the shaders =================================================
     Every program for the picture comes in two sorts: the ordinary one, and one for a dragon that is taking on the colours behind it (h = 1). So the others pay nothing for it */
  /* light of its own, for everybody. uWarm: the glow of its fire on itself: where (seen from the camera), how strong. uFlash: how brightly a SeaWing's stripes shine at the nose, a third and two thirds of the way down, and at the tip of the tail */
  const GLOW = `
uniform vec4 uWarm; uniform vec3 uWarmCol; uniform vec4 uFlash; uniform float uSelf;   // uSelf: a thin cool edge of light, only for one's own dragon and the friend's
vec3 ownRim(vec3 N, vec3 V) { float w = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0); return vec3(0.138, 0.180, 0.250) * (w * w * w * uSelf); }

vec3 warmth(vec3 rp, vec3 n, float wrap) { vec3 d = uWarm.xyz - rp; float q = dot(d, d); return uWarmCol * (uWarm.w * max(dot(n, d) * inversesqrt(q + 0.05) * (1.0 - wrap) + wrap, 0.0) / (1.0 + q * 0.13)); }
float lamps(float y) { y = clamp(y, 0.0, 1.0) * 3.0; float t = fract(min(y, 2.999)); t = t * t * (3.0 - 2.0 * t); return y < 1.0 ? mix(uFlash.x, uFlash.y, t) : y < 2.0 ? mix(uFlash.y, uFlash.z, t) : mix(uFlash.z, uFlash.w, t); }
uniform vec3 uBlaze;   // the light of its stripes (below 0: all the colours of the rainbow, one after the other down the body)
vec3 blaze(float y) { return uBlaze.r >= 0.0 ? uBlaze : clamp(abs(fract(y * 1.7 - uTime * 0.7 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }`;
  /* the way the change of colours runs over a dragon, found from where a point is in the shape it was modelled in: 0 at the nose, 1 at the tip of the tail and at the tips of the wings */
  const WAY = `
float way(vec3 p) { float x = abs(p.x); return mix(clamp((p.z + 4.2) / 9.8, 0.0, 1.0), 0.42 + 0.58 * clamp((x - 0.7) / 5.7, 0.0, 1.0), smoothstep(0.7, 1.3, x)); }`, way = (x, z) => lerp(clamp((z + 4.2) / 9.8, 0, 1), .42 + .58 * clamp((x - .7) / 5.7, 0, 1), sst(.7, 1.3, x));
  const GHOST = `
uniform vec2 uHide; in float vGo;   // uHide: how far the change has come, how many dots make a thin line
vec3 hues(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }
/* a thin line, as wide everywhere, where x goes to nought */
float outline(float x) { return 1.0 - smoothstep(0.3, 1.7, x / max(fwidth(x) * uHide.y, 1e-4)); }
/* what is left to see behind the wave: something like a soap bubble in the shape of a dragon. line: its thin outline, soft: the slanting parts next to it, body: how much it darkens what is behind it,
   spark: a little of the scales. Light rims show over woods and rocks, the darker inside shows against the sky; every few seconds a soft glint slides over it from nose to tail, which catches the eye. Far away all of this is a little stronger */
vec4 ghost(vec3 N, vec3 V, float line, float soft, float body, float spark, float h) {
  float d = length(vRp), far = smoothstep(16.0, 48.0, d), thin = 1.0 - min(1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x), uAir.w), slide = smoothstep(0.10, 0.0, abs(fract(vGo * 0.8 - uTime * 0.27) - 0.5)), g = max(dot(N, normalize(uSun + V + 0.00001)), 0.0); g *= g; g *= g; g *= g; g *= g; g *= g; float a = clamp(body * (1.0 + 0.8 * soft) + 0.22 * line, 0.0, 1.0);
  vec3 c = mix(vec3(0.02, 0.05, 0.07), vec3(0.50, 0.66, 0.70), clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * a + mix(vec3(1.0), hues(h), 0.75) * ((0.25 * soft + 0.50 * line) * (1.0 + 0.9 * far) + spark + slide * (0.10 + 0.22 * far)) + vec3(1.0, 0.95, 0.85) * 0.34 * g; return vec4(c, a) * thin;   // (haze lies in front of it as of everything else)
}
/* the dragon as it is (keep: how much of it) in front of that */
vec4 veil(vec3 c, float keep, vec4 g) { return vec4(c * keep, keep) + g * (1.0 - keep); }`;
  /* a dragon's own pattern (uPat: its colour, and which: 1 stripes, 2 spots, 3 freckles, 4 flames, 5 stars; uPat2: a second, brighter colour of it). Only programs for dragons that have one know about it */
  const PATTERN = `
uniform vec4 uScl;   // treasures (gear.js): 1 golden scales, 2 a starry night, 3 wings of light; how much they shine by themselves just now
/* a night sky full of stars, a few big ones among many small, and each twinkles in its own time */
float starlet(vec2 p, float aa, float some) { vec2 i = floor(p), g = fract(p) - 0.5; float h = hash21(i + 7.7), k = fract(h * 57.0); vec2 o = (vec2(fract(h * 91.0), fract(h * 173.0)) - 0.5) * 0.62; g -= o; float d = length(g), r = 0.045 + 0.10 * k * k, ray = max(1.0 - abs(g.x) * 26.0, 0.0) * max(1.0 - abs(g.y) * 3.2, 0.0) + max(1.0 - abs(g.y) * 26.0, 0.0) * max(1.0 - abs(g.x) * 3.2, 0.0); return h < some ? (smoothstep(r + aa, r * 0.25, d) + 0.40 * k * k * smoothstep(0.34, 0.0, d) + 0.75 * step(0.72, k) * ray * smoothstep(0.55, 0.10, aa)) * (0.60 + 0.40 * sin(uTime * (1.1 + 2.7 * k) + h * 60.0)) : 0.0; }
vec3 heaven(vec2 p, float aa) { float a = starlet(p, aa, 0.62), b = starlet(p * 2.3 + 9.1, aa * 2.3, 0.55); return vec3(1.0, 0.93, 0.76) * a * 1.5 + vec3(0.66, 0.80, 1.0) * b * 0.9; }
uniform vec4 uPat; uniform vec3 uPat2, uFin;   // uFin: the colour of its fins and spines (below 0: as the tribe has them)
/* in the dark, stars shine softly by themselves (and everything else a very little, so that a child finds its own colours again) */
float shine() { return (uPat.w > 4.5 ? 0.50 : 0.05) * (1.0 - smoothstep(0.7, 2.6, uSunCol.r + uSunCol.g)); }
/* a star with five round-tipped points, r big: below 0 inside */
float star5(vec2 p, float r) { p += vec2(1e-4, 2e-4); float a = atan(p.x, p.y) * 0.7957747, k = abs(fract(a + 0.5) - 0.5) * 2.0; return length(p) - r * mix(1.0, 0.40, pow(k, 0.72)); }
/* round dots strewn about, one in some of the cells of a grid (x: how far outside of one, in cells; y: a number for each) */
vec2 strewn(vec2 p, float some, float small, float big) { vec2 i = floor(p), g = fract(p) - 0.5; float h = hash21(i + 17.3), k = fract(h * 57.0), r = mix(small, big, k * k); vec2 o = (vec2(fract(h * 91.0), fract(h * 173.0)) - 0.5) * (0.94 - 2.0 * r); return vec2(h < some ? length(g - o) - r : 9.0, k); }
vec2 stars(vec2 p, float some, float small, float big) { vec2 i = floor(p), g = fract(p) - 0.5; float h = hash21(i + 41.7), k = fract(h * 57.0), r = mix(small, big, k), t = h * 40.0; vec2 o = (vec2(fract(h * 91.0), fract(h * 173.0)) - 0.5) * (0.94 - 2.0 * r); g -= o; g = vec2(g.x * cos(t) - g.y * sin(t), g.x * sin(t) + g.y * cos(t)); return vec2(h < some ? star5(g, r) : 9.0, k); }
/* tongues of flame side by side, leaning over: how high they reach at x (0..1) */
float tongues(float x) { float i = floor(x), f = fract(x), h = hash21(vec2(i, 5.0)), k = f < 0.62 ? f / 0.62 : (1.0 - f) / 0.38; return pow(clamp(k, 0.0, 1.0), 1.5) * (0.62 + 0.38 * h); }`;
  const VS_SKIN = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aB; layout(location=3) in vec4 aW; layout(location=4) in vec2 aUv; layout(location=5) in vec4 aA; layout(location=6) in vec4 aC; layout(location=7) in vec4 aD; layout(location=8) in vec3 aTd; layout(location=9) in vec3 aTn;
uniform highp sampler2D uBn; uniform vec3 uOrg; uniform float uTuck;   // (the bones come in a small picture, three dots for each bone: a long list of numbers handed over directly has crashed the graphics of some iPads)
vec4 bn(uint i) { return texelFetch(uBn, ivec2(int(i), 0), 0); }
vec3 rp, nw;
void skin() {
  uvec4 b = aB * 3u;
  vec4 a0 = bn(b.x) * aW.x + bn(b.y) * aW.y + bn(b.z) * aW.z + bn(b.w) * aW.w;
  vec4 a1 = bn(b.x + 1u) * aW.x + bn(b.y + 1u) * aW.y + bn(b.z + 1u) * aW.z + bn(b.w + 1u) * aW.w;
  vec4 a2 = bn(b.x + 2u) * aW.x + bn(b.y + 2u) * aW.y + bn(b.z + 2u) * aW.z + bn(b.w + 2u) * aW.w;
  vec4 p = vec4(aP + aTd * (2.0 * uTuck), 1.0); vec3 n = mix(aN, aTn, uTuck);   // the legs have a second shape of their own for when they are tucked up
  rp = vec3(dot(a0, p), dot(a1, p), dot(a2, p)) + uOrg;
  nw = vec3(dot(a0.xyz, n), dot(a1.xyz, n), dot(a2.xyz, n));
}`;
  const vsBody = h => VS_SKIN + `
out vec3 vRp, vN, vBind; out vec2 vUv; out vec4 vA, vC; out float vMt;${h ? ` out float vGo; invariant gl_Position;${WAY}` : ''}
void main() { skin(); vRp = rp; vN = nw; vBind = aP; vUv = aUv; vA = aA; vC = vec4(aC.yzw, aD.x); vMt = floor(aC.x * 255.0 + 0.5);${h ? ' vGo = way(aP);' : ''} gl_Position = uVP * vec4(rp, 1.0); }`;
  const fsBody = (h, pt) => `
in vec3 vRp, vN, vBind; in vec2 vUv; in vec4 vA, vC; in float vMt; out vec4 outColor;
uniform vec3 uBack, uMid, uSide, uBelly, uAcc, uHorn, uHornTip, uEye, uEye2; uniform vec4 uFeat, uEyeK; uniform vec3 uBlink; uniform vec2 uGaze;   // uFeat: stripes, stars, colour shift, a baby's round eyes. uEyeK: the upper lid slants, how high the lower lid stands, how small the pupil is, how round; uBlink: how far the upper lid is shut, how it curves, and whether a mood has it (then the lids may be seen for long, so they are softer); uGaze: where it looks, to the right and up
${GLOW}${h ? GHOST : ''}${pt ? PATTERN : ''}
void main() { int vMat = int(vMt + 0.5);   // (the same number at all three corners of every triangle; the keyword made for this freezes Safari on some iPads)
  vec3 N = normalize(vN), V = normalize(-vRp); float ao = vA.w, rough = 0.5, f0 = 0.04; vec3 alb, glow = vec3(0.0); float dim = 1.0;
${h ? `  /* how far the wave has gone past here: up to 0 not yet here, above 1.3 long gone */
  float past = (uHide.x * 1.39 - vGo) / 0.30, nv = max(dot(N, V), 0.0), line = outline(nv * nv), soft = (1.0 - nv) * (1.0 - nv) * (1.6 - 0.6 * nv), tone = vGo * 2.0 + nv * 0.8 + uTime * 0.10; vec2 e1 = dFdx(vUv), e2 = dFdy(vUv);
  if (vMat == 0 && past > 1.3) { vec2 p = vUv * vec2(0.72, 1.0), rr = vec2(1.7320508, 1.0), hh = rr * 0.5, a = mod(p, rr) - hh, b = mod(p - hh, rr) - hh, g = dot(a, a) < dot(b, b) ? a : b, ag = abs(g); float id = hash21(floor((p - g) * 7.0 + 0.5) * 0.137 + 3.1), hd = max(dot(ag, vec2(0.8660254, 0.5)), ag.y) * 2.0, near = 1.0 - smoothstep(0.10, 0.45, max(length(e1), length(e2)));
    outColor = ghost(N, V, line, soft, 0.15, near * (0.05 * smoothstep(0.70, 1.0, hd) + 0.16 * smoothstep(0.90, 1.0, sin(uTime * (0.5 + id) + id * 40.0))), tone + id * 0.15 * near); return; }   // (only a faint shimmer of scales: a few of them blink)
` : ''}  if (vMat == 2) {                                                    // the eye
    vec2 e = vUv, q = e + vec2(uGaze.x * sign(vBind.x), -uGaze.y); float r = length(q), n = vnoise(vec2(atan(q.y, q.x) * 9.0, r * 5.0));
    float iris = smoothstep(0.80, 0.72, r), slit = smoothstep(0.02, 0.07, length(vec2(q.x * mix(3.4, 1.30, uEyeK.w), q.y * mix(0.92, 1.12, uEyeK.w))) * uEyeK.z - 0.46);
    alb = mix(uEye2, uEye, clamp(0.25 + 0.75 * smoothstep(0.75, 0.2, r) + (n - 0.5) * 0.5, 0.0, 1.0)); alb = mix(alb * 0.10, alb, smoothstep(0.80, 0.62, r));
    alb = mix(uEye2 * 0.12, alb, iris); alb = mix(vec3(0.004), alb, slit); float shade = smoothstep(0.95, 0.15, e.y);
    vec3 c = lit(alb, N, V, vRp, 0.12, 0.05, 0.9, shadowAt(vRp, N)) * mix(0.35, 1.0, shade) + alb * 0.55 * iris * shade;
    vec2 hl = e - vec2(0.24, 0.13); c += vec3(3.0) * smoothstep(0.15, 0.09, length(hl)) + vec3(0.35) * smoothstep(0.12, 0.03, length(e - vec2(-0.26, -0.22)));
    if (uFeat.w > 0.0) c += vec3(3.2) * uFeat.w * smoothstep(0.24, 0.17, length(e - vec2(0.22, 0.24))); if (uWarm.w > 0.0) c += (alb + 0.04) * warmth(vRp, N, 0.2);
    float ly = mix(1.25, -1.1, uBlink.x) + uEyeK.x * e.x - uBlink.y * e.x * e.x, lo = uEyeK.y - 0.30 * e.x * e.x - e.y; vec3 la = mix(mix(uSide, uMid, 0.5) * (0.8 + 0.3 * sin(e.y * 26.0)), mix(mix(uSide, uMid, 0.25 + 0.45 * smoothstep(0.0, 0.9, e.y)), uAcc, 0.16) * (0.78 + 0.07 * sin(e.y * 17.0 + e.x * e.x * 3.0)), uBlink.z); la = mix(la, vec3(0.012, 0.19, 0.28), 0.88 * uFeat.z * uBlink.z); vec3 ls = lit(la, N, V, vRp, 0.5, 0.04, 0.8, shadowAt(vRp, N)) + la * la / max(max(la.r, la.g), max(la.b, 0.01)) * (0.18 * uBlink.z) * uHor; c = mix(c, ls * smoothstep(0.0, 0.14, lo), smoothstep(-0.02, 0.02, lo)); c = mix(c, ls * smoothstep(0.0, 0.14, e.y - ly), smoothstep(-0.02, 0.02, e.y - ly));   // the lids: the lower one, and the upper one when it blinks or feels something
    ${h ? 'outColor = veil(finish(air(c, vRp)), 1.0 - 0.45 * smoothstep(0.4, 1.2, past), vec4(0.0)); return;   // (the eyes never go quite away: they float in the air)' : 'outColor = vec4(finish(air(c, vRp)), 1.0); return;'}
  }
  if (vMat == 1) {                                                    // horn, claw, spine: ringed at the root, polished at the tip
    float t = vUv.x; alb = vC.x > 0.5 ? mix(mix(uBack, uMid, 0.45), mix(uSide, uAcc, 0.65) * 0.80, smoothstep(0.25, 0.95, t)) : mix(uHorn, uHornTip, smoothstep(0.35, 1.0, t));${pt ? ' if (uFin.r >= 0.0 && vC.x > 0.5) alb = mix(uFin * 0.38, uFin, smoothstep(0.05, 0.75, t));' : ''} float w = fwidth(t) * 26.0, rg = sin(t * 100.0 + vnoise(vUv * vec2(8.0, 6.0)) * 3.0); alb *= 1.0 + 0.16 * rg * (1.0 - smoothstep(0.1, 0.5, w)) * smoothstep(0.75, 0.2, t);
    vec3 c = lit(alb, N, V, vRp, mix(0.45, 0.22, t), 0.06, ao, shadowAt(vRp, N)); if (uWarm.w > 0.0) c += alb * warmth(vRp, N, 0.15) * ao;
    ${h ? 'if (past > 0.0) c = mix(c, hues(tone * 1.5 - uTime * 0.9) * 0.9, 0.7 * smoothstep(0.0, 0.3, past)); vec4 g = ghost(N, V, line * 0.5, soft * 0.6, 0.10, 0.0, tone); outColor = veil(finish(air(c, vRp)), 1.0 - smoothstep(0.45, 1.05, past), g); return;' : 'outColor = vec4(finish(air(c, vRp)), 1.0); return;'}
  }
  if (vMat == 4) { alb = vec3(0.62, 0.54, 0.38); vec3 c = lit(alb, N, V, vRp, 0.25, 0.05, ao, shadowAt(vRp, N)); if (uWarm.w > 0.0) c += alb * warmth(vRp, N, 0.3); ${h ? 'outColor = veil(finish(air(c, vRp)), 1.0 - smoothstep(0.45, 1.05, past), vec4(0.0)); return;' : 'outColor = vec4(finish(air(c, vRp)), 1.0); return;'} }
  /* ---- skin ---- */
  float dors = vA.x, limb = vC.x, head = vC.y, mouth = vMat == 3 ? 1.0 : smoothstep(0.25, 0.6, vC.w);
  float m1 = vnoise(vBind.xz * 2.2 + vBind.y * 1.7), m2 = vnoise(vBind.zy * 6.0 + vBind.x * 4.0);
  vec3 p1 = dFdx(vRp), p2 = dFdy(vRp); vec2 d1 = dFdx(vUv), d2 = dFdy(vUv);
  vec3 q1 = cross(N, p1), q2 = cross(p2, N), T = q2 * d1.x + q1 * d2.x, B = q2 * d1.y + q1 * d2.y; float t2 = dot(T, T), b2 = dot(B, B), inv = inversesqrt(max(max(t2, b2), 1e-12)); T *= inv; B *= inv;
  float px = max(length(d1), length(d2)), near = (1.0 - smoothstep(0.10, 0.42, px)) * (1.0 - mouth) * smoothstep(0.012, 0.09, min(t2, b2) / max(max(t2, b2), 1e-12));
  /* six-sided scales, tilted like roof tiles along the way they lie */
  vec2 p = vUv * vec2(0.72, 1.0) + (vec2(vnoise(vUv * 0.55), vnoise(vUv.yx * 0.55 + 4.0)) - 0.5) * vec2(0.9, min(abs(vUv.y) * 0.45, 0.9)), rr = vec2(1.7320508, 1.0), hh = rr * 0.5, a = mod(p, rr) - hh, b = mod(p - hh, rr) - hh, g = dot(a, a) < dot(b, b) ? a : b, id = p - g;
  float fa = vC.z * 1.5708; vec2 fl = vec2(cos(fa), sin(fa)), ag = abs(g); float hd = max(dot(ag, vec2(0.8660254, 0.5)), ag.y) * 2.0, rnd = hash21(floor(id * 7.0 + 0.5) * 0.137 + 3.1);
  float along = dot(g, fl), rim = smoothstep(0.66, 1.0, hd);
  vec2 slope = g * 0.55 + normalize(g + 1e-4) * rim * 0.45 - fl * 0.16;
  /* broad plates down the throat and belly */
  float plate = smoothstep(0.42, 0.56, vA.z), pq = vUv.x * 0.42 - vA.z * 0.5, pf = fract(pq), pw = px * 0.42, pnear = 1.0 - smoothstep(0.12, 0.45, pw); float pr = hash21(vec2(floor(pq), 3.0));
  slope = mix(slope * near, vec2(-0.16 + 1.1 * smoothstep(0.80, 0.97, pf) , 0.0) * pnear, plate);
  float groove = mix(rim * near, smoothstep(0.84, 0.99, pf) * pnear + smoothstep(0.10, 0.0, pf) * pnear, plate);
  vec3 n = normalize(N - (T * slope.x + B * slope.y) * 0.62);
  /* colour: dark back, bright flank, pale belly */
  float dd = dors + (m1 - 0.5) * 0.16 + (m2 - 0.5) * 0.06;
  float band = smoothstep(0.35, 0.75, vnoise(vec2(vA.y * 46.0, 1.7)) + (m2 - 0.5) * 0.35); dd -= band * 0.10 * smoothstep(0.62, 0.30, dors) * (1.0 - head);
  alb = mix(uBack, uMid, smoothstep(0.05, 0.36, dd)); alb = mix(alb, uSide, smoothstep(0.34, 0.62, dd));
  alb = mix(alb, uBelly, smoothstep(0.60, 0.82, dd) * 0.65 * (1.0 - limb));
  alb = mix(alb, uBack, smoothstep(0.45, 1.0, limb) * 0.72);
  alb = mix(alb, mix(uBelly, uBelly * uBelly * 1.1, 0.25 + 0.35 * pr), plate);
  alb = mix(alb, uAcc, 0.30 * head * smoothstep(0.50, 0.42, abs(dors - 0.42) * 3.0) * smoothstep(0.02, 0.09, vA.y) * (1.0 - plate));
  if (uFeat.z > 0.0) { float s = vA.y * 7.0 + m1 * 1.2; float q = 0.5 + 0.5 * sin(s * 1.5 + 0.6), q3 = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(s * 1.5 + 2.7)); vec3 sh = mix(vec3(0.012, 0.20, 0.10), vec3(0.01, 0.16, 0.30), q); sh = mix(sh, vec3(0.22, 0.05, 0.26), q3 * 0.8); alb = mix(alb, sh * (0.45 + 0.9 * smoothstep(0.0, 0.6, dors)), 0.88 * uFeat.z * (1.0 - plate)); }
${pt ? `  if (uScl.x > 1.5 && uScl.x < 2.5) { float z = mix(9.0, 6.0, max(head, limb)), q = smoothstep(0.42, 0.74, vnoise(vUv * 0.11 + 3.0)); alb = mix(alb, vec3(0.115, 0.018, 0.150), 0.80 * q * (1.0 - plate)); alb = mix(alb, vec3(0.010, 0.050, 0.150), 0.7 * smoothstep(0.50, 0.80, vnoise(vUv * 0.16 + 11.0))); glow += (heaven(vUv / z, px / z) * (0.75 * (1.0 - 0.8 * plate) * (1.0 - mouth) * smoothstep(0.05, 0.40, min(t2, b2) / max(max(t2, b2), 1e-12)) * smoothstep(0.50, 0.14, px / z)) + vec3(0.12, 0.030, 0.21) * q * 0.40) * uScl.y; }
  if (uPat.w > 0.5) {   // its own pattern, laid along the body and the limbs as the scales lie: every scale has one colour, so the edges look grown, not painted
    vec2 at = vUv - g * vec2(1.39, 1.0) * near; float s = dot(at, fl), q = dot(at, vec2(-fl.y, fl.x)), aa = px * 0.8, m = 0.0, top = smoothstep(0.80, 0.45, dors), own = (1.0 - plate) * (1.0 - mouth) * (1.0 - smoothstep(0.08, 0.30, vC.z) * smoothstep(0.92, 0.70, vC.z)), face = head * smoothstep(-6.0, -13.0, vUv.x); vec3 k = uPat.rgb;
    if (uPat.w < 1.5) { float x = s / 23.0 + (m1 - 0.5) * 0.30 - dors * 0.55, i = floor(x), h1 = hash21(vec2(i, 7.0)), w = (0.62 - 0.12 * h1) * smoothstep(0.62 + 0.28 * h1, 0.12, dors) * (1.0 - 0.75 * face); m = smoothstep(-aa / 11.0, aa / 11.0, w - abs(fract(x) - 0.5) * 2.0 - 0.10 * (m2 - 0.5)) * step(0.03, w); }
    else if (uPat.w < 2.5) { float z = mix(15.0, 9.0, max(head, limb)); vec2 d = strewn(vec2(s, q) / z + 0.37, 0.86, 0.20, 0.42); float a2 = aa / z; m = smoothstep(a2, -a2, d.x) * smoothstep(0.92, 0.70, dors + 0.1 * d.y); k = mix(k, uPat2, 0.55 * smoothstep(-0.05 + a2, -0.10 - a2, d.x) * (1.0 - 0.6 * smoothstep(-0.14, -0.30, d.x))); m *= 1.0 - 0.8 * face; }
    else if (uPat.w < 3.5) { float z = 6.4, a2 = aa / z, thick = smoothstep(0.74, 0.30, dors) * (0.35 + 0.9 * m1); vec2 d = strewn(vec2(s, q) / z + 3.1, thick, 0.20, 0.44); m = mix(smoothstep(a2, -a2, d.x), thick * 0.30, smoothstep(0.3, 0.8, a2)); }
    else if (uPat.w < 4.5) { float leg = smoothstep(0.50, 0.70, limb), x = mix(s / 19.0 + (1.0 - dors) * 1.5, q / 9.0 + limb * 0.8, leg), t = tongues(x + (m1 - 0.5) * 0.18), b = mix(dors - 0.74 + 0.62 * t * (1.0 - 0.6 * face), limb - 0.86 + 0.26 * t, leg); m = smoothstep(-0.015 - aa * 0.02, 0.015 + aa * 0.02, b); k = mix(k, uPat2, smoothstep(0.0, mix(0.34, 0.20, leg), b)); }
    else { float z = mix(17.0, 11.0, max(head, limb)); vec2 d = stars(vec2(s, q) / z + 0.21, 0.80, 0.24, 0.44), e = strewn(vec2(s, q) / 6.0 + 8.7, 0.34, 0.09, 0.17); float a2 = aa / z; m = max(smoothstep(a2, -a2, d.x), smoothstep(aa / 6.0, -aa / 6.0, e.x) * 0.8) * smoothstep(0.90, 0.66, dors); k = mix(k, uPat2, 0.45 * smoothstep(0.0, -0.16, d.x)); m *= 1.0 - 0.8 * face; }
    m *= own; alb = mix(alb, k, m * 0.94); glow += k * m * shine(); }
` : ''}  if (uFeat.x > 0.0) { float s = smoothstep(0.045, 0.02, abs(dors - 0.44 - 0.03 * sin(vA.y * 60.0))) * smoothstep(0.25, 0.45, fract(vA.y * 24.0)) * smoothstep(0.16, 0.03, limb); glow += uAcc * s * 1.5 * uFeat.x;
    if (dot(uFlash, vec4(1.0)) > 0.0) {   // lit up like a deep-sea creature: the skin goes dark, the stripes blaze, and round lights shine in two rows along the back and the flank
      float l = lamps(vA.y), k = max(fwidth(vUv.y), 1e-5) / max(fwidth(dors), 1e-5), x = (fract(vUv.x / 6.0) - 0.5) * 6.0, r = min(length(vec2(x, (dors - 0.18) * k)), length(vec2(x, (dors - 0.60) * k)));
      float spot = smoothstep(1.7, 1.0, r) * (1.0 - smoothstep(0.1, 0.4, limb)) * (1.0 - plate), halo = smoothstep(0.20, 0.0, abs(dors - 0.44)) * smoothstep(0.6, 0.1, limb) + 0.6 * smoothstep(4.0, 1.0, r) * (1.0 - smoothstep(0.1, 0.4, limb)) * (1.0 - plate);
      dim = 1.0 - 0.62 * l; glow = glow * dim + (blaze(vA.y) * (3.4 * s + 2.6 * spot + 0.22 * halo * halo) + vec3(1.0) * (s * s * s * 1.6 + 1.2 * smoothstep(1.1, 0.4, r) * spot)) * l; } }
  alb *= 1.0 + near * (1.0 - plate) * ((rnd - 0.5) * 0.50 + along * 0.34); alb *= (0.80 + 0.40 * m2) * (0.74 + 0.52 * vnoise(vUv * 0.30 + 9.0));
  alb *= 1.0 - groove * 0.42;
${h ? `  float cell = mix(m2, rnd, near * 0.7); if (past > 0.0) { vec3 k = hues(cell * 0.7 + m1 * 0.8 + vGo * 3.0 - uTime * 0.8); float m = smoothstep(0.0, 0.32, past + (cell - 0.5) * 0.3) * (1.0 - mouth); alb = mix(alb, k * k * 0.75 + 0.02, m); glow += k * k * 0.30 * m; }   // quickly shifting colours, scale by scale
` : ''}  alb = mix(alb, vec3(0.40, 0.055, 0.04), mouth); rough = mix(mix(0.46, 0.60, rnd * near), 0.38, mouth);
  float sh = shadowAt(vRp, N); vec3 c = lit(alb, n, V, vRp, rough, f0, ao * (1.0 - groove * 0.35), sh);
${pt ? `  if (uScl.x > 0.5 && uScl.x < 1.5) {   // gold: it shows the sky and the sun in its own colour, and here and there a scale flashes
    vec3 r = reflect(-V, n), e = mix(uGnd * 1.6 + 0.012, skyCol(normalize(vec3(r.x, max(r.y, 0.02), r.z))), smoothstep(-0.30, 0.25, r.y)), tint = alb * 1.25 + vec3(0.035, 0.016, 0.0); e = mix(e, vec3(dot(e, vec3(0.3, 0.5, 0.2))), 0.70) * (0.40 + 0.90 * smoothstep(-0.2, 0.6, r.y)); float w = 1.0 - max(dot(N, V), 0.0), h = max(dot(n, normalize(uSun + V + 0.00001)), 0.0), tw = step(0.86, rnd) * near * smoothstep(0.86, 1.0, sin(rnd * 90.0 + dot(V, vec3(31.0, 17.0, 23.0)) + uTime * 1.6)); h *= h; h *= h; h *= h; h *= h;
    c = c * 0.40 + (tint * (e * (0.80 + 1.1 * w * w) + uSunCol * sh * (h * 0.75 + h * h * h * 2.4) + uHor * 0.10) * ao * (1.0 - groove * 0.45) + vec3(1.0, 0.86, 0.52) * tw * (0.10 + 0.55 * dot(uHor, vec3(0.333)) + 0.16 * uSunCol.r * sh)) * (1.0 - mouth); }
` : ''}  c += alb * alb / max(max(alb.r, alb.g), max(alb.b, 0.01)) * 0.16 * ao * uHor;   // light that soaks into the skin keeps its colour in the shade
  c += ownRim(N, V);
  { float e = 1.0 - max(dot(N, V), 0.0), dk = 1.0 - smoothstep(0.7, 2.6, uSunCol.r + uSunCol.g); c += alb * alb * uSunCol * 0.10 * sh * e * e + (uHor + uZen) * dk * (alb * 0.60 + (alb * 2.4 + 0.08) * e * e * (0.9 + 0.7 * N.y)); }
  c *= dim; if (uWarm.w > 0.0) c += alb * warmth(vRp, n, 0.15) * (0.35 + 0.65 * ao);
  c = mix(c, vec3(0.30, 0.035, 0.025) * (0.25 + dot(c, vec3(0.9))), mouth * 0.75);
  ${h ? 'outColor = veil(finish(air(c + glow, vRp)), 1.0 - smoothstep(0.50, 0.95, past + (cell - 0.5) * 0.5), ghost(N, V, line, soft, 0.15, 0.0, tone));   // (it goes scale by scale)' : 'outColor = vec4(finish(air(c + glow, vRp)), 1.0);'}
}`;
  const VS_MEM0 = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aS; layout(location=3) in vec2 aUv; layout(location=4) in vec4 aA; layout(location=5) in vec2 aWd; uniform vec4 uB0, uB1, uB2; uniform vec3 uOrg;
vec3 place() { vec4 p = vec4(aP, 1.0); return vec3(dot(uB0, p), dot(uB1, p), dot(uB2, p)) + uOrg; }`;   // (the membranes come ready posed: only the whole body's turn is left to do)
  const vsMemb = h => VS_MEM0 + `
out vec3 vRp, vN; out vec2 vUv, vW; out vec4 vA;${h ? ' layout(location=6) in float aGo; out float vGo; invariant gl_Position;' : ''} void main() {${h ? ' vGo = aGo;' : ''} vW = aWd; vRp = place(); vN = vec3(dot(uB0.xyz, aN), dot(uB1.xyz, aN), dot(uB2.xyz, aN)); vUv = aUv; vA = vec4(aA.xyz, aA.w * aS); gl_Position = uVP * vec4(vRp, 1.0); }`;
  const fsMemb = (h, pt) => `
in vec3 vRp, vN; in vec2 vUv, vW; in vec4 vA; out vec4 outColor;
uniform vec3 uDeep, uGold, uEdge, uAcc; uniform vec4 uFeat;
${GLOW}${h ? GHOST : ''}${pt ? PATTERN : ''}
float vein(float q, float w) { float d = fwidth(q), f = abs(fract(q) - 0.5); return (1.0 - smoothstep(w, w + max(d * 1.3, 0.035), f)) * (1.0 - smoothstep(0.22, 0.7, d)); }
void main() {
  vec3 V = normalize(-vRp), N = normalize(vN); bool under = dot(N, V) < 0.0; if (under) N = -N;
  float edge = vA.x, mid = 1.0 - vA.y, u = vUv.x, far = vUv.y, wide = vW.x, sort = vW.y, id = vA.z; vec2 p = vec2(u * wide, far);
${h ? `  float past = (uHide.x * 1.39 - vGo) / 0.30, nv = abs(dot(N, V)), x = sort > 1.5 && sort < 2.5 ? sqrt(max(1.0 - far / 0.9, 0.0)) : sqrt(max(1.0 - edge, 0.0)), line = outline(x), soft = five(1.0 - nv) * 0.6 + 0.34 * smoothstep(0.55, 0.0, x) + 0.22 * smoothstep(0.6, 1.0, vA.y), tone = far * 0.22 + u * 0.35 + nv * 0.6 + uTime * 0.10;   // (sheets have their outline at the rim)
  if (past > 1.3) { outColor = ghost(N, V, line, soft, 0.10, 0.035, tone); return; }
` : ''}  /* veins leave the bones at a slant, run out towards the rim and fork on the way, thinner as they go */
  float w1 = vnoise(p * 1.5 + id * 40.0), w2 = vnoise(p * 4.5 + id * 17.0 + 5.0), ve = 0.0, wob = w1 * 0.75 + w2 * 0.22;
  if (sort < 1.5) {
    float left = sort < 0.5 ? step(0.5, u) : 0.0, d = sort < 0.5 ? min(u, 1.0 - u) * wide : p.x, half_ = sort < 0.5 ? wide * 0.5 : 0.95, out_ = clamp(d / max(half_, 0.05), 0.0, 1.0), k = far * 1.9 - d * 2.5 + left * 0.5 + wob + id * 7.0;
    ve = vein(k, 0.060 * (1.0 - out_)) * (1.0 - smoothstep(0.35, 1.0, out_)); ve = max(ve, 0.55 * vein(k * 2.0 + d * 1.6 + 0.25, 0.030) * smoothstep(0.18, 0.45, out_) * (1.0 - smoothstep(0.7, 1.0, out_)) * smoothstep(0.3, 0.9, far));
    if (sort > 0.5) { float q = p.x * 1.55 - far * 0.30 + wob * 0.9; float g = smoothstep(0.7, 1.2, p.x) * smoothstep(3.4, 0.2, far); ve = max(ve, vein(q, 0.050 * smoothstep(3.0, 0.0, far)) * g * 0.8); ve = max(ve, vein(q * 2.0 + far * 0.35, 0.022) * 0.45 * smoothstep(0.7, 1.7, far) * smoothstep(0.7, 1.2, p.x) * (1.0 - edge)); }
  }
  ve *= 1.0 - edge * 0.6; float mot = fbm(p * 2.4 + id * 9.0), lum = smoothstep(0.05, 0.98, mid) * (0.74 + 0.50 * mot);
  vec3 alb = mix(uDeep, uGold, clamp(lum, 0.0, 1.0)); alb = mix(alb, mix(uDeep, uEdge, 0.5), 0.80 * edge * edge);${pt ? ' if (sort > 2.5 && uFin.r >= 0.0) alb = mix(mix(uFin * 0.42, uFin, clamp(lum, 0.0, 1.0)), uFin * 0.30, 0.80 * edge * edge);' : ''} ${pt ? `
  vec3 lit2 = vec3(0.0); if (uPat.w > 0.5 && sort < 3.5) {   // the pattern goes on over the wings, larger there
    float m = 0.0, aa = fwidth(far) * 0.9, x = (u - 0.5) * wide; vec3 k = uPat.rgb; vec2 e = vec2(x + id * 13.0, far);
    if (uPat.w < 1.5) { float y = far * 1.25 - (w1 - 0.5) * 0.9 - 0.35 * cos(6.2832 * u), i = floor(y), h1 = hash21(vec2(i, id * 9.0)), b = abs(u - 0.5) * 2.0, w = (0.50 - 0.15 * h1) * mix(0.35, 1.0, sort < 0.5 ? smoothstep(0.0, 0.75, b) : 1.0); m = smoothstep(-aa * 1.6, aa * 1.6, w - abs(fract(y) - 0.5) * 2.0) * smoothstep(0.25, 0.8, far); }
    else if (uPat.w < 2.5) { vec2 d = strewn(e / 0.74 + 0.2, 0.80, 0.18, 0.40); float a2 = aa / 0.74; m = smoothstep(a2, -a2, d.x) * smoothstep(0.3, 0.9, far); k = mix(k, uPat2, 0.55 * smoothstep(-0.05 + a2, -0.10 - a2, d.x) * (1.0 - 0.6 * smoothstep(-0.14, -0.30, d.x))); }
    else if (uPat.w < 3.5) { float a2 = aa / 0.32, thick = 0.25 + 0.55 * smoothstep(0.35, 0.75, w1); vec2 d = strewn(e / 0.32 + 0.7, thick, 0.16, 0.42); m = mix(smoothstep(a2, -a2, d.x), thick * 0.24, smoothstep(0.3, 0.8, a2)); }
    else if (uPat.w < 4.5) { float t = tongues(u * (sort < 0.5 ? 2.0 : 5.0) + id * 11.0 + far * 0.10), b = 1.15 + 2.5 * t - far + (w2 - 0.5) * 0.5; m = smoothstep(-0.05 - aa, 0.05 + aa, b); k = mix(k, uPat2, smoothstep(0.05, 1.5, b)); }
    else { vec2 d = stars(e / 0.92 + 0.33, 0.78, 0.22, 0.43), f = strewn(e / 0.40 + 5.1, 0.30, 0.08, 0.16); float a2 = aa / 0.92; m = max(smoothstep(a2, -a2, d.x), 0.8 * smoothstep(aa / 0.4, -aa / 0.4, f.x)) * smoothstep(0.3, 0.8, far); k = mix(k, uPat2, 0.45 * smoothstep(0.0, -0.16, d.x)); }
    alb = mix(alb, k * (0.72 + 0.5 * mot), m * 0.92 * (sort > 2.5 ? 0.5 : 1.0)); lit2 = k * m * shine(); }
  ` : ''}${pt ? `if (uScl.x > 1.5 && uScl.x < 2.5 && sort < 3.5) { vec2 e = vec2((u - 0.5) * wide + id * 13.0, far); float q = smoothstep(0.35, 0.72, mot), a1 = max(fwidth(far), fwidth(e.x)) / 0.62, band = smoothstep(0.55, 0.0, abs(fract(far * 0.16 + u * 0.30 + id + (w1 - 0.5) * 0.35) - 0.5) * 2.0); alb = mix(vec3(0.007, 0.010, 0.055), vec3(0.070, 0.016, 0.130), q); alb = mix(alb, vec3(0.012, 0.055, 0.160), 0.6 * band); lit2 += (heaven(e / 0.62, a1) * (0.85 * smoothstep(0.42, 0.10, a1)) + (vec3(0.17, 0.045, 0.31) * q + vec3(0.04, 0.12, 0.28) * band) * 0.42 * (0.4 + 0.6 * mid)) * uScl.y; }
  if (uScl.x > 2.5 && sort < 3.5) { float q = clamp(far / 3.7, 0.0, 1.0), wv = 0.5 + 0.5 * sin(far * 2.4 - uTime * 2.5 + (w1 - 0.5) * 2.0); wv *= wv; vec3 k = mix(vec3(1.0, 0.72, 0.16), vec3(1.0, 0.30, 0.56), smoothstep(0.03, 0.46, q)); k = mix(k, vec3(0.16, 0.60, 1.0), smoothstep(0.40, 0.90, q)); alb = mix(alb, k * k * 0.34 + 0.01, min(1.6 * uScl.y, 0.94)); lit2 += (k * k * (0.20 + 0.36 * mot) * (0.40 + 0.95 * wv) * (0.55 + 0.45 * mid) + mix(k * k, vec3(1.0, 0.80, 0.50), 0.45) * ve * (0.30 + 0.70 * wv) + k * k * 0.42 * edge * edge * edge) * uScl.y; }
  ` : ''}vec3 thin = alb; alb *= 1.0 - 0.42 * ve;
  float sd = dot(vN, uSun) > 0.0 ? 1.0 : -1.0, sh = mix(0.38, 1.0, shadowAt(vRp, normalize(vN) * sd));   // (a wing's own shadow is thin: some light comes through the skin above)
  vec3 c = lit(alb, N, V, vRp, 0.93, 0.010, vA.w, sh * step(0.0, dot(N, uSun))); c += ownRim(N, V) * 0.6;
  /* light coming through from the other side, like stained glass */
  float thru = max(dot(-N, uSun), 0.0), fwd = pow(max(dot(-V, uSun), 0.0), 5.0); vec3 glass = thin * (0.45 + 0.55 * thin / (max(max(thin.r, thin.g), thin.b) + 0.001));
  c += glass * uSunCol * sh * (thru * 1.25 + fwd * 0.30) * (1.0 - 0.60 * ve) * mix(0.40, 1.0, smoothstep(0.0, 0.30, mid)) * mix(1.0, vA.w, 0.6) + glass * (uHor * 0.22 + uZen * 0.10) * vA.w;
  if (uFeat.y > 0.0 && under) { vec2 g = p * 5.2, i = floor(g); float h = hash21(i + id * 77.0); vec2 o = vec2(fract(h * 71.0), fract(h * 173.0)) * 0.6 + 0.2; float d = length(fract(g) - o); c += vec3(0.75, 0.82, 1.0) * step(0.62, h) * smoothstep(0.05 + 0.10 * fract(h * 37.0), 0.02, d) * uFeat.y; }
  if (uFeat.x > 0.0 && sort < 0.5) c += uAcc * uFeat.x * 0.5 * smoothstep(0.16, 0.03, min(u, 1.0 - u)) * vein(far * 1.3, 0.16) * smoothstep(0.1, 0.5, far);
  if (uFeat.x > 0.0 && dot(uFlash, vec4(1.0)) > 0.0) {
    float l = lamps(0.42 + far * 0.14), b = min(u, 1.0 - u), s = sort < 0.5 ? smoothstep(0.17, 0.05, b) * vein(far * 1.3, 0.18) * smoothstep(0.1, 0.5, far) : 0.0; vec2 g = vec2(u * wide, far) * 2.0; float d = length(fract(g) - 0.5) * 0.5, on = sort < 1.5 ? step(0.62, hash21(floor(g) + floor(id * 20.0 + 0.5) * 1.7)) : 0.0;   // (id is rounded: a number carried across a triangle wobbles in its last digit, and that would make every dot another cell)
    c = c * (1.0 - 0.72 * l) + (blaze(0.42 + far * 0.14) * (2.6 * s + on * (2.4 * smoothstep(0.075, 0.045, d) + 0.30 * smoothstep(0.24, 0.05, d)) + 0.30 * edge * edge) + vec3(1.0) * (0.9 * s * s * s + on * 1.2 * smoothstep(0.045, 0.02, d))) * l; }
  ${pt ? 'c += lit2; ' : ''}if (uWarm.w > 0.0) c += (thin * 0.7 + 0.03) * warmth(vRp, N, 0.35);
  ${h ? `if (past > 0.0) { vec3 k = hues(w1 * 0.9 + w2 * 0.4 + vGo * 3.0 - uTime * 0.8); c = mix(c, k * k * (0.35 + 0.65 * dot(c, vec3(0.4))) * 1.6, smoothstep(0.0, 0.32, past + (w2 - 0.5) * 0.3)); }
  outColor = veil(finish(air(c, vRp)), 1.0 - smoothstep(0.50, 0.95, past + (w2 - 0.5) * 0.5), ghost(N, V, line, soft, 0.10, 0.035, tone));` : 'outColor = vec4(finish(air(c, vRp)), 1.0);'}
}`;

  /* ================================================= building ================================================= */
  const made = {}, prog = [null, null, null, null], veiled = [null, null, null, null], deco = [null, null];   // the programs: body, skins, and the two that only write how far away things are (for shadows); deco: body and skins with a pattern of their own
  /* hidden: also the ones for taking on the colours behind it. Their last two also draw that dragon's shadow, thinner the less there is to see of it */
  function programs(hidden) {
    const D1 = 'out vec4 outColor; void main() { outColor = vec4(1.0); }', D2 = `out vec4 outColor; uniform float uThin; void main() { if (uThin > 0.0) { vec2 q = mod(floor(gl_FragCoord.xy), 2.0); if (0.25 * (q.x + 2.0 * abs(q.x - q.y)) + 0.125 < uThin) discard; } outColor = vec4(1.0); }`;
    if (!prog[0]) { prog[0] = SPK.program(vsBody(0), fsBody(0)); prog[1] = SPK.program(vsMemb(0), fsMemb(0)); prog[2] = SPK.program(VS_SKIN + 'void main() { skin(); gl_Position = uVP * vec4(rp, 1.0); }', D1); prog[3] = SPK.program(VS_MEM0 + 'void main() { gl_Position = uVP * vec4(place(), 1.0); }', D1); }
    if (hidden && !veiled[0]) { veiled[0] = SPK.program(vsBody(1), fsBody(1, 1)); veiled[1] = SPK.program(vsMemb(1), fsMemb(1, 1)); veiled[2] = SPK.program(VS_SKIN + 'invariant gl_Position; void main() { skin(); gl_Position = uVP * vec4(rp, 1.0); }', D2); veiled[3] = SPK.program(VS_MEM0 + 'invariant gl_Position; void main() { vec3 vRp = place(); gl_Position = uVP * vec4(vRp, 1.0); }', D2); veiled[0].pat = veiled[1].pat = 1; }
  }
  function patterns() { if (!deco[0]) { deco[0] = SPK.program(vsBody(0), fsBody(0, 1)); deco[1] = SPK.program(vsMemb(0), fsMemb(0, 1)); deco[0].pat = deco[1].pat = 1; } }
  function toGpu(P) {
    const n = P.k, st = 56, buf = new ArrayBuffer(n * st), I16 = new Int16Array(buf), F = new Float32Array(buf), I8 = new Int8Array(buf), U8 = new Uint8Array(buf);
    for (let i = 0; i < n; i++) {
      const o = i * st, f = o / 4; F[f] = P.p[i * 3]; F[f + 1] = P.p[i * 3 + 1]; F[f + 2] = P.p[i * 3 + 2]; for (let k = 0; k < 3; k++) I8[o + 12 + k] = Math.round(P.n[i * 3 + k] * 127);
      for (let k = 0; k < 4; k++) { U8[o + 16 + k] = P.b[i * 4 + k]; U8[o + 20 + k] = P.w[i * 4 + k]; U8[o + 32 + k] = clamp(P.a[i * 4 + k], 0, 1) * 255; } F[f + 6] = P.uv[i * 2]; F[f + 7] = P.uv[i * 2 + 1];
      const c = i * 8; U8[o + 36] = P.c[c]; for (let k = 1; k < 4; k++) U8[o + 36 + k] = clamp(P.c[c + k], 0, 1) * 255; U8[o + 40] = P.c[c + 4] * 255; for (let k = 0; k < 3; k++) { I16[o / 2 + 22 + k] = Math.round(clamp(P.d[i * 3 + k] / 2, -1, 1) * 32767); I8[o + 52 + k] = Math.round(P.m[i * 3 + k] * 127); }
    }
    if (n > 65535) throw new Error('too many points');
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const at = (l, s, t, nrm, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, t, nrm, st, off); };
    at(0, 3, gl.FLOAT, false, 0); at(1, 3, gl.BYTE, true, 12); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, st, 16); at(3, 4, gl.UNSIGNED_BYTE, true, 20); at(4, 2, gl.FLOAT, false, 24); at(5, 4, gl.UNSIGNED_BYTE, true, 32); at(6, 4, gl.UNSIGNED_BYTE, true, 36); at(7, 4, gl.UNSIGNED_BYTE, true, 40); at(8, 3, gl.SHORT, true, 44); at(9, 3, gl.BYTE, true, 52);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(P.i), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    return { vao, n: P.i.length };
  }
  /* the part of the skins that all dragons of a tribe share */
  function skinsToGpu(S) {
    const st = 9, still = new Float32Array(S.n * st); for (let i = 0; i < S.n; i++) { for (let k = 0; k < 2; k++) { still[i * st + k] = S.uv[i * 2 + k]; still[i * st + 6 + k] = S.wd[i * 2 + k]; } for (let k = 0; k < 4; k++) still[i * st + 2 + k] = S.at[i * 4 + k]; still[i * st + 8] = S.go[i]; }
    const fixed = gl.createBuffer(), index = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fixed); gl.bufferData(gl.ARRAY_BUFFER, still, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(S.ix), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); return { fixed, index, n: S.ix.length };
  }
  /* the part that is one dragon's own: where its skin is right now. Three copies, used in turn */
  function ownSkins(G) {
    const out = []; for (let k = 0; k < 3; k++) {
      const v = gl.createVertexArray(), b = gl.createBuffer(), on = (l, s, st, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, st, off); }; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, G.skin.n * 28, gl.DYNAMIC_DRAW); on(0, 3, 28, 0); on(1, 3, 28, 12); on(2, 1, 28, 24);
      gl.bindBuffer(gl.ARRAY_BUFFER, G.memb.fixed); on(3, 2, 36, 0); on(4, 4, 36, 8); on(5, 2, 36, 24); on(6, 1, 36, 32); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.memb.index); out.push({ v, b }); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return out;
  }
  /* the smooth body without its small parts. Most tribes have the very same one, so it is kept and copied */
  const shapes = {}; function shapeOf(T, SP, tb, light) { const key = [T.bulk, T.flat, T.whip, T.baby, light].map(x => x ? 1 : 0).join(''), was = shapes[key], B = new Pile(); if (was) { for (const k in was) B[k] = typeof was[k] === 'number' ? was[k] : was[k].slice(); return B; } smoothBody(B, buildCage(T, SP, 0), buildCage(T, SP, 1), tb, T.baby ? CHUBBY.map(([a, b, r, h]) => [hp(a), hp(b), r * HS, h * HS]) : FACE, light, T.baby ? .3 : 1); const o = shapes[key] = {}; for (const k in B) if (typeof B[k] === 'number') o[k] = B[k]; else if (typeof B[k] !== 'function') o[k] = B[k].slice(); return B; }
  function get(tribe, kind) {
    const light = kind && kind.light ? 1 : 0, baby = kind && kind.baby ? 1 : 0, key = tribe + light + baby; if (made[key]) return made[key]; const t0 = performance.now(), T0 = TRIBES[tribe] || TRIBES.sky, T = baby ? Object.assign({}, T0, { baby: 1, back: mix(T0.back, T0.mid, .5), belly: mix(T0.belly, [.95, .90, .80], .25), horn: mix(T0.horn, T0.hornTip, .35) }) : T0;
    programs(false); const t1 = performance.now(); childish = !!baby; const Z = light ? FAR : NEAR, SP = makeSpine(T), tb = tuckBones(), K = { feet: [FOOT.f, FOOT.h] }, B = shapeOf(T, SP, tb, light), bodyTris = B.i.length / 3, joints = makeJoints(T, SP), skin = buildSkins(T, K, SP, Z.skin, joints); addParts(B, T, K, SP, tb, Z); places(joints, SP, tb); if (joints.S) trueFacing(B, joints.S); joints.act = faceBones(B, T); childish = false;
    const G = Object.assign({ T, body: null, memb: null, skin }, joints); wayOut(G); G.body = toGpu(B); G.memb = skinsToGpu(skin); G.tris = (G.body.n + G.memb.n) / 3; G.bodyTris = bodyTris; G.membTris = G.memb.n / 3; G.points = B.k; G.buildMs = Math.round(performance.now() - t1); G.shaderMs = Math.round(t1 - t0); return made[key] = G;
  }
  /* bones that are longer or thicker than they were modelled tilt the way a surface faces the wrong way round: this is taken out beforehand */
  function trueFacing(P, S) {
    const M = new Float64Array(9), fix = (l, k) => { const a = M[0], b = M[1], c = M[2], d = M[4], e = M[5], f = M[8], A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, q = 1 / (a * A + b * B + c * C), D = a * f - c * c, E = b * c - a * e, F = a * d - b * b, inv = v => [(A * v[0] + B * v[1] + C * v[2]) * q, (B * v[0] + D * v[1] + E * v[2]) * q, (C * v[0] + E * v[1] + F * v[2]) * q], n = norm(inv(inv([l[k * 3], l[k * 3 + 1], l[k * 3 + 2]]))); for (let i = 0; i < 3; i++) l[k * 3 + i] = n[i]; };
    for (let k = 0; k < P.k; k++) { M.fill(0); for (let j = 0; j < 4; j++) { const w = P.w[k * 4 + j] / 255; if (w) for (let i = 0; i < 9; i++) M[i] += S[P.b[k * 4 + j] * 9 + i] * w; } fix(P.n, k); fix(P.m, k); }
  }
  /* how far the change of colours has to run to reach each point of the skins (the same sum as in the shader's way()): asked of the wing in the shape it was modelled in */
  function wayOut(G) {
    const o = numbers(G), S = G.skin, Wk = o.arm; for (let i = 0; i < NB; i++) o.K[i * 12] = o.K[i * 12 + 5] = o.K[i * 12 + 10] = 1; for (let i = 0; i < NW; i++) { Wk[i * 12] = Wk[i * 12 + 5] = Wk[i * 12 + 10] = 1; for (let k = 0; k < 3; k++) Wk[i * 12 + k * 4 + 3] = -WS[k]; } o.wing.set([1, 0, 0, WS[0], 0, 1, 0, WS[1], 0, 0, 1, WS[2], -1, 0, 0, -WS[0], 0, 1, 0, WS[1], 0, 0, 1, WS[2]]); o.v.fill(0); stretch(o);
    S.go = new Float32Array(S.n); for (let i = 0; i < S.n; i++) S.go[i] = way(Math.abs(o.skin[i * 7]), o.skin[i * 7 + 2]);
  }

  /* ---- the skeleton: a bone turns about its joint, everything written in the shape the body was modelled in ---- */
  function makeJoints(T, SP) {
    const J = {}, PA = {}, j = (n, p, par) => { J[n] = p; PA[n] = par; };
    j('pel', [0, 1.90, 1.55], null); j('sp', SP.at(14.2).c, 'pel'); j('chest', SP.at(12.6).c, 'sp');
    ['n0', 'n1', 'n2', 'n3', 'n4', 'n5'].forEach((n, i) => j(n, SP.at(8.4 - i * 1.4).c, i ? 'n' + (i - 1) : 'chest')); j('head', SP.at(0).c, 'n5'); j('jaw', hp([0, -.05, -.24]), 'head'); j('tu', [0, 0, 0], 'head'); j('tl', [0, 0, 0], 'jaw');
    const tr = [17.4, 19, 20.2, 21.4, 22.5, 23.6, 24.7, 25.8, 26.9]; tr.forEach((r, i) => j('t' + i, SP.at(r).c, i ? 't' + (i - 1) : 'pel'));
    const fc = fingers(T);
    const s = { ua: [LEG.f.j[0], 'chest'], fa: [LEG.f.j[1], 'ua'], ha: [LEG.f.j[2], 'fa'], to: [LEG.f.j[3], 'ha'], th: [LEG.h.j[0], 'pel'], sh: [LEG.h.j[1], 'th'], me: [LEG.h.j[2], 'sh'], ht: [LEG.h.j[3], 'me'], wu: [WS, 'chest'], wf: [WE, 'wu'], wh: [WW, 'wf'], ear: [hp([.205, -.02, -.12]), 'head'] };
    fc.forEach((f, i) => { s['f' + (i + 1) + 'a'] = [WW, 'wh']; s['f' + (i + 1) + 'b'] = [f.m, 'f' + (i + 1) + 'a']; });
    for (const n in s) { j(n, s[n][0], s[n][1]); j(n + 'L', [-s[n][0][0], s[n][0][1], s[n][0][2]], BI[s[n][1] + 'L'] !== undefined ? s[n][1] + 'L' : s[n][1]); }
    /* the folded wing: which way each part points, and which way its upper side faces (right wing, seen from the chest) */
    const bk = T.bulk ? .16 : 0, UPN = [0, 1, 0], FR = { wu: turnTo(sub(WE, WS), UPN, [.39 + bk, -.13, .91], [-.35, .93, .20]), wf: turnTo(sub(WW, WE), UPN, [-.13, .50, -.86], [-.90, .10, .25]) };
    const fa = [[-.02, -.16, .985], [0, -.24, .97], [.03, -.32, .945], [.06, -.40, .915]], fb = [[-.10, -.34, .935], [-.09, -.40, .91], [-.07, -.46, .885], [-.05, -.50, .865]], IN = [-.96, -.20, 0];
    fc.forEach((f, i) => { FR['f' + (i + 1) + 'a'] = turnTo(sub(f.m, WW), UPN, fa[i], IN); FR['f' + (i + 1) + 'b'] = turnTo(sub(f.t, f.m), UPN, fb[i], IN); });
    /* as plain rows of numbers, in the order of the bones */
    const G = { J: new Float64Array(NB * 3), par: new Int16Array(NB), fq: new Float64Array(NW * 4), hq: new Float64Array(NW * 4), leg: new Float64Array(18), low: 0, mid: 0, dangle: 1, neck: 1, step: 1, baby: T.baby ? 1 : 0, sit: null, gum: [hp([0, -.084, 0]), hp([0, -.132, 0])], S: null, ws: 1, hs: 1 }, q = [0, 0, 0, 1], r = [0, 0, 0, 1], M = new Float64Array(9);
    for (const n in BI) { G.J.set(J[n], BI[n] * 3); G.par[BI[n]] = PA[n] ? BI[PA[n]] : 0; }
    for (let i = 0; i < NW; i++) { const n = SIDE[SH - RS + i]; if (n === 'wh') continue; toQ4(FR[n], 0, q); G.fq.set(q, i * 4); } G.fq.subarray(4, 8).forEach((x, i) => { q[i] = x; }); toQ4(FR.f2a, 0, r); glideQ(q, r, .5); toM3(q, M, 0); toQ4(M, 0, q); G.fq.set(q, 8);
    /* and round somebody: the arms go forwards, the fingers close in front like two big hands; the upper side looks outwards */
    const low = v => { const c = Math.cos(-.76), d = Math.sin(-.76); return [v[0], v[1] * c - v[2] * d, v[1] * d + v[2] * c]; }, round = (d0, d1, n1) => turnTo(d0, UPN, low(d1), low(n1));   // (somebody who hugs stands upright, so what is forwards for the others is downwards for the chest)
    const ha = [[-.12, -.10, -.98], [-.12, -.24, -.95], [-.10, -.40, -.90], [-.06, -.60, -.79]], hb = [[-.90, -.10, -.42], [-.87, -.26, -.40], [-.80, -.44, -.38], [-.66, -.66, -.34]], HU = { wu: round(sub(WE, WS), [.78, .10, -.62], [.50, .30, .80]), wf: round(sub(WW, WE), [.10, -.06, -.99], [.93, .34, .10]) };
    fc.forEach((f, i) => { HU['f' + (i + 1) + 'a'] = round(sub(f.m, WW), ha[i], [.94, .20, -.20]); HU['f' + (i + 1) + 'b'] = round(sub(f.t, f.m), hb[i], [.52, .16, -.84]); });
    for (let i = 0; i < NW; i++) { const n = SIDE[SH - RS + i]; if (n === 'wh') continue; toQ4(HU[n], 0, q); G.hq.set(q, i * 4); } G.hq.subarray(4, 8).forEach((x, i) => { q[i] = x; }); toQ4(HU.f2a, 0, r); glideQ(q, r, .5); G.hq.set(q, 8);
    fitBody(G, T, SP);
    return G;
  }
  /* ---- sizes. A baby is the same animal with other sizes: every bone may be made larger or smaller about its own joint, along itself and across. [along, across] ---- */
  const CHILD = { head: [2.00, 2.00], jaw: [2.00, 2.00], tu: [2.00, 2.00], tl: [2.00, 2.00], ear: [2.00, 2.00], n5: [.42, 1.62], n4: [.36, 1.52], n3: [.36, 1.44], n2: [.36, 1.38], n1: [.38, 1.34], n0: [.46, 1.32], chest: [.70, 1.32], sp: [.68, 1.48], pel: [.68, 1.42], t0: [.56, 1.42], t1: [.52, 1.42], t2: [.50, 1.42], t3: [.50, 1.42], t4: [.50, 1.42], t5: [.50, 1.42], t6: [.50, 1.42], t7: [.50, 1.42], t8: [.50, 1.45],
    ua: [.62, 1.10], fa: [.56, 1.22], ha: [.95, 1.34], to: [.86, 1.34], th: [.62, 1.14], sh: [.56, 1.28], me: [.72, 1.36], ht: [.84, 1.34] };
  const legOf = n => LEG[n ? 'h' : 'f'].b;
  /* how the legs of this body are built, where the ground is for them, and how it sits */
  function fitBody(G, T, SP) {
    const J = G.J, j3 = i => [J[i * 3], J[i * 3 + 1], J[i * 3 + 2]], S = G.S = T.baby ? new Float64Array(NB * 9) : null;
    if (S) {
      G.ws = .50; G.hs = CHILD.head[0]; G.neck = .30; G.step = .62; G.dangle = .62; G.mid = 1.02;
      /* which way each bone runs: to the next joint of its row, or along the spine */
      const to = { ua: 'fa', fa: 'ha', ha: 'to', th: 'sh', sh: 'me', me: 'ht', n0: 'n1', n1: 'n2', n2: 'n3', n3: 'n4', n4: 'n5', n5: 'head', pel: 'sp', sp: 'chest', t0: 't1', t1: 't2', t2: 't3', t3: 't4', t4: 't5', t5: 't6', t6: 't7', t7: 't8' };
      for (const n in BI) { const i = BI[n], b = n.endsWith('L') && BI[n] >= LS ? n.slice(0, -1) : n, [al, ac] = CHILD[b] || [G.ws, G.ws], sfx = b === n ? '' : 'L', d = to[b] ? norm(sub(j3(BI[to[b] + (to[b] + 'L' in BI ? sfx : '')]), j3(i))) : b === 'to' || b === 'ht' || b === 'chest' ? [0, 0, 1] : norm(sub(SP.at(LAST).c, SP.at(LAST - 3).c)); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[i * 9 + r * 3 + c] = (r === c ? ac : 0) + (al - ac) * d[r] * d[c]; }
    }
    /* the body in the shape it was modelled in, with these sizes: K0. at(i, p): where bone i carries a spot p */
    const o = { G, K: new Float64Array(NB * 12) }, K = o.K; F.fill(0); F[0] = F[4] = F[8] = 1; Q.fill(0); for (let i = 0; i < NB; i++) Q[i * 9] = Q[i * 9 + 4] = Q[i * 9 + 8] = 1; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) K[r * 4 + c] = S ? S[r * 3 + c] : r === c ? 1 : 0; for (let r = 0; r < 3; r++) K[r * 4 + 3] = J[r] - (K[r * 4] * J[0] + K[r * 4 + 1] * J[1] + K[r * 4 + 2] * J[2]); for (let i = 1; i < NB; i++) hang(o, i);
    const at = (i, p) => [0, 4, 8].map(r => K[i * 12 + r] * p[0] + K[i * 12 + r + 1] * p[1] + K[i * 12 + r + 2] * p[2] + K[i * 12 + r + 3]), carried = (w, p) => { let q = [0, 0, 0]; for (let i = 0; i < w.length; i += 2) q = add(q, mul(at(w[i], p), w[i + 1])); return q; }; G.rest = carried;
    const legs = [0, 1].map(n => { const [h, e, f] = legOf(n).map(b => at(BI[b], j3(BI[b]))), a = Math.hypot(e[1] - h[1], e[2] - h[2]), c = Math.hypot(f[1] - e[1], f[2] - e[2]), D = Math.hypot(f[1] - h[1], f[2] - h[2]), foot = j3(BI[legOf(n)[2]])[1] * (S ? CHILD[legOf(n)[2]][1] : 1); return { h, f, a, c, D, foot }; });   // foot: how high the ankle is above the ground
    if (S) G.low = Math.max(...legs.map(l => l.h[1] - l.foot - (l.a + l.c) * .93));
    legs.forEach((l, n) => { const { h, f, a, c, D } = l; G.leg.set([a, c, Math.atan2(f[2] - h[2], f[1] - h[1]), Math.acos(clamp((a * a + D * D - c * c) / (2 * a * D), -1, 1)), Math.acos(clamp((a * a + c * c - D * D) / (2 * a * c), -1, 1)), S ? G.low + l.foot : f[1], f[2]], n * 9); });
    /* sitting: the body leans back until the front legs are nearly straight, its seat comes down to the ground, the tail lies on the ground in a bow */
    const lean = T.baby ? .80 : .73, py = J[1], pz = J[2], tilt = a => { const c = Math.cos(a), s = Math.sin(a); return p => [p[0], c * (p[1] - py) - s * (p[2] - pz) + py, s * (p[1] - py) + c * (p[2] - pz) + pz]; }, turned = tilt(lean); let seat = 1e9; for (let r = 14; r < 17; r += .5) { const q = SP.at(r); seat = Math.min(seat, turned(carried(spineW(r), add(q.c, mul(q.up, -q.d))))[1]); }
    const down = seat - G.low - .02, sh = turned(legs[0].h), hip = turned(legs[1].h), bones = S ? CHILD : null, tail = [], prop = [], Zs = G.sit = { lean, down, prop, knee: T.baby ? .42 : .30, sole: 1.00, round: T.baby ? .26 : .20, hip: T.baby ? 0 : .18, tail };
    G.leg[7] = G.low + legs[0].foot; G.leg[8] = sh[2] - (T.baby ? .10 : .12); G.leg[16] = G.low + legs[1].foot * .42; G.leg[17] = hip[2] - .06;
    for (const [tail, sit, down, lean] of [[Zs.tail, turned, Zs.down, Zs.lean], [prop, tilt(REAR), 0, REAR]]) { let q = sit(at(BI.t0, j3(BI.t0))), sum = lean; q[1] -= down; for (let i = 0; i < 9; i++) {   // (up on its hind legs it leans on its tail)
      const b = BI.t0 + i, n = i < 8 ? at(b, j3(b + 1)) : null, m = at(b, j3(b)), r = n ? sub(n, m) : [0, 0, 1], l = Math.hypot(r[1], r[2]) || 1, wide = i < 8 ? SP.at([19, 20.2, 21.4, 22.5, 23.6, 24.7, 25.8, 26.9][i]).d * (bones ? bones['t' + (i + 1)][1] : 1) : .03, e = clamp((G.low + wide * .92 - q[1]) / l, -.8, .8), a = n ? Math.atan2(r[1], r[2]) - Math.asin(e) - sum : 0; tail.push(a); sum += a; q = [0, q[1] + e * l, q[2] + Math.sqrt(1 - e * e) * l]; } }
    return Zs;
  }
  const turnTo = (d0, n0, d1, n1) => { const fr = (d, n) => { d = norm(d); n = norm(sub(n, mul(d, dot(n, d)))); return [d, n, cross(d, n)]; }, A = fr(d0, n0), C = fr(d1, n1), o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(C[0][i] * A[0][j] + C[1][i] * A[1][j] + C[2][i] * A[2][j]); return o; };   // the turn that takes one direction and facing to another
  /* 3x4 matrices as 12 numbers, row by row */
  const mm = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) { const x = a[r * 4], y = a[r * 4 + 1], z = a[r * 4 + 2]; o[r * 4] = x * b[0] + y * b[4] + z * b[8]; o[r * 4 + 1] = x * b[1] + y * b[5] + z * b[9]; o[r * 4 + 2] = x * b[2] + y * b[6] + z * b[10]; o[r * 4 + 3] = x * b[3] + y * b[7] + z * b[11] + a[r * 4 + 3]; } return o; };
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const about = (j, R) => { const o = R.slice(); o[3] = j[0] - (R[0] * j[0] + R[1] * j[1] + R[2] * j[2]); o[7] = j[1] - (R[4] * j[0] + R[5] * j[1] + R[6] * j[2]); o[11] = j[2] - (R[8] * j[0] + R[9] * j[1] + R[10] * j[2]); return o; };
  const flipX = m => [m[0], -m[1], -m[2], -m[3], -m[4], m[5], m[6], m[7], -m[8], m[9], m[10], m[11]];

  /* what the leg bones do when the legs are tucked, the rest of the body being still */
  function tuckBones() { const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], o = []; for (let i = 0; i < NB; i++) o.push(I); for (const k in LEG) { let m = I; LEG[k].b.forEach((b, i) => { m = mm(m, about(LEG[k].j[i], i ? rx(TUCK[k][i]) : mm(rz(TUCK[k][4]), rx(TUCK[k][0])))); o[BI[b]] = m; o[BI[b + 'L']] = flipX(m); }); } return o; }
  /* ================================================= many dragons =================================================
     A dragon is only what the others know of it (its tribe, its pose, ...); what it needs for being drawn hangs on it unseen, as d.own */
  const numbers = G => ({ G, v: new Float64Array(23).fill(NaN), K: new Float64Array(NT * 12), m: new Float32Array(WIDTH * 4), face: new Float64Array(NF), when: -9, earUp: 0, mask: 0, loose: 0, flow: null, hover: 0, eyes: 0, go: new Float64Array(7).fill(NaN), root: new Float64Array(12), up: new Float64Array(3), wing: new Float64Array(24), arm: new Float64Array(NW * 12), ear: 0, skin: new Float32Array(G.skin.n * 7), moved: true, fold: 0, tuck: 0, bil0: 0, bil1: 0, blink: 0 });
  function make(o) { const d = Object.assign({ tribe: 'sky', light: 0, baby: 0, pose: {}, hide: 0, flash: 0, warm: 0, shown: true, look: null, mask: null, loose: 0, ribbon: null }, o); if (d.mask || d.ribbon) gear(); Object.defineProperty(d, 'own', { value: null, writable: true, enumerable: false }); return d; }
  /* gives a dragon what it needs, or other skins when it has become one of another tribe */
  function fit(d) {
    let o = d.own; if (o && o.tribe === d.tribe && o.light === d.light && o.baby === d.baby) return o;
    const G = get(d.tribe, d), was = o; if (!was || was.G !== G) {
      o = numbers(G); o.sets = null; o.tex = was ? was.tex : null; o.turn = 0; o.sent = false; o.at = new Float64Array(25); o.lamp = was ? was.lamp : { old: new Float32Array(PAST), q: new Float32Array(4), i: 0, rest: 0, f: 0, when: -9 }; if (was) for (const s of was.sets || []) { gl.deleteVertexArray(s.v); gl.deleteBuffer(s.b); }
      if (d.own === undefined) Object.defineProperty(d, 'own', { value: o, writable: true, enumerable: false }); else d.own = o;
    }
    o.tribe = d.tribe; o.light = d.light; o.baby = d.baby; return o;
  }
  /* its bones as they are now (worked out once, however often somebody asks) */
  function posed(d) { const o = fit(d); take(o, d.pose); going(o); feel(o, d.pose, 0); const k = d.mask ? 1 : 0, l = k ? clamp(+d.loose || 0, 0, 1) : 0; if (k !== o.mask || l !== o.loose) { o.mask = k; o.loose = l; o.moved = true; } if (o.moved) { bones(o); o.moved = false; o.sent = false; } return o; }
  /* hands this moment's bones and wings to the graphics chip. Done before anything of the picture is drawn, and into one of three copies in turn, so that nothing the chip is still reading is ever written over */
  function ready(d) {
    const o = posed(d); fresh = true; if (o.G.T.stripes) lamp(o, d.flash); if (d.mask || d.ribbon) { gear(); if (d.ribbon && SPK.time !== (o.flow ? o.flow.when : -99)) o.sent = false; } if (o.sent) return d; stretch(o); if (d.ribbon) stream(o);
    if (!o.tex) { o.tex = []; for (let i = 0; i < 3; i++) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDTH, 1); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); o.tex.push(t); } }
    if (!o.sets) o.sets = ownSkins(o.G);
    const n = o.turn = (o.turn + 1) % 3; gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, o.tex[n]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, d.ribbon ? WIDTH : NT * 3, 1, gl.RGBA, gl.FLOAT, o.m); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.sets[n].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.skin); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const a = o.at; for (let i = 0; i < 12; i++) a[i] = o.root[i]; for (let i = 0; i < 3; i++) a[12 + i] = o.v[i]; a[15] = o.tuck; const F = o.face, H = Math.max(o.v[19], F[17]), Z = sst(.7, 1, F[2]); a[16] = Math.max(H * .58, F[2] * (o.G.T.baby ? .74 - .13 * Z : .62), o.blink); a[17] = F[3] * (1 - o.blink);
    a[18] = H > 0 ? lerp(-1.1, .03, H) : F[4] > 0 ? lerp(-1.1, -.24 + .64 * Z, F[4]) : -9; a[21] = .45 * H - .30 * Z * (1 - H); a[24] = Math.min(1, 2.5 * (H + F[2] + F[4]));   // (somebody who hugs or laughs shuts its eyes to little arches, somebody asleep to little bowls)
    gazing(o, a); a[19] = 1 / (1 + F[5]); a[20] = Math.max(o.G.T.baby ? 1 : 0, F[6]); o.sent = o.ever = true; return d;   // (kept for the drawing: from here on the pose may change again)
  }
  /* how fast it moves, from where it was in the last picture. o.go: speed in x, y, z (evened out), then that place, then the time. o.hover: how much it just hangs in the air */
  function going(o) {
    const g = o.go, t = SPK.time - g[6]; if (t === 0) return; const v = o.v, k = t > 0 && t < .5 ? 1 - Math.exp(-t * 8) : 0, j = !k || Math.abs(v[0] - g[3]) + Math.abs(v[1] - g[4]) + Math.abs(v[2] - g[5]) > 40 * t + 3; for (let c = 0; c < 3; c++) { g[c] = j ? 0 : g[c] + ((v[c] - g[3 + c]) / t - g[c]) * k; g[3 + c] = v[c]; } g[6] = SPK.time;
    const h = v[9] >= 1 ? 1 - sst(2.5, 8, Math.hypot(g[0], g[1], g[2])) : 0, n = k ? o.hover + (h - o.hover) * (1 - Math.exp(-t * 1.6)) : j && t > 0 ? 0 : o.hover; if (n !== o.hover) { o.hover = n < .002 ? 0 : n; o.moved = true; }
  }
  /* a SeaWing's lights: the tail shows now what `flash` was a moment ago at the head, so every change of it runs down the body as a wave of light */
  const RUN = .40, PAST = 64; function lamp(o, f) {
    const l = o.lamp, dt = SPK.time - l.when; f = clamp(+f || 0, 0, 1); if (!(dt >= 0 && dt < .5)) l.old.fill(f); else { l.rest += dt * 120; const n = Math.floor(l.rest); l.rest -= n; for (let k = 1; k <= n; k++) { l.i = (l.i + 1) % PAST; l.old[l.i] = l.f + (f - l.f) * k / n; } }
    l.when = SPK.time; l.f = l.q[0] = f; for (let k = 1; k < 4; k++) l.q[k] = l.old[(l.i - Math.round(RUN * 40 * k) + PAST * 2) % PAST];
  }

  /* ---- drawing ---- */
  const c3 = (P, n, c) => gl.uniform3f(P.u(n), c[0], c[1], c[2]);
  /* everything a program needs to know about where this dragon is */
  function start(P, o, sheet) {
    SPK.use(P); const a = o.at, c = SPK.cam; if (sheet) { gl.uniform4f(P.u('uB0'), a[0], a[1], a[2], a[3]); gl.uniform4f(P.u('uB1'), a[4], a[5], a[6], a[7]); gl.uniform4f(P.u('uB2'), a[8], a[9], a[10], a[11]); }
    else { gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, o.tex[o.turn]); gl.uniform1i(P.u('uBn'), 14); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(P.u('uTuck'), a[15]); } gl.uniform3f(P.u('uOrg'), a[12] - c[0], a[13] - c[1], a[14] - c[2]);
  }
  /* d.look: colours of its own. The child chooses a few; everything else (the dark back, the pale tip of a horn, the glow inside a wing) is worked out from them so that any choice goes together. Kept until something in it changes */
  const PARTS = ['body', 'second', 'belly', 'wing', 'horn'], WHITE = [.90, .88, .84], lum = c => .30 * c[0] + .59 * c[1] + .11 * c[2];
  function dress(o, L) {
    const D = o.dress || (o.dress = { key: new Float64Array(PARTS.length * 3 + 2).fill(NaN), T: null, pat: [0, 0, 0], pat2: [0, 0, 0], wpat: [0, 0, 0], wpat2: [0, 0, 0], n: 0 }), key = D.key; let same = D.G === o.G; const see = (i, x) => { if (key[i] !== x) { key[i] = x; same = false; } };
    for (let i = 0; i < PARTS.length; i++) { const c = L[PARTS[i]]; for (let k = 0; k < 3; k++) see(i * 3 + k, c ? +c[k] || 0 : -1); } see(15, clamp(Math.round(+L.pattern || 0), 0, 5)); if (same) return D; D.G = o.G;
    const T0 = o.G.T, T = D.T = Object.assign({}, T0), pick = n => { const c = L[n]; if (!c) return null; const x = [0, 1, 2].map(k => clamp(+c[k] || 0, 0, 1)), l = lum(x); return x.map(v => clamp(l + (v - l) * .93, .012, .86)); }, soft = (c, k) => { const l = Math.max(lum(c), .001), q = c.map(v => l * Math.pow(v / l, 1.25)); return q.map(v => clamp(v * k, .004, .9)); };   // (soft: darker, and a little richer in colour, as shade is)
    const body = pick('body'), second = pick('second'), belly = pick('belly'), wing = pick('wing'), horn = pick('horn');
    if (body) { const tint = second || body; T.side = body; T.mid = soft(mix(body, tint, .06), .56); T.back = soft(mix(body, tint, .16), .24); T.shift = 0; if (!belly) T.belly = mix(body, WHITE, .62); if (!second) T.accent = mix(body, WHITE, .35); if (T0.baby) T.back = mix(T.back, T.mid, .5); }
    if (belly) T.belly = belly; if (second) T.accent = second; if (horn) { T.horn = soft(horn, .30); T.hornTip = mix(horn, WHITE, .42); }
    if (wing) { T.gold = wing; T.deep = soft(wing, .34); T.membEdge = soft(wing, .16); }
    /* the pattern must stand out from what it lies on, whatever was chosen. White dots on a pale pink dragon: the pink gets deeper; orange flames on red wings: the flames get yellower. [pattern, ground] */
    const lighter = (c, l) => { const m = Math.max(c[0], c[1], c[2], .02); let lo = 0, hi = 1, x = c; for (let i = 0; i < 9; i++) { const p = (lo + hi) / 2; x = c.map(v => .88 * Math.pow(Math.max(v, .004) / m, p)); if (lum(x) > l) lo = p; else hi = p; } return x; };   // (a colour as light as l, going from red over orange to yellow, from blue to sky blue, and to white only at the very end)
    const apart = (c, on) => {
      const a = lum(c) + .03, b = lum(on) + .03, far = a > b ? a / b : b / a, h = Math.hypot(c[0] / a - on[0] / b, c[1] / a - on[1] / b, c[2] / a - on[2] / b), want = h > 1.7 ? 1.7 : 2.9; if (far >= want) return [c, on];
      if (a >= b) return b * want - .03 < .62 ? [lighter(c, b * want - .03), on] : [c, soft(on, Math.max(.1, (a / want - .03) / Math.max(b - .03, .01)))]; return b / want - .03 > .006 ? [soft(c, (b / want - .03) / Math.max(a - .03, .005)), on] : [lighter(c, b * want + .06), on]; };
    const n = D.n = key[15], hot = c => lighter(c, Math.min(.60, lum(c) * 1.45 + .06));
    if (n) { const p = second || (body ? soft(body, .3) : T0.accent), A = apart(p, T.side), B = apart(p, T.gold); D.pat = A[0]; D.pat2 = hot(A[0]); D.wpat = B[0]; D.wpat2 = hot(B[0]); if (A[1] !== T.side) { T.side = A[1]; T.mid = soft(T.side, .62); T.back = soft(T.side, .30); } if (B[1] !== T.gold) { T.gold = B[1]; T.deep = soft(T.gold, .40); T.membEdge = soft(T.gold, .20); } }
    return D;
  }
  /* the treasures of gear.js: golden scales and a starry night are colours of their own (golden ones keep the child's pattern, in a darker gold); wings of light leave the colours as they are */
  const SUITS = { gold: { body: C('#d8921a'), second: C('#8a4a0a'), belly: C('#f2cc6a'), wing: C('#e2a02a'), horn: C('#7a4210'), pattern: 0 }, night: { body: C('#232a78'), second: C('#5a3ab8'), belly: C('#5b4f9e'), wing: C('#1c1f66'), horn: C('#8f93d8'), pattern: 0 } }, SCALES = { gold: 1, night: 2, light: 3 };
  function suited(d, o) { const S = SUITS[d.scales]; if (!S) return d.look; const L = o.suit && o.suit.of === d.scales ? o.suit : (o.suit = Object.assign({ of: d.scales }, S)); L.pattern = d.scales === 'gold' && d.look ? d.look.pattern : 0; return L; }
  /* its colours, and the light of its own fire and stripes */
  const selfish = d => { const K = SPK.kit, m = K && K.mate; if (d !== SPK.me && !(m && m.d === d)) return 0; const k = SPK.place !== 'bay' || (SPK.fly && SPK.fly.wet) ? 1 : clamp((SPK.sky && SPK.sky.dark) || 0, 0, 1); return (0.3 + 0.7 * k) * (1 - clamp(+d.hide || 0, 0, 1)); };
  function look(P, o, d, sheet) {
    gl.uniform1f(P.u('uSelf'), selfish(d));
    const L = suited(d, o), own = L ? dress(o, L) : null, T = own ? own.T : o.G.T, w = clamp(+d.warm || 0, 0, 1); gl.uniform4f(P.u('uFeat'), T.stripes || 0, T.stars || 0, T.shift || 0, o.baby ? 1 : 0); c3(P, 'uAcc', T.accent); if (T.stripes) { gl.uniform4fv(P.u('uFlash'), o.lamp.q); c3(P, 'uBlaze', SPK.gear ? SPK.gear.blaze(d) : SEALIGHT); } else gl.uniform4f(P.u('uFlash'), 0, 0, 0, 0);
    if (w > 0) { spot(d, d.warmAt || 'mouth', here); const k = d.warmAt ? .3 : 1.3, c = SPK.cam; gl.uniform4f(P.u('uWarm'), here.p[0] + here.f[0] * k - c[0], here.p[1] + here.f[1] * k - c[1], here.p[2] + here.f[2] * k - c[2], w * 9); c3(P, 'uWarmCol', d.warmColor || FIRE); } else gl.uniform4f(P.u('uWarm'), 0, 0, 0, 0);
    if (P.pat) { const n = own ? own.n : 0, z = SCALES[d.scales] || 0; gl.uniform4f(P.u('uScl'), z, z && SPK.gear ? SPK.gear.shine(d) : 0, 0, 0); if (n) { const a = sheet ? own.wpat : own.pat; gl.uniform4f(P.u('uPat'), a[0], a[1], a[2], n); c3(P, 'uPat2', sheet ? own.wpat2 : own.pat2); } else gl.uniform4f(P.u('uPat'), 0, 0, 0, 0); if (own && L.second) c3(P, 'uFin', T.accent); else gl.uniform3f(P.u('uFin'), -1, -1, -1); }
    if (sheet) { c3(P, 'uDeep', T.deep); c3(P, 'uGold', T.gold); c3(P, 'uEdge', T.membEdge); } else { c3(P, 'uBack', T.back); c3(P, 'uMid', T.mid); c3(P, 'uSide', T.side); c3(P, 'uBelly', T.belly); c3(P, 'uHorn', T.horn); c3(P, 'uHornTip', T.hornTip); c3(P, 'uEye', T.eye); c3(P, 'uEye2', T.eye2); const a = o.at; gl.uniform3f(P.u('uBlink'), a[16], a[21], a[24]); gl.uniform2f(P.u('uGaze'), a[22], a[23]); gl.uniform4f(P.u('uEyeK'), a[17], a[18], a[19], a[20]); }
  }
  const SEALIGHT = [.02, .90, .78], FIRE = [1.0, .42, .10], here = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] };
  const bodyOf = o => { gl.bindVertexArray(o.G.body.vao); gl.drawElements(gl.TRIANGLES, o.G.body.n, gl.UNSIGNED_SHORT, 0); }, skinOf = o => { gl.disable(gl.CULL_FACE); gl.bindVertexArray(o.sets[o.turn].v); gl.drawElements(gl.TRIANGLES, o.G.memb.n, gl.UNSIGNED_SHORT, 0); gl.enable(gl.CULL_FACE); };
  function draw(d) {
    let o = d.own; if (!o || !o.ever) { ready(d); o = d.own; }
    if (SPK.pass === 'shadow') { const h = clamp(+d.hide || 0, 0, 1), thin = h >= .02 && veiled[0] ? 1 : 0, S = thin ? veiled : prog; start(S[2], o, 0); if (thin) gl.uniform1f(S[2].u('uThin'), h * .62); bodyOf(o); start(S[3], o, 1); if (thin) gl.uniform1f(S[3].u('uThin'), h * .62); skinOf(o); if (d.mask || d.ribbon) wear(d, o, 1); gl.bindVertexArray(null); return; }
    const S = d.scales || (d.look && (+d.look.pattern > .5 || d.look.second)) ? deco : prog; if (S === deco) patterns(); start(S[0], o, 0); look(S[0], o, d, 0); bodyOf(o); start(S[1], o, 1); look(S[1], o, d, 1); skinOf(o); if (d.mask || d.ribbon) wear(d, o, 0); if (fresh) { fresh = false; if (lost.length) strays(); } gl.bindVertexArray(null);
  }
  /* one that is (partly) hidden: first only how far away it is, so that its inner parts do not show through each other, then its colours, with whatever is behind it shining through */
  function drawHidden(d) {
    let o = d.own; if (!o || !o.ever) { ready(d); o = d.own; } programs(true); const S = veiled, h = clamp(+d.hide || 0, 0, 1), fine = Math.max(1, (SPK.Q && SPK.Q.scale) || 1);
    gl.colorMask(false, false, false, false); start(S[2], o, 0); gl.uniform1f(S[2].u('uThin'), 0); bodyOf(o); start(S[3], o, 1); gl.uniform1f(S[3].u('uThin'), 0); skinOf(o); gl.colorMask(true, true, true, true);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-0.5, -1);
    start(S[0], o, 0); look(S[0], o, d, 0); gl.uniform2f(S[0].u('uHide'), h, fine); bodyOf(o); start(S[1], o, 1); look(S[1], o, d, 1); gl.uniform2f(S[1].u('uHide'), h, fine); skinOf(o);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 0); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  /* ================================================= masks and scarves =================================================
     The two captains wear them. Everything is made once for all: a big carved and painted mask of wood that sits round the face like the petals of a sunflower (the snout looks out, so its wearer can still talk), and a
     scarf: a roll of cloth round the neck, and two ends that stream behind */
  const MASKO = hp([0, .05, -.52]), VS_GEAR = VS_SKIN + `
uniform vec4 uF0, uF1, uF2; uniform float uFree; out vec3 vRp, vN; out vec2 vUv; out vec4 vA, vC;   // uFree: it flies through the air on its own, turned as uF0 to uF2 say
void main() {
  vUv = aUv; vA = aA; vC = vec4(floor(aC.x * 255.0 + 0.5), aC.yzw);
  if (vC.x > 1.5) {   // the end of a scarf: a smooth band through its places
    int b = ${NT * 3} + int(aB.x) * ${NODES * 2}, i = int(clamp(floor(aUv.x), 0.0, ${NODES - 2}.0)); float t = aUv.x - float(i); vec4 p1 = texelFetch(uBn, ivec2(b + i * 2, 0), 0), p2 = texelFetch(uBn, ivec2(b + i * 2 + 2, 0), 0), s1 = texelFetch(uBn, ivec2(b + i * 2 + 1, 0), 0), s2 = texelFetch(uBn, ivec2(b + i * 2 + 3, 0), 0);
    vec3 p0 = texelFetch(uBn, ivec2(b + max(i - 1, 0) * 2, 0), 0).xyz, p3 = texelFetch(uBn, ivec2(b + min(i + 2, ${NODES - 1}) * 2, 0), 0).xyz, m1 = (p2.xyz - p0) * 0.5, m2 = (p3 - p1.xyz) * 0.5, d = p2.xyz - p1.xyz, q2 = 3.0 * d - 2.0 * m1 - m2, q3 = m1 + m2 - 2.0 * d, side = normalize(mix(s1.xyz, s2.xyz, t) + 1e-5);
    vRp = p1.xyz + t * (m1 + t * (q2 + t * q3)) + side * (aUv.y * mix(p1.w, p2.w, t)) + uOrg; vN = cross(m1 + t * (2.0 * q2 + 3.0 * t * q3), side);
  } else if (uFree > 0.5) { vec4 p = vec4(aP, 1.0); vRp = vec3(dot(uF0, p), dot(uF1, p), dot(uF2, p)); vN = vec3(dot(uF0.xyz, aN), dot(uF1.xyz, aN), dot(uF2.xyz, aN)); } else { skin(); vRp = rp; vN = nw; }
  gl_Position = uVP * vec4(vRp, 1.0);
}`, FS_GEAR = `
in vec3 vRp, vN; in vec2 vUv; in vec4 vA, vC; out vec4 outColor; uniform vec3 uMain;   // vA: colour (as its root) and how much of it is the captain's own, vC: what it is made of, bare wood, shade
void main() {
  vec3 V = normalize(-vRp), N = normalize(vN), alb = mix(vA.rgb * vA.rgb, uMain, vA.w), c; float sh = shadowAt(vRp, N);
  if (vC.x > 0.5) {   // cloth: a pale border, light coming through
    if (dot(N, V) < 0.0) N = -N; float e = vC.x > 1.5 ? smoothstep(0.80, 0.86, abs(vUv.y)) : 0.0, z = vC.x > 1.5 ? smoothstep(0.05, 0.10, abs(vUv.x - ${NODES - 2}.15) - 0.13) : 1.0, w = fwidth(vUv.x) * 60.0, th = vnoise(vUv * vec2(5.0, 3.0));
    alb = mix(alb, vec3(0.86, 0.80, 0.66), max(e, 1.0 - z)) * (0.80 + 0.35 * th) * (1.0 - 0.14 * (1.0 - smoothstep(0.4, 1.2, w)) * (0.5 + 0.5 * sin(vUv.x * 150.0)));
    c = lit(alb, N, V, vRp, 0.92, 0.015, vC.z, sh); c += alb * uSunCol * (0.35 * max(dot(-N, uSun), 0.0) * mix(0.4, 1.0, sh));
  } else {   // wood: paint with the grain showing, rubbed off here and there
    float g = vnoise(vUv * vec2(3.0, 34.0)) * 0.6 + vnoise(vUv * vec2(7.0, 90.0)) * 0.4, chip = smoothstep(0.80, 0.85, vnoise(vUv * vec2(9.0, 38.0) + 3.0)) * 0.7; vec3 raw = vec3(0.26, 0.13, 0.055) * (0.55 + 0.9 * g);
    alb = mix(alb * (0.80 + 0.36 * g), raw, max(vC.y, chip * (1.0 - vC.y))); c = lit(alb, N, V, vRp, mix(0.42, 0.75, vC.y), 0.05, vC.z, sh);
  }
  outColor = vec4(finish(air(c, vRp)), 1.0);
}`;
  const OWN = { red: C('#d8201a'), blue: C('#1a63d8') }, ALIKE = { red: C('#c81a16'), blue: C('#1657c4'), gold: C('#e8a818'), green: C('#2a9a3c'), white: C('#e8e2d4') }, dyed = (list, c) => (typeof c === 'object' ? c : list[c] || list.red);   // (a colour of one's own [r, g, b] will do as well)
  let things = null, fresh = false; const lost = [];
  function gear() {
    if (things) return things; const CREAM = [.90, .82, .62], GOLD = [.98, .62, .10], INK = [.022, .018, .024], WOOD = [.30, .16, .07], root = c => c.map(Math.sqrt), ON = [MASK, 1], M = new Pile(), D = Math.PI / 180;
    /* flat pieces, each side with its own light, as cut with a knife. All places in head space; out: roughly which way it faces */
    const tri = (P, a, b, c, out, col, main, raw, ao, uv) => { let n = norm(cross(sub(b, a), sub(c, a))); if (dot(n, out) < 0) { [b, c] = [c, b]; n = mul(n, -1); } const N = hd(n), r = root(col), k = [a, b, c].map(p => P.add(hp(p), N, ON, uv ? uv(p) : [p[1] * 1.6 + p[2], p[0] * 1.6 + p[2] * .6], [r[0], r[1], r[2], main || 0], [0, raw || 0, ao === undefined ? 1 : ao, 0, 0, 0, 0, 0])); P.i.push(...k); };
    const poly = (P, q, out, ...o) => { for (let i = 1; i + 1 < q.length; i++) tri(P, q[0], q[i], q[i + 1], out, ...o); };
    const plank = (P, q, thick, out, col, main, uv, both) => { const back = q.map(p => add(p, thick)), m = q.reduce((a, b) => add(a, mul(b, 1 / q.length)), [0, 0, 0]); poly(P, q, out, col, main, 0, 1, uv); poly(P, back, mul(out, -1), both ? mul(col, .8) : WOOD, both ? main : 0, both ? .18 : 1, .85, uv); q.forEach((a, i) => { const j = (i + 1) % q.length, o = sub(mul(add(a, q[j]), .5), m); poly(P, [a, q[j], back[j], back[i]], o, mul(col, .7), main * .7, .3, .9, uv); }); };
    const button = (P, c, n, r, h, col, main) => { const s = norm(cross([0, 1, 0], n)), u = cross(n, s), m = 14, top = [], low = []; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2, d = add(mul(s, Math.cos(a) * r), mul(u, Math.sin(a) * r)); top.push(add(add(c, d), mul(n, h))); low.push(add(add(c, mul(d, 1.04)), mul(n, -.10))); } poly(P, top, n, col, main); for (let i = 0; i < m; i++) { const j = (i + 1) % m; poly(P, [top[i], top[j], low[j], low[i]], sub(add(top[i], top[j]), mul(add(c, mul(n, h)), 2)), mul(col, .8), main); } };
    /* the bowl round the snout: ten boards, two steps from the nose back to the rim */
    const RINGS = [[-.90, .205, .190, .010], [-.66, .425, .415, .035], [-.24, .620, .640, .060]], at = (r, a) => { const [z, x, y, c] = RINGS[r]; return [Math.sin(a) * x, c + Math.cos(a) * y, z + (r === 2 ? .12 * (1 - Math.cos(a)) * .5 : 0)]; }, n = 10, A = i => (-116 + 232 * i / n) * D, inside = p => [p[0] * .87, .03 + (p[1] - .03) * .87, p[2] + .055];
    for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), m = (a + b) / 2, out = [Math.sin(m), Math.cos(m), -.6]; for (let r = 0; r < 2; r++) { const q = [at(r, a), at(r, b), at(r + 1, b), at(r + 1, a)]; poly(M, q, out, r ? [.8, .1, .1] : [.5, .1, .1], 1, 0, 1); poly(M, q.map(inside), mul(out, -1), WOOD, 0, 1, .45); }
      const e = [at(2, a), at(2, b)]; poly(M, [e[0], e[1], inside(e[1]), inside(e[0])], [0, 0, 1], WOOD, 0, 1, .9);
      { const f = norm(cross(sub(at(2, a), at(1, a)), sub(at(1, b), at(1, a)))), g = dot(f, out) < 0 ? mul(f, -1) : f, l = mix(at(1, a), at(1, b), .5), h = mul(g, .012); tri(M, add(at(2, a), h), add(at(2, b), h), add(mix(l, mix(at(2, a), at(2, b), .5), .42), h), out, i % 2 ? CREAM : GOLD, 0); } }   // (a row of pale and golden teeth along the rim)
    for (const a of [A(0), A(n)]) for (let r = 0; r < 2; r++) poly(M, [at(r, a), at(r + 1, a), inside(at(r + 1, a)), inside(at(r, a))], [Math.sin(a) * .2, -1, 0], WOOD, 0, 1, .8);
    { const pts = [], rr = []; for (let i = 0; i <= 14; i++) { pts.push(hp(add(at(0, (-122 + 244 * i / 14) * D), [0, 0, -.01]))); rr.push([.045, .045]); } const g = root(GOLD); tube(M, pts, rr, hd([0, 0, 1]), 7, ON, { mat: 0, a: () => [g[0], g[1], g[2], 0], uv: (t, a) => [t * 6, a], h: 1 }); }
    /* the rays round it: long ones on top, short ones at the cheeks */
    for (let i = 0; i < 9; i++) { const a = (-104 + 26 * i) * D, k = Math.cos(a), l = i === 4 ? .84 : lerp(.36, .66, (k + .25) / 1.25), w = lerp(.105, .15, (k + .25) / 1.25), c = at(2, a), o = norm([Math.sin(a), Math.cos(a), .22]), s = [Math.cos(a), -Math.sin(a), 0], b = add(c, mul(o, -.07)), at2 = (x, y) => add(add(b, mul(o, y)), mul(s, x)); plank(M, [at2(-w * .62, 0), at2(-w, l * .48), at2(-w * .55, l * .82), at2(0, l), at2(w * .55, l * .82), at2(w, l * .48), at2(w * .62, 0)], [0, 0, .045], [0, 0, -1], i % 2 ? CREAM : [.8, .1, .1], i % 2 ? 0 : 1, p => [dot(p, o) * 1.4 + i, dot(p, s) * 2.2], 1);   // (painted on both sides: whoever chases a captain sees which one it is)
      const y0 = l * .30; poly(M, [at2(-w * .34, y0), at2(0, l * .74), at2(w * .34, y0), at2(0, l * .14)].map(p => add(p, [0, 0, -.012])), [0, 0, -1], i % 2 ? [.8, .1, .1] : GOLD, i % 2 ? 1 : 0); }
    /* two staring eyes, a little crossed, and very cross brows */
    for (const sd of [1, -1]) { const a = 41 * D * sd, p = [Math.sin(a) * .435, .035 + Math.cos(a) * .425, -.655], q = norm([Math.sin(a) * .74, Math.cos(a) * .62, -.86]), s = norm(cross([0, 1, 0], q)), u = cross(q, s), i = -sd * (s[0] > 0 ? 1 : -1); button(M, p, q, .215, .035, INK, 0); button(M, p, q, .178, .055, [.95, .93, .86], 0); button(M, add(p, add(mul(s, i * .050), mul(u, -.030))), q, .078, .068, INK, 0); button(M, add(p, add(mul(s, i * .078), mul(u, .005))), q, .020, .078, [.95, .95, .95], 0);
      const e = (x, y, h) => add(add(p, add(mul(s, i * x), mul(u, y))), mul(q, h)); plank(M, [e(.25, .035, .13), e(.23, .125, .13), e(-.10, .285, .12), e(-.27, .315, .10), e(-.23, .195, .10)], mul(q, -.10), q, INK, 0); }
    /* tusks at the corners of the mouth */
    for (const sd of [1, -1]) { const g = root([.88, .82, .66]); spike(M, hp([sd * .19, -.075, -.86]), hd(norm([sd * .75, -.10, -.60])), hd([sd * .10, .95, -.10]), .34, [.050, .050], [0, 0, 1], 7, 7, ON, { mat: 0, a: () => [g[0], g[1], g[2], 0], uv: (t, a) => [t * 2, a], h: 1, pow: .6 }); }
    /* the strap round the back of the head, tied in a big bow: whoever wants to loosen it aims at that */
    { const pts = [], rr = [], g = root([.20, .10, .045]), y = root(GOLD), k = (p, r, col, side) => tube(M, p.map(hp), p.map((_, i) => typeof r === 'function' ? r(i / (p.length - 1)) : r), side || hd([0, 1, 0]), 6, ON, { mat: 0, a: () => [col[0], col[1], col[2], 0], uv: (t, a) => [t * 3, a], h: 1, li: .2 }); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; pts.push([Math.cos(a) * .60, .075 + .03 * Math.sin(a), -.18 + .43 * Math.sin(a)]); } k(pts, [.020, .055], g);
      for (const sd of [1, -1]) { const l = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; l.push([sd * (.23 - .23 * Math.cos(a)), .125 + .125 * Math.sin(a) + .05 * (1 - Math.cos(a)), .29 + .07 * Math.sin(a / 2)]); } k(l, [.022, .078], y); k([[0, .11, .28], [sd * .07, -.02, .34], [sd * .16, -.18, .37], [sd * .22, -.36, .35]], t => [.018, .070 * (1 + .5 * t)], y); } button(M, [0, .12, .28], [0, 0, 1], .075, .075, GOLD, 0); }
    /* the scarf: two turns round the neck, a knot, and its two ends. For a thick neck and for a slim one */
    const scarf = bulk => { const P = new Pile(), SP = makeSpine(bulk ? { bulk: 1 } : {}), m = 18, own = [1, 0, 0, 1]; for (const [r0, tilt, fat] of [[6.05, .34, .098], [6.75, -.26, .088]]) { const pts = [], ws = [], rr = []; for (let i = 0; i <= m; i++) { const a = i / m * Math.PI * 2, r = r0 + tilt * Math.cos(a + .5), q = SP.at(r), e = Math.cos(a); pts.push(add(q.c, add([Math.sin(a) * (q.w + .030), 0, 0], mul(q.up, e * ((e > 0 ? q.u : q.d) + .030))))); ws.push(spineW(r)); rr.push([fat * (1 + .10 * Math.sin(a * 3)), fat * .72]); } const q = SP.at(r0); tube(P, pts, rr, q.tan, 7, i => ws[i], { mat: 1, a: () => own, uv: (t, a) => [t * 6, a * 3 - 1.5], h: 1 }); }
      const q = SP.at(6.4), k = add(q.c, add([-(q.w + .07) * .36, 0, 0], mul(q.up, (q.u + .07) * .97))), w = spineW(6.4); spike(P, add(k, mul(q.tan, -.10)), norm(add(q.tan, mul(q.up, .2))), [0, 0, 0], .26, [.12, .10], [1, 0, 0], 7, 5, w, { mat: 1, a: () => own, pow: .35, uv: (t, a) => [t, a], h: 1 });
      const L = (NODES - 1) * 3; for (let e = 0; e < 2; e++) { const k0 = P.k; for (let i = 0; i <= L; i++) for (let j = 0; j < 3; j++) { const x = j - 1, u = i / L * (NODES - 1); P.add([0, 0, 0], [0, 1, 0], [e, 1], [i === L ? (x ? u : u - .75) : Math.min(u, x ? 9 : NODES - 1.75), x], own, [2, 0, 1, 0, 0, 0, 0, 0]); } for (let i = 0; i < L; i++) for (let j = 0; j < 2; j++) { const a = k0 + i * 3 + j; P.i.push(a, a + 3, a + 4, a, a + 4, a + 1); } }
      const G = toGpu(P); G.knot = k; G.w = w; return G; };
    /* (the ends of a scarf ride on no bone: where one says which bone, theirs says which end) */
    const g0 = SPK.program(VS_GEAR, FS_GEAR), g1 = SPK.program(VS_GEAR, 'in vec3 vRp; out vec4 outColor; void main() { outColor = vec4(1.0); }'); return things = { P: [g0, g1], mask: toGpu(M), scarf: [scarf(0), scarf(1)] };
  }
  function wear(d, o, shadow) {
    const g = gear(), P = g.P[shadow]; start(P, o, 0); gl.uniform1f(P.u('uFree'), 0); const one = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
    if (d.mask) { if (!shadow) c3(P, 'uMain', dyed(OWN, d.mask)); one(g.mask); } if (d.ribbon) { if (!shadow) c3(P, 'uMain', dyed(ALIKE, d.ribbon)); gl.disable(gl.CULL_FACE); one(g.scarf[o.G.T.bulk ? 1 : 0]); gl.enable(gl.CULL_FACE); }
  }
  /* the two ends of a scarf. Each is a row of places a hand's breadth apart: the first is tied to the knot, every other one goes on as it went, is held back by the air and pulled down by its weight, and may not be further from its neighbour than the cloth allows. So
     it streams behind in flight, flutters, and hangs down over the shoulder when its wearer stands still */
  const LONG = [.53, .40], kn = [0, 0, 0], ax = [0, 0, 0], sideway = [0, 0, 0], fw = [0, 0, 0], upw = [0, 0, 0], spine0 = [0, 0, 0], spine1 = [0, 0, 0], DOWN = [0, -1, 0];
  function stream(o) {
    const G = o.G, R = o.root, sc = o.v[17] || 1, S = things.scarf[G.T.bulk ? 1 : 0], fl = o.flow || (o.flow = { x: new Float64Array(NODES * 6), y: new Float64Array(NODES * 6), when: -99, at: new Float64Array(3) }), dt0 = SPK.time - fl.when, X = fl.x, Y = fl.y, V = o.v, m = o.m, t = SPK.time;
    kn[0] = kn[1] = kn[2] = 0; for (let i = 0; i < S.w.length; i += 2) carryTo(o, S.w[i], S.knot, null, 0, 1, S.w[i + 1], kn); for (let c = 0; c < 3; c++) { kn[c] += V[c]; sideway[c] = R[c * 4] / sc; upw[c] = R[c * 4 + 1] / sc; fw[c] = -R[c * 4 + 2] / sc; spine0[c] = spine1[c] = V[c]; } carryTo(o, BI.chest, BACK0, null, 0, 1, 1, spine0); carryTo(o, BI.pel, BACK1, null, 0, 1, 1, spine1);
    const far = Math.hypot(kn[0] - fl.at[0], kn[1] - fl.at[1], kn[2] - fl.at[2]), anew = !(dt0 >= 0 && dt0 < .6) || far > 9, sp = dt0 > 0 && !anew ? far / dt0 : 0; fl.speed = lerp(fl.speed || 0, sp, anew ? 1 : clamp(dt0 * 6, 0, 1)); fl.when = t; for (let c = 0; c < 3; c++) fl.at[c] = kn[c];
    const steps = anew ? 60 : dt0 > .034 ? 2 : 1, dt = anew ? .03 : Math.min(dt0, .1) / steps, ux = spine1[0] - spine0[0], uy = spine1[1] - spine0[1], uz = spine1[2] - spine0[2], uu = ux * ux + uy * uy + uz * uz || 1, girth = (G.T.bulk ? 1.15 : 1) * sc; if (dt > 0) for (let q = 0; q < steps; q++) for (let e = 0; e < 2; e++) {
      const b = e * NODES * 3, L = LONG[e] * sc; if (anew && !q) for (let i = 0; i < NODES; i++) { X[b + i * 3] = Y[b + i * 3] = kn[0] - sideway[0] * i * L * .5 - fw[0] * i * L * .3; X[b + i * 3 + 1] = Y[b + i * 3 + 1] = kn[1] - i * L * .7; X[b + i * 3 + 2] = Y[b + i * 3 + 2] = kn[2] - sideway[2] * i * L * .5 - fw[2] * i * L * .3; } for (let c = 0; c < 3; c++) X[b + c] = Y[b + c] = kn[c];
      const hold = Math.exp(-dt * 3.2), blow = Math.min(fl.speed, 26) * .55 + .25;
      for (let i = 1; i < NODES; i++) {   // on as it went, held back by the air, fluttering, falling
        const k = b + i * 3, w = blow * dt * dt * (1.5 + i * .75), f = Math.sin(t * (8.5 + e * 1.7) - i * .95 + e * 2) * w, g = Math.sin(t * 5.3 - i * .7 + e) * w * .8, x = X[k], y = X[k + 1], z = X[k + 2]; X[k] += (x - Y[k]) * hold + sideway[0] * g + upw[0] * f; X[k + 1] += (y - Y[k + 1]) * hold + sideway[1] * g + upw[1] * f - 6.5 * dt * dt; X[k + 2] += (z - Y[k + 2]) * hold + sideway[2] * g + upw[2] * f; Y[k] = x; Y[k + 1] = y; Y[k + 2] = z; }
      for (let n = 0; n < 5; n++) for (let i = 1; i < NODES; i++) {   // as long as the cloth is, without sharp bends, and not through the back
        const k = b + i * 3; if (i > 1) for (let c = 0; c < 3; c++) X[k + c] += (2 * X[k - 3 + c] - X[k - 6 + c] - X[k + c]) * .05;
        let x = X[k] - X[k - 3], y = X[k + 1] - X[k - 2], z = X[k + 2] - X[k - 1]; const l = Math.sqrt(x * x + y * y + z * z) || 1, h = (l - L) / l * (i > 1 ? .5 : 1); if (i > 1) { X[k - 3] += x * h; X[k - 2] += y * h; X[k - 1] += z * h; } X[k] -= x * h; X[k + 1] -= y * h; X[k + 2] -= z * h;
        x = X[k] - spine0[0]; y = X[k + 1] - spine0[1]; z = X[k + 2] - spine0[2]; const a = clamp((x * ux + y * uy + z * uz) / uu, -.25, 1), r = (.70 - .16 * a) * girth; x -= ux * a; y -= uy * a; z -= uz * a; const m = Math.sqrt(x * x + y * y + z * z) || 1; if (m < r) { const j = (r - m) / m; X[k] += x * j; X[k + 1] += y * j; X[k + 2] += z * j; }
        if (V[9] < .5 && X[k + 1] < V[1] + .05) X[k + 1] = V[1] + .05; }
    }
    for (let e = 0; e < 2; e++) for (let i = 0; i < NODES; i++) {   // handed over with the bones: where, how wide, and which way it is wide
      const b = e * NODES * 3 + i * 3, a = e * NODES * 3 + Math.max(i - 1, 0) * 3, c = e * NODES * 3 + Math.min(i + 1, NODES - 1) * 3, at = (NT * 3 + e * NODES * 2 + i * 2) * 4; let tx = X[c] - X[a], ty = X[c + 1] - X[a + 1], tz = X[c + 2] - X[a + 2]; const l = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= l; ty *= l; tz *= l;
      const h = Math.abs(tx * upw[0] + ty * upw[1] + tz * upw[2]), tw = Math.sin(t * 2.3 - i * .55 + e * 1.8) * .55 * Math.min(1, i * .3); let x = sideway[0] * (1 - h) + fw[0] * h, y = sideway[1] * (1 - h) + fw[1] * h, z = sideway[2] * (1 - h) + fw[2] * h; const d = x * tx + y * ty + z * tz; x -= tx * d; y -= ty * d; z -= tz * d; const n = 1 / (Math.sqrt(x * x + y * y + z * z) || 1), s = Math.sin(tw) * n, k = Math.cos(tw) * n;
      m[at] = X[b] - V[0]; m[at + 1] = X[b + 1] - V[1]; m[at + 2] = X[b + 2] - V[2]; m[at + 3] = (i ? .20 - .02 * e : .09) * sc; m[at + 4] = x * k + (ty * z - tz * y) * s; m[at + 5] = y * k + (tz * x - tx * z) * s; m[at + 6] = z * k + (tx * y - ty * x) * s; m[at + 7] = 1;
    }
  }
  const BACK0 = [0, 1.98, -.60], BACK1 = [0, 1.90, 1.60];
  /* the mask comes off and spins away through the air, on its own: it is drawn until it is gone, whoever wore it */
  function toss(d) {
    if (!d.mask) return null; const o = posed(d), c = d.mask, g = gear(), F = o.flow, b = MASK * 12, m = new Float64Array(9), p = [0, 0, 0]; for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) m[r * 3 + k] = o.m[b + r * 4 + k]; p[r] = o.m[b + r * 4] * MASKO[0] + o.m[b + r * 4 + 1] * MASKO[1] + o.m[b + r * 4 + 2] * MASKO[2] + o.m[b + r * 4 + 3] + o.v[r]; }
    const R = o.root, sc = o.v[17] || 1, side = Math.sin(o.v[13] * 7 + o.v[0]) > 0 ? 1 : -1, v = [0, 1, 2].map(r => (o.go ? o.go[r] : 0) * .75 + (R[r * 4] * side * 3.4 + R[r * 4 + 1] * 7.6 + R[r * 4 + 2] * 1.4) / sc), a = norm([0, 1, 2].map(r => R[r * 4] / sc + .5 * side * R[r * 4 + 2] / sc + .3 * R[r * 4 + 1] / sc)); d.mask = null; d.loose = 0; if (lost.length > 5) lost.shift(); lost.push({ m, p, v, a, t: SPK.time, col: c, sc }); return lost[lost.length - 1];
  }
  const AWAY = 6, turn9 = new Float64Array(9), rows = new Float64Array(12);
  /* where a lost mask is t seconds later: thrown up a little, tumbling, slower and slower through the air, then down like a big leaf; at the very end it gets small and is gone */
  function whirl(L, t) {
    const k = .9, e = (1 - Math.exp(-k * t)) / k, w = 5.5 * t - .25 * t * t, s = Math.sin(w), c = Math.cos(w), q = 1 - c, a = L.a, M = turn9, z = t > AWAY - .5 ? (AWAY - t) * 2 : 1;
    M[0] = q * a[0] * a[0] + c; M[1] = q * a[0] * a[1] - s * a[2]; M[2] = q * a[0] * a[2] + s * a[1]; M[3] = q * a[0] * a[1] + s * a[2]; M[4] = q * a[1] * a[1] + c; M[5] = q * a[1] * a[2] - s * a[0]; M[6] = q * a[0] * a[2] - s * a[1]; M[7] = q * a[1] * a[2] + s * a[0]; M[8] = q * a[2] * a[2] + c;
    for (let r = 0; r < 3; r++) { const A = M[r * 3], B = M[r * 3 + 1], D = M[r * 3 + 2], x = (A * L.m[0] + B * L.m[3] + D * L.m[6]) * z, y = (A * L.m[1] + B * L.m[4] + D * L.m[7]) * z, u = (A * L.m[2] + B * L.m[5] + D * L.m[8]) * z; rows[r * 4] = x; rows[r * 4 + 1] = y; rows[r * 4 + 2] = u; rows[r * 4 + 3] = L.p[r] + L.v[r] * e + (r === 0 ? Math.sin(t * 2.1) : r === 2 ? Math.cos(t * 1.7) - 1 : 0) * .5 * Math.min(1, t * .6) - (r === 1 ? 6.5 * (t - e) / k : 0) - x * MASKO[0] - y * MASKO[1] - u * MASKO[2]; }
    return rows;
  }
  function strays() {
    for (let i = lost.length - 1; i >= 0; i--) {
      const L = lost[i], t = SPK.time - L.t; if (!(t >= 0 && t < AWAY)) { lost.splice(i, 1); continue; } const g = gear(), P = g.P[0], F = whirl(L, t), c = SPK.cam;
      SPK.use(P); gl.uniform1f(P.u('uFree'), 1); gl.uniform1i(P.u('uBn'), 14); c3(P, 'uMain', dyed(OWN, L.col)); gl.uniform4f(P.u('uF0'), F[0], F[1], F[2], F[3] - c[0]); gl.uniform4f(P.u('uF1'), F[4], F[5], F[6], F[7] - c[1]); gl.uniform4f(P.u('uF2'), F[8], F[9], F[10], F[11] - c[2]);
      gl.bindVertexArray(g.mask.vao); gl.drawElements(gl.TRIANGLES, g.mask.n, gl.UNSIGNED_SHORT, 0);
    }
  }

  /* ---- exact places on a dragon, found once for each body (in the shape it was modelled in). Each is a spot on a bone, or two whose middle counts ---- */
  function places(G, SP, tb) {
    const P = new Pile(), f = FOOT.f, hook = [.46, 1.025, -.155], ground = [.52, .12, -.72], z = [0, 0, 0, 0], to = BI.to, r = 10.3, q = SP.at(r); P.add(ground, [0, 1, 0], W({ [f.b1]: 1 }), [0, 0], z, [0, 0, 0, 0, 0, 0, 0, 0]); tuckTo(P, 0, tb, hook, [0, 1, 0]);   // (the claws: tucked, the front toes close into a hook, and a stick lies in it)
    const seat = add(q.c, mul(q.up, q.u - .035)), ahead = mul(q.tan, -1), out = hd([0, -.02, -1]), up = hd([0, 1, 0]);
    G.spots = { mouth: { b: BI.head, p: hp([0, -.100, -1.215]), b2: BI.jaw, p2: hp([0, -.106, -1.205]), f: out, u: up }, head: { b: BI.head, p: hp([0, .190, -.53]), f: hd([0, 0, -1]), u: up }, back: { b: BI.chest, p: seat, f: ahead, u: q.up }, knot: { b: BI.head, p: hp([0, .12, .32]), f: hd([0, 0, -1]), u: up }, claws: { b: to, p: ground, b2: to + SIDE.length, p2: [-ground[0], ground[1], ground[2]], d: P.d.slice(0, 3), on: BI.chest, f: [0, 0, -1], u: [0, 1, 0] } };
  }
  /* where such a place is in the world right now: p the place, f forwards (at the mouth: the way the breath comes out), u up; all of them [x, y, z]. r: an earlier answer to be used again */
  function spot(d, name, r) {
    const o = posed(d), q = r || { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, S = o.G.spots[name] || o.G.spots.back, two = S.b2 !== undefined; q.p[0] = q.p[1] = q.p[2] = q.f[0] = q.f[1] = q.f[2] = 0;
    const t = S.d ? o.tuck : 0; carryTo(o, S.b, S.p, S.d, t, 1, two ? .5 : 1, q.p); if (two) carryTo(o, S.b2, S.p2, S.d, S.d ? -t : 0, 1, .5, q.p); q.p[0] += o.v[0]; q.p[1] += o.v[1]; q.p[2] += o.v[2];
    const b = S.on === undefined ? S.b : S.on; carryTo(o, b, S.f, null, 0, 0, 1, q.f); if (two && !S.d) carryTo(o, S.b2, S.f, null, 0, 0, 1, q.f); unit(q.f); q.u[0] = q.u[1] = q.u[2] = 0; carryTo(o, b, S.u, null, 0, 0, 1, q.u); unit(q.u); return q;
  }
  /* adds to `to` where bone i carries the spot p (w = 1) or the direction p (w = 0), k times. d: how far it moves when the legs are tucked by t (t below 0: the same on the other side) */
  function carryTo(o, i, p, d, t, w, k, to) {
    const K = o.K, R = o.root, j = i * 12, a = Math.abs(t), x = p[0] + (d ? d[0] * t : 0), y = p[1] + (d ? d[1] * a : 0), z = p[2] + (d ? d[2] * a : 0), X = K[j] * x + K[j + 1] * y + K[j + 2] * z + K[j + 3] * w, Y = K[j + 4] * x + K[j + 5] * y + K[j + 6] * z + K[j + 7] * w, Z = K[j + 8] * x + K[j + 9] * y + K[j + 10] * z + K[j + 11] * w;
    for (let c = 0; c < 3; c++) to[c] += k * (R[c * 4] * X + R[c * 4 + 1] * Y + R[c * 4 + 2] * Z + R[c * 4 + 3] * w);
  }
  const unit = v => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; };
  function drop(d) { const o = d.own; if (!o) return; for (const t of o.tex || []) gl.deleteTexture(t); for (const s of o.sets || []) { gl.deleteVertexArray(s.v); gl.deleteBuffer(s.b); } d.own = null; }
  function prepare(tribe, kind) { get(tribe, kind); if (kind && (kind.gear || kind.mask || kind.ribbon)) gear(); if ((TRIBES[tribe] || TRIBES.sky).shift) programs(true); if (!(kind && kind.light) || kind.look) patterns(); }   // (your own dragon may have colours and a pattern of its own)
  /* for the tests: the numbers of one pose */
  const trial = {}; function pose(tribe, s, kind) { const G = get(tribe, kind), key = tribe + (kind && kind.light ? 1 : 0) + (kind && kind.baby ? 1 : 0), o = trial[key] || (trial[key] = numbers(G)); take(o, s || {}); feel(o, s || {}, 1); if (o.moved) { bones(o); stretch(o); o.moved = false; } return o; }
  SPK.dragon = { TRIBES, MOODS: ['calm'].concat(Object.keys(MOODS)), PATTERNS: ['plain', 'stripes', 'spots', 'freckles', 'flames', 'stars'], still(on) { still = on; }, make, prepare, ready, draw, drawHidden, spot, drop, toss, pose, info(tribe, kind) { const G = get(tribe, kind); return { tris: G.tris, body: G.bodyTris, memb: G.membTris, points: G.points, skinPoints: G.skin.n, draws: 2, buildMs: G.buildMs, shaderMs: G.shaderMs }; } };
})();
