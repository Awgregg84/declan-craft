/* ===== The Smudges: little balls of cold soot with two enormous eyes. They are never bad, they are COLD.
   One shape, made here while the page loads, drawn for all of them in one call (two when some are far away). The script knows where a Smudge is, what it feels and what it looks at;
   cheeks, lids, hair and paws are moved by the graphics chip. Feet at (x, y, z), size = how wide the ball is, yaw 0 looks along -z.
     const s = SPK.smudges.add({ x, y, z, yaw, size, mood, ember, look: [x, y, z] })          all of these may be changed at any time; faces follow softly
     hop(s, x, y, z, secs, high, then)   fling(s, vx, vy, vz, then)   sneeze(s, atTheTschi)   say(name, s or [x, y, z], n)   ride(s, dragon)   unride(s)   home(true / false) ===== */
(function () {
  'use strict';
  const SPK = window.SPK, PI = Math.PI, TAU = PI * 2, SEA = 28.875, list = [], ROOM = 48, PER = 36, sm = SPK.smudges = { list, stats: { draws: 0, tris: 0, near: 0, far: 0 }, TSCHI: 1.12 };   // (TSCHI: so many seconds after sneeze() the sneeze itself comes)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turnTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  let dice = 77012347; const rnd = () => { dice ^= dice << 13; dice ^= dice >>> 17; dice ^= dice << 5; return (dice >>> 0) / 4294967296; }, any = (a, b) => a + (b - a) * rnd();
  const S = () => SPK.fly.s, floor = (x, z) => SPK.fly.floor(x, z), burst = (k, at, o) => { if (SPK.fx && SPK.fx.burst) SPK.fx.burst(k, at, o); };

  /* ================================================= the shape =================================================
     Parts: 0 ball, 1 fluff on it, 2 eyes, 3 brows, 4 hair, 5 arms and paws, 6 feet, 7 icicles. Everything on the ball is measured from its middle, so that the ball can swell without the face growing with it */
  const BODY = 0, FLUFF = 1, EYE = 2, BROW = 3, HAIR = 4, ARM = 5, FOOT = 6, ICE = 7, R = [0.485, 0.435, 0.455], MID = 0.49;
  const skin = (x, y, z) => { const w = 1 - 0.09 * y - 0.05 * y * y; return [x * R[0] * w, y * R[1], z * R[2] * w]; };   // (a little like a pear: wider below, so that it sits)
  function mould(fine) {
    const P = [], I = []; let n = 0;
    const pt = (p, q, k, a, b, c, A, w) => { const l = Math.hypot(q[0], q[1], q[2]) || 1; P.push(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, k, a || 0, b || 0, c || 0, A ? A[0] : 0, A ? A[1] : 0, A ? A[2] : 0, w || 0); return n++; };
    /* a ball of rings; f(x, y, z on the round ball) gives the corner */
    const ball = (nu, nv, f) => { const b = n; for (let j = 0; j <= nv; j++) { const t = j / nv * PI, y = Math.cos(t), r = Math.sin(t); for (let i = 0; i <= nu; i++) { const a = i / nu * TAU; f(r * Math.sin(a), y, -r * Math.cos(a)); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; if (j) I.push(a, a + 1, c); if (j < nv - 1) I.push(a + 1, c + 1, c); } };
    ball(fine ? 24 : 14, fine ? 15 : 10, (x, y, z) => pt(skin(x, y, z), [x / R[0], y / R[1], z / R[2]], BODY));
    /* fluff: little locks that stand off a bit and point downwards. They have the light of the ball under them, so only the outline shows them. None in the face */
    const N = fine ? 190 : 64; for (let i = 0; i < N; i++) {
      const y = 1 - (i + 0.5) / N * 1.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963, x = r * Math.sin(a), z = -r * Math.cos(a); if (z < -0.28 && Math.abs(x) < 0.80 && y > -0.72 && y < 0.62) continue;
      const side = Math.abs(x) > 0.6 && y < 0.1 ? 1.45 : 1, big = (fine ? 1 : 1.5) * side * any(0.75, 1.25), o = skin(x, y, z), d = [x, y, z], t0 = [z, 0, -x], tl = Math.hypot(t0[0], t0[2]) || 1, t = [t0[0] / tl, 0, t0[2] / tl], u = [d[1] * t[2], d[2] * t[0] - d[0] * t[2], -d[1] * t[0]], w = 0.044 * big, h = 0.062 * big, twist = any(-0.6, 0.6), c = [];
      for (let k = 0; k < 3; k++) { const q = k / 3 * TAU + twist, e = Math.cos(q) * w, f = Math.sin(q) * w; c.push(pt([o[0] * 0.965 + t[0] * e + u[0] * f, o[1] * 0.965 + u[1] * f, o[2] * 0.965 + t[2] * e + u[2] * f], d, FLUFF, 0, i)); }
      const dn = Math.abs(u[1]) > 0.01 ? -Math.sign(u[1]) * 0.6 : 0, tip = pt([o[0] + d[0] * h + (t[0] * twist * 0.7 + u[0] * dn) * h, o[1] + d[1] * h + u[1] * dn * h, o[2] + d[2] * h + (t[2] * twist * 0.7 + u[2] * dn) * h], d, FLUFF, 1, i); for (let k = 0; k < 3; k++) I.push(c[k], c[(k + 1) % 3], tip);
    }
    /* eyes: two deep bowls, close together, turned a little outwards and upwards. What is painted on them goes by (a, b) = the place on the round disc, 1 at its rim */
    for (const s of [-1, 1]) { const A = [s * 0.163, 0.088, -0.405], rx = 0.172, ry = 0.205, nr = fine ? 4 : 2, na = fine ? 22 : 11, cy = Math.cos(0.30), sy = Math.sin(0.30) * s, b = n; for (let j = 0; j <= nr + 1; j++) for (let i = 0; i <= na; i++) { const r = Math.min(1, j / nr), a = i / na * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r, up = Math.sqrt(Math.max(0, 1 - r * r)), z = j > nr ? 0.16 : -0.125 * up, x = u * rx * (j > nr ? 0.85 : 1), y = v * ry * (j > nr ? 0.85 : 1), nx = u * 0.9, ny = v * 0.8, nz = -0.35 - 0.65 * up; pt([A[0] + x * cy - z * sy, A[1] + y - z * 0.08, A[2] + x * sy + z * cy], [nx * cy - nz * sy, ny, nx * sy + nz * cy], EYE, u, v, s, A, r); } const q = na + 1; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const a = b + j * q + i, c = a + q; if (j) I.push(a, a + 1, c); I.push(a + 1, c + 1, c); } }
    /* brows: two soft little sausages, the colour of dust */
    for (const s of [-1, 1]) { const A = [s * 0.165, 0.345, -0.300]; ball(fine ? 7 : 5, fine ? 4 : 3, (x, y, z) => pt([A[0] + x * 0.088, A[1] + y * 0.026 - 0.018 * x * x, A[2] + z * 0.030 + 0.030 * x * x], [x / 3, y, z], BROW, x * s, 0, s, A)); }
    /* hair like a wisp of smoke: 1 one tuft (three locks that curl over), 2 and 3 the two tufts of the other one. a: how high up the lock, b: which tuft */
    const lock = (A, w, long, lean, curl, thick, side) => { const m = fine ? 8 : 5, k = fine ? 4 : 3, b = n; let x = A[0], y = A[1], a = lean; for (let j = 0; j <= m; j++) { const h = j / m, step = long / m * (1.25 - 0.62 * h), r = thick * (j === m ? 0.04 : (0.62 + 1.05 * Math.sin(Math.min(1, h * 1.25 + 0.12) * PI)) * (1 - 0.62 * h)), c = Math.cos(a), n_ = Math.sin(a); for (let i = 0; i < k; i++) { const q = i / k * TAU, e = Math.cos(q), f = Math.sin(q); pt([x + e * r * c, y - e * r * n_, A[2] + f * r * 0.85 + side * h * h * 0.10], [e * c, -e * n_ + 0.15, f], HAIR, h, w, 0, A, A[0] * 9 + side); } x += n_ * step; y += c * step; a += curl / m * (0.35 + 1.5 * h); } for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const a = b + j * k + i, c = b + j * k + (i + 1) % k; I.push(a, a + k, c, c, a + k, c + k); } return [x, y - 0.01, A[2] + side * 0.1]; };
    const wisp = lock([0.03, 0.385, -0.05], 1, 0.80, -0.50, 4.6, 0.062, 0); lock([-0.03, 0.385, 0.0], 1, 0.62, -0.30, 3.6, 0.052, 0.7); lock([-0.055, 0.38, -0.03], 1, 0.44, -0.62, -2.6, 0.044, -0.3); lock([0.07, 0.38, 0.02], 1, 0.30, 0.50, 2.2, 0.040, 0.4);
    for (const s of [-1, 1]) { lock([s * 0.13, 0.37, -0.03], s < 0 ? 2 : 3, 0.62, -s * 0.05, s * 4.0, 0.056, 0); lock([s * 0.15, 0.36, 0.02], s < 0 ? 2 : 3, 0.40, s * 0.10, s * 2.8, 0.044, 0.5); }
    /* arms: a short soft tube from the shoulder to the paw, wherever the script holds it (a: how far along), and the paw: a mitten with a thumb */
    for (const s of [-1, 1]) {
      const A = [s * 0.36, -0.09, -0.20], k = fine ? 6 : 4, m = fine ? 3 : 2, b = n; for (let j = 0; j <= m; j++) for (let i = 0; i < k; i++) { const a = i / k * TAU, t = j / m, r = 0.050 - 0.008 * t; pt([Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a), Math.sin(a), 0], ARM, t, 0, s, A); } for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const a = b + j * k + i, c = b + j * k + (i + 1) % k; I.push(a, c, a + k, c, c + k, a + k); }
      ball(fine ? 8 : 6, fine ? 5 : 4, (x, y, z) => pt([x * 0.082, y * 0.070, z * 0.082], [x, y, z], ARM, 1, 1, s, A)); if (fine) { ball(5, 3, (x, y, z) => pt([x * 0.030 - s * 0.064, y * 0.034 + 0.042, z * 0.032 - 0.02], [x, y, z], ARM, 1, 1, s, A)); }
      const F = [s * 0.185, 0, -0.13]; ball(fine ? 9 : 6, fine ? 5 : 4, (x, y, z) => pt([F[0] + x * 0.118 + s * 0.02 * z, Math.max(0, 0.062 + y * 0.068), F[2] + z * 0.165], [x, y, z], FOOT, 0, 0, s, F));
    }
    /* icicles: one on the tip of the hair, two on the cheeks */
    const icicle = (A, h, r, w) => { const b = n, k = fine ? 5 : 3; for (let i = 0; i < k; i++) { const a = i / k * TAU; pt([A[0] + Math.cos(a) * r, A[1], A[2] + Math.sin(a) * r], [Math.cos(a), 0.2, Math.sin(a)], ICE, 0, w, 0, A); } const t = pt([A[0], A[1] - h, A[2]], [0, -1, -0.3], ICE, 1, w, 0, A), u = pt([A[0], A[1] + r * 0.8, A[2]], [0, 1, 0], ICE, 0, w, 0, A); for (let i = 0; i < k; i++) I.push(b + i, b + (i + 1) % k, t, b + (i + 1) % k, b + i, u); };
    icicle([-0.41, -0.16, -0.21], 0.17, 0.032, 0); icicle([-0.33, -0.21, -0.27], 0.11, 0.026, 0); icicle([0.38, -0.19, -0.24], 0.15, 0.030, 0); icicle(wisp, 0.15, 0.026, 1);
    /* every corner must go round to the left when seen from outside: ask each triangle's own corners which way they face */
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 14, b = I[i + 1] * 14, c = I[i + 2] * 14, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (P[a + 6] !== ARM || P[a + 8] > 0) if (x * (P[a + 3] + P[b + 3] + P[c + 3]) + y * (P[a + 4] + P[b + 4] + P[c + 4]) + z * (P[a + 5] + P[b + 5] + P[c + 5]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    return { P, I, n };
  }

  /* ================================================= how it is drawn ================================================= */
  const MOVE = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aK; layout(location=3) in vec4 aA;
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `layout(location=${4 + i}) in vec4 i${i};`).join(' ')}   // place, size | how it is turned | stretch, puff, jaw, ember | look x and y, pupils, crossed | upper lid, lower lid, brows tilted, brows raised | left paw, cold | right paw, dice | hair x and z, tufts, eyes | smile, mouth's width, cheeks, feet
    vec3 rot(vec4 q, vec3 p) { return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
    vec3 p, n; void mould() {
      float k = floor(aK.x + 0.5), pf = i2.y, B = 1.0 + pf, E = i7.w * (1.0 + 0.55 * pf); vec3 C = vec3(0.0, ${MID} * B, 0.0); p = aP; n = aN; vec2 sway = i7.xy;
      if (k < 1.5) { vec3 e = vec3(abs(aP.x) - 0.30, aP.y + 0.12, aP.z + 0.32); p += aN * (0.13 * pf + 0.018 * i8.z) * exp(-dot(e, e) * 15.0); if (k > 0.5) p += vec3(sway.x, 0.0, sway.y) * 0.10 * aK.y + 0.010 * aK.y * sin(uTime * 2.3 + aK.z * 1.7 + vec3(0.0, 2.0, 4.0)); p = C + p * B; }
      else if (k < 2.5) { vec3 A = aA.xyz; A.x *= mix(1.0, E, 0.85); p = C + A * vec3(1.0, mix(1.0, B, 0.9), B * (1.0 + 0.10 * pf)) + (aP - aA.xyz) * E; }
      else if (k < 3.5) { vec3 A = aA.xyz; A.x *= mix(1.0, E, 0.85); A.y = 0.088 + (A.y - 0.088) * mix(1.0, E, 0.9) + 0.062 * i4.w; float a = i4.z * 0.62 * aK.w, c = cos(a), s = sin(a); vec3 d = (aP - aA.xyz) * E; d.xy = vec2(d.x * c - d.y * s, d.x * s + d.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p = C + A * vec3(1.0, mix(1.0, B, 0.72), B * (1.0 + 0.16 * pf)) + d; }
      else if (k < 4.5) { float h = aK.y, on = aK.z < 1.5 ? step(i7.z, 1.5) : step(1.5, i7.z), w = h * h; p = C + aA.xyz * B + (aP - aA.xyz) * on; p.xz += sway * w * on; p.y -= dot(sway, sway) * 0.55 * w * on; p.xz += on * 0.030 * h * vec2(sin(uTime * 1.9 - h * 3.2 + i6.w * 9.0 + aA.w), cos(uTime * 1.6 - h * 2.7 + i6.w * 5.0)); }
      else if (k < 5.5) { float t = aK.y; vec3 A = C + aA.xyz * B, H = aK.w < 0.0 ? i5.xyz : i6.xyz, d = normalize(H - A + vec3(0.0001, 0.0, 0.0)); p = mix(A, H, t); p.x += aK.w * 0.045 * sin(t * 3.14159); p.y -= 0.03 * sin(t * 3.14159); if (aK.z < 0.5) { vec3 u = normalize(cross(d, vec3(0.13, 0.99, 0.0))), v = cross(u, d); p += u * aP.x + v * aP.y; n = u * aN.x + v * aN.y; } else p += aP; }
      else if (k < 6.5) { float w = i8.w * aK.w, up = max(w, 0.0), dn = max(-w, 0.0); p.x += aA.x * 0.35 * pf; p.y += 0.13 * up; p.z -= 0.10 * w; p.y += (p.z - aA.z) * -0.7 * up; }
      else { float on = i5.w; p = (aP - aA.xyz) * on * vec3(1.0, 0.6 + 0.4 * on, 1.0); if (aK.z > 0.5) { p += C + vec3(aA.x, aA.y, aA.z) * B; p.xz += sway + 0.030 * vec2(sin(uTime * 1.9 - 3.2 + i6.w * 9.0 + 2.9), cos(uTime * 1.6 - 2.7 + i6.w * 5.0)); p.y -= dot(sway, sway) * 0.55; if (i7.z > 1.5) p *= 0.0; } else p += C + aA.xyz * B; }
      float y = i2.x, w = inversesqrt(max(y, 0.2)); p *= vec3(w, y, w); n /= vec3(w, max(y, 0.2), w);
    }`;
  const VS = `${MOVE} out vec3 vRp, vN, vO; out vec4 vK, vE, vL, vM, vW;
    void main() { mould(); vRp = i0.xyz - uCam + rot(i1, p) * i0.w; vN = rot(i1, n); vO = aP; vK = vec4(aK.x, aK.y, aK.z, aK.w); vE = vec4(i2.w, i2.y, i2.z, i5.w); vL = i3; vM = i4; vW = vec4(i8.x, i8.y, i8.z, i6.w); if (abs(aK.x - 4.0) < 0.5) vK.z = fract(i7.z) * 2.5; gl_Position = uVP * vec4(vRp, 1.0); }`;
  const VSS = `${MOVE} void main() { mould(); gl_Position = uVP * vec4(i0.xyz - uCam + rot(i1, p) * i0.w, 1.0); }`;
  const FS = () => `${SPK.GLSL_NZ} in vec3 vRp, vN, vO; in vec4 vK, vE, vL, vM, vW; out vec4 outColor;
    void main() {
      float k = floor(vK.x + 0.5), em = vE.x, pf = vE.y, cold = vE.w, rough = 0.92, f0 = 0.02, ao = 1.0; vec3 n = normalize(vN), v = normalize(-vRp), a, g = vec3(0.0), g2 = vec3(0.0); float nv = max(dot(n, v), 0.0), rim = 1.0 - nv, sd = vW.w * 7.0;
      /* soot: black velvet, with lighter dust where one looks along it. And the coal: hot in the middle, darker towards the edge, with bright cracks */
      float q = nzV(vO.xy * 13.0 + vO.z * 9.0 + sd), cl = nzF(vec2(vO.x * 3.3 + vO.z * 2.3, vO.y * 4.4 - vO.z * 2.1) + sd), cr = 1.0 - smoothstep(0.0, 0.075, abs(cl - 0.5)), pulse = 0.90 + 0.10 * sin(uTime * 2.3 + sd * 3.0 + vO.y * 5.0);
      vec3 soot = vec3(0.021, 0.018, 0.026) * (0.6 + 0.8 * q), dust = vec3(0.200, 0.185, 0.260); float r2 = rim * rim * (0.35 + 0.65 * rim);
      a = mix(soot, dust, clamp(r2 * 0.95 + 0.05 * q, 0.0, 1.0)); vec3 heat = mix(vec3(0.50, 0.035, 0.002), vec3(1.05, 0.27, 0.018), smoothstep(0.10, 0.95, nv * (0.45 + 1.0 * cl))) * pulse, hot = vec3(1.25, 0.72, 0.16);
      if (k < 1.5) {
        float fc = smoothstep(-0.05, -0.25, vO.z); g = heat * mix(1.0, 0.42 + 0.95 * smoothstep(0.30, 0.52, cl), 0.85 - 0.55 * fc) + hot * cr * (0.85 - 0.60 * fc); if (k > 0.5) { a = mix(a, dust * 1.25, vK.y * (0.10 + 0.75 * rim)); g += vec3(0.55, 0.22, 0.02) * vK.y * rim; } ao = 0.55 + 0.45 * smoothstep(-0.42, 0.05, vO.y);
        a = mix(a, vec3(0.62, 0.74, 0.90), cold * smoothstep(0.15, 0.9, n.y) * smoothstep(0.35, 0.65, q + 0.25 * n.y) * 0.75);   // (hoar frost)
        if (vO.z < 0.0) {   /* the face that is painted on: cheeks and mouth */
          vec2 c = vec2(abs(vO.x) - 0.292, vO.y + 0.128); float ck = exp(-dot(c, c) * (95.0 - 45.0 * pf)) * fc * (0.35 + 0.65 * vW.z) * (1.0 - 0.35 * pf); a = mix(a, vec3(0.62, 0.16, 0.17), ck * 0.80); g = mix(g, vec3(1.5, 0.30, 0.10), ck * 0.65);
          float w = 0.092 * vW.y, x = vO.x / w, sm = vW.x, U = -0.165 + sm * 0.042 * (x * x - 0.45) * vW.y, o = sqrt(max(1.0 - x * x, 0.0)), jaw = vE.z, top = U + jaw * 0.055 * o * (1.0 - 0.8 * max(sm, 0.0)), low = U - jaw * 0.150 * o, px = max(fwidth(vO.y), 0.0012) * 1.2, y = vO.y;
          float in_ = smoothstep(-px, px, top - y) * smoothstep(-px, px, y - low) * smoothstep(-px, px, w - abs(vO.x)) * smoothstep(0.02, 0.10, jaw), d = min(abs(y - top), mix(9.0, abs(y - low), step(0.03, jaw))), ln = smoothstep(0.0105 + px, 0.0105 - px, d) * smoothstep(w * 1.06 + px, w * 0.98, abs(vO.x)) * (1.0 - in_ * 0.3);
          vec3 inside = mix(vec3(0.16, 0.012, 0.020), vec3(0.85, 0.20, 0.22), smoothstep(-px, px, low + 0.050 * jaw + 0.030 * o * jaw - y + 0.012)); float tx = abs(vO.x - w * 0.40), th = smoothstep(px, -px, tx - 0.017) * smoothstep(-px, px, y - (top - 0.034)) * smoothstep(-px, px, top + 0.002 - y) * smoothstep(0.35, 0.6, sm);
          vec3 lip = mix(vec3(0.58, 0.30, 0.30), vec3(0.10, 0.012, 0.004), em); a = mix(a, lip, ln); a = mix(a, inside, in_); a = mix(a, vec3(0.95, 0.93, 0.86), th); float m = max(max(ln, in_), th); g = mix(g, inside * 0.55, m) ; g = mix(g, vec3(1.0, 0.95, 0.8) * 0.9, th); g *= 1.0 - ln * (1.0 - in_) * (1.0 - th); g2 = a * 0.20 * m * (1.0 - em);
        }
      } else if (k < 2.5) {   /* an eye */
        vec2 e = vK.yz; float s = vK.w, px = max(fwidth(e.y), 0.004), r = length(e); vec2 l = vL.xy * (1.0 - 0.6 * vL.w) + vec2(-s * vL.w * 0.42, -0.06 * vL.w), c = e - l * vec2(1.0, 0.95); float ri = length(c * vec2(1.0, 0.94)), ir = 0.785, pr = vL.z * 0.785;
        vec3 am = mix(vec3(0.40, 0.085, 0.004), vec3(1.0, 0.44, 0.030), smoothstep(0.45, -0.60, c.y)); am = mix(am, vec3(0.16, 0.035, 0.004), smoothstep(ir - 0.13, ir, ri)); am *= 0.90 + 0.22 * sin(atan(c.y, c.x) * 17.0 + sin(ri * 9.0)) * smoothstep(pr, ir, ri);
        a = mix(vec3(0.93, 0.90, 0.84) * (1.0 - 0.35 * smoothstep(0.0, 0.9, e.y)), am, smoothstep(ir + px, ir - px, ri)); a = mix(a, vec3(0.010, 0.006, 0.010) + vec3(0.13, 0.045, 0.02) * smoothstep(-0.1, -0.5, c.y), smoothstep(pr + px, pr - px, ri));
        vec2 h1 = c - vec2(-0.235, 0.295), h2 = c - vec2(0.215, -0.270); float hl = max(smoothstep(0.185 + px, 0.185 - px, length(h1 * vec2(1.0, 0.88))), 0.85 * smoothstep(0.085 + px, 0.085 - px, length(h2))); a = mix(a, vec3(1.0), hl); g = a * (0.34 + 0.40 * em) + hl * vec3(0.75);
        a = mix(a, vec3(0.012, 0.008, 0.010), smoothstep(0.86, 0.95, r)); g *= 1.0 - smoothstep(0.84, 0.94, r); rough = 0.20; f0 = 0.035;
        /* lids: the upper one comes down and leans with the brows, the lower one comes up in an arch when it laughs */
        float T = 1.08 - 2.16 * vM.x + vM.z * 0.36 * e.x * s * smoothstep(0.0, 0.16, vM.x) - 0.22 * e.x * e.x * (1.0 - vM.x), W = -1.10 + 2.10 * vM.y - 0.42 * e.x * e.x * vM.y * 1.4, li = max(smoothstep(T - px, T + px, e.y), smoothstep(W + px, W - px, e.y)), ed = min(abs(e.y - T), abs(e.y - W));
        vec3 ld = mix(soot * 1.9 + 0.012, dust, r2 * 0.6); a = mix(a, ld, li); g = mix(g, heat * 0.80 * em, li); rough = mix(rough, 0.9, li); float ls = smoothstep(0.085 + px, 0.045, ed) * step(0.02, max(vM.x, vM.y)) * smoothstep(1.0, 0.94, r); a = mix(a, mix(vec3(0.17, 0.145, 0.17) * step(abs(e.y - T), abs(e.y - W)) + 0.02, vec3(0.06, 0.01, 0.0), em), ls * 0.85); g *= 1.0 - ls * 0.85; g /= max(em, 1.0); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, 1.0, mix(1.0, shadowAt(vRp, n), 0.6)) + g / uExpo, vRp)), 1.0); return;
      } else if (k < 3.5) { a = mix(vec3(0.235, 0.215, 0.255), vec3(0.10, 0.022, 0.006), em) * (0.8 + 0.4 * q); g = vec3(0.10, 0.012, 0.0); }
      else if (k < 4.5) { float h = vK.y; a = mix(soot * 1.6, vec3(0.27, 0.255, 0.33), smoothstep(0.10, 0.9, h)); a = mix(a, dust, r2 * 0.4); g = mix(heat, vec3(1.25, 0.60, 0.07), smoothstep(0.1, 0.9, h)) * pulse; float tp = vK.z * smoothstep(0.25, 0.75, h) * (1.0 - em); g = mix(g, vec3(1.2, 0.55, 0.08) * (0.8 + 0.2 * sin(uTime * 5.0)), clamp(tp * 2.0, 0.0, 1.0)); em = max(em, tp); ao = 0.7 + 0.3 * h; }
      else if (k < 5.5) { a = mix(soot * 2.2, vec3(0.135, 0.120, 0.150), vK.y); a = mix(a, dust, r2 * 0.6); g = mix(heat, vec3(1.15, 0.38, 0.04), vK.y * 0.7); }
      else if (k < 6.5) { a = mix(vec3(0.125, 0.108, 0.130), dust, r2 * 0.5); g = heat * 0.85; ao = 0.75; }
      else { a = vec3(0.55, 0.78, 0.95); g = vec3(0.10, 0.17, 0.24) * (0.4 + r2) * 1.0; rough = 0.12; f0 = 0.08; outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, 1.0, 1.0) + g, vRp)), 1.0); return; }
      a *= 1.0 - 0.90 * sqrt(clamp(em, 0.0, 1.0)); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)) + (g * em + g2) / uExpo, vRp)), 1.0);
    }`;
  /* a soft shine round each one that glows: one more call, small, only light added */
  const HV = `layout(location=0) in vec4 i0; layout(location=1) in vec4 i2; out vec3 vQ; out float vA; void main() { int k = int(gl_VertexID); vec2 q = vec2((k & 1) == 0 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0); vQ = vec3(q, i2.x); float s = i0.w * (1.0 + i2.y); vec3 c = i0.xyz - uCam + vec3(0.0, 0.5 * s, 0.0); c -= normalize(c) * s * 0.7; vA = i2.w * (0.92 + 0.08 * sin(uTime * 7.0 + i0.x * 3.0)); vec3 rx = normalize(cross(c, vec3(0.0, 1.0, 0.0)) + vec3(0.0001, 0.0, 0.0)), uy = normalize(cross(rx, c)); gl_Position = vA < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(c + (rx * q.x + uy * q.y) * s * 1.45, 1.0); }`;
  const HF = `in vec3 vQ; in float vA; out vec4 outColor; void main() { float r = (1.0 - min(dot(vQ.xy, vQ.xy), 1.0)) * mix(smoothstep(-0.52, 0.10, vQ.y), 1.0, vQ.z); outColor = vec4(vec3(1.0, 0.42, 0.09) * r * r * (0.10 + 0.26 * r) * vA, 0.0); }`;

  let built = false, prog = null, progS = null, progH = null, turn = 0, nNear = 0, nFar = 0, nHot = 0; const va = [], buf = [], haloV = [], ROOMS = ROOM * 2, D = new Float32Array(ROOMS * PER), HD = new Float32Array(ROOM * 8), hbuf = []; let nI = 0, nL = 0;
  sm.build = function () {
    if (built || typeof gl === 'undefined' || !gl || !SPK.program) return; const A = mould(true), B = mould(false); prog = SPK.program(VS, FS()); progS = SPK.program(VSS, 'out vec4 outColor; void main() { outColor = vec4(1.0); }'); progH = SPK.program(HV, HF); nI = A.I.length; nL = B.I.length; sm.stats.fine = nI / 3; sm.stats.coarse = nL / 3;
    const mesh = [A, B].map(m => { const v = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.P), gl.STATIC_DRAW); return { v, I: new Uint16Array(m.I), e: null }; });
    for (let k = 0; k < 3; k++) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); buf.push(b); const h = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, h); gl.bufferData(gl.ARRAY_BUFFER, HD.byteLength, gl.DYNAMIC_DRAW); hbuf.push(h); }
    /* v[turn][0 fine near ones, 1 coarse near ones (their shadows), 2 coarse far ones] */
    for (let k = 0; k < 3; k++) { va.push([[0, 0], [1, 0], [1, ROOM]].map(([m, from]) => { const M = mesh[m], v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, M.v); [[3, 0], [3, 12], [4, 24], [4, 40]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 56, o); }); if (!M.e) { M.e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.STATIC_DRAW); } else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.e); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); for (let e = 0; e < 9; e++) { gl.enableVertexAttribArray(4 + e); gl.vertexAttribPointer(4 + e, 4, gl.FLOAT, false, PER * 4, from * PER * 4 + e * 16); gl.vertexAttribDivisor(4 + e, 1); } return v; }));
      const h = gl.createVertexArray(); gl.bindVertexArray(h); gl.bindBuffer(gl.ARRAY_BUFFER, hbuf[k]); for (let e = 0; e < 2; e++) { gl.enableVertexAttribArray(e); gl.vertexAttribPointer(e, 4, gl.FLOAT, false, 32, e * 16); gl.vertexAttribDivisor(e, 1); } haloV.push(h); }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); built = true;
  };
  if (SPK.story && SPK.story.prepare) SPK.story.prepare.push(() => sm.build());
  /* the first one that is ever drawn must not cost a moment in flight: one stands there when everything is tried out while loading */
  if (SPK.story && SPK.story.rehearse) { const was = SPK.story.rehearse; let one = null; SPK.story.rehearse = function (on) { was(on); if (on && !one) { sm.build(); const s = S(); one = sm.add({ x: s.x - Math.sin(s.yaw) * 9, y: s.y + 1, z: s.z - Math.cos(s.yaw) * 9, ember: 0.5, idle: false }); } else if (!on && one) { sm.remove(one); one = null; } }; }

  /* ================================================= feelings =================================================
     upper lid, lower lid, brows tilted (1 cross, -1 worried), brows raised, smile, mouth's width, mouth open, pupils, cheeks, leaning forwards */
  const MOOD = {
    happy: [0.02, 0.13, -0.15, 0.35, 1.0, 1.05, 0.10, 0.74, 0.75, 0], naughty: [0.27, 0.17, 0.75, 0.05, 1.0, 1.15, 0.0, 0.66, 0.5, 0.06], cold: [0.17, 0.10, -0.85, 0.15, -0.55, 0.85, 0.16, 0.72, 0.55, 0.05], sad: [0.22, 0.0, -1.0, 0.25, -1.0, 0.70, 0.0, 0.80, 0.3, 0.10], scared: [0.0, 0.0, -0.9, 0.85, -0.5, 0.60, 0.30, 0.42, 0.1, -0.10],
    sleepy: [0.66, 0.0, -0.25, 0.30, 0.25, 0.60, 0.0, 0.66, 0.35, 0.05], wow: [0.0, 0.0, -0.25, 1.0, 0.0, 0.55, 0.62, 0.80, 0.55, -0.07], cross: [0.30, 0.10, 1.0, -0.45, -0.95, 0.80, 0.0, 0.58, 0.9, 0.08], proud: [0.14, 0.34, -0.1, 0.55, 0.9, 1.0, 0.0, 0.66, 0.8, -0.12],
  }, NF = 10, LAUGH = [0.02, 0.80, -0.35, 0.60, 1.0, 1.25, 0.62, 0.70, 1.0, -0.10], BLINKS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  /* paws: at its sides, held out to the warmth, waving, over its eyes, tucked in from the cold, on its hips, scratching, at its mouth, up in the air, holding tight. (the right one; the left one is its mirror image) */
  const PAW = { side: [0.455, 0.300, -0.19], out: [0.225, 0.500, -0.80], wave: [0.60, 0.860, -0.22], eyes: [0.165, 0.555, -0.600], tuck: [0.100, 0.270, -0.525], hips: [0.500, 0.330, -0.02], itch: [0.400, 0.900, -0.13], mouth: [0.115, 0.360, -0.560], up: [0.50, 0.930, -0.12], hold: [0.270, 0.060, -0.42] };

  const FIRST = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1.2, ember: 0, puff: 0, mood: 'happy', look: null, shiver: 0, jaw: 0, paws: 0, wave: 0, cover: 0, laugh: 0, dizzy: 0, float: false, idle: true, tufts: 1, shown: true, act: '', t: 0, goal: null, eyes: 0, high: 0, floor: null, tame: false, tip: 0 };
  sm.add = function (o) {
    const s = Object.assign({}, FIRST, o), m = MOOD[s.mood] || MOOD.happy; s.t = s.t || rnd() * 40; if (!s.eyes) s.eyes = 1 + clamp((0.95 - s.size) * 0.55, 0, 0.25); if (!s.high) s.high = any(0.88, 1.14) * (s.size < 0.95 ? 1.22 : 1);   // (high: its voice)
    s.v = { f: Float32Array.from(m), sq: 1, sv: 0, puff: s.puff, jaw: s.jaw, ember: s.ember, chill: s.shiver, lx: 0, ly: 0, cross: 0, turn: 0, hx: 0, hz: 0, ux: 0, uz: 0, wx: s.x, wy: s.y, wz: s.z, vx: 0, vy: 0, vz: 0, oy: 0, back: 0, foot: 0, blink: any(0.3, 4), lid: 0, L: new Float32Array(3), R: new Float32Array(3), q: new Float32Array([0, 0, 0, 1]), at: new Float32Array(3), next: any(0.5, 3), do: '', dt: 0, len: 0, who: null, peek: 0, spin: 0, tip: s.tip, ax: 1, az: 0, warm: 0, talk: 0, sd: rnd(), dark: 0, up: new Float32Array([0, 1, 0]), stun: 0, wow: 0, seen: false, casts: false, far: 0 }; paws(s, 1); settle(s); list.push(s); return s;
  };
  sm.remove = s => { const i = list.indexOf(s); if (i >= 0) list.splice(i, 1); for (const o of list) if (o.v.who === s) o.v.who = null; if (s.act === 'ride') s.act = ''; };
  sm.clear = () => { list.length = 0; homely.length = 0; };
  const kick = (s, v) => { s.v.sv += v; };   // (squash: below 0 flat, above 0 long)

  /* ---------- what one can ask of them ---------- */
  sm.hop = function (s, x, y, z, secs, high, then) { free(s); s.act = 'hop'; s.h = { x0: s.x, y0: s.y, z0: s.z, x, y, z, t: 0, secs: Math.max(0.05, secs), high, then, up: false }; };
  sm.fling = function (s, vx, vy, vz, then) { free(s); s.act = 'fling'; s.f = { vx, vy, vz, then, t: 0, down: 0, roll: 0 }; const l = Math.hypot(vx, vz) || 1; s.v.ax = -vz / l; s.v.az = vx / l; s.v.spin = 0; kick(s, 5); };
  sm.sneeze = function (s, at) { free(s); s.act = 'sneeze'; s.n = 0; s.tschi = at || null; s.v.wow = 0; say('sneeze', s); };
  function free(s) { s.v.do = ''; s.v.oy = 0; s.v.spin = 0; if (s.act === 'ride') s.act = ''; }

  /* one that is on its feet again after rolling */
  function dizzy(s, secs) { s.dizzy = Math.max(s.dizzy, secs); }
  const puffs = { t: 0 }, spot3 = [0, 0, 0]; function dust(s, k, up) { if (puffs.t > 0.12 || s.v.far > 70 || SPK.fly.wet) return; puffs.t += 0.04; spot3[0] = s.x; spot3[1] = s.y + (up || 0.1); spot3[2] = s.z; burst('dust', spot3, { size: 0.26 * k * s.size, n: 5 }); }
  function acts(s, dt) {
    const v = s.v;
    if (s.act === 'hop') {
      const h = s.h, wait = Math.min(0.16, h.secs * 0.28); h.t += dt; if (h.t < wait) { v.sv -= 26 * dt; return; } if (!h.up) { h.up = true; kick(s, 5.5); }
      const u = Math.min(1, (h.t - wait) / (h.secs - wait)); s.x = h.x0 + (h.x - h.x0) * u; s.z = h.z0 + (h.z - h.z0) * u; s.y = h.y0 + (h.y - h.y0) * u + 4 * h.high * u * (1 - u);
      if (u >= 1) { s.act = ''; v.sq = Math.min(v.sq, 1); kick(s, -clamp(3 + h.high * 2.2, 3, 8)); if (h.high > 0.5) dust(s, 0.8); if (h.then) h.then(s); }
    } else if (s.act === 'fling') {
      const f = s.f, r = 0.47 * s.size; f.t += dt;
      if (!f.down) {
        f.vy -= 22 * dt; s.x += f.vx * dt; s.y += f.vy * dt; s.z += f.vz * dt; v.spin += dt * (6 + 0.5 * Math.hypot(f.vx, f.vz)); const land = SPK.place !== 'cave' && !SPK.fly.wet && SPK.land.H(s.x, s.z) + 1 < SEA - 0.3, g = s.floor !== null ? (typeof s.floor === 'function' ? s.floor(s.x, s.z) : s.floor) : floor(s.x, s.z);
        if (s.y < g && f.vy < 0) {
          s.y = g; const hard = -f.vy;
          if (land && s.floor === null) { spot3[0] = s.x; spot3[1] = SEA; spot3[2] = s.z; burst('splash', spot3, { size: 0.45 * s.size }); if (SPK.sound.play) SPK.sound.play('splash', { at: [s.x, SEA, s.z], loud: 0.35 }); s.swim = true; end(s); return; }
          kick(s, -clamp(hard * 0.5, 2, 9)); dust(s, 1.3); if (hard > 7) { say('boing', s); f.vy = hard * 0.36; f.vx *= 0.72; f.vz *= 0.72; } else { f.down = 1; f.sp = Math.hypot(f.vx, f.vz) * 0.8 + 1.5; }
        }
      } else {   /* it rolls out like a ball, and stops on its feet */
        const l = Math.hypot(f.vx, f.vz) || 1, go = f.sp * dt; f.sp -= dt * (3 + f.sp * 1.6); s.x += f.vx / l * go; s.z += f.vz / l * go; s.y = s.floor !== null ? s.y : floor(s.x, s.z); v.spin += go / r; if (f.sp < 1.2) { const rest = Math.ceil(v.spin / TAU - 0.02) * TAU - v.spin; if (rest < 0.12 || f.roll > 1.4) { v.spin = 0; end(s); return; } f.sp = 1.2 + rest * 0.2; } f.roll += dt;
      }
    } else if (s.act === 'sneeze') {
      const was = s.n; s.n += dt; const T = sm.TSCHI; if (was < T && s.n >= T) { v.back = 0.55; kick(s, -7); v.wow = 1.25; const c = Math.cos(s.yaw), n = Math.sin(s.yaw); spot3[0] = s.x - n * 0.55 * s.size; spot3[1] = s.y + 0.33 * s.size; spot3[2] = s.z - c * 0.55 * s.size; if (!SPK.fly.wet) burst('dust', spot3, { size: 0.30 * s.size, n: 9, dir: [-n, 0.2, -c] }); const f = s.tschi; s.tschi = null; if (f) f(s); } if (s.n > 1.7) s.act = '';
    }
  }
  function end(s) { const f = s.f; s.act = ''; s.v.stun = 1; dizzy(s, 1.6); if (f.then) f.then(s); }

  /* ---------- the small manners of somebody who has nothing to do ---------- */
  let asleep = 0, waved = 0, chat = 6; const me3 = [0, 0, 0];
  function manners(s, dt) {
    const v = s.v; v.dt += dt; if (v.do && v.dt > v.len) { if (v.do === 'nod') v.wow = 0.5; v.do = ''; } if (v.do) return; if ((v.next -= dt) > 0) return; v.next = any(0.8, 3.4); v.dt = 0; const p = rnd(), low = s.mood === 'cold' || s.mood === 'sad' || s.mood === 'scared' || s.shiver > 0.4;
    if (p < 0.34) { let b = null, bd = 5 * s.size + 2; for (let k = 0; k < 6; k++) { const o = list[(rnd() * list.length) | 0]; if (!o || o === s || !o.shown) continue; const d = Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z); if (d < bd) { bd = d; b = o; } } if (b) { v.do = 'mate'; v.who = b; v.len = any(0.9, 1.9); if (!b.v.do && b.idle && rnd() < 0.6) { b.v.do = 'mate'; b.v.who = s; b.v.dt = -0.25; b.v.len = v.len; } return; } }
    const near = me(s) < 70; if (p < 0.58) { v.do = near ? 'you' : 'round'; v.len = any(1.2, 2.6); v.gx = any(-0.7, 0.7); v.gy = any(-0.3, 0.4); return; } if (low) { v.do = 'rub'; v.len = any(0.8, 1.6); return; }
    if (p < 0.72) { v.do = 'hops'; v.len = 0.36 * (1 + ((rnd() * 3) | 0)); return; } if (p < 0.80) { v.do = 'itch'; v.len = any(0.9, 1.5); return; }
    if (p < 0.90 && near && waved <= 0) { v.do = 'wave'; v.len = 1.5; waved = 3.5; if (me(s) < 40 && chat <= 0) { chat = any(5, 9); say(rnd() < 0.5 ? 'giggle' : 'squeak', s); } return; }
    if (p < 0.95 && asleep <= 0 && s.mood !== 'wow' && s.mood !== 'naughty') { asleep = 9; v.do = 'nod'; v.len = any(3.4, 4.6); return; } v.do = 'round'; v.len = any(0.6, 1.4); v.gx = any(-0.8, 0.8); v.gy = any(-0.3, 0.5);
  }
  const me = s => { const f = S(); return Math.hypot(f.x - s.x, f.y - s.y, f.z - s.z); };

  /* ---------- once a picture: everything goes softly to where it wants to be ---------- */
  const G = [0, 0, 0], F = new Float32Array(NF), H = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] };
  function live(s, dt) {
    const v = s.v; s.t += dt; if (s.act === 'ride') riding(s, dt); else if (s.act) acts(s, dt); if (s.dizzy > 0) s.dizzy = Math.max(0, s.dizzy - dt); if (v.wow > 0) v.wow -= dt; if (v.talk > 0) v.talk -= dt;
    if (s.idle && !s.act && s.dizzy <= 0 && s.puff < 0.1 && v.wow <= 0) manners(s, dt); else if (v.do && !(s.act === 'ride')) v.do = '';
    const m = MOOD[s.mood] || MOOD.happy, E = 1 - Math.exp(-13 * dt), t = s.t; for (let i = 0; i < NF; i++) F[i] = m[i]; let lean = F[9], tilt = 0, turn = 0, cross = 0, oy = 0, foot = 0, wild = s.laugh, wobble = 0;
    if (s.jaw > 0) F[6] = Math.max(F[6], s.jaw); if (v.talk > 0) F[6] = Math.max(F[6], 0.35 + 0.30 * Math.sin(t * 34));
    if (s.mood === 'naughty') { F[3] += 0; }
    if (s.ember > 0) { F[7] = lerp(F[7], 0.80, 0.6 * s.ember); F[8] = Math.max(F[8], s.ember * 0.7); }
    /* the little things */
    switch (v.do) {
      case 'hops': { const u = (v.dt / 0.36) % 1; oy = 0.30 * Math.max(0, Math.sin(u * PI)); foot = 0; if (u < 0.12 && v.hop !== ((v.dt / 0.36) | 0)) { v.hop = (v.dt / 0.36) | 0; kick(s, 3.2); } if (v.dt + dt >= v.len || ((v.dt + dt) / 0.36 | 0) !== (v.dt / 0.36 | 0)) kick(s, -3.4); break; }
      case 'itch': tilt = 0.20; F[0] = 0.28; F[1] = 0.45; F[4] = 0.8; wobble = 0.03 * Math.sin(t * 38); foot = 0; break;
      case 'nod': { const u = v.dt / v.len, dn = sst(0, 0.72, u) * (1 - sst(0.93, 0.97, u)); F[0] = lerp(F[0], 1.02, sst(0.05, 0.45, u) * (u < 0.94 ? 1 : 0)); F[1] = 0; F[3] = 0.4 * dn; F[6] = 0.18 * dn * (0.5 + 0.5 * Math.sin(t * 2.2)); lean += 0.42 * dn + 0.05 * Math.sin(t * 2.2) * dn; tilt = 0.12 * dn; break; }
      case 'wave': F[1] = 0.30; F[3] = 0.8; F[6] = 0.42; F[4] = 1; tilt = -0.10 * Math.sin(v.dt * 9); break;
      case 'rub': wobble = 0.02 * Math.sin(t * 30); break;
    }
    /* what stronger things do to a face */
    let sn = -1; if (s.act === 'sneeze') {
      const u = s.n, T = sm.TSCHI, a = sst(0, 0.28, u) - 0.55 * sst(0.34, 0.46, u) + 0.85 * sst(0.52, 0.82, u); if (u < T) { sn = a; F[0] = 0.10 + 0.62 * a; F[1] = 0.10 + 0.22 * a; F[2] = -1; F[3] = 1; F[4] = -0.2; F[5] = 0.75; F[6] = 0.25 + 0.55 * a; F[8] = 0.6; lean = -0.34 * a; cross = 0.55 * a; oy = 0; v.sv += 3.5 * a * dt; } else if (u < T + 0.17) { F[0] = 1; F[1] = 0.45; F[2] = 1; F[3] = -0.6; F[5] = 0.8; F[6] = 0.7; F[4] = 0; lean = 0.55; }
    }
    if (v.wow > 0 && s.act !== 'fling' && !(s.act === 'sneeze' && s.n < sm.TSCHI + 0.17)) { F[0] = F[1] = 0; F[2] = -0.2; F[3] = 1.15; F[4] = 0; F[5] = 0.5; F[6] = 0.38; F[7] = 0.52; lean = -0.05; }
    if (s.act === 'fling') { F[0] = 0; F[1] = 0.10; F[3] = 1; F[4] = 0.9; F[5] = 1.25; F[6] = 0.95; F[7] = 0.6; }
    if (s.dizzy > 0) { const k = Math.min(1, s.dizzy); F[0] = 0.24 * k; F[1] = 0.12; F[2] = -0.4; F[3] = 0.6; F[4] = 0.7; F[5] = 1.1; F[6] = Math.max(F[6], 0.22 * k); F[7] = 0.46; tilt = 0.20 * k * Math.sin(t * 5.2); lean += 0.10 * k * Math.cos(t * 5.2); cross = 0.35 * k; }
    if (wild > 0) { for (let i = 0; i < NF; i++) F[i] = lerp(F[i], LAUGH[i], wild); oy += 0.07 * wild * Math.abs(Math.sin(t * 14)); lean = lerp(lean, -0.16 + 0.05 * Math.sin(t * 28), wild); }
    if (s.cover > 0) { F[0] = Math.max(F[0], 0.85 * s.cover); F[1] = Math.max(F[1], 0.35 * s.cover); }
    v.puff += (s.puff - v.puff) * (1 - Math.exp(-16 * dt)); const pf = v.puff; if (pf > 0.02) { const k = Math.min(1, pf * 1.6); F[0] = lerp(F[0], 0, k); F[1] = lerp(F[1], 0.05, k); F[2] = lerp(F[2], -0.5, k); F[3] = lerp(F[3], 1.0, k); F[4] = lerp(F[4], 0, k); F[5] = lerp(F[5], 0.42, k); F[6] = lerp(F[6], 0.16, k); F[7] = lerp(F[7], 0.50, k); F[8] = lerp(F[8], 1.2, k); cross = Math.max(cross, k); lean = lerp(lean, -0.10, k); wobble += 0.012 * pf * Math.sin(t * 31); }
    /* blinking */
    v.blink -= dt; if (v.blink < 0) v.blink = rnd() < 0.18 ? 0.34 : any(1.7, 5.2); const bl = v.blink < 0.15 && pf < 0.5 ? Math.sin(v.blink / 0.15 * PI) : 0;
    for (let i = 0; i < NF; i++) v.f[i] += (F[i] - v.f[i]) * E; v.lid = bl;
    /* what it looks at: what it was told, or a friend, or your dragon, or nothing much */
    let gx = null; if (s.look) gx = s.look; else if (v.do === 'mate' && v.who) { G[0] = v.who.x; G[1] = v.who.y + 0.6 * v.who.size; G[2] = v.who.z; gx = G; } else if (v.do === 'you' || v.do === 'wave') { const f = S(); G[0] = f.x; G[1] = f.y + 2; G[2] = f.z; gx = G; } else if (s.act === 'ride' && s.goal) gx = s.goal;
    let X = 0, Y = 0; if (gx) { const dx = gx[0] - s.x, dy = gx[1] - s.y - 0.55 * s.size, dz = gx[2] - s.z, h = Math.hypot(dx, dz) || 0.001, a = turnTo(s.yaw + v.turn, Math.atan2(-dx, -dz)); X = -clamp(a, -1.1, 1.1); Y = clamp(Math.atan2(dy, h), -0.9, 1.0); const whole = turnTo(s.yaw, Math.atan2(-dx, -dz)); if (s.act !== 'fling') turn = Math.abs(whole) > 0.22 ? clamp(whole * 0.72, -0.95, 0.95) : 0; lean -= clamp(Y, -0.5, 0.8) * 0.26; }
    else if (v.do === 'round') { X = v.gx; Y = v.gy; turn = -v.gx * 0.5; } else if (s.dizzy <= 0) { X = 0.16 * Math.sin(Math.floor(t * 0.7 + v.sd * 9) * 2.4); Y = 0.12 * Math.sin(Math.floor(t * 0.7 + v.sd * 9) * 5.1); }
    if (s.dizzy > 0) { const k = Math.min(1, s.dizzy); X = lerp(X, 0.8 * Math.cos(t * 11), k); Y = lerp(Y, 0.8 * Math.sin(t * 11), k); } if (s.mood === 'sad' && !gx) Y -= 0.45; if (sn >= 0) { X *= 0.3; Y = 0.1 - 0.5 * sn; }
    const El = 1 - Math.exp(-(s.dizzy > 0 ? 30 : 17) * dt), ET = 1 - Math.exp(-6 * dt); v.lx += (clamp(X * 0.46, -0.27, 0.27) - v.lx) * El; v.ly += (clamp(Y * 0.42, -0.25, 0.25) - v.ly) * El; v.cross += (cross - v.cross) * E; if (s.act !== 'ride') v.turn += (turn - v.turn) * ET;
    /* what it is made of swings and springs. Its speed is seen from where it is, whoever moves it */
    const n = Math.max(dt, 0.001), jx = s.x - v.wx, jy = s.y - v.wy, jz = s.z - v.wz, far = Math.hypot(jx, jy, jz) > 4 + 60 * n; v.wx = s.x; v.wy = s.y; v.wz = s.z; const k = Math.min(1, 16 * dt); if (dt > 0) { if (far) v.vx = v.vy = v.vz = 0; else { v.vx += (jx / n - v.vx) * k; v.vy += (jy / n - v.vy) * k; v.vz += (jz / n - v.vz) * k; } }
    v.sv += ((1 - v.sq) * 210 - v.sv * 13) * dt; v.sq = clamp(v.sq + v.sv * dt, 0.52, 1.5); const air = s.float || (s.act === 'hop' && s.h.up) || (s.act === 'fling' && !s.f.down) || v.oy > 0.03;
    const cy = Math.cos(s.yaw + v.turn), sy = Math.sin(s.yaw + v.turn), wx = s.act === 'ride' ? v.rx || 0 : v.vx, wz = s.act === 'ride' ? v.rz || 0 : v.vz, lx = wx * cy - wz * sy, lz = wz * cy + wx * sy, L = s.act === 'ride' ? 0.30 : 0.42, hx = clamp(-lx * 0.050, -L, L) + 0.10 * tilt, hz = clamp(-lz * 0.050, -L, L) - lean * 0.12; v.ux += ((hx - v.hx) * 90 - v.ux * 7.5) * dt; v.uz += ((hz - v.hz) * 90 - v.uz * 7.5) * dt; v.hx = clamp(v.hx + v.ux * dt, -0.55, 0.55); v.hz = clamp(v.hz + v.uz * dt, -0.55, 0.55);
    if (s.act === 'hop' || (s.act === 'fling' && !s.f.down)) v.sv += clamp(v.vy, -9, 12) * 1.6 * dt * 6; v.ember += (s.ember - v.ember) * (1 - Math.exp(-6 * dt)); v.chill += ((s.mood === 'cold' ? Math.max(s.shiver, 0.55) : s.shiver) * (1 - clamp(s.ember * 2.2, 0, 1)) - v.chill) * (1 - Math.exp(-3 * dt)); v.back = Math.max(0, v.back - dt * 1.05); v.tip += (Math.max(s.tip, s.act === 'ride' ? 1 : 0) - v.tip) * Math.min(1, 1.5 * dt);
    if (s.float) { oy += 0.07 * Math.sin(t * 1.9 + v.sd * 6); foot = 0.45 * Math.sin(t * 4.2); tilt += 0.07 * Math.sin(t * 1.3); } else if (s.act === 'hop') foot = 0; else if (!s.act && !far) { const sp = Math.hypot(v.vx, v.vz); if (sp > 0.4) { foot = Math.sin(t * 15) * Math.min(1, sp * 0.6); oy += 0.05 * Math.abs(Math.sin(t * 15)); lean += 0.12 * Math.min(1, sp * 0.3); } } if (s.swim) { oy -= 0.30 - 0.07 * Math.sin(t * 2.4); tilt += 0.10 * Math.sin(t * 1.7); if (s.act) s.swim = false; }
    v.foot += (foot - v.foot) * E; v.oy = v.do === 'hops' ? oy : lerp(v.oy, oy, Math.min(1, 14 * dt)); v.lean = lerp(v.lean || 0, lean, 1 - Math.exp(-11 * dt)); v.tilt = lerp(v.tilt || 0, tilt, 1 - Math.exp(-14 * dt)); v.wob = wobble; v.air = air; paws(s, 1 - Math.exp(-14 * dt)); settle(s);
  }
  /* where the paws are */
  const P1 = [0, 0, 0], to = (a, k) => { for (let i = 0; i < 3; i++) P1[i] += (a[i] - P1[i]) * k; };
  function paws(s, e) {
    const v = s.v, t = s.t, B = 1 + v.puff, act = s.act; for (let side = 0; side < 2; side++) {
      const A = side ? v.R : v.L; P1[0] = PAW.side[0]; P1[1] = PAW.side[1]; P1[2] = PAW.side[2]; if (v.air && act !== 'ride') to(PAW.up, 0.75);
      const low = clamp(v.chill * 1.5 + (s.mood === 'scared' || s.mood === 'cold' ? 0.9 : s.mood === 'sad' ? 0.6 : 0), 0, 1); if (low > 0) to(PAW.tuck, low); if (s.mood === 'proud' || s.mood === 'cross') to(PAW.hips, 0.9); if (s.mood === 'naughty' && !v.do) to(PAW.mouth, 0.85); if (s.mood === 'wow') { to(PAW.up, 0.55); }
      if (s.paws > 0) { to(PAW.out, s.paws); P1[1] += 0.03 * s.paws * Math.sin(t * 3 + side * 2); } if (act === 'sneeze' && s.n < sm.TSCHI) to(PAW.mouth, side ? 0.2 : 0.15); if (act === 'sneeze' && s.n > sm.TSCHI + 0.1) to(PAW.mouth, 0.95); if (act === 'fling') { to(PAW.up, 1); P1[0] += 0.08 * Math.sin(t * 21 + side); }
      if (act === 'ride') to(PAW.hold, 0.85); if (v.do === 'itch' && side) { to(PAW.itch, 1); P1[0] += 0.045 * Math.sin(t * 38); P1[1] += 0.03 * Math.cos(t * 38); } if (v.do === 'nod') to(PAW.tuck, 0.5); if (v.do === 'rub') { to(PAW.tuck, 1); P1[1] += (side ? 1 : -1) * 0.035 * Math.sin(t * 17); }
      const w = Math.max(s.wave, v.do === 'wave' ? 1 : 0); if (w > 0 && side) { to(PAW.wave, w); P1[0] += 0.13 * w * Math.sin(t * 11); } if (v.puff > 0.05) to(PAW.up, clamp(v.puff * 1.1, 0, 0.85)); if (s.laugh > 0) to(side ? PAW.mouth : PAW.tuck, 0.9 * s.laugh); if (s.dizzy > 0) { P1[0] += 0.05 * Math.sin(t * 6 + side * 3); P1[1] += 0.10; }
      if (s.cover > 0) to(PAW.eyes, s.cover); if (P1[1] < 0.5) P1[1] *= 1; A[0] += ((side ? 1 : -1) * P1[0] * lerp(1, B, 0.95) - A[0]) * e; A[1] += (P1[1] * lerp(1, B, 0.85) - A[1]) * e; A[2] += (P1[2] * B - A[2]) * e;
    }
  }
  /* turned and placed: q and at, from yaw, leaning, rolling over */
  const QA = new Float32Array(4), QB = new Float32Array(4), QC = new Float32Array(4); const axis = (q, x, y, z, a) => { const s = Math.sin(a / 2); q[0] = x * s; q[1] = y * s; q[2] = z * s; q[3] = Math.cos(a / 2); }, times = (o, a, b) => { const x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; };
  function settle(s) {
    const v = s.v, t = s.t, z = s.size, tr = v.chill > 0.02 ? v.chill * 0.016 * Math.sin(t * 51 + v.sd * 9) + v.chill * 0.008 * Math.sin(t * 73) : 0, yaw = s.yaw + v.turn; if (s.act === 'ride') return;
    axis(QA, 0, 1, 0, yaw); axis(QB, 1, 0, 0, -(v.lean || 0) + s.pitch); times(QC, QA, QB); axis(QB, 0, 0, 1, (v.tilt || 0) + (v.wob || 0) + s.roll + tr * 1.5); times(v.q, QC, QB); let ox = 0, oy = v.oy, oz = 0;
    if (v.spin) { axis(QA, v.ax, 0, v.az, -v.spin); QB.set(v.q); times(v.q, QA, QB); const c = MID, q = v.q, a = 2 * (q[0] * q[1] - q[2] * q[3]), b = 1 - 2 * (q[0] * q[0] + q[2] * q[2]), d = 2 * (q[1] * q[2] + q[0] * q[3]); ox = -a * c; oy += c - b * c; oz = -d * c; }   // (it turns round its middle, not round its feet)
    const b = v.back > 0 ? 0.75 * Math.sin(Math.min(1, v.back / 0.55) * PI) : 0, up = b > 0 ? 0.35 * Math.abs(Math.sin(v.back / 0.55 * TAU)) : 0, br = 0; v.at[0] = s.x + (ox + Math.sin(s.yaw) * b + Math.cos(yaw) * tr) * z; v.at[1] = s.y + (oy + up + br) * z; v.at[2] = s.z + (oz + Math.cos(s.yaw) * b - Math.sin(yaw) * tr) * z;
  }

  /* ================================================= Dot on your head ================================================= */
  sm.ride = function (s, d) { s.act = 'ride'; s.d = d; s.v.do = ''; s.ask = 1.5; s.v.peek = any(6, 10); s.v.up[0] = s.v.up[2] = 0; s.v.up[1] = 1; s.v.back = 0; s.v.spin = 0; seat(s, 1); };
  sm.unride = function (s) { if (s.act !== 'ride') return; s.act = ''; s.d = null; s.v.turn = 0; s.cover = 0; };
  function seat(s, e) {   // behind the brow. Its "up" follows the head's a little late: so it leans into curves and sways
    const d = s.d, v = s.v; if (!d || !d.pose) return; SPK.dragon.spot(d, 'head', H); const p = H.p, f = H.f, u = H.u, k = d.pose.scale || 1, U = v.up; for (let i = 0; i < 3; i++) U[i] += (u[i] - U[i]) * e; const l = Math.hypot(U[0], U[1], U[2]) || 1; for (let i = 0; i < 3; i++) U[i] /= l;
    /* forwards is what is left of f when "up" is taken out of it, then turned round by v.turn (to look at its goal, or back at you) */
    let fx = f[0], fy = f[1], fz = f[2]; const q = fx * U[0] + fy * U[1] + fz * U[2]; fx -= U[0] * q; fy -= U[1] * q; fz -= U[2] * q; const m = Math.hypot(fx, fy, fz) || 1; fx /= m; fy /= m; fz /= m; const a = v.turn, c = Math.cos(a), n = Math.sin(a), rx = fy * U[2] - fz * U[1], ry = fz * U[0] - fx * U[2], rz = fx * U[1] - fy * U[0], gx = fx * c - rx * n, gy = fy * c - ry * n, gz = fz * c - rz * n;
    const X0 = gy * U[2] - gz * U[1], X1 = gz * U[0] - gx * U[2], X2 = gx * U[1] - gy * U[0], Z0 = -gx, Z1 = -gy, Z2 = -gz, tr = X0 + U[1] + Z2, Q = v.q;   // (three directions into one turn)
    if (tr > 0) { const w = Math.sqrt(tr + 1) * 2; Q[3] = w / 4; Q[0] = (U[2] - Z1) / w; Q[1] = (Z0 - X2) / w; Q[2] = (X1 - U[0]) / w; } else if (X0 > U[1] && X0 > Z2) { const w = Math.sqrt(1 + X0 - U[1] - Z2) * 2; Q[3] = (U[2] - Z1) / w; Q[0] = w / 4; Q[1] = (U[0] + X1) / w; Q[2] = (Z0 + X2) / w; } else if (U[1] > Z2) { const w = Math.sqrt(1 + U[1] - X0 - Z2) * 2; Q[3] = (Z0 - X2) / w; Q[0] = (U[0] + X1) / w; Q[1] = w / 4; Q[2] = (Z1 + U[2]) / w; } else { const w = Math.sqrt(1 + Z2 - X0 - U[1]) * 2; Q[3] = (X1 - U[0]) / w; Q[0] = (Z0 + X2) / w; Q[1] = (Z1 + U[2]) / w; Q[2] = w / 4; }
    axis(QB, 1, 0, 0, -(v.lean || 0) * 0.8); QC.set(Q); times(Q, QC, QB); axis(QB, 0, 0, 1, (v.tilt || 0) * 0.8); QC.set(Q); times(Q, QC, QB); const bk = -0.42 * k, hi = 0.06 * k + (v.oy || 0) * s.size; for (let i = 0; i < 3; i++) { const w = p[i] + f[i] * bk + u[i] * hi; v.at[i] = w; } s.x = v.at[0]; s.y = v.at[1]; s.z = v.at[2]; s.yaw = Math.atan2(-fx, -fz);
  }
  function riding(s, dt) {
    const v = s.v, q = s.d && s.d.pose; if (!q) { s.act = ''; return; } const n = Math.max(dt, 0.001), rr = Math.abs(turnTo(v.roll || 0, q.roll || 0)) / n; v.roll = q.roll || 0; v.fast = lerp(v.fast || 0, rr, Math.min(1, 12 * dt)); const over = v.fast > 3.4, dive = sst(0.42, 0.75, -(q.pitch || 0));
    s.laugh = lerp(s.laugh, over ? 0.9 : 0, Math.min(1, 7 * dt)); s.cover = lerp(s.cover, over ? 0 : dive, Math.min(1, 8 * dt)); if (over && !(v.sq0 > 0)) { v.sq0 = 2.2; say('whee', s); } else if (dive > 0.7 && !(v.sq0 > 0)) { v.sq0 = 4; say('aah', s, 1); } v.sq0 = Math.max(0, (v.sq0 || 0) - dt); const sp = SPK.fly.s.speed || 0, r0 = q.yaw; v.rx = -Math.sin(r0) * sp * 0.30; v.rz = -Math.cos(r0) * sp * 0.30;
    /* it looks to where you want to go, and now and then it turns right round and waves at you */
    let turn = 0; v.peek -= dt; if (v.peek < 0 && !over && dive < 0.1 && Math.abs(q.roll || 0) < 0.5) { turn = PI; s.wave = lerp(s.wave, v.peek < -0.45 ? 1 : 0, Math.min(1, 8 * dt)); if (v.peek < -2.1) { v.peek = any(9, 16); if (rnd() < 0.5) say('giggle', s); } } else { if (v.peek < 0) v.peek = 2; s.wave = lerp(s.wave, 0, Math.min(1, 8 * dt)); if (s.goal) turn = clamp(turnTo(s.yaw, Math.atan2(-(s.goal[0] - s.x), -(s.goal[2] - s.z))), -1.5, 1.5); else turn = 0.45 * Math.sin(s.t * 0.5) * Math.sin(s.t * 0.23); } v.turn = lerp(v.turn, turn, 1 - Math.exp(-7 * dt));
    if (s.goal && !s.tame) { s.ask -= dt; if (s.ask < 0) { const d = Math.hypot(s.goal[0] - s.x, s.goal[1] - s.y, s.goal[2] - s.z); s.ask = clamp(0.55 + d / 42, 0.6, 5) * any(0.85, 1.15); if (d < 260) { say('squeak', s, clamp(1.35 - d / 260, 0.9, 1.35)); kick(s, 2.4); } } } seat(s, 1 - Math.exp(-9 * dt));
  }

  /* ================================================= at home: glowing round the lamps, for ever after chapter 1 ================================================= */
  const homely = []; let wanted = null, homeT = 0, lampA = null, lampB = null; sm.home = on => { wanted = on === undefined ? null : !!on; };   // (nothing said: by itself, in free flight)
  const leave = () => { for (const s of homely) { const i = list.indexOf(s); if (i >= 0) list.splice(i, 1); } homely.length = 0; lampA = lampB = null; };
  function household(dt) {
    const st = SPK.story, T = window.FLYTEST, b = SPK.book, free_ = !st.which && !st.on && SPK.place === 'bay' && !SPK.fly.wet, on = wanted !== null ? wanted && SPK.place === 'bay' : free_ && b && b.done && b.done[1]; if (!on || !st.lamps) { if (homely.length) leave(); return; } if (list.length > homely.length && wanted === null) { leave(); return; }
    if ((homeT -= dt) < 0) {   /* the two burning lamps nearest to the camera; Dot is at the first */
      homeT = 0.5; const c = SPK.cam; let a = null, ad = 170, e = null, ed = 170; for (const l of st.lamps) { if (!l.lit) continue; const d = Math.hypot(l.bowl[0] - c[0], l.bowl[1] - c[1], l.bowl[2] - c[2]) * (l === lampA ? 0.85 : 1); if (d < ad) { e = a; ed = ad; a = l; ad = d; } else if (d < ed) { e = l; ed = d; } }
      if (a !== lampA || e !== lampB || (a && !homely.length)) { leave(); lampA = a; lampB = e; for (const l of [a, e]) if (l) for (let i = 0; i < 3; i++) { const dot = l === a && !i, s = sm.add({ ember: 1, float: true, size: dot ? 1.45 : 2.0 + 0.25 * i, eyes: dot ? 1.2 : 1, high: dot ? 1.25 : 0, idle: false, mood: 'happy', x: l.bowl[0], y: l.bowl[1] + 2, z: l.bowl[2], tufts: 1 }); s.home = l; s.i = i; s.a = i * TAU / 3 + l.bowl[0]; s.hail = 0; homely.push(s); } }
    }
    for (const s of homely) {
      const l = s.home, w = 0.42 + 0.05 * s.i, d = me(s), near = d < 42 && S().mode !== 'stand'; s.a += dt * w * (s.hail > 0 && s.i === 0 ? 0.25 : 1); const r = 6.0 + 0.8 * s.i + 0.5 * Math.sin(s.t * 0.7 + s.i * 2), x = l.bowl[0] + Math.sin(s.a) * r, z = l.bowl[2] + Math.cos(s.a) * r; s.x = x; s.z = z; s.y = l.bowl[1] + 0.8 + 1.5 * s.i + 0.9 * Math.sin(s.t * 1.1 + s.i * 2.1);
      let yaw = s.a - PI / 2 + PI; s.hail = near ? 1 : Math.max(0, s.hail - dt); if (near || s.hail > 0) { const f = S(); yaw = Math.atan2(-(f.x - x), -(f.z - z)); if (!s.look) s.look = [0, 0, 0]; s.look[0] = f.x; s.look[1] = f.y + 2; s.look[2] = f.z; } else s.look = null; s.yaw += turnTo(s.yaw, yaw) * Math.min(1, 4 * dt); s.wave += ((s.hail > 0 && s.i === 0 ? 1 : 0) - s.wave) * Math.min(1, 6 * dt); if (near && s.i === 0 && chat <= 0) { chat = any(4, 8); say(rnd() < 0.7 ? 'giggle' : 'yay', s); }
    }
  }

  sm.step = function (dt) { if (!(dt > 0)) return; household(dt); puffs.t = Math.max(0, puffs.t - dt); asleep -= dt; waved -= dt; chat -= dt; for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; if (s && s.v) live(s, Math.min(dt, 0.05)); } };

  /* ================================================= into the list for the chip ================================================= */
  function inPicture(x, y, z, r) { const m = SPK.vp; x -= SPK.cam[0]; y -= SPK.cam[1]; z -= SPK.cam[2]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -r) return false; const a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13]; return Math.abs(a) < w + r * 3 && Math.abs(b) < w + r * 3; }
  function put(o, s) {
    const v = s.v, f = v.f, q = v.q, a = v.at, puffed = v.puff, br = 0.018 * Math.sin(s.t * 2.6 + v.sd * 9); D[o] = a[0]; D[o + 1] = a[1]; D[o + 2] = a[2]; D[o + 3] = s.size; D[o + 4] = q[0]; D[o + 5] = q[1]; D[o + 6] = q[2]; D[o + 7] = q[3]; D[o + 8] = v.sq + br; D[o + 9] = puffed; D[o + 10] = f[6]; D[o + 11] = v.ember; D[o + 12] = v.lx; D[o + 13] = v.ly; D[o + 14] = f[7]; D[o + 15] = v.cross; const shut = Math.max(f[0], v.lid); D[o + 16] = shut; D[o + 17] = f[1] * (1 - 0.8 * v.lid); D[o + 18] = f[2]; D[o + 19] = f[3];
    D[o + 20] = v.L[0]; D[o + 21] = v.L[1]; D[o + 22] = v.L[2]; D[o + 23] = v.chill; D[o + 24] = v.R[0]; D[o + 25] = v.R[1]; D[o + 26] = v.R[2]; D[o + 27] = v.sd; D[o + 28] = v.hx; D[o + 29] = v.hz; D[o + 30] = s.tufts + 0.4 * clamp(v.tip, 0, 1); D[o + 31] = s.eyes; D[o + 32] = f[4]; D[o + 33] = f[5]; D[o + 34] = f[8]; D[o + 35] = v.foot;
  }
  const LT = [0, 0, 0], ORANGE = [1.0, 0.46, 0.13]; let nLit = 0;
  function ready() {
    nNear = nFar = nHot = nLit = 0; if (!list.length) return; const c = SPK.cam, f = S(); let hx = 0, hy = 0, hz = 0, hw = 0;
    for (const s of list) {
      const v = s.v; if (!s.shown || !v) continue; if (s.act === 'ride') { if (!s.d || s.d.shown === false) continue; seat(s, 0); } const a = v.at, r = s.size * (1 + v.puff), d = v.far = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (d > 330) continue; const seen = inPicture(a[0], a[1] + r * 0.5, a[2], r), casts = d < 90 && Math.hypot(a[0] - f.x, a[2] - f.z) < SPK.reach + 6; if (!seen && !casts) continue;
      const near = d < 17 * s.size * (SPK.Q.detail > 1.2 ? 1.2 : 0.8) && nNear < 20; if (near) put(PER * nNear++, s); else if (nFar < ROOM) put(PER * (ROOM + nFar++), s); const em = Math.max(v.ember, v.tip * 0.6), top = v.ember < v.tip * 0.6; if (em > 0.03 && seen && nHot < ROOM) { const o = nHot++ * 8, z = top ? 0.72 * s.size : 0; HD[o] = a[0] + v.up[0] * z; HD[o + 1] = a[1] + v.up[1] * z; HD[o + 2] = a[2] + v.up[2] * z; HD[o + 3] = top ? s.size * 0.55 : s.size; HD[o + 4] = top || s.float || s.act === 'ride' ? 1 : 0; HD[o + 5] = v.puff; HD[o + 6] = 0; HD[o + 7] = em; }
      if (v.ember > 0.05) { const w = v.ember / (20 + d); hx += (a[0] - hx) * w / (hw + w); hy += (a[1] - hy) * w / (hw + w); hz += (a[2] - hz) * w / (hw + w); hw += w; nLit += v.ember; }
    }
    if (nLit > 0) { LT[0] = hx; LT[1] = hy + 0.7; LT[2] = hz; SPK.light(LT, 8 + Math.min(14, nLit * 1.2), ORANGE, Math.min(0.95, 0.38 + 0.06 * nLit)); } if (!built || !(nNear + nFar)) return; turn = (turn + 1) % 3; gl.bindBuffer(gl.ARRAY_BUFFER, buf[turn]); if (nNear) gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nNear * PER); if (nFar) gl.bufferSubData(gl.ARRAY_BUFFER, ROOM * PER * 4, D, ROOM * PER, nFar * PER);
    if (nHot) { gl.bindBuffer(gl.ARRAY_BUFFER, hbuf[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, HD, 0, nHot * 8); } gl.bindBuffer(gl.ARRAY_BUFFER, null); const st = sm.stats; st.near = nNear; st.far = nFar; st.tris = nNear * nI / 3 + nFar * nL / 3; st.draws = (nNear ? 2 : 0) + (nFar ? 2 : 0) + (nHot ? 1 : 0);
  }
  function draw() { if (!built || !(nNear + nFar)) return; SPK.use(prog); SPK.bindNoise(prog, 4); const V = va[turn]; if (nNear) { gl.bindVertexArray(V[0]); gl.drawElementsInstanced(gl.TRIANGLES, nI, gl.UNSIGNED_SHORT, 0, nNear); } if (nFar) { gl.bindVertexArray(V[2]); gl.drawElementsInstanced(gl.TRIANGLES, nL, gl.UNSIGNED_SHORT, 0, nFar); } gl.bindVertexArray(null); }
  function cast() { if (!built || !(nNear + nFar)) return; SPK.use(progS); const V = va[turn]; if (nNear) { gl.bindVertexArray(V[1]); gl.drawElementsInstanced(gl.TRIANGLES, nL, gl.UNSIGNED_SHORT, 0, nNear); } if (nFar) { gl.bindVertexArray(V[2]); gl.drawElementsInstanced(gl.TRIANGLES, nL, gl.UNSIGNED_SHORT, 0, nFar); } gl.bindVertexArray(null); }
  function clear() { if (!built || !nHot) return; SPK.use(progH); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(haloV[turn]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nHot); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); }
  (SPK.extras || (SPK.extras = [])).push({ id: 'smudges', ready, draw, cast, clear });

  /* ================================================= voices =================================================
     Small throats: a buzzing string through two soft hollows (that makes the vowel), very short, never loud. Never more than six at once */
  let hiss = null, hissX = null; const ends = [0, 0, 0, 0, 0, 0];
  function studio(at, loud, secs, must) {
    const s = SPK.sound.on && SPK.sound.share ? SPK.sound.share() : null; if (!s || !s.X || !s.out) return null; const X = s.X, now = X.currentTime; if (hissX !== X) { hissX = X; ends.fill(0); hiss = X.createBuffer(1, Math.round(X.sampleRate * 1.0), X.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    let i = ends.findIndex(e => e <= now); if (i < 0) { if (!must) return null; i = 0; for (let k = 1; k < 6; k++) if (ends[k] < ends[i]) i = k; if (must !== 2) return null; }
    let k = loud, side = 0; if (at) { const dx = at[0] - SPK.cam[0], dy = at[1] - SPK.cam[1], dz = at[2] - SPK.cam[2], d = Math.hypot(dx, dy, dz); if (d > 170) return null; k *= 1 / (1 + Math.max(0, d - 12) / 30); side = clamp((dx * Math.cos(SPK.yaw || 0) - dz * Math.sin(SPK.yaw || 0)) / Math.max(d, 6), -1, 1) * 0.75; } ends[i] = now + secs;
    const g = X.createGain(); g.gain.value = k; if (side && X.createStereoPanner) { const p = X.createStereoPanner(); p.pan.value = side; g.connect(p); p.connect(s.out); } else g.connect(s.out); return { X, g, t: now + 0.015 };
  }
  /* pts: [when 0..1, how high, ...]; V: [first hollow, second hollow] or two of them to glide between */
  const VOW = { a: [980, 1750], i: [430, 3000], u: [470, 1050], o: [640, 1200], e: [720, 2450] };
  function sing(q, t, d, pts, from, till, vol, shake) {
    const X = q.X, o = X.createOscillator(), e = X.createGain(), A = VOW[from], B = VOW[till || from]; o.type = 'sawtooth'; o.frequency.setValueAtTime(pts[1], t); for (let i = 2; i < pts.length; i += 2) o.frequency.exponentialRampToValueAtTime(pts[i + 1], t + pts[i] * d); if (shake) { const l = X.createOscillator(), lg = X.createGain(); l.frequency.value = shake; lg.gain.value = pts[1] * (shake > 12 ? 0.13 : 0.035); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05); }
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, d * 0.25)); e.gain.setValueAtTime(vol, t + d * 0.6); e.gain.exponentialRampToValueAtTime(0.0008, t + d); for (let k = 0; k < 2; k++) { const b = X.createBiquadFilter(), w = X.createGain(); b.type = 'bandpass'; b.Q.value = k ? 5 : 3.2; b.frequency.setValueAtTime(A[k], t); if (B !== A) b.frequency.linearRampToValueAtTime(B[k], t + d * 0.75); w.gain.value = k ? 0.55 : 1.15; o.connect(b); b.connect(w); w.connect(e); } e.connect(q.g); o.start(t); o.stop(t + d + 0.04);
  }
  function breath_(q, t, d, f0, f1, vol, flap) { const X = q.X, b = X.createBufferSource(), f = X.createBiquadFilter(), e = X.createGain(); b.buffer = hiss; b.loop = true; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, d * 0.3)); e.gain.exponentialRampToValueAtTime(0.0008, t + d); b.connect(f); if (flap) { const l = X.createOscillator(), lg = X.createGain(), m = X.createGain(); l.type = 'triangle'; l.frequency.value = flap; lg.gain.value = 0.45; m.gain.value = 0.55; l.connect(lg); lg.connect(m.gain); f.connect(m); m.connect(e); l.start(t); l.stop(t + d); } else f.connect(e); e.connect(q.g); b.start(t, Math.random() * 0.5); b.stop(t + d + 0.02); }
  function ping(q, t, f, d, vol, type) { const X = q.X, o = X.createOscillator(), e = X.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(e); e.connect(q.g); o.start(t); o.stop(t + d + 0.03); return o; }
  const PENTA = [0, 2, 4, 7, 9], bell = n => 392 * Math.pow(2, (Math.floor(n / 5) * 12 + PENTA[((n % 5) + 5) % 5]) / 12);
  /* name: [seconds it lasts, how loud, f(q, h: how high this one speaks, n)] */
  const SAY = {
    giggle: [0.85, 0.50, (q, h) => { const n = 4 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) { const t = q.t + i * 0.105 + (i > 2 ? 0.05 : 0), p = 640 * h * (1.14 - 0.055 * i) * (i === 3 ? 1.22 : 1); sing(q, t, 0.082, [0, p * 1.2, 1, p * 0.84], i % 2 ? 'i' : 'e', null, 0.55 - 0.04 * i); } }],
    squeak: [0.28, 0.42, (q, h, n) => { const p = 760 * h * (n || 1); sing(q, q.t, 0.10, [0, p * 0.9, 0.5, p * 1.45, 1, p * 1.15], 'i', null, 0.6); if (Math.random() < 0.5) sing(q, q.t + 0.13, 0.09, [0, p * 1.1, 0.6, p * 1.6, 1, p * 1.3], 'i', 'e', 0.5); }],
    ooh: [0.85, 0.42, (q, h) => sing(q, q.t, 0.72, [0, 470 * h, 0.35, 760 * h, 1, 590 * h], 'u', 'o', 0.6, 6)],
    aah: [1.1, 0.36, (q, h, n) => { if (n) sing(q, q.t, 0.8, [0, 900 * h, 0.3, 1050 * h, 1, 620 * h], 'a', 'o', 0.6, 9); else { sing(q, q.t, 0.95, [0, 560 * h, 0.2, 640 * h, 1, 380 * h], 'a', 'o', 0.55, 4.5); breath_(q, q.t + 0.45, 0.55, 1500, 700, 0.20); } }],
    sneeze: [1.7, 0.55, (q, h) => { const T = q.t + sm.TSCHI - 0.02; sing(q, q.t + 0.04, 0.27, [0, 470 * h, 1, 640 * h], 'a', null, 0.45); breath_(q, q.t + 0.04, 0.27, 900, 1800, 0.16); sing(q, q.t + 0.52, 0.36, [0, 560 * h, 1, 900 * h], 'a', null, 0.52); breath_(q, q.t + 0.52, 0.36, 1000, 2400, 0.2); breath_(q, T, 0.26, 4600, 1700, 0.95); sing(q, T + 0.03, 0.22, [0, 1150 * h, 1, 430 * h], 'i', 'u', 0.6); sing(q, T + 0.42, 0.14, [0, 720 * h, 1, 860 * h], 'u', null, 0.28); }],
    blow: [1.5, 0.42, q => breath_(q, q.t, 1.35, 1500, 620, 0.9, 19)], inhale: [1.6, 0.34, (q, h, n) => { const d = clamp(n || 1.4, 0.4, 2.5); breath_(q, q.t, d, 520, 2600, 0.6); sing(q, q.t + d * 0.45, d * 0.52, [0, 420 * h, 1, 980 * h], 'u', 'i', 0.22, 11); }],
    pant: [1.2, 0.36, (q, h) => { for (let i = 0; i < 4; i++) { const t = q.t + i * 0.28; breath_(q, t, 0.13, 1200, 1900, 0.32); breath_(q, t + 0.14, 0.13, 1700, 800, 0.42); sing(q, t + 0.14, 0.11, [0, 520 * h, 1, 400 * h], 'a', null, 0.26); } }],
    whee: [1.1, 0.46, (q, h) => sing(q, q.t, 0.95, [0, 620 * h, 0.35, 1240 * h, 0.7, 1080 * h, 1, 760 * h], 'u', 'i', 0.62, 8)],
    brr: [0.9, 0.36, (q, h) => { for (let i = 0; i < 2; i++) sing(q, q.t + i * 0.42, 0.36, [0, 450 * h, 0.5, 540 * h, 1, 430 * h], 'u', 'i', 0.5 - 0.1 * i, 17); for (let i = 0; i < 6; i++) ping(q, q.t + 0.03 + i * 0.13, 2300 + 300 * (i % 2), 0.03, 0.08, 'triangle'); }],
    uhoh: [0.7, 0.46, (q, h) => { sing(q, q.t, 0.15, [0, 700 * h, 1, 640 * h], 'a', null, 0.6); sing(q, q.t + 0.24, 0.30, [0, 520 * h, 0.3, 560 * h, 1, 430 * h], 'o', 'u', 0.6); }], yay: [0.7, 0.46, (q, h) => sing(q, q.t, 0.56, [0, 640 * h, 0.4, 1060 * h, 1, 900 * h], 'e', 'i', 0.65, 7)],
    boing: [0.6, 0.40, (q, h) => { for (let i = 0; i < 4; i++) { const o = ping(q, q.t + i * 0.085, (i % 2 ? 400 : 260) * h * (1 - 0.06 * i), 0.13, 0.55 - 0.11 * i, 'triangle'); o.frequency.exponentialRampToValueAtTime((i % 2 ? 250 : 470) * h * (1 - 0.06 * i), q.t + i * 0.085 + 0.12); } }],
    note: [0.45, 0.34, (q, h, n) => { n = clamp(n | 0, 0, 20); const f = bell(n >> 1); ping(q, q.t, f, 1.5, 0.52); ping(q, q.t, f * 2, 0.9, 0.16); ping(q, q.t, f * 2.76, 0.35, 0.10); if (n & 1) { ping(q, q.t + 0.07, bell((n >> 1) + 2), 1.3, 0.30); } }],
    wait: [0.6, 0.48, (q, h) => { sing(q, q.t, 0.13, [0, 600 * h, 1, 820 * h], 'u', 'a', 0.5); sing(q, q.t + 0.10, 0.34, [0, 820 * h, 0.4, 1010 * h, 1, 880 * h], 'a', 'i', 0.62, 8); breath_(q, q.t + 0.47, 0.05, 4200, 3000, 0.35); }],
  };
  /* at: a Smudge (then it has its own voice, and its mouth moves), or a place, or null */
  function say(name, at, n) { try { const w = SAY[name]; if (!w) return; const own = at && at.v; if (own && name !== 'sneeze' && name !== 'note' && name !== 'boing' && name !== 'blow' && name !== 'inhale') at.v.talk = w[0] * 0.8; const q = studio(own ? [at.x, at.y, at.z] : at, w[1], w[0], name === 'sneeze' || name === 'note' ? 2 : 0); if (q) w[2](q, own ? at.high : 0.94 + Math.random() * 0.14, n); } catch (e) { /* quiet, then: a sound must never stop the game */ } }
  sm.say = say; sm.MOODS = Object.keys(MOOD); sm.trial = { SAY, mould, live, homely, bell };
})();
/* ===== Chapter 1, the longer way: the Smudges steal a flame (a chase low through the wood, and a roll), blow out torches (when do they have to breathe in?), the way up through the haze from warm wind to warm wind,
   and what they really wanted. Dot, the smallest of them, rides along on your dragon's head ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, story = SPK.story, hand = story.hand, two = SPK.two, fly = SPK.fly, S = kit.S, I = fly.input, fx = kit.fx, sound = kit.sound, acts = SPK.acts, sm = SPK.smudges, lamps = story.lamps, PI = Math.PI, TAU = PI * 2;
  const { clamp, ease, sst, turnTo, far, ground, WARM, GOLD } = kit, num = v => typeof v === 'number' && Number.isFinite(v), page = typeof document !== 'undefined' && document.getElementById ? document : null;
  const hard = () => kit.brave && (!kit.mate || kit.braveMate), mateN = () => (kit.mate && kit.mate.n.seen ? kit.mate.n : null), thumb = () => Math.hypot(I.x, I.y) > 0.14, fire = () => kit.GIFTS[S.tribe][0] === 'fire';
  const isle = 2, head = 3, top = 4;
  acts.about[1] = { at: [1, 2], feat: ['toadstool', 'Bounce on five toadstools'], brave: ['torch', 'Every torch on the first try'] };

  /* ================================================= things of our own: toadstools, torches ================================================= */
  const P = [], N = [], C = [], K = [], IX = [], RANGE = {}; let np = 0;
  /* a shape turned on a wheel: [radius, height] from the bottom up. col(a, j): its colour, k: how much it shines by itself when it is lit */
  function lathe(prof, n, col, k, bend) {
    const k0 = np, m = prof.length; for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, [r, y] = prof[j], q = prof[Math.min(m - 1, j + 1)], p = prof[Math.max(0, j - 1)], tr = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tr, ty) || 1, b = bend ? bend(y) : [0, 0], c = col(a, j); P.push(Math.sin(a) * r + b[0], y, Math.cos(a) * r + b[1]); N.push(Math.sin(a) * ty / l, -tr / l, Math.cos(a) * ty / l); C.push(c[0], c[1], c[2]); K.push(k ? k(j) : 0); np++; }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; IX.push(a, b, d, a, d, c); }
  }
  function shape(name, f) { const a = IX.length; f(); RANGE[name] = [a, IX.length - a]; }
  function shapes() {
    const stem = [0.62, 0.55, 0.42], bend = y => [0.22 * Math.sin(y * 0.55), 0.10 * Math.sin(y * 0.4 + 1)];
    shape('stool', () => {
      lathe([[1.0, -1.2], [0.95, 0], [0.66, 0.8], [0.56, 2.2], [0.60, 3.5], [0.7, 4.0]], 12, (a, j) => stem.map(v => v * (0.7 + 0.08 * j)), null, bend); lathe([[0.62, 3.0], [1.35, 2.72], [1.30, 2.86], [0.62, 3.25]], 14, () => [0.74, 0.68, 0.56], null, bend);
      const at = y => [0.22 * Math.sin(4 * 0.55), 0.10 * Math.sin(4 * 0.4 + 1)]; lathe([[0.55, 3.85], [2.0, 3.72], [2.75, 3.62]], 22, () => [0.70, 0.58, 0.46], null, at); lathe([[2.75, 3.62], [3.0, 3.74], [3.05, 4.0], [2.86, 4.5], [2.4, 5.05], [1.7, 5.5], [0.85, 5.76], [0, 5.83]], 26, () => [0.62, 0.035, 0.022], () => 1, at);
      for (let i = 0; i < 13; i++) { const u = i ? 0.42 + 0.46 * ((i * 7) % 5) / 5 : 0, a = i * 2.4, r = u * 2.95, y = 3.72 + 2.1 * Math.sqrt(Math.max(0, 1 - Math.pow(r / 3.08, 2.3))), s = 0.44 - 0.16 * u, k0 = np, b = at(), nx = Math.sin(a) * u, nz = Math.cos(a) * u, ny = Math.sqrt(Math.max(0.05, 1 - u * u * 0.9)), L = Math.hypot(nx, ny, nz), ux = Math.cos(a), uz = -Math.sin(a), vx = ny * Math.sin(a), vy = -u, vz = ny * Math.cos(a); for (let q = 0; q <= 8; q++) { const w = q ? q / 8 * TAU : 0, e = q ? s : 0, h = q ? 0.0 : 0.13; P.push(Math.sin(a) * r + b[0] + (ux * Math.cos(w) + vx * Math.sin(w)) * e + nx / L * (0.05 + h), y + vy * Math.sin(w) * e + ny / L * (0.05 + h), Math.cos(a) * r + b[1] + (uz * Math.cos(w) + vz * Math.sin(w)) * e + nz / L * (0.05 + h)); N.push(nx / L, ny / L, nz / L); C.push(0.86, 0.82, 0.72); K.push(0.6); np++; } for (let q = 1; q <= 8; q++) IX.push(k0, k0 + (q % 8) + 1, k0 + q); }
    });
    const grey = [0.17, 0.165, 0.155], wood = [0.10, 0.060, 0.032], iron = [0.075, 0.07, 0.068];
    shape('torch', () => { lathe([[1.15, -4], [1.05, 0.2], [0.98, 0.55], [0.62, 0.62]], 10, () => grey); lathe([[0.42, 0.5], [0.36, 3.5], [0.33, 6], [0.30, 9.4]], 9, (a, j) => wood.map(v => v * (0.8 + 0.25 * (j & 1)))); for (const y of [2.6, 5.4, 8.2]) lathe([[0.36, y], [0.50, y + 0.08], [0.50, y + 0.30], [0.36, y + 0.38]], 10, () => iron);
      lathe([[0.30, 9.2], [0.62, 9.5], [1.12, 10.1], [1.38, 10.8], [1.46, 11.0], [1.34, 11.02], [1.18, 10.7], [0.5, 10.5], [0, 10.5]], 16, (a, j) => (j > 5 ? [0.02, 0.018, 0.017] : iron.map(v => v * (1.2 + 0.5 * (j === 4 ? 1 : 0))))); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = Math.sin(a), z = Math.cos(a); lathe([[0.10, 10.4], [0.14, 11.0], [0.10, 11.7], [0, 12.0]], 5, () => iron, null, y => { const k = 1.32 + 0.22 * Math.sin((y - 10.4) * 1.9); return [x * k, z * k]; }); } });
  }
  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform vec4 uAt, uEx; out vec3 vRp, vN, vO; out vec4 vC;   // uAt: place, size. uEx: cos and sin of the way it faces, squashed, lit
      void main() { vec3 p = aP; p.y *= uEx.z; p.xz *= 1.0 / sqrt(max(uEx.z, 0.2)); vec3 n = normalize(vec3(aN.x, aN.y / max(uEx.z, 0.3), aN.z)); vO = aP; vC = aC; vN = vec3(n.x * uEx.x + n.z * uEx.y, n.y, n.z * uEx.x - n.x * uEx.y); vRp = uAt.xyz - uCam + vec3(p.x * uEx.x + p.z * uEx.y, p.y, p.z * uEx.x - p.x * uEx.y) * uAt.w; gl_Position = uVP * vec4(vRp, 1.0); }`,
    FS = `${SPK.GLSL_NZ} in vec3 vRp, vN, vO; in vec4 vC; out vec4 outColor; uniform vec4 uEx;
      void main() { vec3 n = normalize(vN), v = normalize(-vRp), a = vC.rgb * (0.78 + 0.44 * nzV(vO.xz * 1.3 + vO.y * 1.7)); float s = vC.a, ao = 0.45 + 0.55 * smoothstep(-0.2, 2.2, vO.y); float back = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.0); vec3 g = s * a * (uEx.w * 2.2 + 0.10 * back);
        outColor = vec4(finish(air(lit(a, n, v, vRp, mix(0.8, 0.34, step(0.5, s)), 0.04, ao, shadowAt(vRp, n)) + g, vRp)), 1.0); }`;
  /* the sea of clouds round the peak: one cloth of soft hills, only drawn while you are above it. The peaks look out of it like islands */
  const CLOUD_V = `layout(location=0) in vec2 aP; uniform vec4 uAt; out vec3 vRp, vN; out float vH;
      void main() { vec2 p = aP + uAt.xy; float t = uTime * 0.35; vec3 s = vec3(0.0); vec4 w;   // (four rounds of waves that cross each other; their slopes give the light)
        w = vec4(0.031, 0.017, 1.0, 3.4); { float a = dot(p, w.xy) + t; s += vec3(cos(a) * w.xy * w.w, sin(a) * w.w); } w = vec4(-0.023, 0.041, 2.1, 3.0); { float a = dot(p, w.xy) - t * 0.7 + w.z; s += vec3(cos(a) * w.xy * w.w, sin(a) * w.w); }
        w = vec4(0.083, 0.052, 0.4, 1.7); { float a = dot(p, w.xy) + t * 1.3 + w.z + 1.4 * sin(p.y * 0.031); s += vec3(cos(a) * w.xy * w.w, sin(a) * w.w); } w = vec4(-0.061, 0.118, 4.0, 1.3); { float a = dot(p, w.xy) + t + w.z + 1.2 * sin(p.x * 0.043); s += vec3(cos(a) * w.xy * w.w, sin(a) * w.w); }
        vH = s.z / 9.4; vN = vec3(-s.x, 1.0, -s.y); vRp = vec3(p.x, uAt.z + s.z, p.y) - uCam; gl_Position = uVP * vec4(vRp, 1.0); }`,
    CLOUD_F = `${SPK.GLSL_NZ} in vec3 vRp, vN; in float vH; out vec4 outColor; uniform vec4 uAt;
      void main() { vec2 q = vRp.xz + uCam.xz; float a = nzV(q * 0.045 + uTime * 0.006), b = nzV(q * 0.13 - uTime * 0.01), c = nzV(q * 0.42); vec3 n = normalize(normalize(vN) + vec3(a - 0.5, 0.0, b - 0.5) * 1.5 + vec3(b - 0.5, 0.0, c - 0.5) * 0.55); float l = clamp(dot(n, uSun) * 0.62 + 0.38, 0.0, 1.0), h = clamp(0.5 + 0.5 * vH + 0.5 * (a - 0.5), 0.0, 1.0); vec3 v = normalize(-vRp); float s = pow(clamp(dot(-v, uSun), 0.0, 1.0), 6.0);
        vec3 col = mix(vec3(0.10, 0.16, 0.34), vec3(0.50, 0.50, 0.58), h) * 0.75 + uSunCol * vec3(0.30, 0.235, 0.150) * l * l * (0.35 + 0.65 * h) + uSunCol * s * 0.35; float d = length(vRp.xz); vec3 sky = skyCol(normalize(vec3(vRp.x, 0.05 * d, vRp.z))); outColor = vec4(finish(ring(mix(col, sky, smoothstep(260.0, 640.0, d) * 0.92), vRp)), uAt.w); }`;
  let cloudP = null, cloudV = null, cloudN = 0; const CX = -70, CZ = -170, SEAY = 101; function buildClouds() {
    const V = [], IX2 = [], R = 46, A = 88; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const r = 700 * Math.pow(j / R, 1.7), a = i / A * TAU; V.push(Math.sin(a) * r, Math.cos(a) * r); } for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; IX2.push(a, c, d, a, d, b); } cloudN = IX2.length;
    cloudP = SPK.program(CLOUD_V, CLOUD_F); cloudV = gl.createVertexArray(); gl.bindVertexArray(cloudV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(IX2), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  let early = 0; const sink = () => SEAY - 34 * sst(1, 0, haze);   // (when the lamp burns it sinks away)
  function drawClouds() { if (!early && (haze < 0.03 || SPK.cam[1] < sink() + 4)) return; SPK.use(cloudP); SPK.bindNoise(cloudP, 4); gl.uniform4f(cloudP.u('uAt'), CX, CZ, sink(), 1); const thin = early ? early-- > 1 : haze < 0.97; if (thin) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(cloudP.u('uAt'), CX, CZ, sink(), haze); } gl.bindVertexArray(cloudV); gl.drawElements(gl.TRIANGLES, cloudN, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); if (thin) gl.disable(gl.BLEND); }
  let prog = null, progS = null, vao = null; const props = [], stand = (kind, x, y, z, yaw, size) => { const p = { kind, x, y, z, yaw: yaw || 0, size: size || 1, sq: 1, v: 0, lit: 0, seen: false, casts: false }; props.push(p); return p; };
  function build() {
    if (prog || typeof gl === 'undefined' || !gl || !SPK.program) return; shapes(); const D = new Float32Array(np * 10); for (let i = 0; i < np; i++) { for (let e = 0; e < 3; e++) { D[i * 10 + e] = P[i * 3 + e]; D[i * 10 + 3 + e] = N[i * 3 + e]; D[i * 10 + 6 + e] = C[i * 3 + e]; } D[i * 10 + 9] = K[i]; }
    prog = SPK.program(VS, FS); progS = SPK.program(VS, 'out vec4 outColor; void main() { outColor = vec4(1.0); }'); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); [[3, 0], [3, 12], [4, 24]].forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(IX), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); P.length = N.length = C.length = K.length = 0;
  }
  function inPicture(x, y, z, r) { const m = SPK.vp; x -= SPK.cam[0]; y -= SPK.cam[1]; z -= SPK.cam[2]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -r) return false; const a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13]; return Math.abs(a) < w + r * 3 && Math.abs(b) < w + r * 3; }
  function paint(PR, shadow) { let some = false; for (const p of props) if (shadow ? p.casts : p.seen) { some = true; break; } if (!some) return; SPK.use(PR); if (!shadow) SPK.bindNoise(PR, 4); gl.bindVertexArray(vao); for (const p of props) { if (!(shadow ? p.casts : p.seen)) continue; const r = RANGE[p.kind]; gl.uniform4f(PR.u('uAt'), p.x, p.y, p.z, p.size); gl.uniform4f(PR.u('uEx'), Math.cos(p.yaw), Math.sin(p.yaw), p.sq, p.lit); gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_SHORT, r[0] * 2); } gl.bindVertexArray(null); }
  story.prepare.push(build, () => { if (!cloudP && typeof gl !== 'undefined' && gl && SPK.program) buildClouds(); });

  /* everything is drawn once, very small, while the page loads: then the graphics chip has it ready, and nothing stops in the middle of a flight */
  { const was = story.rehearse; let two_ = null; story.rehearse = function (on) { was(on); if (on && !two_) { build(); if (!cloudP && typeof gl !== 'undefined' && gl && SPK.program) buildClouds(); early = 6; two_ = ['stool', 'torch'].map((k, i) => stand(k, S.x - Math.sin(S.yaw) * 12 + i * 5, S.y - 3, S.z - Math.cos(S.yaw) * 12, 0, 0.6)); } else if (!on) { early = 0; for (const p of two_ || []) props.splice(props.indexOf(p), 1); two_ = null; } }; }
  /* ---------- the haze round the mountain: a white sea with a sharp top, thick below, nothing above. (k: how much of it there is) ---------- */
  let clear_ = 0; const WHITE = [0.10, 0.135, 0.215]; let haze = 0, hazeTo = 0; function hazy() {
    if (haze < 0.004) return; const E = SPK.E, k = haze * (1 - 0.62 * clear_), y = SPK.cam[1], over = Math.max(0, y - 48), up = sst(SEAY + 3, SEAY + 10, y);
    const A = 0.044 * k * (1 - up); E.air[0] = E.air[0] * (1 - k * (1 - up)) + A * Math.exp(over * 0.002); E.air[1] = E.air[1] * (1 - k) + 0.002 * k; E.air[2] = E.air[2] * (1 - k) + (9 + 30 * up) * k; E.air[3] = Math.max(E.air[3], 0.985 * k * (1 - up)); const d = (1 - up) * k; for (let i = 0; i < 3; i++) { E.hor[i] += (WHITE[i] - E.hor[i]) * d * 0.96; E.zen[i] += (WHITE[i] * 0.85 - E.zen[i]) * d * 0.95; E.sunCol[i] *= 1 - 0.72 * d; }
  }
  SPK.extras.unshift({ id: 'smoke', ready() { if (SPK.place !== 'bay') return; hazy(); if (!prog) return; for (const p of props) { const d = Math.hypot(p.x - SPK.cam[0], p.z - SPK.cam[2]); p.seen = d < 260 && inPicture(p.x, p.y + 4 * p.size, p.z, 7 * p.size); p.casts = d < 200 && Math.hypot(p.x - S.x, p.z - S.z) < SPK.reach + 10; } }, draw(wet) { if (prog && !wet && SPK.place === 'bay') paint(prog, false); }, cast() { if (prog && SPK.place === 'bay' && SPK.deep.under < 0.5) paint(progS, true); }, clear(wet) { if (cloudP && !wet && SPK.place === 'bay') drawClouds(); } });

  const ME = [0, 0, 0]; const step1 = fly.step; fly.step = function (dt) { step1.call(fly, dt); ME[0] = S.x; ME[1] = S.y + 2; ME[2] = S.z; };   // (where your dragon is, for all eyes that look at it: one place for all, worked out once a picture)
  /* ---------- a camera of our own for the moments when faces count: shoot(place, looked at, opening) is asked for in every picture; the usual camera glides there and back ---------- */
  const shot = { pos: [0, 0, 0], at: [0, 0, 0], fov: 50, k: 0, on: 0, fast: 2 }, look0 = fly.look; function shoot(px, py, pz, ax, ay, az, fov, fast) { shot.pos[0] = px; shot.pos[1] = py; shot.pos[2] = pz; shot.at[0] = ax; shot.at[1] = ay; shot.at[2] = az; shot.fov = fov; shot.on = 2; shot.fast = fast || 2.4; }
  fly.look = function (dt, aspect) {
    const c = look0.call(fly, dt, aspect), on = shot.on > 0; if (dt > 0) { shot.on--; shot.k = on ? Math.min(1, shot.k + dt * shot.fast * 0.45) : Math.max(0, shot.k - dt * 0.9); } if (!on && shot.k > 0.6) { const p = shot.pos, a = shot.at, x = a[0] - p[0], y = a[1] - p[1], z = a[2] - p[2], u = c.at[0] - c.pos[0], v = c.at[1] - c.pos[1], w = c.at[2] - c.pos[2]; if (x * u + y * v + z * w < 0.6 * Math.hypot(x, y, z) * Math.hypot(u, v, w)) shot.k = 0; } if (shot.k < 0.003) return c; const slim = clamp(1.2 / aspect, 1, 1.55), k = sst(0, 1, shot.k), p = shot.pos, a = shot.at; for (let i = 0; i < 3; i++) { const q = a[i] + (p[i] - a[i]) * (1 + (slim - 1) * 0.55); c.pos[i] += (q - c.pos[i]) * k; c.at[i] += (a[i] - c.at[i]) * k; }
    if (shot.k < 1) { const x = c.pos[0] - S.x, y = c.pos[1] - S.y - 1.5, z = c.pos[2] - S.z, q = Math.hypot(x, y, z) || 1, need = 10 * Math.sin(Math.min(1, shot.k * 1.2) * PI); if (q < need) { c.pos[0] += x / q * (need - q); c.pos[1] += (y / q + 0.7) * (need - q); c.pos[2] += z / q * (need - q); } }   // (never through its wings on the way)
    c.pos[1] = Math.max(c.pos[1], fly.floor(c.pos[0], c.pos[2]) + 0.8); c.fov += (shot.fov * (1 + (slim - 1) * 0.6) - c.fov) * k; c.roll *= 1 - k; return c;
  };

  /* ================================================= the lane through the wood ================================================= */
  /* a smooth way of places two apart. at(u) puts place and direction into OUT; near(x, z, u): where along it somebody is */
  const OUT = { x: 0, z: 0, tx: 0, tz: 1 }; let way = null;
  function rail(pts) {   // (it goes round and round: the last place is the first one again)
    const m = pts.length - 1, raw = [], g = i => pts[((i % m) + m) % m]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 16; k++) { const t = k / 16, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); raw.push([0, 1].map(e => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } raw.push(pts[pts.length - 1]);
    const X = [], Z = []; let left = 0; for (let i = 0; i < raw.length - 1; i++) { const [ax, az] = raw[i], [bx, bz] = raw[i + 1], l = Math.hypot(bx - ax, bz - az); let t = left; while (t < l) { X.push(ax + (bx - ax) * t / l); Z.push(az + (bz - az) * t / l); t += 2; } left = t - l; } const n = X.length, L = n * 2;
    return { L, at(u) { u = (((u / 2) % n) + n) % n; const i = Math.min(n - 1, Math.floor(u)), t = u - i, j = (i + 1) % n, a = (i + n - 1) % n, b = (i + 2) % n, dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; OUT.x = X[i] + (X[j] - X[i]) * t; OUT.z = Z[i] + (Z[j] - Z[i]) * t; OUT.tx = dx / l; OUT.tz = dz / l; return OUT; },
      near(x, z, u, span) { let best = u, bd = 1e9; const i0 = u === undefined ? 0 : Math.floor((u - span) / 2), i1 = u === undefined ? n - 1 : Math.ceil((u + span) / 2); for (let i = i0; i <= i1; i++) { const j = ((i % n) + n) % n, d = (X[j] - x) * (X[j] - x) + (Z[j] - z) * (Z[j] - z); if (d < bd) { bd = d; best = i * 2; } } this.d = Math.sqrt(bd); return best; } };
  }
  /* while somebody chases along the lane the tree tops beside it do not lift the dragon: it stays low between the trunks */
  let low = 0; const tops0 = fly.tops; fly.tops = (x, z) => { if (haze > 0.9 && Z && Z.i >= COLS.length && !Z.lift) return Math.max(tops0(x, z), SEAY + 3);   // (the sea of clouds carries you)
    if (low > 0 && way && SPK.place === 'bay' && !fly.wet && x < 6 && x > -160 && z > 140 && z < 240) { way.near(x, z); if (way.d < 17) return Math.max(ground(x, z), fly.sea); } return tops0(x, z); };
  /* the lane holds you: with no thumb on the stick the dragon follows it by itself; whoever steers may sway, and is pushed back softly at the edge */
  let mine = 0, still = 0; const V = [0, 0, 0]; function hold(dt, cruise, k) {
    mine = way.near(S.x, S.z, mine, 34); if (S.mode !== 'fly') return; const off = way.d, o = way.at(mine), side = (S.x - o.x) * o.tz - (S.z - o.z) * o.tx, q = way.at(mine + 13 + off * 0.5), want = Math.atan2(S.x - q.x, S.z - q.z), diff = turnTo(S.yaw, want), free = Math.abs(I.x) < 0.14; if (off > 60) return;
    still = Math.hypot(I.x, I.y) > 0.12 || I.power || I.flap ? 0 : still + dt; if (still > 4 && !kit.brave) S.speed += (Math.min(S.speed, 8) - S.speed) * (1 - Math.exp(-1.5 * dt));   // (nobody touches it: it dawdles)
    if (free) S.turn += (clamp(-diff * 2.0, -1, 1) - S.turn) * (1 - Math.exp(-6 * dt)); else if (off > 4) { const e = sst(4, 10, off) * k; S.yaw += diff * e * 1.8 * dt; S.turn *= 1 - e * 0.8 * dt; } if (off > 4) { way.at(mine); const e = Math.min(9, (off - 4) * 1.6) * k * dt * -Math.sign(side); S.x += OUT.tz * e; S.z -= OUT.tx * e; }
    const g = ground(S.x, S.z) + 4.4, y = I.y > 0.2 ? 3 : I.y < -0.2 ? -2 : 0; S.pitch += (clamp((g + y - S.y) * 0.11, -0.65, 0.45) - S.pitch) * (1 - Math.exp(-4 * dt)); if (S.y > g + 6) S.lift = Math.min(S.lift, 4); if (S.y > g + 7 && up < 1) S.y -= Math.min(14, (S.y - g - 7) * 1.5) * dt; const c = I.flap ? cruise + 7 : cruise; if (S.speed > c) S.speed += (c - S.speed) * (1 - Math.exp(-2.5 * dt));
  }

  /* ---------- toadstools: whoever touches one is thrown up a little (boing), each a note higher ---------- */
  const STOOLS = [[24, -4.2], [52, 4.4], [84, -4.0], [118, 3.6], [150, -4.6], [184, 4.2], [214, -3.8]]; let stools = [], bounces = 0, up = 0, brag = 0;
  function plant() { if (stools.length) return; if (!way) way = rail(SPK.land.bay.LANE); for (const [u, s] of STOOLS) { const o = way.at(u), x = o.x + o.tz * s, z = o.z - o.tx * s, t = stand('stool', x, ground(x, z), z, u, 0.86 + 0.24 * ((u * 7) % 5) / 5); t.hit = 0; t.rest = 0; stools.push(t); } }
  function stepStools(dt) {
    if (brag && G && G.ph === 'chase' && G.since > 2.6 && G.since < 5) { brag = 0; kit.ui.say('Five toadstools! Boing!', 2600); }   // (said when nobody else is speaking)
    for (const t of stools) { t.v += ((1 - t.sq) * 190 - t.v * 6.5) * dt; t.sq = clamp(t.sq + t.v * dt, 0.45, 1.5); t.rest -= dt; t.lit = ease(t.lit, t.hit ? 0.55 + 0.25 * Math.sin(S.t * 3 + t.x) : 0, 3, dt); const d = Math.hypot(S.x - t.x, S.z - t.z); if (t.rest < 0 && d < 3.9 * t.size && S.y < t.y + 9.5 * t.size && S.mode === 'fly') { t.rest = 1.6; t.v = -9; up = 15; const n = t.hit ? 1 : 0; if (!t.hit) { t.hit = 1; bounces++; } V[0] = t.x; V[1] = t.y + 5.6 * t.size; V[2] = t.z; sm.say('boing', V, bounces); sm.say('note', V, 4 + 2 * bounces); fx.burst('poof', V, { size: 1.5, n: 10, color: [1.0, 0.72, 0.35] }); fx.burst('star', V, { size: 1, n: 5 }); if (bounces === 5 && !n) { if (!kit.brave) kit.feat(); brag = 1; } } }
    if (up > 0.1 && S.mode === 'fly') { S.y += up * dt; up -= 21 * dt; } else up = 0;
  }

  /* ================================================= Dot, on your head ================================================= */
  let dot = null, blot = null; function adopt(quiet) { if (!dot) dot = sm.add({ x: S.x, y: S.y + 3, z: S.z, size: 1.2, mood: 'happy', dot: 1 }); dot.shown = true; if (sm.ride) sm.ride(dot, SPK.me); if (!quiet) sm.say('yay', null, 1); }
  function stepDot() { if (dot && !sm.ride && acts.now && acts.now.id !== 'cold') { const h = kit.dragon.spot(SPK.me, 'head'); dot.x = h.p[0] - h.f[0] * 0.5; dot.y = h.p[1] + 0.55; dot.z = h.p[2] - h.f[2] * 0.5; dot.yaw = S.yaw; } const m = kit.mate; if (dot && m && m.d && !blot) { blot = sm.add({ x: S.x, y: S.y, z: S.z, size: 1.2, tufts: 2, mood: 'happy' }); if (sm.ride) sm.ride(blot, m.d); } else if (blot && (!m || (sm.ride && blot.on !== undefined && blot.on !== null && blot.on !== m.d))) { sm.remove(blot); blot = null; } if (dot) dot.goal = fly.goal; if (blot) blot.goal = fly.goal; }

  /* ---------- the flame button for those who have no fire: while an act needs it, the branch flares when they press. warm: a golden, friendly breath, for everybody ---------- */
  const FLAME = '<svg viewBox="0 0 24 24"><path d="M12.6 2c.6 3.6 5.4 5.600 5.4 11a6 6 0 0 1-12 .3c0-2.600 1.500-4 2.300-5.800.9.6 1.400 1.300 1.700 2.200C11.300 7.600 12.400 5 12.600 2z"/></svg>';
  let dressed = ''; function dress(kind) { if (kind === dressed) return; dressed = kind; const b = page && page.getElementById('power'); if (!kind) { if (b && SPK.book && SPK.book.gift) SPK.book.gift(); fly.gift = kit.GIFTS[S.tribe][0]; return; } if (b) { b.innerHTML = FLAME; b.dataset.gift = 'fire'; } fly.gift = 'none'; }
  story.dress = dress;
  /* fire on a place, from the mouth or from the branch: true while it really arrives there */
  let pressed = 0; const D = [0, 0, 0]; function blaze(to, dt, reach) {
    S.aim = to; S.near = true; if (S.mode === 'lift') aimHead(dt, fire() && I.power); if (fire()) return S.breath > 0 && kit.held > 0.18 && Math.hypot(to[0] - S.x, to[1] - S.y - 1.5, to[2] - S.z) < reach; const on = I.power; pressed = on ? pressed + dt : Math.max(0, pressed - 0.3 * dt); const t = hand.brand(); if (!on || !t) return false; const l = Math.hypot(to[0] - t[0], to[1] - t[1] + 3, to[2] - t[2]) || 1; D[0] = (to[0] - t[0]) / l; D[1] = (to[1] - t[1] + 3) / l; D[2] = (to[2] - t[2]) / l; fx.stream('fire', t, D, to, dt, 0.8, hand.branch); return pressed > 0.18 && l < reach + 3;
  }

  /* ================================================= act 2: stop, little thieves! ================================================= */
  const flame = [0, 0, 0], tmp = [0, 0, 0], TREES = 5; let gang = [], riders = [], theirs = [], G = null;
  const seat5 = [[0, 2.6, 0.2], [2.5, 1.9, 0.4], [-2.5, 1.9, 0.4], [0.2, 1.7, -3.6], [0, 0, 0]];   // where they sit on a dragon: across, up, forwards (the last one: on its head)
  function sitOn(s, i, d) { if (i === 4) { const h = kit.dragon.spot(d, 'head'); s.x = h.p[0] - h.f[0] * 0.3; s.y = h.p[1] + 0.45; s.z = h.p[2] - h.f[2] * 0.3; } else { const q = d.pose, [x, y, z] = seat5[i], cr = Math.cos(q.roll), sr = Math.sin(q.roll), a = x * cr + y * sr, b = y * cr - x * sr + (i === 1 || i === 2 ? 0.7 * Math.sin((q.flap || 0) * TAU) * (1 - (q.glide || 0)) : 0), cy = Math.cos(q.yaw), sy = Math.sin(q.yaw), cp = Math.cos(q.pitch), sp = Math.sin(q.pitch), f = z * cp - b * sp, h = b * cp + z * sp; s.x = q.x + a * cy - f * sy; s.y = q.y + h; s.z = q.z - a * sy - f * cy; } s.yaw = d.pose.yaw + PI + 0.5 * Math.sin(s.t * 2 + i); }
  function rim(l, i, n, out) { const a = G.dir + 0.2 + PI + (i % 2 ? 1 : -1) * (0.27 + 0.56 * Math.floor(i / 2)), r = (kit.things.LIP || [3.05])[0]; tmp[0] = l.bowl[0] + Math.sin(a) * (r + (out || 0)); tmp[1] = l.bowl[1] - (kit.things.BOWL || 13.2) + (kit.things.LIP || [0, 13.66])[1]; tmp[2] = l.bowl[2] + Math.cos(a) * (r + (out || 0)); return tmp; }
  const chase = acts.add(1, { id: 'chase',
    start() {
      if (!way) way = rail(SPK.land.bay.LANE); plant(); const l = lamps[isle]; story.chased = 1; G = { ph: 'come', t: 0, u: 6, v: 0, n: 0, h: 0, tT: 9, from: [0, 0, 0], since: 0, ridden: false, mateFree: false, done: false, who: '', lost: 0, idle: 0 }; gang = []; riders = []; theirs = []; bounces = 0; for (const t of stools) t.hit = 0; mine = 0;
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = 15 + (i % 3) * 3, x = l.bowl[0] + Math.sin(a) * r, z = l.bowl[2] + Math.cos(a) * r, s = sm.add({ x, y: ground(x, z), z, yaw: a, size: 1.75, mood: 'naughty', shown: false, idle: false }); s.off = [0, 4, -4, 7, 3, -6, 9, -2, 6][i]; s.side = [0, -2.6, 2.8, 2.2, -3.4, -1.2, -1.8, 3.6, 0.8][i]; s.ph = i * 0.37; gang.push(s); }
      G.dir = Math.atan2(S.x - l.bowl[0], S.z - l.bowl[2]); S.aim = null; S.near = S.hang = false; kit.ui.pulse('power', false); kit.ui.arrow(null); for (const k of [0, 1, 2]) flame[k] = l.bowl[k]; if (S.mode === 'fly') fly.watch({ at: [l.bowl[0], l.bowl[1] + 0.6, l.bowl[2]], fov: 40, near: 21 });
    },
    step(dt, t) { hand.brand(); G.t += dt; stepStools(dt); PH[G.ph](dt, G.t); stepDot(); },
    stop() { story.out = false; if (S.mode === 'watch') fly.unwatch(); low = 0; for (const s of gang) sm.remove(s); for (const s of riders) sm.remove(s); for (const s of theirs) sm.remove(s); gang = []; riders = []; theirs = []; G = null; kit.ui.pulse('flap', false); },
    share() { return G ? { p: G.ph === 'chase' ? 1 : 0, u: Math.round(G.u * 10) / 10 } : null; },
    heard(w) { if (G && !two.host && w.p === 1 && G.ph === 'chase' && num(w.u)) G.hu = w.u + Math.round((G.u - w.u) / way.L) * way.L; },
    news(m) {
      if (!G) return; if (m.k === 'catch' && num(m.n) && (G.ph === 'chase' || G.ph === 'come')) { if (G.ph === 'come') { fly.unwatch(); story.out = true; mine = way.near(S.x, S.z); G.u = mine + 14; G.pm = undefined; for (const q of gang) { q.shown = true; q.ran = 1; } go('chase'); } while (G.n < Math.min(4, m.n) && G.ph === 'chase') caught(false); } else if (m.k === 'got') { if (G.ph !== 'home') { take('mate'); } } else if (m.k === 'off') { const p = kit.mate && kit.mate.n; throwOff(theirs, p || S); G.mateFree = true; if (m.all && riders.length && G.ph === 'chase' && p && Math.hypot(p.x - S.x, p.z - S.z) < 45 && !hard()) shaken(true); }
    },
    alone() { if (G) { G.mateFree = true; for (const s of theirs) sm.remove(s); theirs = []; if (G.who === 'mate') { G.who = 'me'; } } },
  });
  const go = p => { G.ph = p; G.t = 0; }, gangAt = (s, u, side) => { const o = way.at(u); tmp[0] = o.x + o.tz * side; tmp[2] = o.z - o.tx * side; tmp[1] = ground(tmp[0], tmp[2]); return o; };
  const PH = {   // (what happens one after the other)
    /* they come from everywhere, sit down round the flame, and one of them has a tickle in the nose */
    come(dt, t) {
      const l = lamps[isle], b = l.bowl, sd = Math.sin(G.dir + 0.2), cd = Math.cos(G.dir + 0.2), z = t < 5.2 ? 0 : 1.6; if (t > 0.7 && t < 6.6) shoot(b[0] + sd * (10.5 - z), b[1] + 6.4 - z * 1.6, b[2] + cd * (10.5 - z), b[0], b[1] + 0.9, b[2], 46, 2.8); for (let i = 0; i < gang.length; i++) { const s = gang[i], t0 = 0.25 + i * 0.17; s.look = b; if (!s.st && t > t0) { s.st = 1; s.shown = true; rim(l, i, 9, 3.2); s.mood = 'wow'; sm.hop(s, (s.x + tmp[0]) / 2, ground((s.x + tmp[0]) / 2, (s.z + tmp[2]) / 2), (s.z + tmp[2]) / 2, 0.5, 2.2, q => { rim(l, i, 9); q.mood = 'happy'; sm.hop(q, tmp[0], tmp[1], tmp[2], 0.75, 5, k => { k.yaw = Math.atan2(k.x - b[0], k.z - b[2]); k.paws = 1; k.mood = 'happy'; k.st = 2; }); }); if (i % 3 === 0) sm.say('whee', [s.x, s.y, s.z], i); } if (s.st === 2 && t < 5) s.ember = ease(s.ember, 0.4, 1.5, dt); }
      if (t < 5) l.size = Math.min(l.size, 1 - 0.68 * sst(1.2, 3.4, t));
      if (tick(t, dt, 1.0)) SPK.scene.say('Smudges', 'We are the Smudges! Ooh, warm!'); if (tick(t, dt, 5.4)) SPK.scene.say('Smudges', 'Oops.'); if (tick(t, dt, 2.7)) sm.say('aah', b, 0); if (tick(t, dt, 3.88)) sm.sneeze(gang[0]);   // (the sneeze itself comes 1.12 seconds later)
      if (tick(t, dt, 5.0)) { story.out = !!hand.branch;   /* (the burning branch goes out as well) */ hand.snuff(l); story.count = 2; kit.ui.marks('lamp', 2, 5); fx.burst('steam', l.halo, { size: 2.6, n: 9 }); fx.burst('smoke', b, { size: 2.2, n: 7 }); sound.play('sizzle', { at: b }); kit.murk(0.74, 1.4); for (const s of gang) { s.ember = 0.03; s.mood = 'scared'; s.paws = 0; s.look = [b[0] + sd * 12, b[1] + 3, b[2] + cd * 12]; s.yaw = G.dir + PI; } sm.say('uhoh', b, 0); }
      if (tick(t, dt, 6.0)) { for (const s of gang) { s.mood = 'naughty'; } sm.say('giggle', b, 0); sm.say('giggle', b, 3); flame[1] = b[1] + 1; } if (tick(t, dt, 6.5)) { for (let i = 0; i < gang.length; i++) { const s = gang[i]; gangAt(s, way.near(S.x, S.z) + 26 + s.off, s.side); sm.hop(s, tmp[0], tmp[1], tmp[2], 1.0 + 0.06 * i, 7 + (i % 3), q => { q.ran = 1; }); } }
      if (t > 5.8) { const s = gang[0]; flame[0] = s.x; flame[1] = s.y + 2.4 * s.size; flame[2] = s.z; glowFlame(0.8); } if (t > 6.6) { const dx = flame[0] - b[0], dz = flame[2] - b[2], q = Math.hypot(dx, dz) || 1; shoot(b[0] - dx / q * 9, b[1] + 6.5, b[2] - dz / q * 9, flame[0], flame[1], flame[2], 44, 3.4); }
      if (t > 7.9) { mine = way.near(S.x, S.z); { const u = way.near(gang[0].x, gang[0].z), h = way.L / 2; G.u = mine + Math.max(10, ((u - mine + h) % way.L + way.L) % way.L - h); } G.pm = undefined; go('chase'); fly.unwatch(); S.speed = 10; kit.ui.say('Stop, little thieves!', 3600); }
    },
    chase(dt, t) {
      low = 1; const br = hard(), m = mateN(), pm = m ? way.near(m.x, m.z, G.pm === undefined ? mine : G.pm, G.pm === undefined ? way.L / 2 : 40) : -1e9, with_ = m && way.d < 50; G.pm = with_ ? pm : undefined; hold(dt, br ? 15 : 12, br ? 0.55 : 1); const front = with_ ? Math.max(mine, pm) : mine; G.since += dt; G.tT += dt;
      /* how far ahead they run: first well ahead, then little by little the one with the flame gets tired */
      if (theirs.length && !G.mateFree) { G.wt = (G.wt || 0) + dt; if (G.wt > (br ? 17 : 9)) { throwOff(theirs, m || S); G.mateFree = true; } }   // (his iPad is asleep)
      const busy = riders.length > 0 || (theirs.length > 0 && !G.mateFree), lead = busy ? 13 : br ? Math.max(-6, 17 - 1.3 * Math.max(0, G.since - 4)) : Math.max(-5, 14 - 1.9 * Math.max(0, G.since - 4)); let v = clamp(S.speed * 0.9 + (front + lead - G.u) * 1.7, 0, G.tT < 1.2 ? 34 : br ? 21.5 : 17); if (busy) v = Math.min(v, 5); if (G.charm > 0) { G.charm -= dt; v = Math.min(v, 4); } if (busy && G.u < front + 9) v = Math.max(v, S.speed + 3); if (G.u - front > 42) v = 0; fly.cam.side = Math.max(fly.cam.side, ease(fly.cam.side, window.innerWidth < window.innerHeight ? 0.6 : 0.85, 3, dt)); G.v = ease(G.v, v, 5, dt); G.u += G.v * dt; if (G.hu !== undefined && !two.host) { G.hu += G.v * dt; G.u += clamp(G.hu - G.u, -12, 12) * Math.min(1, dt * 1.5); }
      runGang(dt); const s = gang[G.h]; if (G.tT < 1.1) { const u = G.tT / 1.1; flame[0] = G.from[0] + (s.x - G.from[0]) * u; flame[2] = G.from[2] + (s.z - G.from[2]) * u; flame[1] = G.from[1] + (s.y + 2.4 * s.size - G.from[1]) * u + 22 * u * (1 - u); } else { flame[0] = s.x; flame[1] = s.y + 2.4 * s.size + 0.2 * Math.sin(S.t * 9); flame[2] = s.z; } glowFlame(1);
      charm(dt, s); kit.ui.pulse('power', !!(!br && !busy && G.since > 7 && !(G.charm > 0) && S.breath === 0)); kit.ui.arrow(flame); if (riders.length) cling(dt); for (let i = 0; i < theirs.length; i++) if (kit.mate) sitOn(theirs[i], i, kit.mate.d);
      const d = Math.hypot(S.x - s.x, (S.y - s.y - 3) * 0.7, S.z - s.z); if (!busy && G.tT > 1.5 && S.mode === 'fly' && (d < (br ? 6.5 : 8.5) && (still < 4 || G.since > 13) || G.since > (br ? 40 : 18))) { const n = G.n + 1; caught(true); kit.tell({ k: 'catch', n }); }
    },
    /* the last of them stumbles; the flame floats and waits for you */
    float(dt, t) {
      low = 1; hold(dt, 12, 1); runGang(dt); G.fu = Math.max(G.fu, mine - 6); const o = way.at(G.fu); let gx = o.x, gz = o.z, gy = ground(gx, gz) + 8; const near = Math.hypot(S.x - gx, S.z - gz); if (t > 2.4 && near < 22 || t > 9) { const k = t > 9 ? 1 : sst(22, 8, near); gx += (S.x - gx) * k; gz += (S.z - gz) * k; gy += (S.y + 2 - gy) * k; } const e = 1 - Math.exp(-3.5 * dt); flame[0] += (gx - flame[0]) * e; flame[1] += (gy + 0.7 * Math.sin(t * 2.4) - flame[1]) * e; flame[2] += (gz - flame[2]) * e; glowFlame(1.25); kit.ui.arrow(flame);
      if (t > 2.4 && far(flame, [S.x, S.y + 2, S.z]) < 5.5 || t > 14) { take('me'); kit.tell({ k: 'got' }); }
    },
    /* it sits on your nose; back to the lamp with it */
    home(dt, t) {
      low = 0; runGang(dt); if (brag && t > 3.6) { brag = 0; kit.ui.say('Five toadstools! Boing!', 2600); } const l = lamps[isle], d = G.who === 'mate' && kit.mate ? kit.mate.d : SPK.me, h = kit.dragon.spot(d, 'mouth'), P = d.pose, near = Math.hypot(P.x - l.bowl[0], P.z - l.bowl[2]); if (!G.fly && (near < 27 || t > 20)) { G.fly = 0.001; G.from = flame.slice(); }
      if (G.fly) { G.fly += dt; const u = Math.min(1, G.fly / 0.9); for (let k = 0; k < 3; k++) flame[k] = G.from[k] + (l.bowl[k] + (k === 1 ? 1 : 0) - G.from[k]) * u; flame[1] += 16 * u * (1 - u); glowFlame(1.3); if (S.mode === 'fly') { S.aim = l.halo; S.hang = near < 25; } if (u >= 1 && !G.done) { G.done = true; S.aim = null; S.hang = false; kit.actDone(); } return; }
      const e = 1 - Math.exp(-14 * dt); flame[0] += (h.p[0] + h.f[0] * 0.9 - flame[0]) * e; flame[1] += (h.p[1] + 1.1 - flame[1]) * e; flame[2] += (h.p[2] + h.f[2] * 0.9 - flame[2]) * e; glowFlame(0.9); kit.lead(l.bowl, dt, kit.COLD, 78); hand.drift(l.bowl, dt);
    },
  };
  const tick = (t, dt, at) => t >= at && t - dt < at;
  function glowFlame(k) { fx.flame(flame, 1.5 * k, 1); fx.glow(flame, 4.2 * k, WARM, 0.75); SPK.light(flame, 34, WARM, 1.9 * k); }
  function runGang(dt) {
    for (let i = 0; i < gang.length; i++) { const s = gang[i]; if (s.down > 0) { s.down -= dt; continue; } if (s.act === 'fling' || s.act === 'sneeze' || !s.ran) continue; const wait = G.v < 3, o = gangAt(s, G.u + s.off, s.side + 0.9 * Math.sin(S.t * 1.3 + i)), e = 1 - Math.exp(-7 * dt), ox = s.x, oz = s.z; s.x += (tmp[0] - s.x) * e; s.z += (tmp[2] - s.z) * e; const v = Math.hypot(s.x - ox, s.z - oz) / Math.max(dt, 0.001); s.ph += dt * (wait ? 1.6 : 1.5 + v * 0.05); const h = Math.abs(Math.sin(s.ph * PI)), g = ground(s.x, s.z); s.y = g + h * (wait ? 0.8 : 1.7) * s.size * 0.8; s.squash = 1 + 0.25 * (h - 0.4);
      const back = wait || i === G.h || i % 3 === 0, to = back ? Math.atan2(s.x - S.x, s.z - S.z) : Math.atan2(-o.tx, -o.tz);   // (the thief runs backwards: it wants to see your face)
      s.yaw += turnTo(s.yaw, to) * Math.min(1, dt * 8); s.look = back ? ME : null; s.mood = wait ? 'happy' : 'naughty'; s.paws = i === G.h ? 1 : wait ? 0.5 + 0.5 * Math.sin(S.t * 11 + i) : 0; s.ember = ease(s.ember, i === G.h ? 0.6 : 0.08, 3, dt); if (s.charm > 0) { s.charm -= dt; const k = kit.GIFTS[S.tribe][0]; s.look = ME; s.yaw += turnTo(s.yaw, Math.atan2(s.x - S.x, s.z - S.z)) * Math.min(1, dt * 9); if (k === 'fire') { s.ember = Math.min(1, s.ember + dt * 5); s.mood = 'happy'; s.paws = 1; } else if (k === 'frost') { s.mood = 'cold'; s.shiver = 1; } else if (k === 'venom') s.mood = 'cross'; else { s.mood = 'wow'; s.paws = 0.6; } if (s.charm <= 0) s.shiver = 0; } }
    if ((G.say = (G.say || 0) - dt) < 0) { G.say = 2.2 + Math.random() * 1.8; const s = gang[Math.floor(Math.random() * gang.length)]; sm.say(Math.random() < 0.6 ? 'giggle' : 'whee', [s.x, s.y, s.z], gang.indexOf(s)); }
  }
  /* whoever breathes at them on the way: they stop. Fire is so nice and warm; frost makes them sneeze; venom is slippery; a flash is a wonder */
  function charm(dt, h) {
    G.rest = Math.max(0, (G.rest || 0) - dt); if (G.rest > 0 || !(S.breath > 0.6) || !(kit.held > 0.3) || Math.hypot(h.x - S.x, h.z - S.z) > 34) return; G.rest = 5; G.charm = 2.4; const k = kit.GIFTS[S.tribe][0], at = [h.x, h.y + 1, h.z]; sm.say(k === 'fire' ? 'aah' : k === 'frost' ? 'sneeze' : k === 'venom' ? 'squeak' : 'ooh', at, 1);
    for (const s of gang) if (s.ran && Math.hypot(s.x - S.x, s.z - S.z) < 40) { s.charm = 2.4; tmp[0] = s.x; tmp[1] = s.y + 1; tmp[2] = s.z; fx.burst(k === 'fire' ? 'heart' : k === 'frost' ? 'snow' : k === 'venom' ? 'drip' : 'star', tmp, { size: 0.9, n: k === 'fire' ? 2 : 5 }); }
  }
  /* somebody has caught the one with the flame: it throws it on */
  function caught(me) {
    const s = gang[G.h], p = me ? S : mateN() || S, dx = s.x - p.x, dz = s.z - p.z, l = Math.hypot(dx, dz) || 1; G.n++; for (let k = 0; k < 3; k++) G.from[k] = flame[k]; sm.fling(s, dx / l * 8 + 3, 10, dz / l * 8, q => { q.down = 1e9; q.mood = 'happy'; q.look = [S.x, S.y, S.z]; q.ran = 0; }); s.ran = 0; s.down = 1e9; sm.say('squeak', [s.x, s.y, s.z], 1); sm.say('note', flame, 4 + G.n * 4); fx.burst('star', [s.x, s.y + 2, s.z], { size: 1.4, n: 10 }); fx.burst('dust', [s.x, s.y, s.z], { size: 1 }); fly.cam.shake = Math.max(fly.cam.shake, 0.25); G.since = 0;
    if (G.n >= 4) { G.fu = mine + 40; for (const o of gang) if (o.ran && o.side < 0) o.mood = 'wow'; go('float'); kit.ui.say('Catch the flame!', 2600); return; }
    G.h = [0, 3, 6, 4][G.n]; G.tT = 0; G.u += 5; if (G.n === 2 && !G.ridden) board();
  }
  /* the joke in the middle: they sit on YOU */
  function board() {
    G.ridden = true; G.clT = 0; G.wt = 0; G.mateFree = !mateN(); for (let i = 0; i < 5; i++) for (const L of mateN() ? [riders, theirs] : [riders]) { const s = sm.add({ x: S.x, y: S.y + 9, z: S.z, size: i === 4 ? 1.2 : 1.35, mood: 'happy', idle: false }); s.i = i; s.wait = i * 0.25; s.on_ = 0; L.push(s); }
    G.side = 0; kit.ui.say('They sit on you! Press Flap!', 4200);
  }
  function cling(dt) {
    G.clT += dt; const T = G.clT, all = T > 1.9, br = hard(); for (const s of riders) { if (s.act === 'fling') continue; sitOn(s, s.i, SPK.me); const d = Math.max(0, 0.5 + s.wait - T); s.y += d * d * 40; if (!s.on_ && d <= 0) { s.on_ = 1; sm.say('squeak', [s.x, s.y, s.z], s.i); fly.cam.shake = Math.max(fly.cam.shake, 0.22); } s.paws = 0.5 + 0.5 * Math.sin(S.t * 9 + s.i * 2); s.squash = 1 + 0.10 * Math.sin(S.t * 12 + s.i); }
    if (S.mode === 'fly') { S.speed = Math.max(5, S.speed - S.speed * 0.9 * dt); S.roll += Math.sin(S.t * 5.2) * 0.8 * dt + (G.side ? G.side * 0.9 * dt : 0); S.y += Math.sin(S.t * 7) * 0.7 * dt; }
    if (!all) { S.whirl = 0; return; } kit.ui.pulse('flap', T * 2.4 % 1 < 0.6); if (I.flap && !G.tap && !S.whirl) S.whirl = I.x < 0 ? -0.001 : 0.001; G.tap = I.flap;   // (one press is enough for a roll as long as they sit there)
    if (S.whirl && (!G.side || !br || Math.sign(S.whirl) !== G.side) || (S.mode === 'fly' && T > (br ? 14 : 6.5))) { if (!S.whirl) S.whirl = 0.001; shaken(false); }
  }
  function shaken(quiet) {
    const first = !G.again; kit.ui.pulse('flap', false); throwOff(riders, S); if (!quiet) kit.tell({ k: 'off', all: 1 }); fly.cam.shake = Math.max(fly.cam.shake, 0.4);
    if (hard() && first) { G.again = 1; G.side = Math.random() < 0.5 ? -1 : 1; G.clT = 0.4; for (let i = 0; i < 3; i++) { const s = sm.add({ x: S.x, y: S.y + 9, z: S.z, size: 1.35, mood: 'happy', idle: false }); s.i = [G.side > 0 ? 1 : 2, 0, 3][i]; s.wait = 0.5 + i * 0.2; s.on_ = 0; riders.push(s); } SPK.scene.say('Smudges', 'More! More!'); return; }
    if (first && !quiet) SPK.scene.say('Smudges', 'More! More!'); G.since = 0;
  }
  function throwOff(L, p) { let i = 0; for (const s of L.splice(0)) { const a = i++ / 5 * TAU + 0.6; s.mood = 'wow'; gang.push(s); s.ran = 0; s.down = 1e9; s.off = 0; s.side = 0; sm.fling(s, Math.cos(a) * 11 - Math.sin(p.yaw) * 6, 9 + 3 * Math.sin(a), Math.sin(a) * 11 - Math.cos(p.yaw) * 6, q => { q.mood = 'happy'; }); } if (i) { sm.say('whee', [p.x, p.y, p.z], 0); sm.say('whee', [p.x, p.y, p.z], 3); fx.burst('star', [p.x, p.y + 2, p.z], { size: 1.1, n: 12 }); fx.burst('smoke', [p.x, p.y + 1.5, p.z], { size: 1.2, n: 6 }); } }
  function take(who) { story.out = false; G.who = who; go('home'); low = 0; sound.play('catch', { n: 1, at: flame, loud: 0.5 }); sm.say('note', flame, 12); fx.burst('catch', flame, { size: 0.5 }); kit.ui.say(who === 'mate' ? 'Your friend has it! Back to the lamp' : 'You have it! Back to the lamp', 3200); }

  /* ================================================= and between two acts: who is sitting there? ================================================= */
  let heap = []; acts.add(1, { id: 'dot',
    start() { const l = lamps[isle], a = (() => { let b = 0, bs = -1e9; for (let i = 0; i < 24; i++) { const c = i / 24 * TAU, h = r => ground(l.bowl[0] + Math.sin(c) * r, l.bowl[2] + Math.cos(c) * r), v = -Math.abs(h(9.5) - h(5)) - 2 * Math.max(0, h(7) - h(9.5) - 0.3) - 0.7 * Math.abs(h(13) - h(9.5)) + 0.8 * Math.cos(turnTo(c, 0.6)); if (v > bs) { bs = v; b = c; } } return b; })(), x = l.bowl[0] + Math.sin(a) * 9.5, z = l.bowl[2] + Math.cos(a) * 9.5; this.at = [x, ground(x, z), z]; for (const s of heap) sm.remove(s); heap = []; this.jump = 0;
      for (let i = 0; i < 7; i++) { const X = x + Math.sin(a) * 3.3 + Math.cos(a) * (i - 3) * 1.45, Z = z + Math.cos(a) * 3.3 - Math.sin(a) * (i - 3) * 1.45; heap.push(sm.add({ x: X, y: ground(X, Z), z: Z, yaw: Math.atan2(X - l.bowl[0], Z - l.bowl[2]), size: 1.4, mood: 'cold', shiver: 0.8, look: l.halo })); }
      if (!dot) dot = sm.add({ x, y: this.at[1], z, size: 1.2, dot: 1 }); if (sm.unride) sm.unride(dot); Object.assign(dot, { x, y: this.at[1], z, mood: 'sad', shiver: 1, look: [S.x, S.y + 1, S.z], yaw: Math.atan2(x - S.x, z - S.z), shown: true, idle: false }); if (S.mode === 'fly') fly.watch({ at: [x, this.at[1] + 1.2, z], fov: 30, near: 13 }); S.aim = null; S.hang = S.near = false; },
    step(dt, t) {
      hand.brand(); kit.ui.arrow(null); const A = this.at, L = lamps[isle].bowl, q = Math.hypot(L[0] - A[0], L[2] - A[2]) || 1, ux = (L[0] - A[0]) / q, uz = (L[2] - A[2]) / q; if (t < 3.7) { shoot(A[0] + ux * (4.9 - t * 0.3) + uz * 1.2, A[1] + 2.0, A[2] + uz * (4.9 - t * 0.3) - ux * 1.2, A[0] - ux * 1.5, A[1] + 0.95, A[2] - uz * 1.5, 40, 3.4); dot.look = SPK.cam; dot.yaw = Math.atan2(A[0] - SPK.cam[0], A[2] - SPK.cam[2]); } else { const h = kit.dragon.spot(SPK.me, 'head').p, y = S.yaw + 0.5; shoot(h[0] - Math.sin(y) * 9, h[1] + 1.5, h[2] - Math.cos(y) * 9, h[0], h[1] + 0.4, h[2], 40, 6); } if (tick(t, dt, 0.7)) sm.say('brr', this.at, 0); if (tick(t, dt, 1.2)) SPK.scene.say('', 'Oh! They are only cold.'); if (tick(t, dt, 2.7)) { dot.mood = 'wow'; dot.shiver = 0.2; sm.say('ooh', this.at, 0); }
      if (tick(t, dt, 3.5)) { this.jump = 0.001; this.x0 = dot.x; this.y0 = dot.y; this.z0 = dot.z; sm.say('whee', this.at, 2); } if (this.jump > 0) { this.jump += dt; const u = Math.min(1, this.jump / 0.9), h = kit.dragon.spot(SPK.me, 'head').p; dot.x = this.x0 + (h[0] - this.x0) * u; dot.y = this.y0 + (h[1] + 0.4 - this.y0) * u + 10 * u * (1 - u); dot.z = this.z0 + (h[2] - this.z0) * u; if (u >= 1) { this.jump = -1; dot.shiver = 0; dot.mood = 'happy'; adopt(); fx.burst('heart', h, { size: 1, n: 6 }); } }
      if (this.jump < 0) stepDot(); if (tick(t, dt, 4.4)) kit.ui.say('Little Smidge rides with you!', 2600); if (t > 6.6) kit.actDone();
    },
    stop() { if (S.mode === 'watch') fly.unwatch(); if (dot) { dot.idle = true; if (acts.done.dot && dot.act !== 'ride') { dot.shiver = 0; dot.mood = 'happy'; adopt(true); } } },
  });

  /* ================================================= act 3: pfffff! ================================================= */
  /* two torches on tall posts beside the bowl; whoever gets both to burn at the same moment has won a round. Nine Smudges on the rim blow them out again, but they have to breathe in first, and then they are out of breath */
  const at3 = [0, 0, 0]; let H = null, choir = []; const loosed = []; const torches = [], T_IN = 1.5, T_HOLD = 0.35, T_BLOW = 1.1, FACE = 0.12;   // (FACE: the side from which you look at it)
  const pause = () => (hard() ? 3.2 : 5.2 + Math.min(4, H.miss * 0.8));
  const gusts = acts.add(1, { id: 'gusts',
    start() {
      const l = lamps[head]; H = { ph: 'far', t: 0, r: 0, miss: 0, first: true, clean: true, lull: 0, step: 'pant', st: 0, fake: 0, left: false }; torches.length = 0; for (const s of [-1, 1]) { const a = FACE + s * PI / 2, x = l.bowl[0] + Math.sin(a) * 7.4 + Math.sin(FACE) * 1.0, z = l.bowl[2] + Math.cos(a) * 7.4 + Math.cos(FACE) * 1.0, y = l.bowl[1] - 10.6, p = stand('torch', x, y, z, a, 1); torches.push({ p, at: [x, y + 11, z], lit: false, heat: 0, k: 0 }); }
      for (let i = 0; i < 7; i++) { const a = FACE + (i - 3) * 0.56; const s = sm.add({ x: 0, y: 0, z: 0, size: 1.95, mood: 'naughty', idle: false }); s.a = a; s.g = i < 2 ? 0 : i < 5 ? 1 : 2; choir.push(s); seatOne(s); }
      hand.shoo(head); H.gate = [l.bowl[0] + Math.sin(FACE) * 27, l.bowl[1] - 3, l.bowl[2] + Math.cos(FACE) * 27]; for (const s of heap) sm.remove(s); heap = [];
    },
    step(dt) {
      H.t += dt; H.st += dt; stepDot(); const l = lamps[head], d = Math.hypot(S.x - l.bowl[0], S.z - l.bowl[2]), m = mateN(), dm = m ? Math.hypot(m.x - l.bowl[0], m.z - l.bowl[2]) : 999, here = d < 42; if (!fire()) dress('fire'); hand.brand(); S.aim = null; S.near = S.hang = false;
      if (S.mode === 'fly') { const g = Math.hypot(S.x - H.gate[0], S.z - H.gate[2]); if ((g < 17 || d < 30) && fly.wet) fly.leap(); else if (g < 17 || d < 30) { S.mode = 'lift'; H.in = 0; } else { kit.lead(H.gate, dt, kit.COLD, 60); hand.drift(H.gate, dt); } }
      if (S.mode === 'lift') {   // (here it hovers by itself, left of the lamp, the second dragon on the right; the stick only sways it and says which torch comes first)
        H.in += dt; kit.ui.arrow(null); const F = [Math.sin(FACE), Math.cos(FACE)], sd = m && !two.host ? 1 : -1, e = 1 - Math.exp(-1.9 * dt), wide = 6.4 * sd + 1.8 * I.x, back = 13 + 0.5 * (H.push || 0), gx = l.bowl[0] + F[0] * back + F[1] * wide, gz = l.bowl[2] + F[1] * back - F[0] * wide; H.push = Math.max(0, (H.push || 0) - dt * 3.4); S.x += (gx - S.x) * e; S.z += (gz - S.z) * e; S.y += (l.bowl[1] - 5.2 + 0.5 * Math.sin(S.t * 1.4) + 1.6 * I.y - S.y) * e; const was = S.yaw; S.yaw += turnTo(S.yaw, Math.atan2(S.x - l.bowl[0] - F[0] * 4, S.z - l.bowl[2] - F[1] * 4)) * (1 - Math.exp(-2.6 * dt)); S.turn = ease(S.turn, -clamp((S.yaw - was) / Math.max(dt, 0.001), -1, 1), 4, dt); S.roll = ease(S.roll, 0.05 * Math.sin(S.t * 0.9) - 0.1 * I.x, 4, dt); S.pitch = ease(S.pitch, 0.10 * (H.push || 0), 5, dt); S.slow = ease(S.slow, 0.75, 2.6, dt); S.glide = ease(S.glide, 0, 3, dt); S.flap = (S.flap + dt * 1.02) % 1; S.speed = 0; S.lift = ease(S.lift, 0, 4, dt); S.fold = 0; S.legs = 1;
        shoot(l.bowl[0] + F[0] * 27, l.bowl[1] + 2.4, l.bowl[2] + F[1] * 27, l.bowl[0], l.bowl[1] - 1.2, l.bowl[2], 46, 1.5); 
      }
      if (H.ph === 'far') { if (Math.min(d, dm) < 46) { H.ph = 'play'; H.t = 0; step_('in'); kit.ui.say(fire() ? 'Light both torches!' : 'Hold the flame button. Light both!', 4200); sm.say('giggle', l.bowl, 1); } }
      else if (H.ph === 'play') rhythm(dt); else if (H.ph === 'won') { if (tick(H.t, dt, 1.6)) { H.ph = 'done'; kit.actDone(); return; } }
      if (!H) return; { const F = Math.sin(FACE), E = Math.cos(FACE); at3[0] = l.bowl[0] + F * 7; at3[1] = l.bowl[1] + 3; at3[2] = l.bowl[2] + E * 7; SPK.light(at3, 22, [1.0, 0.86, 0.66], 2.2); } for (const s of choir) sing(s, dt);
      /* the friend's burning branch flares too */
      { const t = hand.mateTip, q = m && H.mb >= 0 ? torches[H.mb] : null; if (t && q && !q.lit) { const l = Math.hypot(q.at[0] - t[0], q.at[1] - t[1] + 3, q.at[2] - t[2]) || 1; D[0] = (q.at[0] - t[0]) / l; D[1] = (q.at[1] - t[1] + 3) / l; D[2] = (q.at[2] - t[2]) / l; fx.stream('fire', t, D, q.at, dt, 0.8, hand.mateBranch); } }
      /* the torches */
      let to = null, bd = 1e9; for (const q of torches) { q.k = ease(q.k, q.lit ? 1 : 0, q.lit ? 5 : 8, dt); if (q.k > 0.03) { fx.flame(q.at, 2.1 * q.k * (H.step === 'in' ? 0.75 + 0.1 * Math.sin(S.t * 30) : 1), 1); fx.glow(q.at, 4.5, WARM, 0.6 * q.k); SPK.light(q.at, 26, WARM, 1.2 * q.k); } if (!q.lit && here && H.ph === 'play') { const e = Math.hypot(q.at[0] - S.x, q.at[2] - S.z) - Math.abs(turnTo(S.yaw, Math.atan2(S.x - q.at[0], S.z - q.at[2]))) * 2 + (q === H.to ? -4 : 0) + (I.x * (q === torches[0] ? -1 : 1) > 0.3 ? 0 : Math.abs(I.x) > 0.3 ? 25 : 0) + (m && dm < 42 && (q === torches[0]) !== two.host && torches.every(o => !o.lit) ? 30 : 0); if (e < bd) { bd = e; to = q; } } } H.to = to;
      const open = H.step === 'pant' && H.ph === 'play'; if (to && S.mode === 'lift') { const hit = blaze(to.at, dt, 36), aid = (H.lull > 11 || (H.lull > 6 && H.miss > 3)) && open; H.lull = hit ? 0 : H.lull + dt; if ((hit || aid) && H.step !== 'blow' && H.step !== 'glee') { to.heat += dt / (aid ? 1.4 : 0.8); if (Math.floor(S.t * 12) !== Math.floor((S.t - dt) * 12)) fx.burst('spark', to.at, { size: 1, n: 3 }); if (to.heat >= 1) { light(torches.indexOf(to), true); } } else to.heat = Math.max(0, to.heat - dt * 0.5); } else if (S.aim) S.aim = null;
      kit.ui.pulse('power', !!(to && open && S.mode === 'lift' && !I.power && (!hard() || H.miss > 1 || H.lull > 9)));
    },
    stop() { if (S.mode === 'lift') { S.mode = 'fly'; S.speed = 6; } dress(''); loosed.push(...choir.filter(s => s.loose && !s.gone && acts.done.gusts)); for (const s of choir) if (!loosed.includes(s)) sm.remove(s); choir = []; for (const q of torches) { const i = props.indexOf(q.p); if (i >= 0) props.splice(i, 1); } torches.length = 0; kit.ui.pulse('power', false); S.aim = null; S.near = S.hang = false; H = null; },
    share() { const b = H && H.to && S.mode === 'lift' && I.power && !fire() ? torches.indexOf(H.to) : -1; return !H ? null : two.host ? { r: H.r, s: H.step, q: Math.round(H.st * 100) / 100, p: H.ph, b } : { b }; },
    heard(w, c) { if (H) H.mb = num(w.b) ? w.b : -1; if (!H || two.host || !num(w.r) || H.ph === 'done') return; H.net = S.t; if (w.p === 'play' && H.ph === 'far') { H.ph = 'play'; H.t = 0; } if (w.r > H.r && H.ph === 'play') while (H.r < w.r) round_(false); if (w.s !== H.step && ['pant', 'in', 'hold', 'blow', 'glee'].includes(w.s) && H.ph === 'play') { step_(w.s); if (num(w.q)) H.st = w.q; } },
    news(m) { if (!H) return; if (m.k === 'lit' && torches[m.i | 0] && H.ph === 'play' && m.r === H.r) light(m.i | 0, false); else if (m.k === 'round' && num(m.r) && H.ph === 'play') while (H.r < Math.min(3, m.r)) round_(false); },
    alone() { if (H) H.net = -9; },
  });
  function seatOne(s) { const l = lamps[head], r = (kit.things.LIP || [3.05])[0]; s.x = l.bowl[0] + Math.sin(s.a) * r; s.z = l.bowl[2] + Math.cos(s.a) * r; s.y = l.bowl[1] - (kit.things.BOWL || 13.2) + (kit.things.LIP || [0, 13.66])[1]; s.yaw = s.a + PI; }
  function step_(n) { H.step = n; H.st = 0; const b = lamps[head].bowl; if (n === 'in') sm.say('inhale', b, H.r); else if (n === 'blow') { sm.say('blow', b, H.r); sound.play('gust', { at: b }); } else if (n === 'pant') { if (!H.toldPant) { H.toldPant = 1; kit.ui.say('Out of breath! Now, quick!', 2600); } H.long = pause(); sm.say('pant', b, H.r); H.lit0 = 0; } }
  /* breathe in, (brave: pretend), hold, blow, pant. The host counts; the other iPad only when it hears nothing */
  function rhythm(dt) {
    if (H.step === 'glee') { if (H.st > 2.2) step_('in'); return; }
    const guest = kit.mate && !two.host && H.net !== undefined && S.t - H.net < 1.5; if (H.step === 'blow') { if (H.st > 0.22 && H.st - dt <= 0.22) puffOut(); if (S.mode === 'lift') H.push = Math.min(5, (H.push || 0) + 22 * dt * (1 - H.st / T_BLOW)); } if (guest) return;
    if (H.step === 'pant' && H.st > H.long) { if (H.r > (hard() ? 0 : 1) && !H.fake && (!hard() || Math.random() < 0.6)) { H.fake = 1; step_('in'); H.sham = true; } else { H.fake = 0; H.sham = false; step_('in'); } } else if (H.step === 'in' && H.st > T_IN) step_('hold'); else if (H.step === 'hold' && H.st > (H.sham ? 0.7 : T_HOLD)) { if (H.sham) { H.sham = false; step_('pant'); H.long = 1.5; sm.say('giggle', lamps[head].bowl, 2); } else step_('blow'); } else if (H.step === 'blow' && H.st > T_BLOW) step_('pant');
  }
  /* (where the dragon hovers by itself fly.js knows of no breath; so it is kept here) */
  let wind = 0; const step0 = fly.step; fly.step = function (dt) { step0.call(fly, dt); if (H && S.mode === 'lift' && fire()) { wind = I.power ? Math.min(1, wind + dt * 6) : 0; S.breath = wind; } else wind = 0; };
  function puffOut() { let n = 0; for (const q of torches) { if (q.lit) { n++; q.lit = false; fx.burst('smoke', q.at, { size: 1.4, n: 5 }); sound.play('sizzle', { at: q.at }); } q.heat = 0; } if (n) { H.miss++; H.clean = false; } const b = lamps[head].bowl, l = Math.hypot(S.x - b[0], S.y - b[1], S.z - b[2]) || 1; D[0] = (S.x - b[0]) / l; D[1] = 0.05; D[2] = (S.z - b[2]) / l; for (const s of choir) if (!s.loose) { tmp[0] = s.x; tmp[1] = s.y + 1; tmp[2] = s.z; fx.burst('wind', tmp, { size: 0.9, dir: D }); } fly.cam.shake = Math.max(fly.cam.shake, 0.35); }
  function light(i, me) { const q = torches[i]; if (!H || !q || q.lit) return; q.lit = true; q.heat = 0; fx.burst('catch', q.at, { size: 0.42 }); sound.play('catch', { n: H.r, at: q.at, loud: 0.55 }); if (me) kit.tell({ k: 'lit', i, r: H.r }); if (torches.every(o => o.lit)) { const r = H.r + 1; round_(true); kit.tell({ k: 'round', r }); } else if (H.step === 'pant') H.long = Math.max(H.long, H.st + (hard() ? 1.6 : 3.4)); }
  /* both burn: the flame in the bowl grows, and three of the blowers are so full of air that they whizz away like balloons */
  function round_(me) {
    H.r++; const b = lamps[head].bowl, l = lamps[head]; fx.burst('catch', b, { size: 0.45 + 0.2 * H.r }); l.flare = 0.6; sm.say('ooh', b, H.r); let i = 0; for (const s of choir) if (!s.loose && (H.r > 2 || s.g === [0, 2, 1][H.r - 1])) { s.float = true; s.loose = 0.001 + 0.18 * i; s.w = i++; s.puff = 1; s.rd = H.r; } sm.say('whee', b, 4); sm.say('blow', b, 5); fly.cam.shake = Math.max(fly.cam.shake, 0.3); H.miss = 0;
    for (const q of torches) if (H.r < 3) { q.lit = false; q.heat = 0; q.k = 1.4; } kit.ui.say(['Two more times!', 'One more time!', 'Pffff! Away they go!'][H.r - 1], 2600); if (H.r >= 3) { if (H.clean) { if (kit.brave && (!kit.mate || hard())) kit.feat(); } H.ph = 'won'; H.t = 0; kit.ui.pulse('power', false); } else step_('glee');
  }
  function sing(s, dt) {
    if (s.loose) {   // like a balloon that somebody lets go of
      s.loose += dt; const t = s.loose, b = lamps[head].bowl; if (t > 3.4) { if (!s.gone) { s.gone = 1; at3[0] = s.x; at3[1] = Math.max(fly.sea, ground(s.x, s.z)) + 0.3; at3[2] = s.z; fx.burst(ground(s.x, s.z) < fly.sea ? 'splash' : 'dust', at3, { size: 1.2 }); sm.say('giggle', at3, s.w); s.shown = false; } return; } if (!s.p0) s.p0 = [s.x, s.y, s.z];
      const w = s.w * 2.1 + s.rd, k = sst(0, 0.5, t), r = 2 + 6.5 * t; s.x = s.p0[0] + (Math.sin(s.a + 1.8 * Math.sin(t * 5 + w)) * r) * k; s.z = s.p0[2] + (Math.cos(s.a + 1.8 * Math.sin(t * 5 + w)) * r) * k; s.y = s.p0[1] + 9 * Math.sin(Math.min(t, 2.2) / 2.2 * PI * 0.62) + 2.2 * Math.sin(t * 9 + w) * k - Math.max(0, t - 2) * Math.max(0, t - 2) * 17; s.y = Math.max(s.y, Math.max(fly.sea, ground(s.x, s.z))); s.puff = Math.max(0, 1 - t / 2.4); s.roll = t * 11; s.pitch = t * 7; s.mood = 'wow'; if (Math.floor(t * 14) !== Math.floor((t - dt) * 14)) { at3[0] = s.x; at3[1] = s.y; at3[2] = s.z; fx.burst('smoke', at3, { size: 0.4, n: 1 }); } return;
    }
    const q = H.step, t = H.st; s.look = q === 'hold' ? torches[s.g ? 1 : 0].at : ME; if (H.ph === 'far') { s.mood = 'naughty'; return; } let p = 0; if (q === 'in') p = sst(0, T_IN, t); else if (q === 'hold') p = 1 + 0.06 * Math.sin(S.t * 40); else if (q === 'blow') p = 1 - sst(0.1, T_BLOW, t); s.puff = ease(s.puff, p, 12, dt); s.mood = q === 'in' ? 'naughty' : q === 'hold' ? 'proud' : q === 'blow' ? 'cross' : 'sleepy'; s.jaw = q === 'pant' ? 0.55 + 0.35 * Math.sin(S.t * 13 + s.a * 5) : q === 'blow' ? 0.5 : 0; s.pitch = q === 'in' ? 0.2 * p : 0; s.tongue = q === 'pant' ? 1 : 0; s.squash = q === 'pant' ? 0.9 + 0.08 * Math.sin(S.t * 13 + s.a * 5) : 1; const l = lamps[head];  l.heat = 0.3 * H.r;
  }

  /* ================================================= act 4: where is up? ================================================= */
  const COLS = [{ x: -34, z: -106, y0: 56, y1: 72 }, { x: -8, z: -170, y0: 74, y1: 95 }, { x: -72, z: -226, y0: 76, y1: 140 }], CR = 14; let Z = null, socks = [];
  const hazeAct = acts.add(1, { id: 'haze',
    start() { if (kit.mate) kit.mate.zi = kit.mate.zo = 0; Z = { i: 0, w: 0, t: 0, lift: null, out: 0, bell: 1, glow: 0, done: false }; hazeTo = 1; for (let k = 0; k < 3; k++) { const s = sm.add({ x: COLS[1].x, y: COLS[1].y0 + 8, z: COLS[1].z, size: 1.5, mood: 'wow', idle: false, shown: false }); s.k = k; socks.push(s); } S.aim = null; S.near = S.hang = false; },
    step(dt, t) {
      hand.brand(); stepDot(); Z.t += dt; const L = lamps[top].bowl, br = kit.brave && !kit.hint, d0 = Math.hypot(S.x - L[0], S.z - L[2]); if (tick(t, dt, 3.4)) kit.ui.say(kit.brave ? 'Where is up? Follow the bell!' : 'Where is up? Follow the golden wind!', 3600); haze = ease(haze, sst(330, 200, d0), 0.9, dt); if (S.breath > 0.6 && kit.held > 0.25 && S.mode === 'fly') Z.see = 2.6; Z.see = Math.max(0, (Z.see || 0) - dt); clear_ = ease(clear_, Z.see > 0 ? 1 : S.tribe === 'night' ? 0.35 : 0, 2.2, dt);   // (a breath, whatever it is made of, blows a hole into the haze; NightWings see a little further anyway)
      kit.murk(0.18 + 0.45 * haze * (1 - sst(SEAY - 8, SEAY + 6, S.y)), 1);
      if (!Z.lift && Z.i < COLS.length && S.mode === 'fly') { const cap = Math.max(COLS[Z.i].y0 + 14, Z.i ? COLS[Z.i - 1].y1 + 2 : 0, fly.tops(S.x, S.z) + 9); if (S.y > cap) { S.y -= (S.y - cap) * Math.min(1, 2.2 * dt); S.pitch = Math.min(S.pitch, 0.08); if (S.y > cap + 1 && !Z.thick && t > 8 && I.y > 0.4) { Z.thick = 1; kit.ui.say('Too thick! Find a warm wind!', 3000); } } }   // (no way up but the warm winds)
      if (Z.i < COLS.length) { const c = COLS[Z.i]; whirlwind(c, dt); if (Z.lift) lift(c, dt); else { V[0] = c.x; V[1] = S.y + 1; V[2] = c.z; const d = Math.hypot(S.x - c.x, S.z - c.z); if (!br) { kit.lead(V, dt, GOLD, 0); if (Z.t > 6 || Math.hypot(I.x, I.y) > 0.12) hand.drift(V, dt); } else { kit.ui.arrow(null); if (d < 60) SPK.light(V, 40, GOLD, 1); if (Z.t > (SPK.sound.on === false ? 6 : 16)) { kit.lead(V, dt, GOLD, 0); hand.drift(V, dt); } } fly.goal = null; bell(dt, V, d); if (d < CR + 60 * sst(16, 40, Z.t) && S.mode === 'fly') { Z.lift = { t: 0, a: Math.atan2(S.x - c.x, S.z - c.z), r: Math.max(5, d), y: Math.min(S.y, c.y1 - 16), y0: S.y, yaw: S.yaw, k: 0 }; S.mode = 'lift'; sound.play('gust', { loud: 0.8 }); sm.say('whee', null, Z.i); } } }
      else { /* out of the haze, in the sun */ Z.out += dt; if (tick(Z.out, dt, 0.4)) { SPK.music.play('friends'); if (dot) { dot.mood = 'wow'; sm.say('ooh', null, 1); } } if (tick(Z.out, dt, 5.2)) kit.ui.say('Catch the jumping Smudges!', 3200); if (tick(Z.out, dt, 1.4)) kit.ui.say('Above the clouds!', 3000); const to = Z.w < ROUND.length ? ROUND[Z.w] : L; if (Z.w < ROUND.length && (Math.hypot(S.x - to[0], S.z - to[2]) < 34 || Z.out > 8 * (Z.w + 1))) Z.w++; kit.lead(to, dt, to === L ? kit.COLD : GOLD, to === L ? 40 : 0); hand.drift(to, dt); leapers(dt); const o = mateN(), wait = o && !((kit.mate.zi || 0) >= COLS.length && kit.mate.zo) && Z.out < (kit.braveMate && !kit.brave ? 18 : 32);   // (whoever is up first waits: nobody may miss this picture)
        if (wait && Z.out > 8) kit.wave(dt); if (!wait && ((d0 < 48 && Z.w >= ROUND.length) || Z.out > 34)) { Z.done = true; kit.actDone(); return; } }
      for (const s of socks) { if (Z.i >= COLS.length) break; const c = COLS[1]; s.shown = Z.i === 1; if (!s.shown) continue; const a = S.t * 3.1 + s.k * 2.1; s.x = c.x + Math.sin(a) * 6.5; s.z = c.z + Math.cos(a) * 6.5; s.y = (Z.lift ? S.y + 3 : Math.max(c.y0 + 12, S.y - 2)) + 2.6 * Math.sin(S.t * 1.7 + s.k * 2); s.roll = S.t * 4 + s.k; s.pitch = S.t * 3; s.look = null; if ((s.say_ = (s.say_ || s.k) - dt) < 0) { s.say_ = 2.4; if (Math.hypot(S.x - s.x, S.z - s.z) < 60) sm.say('whee', [s.x, s.y, s.z], s.k); } }
      if (kit.mate && kit.mate.n.seen && !Z.lift && Z.i < COLS.length && Z.t > 22 && kit.mate.zi > Z.i + 1) { Z.i = kit.mate.zi - 1; Z.t = 0; }   // (nobody is left behind down there)
    },
    stop() { if (S.mode === 'lift') { S.mode = 'fly'; S.speed = Math.max(S.speed, 12); } for (const s of socks) sm.remove(s); socks = []; Z = null; clear_ = 0; kit.ui.pulse('flap', false); },
    share() { return Z ? { i: Z.i, o: Z.out > 3.5 ? 1 : 0 } : null; }, heard(w) { if (kit.mate && num(w.i)) { kit.mate.zi = w.i; kit.mate.zo = w.o; } },
  });
  /* over the sea of clouds: they leap out of it beside you, like dolphins. Whoever comes near one hears its note; whoever flies low draws a white wake */
  const ROUND = [[-138, 106, -236], [-164, 105, -160], [-118, 107, -92]], OVER = 16;
  function leapers(dt) {
    while (socks.length < 7) { const s = sm.add({ x: 0, y: -99, z: 0, size: 2.5, mood: 'happy', idle: false, shown: false, float: true }); s.k = socks.length; socks.push(s); }
    const fx_ = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), v = Math.max(12, S.speed) * (kit.brave ? 1.25 : 1.05); for (const s of socks) {
      if (Z.out < 2.2) { s.shown = false; s.u = -0.45 * s.k - 0.1; continue; } s.u += dt / 1.9; if (s.u < 0) continue;
      if (s.u >= 1 || s.sx === undefined || !s.shown) { if (s.shown) { at3[0] = s.x; at3[1] = SEAY + 2; at3[2] = s.z; fx.burst('steam', at3, { size: 1.8, n: 4 }); } s.u = s.shown ? -0.25 - 0.1 * (s.k % 3) : 0; if (s.u < 0) { s.shown = false; continue; } const d = 23 + 3.4 * (s.k % 4), q = (s.k % 2 ? 1 : -1) * (3.5 + 2.2 * (s.k % 3)); s.sx = S.x + fx_ * d - fz * q; s.sz = S.z + fz * d + fx_ * q; s.dx = fx_; s.dz = fz; s.shown = true; s.got = false; at3[0] = s.sx; at3[1] = SEAY + 2; at3[2] = s.sz; fx.burst('steam', at3, { size: 2, n: 5 }); if (s.k % 2) sm.say('whee', at3, s.k); }
      const u = s.u, h = u * (1 - u) * 4; s.x = s.sx + s.dx * v * 1.9 * u; s.z = s.sz + s.dz * v * 1.9 * u; s.y = SEAY - 2 + (OVER + 2.5 * (s.k % 2)) * h; s.yaw = Math.atan2(-s.dx, -s.dz) + PI * sst(0.12, 0.35, u) * (s.k % 2 ? 1 : -1); s.pitch = -0.6 * (1 - 2 * u); s.roll = s.k % 3 === 2 ? u * TAU : 0; s.paws = 1; s.look = u > 0.25 && u < 0.7 ? ME : null; s.mood = s.got ? 'wow' : 'happy'; s.ember = ease(s.ember, s.got ? 1 : 0.45, 5, dt);
      if (!s.got && Math.hypot(s.x - S.x, (s.y - S.y - 1) * 0.8, s.z - S.z) < 6.2) { s.got = true; Z.n2 = (Z.n2 || 0) + 1; at3[0] = s.x; at3[1] = s.y + 1; at3[2] = s.z; sm.say('note', at3, Math.min(20, 5 + Z.n2 * 2)); fx.burst('star', at3, { size: 0.9, n: 7 }); fx.burst('heart', at3, { size: 0.8, n: 3 }); }
    }
    if (S.y < SEAY + 10 && (Z.wk = (Z.wk || 0) - dt) < 0) { Z.wk = 0.13; at3[0] = S.x + fx_ * 2; at3[1] = SEAY + 2.5; at3[2] = S.z + fz * 2; fx.burst('steam', at3, { size: 1.7, n: 2 }); }
  }
  /* what a warm wind looks like: golden sparks in a screw, upwards */
  const Q = [0, 0, 0], SPARKY = [1.0, 0.50, 0.10], WINDY = [2.0, 0.95, 0.12], WINDY2 = [2.8, 1.7, 0.45]; function whirlwind(c, dt) {
    const C = SPK.cam, d = Math.hypot(C[0] - c.x, C[2] - c.z), far_ = kit.brave && !(Z.see > 0) && S.tribe !== 'night', seen = sst(far_ ? 75 : 280, far_ ? 40 : 170, d); if (seen < 0.02) return; const y0 = Math.max(c.y0, S.y - 26); for (let i = 0; i < 28; i++) { const u = (i / 28 + S.t * 0.22) % 1, a = i * 2.4 + S.t * 2.4 + u * 5, r = 7 + 3 * Math.sin(i * 1.7); Q[0] = c.x + Math.sin(a) * r; Q[1] = y0 + u * 58; Q[2] = c.z + Math.cos(a) * r; if (Q[1] > c.y1 + 6) continue; const e = Math.hypot(Q[0] - C[0], Q[1] - C[1], Q[2] - C[2]); if (e > 9) fx.glow(Q, 0.9 + (i % 3) * 0.55, SPARKY, 1.2 * seen * Math.sin(u * PI) * sst(9, 16, e)); } Q[0] = c.x; Q[1] = y0; Q[2] = c.z; if (!Z.lift) { const p = 1.2 * seen * sst(16, 30, d); fx.beam(Q, 70, 10, WINDY, p); fx.beam(Q, 70, 3.2, WINDY2, p); } Q[1] = S.y + 4; SPK.light(Q, 60, GOLD, 2.2 * seen);
  }
  function bell(dt, at, d) { if ((Z.bell -= dt) > 0) return; Z.bell = 1.0 + 2.2 * clamp(d / 120, 0, 1); sm.say('note', at, 2 + 2 * (Z.n = ((Z.n || 0) + 1) % 2)); if (dot) { dot.look = at.slice(); sm.say('squeak', null, 3); } }
  /* in the lift: the dragon spreads its wings and is carried round and up by itself; Flap makes it turn faster */
  function lift(c, dt) {
    const l = Z.lift, up_ = c.y1 - l.y; l.t += dt; const T = 5, f = I.flap || I.y > 0.3 ? 1.35 : 1; l.k = Math.min(1, l.k + dt / T * f); if (I.flap && !l.was) { l.k = Math.min(1, l.k + 0.07); l.a += 0.3; l.n = (l.n || 0) + 1; sm.say('note', null, 8 + 3 * l.n); if (l.n < 4) sm.say('whee', null, l.n); fx.burst('wind', [S.x, S.y, S.z], { size: 1.2 }); } l.was = !!I.flap; kit.ui.pulse('flap', l.t > 0.4 && l.k < 0.8); const u = l.k, next = COLS[Z.i + 1] || { x: lamps[top].bowl[0], z: lamps[top].bowl[2] }, w = 1.35 * f * sst(0, 0.6, l.t); l.a += w * dt; { const m = mateN(); if (m && m.mode === 'lift' && Math.hypot(m.x - c.x, m.z - c.z) < CR) { const q = turnTo(Math.atan2(m.x - c.x, m.z - c.z), l.a); if (Math.abs(q) < 1.6) l.a += (q > 0 || (q === 0 && two.host) ? 1 : -1) * 0.7 * dt; } } l.r += (7.5 - l.r) * (1 - Math.exp(-1.6 * dt)); const e = 1 - Math.exp(-4 * dt), gx = c.x + Math.sin(l.a) * l.r, gz = c.z + Math.cos(l.a) * l.r; S.x += (gx - S.x) * e; S.z += (gz - S.z) * e; const y = l.y0 + (Math.max(c.y1, l.y0 + 10) - l.y0) * (0.35 * u + 0.65 * u * u); S.y += (Math.max(S.y, y, tops0(S.x, S.z) + 3) - S.y) * (1 - Math.exp(-6 * dt)); S.yaw += turnTo(S.yaw, l.a + PI / 2 + PI) * (1 - Math.exp(-3.5 * dt)); S.turn = ease(S.turn, -0.8, 3, dt); S.roll = ease(S.roll, 0.42, 3, dt); S.pitch = ease(S.pitch, 0.16, 3, dt); S.glide = ease(S.glide, 1, 4, dt); S.flap = (S.flap + dt * 0.5) % 1; S.speed = 9; S.legs = 1; S.fold = 0; S.lift = ease(S.lift, 0, 4, dt); kit.ui.arrow(null);
    if (l.A === undefined) { l.A = Math.atan2(SPK.cam[0] - c.x, SPK.cam[2] - c.z); l.B = turnTo(l.A, Math.atan2(c.x - next.x, c.z - next.z)); } { l.q = ease(l.q || 0, l.B * sst(0.1, 0.95, u), 3, dt); const q = l.A + l.q; shoot(c.x + Math.sin(q) * 25, S.y + 5, c.z + Math.cos(q) * 25, c.x + (S.x - c.x) * 0.5, S.y + 2.5, c.z + (S.z - c.z) * 0.5, 54, 2); }
    if (Math.floor(l.t * 5) !== Math.floor((l.t - dt) * 5)) sm.say('note', null, Math.min(20, Math.floor(u * 9) + Z.i * 4)); const to = Math.atan2(S.x - next.x, S.z - next.z); if ((u >= 1 && Math.abs(turnTo(S.yaw, to)) < 0.5) || l.t > 9) { kit.ui.pulse('flap', false); Z.lift = null; Z.i++; Z.t = 0; S.mode = 'fly'; S.yaw = S.yaw + turnTo(S.yaw, to) * 0.6; S.speed = 23; S.pitch = Z.i < COLS.length ? 0.08 : 0.38; S.turn = 0; fx.burst('wind', [S.x, S.y, S.z], { size: 2 }); sound.play('gust'); sm.say('yay', null, Z.i); fly.cam.shake = 0.3; }
  }

  /* ================================================= act 5: they were only cold ================================================= */
  let W = null, cold = []; const NOTE = [0, 2, 4, 7, 9, 12, 14, 16], warmAt = [0, 0, 0];
  const warmAct = acts.add(1, { id: 'cold',
    start() {
      const l = lamps[top]; W = { t: 0, ph: 'play', a: 0, n: 0, idle: 0, cur: -1, say: 1, k: 0, told: false }; for (let g = 0; g < 7; g++) { const a = g / 7 * TAU, on = g % 2 === 0, r = on ? 3.05 : 8.2; for (let i = 0; i < 3; i++) { const b = a + (i - 1) * (on ? 0.36 : 0.22), R = r + (i === 1 ? 0.0 : on ? 0 : 0.9), x = l.bowl[0] + Math.sin(b) * R, z = l.bowl[2] + Math.cos(b) * R; const s = sm.add({ x, y: on ? l.bowl[1] - 13.2 + 13.66 : ground(x, z), z, yaw: b + PI, size: on ? 1.7 : 2.2, mood: 'cold', shiver: 1, idle: false }); s.g = g; cold.push(s); } }
      W.g = Array.from({ length: 7 }, (_, g) => ({ k: 0, lit: false, t: 0, at: [l.bowl[0] + Math.sin(g / 7 * TAU) * (g % 2 ? 8.2 : 3.05), (g % 2 ? ground(l.bowl[0] + Math.sin(g / 7 * TAU) * 8.2, l.bowl[2] + Math.cos(g / 7 * TAU) * 8.2) : l.bowl[1]) + 1.2, l.bowl[2] + Math.cos(g / 7 * TAU) * (g % 2 ? 8.2 : 3.05)] })); dress('warm'); W.a = Math.atan2(S.x - l.bowl[0], S.z - l.bowl[2]); S.aim = null; S.near = S.hang = false;
    },
    step(dt, t) {
      hand.brand(); if (dot && W.ph === 'play' && !W.last) stepDot(); const l = lamps[top], b = l.bowl, d = Math.hypot(S.x - b[0], S.z - b[2]); kit.murk(0.18, 1); W.t += dt; haze = ease(haze, 1, 1, dt); if (tick(t, dt, 0.6)) { kit.ui.say('Breathe softly! Warm them up!', 4200); sm.say('brr', b, 0); } for (const s of cold) if (!s.free) { const g = W.g[s.g]; s.ember = ease(s.ember, g.lit ? 1 : g.k * 0.8, 4, dt); s.shiver = g.lit ? 0 : 1 - g.k; s.mood = g.lit ? 'happy' : g.k > 0.3 ? 'wow' : 'cold'; s.look = g.lit ? null : ME; if (g.lit) { s.squash = 1 + 0.12 * Math.sin(S.t * 8 + s.g * 2); s.paws = 0.5 + 0.5 * Math.sin(S.t * 7 + s.g); } }
      if (W.ph === 'play') {
        /* the dragon wheels round the lamp by itself, whatever the thumb does; the stick only makes it faster or slower */
        if (d > 46) { kit.lead(b, dt, kit.COLD, 40); hand.drift(b, dt); return; } if (S.mode === 'fly') { S.mode = 'lift'; W.a = Math.atan2(S.x - b[0], S.z - b[2]); } kit.ui.arrow(null); const br = kit.brave; W.v = ease(W.v || 0, 0.44 + 0.34 * clamp(I.x, -1, 1), 4, dt); W.a += W.v * dt; { const m = mateN(); if (m && Math.hypot(m.x - b[0], m.z - b[2]) < 30) { const q = turnTo(Math.atan2(m.x - b[0], m.z - b[2]), W.a); if (Math.abs(q) < 1.6) W.a += (q > 0 || (q === 0 && two.host) ? 1 : -1) * 0.5 * dt; const g = W.mw === 7 ? (dot && W.last ? (mAt[0] = dot.x, mAt[1] = dot.y + 0.6, mAt[2] = dot.z, mAt) : null) : W.g[W.mw] ? W.g[W.mw].at : null; if (g && kit.mate.d) breathOf(kit.dragon.spot(kit.mate.d, 'mouth').p, g); } } const R = 17, e = 1 - Math.exp(-2.2 * dt), gx = b[0] + Math.sin(W.a) * R, gz = b[2] + Math.cos(W.a) * R, gy = b[1] - 1.5 + 1.2 * Math.sin(S.t * 0.8); S.x += (gx - S.x) * e; S.z += (gz - S.z) * e; S.y += (Math.max(gy, tops0(S.x, S.z) + 3) - S.y) * e; S.yaw += turnTo(S.yaw, W.a - PI / 2) * (1 - Math.exp(-3 * dt)); S.roll = ease(S.roll, 0.2, 2, dt); S.pitch = ease(S.pitch, 0, 3, dt); S.turn = ease(S.turn, -0.45, 2, dt); S.glide = ease(S.glide, 0.35, 1.5, dt); S.flap = (S.flap + dt * 0.85) % 1; S.speed = 9; S.legs = 1; S.fold = 0; S.lift = 0;
        const cg = W.a + 0.34; shoot(b[0] + Math.sin(cg) * 26, b[1] + 5.4, b[2] + Math.cos(cg) * 26, b[0] + (S.x - b[0]) * 0.36, b[1] - 1.6, b[2] + (S.z - b[2]) * 0.36, 52, 1.3);
        /* whom the warm breath reaches */
        let best = -1, bd = 1e9; for (let g = 0; g < 7; g++) { const q = W.g[g]; if (q.lit) { q.t += dt; if (br && q.t > 11 && !kit.mate) { q.lit = false; q.k = 0.5; W.n--; sm.say('brr', q.at, g); } continue; } const e2 = Math.hypot(q.at[0] - S.x, q.at[2] - S.z) - (g === W.cur ? 3 : 0); if (e2 < bd) { bd = e2; best = g; } } W.cur = best; const on = I.power; W.idle = on ? 0 : W.idle + dt;
        if (best >= 0) { const q = W.g[best]; for (let i = 0; i < 3; i++) warmAt[i] = q.at[i]; S.aim = warmAt; aimHead(dt, on); W.k = ease(W.k, on ? 1 : 0, 6, dt); if (on) warmth(dt, warmAt); const need = br ? 1.25 : 1.15; q.k = clamp(q.k + (on ? dt / need : W.idle > 7 ? dt * 0.22 : -dt * 0.1), 0, 1); if (q.k >= 1) glowUp(best, true); }
        kit.ui.pulse('power', !on); if (W.n >= 7 && dot && !W.last) {   // (and one is still cold. She has hopped down to the others)
          W.last = 1; W.t = 0; W.dk = 0; if (sm.unride) sm.unride(dot); dot.idle = false; dot.mood = 'sad'; dot.shiver = 1; const h = [b[0] + Math.sin(W.a + 0.35) * 2.9, b[1] + 2.3, b[2] + Math.cos(W.a + 0.35) * 2.9]; dot.size = 1.4; kit.ui.say('Smidge is cold, too!', 3000); sm.hop(dot, h[0], h[1], h[2], 0.9, 5, q => { q.paws = 1; q.yaw = Math.atan2(q.x - S.x, q.z - S.z); sm.say('brr', [q.x, q.y, q.z], 0); }); }
        if (W.last === 1 && W.t > 0.5) { const a = Math.atan2(dot.x - b[0], dot.z - b[2]) + 0.25; shoot(b[0] + Math.sin(a) * 14, b[1] + 5, b[2] + Math.cos(a) * 14, dot.x, dot.y + 0.3, dot.z, 40, 4); }
        if (W.last === 1 && W.t > 1.1) { warmAt[0] = dot.x; warmAt[1] = dot.y + 0.6; warmAt[2] = dot.z; S.aim = warmAt; aimHead(dt, on); dot.yaw = Math.atan2(dot.x - S.x, dot.z - S.z); dot.look = ME; if (on) warmth(dt, warmAt); W.dk += on ? dt / 1.3 : W.idle > 6 ? dt * 0.25 : 0; dot.ember = Math.min(1, W.dk); dot.shiver = 1 - Math.min(1, W.dk); if (W.dk > 0.4) dot.mood = 'wow'; if (W.dk >= 1) { W.last = 2; if (!W.friend) kit.tell({ k: 'dot' }); dot.mood = 'happy'; sm.say('ooh', warmAt, 0); sm.say('note', warmAt, 18); fx.burst('heart', warmAt, { size: 1.3, n: 9 }); } }
        if (W.n >= 7 && (!dot || W.last === 2)) { W.ph = 'up'; W.t = 0; kit.ui.pulse('power', false); S.aim = null; if (dot && sm.unride) sm.unride(dot); if (dot) { cold.push(dot); dot.g = 7; } for (const s of cold) { s.free = 1; s.float = true; s.x0 = s.x; s.y0 = s.y; s.z0 = s.z; } sm.say('yay', b, 0); }
      } else {
        /* all together: a screw of light, once round you, and down into the bowl */
        const T = 4.6, k = W.t / T; S.jaw = ease(S.jaw, 0, 5, dt); { const cg = W.a + 0.46, q = sst(0, 3, W.t); shoot(b[0] + Math.sin(cg) * (26 + 11 * q), b[1] + 5 + 2 * q, b[2] + Math.cos(cg) * (26 + 11 * q), b[0], b[1] - 1.6 + 6 * q, b[2], 50, 1.3); } for (let i = 0; i < cold.length; i++) { const s = cold[i], u = clamp((W.t - i * 0.045) / 3.6, 0, 1), a = i / cold.length * TAU * 2 + W.t * 3.4, r = (3 + 9 * Math.sin(Math.min(1, u * 1.15) * PI)) * (1 - sst(0.86, 1, u)) + 0.4, y = b[1] + 2 + 9 * Math.sin(Math.min(1, u * 1.05) * PI * 0.96), e = sst(0, 0.22, u); s.ember = 1; s.mood = 'happy'; s.shiver = 0; s.paws = 1; s.x = s.x0 + (b[0] + Math.sin(a) * r - s.x0) * e; s.y = s.y0 + (y - s.y0) * e; s.z = s.z0 + (b[2] + Math.cos(a) * r - s.z0) * e; s.yaw = a; if (i % 3 === 0) { at3[0] = s.x; at3[1] = s.y + 1; at3[2] = s.z; fx.glow(at3, 2.6, WARM, 0.7); } } if (Math.floor(W.t * 7) !== Math.floor((W.t - dt) * 7)) sm.say('note', b, Math.min(20, Math.floor(W.t * 5))); at3[0] = b[0]; at3[1] = b[1] + 7; at3[2] = b[2]; SPK.light(at3, 60, WARM, 1.6); if (W.t > T) kit.actDone();
      }
    },
    stop() { dress(''); if (S.mode === 'lift') { S.mode = 'fly'; S.speed = 6; } S.aim = null; if (W && acts.done.cold) { hazeTo = 0; bloom = 0.001; dance = W.a; party = cold.filter(s => s !== dot); let i = 0; for (const s of party) { s.i = i++; s.idle = false; s.float = true; s.hm = 0; s.act = ''; } if (S.mode === 'fly') fly.watch({ at: lamps[top].halo, fov: 40, near: 19 }); if (dot) { dot.ember = 1; dot.idle = true; adopt(true); } } else for (const s of cold) if (s !== dot) sm.remove(s); cold = []; W = null; kit.ui.pulse('power', false); S.jaw = 0; },
    share() { return W ? { w: I.power && S.mode === 'lift' && W.ph === 'play' ? (W.last === 1 ? 7 : W.cur) : -1 } : null; }, heard(w) { if (W) W.mw = num(w.w) ? w.w : -1; },
    news(m) { if (W && m.k === 'dot' && W.ph === 'play' && dot && W.last !== 2) { W.dk = 1; if (W.last !== 1) { if (sm.unride) sm.unride(dot); W.last = 1; W.t = 1.2; dot.idle = false; } W.friend = 1; } if (W && m.k === 'glow' && num(m.g) && W.g[m.g] && !W.g[m.g].lit && W.ph === 'play') glowUp(m.g, false); },
  });
  function aimHead(dt, on) { const a = S.aim, dx = a[0] - S.x, dy = a[1] - S.y - 1.6, dz = a[2] - S.z, e = 1 - Math.exp(-6 * dt); S.aimYaw += (clamp(turnTo(S.yaw, Math.atan2(-dx, -dz)), -1.35, 1.35) - S.aimYaw) * e; S.aimPitch += (clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.9, 0.9) - S.aimPitch) * e; S.jaw = ease(S.jaw, on ? 0.75 : 0, 8, dt); }
  /* a warm golden breath, no fire: soft light that floats over to them */
  const GLOWY = [1.0, 0.62, 0.22]; const mAt = [0, 0, 0]; function breathOf(m, to) { for (let i = 0; i < 7; i++) { const u = (i / 7 + S.t * 0.9) % 1; for (let k = 0; k < 3; k++) Q[k] = m[k] + (to[k] - m[k]) * u; Q[1] += 1.2 * Math.sin(u * PI) + 0.3 * Math.sin(S.t * 5 + i); fx.glow(Q, 0.8 + 2.3 * u, GLOWY, 0.62 * Math.sin(u * PI)); } } function warmth(dt, to) { breathOf(kit.dragon.spot(SPK.me, 'mouth').p, to); SPK.light(to, 16, WARM, 1.3); if (Math.floor(S.t * 7) !== Math.floor((S.t - dt) * 7)) fx.burst('poof', to, { size: 0.8, n: 3, color: GLOWY }); if (!W.br) { W.br = 1.2; sm.say('aah', to, 1); } W.br = Math.max(0, W.br - dt); }
  function glowUp(g, me) { const q = W.g[g]; q.lit = true; q.k = 1; q.t = 0; W.n++; sm.say('note', q.at, NOTE[Math.min(7, W.n)]); sm.say('ooh', q.at, g); fx.burst('star', q.at, { size: 1.5, n: 9 }); fx.burst('heart', q.at, { size: 1, n: 4 }); for (const s of cold) if (s.g === g) sm.hop(s, s.x, s.y, s.z, 0.6, 1.4); if (me) kit.tell({ k: 'glow', g }); }

  /* ================================================= what the chapter calls (story.js) ================================================= */
  /* the great lamp burns: we stay and look, and they all come out of the flame again, warm for ever, and dance round it. (They are still there when the mountain coughs) */
  let party = [], bloom = 0, dance = 0; function revel(dt) {
    if (!bloom) return; bloom += dt; const b = lamps[top].bowl, t = bloom; if (t < 4.4) { const g = dance + 0.46 + 0.05 * t, r = 33 + 3.2 * t; shoot(b[0] + Math.sin(g) * r, b[1] + 6 + 1.1 * t, b[2] + Math.cos(g) * r, b[0], b[1] + 4 - 0.5 * t, b[2], 50, 9); if (tick(t, dt, 0.05)) lamps[top].flare = 1.6; if (tick(t, dt, 1.0)) { sm.say('yay', b, 0); sm.say('whee', b, 4); } }
    for (const s of party) { const a = s.i * 2.39996 + S.t * (0.55 + 0.06 * (s.i % 4)), r = (5 + 1.15 * (s.i % 5)) * sst(0.2, 1.8, t - s.i * 0.03), y = b[1] + 1.5 + (s.i % 7) * 1.25 + Math.sin(S.t * 2 + s.i) * 0.6; s.ember = 1; s.shiver = 0; s.hm = Math.max(0, s.hm - dt * 2.2); s.jaw = s.hm; s.mood = s.hm > 0 ? 'scared' : 'happy'; s.paws = 0.5 + 0.5 * Math.sin(S.t * 6 + s.i); s.look = t < 6 ? SPK.cam : null; s.x = b[0] + Math.sin(a) * r; s.z = b[2] + Math.cos(a) * r; s.y = y + 0.9 * Math.sin(s.hm * PI); s.yaw = s.hm > 0 || t < 6 ? Math.atan2(s.x - SPK.cam[0], s.z - SPK.cam[2]) : a - PI / 2; }
  }
  let coughs = -1; const COUGH = [0.2, 0.42, 0.55, 0.8, 0.95, 1.05, 1.3, 1.5, 1.75, 2.1];
  story.deep1 = {
    /* from: where to go on; the chapter has already put its lamps in order. Gives back the smallest number of lamps that burn then */
    begin(from) { haze = hazeTo = 0; low = 0; dot = blot = null; heap = []; coughs = -1; bounces = 0; party = []; bloom = 0; sm.clear(); plant(); for (const t of stools) { t.hit = 0; t.lit = 0; } if (from > 1) adopt(true); acts.done.chase = acts.done.dot = from > 1 ? 1 : 0; acts.done.gusts = from > 2 ? 1 : 0; acts.done.haze = from > 3 ? 1 : 0; const over = i => { const t = stools[i]; return { at: [t.x, t.y + 15.5, t.z], r: 4.2 }; }, Y = (x, z, h) => [x, Math.max(tops0(x, z), fly.sea) + h, z]; kit.sparks(kit.brave ? [{ at: [-89, 35.5, 40], r: 6 }, over(2), { at: [-46, 94, -192], r: 7 }] : [{ at: Y(-64, 34, 5), r: 6 }, over(4), { at: Y(-44, -186, 24), r: 7 }]); },
    /* a lamp burns: is there an act now? (both iPads come here when their own count gets there) */
    after(dt) { revel(dt); for (let i = loosed.length - 1; i >= 0; i--) { const s = loosed[i]; sing(s, dt); if (s.gone) { sm.remove(s); loosed.splice(i, 1); } } haze = ease(haze, hazeTo, 0.42, dt); stepStools(dt); if (dot) stepDot(); },
    cough(boom) { coughs = boom; }, coughStep(t, dt, at) { if (coughs < 0) return; for (let i = 0; i < COUGH.length; i++) if (tick(t, dt, coughs + 1.0 + COUGH[i])) { sm.say('cough', at, i); for (const s of party) if (s.i % COUGH.length === i) { s.hm = 1; tmp[0] = s.x; tmp[1] = s.y + 1; tmp[2] = s.z; fx.burst('smoke', tmp, { size: 0.7, n: 2 }); } } },
    end() { shot.k = shot.on = 0; story.out = false; brag = 0; for (const s of loosed.splice(0)) sm.remove(s); for (const s of party) sm.remove(s); party = []; bloom = 0; if (blot) { sm.remove(blot); blot = null; } if (dot) { sm.remove(dot); dot = null; } for (const s of heap) sm.remove(s); heap = []; for (const t of stools) props.splice(props.indexOf(t), 1); stools = []; haze = hazeTo = 0; low = 0; dress(''); story.chased = 0; }, get dot() { return dot; }, get haze() { return haze; },
  };
})();
/* ===== Chapter 2, act 1: where is Crumb? What two children see:
     the two guards pull three striped tents over the rock in the sea, one of them over Crumb. You come and hang in the air in front of them. The tents hop round each other (twice, slowly; brave: many times, fast).
     Now the stick, left and right, goes from tent to tent, and the big button ROARS its cloth away. (A roar and wind only: nobody breathes fire at a tent with somebody in it)
     Two are the wrong ones, and they are the jokes: goats at a picnic, and Smudges who play cards. The cloth is a balloon now and carries them off, cake and all. The third is Crumb.
   Whoever finds him at once sees the other two all the same: they open by themselves. Nobody can choose wrongly, and whoever does nothing gets there too.
   Here is also the light of the whole chapter: an early warm dusk, in which lanterns glow ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, clamp, ease, sst, turnTo } = kit, story = SPK.story, hand = story.hand, acts = SPK.acts, two = SPK.two, PI = Math.PI, TAU = PI * 2, SM = () => SPK.smudges;
  const num = v => typeof v === 'number' && Number.isFinite(v), MIDDLE = [-30, 58], STEP = 6.3, HIGH = 5.6, WIDE = 3.15, PICNIC = 0, CARDS = 1, CRUMB = 2;

  /* ================================================= shapes ================================================= */
  /* the cloth: one skin with two places for every point, as a tent and as a balloon; the shader goes from one to the other. aK: which way round, how high up (0 the hem .. 1 the top), 0 cloth 1 the fringe 2 gold */
  const CP = [], CI = []; function cloth() {
    const N = 56, rows = [], tent = v => (v < 0.40 ? [WIDE * (1 - 0.07 * v / 0.40), 2.25 * v / 0.40] : (q => [WIDE * (1.10 * Math.pow(1 - q, 1.22) + 0.05 * (1 - q)) * 1.0, 2.35 + (HIGH - 2.35) * Math.pow(q, 0.92)])((v - 0.40) / 0.60)), ball = v => { const f = 0.42 + (PI - 0.42) * v, r = 3.05; return [r * Math.sin(f) * (0.80 + 0.20 * v), 3.5 - r * Math.cos(f) * 1.12]; };
    for (let j = 0; j <= 9; j++) rows.push([0.40 * j / 9, 0]); for (let j = 0; j <= 14; j++) rows.push([0.4001 + 0.5999 * j / 14, 0]);
    const nor = (f, v) => { const a = f(clamp(v - 0.004, 0, 1)), b = f(clamp(v + 0.004, 0, 1)), x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const put = (a, p, n, q, m, v, k) => { const s = Math.sin(a), c = Math.cos(a); CP.push(s * p[0], p[1], c * p[0], s * n[0], n[1], c * n[0], s * q[0], q[1], c * q[0], s * m[0], m[1], c * m[0], a, v, k, 0); }, grid = (b, n, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = b + j * (n + 1) + i, q = p + n + 1; CI.push(p, p + 1, q, p + 1, q + 1, q); } };
    for (const [v] of rows) for (let i = 0; i <= N; i++) { const a = i / N * TAU; put(a, tent(v), nor(tent, v), ball(v), nor(ball, v), v, 0); } grid(0, N, rows.length - 1);
    /* the fringe under the edge of the roof: a row of little half moons */
    { const b = CP.length / 16, n = 112; for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, down = j / 2 * (0.16 + 0.36 * Math.abs(Math.sin(a * 7))), e = ball(0.42), l = WIDE * 1.16; put(a, [l, 2.38 - down], [1, 0.1], [e[0] * 1.012 + 0.02, e[1] + 0.02 - down * 0.8], [1, 0], 0.4, 1); } grid(b, n, 2); }
    /* a golden ball on top, and a pennant */
    const lathe = (pts, n) => { const b = CP.length / 16; for (const [r, y] of pts) for (let i = 0; i <= n; i++) { const a = i / n * TAU, l = Math.hypot(r, 0.12); put(a, [r, HIGH + y], [r / l, 0.3], [r, 6.85 + y], [r / l, 0.3], 1, 2); } grid(b, n, pts.length - 1); }; lathe([[0.02, -0.25], [0.10, -0.1], [0.08, 0.05], [0.22, 0.16], [0.27, 0.34], [0.20, 0.52], [0.06, 0.60], [0.045, 1.5], [0.0, 1.52]], 10);
  }
  /* what is under them: solid things in plain colours. One point: place, normal, colour, how it shines */
  const PP = [], PI_ = [], RANGE = {}; let pn = 0; const P0 = [];
  const pt = (x, y, z, c, k) => { P0.push([x, y, z, c, k || 0]); return pn++; }, net_ = (b, n, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * n + i, c = b + j * n + (i + 1) % n; PI_.push(a, a + n, c, c, a + n, c + n); } };
  const ball = (x, y, z, rx, ry, rz, c, k, n, m) => { n = n || 12; m = m || 8; const b = pn; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, h = (j / m - 0.5) * PI; pt(x + Math.cos(a) * Math.cos(h) * rx, y + Math.sin(h) * ry, z + Math.sin(a) * Math.cos(h) * rz, c, k); } net_(b, n, m); };
  const turned = (x, y, z, prof, c, n, k) => { const b = pn; prof.forEach((q, j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; pt(x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0], q[2] || c, k); } }); net_(b, n, prof.length - 1); };
  const rod = (L, r, c, n, k) => { const v3 = SPK.v3, b = pn, m = L.length - 1; let up = [0.13, 0.31, 0.9]; for (let j = 0; j <= m; j++) { const d = v3.norm(v3.sub(L[Math.min(m, j + 1)], L[Math.max(0, j - 1)])), s = v3.norm(v3.cross(d, up)), u = v3.cross(s, d), q = typeof r === 'function' ? r(j / m) : r; up = u; for (let i = 0; i < n; i++) { const a = i / n * TAU; pt(L[j][0] + (s[0] * Math.cos(a) + u[0] * Math.sin(a)) * q, L[j][1] + (s[1] * Math.cos(a) + u[1] * Math.sin(a)) * q, L[j][2] + (s[2] * Math.cos(a) + u[2] * Math.sin(a)) * q, c, k); } } net_(b, n, m); };
  const part = (name, f) => { const a = PI_.length; f(); RANGE[name] = [a, PI_.length - a]; };
  function rug(c1, c2) { const b = pn, n = 10, r = 2.75; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = (i + j) & 1 ? c1 : c2, q = (a, e) => { const x = (a / n * 2 - 1) * r, z = (e / n * 2 - 1) * r; return pt(x, 0.10 + 0.05 * Math.sin(a * 1.9 + e) + 0.03 * Math.cos(e * 2.3), z, c, 0); }, A = q(i, j), B = q(i + 1, j), C = q(i, j + 1), D = q(i + 1, j + 1); PI_.push(A, C, B, B, C, D, A, B, C, B, D, C); } return b; }
  function props() {
    const W = [0.82, 0.78, 0.70], D = [0.56, 0.48, 0.38], HORN = [0.14, 0.10, 0.07], RED = [0.72, 0.045, 0.035], CREAM = [0.86, 0.80, 0.66], BLACK = [0.012, 0.010, 0.010];
    part('picnic', () => { rug(RED, CREAM); turned(0, 0.12, 0.2, [[0, 0], [0.95, 0.02], [0.98, 0.10], [0.80, 0.12], [0.80, 0.55], [0.76, 0.62], [0.0, 0.64]], [0.90, 0.74, 0.52], 20); turned(0, 0.72, 0.2, [[0.0, -0.05], [0.84, -0.12], [0.85, 0.02], [0.60, 0.08], [0.55, 0.10], [0.54, 0.44], [0.50, 0.50], [0, 0.52]], [0.95, 0.60, 0.66], 20); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ball(Math.cos(a) * 0.66, 0.85, 0.2 + Math.sin(a) * 0.66, 0.11, 0.11, 0.11, [0.80, 0.03, 0.04], 1, 8, 6); } ball(0, 1.33, 0.2, 0.15, 0.15, 0.15, [0.80, 0.03, 0.04], 1, 8, 6);
      for (const s of [-1, 1]) { turned(s * 0.95, 0.12, -1.15, [[0, 0], [0.22, 0], [0.27, 0.42], [0.22, 0.42], [0.2, 0.3], [0, 0.3]], s > 0 ? [0.12, 0.34, 0.66] : [0.95, 0.62, 0.10], 12, 1); } turned(1.7, 0.1, 1.5, [[0, 0], [0.55, 0], [0.68, 0.55], [0.60, 0.56], [0, 0.4]], [0.42, 0.24, 0.09], 14); rod([[1.05, 0.6, 1.5], [1.2, 1.15, 1.5], [1.7, 1.4, 1.5], [2.2, 1.15, 1.5], [2.35, 0.6, 1.5]], 0.06, [0.42, 0.24, 0.09], 6); ball(1.6, 0.68, 1.4, 0.2, 0.2, 0.2, [0.25, 0.50, 0.06], 1, 8, 6); });
    /* a goat that sits upright like somebody at a table, with a napkin */
    part('goat', () => { ball(0, 0.95, 0.05, 0.62, 0.92, 0.58, W, 0, 16, 11); ball(0, 0.75, -0.25, 0.48, 0.60, 0.45, [0.88, 0.85, 0.80], 0, 14, 9); ball(0, 1.72, -0.02, 0.33, 0.45, 0.33, W, 0, 12, 8); for (const s of [-1, 1]) { rod([[s * 0.42, 0.42, -0.1], [s * 0.55, 0.36, -0.7], [s * 0.52, 0.30, -1.2]], t => 0.20 - 0.06 * t, W, 9); ball(s * 0.52, 0.34, -1.32, 0.15, 0.17, 0.14, HORN, 0, 8, 6); rod([[s * 0.42, 1.45, -0.1], [s * 0.66, 1.12, -0.45], [s * 0.46, 1.02, -0.86]], t => 0.15 - 0.03 * t, W, 8); ball(s * 0.44, 1.02, -0.95, 0.12, 0.13, 0.12, HORN, 0, 8, 6); } rod([[0, 0.45, 0.55], [0, 0.6, 0.85], [0, 0.95, 0.95]], t => 0.16 - 0.09 * t, W, 7);
      ball(0, 1.42, -0.36, 0.40, 0.36, 0.10, RED, 0, 12, 8); ball(0, 1.40, -0.43, 0.26, 0.10, 0.06, CREAM, 0, 10, 6); });
    /* (its head turns about its neck: that is place 0 here) */
    part('head', () => { ball(0, 0.25, -0.05, 0.36, 0.36, 0.38, W, 0, 14, 10); ball(0, 0.10, -0.42, 0.25, 0.23, 0.36, [0.86, 0.80, 0.72], 0, 12, 8); ball(0, 0.12, -0.74, 0.16, 0.12, 0.08, [0.42, 0.22, 0.20], 0, 10, 6); rod([[0, -0.05, -0.55], [0, -0.32, -0.60], [0, -0.55, -0.55]], t => 0.13 * (1.1 - t), W, 7); for (const s of [-1, 1]) { rod([[s * 0.14, 0.50, 0.02], [s * 0.20, 0.86, 0.10], [s * 0.34, 1.05, 0.38], [s * 0.42, 0.98, 0.66]], t => 0.105 * (1.08 - t), HORN, 8); ball(s * 0.56, 0.28, 0.02, 0.28, 0.10, 0.14, D, 0, 10, 6); ball(s * 0.25, 0.36, -0.27, 0.145, 0.155, 0.11, [0.95, 0.93, 0.82], 2, 12, 8); ball(s * 0.265, 0.36, -0.355, 0.085, 0.045, 0.05, BLACK, 2, 10, 6); } });
    part('cards', () => { rug([0.06, 0.24, 0.12], [0.075, 0.29, 0.14]); turned(0, 0.1, 0, [[0, 0], [0.78, 0], [0.66, 0.22], [0.70, 0.78], [0.76, 0.86, [0.60, 0.43, 0.24]], [0.0, 0.88, [0.66, 0.48, 0.28]]], [0.20, 0.115, 0.055], 16); for (let i = 0; i < 6; i++) { const a = i * 1.7, x = 0.42 * Math.cos(a), z = 0.42 * Math.sin(a); ball(x, 1.0 + i * 0.012, z, 0.17, 0.012, 0.23, i & 1 ? CREAM : [0.10, 0.25, 0.62], 1, 8, 4); } });
    part('card', () => { const c = [0.92, 0.88, 0.78]; ball(0, 0, 0, 0.34, 0.46, 0.022, c, 1, 14, 8); ball(0, 0, -0.018, 0.15, 0.19, 0.014, RED, 1, 10, 6); ball(0, 0, 0.018, 0.24, 0.35, 0.012, [0.10, 0.25, 0.62], 1, 10, 6); });
    /* four cords from the corners of the rug up into the balloon */
    part('cords', () => { for (const x of [-1, 1]) for (const z of [-1, 1]) rod([[x * 2.7, 0.1, z * 2.7], [x * 2.0, 2.4, z * 2.0], [x * 0.95, 4.7, z * 0.95]], 0.045, [0.55, 0.42, 0.22], 5); });
    /* Crumb's tail, which he has forgotten outside */
    part('tail', () => { rod([[0, 0.22, 0.4], [0.05, 0.20, -0.35], [0.22, 0.25, -1.0], [0.62, 0.52, -1.45], [0.95, 1.02, -1.45], [1.0, 1.42, -1.25]], t => 0.24 * (1.05 - 0.85 * t), [0.40, 0.62, 0.86], 9, 1); for (let i = 0; i < 4; i++) ball(0.12 + i * 0.22, 0.46 + i * i * 0.075, -0.72 - i * 0.22, 0.05, 0.17, 0.11, [0.80, 0.92, 1.0], 1, 6, 4); });
  }

  const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aQ; layout(location=3) in vec3 aM; layout(location=4) in vec4 aK;
uniform vec4 uAt; uniform vec4 uHow; uniform vec4 uSway; out vec3 vRp; out vec3 vN; out vec3 vK; out vec3 vL;
void main() {
  float b = uHow.x, v = aK.y, t = uTime + uSway.w * 7.0; vec3 p = mix(aP, aQ, b), n = normalize(mix(aN, aM, b)); vL = p;
  float loose = aK.z > 1.5 ? 0.0 : (1.0 - 0.55 * b) * smoothstep(1.0, 0.86, v);
  float w = sin(aK.x * 7.0 + p.y * 1.7 - t * 2.6) * 0.055 + sin(aK.x * 3.0 - t * 1.7 + p.y) * 0.075 + (v < 0.12 ? sin(aK.x * 14.0 + t * 3.0) * 0.05 * (1.0 - v * 8.0) : 0.0);
  p += n * w * loose * (1.0 + uSway.z); n = normalize(n + vec3(cos(aK.x), 0.0, -sin(aK.x)) * loose * 0.24 * cos(aK.x * 7.0 + p.y * 1.7 - t * 2.6));
  p.xz *= 1.0 + (1.0 - uHow.y) * 0.62; p.y *= uHow.y; p.xz += uSway.xy * p.y * p.y * 0.045;
  if (aK.z > 1.5 && p.y > 0.0) p.x += 0.02 * sin(t * 5.0);
  vec3 rp = p * uAt.w + uAt.xyz - uCam; vRp = rp; vN = n; vK = aK.xyz; gl_Position = uVP * vec4(rp, 1.0);
}`, FS = `in vec3 vRp; in vec3 vN; in vec3 vK; in vec3 vL; uniform vec4 uGlow; uniform vec4 uTint; uniform vec4 uHow; out vec4 outColor;
void main() {
  vec3 n = normalize(vN), v = normalize(-vRp); if (!gl_FrontFacing) n = -n;
  float e = vK.x * 14.0 / 6.2831853, s = abs(fract(e) - 0.5), k = smoothstep(0.235, 0.265, s); vec3 red = vec3(0.66, 0.052, 0.040), cream = vec3(0.86, 0.76, 0.56), alb = mix(red, cream, k);
  if (vK.z > 0.5) alb = mix(vec3(0.95, 0.56, 0.10), cream, 0.12); else { float seam = smoothstep(0.030, 0.0, abs(vK.y - 0.402)); alb = mix(alb, vec3(0.95, 0.56, 0.10), max(seam, smoothstep(0.030, 0.018, vK.y))); }
  if (vK.z < 0.5) { vec3 own = uTint.x < 0.0 ? 0.5 + 0.5 * cos(vK.x * 3.0 + vL.y * 1.2 + uTime * 3.0 + vec3(0.0, 2.1, 4.2)) : uTint.xyz; alb = mix(alb, own * (0.45 + 0.55 * k), uTint.w); }
  if (vK.z > 1.5) { outColor = vec4(finish(air(lit(vec3(0.95, 0.60, 0.13), n, v, vRp, 0.30, 0.45, 1.0, 1.0), vRp)), 1.0); return; }
  float sh = shadowAt(vRp, n), wrap = 0.35 * max(-dot(n, uSun), 0.0);   // (the sun shines through the cloth)
  vec3 c = lit(alb, n, v, vRp, 0.85, 0.02, 0.72 + 0.28 * smoothstep(0.0, 0.18, vK.y), sh) + alb * uSunCol * wrap;
  /* and so does the lantern inside it; the folds and the seams stay darker */
  float in_ = exp(-pow(abs(vK.y - 0.27) * 2.7, 2.0)) * (0.72 + 0.28 * abs(dot(n, v))) * (0.90 + 0.10 * sin(uTime * 5.0 + vK.x));
  c += alb * alb * uGlow.rgb * in_ * (gl_FrontFacing ? 1.0 : 1.6) + alb * uGlow.w * vec3(1.0, 0.72, 0.30);
  outColor = vec4(finish(air(c, vRp)), 1.0);
}`, VP = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform vec4 uAt; uniform vec4 uTurn; uniform vec2 uSpin; uniform vec3 uHang; out vec3 vRp; out vec3 vN; out vec4 vC;
vec3 turn(vec3 p) { p = vec3(p.x * uSpin.x - p.y * uSpin.y, p.x * uSpin.y + p.y * uSpin.x, p.z); p = vec3(p.x, p.y * uTurn.z - p.z * uTurn.w, p.y * uTurn.w + p.z * uTurn.z); return vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y); }
void main() { vec3 rp = turn(aP) * uAt.w + uAt.xyz - uCam; vRp = rp; vN = turn(aN); vC = aC; gl_Position = uVP * vec4(rp, 1.0); }`, FP = `in vec3 vRp; in vec3 vN; in vec4 vC; uniform vec4 uGlow; out vec4 outColor;
void main() { vec3 n = normalize(vN), v = normalize(-vRp); if (!gl_FrontFacing) n = -n; float r = vC.w > 1.5 ? 0.12 : vC.w > 0.5 ? 0.35 : 0.85; vec3 c = lit(vC.rgb, n, v, vRp, r, vC.w > 0.5 ? 0.06 : 0.03, 1.0, shadowAt(vRp, n)) + vC.rgb * uGlow.rgb; outColor = vec4(finish(air(c, vRp)), 1.0); }`, DARK = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';
  let built = false, cP, cS, cV, pP, pS, pV;
  function build() {
    if (built || typeof gl === 'undefined' || !gl || !SPK.program) return; cloth(); props();
    const vao = (D, I, at, stride) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); at.forEach(([n, o], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return v; };
    cV = vao(new Float32Array(CP), CI, [[3, 0], [3, 12], [3, 24], [3, 36], [4, 48]], 64); cV.n = CI.length;
    const N = new Float32Array(pn * 3); for (let i = 0; i < PI_.length; i += 3) { const [a, b, c] = [P0[PI_[i]], P0[PI_[i + 1]], P0[PI_[i + 2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0]; for (let e = 0; e < 3; e++) { const q = PI_[i + e] * 3; N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
    const D = new Float32Array(pn * 10); P0.forEach((p, i) => { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); D.set([p[0], p[1], p[2], l > 1e-9 ? N[i * 3] / l : 0, l > 1e-9 ? N[i * 3 + 1] / l : 1, l > 1e-9 ? N[i * 3 + 2] / l : 0, p[3][0], p[3][1], p[3][2], p[4]], i * 10); }); pV = vao(D, PI_, [[3, 0], [3, 12], [4, 24]], 40);
    cP = SPK.program(VS, FS); cS = SPK.program(VS, DARK); pP = SPK.program(VP, FP); pS = SPK.program(VP, DARK); CP.length = CI.length = PI_.length = P0.length = 0; built = true;
  }
  story.prepare.push(build);

  /* ================================================= the three tents ================================================= */
  const blank = () => ({ on: false, what: 0, slot: 0, x: 0, y: 0, z: MIDDLE[1], b: 0, up: 0, sq: 1, sv: 0, open: -1, tx: 0, tz: 0, tv: 0, w: 0, glow: 0, blue: 0, kind: 0, tint: 0, size: 1, hop: null, load: 0, lx: 0, lz: 0, drop: 0, seen: false }), T = [blank(), blank(), blank()], tents = SPK.tents = { list: T, cover, clear };
  const HOP = [0, 1, 2].map(() => ({ x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, t: 0, secs: 1, high: 3, side: 0 })), slotX = k => MIDDLE[0] + (1 - k) * STEP, floor = () => hand.top;   // (slot 0 is on the left as you hang in the air in front of them, looking south)
  let on = false, smud = [], cards = 0, cardAt = [0, 0, 0], tailK = 0;
  /* a tent falls down over its place (secs from now) */
  function cover(k, slot, wait) { const t = T[k]; Object.assign(t, blank(), { on: true, what: k, slot, x: slotX(slot), y: floor(), drop: 1.0, wait: wait || 0, hop: null }); on = true; }
  function clear() { for (const t of T) t.on = false; on = false; for (const s of smud) SM().remove(s); smud = []; cards = 0; }
  const bump = (t, v) => { t.sv -= v; };
  function hopTo(k, x, y, z, secs, high, side) { const t = T[k], h = HOP[k]; h.x0 = t.x; h.y0 = t.y; h.z0 = t.z; h.x1 = x; h.y1 = y; h.z1 = z; h.t = 0; h.secs = secs; h.high = high; h.side = side || 0; t.hop = h; bump(t, 2.4); }
  const M1 = [0, 0, 0], M2 = [0, 0, 0], set = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; return p; }, WARM = [1.0, 0.62, 0.22];
  function stepTents(dt) {
    for (let k = 0; k < 3; k++) {
      const t = T[k]; if (!t.on) continue; if (t.wait > 0) { t.wait -= dt; continue; }
      if (t.drop > 0) { const was = t.drop; t.drop = Math.max(0, t.drop - dt * 1.9); if (was > 0 && t.drop === 0) { bump(t, 5.5); sound.play('gust', { at: set(M1, t.x, t.y + 2, t.z), loud: 0.5 }); sound.play('pop', { n: k, at: M1, loud: 0.8 }); fx.burst('dust', set(M1, t.x, t.y + 0.3, t.z), { size: 1.3, n: 8 }); } }
      if (t.hop) { const h = t.hop, u = Math.min(1, (h.t += dt) / h.secs), e = u * u * (3 - 2 * u); t.x = h.x0 + (h.x1 - h.x0) * e; t.z = h.z0 + (h.z1 - h.z0) * e + h.side * Math.sin(PI * e); t.y = h.y0 + (h.y1 - h.y0) * e + h.high * 4 * u * (1 - u); t.tv += (h.x1 - h.x0) * dt * 1.2 * (0.5 - u); if (u >= 1) { t.hop = null; bump(t, 4.5); fx.burst('dust', set(M1, t.x, t.y + 0.3, t.z), { size: 0.9, n: 5 }); if (h.then) { const f = h.then; h.then = null; f(); } } }
      /* it is springy, like a jelly */
      t.sv += ((1 - t.sq) * 170 - t.sv * 9.5) * dt; t.sq = clamp(t.sq + t.sv * dt, 0.45, 1.5); t.tv += (-t.tx * 90 - t.tv * 6) * dt; t.tx = clamp(t.tx + t.tv * dt, -1.6, 1.6); t.w = ease(t.w, 0, 2, dt); t.blue = Math.max(0, t.blue - dt * 0.75);
      if (t.open >= 0) { t.open += dt; const o = t.open; t.b = sst(0.08, 0.8, o); t.tint = ease(t.tint, t.kind ? 0.85 : 0, 6, dt); if (t.to) { /* (Crumb's own cloth has somewhere else to go: see below) */ } else { t.up = 4.0 * sst(0, 0.9, o) + 0.25 * Math.sin(o * 2.2) * sst(0.9, 1.4, o); const go = Math.max(0, o - t.stay); t.load = 0.55 * go * go + 1.2 * go; t.lx = 1.5 * Math.sin(go * 0.8) * sst(0, 2, go); t.lz = 1.1 * go * go * 0.6; if (go > 7) { t.on = false; if (t.what === CARDS) { for (const s of smud) SM().remove(s); smud = []; } } } }
      t.glow = ease(t.glow, t.open >= 0 ? 0.35 : ph === 'pick' && acts.now === Act && sel >= 0 ? (k === sel ? 1.5 : 0.12) : 1, 5, dt);
    }
    /* the Smudges at their cards sit where their rug is */
    const c = T[CARDS]; if (c.on && c.open > 0.15) { if (!smud.length) for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.95 + (i > 2 ? 0.5 : 0); smud.push(Object.assign(SM().add({ x: 0, y: 0, z: 0, yaw: 0, size: i === 4 ? 0.9 : 1.35, tufts: i % 2 ? 2 : 1, mood: 'wow', ember: 0.12, shown: true }), { a_: a })); }
      for (let i = 0; i < smud.length; i++) { const s = smud[i], r = 1.75, o = c.open; s.x = c.x + c.lx + Math.sin(s.a_) * r; s.z = c.z + c.lz - 0.2 - Math.cos(s.a_ + PI) * r * 0.9; s.y = c.y + 0.16 + c.load + (o > 1.0 && o < 1.0 + 0.2 * smud.length + 1.2 ? 0.55 * Math.max(0, Math.sin((o - 1.0 - i * 0.14) * 9)) : 0); s.look = SPK.cam; s.yaw = Math.atan2(-(S.x - s.x), -(S.z - s.z)); s.mood = o < 0.95 ? 'wow' : c.load > 0.2 ? 'happy' : 'naughty'; s.paws = o < 0.95 ? 0.15 : c.load > 0.2 ? 0.75 + 0.25 * Math.sin(o * 9 + i) : i === 1 ? 0.9 : 0.4; } }
    if (cards > 0) { cards += dt; if (cards > 2.4) cards = 0; }
  }
  /* away with the cloth. (Not over Crumb: his flies to Thud and falls on his head) */
  function unveil(k, stay) {
    const t = T[k]; if (t.open >= 0 || !t.on) return; t.open = 0; t.stay = stay; t.hop = null; t.y = floor(); t.kind = { fire: 1, frost: 2, flash: 3, venom: 4 }[kit.GIFTS[S.tribe][0]] || 0; bump(t, -5); set(M1, t.x, t.y + 2.4, t.z); fx.burst('wind', M1, { size: 1.6, dir: [0, 0.3, 1] }); fx.burst(t.kind === 1 ? 'spark' : t.kind === 2 ? 'snow' : t.kind === 3 ? 'star' : 'poof', M1, { size: 1.5, n: 12 }); sound.play('gust', { at: M1 }); sound.play('pop', { n: 3, at: M1 });
    if (k === PICNIC) { sound.play('goat', { n: 2, at: M1 }); say(1.0, () => { sound.play('goat', { n: 0, at: M1 }); }); say(0.55, () => talk('Goat', 'Meh! We are eating cake!')); }
    if (k === CARDS) { SM().say('uhoh', M1); cards = 0.001; set(cardAt, t.x, t.y + 1.3, t.z); say(0.5, () => talk('Smudges', 'Psst! We are playing cards!')); say(1.9, () => SM().say('giggle', M1)); }
  }
  const talk = (who, text) => { SPK.scene.say(who, text); };
  const later = []; function say(wait, f) { later.push({ t: wait, f }); } function stepLater(dt) { for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }

  /* ================================================= drawing ================================================= */
  const TINTS = [[0.9, 0.5, 0.1], [1.0, 0.42, 0.06], [0.62, 0.84, 1.0], [0.10, 0.80, 0.74], [-1, 0, 0]], DUSK = { sunCol: [1.5, 0.66, 0.26], zen: [0.030, 0.066, 0.235], hor: [0.23, 0.135, 0.185], gnd: [0.034, 0.030, 0.044], expo: 1.06 }; let loading = false, many = 0;  const dusk = 1; let near = false; const PL = new Float32Array(24);
  function light() {   // the evening of chapter 2, over the hour as sky.js has worked it out for this picture
    if (story.which !== 2 || SPK.deep.under > 0.5) return; const E = SPK.E; for (let i = 0; i < 3; i++) { E.sunCol[i] += (DUSK.sunCol[i] - E.sunCol[i]) * dusk; E.zen[i] += (DUSK.zen[i] - E.zen[i]) * dusk; E.hor[i] += (DUSK.hor[i] - E.hor[i]) * dusk; E.gnd[i] += (DUSK.gnd[i] - E.gnd[i]) * dusk; } E.expo += (DUSK.expo - E.expo) * dusk;
  }
  let flap = false; function ready(dt) {
    if (story.which === 2) flap = true; else if (flap) { flap = false; kit.ui.pulse('flap', false); }   // (whoever leaves in the middle takes no blinking button along)
    light(); many = 0; loading = !!(window.FLYTEST && FLYTEST.state === 'load'); if (!on || !built) return; frustumPlanes(SPK.vp, PL); const c = SPK.cam; for (const t of T) { t.seen = t.on && !(t.wait > 0) && boxInFrustum(PL, t.x - 7 - c[0], t.y - 2 - c[1], t.z - 7 - c[2] + Math.min(0, t.lz), t.x + 7 - c[0], t.y + 16 + t.up + t.load + t.drop * 22 - c[1], t.z + 7 + Math.max(0, t.lz) - c[2]); if (t.seen) many++; }
    near = Math.hypot(S.x - MIDDLE[0], S.z - MIDDLE[1]) < SPK.reach + 14; const m = T[1]; if (m.on || T[0].on || T[2].on) SPK.light(set(M2, MIDDLE[0], floor() + 3, MIDDLE[1] - 3.6), 15, WARM, 0.55);
  }
  const YAW = [0, 0, 0, 0]; function rigid(P, name, x, y, z, size, yaw, pitch, roll) { const r = RANGE[name]; gl.uniform4f(P.u('uAt'), x, y, z, size); gl.uniform4f(P.u('uTurn'), Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)); gl.uniform2f(P.u('uSpin'), Math.cos(roll), Math.sin(roll)); gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_SHORT, r[0] * 2); }
  function paint(shadow) {
    const C = shadow ? cS : cP, P = shadow ? pS : pP; SPK.use(C); gl.disable(gl.CULL_FACE); gl.bindVertexArray(cV);
    for (const t of T) {
      if (!t.on || t.wait > 0 || !(shadow || t.seen) || t.size <= 0.01) continue; const d = t.drop, b = Math.max(t.b, sst(0.05, 0.8, d)), y = t.y + t.up + t.load + 20 * d * d; gl.uniform4f(C.u('uAt'), t.x + t.lx, y, t.z + t.lz, t.size); gl.uniform4f(C.u('uHow'), b, t.sq, 0, 0); gl.uniform4f(C.u('uSway'), t.tx, t.tz, t.w, t.what);
      if (!shadow) { const c = TINTS[t.kind], g = t.glow * 1.5, u = t.blue; gl.uniform4f(C.u('uGlow'), g * (1 - 0.75 * u), g * (0.55 + 0.25 * u), g * (0.2 + 2.2 * u), t.pick || 0); gl.uniform4f(C.u('uTint'), c[0], c[1], c[2], t.tint); } gl.drawElements(gl.TRIANGLES, cV.n, gl.UNSIGNED_SHORT, 0);
    }
    SPK.use(P); gl.bindVertexArray(pV); if (!shadow) gl.uniform4f(P.u('uGlow'), 0.10, 0.06, 0.03, 0); const p = T[PICNIC], q = T[CARDS], r = T[CRUMB];
    if (p.on && p.open > 0.05) { const x = p.x + p.lx, y = p.y + p.load, z = p.z + p.lz, o = p.open; rigid(P, 'picnic', x, y, z, 1, 0, 0, 0); if (p.load > 0.02) rigid(P, 'cords', x, y, z, 1, 0, 0, 0); for (const s of [-1, 1]) { const you = clamp(turnTo(-s * 1.05, Math.atan2(-(S.x - x - s * 1.55), -(S.z - z - 0.55))), -1.3, 1.3) * sst(0.5, 0.8, o), chew = 0.05 * Math.sin(o * 11 + s), gy = y + 0.10 + (o > 0.1 && o < 0.55 ? 0.5 * Math.sin((o - 0.1) / 0.45 * PI) : 0); rigid(P, 'goat', x + s * 1.62, gy, z + 0.55, 1.12, -s * 1.05, 0, 0.04 * Math.sin(o * 2 + s)); rigid(P, 'head', x + s * 1.62, gy + 2.24, z + 0.55, 1.12, -s * 1.05 + you, 0.10 * Math.sin(o * 1.3 + s) - 0.06, chew + (s > 0 ? 0.16 : -0.05)); } }
    if (q.on && q.open > 0.05) { rigid(P, 'cards', q.x + q.lx, q.y + q.load, q.z + q.lz, 1, 0, 0, 0); if (q.load > 0.02) rigid(P, 'cords', q.x + q.lx, q.y + q.load, q.z + q.lz, 1, 0, 0, 0); if (cards > 0 && !shadow) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, u = cards, v = 2.0 + (i % 3) * 0.7; rigid(P, 'card', cardAt[0] + Math.sin(a) * v * u, cardAt[1] + (7.5 + (i % 2) * 1.5) * u - 4.2 * u * u, cardAt[2] - Math.cos(a) * v * u * 0.8, 1, u * (3 + i) + a, u * (4 + i % 3), u * 2); } }
    if (r.on && r.open < 0 && !r.drop && tailK > 0.01) rigid(P, 'tail', r.x - 0.6, r.y + 0.05, r.z - WIDE * 0.92 + 0.9 * (1 - tailK), 1, 0.35 * Math.sin(S.t * 3.1) + 0.2, 0, 0.12 * Math.sin(S.t * 4.3));
    if (loading) { rigid(P, 'card', 0, -500, 0, 0.001, 0, 0, 0); SPK.use(C); gl.bindVertexArray(cV); gl.uniform4f(C.u('uAt'), 0, -500, 0, 0.001); gl.uniform4f(C.u('uHow'), 0, 1, 0, 0); gl.drawElements(gl.TRIANGLES, cV.n, gl.UNSIGNED_SHORT, 0); }   // (every program once while the page loads)
    gl.bindVertexArray(null); gl.enable(gl.CULL_FACE);
  }
  SPK.extras.push({ id: 'tents', step(dt) { if (on && acts.now !== Act) stepTents(dt); }, ready, draw(wet) { if ((many || (loading && built)) && !wet) paint(false); }, cast() { if (built && (loading || (on && near))) paint(true); } });

  /* ================================================= the act ================================================= */
  const HANG = { at: [MIDDLE[0], 0, MIDDLE[1]], r: 19.5, up: -3.2 }, AIM = [0, 0, 0], GOAL = [0, 0, 0], GOLD = kit.GOLD, tint = [0.5, 0.75, 1.0]; let ph = '', c = 0, mix = [], sel = -1, flipT = 0, held = 0, fired = 0, idle = 0, wrong = 0, squeak = 2, found = false, done = false, host = 0, arr = 0, hard = false, wait = 0;
  const NEAR = { at: HANG.at, r: 17, y: 60 };   // (no thumb on the stick: the dragon finds the way by itself, and later a friendly wind helps whoever is lost)
  const go = p => { ph = p; c = 0; }, open_ = () => T.reduce((b, t, k) => b | (t.open >= 0 ? 1 << k : 0), 0), closed = k => k >= 0 && T[k].on && T[k].open < 0, at = (t, dt) => c > t && c - dt <= t;
  /* which two change places, one pair after the other. (On the easy way Crumb goes once, so that there is something to follow; and the slots are drawn by lot by whoever opened the room) */
  function shuffle() { const l = [], any = n => Math.floor(Math.random() * n); let p = 1, b = any(2) * 2, was = -1; for (let i = 0; i < (hard ? 5 : 2); i++) { let a = p; if (hard && i && any(3) === 0) { a = (p + 1) % 3; b = (p + 2) % 3; } else { b = i ? (p + 1 + any(2)) % 3 : b; if (b === was && any(4)) b = 3 - p - b; } l.push([a, b]); if (a === p) { was = p; p = b; } } return l; }   // (p: where Crumb is; seldom straight back again)
  const SECS = () => (hard ? 0.80 : 1.75);
  function swap(q, secs) { const [a, b] = q, A = T.findIndex(t => t.on && t.slot === a && t.open < 0), B = T.findIndex(t => t.on && t.slot === b && t.open < 0), h = floor(); if (A >= 0) { hopTo(A, slotX(b), h, MIDDLE[1], secs, hard ? 1.6 : 2.2, -2.6); T[A].slot = b; } if (B >= 0) { hopTo(B, slotX(a), h, MIDDLE[1], secs, hard ? 1.2 : 1.0, 2.6); T[B].slot = a; } const g = hand.guards[i_ & 1]; i_++; if (g) { g.jaw = 1; sound.play('grunt', { n: g.i, at: g.from }); } sound.play('gust', { at: set(M1, MIDDLE[0], h + 2, MIDDLE[1]), loud: 0.35 }); if (A === CRUMB || B === CRUMB) chirp(); } let i_ = 0;
  function chirp() { const t = T[CRUMB]; sound.play('squeak', { n: Math.random() < 0.5 ? 1 : 2, at: set(M1, t.x, t.y + 1.5, t.z), loud: 1.3 }); if (!hard) { t.blue = 1; bump(t, 2.2); } else t.blue = Math.max(t.blue, 0.12); }
  function tuck() { let k = 0; for (const q of mix) { const A = T.find(t => t.slot === q[0]), B = T.find(t => t.slot === q[1]); if (k++ >= swapped) { if (A) A.slot = q[1]; if (B) B.slot = q[0]; } } swapped = mix.length; for (const t of T) if (t.on && t.open < 0) { t.hop = null; t.x = slotX(t.slot); t.y = floor(); t.z = MIDDLE[1]; } } let swapped = 0;
  const order = () => { let best = -1; for (let k = 0; k < 3; k++) if (closed(k) && (best < 0)) best = k; return best; };   // (whoever does not choose gets the jokes first)
  function pull(k, mine) {   // tent k is opened
    if (!T[k].on || T[k].open >= 0) return; if (k !== CRUMB) { unveil(k, 3.0); wrong++; for (const g of hand.guards) g.glee = 2.2; sel = -1; wait = 2.4; if (hard && mine) again = 2.6; return; }
    found = true; const t = T[k]; unveil(k, 99); t.to = 1; t.x0 = t.x; hand.net.shown = true; hand.nest.shown = true; hand.crumb.d.shown = true; sound.play('squeak', { n: 3, at: set(M1, t.x, t.y + 1.5, t.z) }); sound.play('chime', { n: 4 }); fx.burst('heart', set(M1, t.x, t.y + 3, t.z), { size: 1, n: 5 }); for (const g of hand.guards) { g.glee = 0; g.jaw = 1; g.gasp = 3; } sel = -1; go('home');
  } let again = 0;

  const Act = {
    id: 'tents',
    start() {
      hard = kit.brave && (!kit.mate || kit.braveMate); host = !kit.mate || two.host; clearAll(); for (let k = 0; k < 3; k++) if (!T[k].on) { cover(k, [0, 2, 1][k], 0); T[k].drop = 0; } HANG.at[1] = floor(); mix = host ? shuffle() : []; hand.net.shown = false; hand.nest.shown = false; hand.crumb.d.shown = false; go('come'); kit.ui.marks(null); kit.ui.eyes(null); fly.gift = 'none';
    },
    step(dt) {
      c += dt; stepLater(dt); stepTents(dt); for (const g of hand.guards) hand.guard(g, dt); if (hand.friend) hand.pal(dt); hand.baby(dt); where(); S.near = S.cover = false; S.aim = null; fly.stage = null;
      const flying = S.mode === 'fly', d = Math.hypot(S.x - MIDDLE[0], S.z - (MIDDLE[1] - HANG.r)); squeak -= dt; tailK = ease(tailK, hard && ph !== 'come' && ph !== 'look' ? 0 : T[CRUMB].hop ? 0.4 : 1, 5, dt);
      if (squeak < 0 && !found && ph !== 'come') { squeak = hard ? 4.5 : 2.6; chirp(); }
      if (ph === 'come') { if (at(1.2, dt)) kit.ui.say('Crumb is stuck in a net! Follow the little lights', 5200); if (squeak < 0) { squeak = 3.4; chirp(); } set(GOAL, MIDDLE[0], floor() + 5, MIDDLE[1] - HANG.r); if (flying) { kit.lead(GOAL, dt, GOLD, 0); hand.drift(GOAL, dt); fly.stage = NEAR; NEAR.y = floor() + 5; if (c > 45) { const v = Math.min(1, (c - 45) / 6) * 9 * dt / Math.max(d, 1); S.x += (GOAL[0] - S.x) * v; S.z += (GOAL[2] - S.z) * v; S.y = Math.max(S.y, fly.floor(S.x, S.z) + 0.8); } if (d < 13 || Math.hypot(S.x - MIDDLE[0], S.z - MIDDLE[1]) < 22) go('look'); } if (found) return; }
      else if (ph !== 'home') hang(dt, flying);
      if (ph === 'look') { kit.ui.arrow(null); if (at(0.25, dt)) { chirp(); kit.ui.say('Watch the tent with Crumb in it!', 3200); } if (c > (hard ? 1.4 : 2.0) && (mix.length || c > 4)) { if (!mix.length) mix = [[1, 0], [1, 2]]; swapped = 0; i_ = 0; go('mix'); arr = 0; } }
      else if (ph === 'mix') { if (arr <= 0) { if (swapped >= mix.length) { go('pick'); idle = 0; } else { swap(mix[swapped++], SECS()); arr = SECS() + (hard ? 0.08 : 0.45); } } arr -= dt; }
      else if (ph === 'pick') pick(dt, flying);
      else if (ph === 'home') home(dt);
    },
    stop() { fly.gift = kit.GIFTS[S.tribe][0]; fly.anchor = null; S.aim = null; S.near = false; kit.ui.pulse('power', false); if (hand.net) hand.net.shown = true; if (hand.nest) hand.nest.shown = true; if (hand.crumb) hand.crumb.d.shown = true; if (hand.net) hand.net.at[0] = MIDDLE[0]; later.length = 0; clear(); if (S.mode === 'watch') fly.unwatch(); },
    share() { return { m: mix, o: open_(), k: sel }; },
    heard(w) { if (!host && Array.isArray(w.m) && w.m.length && w.m.length < 9 && !mix.length && w.m.every(q => Array.isArray(q) && q.length === 2 && q.every(v => v === 0 || v === 1 || v === 2))) mix = w.m.map(q => q.slice()); if (num(w.o)) theirs(w.o | 0); },
    news(m) { if (m.t === 'open' && num(m.k) && m.k >= 0 && m.k < 3) theirs(1 << (m.k | 0)); },
    alone() { host = true; if (!mix.length) mix = shuffle(); },
  };
  function clearAll() { again = wait = wrong = fired = held = flipT = idle = 0; found = false; sel = -1; squeak = 2; swapped = 0; later.length = 0; tailK = 1; }
  function theirs(bits) { for (let k = 0; k < 3; k++) if (bits >> k & 1 && T[k].on && T[k].open < 0) { if (ph === 'come' || ph === 'look' || ph === 'mix') { if (!mix.length) mix = [[1, 0], [1, 2]]; tuck(); go('pick'); } pull(k, false); } }
  /* you hang in the air in front of them, whatever your thumbs do; two children side by side */
  function hang(dt, flying) {
    fly.anchor = HANG; S.parked = 0; if (!flying) return; const side = kit.mate ? (two.host ? 6.5 : -6.5) : 0, gx = MIDDLE[0] + side, gz = MIDDLE[1] - HANG.r + (side ? 0.8 : 0), k = 1 - Math.exp(-1.6 * S.park * dt); S.x += (gx - S.x) * k; S.z += (gz - S.z) * k; S.y = Math.max(S.y, fly.floor(S.x, S.z) + 1.5);
  }
  function pick(dt, flying) {
    const x = fly.input.x, any = fly.input.power; if (at(0.05, dt)) kit.ui.say('Where is Crumb? Roar!', 3000); flipT = Math.max(0, flipT - dt); wait = Math.max(0, wait - dt); idle += dt;
    if (again > 0 && (again -= dt) <= 0) { const l = [0, 1, 2].filter(k => closed(k)); if (l.length === 2) { swap([T[l[0]].slot, T[l[1]].slot], 0.55); again2 = 2; } } if (again2 > 0 && l2(dt)) { again2--; const l = [0, 1, 2].filter(k => closed(k)); if (l.length === 2) swap([T[l[0]].slot, T[l[1]].slot], 0.55); }
    if (wait > 0 || !flying) { kit.ui.pulse('power', false); return; } if (!closed(sel)) sel = order(); if (sel < 0) return;
    /* the stick goes from tent to tent */
    if (Math.abs(x) > 0.4 && flipT <= 0) { const s = T[sel].slot + (x > 0 ? 1 : -1); let b = -1; for (let i = s; i >= 0 && i < 3; i += x > 0 ? 1 : -1) { const q = T.findIndex((t, k) => closed(k) && t.slot === i); if (q >= 0) { b = q; break; } } flipT = 0.45; idle = 0; if (b >= 0) { sel = b; bump(T[b], 3.2); sound.play('tap', { loud: 0.5 }); } } else if (Math.abs(x) < 0.2) flipT = 0;
    const t = T[sel]; set(AIM, t.x, t.y + 2.4, t.z); S.aim = AIM; S.near = true; for (const o of T) o.pick = ease(o.pick || 0, o === t ? 0.16 + 0.05 * Math.sin(S.t * 6) : 0, 9, dt); fx.glow(AIM, 5.4, GOLD, 0.32 + 0.1 * Math.sin(S.t * 6)); if (Math.floor(S.t * 0.9) !== Math.floor((S.t - dt) * 0.9)) bump(t, 2.6);
    const calm = !T.some(o => o.hop); kit.ui.pulse('power', calm && !any); if (idle > 9 && !hard) { set(GOAL, T[CRUMB].x, T[CRUMB].y + 3, T[CRUMB].z); }   // (nobody has done anything for a long while: Crumb helps, he hops and squeaks louder)
    held = any && calm ? held + dt : 0; if (idle > (hard ? 16 : wrong ? 6 : 10)) held = 1; if (held > 0.12) { held = 0; idle = 0; roar(t); const k = sel; two.on && kit.tell({ t: 'open', k }); pull(k, true); }
  } let again2 = 0; const l2 = () => !T.some(o => o.hop);
  function roar(t) { fired = 1; const m = SPK.dragon.spot(SPK.me, 'mouth'); sound.play('roar', { n: kit.VOICE[S.tribe] }); const d = SPK.v3.norm([t.x - m.p[0], t.y + 2.5 - m.p[1], t.z - m.p[2]]); for (let i = 1; i < 4; i++) fx.burst('wind', [m.p[0] + d[0] * i * 6, m.p[1] + d[1] * i * 6, m.p[2] + d[2] * i * 6], { size: 0.8 + 0.3 * i, dir: d }); fly.cam.shake = 0.35; }
  /* Crumb is found: his cloth sails over to Thud and falls on his head, and he hops back into his nest, net and all */
  const LINE = [0, 0, 0]; function home(dt) {
    kit.ui.pulse('power', false); fly.anchor = HANG; S.parked = 0; const t = T[CRUMB], g = hand.guards[1], o = t.open; if (at(0.9, dt)) { if (closed(PICNIC)) unveil(PICNIC, 1.9); } if (at(1.7, dt)) if (closed(CARDS)) unveil(CARDS, 1.6);
    if (at(0.8, dt)) talk('Bramble', 'Oh no! That was the right one!');
    const u = sst(0.9, 2.7, o), k = sst(2.5, 2.95, o), gone = sst(5.0, 6.2, o); t.x = t.x0 + (g.x - 1.3 * Math.sin(g.home) - t.x0) * u; t.z = MIDDLE[1] + (g.z - 1.3 * Math.cos(g.home) - MIDDLE[1]) * u; t.y = floor() + (g.y + 2.5 - floor()) * u; t.up = 4 * sst(0, 0.9, o) * (1 - k) + 3 * Math.sin(PI * u) * (1 - k) + 22 * gone * gone; t.size = 1 - 0.05 * u; t.b = sst(0.08, 0.8, o) * (1 - k) + gone; t.tint = 0; if (at(2.95, dt)) { bump(t, 4); fx.burst('dust', [t.x, g.y, t.z], { size: 1.4 }); sound.play('pop', { n: 0, at: g.from }); talk('Thud', 'Oh. Is it bedtime?'); } if (o > 3.0 && o < 5.0) { t.tv += 9 * Math.sin(o * 13) * dt * 6; if (Math.floor(o * 2.4) !== Math.floor((o - dt) * 2.4)) bump(t, 2.6); g.veil = 1; } else g.veil = 0; if (at(4.75, dt)) { sound.play('sneeze', { at: g.from }); g.jaw = 1; } if (at(5.0, dt)) { sound.play('gust', { at: g.from }); fx.burst('wind', g.from, { size: 1.6, dir: [0, 1, 0] }); } if (gone >= 1) t.on = false;
    if (c > 6.4) { kit.actDone(); }
  }
  /* the picture while you hang there: from behind and above, like in a theatre, the three tents in the middle and a guard on each side */
  /* the same trick, three more times, in the second act: a short look into a guard's face when he makes a joke; the lighthouse seen from close outside the ring; and the two of them when they sit down dizzy */
  const look0 = fly.look, NP = [0, 0, 0], NA = [0, 0, 0]; let seat = 0, face = 0, ring = 0, near_ = 0, ask_ = 0, snow_ = 0, seen_ = null; const toward = (C_, k) => { const p = C_.pos, q = C_.at; for (let i = 0; i < 3; i++) { p[i] += (NP[i] - p[i]) * k; q[i] += (NA[i] - q[i]) * k; } p[1] = Math.max(p[1], fly.floor(p[0], p[2]) + 1.4); C_.roll *= 1 - k; };
  fly.look = function (dt, a) {
    const C_ = look0.call(fly, dt, a); if (story.which !== 2) { seat = face = ring = near_ = snow_ = 0; return C_; } const R = story.round, y = floor(), tall = clamp(1.25 / a, 1, 1.7), on_ = S.mode === 'fly', want = acts.now === Act && ph !== 'come' && on_ ? 1 : 0, work = story.phase === 'work' && on_; seat = ease(seat, want, want ? 1.7 : 1.3, dt);
    if (seat > 0.003) { const x = MIDDLE[0] + (S.x - MIDDLE[0]) * 0.55; set(NP, x, y + 6.4 + 2 * (tall - 1), MIDDLE[1] - 34.8 - 6 * (tall - 1)); set(NA, MIDDLE[0] + (x - MIDDLE[0]) * 0.3, y + 1.7, MIDDLE[1]); toward(C_, sst(0, 1, seat)); }
    /* what is under a cloth is seen from close by for a moment; and so is Thud with the cloth over his head */
    let k_ = null; if (seat > 0.5) { for (const t of T) if (t.on && t.open > 0.12 && t.open < (t.what === CRUMB ? 1.9 : 2.5) && t !== T[CRUMB] === !found) k_ = t; const o = T[CRUMB].open; if (found && o > 2.45 && o < 5.1) k_ = hand.guards[1]; } if (k_) { if (seen_ !== k_ && near_ < 0.4) seen_ = k_; } near_ = ease(near_, k_ && k_ === seen_ ? 1 : 0, k_ ? 4 : 2.8, dt);
    if (near_ > 0.003 && seen_) { const g = seen_ === hand.guards[1], x = seen_.x0 !== undefined && !g ? seen_.x0 : seen_.x, z = g ? seen_.z : MIDDLE[1], d = (g ? 19 : 11.5) * tall; set(NP, x + (g ? -3 : 1.5), (g ? seen_.y : y) + (g ? 6 : 3.4), z - d); set(NA, x, (g ? seen_.y + 3.6 : y + 2.1), z); toward(C_, sst(0, 1, near_)); }
    const r = work && S.tribe !== 'rain' && R.n === 3 && R.t > 1.2 && S.round > 0.3 ? 1 : 0; ring = ease(ring, r, 1.1, dt); if (ring > 0.003) { const b = Math.atan2(S.x - MIDDLE[0], S.z - MIDDLE[1]), side = Math.sign(turnTo(S.yaw, b)) > 0 ? 1 : -1, d = Math.max(42 * tall, Math.hypot(S.x - MIDDLE[0], S.z - MIDDLE[1]) + 24); set(NP, MIDDLE[0] + Math.sin(b - side * 0.15) * d, y + 8, MIDDLE[1] + Math.cos(b - side * 0.15) * d); set(NA, MIDDLE[0] + (S.x - MIDDLE[0]) * 0.18, y + 2.6, MIDDLE[1] + (S.z - MIDDLE[1]) * 0.18); toward(C_, sst(0, 1, ring)); }
    const f = work && R.look > 0 && Math.hypot(fly.input.x, fly.input.y) < 0.3 ? 1 : 0; face = f; if (face > 0.003 && R.who !== undefined) { const g = R.who; if (g) { const w = g.home + (g.i ? 0.75 : -0.75), d = 11.5 * tall; set(NP, g.x - Math.sin(w) * d, g.y + 4.4, g.z - Math.cos(w) * d); set(NA, g.x - Math.sin(g.home) * 1.4, g.y + 3.7, g.z - Math.cos(g.home) * 1.4); } else { const b = (R.aim || 0) + PI / 2, e = Math.cos(b - Math.atan2(S.x - MIDDLE[0], S.z - MIDDLE[1])) > 0 ? b : b + PI, d = Math.min(21 * tall, 23.5); set(NP, MIDDLE[0] + Math.sin(e) * d, y + 6, MIDDLE[1] + Math.cos(e) * d); set(NA, MIDDLE[0], y + 2.8, MIDDLE[1]); } toward(C_, sst(0, 1, face)); }
    const H_ = SPK.home, n_ = H_ && H_.N, m_ = H_ && H_.net, f_ = on_ && acts.now && acts.now.id === 'net' && n_ && (n_.step === 'ask' || n_.step === 'free') ? 1 : 0; ask_ = f_ && n_.step === 'ask' && n_.t < 0.1 ? 1 : ease(ask_, f_, 2.5, dt); if (ask_ > 0.003 && n_) { const f0 = -Math.sin(n_.seat), f1 = -Math.cos(n_.seat), r0 = Math.cos(n_.seat), r1 = -Math.sin(n_.seat), d = 16.5 * tall, g = m_.ground; set(NP, m_.mid[0] + f0 * d - r0 * 2, g + 4.2, m_.mid[2] + f1 * d - r1 * 2); set(NA, m_.mid[0] + f0 * 2, g + 2.3, m_.mid[2] + f1 * 2); toward(C_, sst(0, 1, ask_)); }
    /* the snowballs: round to the front, so that for once you see your own face, and who is behind you */
    const s_ = on_ && acts.now && acts.now.id === 'flight' && H_.A && H_.A.joke === 'snow' ? 1 : 0; snow_ = clamp(snow_ + (s_ ? dt / 2.8 : -dt / 2.4), 0, 1); if (snow_ > 0.003) { const e = S.yaw + PI * sst(0.12, 1, snow_), d = 13.5 * Math.min(tall, 1.12), s = Math.sin(S.yaw), c = Math.cos(S.yaw); set(NP, S.x + Math.sin(e) * d, S.y + 4.6 + 2.5 * Math.sin(PI * snow_), S.z + Math.cos(e) * d); const q = 6 * sst(0.4, 1, snow_); set(NA, S.x + s * q, S.y + 2.6, S.z + c * q); toward(C_, sst(0, 0.3, snow_)); }
    if (work) { const e = Math.hypot(C_.pos[0] - 16, C_.pos[2] - 92); C_.pos[1] += Math.max(0, fly.sea + 38 - C_.pos[1]) * sst(20, 10, e); }   // (over the little tree on the arch, not through it)
    return C_;
  };
  /* where Crumb and his net are: under his tent, and then hop, hop, hop, home */
  function where() {
    const t = T[CRUMB], n = hand.net, b = hand.crumb; if (!found || !t.on) { if (found) { n.at[0] = MIDDLE[0]; } return; } const u = sst(3.2, 4.6, t.open), hops = Math.abs(Math.sin(u * PI * 3)) * (Math.abs(t.x0 - MIDDLE[0]) > 1 ? 1.1 : 0.25), x = t.x0 + (MIDDLE[0] - t.x0) * u, up = u > 0 && u < 1 ? hops : 0; n.at[0] = x; n.at[1] = floor() + up; b.d.pose.x = x; b.d.pose.y += up; b.p.x = x; b.d.pose.mood = t.open < 1.4 ? 'surprised' : 'happy'; b.d.pose.yaw += turnTo(b.d.pose.yaw, Math.atan2(-(S.x - x), -(S.z - MIDDLE[1])));
  }
  acts.add(2, Act); tents.trial = { state: () => ({ ph, c, sel, mix, found, slots: T.map(t => t.slot), open: T.map(t => t.open) }) };
})();
/* ===== Chapter 2, acts 3 and 4: the flight home with Crumb on your back and two lanterns behind you, and the net in which the guards catch themselves.
   Every iPad flies its own two guards behind its own dragon: so nobody waits for the line, and nobody is held up by the other child. Only whom Crumb rides with, and the end of each act, are told to each other ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, acts = SPK.acts, story = SPK.story; if (!kit || !acts || !story.hand) return;
  const { S, fly, fx, sound, dragon, two, v3, clamp, ease, sst, turnTo, GIFTS, GOLD, LAMPLIGHT, ALARM, TEAL } = kit, H = story.hand, PI = Math.PI, SEA = fly.sea, HEMP = [0.55, 1.0, 0.35], ICY = [0.45, 0.75, 1.0], lerp = (a, b, k) => a + (b - a) * k, home = SPK.home = {};
  const once = (k, who, text) => H.once(k, who, text), boing = at => { if (SPK.smudges && SPK.smudges.say) SPK.smudges.say('boing', at, 4); sound.play('pop', { n: 2, at }); }, squeak = n => { const b = H.crumb; b.open = 0.7; sound.play('squeak', { n }); };

  /* ---------- a way through the air: some places, and from them a point for every block of it ---------- */
  function way(P) {
    const X = [], Y = [], Z = [], at = (i, t, k) => { const g = j => P[clamp(j, 0, P.length - 1)][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }; let px = P[0][0], pz = P[0][2], left = 0;
    for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < 200; q++) { const t = q / 200, x = at(i, t, 0), z = at(i, t, 2); left -= Math.hypot(x - px, z - pz); px = x; pz = z; if (left <= 0) { X.push(x); Y.push(at(i, t, 1)); Z.push(z); left += 1; } }
    return { n: X.length, X, Y, Z };
  }
  const near = (w, x, z, a, b) => { let i = a, d = 1e9; for (let k = Math.max(0, a); k < Math.min(w.n, b); k++) { const q = (w.X[k] - x) * (w.X[k] - x) + (w.Z[k] - z) * (w.Z[k] - z); if (q < d) { d = q; i = k; } } return i; };
  /* the flight: from the nest over the open water to the waterfall in the western cliff, along the northern beach, through the great arch into the evening sun, round the island with the lamp, through the old trunks, home */
  const L = SEA + 7, ROUTE = [[-46, L + 6, 40], [-72, L + 2, 54], [-90, L, 78], [-107, L, 81], [-116, L, 68], [-106, L, 55], [-86.7, L, 41.6], [-64, L, 30], [-36, L, 28], [-8, L, 32], [9, L, 54], [16, L, 92], [20, L, 130], [44, L, 148], [74, L, 130], [100, L, 106], [122, L, 84], [118, L, 60], [104, L, 41], [80, L, 33], [54, L, 26], [28, L, 23], [6, L, 23], [-7, L, 29], [-8, L, 39], [2, L, 46], [16, L, 53]];
  const FALL = [-86.7, 41.6], ARCH = { at: [16, SEA, 92], yaw: Math.atan2(-11, -76), wide: 12, high: 20 }, TRUNKS = { at: [80, SEA, 33], yaw: Math.atan2(48, 13), wide: 12, high: 18 };

  /* ---------- where you have been: the guards come after you on your own way, so they come through everything you came through ---------- */
  const TN = 160, TX = new Float32Array(TN), TY = new Float32Array(TN), TZ = new Float32Array(TN); let tn = 0, tt = 0;
  const trace = dt => { tt += dt; if (tn && tt < 0.1) return; tt = tn ? tt - 0.1 : 0; const k = tn++ % TN; TX[k] = S.x; TY[k] = S.y; TZ[k] = S.z; }, been = (secs, o) => { const q = Math.max(0, tn - 1 - (secs - tt) / 0.1), a = Math.floor(q), k = q - a, i = Math.max(a, tn - TN + 1, 0) % TN, j = Math.min(Math.max(a + 1, tn - TN + 1, 0), tn - 1) % TN; o[0] = lerp(TX[i], TX[j], k); o[1] = lerp(TY[i], TY[j], k); o[2] = lerp(TZ[i], TZ[j], k); return o; };

  /* ---------- the two guards in the air ---------- */
  let K = [], A = null; Object.defineProperty(home, 'A', { get: () => A }); const q0 = [0, 0, 0], q1 = [0, 0, 0], q2 = [0, 0, 0], up3 = [0, 0, 0];
  function wake() {   // they leave their rocks (or come back: somebody's mother has been told)
    K = H.guards.map(g => { const p = g.p || kit.pilot(g.x, g.y, g.z, g.body); if (!g.p) p.vy = 9; p.face = null; g.gone = true; g.p = null; g.leave = undefined; g.d.shown = true; g.lamp.shown = true; const q = g.d.pose; q.sit = q.walkAmt = 0; q.hug = 0; return { g, i: g.i, d: g.d, p, side: g.i ? 1 : -1, mode: 'chase', t: 0, sweep: 0, w: 14, qx: g.x, qz: g.z, dir: [0, 0, -1], from: [g.x, g.y, g.z], col: LAMPLIGHT.slice(), red: 0, out: 0, daze: 0, how: '', yaw: p.yaw, back: 0, astray: 0, mood: 'cross', jaw: 0, len: 44, touch: 9 }; });
  }
  const mouthOf = k => (k.i ? 'Thud' : 'Bramble');
  /* where the lantern hangs and where it shines. k.qx, k.qz: the spot on the water (or whoever is being looked at) */
  function lantern(k, dt) {
    const m = dragon.spot(k.d, 'mouth'), l = k.g.lamp, d = k.dir; l.shown = true; l.at[0] = m.p[0] - m.f[0] * 0.28; l.at[1] = m.p[1] + 0.03; l.at[2] = m.p[2] - m.f[2] * 0.28; const ty = k.qy === undefined ? SEA : k.qy, x = k.qx - l.at[0], y = ty - l.at[1] + 0.9, z = k.qz - l.at[2], n = Math.hypot(x, y, z) || 1, e = 1 - Math.exp(-9 * dt); d[0] += (x / n - d[0]) * e; d[1] += (y / n - d[1]) * e; d[2] += (z / n - d[2]) * e; const u = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= u; d[1] /= u; d[2] /= u;
    l.dir = d; k.out = Math.max(0, k.out - dt); const on = k.out > 0 || k.fish ? 0 : 1; l.glow = ease(l.glow, on, 8, dt); k.from[0] = l.at[0] + d[0] * 0.55; k.from[1] = l.at[1] - 0.88 + d[1] * 0.55; k.from[2] = l.at[2] + d[2] * 0.55; for (let i = 0; i < 3; i++) k.col[i] = LAMPLIGHT[i] + (ALARM[i] - LAMPLIGHT[i]) * k.red; if (k.flare > 0) { k.flare -= dt; fx.glow(k.from, 4 + 3 * Math.sin(k.flare * 9), kit.WARM, 0.8 * Math.min(1, k.flare)); } if (l.glow < 0.1) return; SPK.light(k.from, 13, k.col, 0.9 * l.glow);
    fx.cone(k.from, d, k.len, 0.13, k.col, (k.beam === undefined ? 0.8 : k.beam) * 1.6 * l.glow); fx.glow(k.from, 3, k.col, 0.5 * l.glow); if (ty === SEA) { q2[0] = k.qx; q2[1] = Math.max(SEA, fly.floor(k.qx, k.qz)) + 0.4; q2[2] = k.qz; fx.glow(q2, 5.5, k.col, 0.34 * l.glow); }
  }
  /* how far off the middle of the beam a place is: below 1 it is in the light */
  const inLight = (k, x, y, z) => { const f = k.from, d = k.dir, a = (x - f[0]) * d[0] + (y - f[1]) * d[1] + (z - f[2]) * d[2]; if (a <= 0 || a > k.len) return 9; return Math.hypot(x - f[0] - a * d[0], y - f[1] - a * d[1], z - f[2] - a * d[2]) / (a * 0.13 + 0.5); };
  function show(k, dt) {
    const p = k.p, q = k.d.pose, m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; p.legs = Math.min(1, p.legs + dt * 1.5); p.fold = Math.max(0, p.fold - dt * 2.4); k.daze = Math.max(0, k.daze - dt); p.jaw = ease(p.jaw, Math.max(0.10, m, k.jaw), 14, dt); k.jaw = Math.max(0, k.jaw - dt * 1.4); kit.put(k.d, p, 1.22); q.sit = 0; q.walkAmt = 0; q.mood = k.daze > 0 ? 'surprised' : k.mood; q.moodK = 1; k.d.shown = true; lantern(k, dt);
  }

  /* ---------- Crumb. He sits the wrong way round, so that he sees what happens behind you, and you see his face ---------- */
  let round = 0; function crumb(dt, back) {
    const b = H.crumb, q = b.d.pose, n = H.net; if (n && n.gone < 1) { n.gone = Math.min(1, n.gone + dt * 1.25); if (n.gone >= 1) n.shown = false; } b.say = SPK.scene.mouth ? SPK.scene.mouth('Crumb') : 0; H.baby(dt); round = ease(round, back && b.at === 'back' ? 1 : 0, 5, dt); if (round > 0.01 && b.at === 'back') { q.yaw += PI * round; q.pitch *= 1 - 2 * round; q.roll *= 1 - 2 * round; q.lookPitch = 0.1; } if (b.at === 'back') q.scale = b.size * 1.18;
    if (b.glad > 0) { b.glad -= dt; b.mood = 'laugh'; if (b.glad <= 0) b.mood = ''; }
  }
  const mine = () => !kit.mate || H.crumb.on !== 'mate';
  /* your friend, when you play alone: comes along beside you, a little higher, and now and then sticks its tongue out at the guards */
  function pal(dt) {
    const f = H.friend; if (!f) return; if (f.film || f.down) { f.film = null; f.down = 0; } const p = f.p, c = Math.cos(S.yaw), s = Math.sin(S.yaw); f.t += dt; f.breath = 0; f.hide = Math.max(0, f.hide - dt * 1.6); f.d.hide = f.hide; f.d.warm = ease(f.d.warm, 0, 5, dt); p.legs = Math.min(1, p.legs + dt * 1.3); p.fold = Math.max(0, p.fold - dt * 2.4); p.spin = 0; p.look = p.lookUp = 0; p.face = null; p.jaw = ease(p.jaw, 0, 8, dt);
    const b = acts.now && acts.now.id === 'net' ? -24 : 13;   // (not in front of the net)
    kit.steer(p, S.x - c * 15 - s * b, S.y + 5 + 1.4 * Math.sin(f.t * 0.8), S.z + s * 15 - c * b, Math.max(24, S.speed + 11), 2.2, dt); kit.put(f.d, p, 1); f.d.pose.mood = 'happy'; f.d.pose.moodK = 0.8; f.d.pose.sit = 0;
  }

  /* ---------- the way holds you. easy: softly from the side and up and down, and a dragon without a thumb on its stick finds the way alone. brave: only just before a narrow place ---------- */
  let idle = 0, calm = 0; function hold(dt, w, y, k, free) {
    const j = Math.min(w.n - 1, A.i + 3), i = Math.max(0, j - 3), dx = w.X[j] - w.X[i], dz = w.Z[j] - w.Z[i], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, off = (S.x - w.X[A.i]) * nx + (S.z - w.Z[A.i]) * nz; A.off = off; if (S.mode !== 'fly') return; const I = fly.input;
    const far_ = Math.abs(off) - free, v = far_ > 0 ? Math.min(9, far_ * 1.4) * k * -Math.sign(off) : 0; A.push = ease(A.push || 0, v, 4, dt); S.x += nx * A.push * dt; S.z += nz * A.push * dt; const dy = y - S.y, h = Math.abs(dy) > 1.5 ? clamp((dy - Math.sign(dy) * 1.5) * 1.1, -8, 8) * k : 0; A.lift = ease(A.lift || 0, h, 4, dt); S.y = Math.max(S.y + A.lift * dt, fly.floor(S.x, S.z) + 0.8);
    idle = A.sn ? 9 : Math.hypot(I.x, I.y) < 0.12 ? idle + dt : 0; calm = Math.hypot(I.x, I.y) > 0.12 || I.power || I.flap ? 0 : calm + dt; if (calm > 4 && !kit.brave && !A.sn) S.speed += (Math.min(S.speed, 6) - S.speed) * (1 - Math.exp(-5 * dt)); if (idle > (kit.brave && !kit.hint ? 5 : 2)) { const m = Math.min(w.n - 1, A.i + 15), to = turnTo(S.yaw, Math.atan2(S.x - w.X[m], S.z - w.Z[m])); S.turn += (clamp(-to * 1.7, -1, 1) - S.turn) * (1 - Math.exp(-11 * dt)); }
  }
  /* the lights that show the way: they lie on it */
  const PTS = Array.from({ length: 9 }, () => [0, 0, 0]), goalAt = [0, 0, 0]; function lead(w, y) {
    const m = Math.min(w.n - 1, A.i + 34); goalAt[0] = w.X[m]; goalAt[1] = y - 3; goalAt[2] = w.Z[m]; kit.ui.arrow(goalAt); if (kit.brave && !kit.hint) return; for (let e = 0; e < 9; e++) { const u = e / 8, k = Math.min(w.n - 1, A.i + 5 + Math.round(u * 46)), p = PTS[e]; p[0] = w.X[k]; p[1] = lerp(S.y + 1, y + 1.5, Math.min(1, u * 1.6)); p[2] = w.Z[k]; } fx.trail(PTS, GOLD, 1);
  }
  /* what is mine again when an act is over */
  function tidy() { fly.dive = true; fly.gift = GIFTS[S.tribe][0]; fly.anchor = null; S.aim = null; S.near = false; kit.ui.pulse('power', false); kit.ui.pulse('slow', false); kit.ui.pulse('flap', false); kit.nudge(''); kit.ui.arrow(null); if (H.filming) H.filming = false; }
  /* a wobble: your dragon is blown about a little and laughs it off */
  let wob = 9, wobWas = 0; function wobble(dt) { if (wob > 1.6) return; wob += dt; const a = 0.75 * Math.sin(wob * 11) * Math.exp(-wob * 2.2); S.roll += a - wobWas; wobWas = wob > 1.6 ? 0 : a; }
  function whee() { wob = 0; wobWas = 0; const b = H.crumb; if (mine()) { b.glad = 1.6; squeak(3); if ((A.whee = (A.whee || 0) + 1) < 3) SPK.scene.say('Crumb', A.whee > 1 ? 'Again!' : 'Whee!'); } }
  const oops = why => { A.tumbles = (A.tumbles || 0) + 1; home.tumbles++; home.why = why; };

  /* ================================================= act 3: the flight ================================================= */
  const JOKE = { fish: ['He has a fish in his lamp!', 'Hello, fish.'], gull: ['A gull on his nose!', 'Shoo! Shoo!'] };
  const flight = acts.add(2, { id: 'flight',
    start() {
      kit.reach(2); home.tumbles = home.jokes = 0; home.lit = false; round = 0; idle = 0; tn = 0; tt = 0; wob = 9; fishAt.t = 0; const f = 9, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...ROUTE]);
      A = { w, i: 0, t: 0, gates: [['fall', FALL[0], FALL[1]], ['arch', ARCH.at[0], ARCH.at[2]], ['trunks', TRUNKS.at[0], TRUNKS.at[2]]].map(([k, x, z]) => ({ k, i: near(w, x, z, 0, w.n), done: false })), gap: 2.1, next: kit.brave ? 1 : 1.5, turn: 0, joke: '', film: false, done: false, wait: 0, calm: 0, hop: 0, spark: 0 };
      wake(); fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.25, 0.4); SPK.music.play('battle'); sound.play('horn', { at: K[0].from }); sound.play('takeoff', { at: K[1].from }); kit.ui.pulse('power', false);
    },
    step(dt, t) {
      A.t = t; const w = A.w, brave = kit.brave, at = s => t > s && t - dt <= s; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (at(3.0)) once('mother', 'Bramble', 'Mother says: catch them!'); if (at(6.4) && brave) kit.ui.say('Keep out of their light!', 3600);
      crumb(dt, A.sn ? A.sn.spit > 0 : !A.joke || A.joke === 'stuck'); pal(dt); wobble(dt); if (A.film) { for (const k of K) if (!k.film) chase(k, dt); return; }
      A.i = near(w, S.x, S.z, A.i, A.i + 26); if ((A.look = (A.look || 0) - dt) < 0) { A.look = 0.7; const j = near(w, S.x, S.z, A.i, Math.min(w.n, A.i + 110)); if (j > A.i + 26 && Math.hypot(w.X[j] - S.x, w.Z[j] - S.z) < 9) A.i = j; }   // (a short cut is allowed)
      const g = A.gates.find(q => !q.done), to = g ? g.i - A.i : 99, close = sst(34, 16, to), y = L + (g && A.i < 40 ? 0 : 0) + (A.i < 40 ? 6 * (1 - A.i / 40) : 0); hold(dt, w, y, A.sn ? 1.2 : brave ? 0.55 * close : 0.7 + 0.8 * close, brave ? 3 : 5 - 3.4 * close); rock(ARCH, dt); rock(TRUNKS, dt);
      if ((S.mode === 'fly' || S.mode === 'tumble') && !A.sn) lead(w, y); if (g && A.i >= g.i + 2) { g.done = true; passed(g.k); }
      light(dt); for (const k of K) chase(k, dt); joking(dt); swap(dt);
      if ((A.i >= w.n - 8 && !A.joke || A.i >= w.n - 1) && !A.done) { A.done = true; kit.tell({ k: 'end' }); } if (A.done) { A.wait += dt; if (A.wait > 1) kit.wave(dt); if (!kit.mate || A.theirs || A.wait > 16) kit.actDone(); } else if (t > 130) kit.actDone();   // (somebody who flies wherever it likes: the story goes on all the same)
    },
    stop() { if (A && A.film) SPK.scene.stop(); if (A && acts.done.flight && !home.lit && kit.brave && A.i > A.w.n * 0.8) kit.feat(); tidy(); },
    share: () => ({ c: (H.crumb.on === 'mate') === two.host ? 1 : 0, b: S.breath > 0 ? 1 : 0 }),   // (c: 0 Crumb rides with the host, 1 with the guest)
    heard(v) { const b = H.crumb; if (!v || !b) return; const on = (v.c === 1) === two.host ? 'mate' : 'me'; if (!two.host && b.on !== on && b.at !== 'hop') H.hop(on); if (b.at === 'net') H.hop(on); },
    news(m) { if (m.k === 'end') A.theirs = true; else if (m.k === 'beam' && !mine()) A.help = 2.2; else if (m.k === 'hop' && H.crumb.at !== 'hop') H.hop((m.c === 1) === two.host ? 'mate' : 'me'); },
    alone() { A.theirs = true; } });

  /* a narrow place is behind you */
  function passed(k) {
    if (A.sn) melted();
    q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; fx.burst('star', q0, { size: 1.2, n: 12 }); sound.play('chime', { n: k === 'fall' ? 1 : k === 'arch' ? 2 : 3 });
    if (k === 'fall') { if (Math.hypot(S.x - FALL[0], S.z - FALL[1]) < 13 && S.y < SEA + 22) { fx.burst('splash', q0, { size: 2.4, n: 26 }); fx.burst('steam', q0, { size: 2, n: 8 }); sound.play('splash', { at: q0 }); } squeak(3); H.crumb.glad = 1.5; A.joke = 'wait'; A.jt = 0; A.which = 'fish'; } else if (k === 'arch') stuck(); else { A.joke = 'wait'; A.jt = 0; A.which = 'gull'; }
  }
  /* the legs and the back of an arch are hard: whoever flies against them is turned away, bonk */
  function rock(a, dt) {
    const dx = S.x - a.at[0], dz = S.z - a.at[2], c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = dx * c - dz * s, z = dx * s + dz * c, y = S.y - SEA; if (Math.abs(z) > 5 || S.mode !== 'fly' || Math.abs(x) > a.wide + 13 || y > a.high + 11) return; let px = 0, py = 0;
    if (Math.abs(x) > a.wide - 3 && y < a.high) px = (Math.abs(x) < a.wide + 4 ? -1 : 1) * Math.sign(x); else if (y > a.high - 3 && Math.abs(x) < a.wide + 5) py = y < a.high + 4 ? -1 : 1; else return; S.x += px * c * 11 * dt; S.z -= px * s * 11 * dt; S.y += py * 13 * dt;
    if (S.t - (A.bonk || -9) > 2.5) { A.bonk = S.t; q0[0] = S.x; q0[1] = S.y + 2; q0[2] = S.z; fx.burst('star', q0, { size: 1, n: 8 }); fx.burst('dust', q0, { size: 1 }); boing(q0); whee(); oops('rock'); }
  }

  /* the beams. Most of the time they glide over the water left and right of you; now and then one of them comes across. It follows where you WERE, so whoever turns away is out of it */
  function light(dt) {
    const brave = kit.brave, hid = S.hide > 0.5, n = kit.mate && kit.mate.n.seen ? kit.mate.n : null; A.calm = Math.max(0, A.calm - dt); A.help = Math.max(0, (A.help || 0) - dt); const g = A.gates.find(q => !q.done); if (!A.joke && A.t > 3 && !(A.next < 0.1 && g && g.i - A.i < (brave ? 24 : 28) && g.i > A.i)) A.next -= dt;   // (not just before a narrow place)
    if (S.tribe === 'rain') { A.veil = fly.input.slow ? 3 : Math.max(0, (A.veil || 0) - dt); if (A.veil > 0 && !fly.input.slow && S.breath === 0) S.hide = Math.min(1, S.hide + 3.8 * dt); }   // (one tap on Hide lasts for three seconds: hiding and steering at once is too much for small hands)
   
    const own = S.breath > 0.3 && !mine(), his = n && n.breath > 0.02 && mine() && Math.hypot(n.x - S.x, n.z - S.z) < 90; for (const k of K) if (own || his) { k.astray = 3.4; k.who = own ? S : n; }
    if (A.next <= 0) { const free = k => k.mode === 'chase' && !(k.astray > 0), k = free(K[A.turn % 2]) ? K[A.turn % 2] : K[1 - A.turn % 2]; if (!free(k)) A.next = 0.2; else { A.turn++; A.next = brave ? (A.gap < 1.3 ? 2.6 : 3.4) : 6.5; k.sweep = brave ? 1.9 : 2.4; k.way = k.side; sound.play(k.i ? 'grunt' : 'hey', { n: k.i, at: k.from }); if (mine()) { squeak(2); kit.tell({ k: 'beam' }); } } }
    let q = 9, by = null; for (const k of K) { const e = k.mode === 'chase' && k.out <= 0 && !(k.astray > 0) && !hid ? inLight(k, S.x, S.y + 1.4, S.z) : 9; k.red = ease(k.red, e < 1.25 ? 1 : 0, 6, dt); if (e < q) { q = e; by = k; } }
    const lit = q < 1 && S.mode === 'fly' && A.calm <= 0; A.lit = lit ? (A.lit || 0) + dt : Math.max(0, (A.lit || 0) - 2 * dt); if (lit && A.lit > 0.6) home.lit = true;   // (a brush with it does not count)
    if (lit) { q0[0] = S.x; q0[1] = S.y + 4; q0[2] = S.z; SPK.light(q0, 16, by.col, 1.2); }
    if (A.lit > (brave ? 0.85 : 0.5)) { A.lit = 0; A.calm = brave ? 5 : 6; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; up3[0] = by.dir[0]; up3[1] = 0.1; up3[2] = by.dir[2]; fx.burst('wind', q0, { size: 1.5, dir: up3 }); sound.play('gust', { at: by.from }); by.jaw = 1; fly.cam.shake = 0.5; if (brave) { oops('beam'); sound.play('tumble'); q1[0] = S.x + by.dir[0] * 9 + Math.cos(S.yaw) * 3; q1[1] = S.y; q1[2] = S.z + by.dir[2] * 9; fly.tumble(by.from); A.gap = 2.1; } whee(); }
    const rain = S.tribe === 'rain', soon = !brave && K.some(k => k.sweep > 0.7) && !A.joke; kit.ui.pulse('slow', !!(rain && soon && mine())); if (hid && !A.joke) { if ((A.gone = (A.gone || 0) + dt) > 0.7 && !A.lost) { A.lost = true; once('where', 'Bramble', 'Where did they go?'); once('who', 'Thud', 'Who?'); } } else A.gone = 0;
    A.gap = clamp(A.gap + dt * (brave ? (S.speed > 19 ? 0.35 : -0.08) : 0), 1.0, 2.2); kit.ui.pulse('flap', brave && A.gap < 1.25 && S.speed < 18); const c = kit.mate && !mine() && A.help > 0; kit.ui.pulse('power', !!((c || ((!brave || A.sn) && A.can)) && S.breath === 0));
  }

  /* how a guard flies: behind you; past you and backwards in front of you (while something funny happens to it); or it falls back again */
  function chase(k, dt) {
    const p = k.p, c = Math.cos(S.yaw), s = Math.sin(S.yaw), side = k.side; k.t += dt; k.astray = Math.max(0, k.astray - dt); let ox = 0, oy = 0, oz = 0, top = 27, kk = 2.4;
    if (k.mode === 'chase') {
      been(Math.max(0.3, A.gap - 0.8) + 0.25 * k.i, q0); been(Math.max(0, A.gap - 1.15), q1);   // (it lags by 0.8 s: see kit.steer)
      const dx = q1[0] - q0[0], dz = q1[2] - q0[2], n = Math.hypot(dx, dz) || 1, w = 6 * side; ox = q0[0] - dz / n * w; oz = q0[2] + dx / n * w; oy = q0[1] + 5.5 + 1.2 * Math.sin(k.t * 1.3 + k.i * 2); const d = Math.hypot(p.x - S.x, p.z - S.z); top = d > 45 ? 40 : 28; p.look = 0.12 * Math.sin(k.t * 2.1 + k.i); k.mood = 'cross'; k.yaw = p.yaw;
    } else if (k.mode === 'over') { const f = 13 + 0.8 * S.speed; ox = S.x - s * f + c * side * 5.8; oz = S.z - c * f - s * side * 5.8; oy = S.y + 4.2 + 0.7 * Math.sin(k.t * 2.3 + k.i * 2); top = 44; kk = 3.2; }
    else if (k.mode === 'drop') { ox = S.x + s * 26 + c * side * 17; oz = S.z + c * 26 - s * side * 17; oy = S.y + 11; top = 24; if ((p.x - S.x) * s + (p.z - S.z) * c > 12 || k.t > 5) { k.mode = 'chase'; k.t = 0; } }
    else if (k.mode === 'snow') { const f = 9.5 - 0.8 * S.speed, bump_ = A.sn ? A.sn.crash : 0, x = side * lerp(5.6, 1.7, bump_) + (kit.brave && A.sn ? 6.5 * Math.sin(A.sn.t * 1.15) * (1 - bump_) : 0); ox = S.x + s * f + c * x; oz = S.z + c * f - s * x; oy = S.y + 2.6 + 0.7 * Math.sin(k.t * 2.1 + k.i * 2); top = 44; kk = 3.2; k.sweep = 0; k.astray = 0; k.mood = 'cross'; }
    else if (k.mode === 'plug') { ox = p.x; oy = p.y; oz = p.z; if (k.t > 2.2) { k.mode = 'chase'; k.t = 0; boing([p.x, p.y, p.z]); } }
    const y0 = p.yaw; kit.steer(p, ox, oy, oz, top, kk, dt); H.offLens(p, 11); if (k.mode === 'over' || k.back > 0.01) { const ahead = -(p.x - S.x) * s - (p.z - S.z) * c; k.back = ease(k.back, k.mode === 'over' && ahead > 6 ? 1 : 0, 4, dt); const to = turnTo(y0, Math.atan2(p.x - SPK.cam[0], p.z - SPK.cam[2]) + 0.12 * Math.sin(k.t * 1.7 + k.i)); p.yaw = y0 + (k.back > 0.02 && k.mode === 'over' ? to * (1 - Math.exp(-6 * dt)) : turnTo(y0, p.yaw)); p.pitch = lerp(p.pitch, 0.34, k.back); p.roll *= 1 - 0.7 * k.back; p.turn *= 1 - k.back; p.glide *= 1 - k.back; k.ahead = ahead; }
    if (k.daze > 0) { p.spin = k.how === 'flash' || k.how === 'mud' ? (p.spin + dt * 7 * side) % (PI * 2) : 0.12 * Math.sin(k.t * 30); } else p.spin = ease(p.spin, 0, 6, dt);
    aim(k, dt); show(k, dt); if (k.mode === 'over') extras_(k);
  }
  /* where its lantern looks */
  function aim(k, dt) {
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw); k.sweep = Math.max(0, k.sweep - dt); let x, z, y = SEA, quick = 5; k.len = 46;
    if (k.astray > 0 && k.who) { x = k.who.x; z = k.who.z; y = k.who.y + 1; quick = 6; k.len = clamp(Math.hypot(x - k.p.x, z - k.p.z) + 6, 12, 60); }
    else if (k.mode === 'over') { x = S.x + 7 * Math.sin(k.t * 1.9 + k.i * 2) * c; z = S.z - 7 * Math.sin(k.t * 1.9 + k.i * 2) * s; y = S.y - 3; k.len = 15; }
    else { const lag = kit.brave ? 0.55 : 0.1; been(lag, q0); been(lag + 0.4, q1); const dx = q0[0] - q1[0], dz = q0[2] - q1[2], n = Math.hypot(dx, dz) || 1, hid = S.hide > 0.5, total = kit.brave ? 1.9 : 2.4, u = 1 - k.sweep / total; k.w = ease(k.w, hid ? 26 * Math.sin(k.t * 2.4 + k.i * 2) : k.sweep > 0 ? k.side * lerp(12, kit.brave ? -9 - 14 * sst(16, 8, n / 0.4) : -9, u) : k.side * (14 + 3 * Math.sin(k.t * 0.9 + k.i)), 7, dt); const v = Math.min(30, n / 0.4), f = lag * v + 19; x = q0[0] + dx / n * f - dz / n * k.w; z = q0[2] + dz / n * f + dx / n * k.w; }
    const e = 1 - Math.exp(-quick * dt); k.qx += (x - k.qx) * e; k.qz += (z - k.qz) * e; k.qy = y; k.beam = k.mode === 'over' ? 0.45 : 0.85;
  }

  /* ---------- the jokes in front of you: they shoot past, turn round to shine into your face, fly on backwards, and do not look where they are going ---------- */
  function joking(dt) {
    A.can = false; if (!A.joke && !A.snowed && A.gates[1].done && A.i > A.gates[1].i + 14 && A.i < A.gates[2].i - 90 && S.mode === 'fly') snow(); if (A.sn) { balls(dt); return; } if (!A.joke || A.joke === 'stuck') return; A.jt += dt; const t = A.jt, [a, b] = K; if (A.joke === 'wait') { if (t > 0.9) { A.joke = A.which; A.jt = 0; A.used = false; for (const k of K) { k.mode = 'over'; k.t = 0; k.sweep = 0; k.astray = 0; } sound.play('gust', { at: a.from }); } return; }
    const there = a.ahead > 9 && b.ahead > 9, J = JOKE[A.joke]; if (there && !A.told) { A.told = 0.001; SPK.scene.say('Crumb', J[0]); } if (!A.told) { if (t > 6) enough(); return; } const was = A.told; A.told += dt; const T = A.told, on = s => T > s && was <= s; if (on(2.3) && !A.used) SPK.scene.say(A.joke === 'fish' ? 'Thud' : 'Bramble', J[1]);
    A.can = T > 0.8 && T < 5 && !A.used; if (A.can) { if ((S.breath > 0.4 && (A.held = (A.held || 0) + dt) > 0.22) || (S.tribe === 'rain' && S.hide > 0.7)) react(); } if (T > (A.used ? A.used + 2.6 : 5.6)) enough();
  }
  /* ---------- "Snowball!" The way is easy here, so for once the camera looks back: your own dragon from the front, Crumb on its back, and the two behind you. Every tap on the button is a ball. The first is much too small, the second meets a nose, the third puts out both lanterns. Whoever does nothing sees it all the same. (Two children: whoever does not carry Crumb splashes with the tail) ---------- */
  const WHITE = [0.85, 0.95, 1.0], hit3 = [0, 0, 0];
  function snow() { A.snowed = true; A.joke = 'snow'; A.jt = 0; A.sn = { t: 0, n: 0, rest: 0, wait: 0, spit: 0, ball: null, crash: 0, end: 0, was: true, tries: 0, white: [0, 0] }; fly.gift = 'none'; for (const k of K) { k.mode = 'snow'; k.t = 0; } }
  function melted() { A.sn = null; fly.gift = GIFTS[S.tribe][0]; kit.ui.pulse('power', false); enough(); A.next = kit.brave ? 1.5 : 2.5; }
  function balls(dt) {
    const q = A.sn, me = mine(), press = !!fly.input.power, tap = press && !q.was; q.was = press; q.t += dt; q.rest -= dt; q.spit = Math.max(0, q.spit - dt); A.calm = 2; const ready = q.t > 1.5 && !q.ball && q.rest <= 0 && !q.end; if (q.t > 1.3 && !q.told) { q.told = true; if (me) { SPK.scene.say('Crumb', 'Snowball!'); squeak(1); } } if (ready) q.wait += dt; A.can = ready;
    if (ready && (tap || q.wait > (q.n ? 2.6 : 2.2))) {
      q.wait = 0; q.spit = 1.1; q.tries++; const big = q.n === 0 ? 0.35 : q.n === 1 ? 0.8 : 1.7, k = q.n < 2 ? K[0] : K[1]; q.ball = { t: 0, big, k, miss: 0, puff: q.n === 0 }; if (me) { const b = H.crumb; b.open = 0.8; squeak(3); } else { fly.cam.shake = 0.15; sound.play('splash', { at: [S.x, S.y, S.z], loud: 0.5 }); }
    }
    if (q.ball) {   // it leaves his mouth after a moment (he has to turn round first) and flies in a bow
      const b = q.ball, k = b.k, u = ((b.t += dt) - 0.35) / 0.62; if (u > 0) {
        const m = me ? H.crumb.p : S, s = Math.sin(S.yaw), c = Math.cos(S.yaw), x0 = m.x + s * 1.5, y0 = m.y + (me ? 1.4 : 0.5), z0 = m.z + c * 1.5, x = me && kit.brave && b.big < 1 ? S.x + s * 14 : k.from[0], z = me && kit.brave && b.big < 1 ? S.z + c * 14 : k.from[2], e = Math.min(1, u) * (b.puff ? 0.45 : 1); q0[0] = lerp(x0, x, e); q0[1] = lerp(y0, k.from[1] + 0.6, e) + 7.5 * e * (1 - e); q0[2] = lerp(z0, z, e);
        fx.glow(q0, 0.55 + 0.75 * b.big, WHITE, 0.95); if (Math.floor(b.t * 18) !== Math.floor((b.t - dt) * 18)) fx.burst(me ? 'snow' : 'drip', q0, { size: 0.3 + 0.3 * b.big, n: 2 });
        if (u >= 1) { q.ball = null; q.rest = 0.75; hit3[0] = q0[0]; hit3[1] = q0[1]; hit3[2] = q0[2]; land(q, b, me); }
      }
    }
    for (const k of K) if (q.white[k.i] > 0) { q.white[k.i] -= dt; const m = dragon.spot(k.d, 'mouth').p; hit3[0] = m[0]; hit3[1] = m[1] + 0.5; hit3[2] = m[2]; fx.glow(hit3, 1.35, WHITE, 0.6 * Math.min(1, q.white[k.i])); if (Math.floor(S.t * 7) !== Math.floor((S.t - dt) * 7)) fx.burst('snow', hit3, { size: 0.4, n: 1 }); }
    if (q.end) { q.end += dt; q.crash = sst(0.35, 0.8, q.end) * (1 - sst(1.3, 1.9, q.end)); if (q.end > 0.8 && !q.bonk) { q.bonk = true; hit3[0] = (K[0].p.x + K[1].p.x) / 2; hit3[1] = K[0].p.y + 4; hit3[2] = (K[0].p.z + K[1].p.z) / 2; boing(hit3); fx.burst('star', hit3, { size: 1.6, n: 14 }); SPK.scene.say('Thud', 'It is snowing!'); H.crumb.glad = 2.4; for (const k of K) k.jaw = 1; } if (q.end > 3.1) melted(); }
    else if (q.t > 15 || A.i > A.gates[2].i - 34) melted();
  }
  function land(q, b, me) {
    const k = b.k; if (b.puff) { fx.burst('snow', hit3, { size: 0.5, n: 5 }); sound.play('pop', { n: 3, at: hit3, loud: 0.4 }); H.crumb.mood = 'surprised'; q.n = 1; return; }
    const side = (k.p.x - S.x) * Math.cos(S.yaw) - (k.p.z - S.z) * Math.sin(S.yaw); if (kit.brave && me && b.big < 1 && Math.min(...K.map(o => Math.abs((o.p.x - S.x) * Math.cos(S.yaw) - (o.p.z - S.z) * Math.sin(S.yaw)))) > 3 && q.tries < 5) { fx.burst('snow', hit3, { size: 0.6, n: 6 }); k.mood = 'laugh'; sound.play('grunt', { n: k.i, at: k.from }); return; }   // (brave: they sway to and fro, and it only meets whoever is just in the middle)
    fx.burst(me ? 'snow' : 'splash', hit3, { size: 1 + b.big * 0.5, n: 16 }); sound.play(me ? 'freeze' : 'splash', { at: hit3 }); q.n++; k.jaw = 1;
    if (q.n === 2) { k.daze = 1.8; k.how = 'frost'; q.white[k.i] = 2.4; SPK.scene.say('Bramble', 'Brrr! My nose!'); H.crumb.glad = 1.6; }
    else { q.end = 0.001; fly.cam.shake = 0.35; for (const o of K) { o.out = 3.4; o.daze = 2.6; o.how = 'frost'; q.white[o.i] = 3; o.jaw = 1; } }
  }
  const SAYS = { fire: ['Thud', 'Oh! Nice and warm!'], frost: ['Bramble', 'Brrr! My nose!'], flash: ['Thud', 'I see stars!'], venom: ['Bramble', 'Eww! Sticky!'], hide: ['Bramble', 'Where did they go?'], mud: ['Thud', 'Oof! Sorry!'] };
  function react() { home.jokes = (home.jokes || 0) + 1; if (home.jokes === 2 && !kit.brave) kit.feat();   // what each tribe can do to them. (Nobody needs it, and nobody is hurt: they blink, sneeze, slide and see stars)
    A.used = A.told; const how = S.tribe === 'mud' ? 'mud' : S.tribe === 'rain' && S.breath === 0 ? 'hide' : GIFTS[S.tribe][0], say = A.joke === 'gull' ? ['Bramble', 'Shoo! Shoo!'] : SAYS[how]; SPK.scene.say(home.jokes > 1 ? 'Bramble' : say[0], home.jokes > 1 ? 'Oh no. Not again!' : say[1]);
    for (const k of K) { k.daze = how === 'hide' ? 0 : 2.4; k.how = how; k.t = 0; const at = k.from; if (how === 'fire') { k.flare = 1.4; fx.burst('star', at, { size: 1, n: 8 }); fx.burst('smoke', at, { size: 0.7, n: 3 }); } else if (how === 'frost') { k.out = 2.6; k.ice = 2.6; fx.burst('snow', at, { size: 0.8, n: 9 }); sound.play('freeze', { at }); } else if (how === 'flash') { fx.burst('star', at, { size: 1.6, n: 12 }); } else if (how === 'venom') { k.out = 2.4; fx.burst('drip', at, { size: 1.4, n: 10 }); sound.play('sizzle', { at }); } else if (how === 'mud') { fx.burst('dust', at, { size: 1.6 }); boing(at); } k.jaw = 1; }
    if (how === 'fire' || how === 'mud') sound.play('hey', { n: 1, at: K[1].from }); H.crumb.glad = 2;
  }
  function enough() { A.sn = null; A.joke = ''; A.told = 0; A.used = false; A.held = 0; A.can = false; A.next = kit.brave ? 0.4 : 1.2; for (const k of K) { k.mode = 'drop'; k.t = 0; if (k.fish) { k.fish = false; } k.gull = false; } }
  /* the fish in the lamp, the gull on the nose: where they are just now (drawn by the second half of this file) */
  function extras_(k) { if (A.joke === 'fish' && k.i === 1) k.fish = true; if (A.joke === 'gull' && k.i === 0) k.gull = true; }

  /* ---------- both at once through the great arch: a tiny film, because it happens behind you ---------- */
  function stuck() {
    A.joke = 'stuck'; A.film = true; H.filming = true; const a = ARCH, fx_ = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw), w = A.w, spot = (f, r, y) => [a.at[0] + fx_ * f + rx * r, SEA + y, a.at[2] + fz * f + rz * r]; let bonk = false, run = A.i, y0 = S.y;
    const over = () => { A.film = false; H.filming = false; H.feel(); A.joke = ''; for (const k of K) { k.film = false; k.mode = 'plug'; k.t = 0; k.p.vx = k.p.vy = k.p.vz = 0; k.p.spin = 0; } A.next = kit.brave ? 2.4 : 3.5; A.i = Math.min(w.n - 9, Math.floor(run)); };
    SPK.scene.play({ gone: over, shots: [{ secs: 4.2, soft: 0.4, hand: 1.2, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: spot(20 + 8 * T - 3.5 * u, -3, 8.0), at: spot(0, 0, 10.8), fov: 50 + 12 * T }; }, say: [[1.35, 'Bramble', 'You first.'], [2.5, 'Thud', 'No, YOU first.']],
      step(t, dt) {
        run = Math.min(w.n - 9, run + dt * (t < 1.4 ? 17 : 10)); const i = Math.floor(run), j = Math.min(w.n - 1, i + 4), k_ = run - i; H.pose({ x: lerp(w.X[i], w.X[i + 1], k_), y: lerp(y0, L + 2.5, sst(0, 1.5, t)), z: lerp(w.Z[i], w.Z[i + 1], k_), yaw: Math.atan2(w.X[i] - w.X[j], w.Z[i] - w.Z[j]), legs: 1, fold: 0, beat: 1.1, mood: 'happy' }); S.speed = 11;
        for (const k of K) { k.film = true; const p = k.p, e = clamp((t - 0.45) / 0.75, 0, 1), hit = t > 1.2, sq = hit ? Math.exp(-(t - 1.2) * 3) * Math.sin((t - 1.2) * 26) : 0, s = k.side, at = spot(lerp(-30, 2.5, e * e) - 1.2 * Math.max(0, sq), s * lerp(9, 4.9, e) + 0.25 * s * sq, 8.6 + 0.4 * Math.sin(t * 9 + k.i * 2)); p.x = at[0]; p.y = at[1]; p.z = at[2]; p.yaw = a.yaw + (hit ? 0.09 * Math.sin(t * 11 + k.i * 3) : 0); p.pitch = 0.05; p.roll = (hit ? 0.09 * Math.sin(t * 15 + k.i) : 0); p.turn = 0; p.spin = 0; p.glide = hit ? 0.86 : 0; p.flap = (p.flap + dt * (hit ? 3.4 : 1.5)) % 1; p.t += dt; const nose = sst(1.3, 1.6, t); p.look = s * 1.15 * nose; p.lookUp = 0.1; k.mood = hit ? 'surprised' : 'cross'; k.qx = a.at[0] + fx_ * 40 + rx * s * 9; k.qz = a.at[2] + fz * 40 + rz * s * 9; k.qy = SEA; k.beam = 0.35; k.len = 20; show(k, dt); }
        if (!bonk && t > 1.2) { bonk = true; const at = spot(1, 0, 11); fx.burst('dust', spot(0, 11, 9), { size: 1.5 }); fx.burst('dust', spot(0, -11, 9), { size: 1.5 }); fx.burst('star', at, { size: 1.6, n: 14 }); boing(at); sound.play('grunt', { n: 0, at }); fly.cam.shake = 0.5; }
      } }] }, () => { over(); SPK.scene.say('Crumb', 'They are stuck!'); H.crumb.glad = 2.5; });
  }
  /* Crumb wants to ride with both of you: in the middle of the way he jumps over (the iPad that opened the room says when) */
  function swap() { const n = kit.mate && kit.mate.n; if (A.hop || !n || !n.seen || !two.host || H.crumb.at !== 'back' || A.i < A.w.n * 0.45) return; if (Math.hypot(n.x - S.x, n.z - S.z) > 42 && A.i < A.w.n * 0.7) return; A.hop = 1; const on = H.crumb.on === 'me' ? 'mate' : 'me'; H.hop(on); kit.tell({ k: 'hop', c: (on === 'mate') === two.host ? 1 : 0 }); once('turn', 'Crumb', 'Now I ride with you!'); }

  /* ================================================= act 4: whose net is this? =================================================
     They fly ahead, turn round and come towards you with the great net between them: over you, under you, and the third time right in front of you. But it has a hole, exactly where the last knot was melted. Whoever takes the wrong height bounces over it like on a trampoline */
  const LOOP = [[31, L, 57], [40, L, 68], [43, L, 85], [43, L, 112], [43, L, 140], [43, L, 170], [44, L, 194], [54, L, 210], [67, L, 206], [67, L, 188], [60, L, 165], [53, L, 142], [48, L, 118], [44, L, 92], [43, L, 66], [40, L, 44], [28, L, 28], [10, L, 24]], BEACH = [25, 0, 10], HIGH = 18, HALF = 15, HOLE = 6.6, KINDS = ['under', 'over', 'hole'], TOPS = { under: 28, over: 11, hole: 19 }, LEVEL = { under: 6, over: 18, hole: 10 };
  /* the net, as the picture needs it: two corners, how far it is unrolled, how far it is wrapped round them, how far it has fallen open again */
  const net = home.net = { on: false, l: [0, 0, 0], r: [0, 0, 0], high: 0, bill: [0, 0, 0], sag: 1.2, wrap: 0, mid: [0, 0, 0], spin: 0, open: 0, yaw: 0, ground: SEA, k: 1 };
  let N = null; Object.defineProperty(home, 'N', { get: () => N }); const ball = (dt, t) => {   // the two of them in their net on the sand: side by side, noses together
    const e = N.seat, c = Math.cos(e), s = Math.sin(e), g = fly.floor(net.mid[0], net.mid[2]), o = net.open; net.ground = g; net.yaw = e; for (const k of K) { const p = k.p, q = k.d.pose, x = k.side * lerp(1.75, 4.6, sst(0, 1, o)); q.x = p.x = net.mid[0] + c * x; q.z = p.z = net.mid[2] - s * x; q.y = p.y = g + 0.02 + net.mid[1]; p.yaw = q.yaw = e; q.pitch = 0; q.roll = -k.side * 0.10 * (1 - o); q.flap = 0; q.glide = 0; q.fold = 1; q.legs = 0; q.sit = 1; q.walkAmt = 0; q.turn = 0; q.t = S.t + k.i * 3; q.lookYaw = k.side * lerp(1.22, 0.35 * Math.sin(t * 0.9 + k.i), o); q.lookPitch = 0.36 + 0.05 * Math.sin(t * 1.7 + k.i); q.scale = 1.22; const m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; k.jaw = Math.max(0, k.jaw - dt); q.jaw = Math.max(0.05, m, k.jaw * 0.6); q.mood = k.mood; q.moodK = 1; k.d.shown = true; k.g.lamp.shown = false; k.gull = k.fish = false; }
  };
  acts.add(2, { id: 'net',
    start() {
      kit.reach(3); round = 0; idle = 0; wob = 9; if (home.tumbles === undefined) home.tumbles = 0; const f = 10, w = way([[S.x, S.y, S.z], [S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], ...LOOP]); tn = tt = 0; trace(0); A = { w, i: 0, t: 0, gap: 1.6, next: 99, joke: '', turn: 0 }; if (!K.length || K[0].g !== H.guards[0]) wake();
      for (const k of K) { k.mode = 'net'; k.t = 0; k.fish = k.gull = false; k.sweep = 0; k.astray = 0; k.film = false; k.daze = 0; k.red = 0; } N = { n: 0, s: 'set', t: 0, at: 0, miss: 0, again: 0, unroll: 0, dizzy: 0, seat: 0, step: '', done: false }; net.on = false; net.wrap = net.open = net.spin = net.high = 0; net.k = 1; fly.dive = false; fly.anchor = fly.stage = null; S.aim = null; S.near = false; kit.ui.marks(null); kit.ui.eyes(null); kit.murk(0.15, 0.3); if (kit.ui.pulse) for (const b of ['power', 'slow', 'flap']) kit.ui.pulse(b, false); SPK.music.play('battle');
    },
    step(dt, t) {
      A.t = t; trace(dt); if (H.crumb.at === 'net') H.hop('me'); if (N.s === 'end') { crumb(dt, false); pal(dt); wobble(dt); after(dt); return; } crumb(dt, false); pal(dt); wobble(dt); if (A.film) return;
      if (N.theirs) N.late = (N.late || 0) + dt; if (t > 95 || (N.late > 7 && N.n < 3)) { finale(); return; } const w = A.w; A.i = near(w, S.x, S.z, A.i, A.i + 26); if (t > 0.8) once('net', 'Bramble', 'The net! The big one!'); const kind = N.kind || KINDS[Math.min(2, N.n)], come = N.s === 'come', away = N.at - A.i, y = SEA + (come && away < 62 && away > -3 ? LEVEL[kind] : 7), brave = kit.brave, soft = come && away < 62 && away > (kind === 'hole' ? 40 : 20), dy = y - S.y; hold(dt, w, y, brave && !kit.hint ? 0.35 : soft && !kit.hint ? 0.12 : 1.15, brave ? 5 : 3); kit.nudge(come && away < 62 && away > 2 && (!brave || kit.hint) && S.mode === 'fly' ? (dy > 2.5 ? 'up' : dy < -2.5 ? 'down' : '') : '');
      N.t += dt; steps(dt, come, away, kind, brave); hands(dt, w, kind); if (S.mode !== 'fly' && S.mode !== 'tumble') return; if (come && away > 0) signs(w, kind); else lead(w, SEA + 8);
    },
    stop() { if (A && A.film) SPK.scene.stop(); net.on = false; if (N && N.s !== 'end') rest(); if (H.crumb && H.crumb.at === 'down') H.hop(H.crumb.on === 'mate' && kit.mate ? 'mate' : 'me'); tidy(); },
    share: () => ({ s: N && N.told ? 1 : 0 }), heard(v) { if (v && v.s === 1 && N) N.theirs = true; }, news(m) { if (m.k === 'wrap' && N) N.theirs = true; else if (m.k === 'pull' && N) { if (N.s === 'end') pull(false); else N.pulled = true; } }, alone() { if (N) N.theirs = true; } });

  /* one after the other: they get ready, they come, you are past them, they turn round too quickly */
  function steps(dt, come, away, kind, brave) {
    const w = A.w, there = K.every(k => Math.hypot(k.p.x - k.gx, k.p.z - k.gz) < 17); if (N.s === 'set') {
      N.at = Math.min(w.n - 6, A.i + 64); const j = Math.round(N.at), ahead = Math.abs(turnTo(S.yaw, Math.atan2(S.x - w.X[j], S.z - w.Z[j]))) < 0.42;   // (out in the open, into the evening sun and back: long and straight, so that you see it coming)
      N.unroll = there ? Math.min(1, N.unroll + dt * 1.6) : N.unroll; if ((there && ahead && N.t > 1.6 && N.unroll > 0.7) || N.t > 6) { N.s = 'come'; N.t = 0; N.kind = KINDS[Math.min(2, N.n)]; N.trick = brave && N.n < 2; if (N.trick) N.kind = KINDS[1 - N.n]; for (const k of K) { k.jaw = 1; sound.play('hey', { n: k.i, at: k.from }); } if (N.n === 2) { squeak(2); SPK.scene.say('Crumb', 'Look! A hole!'); } else if (N.n) SPK.scene.say('Thud', 'Now we are LOW!'); else SPK.scene.say('Crumb', 'Duck! Under the net!'); }
    } else if (come) {
      N.at = Math.max(0, N.at - dt * 6.5); if (N.trick && away < 46) { N.trick = false; N.kind = KINDS[N.n]; sound.play('hey', { n: 1, at: K[1].from }); }   // (brave: at the last moment they change their minds)
      if (away <= 0.5) judge(kind, brave);
    } else if (N.s === 'gone' && N.t > 0.9) { if (N.n > 2) { if (!N.told) { N.told = true; kit.tell({ k: 'wrap' }); } if (N.t > 1.5) kit.wave(dt); if (!kit.mate || N.theirs || N.t > 8) finale(); return; } N.s = 'set'; N.t = 0; N.kind = ''; }
  }
  function judge(kind, brave) {
    const y = S.y + 1.2 - SEA, x = A.off || 0, top = TOPS[kind], ok = Math.abs(x) > HALF + 2 || S.mode !== 'fly' || (kind === 'under' ? y < top - HIGH + 1.5 : y > top - 1.2) || Math.hypot(x, y - (top - HIGH / 2)) < HOLE + 0.6; N.t = 0; q0[0] = S.x; q0[1] = S.y + 1.5; q0[2] = S.z; N.hit = 0;
    if (ok) { N.s = 'gone'; N.n++; N.again = 0; fx.burst('star', q0, { size: 1.3, n: 14 }); sound.play('chime', { n: N.n }); sound.play('gust', { at: q0 }); H.crumb.glad = 1.4; squeak(3); for (const k of K) k.mood = 'surprised'; return; }
    boing(q0); oops('net'); N.hit = 1; fx.burst('dust', q0, { size: 1.2 }); H.crumb.glad = 1.5; whee(); S.y = Math.max(S.y, SEA + 5); S.pitch = 0.6; A.up = 1; S.whirl = 0.001; N.s = 'gone'; if (brave && N.again < 2) { N.again++; } else N.n++; for (const k of K) k.mood = 'surprised';
  }
  /* where the two hold it */
  function hands(dt, w, kind) {
    if (A.up > 0) { A.up -= dt; S.y += 17 * dt * Math.min(1, A.up * 2); } const i = clamp(Math.round(N.at), 2, w.n - 3), away = Math.hypot(w.X[i] - S.x, w.Z[i] - S.z); if (N.s !== 'gone' && away > 20) { const a = (w.X[i] - S.x) / away, b = (w.Z[i] - S.z) / away, e = N.dx === undefined ? 1 : 1 - Math.exp(-4 * dt); N.dx = lerp(N.dx || 0, a, e); N.dz = lerp(N.dz || 0, b, e); }   // (it is always held so that you see all of it)
    const dx = N.dx || 0, dz = N.dz === undefined ? 1 : N.dz, l = Math.hypot(dx, dz) || 1, top = SEA + (N.s === 'come' ? TOPS[kind] : 26), gone = N.s === 'gone'; N.top = N.top === undefined ? top : ease(N.top, top, 2.6, dt);
    for (const k of K) {
      const s = k.side, p = k.p; if (!gone) { k.gx = w.X[i] - dz / l * HALF * s; k.gz = w.Z[i] + dx / l * HALF * s; k.gy = N.top - 0.6; } else { k.gx = p.x - dx / l * 16 - dz / l * s * 7; k.gz = p.z - dz / l * 16 + dx / l * s * 7; k.gy = N.top + 9; }
      const d = Math.hypot(p.x - k.gx, p.z - k.gz), y0 = p.yaw; k.t += dt; kit.steer(p, k.gx, k.gy, k.gz, N.s === 'set' ? 46 : 20, 4.5, dt); if (!gone && d < 14) { p.yaw = y0 + clamp(turnTo(y0, Math.atan2(dx, dz)) * 5, -3.4, 3.4) * dt; p.roll *= 0.8; p.turn *= 0.5; } p.glide *= 0.9; k.mood = gone ? 'surprised' : 'cross'; p.spin = 0; p.look = p.lookUp = 0; k.qx = S.x; k.qz = S.z; k.qy = S.y; k.len = clamp(Math.hypot(S.x - p.x, S.z - p.z) - 4, 10, 40); k.beam = 0.4; show(k, dt); const c = dragon.spot(k.d, 'claws').p, e = s < 0 ? net.l : net.r; e[0] = c[0]; e[1] = c[1] - 0.2; e[2] = c[2];
    }
    const wide = Math.hypot(net.l[0] - net.r[0], net.l[2] - net.r[2]); net.on = N.unroll > 0.02; net.high = HIGH * N.unroll; net.sag = clamp((34 - wide) * 0.10, 0.4, 5); const b = N.hit ? 5 * Math.exp(-N.t * 3) * Math.cos(N.t * 14) : 0, v = N.s === 'set' ? 4 : 1.4; net.bill[0] = ease(net.bill[0], dx / l * (v + b), 6, dt); net.bill[1] = 0; net.bill[2] = ease(net.bill[2], dz / l * (v + b), 6, dt); net.wrap = net.open = 0; if (N.s === 'set' && wide > 60) net.on = false;
  }
  /* which way is free: a road of little lights that dips under it, climbs over it or leads through the hole, and the arrow */
  function signs(w, kind) {
    const i = clamp(Math.round(N.at), 0, w.n - 1), y = SEA + (kind === 'under' ? 5.5 : kind === 'over' ? 18 : 10); goalAt[0] = w.X[i]; goalAt[1] = y - 3; goalAt[2] = w.Z[i]; kit.ui.arrow(goalAt); if (kit.brave && !kit.hint) return;
    for (let e = 0; e < 9; e++) { const u = e / 8, k = clamp(Math.round(lerp(A.i + 4, i + 12, u)), 0, w.n - 1), p = PTS[e]; p[0] = w.X[k]; p[2] = w.Z[k]; p[1] = lerp(S.y + 1.2, y + 1.2, sst(0, 0.55, u)); } fx.trail(PTS, GOLD, 1); q0[0] = w.X[i]; q0[1] = y + 0.5; q0[2] = w.Z[i]; fx.glow(q0, kind === 'hole' ? 5 : 4, kind === 'hole' ? HEMP : GOLD, 0.5 + 0.25 * Math.sin(S.t * 6));
  }

  /* the third time you are through, and they want to turn round. Both. To the same side */
  function rest() { N.s = 'end'; N.step = 'free'; net.on = false; seat(); net.open = 1; }
  function seat() { const M = fly.middle; net.mid[0] = BEACH[0]; net.mid[2] = BEACH[2]; net.mid[1] = 0; N.seat = Math.atan2(BEACH[0] - 33, BEACH[2] - 28); }
  function finale() {
    N.s = 'end'; N.step = 'film'; N.t = 0; A.film = true; H.filming = true; if (!N.told) { N.told = true; kit.tell({ k: 'wrap' }); } seat(); const e = N.seat, f = [-Math.sin(e), -Math.cos(e)], r = [Math.cos(e), -Math.sin(e)], g = fly.floor(BEACH[0], BEACH[2]), place = (a, b, y) => [BEACH[0] + f[0] * a + r[0] * b, g + y, BEACH[2] + f[1] * a + r[1] * b], P = place(16, 7.5, 5), yaw = Math.atan2(P[0] - BEACH[0], P[2] - BEACH[2]); let fell = false, n = 0;
    net.wrap = 0.35; const over = () => { A.film = false; H.filming = false; H.feel(); if (N.step === 'film') { N.step = 'ask'; N.t = 0; } net.wrap = 1; net.spin = 0; net.mid[1] = 0; net.on = net.open < 1; };
    SPK.scene.play({ gone: over, shots: [
      { secs: 3.0, soft: 0.4, cam: (t, u, asp) => { const T = H.tallOf(asp), c = place(22 + 9 * T, -4, 5); return { pos: c, at: [lerp(BEACH[0], net.mid[0], 0.6), g + 2.5 + net.mid[1] * 0.75, lerp(BEACH[2], net.mid[2], 0.6)], fov: 50 + 12 * T }; }, cues: [[0.1, k => { if (!k) { sound.play('hey', { n: 0, at: BEACH }); sound.play('gust', { at: BEACH }); } }], [0.7, k => { if (!k) sound.play('hey', { n: 1, at: BEACH }); }]],
        step(t, dt) { const u = clamp(t / 1.75, 0, 1), b = t > 1.75 ? Math.abs(Math.sin((t - 1.75) * 6.5)) * 2.2 * Math.exp(-(t - 1.75) * 3.2) : 0; seat(); net.mid[0] += (1 - u) * (r[0] * 13 - f[0] * 12); net.mid[2] += (1 - u) * (r[1] * 13 - f[1] * 12); net.mid[1] = 15 * (1 - u * u) + b; net.wrap = sst(-0.4, 1.2, t); net.spin = -7 * (1 - sst(0, 2.1, t)) * 2.2; net.on = true; net.open = 0; for (const k of K) k.mood = 'surprised'; ball(dt, t); for (const k of K) { const a = net.spin, x = k.d.pose.x - net.mid[0], z = k.d.pose.z - net.mid[2]; k.d.pose.yaw += a; k.d.pose.x = net.mid[0] + x * Math.cos(a) + z * Math.sin(a); k.d.pose.z = net.mid[2] - x * Math.sin(a) + z * Math.cos(a); k.d.pose.fold = lerp(0.2, 1, sst(0.6, 1.7, t)); }
          if (!fell && t > 1.75) { fell = true; fx.burst('dust', place(0, 0, 0.4), { size: 2.6, n: 16 }); sound.play('land', { at: BEACH }); boing(place(0, 0, 2)); fly.cam.shake = 0.6; } H.pose({ x: P[0] + f[0] * 22 + r[0] * 6, y: P[1] + 6, z: P[2] + f[1] * 22 + r[1] * 6, yaw, legs: 1, fold: 0, beat: 1 }); } },
      { secs: 4.4, soft: 0.8, cam: (t, u, asp) => { const T = H.tallOf(asp); return { pos: place(13.5 + 5 * T - 1.4 * u, 1.2, 4.2), at: place(0, 0, 3.7), fov: 42 + 12 * T }; }, say: [0.5, 'Bramble', 'Nobody ... gets ... us ... out.'], cues: [[3.6, k => { if (!k) sound.play('huff', { at: BEACH }); }]],
        step(t, dt) { seat(); net.wrap = 1; net.spin = 0; net.mid[1] = 0.05 * Math.abs(Math.sin(t * 5)) * sst(1, 0, t); for (const k of K) k.mood = t < 0.6 || t > 3.2 ? 'surprised' : 'cross'; ball(dt, t); if (t > n * 0.7 && t < 2.4) { n++; fx.burst('star', place(0.5, n % 2 ? 2 : -2, 7), { size: 0.8, n: 3 }); } H.pose({ x: P[0], y: P[1], z: P[2], yaw, legs: 1, fold: 0, beat: 1 }); } },
    ] }, over);
  }
  /* Crumb looks at them, looks at you, and takes hold of the one string that sticks out. The button pulses: shall he? (After a while he does it by himself) */
  const HOLDS = { at: [0, 0, 0], r: 17, up: 2.5 }; function after(dt) {
    N.t += dt; const t = N.t, b = H.crumb, e = N.seat, f0 = -Math.sin(e), f1 = -Math.cos(e), r0 = Math.cos(e), r1 = -Math.sin(e), me = mine(); if (N.step === 'film') return; ball(dt, t); if (net.open > 0) { net.open = Math.min(1, net.open + dt * 0.9); net.k = 1 - sst(0.4, 1, (N.po = (N.po || 0) + dt * 0.4)); if (net.k <= 0) net.on = false; }
    HOLDS.at[0] = BEACH[0]; HOLDS.at[1] = fly.floor(BEACH[0], BEACH[2]) + 2; HOLDS.at[2] = BEACH[2]; if (N.step !== 'back') fly.anchor = HOLDS; const gx = BEACH[0] + f0 * 6.2 - r0 * 3.6, gz = BEACH[2] + f1 * 6.2 - r1 * 3.6;
    if (N.step === 'ask') { if (!N.down && t > 0.25) { N.down = true; b.at = 'down'; b.t = 0; b.hopped = -1; b.from = [b.p.x, b.p.y, b.p.z]; b.gx = gx; b.gz = gz; b.still = 1; squeak(1); } fly.gift = 'none'; const c = N.down && b.t > 1; if (c && !N.asked) { N.asked = true; SPK.scene.say('Crumb', 'Shall I?'); squeak(2); } if (c) { b.d.pose.yaw = Math.atan2(b.p.x - S.x, b.p.z - S.z) + 0.6 * Math.sin(b.t * 2.2); b.mood = 'happy'; } b.d.pose.scale = b.size * 1.45; q0[0] = b.p.x; q0[1] = b.p.y + 1.2; q0[2] = b.p.z; if (c) { fx.glow(q0, 2.6, GOLD, 0.5 + 0.3 * Math.sin(S.t * 6)); SPK.light(q0, 9, GOLD, 0.6); } kit.ui.pulse('power', !!(c && !fly.input.power)); if ((c && fly.input.power) || t > 11 || (N.pulled && c)) pull(true); }
    else if (N.step === 'free') { b.d.pose.scale = b.size * 1.45; if (N.gift && !fly.input.power) { N.gift = false; fly.gift = GIFTS[S.tribe][0]; } if (t > 1.3 && !N.said) { N.said = true; SPK.scene.say('Thud', 'Thank you.'); K[1].mood = 'happy'; K[0].mood = 'calm'; } if (t > 3.3) { N.step = 'back'; fly.anchor = null; H.hop(b.on === 'mate' && kit.mate ? 'mate' : 'me'); } }
    else if (N.step === 'back' && b.at === 'back' && !N.done) { N.done = true; kit.actDone(); }
  }
  function pull(tell) {
    if (N.step !== 'ask' || net.open > 0) return; N.step = 'free'; N.t = 0; N.gift = true; net.open = 0.001; N.po = 0; if (tell) kit.tell({ k: 'pull' }); kit.ui.pulse('power', false); for (let i = 0; i < 4; i++) { q0[0] = BEACH[0] + 3 * Math.sin(i * 1.6); q0[1] = fly.floor(BEACH[0], BEACH[2]) + 2.5 + i * 0.5; q0[2] = BEACH[2] + 3 * Math.cos(i * 1.6); fx.burst('pop', q0, { size: 1 }); sound.play('pop', { n: i, at: q0 }); } squeak(3); H.crumb.glad = 3; for (const k of K) { k.mood = 'surprised'; k.jaw = 1; }
  }
  /* they are too ashamed to go home: afterwards they sit at the edge of the meadow and look on (the film at the end shows them) */
  home.k = () => K;
  home.peek = function (t, M) {   // (two big heads come in at the right edge of the picture, wherever that is on this iPad)
    const a = window.innerWidth / Math.max(1, window.innerHeight) || 1.4, T = H.tallOf(a), D = 13 * (1 + 0.5 * T) * (kit.mate ? 1.3 : 1) - 5.5, fov = Math.min(84, (42 + 12 * T)), edge = M[0] - 2.9 + D * Math.tan(fov * PI / 360) * a, u = sst(2.6, 3.6, t);
    for (const k of K) { if (!H.guards.includes(k.g)) return; const q = k.d.pose, i = k.i, m = SPK.scene.mouth ? SPK.scene.mouth(mouthOf(k)) : 0; q.x = edge + 9 - 4.9 * u + (i ? 0 : 1.0); q.z = M[1] + 5.5 - (i ? 0 : 3.4); q.y = fly.floor(q.x, q.z) + 0.02 - (i ? 0.9 * (1 - u) : 0); q.yaw = PI / 2 + (i ? 0.12 : -0.05); q.pitch = q.roll = q.turn = q.glide = q.flap = q.legs = 0; q.walk = (t * 0.8) % 1; q.walkAmt = 0.5 * u * (1 - u) * 4; q.fold = 1; q.sit = 0; q.t = S.t + i * 3; q.lookYaw = -0.25 * u + 0.12 * Math.sin(t * 2 + i); q.lookPitch = (i ? -0.25 : 0.1); q.scale = 1.22; q.jaw = Math.max(0.05, m); q.mood = t > 3.6 ? 'happy' : 'calm'; q.moodK = 1; k.d.shown = t > 2.4; k.g.lamp.shown = false; }
  };
  /* three good places for the lost sparks near this way: behind the waterfall, on the back of the great arch beside the little tree, on top of the tall eastern rock. (kit.sparks belongs to whoever starts the chapter) */
  home.sparks = [{ at: [-87, SEA + 25, 40], r: 6 }, [ARCH.at[0] + 5, SEA + 31, ARCH.at[2]], [100, SEA + 27, 60]];
  /* to begin at act 3 or 4: Crumb already sits on your back, the guards are in the air behind you */
  home.late = function (from) {
    const n = H.net, b = H.crumb, N0 = H.NEST; n.melt = [1, 1, 1, 1]; n.gone = 1; n.shown = false; H.nest.shown = true; b.at = 'back'; b.t = 0; b.on = kit.mate && !two.host ? 'mate' : 'me'; b.squeak = 3; story.count = 4; const x = from > 2 ? 4 : N0[0] + (kit.mate ? (two.host ? -7 : 7) : 0), z = from > 2 ? 47 + (kit.mate && !two.host ? 8 : 0) : N0[1] - 12, y = from > 2 ? SEA + 8 : H.top + 9;
    Object.assign(S, { mode: 'fly', x, y, z, yaw: from > 2 ? -1.9 : 0.6, pitch: 0, roll: 0, speed: 13, fold: 0, legs: 1, glide: 0.5, slow: 0, lift: 0 }); fly.cam.snap = true; for (const g of H.guards) { g.p = kit.pilot(from > 2 ? x - 24 : g.x, from > 2 ? y + 7 : g.y + 6, from > 2 ? z + (g.i ? 7 : -7) : g.z, g.body); g.gone = true; g.ox = g.oz = 0; } if (H.friend) { const p = H.friend.p; p.x = x + 13; p.y = y + 4; p.z = z + 8; } if (from > 2) acts.done.flight = 1; home.tumbles = from > 2 ? 1 : 0; story.phase = 'home'; story.clock = 0;
  };
  /* ================================================= what it looks like: the great arch, the old trunks, the net, a fish and a gull ================================================= */
  const SHAPE = [`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; uniform vec3 uAt; uniform mat3 uTurn; uniform float uSize; out vec3 vRp; out vec3 vN; out vec3 vO; out vec4 vC;
      void main() { vec3 p = aP * uSize; if (aC.a > 1.5 && aC.a < 2.9) { float w = fract(aC.a) * 1.6; p += vec3(sin(uTime * 1.3 + aP.x * 0.7 + aP.y * 0.4), 0.0, cos(uTime * 1.1 + aP.y * 0.5)) * w * 0.5; } vO = p; vRp = uAt + uTurn * p; vN = uTurn * aN; vC = aC; gl_Position = uVP * vec4(vRp, 1.0); }`,
    SPK.GLSL_NZ + `in vec3 vRp; in vec3 vN; in vec3 vO; in vec4 vC; out vec4 outColor;
      void main() {
        vec3 n = normalize(vN), v = normalize(-vRp), a = vC.rgb, g = vec3(0.0); float k = vC.a, rough = 0.88, f0 = 0.03, ao = 1.0;
        if (k < 0.5) {   // old rock: layers, cracks, moss on whatever looks up, and a dark wet foot
          vec3 w = abs(n); float n1 = nzF(vO.xy * 0.22 + vO.z * 0.17), n2 = nzV(vO.zy * vec2(0.55, 0.9) + vO.x * 0.4), n3 = nzV(vO.xy * vec2(1.3, 2.1) + vO.z * 1.1), lay = nzF(vec2(vO.y * 1.5 + n1 * 2.0, vO.x * 0.05 + 3.0));
          float n4 = nzV(vO.zy * vec2(3.1, 4.3) + vO.x * 2.7), n5 = nzV(vO.xy * vec2(3.7, 4.9) + vO.z * 2.1), crack = smoothstep(0.10, 0.0, abs(nzF(vO.xy * vec2(0.34, 0.62) + vO.z * 0.41) - 0.5)) * smoothstep(0.35, 0.6, n1); n = normalize(n + (vec3(n2, n3, nzV(vO.xz * 1.1 + 7.0)) - 0.5) * 0.9 + (vec3(n4, n5, n4 * 0.5 + n5 * 0.5) - 0.5) * 0.7); a *= 0.42 + 0.60 * n1 + 0.40 * lay + 0.35 * (n4 * n5 * 2.0 - 0.4); a = mix(a, a * vec3(1.12, 0.92, 0.80), smoothstep(0.45, 0.7, lay)); ao = 0.45 + 0.55 * smoothstep(0.20, 0.55, n2 * 0.6 + n3 * 0.4); ao *= 1.0 - 0.65 * crack; a *= (0.70 + 0.30 * ao) * (1.0 - 0.55 * crack);
          float moss = smoothstep(0.42, 0.78, vN.y + (n1 - 0.5) * 0.9 + (n3 - 0.5) * 0.3) * smoothstep(2.0, 6.0, vO.y); a = mix(a, vec3(0.055, 0.095, 0.022) * (0.55 + 0.9 * n3), moss);
          float wet = 1.0 - smoothstep(0.7, 2.6 + 1.6 * n1, vO.y); a *= 1.0 - 0.60 * wet; rough = mix(rough, 0.34, wet); f0 = mix(f0, 0.05, wet); a = mix(a, vec3(0.045, 0.060, 0.028), wet * smoothstep(0.35, 0.6, n1) * 0.7);
        } else if (k < 1.5) { float s = nzV(vO.xz * 1.9 + vO.y * vec2(0.13, 0.21)), t = nzF(vO.xy * vec2(1.5, 0.22) + vO.z), wet = 1.0 - smoothstep(0.5, 2.6 + t, vO.y); n = normalize(n + (vec3(s, 0.5, t) - 0.5) * 0.9); a *= 0.50 + 0.65 * s + 0.35 * t; a *= 1.0 - 0.5 * wet; rough = mix(0.82, 0.38, wet); float moss = smoothstep(0.35, 0.85, vN.y + (t - 0.5)); a = mix(a, vec3(0.060, 0.095, 0.024), moss * 0.75 * smoothstep(3.0, 9.0, vO.y)); }
        else if (k < 2.9) { float b = max(dot(v, -uSun), 0.0); a *= 0.75 + 0.5 * nzV(vO.xy * 0.9 + vO.z); g = a * mix(uSunCol, vec3(dot(uSunCol, vec3(0.33))), 0.6) * (0.05 + 0.30 * b * b * b); ao = 0.85; rough = 0.6; }   // (leaves: the evening sun shines through them)
        else { rough = 0.34; f0 = 0.06; }
        float sh = shadowAt(vRp, normalize(vN)); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, ao, sh) + g * sh, vRp)), 1.0); }`], DARK = 'out vec4 outColor; void main() { outColor = vec4(1.0); }';
  /* the net. Every point knows where on the cloth it lies (across -1..1, down 0..1), which way its rope runs there, and on which side of the rope it is. The rest is worked out here: hanging between two corners, wrapped round two dragons, or fallen flat on the sand */
  const MESH = [`layout(location=0) in vec4 aG; layout(location=1) in vec4 aT; uniform vec4 uL; uniform vec4 uR; uniform vec4 uB; uniform vec4 uW; uniform vec4 uO; out vec3 vRp; out vec3 vN; out vec4 vK;
      vec3 sheet(vec2 q) { float s = 1.0 - q.x * q.x; vec3 p = mix(uL.xyz, uR.xyz, q.x * 0.5 + 0.5); p.y -= q.y * uL.w + uR.w * s * (1.0 - 0.35 * q.y); p += uB.xyz * s * (0.30 + 0.70 * sin(q.y * 2.7)); return p + vec3(sin(uTime * 2.3 + q.x * 5.0 + q.y * 3.0), 0.35 * sin(uTime * 1.9 + q.x * 7.0), cos(uTime * 2.0 + q.x * 4.0 - q.y * 4.0)) * 0.28 * (0.2 + q.y); }
      vec3 turned(vec3 p) { float c = cos(uO.y), s = sin(uO.y); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
      vec3 ball(vec2 q) { float a = q.x * 4.4 + 0.5 * q.y, b = 1.18 - 2.5 * q.y, l = 1.0 + 0.09 * sin(a * 3.0 + b * 4.0) + 0.05 * sin(a * 7.0 - b * 3.0); return uW.yzw + turned(vec3(sin(a) * cos(b) * 4.6, 1.75 + sin(b) * 2.6, cos(a) * cos(b) * 3.8) * l); }
      vec3 flat_(vec2 q) { return uW.yzw + turned(vec3(q.x * 10.0 + 0.8 * sin(q.y * 9.0), 0.22 + 0.14 * sin(q.x * 9.0 + q.y * 7.0), (q.y - 0.5) * 14.0 + 0.8 * sin(q.x * 8.0))); }
      vec3 at(vec2 q) { float w = smoothstep(0.0, 1.0, clamp(uW.x * 1.5 - 0.5 * (1.0 - abs(q.x)), 0.0, 1.0)); vec3 p = w < 0.999 ? sheet(q) : ball(q); if (w > 0.001 && w < 0.999) p = mix(p, ball(q), w); return uO.x > 0.0 ? mix(p, flat_(q), smoothstep(0.0, 1.0, clamp(uO.x * 1.35 - 0.35 * q.y, 0.0, 1.0))) + vec3(0.0, 2.4 * sin(3.1416 * clamp(uO.x, 0.0, 1.0)) * (1.0 - q.y), 0.0) : p; }
      void main() {
        vec2 q = aG.xy; vec3 p = at(q), n;
        if (aT.z > 0.5) n = normalize(vec3(cos(aT.x) * cos(aG.z), sin(aT.x), cos(aT.x) * sin(aG.z)));
        else { vec2 e = aT.xy * 0.02, f = vec2(-aT.y, aT.x) * 0.02; vec3 t = at(q + e) - at(q - e), u = at(q + f) - at(q - f); t = normalize(t + vec3(0.0, 1e-4, 0.0)); vec3 m = cross(t, u); m = dot(m, m) < 1e-8 ? vec3(0.0, 0.0, 1.0) : normalize(m); vec3 b = cross(m, t); n = cos(aG.z) * m + sin(aG.z) * b; }
        vRp = p + n * aG.w * uO.w; vN = n; vK = vec4(aT.w * uO.z, aG.z, (abs(aT.x) > abs(aT.y) ? q.x * 15.0 : q.y * 18.0), aT.z); gl_Position = uVP * vec4(vRp, 1.0); }`,
    `in vec3 vRp; in vec3 vN; in vec4 vK; out vec4 outColor;
      void main() { vec3 n = normalize(vN), v = normalize(-vRp); float far_ = smoothstep(20.0, 60.0, length(vRp)), s = vK.w > 0.5 ? 0.6 : 0.5 + 0.5 * sin(vK.z * 9.0 + vK.y * 1.0); s = mix(s, 0.55, far_); vec3 a = mix(vec3(0.27, 0.17, 0.075), vec3(0.52, 0.36, 0.17), s), g = vec3(0.0); if (vK.x > 0.0) { a = mix(a, vec3(0.20, 0.60, 0.16), vK.x); g = vec3(0.16, 0.85, 0.16) * vK.x * (0.42 + 0.16 * sin(uTime * 5.0)); }
        outColor = vec4(finish(air(lit(a, n, v, vRp, 0.86, 0.03, 0.75 + 0.25 * s, shadowAt(vRp, n)) + a * 0.05 + g, vRp)), 1.0); }`];
  /* foam round the feet of the arches, where the swell breaks on them */
  const FOAM = [`layout(location=0) in vec4 aF; out vec2 vQ; out vec3 vRp; void main() { int k = int(gl_VertexID); vQ = vec2(float(k & 1), float(k >> 1)) * 2.0 - 1.0; vRp = vec3(aF.x + vQ.x * aF.w, aF.y, aF.z + vQ.y * aF.w) - uCam; gl_Position = uVP * vec4(vRp, 1.0); }`,
    SPK.GLSL_NZ + `in vec2 vQ; in vec3 vRp; out vec4 outColor; void main() { float r = length(vQ); if (r > 1.0) { outColor = vec4(0.0); return; } vec2 p = vRp.xz + uCam.xz; float n = nzV(p * 0.55 + uTime * 0.10), m = nzF(p * 0.30 - uTime * 0.05), w = 0.5 + 0.5 * sin(uTime * 0.9 + m * 5.0), a = smoothstep(1.0, 0.66, r + 0.30 * (n - 0.5)) * smoothstep(0.30, 0.72, n * 0.55 + m * 0.35 + 0.42 * (1.0 - r) + 0.12 * w) * 0.8; vec3 c = finish(air(vec3(0.80, 0.88, 0.92) * (uSunCol * 0.24 + uHor * 0.72), vRp)); outColor = vec4(c * a, a); }`];

  let built = false, P = null, PS = null, QP = null, QS = null, FP = null, vao = null, netV = null, foamV = null, netN = 0; const parts = {}, items = [], T9 = () => new Float32Array(9);
  function build() {
    if (built || typeof gl === 'undefined' || !gl) return; let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, some = (a, b) => a + (b - a) * rnd();
    const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, nz = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), q = (i, j, k) => hash(X + i, Y + j, Z + k); return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w); };
    const V = [], N_ = [], C = [], I = [], pt = (p, c, k) => { V.push(p[0], p[1], p[2]); N_.push(0, 0, 0); C.push(c[0], c[1], c[2], k); return V.length / 3 - 1; };
    const smooth = (v0, i0) => { for (let i = i0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { N_[e] += x; N_[e + 1] += y; N_[e + 2] += z; } } for (let k = v0; k < V.length / 3; k++) { const l = Math.hypot(N_[k * 3], N_[k * 3 + 1], N_[k * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N_[k * 3 + e] /= l; } };
    const cr = (Q, t) => { const m = Q.length - 1, x = clamp(t, 0, 1) * m, i = Math.min(m - 1, Math.floor(x)), u = x - i, g = j => Q[clamp(j, 0, m)]; return [0, 1, 2].map(k => { const a = g(i - 1)[k], b = g(i)[k], c = g(i + 1)[k], d = g(i + 2)[k]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }); };
    /* a bent tube through some places. r(t, a, p): how thick */
    const tube = (Q, n, sides, r, c, k, shut) => { const v0 = V.length / 3, i0 = I.length; let up = Math.abs(Q[1][2] - Q[0][2]) > Math.abs(Q[1][1] - Q[0][1]) + Math.abs(Q[1][0] - Q[0][0]) ? [0, 1, 0] : [0, 0, 1]; for (let j = 0; j <= n; j++) { const t = j / n, p = cr(Q, t), d = v3.norm(v3.sub(cr(Q, Math.min(1, t + 0.01)), cr(Q, Math.max(0, t - 0.01)))), s2 = v3.norm(v3.sub(up, v3.mul(d, v3.dot(up, d)))), s1 = v3.cross(d, s2); up = s2; for (let i = 0; i < sides; i++) { const a = i / sides * PI * 2, o = v3.add(v3.mul(s1, Math.sin(a)), v3.mul(s2, Math.cos(a))), R = r(t, a, v3.add(p, v3.mul(o, 3))); pt(v3.add(p, v3.mul(o, R)), typeof c === 'function' ? c(t, a) : c, k); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) { const a = v0 + j * sides + i, b = v0 + j * sides + (i + 1) % sides, d = a + sides, e = b + sides; I.push(a, b, e, a, e, d); } if (shut) { const z = pt(cr(Q, 1), typeof c === 'function' ? c(1, 0) : c, k); for (let i = 0; i < sides; i++) I.push(v0 + n * sides + i, v0 + n * sides + (i + 1) % sides, z); } smooth(v0, i0); };
    const lump = (at, r, c, k, rough, seedy, n = 9, m = 6) => { const v0 = V.length / 3, i0 = I.length; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (j / m - 0.5) * PI, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], q = 1 - rough / 2 + rough * nz(d[0] * 1.7 + seedy, d[1] * 1.7, d[2] * 1.7 + seedy); pt([at[0] + d[0] * r[0] * q, at[1] + d[1] * r[1] * q, at[2] + d[2] * r[2] * q], c, k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = v0 + j * n + i, b = v0 + j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); } smooth(v0, i0); };
    const GREEN = [[0.050, 0.105, 0.022], [0.070, 0.130, 0.026], [0.038, 0.080, 0.022], [0.095, 0.140, 0.030]];
    /* ivy: strands that hang down, with leaves left and right; the further down, the more it sways */
    const ivy = (at, len, out, lush = 1) => { const n = Math.round(len / 0.36 * lush), tilt = some(-0.25, 0.25); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, y = at[1] - u * len, s = i & 1 ? 1 : -1, w = some(0.75, 1.2) * (1.15 - 0.5 * u), a = some(0, PI * 2), ca = Math.cos(a), sa = Math.sin(a), x = at[0] + tilt * u * len * 0.3 + out[0] * 0.5 * Math.sin(u * 3) + s * some(0.2, 0.55), z = at[2] + out[2] * 0.5 * Math.sin(u * 3) + some(-0.45, 0.45), k = 2 + Math.min(0.85, 0.08 + 0.09 * u * len), c = GREEN[Math.floor(rnd() * 4)], dark = v3.mul(c, 0.45), b = [[0, -0.32, 0.30], [0, 0.10, 0], [0.62, 0.02, 0], [0.34, -0.42, 0], [0, -1.05, 0], [-0.34, -0.42, 0], [-0.62, 0.02, 0]].map((e, j) => pt([x + w * (e[0] * ca - e[2] * sa), y + w * e[1], z + w * (e[0] * sa + e[2] * ca)], j ? c : dark, k)), nn = v3.norm([-sa + out[0], 0.5, ca + out[2]]); for (const v of b) { N_[v * 3] = nn[0]; N_[v * 3 + 1] = nn[1]; N_[v * 3 + 2] = nn[2]; } for (let j = 1; j < 7; j++) { const e = j % 6 + 1; I.push(b[0], b[j], b[e], b[0], b[e], b[j]); } } };
    const begin = () => I.length, done = (name, i0) => { parts[name] = [i0, I.length - i0]; };

    /* the great arch: one leg stout, one slender, a broad back with grass, a wind-bent little tree on top */
    let i0 = begin(); const RIB = [[-18.5, -9, 1], [-17.6, -1, 0.6], [-16.2, 9, 0], [-12.5, 18.5, -0.4], [-4, 24.2, 0], [5, 24.6, 0.4], [12.5, 19.6, 0.2], [15.8, 10, -0.2], [16.6, 0, -0.6], [17.2, -9, -1]], STONE = [0.215, 0.165, 0.122];
    tube(RIB, 58, 22, (t, a, p) => { const foot = Math.pow(Math.abs(2 * t - 1), 3.2), y = p[1], big = 3.15 + foot * (t < 0.5 ? 3.3 : 1.7) + 0.55 * Math.exp(-Math.pow((t - 0.47) / 0.10, 2)), l = 0.72 + 0.62 * nz(p[0] * 0.21 + 4, y * 0.21, p[2] * 0.21) + 0.26 * nz(p[0] * 0.62, y * 0.75 + 9, p[2] * 0.62) + 0.11 * nz(p[0] * 1.6, y * 2.2, p[2] * 1.6), step = 0.16 * (Math.abs(((y * 0.42 + nz(p[0] * 0.2, 3, p[2] * 0.2)) % 1 + 1) % 1 - 0.5) * 2 - 0.5); return big * (l + step) * (1 + 0.28 * Math.pow(Math.cos(a), 2)); }, STONE, 0);
    for (const [x, y, z, r, s] of [[-22, 0.2, 5, 3.4, 1], [-15, -0.6, 7.5, 2.3, 2], [-24.5, -0.8, -3, 2.6, 3], [20.5, 0, -4.5, 2.6, 4], [15, -0.8, -6.5, 1.9, 5], [22, -0.9, 3, 2.0, 6], [-19, -0.5, -7, 2.4, 7]]) lump([x, y, z], [r, r * 0.8, r], STONE, 0, 0.55, s * 3.1, 11, 8);
    const g0 = I.length; seed = 41; for (let i = 0; i < 44; i++) { const t = 0.16 + 0.68 * (i + some(0, 0.8)) / 44, p = cr(RIB, t), s = i & 1 ? 1 : -1; ivy([p[0] + some(-0.4, 0.4), p[1] - some(0.2, 1.6), p[2] + s * some(2.6, 3.5)], some(1.8, 5.5) * (i % 5 === 0 ? 1.7 : 1), [0, 0, s * 0.8]); }
    for (let i = 0; i < 40; i++) { const t = 0.27 + 0.46 * rnd(), p = cr(RIB, t); ivy([p[0] + some(-1.5, 1.5), p[1] + some(2.7, 3.6), p[2] + some(-2.4, 2.4)], 1.0, [some(-1, 1), 0, some(-1, 1)], 1.6); }
    const g1 = I.length;
    tube([[-3.4, 26.6, 0], [-3.0, 28.6, 0.2], [-1.6, 30.2, 0.1], [0.9, 31.4, -0.2]], 10, 7, t => 0.52 * (1 - 0.72 * t), [0.10, 0.066, 0.040], 1, true); tube([[-2.5, 29.4, 0.1], [-3.4, 30.8, 0.6], [-3.3, 32.0, 0.8]], 6, 6, t => 0.24 * (1 - 0.6 * t), [0.10, 0.066, 0.040], 1, true);
    for (const [x, y, z, r, s] of [[1.2, 32.0, -0.2, 2.6, 11], [3.6, 31.6, 0.3, 2.0, 12], [-1.0, 32.9, 0.6, 1.9, 13], [-3.4, 32.6, 0.9, 1.6, 14], [5.4, 31.2, 0, 1.2, 15]]) lump([x, y, z], [r, r * 0.52, r * 0.85], [0.040, 0.085, 0.024], 2.12, 0.7, s, 12, 8); done('arch', i0); parts.arch.push(g0, g1);   // (from g0 to g1: the ivy. Far away, in the shadow and on a slow iPad it is left out)

    /* two giant trunks that a storm has leant together long ago, silver from salt and sun, with broken branches */
    i0 = begin(); const BARK = [0.235, 0.190, 0.145], bark = (R, s) => (t, a, p) => R * (1.12 - 0.62 * t + 0.30 * Math.pow(1 - t, 6)) * (0.82 + 0.13 * Math.sin(a * 7 + t * 3 + s) + 0.34 * nz(p[0] * 0.5 + s, p[1] * 0.35, p[2] * 0.5));
    const TA = [[-18.5, -7, 1.2], [-17, 2, 1.2], [-13.4, 11, 0.9], [-6.4, 18.6, 0.8], [2.6, 22.6, 0.9], [11.5, 24.4, 1.4]], TB = [[17.5, -7, -1.4], [16.6, 2, -1.3], [14, 10.5, -1.0], [7.6, 17.6, -0.9], [-0.6, 21.8, -1.0], [-9, 25.8, -1.8]]; tube(TA, 40, 16, bark(2.5, 1), BARK, 1, true); tube(TB, 40, 16, bark(2.2, 4), BARK, 1, true);
    for (const [Q, t, d, l] of [[TA, 0.34, [-0.8, 0.7, 0.5], 4.5], [TA, 0.62, [-0.3, 0.9, 0.6], 5], [TA, 0.82, [0.2, 0.9, 0.5], 3.4], [TB, 0.30, [0.9, 0.5, -0.5], 4], [TB, 0.55, [0.6, 0.8, -0.5], 5.4], [TB, 0.80, [0.1, 1, -0.4], 3.2], [TA, 0.16, [-0.9, 0.5, -0.4], 3]]) { const p = cr(Q, t), e = v3.norm(d); tube([p, v3.add(p, v3.mul(e, l * 0.5)), v3.add(v3.add(p, v3.mul(e, l)), [some(-1, 1), some(0, 1), some(-0.6, 0.6)])], 8, 7, u => 0.62 * (1 - 0.7 * u), BARK, 1, true); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; for (const [x, z] of [[-17.8, 1.2], [17.2, -1.4]]) tube([[x, 2.4, z], [x + Math.sin(a) * 3, 0.9, z + Math.cos(a) * 3], [x + Math.sin(a) * 5.4, -2, z + Math.cos(a) * 5.4]], 7, 7, u => 0.95 * (1 - 0.6 * u), BARK, 1); }   // (their old roots)
    const g2 = I.length; seed = 97; for (let i = 0; i < 44; i++) { const Q = i & 1 ? TA : TB, p = cr(Q, 0.36 + 0.60 * rnd()), s = Q === TA ? 1 : -1; ivy([p[0] + some(-0.5, 0.5), p[1] - 0.6, p[2] + s * some(0.5, 1.7)], some(1.6, 5.2) * (i % 6 === 0 ? 1.6 : 1), [0, 0, s * 0.7]); } done('trunks', i0); parts.trunks.push(g2, I.length);

    /* a fish with a look of great surprise */
    i0 = begin(); const SILVER = [0.62, 0.40, 0.16], EYE = [0.9, 0.9, 0.85], INK = [0.004, 0.004, 0.006]; tube([[0, 0, -1.15], [0, 0.02, -0.7], [0, 0.04, 0], [0, 0, 0.6], [0, 0, 0.95]], 12, 10, (t, a) => (0.10 + 0.40 * Math.pow(Math.sin(PI * clamp(t * 0.86 + 0.10, 0, 1)), 0.8)) * (1 - 0.42 * Math.pow(Math.sin(a), 2)), (t, a) => (Math.cos(a) < -0.2 ? [0.85, 0.80, 0.70] : v3.mul(SILVER, 0.8 + 0.4 * Math.sin(t * 40) * 0.5)), 3, true); lump([0, 0, -1.14], [0.10, 0.13, 0.07], [0.02, 0.008, 0.008], 3, 0, 1, 7, 5);
    const fin = (q, c) => { const b = q.map(e => pt(e, c, 3)), n = v3.norm(v3.cross(v3.sub(q[1], q[0]), v3.sub(q[2], q[0]))); for (const v of b) for (let e = 0; e < 3; e++) N_[v * 3 + e] = n[e] * 0.6 + (e === 1 ? 0.6 : 0); for (let j = 1; j + 1 < b.length; j++) I.push(b[0], b[j], b[j + 1], b[0], b[j + 1], b[j]); }; fin([[0, 0, 0.8], [0, 0.62, 1.55], [0, 0.10, 1.32], [0, -0.55, 1.5]], [0.80, 0.30, 0.08]); fin([[0, 0.38, -0.35], [0, 0.78, 0.10], [0, 0.34, 0.45]], [0.80, 0.30, 0.08]); for (const s of [-1, 1]) { lump([s * 0.25, 0.16, -0.78], [0.13, 0.16, 0.16], EYE, 3, 0, 1, 8, 6); lump([s * 0.35, 0.16, -0.82], [0.05, 0.085, 0.085], INK, 3, 0, 1, 7, 5); fin([[s * 0.28, -0.1, -0.35], [s * 0.62, -0.22, 0.05], [s * 0.30, -0.25, 0.1]], [0.80, 0.30, 0.08]); } done('fish', i0);
    /* a gull that has found a good place to sit */
    i0 = begin(); const WHITE = [0.72, 0.73, 0.74], GREY = [0.24, 0.27, 0.31], BEAK = [0.85, 0.42, 0.03]; tube([[0, 0.55, 0.95], [0, 0.55, 0.55], [0, 0.55, -0.05], [0, 0.72, -0.42], [0, 1.02, -0.52], [0, 1.18, -0.54]], 16, 11, t => (t < 0.62 ? 0.06 + 0.38 * Math.sin(PI * clamp(t / 0.72 + 0.06, 0, 1)) : 0.20 + 0.10 * Math.pow((0.80 - t) / 0.18, 2) * (t < 0.8 ? 1 : 0)), WHITE, 3, true); lump([0, 1.18, -0.58], [0.27, 0.25, 0.30], WHITE, 3, 0, 1, 11, 8); tube([[0, 1.14, -0.80], [0, 1.12, -1.05], [0, 1.02, -1.18]], 5, 7, t => 0.095 * (1 - 0.75 * t), BEAK, 3, true);
    for (const s of [-1, 1]) { lump([s * 0.34, 0.62, 0.32], [0.11, 0.26, 0.72], GREY, 3, 0, 1, 10, 7); lump([s * 0.20, 1.24, -0.72], [0.06, 0.075, 0.075], INK, 3, 0, 1, 7, 5); tube([[s * 0.13, 0.30, 0.02], [s * 0.13, 0.0, 0.0], [s * 0.15, -0.02, -0.20]], 5, 5, () => 0.045, BEAK, 3, true); } done('gull', i0);

    const buf = (kind, d) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, d, gl.STATIC_DRAW); return b; }, n = V.length / 3, D = new Float32Array(n * 10); for (let k = 0; k < n; k++) { for (let e = 0; e < 3; e++) { D[k * 10 + e] = V[k * 3 + e]; D[k * 10 + 3 + e] = N_[k * 3 + e]; } for (let e = 0; e < 4; e++) D[k * 10 + 6 + e] = C[k * 4 + e]; }
    const attr = (l, m, st, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, m, gl.FLOAT, false, st, o); }; vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(gl.ARRAY_BUFFER, D); attr(0, 3, 40, 0); attr(1, 3, 40, 12); attr(2, 4, 40, 24); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); if (n > 65535) throw new Error('too many points'); home.points = [n, I.length / 3];
    weave(attr, buf); foamV = gl.createVertexArray(); gl.bindVertexArray(foamV); const F = []; for (const [a, l] of [[ARCH, [[-19, 0, 11.5], [17.5, 0, 9]]], [TRUNKS, [[-18, 1, 7.5], [17.4, -1.4, 7.5]]]]) for (const [x, z, r] of l) F.push(a.at[0] + x * Math.cos(a.yaw) + z * Math.sin(a.yaw), SEA + 0.10, a.at[2] - x * Math.sin(a.yaw) + z * Math.cos(a.yaw), r); buf(gl.ARRAY_BUFFER, new Float32Array(F)); attr(0, 4, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    P = SPK.program(...SHAPE); PS = SPK.program(SHAPE[0], DARK); QP = SPK.program(...MESH); QS = SPK.program(MESH[0], DARK); FP = SPK.program(...FOAM);
    const item = (name, r, still) => { const o = { p: parts[name], at: [0, 0, 0], turn: T9(), size: 1, r, shown: false, seen: false, still }; items.push(o); return o; }; home.arch = item('arch', 34, true); home.trunks = item('trunks', 34, true); for (const [o, a] of [[home.arch, ARCH], [home.trunks, TRUNKS]]) { for (let e = 0; e < 3; e++) o.at[e] = a.at[e]; turn(o, a.yaw, 0, 0); } home.fish = item('fish', 3); home.gull = item('gull', 3); built = true;
  }
  /* yaw, pitch, roll into nine numbers (columns) */
  function turn(o, y, p, r) { const m = o.turn, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r); m[0] = cy * cr + sy * sp * sr; m[1] = cp * sr; m[2] = -sy * cr + cy * sp * sr; m[3] = -cy * sr + sy * sp * cr; m[4] = cp * cr; m[5] = sy * sr + cy * sp * cr; m[6] = sy * cp; m[7] = -sp; m[8] = cy * cp; }
  /* the ropes: fifteen down, nine across, a knot wherever two meet; round the hole they end in a thick melted rim */
  function weave(attr, buf) {
    const G = [], I = [], NX = 14, NY = 8, WX = 15, WY = 18, inside = (u, v) => Math.hypot(u * WX, (v - 0.5) * WY) < HOLE, R = 0.21, put_ = (u, v, a, r, dx, dy, bead, edge) => { G.push(u, v, a, r, dx, dy, bead, edge); return G.length / 8 - 1; };
    const rope = (Q, r, edge, sides) => { const v0 = G.length / 8, n = Q.length; Q.forEach((q, j) => { const a = Q[Math.max(0, j - 1)], b = Q[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx * WX, dy * WY) || 1; for (let i = 0; i < sides; i++) put_(q[0], q[1], i / sides * PI * 2, typeof r === 'function' ? r(j / (n - 1)) : r, dx / l * 9, dy / l * 9, 0, edge); }); for (let j = 0; j + 1 < n; j++) for (let i = 0; i < sides; i++) { const a = v0 + j * sides + i, b = v0 + j * sides + (i + 1) % sides; I.push(a, b, b + sides, a, b + sides, a + sides); } };
    const strand = f => { let Q = []; for (let i = 0; i <= 84; i++) { const q = f(i / 84); if (inside(q[0], q[1])) { if (Q.length > 1) rope(thin(Q), R, 0, 5); Q = []; } else Q.push(q); } if (Q.length > 1) rope(thin(Q), R, 0, 5); }, thin = Q => { const m = Math.max(2, Math.round((Q.length - 1) / 3)); return Array.from({ length: m + 1 }, (_, i) => Q[Math.round(i / m * (Q.length - 1))]); };
    for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1; strand(t => [u + 0.012 * Math.sin(t * 9 + i * 2), t]); } for (let j = 0; j <= NY; j++) { const v = j / NY; strand(t => [t * 2 - 1, v + 0.008 * Math.sin(t * 14 + j * 2)]); }
    const bead = (u, v, r, edge) => { const v0 = G.length / 8, n = 6, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) put_(u, v, i / n * PI * 2, r, (j / m - 0.5) * PI, 0, 1, edge); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = v0 + j * n + i, b = v0 + j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); } };
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const u = i / NX * 2 - 1, v = j / NY; if (Math.hypot(u * WX, (v - 0.5) * WY) > HOLE + 0.4) bead(u, v, i % NX && j % NY ? 0.40 : 0.55, 0); }
    const ring = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 2, r = HOLE * (1 + 0.045 * Math.sin(a * 5) + 0.03 * Math.sin(a * 8 + 1)); ring.push([Math.sin(a) * r / WX, 0.5 - Math.cos(a) * r / WY]); } rope(ring, 0.36, 1, 6); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.2; bead(Math.sin(a) * HOLE / WX, 0.5 - Math.cos(a) * HOLE / WY, 0.52, 0.9); }   // (big drops of melted rope)
    netV = gl.createVertexArray(); gl.bindVertexArray(netV); buf(gl.ARRAY_BUFFER, new Float32Array(G)); attr(0, 4, 32, 0); attr(1, 4, 32, 16); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); netN = I.length; home.ropes = [G.length / 8, I.length / 3];
  }
  const seen = (x, y, z, r) => { const m = SPK.vp, a = x - SPK.cam[0], b = y - SPK.cam[1], c = z - SPK.cam[2], w = m[3] * a + m[7] * b + m[11] * c + m[15]; if (w < -r) return false; const X = m[0] * a + m[4] * b + m[8] * c + m[12], Y = m[1] * a + m[5] * b + m[9] * c + m[13]; return Math.abs(X) < w + r * 3.2 && Math.abs(Y) < w + r * 3.2; };
  let loading = false, netSeen = false; const fishAt = { y: 0, x: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0 };
  SPK.extras.push({ id: 'way home',
    ready(dt) {
      if (!built) return; const on = story.which === 2, act = acts.now && (acts.now.id === 'flight' || acts.now.id === 'net'); loading = !!(window.FLYTEST && FLYTEST.state === 'load'); home.arch.shown = home.trunks.shown = on; if (on && K.length && (story.phase === 'landed' || (story.phase === 'landing' && story.clock > 1.4)) && !SPK.scene.on) for (const k of K) k.d.shown = false;   // (they would sit in front of the camera)
      if (on && K.length && story.phase === 'after' && !SPK.scene.on) for (const k of K) { const q = k.d.pose; if (k.i && !k.apart) { k.apart = true; q.x += 4; q.y = fly.floor(q.x, q.z) + 0.02; } q.t = S.t + k.i * 3; q.lookYaw = clamp(turnTo(q.yaw, Math.atan2(-(S.x - q.x), -(S.z - q.z))), -1.3, 1.3); q.walkAmt = 0; q.sit = 1; q.jaw = 0; }   // (they stay a while: they breathe and look after you)
      const f = home.fish, g = home.gull; f.shown = g.shown = false;
      if (act && K.length) {
        const b = K[1], a = K[0], t = S.t; if (b.fish) { f.shown = true; for (let e = 0; e < 3; e++) f.at[e] = b.g.lamp.at[e]; f.at[1] -= 0.88; f.size = 1.35; turn(f, b.p.yaw + PI / 2 + 0.35 * Math.sin(t * 16), 0.15 * Math.sin(t * 7), 0.25 * Math.sin(t * 11)); fishAt.x = f.at[0]; fishAt.y = f.at[1]; fishAt.z = f.at[2]; fishAt.vx = -Math.sin(S.yaw) * 24 + Math.cos(S.yaw) * 9; fishAt.vz = -Math.cos(S.yaw) * 24 - Math.sin(S.yaw) * 9; fishAt.vy = 8; fishAt.t = 2.2; } else if (fishAt.t > 0 && act) { fishAt.t -= dt; fishAt.vy -= 14 * dt; fishAt.x += fishAt.vx * dt; fishAt.y += fishAt.vy * dt; fishAt.z += fishAt.vz * dt; f.shown = true; f.at[0] = fishAt.x; f.at[1] = fishAt.y; f.at[2] = fishAt.z; turn(f, Math.atan2(-fishAt.vx, -fishAt.vz), clamp(fishAt.vy * 0.09, -1.2, 1), 0.3 * Math.sin(t * 20)); if (fishAt.y < SEA) { fishAt.t = 0; q0[0] = fishAt.x; q0[1] = SEA + 0.3; q0[2] = fishAt.z; fx.burst('splash', q0, { size: 0.8, n: 8 }); } }
        if (a.gull) { const h = dragon.spot(a.d, 'mouth'); g.shown = true; g.size = 1.45; for (let e = 0; e < 3; e++) g.at[e] = h.p[e] + h.u[e] * 0.55 - h.f[e] * 0.5; turn(g, a.p.yaw + a.p.look + 0.9 + 0.5 * Math.sin(t * 1.7), 0.10 * Math.sin(t * 5), 0.08 * Math.sin(t * 6.3)); } else if (on && !g.shown) { const c = Math.cos(TRUNKS.yaw), s = Math.sin(TRUNKS.yaw); g.shown = A && !A.told && acts.now.id === 'flight'; g.size = 1.25; g.at[0] = TRUNKS.at[0] + 0.8 * c; g.at[1] = SEA + 24.2; g.at[2] = TRUNKS.at[2] - 0.8 * s; turn(g, TRUNKS.yaw + PI + 0.7 * Math.sin(t * 0.4), 0, 0); }
      }
      for (const o of items) o.seen = loading || (o.shown && seen(o.at[0], o.at[1] + (o.still ? 13 : 0), o.at[2], o.r)); netSeen = loading || (on && net.on && net.k > 0.01);
    },
    draw(wet) { if (built && !wet) solid(P, QP, false); }, cast() { if (built && !(SPK.deep.under > 0.5)) solid(PS, QS, true); },
    clear(wet) { if (!built || wet || !(loading || home.arch.seen || home.trunks.seen)) return; SPK.use(FP); SPK.bindNoise(FP, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(foamV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 4); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); } });
  const far_ = o => Math.hypot(o.at[0] - S.x, o.at[2] - S.z) > SPK.reach + 36;
  function solid(p, q, sh) {
    let on = false; const c = SPK.cam; for (const o of items) { if (sh ? !(loading || (o.shown && !far_(o))) : !o.seen) continue; if (!on) { on = true; SPK.use(p); if (!sh) SPK.bindNoise(p, 4); gl.bindVertexArray(vao); } gl.uniform3f(p.u('uAt'), o.at[0] - c[0], o.at[1] - c[1], o.at[2] - c[2]); gl.uniformMatrix3fv(p.u('uTurn'), false, o.turn); gl.uniform1f(p.u('uSize'), o.size); const [a, l, g, h] = o.p, bare = h && !loading && (sh || SPK.Q.detail < 1.2 || Math.hypot(o.at[0] - c[0], o.at[2] - c[2]) > 88); if (!bare) gl.drawElements(gl.TRIANGLES, l, gl.UNSIGNED_SHORT, a * 2); else { gl.drawElements(gl.TRIANGLES, g - a, gl.UNSIGNED_SHORT, a * 2); if (a + l > h) gl.drawElements(gl.TRIANGLES, a + l - h, gl.UNSIGNED_SHORT, h * 2); } }
    if (netSeen) { const l = net.l, r = net.r, b = net.bill; SPK.use(q); gl.uniform4f(q.u('uL'), l[0] - c[0], l[1] - c[1], l[2] - c[2], net.high); gl.uniform4f(q.u('uR'), r[0] - c[0], r[1] - c[1], r[2] - c[2], net.sag); gl.uniform4f(q.u('uB'), b[0], b[1], b[2], 0); gl.uniform4f(q.u('uW'), net.wrap, net.mid[0] - c[0], net.ground + net.mid[1] - c[1], net.mid[2] - c[2]); gl.uniform4f(q.u('uO'), net.open, net.yaw + net.spin, 1 - 0.85 * net.wrap, net.k * (1 - 0.52 * net.wrap)); gl.disable(gl.CULL_FACE); gl.bindVertexArray(netV); gl.drawElements(gl.TRIANGLES, netN, gl.UNSIGNED_SHORT, 0); gl.enable(gl.CULL_FACE); on = true; }
    if (on) gl.bindVertexArray(null);
  }
  if (story.prepare) story.prepare.push(build);
  acts.about[2] = { at: [2, 2], feat: ['fish', 'Puff at fish and gull'], brave: ['lantern', 'Never get caught in the light'] };
})();
