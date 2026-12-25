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
    if (k === CARDS) { SM().say('uhoh', M1); cards = 0.001; set(cardAt, t.x, t.y + 1.3, t.z); say(0.5, () => talk('Smudge', 'Psst! We are playing cards!')); say(1.9, () => SM().say('giggle', M1)); }
  }
  const talk = (who, text) => { SPK.scene.say(who, text); };
  const later = []; function say(wait, f) { later.push({ t: wait, f }); } function stepLater(dt) { for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }

  /* ================================================= drawing ================================================= */
  const TINTS = [[0.9, 0.5, 0.1], [1.0, 0.42, 0.06], [0.62, 0.84, 1.0], [0.10, 0.80, 0.74], [-1, 0, 0]], DUSK = { sunCol: [2.75, 1.46, 0.58], zen: [0.032, 0.090, 0.270], hor: [0.37, 0.265, 0.245], gnd: [0.055, 0.048, 0.048], expo: 1.02 }; let loading = false, many = 0;  const dusk = 1; let near = false; const PL = new Float32Array(24);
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
    const u = sst(0.9, 2.7, o), k = sst(2.5, 2.95, o), gone = sst(5.0, 6.2, o); t.x = t.x0 + (g.x - 1.3 * Math.sin(g.home) - t.x0) * u; t.z = MIDDLE[1] + (g.z - 1.3 * Math.cos(g.home) - MIDDLE[1]) * u; t.y = floor() + (g.y + 2.5 - floor()) * u; t.up = 4 * sst(0, 0.9, o) * (1 - k) + 3 * Math.sin(PI * u) * (1 - k) + 22 * gone * gone; t.size = 1 - 0.05 * u; t.b = sst(0.08, 0.8, o) * (1 - k) + gone; t.tint = 0; if (at(2.95, dt)) { bump(t, 4); fx.burst('dust', [t.x, g.y, t.z], { size: 1.4 }); sound.play('pop', { n: 0, at: g.from }); talk('Thud', 'Who turned out the light?'); } if (o > 3.0 && o < 5.0) { t.tv += 9 * Math.sin(o * 13) * dt * 6; if (Math.floor(o * 2.4) !== Math.floor((o - dt) * 2.4)) bump(t, 2.6); g.veil = 1; } else g.veil = 0; if (at(4.75, dt)) { sound.play('sneeze', { at: g.from }); g.jaw = 1; } if (at(5.0, dt)) { sound.play('gust', { at: g.from }); fx.burst('wind', g.from, { size: 1.6, dir: [0, 1, 0] }); } if (gone >= 1) t.on = false;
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
    const f = work && R.look > 0 ? 1 : 0; face = ease(face, f, f ? 3.4 : 2.6, dt); if (face > 0.003 && R.who !== undefined) { const g = R.who; if (g) { const w = g.home + (g.i ? 0.75 : -0.75), d = 11.5 * tall; set(NP, g.x - Math.sin(w) * d, g.y + 4.4, g.z - Math.cos(w) * d); set(NA, g.x - Math.sin(g.home) * 1.4, g.y + 3.7, g.z - Math.cos(g.home) * 1.4); } else { const b = (R.aim || 0) + PI / 2, e = Math.cos(b - Math.atan2(S.x - MIDDLE[0], S.z - MIDDLE[1])) > 0 ? b : b + PI, d = Math.min(21 * tall, 23.5); set(NP, MIDDLE[0] + Math.sin(e) * d, y + 6, MIDDLE[1] + Math.cos(e) * d); set(NA, MIDDLE[0], y + 2.8, MIDDLE[1]); } toward(C_, sst(0, 1, face)); }
    const H_ = SPK.home, n_ = H_ && H_.N, m_ = H_ && H_.net, f_ = on_ && acts.now && acts.now.id === 'net' && n_ && (n_.step === 'ask' || n_.step === 'free') ? 1 : 0; ask_ = f_ && n_.step === 'ask' && n_.t < 0.1 ? 1 : ease(ask_, f_, 2.5, dt); if (ask_ > 0.003 && n_) { const f0 = -Math.sin(n_.seat), f1 = -Math.cos(n_.seat), r0 = Math.cos(n_.seat), r1 = -Math.sin(n_.seat), d = 16.5 * tall, g = m_.ground; set(NP, m_.mid[0] + f0 * d - r0 * 2, g + 4.2, m_.mid[2] + f1 * d - r1 * 2); set(NA, m_.mid[0] + f0 * 2, g + 2.3, m_.mid[2] + f1 * 2); toward(C_, sst(0, 1, ask_)); }
    /* the snowballs: round to the front, so that for once you see your own face, and who is behind you */
    const s_ = on_ && acts.now && acts.now.id === 'flight' && H_.A && H_.A.joke === 'snow' ? 1 : 0; snow_ = clamp(snow_ + (s_ ? dt / 1.5 : -dt / 1.2), 0, 1); if (snow_ > 0.003) { const e = S.yaw + PI * sst(0.12, 1, snow_), d = 13.5 * Math.min(tall, 1.12), s = Math.sin(S.yaw), c = Math.cos(S.yaw); set(NP, S.x + Math.sin(e) * d, S.y + 4.6 + 2.5 * Math.sin(PI * snow_), S.z + Math.cos(e) * d); const q = 6 * sst(0.4, 1, snow_); set(NA, S.x + s * q, S.y + 2.6, S.z + c * q); toward(C_, sst(0, 0.3, snow_)); }
    if (work) { const e = Math.hypot(C_.pos[0] - 16, C_.pos[2] - 92); C_.pos[1] += Math.max(0, fly.sea + 38 - C_.pos[1]) * sst(20, 10, e); }   // (over the little tree on the arch, not through it)
    return C_;
  };
  /* where Crumb and his net are: under his tent, and then hop, hop, hop, home */
  function where() {
    const t = T[CRUMB], n = hand.net, b = hand.crumb; if (!found || !t.on) { if (found) { n.at[0] = MIDDLE[0]; } return; } const u = sst(3.2, 4.6, t.open), hops = Math.abs(Math.sin(u * PI * 3)) * (Math.abs(t.x0 - MIDDLE[0]) > 1 ? 1.1 : 0.25), x = t.x0 + (MIDDLE[0] - t.x0) * u, up = u > 0 && u < 1 ? hops : 0; n.at[0] = x; n.at[1] = floor() + up; b.d.pose.x = x; b.d.pose.y += up; b.p.x = x; b.d.pose.mood = t.open < 1.4 ? 'surprised' : 'happy'; b.d.pose.yaw += turnTo(b.d.pose.yaw, Math.atan2(-(S.x - x), -(S.z - MIDDLE[1])));
  }
  acts.add(2, Act); tents.trial = { state: () => ({ ph, c, sel, mix, found, slots: T.map(t => t.slot), open: T.map(t => t.open) }) };
})();
