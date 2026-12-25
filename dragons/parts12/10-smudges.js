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
    const N = fine ? 230 : 64; for (let i = 0; i < N; i++) {
      const y = 1 - (i + 0.5) / N * 1.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963, x = r * Math.sin(a), z = -r * Math.cos(a); if (z < -0.28 && Math.abs(x) < 0.80 && y > -0.72 && y < 0.62) continue;
      const side = Math.abs(x) > 0.6 && y < 0.1 ? 1.45 : 1, big = (fine ? 1 : 1.5) * side * any(0.75, 1.25), o = skin(x, y, z), d = [x, y, z], t0 = [z, 0, -x], tl = Math.hypot(t0[0], t0[2]) || 1, t = [t0[0] / tl, 0, t0[2] / tl], u = [d[1] * t[2], d[2] * t[0] - d[0] * t[2], -d[1] * t[0]], w = 0.044 * big, h = 0.062 * big, twist = any(-0.6, 0.6), c = [];
      for (let k = 0; k < 3; k++) { const q = k / 3 * TAU + twist, e = Math.cos(q) * w, f = Math.sin(q) * w; c.push(pt([o[0] * 0.965 + t[0] * e + u[0] * f, o[1] * 0.965 + u[1] * f, o[2] * 0.965 + t[2] * e + u[2] * f], d, FLUFF, 0, i)); }
      const dn = Math.abs(u[1]) > 0.01 ? -Math.sign(u[1]) * 0.6 : 0, tip = pt([o[0] + d[0] * h + (t[0] * twist * 0.7 + u[0] * dn) * h, o[1] + d[1] * h + u[1] * dn * h, o[2] + d[2] * h + (t[2] * twist * 0.7 + u[2] * dn) * h], d, FLUFF, 1, i); for (let k = 0; k < 3; k++) I.push(c[k], c[(k + 1) % 3], tip);
    }
    /* eyes: two deep bowls, close together, turned a little outwards and upwards. What is painted on them goes by (a, b) = the place on the round disc, 1 at its rim */
    for (const s of [-1, 1]) { const A = [s * 0.163, 0.088, -0.405], rx = 0.172, ry = 0.205, nr = fine ? 4 : 2, na = fine ? 22 : 11, cy = Math.cos(0.30), sy = Math.sin(0.30) * s, b = n; for (let j = 0; j <= nr + 1; j++) for (let i = 0; i <= na; i++) { const r = Math.min(1, j / nr), a = i / na * TAU, u = Math.cos(a) * r, v = Math.sin(a) * r, up = Math.sqrt(Math.max(0, 1 - r * r)), z = j > nr ? 0.16 : -0.125 * up, x = u * rx * (j > nr ? 0.85 : 1), y = v * ry * (j > nr ? 0.85 : 1), nx = u * 0.9, ny = v * 0.8, nz = -0.35 - 0.65 * up; pt([A[0] + x * cy - z * sy, A[1] + y - z * 0.08, A[2] + x * sy + z * cy], [nx * cy - nz * sy, ny, nx * sy + nz * cy], EYE, u, v, s, A, r); } const q = na + 1; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const a = b + j * q + i, c = a + q; if (j) I.push(a, a + 1, c); I.push(a + 1, c + 1, c); } }
    /* brows: two soft little sausages, the colour of dust */
    for (const s of [-1, 1]) { const A = [s * 0.165, 0.352, -0.345]; ball(fine ? 7 : 5, fine ? 4 : 3, (x, y, z) => pt([A[0] + x * 0.088, A[1] + y * 0.026 - 0.018 * x * x, A[2] + z * 0.030 + 0.030 * x * x], [x / 3, y, z], BROW, x * s, 0, s, A)); }
    /* hair like a wisp of smoke: 1 one tuft (three locks that curl over), 2 and 3 the two tufts of the other one. a: how high up the lock, b: which tuft */
    const lock = (A, w, long, lean, curl, thick, side) => { const m = fine ? 9 : 5, k = fine ? 5 : 3, b = n; let x = A[0], y = A[1], a = lean; for (let j = 0; j <= m; j++) { const h = j / m, step = long / m * (1.25 - 0.62 * h), r = thick * (j === m ? 0.04 : (0.62 + 1.05 * Math.sin(Math.min(1, h * 1.25 + 0.12) * PI)) * (1 - 0.62 * h)), c = Math.cos(a), n_ = Math.sin(a); for (let i = 0; i < k; i++) { const q = i / k * TAU, e = Math.cos(q), f = Math.sin(q); pt([x + e * r * c, y - e * r * n_, A[2] + f * r * 0.85 + side * h * h * 0.10], [e * c, -e * n_ + 0.15, f], HAIR, h, w, 0, A, A[0] * 9 + side); } x += n_ * step; y += c * step; a += curl / m * (0.35 + 1.5 * h); } for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const a = b + j * k + i, c = b + j * k + (i + 1) % k; I.push(a, a + k, c, c, a + k, c + k); } };
    lock([0.03, 0.385, -0.05], 1, 0.80, -0.50, 4.6, 0.062, 0); lock([-0.03, 0.385, 0.0], 1, 0.62, -0.30, 3.6, 0.052, 0.7); lock([-0.055, 0.38, -0.03], 1, 0.44, -0.62, -2.6, 0.044, -0.3); lock([0.07, 0.38, 0.02], 1, 0.30, 0.50, 2.2, 0.040, 0.4);
    for (const s of [-1, 1]) { lock([s * 0.13, 0.37, -0.03], s < 0 ? 2 : 3, 0.62, -s * 0.05, s * 4.0, 0.056, 0); lock([s * 0.15, 0.36, 0.02], s < 0 ? 2 : 3, 0.40, s * 0.10, s * 2.8, 0.044, 0.5); lock([s * 0.10, 0.37, 0.06], s < 0 ? 2 : 3, 0.24, -s * 0.2, -s * 1.2, 0.045, 0.5); }
    /* arms: a short soft tube from the shoulder to the paw, wherever the script holds it (a: how far along), and the paw: a mitten with a thumb */
    for (const s of [-1, 1]) {
      const A = [s * 0.36, -0.09, -0.20], k = fine ? 6 : 4, m = fine ? 3 : 2, b = n; for (let j = 0; j <= m; j++) for (let i = 0; i < k; i++) { const a = i / k * TAU, t = j / m, r = 0.050 - 0.008 * t; pt([Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a), Math.sin(a), 0], ARM, t, 0, s, A); } for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) { const a = b + j * k + i, c = b + j * k + (i + 1) % k; I.push(a, c, a + k, c, c + k, a + k); }
      ball(fine ? 8 : 6, fine ? 5 : 4, (x, y, z) => pt([x * 0.082, y * 0.070, z * 0.082], [x, y, z], ARM, 1, 1, s, A)); if (fine) { ball(5, 3, (x, y, z) => pt([x * 0.030 - s * 0.064, y * 0.034 + 0.042, z * 0.032 - 0.02], [x, y, z], ARM, 1, 1, s, A)); }
      const F = [s * 0.185, 0, -0.13]; ball(fine ? 9 : 6, fine ? 5 : 4, (x, y, z) => pt([F[0] + x * 0.118 + s * 0.02 * z, Math.max(0, 0.062 + y * 0.068), F[2] + z * 0.165], [x, y, z], FOOT, 0, 0, s, F));
    }
    /* icicles: one on the tip of the hair, two on the cheeks */
    const icicle = (A, h, r, w) => { const b = n, k = fine ? 5 : 3; for (let i = 0; i < k; i++) { const a = i / k * TAU; pt([A[0] + Math.cos(a) * r, A[1], A[2] + Math.sin(a) * r], [Math.cos(a), 0.2, Math.sin(a)], ICE, 0, w, 0, A); } const t = pt([A[0], A[1] - h, A[2]], [0, -1, -0.3], ICE, 1, w, 0, A), u = pt([A[0], A[1] + r * 0.8, A[2]], [0, 1, 0], ICE, 0, w, 0, A); for (let i = 0; i < k; i++) I.push(b + i, b + (i + 1) % k, t, b + (i + 1) % k, b + i, u); };
    icicle([-0.41, -0.16, -0.21], 0.17, 0.032, 0); icicle([-0.33, -0.21, -0.27], 0.11, 0.026, 0); icicle([0.38, -0.19, -0.24], 0.15, 0.030, 0); icicle([0.17, 0.66, -0.05], 0.14, 0.026, 1);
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
      else if (k < 3.5) { vec3 A = aA.xyz; A.x *= mix(1.0, E, 0.85); A.y = 0.088 + (A.y - 0.088) * mix(1.0, E, 0.9) + 0.085 * i4.w; float a = i4.z * 0.62 * aK.w, c = cos(a), s = sin(a); vec3 d = (aP - aA.xyz) * E; d.xy = vec2(d.x * c - d.y * s, d.x * s + d.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p = C + A * vec3(1.0, mix(1.0, B, 0.72), B * (1.0 + 0.16 * pf)) + d; }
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
      float k = floor(vK.x + 0.5), em = vE.x, pf = vE.y, cold = vE.w, rough = 0.92, f0 = 0.02, ao = 1.0; vec3 n = normalize(vN), v = normalize(-vRp), a, g = vec3(0.0); float nv = max(dot(n, v), 0.0), rim = 1.0 - nv, sd = vW.w * 7.0;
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
          vec3 lip = mix(vec3(0.58, 0.30, 0.30), vec3(0.10, 0.012, 0.004), em); a = mix(a, lip, ln); a = mix(a, inside, in_); a = mix(a, vec3(0.95, 0.93, 0.86), th); float m = max(max(ln, in_), th); g = mix(g, inside * 0.55, m) ; g = mix(g, vec3(1.0, 0.95, 0.8) * 0.9, th); if (m > 0.0) { g = mix(g, vec3(0.0), ln * (1.0 - in_) * (1.0 - th)); g += (a * 0.22 * m) * (1.0 - em); g /= mix(1.0, max(em, 0.05), m); }
        }
      } else if (k < 2.5) {   /* an eye */
        vec2 e = vK.yz; float s = vK.w, px = max(fwidth(e.y), 0.004), r = length(e); vec2 l = vL.xy * (1.0 - 0.6 * vL.w) + vec2(-s * vL.w * 0.42, -0.06 * vL.w), c = e - l * vec2(1.0, 0.95); float ri = length(c * vec2(1.0, 0.94)), ir = 0.785, pr = vL.z * 0.785;
        vec3 am = mix(vec3(0.40, 0.085, 0.004), vec3(1.0, 0.44, 0.030), smoothstep(0.45, -0.60, c.y)); am = mix(am, vec3(0.16, 0.035, 0.004), smoothstep(ir - 0.13, ir, ri)); am *= 0.90 + 0.22 * sin(atan(c.y, c.x) * 17.0 + sin(ri * 9.0)) * smoothstep(pr, ir, ri);
        a = mix(vec3(0.93, 0.90, 0.84) * (1.0 - 0.35 * smoothstep(0.0, 0.9, e.y)), am, smoothstep(ir + px, ir - px, ri)); a = mix(a, vec3(0.010, 0.006, 0.010) + vec3(0.13, 0.045, 0.02) * smoothstep(-0.1, -0.5, c.y), smoothstep(pr + px, pr - px, ri));
        vec2 h1 = c - vec2(-0.235, 0.295), h2 = c - vec2(0.215, -0.270); float hl = max(smoothstep(0.185 + px, 0.185 - px, length(h1 * vec2(1.0, 0.88))), 0.85 * smoothstep(0.085 + px, 0.085 - px, length(h2))); a = mix(a, vec3(1.0), hl); g = a * (0.34 + 0.40 * em) + hl * vec3(0.75);
        a = mix(a, vec3(0.012, 0.008, 0.010), smoothstep(0.86, 0.95, r)); g *= 1.0 - smoothstep(0.84, 0.94, r); rough = 0.20; f0 = 0.035;
        /* lids: the upper one comes down and leans with the brows, the lower one comes up in an arch when it laughs */
        float T = 1.08 - 2.16 * vM.x + vM.z * 0.36 * e.x * s * smoothstep(0.0, 0.16, vM.x) - 0.22 * e.x * e.x * (1.0 - vM.x), W = -1.10 + 2.10 * vM.y - 0.42 * e.x * e.x * vM.y * 1.4, li = max(smoothstep(T - px, T + px, e.y), smoothstep(W + px, W - px, e.y)), ed = min(abs(e.y - T), abs(e.y - W));
        vec3 ld = mix(soot * 1.9 + 0.012, dust, r2 * 0.6); a = mix(a, ld, li); g = mix(g, heat * 0.80 * em, li); rough = mix(rough, 0.9, li); float ls = smoothstep(0.085 + px, 0.045, ed) * step(0.02, max(vM.x, vM.y)) * smoothstep(1.0, 0.94, r); a = mix(a, mix(vec3(0.20, 0.17, 0.20), vec3(0.06, 0.01, 0.0), em), ls * 0.85); g *= 1.0 - ls * 0.85; g /= max(em, 1.0); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, 1.0, mix(1.0, shadowAt(vRp, n), 0.6)) + g / uExpo, vRp)), 1.0); return;
      } else if (k < 3.5) { a = mix(vec3(0.235, 0.215, 0.255), vec3(0.10, 0.022, 0.006), em) * (0.8 + 0.4 * q); g = vec3(0.10, 0.012, 0.0); }
      else if (k < 4.5) { float h = vK.y; a = mix(soot * 1.6, vec3(0.27, 0.255, 0.33), smoothstep(0.10, 0.9, h)); a = mix(a, dust, r2 * 0.4); g = mix(heat, vec3(1.25, 0.60, 0.07), smoothstep(0.1, 0.9, h)) * pulse; float tp = vK.z * smoothstep(0.25, 0.75, h) * (1.0 - em); g = mix(g, vec3(1.2, 0.55, 0.08) * (0.8 + 0.2 * sin(uTime * 5.0)), clamp(tp * 2.0, 0.0, 1.0)); em = max(em, tp); ao = 0.7 + 0.3 * h; }
      else if (k < 5.5) { a = mix(soot * 2.2, vec3(0.135, 0.120, 0.150), vK.y); a = mix(a, dust, r2 * 0.6); g = mix(heat, vec3(1.15, 0.38, 0.04), vK.y * 0.7); }
      else if (k < 6.5) { a = mix(vec3(0.125, 0.108, 0.130), dust, r2 * 0.5); g = heat * 0.85; ao = 0.75; }
      else { a = vec3(0.55, 0.78, 0.95); g = vec3(0.10, 0.17, 0.24) * (0.4 + r2) * 1.0; rough = 0.12; f0 = 0.08; outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, 1.0, 1.0) + g, vRp)), 1.0); return; }
      a *= 1.0 - 0.90 * sqrt(clamp(em, 0.0, 1.0)); outColor = vec4(finish(air(lit(a, n, v, vRp, rough, f0, ao, shadowAt(vRp, n)) + g * em / uExpo, vRp)), 1.0);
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
      const near = d < 21 * s.size * (SPK.Q.detail > 1.2 ? 1.25 : 0.8) && nNear < ROOM; if (near) put(PER * nNear++, s); else if (nFar < ROOM) put(PER * (ROOM + nFar++), s); const em = Math.max(v.ember, v.tip * 0.6), top = v.ember < v.tip * 0.6; if (em > 0.03 && seen && nHot < ROOM) { const o = nHot++ * 8, z = top ? 0.72 * s.size : 0; HD[o] = a[0] + v.up[0] * z; HD[o + 1] = a[1] + v.up[1] * z; HD[o + 2] = a[2] + v.up[2] * z; HD[o + 3] = top ? s.size * 0.55 : s.size; HD[o + 4] = top || s.float || s.act === 'ride' ? 1 : 0; HD[o + 5] = v.puff; HD[o + 6] = 0; HD[o + 7] = em; }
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
