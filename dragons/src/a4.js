/* ===== Chapter 4: signs of light, and drums that keep time. A child who cannot read has to know at a glance what to do now, before a sunset and before a dark
   sea; and what it hears has to come exactly on the beat, however unevenly the pictures come ===== */
(function () {
  'use strict';
  const SPK = window.SPK, TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- the signs. All of them are one kind of paper, drawn in one go; what is on it is worked out from distances, so they are as clean at 40 dots as at 400.
                Their colours are screen colours, without haze and exposure: a sign looks the same at noon and at night ---------- */
  const ARROW = 0, ROLL = 1, FIRE = 2, RING = 3, FILL = 4, HEART = 5, TICK = 6, DOTS = 7, RIBBON = 8;
  const KINDS = { up: [ARROW, 0], left: [ARROW, Math.PI / 2], down: [ARROW, Math.PI], right: [ARROW, -Math.PI / 2], roll: [ROLL, 0], fire: [FIRE, 0], ring: [RING, 0], fill: [FILL, 0], heart: [HEART, 0], tick: [TICK, 0], dots: [DOTS, 0], ribbon: [RIBBON, 0] };
  const COLOR = { up: [1.0, 0.36, 0.0], down: [0.04, 0.24, 1.0], left: [0.02, 0.55, 0.12], right: [1.0, 0.05, 0.36], roll: [0.48, 0.14, 0.98], fire: [1.0, 0.25, 0.02], ring: [1.0, 0.66, 0.16], fill: [0.012, 0.004, 0.04], heart: [1.0, 0.07, 0.20], tick: [1.0, 0.45, 0.01], dots: [0.08, 0.50, 1.0], ribbon: [0.90, 0.03, 0.04] };   // (when the caller names no colour: each way has its own)
  const MOST = 96, PER = 12, WIDE = 1.5;   // (WIDE: how much bigger than the sign the paper is, for the halo)
  const VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aK; uniform vec3 uRt, uUp; out vec2 vP; out vec3 vC; out vec3 vK;
  void main() {
    vec3 r = mix(uRt, vec3(cos(aK.w), 0.0, -sin(aK.w)), aK.z), u = mix(uUp, vec3(0.0, 1.0, 0.0), aK.z); r /= max(length(r), 0.001); u /= max(length(u), 0.001);
    float c = cos(aK.y), s = sin(aK.y); vec2 q = aQ * ${WIDE.toFixed(2)}; vP = q; vC = aC.rgb; vK = vec3(aK.x, aC.w, 1.0 / max(aP.w, 0.01));
    q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); gl_Position = uVP * vec4(aP.xyz - uCam + (r * q.x + u * q.y) * aP.w, 1.0);
  }`;
  const FS = `in vec2 vP; in vec3 vC; in vec3 vK; out vec4 outColor;
  /* all of these: how far it is to the edge, below 0 inside */
  float tri(vec2 p, vec2 q) { p.x = abs(p.x); vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0), b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0); float s = -sign(q.y); vec2 d = min(vec2(dot(a, a), s * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), s * (p.y - q.y))); return -sqrt(d.x) * sign(d.y); }   // (its tip at 0, its foot at q.y)
  float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float pear(vec2 p, float a, float b, float h) { p.x = abs(p.x); float k = (a - b) / h, c = sqrt(1.0 - k * k), t = dot(p, vec2(-k, c)); return t < 0.0 ? length(p) - a : t > c * h ? length(p - vec2(0.0, h)) - b : dot(p, vec2(c, k)) - a; }   // (a round belly of size a at 0, a round tip of size b at height h)
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
  float arrow(vec2 p) { return melt(tri(p - vec2(0.0, 0.80), vec2(0.70, -0.76)), box(p + vec2(0.0, 0.36), vec2(0.21, 0.42)), 0.06) - 0.11; }
  float swirl(vec2 p) {   // three quarters of a circle, thin where it begins, with a great head where it ends
    p = turned(p, uTime * 1.9); float a = atan(p.x, p.y + 0.00001); a = a < 0.0 ? a + 6.28318 : a; float l = length(p), w = mix(0.05, 0.19, clamp(a / 4.4, 0.0, 1.0)), arc = abs(l - 0.62) - w;
    if (a > 4.6) arc = min(length(p - 0.62 * vec2(sin(4.6), cos(4.6))) - 0.19, length(p - vec2(0.0, 0.62)) - 0.05);
    vec2 e = 0.62 * vec2(sin(4.55), cos(4.55)), t = vec2(cos(4.55), -sin(4.55)), q = p - e - t * 0.56; return melt(arc, tri(vec2(dot(q, vec2(t.y, -t.x)), dot(q, t)), vec2(0.40, -0.60)) - 0.07, 0.05);
  }
  float flame(vec2 p, float k) {   // k: how far inside. It licks, and leans a little this way and that
    float h = clamp(p.y + 0.6, 0.0, 1.6); p.x += (sin(uTime * 7.0 - p.y * 3.6) * 0.07 + 0.05 * sin(uTime * 11.3 - p.y * 5.0)) * h; p.y += 0.36;
    float d = pear(p, 0.52, 0.02, 1.24); if (k > 0.5) return pear(p * 1.75 + vec2(0.0, 0.30), 0.50, 0.03, 1.10) / 1.75;
    d = melt(d, pear(turned(p - vec2(0.26, 0.0), -0.26), 0.27, 0.02, 0.80 + 0.10 * sin(uTime * 8.3)), 0.09); return melt(d, pear(turned(p + vec2(0.27, 0.02), 0.24), 0.26, 0.02, 0.64 + 0.10 * sin(uTime * 9.7 + 2.0)), 0.09);
  }
  float heart(vec2 p) { p = vec2(abs(p.x), p.y + 0.86) * 0.62; float d; if (p.y + p.x > 1.0) d = length(p - vec2(0.25, 0.75)) - 0.35355; else { vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0); d = sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); } return d / 0.62 - 0.02; }
  float star(vec2 p, float r) { const vec2 a = vec2(0.80902, -0.58779), b = vec2(-0.80902, -0.58779); p.x = abs(p.x); p -= 2.0 * max(dot(a, p), 0.0) * a; p -= 2.0 * max(dot(b, p), 0.0) * b; p.x = abs(p.x); p.y -= r; vec2 c = 0.52 * vec2(0.58779, 0.80902) - vec2(0.0, 1.0); float h = clamp(dot(p, c) / dot(c, c), 0.0, r); return length(p - c * h) * sign(p.y * c.x - p.x * c.y); }
  float burst(vec2 p) {   // a plump star, and rays flying off it
    float a = atan(p.x, p.y + 0.00001) / 6.28318 * 8.0, i = floor(a + 0.5), odd = abs(i - 2.0 * floor(i * 0.5 + 0.25)); a = (a - i) * 0.785398; vec2 q = length(p) * vec2(sin(a), cos(a)); float o = 0.03 * sin(uTime * 9.0 + odd * 3.0), from = mix(0.70, 0.74, odd) + o, to = mix(1.00, 0.88, odd) + o;
    return min(star(p, 0.42) - 0.09, length(vec2(q.x, q.y - clamp(q.y, from, to))) - 0.075);
  }
  float dots(vec2 p) { vec3 h = 0.30 * max(sin(uTime * 5.0 - vec3(0.0, 1.0, 2.0)), 0.0); return min(min(length(p - vec2(-0.68, h.x)), length(p - vec2(0.0, h.y))), length(p - vec2(0.68, h.z))) - 0.23; }
  float bow(vec2 p) {   // a knot, two loops and two ends that flutter
    vec2 q = vec2(abs(p.x), p.y - 0.26); float loops = pear(turned(q, -1.27), 0.07, 0.30, 0.60); q.x += 0.05 * sin(uTime * 5.0 + p.y * 5.0) * smoothstep(0.0, -0.9, p.y) * sign(p.x);
    float ends = pear(turned(q, -2.62), 0.07, 0.17, 0.92); return min(min(loops, ends), box(q, vec2(0.10, 0.12)) - 0.09);
  }
  void main() {
    float k = vK.x, pw = vK.y, l = length(vP); if (l >= ${WIDE.toFixed(2)} || pw <= 0.0) { outColor = vec4(0.0); return; }
    float all = min(pw, 1.0), more = max(pw - 1.0, 0.0) * 2.0, edge = smoothstep(${WIDE.toFixed(2)}, 1.05, l);
    if (k > 3.5 && k < 4.5) { float a = 0.74 * all * smoothstep(1.16, 0.72, l); outColor = vec4(pow(clamp(vC, 0.0, 1.0), vec3(1.0 / 2.2)) * a, a); return; }   // (the dark disc behind a sign)
    vec3 c = pow(clamp(vC, 0.0, 1.0), vec3(1.0 / 2.2)), gold = vec3(1.0, 0.975, 0.80); float d, core, rim = 0.10;
    if (k < 0.5) d = arrow(vP); else if (k < 1.5) d = swirl(vP); else if (k < 2.5) d = flame(vP, 0.0); else if (k < 3.5) { d = abs(l - 0.90) - 0.045; rim = 0.035; } else if (k < 5.5) d = heart(vP); else if (k < 6.5) { d = burst(vP); rim = 0.06; } else if (k < 7.5) d = dots(vP); else d = bow(vP);
    vec2 gx = dFdx(vP), gy = dFdy(vP); float px = clamp(sqrt(0.5 * (dot(gx, gx) + dot(gy, gy))), 0.0005, 0.12);   // (how much of the sign one dot of the screen is)
    float in_ = smoothstep(px * 0.75, -px * 0.75, d), dark = smoothstep(rim + px, rim - px, d);
    /* the light round it, then a dark line that parts it from any sky, then the sign itself: colour at the edge, white gold within, a little lighter above */
    float h = exp(-max(d, 0.0) * (k > 2.5 && k < 3.5 ? 7.0 : 5.0)) * edge * (k > 2.5 && k < 3.5 ? 0.85 + 0.5 * more : 0.60 + 0.6 * more); vec3 C = c * h; float A = h * 0.42;
    dark *= k > 2.5 && k < 3.5 ? 0.16 : 0.84; vec3 ink = mix(vec3(0.07, 0.02, 0.17), c * 0.32, 0.45); C = mix(C, ink, dark); A = mix(A, 1.0, dark);
    vec3 b;
    if (k > 1.5 && k < 2.5) { float y = clamp((vP.y + 0.85) / 1.75, 0.0, 1.0); b = mix(vec3(1.0, 0.74, 0.10), vec3(0.98, 0.24, 0.05), smoothstep(0.02, 0.20, d + 0.24 + 0.10 * y)); core = smoothstep(0.05, -0.12, flame(vP, 1.0)); }
    else { b = c * (1.08 + 0.12 * vP.y) + 0.03; core = k > 2.5 && k < 3.5 ? smoothstep(0.012, -0.030, d) : k > 6.5 && k < 7.5 ? smoothstep(-0.02, -0.15, d) : k > 7.5 ? 0.80 * smoothstep(-0.09, -0.17, d) : k > 4.5 && k < 5.5 ? smoothstep(-0.17, -0.46, d) : k > 5.5 ? smoothstep(-0.02, -0.12, d) : k > 0.5 ? smoothstep(-0.07, -0.17, d) : smoothstep(0.05, -0.05, melt(tri(vP - vec2(0.0, 0.66), vec2(0.44, -0.50)), box(vP + vec2(0.0, 0.30), vec2(0.05, 0.42)), 0.10) - 0.06); }
    if (k > 2.5 && k < 3.5) core *= 0.65 + 0.35 * sin(atan(vP.y, vP.x + 0.00001) * 3.0 - uTime * 4.0);   // (light runs round the ring)
    if (k < 1.5 || k > 3.5) gold = mix(gold, mix(c, vec3(1.0), 0.45), 0.55 * smoothstep(0.35, -0.95, vP.y));   // (the white gold takes on some of the colour towards its foot)
    float gleam = vP.x * 0.8 + vP.y - 3.2 * fract(uTime * 0.45) + 1.6; core = max(core, 0.50 * exp(-gleam * gleam * 26.0) * smoothstep(0.0, -0.05, d));   // (a gleam runs over it)
    b = mix(b, gold, max(core * 0.96, 0.22 * min(more, 1.0))); C = mix(C, min(b, 1.0), in_); A = mix(A, 1.0, in_); outColor = vec4(C, A) * all;
  }`;

  /* the band of rainbow light: a strip along a bent path */
  const BVS = `layout(location=0) in vec4 aP; layout(location=1) in vec3 aS; out vec4 vS; void main() { vS = vec4(aP.w, aS); gl_Position = uVP * vec4(aP.xyz - uCam, 1.0); }`;
  const BFS = `in vec4 vS; out vec4 outColor;
  void main() {   // vS: across -1..1, along in blocks, how far it is to its front end, power
    float u = vS.x + 0.07 * sin(vS.y * 0.55 - uTime * 3.0), t = clamp(u * 0.5 + 0.5, 0.0, 1.0) * 7.0 - 0.5, i = floor(t), f = smoothstep(0.30, 0.70, t - i), a = 0.0; vec3 q = vec3(clamp(i, 0.0, 6.0), clamp(i + 1.0, 0.0, 6.0), 0.0);
    vec3 A = clamp(0.62 + 0.52 * cos(6.28318 * (vec3(0.02, 0.36, 0.69) - q.x * 0.122)), 0.0, 1.0), B = clamp(0.62 + 0.52 * cos(6.28318 * (vec3(0.02, 0.36, 0.69) - q.y * 0.122)), 0.0, 1.0), c = mix(A, B, f);
    float sh = 0.5 + 0.5 * sin(vS.y * 1.15 - uTime * 7.0 + u * 2.2), sp = 0.5 + 0.5 * sin(vS.y * 0.37 + uTime * 2.3 - u * 1.3); sh = sh * sh * sh * sp; float tip = exp(-max(vS.z, 0.0) * 0.55), z = 1.0 - clamp(vS.z / 1.6, 0.0, 1.0), side = smoothstep(0.0, 0.14, sqrt(max(1.0 - z * z, 0.0)) - abs(vS.x));   // (round at its front end)
    c = mix(c, vec3(1.0, 0.985, 0.90), clamp(0.55 * sh + 0.85 * tip + 0.10, 0.0, 1.0)); a = side * smoothstep(0.0, 2.5, vS.y) * min(vS.w, 1.0); outColor = vec4(c * a, a * (0.90 - 0.25 * sh));
  }`;

  const ND = 48, BV = (ND + 1) * 2 + 2, BF = 7;
  const warm_ = () => warm > 0 || (!!window.FLYTEST && window.FLYTEST.state === 'turn');
  let signP = null, bandP, turn = 0, warm = 0; const papers = [], strips = [], S = new Float32Array(MOST * PER), D = new Float32Array(MOST * PER), far = new Float32Array(MOST), order = new Uint8Array(MOST), BD = new Float32Array(3 * BV * BF), KN = new Float32Array(36);
  let nS = 0, nD = 0, nB = 0, told = false, vB = 0; const bands = [0, 1, 2].map(() => ({ p: new Float32Array(36), n: 0, k: 0, power: 0, wide: 0 }));
  const anew = () => { if (!told) { told = true; nS = nB = 0; } }, ok = p => !!p && isFinite(p[0] + p[1] + p[2]);

  const signs = SPK.signs4 = {
    yaw: 0, COLOR, KINDS: Object.keys(KINDS),
    build() {
      if (signP) return; signP = SPK.program(VS, FS); bandP = SPK.program(BVS, BFS); const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) {   // (three copies, taken in turn: the chip may still be reading the last one)
        let v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k + 1); gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, PER * 4, k * 16); gl.vertexAttribDivisor(k + 1, 1); } papers.push({ v, b });
        v = gl.createVertexArray(); b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, BD.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, BF * 4, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, BF * 4, 16); strips.push({ v, b });
      }
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); warm = 4;
    },
    /* one sign during this picture. color may be missing (then each kind has its own), and so may everything after it. A flame is always the colour of fire */
    show(kind, at, size, color, power, spin, lie) {
      anew(); const K = KINDS[kind], p = power === undefined ? 1 : power; if (!K || nS >= MOST || !ok(at) || !(size > 0) || !(p > 0.004)) return; const o = nS++ * PER, c = color || COLOR[kind];
      S[o] = at[0]; S[o + 1] = at[1]; S[o + 2] = at[2]; S[o + 3] = size; S[o + 4] = c[0]; S[o + 5] = c[1]; S[o + 6] = c[2]; S[o + 7] = Math.min(p, 1.5); S[o + 8] = K[0]; S[o + 9] = K[1] + (+spin || 0); S[o + 10] = clamp(+lie || 0, 0, 1); S[o + 11] = +signs.yaw || 0;
    },
    /* a band of rainbow light along 2 to 12 places. k: how far it has grown; wide: half its width in blocks (1.4) */
    band(points, k, power, wide) {
      anew(); const n = points ? Math.min(points.length, 12) : 0, p = power === undefined ? 1 : power, q = k === undefined ? 1 : clamp(k, 0, 1); if (nB >= 3 || n < 2 || !(p > 0.004) || !(q > 0.002)) return; const b = bands[nB]; for (let i = 0; i < n; i++) { if (!ok(points[i])) return; b.p[i * 3] = points[i][0]; b.p[i * 3 + 1] = points[i][1]; b.p[i * 3 + 2] = points[i][2]; } b.n = n; b.k = q; b.power = Math.min(p, 1.5); b.wide = wide > 0 ? wide : 1.4; nB++;
    },
    clear() { nS = nB = nD = vB = 0; told = false; },
    ready(dt) {
      if (!signP) signs.build(); if (!told && dt > 0) nS = nB = 0; told = false;   // (when the game stands still nobody shows anything anew: the last signs stay)
      nD = 0; vB = 0; const c = SPK.cam;
      if (nS) {   // from far to near, a dark disc just behind what lies on it
        for (let i = 0; i < nS; i++) { const o = i * PER, x = S[o] - c[0], y = S[o + 1] - c[1], z = S[o + 2] - c[2], d = Math.sqrt(x * x + y * y + z * z) + (S[o + 8] === FILL ? 0.05 + S[o + 3] * 0.25 : 0); let j = i; while (j > 0 && far[order[j - 1]] < d) { order[j] = order[j - 1]; j--; } order[j] = i; far[i] = d; }
        for (let i = 0; i < nS; i++) { const a = order[i] * PER, b = i * PER; for (let k = 0; k < PER; k++) D[b + k] = S[a + k]; } nD = nS;
      } else if (warm_()) { D.fill(0, 0, PER); D[0] = c[0] - Math.sin(SPK.yaw || 0) * 9; D[1] = c[1]; D[2] = c[2] - Math.cos(SPK.yaw || 0) * 9; D[3] = 0.01; D[7] = 0.01; nD = 1; }   // (while loading, one that nobody sees: the chip makes a program ready at its first use)
      for (let i = 0; i < nB; i++) lay(bands[i], c); if (!vB && warm_()) { const x = D[0], y = D[1], z = D[2]; for (let i = 0; i < 3; i++) vert(x + (i === 1 ? 0.01 : 0), y + (i === 2 ? 0.01 : 0), z, 0, 5, 5, 0.01); }
      if (!nD && !vB) return; turn = (turn + 1) % 3; if (nD) { gl.bindBuffer(gl.ARRAY_BUFFER, papers[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nD * PER); } if (vB) { gl.bindBuffer(gl.ARRAY_BUFFER, strips[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BD, 0, vB * BF); } gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    draw() {
      if ((!nD && !vB) || SPK.pass === 'shadow') return; const m = SPK.vp; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      if (vB) { SPK.use(bandP); gl.bindVertexArray(strips[turn].v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, vB); }
      if (nD) { SPK.use(signP); const a = Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]) || 1, b = Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]) || 1; gl.uniform3f(signP.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(signP.u('uUp'), m[1] / b, m[5] / b, m[9] / b); gl.bindVertexArray(papers[turn].v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nD); }
      gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); if (warm > 0) warm--;
    },
  };
  function vert(x, y, z, u, s, e, p) { const o = vB++ * BF; BD[o] = x; BD[o + 1] = y; BD[o + 2] = z; BD[o + 3] = u; BD[o + 4] = s; BD[o + 5] = e; BD[o + 6] = p; }
  function lay(b, c) {   // a soft curve through all the places; at each step the strip turns its broad side to the camera
    const n = b.n, P = b.p, T = SPK.time; let px = 0, py = 0, pz = 0, sx = 0, sy = 0, sz = 0, along = 0, tx, ty, tz;
    for (let i = 0; i <= ND; i++) { const t = i / ND * b.k * (n - 1), j = Math.min(n - 2, Math.floor(t)), f = t - j, a = Math.max(0, j - 1) * 3, g = j * 3, h = g + 3, e = Math.min(n - 1, j + 2) * 3; for (let q = 0; q < 3; q++) { const A = P[a + q], B = P[g + q], C = P[h + q], E = P[e + q]; KN[q] = B + 0.5 * f * (C - A + f * (2 * A - 5 * B + 4 * C - E + f * (3 * (B - C) + E - A))); KN[q + 3] = 0.5 * (C - A + f * (2 * (2 * A - 5 * B + 4 * C - E) + 3 * f * (3 * (B - C) + E - A))); }
      if (i) along += Math.hypot(KN[0] - px, KN[1] - py, KN[2] - pz); px = KN[0]; py = KN[1]; pz = KN[2]; tx = KN[3]; ty = KN[4]; tz = KN[5]; const vx = px - c[0], vy = py - c[1], vz = pz - c[2]; let x = ty * vz - tz * vy, y = tz * vx - tx * vz, z = tx * vy - ty * vx; const l = Math.sqrt(x * x + y * y + z * z);
      if (l > 0.0001) { x /= l; y /= l; z /= l; if (i && x * sx + y * sy + z * sz < 0) { x = -x; y = -y; z = -z; } else if (!i && y > 0) { x = -x; y = -y; z = -z; } sx = x; sy = y; sz = z; }
      const w = b.wide * (0.90 + 0.10 * Math.sin(along * 0.4 - T * 2.4)), up = 0.22 * b.wide * Math.sin(along * 0.33 - T * 2.0), o = vB; if (!i && vB) { const q = (vB - 1) * BF; for (let r = 0; r < BF; r++) BD[vB * BF + r] = BD[q + r]; vB++; vert(px - sx * w, py - sy * w + up, pz - sz * w, -1, along, 0, b.power); }   // (two triangles without any size lead from one band to the next)
      vert(px - sx * w, py - sy * w + up, pz - sz * w, -1, along, 0, b.power); vert(px + sx * w, py + sy * w + up, pz + sz * w, 1, along, 0, b.power); if (!i) KN[6] = o; }
    for (let i = KN[6]; i < vB; i++) BD[i * BF + 5] = b.k > 0.999 ? 9 * Math.min(1, (along - BD[i * BF + 4]) / 2) : along - BD[i * BF + 4];
  }

  /* ---------- the drums. Every stroke is worked out once, in plain numbers, and then only played: one source and one gain, on the instrument's own clock ---------- */
  const R = 32000; let seed = 11; const nz = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648;
  const room = sec => new Float32Array(Math.round(sec * R));
  /* a tone that slides from f0 to f1 (quickly at first: glide seconds), begins within rise and is a third as loud after fade */
  function tone(a, t, f0, f1, glide, v, fade, rise) {
    let ph = 0; const o = Math.round(t * R); if (f0 === f1) { const c = Math.cos(TAU * f1 / R), s = Math.sin(TAU * f1 / R), q = Math.exp(-1 / (fade * R)), n = Math.min(a.length - o, Math.round(fade * 7.8 * R)), up = rise * R; let x = s, y = c, e = v * q; for (let i = 1; i < n; i++) { a[o + i] += x * e * (i < up ? i / up : 1); const z = x * c + y * s; y = y * c - x * s; x = z; e *= q; } return; }   // (one that stands still is cheaper)
    for (let i = 0; o + i < a.length; i++) { const s = i / R, e = Math.exp(-s / fade); if (e < 0.0004) break; ph += TAU * (f1 + (f0 - f1) * Math.exp(-s / glide)) / R; a[o + i] += Math.sin(ph) * v * e * Math.min(1, s / rise); }
  }
  /* noise round a pitch. f, v: lists of [when, value, when, value ...]; q: how narrow */
  const line = (l, t) => { let i = 0; while (i < l.length - 2 && l[i + 2] < t) i += 2; if (i >= l.length - 2) return l[l.length - 1]; const k = clamp((t - l[i]) / (l[i + 2] - l[i]), 0, 1); return l[i + 1] + (l[i + 3] - l[i + 1]) * k; };
  function hiss(a, t, f, v, q, low) { let lo = 0, bp = 0, g = 0, F = 0; const o = Math.round(t * R), end = Math.round(f[f.length - 2] * R); for (let i = 0; i < end && o + i < a.length; i++) { if (!(i & 15)) { g = line(v, i / R); F = 2 * Math.sin(Math.PI * Math.min(line(f, i / R), 5200) / R); } lo += F * bp; const hi = nz() - lo - bp / q; bp += F * hi; a[o + i] += (low ? lo : bp / Math.sqrt(q)) * g; } }
  /* a throat: overtones of a pitch, coloured by two resonances. f, v, F1, F2: lists over time; sharp: how much of the high ones there is */
  function throat(a, t, f, v, F1, F2, sharp) { const o = Math.round(t * R), end = Math.round(f[f.length - 2] * R), w = new Float32Array(24); let ph = 0, g = 0, hz = 0; for (let i = 0; i < end && o + i < a.length; i++) { const s = i / R; if (!(i & 31)) { hz = line(f, s); const x = line(F1, s), y = line(F2, s); for (let k = 1; k < 24; k++) { const h = hz * k, to = Math.pow(k, -sharp) / (1 + Math.pow((h - x) / 110, 2)) + 0.55 * Math.pow(k, -sharp) / (1 + Math.pow((h - y) / 170, 2)) + 0.03 * Math.pow(k, -sharp); w[k] = h > 6500 ? 0 : i ? w[k] + 0.5 * (to - w[k]) : to; } } g += 0.02 * (line(v, s) - g); ph += TAU * hz / R; let y = 0, p = 0, z = Math.sin(ph); const c = 2 * Math.cos(ph); for (let k = 1; k < 24; k++) { y += z * w[k]; const n = c * z - p; p = z; z = n; } a[o + i] += y * g; } }
  function bell(a, t, f, v, long) { for (const [k, u, d] of [[1, 0.60, 1], [1.0028, 0.18, 1.1], [2, 0.26, 0.62], [3.0, 0.12, 0.34], [4.12, 0.07, 0.18], [6.2, 0.030, 0.07]]) if (f * k < 9000) tone(a, t, f * k, f * k, 1, v * u, d * long, 0.0022); hiss(a, t, [0, f * 4, 0.012, f * 3], [0, 0, 0.002, v * 0.25, 0.012, 0], 1); }
  /* a small echo of the evening: a few late, dull copies */
  function sky(a, v, list) { const n = a.length, b = a.slice(); let l = 0; for (let i = 0; i < n; i++) { l += 0.22 * (b[i] - l); b[i] = l; } for (const [t, u] of list) { const o = Math.round(t * R); for (let i = o; i < n; i++) a[i] += b[i - o] * u * v; } }

  /* the battle music stands in D major. The bells use its five notes that go with every chord in it, and the last one is home: A B D E F# A B D */
  const note = s => 440 * Math.pow(2, s / 12), SCALE = [0, 2, 5, 7, 9, 12, 14, 17], GATE = [5, 9, 12, 14, 17, 21];
  /* each: [how loud its loudest moment may be, how long it is before the moment that is the beat, recipe, 1: a little different every time] */
  const STROKES = {
    boom: [0.62, 0, () => { const a = room(1.7); tone(a, 0, 120, 52, 0.05, 1, 0.42, 0.004); tone(a, 0, 210, 104, 0.04, 0.55, 0.26, 0.003); tone(a, 0, 480, 262, 0.03, 0.42, 0.13, 0.003); tone(a, 0, 700, 393, 0.03, 0.20, 0.08, 0.003); hiss(a, 0, [0, 900, 0.05, 300, 0.3, 160], [0, 0, 0.004, 0.7, 0.05, 0.35, 0.3, 0], 0.7, 1); sky(a, 1, [[0.11, 0.30], [0.19, 0.24], [0.31, 0.17], [0.47, 0.11], [0.66, 0.07]]); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.3); return a; }, 1],
    ...Object.fromEntries([98, 147, 220].map((f, n) => ['tom' + n, [0.52, 0, () => { const a = room(0.75); tone(a, 0, f * 1.75, f, 0.028, 1, 0.17 - n * 0.02, 0.002); tone(a, 0, f * 2.9, f * 1.59, 0.02, 0.42, 0.09, 0.002); tone(a, 0, f * 4.8, f * (n ? 2.65 : 3.6), 0.02, 0.40 - n * 0.1, 0.06, 0.002); hiss(a, 0, [0, 2600, 0.03, 900], [0, 0, 0.002, 0.75, 0.03, 0], 0.8); sky(a, 1, [[0.09, 0.20], [0.17, 0.13], [0.29, 0.08]]); return a; }, 1]])),
    clap: [0.55, 0.085, () => { const a = room(0.85); hiss(a, 0, [0, 90, 0.085, 330, 0.16, 120], [0, 0, 0.07, 1.5, 0.09, 1.2, 0.17, 0], 0.8, 1); tone(a, 0.075, 190, 88, 0.04, 0.55, 0.08, 0.006); for (let i = 0; i < 100; i++) { const t = 0.076 + 0.011 * Math.abs(nz() + nz()) + (i % 5 ? 0 : 0.030 * Math.abs(nz())), f = 900 + 1500 * Math.abs(nz()), v = 0.16 + 0.16 * Math.abs(nz()); hiss(a, t, [0, f, 0.05, f * 0.6], [0, 0, 0.0015, v, 0.010, v * 0.35, 0.05, 0], 1.3); } hiss(a, 0.09, [0, 1300, 0.6, 500], [0, 0, 0.02, 0.32, 0.12, 0.13, 0.6, 0], 0.7); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.5); return a; }, 1],
    tick: [0.48, 0, () => { const a = room(0.14); tone(a, 0, 1500, 1175, 0.006, 0.8, 0.024, 0.0008); tone(a, 0, 2790, 2640, 0.006, 0.35, 0.008, 0.0008); hiss(a, 0, [0, 3000, 0.008, 2000], [0, 0, 0.001, 0.4, 0.008, 0], 1); return a; }, 1],
    shake: [0.34, 0.012, () => { const a = room(0.2); hiss(a, 0, [0, 4600, 0.16, 5000], [0, 0, 0.012, 1, 0.035, 0.40, 0.09, 0.22, 0.16, 0], 0.9); hiss(a, 0, [0, 2900, 0.1, 3300], [0, 0, 0.012, 0.5, 0.05, 0.1, 0.1, 0], 2); return a; }, 1],
    ...Object.fromEntries(SCALE.map((s, n) => ['good' + n, [0.40, 0, () => { const a = room(1.3), f = note(s); bell(a, 0, f, 1, 0.34); tone(a, 0, f / 2, f / 2, 1, 0.22, 0.20, 0.003); bell(a, 0.0, f * 1.4983, 0.16, 0.22); return a; }]])),
    gold: [0.36, 0, () => { const a = room(1.4); [17, 21, 24, 29, 33, 36].forEach((s, i) => bell(a, i * 0.038, note(s), 0.55 - i * 0.055, 0.26)); bell(a, 0, note(5), 0.6, 0.35); hiss(a, 0, [0, 3500, 0.35, 5200, 0.8, 5200], [0, 0, 0.12, 0.10, 0.35, 0.06, 0.8, 0], 1.5); for (let i = 0; i < 12; i++) tone(a, 0.2 + i * 0.05 + 0.02 * nz(), note(29 + [0, 4, 7, 12][i & 3]), note(29 + [0, 4, 7, 12][i & 3]), 1, 0.10 * (1 - i / 14), 0.05, 0.002); return a; }],
    bonk: [0.52, 0, () => { const a = room(0.5); tone(a, 0, 620, 392, 0.018, 1, 0.055, 0.0015); tone(a, 0, 1500, 1010, 0.012, 0.35, 0.022, 0.001); tone(a, 0, 250, 170, 0.03, 0.5, 0.06, 0.002); tone(a, 0.095, 520, 440, 0.02, 0.32, 0.04, 0.002); tone(a, 0.165, 560, 480, 0.02, 0.15, 0.03, 0.002); return a; }, 1],
    boo: [0.50, 0.012, () => { const a = room(0.95); tone(a, 0, 150, 95, 0.03, 0.6, 0.04, 0.003); throat(a, 0.008, [0, 150, 0.07, 233, 0.36, 225, 0.62, 150, 0.80, 118], [0, 0, 0.03, 1, 0.30, 0.95, 0.60, 0.6, 0.80, 0], [0, 260, 0.05, 520, 0.16, 390, 0.8, 300], [0, 700, 0.05, 1150, 0.2, 880, 0.8, 700], 0.55); throat(a, 0.008, [0, 151, 0.07, 236, 0.36, 227, 0.62, 152, 0.80, 120], [0, 0, 0.03, 0.6, 0.30, 0.5, 0.60, 0.3, 0.80, 0], [0, 260, 0.05, 520, 0.8, 300], [0, 900, 0.05, 1500, 0.8, 900], 0.35); return a; }],
    giggle: [0.36, 0.03, () => { const a = room(0.66); [[0, 700, 1], [0.165, 760, 0.95], [0.325, 640, 0.8]].forEach(([t, f, v]) => { hiss(a, t, [0, 2300, 0.05, 2700], [0, 0, 0.02, 0.28, 0.05, 0], 1.4); throat(a, t + 0.025, [0, f * 0.86, 0.035, f, 0.115, f * 0.80], [0, 0, 0.02, v, 0.07, v * 0.7, 0.10, 0, 0.115, 0], [0, 560, 0.12, 480], [0, 2350, 0.12, 2250], 0.75); }); return a; }, 1],
    hiccup: [0.42, 0.01, () => { const a = room(0.42); throat(a, 0, [0, 300, 0.05, 520, 0.085, 980, 0.12, 1000], [0, 0, 0.02, 0.9, 0.075, 1, 0.095, 0, 0.12, 0], [0, 420, 0.1, 900], [0, 1900, 0.1, 2300], 0.7); hiss(a, 0.085, [0, 1800, 0.02, 900], [0, 0, 0.002, 0.35, 0.02, 0], 1.2); tone(a, 0.19, 230, 130, 0.03, 0.28, 0.035, 0.004); return a; }, 1],
    slip: [0.27, 0, () => { const a = room(0.78), n = Math.round(0.70 * R); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 1480 * Math.pow(0.235, u * u * (1.6 - 0.6 * u)) * (1 + 0.018 * Math.sin(TAU * 7.5 * u * 0.7) * u); ph += TAU * f / R; a[i] = (Math.sin(ph) + 0.13 * Math.sin(2 * ph) + 0.05 * Math.sin(3 * ph)) * Math.min(1, i / 500) * Math.min(1, (n - i) / 2600) * (0.75 + 0.25 * u); } hiss(a, 0, [0, 2400, 0.7, 700], [0, 0, 0.03, 0.10, 0.6, 0.06, 0.7, 0], 2); return a; }],
    tie: [0.34, 0, () => { const a = room(0.42); let t = 0.0; for (let i = 0; t < 0.19; i++) { const u = t / 0.19; hiss(a, t, [0, 1100 + 3100 * u, 0.012, 1300 + 3000 * u], [0, 0, 0.0012, 0.75 + 0.3 * u, 0.012, 0], 2.2); t += 0.0125 - 0.0065 * u; } tone(a, 0.2, 520, 980, 0.03, 0.75, 0.035, 0.002); tone(a, 0.2, 1040, 1960, 0.03, 0.22, 0.022, 0.002); return a; }],
    ...Object.fromEntries(GATE.map((s, n) => ['gate' + n, [0.44, 0.02, () => { const a = room(1.25), f = note(s); hiss(a, 0, [0, 420, 0.09, 1500 + n * 160, 0.3, 1000, 0.62, 380], [0, 0, 0.05, 1.05, 0.12, 0.85, 0.32, 0.36, 0.62, 0], 1.1); hiss(a, 0, [0, 160, 0.1, 420, 0.4, 150], [0, 0, 0.06, 1.0, 0.4, 0], 0.8, 1); bell(a, 0.02, f, 0.62, 0.30); bell(a, 0.085, f * 1.4983, 0.34, 0.26); return a; }]])),
  };
  /* cooks one: no hum under it, soft at both ends, and exactly as loud as it may be */
  function cook(name) { const s = STROKES[name], a = s[2](), n = a.length; let m = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { const v = a[i]; y = v - x + 0.9955 * y; x = v; a[i] = y; } for (let i = 0; i < 24; i++) a[i] *= i / 24; for (let i = 0; i < 1200 && i < n; i++) a[n - 1 - i] *= i / 1200; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i])); const k = s[0] / (m || 1); for (let i = 0; i < n; i++) a[i] *= k; return a; }
  const raw = {}, pots = {}, busy = []; let X = null, bus = null;
  const pot = name => { if (pots[name]) return pots[name]; const a = raw[name] || cook(name), b = X.createBuffer(1, a.length, R); b.getChannelData(0).set(a); raw[name] = null; return pots[name] = b; };
  /* the instrument is shared with sound.js and may be another one than last time */
  function wire() { const s = SPK.sound && SPK.sound.on && SPK.sound.share ? SPK.sound.share() : null; if (!s || !s.X) return null; if (s.X !== X) { X = s.X; busy.length = 0; bus = X.createGain(); bus.gain.value = 0.7; bus.connect(s.out); } return X; }
  function sweep(t) { for (let i = busy.length - 1; i >= 0; i--) if (busy[i].end < t) { try { busy[i].g.disconnect(); } catch (e) { /* it was off already */ } busy[i] = busy[busy.length - 1]; busy.pop(); } }
  const drums = SPK.drums4 = {
    NAMES: Object.keys(STROKES), cook,
    /* one stroke whose beat falls at `when` on the instrument's clock. Too late by more than 0.06 s: better none than a wrong one. Says whether it will sound */
    at(name, when, loud) {
      const s = STROKES[name], v = loud === undefined ? 1 : +loud; if (!s || !(v > 0) || !isFinite(when) || !wire()) return false; const t = X.currentTime; if (when < t - 0.06) return false;
      try {
        sweep(t); if (busy.length > 40) return false; const b = pot(name), n = X.createBufferSource(), g = X.createGain(), rate = s[3] ? 0.985 + 0.03 * Math.random() : 1, now = X.currentTime + 0.004, from = Math.max(when, now) - s[1] / rate, skip = Math.max(0, now - from), a = from + skip, k = Math.min(v, 2);
        n.buffer = b; n.playbackRate.value = rate; if (skip > 0.0005) { g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(k, a + 0.004); } else g.gain.value = k;   // (a swing before the beat that there is no time for is left out)
        n.connect(g); g.connect(bus); n.start(a, skip * rate); busy.push({ n, g, a, end: from + b.duration / rate + 0.1 }); return true;
      } catch (e) { return false; }
    },
    play(name, loud) { return wire() ? drums.at(name, X.currentTime, loud) : false; },
    now() { return wire() ? X.currentTime + 0.012 : -1; },   // (the first moment for which a stroke can still be asked and come on time)
    lag() { if (!wire()) return 0.02; const o = X.outputLatency, b = X.baseLatency; return clamp(typeof o === 'number' && isFinite(o) ? o : typeof b === 'number' && isFinite(b) ? b : 0.02, 0, 0.25); },
    stop() { if (!X) return; const t = X.currentTime; for (const o of busy) try { if (o.a <= t) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, 0.012); o.n.stop(t + 0.07); } else { o.g.disconnect(); o.n.stop(t); } o.end = t + 0.1; } catch (e) { /* it was over already */ } },
    /* once per picture: falls silent with the game */
    ready() { if (busy.length && !(SPK.sound && SPK.sound.on)) { drums.stop(); busy.length = 0; } },
  };
  /* the strokes are worked out behind the curtain of chapter 4, a few in each step: no other chapter pays for them */
  drums.steps = [0, 1, 2, 3, 4, 5, 6].map(k => () => { Object.keys(STROKES).forEach((n, i) => { if (i % 7 === k && !raw[n] && !pots[n]) raw[n] = cook(n); }); });
  SPK.extras.push({ id: 'signs4', ready(dt) { signs.ready(dt); drums.ready(); }, clear() { signs.draw(); } });
})();

/* ===== Towers of evening cloud, as high as mountains, for a game of hide and seek between them. They are solid (whoever is behind one cannot be seen) and still look soft:
   the shape of each is worked out once, while the page is loading: a heap of balls, large, middling and small, melted together into one skin; how much sunlight gets through to each spot of
   it and how deep it lies in a fold is worked out at the same time. In the picture a little block of lumpy noise makes the skin billow slowly, and along the outline (only there) small soft
   puffs hide where the solid thing ends ===== */
(function () {
  'use strict';
  const SPK = window.SPK, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI, SLOTS = 8, STEP = 1.8;
  /* the bay south of the meadow. Free: the rock at x 98, z 60, and the place at x 10, z 62. at: the middle of the foot; hollow: which way it opens (yaw as with dragons: 0 looks along -z) and how high above the foot its middle lies */
  const T = (x, y, z, r, h, seed, hollow) => ({ at: [x, y, z], r, h, seed, glow: null, glowAt: [x, y + h * 0.45, z], glowK: 0, hollow: hollow || null, shake: 0 });
  const TOWERS = [T(-50, 54, 82, 16, 66, 3), T(55, 50, 114, 20, 84, 11), T(143, 56, 96, 17, 62, 5), T(-12, 48, 160, 22, 76, 23, { yaw: -PI / 2, y: 34 }), T(94, 54, 184, 18, 70, 8), T(20, 52, 238, 22, 85, 31), T(172, 50, 170, 17, 80, 14)];
  const C = SPK.clouds4 = { shown: true, k: 1, TOWERS, list: [] };

  /* ---------- the shape ---------- */
  const rng = s => { let a = (s * 7919 + 13) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const wide = (t, s) => 0.84 - 0.16 * t + 0.13 * Math.cos(t * 8.4 + (s % 3) * 0.7) + 0.16 * Math.exp(-t * 7);   // (how thick the trunk is at t, 0 the foot, 1 the top)
  const axis = (T, t, o) => { const a = T.seed * 2.4, k = T.r * 0.26 * t; o[0] = Math.sin(a + t * 2.6) * k; o[1] = Math.cos(a * 1.7 + t * 2.1) * k; return o; };   // (it leans and winds a little)
  const ax = [0, 0], keyOf = T => [T.r, T.h, T.seed, T.hollow ? T.hollow.yaw + '/' + T.hollow.y : ''].join();
  function heap(T) {   // the balls: x, y, z, r
    const R = rng(T.seed), B = [], { r, h } = T, big = [];
    const add = (x, y, z, q, l) => { B.push(x, y, z, q); if (l) l.push([x, y, z, q]); };
    for (let y = r * 0.30, a = R() * 6.3; y < h - r * 0.55;) {   // storey upon storey: a thick middle and three or four shoulders round it, each storey turned against the one below
      const t = y / h, w = r * wide(t, T.seed); axis(T, t, ax); add(ax[0], y, ax[1], w * 0.72, big); const n = 3 + (R() < 0.4), far = 0.46 + 0.12 * R(); a += 0.9 + R();
      for (let k = 0; k < n; k++) { const b = a + 6.283 / n * (k + 0.35 * (R() - 0.5)), q = w * (0.36 + 0.24 * R()), d = w * far + (w * 0.5 - q) * 0.5; add(ax[0] + Math.cos(b) * d, y + (R() - 0.5) * r * 0.40, ax[1] + Math.sin(b) * d, q, big); }
      y += w * (0.52 + 0.20 * R());
    }
    axis(T, 1, ax); add(ax[0], h - r * 0.58, ax[1], r * 0.56, big); let a = R() * 6.3; for (let k = 0; k < 3; k++) { a += 2.1; add(ax[0] + Math.cos(a) * r * 0.40, h - r * (0.72 + 0.35 * R()), ax[1] + Math.sin(a) * r * 0.40, r * (0.30 + 0.10 * R()), big); }
    const n = 2 + (T.seed % 2);   // smaller towers that lean on the large one, each with a head of its own
    for (let i = 0; i < n; i++) { a += 6.283 / n * (0.8 + 0.4 * R()); const top = h * (0.26 + 0.40 * i / n + 0.12 * R()), q0 = r * (0.34 + 0.08 * R()); for (let y = q0 * 0.6; y < top; y += q0 * 0.85) { const last = y + q0 * 0.85 >= top; axis(T, y / h, ax); const d = r * (wide(y / h, T.seed) * 0.57 + (last ? 0.10 : 0.04 * R())); add(ax[0] + Math.cos(a) * d, y, ax[1] + Math.sin(a) * d, q0 * (last ? 1.28 : 0.86 + 0.2 * R()), big); } }
    const on = (from, tries, lo, hi, up, to) => { for (let i = 0; i < tries; i++) { const b = from[(R() * from.length) | 0], u = clamp(R() * 2 - 1 + up, -0.9, 1), p = R() * 6.283, s = Math.sqrt(1 - u * u), q = r * (lo + (hi - lo) * R() * R()), d = b[3] * 0.93; const x = b[0] + Math.cos(p) * s * d, y = b[1] + u * d, z = b[2] + Math.sin(p) * s * d; let hid = false; for (const c of from) if (c !== b && Math.hypot(x - c[0], y - c[1], z - c[2]) < c[3] - q * 0.55) { hid = true; break; } if (!hid && y > 0) add(x, y, z, q, to); } };
    const mid = []; on(big, 120, 0.17, 0.34, 0.30, mid); on(big.concat(mid), 330, 0.085, 0.17, 0.40, null);
    return B;
  }
  /* everything about one tower: places, normals, folds, sunlight, and which three spots make a triangle */
  function weave(T, sun) {
    const c = STEP, B = heap(T), n = B.length / 4, pad = 3 * c; let x0 = 0, x1 = 0, y1 = 0, z0 = 0, z1 = 0;
    for (let i = 0; i < n; i++) { const q = B[i * 4 + 3]; x0 = Math.min(x0, B[i * 4] - q); x1 = Math.max(x1, B[i * 4] + q); y1 = Math.max(y1, B[i * 4 + 1] + q); z0 = Math.min(z0, B[i * 4 + 2] - q); z1 = Math.max(z1, B[i * 4 + 2] + q); }
    x0 -= pad; z0 -= pad; const y0 = -pad, nx = Math.ceil((x1 + pad - x0) / c) + 1, ny = Math.ceil((y1 + pad - y0) / c) + 1, nz = Math.ceil((z1 + pad - z0) / c) + 1, sx = 1, sy = nx, sz = nx * ny, N = nx * ny * nz, F = new Float32Array(N), K = 2.0, REACH = c * 2.2;
    for (let b = 0; b < n; b++) {   // melted together: the logarithm of a sum of powers is a soft "the largest of them"
      const X = B[b * 4], Y = B[b * 4 + 1], Z = B[b * 4 + 2], q = B[b * 4 + 3], o = q + REACH, i0 = Math.max(0, Math.ceil((X - o - x0) / c)), i1 = Math.min(nx - 1, Math.floor((X + o - x0) / c)), j0 = Math.max(0, Math.ceil((Y - o - y0) / c)), j1 = Math.min(ny - 1, Math.floor((Y + o - y0) / c)), k0 = Math.max(0, Math.ceil((Z - o - z0) / c)), k1 = Math.min(nz - 1, Math.floor((Z + o - z0) / c));
      for (let k = k0; k <= k1; k++) { const dz = z0 + k * c - Z; for (let j = j0; j <= j1; j++) { const dy = y0 + j * c - Y, e = dz * dz + dy * dy; for (let i = i0, p = k * sz + j * sy + i0; i <= i1; i++, p++) { const dx = x0 + i * c - X, d2 = e + dx * dx; if (d2 < o * o) F[p] += q > 5 && d2 < (q - 5) * (q - 5) ? 22026 : Math.exp((q - Math.sqrt(d2)) * K); } } }
    }
    const least = Math.exp(-REACH * K); for (let p = 0; p < N; p++) F[p] = F[p] > least ? Math.log(F[p]) / K : -REACH;
    for (let k = 0; k < nz; k++) for (let j = 0; j < 8; j++) for (let i = 0, p = k * sz + j * sy; i < nx; i++, p++) { const f = y0 + j * c + 0.6 * Math.sin(i * 0.55 + T.seed) * Math.sin(k * 0.48), q = Math.max(1.6 - Math.abs(f - F[p]), 0); F[p] = Math.min(F[p], f) - q * q * 0.156; }   // (flat below, as such clouds are)
    const H = T.hollow; let hx = 0, hy = 0, hz = 0, dx = 0, dz = 0; const at = (x, y, z) => { const u = clamp((x - x0) / c, 0, nx - 1.001), v = clamp((y - y0) / c, 0, ny - 1.001), w = clamp((z - z0) / c, 0, nz - 1.001), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, d = w - k, p = k * sz + j * sy + i, e = 1 - a; return ((F[p] * e + F[p + 1] * a) * (1 - b) + (F[p + sy] * e + F[p + sy + 1] * a) * b) * (1 - d) + ((F[p + sz] * e + F[p + sz + 1] * a) * (1 - b) + (F[p + sz + sy] * e + F[p + sz + sy + 1] * a) * b) * d; };
    if (H) {   // the hollow: 16 wide, 14 high, 12 deep, measured from where the skin was
      dx = -Math.sin(H.yaw); dz = -Math.cos(H.yaw); axis(T, H.y / T.h, ax); let R = T.r * 1.5; while (R > T.r * 0.6 && at(ax[0] + dx * R, H.y, ax[1] + dz * R) < 0) R -= 0.4; R -= 2; hx = ax[0] + dx * R; hy = H.y; hz = ax[1] + dz * R;
      for (let k = 0, p = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, p++) { const X = x0 + i * c - hx, Y = y0 + j * c - hy, Z = z0 + k * c - hz, a = X * dx + Z * dz, b = X * dz - Z * dx, m = Math.sqrt(a * a / 100 + b * b / 72 + Y * Y / 56); if (m > 1.6) continue; const f = (m - 1) * 7.5, q = Math.max(2.2 - Math.abs(f - F[p]), 0); F[p] = Math.min(F[p], f) - q * q / 8.8; }
      T.den = [hx, hy, hz, dx, dz];
    }
    /* a coarse copy, blurred: how much cloud is round about here. For the folds and for the sunlight that gets through */
    const g = 3, mx = Math.ceil(nx / g) + 2, my = Math.ceil(ny / g) + 2, mz = Math.ceil(nz / g) + 2, G = new Float32Array(mx * my * mz), G2 = new Float32Array(G.length);
    for (let k = 0, p = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, p++) if (F[p] > 0) G[(((k / g) | 0) + 1) * mx * my + (((j / g) | 0) + 1) * mx + ((i / g) | 0) + 1] += 1 / 27;
    const thick = (x, y, z) => { const u = (x - x0) / (c * g) + 0.5, v = (y - y0) / (c * g) + 0.5, w = (z - z0) / (c * g) + 0.5; if (u < 0 || v < 0 || w < 0 || u >= mx - 1 || v >= my - 1 || w >= mz - 1) return 0; const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, d = w - k, p = (k * my + j) * mx + i, e = 1 - a, q = p + mx * my; return ((G[p] * e + G[p + 1] * a) * (1 - b) + (G[p + mx] * e + G[p + mx + 1] * a) * b) * (1 - d) + ((G[q] * e + G[q + 1] * a) * (1 - b) + (G[q + mx] * e + G[q + mx + 1] * a) * b) * d; };
    /* the skin: one spot in every little box that it passes through, squares between them */
    const id = new Int32Array(N).fill(-1), P = [], Q = [], I = [], cor = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7]; let count = 0;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0, p = k * sz + j * sy; i < nx - 1; i++, p++) {
      const s = F[p] > 0; if (F[p + 1] > 0 === s && F[p + sy] > 0 === s && F[p + sy + 1] > 0 === s && F[p + sz] > 0 === s && F[p + sz + 1] > 0 === s && F[p + sz + sy] > 0 === s && F[p + sz + sy + 1] > 0 === s) continue;
      let X = 0, Y = 0, Z = 0, m = 0; for (let e = 0; e < 24; e += 2) { const a = E[e], b = E[e + 1], fa = F[p + cor[a]], fb = F[p + cor[b]]; if (fa > 0 === fb > 0) continue; const t = fa / (fa - fb); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
      X = x0 + (i + X / m) * c; Y = y0 + (j + Y / m) * c; Z = z0 + (k + Z / m) * c; id[p] = count++;
      let u = at(X - c, Y, Z) - at(X + c, Y, Z), v = at(X, Y - c, Z) - at(X, Y + c, Z), w = at(X, Y, Z - c) - at(X, Y, Z + c); const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l;
      const open = clamp(1.12 - 0.95 * thick(X + u * 4, Y + v * 4, Z + w * 4) - 0.55 * thick(X + u * 9, Y + v * 9, Z + w * 9), 0, 1) * (0.55 + 0.45 * clamp(-at(X + u * 2.4, Y + v * 2.4, Z + w * 2.4) / 2.4, 0, 1));
      let way = 0; for (let s = 1.5; s < 34; s += s * 0.35 + 0.6) way += thick(X + u * 1.2 + sun[0] * s, Y + v * 1.2 + sun[1] * s, Z + w * 1.2 + sun[2] * s) * (s * 0.35 + 0.6); let hol = 0; if (H) { const x = X - hx, z = Z - hz, a = x * dx + z * dz, b = x * dz - z * dx, y = Y - hy; hol = clamp((1.32 - Math.sqrt(a * a / 100 + b * b / 72 + y * y / 56)) / 0.3, 0, 1) * clamp((6 - a) / 15, 0, 1); }
      P.push(X, Y, Z); Q.push(u, v, w, open, Math.exp(-way * 0.16), hol);
    }
    const quad = (p, a, b, turn) => { const A = id[p], B_ = id[p - a], C_ = id[p - a - b], D = id[p - b]; if (turn) I.push(A, B_, C_, A, C_, D); else I.push(A, C_, B_, A, D, C_); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, p = k * sz + j * sy + 1; i < nx - 1; i++, p++) { const s = F[p] > 0; if (F[p + 1] > 0 !== s) quad(p, sy, sz, s); if (F[p + sy] > 0 !== s) quad(p, sz, sx, s); if (F[p + sz] > 0 !== s) quad(p, sx, sy, s); }
    /* the weave is coarse: its normals (and a little its places) are evened out with their neighbours, or it would show as ripples */
    for (let turn = 0; turn < 1; turn++) { const M = new Float32Array(count * 6); for (let q = 0; q < I.length; q += 3) for (let a = 0; a < 3; a++) { const v = I[q + a] * 6, b = I[q + (a + 1) % 3], c_ = I[q + (a + 2) % 3]; for (let j = 0; j < 3; j++) { M[v + j] += Q[b * 6 + j] + Q[c_ * 6 + j]; M[v + 3 + j] += P[b * 3 + j] + P[c_ * 3 + j]; } } const deg = new Uint8Array(count); for (const v of I) deg[v] += 2;
      for (let v = 0; v < count; v++) { const m = deg[v] || 1; let l = 0; for (let j = 0; j < 3; j++) { Q[v * 6 + j] = Q[v * 6 + j] * 0.4 + M[v * 6 + j] / m * 0.6; l += Q[v * 6 + j] * Q[v * 6 + j]; if (deg[v]) P[v * 3 + j] += (M[v * 6 + 3 + j] / m - P[v * 3 + j]) * 0.35; } l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) Q[v * 6 + j] /= l; } }
    return { P, Q, I, n: count };
  }

  /* ---------- a little block of lumps: which way they are turned (red, green, blue) and how high they are (alpha). It repeats on all sides ---------- */
  const LUMP = 64; function lumps() {
    const S = LUMP, h = new Float32Array(S * S * S), one = new Float32Array(h.length), R = rng(77), W = S - 1, out = new Uint8ClampedArray(h.length * 4);
    for (const [n, amp] of [[4, 0.68], [9, 0.32]]) {
      one.fill(0); const c = S / n, q = c * 1.08; for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + 0.1 + 0.8 * R()) * c, Y = (j + 0.1 + 0.8 * R()) * c, Z = (k + 0.1 + 0.8 * R()) * c, m = 0.8 + 0.2 * R(), r = Math.ceil(q); for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) { const zz = Math.floor(Z) + z, yy = Math.floor(Y) + y, e = (zz - Z) * (zz - Z) + (yy - Y) * (yy - Y); if (e > q * q) continue; const row = ((zz & W) * S + (yy & W)) * S; for (let x = -r; x <= r; x++) { const xx = Math.floor(X) + x, v = m * (1 - (e + (xx - X) * (xx - X)) / (q * q)); const p = row + (xx & W); if (v > one[p]) one[p] = v; } } }
      for (let p = 0; p < h.length; p++) h[p] += one[p] * amp;
    }
    for (let k = 0, p = 0; k < S; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++, p++) { const r = p - i, q = k * S * S, f = 900, o = p * 4; out[o] = 128 + (h[r + (i - 1 & W)] - h[r + (i + 1 & W)]) * f; out[o + 1] = 128 + (h[q + (j - 1 & W) * S + i] - h[q + (j + 1 & W) * S + i]) * f; out[o + 2] = 128 + (h[((k - 1 & W) * S + j) * S + i] - h[((k + 1 & W) * S + j) * S + i]) * f; out[o + 3] = h[p] * 255; }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, S, S, S); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, S, S, S, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out.buffer)); gl.generateMipmap(gl.TEXTURE_3D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v); gl.bindTexture(gl.TEXTURE_3D, null); gl.activeTexture(gl.TEXTURE0); return t;
  }

  /* ---------- the programs ---------- */
  /* where a spot of the skin is now. uDat: for each tower where it stands and how far it has grown; its shine and how it shakes; where the shine sits and how high the tower is */
  const WHERE = `
precision highp sampler3D;
uniform highp sampler2D uDat; uniform highp sampler3D uLump;
vec3 churn(vec3 p) { return p * 0.0385 + vec3(0.0021, -0.0070, 0.0016) * uTime; }
vec3 place(vec3 p, vec3 n, vec4 a, vec4 b, vec4 c, float full, out float shine) {
  float k = clamp(a.w, 0.0, 1.0), t = clamp(p.y / c.w, 0.0, 1.0), kr = pow(smoothstep(0.0, 1.0, clamp(k * 1.25 - t * 0.25, 0.0, 1.0)) + 0.0001, 0.55), ky = smoothstep(-0.15, 1.0, k) * smoothstep(0.0, 0.12, k);
  float h = sin(p.x * 0.34 + p.y * 0.11 + uTime * 0.13) * sin(p.y * 0.37 - uTime * 0.19 + p.z * 0.13) + 0.6 * sin(p.z * 0.41 - p.x * 0.17 + uTime * 0.11); p += n * (h * (0.62 + 3.0 * k * (1.0 - k)) * full);   // (the skin heaves slowly)
  p *= vec3(kr, ky, kr);   // (first a low round heap, then it climbs)
  float q = b.w * smoothstep(0.0, 0.5, t + 0.15); p += q * vec3(sin(p.y * 0.17 + uTime * 13.0) * 0.85, sin(p.x * 0.23 + p.z * 0.19 + uTime * 17.0) * 0.45, sin(p.y * 0.15 + uTime * 11.5 + 1.0) * 0.85);
  vec3 d = p - c.xyz; float l = length(d); shine = exp(-l * 0.115) * 1.3 + 0.16 * exp(-l * 0.035);
  return p + a.xyz - uCam;
}`;
  /* the haze in front of a spot, as air() in core.js has it, and finish(): here they are worked out for the corners only, which is enough for cloud and saves the dots a good deal */
  const HAZE = `
vec4 hazeAt(vec3 rp) {
  float d = length(rp); vec3 dir = rp / max(d, 0.001); float thin = abs(rp.y * uAir.y) < 0.001 ? 1.0 : (1.0 - exp(-rp.y * uAir.y)) / (rp.y * uAir.y), f = min(1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x * exp(-max(uCam.y - 48.0, 0.0) * uAir.y) * thin), uAir.w);
  dir = normalize(vec3(dir.x, max(dir.y, 0.03), dir.z)); float s = max(dot(dir, uSun), 0.0); vec3 c = mix(uHor, uZen, pow(max(smoothstep(0.0, 0.75, dir.y), 0.00001), 0.62)) + uSunCol * (0.020 * pow(max(s, 0.001), 6.0) + 0.055 * pow(max(s, 0.001), 48.0)) * (0.35 + 0.65 * exp(-dir.y * 3.0)); return vec4(c, f); }
vec3 done(vec3 c) { c *= uExpo; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0001, 1.0), vec3(1.0 / 2.2)); }`;
  /* light on cloud. n, v: normal and towards you; s: how much sunlight gets through to here; o: how open the place is (0 deep in a fold); den: in the hollow */
  const LIGHT = `
vec3 cloud(vec3 n, vec3 v, float s, float o, float den, float t) {
  float lu = dot(uSunCol, vec3(0.30, 0.50, 0.20)), nl = dot(n, uSun), front = clamp(nl * 0.62 + 0.38, 0.0, 1.0), to = max(-dot(v, uSun), 0.0), up = n.y * 0.5 + 0.5, nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 gold = uSunCol * 0.165 + lu * vec3(0.135, 0.088, 0.034), pale = uSunCol * 0.20 + lu * vec3(0.80, 0.68, 0.43), rose = uSunCol * vec3(0.085, 0.060, 0.150);
  gold *= mix(vec3(0.86, 0.68, 0.70), vec3(1.06), t); vec3 c = mix(rose, gold, front) * (front * s * (0.45 + 0.55 * o));                                                    // the sunny side: gold, and rose where the light only grazes it
  c += (mix(uHor * vec3(0.60, 0.68, 0.86), uZen * vec3(1.20, 0.72, 0.92) + uHor * 0.22, up) * (0.62 + 0.42 * t)) * ((0.16 + 0.84 * o) * (1.0 - 0.55 * front * s));   // the shade: rose below, violet above, deep in the folds
  float e = 1.0 - nv, e2 = e * e; c += pale * (e2 * (0.04 + 1.60 * to * to * to) * s * (0.3 + 0.7 * o));   // the bright rim against the sun
  c += gold * vec3(1.0, 0.55, 0.50) * (s * s * to * to * 0.42);                                                 // and light that comes through where it is thin
  float w = 1.0 - den; vec3 in_ = uSunCol * vec3(0.100, 0.130, 0.100) * (w * w * 1.1 + 0.16 + 0.22 * front) + uHor * vec3(0.24, 0.20, 0.30);   // in the hollow: warm near its mouth, dim at the back
  return mix(c, in_ * (0.35 + 1.0 * o) * (0.65 + 0.7 * up), min(den * 2.2, 1.0));
}`;
  let P1 = null, P2 = null, skin = null, puffs = null, pick = null, size = null, count = 0, tex = null, dat = null, turn = 0, slots = [], ready_ = false, any = false; const D = new Float32Array(SLOTS * 3 * 4), planes = new Float32Array(24);
  function programs() {
    P1 = SPK.program(WHERE + HAZE + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aL; out vec3 vRp, vN, vQ, vG; out vec4 vL, vH;
      void main() { int i = int(aP.w); vec4 a = texelFetch(uDat, ivec2(i, 0), 0), b = texelFetch(uDat, ivec2(i, 1), 0), c = texelFetch(uDat, ivec2(i, 2), 0); if (a.w <= 0.0) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
        vec3 p = aP.xyz / 256.0; float s; vN = aN.xyz; vQ = churn(p); vRp = place(p, aN.xyz, a, b, c, 1.0 - 0.6 * min(aL.z * 2.0, 1.0), s); vH = hazeAt(vRp); vG = b.rgb * s; vL = vec4(aL.xyz, clamp(p.y / c.w, 0.0, 1.0)); gl_Position = uVP * vec4(vRp, 1.0); }`,
    `precision highp sampler3D; uniform highp sampler3D uLump; in vec3 vRp, vN, vQ, vG; in vec4 vL, vH; out vec4 outColor;` + LIGHT + `
      void main() {
        vec4 a = texture(uLump, vQ), b = texture(uLump, vQ * 2.6 + 0.37); float d = length(vRp); vec3 v = -vRp / max(d, 0.001), m = normalize(vN);
        vec3 n = normalize(m + (a.xyz - 0.502) * 1.45 + (b.xyz - 0.502) * 0.62 + 0.00001); float fold = clamp(0.56 + 0.62 * a.a + 0.24 * b.a, 0.0, 1.15);
        vec3 c = cloud(n, v, vL.y, vL.x * fold, vL.z, vL.w); float e = 1.0 - max(dot(m, v), 0.0); c *= 1.0 / (1.0 + dot(vG, vec3(0.5))); c += vG * (0.55 + 0.45 * fold + 1.6 * e * e) ;
        outColor = vec4(finish(mix(c, vH.rgb, vH.a)), 1.0); }`);
    P2 = SPK.program(WHERE + HAZE + LIGHT + `uniform highp usampler2D uPick; uniform vec3 uRt, uUp;
      float lo(uint w) { return float(int(w << 16) >> 16); } float by(uint w, int s) { return float(int(w << (24 - s)) >> 24) / 127.0; } out vec2 vC; out vec3 vCol, vA;
      void main() { int id = int(gl_VertexID), k6 = id % 6, u = id / 6; ivec2 at = ivec2((u & 63) * 2, u >> 6); uvec4 e0 = texelFetch(uPick, at, 0); vec4 aS = uintBitsToFloat(texelFetch(uPick, at + ivec2(1, 0), 0));   // (six spots for each puff, fetched from a table: no instances)
        vec4 aP = vec4(lo(e0.x), float(int(e0.x) >> 16), lo(e0.y), float(int(e0.y) >> 16)), aL = vec4(uvec4(e0.w, e0.w >> 8, e0.w >> 16, e0.w >> 24) & 255u) / 255.0; vec3 aN = vec3(by(e0.z, 0), by(e0.z, 8), by(e0.z, 16));
        int i = int(aP.w); vec4 a = texelFetch(uDat, ivec2(i, 0), 0), b = texelFetch(uDat, ivec2(i, 1), 0), c = texelFetch(uDat, ivec2(i, 2), 0); gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vC = vec2(0.0); vCol = vec3(0.0); vA = vec3(0.0); if (a.w <= 0.0) return;
        vec3 p = aP.xyz / 256.0; float s, foot = aS.y; vec3 o = place(p, aN.xyz, a, b, c, 1.0 - foot, s); float d = length(o); vec3 v = -o / max(d, 0.001);
        float nv = dot(aN.xyz, v), e = foot > 0.5 ? 1.0 : (1.0 - smoothstep(0.10, 0.46, abs(nv - 0.06))) * (1.0 - aL.z); float g = smoothstep(0.0, 0.8, a.w); e *= smoothstep(3.0, 9.0, d) * (foot > 0.5 ? g : min(g * 4.0, 1.0)); g = 0.35 + 0.65 * g; if (e < 0.03) return;
        vec2 q = vec2(k6 == 1 || k6 == 2 || k6 == 4 ? 1.0 : -1.0, k6 == 2 || k6 == 4 || k6 == 5 ? 1.0 : -1.0); float z = aS.z * 6.283; vec2 w = foot > 0.5 ? q * vec2(aS.x, aS.x * 0.34) * g : mat2(cos(z), sin(z), -sin(z), cos(z)) * q * (aS.x * g * (0.55 + 0.45 * e));
        vec3 vRp = o + v * (foot > 0.5 ? 0.0 : aS.x * g * 0.55) + uRt * w.x + uUp * w.y; vC = q; vA = vec3(e, aS.z, foot); vCol = cloud(normalize(aN.xyz + v * 0.30), v, aL.y, aL.x, 0.0, clamp(p.y / c.w, 0.0, 1.0)) + b.rgb * s * 1.9; vec4 hz = hazeAt(vRp); vCol = done(mix(vCol, hz.rgb, hz.a)); gl_Position = uVP * vec4(vRp, 1.0); }`,
    `uniform sampler2D uNz; in vec2 vC; in vec3 vCol, vA; out vec4 outColor;
      void main() { float r = dot(vC, vC); float n = texture(uNz, vC * (vA.z > 0.5 ? vec2(0.16, 0.05) : vec2(0.11)) + vA.y * vec2(7.3, 3.1) + uTime * 0.0016).r; float k = clamp((1.0 - r) * 1.25 - (n - 0.28) * 1.5 * (0.25 + r), 0.0, 1.0), a = k * k * (3.0 - 2.0 * k) * vA.x * (vA.z > 0.5 ? 0.75 : 0.92);
        outColor = vec4(vCol * a, a); }`);
  }

  /* ---------- making them ---------- */
  let from = 0, to = 0, high = 0, none = null;
  const lay = size => { gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, size, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, size, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, size, 12); };
  const buffer = (kind, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
  const plain = (kind, w, h) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, null); return t; };   // (a table of numbers for the programs)
  /* one tower: its skin, and where its puffs sit */
  function one(T, s, sun) {
    const w = weave(T, sun), nv = w.n, A = new ArrayBuffer(nv * 16), S = new Int16Array(A), N = new Int8Array(A), U = new Uint8Array(A), sp = [], seen = new Set(), R = rng(T.seed + 500); let v = 0;
    for (let k = 0; k < w.n; k++, v++) { for (let j = 0; j < 3; j++) S[v * 8 + j] = clamp(Math.round(w.P[k * 3 + j] * 256), -32767, 32767); S[v * 8 + 3] = s; for (let j = 0; j < 3; j++) { N[v * 16 + 8 + j] = Math.round(w.Q[k * 6 + j] * 127); U[v * 16 + 12 + j] = Math.round(w.Q[k * 6 + 3 + j] * 255); } }
    const c = 4.1; for (let k = 0; k < w.n; k++) { const j = (k * 7919) % w.n, x = w.P[j * 3], y = w.P[j * 3 + 1], z = w.P[j * 3 + 2], cell = ((x + 99) / c | 0) + 64 * ((y + 9) / c | 0) + 4096 * ((z + 99) / c | 0); if (seen.has(cell) || y < 1) continue; seen.add(cell); sp.push([j, 2.7 + 2.1 * R(), 0, R()]); }
    for (let k = 0; k < 8; k++) { const a = k * 2.4, d = T.r * (0.30 + 0.62 * Math.sqrt(k / 8)); sp.push([-1, T.r * (0.62 + 0.30 * R()), 1, R(), Math.cos(a) * d, -1.6 + 2.0 * R(), Math.sin(a) * d]); }
    const X = new ArrayBuffer(sp.length * 32), XS = new Int16Array(X), XB = new Int8Array(X), XU = new Uint8Array(X), XF = new Float32Array(X), src = new Uint8Array(A);
    sp.forEach((q, k) => { if (q[0] >= 0) XU.set(src.subarray(q[0] * 16, q[0] * 16 + 16), k * 32); else { for (let j = 0; j < 3; j++) XS[k * 16 + j] = Math.round(q[4 + j] * 256); XS[k * 16 + 3] = s; XB[k * 32 + 9] = 40; XU[k * 32 + 12] = 170; XU[k * 32 + 13] = 60; } XF[k * 8 + 4] = q[1]; XF[k * 8 + 5] = q[2]; XF[k * 8 + 6] = q[3]; });
    return { key: keyOf(T), A, nv, I: w.I, den: T.den || null, n: sp.length, W: new Uint32Array(X), B: XB, F: XF, S: XS, from: 0, to: 0 };
  }
  /* all of them into one row */
  function join(made) {
    if (skin) { for (const b of skin.b) gl.deleteBuffer(b); gl.deleteVertexArray(skin.v); for (const t of puffs) gl.deleteTexture(t); }
    const nv = made.reduce((n, m) => n + m.nv, 0), A = new Uint8Array(nv * 16), I = new Uint32Array(made.reduce((n, m) => n + m.I.length, 0)); let at = 0, i = 0; for (const m of made) { A.set(new Uint8Array(m.A), at * 16); m.from = i; for (const q of m.I) I[i++] = q + at; m.to = i; at += m.nv; m.A = m.I = null; }
    slots = made; const np = made.reduce((n, m) => n + m.n, 0); high = Math.ceil(np / 64); pick = new Uint32Array(high * 512); size = new Float32Array(pick.buffer);
    const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = [buffer(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW)]; lay(16); b.push(buffer(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW)); gl.bindVertexArray(null); skin = { v, b };
    puffs = [0, 1, 2].map(() => plain(gl.RGBA32UI, 128, high)); none = none || gl.createVertexArray(); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.activeTexture(gl.TEXTURE0);
C.size = { spots: nv, triangles: I.length / 3, puffs: np, bytes: A.byteLength + I.byteLength + pick.byteLength * 3 + LUMP * LUMP * LUMP * 4 * 8 / 7 };
  }
  const sunset = () => SPK.v3.norm(SPK.sky.sun('sunset')), bake = list => { const sun = sunset(); join(list.map((T, s) => one(T, s, sun))); };
  /* the same as build(), in small steps (each well under a tenth of a second) for a chapter's prepare list: prepare: [...SPK.clouds4.steps, ...] */
  const made_ = []; C.steps = [() => { if (!ready_ && !P1) programs(); }, () => { if (!ready_ && !tex) tex = lumps(); }, ...TOWERS.map((T, s) => () => { if (!ready_ && !made_[s]) made_[s] = one(T, s, sunset()); }), () => {
    if (ready_) return; join(made_.slice()); made_.length = 0;
    dat = [0, 1, 2].map(() => plain(gl.RGBA32F, SLOTS, 3));
    gl.activeTexture(gl.TEXTURE0); ready_ = true; }];
  C.build = function () { if (ready_) return; const t0 = performance.now(); C.parts = C.steps.map(f => { const t = performance.now(); f(); return performance.now() - t; }); C.took = performance.now() - t0; };
  /* which towers stand there now. Any of TOWERS, or copies of them at other places; a tower of another shape (r, h, seed, hollow) has to be made first, which takes a moment: only behind the curtain */
  C.set = function (list) {
    if (!ready_) C.build(); list = (list || TOWERS).slice(0, SLOTS); const fit = () => { const used = new Set(); return list.every(T => { const k = keyOf(T), s = slots.findIndex((q, i) => q.key === k && !used.has(i)); if (s < 0) return false; used.add(s); T.slot = s; T.den = slots[s].den; return true; }); };
    if (!fit()) { bake(list); fit(); } C.list = list;
  };
  C.clear = function () { C.list = []; any = false; count = 0; };

  /* ---------- once a picture ---------- */
  /* the soft puffs are only wanted along the outline as it is seen from here: they are picked out by hand, so that the chip has little to do. Far away every second or third one will do, a little larger */
  function choose(s, x, y, z, step) {
    const N = s.B, P = s.S, F = s.F, W = s.W; for (let i = 0; i < s.n; i++) {
      const o = i * 8, foot = F[o + 5] > 0.5; if (!foot) { if (i % step) continue; const b = i * 32 + 8, p = i * 16, a = x - P[p] / 256, e = y - P[p + 1] / 256, f = z - P[p + 2] / 256, d = N[b] * a + N[b + 1] * e + N[b + 2] * f, l = 127 * 127 * (a * a + e * e + f * f); if (d > 0 ? d * d > 0.27 * l : d * d > 0.16 * l) continue; }
      const q = count * 8; for (let j = 0; j < 7; j++) pick[q + j] = W[o + j]; if (step > 1 && !foot) size[q + 4] = F[o + 4] * (step > 2 ? 1.45 : 1.25); count++;
    }
  }
  C.ready = function () {
    any = false; count = 0; if (C.cold()) { any = true; from = 0; to = slots[slots.length - 1].to; D.fill(0); pick.fill(0, 0, 8); count = 1; hand(); return; }   // (behind the curtain: once, with no size at all, so that the chip has everything ready before they rise)
    if (!ready_ || !C.shown || !C.list.length || !(C.k > 0)) return; D.fill(0); frustumPlanes(SPK.vp, planes); const c = SPK.cam; from = 1e9; to = 0;
    for (const T of C.list) {
      const s = T.slot, m = slots[s], x = T.at[0] - c[0], y = T.at[1] - c[1], z = T.at[2] - c[2], w = T.r * 1.6; if (!boxInFrustum(planes, x - w, y - 9, z - w, x + w, y + T.h * 1.08, z + w)) continue;
      any = true; from = Math.min(from, m.from); to = Math.max(to, m.to); choose(m, -x, -y, -z, x * x + z * z < 8100 ? 1 : x * x + z * z < 36000 ? 2 : 3); let o = s * 4; D[o] = T.at[0]; D[o + 1] = T.at[1]; D[o + 2] = T.at[2]; D[o + 3] = C.k; o += SLOTS * 4; const g = T.glow, q = g ? T.glowK === undefined ? 1 : T.glowK : 0; if (q > 0) { D[o] = g[0] * q; D[o + 1] = g[1] * q; D[o + 2] = g[2] * q; } D[o + 3] = T.shake || 0;
      o += SLOTS * 4; const a = T.glowAt || T.at; D[o] = a[0] - T.at[0]; D[o + 1] = a[1] - T.at[1]; D[o + 2] = a[2] - T.at[2]; D[o + 3] = T.h;
    }
    if (any) hand();
  };
  C.cold = () => ready_ && !!window.FLYTEST && window.FLYTEST.state === 'turn';
  function hand() {
    turn = (turn + 1) % 3; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, dat[turn]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SLOTS, 3, gl.RGBA, gl.FLOAT, D); gl.activeTexture(gl.TEXTURE0);
    if (count) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, puffs[turn]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, Math.ceil(count / 64), gl.RGBA_INTEGER, gl.UNSIGNED_INT, pick); gl.activeTexture(gl.TEXTURE0); }
  }
  function begin(P) { SPK.use(P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, tex); gl.uniform1i(P.u('uLump'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, dat[turn]); gl.uniform1i(P.u('uDat'), 2); gl.activeTexture(gl.TEXTURE0); }
  C.draw = function () { if (!any || SPK.pass === 'shadow') return; begin(P1); gl.bindVertexArray(skin.v); gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4); gl.bindVertexArray(null); };
  C.haze = function () {
    if (!any || !count) return; const m = SPK.vp, a = Math.hypot(m[0], m[4], m[8]) || 1, b = Math.hypot(m[1], m[5], m[9]) || 1; begin(P2); SPK.bindNoise(P2, 4); gl.uniform3f(P2.u('uRt'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(P2.u('uUp'), m[1] / b, m[5] / b, m[9] / b);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, puffs[turn]); gl.uniform1i(P2.u('uPick'), 3); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, count * 6); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  };

  /* ---------- for whoever flies there: simple round shapes, from the same numbers ---------- */
  const inDen = (T, x, y, z, more) => { const d = T.den; if (!T.hollow || !d) return false; x -= T.at[0] + d[0]; y -= T.at[1] + d[1]; z -= T.at[2] + d[2]; const a = x * d[3] + z * d[4], b = x * d[4] - z * d[3]; return a > -10 && a < 26 && Math.abs(b) < 8.5 + more && Math.abs(y) < 7.5 + more; };   // (the hollow and the way out of it)
  /* how far a place is inside a tower (blocks, below 0: outside), and the way out in O */
  const O = [0, 0, 0]; function deep(T, x, y, z) {
    const k = clamp(C.k, 0, 1), h = T.h * k * k * (3 - 2 * k); if (h < 2) return -99; x -= T.at[0]; y -= T.at[1]; z -= T.at[2]; const t = clamp(y / h, 0, 1); axis(T, t, ax); const R = T.r * Math.min(wide(t, T.seed) * 1.1, 1.05) * k, dx = x - ax[0], dz = z - ax[1], d = Math.hypot(dx, dz), side = R - d, top = h - y, cap = Math.min(R, h * 0.4);
    if (top < cap) { const v = y - (h - cap), l = Math.hypot(d * cap / R, v) || 1; O[0] = dx / l * cap / R; O[1] = v / l; O[2] = dz / l * cap / R; const m = Math.hypot(O[0], O[1], O[2]) || 1; O[0] /= m; O[1] /= m; O[2] /= m; return cap - l; }   // (the round head)
    if (y < 0 || (y < 6 && y < side)) { O[0] = O[2] = 0; O[1] = -1; return y < 0 && side < 0 ? -Math.hypot(y, side) : y; } O[1] = 0; if (d < 0.01) { O[0] = 1; O[2] = 0; } else { O[0] = dx / d; O[2] = dz / d; } return side;
  }
  C.inside = function (x, y, z) { let m = 0; if (!C.shown) return 0; for (const T of C.list) { if (Math.abs(x - T.at[0]) > T.r * 1.6 || Math.abs(z - T.at[2]) > T.r * 1.6 || inDen(T, x, y, z, 0)) continue; m = Math.max(m, clamp(deep(T, x, y, z) / 6, 0, 1)); } return m; };
  C.push = function (x, y, z, r, out) {
    if (C.shown) for (const T of C.list) { const w = T.r * 1.6 + r; if (Math.abs(x - T.at[0]) > w || Math.abs(z - T.at[2]) > w || inDen(T, x, y, z, -Math.min(r, 3))) continue; const d = deep(T, x, y, z) + r; if (d > 0) { out[0] = O[0] * d; out[1] = O[1] * d; out[2] = O[2] * d; return true; } }
    out[0] = out[1] = out[2] = 0; return false;
  };
  /* the middle of a tower's hollow in the world, and which way one looks out of it */
  C.den = T => T && T.den ? { at: [T.at[0] + T.den[0], T.at[1] + T.den[1], T.at[2] + T.den[2]], yaw: T.hollow.yaw } : null;
})();

/* ===== Chapter 4, the long way. Nobody can tell who is who: in disguise you belong to both armies (and both tell the same story), behind the masks are friends, and in the dance nobody knows any more who is red and who is blue.
   Here are the two acts between the parts of m4.js ('row': in disguise; 'dance': the dance of the sky), and new tricks for the two captains: gates of dragons, five masks, round and round a cloud, and at last it is your turn to say BOO ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, acts = SPK.acts, ch = SPK.chapters[4], M = ch.T, X = M.X, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, GIFTS, VOICE, steer, pilot, put } = kit, I = fly.input, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, pick = l => l[Math.floor(Math.random() * l.length)], num = v => typeof v === 'number' && Number.isFinite(v);
  let stamp = -1; const none = () => {}, NOSIGN = { show: none, band: none }, sg = () => { const s = SPK.signs4; if (!s) return NOSIGN; if (S.t !== stamp) { stamp = S.t; if (s.clear) s.clear(); } return s; }, dr = () => SPK.drums4 || { at: none, play: none, now: () => -1, lag: () => 0 }, sky = () => SPK.clouds4 || null;
  const RED = [1.0, 0.16, 0.06], BLUE = [0.12, 0.42, 1.0], GOLD = [1.0, 0.74, 0.28], VIOLET = [0.62, 0.30, 1.0], WHITE = [1, 0.96, 0.86], HUE = { up: [1.0, 0.72, 0.16], down: [0.16, 0.62, 1.0], left: [0.30, 0.95, 0.38], right: [1.0, 0.40, 0.72], roll: [0.72, 0.42, 1.0], fire: [1.0, 0.36, 0.08] };
  acts.about[4] = { at: [2, 3], feat: ['boo', 'Say BOO at the right time'], brave: ['drum', 'Dance twelve beats in a row'] };

  /* ---------- flying on rails: a place F that flies along a smooth way; your dragon is somewhere beside it, where the act wants it. (The sums of fly.js go on underneath, and are overruled here at the end of every step) ---------- */
  const F = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, s: 0, v: 16, way: null, turn: 0, lift: 0, fresh: true }, A = [0, 0, 0], B = [0, 0, 0], P = [0, 0, 0], Q = [0, 0, 0];
  function run(dt, v) { F.v = ease(F.v, v, 1.5, dt); F.s += F.v * dt; M.on(F.way, F.s, A); M.on(F.way, F.s + 9, B); F.x = A[0]; F.z = A[2]; const y = Math.max(A[1], fly.tops(A[0], A[2]) + 14, fly.tops(B[0], B[2]) + 14) + (F.lift || 0); F.y = F.fresh ? y : ease(F.y, y, F.lift ? 3 : 1.6, dt); const yaw = Math.atan2(A[0] - B[0], A[2] - B[2]), was = F.yaw; F.yaw = F.fresh ? yaw : F.yaw + turnTo(F.yaw, yaw) * (1 - Math.exp(-2.2 * dt)); F.turn = F.fresh ? 0 : ease(F.turn, -turnTo(was, F.yaw) / Math.max(dt, 0.001), 3, dt); F.fresh = false; }
  /* two children fly beside each other only if both iPads have F at the same place: the guest's follows the host's (s: where that one is on its way now) */
  function follow(s) { if (!num(s)) return; const e = s - F.s; if (Math.abs(e) > 22) { F.s = s; F.fresh = true; fly.cam.snap = true; } else F.s += clamp(e, -0.3, 0.3); }
  const r2 = v => Math.round(v * 100) / 100, ago = c => (kit.mate ? clamp(S.t - c - kit.mate.g.to, 0, 1) + 0.03 : 0);   // (ago: how old a message is, about)
  /* a place beside F: sideways, up, forwards */
  const at = (sd, up, fw, o) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); o[0] = F.x + c * sd - s * fw; o[1] = F.y + up; o[2] = F.z - s * sd - c * fw; return o; };
  const R = { sd: 0, up: 0, vs: 0, vu: 0 };   // (your own place beside F, and how fast it changes: from that follows how your dragon lies in the air)
  function ride(sd, up, fw, dt, o) {
    const k = Math.max(dt, 0.001); R.vs = ease(R.vs, clamp((sd - R.sd) / k, -30, 30), 9, dt); R.vu = ease(R.vu, clamp((up - R.up) / k, -30, 30), 9, dt); R.sd = sd; R.up = up; at(sd, up, fw, P); S.mode = 'fly'; S.x = P[0]; S.y = Math.max(P[1], fly.floor(P[0], P[2]) + 1.2); S.z = P[2];
    S.turn = clamp(F.turn + R.vs * 0.05, -1.1, 1.1); S.yaw = F.yaw - clamp(R.vs * 0.012, -0.3, 0.3); S.pitch = clamp(F.pitch + Math.atan2(R.vu, F.v + 6) * 0.8, -0.8, 0.8) + (o && o.pitch || 0); S.roll = -F.turn * 0.6 - clamp(R.vs * 0.045, -0.9, 0.9) + (o && o.roll || 0); S.speed = F.v; S.slow = S.lift = S.brake = S.park = S.admire = S.windy = S.dip = 0; S.hang = false; S.fold = 0; S.legs = 1; S.glide = ease(S.glide, R.vu > 2 ? 0 : 0.35, 3, dt); if (o && o.flap !== undefined) { S.flap = o.flap; S.glide = 0.12; } fly.anchor = fly.stage = null; fly.shape();
  }
  /* one press on Flap is a roll here (elsewhere it takes two) */
  let flapped = false, powered = false; const press = { flap: false, power: false }; function buttons() { press.flap = I.flap && !flapped; press.power = I.power && !powered; flapped = I.flap; powered = I.power; if (press.flap && !S.whirl) S.whirl = I.x < 0 ? -0.001 : 0.001; }
  /* somebody of the computer's who flies on the rails as well: Bramble and Thud, the two grumpy guards of chapter 2. They guarded side by side; now one is red and the other one blue */
  function guard(name) { const k = name === 'Bramble', d = kit.add({ tribe: k ? 'mud' : 'night', light: 1, ribbon: k ? 'red' : 'blue' }), p = pilot(F.x, F.y, F.z, F.yaw); put(d, p, 1); return { name, d, p, sd: 0, up: 0, vs: 0, vu: 0, spin: 0, blow: 0, mood: 'cross', size: k ? 1.2 : 1.05, asleep: 0, at: [F.x, F.y, F.z] }; }
  function fly_(g, sd, up, fw, dt, flap) {
    const p = g.p, k = Math.max(dt, 0.001); g.vs = ease(g.vs, clamp((sd - g.sd) / k, -30, 30), 8, dt); g.vu = ease(g.vu, clamp((up - g.up) / k, -30, 30), 8, dt); g.sd = sd; g.up = up; at(sd, up, fw, Q); p.x = g.at[0] = Q[0]; p.y = g.at[1] = Q[1]; p.z = g.at[2] = Q[2]; p.yaw = F.yaw - clamp(g.vs * 0.012, -0.3, 0.3); p.pitch = clamp(Math.atan2(g.vu, F.v + 6) * 0.8, -0.7, 0.7); p.roll = -F.turn * 0.6 - clamp(g.vs * 0.045, -0.9, 0.9); p.turn = clamp(F.turn, -1, 1); p.t += dt; p.legs = 1; p.fold = 0; p.glide = 0.15; p.flap = flap === undefined ? (p.flap + dt * 1.0) % 1 : flap;
    if (g.spin > 0) { g.spin += dt / 0.85; if (g.spin >= 1) g.spin = 0; } p.spin = TAU * sst(0, 1, g.spin); g.blow = Math.max(0, g.blow - dt); p.jaw = Math.max(M.lips(g, g.name, dt), g.blow > 0 ? 0.9 : 0); put(g.d, p, g.size); g.d.pose.mood = g.mood; g.d.pose.moodK = 1; g.d.warm = ease(g.d.warm || 0, g.blow > 0 ? 1 : 0, 8, dt);
    if (g.blow > 0) { const m = dragon.spot(g.d, 'mouth'); fx.stream('fire', m.p, m.f, null, dt, Math.min(1, g.blow * 3), g); }
  }
  /* your friend flies behind you to the right, and does whatever you did last: also the wrong thing, and proudly */
  const ape = { m: '', t: 9 }; function mimic(kind) { ape.m = kind; ape.t = -0.25; }
  function buddy(dt, sd, up, fw, flap) { const f = M.pal; if (!f) return; const p = f.p, o = hop(ape.m, (ape.t += dt) / 0.85); at(sd + o.sd, up + o.up + 0.8 * Math.sin(S.t * 1.1), fw, Q); const e = 1 - Math.exp(-(f.near = Math.min(12, (f.near || 1) + dt * 5)) * dt); p.x += (Q[0] - p.x) * e; p.y += (Q[1] - p.y) * e; p.z += (Q[2] - p.z) * e; if (hyp(p.x - Q[0], p.z - Q[2]) > 60) { p.x = Q[0]; p.y = Q[1]; p.z = Q[2]; } p.yaw = F.yaw; p.pitch = ease(p.pitch, o.pitch, 10, dt); p.roll = ease(p.roll, -F.turn * 0.6 + o.roll, 10, dt); p.spin = o.spin; p.turn = 0; p.t += dt; p.legs = 1; p.fold = 0; p.glide = 0.1; p.flap = flap === undefined ? (p.flap + dt) % 1 : flap; const blow = ape.m === 'fire' && ape.t > 0 && ape.t < 0.8; p.jaw = Math.max(M.lips(f, f.name, dt), blow ? 1 : 0); put(f.d, p, 1); f.d.shown = true; f.d.pose.mood = 'happy'; f.d.pose.moodK = 1; if (blow) { const m = dragon.spot(f.d, 'mouth'); fx.stream(f.d.tribe === 'rain' ? 'venom' : 'fire', m.p, m.f, null, dt, 1, f); } }
  /* one step of the dance, as a place beside the way. u: 0..1 */
  const H = { sd: 0, up: 0, pitch: 0, roll: 0, spin: 0 }; function hop(kind, u) { H.sd = H.up = H.pitch = H.roll = H.spin = 0; if (!(u > 0 && u < 1)) return H; const b = Math.sin(PI * Math.pow(u, 0.8)), c = Math.cos(PI * u); if (kind === 'up') { H.up = 6.5 * b; H.pitch = 0.55 * c * b + 0.25 * b; } else if (kind === 'down') { H.up = -6 * b; H.pitch = -0.6 * c * b - 0.2 * b; } else if (kind === 'left') { H.sd = -8 * b; H.roll = 0.85 * b; } else if (kind === 'right') { H.sd = 8 * b; H.roll = -0.85 * b; } else if (kind === 'roll') { H.spin = TAU * sst(0, 1, u); H.up = 1.5 * b; } else if (kind === 'fire') H.pitch = 0.4 * b; return H; }
  /* the stick shows the way, or a button pulses. (No arrow: what is meant flies in front of you) */
  const ARROW = [0, 0, 0], nudge = k => { if (kit.nudge) kit.nudge(k); }; function point(kind) { nudge(kind); const ui = kit.ui; ui.pulse('power', kind === 'fire'); ui.pulse('flap', kind === 'roll'); ui.arrow(null); }
  /* rule one: for four seconds nothing helps, then a soft push. (X.idle: how long the thumb has been off the stick, counted anew for every new goal: m4.js) */
  const soft = () => (kit.hint ? 1 : sst(4, 5.5, X.idle || 0));

  /* a scarf round your neck. (Whoever wears one of its own gets it back) */
  let own; const tie = c => { if (own === undefined) own = SPK.me.ribbon || null; SPK.me.ribbon = c; }, untie = () => { if (own !== undefined) { SPK.me.ribbon = own; own = undefined; } };
  const OUT = [0, 0, 0], steady = [0, 0, 0], look0 = fly.look; let view = null;   // (view: an act looks at things in its own way: view(camera, aspect))
  /* (never pushed past your own dragon: when you come out of the hollow, the way out of the cloud leads the camera in front of you) */
  const past = p => (S.x - p[0]) * (S.x - p[0] - OUT[0]) + (S.z - p[2]) * (S.z - p[2] - OUT[2]) > 81;
  fly.look = function (dt, a) { const c = look0(dt, a); const q = SPK.story.which === 4 && sky(); if (q && q.k > 0.2 && q.built && q.push && S.mode === 'fly' && !view && q.push(c.pos[0], c.pos[1], c.pos[2], 8, OUT) && past(c.pos)) { T.eye = ease(T.eye || 0, 1, 9, dt); T.eo[0] = OUT[0]; T.eo[2] = OUT[2]; } else T.eye = ease(T.eye || 0, 0, 3, dt); if (T.eye > 0.01 && !view) { c.pos[0] += T.eo[0] * T.eye; c.pos[2] += T.eo[2] * T.eye; } if (SPK.story.which === 4 && kit.phase_ === 'chase' && !view && !acts.now && S.mode === 'fly') for (const o of M.caps.concat(M.pal || [])) { const d = hyp(o.p.x - c.pos[0], o.p.y - c.pos[1], o.p.z - c.pos[2]); if (d < 12) c.pos[1] += (12 - d) * 0.9; }   /* (nobody's back fills the picture) */ return view && S.mode === 'fly' ? view(c, a || 1.44, dt) || c : c; };

  /* ================================================= act 1: in disguise ================================================= */
  /* one row flies high towards the evening sun, the other one low over the glittering water */
  const WAYS = [M.pave([[30, 66, -4], [28, 82, 44], [14, 95, 104], [-20, 99, 160], [-66, 97, 176], [-104, 94, 132], [-98, 90, 70], [-50, 82, 20]]), M.pave([[24, 52, 60], [44, 47, 118], [70, 45, 176], [112, 47, 214], [162, 48, 204], [186, 48, 150], [178, 50, 92], [140, 54, 40], [70, 56, 18]])];
  const UP = 10, SIDE = 14;
  /* what is ordered when: [second, sign, where the row is then: sideways, up] */
  const ORDERS = [[[[3.6, 'up', 0, UP], [7.0, 'down', 0, -5], [10.8, 'left', -SIDE, 0], [14.0, 'right', SIDE, 0], [17.4, 'roll', 0, 0]], [[3.2, 'up', 0, UP], [5.4, 'down', 0, -7], [7.8, '', 0, -7], [9.6, 'left', -SIDE, 0], [11.0, 'right', SIDE, 0], [13.2, 'up', 0, UP], [15.4, 'roll', 0, 0], [17.4, 'down', 0, -6]]],
    [[[2.6, 'right', SIDE, 0], [5.4, 'left', -4, 4]], [[2.2, 'left', -SIDE, 0], [4.0, 'up', 0, UP], [5.8, 'right', SIDE, 0], [7.4, 'roll', 0, 2]]]];
  const row = { id: 'row' }; let W = null;
  function newRow(side) {
    const w = W; w.side = side; w.t = 0; w.i = -1; w.o = [0, 0]; w.g = [0, 0]; w.slip = 0; w.fell = 0; w.sleep = 0; w.woke = false; w.owe = 0; w.again = 0; w.said = {}; w.ring = 0; F.way = WAYS[side]; F.s = 0; F.fresh = true; F.v = 16; run(0.001, 16);
    fly_(side ? w.thud : w.bram, 0, 3.5, 20, 0.001); if (w.a) SPK.army.remove(w.a); w.dance = { at: [F.x, F.y, F.z], yaw: F.yaw, pitch: 0, form: 'vee', side: 0, spread: 1, turn: 0, hole: 12, k: 1, ahead: 5, fan: -1.7, part: kit.mate ? 7 : 2, beat: 0, clock: 0, gap: -1, gates: [], moves: slots() }; w.a = SPK.army.add({ n: 14, side, at: [F.x, F.y, F.z], r: 20, mood: 'dance', dance: w.dance }); w.a.dance = w.dance; w.lead = side ? w.thud : w.bram; w.bram.d.shown = !side; w.thud.d.shown = !!side; w.ox = w.sx = kit.mate ? (two.host ? -7 : 7) : 0; w.oy = 0; R.sd = w.ox; R.up = 0; if (SPK.army.snap) { w.dance.at[1] = F.y; SPK.army.snap(w.a); } view = rowView; tie(side ? 'blue' : 'red'); if (!side) w.oy = -2;
    fx.burst('poof', [S.x, S.y + 2, S.z], { size: 1.2, n: 9, color: side ? BLUE : RED }); dr().play('tie', 1);
  }
  const slots = () => [0, 1, 2, 3, 4, 5].map(() => ({ kind: '', at: -99, dur: 0.85, wave: 0.6, share: 1, amp: 1 }));
  /* everybody of an army does this, from the middle outwards */
  function wave(d, kind, when, w, share, dur) { let b = d.moves[0]; for (const m of d.moves) if (m.at < b.at) b = m; b.kind = kind; b.at = when; b.dur = dur || 0.85; b.wave = w; b.share = share === undefined ? 1 : share; b.amp = 1; }
  row.start = function () { W = { t: 0, side: 0, bram: guard('Bramble'), thud: guard('Thud'), a: null, st: 'fly', shown: 0, seen: 0 }; if (M.pal) M.pal.near = 1; M.music('sneak'); view = null; flapped = powered = true; newRow(0); kit.ui.marks(null); for (const c of M.caps) c.d.shown = false; const q = M.pal; if (q) M.say(q.name, 'Put this on! Now you are red.', 2.6, true); };
  row.stop = function () { const w = W; if (!w) return; W = null; view = null; if (w.a) SPK.army.remove(w.a); if (w.b) SPK.army.remove(w.b); kit.leave(w.bram.d); kit.leave(w.thud.d); untie(); for (const c of M.caps) c.d.shown = true; point(''); S.whirl = 0; };
  row.share = () => (W ? [W.side, W.st === 'fly' ? 0 : 1, r2(W.t), r2(F.s)] : null);
  row.heard = (w, c) => { if (!W || two.host || !Array.isArray(w) || !w.every(num) || W.st !== 'fly') return; if (w[0] > W.side && w[1] === 0) { change(true); return; } if (w[0] === W.side && w[1] === 0) { if (Math.abs(w[2] - W.t) < 6) follow(w[3] + F.v * ago(c)); const e = w[2] - W.t; if (Math.abs(e) > 0.15 && Math.abs(e) < 4 && !W.again) W.t += clamp(e, 0, 0.02); } };
  const once = (k, who, text, secs) => { if (!W.said[k]) { W.said[k] = 1; M.say(who, text, secs || 2.4); return true; } return false; };
  row.step = function (dt) {
    M.chat(dt); sg(); const w = W; if (!w || w.st !== 'fly') return; { const n = w.kind && !w.got && !kit.brave && w.t - w.at > 1.8 && w.real < 8; if (!n) w.t += dt; } w.real = (w.real || 0) + dt; buttons(); const t = w.t,   /* (easy: the next order waits until you are in your place) */ side = w.side, brave = kit.brave, list = ORDERS[side][brave ? 1 : 0], g = w.lead, d = w.dance; run(dt, side ? 17 : 16);
    /* the orders. (In the red row the sign and the word come first; Thud does it, and says it afterwards) */
    const n = list[w.i + 1]; if (n && t >= n[0]) { w.i++; w.at = t; w.kind = n[1]; w.real = w.still = w.got = w.hand = 0; if (n[1]) { w.g = [n[2], n[3]]; w.want = n[1] === 'roll' ? (brave ? 2.6 : 5.5) : 0; if (n[1] === 'roll') { g.spin = 0.001; wave(d, 'roll', S.t + 0.35, 1.2); } if (!side) { sound.play('grunt', { n: 0, at: g.at }); M.say('Bramble', { up: 'UP!', down: 'DOWN!', left: 'LEFT!', right: 'RIGHT!', roll: 'ROLL!' }[n[1]], 1.2, true); } else w.owe = 1.2; } else { g.up += 0; w.trick = 0.7; M.say('Bramble', 'Up! ... Ha! Not yet.', 2, true); } }
    if (w.owe > 0 && (w.owe -= dt) <= 0) M.say('Thud', { up: 'Up.', down: 'Down.', left: 'Left.', right: 'Right.', roll: 'And roll.' }[w.kind], 1.4);
    if (side) sleepy(dt); const lead = Math.min(1, (t - (w.at || 0)) / 0.5), k = 1 - Math.exp(-2.6 * dt); w.trick = Math.max(0, (w.trick || 0) - dt); const oops = !side && !brave && w.kind === 'left' && t - w.at < 1.5; if (!side && !brave && w.kind === 'left' && t - w.at > 1.4 && !w.said.left) { once('left', 'Bramble', 'Oops! That was RIGHT!', 1.8); g.mood = 'surprised'; } if (w.kind !== 'left') g.mood = side ? g.mood : 'cross'; w.lx = ease(w.lx || 0, oops ? SIDE : w.g[0], oops ? 3.4 : 4.2, dt); w.ly = ease(w.ly || 0, w.g[1] + (w.trick > 0.3 ? 5 : 0), 3.4, dt); const late = lead < 1 ? 0 : k; w.o[0] += (w.g[0] - w.o[0]) * late; w.o[1] += (w.g[1] - w.o[1]) * late;
    d.at[0] = at(w.o[0], w.o[1], 0, A)[0]; d.at[1] = A[1]; d.at[2] = A[2]; d.yaw = F.yaw; d.clock = S.t; d.beat = S.t / 0.433 % 1; d.k = Math.min(1, d.k + dt / 2.5); fly_(g, w.lx, w.ly + 3.5 + 0.5 * Math.sin(S.t), 20, dt);
    /* your own place: the stick moves you, and the row draws you along (much on the easy way, hardly on the brave one) */
    const push = hyp(I.x, I.y); w.still = push > 0.12 ? 0 : (w.still || 0) + dt; if (push > 0.3) w.hand = 1; const pull = brave ? 0.25 : push > 0.12 || !(w.err > 5) ? 0.9 : kit.hint ? 2.4 : 2.4 * sst(4, 5.2, w.still), gx = w.sx + w.o[0], gy = w.o[1]; w.ox += (I.x * 24 + (gx - w.ox) * pull) * dt; w.oy += (I.y * 21 + (gy - w.oy) * pull) * dt; w.ox = clamp(w.ox, -36, 36); w.oy = clamp(w.oy, F.y > 60 ? -20 : -14, 24); ride(w.ox, w.oy, 0, dt); buddy(dt, w.ox + (kit.mate ? 0 : 13.5), w.oy - 3, 4);
    const err = hyp(gx - w.ox, gy - w.oy), far = brave ? 7 : 9.5; w.err = err; if (w.kind && !w.got && t - w.at > 0.5 && (w.kind === 'roll' ? w.want <= 0 : hyp(w.sx + w.g[0] - w.ox, w.g[1] - w.oy) < 5)) { w.got = 1; if (w.hand && w.kind !== 'roll') { dr().play('good' + Math.min(7, w.i), 0.8); fx.burst('star', [S.x, S.y + 2, S.z], { size: 0.8, n: 5 }); } } w.ring = ease(w.ring, sst(1.5, 5, err), 6, dt); at(gx, gy + 1.8, 1.5, P); const col = side ? BLUE : RED; if (!w.fell) { sg().show('ring', P, 6.6, err < 5 ? GOLD : col, 0.35 + 0.75 * w.ring); fx.glow(P, 3, col, 0.2 * w.ring); }
    if (press.flap) { w.want = 0; mimic('roll'); if (w.kind === 'roll' && t - w.at < 3) { dr().play('gold', 0.8); fx.burst('star', [S.x, S.y + 2, S.z], { size: 0.8, n: 5 }); } }
    if (w.want > 0 && (w.want -= dt) <= 0) { if (brave) w.slip = 1; else { S.whirl = 0.001; mimic('roll'); } }
    /* the sign of light beside the leader, and beside you until you are there */
    const since = t - (w.at === undefined ? 99 : w.at); if (w.kind && since < 2.4 && !(brave) && (!side || since > 0.5)) { const c = HUE[w.kind], b = 1 + 0.12 * Math.sin(S.t * 14.5); at(oops ? w.g[0] : w.lx, w.ly + 9.5, 19, P); sg().show('fill', P, 3.9, c, 0.7); sg().show(w.kind, P, 3.0 * b, c, 1.2 * sst(2.4, 1.9, since)); }
    if (w.sleep > 0 && !w.woke) { point(w.sleep > 2 ? 'fire' : ''); } else if (w.kind === 'roll' && w.want > 0 && since > 0.3) point('roll'); else { kit.ui.pulse('power', false); kit.ui.pulse('flap', false); at(gx, gy, 24, ARROW); ARROW[1] = S.y - 3 + (gy - w.oy) * 2.2; kit.ui.arrow(ARROW); nudge(err < 5.5 || (w.real < 4 && (w.i > 0 || side)) ? '' : Math.abs(gx - w.ox) > Math.abs(gy - w.oy) ? (gx > w.ox ? 'right' : 'left') : gy > w.oy ? 'up' : 'down'); }
    /* the ribbon */
    if (w.fell > 0) { w.fell -= dt; g.p.look = 1.6; if (w.fell <= 0) { tie(side ? 'blue' : 'red'); dr().play('tie', 1); fx.burst('poof', [S.x, S.y + 2.4, S.z], { size: 0.8, n: 6, color: col }); w.slip = -0.6; if (brave && w.again < 3 && w.i >= 0) { w.again++; w.t = list[w.i][0] - 1; w.i--; w.kind = ''; } } }
    else { const was = w.slip; w.slip = clamp(w.slip + (err > far && t > 3 ? dt / (brave ? 1.1 : 4.8) : -dt), -1, 1); if (was < 0.35 && w.slip >= 0.35) dr().play('slip', 0.7); if (w.slip > 0.3) { at(w.ox, w.oy + 6, 1, P); sg().show('ribbon', P, 1.7, col, 0.7 + 0.5 * Math.sin(S.t * 18)); } if (w.slip >= 1) { w.fell = brave ? 1.9 : 1.3; w.slips = (w.slips || 0) + 1; SPK.me.ribbon = null; dr().play('slip', 1); if (w.a) w.a.gasp = 1; M.say(g.name, brave ? 'YOU again? Back in the row!' : 'Psst! Your ribbon!', 2, true); fly.cam.shake = 0.3; } }
    /* and they tell what happened: both the very same story */
    if (!side) { if (t > 8) once('a', 'Bramble', 'It was dark. It was cold.', 2.6); if (t > 15.4) once('b', 'Bramble', 'And THEY say it was us!', 2.4); if (t > 20.4) change(); }
    else { if (t > 0.5) once('0', 'Thud', 'Do as I did. Yawn.', 2.2); if (t > 7.6) once('a', 'Thud', 'It was dark. It was cold.', 2.6); if (t > 10.2) once('b', 'Thud', 'And THEY say it was us!', 2.4); if (t > 12.6) { if (M.pal) once('c', M.pal.name, 'But that is the SAME story!', 2.6); else once('c', null, 'But that is the SAME story!', 2.6); } if (w.woke && t - w.woke > 3.2) clash(); }
  };
  /* seen from further back than usual, and calmly: the arms of the row to the left and right, whoever leads in the middle, and your own place in it */
  function rowView(c, a, dt) { const w = W; if (!w || w.st !== 'fly') { view = null; return c; } const f = Math.max(1, Math.pow(1.35 / a, 0.75)); w.vx = ease(w.vx || 0, w.ox * 0.62, 3, dt); w.vy = ease(w.vy || 0, w.oy * 0.85, 3, dt); at(w.vx * 0.9, w.vy + 6.4, -19.5 * f, P); at(w.vx * 0.7, w.vy + 4.2, 26, Q); for (let i = 0; i < 3; i++) { c.pos[i] = P[i]; c.at[i] = Q[i]; } c.pos[1] = Math.max(c.pos[1], fly.floor(P[0], P[2]) + 1.6); c.fov = 54 * Math.min(1.3, Math.pow(f, 0.6)); c.roll = -F.turn * 0.12; return c; }
  /* Thud falls asleep, and the whole row sinks with him, lower and lower, until somebody makes a noise (or the water is wet) */
  function sleepy(dt) {
    const w = W, g = w.thud; if (w.t < 13.6 || w.woke) { g.asleep = 0; g.mood = w.woke ? 'surprised' : 'sleepy'; if (w.woke && w.t - w.woke < 1.5) { point(''); } return; } if (!w.sleep) { M.say('Thud', 'Zzz ... zzz ...', 2.4, true); sound.play('snore', { n: 1, at: g.at }); } w.sleep += dt; g.mood = 'asleep'; const low = Math.min(-3, fly.sea + 3.2 - F.y); w.g = [0, low * sst(0, 5, w.sleep)]; w.kind = ''; if (Math.floor(w.sleep / 1.6) !== Math.floor((w.sleep - dt) / 1.6)) { at(w.lx + 2, w.ly + 6, 11, P); sg().show('dots', P, 2, WHITE, 1); sound.play('snore', { n: 1, at: g.at }); }
    if (w.sleep > 2.2 && Math.floor(S.t * 5) !== Math.floor((S.t - dt) * 5)) for (const sd of [-9, 0, 9]) { at(sd + w.o[0], 0, 6 - Math.abs(sd), P); P[1] = fly.sea + 0.3; fx.burst('splash', P, { size: 1.5, n: 7 }); } if (w.sleep > 2.2) once('z', M.pal ? M.pal.name : null, 'He sleeps! Wake him! Breathe!', 2.2);
    const m = kit.mate && kit.mate.n, loud = w.sleep > 1.2 && (S.breath > 0.2 || (m && m.seen && m.breath > 0.3)); if (loud || w.sleep > 8.5) { w.woke = w.t; w.kind = 'up'; w.at = w.t; w.g = [0, 15]; g.spin = 0.001; if (!loud) { at(w.lx, 0, 13, P); P[1] = fly.sea + 0.3; fx.burst('splash', P, { size: 4, n: 34 }); sound.play('splash', { at: P }); } M.say('Thud', !loud ? 'WET! Up! UP! UP!' : { fire: 'HOT! Up! UP! UP!', frost: 'Brrr! COLD! Up! UP!', venom: 'Eww! Sticky! Up! UP!', flash: 'Ooh! BRIGHT! Up! UP!' }[GIFTS[S.breath > 0.2 || !kit.mate ? S.tribe : kit.mate.tribe][0]], 2.2, true); sound.play('hey', { n: 1, at: g.at }); wave(w.dance, 'roll', S.t + 0.2, 0.8); fly.cam.shake = 0.5; dr().play('boo', 0.7); }
  }
  const front = (r, up, sd) => a => { const f = Math.max(1, Math.pow(1.35 / a, 0.7)), fx_ = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), sx = Math.cos(S.yaw), sz = -Math.sin(S.yaw); return { pos: [S.x + fx_ * r * f + sx * sd, S.y + up, S.z + fz * r * f + sz * sd], at: [S.x - fx_ * 1, S.y + 2.4, S.z - fz * 1], fov: 44, roll: 0 }; };
  const hang = (sd, up, fw, yaw, dt) => { at(sd, up, fw, P); S.mode = 'film'; S.x = P[0]; S.y = P[1] + 0.3 * Math.sin(S.t * 1.4); S.z = P[2]; S.yaw = yaw; S.pitch = 0.05; S.roll = ease(S.roll, 0.05 * Math.sin(S.t), 5, dt); S.turn = S.speed = S.lift = S.brake = S.park = S.slow = 0; S.glide = 0; S.fold = 0; S.legs = 1; S.beat = 1; S.aim = null; S.near = false; };
  /* the ribbon changes its colour */
  function change(told) {
    const w = W; if (w.st !== 'fly') return; w.st = 'film'; let done_ = false; const swap = () => { if (done_) return; done_ = true; tie('blue'); fx.burst('poof', [S.x, S.y + 3, S.z], { size: 1.5, n: 12, color: BLUE }); dr().play('tie', 1); }; point(''); S.whirl = 0; w.bram.d.shown = false; w.a.shown = false; const pal = M.pal;
    M.film([{ secs: 3.2, lamp: 4, step(t, dt) { run(dt, 12); hang(0, 6, 0, F.yaw, dt); M.feel(t > 1.3 ? 'happy' : 'surprised'); S.aimYaw = 0; if (pal) { buddy(dt, 8, 7, -1); } if (t > 1.3) swap(); }, say: [[0.2, pal ? pal.name : '', 'Quick! Now you are blue.']], cam: (t, u, a) => front(11.5 - 1.5 * u, 3.4, 3)(a) }], () => { swap(); M.feel(); if (W !== w) { S.mode = 'fly'; return; } w.st = 'fly'; S.mode = 'fly'; newRow(1); fly.cam.snap = true; if (pal) { pal.near = 1; at(12, 3, 4, Q); pal.p.x = Q[0]; pal.p.y = Q[1]; pal.p.z = Q[2]; } });
  }
  /* both rows meet head on. "One of us!" "No, one of us!" And then the two of them see each other */
  function clash() {
    const w = W; if (w.st !== 'fly') return; w.st = 'film'; point(''); S.whirl = 0; S.aim = null; const b = w.bram, h = w.thud, pal = M.pal; b.d.shown = h.d.shown = true; let bonk = false, horn = false; w.a.gasp = 0; { const q = SPK.sky.sun('sunset'), l = hyp(q[0], q[2]) || 1; F.x = 60; F.y = 76; F.z = 150; F.yaw = Math.atan2(-q[2] / l, q[0] / l); F.turn = 0; }
    const da = w.dance; da.fan = 1.4; da.ahead = 0; da.part = 5; const db = Object.assign({}, da, { at: da.at.slice(), moves: slots(), k: 1 }); w.b = SPK.army.add({ n: 14, side: 0, at: da.at.slice(), r: 20, mood: 'dance', dance: db }); w.b.dance = db;
    const set = (t, dt, gap) => { const f = 22; at(0, 4, f + gap / 2 + 6, P); db.at[0] = P[0]; db.at[1] = P[1]; db.at[2] = P[2]; db.yaw = F.yaw + PI; at(0, 4, f - gap / 2 - 6, P); da.at[0] = P[0]; da.at[1] = P[1]; da.at[2] = P[2]; da.yaw = F.yaw; da.clock = db.clock = S.t; da.beat = db.beat = S.t / 0.433 % 1;
      for (const [g, s] of [[b, 1], [h, -1]]) { at(s * 0.6, 4, f + s * gap / 2, Q); M.hover(g.p, Q[0], Q[1], Q[2], s > 0 ? F.yaw + PI : F.yaw, dt, t < 0.05 ? 0 : 6); g.p.jaw = M.lips(g, g.name, dt); put(g.d, g.p, g.size); g.d.pose.mood = g.mood; g.d.pose.moodK = 1; } };
    const nose_ = () => [(b.p.x + h.p.x) / 2, (b.p.y + h.p.y) / 2 + 2.6, (b.p.z + h.p.z) / 2], beside = (r, up, a) => { const c = M.against(nose_(), r * Math.max(1, Math.pow(1.35 / a, 0.8)), up); c.fov = 46; return c; }, you = (dt, sd) => { hang(0, 0, 22 + (kit.mate ? (two.host ? -7 : 7) : 0), F.yaw, 0); const q = SPK.sky.sun('sunset'), l = hyp(q[0], q[2]) || 1; S.x += q[0] / l * 15; S.z += q[2] / l * 15; S.y += sd; S.yaw = Math.atan2(q[0], q[2]); };
    tie([0.55, 0.12, 0.85]); b.mood = h.mood = 'cross';
    M.film([
      { secs: 4.7, lamp: 4, free: [5, 6, 0], start() { set(0, 0.001, 46); if (SPK.army.snap) { SPK.army.snap(w.a); SPK.army.snap(w.b); } }, step(t, dt) { set(t, dt, 46 - 18 * sst(0, 1.6, t)); you(dt, 3.5); S.aimYaw = ease(S.aimYaw, t < 0.6 ? 0 : t < 2.4 ? 0.9 : -0.9, 7, dt); M.feel('surprised'); if (pal) pal.d.shown = false; }, say: [[0.3, 'Bramble', 'Hey! You are one of US!'], [2.5, 'Thud', 'No! He is one of US!'.replace('He is', 'You are')]], cam: (t, u, a) => beside(42 - 9 * u, 3, a) },
      { secs: 6.0, lamp: 4, free: [6, 9, 20], start() { set(0, 0.001, 24); }, step(t, dt) { const g = t < 1 ? 24 - 14.5 * sst(0, 0.9, t) : 9.5 + 3 * sst(1, 1.6, t); set(t, dt, g); you(dt, 7); S.aimYaw = 0; if (t > 0.85 && !bonk) { bonk = true; const n = nose_(); dr().play('bonk', 1); sound.play('mask', { n: 2, at: n }); fx.burst('star', n, { size: 1.3, n: 9 }); fly.cam.shake = 0.5; } b.mood = h.mood = t < 1 ? 'cross' : t < 3.2 ? 'surprised' : 'happy'; M.feel('happy'); }, say: [[1.1, 'Bramble', 'Thud? YOU?'], [2.6, 'Thud', 'Bramble! YOU!'], [4.2, 'Thud', 'Which side am I on?']], cam: (t, u, a) => beside(19 - 2.5 * u, 0.8, a) },
      { secs: 2.6, lamp: 4, free: [6, 9, 20], step(t, dt) { set(t, dt, 12.5 + 16 * sst(0.8, 2.4, t)); you(dt, 7); if (!horn) { horn = true; sound.play('horn', { at: nose_() }); } b.p.look = h.p.look = 0.2 * Math.sin(t * 9); }, say: [[0.5, 'Red Captain', 'Back in line! ALL of you!']], cam: (t, u, a) => beside(19 + 16 * u, 1 + 3 * u, a) },
    ], () => { M.feel(); if (pal) { pal.d.shown = true; pal.near = 1; } S.mode = 'fly'; if (acts.now === row) kit.actDone(true); });   // (true: nobody is told. Each child flies its own row to its end)
  }

  /* ================================================= new tricks of the two captains ================================================= */
  const T = { eye: 0, eo: [0, 0, 0], gates: null, passed: 0, near: 0, n: 0, masks: [], shuffle: null, k: 0, tower: 0, dir: 1, meets: 0, seek: null, early: 0, boo: 0, told: {} };
  X.stop = function () { X.quiet = false; X.palTo = null; X.idle = 0; nudge(''); T.gates = null; T.n = T.passed = 0; T.masks = []; T.shuffle = null; T.k = 0; T.meets = 0; T.seek = null; T.early = T.boo = 0; T.told = {}; T.gated = T.set = T.blown = T.soft = T.bang = T.see = T.eye = T.lone = T.wait = T.hx = 0; T.mid = T.next = T.bangH = T.upM = T.stop = null; T.last = undefined; T.stop = undefined; view = null; untie(); const c = sky(); if (c) { c.k = 0; c.clear(); } S.whirl = 0; if (SPK.drums4 && SPK.drums4.stop) SPK.drums4.stop(); };
  const told = (k, who, text, secs, now) => { if (!T.told[k]) { T.told[k] = 1; M.say(who, text, secs || 2.6, now); } }, pal = () => (M.pal ? M.pal.name : null);

  /* the red one, first strap: his army makes gates to fly through, along the way of the chase. Each one throws you forwards */
  function gates(c) {   // (built when he starts to run)
    const w = c.K.way, l = T.gates = []; for (let i = 0; i < 4; i++) { const s = c.s + 58 + i * 52; M.on(w, s, A); M.on(w, s + 4, B); l.push({ at: [A[0], Math.max(A[1], fly.tops(A[0], A[2]) + 17), A[2]], yaw: Math.atan2(A[0] - B[0], A[2] - B[2]), pitch: 0, turn: i, open: 1.12, i, done: 0, side: 1 }); }
    const a = M.armies[0]; if (a) { a.dance = { at: l[0].at.slice(), yaw: l[0].yaw, pitch: 0, form: 'gate', side: 0, spread: 1, turn: 0, hole: 20, k: 0, beat: 0, clock: 0, gap: -1, gates: l, moves: slots() }; a.mood = 'dance'; }
  }
  X.crowd = function (t, dt) {
    sg(); if (T.masks.length && M.caps[0] && M.caps[0].off) gone5(); const a = M.armies[0], b = M.armies[1], c = sky(); if (c) { const want = M.caps[1] && !M.caps[1].off && (M.aimed === M.caps[1] || kit.mate) && (M.caps[0].off || kit.mate) ? 1 : 0; if (want && !T.set && c.built) { T.set = 1; c.set(c.TOWERS); } T.k = clamp(T.k + (want ? dt : -dt) / 4, 0, 1); c.k = T.k; if (T.k > 0.3 && c.built && c.push && S.mode === 'fly' && !(T.seek && t === M.caps[1] && hyp(S.x - T.seek.h.at[0], S.z - T.seek.h.at[2]) < T.seek.h.o.r + 26) && c.push(S.x, S.y + 1.5, S.z, 5, OUT)) { const e = 1 - Math.exp(-5 * dt), l = hyp(OUT[0], OUT[2]) || 1, off = turnTo(S.yaw, Math.atan2(-OUT[0], -OUT[2])); S.x += OUT[0] * e; S.z += OUT[2] * e; if (Math.abs(off) > 1.2) S.turn -= Math.sign(off) * 2.4 * dt * Math.min(1, l / 4); if ((T.puff = (T.puff || 0) - dt) < 0) { T.puff = 0.14; fx.burst('steam', [S.x - OUT[0] / l * 5, S.y + 1.5, S.z - OUT[2] / l * 5], { size: 2.2, n: 3 }); if (!T.soft) { T.soft = 1; sound.play('gust', { loud: 0.5 }); } } } }   // (a cloud is soft, but one slides round it)
    if (t && t.i === 1 && (t.how === 'cloud' || t.how === 'boo' || t.how === 'seek') && a && b) { M.armies.forEach((o, i) => { const came = o.still === t; o.mood = 'circle'; o.still = t; o.r = 78; o.fire = 0; o.at[0] = 50; o.at[1] = 138 + i * 12; o.at[2] = 135; if (!came && SPK.army.gather) SPK.army.gather(o); }); return true; }   // (they wheel high above the towers: here one shall hear a giggle)
    if (!T.gates || !a) return false; const r = M.caps[0]; if (!t || t !== r || r.off || r.n > 0 || r.how === 'hide') { T.gates = null; a.mood = 'rush'; a.still = null; return false; }
    const d = a.dance; d.k = Math.min(1, d.k + dt / 1.6); d.clock = S.t; d.beat = S.t / 0.433 % 1; let next = null; for (const g of T.gates) { g.turn += dt * (kit.brave ? 1.1 : 0.35) * (g.i % 2 ? -1 : 1); g.open = kit.brave ? 1.05 + 0.28 * Math.sin(S.t * 1.9 + g.i * 2) : 1.15; const fx_ = -Math.sin(g.yaw), fz = -Math.cos(g.yaw), dx = S.x - g.at[0], dy = S.y + 1.5 - g.at[1], dz = S.z - g.at[2], ahead = dx * fx_ + dz * fz, off = hyp(dx * fz - dz * fx_, dy); if (!g.done && ahead > 0 && ahead < 9 && g.was <= 0) { g.done = 1; if (off < 12.5 * g.open) { T.passed++; dr().play('gate' + Math.min(5, T.passed - 1), 1); sound.play('gust', { loud: 0.7 }); fx.burst('star', [S.x, S.y + 2, S.z], { size: 1.3, n: 9 }); S.speed = Math.min(34, S.speed + 11); fly.cam.shake = Math.max(fly.cam.shake, 0.25); T.rush = 1.2; } else if (kit.brave) { S.speed *= 0.6; dr().play('slip', 0.6); } } if (!g.done && ahead >= 9) g.done = 2; g.was = ahead; if (!g.done && !next) next = g; }
    if (next) { d.at[0] = next.at[0]; d.at[1] = next.at[1]; d.at[2] = next.at[2]; d.yaw = next.yaw; const q = 12.4 * next.open; sg().yaw = next.yaw; if (SPK.signs4) SPK.signs4.yaw = next.yaw; sg().show('ring', next.at, q, GOLD, 0.75 + 0.25 * Math.sin(S.t * 6), 0, 1); told('gates', 'Red Captain', 'Close the gates! CLOSE them!', 2.4); if (T.passed) told('gate1', pal(), 'Through the middle! Wheee!', 2.2); }
    T.next = next; if (b) { b.mood = 'rush'; b.way = -1; b.road = M.road; } return true;
  };

  /* the third strap of the red one: five big ones with the same mask and their wings round themselves. Which one is he? */
  function five(c) {
    const q = M.hunter(c), a = M.armies[0].at, dx = a[0] - q.x, dz = a[2] - q.z, l = hyp(dx, dz) || 1, far = 74, x = q.x + dx / l * far, z = q.z + dz / l * far, y = Math.max(82, q.y, fly.tops(x, z) + 34); c.how = 'which'; c.t = 0; c.hid = 0; c.right = 1 + Math.floor(Math.random() * 3); T.mid = [x, y, z]; T.face = Math.atan2(-(q.x - x), -(q.z - z)); c.hold = place5(c.right, []); T.masks = []; T.swap = 0; T.order = [0, 1, 2, 3, 4]; T.wrong = 0;
    for (let i = 0; i < 5; i++) if (i !== c.right) { const d = kit.add({ tribe: 'mud', light: 1, mask: 'red', ribbon: 'red' }), h = place5(i, []); d.loose = 0; d.shown = false; T.masks.push({ i, d, p: pilot(c.p.x + (i - 2) * 6, c.p.y + 4 + i, c.p.z - 6, c.p.yaw), hold: h, bare: 0, buckle: [0, 0, 0], jaw: 0 }); put(d, T.masks[T.masks.length - 1].p, 1.4); }
  }
  /* five in a shallow bow, 13 apart, their faces towards you */
  function place5(i, o) { const k = i - 2, f = T.face; o[0] = T.mid[0] + Math.cos(f) * k * 13 - Math.sin(f) * k * k * 1.6; o[1] = T.mid[1] + (Math.abs(k) === 1 ? -3.5 : k ? 2 : 1); o[2] = T.mid[2] - Math.sin(f) * k * 13 - Math.cos(f) * k * k * 1.6; return o; }
  function fives(dt) {   // (the four others)
    let one = true; for (const m of T.masks) { if (one && !m.on) { one = false; m.on = 1; m.d.shown = true; }   /* (one new dragon a picture: old iPads need a moment for each) */
      const p = m.p; if (m.bare) { m.bare += dt; if (m.bare < 1.6) { M.hover(p, m.hold[0], m.hold[1], m.hold[2], M.bearing(p, S), dt, 3); m.d.pose.hug = 0; } else { steer(p, m.hold[0] - Math.sin(T.face) * -60, m.hold[1] + 40, m.hold[2] + Math.cos(T.face) * 60, 26, 2, dt); if (m.bare > 6) m.d.shown = false; } p.jaw = m.bare < 1.6 ? M.lips(m, 'Not him', dt) || 0.3 : 0; put(m.d, p, 1.3); m.d.pose.mood = m.bare < 0.8 ? 'surprised' : 'laugh'; m.d.pose.moodK = 1; continue; }
      const h = m.hold, d = hyp(p.x - h[0], p.y - h[1], p.z - h[2]); if (d > 9) steer(p, h[0], h[1], h[2], 31, 2.8, dt); else M.hover(p, h[0], h[1] - (m === T.upM ? 6 * Math.sin(PI * clamp((S.t - T.up) / 0.9, 0, 1)) : 0), h[2], M.bearing(p, S), dt, 4); p.jaw = 0; put(m.d, p, 1.42); m.d.pose.hug = ease(m.d.pose.hug || 0, d < 9 ? 0.9 : 0, 3, dt); m.d.pose.mood = 'cross'; m.d.pose.moodK = 1; const s = dragon.spot(m.d, 'head'); for (let k = 0; k < 3; k++) m.buckle[k] = s.p[k]; }
  }
  const tgtAt = (c, i) => i === c.right || T.masks.some(o => o.i === i && !o.bare);
  const gone5 = () => { for (const m of T.masks) kit.leave(m.d); T.masks = []; };

  /* the blue one, second strap: round and round a tower of cloud. Whoever flies after him never gets him; whoever turns round (or bursts right through) runs into him */
  const towers = () => (sky() ? sky().TOWERS : []);
  function cloudy(c, i) { const l = towers(); if (!l.length) return false; let b = 0, bd = 1e9; l.forEach((o, k) => { if (k === i || o.hollow) return; const d = hyp(o.at[0] - c.p.x, o.at[2] - c.p.z); if (d < bd) { bd = d; b = k; } }); T.tower = b; c.how = 'cloud'; c.t = 0; T.angle = Math.atan2(c.p.x - l[b].at[0], c.p.z - l[b].at[2]); T.dir = 0; T.close = 0; T.there = false; T.stop = undefined; return true; }
  /* the third: now YOU hide */
  function hideout() { const o = towers().find(t => t.hollow); if (!o) return null; const y = o.hollow.yaw, r = o.r * 0.62; return { o, yaw: y, at: [o.at[0] - Math.sin(y) * r, o.at[1] + o.hollow.y - 1, o.at[2] - Math.cos(y) * r] }; }

  /* three lost sparks: on the rock where two friends once sat, behind a tower of cloud, high in the middle of the wheel of dragons. (Brave: at the foot of that rock, on top of the highest cloud, low over the water by the island) */
  X.start = function () { const l = towers(), free = () => kit.phase_ === 'chase' && !acts.now && S.mode === 'fly', cloud = () => free() && T.k > 0.6, k = M.ROCK, g = (x, z, up) => [x, Math.max(kit.ground(x, z), fly.sea) + up, z]; let far = l[0], top = l[0]; for (const o of l) { if (!o.hollow && o.at[0] < far.at[0]) far = o; if (o.at[1] + o.h > top.at[1] + top.h) top = o; } if (!far) return;
    kit.sparks(kit.brave ? [{ at: g(k[0] + 13, k[1] + 9, 3.5), when: free }, { at: [top.at[0], top.at[1] + top.h + 5, top.at[2]], r: 7, when: cloud }, { at: g(-8, 30, 4), when: free }] : [{ at: g(k[0], k[1], 4), r: 6, when: free }, { at: [far.at[0] - far.r - 9, far.at[1] + far.h * 0.5, far.at[2]], r: 7, when: cloud }, { at: [-40, 128, 78], r: 7, when: () => free() || (kit.phase_ === 'party' && S.mode === 'fly') }]); };
  X.trick = function (c) {
    if (c.i === 0 && c.n === 2) { five(c); return true; } if (c.i === 1 && c.n === 1 && towers().length) { c.after = 1; return false; } if (c.i === 1 && c.n === 2) { const h = hideout(); if (!h) return false; c.how = 'seek'; c.t = 0; T.seek = { h, st: 'go', t: 0, u: 0, early: 0 }; const b = h.at, y = h.yaw; c.hold = [b[0] - Math.sin(y) * 70 + Math.cos(y) * 40, b[1] + 8, b[2] - Math.cos(y) * 70 - Math.sin(y) * 40]; return true; } return false;
  };
  X.flee = function (c, q, gap, dt) {
    const p = c.p, K = c.K;
    if (c.how === 'run' && c.i === 0 && c.n === 0 && !T.gates && !T.gated) { T.gated = 1; gates(c); } if (c.i === 0 && c.n === 0 && T.gates && T.next && c.age < 30 && T.next.i < 3) { c.safe = Math.max(c.safe, 0.7); c.since = Math.min(c.since, 1); }
    if (c.how === 'run' && c.after && c.peeped && c.t > 1.5 && !SPK.scene.on) { c.after = 0; cloudy(c, -1); }
    if (c.how === 'which') {
      /* brave: they change places, like cups with a pea under one of them */
      c.hide = 1; const h = c.hold, d = hyp(p.x - h[0], p.y - h[1], p.z - h[2]); if (d > 9) steer(p, h[0], h[1], h[2], 31, 2.8, dt); else M.hover(p, h[0], h[1] + (T.upM ? 6 * Math.sin(PI * clamp((S.t - T.up) / 0.9, 0, 1)) : 0), h[2], M.bearing(p, q), dt, 4); c.hide = clamp(1 - (d - 6) / 10, 0, 1); if (!c.hid && c.t > 2.4) { c.hid = c.t; M.say(K.mask, 'I am not here.', 2.4, true); }
      if (kit.brave && c.hid && T.swap < 4 && gap < 60 && !(S.breath > 0 && M.aimed === c) && c.t - c.hid > 1.6 + T.swap * 1.1) { T.swap++; const left = T.masks.filter(m => !m.bare); if (left.length) { const m = pick(left), a = c.right; c.right = m.i; m.i = a; place5(c.right, c.hold); place5(m.i, m.hold); T.up = S.t; T.upM = m; dr().play('gate' + T.swap, 0.5); } }
      const gig = Math.sin(c.t * 1.6 + 1); if (c.hid && c.t - c.hid > 1.2 && T.swap % 4 === 0) { if (gig > 0.55) { p.roll += 0.10 * Math.sin(c.t * 38); c.shiver = 1; if (!c.gig) { c.gig = 1; dr().play(kit.brave ? 'hiccup' : 'giggle', 0.9); fx.burst('star', c.buckle, { size: 0.5, n: 2 }); } } else c.gig = 0; } if (c.my + c.their > 2.02 && T.masks.length && !T.blown) { T.blown = 1; for (const m of T.masks) if (!m.bare) m.bare = 1.6; } return true;
    }
    if (c.how === 'cloud') {
      const o = towers()[T.tower]; if (!o) { c.how = 'run'; return false; } const r = o.r + 9, y = clamp(q.y + 2, o.at[1] + 14, o.at[1] + o.h * 0.7), b = Math.atan2(q.x - o.at[0], q.z - o.at[2]), dq = hyp(q.x - o.at[0], q.z - o.at[2]), near = dq < r + 30; if (!kit.brave && c.t < 30) c.since = Math.min(c.since, 5); c.hide = ease(c.hide, 0, 3, dt); c.safe = Math.max(c.safe, c.easy > 0.75 ? 0 : 0.7);
      let sw = turnTo(T.last === undefined ? b : T.last, b) / Math.max(dt, 0.001); T.last = b; T.swing = ease(T.swing || 0, clamp(sw, -2, 2), 3, dt); if (!T.dir) { T.dir = 1; if (Math.abs(T.swing) > 0.12) T.dir = Math.sign(T.swing); } if (kit.brave && near) { T.turned = Math.sign(T.swing) !== T.dir && Math.abs(T.swing) > 0.15 ? (T.turned || 0) + dt : 0; if (T.turned > 2.1) { T.dir = -T.dir; T.turned = 0; dr().play('giggle', 0.6); } }
      const side = near ? T.dir * (2.35 - 0.9 * c.easy) : PI * 0.62, want = b + side, step = clamp(turnTo(T.angle, want), -1, 1), most = (near ? 24 : 15) * (1 - 0.45 * c.easy) / r; T.angle += (near && Math.sign(step) !== T.dir && Math.abs(step) > 0.35 ? T.dir * (kit.brave ? 0.4 : 0.8) : clamp(step * 2, -1, 1)) * most * dt; const tired = c.t > (kit.brave ? 22 : 8); if (tired) T.angle = T.stop === undefined ? (T.stop = T.angle) : T.stop; else T.stop = undefined; const f = T.angle + (tired ? 0 : T.dir * 0.35); steer(p, o.at[0] + Math.sin(f) * r, y + 3 * Math.sin(c.t), o.at[2] + Math.cos(f) * r, T.there ? 25 : 34, 3.2, dt); p.look = clamp(turnTo(p.yaw, M.bearing(p, q)), -1.3, 1.3) * 0.7;
      if (o) { o.glow = BLUE; o.glowAt = c.at; o.glowK = 1.4; } if (c.t > 1 && gap < 60) told('hee', K.mask, 'Hee hee! Round and round!', 2.4); if (c.t > 3) told('other', pal(), 'Fly round the OTHER way!', 2.6); T.there = T.there || hyp(p.x - o.at[0], p.z - o.at[2]) < r + 7 || c.t > 9; T.close = T.there && c.t > 2.5 && gap < 17 ? (T.close || 0) + dt : 0;
      if ((T.there && c.t > 2.5 && gap < 13) || T.close > 0.35 || (c.t > 34 && gap < 45)) { T.meets++; if (o) o.glowK = 0; c.how = 'boo'; c.t = 0; c.hold = [p.x, p.y, p.z]; dr().play('bonk', 1); fx.burst('star', c.at, { size: 1.6, n: 12 }); fx.burst('steam', c.at, { size: 3, n: 8 }); fly.cam.shake = Math.max(fly.cam.shake, 0.6); if (hyp(S.x - p.x, S.z - p.z) < 30) S.speed = 5; M.say(K.mask, T.meets > 1 || !kit.brave ? 'Oh! Where did YOU come from?' : 'Oops! Again! Again!', 2.4, true); }
      return true;
    }
    if (c.how === 'boo') {   // he laughs so much that he can only hang there
      M.shy(c, q, dt); M.hover(p, c.hold[0], c.hold[1] + 0.8 * Math.sin(c.t * 7), c.hold[2], M.bearing(p, q), dt, 3); p.roll = 0.22 * Math.sin(c.t * 11); c.gasp = 0.35 + 0.3 * Math.sin(c.t * 13); c.mood = 'laugh'; c.safe = c.t < 0.5 ? 0.5 : 0; const most = kit.brave ? (T.meets < 2 ? 1.5 : 4.5) : 15; if (c.t > most) { c.mood = 'cross'; c.gasp = 0; cloudy(c, T.tower); } return true;
    }
    if (c.how === 'seek') { seek(c, q, dt); return true; }
    return false;
  };
  function seek(c, q, dt) {
    const k = T.seek, p = c.p; c.gasp = 0; c.mood = 'cross'; c.safe = Math.max(c.safe, 0.7); if (!k) { c.how = 'run'; return; } const h = k.h, b = h.at, y = h.yaw, fx_ = -Math.sin(y), fz = -Math.cos(y), sx = Math.cos(y), sz = -Math.sin(y); k.t += dt; const spot = (fw, sd, up) => steer(p, b[0] + fx_ * fw + sx * sd, b[1] + up, b[2] + fz * fw + sz * sd, 24, 2.6, dt);
    if (k.st === 'go') { spot(74, 40 + 10 * Math.sin(k.t * 0.6), 10); p.look = 0.9 * Math.sin(k.t * 1.3); if (k.t > 0.6) told('hide', pal(), 'Now YOU hide! Into the cloud!', 2.8, true); if (k.t > 40) boo(c, k); return; }
    const last = kit.brave ? 7.4 : 5.6; k.u += dt * (kit.hint && k.u < last ? 2.2 : 1); const u = k.u; if (u < 2.4) spot(44, 20 * Math.cos(u), 6); else if (u < last - 1.2) spot(24 - 4 * Math.sin(u * 2), -13 * Math.cos(u * 1.3), 2 + 2 * Math.sin(u * 3)); else spot(11, 5.5, 2.5); p.look = 0.8 * Math.sin(u * 2.1); if (u > last) { p.yaw += turnTo(p.yaw, y + 0.5) * (1 - Math.exp(-4 * dt)); p.look = 0.4 * Math.sin(u * 3); }
    if (u > 1.2 && !k.a) { k.a = 1; M.say(c.K.mask, 'Where are you?', 2, true); } if (u > 4.0 && !k.b) { k.b = 1; M.say(c.K.mask, ['Hello? Little dragon?', 'Come out! I have a fish!', 'Hmm. I ate the fish.'][Math.min(2, k.early)], 2); } if (kit.brave && u > last + 3.2 && k.early < 2) { k.u = 1; k.a = k.b = 0; k.early++; M.say(c.K.mask, 'Nobody here ...', 2, true); }   // (brave: he does not stay for ever; he comes back once more)
    if (u > (kit.brave ? last + 9 : last + 11)) boo(c, k);
  }
  function boo(c, k) { T.boo = 1; if (k.st === 'in') { T.bang = S.t; T.bangH = k.h; view = bang; } else view = null; k.st = 'done'; T.seek = null; X.quiet = false; S.hang = false; const p = c.p; dr().play('boo', 1.2); S.hide = 0; sound.play('roar', { n: VOICE[S.tribe] }); { const g = GIFTS[S.tribe][0], a = [S.x - Math.sin(S.yaw) * 6, S.y + 3, S.z - Math.cos(S.yaw) * 6]; fx.burst(g === 'fire' ? 'spark' : g === 'frost' ? 'snow' : g === 'venom' ? 'drip' : 'star', a, { size: 2.4, n: 16 }); } fx.burst('star', c.at, { size: 2, n: 16 }); fx.burst('steam', [S.x, S.y - 3, S.z], { size: 1.6, n: 5 }); fly.cam.shake = 0.9; c.how = 'spin'; c.t = c.turnA = 0; c.dizzy = 0; c.yaw0 = p.yaw; c.hold = [p.x, Math.max(p.y + 1, 48), p.z]; M.say(c.K.mask, 'AAAH! Ha ha ha!', 2.2, true); }

  /* the child's side of it: where to look, where to go, which button. true: m4.js need not do anything */
  X.chase = function (c, dt) {
    const ui = kit.ui, kind = GIFTS[S.tribe]; X.palTo = null; if (T.masks.length) { if (c.i || c.off || c.how !== 'which') gone5(); else fives(dt); } if (c.how !== 'which' && c.how !== 'seek' && c.how !== 'cloud' && c.how !== 'boo') { if (T.next && c.i === 0 && c.n === 0 && T.gates) { const g = T.next, d = hyp(g.at[0] - S.x, g.at[1] - S.y, g.at[2] - S.z), off = turnTo(S.yaw, Math.atan2(-(g.at[0] - S.x), -(g.at[2] - S.z))); kit.lead(g.at, dt, GOLD, 0); const help = kit.brave ? 0.25 : hyp(I.x, I.y) < 0.12 ? 0.1 + 1.2 * soft() : 0.7; S.turn += clamp(-off * 1.8, -1, 1) * help * 3.2 * dt; S.pitch += (clamp(Math.atan2(g.at[1] - 1.5 - S.y, Math.max(d, 6)), -0.7, 0.6) - S.pitch) * clamp(help, 0, 1.2) * 2.4 * dt; if (d > 24) S.speed += 6 * 0.75 * dt; ui.pulse('power', false); ui.pulse('flap', d > 48); S.aim = null; S.near = false; fly.anchor = null; S.hang = false; return true; } return false; }
    fly.anchor = null; const p = c.p, b = c.buckle, inReach = S.aim === b;
    if (c.how === 'boo' || (c.how === 'which' && (!T.mid || !M.keep(c)))) { if (c.how === 'which') c.safe = 0; const d = M.gapTo(S, p), off = turnTo(S.yaw, M.bearing(S, p)); S.hang = d < 20 && !I.flap; S.turn += clamp(-off * 1.8, -1, 1) * 3.6 * dt; S.pitch += (clamp(Math.atan2(p.y - 2 - S.y, Math.max(d, 6)), -0.7, 0.6) - S.pitch) * 2.4 * dt; S.speed += (clamp((d - 11) * 0.9, 1, 16) - S.speed) * Math.min(1, 3 * dt); kit.lead(c.at, dt, c.K.col, 0); ui.pulse('flap', false); ui.pulse('power', !!(inReach && S.breath === 0 && c.safe <= 0)); if (c.t > 1) told('laugh', null, 'He laughs! Now! Hold ' + kind[1] + '!', 2.6); return true; }
    if (c.how === 'which') {
      const mid = T.mid, d = hyp(mid[0] - S.x, mid[1] - S.y, mid[2] - S.z), want = Math.atan2(-(mid[0] - S.x), -(mid[2] - S.z)), off = turnTo(S.yaw, want), pushing = hyp(I.x, I.y) > 0.15; T.lone = pushing || I.power ? 0 : (T.lone || 0) + dt; S.aim = null; S.near = false;
      if (d > 34) { kit.lead(mid, dt, c.K.col, 0); if (!pushing || Math.abs(off) > 1.2) S.turn += clamp(-off * 1.8, -1, 1) * 3.6 * (pushing ? 1 : 0.35 + 0.65 * soft()) * dt; S.pitch += (clamp(Math.atan2(mid[1] - 3 - S.y, d), -0.6, 0.6) - S.pitch) * 2.4 * dt * (Math.abs(I.y) > 0.2 ? 0.4 : 1); S.speed += (Math.max(9, d * 0.55) - S.speed) * Math.min(1, 1.6 * dt); S.hang = false; T.hx = 0; ui.pulse('power', false); T.pickT = 0; return true; }
      /* you hang before them; the stick moves the shine from one to the next */
      view = line; A[0] = mid[0] - Math.sin(T.face) * 17; A[1] = mid[1] + 7; A[2] = mid[2] - Math.cos(T.face) * 17; SPK.light(A, 44, [1.0, 0.82, 0.62], 6); S.hang = true; S.speed = Math.min(S.speed, 1); const e = 1 - Math.exp(-2 * dt), gx = mid[0] - Math.sin(T.face) * 27, gz = mid[2] - Math.cos(T.face) * 27; S.x += (gx - S.x) * e; S.z += (gz - S.z) * e; S.y += (mid[1] - 10.5 - S.y) * e; S.yaw += turnTo(S.yaw, T.face + PI) * e * 1.6; S.pitch = ease(S.pitch, 0, 3, dt); S.turn = ease(S.turn, 0, 5, dt); T.hx = clamp((T.hx || 0) + I.x * 3.4 * dt, -2.2, 2.2); const help = kit.brave ? 0 : clamp((c.t - 13) / 8, 0, 1), auto = T.lone > (kit.brave ? 7 : 5); if (auto || help > 0.6) T.hx = ease(T.hx, 2 - c.right, 1.5, dt);
      if (T.lone > 4 && !tgtAt(c, 2 - Math.round(T.hx))) T.hx += T.hx > 2 - c.right ? -1 : 1; const at_ = 2 - Math.round(T.hx), m = T.masks.find(o => o.i === at_ && !o.bare), real = at_ === c.right, tgt = real ? b : m ? m.buckle : null; if (tgt && c.hid) { S.aim = tgt; S.near = true; const pul = 1 + 0.1 * Math.sin(S.t * 8); sg().show('ring', tgt, 4.4 * pul, GOLD, 0.9); fx.glow(tgt, 4, GOLD, 0.35); }
      if (c.hid && real && !kit.brave) { ARROW[0] = b[0]; ARROW[1] = b[1]; ARROW[2] = b[2]; } if (S.tribe === 'night' && c.hid) { fx.glow(b, 5.5, VIOLET, 0.45 + 0.25 * Math.sin(S.t * 3)); told('seer', 'You', 'I see through that mask!', 2.2); } T.pickT = c.hid ? (T.pickT || 0) + dt : 0; ui.arrow(null); ui.pulse('power', !!(c.hid && tgt && S.breath === 0 && T.pickT > 1.4)); c.safe = real && c.hid && c.t - c.hid > 1 ? 0 : 0.7; if (T.pickT > 0.8) told('which', null, 'Which one is he? Point and hold ' + kind[1], 3.4);
      if (!I.power) T.wait = 0; if (m && !T.wait && S.breath > 0.2 && kit.held > 0.35) { T.wait = 1; if (kit.brave && T.wrong < 3) T.swap = Math.min(T.swap, 2); m.bare = 0.001; T.wrong++; m.d.mask = 'red'; if (dragon.toss) dragon.toss(m.d); m.d.mask = null; dr().play('bonk', 0.9); sound.play('mask', { n: 3, at: m.buckle }); fx.burst('star', m.buckle, { size: 1, n: 7 }); M.say({ name: 'Not him', tribe: 'mud', pitch: 0.9 + 0.3 * T.wrong }, 'Nope!', 1.2, true); { let b_ = 9; for (let i = 0; i < 5; i++) if (i === c.right || T.masks.some(o => o.i === i && !o.bare)) { const e_ = Math.abs(2 - i - T.hx); if (e_ < Math.abs(b_ - T.hx)) b_ = 2 - i; } if (b_ < 9) T.hx = b_; } } return true;
    }
    if (c.how === 'cloud') { /* he flies away from you, round and round: so the light, the sign and your friend lead you round the other way, until he comes towards you. (Brave: find it out) */
      const d = M.gapTo(S, p), o = towers()[T.tower], turned = !kit.brave && o && M.keep(c) && T.dir && c.t > 3 && !(d < 30 && Math.abs(turnTo(S.yaw, M.bearing(S, p))) < 0.8); let g = c.at; if (turned) { const b = Math.atan2(S.x - o.at[0], S.z - o.at[2]) - T.dir * 1.1, r = o.r + 14; g = Q; g[0] = o.at[0] + Math.sin(b) * r; g[1] = p.y; g[2] = o.at[2] + Math.cos(b) * r; fx.glow(g, 8, GOLD, 0.6 + 0.2 * Math.sin(S.t * 5)); X.palTo = [g[0], g[1] + 3, g[2]]; if (Math.floor(S.t * 5) !== Math.floor((S.t - dt) * 5)) fx.burst('star', g, { size: 0.8, n: 2 }); }
      if (kit.brave) ui.arrow(null); else kit.lead(g, dt, turned ? GOLD : c.K.col, 0); S.hang = false; const idle = hyp(I.x, I.y) < 0.12; if (idle) { const off = turnTo(S.yaw, Math.atan2(-(g[0] - S.x), -(g[2] - S.z))), q = soft(); S.turn += clamp(-off * 1.6, -1, 1) * 2.8 * q * dt; S.pitch += (clamp(Math.atan2(g[1] - 2 - S.y, Math.max(hyp(g[0] - S.x, g[2] - S.z), 6)), -0.6, 0.6) - S.pitch) * 2 * q * dt; } ui.pulse('power', false); ui.pulse('flap', d > 60); S.aim = null; S.near = false; return true; }
    /* seek */
    const k = T.seek; S.aim = null; S.near = false; if (!M.mine(c) && kit.mate) { kit.lead(c.at, dt, c.K.col, 40); if (kit.wave) kit.wave(dt); T.holds = I.power ? (T.holds || 0) + dt : 0; if (T.holds > 2.5) { T.holds = 0; two.send({ t: 'hint' }); sound.play('chime', { n: 3 }); } return true; }   /* (whoever simply keeps the button down helps too) */   /* (your friend hides there, and you can lure him: he comes sooner) */
    if (!k) { kit.lead(c.at, dt, c.K.col, 40); return true; } const h = k.h; 
    if (k.st === 'go') { S.hang = false; const g = h.at, d = hyp(g[0] - S.x, g[1] - S.y, g[2] - S.z), ax = g[0] - Math.sin(h.yaw) * 34, az = g[2] - Math.cos(h.yaw) * 34, side = (S.x - g[0]) * -Math.sin(h.yaw) + (S.z - g[2]) * -Math.cos(h.yaw), to = side < 16 && d > 24 ? [ax, g[1], az] : g, off = turnTo(S.yaw, Math.atan2(-(to[0] - S.x), -(to[2] - S.z))), idle = hyp(I.x, I.y) < 0.12; kit.lead(to, dt, GOLD, 0); P[0] = g[0] - Math.sin(h.yaw) * 6; P[1] = g[1] + 1; P[2] = g[2] - Math.cos(h.yaw) * 6; fx.glow(P, 7, GOLD, 0.5 + 0.2 * Math.sin(S.t * 5)); sg().show('ring', P, 7.5, GOLD, 0.8 + 0.2 * Math.sin(S.t * 5)); S.turn += clamp(-off * 1.7, -1, 1) * (idle ? 2.8 * soft() : kit.brave ? 0.5 : 1.3) * dt; S.pitch += (clamp(Math.atan2(to[1] - S.y, Math.max(d, 8)), -0.6, 0.6) - S.pitch) * (idle ? 2.2 * soft() : 1) * dt; ui.pulse('power', false); ui.pulse('flap', d > 80); if (d < 40) S.speed += (Math.max(8, d * 0.6) - S.speed) * Math.min(1, 2 * dt);
      if (d < 24 || (k.t > 8 && d < 40)) { k.st = 'in'; k.t = k.u = 0; fx.burst('steam', [S.x, S.y + 1.5, S.z], { size: 3, n: 9 }); dr().play('gate0', 0.5); M.say(pal(), S.tribe === 'rain' ? 'You are gone! Wait until he is close!' : 'Shhh ... wait until he is close!', 2.6, true); powered = true; view = lurk; X.quiet = true; } return true; }
    /* in the hollow: it is quiet, and he comes nearer */
    const g = h.at, e = 1 - Math.exp(-3.5 * dt), last = kit.brave ? 7.4 : 5.6, u = k.u; buttons(); S.x += (g[0] - S.x) * e; S.y += (g[1] + 0.25 * Math.sin(S.t * 1.3) - S.y) * e; S.z += (g[2] - S.z) * e; S.yaw += turnTo(S.yaw, h.yaw) * e; S.speed = 0.5; S.turn = S.pitch = S.roll = S.lift = 0; S.slow = 0.7; S.breath = 0; if (S.tribe === 'rain') S.hide = ease(S.hide, 1, 2, dt); S.whirl = 0; ui.arrow(null); ui.pulse('flap', false); const ready = u > last && M.gapTo(S, p) < 24;
    if (!kit.brave || kit.hint) { const q = sst(2.6, last, u); if (u > 2.6) sg().show('ring', c.at, 12 - 7 * q, ready ? GOLD : BLUE, 0.6 + 0.6 * q); } ui.pulse('power', !!(ready && (!kit.brave || kit.hint))); if (ready && Math.floor(S.t * 4) !== Math.floor((S.t - dt) * 4)) dr().play('tick', 0.4);
    if (press.power || (press.flap && ready)) { if (ready) { if (!kit.brave && !k.oops) kit.feat(); boo(c, k); } else if (u > 0.6) { k.oops = 1; dr().play('hiccup', 1); if (kit.brave) { M.say(c.K.mask, 'What was that? Who is there?', 2, true); if (k.early < 3) { k.early++; k.u = Math.min(k.u, 1); k.a = 0; } } else { M.say(c.K.mask, 'Was that a mouse?', 2, true); k.u = Math.max(k.u, last - 1.4); k.b = 1; } } } return true;
  };
  /* all five of them side by side, seen past your shoulder */
  const line = (c, a, dt) => { const r = M.caps[0]; T.see = ease(T.see || 0, r && r.how === 'which' && T.mid && hyp(T.mid[0] - S.x, T.mid[2] - S.z) < 38 ? 1 : 0, 2, dt); if (!r || r.how !== 'which') { if (T.see < 0.02 || SPK.scene.on) { view = null; T.see = 0; } } if (!T.mid || T.see < 0.01) return c; const f = Math.max(1, Math.pow(1.4 / a, 0.75)), y = T.face, k = sst(0, 1, T.see), p = [T.mid[0] - Math.sin(y) * 46 * f, T.mid[1] + 1, T.mid[2] - Math.cos(y) * 46 * f]; for (let i = 0; i < 3; i++) { c.pos[i] += (p[i] - c.pos[i]) * k; c.at[i] += (T.mid[i] + (i === 1 ? -1.5 : 0) - c.at[i]) * k; } c.roll *= 1 - k; return c; };
  const lurk = (c, a) => { const h = T.seek && T.seek.h; if (!h || T.seek.st !== 'in') { view = null; return c; } return from(c, a, h, 1); };
  const bang = (c, a) => { const u = S.t - T.bang; if (u > 2.2) { view = null; return c; } return from(c, a, T.bangH, sst(2.2, 1.4, u)); };
  const from = (c, a, h, k) => { const y = h.yaw, f = Math.max(1, Math.pow(1.3 / a, 0.6)); for (let i = 0; i < 3; i++) steady[i] = c.pos[i]; const p = [S.x + Math.sin(y) * 13.5 * f + Math.cos(y) * 6.2, S.y + 5.8, S.z + Math.cos(y) * 13.5 * f - Math.sin(y) * 6.2], t = [S.x - Math.sin(y) * 20, S.y + 2.2, S.z - Math.cos(y) * 20]; for (let i = 0; i < 3; i++) { c.pos[i] += (p[i] - c.pos[i]) * k; c.at[i] += (t[i] - c.at[i]) * k; } return c; };

  /* ================================================= act 2: the dance of the sky =================================================
     The music has 138.5 beats a minute, bars of four. The dance has a clock of its own (D.t, seconds), which follows the music softly when there is music to be heard; without sound it simply goes on.
     Bars: 0-1 drums. 2-11 you lead, and the sky copies you. 12-23 somebody shows one step, you copy it a bar later. 24-35 two of them (brave: up to three). 36-39 longer ones. 40-43 the great breath. 44 the music stops: "Rumble?!"
     A sign leaves whoever shows it and reaches the ring round your dragon exactly on the beat. ===== */
  const BEAT = 64.12 / 148, BAR = BEAT * 4, FIRST = 6.525 + 0.03, dance = { id: 'dance' }; let D = null;
  const LOOP = M.pave([[10, 97, -22], [82, 98, 6], [134, 97, 80], [122, 98, 172], [48, 100, 216], [-42, 100, 202], [-98, 99, 130], [-84, 101, 48], [-34, 99, -4]]);
  /* what is shown: [bar of the answer, how many bars before that it is shown, [beat, step], ...] ('-': without a flying sign: remember it) */
  const EASY = [[13, 1, [0, 'up']], [15, 1, [0, 'down']], [17, 1, [0, 'left']], [19, 1, [0, 'right']], [21, 1, [0, 'roll']], [23, 1, [0, 'fire']], [25, 1, [0, 'up'], [2, 'down']], [27, 1, [0, 'left'], [2, 'right']], [29, 1, [0, 'roll'], [2, 'up']], [31, 1, [0, 'left'], [2, 'fire']], [33, 1, [0, 'up'], [2, 'up']], [35, 1, [0, 'right'], [2, 'roll']], [38, 2, [0, 'left'], [2, 'right']], [39, 2, [0, 'roll']]];
  const HARD = [[13, 1, [0, 'up'], [2, 'down']], [15, 1, [0, 'left'], [2, 'right']], [17, 1, [0, 'up'], [1, 'roll']], [19, 1, [0, 'down'], [1, 'fire']], [21, 1, [0, 'left'], [2, 'right'], [3, 'roll']], [23, 1, [0, 'up'], [2, 'down'], [3, 'fire']], [25, 1, [0, 'right'], [2, 'left'], [3, 'roll']], [27, 1, [0, 'down'], [2, 'up'], [3, 'fire']], [30, 2, [0, 'left'], [2, 'right']], [31, 2, [0, 'up'], [2, 'down']], [34, 2, '-', [0, 'up'], [2, 'up'], [3, 'roll']], [35, 2, '-', [0, 'down']], [38, 2, '-', [0, 'left'], [2, 'up'], [3, 'fire']], [39, 2, '-', [0, 'right'], [2, 'roll']]];
  const write = l => { const out = []; for (const [bar, before, ...ns] of l) { const blind = ns[0] === '-'; for (const n of blind ? ns.slice(1) : ns) out.push({ i: out.length, at: bar * BAR + n[0] * BEAT, show: (bar - before) * BAR + n[0] * BEAT, m: n[1], blind, side: Math.floor(bar / (before * 2)) % 2, shown: false, got: 0, alone: ns.length === 1 }); } return out; };
  const OWN = { sky: [1.0, 0.42, 0.10], night: [0.62, 0.36, 1.0], sand: [1.0, 0.80, 0.34], mud: [1.0, 0.56, 0.24], rain: [1.0, 0.36, 0.72], sea: [0.16, 0.90, 0.92], ice: [0.56, 0.84, 1.0] };
  const both2 = f => { f(D.d[0]); f(D.d[1]); }, mineArmy = () => (kit.mate ? (two.host ? 0 : 1) : -1);
  dance.start = function () {
    const n = write(kit.brave ? HARD : EASY); D = { t: -1.2, on: false, notes: n, k: 0, lead: 0, last: -9, idle: 0, hint: 0, melt: 0, score: 0, right: 0, row: 0, miss: 0, falls: 0, tangle: 0, armed: true, dir: '', off: [], late: 0, beat: -99, d: [], breath: 0, stop: 0, same: -9, theirs: null, mine: null, band: 0, pop: 0, set: false, form: '', scene: true, step: '', stepT: 9, big: 0, bram: null, thud: null };
    F.way = LOOP; F.s = 0; F.fresh = true; F.v = 17; F.lift = 22; run(0.001, 17); D.bram = guard('Bramble'); D.thud = guard('Thud'); D.bram.size *= 1.35; D.thud.size *= 1.35; D.bram.d.shown = D.thud.d.shown = false; view = null; flapped = powered = true; ape.t = 9; { const c = sky(); T.k = 0; if (c) c.k = 0; } M.music('battle'); kit.ui.marks(null); for (const c of M.caps) { c.d.shown = false; c.loop = c.hug = c.dizzy = c.hide = c.skip = 0; c.gasp = 0; }
    M.armies.forEach((a, i) => { const d = { at: [F.x, F.y, F.z], yaw: F.yaw, pitch: 0, form: 'walls', side: i ? 1 : -1, spread: 1, turn: 0, hole: 22, k: 1, beat: 0, clock: 0, gap: -1, gates: [], moves: slots() }; a.dance = d; a.mood = 'dance'; a.fire = 0; a.gasp = 0; a.shown = true; D.d.push(d); if (SPK.army.snap) SPK.army.snap(a); }); tie(null); frames(0.001); untie();
    /* a short film: two walls of cross dragons, and you between them */
    const pal_ = M.pal; M.film([
      { secs: 3.0, free: [5, 6, 0], start() { if (pal_) pal_.d.shown = false; }, step(t, dt) { run(dt, 15); frames(dt); hang(0, 0, 0, F.yaw, dt); if (t > 0.3 && !D.b0) { D.b0 = 1; sound.play('crowd', { at: M.armies[0].at }); } }, say: [[0.3, 'SkyWing', 'You took our captain!'], [1.7, 'IceWing', 'No! YOU took OURS!']], cam: (t, u, a) => { at(3 - 6 * u, 9 - 2 * u, -34 * Math.max(1, Math.pow(1.35 / a, 0.7)) + 6 * u, P); at(0, 5, 30, Q); return { pos: P.slice(), at: Q.slice(), fov: 56, roll: 0 }; } },
      { secs: 2.3, lamp: 5, free: [5, 6, 0], step(t, dt) { run(dt, 15); frames(dt); hang(0, 0, 0, F.yaw, dt); fly.pose.lookYaw = 0; S.aimYaw = 0.8 * Math.sin(t * 3.4); M.feel('surprised'); }, say: [[0.2, '', 'Do something! Quick!']], cam: (t, u, a) => front(13 - 2 * u, 3.6, 2)(a) },
      { secs: 1.0, free: [5, 6, 0], step(t, dt) { run(dt, 16); frames(dt); hang(0, 0, 0, F.yaw, dt); M.feel(); }, cam: (t, u, a) => { const c = { pos: [0, 0, 0], at: [0, 0, 0], fov: 50, roll: 0 }; return wideView(c, a); } },
    ], () => { if (!D) return; M.feel(); S.aimYaw = 0; S.mode = 'fly'; if (pal_) { pal_.d.shown = true; pal_.near = 1; } D.scene = false; D.t = -0.6; D.set = false; view = wideView; fly.cam.snap = true; });
  };
  dance.stop = function () { const d = D; if (!d) return; D = null; view = null; kit.leave(d.bram.d); kit.leave(d.thud.d); for (const c of M.caps) c.d.shown = true; if (M.pal) M.pal.d.shown = true; for (const a of M.armies) { a.fire = 0; a.gasp = 0; } point(''); kit.ui.marks(null); S.whirl = 0; F.lift = 0; };
  dance.alone = function () { if (D) D.theirs = null; };
  /* the walls, the rings, the great screw: where everybody is */
  function frames(dt) { for (let i = 0; i < 2; i++) { const d = D.d[i], a = M.armies[i]; if (!a) continue; const go = d.form === 'walls' ? 0 : d.form === 'ring' ? 22 : 34; d.on = d.on === undefined ? go : ease(d.on, go, 1.1, dt); at(0, d.form === 'walls' ? 1 : 1 + d.on * 0.2, d.on, A); d.at[0] = A[0]; d.at[1] = A[1]; d.at[2] = A[2]; a.at[0] = F.x; a.at[1] = F.y; a.at[2] = F.z; d.yaw = F.yaw; d.pitch = 0; d.clock = D.t; d.beat = ((D.t / BEAT) % 1 + 1) % 1; d.turn += dt * (d.form === 'helix' ? 0.35 : 0.22) * (d.form === 'walls' ? 0 : 1); d.hole = d.form === 'walls' ? 24 - 5 * D.melt : d.form === 'ring' ? 20 : 17; } }
  /* at the end they leave the round and fly straight at the evening sun */
  function sunwards(dt) { const q = SPK.sky.sun('sunset'), e = D.end || (D.end = { x: F.x, y: F.y, z: F.z, yaw: F.yaw, w: 0 }), to = Math.atan2(-q[0], -q[2]); e.w = clamp(ease(e.w, turnTo(e.yaw, to) * 0.9, 2, dt), -0.9, 0.9); e.yaw += e.w * dt; e.x -= Math.sin(e.yaw) * F.v * dt; e.z -= Math.cos(e.yaw) * F.v * dt; e.y = Math.max(ease(e.y, 128, 0.5, dt), fly.tops(e.x, e.z) + 16); F.x = e.x; F.y = e.y; F.z = e.z; F.yaw = e.yaw; F.turn = -e.w; }
  /* the camera of the dance: it follows the way and not your dragon, so that every step of yours can be seen; and it nods with the beat */
  function wideView(c, a) { if (!D) { view = null; return c; } const f = Math.max(1, Math.pow(1.35 / a, 0.75)), k = Math.exp(-3.2 * Math.max(0, D.t - D.beat * BEAT)), rise = sst(36 * BAR, 40 * BAR, D.t), me = kit.mate ? 0 : 0; const push = sst(0.1, 1.5, D.stop); const blow = sst(40.4, 41.4, D.t / BAR) * (1 - push); at(me + 1.5 * Math.sin(S.t * 0.23), -0.5 + 2.2 * rise + 5 * push + 5 * blow, (-23 + 29 * push - 7 * blow) * f, P); at(0, 10.5 + 3 * push, 26 + 10 * push, Q); for (let i = 0; i < 3; i++) { c.pos[i] = P[i]; c.at[i] = Q[i]; } c.pos[1] = Math.max(c.pos[1], fly.floor(P[0], P[2]) + 2); c.fov = (50 + 6 * rise - 14 * push) * Math.min(1.35, Math.pow(f, 0.6)) - 0.9 * k; c.roll = -F.turn * 0.12 + 0.012 * Math.sin(S.t * 0.7); return c; }

  /* the clock. When the battle music sounds, the beat is where the music has it (as it comes out of the loudspeaker); else it goes on evenly */
  function tock(dt) {
    let e = 0; const m = SPK.music; if (m && m.now === 'battle' && m.sounding && m.time > 0.2) { const heard = m.time - FIRST - dr().lag(); if (!D.set) { D.set = true; if (!kit.mate || two.host) { const b = heard / BAR, left = (Math.ceil(b + 0.25) - b) * BAR; D.t = Math.min(D.t, 0); D.t = -left; } } if (!D.barred) { D.barred = true; if (D.t < 10 * BAR && (!kit.mate || two.host)) { let k = ((Math.round((heard - D.t) / BEAT) % 4) + 4) % 4; if (k > 2) k -= 4; D.t += k * BEAT; } } e = (heard - D.t) / BEAT; e = (e - Math.round(e)) * BEAT; } else if (D.t > 0.5) D.set = true; D.t += dt + clamp(e, -0.12 * dt, 0.12 * dt) * (Math.abs(e) < 0.004 ? 0 : 1);
  }
  dance.share = () => (D && !D.scene ? [Math.round(D.t * 1000) / 1000, D.falls, r2(F.s), D.end ? [r2(D.end.x), r2(D.end.y), r2(D.end.z), r2(D.end.yaw)] : 0] : null);
  dance.heard = function (w, c) { if (!D || two.host || D.scene || !Array.isArray(w) || !num(w[0]) || !kit.mate) return; const g = kit.mate.g, now = w[0] + clamp(S.t - c - g.to, 0, 1) + 0.03, e = now - D.t, m = SPK.music && SPK.music.now === 'battle' && SPK.music.sounding; if (Math.abs(e) > BEAT * 0.6) { const n = Math.round(e / BEAT) * BEAT; D.t += n; D.set = true; for (const q of D.notes) if (q.at < D.t - 0.5 && !q.got) q.got = 3; } else if (!m) D.t += clamp(e, -0.002, 0.002);
    if (!D.end) follow(w[2] + F.v * ago(c)); else if (Array.isArray(w[3]) && w[3].length === 4 && w[3].every(num)) { const q = D.end, k = F.v * ago(c), x = w[3][0] - Math.sin(w[3][3]) * k - q.x, z = w[3][2] - Math.cos(w[3][3]) * k - q.z; if (hyp(x, z) > 40) { q.x += x; q.z += z; q.y = w[3][1]; q.yaw = w[3][3]; } else { q.x += clamp(x, -0.4, 0.4); q.z += clamp(z, -0.4, 0.4); q.y += clamp(w[3][1] - q.y, -0.2, 0.2); q.yaw += clamp(turnTo(q.yaw, w[3][3]), -0.02, 0.02); } } };

  /* which way the thumb has just gone (once for each push; it has to come back towards the middle first, or turn sharply) */
  function gesture() {
    const x = I.x, y = I.y, l = hyp(x, y); let g = ''; const way = l > 0.5 ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y > 0 ? 'up' : 'down') : ''; if (l < 0.3) { D.armed = true; D.dir = ''; } if (way && (D.armed || way !== D.dir)) { g = way; D.armed = false; D.dir = way; } if (press.flap) g = 'roll'; else if (press.power) g = 'fire'; return g;
  }
  const step_ = kind => { D.step = kind; D.stepT = 0; mimic(kind); if (kind === 'fire') { fly.input.power || (D.blow = 0.6); } else if (kind === 'roll') { if (!S.whirl) S.whirl = 0.001; } else sound.play('gust', { loud: 0.35 }); };
  /* the sky does it too: from the middle outwards. who: -1 everybody, 0 the red half, 1 the blue one */
  function sky_(kind, share, when, who, w) { for (let i = 0; i < 2; i++) if (who < 0 || who === i) wave(D.d[i], kind, when, w === undefined ? 0.9 : w, share); }
  const nextBeat = (t, k) => Math.ceil((t + 0.05) / (BEAT * k)) * BEAT * k;

  /* you lead: whatever you do, your friends do it on the next beat, then a row, then a hundred */
  function led(kind) {
    D.lead++; D.idle = 0; const n = D.lead, share = [0.03, 0.10, 0.3, 0.6, 1][Math.min(n - 1, 4)], when = nextBeat(D.t, 1), who = mineArmy(); D.last = D.t; sky_(kind, share, when, n === 1 && who < 0 ? 1 : who, 1.3); D.echo = when; dr().play('good' + Math.min(7, n - 1), 0.8); fx.burst('star', [S.x, S.y + 2, S.z], { size: 0.8, n: 5 }); D.score += 0.4; if (n === 1) { D.ooh = 1.3; sound.play('gasp', { at: M.armies[1].at }); } if (n === 5) sound.play('crowdcheer', { loud: 0.7 });
    if (kit.mate) { kit.tell({ m: kind, b: Math.round(D.t / BEAT), l: 1 }); D.mine = { m: kind, t: S.t }; same(); }
  }
  /* both children have done the same at the same moment: the whole sky turns a loop, and a rainbow flies between them */
  function same(id) { const a = D.mine, b = D.theirs; if (!a || !b || a.m !== b.m || Math.abs(a.t - b.t) > (id === undefined ? 1.1 : 2) || S.t - D.same < 2.2) return; D.same = S.t; D.band = 2.2; sky_(id === undefined || (D.sames || 0) % 4 === 3 ? 'loop' : a.m, 1, nextBeat(D.t, 1), -1, 0.7); dr().play('gold', 1); fx.burst('heart', [S.x, S.y + 4, S.z], { size: 1.4, n: 7 }); D.score += 1; D.sames = (D.sames || 0) + 1; if (D.sames === 1) M.tell('You did the SAME! The whole sky!', 2.6, true); }
  dance.news = function (m) { if (!D || typeof m.m !== 'string' || !HUE[m.m]) return; D.theirs = { m: m.m, t: S.t }; if (m.l) sky_(m.m, 1, nextBeat(D.t, 1), two.host ? 1 : 0, 1.1); else if (m.r) sky_(m.m, 1, D.t + 0.05, two.host ? 1 : 0, 0.8); same(m.l ? undefined : m.b); };

  function good(n, e, carried) {   // a step at the right moment
    n.got = 1; const brave = kit.brave, gold = !carried && Math.abs(e) < (brave ? 0.10 : 0.20); if (carried) { sky_(n.m, 0.2, D.t + 0.12, mineArmy(), 0.8); D.score += 0.3; return; } D.right++;   /* (carried: nobody did it. A few do it, so that one sees what was meant. The whole sky only follows a child) */  D.miss = 0; D.pop = 1; D.popC = gold ? GOLD : HUE[n.m]; D.score += gold ? 1.5 : 1; { D.row++; if (brave) { kit.ui.marks('star', Math.min(12, D.row), 12); if (D.row === 12) { kit.feat(); M.tell('TWELVE in a row!', 2.4, true); sound.play('crowdcheer', {}); dr().play('gold', 1.2); } } }
    { dr().play('good' + Math.min(7, brave ? D.row % 8 : D.right % 8), 0.9); if (gold) dr().play('gold', 0.6); at(R.sd * 0.5 + (kit.mate ? 0 : 0), 2.2, 2, P); fx.burst(gold ? 'star' : 'spark', P, { size: gold ? 1.7 : 1.1, n: gold ? 12 : 7 }); }
    sky_(n.m, 1, D.t + 0.12, mineArmy(), 0.8); if (kit.mate) { kit.tell({ m: n.m, b: n.i, r: 1 }); D.mine = { m: n.m, t: S.t }; same(n.i); }
  }
  function bad(n) {   // (brave only) missed
    n.got = 2; D.row = 0; D.miss++; dr().play('slip', 0.5); kit.ui.marks('star', 0, 12); if (D.miss < 3) return; D.miss = 0; dr().play('bonk', 1); S.whirl = S.whirl || 0.001; fx.burst('star', [S.x, S.y + 2, S.z], { size: 1.6, n: 12 }); fly.cam.shake = 0.6; if (kit.mate || D.falls > 1) return;
    /* three in a row: bonk, a tangle, laughter; and the last bars once more */
    D.falls++; D.tangle = BAR * 1.2; both2(d => { d.was = d.form; d.form = 'huddle'; }); M.say(pick(['Bramble', 'Thud']), 'Oof! That was my nose!', 2, true); const bar = Math.floor(D.t / BAR), back = Math.max(12, bar - 3 - (bar - 3) % 2); D.back = bar + 2 - back; const from = back * BAR; for (const q of D.notes) if (q.show >= from - 0.1) { q.got = 0; q.shown = false; q.blind = q.at < D.t + 0.2 ? false : q.blind; } D.t = from - 2 * BAR + (D.t - bar * BAR); D.quiet = from - 0.05; D.next = undefined;
  }
  dance.step = function (dt) {
    M.chat(dt); M.beckon(dt); sg(); if (!D || D.scene) return; const brave = kit.brave, was = D.t; tock(dt); const t = D.t, bar = t / BAR, beat = Math.floor(t / BEAT), tangled = D.tangle > 0; buttons(); if (D.tangle > 0 && (D.tangle -= dt) <= 0) both2(d => { d.form = d.was; });
    F.lift = 22 + 12 * sst(34, 43, bar); run(dt, 17 + 5 * sst(24, 40, bar)); if (bar > 38.5) sunwards(dt); const form = bar < 24 ? 'walls' : bar < 36 ? 'ring' : 'helix'; if (form !== D.form) { D.form = form; if (!tangled) both2(d => { d.form = form; }); if (form !== 'walls') sound.play('crowdcheer', { loud: 0.7 }); } frames(dt);
    /* the drums: asked for a little ahead of time, so that they are exact */
    const now = dr().now(); if (now >= 0 && t < 44 * BAR) while (D.next === undefined || D.next < t + 0.14) { if (D.next === undefined) D.next = Math.ceil(t / BEAT) * BEAT; const k = Math.round(D.next / BEAT), q = ((k % 4) + 4) % 4, w = now + (D.next - t) - dr().lag(), hot = bar > 24; if (q === 0 || q === 1) dr().at('boom', w, q ? 0.6 : 0.95); if (q === 2) dr().at('clap', w, 0.7); if (q === 3) dr().at(hot ? 'tom1' : 'tick', w, 0.5); if (hot) dr().at('shake', w + BEAT / 2, 0.4); D.next += BEAT; } if (D.next < t - 1) D.next = undefined;
    if (beat !== D.beat) { D.beat = beat; }

    /* what you do */
    const quiet = D.quiet !== undefined && t < D.quiet; if (D.quiet !== undefined && t >= D.quiet) D.quiet = undefined; let g = t > 0 && bar < 41 ? gesture() : ''; if (g) { step_(g); if (bar < 12 && !quiet) { if (D.t - D.last > (brave ? 0.3 : 0.55)) led(g); } else if (!quiet) answer(g, t); }
    D.stepT += dt; if (D.blow > 0) D.blow -= dt;
    /* you lead */
    if (bar < 12) { D.idle += dt; const hint = ['roll', 'up', 'roll', 'left', 'fire'][D.hint % 5]; if (D.idle > (D.lead ? 2.4 : 0.6) && t > 0) { point(hint); at(0, 9.5, 4, P); const b = 1 + 0.12 * Math.sin(t / BEAT * TAU); sg().show('fill', P, 3.4, HUE[hint], 0.7); sg().show(hint, P, 2.6 * b, HUE[hint], 1.1); } else point(''); if (D.idle > (D.lead ? 5.2 : 5)) { D.idle = 0; D.hint++; step_(hint); }   /* (your dragon shows what is meant; but the sky copies only what YOU do) */ if (g) D.hint++; if (D.ooh > 0 && (D.ooh -= dt) <= 0) M.say('Thud', 'Ooh! Do that again!', 2, true); if (D.lead === 2 && !D.two) { D.two = 1; M.tell('They all copy YOU!', 2.4); } }
    /* somebody shows, and the sign flies to you */
    let next = null; if (bar >= 11.4) for (const n of D.notes) {
      if (n.got && n.at < t - 0.6) continue; if (t >= n.show && !n.shown) { n.shown = true; if (t - n.show < 0.5) { const w = n.side ? D.thud : D.bram; w.step = n.m; w.stepT = 0; if (n.m === 'roll') w.spin = 0.001; if (n.m === 'fire') w.blow = 0.7; dr().play('tom' + (n.i % 3), 0.7); } } if (t < n.show - 0.02 || quiet) continue;
      if (!n.got && !next && t < n.at + 0.5) next = n; const c = HUE[n.m], left = n.at - t, go = BEAT * 2, u = sst(0, 1, clamp(1 - left / go, 0, 1)), pop = sst(0, 0.18, t - n.show), q = n.side ? D.thud : D.bram; if (n.got || left < -0.25) continue; const stay = n.at - n.show - go;
      if (n.blind) { if (t - n.show < BEAT * 1.6) { at(q.sd, q.up + 7.5, 25, P); sg().show('fill', P, 3.8, c, 0.6); sg().show(n.m, P, 3.1 * pop, c, 1.1); } continue; }
      const m = clamp(1 - left / go, 0, 1.15), w = m * m * (3 - 2 * Math.min(m, 1)), lane = ((n.i % 2) - 0.5) * (n.alone ? 0 : 6.5) * (1 - sst(0, 0.6, w)); at(q.sd * (1 - w) + lane, (q.up + 7.5) * (1 - w) + 9.5 * w + 3 * Math.sin(PI * Math.min(w, 1)), 25 - 21 * w, P); sg().show('fill', P, 4.0 + 1.6 * w, c, 0.65); sg().show(n.m, P, (3.0 + 1.2 * w) * pop, c, 1.15);
    }
    D.pop = Math.max(0, D.pop - dt * 2.6); if (bar > 11.9 && bar < 40.5 && !quiet) { at(0, 2.4, 2, P); sg().show('ring', P, 7.4 * (1 + 0.22 * D.pop), D.pop > 0.1 ? D.popC : OWN[S.tribe] || WHITE, 0.45 + 0.9 * D.pop); if (next) { const l = clamp((next.at - t) / (BEAT * 2), 0, 1); if (l < 1) sg().show('ring', P, 7.4 * (1 + 1.3 * l), next.blind ? WHITE : HUE[next.m], 0.9 - 0.5 * l); } if (D.pop > 0.3) fx.glow(P, 10, D.popC, 0.5 * D.pop); }
    if (bar >= 12 && bar < 40.5) { const soon = next && next.at - t < (next.m === 'fire' || next.m === 'roll' ? 0.42 : 0.5) && !quiet; point(soon && !next.blind ? next.m : ''); }
    /* what was not done */
    if (bar >= 12) for (const n of D.notes) if (!n.got && !quiet) { const late = t - n.at - D.late; if (brave) { if (late > 0.30) bad(n); } else if (late > (n.alone ? 0.85 : 0.42)) { if (!g) step_(n.m); good(n, 1, true); } if (!D) return; }
    for (const [n, i] of [[D.bram, 0], [D.thud, 1]]) { const seen = bar > 11 && bar < 40.6; n.d.shown = seen; if (!seen) continue; n.stepT = (n.stepT === undefined ? 9 : n.stepT) + dt; const o = hop(n.step, n.stepT / 0.85), sd = (i ? 12.5 : -12.5) * (1 - 0.4 * D.melt), inn = sst(11, 12, bar); n.mood = D.melt > 0.35 ? 'happy' : 'cross'; fly_(n, sd + o.sd + (i ? 30 : -30) * (1 - inn), 3 + o.up, 25, dt, D.t / (BEAT * 2) % 1 < 0 ? 0 : D.t / (BEAT * 2) % 1); n.d.pose.pitch += o.pitch; n.d.pose.roll += o.roll; if (n.stepT < BEAT * 2.4) fx.glow(n.at, 11, i ? BLUE : RED, 0.8 * sst(BEAT * 2.4, BEAT, n.stepT)); }
    if (kit.brave && bar > 31.8) once_('mind', null, 'Remember it! Then dance!', 2.4);
    if (bar > 11.2) once_('watch', 'Bramble', 'My turn! Do as I do!', 2.2); if (bar > 13.7) once_('better', 'Thud', 'I can do that BETTER!', 2.2); if (bar > 23.6) once_('mix', 'Bramble', 'Thud! Come and dance with me!', 2.4); if (bar > 35.6) once_('who', 'Thud', 'Am I red? Am I blue?', 2.4); if (bar > 40.4) once_('breathe', null, 'And now ALL of you! Breathe!', 2.6);

    /* your own dragon */
    const side = kit.mate ? (two.host ? -8 : 8) : 0, o = hop(D.step, D.stepT / 0.8), lean = t > 0 ? 1 : 0; D.lx = ease(D.lx || 0, I.x * 2.2 * lean, 8, dt); D.ly = ease(D.ly || 0, I.y * 1.6 * lean, 8, dt); const wing = ((t / (BEAT * 2)) % 1 + 1) % 1, nod = 0.5 * Math.cos(t / BEAT * TAU); ride(side + o.sd * 0.65 + D.lx, o.up + D.ly + nod * 0.6, 0, dt, { pitch: o.pitch, roll: o.roll, flap: wing }); if (D.blow > 0) { S.breath = Math.max(S.breath, 0.8); const m = dragon.spot(SPK.me, 'mouth'), kd = GIFTS[S.tribe][0]; if (kd !== 'flash' && !I.power) fx.stream(kd, m.p, m.f, null, dt, 1, D); fly.pose.jaw = 0.9; } buddy(dt, kit.mate ? 0 : 15, -2, 9, wing);
    if (D.band > 0 && kit.mate && kit.mate.n.seen) { D.band -= dt; const n = kit.mate.n, l = D.pts || (D.pts = Array.from({ length: 8 }, () => [0, 0, 0])); for (let i = 0; i < 8; i++) { const u = i / 7; l[i][0] = S.x + (n.x - S.x) * u; l[i][1] = S.y + 2 + (n.y - S.y) * u + 7 * Math.sin(PI * u); l[i][2] = S.z + (n.z - S.z) * u; } sg().band(l, sst(2.2, 1.8, D.band), Math.min(1, D.band)); }

    /* nobody knows any more who is red and who is blue */
    const total = D.notes.length * 1.1 + 2, floor = 0.5 * sst(8, 42, bar), want = clamp(Math.max(D.score / total, floor), 0, 1); D.melt = ease(D.melt, bar > 40 ? 1 : want, 0.8, dt); if (SPK.army.scarf) for (const a of M.armies) SPK.army.scarf(a, D.melt, 3);
    /* in the middle of the great screw two of them have been dancing nose to nose all the time */
    if (bar > 36) { const ahead_ = 52 - 16 * sst(41, 43, bar), k = sst(36, 38, bar), a = t * 0.9, stop_ = sst(43.6, 44, bar); for (const c of M.caps) { const s = c.i ? 1 : -1, o2 = hop(c.i ? 'left' : 'right', (t / BAR) % 1); at(s * Math.cos(a) * (6.5 + 2 * stop_) + s * o2.sd * 0.15, 10.5 + 6 * (1 - k) + 1.2 * Math.sin(t / BEAT * PI), ahead_ + s * Math.sin(a) * 6.5, Q); M.hover(c.p, Q[0], Q[1], Q[2], Math.atan2(-(F.x - Math.sin(F.yaw) * ahead_ - Q[0]), -(F.z - Math.cos(F.yaw) * ahead_ - Q[2])), dt, D.cap ? 8 : 0); c.mood = 'happy'; c.gasp = 0; M.dress(c, dt); c.d.shown = true; } D.cap = 1; }
    /* the great breath */
    if (bar >= 41 && bar < 44) { const m = kit.mate && kit.mate.n, on = I.power || S.breath > 0.2, on2 = m && m.seen && m.breath > 0.2; point(on ? '' : 'fire'); if (on || on2) D.breath = Math.min(1, D.breath + dt / 2.2 * (on2 && on ? 1.4 : 1));   /* (the whole sky breathes only when YOU do) */ const f = Math.max(0.12, D.breath * (on ? 1 : 0.7)); for (const a of M.armies) a.fire = f; if (on && on2) D.band = 1.2; at(0, 14, 30, P); SPK.light(P, 90, kit.WARM, 1.6 * D.breath); if ((D.rock = (D.rock || 0) - dt) < 0) { D.rock = 0.55 - 0.35 * D.breath; at((Math.random() - 0.5) * 80, 14 + 26 * Math.random(), 45 + 30 * Math.random(), Q); M.rocket(Q[0], Q[1], Q[2], 0.9 + 0.5 * D.breath); } if (!on) { at(0, -9.5, 3, P); sg().show('fire', P, 2.4 + 0.3 * Math.sin(t / BEAT * TAU), HUE.fire, 1.1); } M.rockets(dt); if (was / BAR < 41) sound.play('cheer', {}); }
    if (bar >= 44) { if (!D.stop) { D.stop = 0.001; point(''); M.music(''); SPK.music.duck(1, 0); for (const a of M.armies) { a.fire = 0; a.gasp = 0.6; } sound.play('gasp', {}); } D.stop += dt; if (D.stop > 1.5) kit.actDone(); }
  };
  const once_ = (k, who, text, secs) => { if (!D['s' + k]) { D['s' + k] = 1; M.say(who, text, secs); } };
  /* which sign did you mean? The nearest open one of the same kind; a held thumb counts once. (late: how late this child usually is, learnt from its own steps) */
  function answer(g, t) {
    const brave = kit.brave, win = brave ? (D.off.length < 5 ? 0.28 : 0.19) : 0.45; let b = null, bd = 9; for (const n of D.notes) if (!n.got && n.m === g) { const e = t - n.at - D.late, lim = !brave && n.alone ? (e > 0 ? 0.85 : 0.6) : win; if (Math.abs(e) < lim && Math.abs(e) < bd) { b = n; bd = Math.abs(e); } }
    if (b) { const e = t - b.at; D.off.push(e); if (D.off.length > 8) D.off.shift(); good(b, e - D.late); if (D.off.length > 4) { const s = D.off.slice().sort((x, y) => x - y), m = clamp(s[s.length >> 1], -0.08, 0.25); D.late += clamp(m - D.late, -0.03, 0.03); } }
    else if (D.notes.some(n => !n.got && Math.abs(t - n.at) < 0.5)) { if (brave && D.row) { D.row = 0; kit.ui.marks('star', 0, 12); dr().play('bonk', 0.5); } D.oops = (D.oops || 0) + 1; if (D.oops % 2 === 1 && M.pal) M.say(M.pal.name, 'I meant that!', 1.6); }
  }

  acts.add(4, row); acts.add(4, dance);
  ch.prepare.push(() => dragon.prepare('night', { light: 1, gear: 1 }), () => { SPK.signs4.build(); }, ...SPK.clouds4.steps, ...SPK.drums4.steps, () => { SPK.clouds4.built = true; });
  const cloudOn = () => SPK.clouds4 && (SPK.clouds4.cold() || (SPK.story.which === 4 && T.k > 0));
  SPK.extras.push({ id: 'a4', ready(dt) { if (cloudOn()) SPK.clouds4.ready(dt); }, draw() { if (cloudOn()) SPK.clouds4.draw(); }, clear() { if (cloudOn()) SPK.clouds4.haze(); } });
  ch.X4 = T; Object.defineProperty(T, 'D', { get: () => D });   // (for the tests)
})();
