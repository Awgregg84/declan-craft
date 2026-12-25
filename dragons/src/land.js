/* ===== The smooth land: ground, trees, grass and sea. The shapes are worked out by background workers and arrive a few at a
   time, so flying never has to wait for them ===== */
(function () {
  'use strict';
  const SPK = window.SPK, v3 = SPK.v3, land = SPK.land = { stats: { tiles: 0, trees: 0, tufts: 0, waiting: 0 } }, SEA = 28, TUFTS = 7000; let frame = 0;

  /* ===== the background workers (if the browser refuses them, the page does the same jobs itself in small bites) ===== */
  const W = land.work = { local: false, count: 0, last: 0 };   // (last: when a helper last brought something, or was idle)
  const team = [], open_ = new Map(), queue = []; let nextId = 1, bay = null;
  W.start = function () {
    bay = land.bay = bayModule(); land.H = bay.H;
    try {
      const url = URL.createObjectURL(new Blob([bayModule.toString() + '\n' + bayWorker.toString() + '\nbayWorker();'], { type: 'text/javascript' })), n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2));
      for (let i = 0; i < n; i++) { const w = new Worker(url); w.busy = 0; w.onmessage = e => { w.busy--; w.alive = true; W.last = performance.now(); const j = open_.get(e.data.id); open_.delete(e.data.id); if (j) arrived.push([j, e.data.r]); send(); }; w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); giveUp('worker error'); }; team.push(w); }
      W.count = n; W.timer = setTimeout(() => { if (team.length && !team.some(w => w.alive)) giveUp('workers silent'); }, 6000);
    } catch (e) { giveUp('no workers'); }
  };
  function giveUp(why) { if (W.local) return; W.local = true; W.count = 0; SPK.notes.push(why); for (const w of team) try { w.terminate(); } catch (e) { /* already gone */ } team.length = 0; for (const j of open_.values()) queue.push(j); open_.clear(); }
  const arrived = [];
  /* prio: smaller is sooner; it is asked again every time a job is handed out, because you may have flown on. drop: forgets a job
     nobody has needed for a while (it answers false while the job is still wanted) */
  land.ask = function (msg, prio, done, drop) { queue.push({ id: nextId++, msg, prio, done, drop }); };
  function take() { let b = -1, bp = Infinity; for (let i = 0; i < queue.length; i++) { const q = queue[i]; if (q.drop && q.drop()) { queue[i] = queue[queue.length - 1]; queue.pop(); i--; continue; } const p = q.prio(); if (p < bp) { bp = p; b = i; } } if (b < 0) return null; const j = queue[b]; queue[b] = queue[queue.length - 1]; queue.pop(); return j; }
  function send() { for (const w of team) while (w.busy < 2) { const j = take(); if (!j) return; w.busy++; open_.set(j.id, j); w.postMessage(Object.assign({ id: j.id }, j.msg)); } }
  function doNow(m) { return m.k === 'tile' ? bay.tile(m.x, m.z, m.s, m.sun) : m.k === 'trees' ? bay.trees(m.x, m.z, m.sun) : m.k === 'grass' ? bay.grass(m.x, m.z) : bay.rows(m.x, m.z, m.s, m.n, m.a, m.b); }
  /* once a frame: hand out jobs and take in what has come back, for at most ms thousandths of a second */
  land.pump = function (ms) { const t0 = performance.now(); if (!(t0 - W.asked < 1000)) W.last = t0; W.asked = t0;   /* (a page that came slowly or was busy for long says nothing about the helpers: their nine seconds begin anew) */ send(); if (W.local) while (queue.length && performance.now() - t0 < ms) { const j = take(); if (!j) break; j.done(doNow(j.msg)); } else if (!open_.size) W.last = t0; else if (t0 - W.last > 9000) giveUp('helpers stopped'); while (arrived.length && performance.now() - t0 < ms) { const [j, r] = arrived.shift(); j.done(r); } land.stats.waiting = queue.length + open_.size + arrived.length; };

  /* ===== the pictures on the ground: painted once by the graphics chip (grass, sand, rock, snow, forest floor, ripples) ===== */
  let texAlb, texNrm;
  function bakeMaterials() {
    const S = 512, LV = 10, mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, LV, gl.RGBA8, S, S, 6); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    texAlb = mk(); texNrm = mk();
    const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) for (const t of [texAlb, texNrm]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, 2); }
    const P = SPK.program(SPK.FULL, `
      in vec2 vUv; layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; uniform int uL;
      float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 hs2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float pn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(hs(a), hs(vec2(b.x, a.y)), f.x), mix(hs(vec2(a.x, b.y)), hs(b), f.x), f.y); }
      float pf(vec2 u, float per, int oct) { float s = 0.0, a = 0.5, t = 0.0; for (int i = 0; i < 7; i++) { if (i >= oct) break; s += a * pn(u * per + float(i) * 17.0, per); t += a; a *= 0.55; per *= 2.0; } return s / t; }
      vec3 vor(vec2 u, float per) { vec2 p = u * per, i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, per), o = hs2(c); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; id = hs(c + 3.0); } else if (d < d2) d2 = d; } return vec3(d1, d2 - d1, id); }
      float hgt(vec2 u) {
        if (uL == 0) { float b = 0.0; for (int k = 0; k < 3; k++) { float a = float(k) * 2.1 + 0.4; vec2 d = vec2(cos(a), sin(a)); vec2 q = u * vec2(1.0); float s = pn(vec2(u.x * (k == 1 ? 24.0 : 96.0), u.y * (k == 1 ? 96.0 : 24.0)) + float(k) * 9.0, k == 1 ? 24.0 : 24.0); b = max(b, s * (0.7 + 0.3 * pn(u * 32.0 + float(k) * 5.0, 32.0))); } return 0.55 * b + 0.45 * pf(u, 8.0, 5); }
        if (uL == 1) { float r = sin((u.y + 0.035 * sin(u.x * 12.566) + 0.05 * pf(u, 4.0, 3)) * 6.2832 * 9.0) * 0.5 + 0.5; return 0.35 * r * pf(u, 3.0, 2) + 0.35 * pf(u, 12.0, 5) + 0.3 * pn(u * 200.0, 200.0); }
        if (uL == 2) { vec2 wp = vec2(pf(u, 5.0, 4), pf(u + 0.5, 5.0, 4)) - 0.5; vec3 v = vor(u + 0.16 * wp, 4.0), w = vor(u + 0.10 * wp, 11.0); float f = pf(u, 5.0, 7), rd = 1.0 - abs(pf(u + 0.23, 6.0, 6) * 2.0 - 1.0); return clamp(f * 0.70 + 0.30 * rd * rd + 0.16 * v.z + 0.10 * w.z - 0.13 * (1.0 - smoothstep(0.0, 0.05, v.y)) * smoothstep(0.35, 0.6, f) - 0.02, 0.0, 1.0); }
        if (uL == 3) return 0.75 * pf(u, 4.0, 5) + 0.12 * pn(u * 120.0, 120.0);
        if (uL == 4) { vec3 v = vor(u, 34.0), w = vor(u + 0.37, 52.0); return 0.45 * pf(u, 9.0, 5) + 0.35 * v.z * smoothstep(0.0, 0.25, v.y) + 0.25 * w.z * smoothstep(0.0, 0.3, w.y); }
        return 0.6 * pf(u, 5.0, 4) + 0.4 * (1.0 - abs(pf(u + 0.31, 9.0, 4) * 2.0 - 1.0));
      }
      void main() {
        vec2 u = fract(vUv); float h = hgt(u), e = 1.0 / 512.0;
        float str = uL == 0 ? 5.0 : uL == 1 ? 2.6 : uL == 2 ? 9.0 : uL == 3 ? 2.4 : uL == 4 ? 7.0 : 8.0;
        vec2 g = vec2(hgt(fract(u + vec2(e, 0.0))) - h, hgt(fract(u + vec2(0.0, e))) - h) * str * 8.0;
        vec3 n = normalize(vec3(-g, 1.0)); vec3 c; float big = pf(u + 0.2, 3.0, 4), mid = pf(u + 0.7, 11.0, 4);
        if (uL == 0) { c = mix(vec3(0.036, 0.060, 0.015), vec3(0.122, 0.162, 0.046), h); c = mix(c, vec3(0.20, 0.19, 0.075), smoothstep(0.55, 0.85, mid) * 0.45); c *= 0.82 + 0.36 * big; }
        else if (uL == 1) { c = mix(vec3(0.30, 0.225, 0.125), vec3(0.52, 0.415, 0.255), h); c *= 0.86 + 0.28 * big; c = mix(c, vec3(0.25, 0.2, 0.13), step(0.985, pn(u * 160.0, 160.0)) * 0.6); }
        else if (uL == 2) { c = mix(vec3(0.046, 0.043, 0.040), vec3(0.235, 0.215, 0.190), h); c = mix(c, vec3(0.26, 0.20, 0.135), smoothstep(0.5, 0.8, big) * 0.45); c = mix(c, vec3(0.10, 0.115, 0.055), smoothstep(0.62, 0.86, mid) * 0.35); }
        else if (uL == 3) { c = mix(vec3(0.72, 0.78, 0.87), vec3(0.90, 0.92, 0.95), h); }
        else if (uL == 4) { c = mix(vec3(0.045, 0.040, 0.018), vec3(0.17, 0.135, 0.06), h); c = mix(c, vec3(0.075, 0.115, 0.028), smoothstep(0.42, 0.66, mid) * 0.8); }
        else c = vec3(h);
        oA = vec4(pow(c, vec3(1.0 / 2.2)), h); oN = vec4(n.xy * 0.5 + 0.5, mix(0.55, 1.0, smoothstep(0.1, 0.55, h)), 1.0);
      }`);
    const f = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindVertexArray(vao); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, S, S); SPK.use(P);
    for (let l = 0; l < 6; l++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texAlb, 0, l); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, texNrm, 0, l); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.uniform1i(P.u('uL'), l); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    for (const t of [texAlb, texNrm]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  }


  /* haze worked out at the corners, and a plainer light for rough things (ground, leaves, grass) */
  const GLSL_VHZ = `out vec4 vHz; vec3 skyC(vec3 d) { float e = max(d.y, 0.0); vec3 c = mix(uHor, uZen, pow(smoothstep(0.0, 0.75, e), 0.62)); float s = max(dot(d, uSun), 0.0); return c + uSunCol * (0.020 * pow(s, 6.0) + 0.055 * pow(s, 48.0)) * (0.35 + 0.65 * exp(-e * 3.0)); }
    vec4 hzOf(vec3 rp) { float d = length(rp); vec3 dir = rp / max(d, 0.001); float dy = rp.y, thin = abs(dy * uAir.y) < 0.001 ? 1.0 : (1.0 - exp(-dy * uAir.y)) / (dy * uAir.y); float f = 1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x * exp(-max(uCam.y - 48.0, 0.0) * uAir.y) * thin); vec3 hz = skyC(normalize(vec3(dir.x, max(dir.y, 0.03), dir.z))); if (uDeepA.x > 0.5) hz = shafts(mix(hz, uGnd, smoothstep(0.0, 0.72, -dir.y)), dir, d); return vec4(hz, min(f, uAir.w)); }`;
  const GLSL_LITE = `in vec4 vHz; vec3 lite(vec3 alb, vec3 n, float ao, float sh) { float nl = max(dot(n, uSun), 0.0); vec3 amb = mix(uGnd, mix(uHor, uZen, 0.55), smoothstep(0.0, 1.0, n.y * 0.5 + 0.5)) * (0.55 + 0.45 * ao) * ao; return uSunCol * sh * nl * (alb + 0.006) + alb * amb + mix(uGnd, uHor, 0.6) * 0.012 * ao; }`;


  /* ===== a map of heights for the water's depth and the long shadows of the mountains ===== */
  let texH; const HN = 448, HS = 3, HX = -672, HZ = -792; land.hx = HX; land.hz = HZ;
  land.askHeights = function (done) { const d = new Float32Array(HN * HN), step = 14; let left = HN / step; for (let a = 0; a < HN; a += step) land.ask({ k: 'rows', x: HX, z: HZ, s: HS, n: HN, a, b: a + step }, () => a * 1e-6, r => { d.set(r, a * HN); if (--left) return;
    texH = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texH); while (gl.getError()) { /* old news */ } gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, HN, HN, 0, gl.RED, gl.FLOAT, d); if (gl.getError()) SPK.notes.push('height picture refused'); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); done(); }); };
  const GLSL_H = `uniform highp sampler2D uHm; uniform vec3 uHp;   // (corner x, corner z, size)
    float hAt(vec2 w) { return textureLod(uHm, (w - uHp.xy) / uHp.z, 0.0).r; }
    float farSun(vec3 w) { float t = 5.0, s = 1.0; for (int i = 0; i < 11; i++) { vec3 q = w + uSun * t; s = min(s, 0.5 + (q.y - hAt(q.xz)) / (t * 0.075)); t *= 1.42; } return smoothstep(0.0, 1.0, clamp(s, 0.0, 1.0)); }`;
  const bindH = (P, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texH); gl.uniform1i(P.u('uHm'), unit); gl.uniform3f(P.u('uHp'), land.hx, land.hz, HN * HS); };

  /* ===== the ground itself: square tiles, small near you and big far away. A big one stays until all four small ones have come ===== */
  const N = 32, ROOT = 1024, MIN = 32, tiles = new Map(); let tileIB, tileN, landP, farP, shadP, shown = [], missing = 0;
  function groundLayout() { const S = 24; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, S, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, S, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, S, 20); }
  function buildTileIndex() {
    const q = [], W = N + 1, base = W * W, id = (i, j) => j * W + i;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); if ((i + j) & 1) q.push(a, c, b, b, c, d); else q.push(a, c, d, a, d, b); }
    const skirt = (s, f, flip) => { for (let i = 0; i < N; i++) { const a = f(i), b = f(i + 1), c = base + s * W + i, d = c + 1; if (flip) q.push(a, b, c, b, d, c); else q.push(a, c, b, b, c, d); } };
    skirt(0, i => id(i, 0), true); skirt(1, i => id(i, N), false); skirt(2, j => id(0, j), false); skirt(3, j => id(N, j), true);
    tileN = q.length; tileIB = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tileIB); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  }
  /* the ground has two programs: the full one near you, and a much simpler one for far away, where the fine grain could not be seen anyway */
  function buildLandPrograms() {
    const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aM; layout(location=3) in float aS; uniform vec3 uO; ${GLSL_VHZ} invariant gl_Position;
      out vec3 vRp, vN; out vec4 vM; out vec2 vAo;
      void main() { vec3 rp = aP + uO; vRp = rp; vN = aN.xyz; vM = aM; vAo = vec2(aN.w, aS); vHz = hzOf(rp); gl_Position = uVP * vec4(rp, 1.0); }`, HEAD = `${SPK.GLSL_NZ} ${GLSL_LITE}
      in vec3 vRp, vN; in vec4 vM; in vec2 vAo; out vec4 outColor; uniform highp sampler2DArray uA, uN; uniform float uSea; const mat2 TW = mat2(0.8, 0.6, -0.6, 0.8);
    /* under water the sand is as bright as it is when dry, and the rock is overgrown with pink and green */
    vec3 seaBed(float sand, float rock, float q, vec3 w, vec3 n) {
      vec3 c = mix(vec3(1.0), vec3(2.75, 2.85, 3.05), sand), an = abs(n); if (rock < 0.05) return c; vec2 s = an.y > 0.66 ? w.xz : an.x > an.z ? w.zy : w.xy, t = texture(uNz, s * 0.0044).rg; vec3 r = mix(vec3(2.35, 1.15, 1.75), vec3(1.10, 1.75, 1.25), smoothstep(0.40, 0.62, t.x)) * (0.75 + 0.6 * q); float a = nzF(s * 0.19 + t.y * 1.5), k = smoothstep(0.54, 0.62, a);   // (and here and there a crust in some bright colour)
      if (k > 0.0) r = mix(r, (0.55 + 0.45 * cos(6.2832 * (textureLod(uNz, s * 0.0011 + 0.37, 0.0).g * 2.0 + vec3(0.0, 0.40, 0.72)))) * vec3(3.6, 2.4, 3.3) * (0.7 + 0.6 * q), k * 0.7); return c * mix(vec3(1.0), r, rock); }
    /* the same on the sea floor, for somebody who is under water himself (see inSea and shafts in core.js) */
    vec3 liteSea(vec3 alb, vec3 n, float ao, float sh, vec3 rp) { vec3 sc = uSunCol * mix(1.0, sh, 0.72), amb = mix(uGnd, mix(uHor, uZen, 0.55), smoothstep(0.0, 1.0, n.y * 0.5 + 0.5)) * (0.55 + 0.45 * ao) * ao; inSea(rp, n, sc, amb); return alb * (sc * max(dot(n, uSun), 0.0) + amb + lampLight(rp, n)); }
`;
    landP = SPK.program(VS, HEAD + `      vec4 T(highp sampler2DArray t, vec2 p, float l, float s, float far) { return mix(texture(t, vec3(p / s, l)), texture(t, vec3(TW * p / (s * 4.3), l)), far); }
      void main() {
        vec3 w = vRp + uCam, n0 = normalize(vN), n = n0, v = normalize(-vRp); float d = length(vRp), far = 0.30 + 0.55 * smoothstep(12.0, 90.0, d);
        float bl = nzF(w.xz * 0.055), b2 = nzV(w.xz * 0.35);
        float rock = smoothstep(0.30, 0.62, vM.y + (bl - 0.5) * 0.35), sand = vM.x, snow = smoothstep(0.28, 0.62, vM.z + (b2 - 0.5) * 0.3), wood = smoothstep(0.35, 0.75, vM.w + (bl - 0.5) * 0.7); wood = max(wood, smoothstep(0.55, 0.9, vM.w) * smoothstep(0.86, 0.66, n0.y)); if (uDeepA.x > 0.5) { vec3 gn = normalize(cross(dFdx(vRp), dFdy(vRp)) + 1e-6); gn *= dot(gn, vRp) > 0.0 ? -1.0 : 1.0; float cl = smoothstep(0.80, 0.55, abs(gn.y)); rock = max(rock, cl); n0 = normalize(mix(n0, gn, cl * 0.5)); }   // (a cliff that stands on one square: rock, and lit evenly, from top to bottom)
        float white = uSnow > 0.0 && uDeepA.x < 0.5 ? uSnow * smoothstep(0.50, 0.74, n0.y + (bl - 0.5) * 0.30) * smoothstep(uSea + 0.85, uSea + 1.45, w.y + (b2 - 0.5) * 0.8) : 0.0; if (white > 0.0) { snow = max(snow, white); wood *= 1.0 - white; }   // (a day in the snow: all but the steep places and the wet sand)
        vec3 an = abs(n0); float stp = smoothstep(0.80, 0.62, an.y); vec2 p = an.y > 0.66 ? w.xz : an.x > an.z ? w.zy : w.xy; bool bare = max(rock, snow) < 1.0, green = bare && sand < 0.95; vec4 a = vec4(0.5), q = vec4(0.5, 0.5, 1.0, 1.0); if (green) { a = T(uA, p, 0.0, 3.4, far); q = T(uN, p, 0.0, 3.4, far); } else { wood = 0.0; if (!bare) sand = 0.0; } if (snow >= 1.0) rock = 0.0;   // (grass wholly under rock, snow or sand is not worked out: the whole sea floor is sand and rock)
        vec3 alb = pow(a.rgb, vec3(2.2)); float hh = a.a, rough = 0.93, f0 = 0.03;
        if (wood > 0.01) { vec4 a2 = T(uA, p, 4.0, 4.2, far), q2 = T(uN, p, 4.0, 4.2, far); float k = clamp((wood - 0.5) * 3.0 + (a2.a - hh) * 1.6 + 0.5, 0.0, 1.0); alb = mix(alb, pow(a2.rgb, vec3(2.2)), k); q = mix(q, q2, k); hh = mix(hh, a2.a, k); }
        if (green) { alb *= 0.80 + 0.46 * nzF(w.xz * 0.012 + 3.0); alb = mix(alb, alb * vec3(1.22, 1.06, 0.72), smoothstep(0.42, 0.72, nzF(w.xz * 0.021 + 9.0)) * 0.5); }
        if (sand > 0.01) { vec4 a2 = T(uA, p, 1.0, 3.8, far), q2 = T(uN, p, 1.0, 3.8, far); float k = clamp((sand - 0.5) * 3.0 + (a2.a - hh) * 0.8 + 0.5, 0.0, 1.0); float wet = smoothstep(uSea + 1.55, uSea + 0.7, w.y); alb = mix(alb, pow(a2.rgb, vec3(2.2)) * mix(1.0, 0.42, wet), k); q = mix(q, q2, k); rough = mix(rough, mix(0.9, 0.38, wet), k); }
        vec3 tn = vec3(q.x * 2.0 - 1.0, 0.0, q.y * 2.0 - 1.0); float ao = q.z; n = normalize(n0 + tn * 0.75 * (1.0 - 0.6 * smoothstep(30.0, 140.0, d)));
        if (rock > 0.01) {
          vec3 bw = pow(abs(n0), vec3(4.0)); bw = max(bw / (bw.x + bw.y + bw.z) - 0.06, 0.0); bw /= bw.x + bw.y + bw.z; float s = 7.5; vec4 ax = vec4(0.0), ay = ax, az = ax, nx = vec4(0.5, 0.5, 1.0, 1.0), ny = nx, nz = nx;
          if (bw.x > 0.0) { ax = T(uA, w.zy, 2.0, s, far); nx = T(uN, w.zy, 2.0, s, far); } if (bw.y > 0.0) { ay = T(uA, w.xz, 2.0, s, far); ny = T(uN, w.xz, 2.0, s, far); } if (bw.z > 0.0) { az = T(uA, w.xy, 2.0, s, far); nz = T(uN, w.xy, 2.0, s, far); }
          vec4 a2 = ax * bw.x + ay * bw.y + az * bw.z; vec3 rn = n0 + (vec3(0.0, nx.y * 2.0 - 1.0, nx.x * 2.0 - 1.0) * bw.x + vec3(ny.x * 2.0 - 1.0, 0.0, ny.y * 2.0 - 1.0) * bw.y + vec3(nz.x * 2.0 - 1.0, nz.y * 2.0 - 1.0, 0.0) * bw.z) * 1.0;
          float k = clamp((rock - 0.5) * 2.6 + (a2.a - hh) * 1.4 + 0.5, 0.0, 1.0); vec3 rc = pow(a2.rgb, vec3(2.2)); float st = nzV(vec2(w.y * 0.75 + bl * 5.0, 3.0)); rc *= 0.82 + 0.40 * st; rc *= mix(1.0, 0.55, smoothstep(uSea + 1.7, uSea + 0.6, w.y));
          alb = mix(alb, rc, k); n = normalize(mix(n, normalize(rn), k)); ao = mix(ao, nx.z * bw.x + ny.z * bw.y + nz.z * bw.z, k); rough = mix(rough, 0.86, k);
        }
        if (snow > 0.01) { vec4 q2 = T(uN, p, 3.0, 9.0, far); vec3 sc = white < 1.0 ? pow(T(uA, p, 3.0, 9.0, far).rgb, vec3(2.2)) : vec3(0.8); alb = mix(alb, sc, snow); n = normalize(mix(n, normalize(n0 + vec3(q2.x * 2.0 - 1.0, 0.0, q2.y * 2.0 - 1.0) * 0.5), snow)); ao = mix(ao, 1.0, snow); rough = mix(rough, 0.62, snow); f0 = 0.035;
          if (white > 0.0) { float dr = nzF(w.xz * 0.033 + 5.0), fi = nzV(w.xz * 2.6); alb = mix(alb, vec3(0.80, 0.865, 0.945) * (0.90 + 0.16 * dr + 0.05 * fi), white); n = normalize(n + vec3(nzF(w.xz * 0.11) - nzF(w.xz * 0.11 + vec2(0.35, 0.0)), 0.0, nzF(w.xz * 0.11 + 7.0) - nzF(w.xz * 0.11 + vec2(7.0, 7.35))) * (1.5 * white)); rough = mix(rough, 0.90, white); } }   // (fresh snow: soft drifts)
        float sh = vAo.y > 0.0 && dot(n, uSun) > 0.0 ? min(shadowAt(vRp, n0), vAo.y) : 0.0;
        if (uDeepA.x > 0.5) { vec3 cw = liteSea(alb * seaBed(sand * (1.0 - rock) * smoothstep(0.55, 0.86, n0.y), rock, b2, w, n0), n, ao * vAo.x, sh, vRp); outColor = vec4(finish(mix(ring(cw, vRp), vHz.rgb, vHz.a)), 1.0); return; }
        vec3 c = rough > 0.7 ? lite(alb, n, ao * vAo.x, sh) + alb * lampLight(vRp, n) : lit(alb, n, v, vRp, rough, f0, ao * vAo.x, sh);
        if (white > 0.0 && d < 60.0) { vec2 gq = w.xz * 11.0; float gh = hash21(floor(gq)), glit = smoothstep(0.45, 0.10, length(fract(gq) - 0.5)) * step(0.965, gh) * smoothstep(0.55, 1.0, sin(gh * 971.0 + dot(v, vec3(23.0, 17.0, 29.0)) + uTime * 0.6)); c += (uSunCol * (0.12 + 0.88 * sh) * 0.50 + uHor * 0.9) * (glit * white * smoothstep(60.0, 18.0, d)); }   // (it glitters as you go past)
        if (w.y < uSea + 0.9) { float dep = uSea + 0.9 - w.y; vec2 cq = w.xz * 0.55; float ca = 1.0 - abs(vnoise(cq + uTime * 0.35) + vnoise(cq * 1.7 - uTime * 0.28) - 1.0); c *= 1.0 + 0.9 * pow(max(ca, 0.0), 7.0) * sh * smoothstep(0.0, 0.8, dep) * exp(-dep * 0.25); }
        outColor = vec4(finish(mix(ring(c, vRp), vHz.rgb, vHz.a)), 1.0);
      }`);
    farP = SPK.program(VS, HEAD + `      vec4 F(highp sampler2DArray t, vec2 p, float l, float s) { return texture(t, vec3(TW * p / (s * 4.3), l)); }
      void main() {
        vec3 w = vRp + uCam, n0 = normalize(vN), n = n0; float bl = nzF(w.xz * 0.055), b2 = nzV(w.xz * 0.35), rock = smoothstep(0.30, 0.62, vM.y + (bl - 0.5) * 0.35), sand = vM.x, snow = smoothstep(0.28, 0.62, vM.z + (b2 - 0.5) * 0.3), wood = smoothstep(0.35, 0.75, vM.w + (bl - 0.5) * 0.7); wood = max(wood, smoothstep(0.55, 0.9, vM.w) * smoothstep(0.86, 0.66, n0.y)); if (uDeepA.x > 0.5) { vec3 gn = normalize(cross(dFdx(vRp), dFdy(vRp)) + 1e-6); gn *= dot(gn, vRp) > 0.0 ? -1.0 : 1.0; float cl = smoothstep(0.80, 0.55, abs(gn.y)); rock = max(rock, cl); n = n0 = normalize(mix(n0, gn, cl * 0.5)); }
        float white = uSnow > 0.0 && uDeepA.x < 0.5 ? uSnow * smoothstep(0.50, 0.74, n0.y + (bl - 0.5) * 0.30) * smoothstep(uSea + 0.85, uSea + 1.45, w.y + (b2 - 0.5) * 0.8) : 0.0; if (white > 0.0) { snow = max(snow, white); wood *= 1.0 - white; }
        vec3 an = abs(n0); vec2 p = an.y > 0.66 ? w.xz : an.x > an.z ? w.zy : w.xy; bool wd = wood > 0.5; vec4 a = F(uA, p, wd ? 4.0 : 0.0, wd ? 4.2 : 3.4); vec3 alb = a.rgb * a.rgb; float ao = 0.86;
        alb *= 0.80 + 0.46 * nzF(w.xz * 0.012 + 3.0); alb = mix(alb, alb * vec3(1.22, 1.06, 0.72), smoothstep(0.42, 0.72, nzF(w.xz * 0.021 + 9.0)) * 0.5);
        if (sand > 0.01) { vec3 a2 = F(uA, p, 1.0, 3.8).rgb; alb = mix(alb, a2 * a2 * mix(1.0, 0.42, smoothstep(uSea + 1.55, uSea + 0.7, w.y)), clamp((sand - 0.5) * 3.0 + 0.5, 0.0, 1.0)); }
        if (rock > 0.01) {
          bool sx = an.x > an.z; vec2 side = sx ? w.zy : w.xy; float up = smoothstep(0.45, 0.80, an.y); vec4 r1 = F(uA, side, 2.0, 7.5), r2 = F(uA, w.xz, 2.0, 7.5), q1 = F(uN, side, 2.0, 7.5), q2 = F(uN, w.xz, 2.0, 7.5); vec2 g1 = q1.xy * 2.0 - 1.0, g2 = q2.xy * 2.0 - 1.0;
          vec3 rc = mix(r1.rgb, r2.rgb, up); rc *= rc; rc *= 0.82 + 0.40 * nzV(vec2(w.y * 0.75 + bl * 5.0, 3.0)); vec3 rn = n0 + mix(sx ? vec3(0.0, g1.y, g1.x) : vec3(g1.x, g1.y, 0.0), vec3(g2.x, 0.0, g2.y), up); float k = clamp((rock - 0.5) * 2.6 + 0.5, 0.0, 1.0); alb = mix(alb, rc, k); n = normalize(mix(n, normalize(rn), k)); ao = mix(ao, mix(q1.z, q2.z, up), k);
        }
        alb = mix(alb, vec3(0.80, 0.85, 0.91), snow); ao = mix(ao, 1.0, snow); if (uDeepA.x > 0.5) { vec3 cw = liteSea(alb * seaBed(sand * (1.0 - rock) * smoothstep(0.55, 0.86, n0.y), rock, b2, w, n0), n, ao * vAo.x, vAo.y, vRp); outColor = vec4(finish(mix(ring(cw, vRp), vHz.rgb, vHz.a)), 1.0); return; } vec3 c = lite(alb, n, ao * vAo.x, vAo.y > 0.0 && dot(n, uSun) > 0.0 ? min(shadowAt(vRp, n0), vAo.y) : 0.0);
        outColor = vec4(finish(mix(ring(c, vRp), vHz.rgb, vHz.a)), 1.0);
      }`);
    shadP = SPK.program(`layout(location=0) in vec3 aP; uniform vec3 uO; invariant gl_Position; void main() { vec3 rp = aP + uO; gl_Position = uVP * vec4(rp, 1.0); }`, `out vec4 outColor; void main() { outColor = vec4(1.0); }`);
  }
  function bindMats(P) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texAlb); gl.uniform1i(P.u('uA'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texNrm); gl.uniform1i(P.u('uN'), 2); SPK.bindNoise(P, 4); gl.uniform1f(P.u('uSea'), SEA); }

  const old = t => frame - t.used > 40;
  const away = (x, z, s) => { const c = SPK.cam; return Math.hypot(Math.max(x - c[0], 0, c[0] - x - s), Math.max(z - c[2], 0, c[2] - z - s)); };
  function want(x, z, s) {
    const k = ((x / MIN + 4096) * 8192 + z / MIN + 4096) * 2048 + s; let t = tiles.get(k);   // (a number, not a text: this is asked hundreds of times for every picture, and every text would be memory made anew)
    if (!t) t = order(k, x, z, s); t.used = frame; return t;
  }
  /* asking for a new piece is a function of its own (so are plant() and sow() below): the small functions in it remember x, z and k, and whatever remembers something is made anew at every call, needed or not. That was several hundred things for every picture */
  function order(k, x, z, s) {
    const t = { k, x0: x, z0: z, size: s, ready: false, used: frame }; tiles.set(k, t); land.ask({ k: 'tile', x, z, s, sun: SPK.E.over || SPK.E.sun }, () => away(x, z, s) / s + (s === ROOT ? -9 : 0), r => { if (tiles.get(k) !== t) return; t.lo = r.lo; t.hi = r.hi; t.vao = gl.createVertexArray(); t.vb = gl.createBuffer(); gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ARRAY_BUFFER, t.vb); gl.bufferData(gl.ARRAY_BUFFER, r.buf, gl.STATIC_DRAW); groundLayout(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tileIB); gl.bindVertexArray(null); t.ready = true; }, () => old(t) && s < ROOT && tiles.delete(k)); return t;
  }
  function pick() {   // which tiles to draw from here
    shown = []; missing = 0; const c = SPK.cam, K = SPK.Q.detail, up = Math.max(0, c[1] - 90);
    const walk = (x, z, s) => {
      const t = want(x, z, s), d = Math.hypot(away(x, z, s), up);
      if (s > MIN && d < s * K) { const h = s / 2, a = want(x, z, h), b = want(x + h, z, h), e = want(x, z + h, h), f = want(x + h, z + h, h); if (a.ready && b.ready && e.ready && f.ready) { walk(x, z, h); walk(x + h, z, h); walk(x, z + h, h); walk(x + h, z + h, h); return; } missing++; }
      if (t.ready) shown.push(t); else missing++;
    };
    const rx = Math.floor(c[0] / ROOT - 0.5) * ROOT, rz = Math.floor(c[2] / ROOT - 0.5) * ROOT; for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) walk(rx + i * ROOT, rz + j * ROOT, ROOT);
    for (const t of shown) t.far = away(t.x0, t.z0, t.size); shown.sort((a, b) => a.far - b.far); land.stats.tiles = shown.length;
    if (frame % 120 === 0 && tiles.size > 420) for (const [k, t] of tiles) if (t.ready && t.size < 512 && frame - t.used > 900) { gl.deleteVertexArray(t.vao); gl.deleteBuffer(t.vb); tiles.delete(k); }
  }
  const planes = new Float32Array(24), boxShown = (pl, x0, y0, z0, x1, y1, z1) => { const c = SPK.cam; return boxInFrustum(pl, x0 - c[0], y0 - c[1], z0 - c[2], x1 - c[0], y1 - c[1], z1 - c[2]); };
  /* can this box throw a shadow into the picture? The six sides of the view, each moved towards the sun by the longest shadow the box can throw before it meets the floor of the shallow sea. (All relative to the camera) */
  const sight = new Float32Array(24); let sightAt = -1;
  const throwsIn = (x0, y0, z0, x1, y1, z1) => {
    if (sightAt !== frame) { sightAt = frame; frustumPlanes(SPK.vp, sight); } const s = SPK.E.sun, L = Math.max(0, y1 + SPK.cam[1] - SEA + 6) / Math.max(s[1], 0.05);
    for (let p = 0; p < 24; p += 4) { const a = sight[p], b = sight[p + 1], c = sight[p + 2]; if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + sight[p + 3] + Math.max(0, -L * (a * s[0] + b * s[1] + c * s[2])) < 0) return false; } return true;
  };
  /* how: 'shadow' or 'depth' only marks where the ground is (that is cheap); 'colour' paints it */
  function drawGround(how) {
    const paint = how === 'colour', c = SPK.cam, pl = frustumPlanes(how === 'shadow' ? SPK.shVP : SPK.vp, planes), tail = SPK.sea.on ? 54 : Math.max(105, SPK.reach + 12); let P = null, lights = 15;   // (under water the haze hides the fine grain much sooner)
    for (const t of shown) {
      if (how === 'shadow' && (t.size > 128 || t.hi + 1 < SEA)) continue; if (!boxShown(pl, t.x0, t.lo - 4, t.z0, t.x0 + t.size, t.hi + 1, t.z0 + t.size)) continue; if (how === 'shadow' && !throwsIn(t.x0 - c[0], t.lo - 4 - c[1], t.z0 - c[2], t.x0 + t.size - c[0], t.hi + 1 - c[1], t.z0 + t.size - c[2])) continue;
      const Q = !paint ? shadP : SPK.Q.oneGround || t.far < tail ? landP : farP; if (Q !== P) { P = Q; SPK.use(P); lights = 15; if (paint) bindMats(P); }
      if (paint && SPK.reached) { const m = SPK.reached(t.x0 - c[0], t.lo - 4 - c[1], t.z0 - c[2], t.x0 + t.size - c[0], t.hi + 1 - c[1], t.z0 + t.size - c[2]); if (m !== lights) SPK.only(P, lights = m); }   // (only the lamps and flames that reach this piece of ground)
      gl.uniform3f(P.u('uO'), t.x0 - c[0], -c[1], t.z0 - c[2]); gl.bindVertexArray(t.vao); gl.drawElements(gl.TRIANGLES, tileN, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
  }
  /* marks where the ground is, a hair too deep, so that nothing hidden behind a hill gets painted, and the ground itself only once */
  function markGround() { gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); drawGround('depth'); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); }

  /* ===== leaves: painted once on a canvas; trees are cards of leaves around a trunk ===== */
  let texLeaf;
  /* (in steps: each takes a moment, and between them the page can do something else) */
  const leafSteps = (() => {
    const S = 512; let g, px, seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const leaf = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,0.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
    return [() => { const cv = document.createElement('canvas'); cv.width = S * 3; cv.height = S; g = cv.getContext('2d');
    // a clump of broad leaves: dark ones first, light ones on top
    for (let k = 0; k < 560; k++) { const t = k / 560, a = r() * 6.283, d = Math.sqrt(r()) * (S * 0.40) * (1 - 0.12 * t), x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.92, L = 0.42 + 0.55 * t + (r() - 0.5) * 0.18, hue = 88 + (r() - 0.5) * 26; leaf(x, y, a + (r() - 0.5) * 2.2, 24 + r() * 20, 7 + r() * 6, `hsl(${hue + 6},${32 + r() * 14}%,${Math.max(7, 33 * L)}%)`); }
    }, () => {
    // a fir branch: a stem with needles hanging both sides, thinning to a tip
    g.save(); g.translate(S, 0); g.lineCap = 'round';
    const spray = (x0, y0, a, len, dep) => { const n = Math.round(len / 5); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + Math.cos(a) * len * t, y = y0 + Math.sin(a) * len * t + t * t * len * 0.10; const nl = (dep ? 17 : 24) * (1 - t * 0.55); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const b = a + s * (0.75 + r() * 0.5); g.strokeStyle = `hsl(${92 + r() * 30},${22 + r() * 12}%,${11 + r() * 15 + t * 8}%)`; g.lineWidth = 2.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * nl, y + Math.sin(b) * nl); g.stroke(); } if (!dep && i > 1 && i % 4 === 0 && t < 0.92) for (const s of [-1, 1]) spray(x, y, a + s * (0.72 + r() * 0.2), len * (0.52 * (1 - t) + 0.10), 1); } g.strokeStyle = '#3a2a1a'; g.lineWidth = dep ? 2 : 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * len * 0.9, y0 + Math.sin(a) * len * 0.9 + len * 0.08); g.stroke(); };
    spray(18, S * 0.44, 0.02, S * 0.92, 0); g.restore();
    }, () => {
    g.save(); g.translate(S * 2, 0);   // a whole fir seen from the side: many drooping sprays, dark inside and light at the tips
    g.fillStyle = '#33241a'; g.beginPath(); g.moveTo(S / 2 - 9, S); g.lineTo(S / 2 + 9, S); g.lineTo(S / 2 + 1, S * 0.06); g.lineTo(S / 2 - 1, S * 0.06); g.fill();
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < 24; k++) {
      const t = Math.min(1, (k + r() * 0.6) / 23.5), y = S * (0.930 - 0.885 * t);
      for (const s of [-1, 1]) {
        const len = S * (0.44 * Math.pow(1 - t, 0.86) + 0.016) * (0.66 + r() * 0.46) * (1 - pass * 0.30), n = Math.max(5, Math.round(len / 4)), droop = 0.24 + r() * 0.20, up = r() * 10 - pass * 4;
        for (let i = 0; i <= n; i++) { const q = i / n, x = S / 2 + s * len * q, yy = y + up + len * (droop * q - 0.10 * q * q); for (let m = 0; m < 5; m++) { const a = Math.PI / 2 - s * (0.1 + r() * 1.35), nl = (6 + 15 * (1 - t)) * (1 - q * 0.62) * (0.6 + r() * 0.7); g.strokeStyle = `hsl(${88 + r() * 36},${20 + r() * 13}%,${4 + pass * 3 + q * q * 15 + t * 4 + r() * 8}%)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.cos(a) * nl, yy + Math.sin(a) * nl); g.stroke(); } }
      }
    }
    g.restore();
    }, () => { px = g.getImageData(0, 0, S * 3, S).data; g = null; texLeaf = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texLeaf); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, S, S, 3);
    }, ...[0, 1, 2].map(l => () => {   // smaller and smaller copies that keep as much leaf showing as the big one
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texLeaf);
      let cur = new Float32Array(S * S * 4), size = S; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 4; c++) cur[(y * S + x) * 4 + c] = px[(y * S * 3 + x + l * S) * 4 + c] / 255;
      const cover = (a, n, k) => { let s = 0; for (let i = 0; i < n * n; i++) if (a[i * 4 + 3] * k > 0.45) s++; return s / (n * n); }, want = cover(cur, S, 1);
      // spread the leaf colour into the see-through parts so the edges do not go dark
      let ar = 0, ag = 0, ab = 0, an = 0; for (let i = 0; i < S * S; i++) if (cur[i * 4 + 3] > 0.5) { ar += cur[i * 4]; ag += cur[i * 4 + 1]; ab += cur[i * 4 + 2]; an++; } for (let i = 0; i < S * S; i++) if (cur[i * 4 + 3] < 0.06) { cur[i * 4] = ar / an; cur[i * 4 + 1] = ag / an; cur[i * 4 + 2] = ab / an; }
      for (let lv = 0; lv < 10; lv++) {
        let k = 1; if (lv) { let lo = 0.4, hi = 6; for (let q = 0; q < 14; q++) { k = (lo + hi) / 2; if (cover(cur, size, k) < want) lo = k; else hi = k; } }
        const u = new Uint8Array(size * size * 4); for (let i = 0; i < size * size; i++) { for (let c = 0; c < 3; c++) u[i * 4 + c] = 255 * Math.min(1, cur[i * 4 + c]); u[i * 4 + 3] = 255 * Math.min(1, cur[i * 4 + 3] * k); }
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, lv, 0, 0, l, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, u); if (size === 1) break;
        const ns = size >> 1, nx = new Float32Array(ns * ns * 4); for (let y = 0; y < ns; y++) for (let x = 0; x < ns; x++) for (let c = 0; c < 4; c++) nx[(y * ns + x) * 4 + c] = (cur[(y * 2 * size + x * 2) * 4 + c] + cur[(y * 2 * size + x * 2 + 1) * 4 + c] + cur[((y * 2 + 1) * size + x * 2) * 4 + c] + cur[((y * 2 + 1) * size + x * 2 + 1) * 4 + c]) / 4; cur = nx; size = ns;
      }
    }), () => { px = null; gl.bindTexture(gl.TEXTURE_2D_ARRAY, texLeaf);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }];
  })();
  /* one tree model: { near, far } meshes. Each point: place, normal, picture spot, which picture (0 leaves, 1 fir, 2 bark), how dark inside, how much it sways */
  const models = [], CUT = [[[0.052, 0.948], [0.973, 0.84], [0.912, 0.088], [0.057, 0.087]], [[-0.004, 0.437], [0.424, 0.943], [1.179, 0.563], [0.454, 0.045]], [[0.04, 1], [0.999, 1], [0.533, 0], [0.436, 0]]];   // (CUT: four corners close around the leaves of each painted picture, so that little empty picture is drawn)
  function treeMesh(kind, far, seed0) {
    let seed = seed0; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, V = [], Q = [];
    const vert = (p, n, u, v, l, ao, sw) => { V.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, l, ao, sw); return V.length / 11 - 1; };
    const tube = (a, b, ra, rb, sides, l) => { const d = v3.norm(v3.sub(b, a)), s = v3.norm(v3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = v3.cross(d, s), L = v3.len(v3.sub(b, a)); const base = V.length / 11; for (let e = 0; e < 2; e++) for (let k = 0; k <= sides; k++) { const q = k / sides * 6.2832, n = v3.add(v3.mul(s, Math.cos(q)), v3.mul(t, Math.sin(q))), c = e ? b : a, R = e ? rb : ra; vert(v3.add(c, v3.mul(n, R)), n, k / sides * 2, e * L * 0.7, l, 0.75, 0); } for (let k = 0; k < sides; k++) { const i = base + k, j = i + sides + 1; Q.push(i, i + 1, j, i + 1, j + 1, j); } };
    const cards = [], card = (c, right, up, w, h, nf, l, ao, sw) => {
      const at = (u, v) => v3.add(c, v3.add(v3.mul(right, (u * 2 - 1) * w), v3.mul(up, (1 - v * 2) * h))), [n0, n1, n2, n3] = [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => nf(at(u, v)));   // (the light stays as it was on the whole card)
      const o = CUT[l].map(([u, v]) => vert(at(u, v), n0.map((_, k) => u + v >= 1 ? n0[k] + (n1[k] - n0[k]) * u + (n2[k] - n1[k]) * (1 - v) : n3[k] + (n2[k] - n3[k]) * u + (n0[k] - n3[k]) * v), u, v, l, ao, sw));
      cards.push([c[1] + 0.7 * Math.hypot(c[0], c[2]), [o[0], o[1], o[2], o[0], o[2], o[3]]]); };
    if (kind === 2) {   // a fir: rings of drooping branches, wide at the bottom
      const Hh = 12.5, nx = far ? 2 : 3; if (!far) tube([0, -0.6, 0], [0, Hh * 0.5, 0], 0.30, 0.14, 6, 4);
      for (let k = 0; k < nx; k++) { const a = k / nx * Math.PI + 0.3, d = [Math.cos(a), 0, Math.sin(a)]; card([0, Hh / 2 - 0.2, 0], d, [0, 1, 0], Hh * 0.40, Hh / 2 + 0.2, p => v3.norm([p[0] * 0.5 - d[2] * 0.25, 0.62, p[2] * 0.5 + d[0] * 0.25]), 2, 0.92, 0.35); }
      if (!far) for (let k = 0; k < 11; k++) {
        const t = k / 10, y = 1.7 + (Hh - 3.4) * t, len = (3.5 * Math.pow(1 - t, 0.85) + 0.5) * (0.85 + r() * 0.25), n = 5, off = r() * 6.28;
        for (let i = 0; i < n; i++) { const a = off + i / n * 6.2832 + (r() - 0.5) * 0.5, out = [Math.cos(a), 0, Math.sin(a)], dir = v3.norm([out[0], -0.34 - 0.16 * (1 - t), out[2]]), side = [-out[2], 0, out[0]], c = v3.add([0, y, 0], v3.mul(dir, len * 0.5)), up = v3.norm(v3.add(side, [0, (r() - 0.5) * 0.7, 0])); card(c, dir, up, len * 0.52, len * 0.26, p => v3.norm([p[0] * 0.5 + out[0] * 0.25, 0.78, p[2] * 0.5 + out[2] * 0.25]), 1, 0.60 + 0.35 * t, 0.25 + t * 0.6); }
      }
    } else {   // a broad tree: a bent trunk, a few boughs, and lobes of leaves
      const birch = kind === 1, Hh = birch ? 8.6 : 7.8, bend = [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9], top = [bend[0], Hh * 0.56, bend[2]]; tube([0, -0.6, 0], [bend[0] * 0.5, Hh * 0.3, bend[2] * 0.5], birch ? 0.20 : 0.36, birch ? 0.16 : 0.25, far ? 4 : 7, birch ? 5 : 4); tube([bend[0] * 0.5, Hh * 0.3, bend[2] * 0.5], top, birch ? 0.16 : 0.25, 0.12, far ? 3 : 6, birch ? 5 : 4);
      const lobes = [], nl = birch ? 6 : 8; for (let k = 0; k < nl; k++) { const a = k / nl * 6.2832 * 1.62 + r() * 0.7, up = k / nl, R = birch ? 0.75 + r() * 0.5 : 1.25 + r() * 0.7, c = [bend[0] + Math.cos(a) * R * (1.1 - up * 0.5), Hh * (birch ? 0.44 : 0.50) + up * Hh * (birch ? 0.46 : 0.36) + (r() - 0.5) * 0.5, bend[2] + Math.sin(a) * R * (1.1 - up * 0.5)]; lobes.push([c, (birch ? 1.05 : 1.45) * (0.85 + r() * 0.35)]); if (!far && k < 5) tube([bend[0] * 0.7, Hh * 0.34 + k * 0.25, bend[2] * 0.7], c, 0.10, 0.03, 4, birch ? 5 : 4); }
      const mid = [bend[0], Hh * 0.62, bend[2]], per = far ? 3 : 9;
      for (const [c, R] of lobes) for (let i = 0; i < per; i++) {
        const y = 1 - 2 * (i + 0.5) / per, q = i * 2.39996 + r(), s = Math.sqrt(1 - y * y), d = [Math.cos(q) * s, y * 0.8 + 0.12, Math.sin(q) * s], p = v3.add(c, v3.mul(d, R * 0.62)), f = v3.norm(v3.add(d, [(r() - 0.5) * 0.9, (r() - 0.2) * 0.7, (r() - 0.5) * 0.9])), right = v3.norm(v3.cross(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = v3.cross(right, f), sz = R * (far ? 1.15 : 0.80) * (0.85 + r() * 0.35), a = r() * 6.28, rr = v3.add(v3.mul(right, Math.cos(a)), v3.mul(up, Math.sin(a))), uu = v3.add(v3.mul(right, -Math.sin(a)), v3.mul(up, Math.cos(a)));
        const hgt = (p[1] - Hh * 0.42) / (Hh * 0.55); card(p, rr, uu, sz, sz, w => v3.norm(v3.add(v3.norm(v3.sub(w, c)), v3.mul(v3.norm(v3.sub(w, mid)), 1.15))), 0, Math.min(1, 0.45 + 0.55 * hgt + (v3.len(v3.sub(p, mid)) - 1) * 0.10), 0.6);
      }
    }
    cards.sort((a, b) => b[0] - a[0]); for (const k of cards) Q.push(...k[1]);   // (seen from above, what is drawn first hides the most)
    return toModel(V, Q, 6000);
  }
  /* points (11 numbers each, see above) and triangles into a model that drawTrees can draw */
  function toModel(V, Q, most) {
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    const lists = [0, 1].map(k => {   // (0: where to draw it in the picture, 1: where it throws a shadow)
      const vao = gl.createVertexArray(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!k) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(Q), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, 32 * 64, gl.DYNAMIC_DRAW); for (const [i, o] of [[4, 0], [5, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null); return { vao, inst, c: 0 }; });
    return { n: Q.length, lists, data: new Float32Array(8 * most) };
  }

  let treeP, treeS; const TREE_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT; layout(location=3) in vec2 aX; layout(location=4) in vec4 aI; layout(location=5) in vec4 aJ;
    out vec3 vRp, vN, vT; out vec4 vC; out vec3 vSn; out float vAo, vFar; ${GLSL_VHZ}
    void main() { float c = cos(aJ.x), s = sin(aJ.x); vec3 p = aP * vec3(aI.w, aI.w * aJ.y, aI.w); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); vec3 n = vec3(aN.x * c + aN.z * s, aN.y, -aN.x * s + aN.z * c);
      vec3 b = aI.xyz - uCam; float sw = aX.y * (0.05 + 0.02 * p.y); p.xz += sw * vec2(sin(uTime * 1.3 + aI.x * 0.7 + p.y * 0.4), cos(uTime * 1.1 + aI.z * 0.8 + p.y * 0.3)); vRp = b + p; vN = n; vT = aT; vAo = aX.x; float bare = aJ.z > 3.5 ? 0.30 : step(1.5, aJ.z); vC = vec4(aJ.z - (aJ.z > 3.5 ? 4.0 : 2.0 * bare), fract(aJ.w), bare, (bare > 0.1 && bare < 0.9 ? 0.15 : 0.55) * uSnow); vSn = vec3(0.0); if (uSnow > 0.0) { bool lf = aT.z < 0.5; float q = fract(dot(aP, vec3(7.13, 3.71, 5.37)) + aI.x * 0.37) - 0.5, e0 = lf ? 0.02 : 0.10 + bare, e1 = lf ? 0.60 : 0.62 + bare * 0.8, i = 1.0 / (e1 - e0); vSn = vec3(((lf ? n.y * 0.62 + q * 0.75 - 0.325 : n.y * 0.45 + q * 0.70 - 0.432) - e0) * i, (lf ? 1.3 : 2.6) * i, bare > 0.9 ? 0.0 : uSnow); } vFar = floor(aJ.w) / 31.0; vHz = hzOf(vRp); gl_Position = uVP * vec4(vRp, 1.0); }`;
  function buildTrees() {
    for (const k of [0, 1, 2]) models.push([treeMesh(k, false, 1234 + k * 77), treeMesh(k, true, 4321 + k * 91), treeMesh(k, false, 991 + k * 53)]);
    treeP = SPK.program(TREE_VS, `${GLSL_LITE} ${SPK.GLSL_NZ} in vec3 vRp, vN, vT; in vec4 vC; in vec3 vSn; in float vAo, vFar; out vec4 outColor; uniform highp sampler2DArray uLf, uA; uniform float uSoft;
      void main() { vec3 n = normalize(vN), v = normalize(-vRp), a; float tr = 0.0, al = 1.0;
        if (vT.z < 2.5) { vec4 t = texture(uLf, vec3(vT.xy, vT.z)); al = clamp((t.a - 0.45) / max(fwidth(t.a), 0.0001) + 0.5, 0.0, 1.0); if (al < (uSoft > 0.5 ? 0.06 : 0.5)) discard; a = pow(t.rgb, vec3(2.2)) * (vT.z < 0.5 ? 1.12 : 1.30); a = mix(vec3(dot(a, vec3(0.3, 0.59, 0.11))), a, 0.86); a *= mix(vec3(0.86, 0.94, 0.82), vec3(1.34, 1.04, 0.66), vC.x * vC.x) * (0.70 + 0.55 * vC.y); tr = vT.z < 0.5 ? 0.26 : 0.10;
          if (uSnow > 0.0) { float k = clamp(vSn.x + dot(t.rgb, vec3(0.3, 0.59, 0.11)) * vSn.y, 0.0, 1.0); k *= k * (2.85 - 1.9 * k) * vSn.z; a = mix(a, vec3(dot(a, vec3(0.34))) * vec3(1.05, 1.15, 1.20) + 0.018, vC.w); a = mix(a, vec3(0.76, 0.83, 0.93), k); tr *= 1.0 - 0.74 * k; } }   // (snow on every branch, here more, there less; one that has been hit by a snowball has lost its own. Nearly all of it is worked out for the corners of the leaves, not for every dot: vSn)
        else { vec4 t = texture(uA, vec3(vT.xy * vec2(0.5, 0.35), 2.0)); a = pow(t.rgb, vec3(2.2)); a = vT.z > 4.5 ? mix(vec3(0.62, 0.60, 0.55), vec3(0.08), smoothstep(0.55, 0.62, nzV(vec2(vT.x * 2.0, vT.y * 9.0)))) : a * vec3(0.72, 0.52, 0.36) * 1.3; }
        float sh = vFar > 0.0 ? min(shadowAt(vRp, n * 2.0), vFar) : 0.0, nl = dot(n, uSun); vec3 c = lite(a, n, vAo, sh) + a * lampLight(vRp, n);
        c += a * uSunCol * tr * sh * (0.35 * smoothstep(-0.7, 0.5, -nl) + 0.9 * pow(max(dot(-v, uSun), 0.0), 5.0)) * vec3(1.15, 1.1, 0.45);
        outColor = vec4(finish(mix(ring(c, vRp), vHz.rgb, vHz.a)), al); }`);
    treeS = SPK.program(`layout(location=0) in vec3 aP; layout(location=2) in vec3 aT; layout(location=3) in vec2 aX; layout(location=4) in vec4 aI; layout(location=5) in vec4 aJ; out vec3 vT;
      void main() { float c = cos(aJ.x), s = sin(aJ.x); vec3 p = aP * vec3(aI.w, aI.w * aJ.y, aI.w); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); float sw = aX.y * (0.05 + 0.02 * p.y); p.xz += sw * vec2(sin(uTime * 1.3 + aI.x * 0.7 + p.y * 0.4), cos(uTime * 1.1 + aI.z * 0.8 + p.y * 0.3)); vT = aT; gl_Position = uVP * vec4(aI.xyz - uCam + p, 1.0); }`, `in vec3 vT; out vec4 outColor; uniform highp sampler2DArray uLf; void main() { if (vT.z < 2.5 && texture(uLf, vec3(vT.xy, vT.z)).a < 0.45) discard; outColor = vec4(1.0); }`);
  }

  const regions = new Map(), RS = 64, ring = []; for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) if (dx * dx + dz * dz <= 68) ring.push([dx, dz]); ring.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]);
  function plant(k, x, z) { const g = { x, z, ready: false, used: frame }; regions.set(k, g); land.ask({ k: 'trees', x, z, sun: SPK.E.over || SPK.E.sun }, () => away(x * RS, z * RS, RS) / 240, r => { Object.assign(g, r); g.ready = true; }, () => old(g) && regions.delete(k)); }
  function askTrees() {
    const c = SPK.cam, cx = Math.floor(c[0] / RS), cz = Math.floor(c[2] / RS), R = SPK.Q.trees + RS;
    for (let i = 0; i < ring.length; i++) { const x = cx + ring[i][0], z = cz + ring[i][1], k = x * 65536 + z; const g = regions.get(k), near = away(x * RS, z * RS, RS) <= R; if (g) { if (near) g.used = frame; continue; } if (!near) continue; plant(k, x, z); }
    if (frame % 120 === 60 && regions.size > 330) for (const [k, g] of regions) if (g.ready && frame - g.used > 900) regions.delete(k);
  }
  /* which trees can be seen from here (or can throw a shadow into the picture) is worked out and handed over before anything is drawn: handing over in the middle would make Safari stop a step and start it again */
  /* special: models that stand in one place only ({ n, lists, box: [six numbers] }), drawn as long as there is snow. room: places [x, z, how far] without other trees, then */
  const special = [], room = []; land.special = special; land.room = room; land.CUT = CUT;
  land.addTree = function (V, Q, x, y, z, size, yaw, r, h) { const m = toModel(V, Q, 1); m.data.set([x, y, z, size, yaw, 1, 4.12, 31.72]); for (const l of m.lists) { gl.bindBuffer(gl.ARRAY_BUFFER, l.inst); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); } gl.bindBuffer(gl.ARRAY_BUFFER, null); m.box = [x - r, y - 1, z - r, x + r, y + h, z + r]; special.push(m); return m; };
  const cleared = (x, z) => { for (const c of room) if ((x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2] * c[2]) return true; return false; };
  /* the tree that something of size r touches at this place, or null: a number for shed(), and where it stands. (For snowballs) */
  const TOPS = [8.4, 9.2, 12.4], FEET = [2.6, 3.0, 1.2], WIDE = [2.7, 1.9, 2.9], touched = { g: null, a: null, i: 0, x: 0, y: 0, z: 0, size: 1, top: 0, kind: 0, bare: false };
  land.treeAt = function (x, y, z, r) {
    for (let e = 0; e < 4; e++) {   // (a crown may reach over from the next square)
      const X = x + (e & 1 ? 4 : -4), Z = z + (e & 2 ? 4 : -4), g = regions.get(Math.floor(X / RS) * 65536 + Math.floor(Z / RS)); if (!g || !g.ready) continue;
      for (let kind = 0; kind < 3; kind++) { const a = g.a[kind], top = TOPS[kind], foot = FEET[kind], wide = WIDE[kind]; for (let i = 0; i < a.length; i += 8) { const dx = a[i] - x, dz = a[i + 2] - z, k = a[i + 3], w = wide * k + r; if (dx * dx + dz * dz > w * w) continue; const h = (y - a[i + 1]) / k; if (h < foot - r || h > top + r) continue; if (kind === 2 && Math.sqrt(dx * dx + dz * dz) > w * (1.05 - 0.9 * h / top) + r) continue; if (room.length && SPK.snow > 0 && cleared(a[i], a[i + 2])) continue; const t = touched; t.g = g; t.a = a; t.i = i; t.x = a[i]; t.y = a[i + 1]; t.z = a[i + 2]; t.size = k; t.top = top * k; t.kind = kind; t.bare = a[i + 6] > 1.5; return t; } }
    } return null;
  };
  /* its snow falls off (or lies on it again) */
  land.shed = function (t, bare) { const v = t.a[t.i + 6]; if (bare !== v > 1.5) t.a[t.i + 6] = bare ? v + 2 : v - 2; };
  function gatherTrees(k) {
    const sh = k === 1, c = SPK.cam, pl = frustumPlanes(sh ? SPK.shVP : SPK.vp, planes), far2 = SPK.Q.trees * SPK.Q.trees, near2 = sh && SPK.sky.name === 'storm' ? 0 : SPK.Q.near * SPK.Q.near,   // (in the storm the plainer trees are good enough to throw the faint shadows: they cost less than half)
      cx = Math.floor(c[0] / RS), cz = Math.floor(c[2] / RS);
    for (const m of models) for (const q of m) q.lists[k].c = 0; let n = 0; const free = SPK.snow > 0 && room.length > 0; for (const m of special) { const b = m.box; m.lists[k].c = SPK.snow > 0 && boxShown(pl, b[0], b[1], b[2], b[3], b[4], b[5]) ? 1 : 0; }
    for (const [dx, dz] of ring) {
      if (sh && dx * dx + dz * dz > 9) break; const g = regions.get((cx + dx) * 65536 + cz + dz); if (!g || !g.ready || g.hi < g.lo || !boxShown(pl, g.x * RS - 4, g.lo, g.z * RS - 4, g.x * RS + RS + 4, g.hi, g.z * RS + RS + 4)) continue; if (sh && !throwsIn(g.x * RS - 4 - c[0], g.lo - c[1], g.z * RS - 4 - c[2], g.x * RS + RS + 4 - c[0], g.hi + 2 - c[1], g.z * RS + RS + 4 - c[2])) continue;
      for (let kind = 0; kind < 3; kind++) { const a = g.a[kind], M = models[kind]; for (let i = 0; i < a.length; i += 8) { const X = a[i] - c[0], Y = a[i + 1] - c[1], Z = a[i + 2] - c[2], d2 = X * X + Y * Y + Z * Z; if (d2 > far2 || !boxInFrustum(pl, X - 8, Y - 2, Z - 8, X + 8, Y + 19, Z + 8)) continue; if (free && cleared(a[i], a[i + 2])) continue; if (sh && !throwsIn(X - 8, Y - 2, Z - 8, X + 8, Y + 19, Z + 8)) continue; const m = M[d2 > near2 ? 1 : (a[i + 6] > 1.5 ? a[i + 6] - 2 : a[i + 6]) > 0.5 ? 2 : 0], l = m.lists[k]; if (l.c >= 6000) continue; const D = m.data, o = l.c * 8; D[o] = a[i]; D[o + 1] = a[i + 1]; D[o + 2] = a[i + 2]; D[o + 3] = a[i + 3]; D[o + 4] = a[i + 4]; D[o + 5] = a[i + 5]; D[o + 6] = a[i + 6]; D[o + 7] = a[i + 7]; l.c++; n++; } }
    }
    for (const m of models) for (const q of m) { const l = q.lists[k]; if (l.c) { gl.bindBuffer(gl.ARRAY_BUFFER, l.inst); gl.bufferData(gl.ARRAY_BUFFER, q.data.subarray(0, l.c * 8), gl.DYNAMIC_DRAW); } } gl.bindBuffer(gl.ARRAY_BUFFER, null); if (!sh) land.stats.trees = n;
  }
  function drawTrees() {
    const sh = SPK.pass === 'shadow', P = sh ? treeS : treeP, k = sh ? 1 : 0;
    SPK.use(P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texLeaf); gl.uniform1i(P.u('uLf'), 1); const soft = !sh && SPK.samples > 1; if (!sh) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texAlb); gl.uniform1i(P.u('uA'), 2); SPK.bindNoise(P, 4); gl.uniform1f(P.u('uSoft'), soft ? 1 : 0); }
    gl.disable(gl.CULL_FACE); if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (const i of [0, 2, 1]) for (const m of models) { const q = m[i], l = q.lists[k]; if (l.c) { gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, l.c); } } for (const q of special) if (q.lists[k].c) { gl.bindVertexArray(q.lists[k].vao); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, 1); }
    if (soft) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0);
  }

  /* ===== grass: real blades, only when you are low and only close by ===== */
  let grassP, grassM; const cells = new Map(), GC = 8, GR = 5;
  function buildGrass() {
    const V = [], Q = []; let seed = 99; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let b = 0; b < 9; b++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.42, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.283, w = 0.026 + r() * 0.018, hh = 0.30 + r() * 0.42, lean = 0.10 + r() * 0.30, dx = Math.cos(f), dz = Math.sin(f), i = V.length / 5; for (const [t, k] of [[0, 1], [0.55, 0.72], [1, 0]]) { const cx = x - dz * lean * hh * t * t, cz = z + dx * lean * hh * t * t; if (k) V.push(cx - dx * w * k, hh * t, cz - dz * w * k, t, b, cx + dx * w * k, hh * t, cz + dz * w * k, t, b); else V.push(cx, hh * t, cz, t, b); } Q.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(Q), gl.STATIC_DRAW); const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, 32 * TUFTS, gl.DYNAMIC_DRAW); for (const [i, o] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null); grassM = { vao, n: Q.length, inst, data: new Float32Array(8 * TUFTS) };
    grassP = SPK.program(`layout(location=0) in vec3 aP; layout(location=1) in vec2 aX; layout(location=2) in vec4 aI; layout(location=3) in vec4 aJ; out vec3 vRp, vN; out float vT; out vec3 vC;
      void main() { float c = cos(aI.w), s = sin(aI.w), k = aJ.x * (1.0 - 0.42 * uSnow); vec3 p = aP * k; p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); vec3 b = aI.xyz - uCam; float wd = aX.x * aX.x * (0.07 + 0.06 * sin(uTime * 1.7 + aI.x * 0.55 + aI.z * 0.4)); p.x += wd; p.z += wd * 0.5; p.y += (aJ.y * p.x + aJ.z * p.z);
        vRp = b + p; vN = normalize(vec3(-aJ.y, 1.0, -aJ.z) + vec3(sin(aX.y * 2.4 + aI.w), 0.0, cos(aX.y * 2.4 + aI.w)) * 0.45); vT = aX.x; vC = vec3(aJ.w, fract(aX.y * 0.37 + aI.w), 0.0); gl_Position = uVP * vec4(vRp, 1.0); }`,
      `in vec3 vRp, vN, vC; in float vT; out vec4 outColor; void main() { vec3 n = normalize(vN), v = normalize(-vRp); vec3 a = mix(vec3(0.040, 0.066, 0.017), vec3(0.150, 0.190, 0.055), vT) * (0.70 + 0.55 * vC.y); a = mix(a, a * vec3(1.55, 1.10, 0.68), vC.x * 0.7); if (uSnow > 0.0) a = mix(a, mix(vec3(0.34, 0.27, 0.15), vec3(0.62, 0.66, 0.70), vT), 0.72 * uSnow); float sh = shadowAt(vRp, n); vec3 c = lit(a, n, v, vRp, 0.75, 0.03, 0.45 + 0.55 * vT, sh); c += a * uSunCol * 0.55 * vT * sh * pow(max(dot(-v, uSun), 0.0), 3.0); outColor = vec4(finish(air(c, vRp)), 1.0); }`);
  }

  function sow(k, x, z) { const q = { a: null, used: frame }; cells.set(k, q); land.ask({ k: 'grass', x, z }, () => 0.3 + away(x * GC, z * GC, GC) / 40, r => { q.a = r; }, () => old(q) && cells.delete(k)); return q; }
  function gatherGrass(ground) {
    const c = SPK.cam; land.stats.tufts = 0; if (!SPK.Q.grass || c[1] - ground > 24) return; const pl = frustumPlanes(SPK.vp, planes), D = grassM.data, most = Math.floor(TUFTS * SPK.Q.grass), ccx = Math.floor(c[0] / GC), ccz = Math.floor(c[2] / GC); let n = 0;
    for (let dz = -GR; dz <= GR; dz++) for (let dx = -GR; dx <= GR; dx++) {
      if (dx * dx + dz * dz > GR * GR + 1) continue; const x = ccx + dx, z = ccz + dz, k = x * 65536 + z; let q = cells.get(k); if (!q) q = sow(k, x, z); q.used = frame;
      const a = q.a; if (!a || !a.length || !boxShown(pl, x * GC - 1, ground - 30, z * GC - 1, x * GC + GC + 1, ground + 40, z * GC + GC + 1)) continue; const thin = (dx * dx + dz * dz > (GR - 2) * (GR - 2) ? 16 : 8) * (SPK.snow > 0.5 ? 5 : 1); for (let i = 0; i < a.length && n < most; i += thin) { if (land.mown && land.mown(a[i], a[i + 2])) continue; const o = n * 8; for (let e = 0; e < 8; e++) D[o + e] = a[i + e]; n++; }
    }
    if (frame % 120 === 30 && cells.size > 260) for (const [k, q] of cells) if (q.a && frame - q.used > 600) cells.delete(k);
    land.stats.tufts = n; if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, grassM.inst); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, n * 8), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  function drawGrass() {
    const n = land.stats.tufts; if (!n) return; SPK.use(grassP); gl.disable(gl.CULL_FACE); gl.bindVertexArray(grassM.vao); gl.drawElementsInstanced(gl.TRIANGLES, grassM.n, gl.UNSIGNED_SHORT, 0, n); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE);
  }

  /* ===== the sea ===== */
  let waterP, waterV;
  function buildWater() {
    waterP = SPK.program(`layout(location=0) in vec2 aP; uniform float uY; out vec3 vRp; void main() { vRp = vec3(aP.x, uY - uCam.y, aP.y); gl_Position = uVP * vec4(vRp, 1.0); }`, `in vec3 vRp; out vec4 outColor; uniform highp sampler2DArray uN, uA; uniform float uSea, uPart; ${GLSL_H}
      void main() { vec3 w = vRp + uCam, v = normalize(-vRp); float d = length(vRp); vec2 uv = abs((w.xz - uHp.xy) / uHp.z - 0.5); float gh = max(uv.x, uv.y) < 0.499 ? hAt(w.xz) + 1.0 : uSea - 24.0, dep = max(w.y - gh, 0.0), deep = 1.0 - exp(-dep / max(v.y, 0.16) * 0.30); if (uPart > 0.5 && (deep > 0.985) != (uPart < 1.5)) discard;
        vec2 p = w.xz; vec2 n1 = texture(uN, vec3(p / 7.0 + uTime * vec2(0.020, 0.012), 5.0)).xy - 0.5, n2 = texture(uN, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 17.0 - uTime * vec2(0.011, 0.016), 5.0)).xy - 0.5, n3 = texture(uN, vec3(p / 61.0 + uTime * vec2(0.004, -0.005), 5.0)).xy - 0.5;
        float calm = 1.0 / (1.0 + d * 0.012); vec2 g = (n1 * 0.55 + n2 * 0.75) * calm + n3 * 0.7 * (0.35 + 0.65 * calm); vec3 n = normalize(vec3(g.x * 0.42, 1.0, g.y * 0.42)); n = normalize(n + v * max(0.0, 0.02 - dot(n, v)));
        float ice = 0.0, crk = 0.0; if (uSnow > 0.0 && dep < 4.0) { float e1 = texture(uA, vec3(p / 31.0, 5.0)).a, e2 = texture(uA, vec3(p / 8.5, 5.0)).a; ice = uSnow * smoothstep(1.75, 1.62, dep + (e1 - 0.5) * 3.0 + (e2 - 0.5) * 0.9); vec4 rk = texture(uA, vec3(p / 23.0 + 0.4, 2.0)); crk = smoothstep(0.30, 0.20, rk.a) + 0.55 * smoothstep(0.47, 0.50, rk.a) * smoothstep(0.53, 0.50, rk.a); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), ice * 0.93)); }   // (a day in the snow: ice near the beach, with cracks in it)
        float nv = max(dot(n, v), 0.0), F = 0.02 + 0.98 * five(1.0 - nv); F = min(F, 0.86); vec3 r = reflect(-v, n); r.y = abs(r.y); float sh = shadowAt(vRp, vec3(0.0, 1.0, 0.0));
        vec3 sk = skyCol(r); vec3 h = normalize(uSun + v + 0.00001); float st = smoothstep(0.30, 0.55, v.y), nh = max(dot(n, h), 0.0), sp = pow(nh, mix(520.0, 1800.0, st)) * 9.0 + pow(nh, 60.0) * mix(0.20, 0.05, st); vec3 light = uSunCol * (0.25 + 0.75 * sh) * max(uSun.y, 0.0) + mix(uHor, uZen, 0.5) * 0.9;
        vec3 body = mix(vec3(0.030, 0.205, 0.185), vec3(0.004, 0.038, 0.075), 1.0 - exp(-dep * 0.19)) * light; body += vec3(0.02, 0.16, 0.13) * light * pow(max(0.0, 1.0 - nv), 2.0) * 0.12; body += mix(uHor, uZen, 0.35) * (0.16 * (1.0 - smoothstep(0.28, 0.40, uSun.y)) * (0.85 + 3.0 * abs(g.x)));   // (when the sun is low the waves carry the colour of the sky)
        if (uDeepB.w > 0.0) { vec2 q = vRp.xz - uDeepB.xy; body += vec3(0.008, 0.20, 0.18) * uDeepB.w * exp(-dot(q, q) * 0.0010); }   // (the sixth lamp shines up from the sea floor)
        float thick = dep / max(v.y, 0.16), al = 1.0 - exp(-thick * 0.30); vec3 c = mix(body, sk, F) + uSunCol * sp * sh; float a = mix(al, 1.0, F);
        float fo = texture(uA, vec3(p / 5.5 + uTime * vec2(0.012, 0.02), 5.0)).r, band = sin(dep * 5.2 - uTime * 0.9 + fo * 3.0) * 0.5 + 0.5, foam = smoothstep(0.62, 0.0, dep) * smoothstep(0.38, 0.62, fo + (0.5 - dep) * 0.5) + smoothstep(1.5, 0.3, dep) * smoothstep(0.80, 1.0, band) * smoothstep(0.45, 0.6, fo) * 0.7; foam *= smoothstep(260.0, 60.0, d) * (1.0 - ice);
        c = mix(c, vec3(0.82, 0.86, 0.88) * (uSunCol * 0.30 * sh + uHor * 0.75), clamp(foam, 0.0, 0.9)); a = max(a, clamp(foam, 0.0, 0.9)); if (ice > 0.0) { float sn = smoothstep(0.53, 0.66, texture(uA, vec3(p / 17.0 + 0.3, 5.0)).a) * 0.90; vec3 lg = uSunCol * (max(uSun.y, 0.0) * sh * 0.95) + mix(uHor, uZen, 0.5) * 0.95, ic = mix(mix(vec3(0.20, 0.46, 0.60), vec3(0.62, 0.80, 0.90), clamp(crk * 0.8 + 0.15, 0.0, 1.0)), vec3(0.80, 0.865, 0.945), sn) * lg; ic = mix(ic, sk, F * (1.0 - sn)); c = mix(c, ic, ice); a = max(a, ice * mix(0.86, 1.0, sn)); } a *= smoothstep(0.0, 0.10, dep);
        outColor = vec4(finish(air(c, vRp)), a); }`);
    waterV = gl.createVertexArray(); gl.bindVertexArray(waterV); const b = gl.createBuffer(), q = [], ring = [0, 40, 120, 400, 2500], M = 24; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < ring.length - 1; k++) for (let i = 0; i < M; i++) { const a0 = i / M * 6.28319, a1 = (i + 1) / M * 6.28319, A = [Math.cos(a0) * ring[k], Math.sin(a0) * ring[k]], B = [Math.cos(a1) * ring[k], Math.sin(a1) * ring[k]], C = [Math.cos(a1) * ring[k + 1], Math.sin(a1) * ring[k + 1]], D = [Math.cos(a0) * ring[k + 1], Math.sin(a0) * ring[k + 1]]; q.push(...A, ...C, ...D); if (k) q.push(...A, ...B, ...C); } waterV.n = q.length / 2; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }
  /* part 0: all of it, see-through; 1: only the deep water, solid; 2: only the shallows, see-through */
  function drawWater(part) {
    SPK.use(waterP); gl.uniform1f(waterP.u('uY'), SEA + 0.875); gl.uniform1f(waterP.u('uSea'), SEA); gl.uniform1f(waterP.u('uPart'), part); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texNrm); gl.uniform1i(waterP.u('uN'), 2); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texAlb); gl.uniform1i(waterP.u('uA'), 1); bindH(waterP, 3);
    if (part !== 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } gl.disable(gl.CULL_FACE); gl.bindVertexArray(waterV); gl.drawArrays(gl.TRIANGLES, 0, waterV.n); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
  }


  /* the steps of getting ready, one at a time so the page can show how far it is */
  land.steps = [bakeMaterials, buildTileIndex, buildLandPrograms, ...leafSteps, buildTrees, buildGrass, buildWater];
  land.update = function () { frame++; pick(); askTrees(); };
  /* hands over this picture's trees and grass; after the camera and the shadow's direction are set, before the first thing is drawn */
  land.gather = function (ground) { if (!SPK.Q.noTrees) { if (!SPK.Q.noShadow) gatherTrees(1); gatherTrees(0); } gatherGrass(ground); };
  land.settled = () => missing === 0 && land.stats.waiting === 0;
  land.shadows = function () { drawGround('shadow'); if (!SPK.Q.noTrees) drawTrees(); };
  /* everything but the dragon and the sky, in the order that costs least: nearest things first, nothing painted that something else will hide.
     plain: the simple order, only there to be measured against */
  land.solid = function () { const Q = SPK.Q; if (Q.plain) { drawGround('colour'); if (!Q.noTrees) drawTrees(); drawGrass(); return; } markGround(); if (!Q.noTrees) drawTrees(); drawGrass(); if (!Q.noWater) drawWater(1); drawGround('colour'); };
  /* only the ground, without trees, grass and sea: the sea floor, seen from under water */
  land.bed = function () { drawGround('colour'); };
  /* the sun stands somewhere else (another hour of the day): forget every square and every tree, they come again with new light */
  land.relight = function () { for (const t of tiles.values()) if (t.vao) { gl.deleteVertexArray(t.vao); gl.deleteBuffer(t.vb); } tiles.clear(); regions.clear(); };
  land.clear = function () { const Q = SPK.Q; if (!Q.noWater) drawWater(Q.plain ? 0 : 2); };
  /* the painted ground pictures, for other parts to use: both are arrays of layers (0 grass, 1 sand, 2 rock, 3 snow, 4 forest floor, 5 ripples). alb: colour (screen colours, height in the fourth), nrm: slope x, slope y, shade */
  land.mats = () => ({ alb: texAlb, nrm: texNrm, leaf: texLeaf });
  land.count = () => ({ tiles: tiles.size, regions: regions.size, cells: cells.size });
})();
