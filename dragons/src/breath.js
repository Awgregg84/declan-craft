/* ===== Everything see-through: breath, flames, sparks, smoke, and light in the air. Three kinds of things, three calls to the chip:
   1. sprites: up to 700 small soft pictures that are born, fly and fade. Plain script moves them; they are drawn in one go, from far to near. With them go
      the halos and the little lights of a trail, which are told anew for every picture;
   2. flames that stand in one place or are carried: a bent ribbon each, its look is worked out in the shader;
   3. light in the air (beams, lantern cones): how much light the eye looks through is worked out exactly for every dot, so that there is no edge to see ===== */
(function () {
  'use strict';
  const SPK = window.SPK, fx = SPK.fx = { stats: { alive: 0, draws: 0 } }, TAU = Math.PI * 2, REACH = 26; let SEA = 28.9;   // (SEA: sprites melt away at the surface; under water there is none)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const dice = new Int32Array([20261224]), rnd = () => { let d = dice[0]; d ^= d << 13; d ^= d >>> 17; d ^= d << 5; dice[0] = d; return (d >>> 0) / 4294967296; }, any = (a, b) => a + (b - a) * rnd();   // (dice of our own: the same scene always gives the same picture)

  /* ================================================= the sprites: what they are ================================================= */
  const MOST = 700, MORE = 160, PER = 20;   // (living ones; those told anew for every picture; numbers handed over for each)
  const FIRE = 0, FROST = 1, CLOUD = 2, GLOW = 3, DROP = 4, ICE = 5, HEART = 6, STAR = 7, RING = 8, GUST = 9;   // what one looks like
  const own = () => new Float32Array(MOST + 1), DYED = new Uint8Array(MOST + 1);   // (one place too many: when all are taken, the numbers of a new one go there, and nobody ever looks)
  const X = own(), Y = own(), Z = own(), VX = own(), VY = own(), VZ = own(), DRAG = own(), PULL = own(), AGE = own(), LIFE = own(), BIG0 = own(), BIG1 = own(), TURN = own(), SPIN = own(), SEED = own(), LOOK = own(),
    CR = own(), CG = own(), CB = own(), DENSE = own(), COVER = own(), RISE = own(), FALL = own(), LONG = own(), EXTRA = own(), MARK = own(), NEXT = own(), SOIL = own();
  /* breath flies along a way of its own: s = how far it has come; the place is JX * s + BX * s * s, on top of what the dragon's own speed adds */
  const JX = own(), JY = own(), JZ = own(), BX = own(), BY = own(), BZ = own(), FAR = own(), TIME = own(), WAY = own();
  const order = new Uint16Array(MOST), spare = new Uint16Array(MOST), near = new Float32Array(MOST + 1), D = new Float32Array((MOST + MORE) * PER);
  let count = 0, left = MOST; for (let i = 0; i < MOST; i++) spare[i] = MOST - 1 - i;

  function born(look, x, y, z, vx, vy, vz, life, big0, big1) {
    let i = MOST; if (left > 0) { i = spare[--left]; order[count++] = i; }
    X[i] = x; Y[i] = y; Z[i] = z; VX[i] = vx; VY[i] = vy; VZ[i] = vz; LIFE[i] = life; BIG0[i] = big0; BIG1[i] = big1; LOOK[i] = look; AGE[i] = 0; DRAG[i] = 1; PULL[i] = 0; TURN[i] = rnd() * TAU; SPIN[i] = 0; SEED[i] = rnd();
    DYED[i] = 0; CR[i] = CG[i] = CB[i] = DENSE[i] = COVER[i] = 1; RISE[i] = 0.1; FALL[i] = 0.5; LONG[i] = 0; EXTRA[i] = 0; FAR[i] = 0; WAY[i] = 0; MARK[i] = 0; NEXT[i] = 0; SOIL[i] = SEA; return i;
  }
  const tint = (i, r, g, b, dense) => { CR[i] = r; CG[i] = g; CB[i] = b; DENSE[i] = dense; };
  const TICK = new Float64Array(1);   // (how long the next step is. Kept here, because a number handed to a function 700 times a picture can mean 700 crumbs of memory)
  function step(i) {   // one sprite flies on by TICK[0] seconds
    const dt = TICK[0], k = DRAG[i], q = Math.exp(-k * dt), e = k > 0.001 ? (1 - q) / k : dt, h = PULL[i] * dt * 0.5; VY[i] += h; X[i] += VX[i] * e; Y[i] += VY[i] * e; Z[i] += VZ[i] * e; VX[i] *= q; VY[i] = VY[i] * q + h; VZ[i] *= q; TURN[i] += SPIN[i] * dt;
    if (FAR[i] > 0) { const u = Math.min(1, AGE[i] / TIME[i]), s = FAR[i] * u * (1.8 - 0.8 * u), o = WAY[i], a = s - o, b = s * s - o * o; X[i] += JX[i] * a + BX[i] * b; Y[i] += JY[i] * a + BY[i] * b; Z[i] += JZ[i] * a + BZ[i] * b; WAY[i] = s; }
  }

  const since = (i, ago) => { AGE[i] = ago; TICK[0] = ago; step(i); };   // (one that was born a little while ago, between two pictures: put where it would be by now)

  /* ================================================= the shaders ================================================= */
  /* haze and film as in core.js, but worked out at the corners of a sprite only, not for every dot */
  const AIR = `
  vec3 skyCol(vec3 d) { float e = max(d.y, 0.0), s = max(dot(d, uSun), 0.0); return mix(uHor, uZen, pow(smoothstep(0.0, 0.75, e), 0.62)) + uSunCol * (0.020 * pow(s, 6.0) + 0.055 * pow(s, 48.0)) * (0.35 + 0.65 * exp(-e * 3.0)); }
  vec4 haze(vec3 rp) {
    float d = length(rp), dy = rp.y, thin = abs(dy * uAir.y) < 0.001 ? 1.0 : (1.0 - exp(-dy * uAir.y)) / (dy * uAir.y); vec3 w = rp / max(d, 0.001);
    float f = 1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x * exp(-max(uCam.y - 48.0, 0.0) * uAir.y) * thin); return vec4(skyCol(normalize(vec3(w.x, max(w.y, 0.03), w.z))), min(f, uAir.w));
  }
  vec3 film(vec3 c) { c *= uExpo; float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
  float dim() { return clamp(0.45 / (uSunCol.g * 0.15 + uHor.g), 0.38, 1.0); }   // 1 on a murky day, small in full sun`;
  /* the colours of fire and of frost, already as they are on the screen. h: 0 dark red, 0.4 red-orange, 0.7 yellow-orange, 1 and more nearly white */
  const HOT = `vec3 hot(float h) { return vec3(smoothstep(-0.28, 0.40, h), smoothstep(0.10, 1.02, h) * 0.97, smoothstep(0.58, 1.38, h) * 0.90); }
  vec3 cold(float h) { return mix(mix(vec3(0.16, 0.42, 0.86), vec3(0.52, 0.80, 1.0), smoothstep(-0.3, 0.35, h)), vec3(0.97, 1.0, 1.0), smoothstep(0.25, 1.05, h)); }`;

  /* aP: place, size. aV: drawn out along (blocks), turned by. aC: colour, how dense. aK: age 0..1, chance number, look, how high the ground or the sea is under it. aE: how much it covers, a number of its own; for breath: how fast it flies, how wide the stream is there */
  const SPRITE_VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aV; layout(location=3) in vec4 aC; layout(location=4) in vec4 aK; layout(location=5) in vec4 aE;
  uniform vec3 uRt, uUp, uSide, uIn; out vec2 vQ, vL;   // (uIn: light from all sides inside the mountain)
  out vec4 vN, vA, vB, vK; out float vY; out vec3 vD, vE; ${AIR}
  /* what the body of a breath is mixed from: a deep colour and a bright one, white on top. As its tribe has it: red and yellow, or two blues */
  void dyes(float look, float sd, float u) {
    float k = floor(fract(look) * 12.5 + 0.5); bool ice = look > 0.9; vD = ice ? vec3(0.16, 0.42, 0.86) : vec3(1.0, 0.0, 0.0); vE = ice ? vec3(0.52, 0.80, 1.0) : vec3(1.0, 1.0, 0.0); if (look > 1.5 || k < 0.5) return;
    if (k < 1.5) { vD = ice ? vec3(0.44, 0.16, 0.90) : vec3(0.02, 0.10, 1.0); vE = ice ? vec3(0.80, 0.56, 1.0) : vec3(0.10, 0.76, 1.0); } else if (k < 2.5) { vD = ice ? vec3(0.04, 0.58, 0.30) : vec3(0.0, 0.58, 0.05); vE = ice ? vec3(0.48, 1.0, 0.70) : vec3(0.66, 1.0, 0.10); } else if (k < 3.5) { vD = ice ? vec3(0.20, 0.46, 0.88) : vec3(1.0, 0.46, 0.0); vE = ice ? vec3(0.98, 0.90, 0.60) : vec3(1.0, 0.95, 0.34); }
    else if (k < 4.5) { vec3 h = clamp(abs(fract(sd - u * 0.12 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); h = h * h * (3.0 - 2.0 * h); vD = ice ? mix(h, vec3(0.55, 0.75, 1.0), 0.25) : h * 0.92 + 0.02; vE = mix(h, vec3(1.0), ice ? 0.55 : 0.30); } else { vD = ice ? vec3(0.46, 0.52, 0.74) : vec3(0.36, 0.43, 0.74); vE = ice ? vec3(0.86, 0.91, 1.0) : vec3(0.82, 0.90, 1.0); }
  }
  void main() {
    vec3 c = aP.xyz - uCam, C = aC.rgb, p; float d = max(length(c), 0.01), u = aK.x, look = aK.z, s = max(aP.w, d * 0.0011), lg = 1.0, l = 0.0; vec3 f = c / d; vec2 e = vec2(1.0, 0.0); if (look > 5.5 && look < 7.5) s = min(s, d * 0.045);   // (no star or heart is ever larger than about a twelfth of the picture)
    if (look > 7.5 && look < 8.5) { vec3 n = aV.xyz, a = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), b = cross(a, n); p = c + (a * aQ.x + b * aQ.y) * s; }   // (a ring lies flat)
    else { vec2 w = vec2(dot(aV.xyz, uRt), dot(aV.xyz, uUp)); l = length(w); if (l > 0.0001) e = w / l; lg += l / s; w = e * aQ.x * s * lg + vec2(-e.y, e.x) * aQ.y * s; p = c + uRt * w.x + uUp * w.y; }   // (the others face you, drawn out along their way)
    /* it melts away towards the ground, and counts as a little nearer than it is: otherwise land and sea would cut it off in a straight line */
    vY = look > 7.5 ? 1.0 : (p.y + uCam.y - aK.w) / (s * 0.40 + 0.10);
    vec4 q = uVP * vec4(p, 1.0), z = uVP * vec4(p - f * min(s * 0.7, look > 2.5 && look < 3.5 ? min(d * 0.5, 4.0) : d * 0.5), 1.0); gl_Position = vec4(q.xy, q.w > 0.1 && z.w > 0.1 ? z.z / z.w * q.w : q.z, q.w);
    float cs = cos(aV.w), sn = sin(aV.w); mat2 m = mat2(cs, sn, -sn, cs); vec2 g = m * vec2(aQ.x * lg, aQ.y), o = fract(aK.y * vec2(7.13, 13.7)) * 16.0;
    dyes(look, aK.y, u); vQ = aQ; vL = vec2(0.0); vK = vec4(0.0, aE.y, look, aE.x); vN = vec4(g * 1.15 + o, g * 2.5 + o.yx); vA.a = aC.a; vec4 hz = haze(c); vec3 H = film(hz.rgb);
    if (look < 1.5) {
      vK.x = 1.9 * u * u - 0.25 * (1.0 - u); vK.y = aE.y + mix(0.68, -0.30, smoothstep(-0.05, 0.93, u)) + 0.35 * max(1.0 - u * 7.0, 0.0); vA.rgb = H; vB = vec4(1.01 - 0.11 * dim() * (1.0 - min(uIn.x * 9.0, 1.0)), mix(0.42, 1.0, smoothstep(0.0, 0.20, u)), 0.0, hz.a * 0.5);   // (eaten away, and cooler, as it gets older. At the lips it is smooth and even, further on it gets wilder)
      /* All puffs of one breath are windows onto one and the same flowing pattern (along: when that bit of fire left the mouth; across: how far from the middle of the stream).
         So they melt together into one body of fire, drawn out where it is fast and rolling where it slows down, instead of looking like a heap of balls */
      float R = max(aE.w, 0.05), si = l / max(length(aV.xyz), 0.0001), co = sqrt(max(1.0 - si * si, 0.0)), x = aQ.x * s * lg, y = aQ.y * s; vec2 t = vec2(dot(C, uRt), dot(C, uUp)); y += dot(t, vec2(-e.y, e.x)); float v = (x + dot(t, e)) * co;
      vL = vec2(y, v) / R; g = m * vec2(-x * si * min(22.0 / max(aE.z, 1.0), 1.3 / R) + v * 1.1 / R, y * 1.1 / R) + vec2(aK.y * 16.0, 3.0); vN = vec4(g, g * 2.3 + vec2(5.0, u * 0.8));
    } else if (look < 2.5) {   // a cloud: one side in the sun, the other in its own shade. A young one is only a soft blur, and so is a thin one all its life; only a thick one gets an outline. Otherwise small ones would look like balls
      vec3 amb = mix(uHor, uZen, 0.45) * 0.95 + uGnd * 0.3 + uIn; vA.rgb = mix(film(C * (uSunCol * 0.62 + amb)), H, hz.a); vB = vec4(mix(film(C * (uSunCol * 0.13 + amb * 0.85)), H, hz.a), mix(0.65, 0.40 - 0.40 * smoothstep(0.50, 0.85, aC.a), smoothstep(0.0, 0.45, u))); vN.zw = m * (aQ + uSide.xy * 0.24) * 1.15 + o; vK.x = 1.25 * u * u + aE.y;
    } else if (look > 3.5 && look < 4.5) { vA.rgb = C; vB = vec4(mix(film(C * (uSunCol * 0.30 + 0.15) * aE.y), H, hz.a), clamp(1.25 - aE.y, 0.0, 1.0)); vN.xy = vec2(dot(vec2(-0.34, 0.40), e), dot(vec2(-0.34, 0.40), vec2(-e.y, e.x))); }   // (a drop. Its own number says how light its body is: near 0 black and shiny, 0.6 clear, over 1 a dull pebble)
    else { vA.rgb = mix(mix(C, vec3(1.0, 0.98, 0.90), 0.72), H, hz.a * 0.5); vB = vec4(mix(C, H, hz.a * 0.5), 0.0); if (look < 3.5 && aE.y < 0.01) vA.a *= mix(1.0, dim(), smoothstep(2.0, 8.0, s)); }   // (things that shine: white-hot in the middle. A wide halo hardly shows in full sun)
  }`;
  const SPRITE_FS = `${SPK.GLSL_NZ} ${HOT} uniform vec3 uSide; in vec2 vQ, vL; in vec4 vN, vA, vB, vK; in float vY; in vec3 vD, vE; out vec4 outColor;
  float heart(vec2 p) { p.x = abs(p.x); if (p.y + p.x > 1.0) { p -= vec2(0.25, 0.75); return length(p) - 0.35355; } vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
  void main() {
    float k = vK.z, r2 = dot(vQ, vQ), n = nzF(vN.xy) - 0.485, m = nzF(k < 1.5 ? vN.zw + n * 1.6 : vN.zw) - 0.485; if (r2 >= 1.0) { outColor = vec4(0.0); return; }
    float b = 1.0 - r2, r = sqrt(r2), a = 0.0; vec3 c = vA.rgb;
    if (k < 1.5) { float w = vB.g, t = dot(vL, vL) * w, q = b * 1.25 + (n * 2.6 + m * 1.4) * w - t * 0.25 - vK.x, h = vK.y + 0.34 - t * 0.34 + (n * 1.5 + m * 0.9) * w; a = smoothstep(0.0, 0.7, q) * smoothstep(0.0, 0.45, b); vec3 w3; if (k < 0.5) { w3 = hot(h); w3 = vD * (w3.r - w3.g) + vE * (w3.g - w3.b) + w3.b; } else w3 = mix(mix(vD, vE, smoothstep(-0.3, 0.35, h)), vec3(0.97, 1.0, 1.0), smoothstep(0.25, 1.05, h)) * vB.r; c = mix(w3, vA.rgb, vB.a); }   // fire, frost
    else if (k < 2.5) { float q = b * 1.25 + n * 2.0 - vK.x; a = smoothstep(0.0, 0.75, q) * smoothstep(0.0, 0.35 + vB.a, b); c = mix(vB.rgb, vA.rgb, clamp(0.46 + dot(vQ, uSide.xy) * 0.42 + (n - m) * 2.6, 0.0, 1.0)); }   // cloud
    else if (k < 3.5) { float e = (1.0 - smoothstep(0.0, vK.y > 1.5 ? 0.30 : 0.55, r)) * min(vK.y, 1.0); a = mix(b * b * b * (vK.y > 1.5 ? 0.78 : 1.0), 1.0, min(e * 1.6, 1.0)); c = mix(vB.rgb, vA.rgb, e); }   // glow
    else if (k < 4.5) { float e = 1.0 - smoothstep(0.05, 0.36, length(vQ - vN.xy)), g = smoothstep(0.25, 0.95, -dot(vQ, vN.xy) * 1.9); a = 1.0 - smoothstep(0.74, 1.0, r); c = vB.rgb + (vA.rgb * g * 0.85 + vec3(0.95, 1.0, 0.95) * e) * vB.a; }   // drop
    else if (k < 5.5) { float e = exp(-r2 * 22.0), s = exp(-abs(vQ.x * vQ.y) * 46.0) * (1.0 - r) * (1.0 - r); a = min(e + s, 1.0); c = mix(vB.rgb, vA.rgb, min(e + s * 0.7, 1.0)); }   // a glint
    else if (k < 6.5) { float s = heart(vQ * 0.72 + vec2(0.0, 0.54)); a = 1.0 - smoothstep(-0.05, 0.02, s); c = mix(vB.rgb, vA.rgb, 0.95 - smoothstep(0.0, 0.42, length(vQ - vec2(-0.32, 0.34))) * 0.75 - smoothstep(-0.4, -0.05, s) * 0.2); }
    else if (k < 7.5) { float am = abs(mod(atan(vQ.x, vQ.y + 0.00001) + 0.62832, 1.25664) - 0.62832), s = (r * cos(am) - 0.92) * 0.417 + r * sin(am) * 0.909; a = max(1.0 - smoothstep(-0.03, 0.03, s), b * b * b * 0.35); c = mix(vA.rgb, vB.rgb, smoothstep(-0.38, 0.0, s)); }   // a star with five points
    else if (k < 8.5) { float e = smoothstep(0.30, 0.86, r), o = 1.0 - smoothstep(0.80, 1.0, r); a = e * e * e * o * clamp(0.80 + n * 2.6, 0.0, 1.0); c = mix(vB.rgb, vA.rgb, smoothstep(0.66, 0.86, r) * o); }   // ring: sharper in front, trailing off behind
    else { float y = vQ.y - 0.30 + 0.62 * vQ.x * vQ.x, e = 1.0 - vQ.x * vQ.x; a = exp(-y * y * 60.0) * e * e * clamp(0.7 + n * 2.5, 0.0, 1.0); }   // gust
    a *= vA.a * clamp(vY, 0.0, 1.0); outColor = vec4(c * a, a * vK.w);
  }`;

  /* a standing flame. aP: foot, height. aL: which way it leans, how strong. aK: chance number, how wide, how far its pattern has risen, how much of its width it has at the foot (a torch is slender there, a bowl full of fire is not) */
  const FLAME_VS = `layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aL; layout(location=3) in vec4 aK; uniform vec3 uRt, uUp; out vec3 vU; out vec4 vT, vH; ${AIR}
  void main() {
    vec3 c = aP.xyz - uCam; float H = aP.w, y = aQ.y * 1.09 - 0.09, h = max(y, 0.0); c.xz -= c.xz / max(length(c.xz), 0.01) * (H * 0.085 * smoothstep(0.0, 1.0, -c.y / max(length(c.xz), 1.0) * 2.0)); vec3 up = vec3(0.0, 1.0, 0.0), m = c + normalize(up + aL.xyz * (0.40 + 0.60 * h)) * (y * H), T = normalize(up + aL.xyz * (0.40 + 1.2 * h)), f = normalize(c + vec3(0.0, H * 0.35, 0.001));
    vec3 s = cross(f, T); float l = length(s); s = normalize(mix(uRt, s / max(l, 0.01), smoothstep(0.05, 0.5, l))); m += uUp * (H * h * 0.55 * (1.0 - l));   // (seen from above it must not become a thin line)
    gl_Position = uVP * vec4(m + s * (aQ.x * H * aK.y), 1.0); vU = vec3(aQ.x, y, h); vT = vec4(aK.x * 16.0, aK.z, aL.w, aK.w); vec4 hz = haze(c + vec3(0.0, H * 0.4, 0.0)); vH = vec4(film(hz.rgb), hz.a * 0.4);
  }`;
  const FLAME_FS = `${SPK.GLSL_NZ} ${HOT} in vec3 vU; in vec4 vT, vH; out vec4 outColor;
  /* one veil of fire. Gives back how solid it is there, and how hot. o: its own piece of the pattern, w: how wide it is */
  vec2 veil(float x, float h, float t, vec2 o, float w) {
    float n = nzF(vec2(x * 1.9, h * 2.0 - t) + o) - 0.485, m = nzF(vec2(x * 4.2 + n * 1.8, h * 4.4 - t * 1.8) + o.yx + 5.0) - 0.485;   // tongues, and what tears them
    float p = w * mix(vT.w, 1.0, smoothstep(0.0, 0.36 - 0.32 * vT.w, h)) * (1.0 - 0.80 * h) + 0.02, e = 1.0 - abs(x) / p;
    return vec2(min(e * 1.5, 1.0) * 0.72 + n * (1.0 + 2.5 * h) + m * (0.5 + 1.5 * h) - h * h * 0.55 - smoothstep(0.60, 1.0, h + n * 0.7) * 1.5 + 0.10, 0.70 + 0.50 * min(e, 1.0) - h * 0.78 + n * 1.35 + m * 0.75);
  }
  void main() {
    float x = vU.x, h = vU.z, t = vT.y; vec2 o = vec2(vT.x, vT.x * 0.37); x += (nzF(vec2(x * 0.4, vU.y * 1.2 - t * 0.55) + o) - 0.485) * (0.5 + 1.5 * h) * h * 1.7;   // the whole flame sways
    vec2 f = veil(x, h, t, o, 0.62), g = veil(x * 0.86 + 0.05, h * 0.94, t * 0.8 + 4.0, o + 9.0, 0.72);   // a bright one in front of a redder one
    float foot = vU.y + 0.075 * sqrt(max(1.0 - vU.x * vU.x * 2.6, 0.0)), edge = (1.0 - smoothstep(0.72, 1.0, abs(vU.x))) * (1.0 - smoothstep(0.90, 1.0, h)) * smoothstep(-0.015, 0.05, foot), a = smoothstep(0.02, 0.34, f.x), b = smoothstep(0.02, 0.40, g.x);
    vec3 c = mix(hot(g.y - 0.30), hot(f.y), a); a = (a + b * (1.0 - a)) * edge * vT.z; c = mix(c, vH.rgb, vH.a); outColor = vec4(c * a, a);
  }`;

  /* light in the air: a slender cone or a column. The tube it is drawn with is only the paper: each dot works out the way of its look through the light, so there is no edge anywhere, whether you stand outside, inside or look along it.
     aP: where it begins, length. aD: which way, how wide at the beginning. aC: colour, power. aK: how wide at the end, 1 a cone or 0 a column */
  const THROUGH = `
  /* a look from the eye along d: from where to where is it inside the light? (lo and hi, counted from t0, where it passes nearest to the lantern.) Inside is where K.x t t + 2 K.y t + K.z > 0. zp, da: how far along the light it is at t0, and how that grows. R: wide at first, wider with every block, length */
  bool through(vec3 d, vec3 O, vec3 a, vec3 R, out float t0, out float lo, out float hi, out vec3 K, out float zp, out float da) {
    t0 = dot(d, O); vec3 P = d * t0 - O; da = dot(d, a); zp = dot(P, a); float rp = R.x + R.y * zp; K = vec3(da * da * (1.0 + R.y * R.y) - 1.0, da * (R.y * rp + zp), rp * rp + zp * zp - dot(P, P)); if (abs(K.x) < 0.0001) K.x = -0.0001;
    float D = K.y * K.y - K.x * K.z; lo = hi = 0.0; if (D <= 0.0 && K.x < 0.0) return false; float s = sqrt(max(D, 0.0)), q = -(K.y + (K.y < 0.0 ? -s : s)), t1 = q / K.x, t2 = K.z / (abs(q) < 0.00001 ? 0.00001 : q); lo = min(t1, t2); hi = max(t1, t2);
    if (K.x > 0.0) { if (da * R.y > 0.0) { lo = hi; hi = 100000.0; } else { hi = lo; lo = -100000.0; } }   // (looking more or less along it)
    float e = abs(da) < 0.0001 ? 0.0001 : da, z0 = -zp / e, z1 = (R.z - zp) / e; lo = max(max(lo, min(z0, z1)), 0.2 - t0); hi = min(hi, max(z0, z1)); return hi > lo;
  }`;
  const LIGHT_VS = `layout(location=0) in vec3 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aD; layout(location=3) in vec4 aC; layout(location=4) in vec4 aK; out vec3 vP, vO, vD; out vec4 vC, vR; ${AIR} ${THROUGH}
  void main() {
    vec3 o = aP.xyz - uCam, a = aD.xyz, u = normalize(cross(a, abs(a.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), w = cross(a, u), K, m = o + a * (aP.w * aQ.z), n = (u * aQ.x + w * aQ.y) * mix(aD.w, aK.x, aQ.z);
    float L = aP.w, k = (aK.x - aD.w) / L, e = -dot(o, a), t0, lo, hi, zp, da; vO = o; vD = a; vec4 hz = haze(o + a * (L * 0.4)); vC = vec4(mix(aC.rgb, film(hz.rgb), hz.a * 0.3), aC.a); vR = vec4(aD.w, k, L, aK.y);
    if (e > -2.5 && e < L + 2.5 && dot(o, o) - e * e < pow(max(aD.w + k * e, 0.0) + 2.5, 2.0)) {   // the eye is in the light, or nearly: a sheet of paper right in front of it, over the whole picture
      vec3 X = vec3(uVP[0].x, uVP[1].x, uVP[2].x), Y = vec3(uVP[0].y, uVP[1].y, uVP[2].y); vec2 c = aQ.z > 0.0 ? vec2(0.0) : aQ.xy * 1.6; vP = vec3(uVP[0].w, uVP[1].w, uVP[2].w) + X * (c.x / dot(X, X)) + Y * (c.y / dot(Y, Y)); gl_Position = vec4(c, -0.9999, 1.0); return;
    }
    /* otherwise the far side of the tube, but with the depth at which the look enters the light: things in front hide it, things that stand in it do not */
    vP = m + n * 1.03; vec4 q = uVP * vec4(vP, 1.0); vec3 d = m + n * 0.85; float t = max(length(d), 0.01); d /= t; if (through(d, vO, vD, vR.xyz, t0, lo, hi, K, zp, da)) t = min(t, t0 + lo); vec4 z = uVP * vec4(d * t, 1.0); gl_Position = vec4(q.xy, q.w > 0.1 && z.w > 0.1 ? z.z / z.w * q.w : q.z, q.w);
  }`;
  const LIGHT_FS = `${SPK.GLSL_NZ} ${THROUGH} in vec3 vP, vO, vD; in vec4 vC, vR; out vec4 outColor;
  void main() {
    vec3 d = normalize(vP), K; float t0, lo, hi, zp, da; if (!through(d, vO, normalize(vD), vR.xyz, t0, lo, hi, K, zp, da)) { outColor = vec4(0.0); return; }
    float m = (lo + hi) * 0.5, h = (hi - lo) * 0.5, z = zp + da * m, R = max(vR.x + vR.y * z, 0.05), F = 2.0 * h * (K.x * m * m + 2.0 * K.y * m + K.z) + K.x * h * h * h * 0.6667, I = max(F, 0.0) / (R * R * R), g = clamp(z / vR.z, 0.0, 1.0);   // I: how much light. 1.3 straight across through the middle, 0 at the rim
    vec3 at = uCam + d * (t0 + m), c = vC.rgb; float n = (textureLod(uNz, (at.xz * 0.30 + at.y * 0.21 + uTime * 0.25) / 16.0, 1.0).r - 0.485) * (1.0 - da * da), T, w;
    if (vR.w > 0.5) { T = 1.0 - exp(-2.0 * I * (1.0 - 0.72 * da * da)); w = exp(-z * 0.20); T *= (0.76 + 0.22 * w) * (1.0 - smoothstep(0.64, 1.0, g)) * (1.0 - 0.32 * da * da) * (0.66 + 0.34 * smoothstep(4.0, 26.0, t0 + m)); c = mix(c * c * vec3(1.0, 1.06, 0.86) * 0.5 + c * 0.5, vec3(1.0, 0.98, 0.86), w * 0.75); }
    else { T = 1.0 - exp(-1.5 * I); c = mix(c, vec3(1.0), 0.28 + T * 0.35); T *= 0.85 * (1.0 - g) * (1.0 - 0.45 * g) * smoothstep(-0.01, 0.10, g); }
    T *= vC.a * clamp(1.0 + n * 1.3, 0.0, 1.5); T = max(T + (hash21(gl_FragCoord.xy) - 0.5) * 0.008 * min(T * 40.0, 1.0), 0.0); outColor = vec4(c * T, T * 0.80);   // (a hint of grain, or the soft slopes would show as steps)
  }`;

  /* ================================================= building ================================================= */
  let spriteP, flameP, lightP, turn = 0, warm = 0; const sprites = [], flames = [], lights = [], KN = 10, FD = new Float32Array(KN * 12), LD = new Float32Array(KN * 16);
  fx.build = function () {
    spriteP = SPK.program(SPRITE_VS, SPRITE_FS); flameP = SPK.program(FLAME_VS, FLAME_FS); lightP = SPK.program(LIGHT_VS, LIGHT_FS);
    const buf = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); gl.bindBuffer(kind, null); return b; };
    /* three copies of everything that changes, taken in turn: the chip may still be reading the last one. corners: the paper all of them are drawn on; parts: how many numbers for each input */
    const three = (list, corners, size, index, bytes, parts) => {
      const cb = buf(gl.ARRAY_BUFFER, new Float32Array(corners)), ib = index && buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index)), stride = parts.reduce((s, n) => s + n * 4, 0);
      for (let k = 0; k < 3; k++) {
        const v = gl.createVertexArray(), b = gl.createBuffer(); let o = 0; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); if (ib) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); parts.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, stride, o); gl.vertexAttribDivisor(i + 1, 1); o += n * 4; });
        gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); list.push({ v, b, n: index ? index.length : corners.length / size });
      }
    };
    const oct = [], rib = [], tube = [], ix = [], S = 14, M = 5, E = S * (M + 1);
    for (const k of [0, 1, 7, 2, 6, 3, 5, 4]) { const a = (k + 0.5) * TAU / 8, r = 1 / Math.cos(Math.PI / 8); oct.push(Math.cos(a) * r, Math.sin(a) * r); }   // (eight corners: less empty paper than a square)
    for (let k = 0; k <= 10; k++) rib.push(-1, k / 10, 1, k / 10);
    for (let z = 0; z <= M; z++) for (let k = 0; k < S; k++) tube.push(Math.cos(k / S * TAU), Math.sin(k / S * TAU), z / M); tube.push(0, 0, 0, 0, 0, 1);
    for (let k = 0; k < S; k++) { const j = (k + 1) % S; for (let o = 0; o < M * S; o += S) ix.push(o + k, o + j, o + S + j, o + k, o + S + j, o + S + k); ix.push(E, j, k, E + 1, S * M + k, S * M + j); }
    three(sprites, oct, 2, null, D.byteLength, [4, 4, 4, 4, 4]); three(flames, rib, 2, null, FD.byteLength, [4, 4, 4]); three(lights, tube, 3, ix, LD.byteLength, [4, 4, 4, 4]); warm = 16;
  };

  /* ================================================= what is told anew for every picture ================================================= */
  /* these lists are emptied by the first call after a picture. (So when the game stands still and nobody calls, the last picture's flames simply stay) */
  const FL = new Float32Array(KN * 5), HL = new Float32Array(32 * 8), BL = new Float32Array(KN * 9), CL = new Float32Array(KN * 12), TL = new Float32Array(3 * 40), TN = [0, 0, 0]; let nF = 0, nG = 0, nB = 0, nC = 0, nT = 0, told = false;
  const none = () => { nF = nG = nB = nC = nT = 0; }, anew = () => { if (!told) { told = true; none(); } }, ok = p => !!p && p[0] - p[0] === 0 && p[1] - p[1] === 0 && p[2] - p[2] === 0, three = (L, o, p) => { L[o] = p[0]; L[o + 1] = p[1]; L[o + 2] = p[2]; }, PALE = [1, 0.9, 0.7];   // (ok: three real numbers)
  fx.flame = function (at, size, power) { anew(); const p = power === undefined ? 1 : power; if (nF >= KN || !ok(at) || !(p > 0.01) || !(size > 0)) return; const o = nF++ * 5; three(FL, o, at); FL[o + 3] = size; FL[o + 4] = Math.min(p, 1.5); };
  fx.glow = function (at, radius, color, power) { anew(); const p = power === undefined ? 1 : power; if (nG >= 32 || !ok(at) || !(p > 0.004) || !(radius > 0)) return; const o = nG++ * 8; three(HL, o, at); HL[o + 3] = radius; three(HL, o + 4, color || PALE); HL[o + 7] = Math.min(p, 1.5); };
  fx.beam = function (at, height, radius, color, power) { anew(); const p = power === undefined ? 1 : power; if (nB + nC >= KN || !ok(at) || !(height > 0) || !(radius > 0) || !(p > 0.004)) return; const o = nB++ * 9; three(BL, o, at); BL[o + 3] = height; BL[o + 4] = radius; three(BL, o + 5, color || PALE); BL[o + 8] = Math.min(p, 1.2); };
  fx.cone = function (at, dir, length, half, color, power) { anew(); const p = power === undefined ? 1 : power; if (nB + nC >= KN || !ok(at) || !ok(dir) || !(length > 0) || !(half > 0) || !(p > 0.004)) return; const o = nC++ * 12, l = Math.hypot(dir[0], dir[1], dir[2]) || 1; three(CL, o, at); three(CL, o + 3, dir); for (let k = 3; k < 6; k++) CL[o + k] /= l; CL[o + 6] = length; CL[o + 7] = Math.min(half, 1.2); three(CL, o + 8, color || PALE); CL[o + 11] = Math.min(p, 1.2); };
  fx.trail = function (points, color, power) { anew(); const n = points ? Math.min(points.length, 12) : 0, o = nT * 40, p = power === undefined ? 1 : power; if (nT >= 3 || n < 2 || !(p > 0.004)) return; for (let i = 0; i < n; i++) { if (!ok(points[i])) return; three(TL, o + i * 3, points[i]); } three(TL, o + 36, color || PALE); TL[o + 39] = Math.min(p, 1.2); TN[nT++] = n; };

  /* ================================================= breath ================================================= */
  const floor = (x, z) => (SPK.place === 'cave' ? SPK.cave.floor(x, z, 12) : Math.max(SPK.land.H(x, z) + 1, SEA));   // (the ground, or the sea)
  /* up to six mouths at once. Each remembers where it was one picture ago (o: place, e: direction): from that come its own speed v, and the line along which the new puffs are spread. a, b, c: puffs due; t: for how long it has been breathing; hx, hn: where the middle of its fire is */
  const mouths = [1, 2, 3, 4, 5, 6].map(me => ({ me, kind: '', who: null, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1, ox: 0, oy: 0, oz: 0, ex: 0, ey: 0, ez: -1, vx: 0, vy: 0, vz: 0, aim: false, ax: 0, ay: 0, az: 0, power: 0, seen: -9, on: false, a: 0, b: 0, c: 0, t: 0, hx: 0, hy: 0, hz: 0, hn: 0 })); let picture = 0;
  fx.stream = function (kind, at, dir, aim, dt, power, who) {   // (who: any object, when several dragons breathe at the same time. Without it a mouth is known by its place)
    if (!ok(at) || !ok(dir) || !(dt > 0)) return; const w = who || null, l = Math.hypot(dir[0], dir[1], dir[2]) || 1, dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l; let m = null, best = 14;
    for (let i = 0; i < 6; i++) { const e = mouths[i]; if (e.kind === kind && e.seen >= picture - 1 && !e.on && e.who === w) { const d = Math.hypot(e.x - at[0], e.y - at[1], e.z - at[2]); if (d < best) { best = d; m = e; } } }
    if (m) { const vx = (at[0] - m.x) / dt, vy = (at[1] - m.y) / dt, vz = (at[2] - m.z) / dt; if (Math.hypot(vx, vy, vz) < 80) { m.vx += (vx - m.vx) * 0.6; m.vy += (vy - m.vy) * 0.6; m.vz += (vz - m.vz) * 0.6; } else { m.x = at[0]; m.y = at[1]; m.z = at[2]; } }   // (a jump is not a speed)
    else {   // a new breath. The player's own speed is known; anybody else's shows from the next picture on
      for (let i = 0; i < 6; i++) if (!mouths[i].on && (!m || mouths[i].seen < m.seen)) m = mouths[i]; if (!m) return; m.kind = kind; m.who = w; m.a = m.b = m.c = m.t = m.vx = m.vy = m.vz = 0;
      const s = SPK.fly && SPK.fly.s; if (s && !w && s.mode !== 'stand' && Math.hypot(s.x - at[0], s.y - at[1], s.z - at[2]) < 9) { const c = Math.cos(s.pitch) * s.speed; m.vx = -Math.sin(s.yaw) * c; m.vy = Math.sin(s.pitch) * s.speed; m.vz = -Math.cos(s.yaw) * c; } m.x = at[0] - m.vx * dt; m.y = at[1] - m.vy * dt; m.z = at[2] - m.vz * dt; m.dx = dx; m.dy = dy; m.dz = dz;
    }
    m.ox = m.x; m.oy = m.y; m.oz = m.z; m.ex = m.dx; m.ey = m.dy; m.ez = m.dz; m.x = at[0]; m.y = at[1]; m.z = at[2]; m.dx = dx; m.dy = dy; m.dz = dz; m.aim = ok(aim); if (m.aim) { m.ax = aim[0]; m.ay = aim[1]; m.az = aim[2]; } m.power = power === undefined ? 1 : clamp(power, 0, 1) || 0; m.dye = fx.dyes ? fx.dyes.of(w, at) : 0; m.seen = picture; m.on = true;
  };
  /* one new puff that left the mouth `ago` seconds ago; k is the same as a part of this picture. wide: how far it may stray; reach, time: how far it flies, and how long that takes */
  function puff(m, look, ago, k, wide, reach, time, life, big0, big1) {
    const x = m.x + (m.ox - m.x) * k, y = m.y + (m.oy - m.y) * k, z = m.z + (m.oz - m.z) * k, i = born(look, x, y, z, m.vx, m.vy, m.vz, life, big0, big1); let dx = m.dx + (m.ex - m.dx) * k, dy = m.dy + (m.ey - m.dy) * k, dz = m.dz + (m.ez - m.dz) * k, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, far = reach; dx /= l; dy /= l; dz /= l; DRAG[i] = 0.7; BX[i] = BY[i] = BZ[i] = 0;
    if (m.aim) {   // bend, so that it arrives; less what the dragon's own speed adds until then
      let gx = m.ax - x, gy = m.ay - y, gz = m.az - z; const D = Math.max(Math.sqrt(gx * gx + gy * gy + gz * gz), 2); if (D < reach * 1.25) far = D * any(0.97, 1.08); const u = Math.min(1, D / far), t = time * (1 - Math.sqrt(Math.max(0, 1 - u * 0.988))) * 0.97; gx -= m.vx * t; gy -= m.vy * t; gz -= m.vz * t; BX[i] = (gx - dx * D) / (D * D); BY[i] = (gy - dy * D) / (D * D); BZ[i] = (gz - dz * D) / (D * D);
    }
    let ux = dy * 0.31 - dz * 0.95, uy = dz * 0.05 - dx * 0.31, uz = dx * 0.95 - dy * 0.05; l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; const a = rnd() * TAU, r = Math.sqrt(rnd()) * wide, c = Math.cos(a) * r, s = Math.sin(a) * r, sx = ux * c + (dy * uz - dz * uy) * s, sy = uy * c + (dz * ux - dx * uz) * s, sz = uz * c + (dx * uy - dy * ux) * s;   // (to one side or the other)
    JX[i] = dx + sx; JY[i] = dy + sy; JZ[i] = dz + sz; FAR[i] = far; TIME[i] = time * (0.6 + 0.4 * far / reach); BIG1[i] *= Math.min(1, 0.4 + 0.6 * far / REACH); if (look <= FROST) { CR[i] = sx; CG[i] = sy; CB[i] = sz; TURN[i] = 0; } return i;
  }
  const TINT = [1, 1, 1], tone = (m, k, plain) => { const d = m.dye ? fx.dyes.list[m.dye] : null; return !d ? plain : m.dye === 4 ? fx.dyes.hue(m.t * 1.375 + any(-0.12, 0.12), TINT) : d[k]; }, SPARKY = [1.0, 0.64, 0.16], ICY = [0.62, 0.86, 1.0], GREENS = [0.16, 0.95, 0.20];   // (the colour of what flies about in it)
  function pour(m, dt) {
    const p = m.power, was = m.t; m.t += dt; if (m.kind === 'venom') { spit(m, dt, p); return; }
    const fire = m.kind !== 'frost', rate = fire ? 160 : 130; let reach = REACH * (0.55 + 0.45 * p) * 1.04, wide = 0.115, soil = SEA;
    if (!m.aim && m.dy < 0.15) {   // it does not go into the ground or the sea, but spreads out over it
      let above = Math.max(m.y - floor(m.x, m.z), 0.01); for (let s = 5; s < reach + 5; s += 5) { const h = m.y + m.dy * s - floor(m.x + m.dx * s, m.z + m.dz * s); if (h > 0) { above = h; continue; } const hit = Math.max(s - 5 + 5 * above / (above - h), 3); if (hit < reach) { wide += 0.17 * (1 - hit / reach); reach = hit; soil = floor(m.x + m.dx * hit, m.z + m.dz * hit) - 0.3; } break; }
    }
    for (m.a += rate * dt * (0.5 + 0.5 * p); m.a >= 1; m.a--) {   // the body of it. Puffs leave at an even beat, and each is put where it would be by now: so it does not break up into dots when pictures are slow
      const ago = clamp((m.a - 1) / rate, 0, dt), i = puff(m, fire ? FIRE : FROST, ago, ago / dt, wide, reach * any(0.80, 1.06), any(0.42, 0.52), any(0.50, 0.84), any(0.20, 0.28), any(2.3, 3.2) + 0.25 + 0.25 * Math.sin((was + dt - ago) * 46)); LONG[i] = 0.016; MARK[i] = m.me; SOIL[i] = soil; SEED[i] = ((m.t - ago) * 22 / 16 + any(-0.008, 0.008) + 8) % 1; if (!fire) DENSE[i] = 0.5; DYED[i] = m.dye || 0; since(i, ago);
    }
    if (fire) {
      for (m.b += 46 * dt * p; m.b >= 1; m.b--) { const k = rnd(), i = puff(m, GLOW, k * dt, k, 0.26, reach * any(0.7, 1.2), any(0.40, 0.66), any(0.6, 1.3), any(0.08, 0.14), 0.05); PULL[i] = any(-8, 2); LONG[i] = 0.022; if (m.dye) { const q = tone(m, 'spark', SPARKY); tint(i, q[0], q[1], q[2], 1); } else tint(i, 1.0, any(0.52, 0.76), 0.16, 1); EXTRA[i] = 1; COVER[i] = 0.92; RISE[i] = 0.02; FALL[i] = 0.4; since(i, k * dt); }   // sparks
      if (m.dye >= 3) for (m.d = (m.d || 0) + (m.dye === 3 ? 95 : m.dye === 5 ? 60 : 34) * dt * p; m.d >= 1; m.d--) { const k = rnd(), i = puff(m, m.dye === 3 && rnd() < 0.3 ? STAR : ICE, k * dt, k, 0.24, reach * any(0.6, 1.2), any(0.42, 0.66), any(0.8, 1.7), any(0.10, 0.18), any(0.30, 0.62)), q = tone(m, 'spark', SPARKY); PULL[i] = any(-7, -1); tint(i, q[0], q[1], q[2], 1); COVER[i] = 0.75; RISE[i] = 0.05; FALL[i] = 0.4; since(i, k * dt); }   // (the best ones glitter)
      for (m.c += 17 * dt * p; m.c >= 1; m.c--) { const k = rnd(), i = puff(m, CLOUD, k * dt, k, 0.10, reach * any(0.88, 1.12), any(0.44, 0.56), any(1.0, 1.8), 0.3, any(2.2, 3.6)); PULL[i] = 4.5; tint(i, 0.040, 0.034, 0.032, 0.34); RISE[i] = 0.5; FALL[i] = 0.45; EXTRA[i] = -0.02; SPIN[i] = any(-0.8, 0.8); since(i, k * dt); }   // thin smoke, to be seen only at the end
    } else for (m.b += 95 * dt * p; m.b >= 1; m.b--) { const k = rnd(), i = puff(m, ICE, k * dt, k, 0.17, reach * any(0.5, 1.15), any(0.42, 0.62), any(0.7, 1.6), any(0.10, 0.16), rnd() < 0.22 ? any(0.5, 0.8) : any(0.18, 0.36)); const q = tone(m, 'ice', ICY); if (m.dye) BIG1[i] *= m.dye === 3 ? 1.9 : 1.4; PULL[i] = any(-6, -1); tint(i, q[0], q[1], q[2], 1); COVER[i] = 0.7; RISE[i] = 0.05; FALL[i] = 0.4; since(i, k * dt); }   // little crystals
  }
  /* venom: single drops in a quick arc. With a target each is thrown so that it falls right there; without one, the way of the middle drop is followed until it meets the ground or the sea */
  function spit(m, dt, p) {
    const G = 24; let T = 0, vx = 0, vy = 0, vz = 0; if (m.aim) T = clamp(Math.hypot(m.ax - m.x, m.ay - m.y, m.az - m.z) / 36, 0.22, 0.95); else { vx = m.vx * 0.85 + m.dx * 30; vy = m.vy * 0.85 + m.dy * 30 + 4.5; vz = m.vz * 0.85 + m.dz * 30; for (let t = 0.15; t < 1.3 && !T; t += 0.15) if (m.y + vy * t - G * t * t / 2 < floor(m.x + vx * t, m.z + vz * t)) T = t; }
    for (m.a += 34 * dt * p; m.a >= 1; m.a--) {   // (at an even beat, more or less: otherwise they stick together like a caterpillar)
      const ago = clamp((m.a - 1) / (34 * Math.max(p, 0.1)) + any(-0.009, 0.009), 0, dt), k = ago / dt, x = m.x + (m.ox - m.x) * k, y = m.y + (m.oy - m.y) * k, z = m.z + (m.oz - m.z) * k, big = any(0.13, 0.27), e = m.aim ? 0.35 : 2.6, t = T * any(0.92, 1.1), i = m.aim ? drop(x, y, z, (m.ax + any(-e, e) - x) / t, (m.ay + any(-e, e) * 0.6 - y) / t + G * t / 2, (m.az + any(-e, e) - z) / t, t, big, 0.16, 0.95, 0.20) : drop(x, y, z, vx + any(-e, e), vy + any(-e, e), vz + any(-e, e), T || 1.3, big, 0.16, 0.95, 0.20);
      PULL[i] = -G; if (T) { NEXT[i] = 1; FALL[i] = 0.01; } else FALL[i] = 0.3; since(i, ago);
      if (m.dye) { const q = tone(m, 'drop', GREENS), j = born(GLOW, x, y, z, VX[i], VY[i] + G * ago, VZ[i], LIFE[i], big * 2.0, big * 2.6); tint(i, q[0], q[1], q[2], 1); EXTRA[i] = 0.55; tint(j, q[0], q[1], q[2], 0.85); EXTRA[j] = 0.30; COVER[j] = 0.35; DRAG[j] = 0; PULL[j] = -G; RISE[j] = 0.04; FALL[j] = 0.2; since(j, ago); }   // (glowing venom: every drop carries its own light)
    }
    for (m.b += 12 * dt * p; m.b >= 1; m.b--) { const i = cloud(m.x + m.dx * 0.3, m.y + m.dy * 0.3, m.z + m.dz * 0.3, m.vx + m.dx * any(6, 16) + any(-1, 1), m.vy + m.dy * 10 + any(0, 2), m.vz + m.dz * any(6, 16) + any(-1, 1), any(0.25, 0.5), 0.12, any(0.35, 0.6), 0.20, 0.55, 0.10, 0.3); DRAG[i] = 2.5; }
  }

  /* ================================================= things that happen once ================================================= */
  const cloud = (x, y, z, vx, vy, vz, life, big0, big1, r, g, b, dense) => { const i = born(CLOUD, x, y, z, vx, vy, vz, life, big0, big1); tint(i, r, g, b, dense); SPIN[i] = any(-0.8, 0.8); DRAG[i] = 1.6; RISE[i] = 0.12; FALL[i] = 0.55; return i; };
  const ember = (x, y, z, vx, vy, vz, life, big) => { const i = born(GLOW, x, y, z, vx, vy, vz, life, big, big * 0.35); tint(i, 1.0, any(0.52, 0.76), 0.16, 1); EXTRA[i] = 1; COVER[i] = 0.92; RISE[i] = 0.02; LONG[i] = 0.026; PULL[i] = -14; return i; };
  const drop = (x, y, z, vx, vy, vz, life, big, r, g, b) => { const i = born(DROP, x, y, z, vx, vy, vz, life, big, big * 0.8); tint(i, r, g, b, 1); DRAG[i] = 0; PULL[i] = -22; RISE[i] = 0.02; FALL[i] = 0.15; LONG[i] = 0.0045; EXTRA[i] = 0.05; return i; };
  const glint = (x, y, z, vx, vy, vz, life, big, r, g, b) => { const i = born(ICE, x, y, z, vx, vy, vz, life, big, big * 0.3); tint(i, r, g, b, 1); COVER[i] = 0.7; DRAG[i] = 1.3; PULL[i] = -2.5; return i; };
  /* venom that has landed: it hisses and smokes green */
  function sizzle(x, y, z, s) {
    if (rnd() < 0.75) { const i = cloud(x + any(-0.35, 0.35) * s, y + any(0, 0.3) * s, z + any(-0.35, 0.35) * s, any(-1.1, 1.1) * s, any(1.6, 3.8) * s, any(-1.1, 1.1) * s, any(0.6, 1.3), 0.14 * s, any(0.5, 1.1) * s, 0.20, 0.55, 0.09, 0.34); PULL[i] = 1.8; EXTRA[i] = 0.12; }
    if (rnd() < 0.5) { const i = ember(x, y + 0.1 * s, z, any(-2.5, 2.5) * s, any(2, 5) * s, any(-2.5, 2.5) * s, any(0.2, 0.4), 0.07 * s); tint(i, 0.45, 1.0, 0.25, 1); }
  }
  const RAINBOW = [0.20, 0.85, 0.72, 1.0, 0.42, 0.66, 1.0, 0.78, 0.30, 0.58, 0.44, 1.0];
  const BURST = {   // (x, y, z: where; s: how big; n: how many, 0 when not told; d: which way or null; c: colour or null)
    spark(x, y, z, s, n) { for (let k = n || 14; k > 0; k--) { const a = rnd() * TAU, v = any(3, 10) * s; PULL[ember(x, y, z, Math.cos(a) * v, any(3, 12) * s, Math.sin(a) * v, any(0.4, 0.95), any(0.07, 0.13) * s)] = -16; } },
    smoke(x, y, z, s, n) { for (let k = n || 7; k > 0; k--) PULL[cloud(x + any(-0.4, 0.4) * s, y + any(0, 0.5) * s, z + any(-0.4, 0.4) * s, any(-0.8, 0.8) * s, any(1.4, 3.2) * s, any(-0.8, 0.8) * s, any(1.3, 2.4), 0.35 * s, any(1.0, 1.7) * s, 0.10, 0.092, 0.09, 0.5)] = 1.2; },
    steam(x, y, z, s, n) { for (let k = n || 8; k > 0; k--) { const i = cloud(x + any(-1.2, 1.2) * s, y + any(0, 0.3) * s, z + any(-1.2, 1.2) * s, any(-2.6, 2.6) * s, any(1.2, 3.0) * s, any(-2.6, 2.6) * s, any(0.8, 1.6), 0.6 * s, any(1.4, 2.3) * s, 0.90, 0.93, 0.96, 0.36); PULL[i] = 1.2; RISE[i] = 0.26; } },
    dust(x, y, z, s, n) { for (let k = n || 14; k > 0; k--) { const a = rnd() * TAU, v = any(3, 8) * s, i = cloud(x + Math.cos(a) * 0.6 * s, y + any(0.2, 0.6) * s, z + Math.sin(a) * 0.6 * s, Math.cos(a) * v, any(0.5, 2.2) * s, Math.sin(a) * v, any(0.7, 1.4), 0.5 * s, any(1.1, 1.8) * s, 0.46, 0.37, 0.26, 0.6); DRAG[i] = 2.6; SOIL[i] = Math.max(y - 0.25, SEA); } },
    snow(x, y, z, s, n) {
      for (let k = n || 12; k > 0; k--) { const a = rnd() * TAU, v = any(1.5, 5) * s, i = cloud(x + Math.cos(a) * any(0, 1) * s, y + 0.3 * s, z + Math.sin(a) * any(0, 1) * s, Math.cos(a) * v, any(0.8, 3.0) * s, Math.sin(a) * v, any(0.7, 1.4), 0.55 * s, any(1.2, 2.0) * s, 1.05, 1.25, 1.50, 0.46); DRAG[i] = 2.2; RISE[i] = 0.2; SOIL[i] = Math.max(y - 0.35, SEA); }
      for (let k = (n || 12) * 1.5; k > 0; k--) { const a = rnd() * TAU, v = any(2, 7) * s; PULL[glint(x, y + 0.3 * s, z, Math.cos(a) * v, any(2, 7) * s, Math.sin(a) * v, any(0.7, 1.6), any(0.16, 0.34) * s, 0.62, 0.86, 1.0)] = -5; }
    },
    splash(x, y, z, s, n) {
      const m = n || 22; for (let k = m; k > 0; k--) { const a = rnd() * TAU, v = any(1, 5) * s; EXTRA[drop(x + Math.cos(a) * 0.3 * s, y, z + Math.sin(a) * 0.3 * s, Math.cos(a) * v, any(5, 12) * s, Math.sin(a) * v, any(0.5, 1.0), any(0.08, 0.17) * s, 0.70, 0.90, 0.98)] = 0.8; }
      for (let k = m / 2.5; k > 0; k--) RISE[cloud(x + any(-0.7, 0.7) * s, y + 0.2 * s, z + any(-0.7, 0.7) * s, any(-2, 2) * s, any(2, 6) * s, any(-2, 2) * s, any(0.4, 0.9), 0.4 * s, any(0.9, 1.5) * s, 0.95, 0.98, 1.0, 0.56)] = 0.18;
      if (m > 6) for (let k = 0; k < 2; k++) { const i = born(RING, x, y + 0.12, z, 0, 0, 0, 1.1, 0.5 * s, 4.8 * s); tint(i, 0.80, 0.93, 0.96, 0.7); COVER[i] = 0.95; RISE[i] = 0.05; FALL[i] = 0.6; AGE[i] = -0.22 * k; }
    },
    drip(x, y, z, s, n) { for (let k = n || 3; k > 0; k--) { drop(x + any(-0.2, 0.2) * s, y, z + any(-0.2, 0.2) * s, any(-1, 1) * s, any(-0.5, 2.5) * s, any(-1, 1) * s, any(0.35, 0.6), any(0.06, 0.11) * s, 0.16, 0.95, 0.20); sizzle(x + any(-0.3, 0.3) * s, y + any(0, 0.2) * s, z + any(-0.3, 0.3) * s, s * 0.8); } },
    pop(x, y, z, s) {   // the knot gives way: a flash, a small ring, bits of rope and drops
      let i = born(GLOW, x, y, z, 0, 0, 0, 0.22, 0.5 * s, 2.2 * s); tint(i, 0.55, 1.0, 0.35, 0.9); EXTRA[i] = 0.8; COVER[i] = 0.5; i = born(RING, x, y, z, 0, 0.8, 0, 0.45, 0.4 * s, 3.2 * s); tint(i, 0.6, 1.0, 0.4, 0.8); COVER[i] = 0.5; RISE[i] = 0.04;
      for (let k = 0; k < 15; k++) { const a = rnd() * TAU, v = any(2.5, 7) * s, rope = k % 3 === 0; EXTRA[drop(x, y, z, Math.cos(a) * v, any(1, 8) * s, Math.sin(a) * v, any(0.4, 0.8), any(0.07, 0.14) * s, rope ? 0.60 : 0.16, rope ? 0.44 : 0.95, rope ? 0.24 : 0.20)] = rope ? 1.2 : 0.05; } for (let k = 0; k < 9; k++) sizzle(x + any(-0.4, 0.4) * s, y + any(-0.2, 0.3) * s, z + any(-0.4, 0.4) * s, s * 1.2);
    },
    poof(x, y, z, s, n, d, c) {   // soft coloured light all round, and glints
      const m = n || 24; for (let k = 0; k < m * 2; k++) {
        const a = rnd() * TAU, u = any(-1, 1), w = Math.sqrt(1 - u * u), r = any(0.55, 1), ca = Math.cos(a) * w, sa = Math.sin(a) * w, q = (k >> 1) % 4 * 3, R = c ? c[0] : RAINBOW[q], G = c ? c[1] : RAINBOW[q + 1], B = c ? c[2] : RAINBOW[q + 2];
        if (k & 1) { const v = any(1, 4) * s; glint(x + ca * 3.2 * s, y + u * 1.8 * s, z + sa * 3.2 * s, ca * v, (u + 0.6) * v, sa * v, any(0.6, 1.5), any(0.22, 0.44) * s, R, G, B); continue; }
        const i = born(k & 2 ? GLOW : CLOUD, x + ca * 3 * r * s, y + u * 1.6 * r * s, z + sa * 3 * r * s, ca * 3 * s, (u + 0.5) * 2 * s, sa * 3 * s, any(0.6, 1.2), 0.8 * s, any(1.5, 2.5) * s), h = k & 2 ? 1 : 0.36; tint(i, R * h, G * h, B * h, k & 2 ? 0.6 : 0.42); COVER[i] = k & 2 ? 0.55 : 0.9; DRAG[i] = 1.6; SPIN[i] = any(-0.8, 0.8); RISE[i] = 0.12; FALL[i] = 0.6;
      }
    },
    heart(x, y, z, s, n) { for (let k = n || 7; k > 0; k--) { const a = rnd() * TAU, r = any(0.2, 1.1) * s, i = born(HEART, x + Math.cos(a) * r, y + any(-0.2, 0.6) * s, z + Math.sin(a) * r, Math.cos(a) * 1.4 * s, any(1.6, 3.0) * s, Math.sin(a) * 1.4 * s, any(1.3, 2.2), 0.10 * s, any(0.28, 0.46) * s); tint(i, 1.0, any(0.10, 0.20), any(0.20, 0.32), 1); PULL[i] = 0.8; DRAG[i] = 1.2; RISE[i] = 0.08; FALL[i] = 0.35; AGE[i] = -rnd() * 0.35; } },
    star(x, y, z, s, n) { for (let k = n || 8; k > 0; k--) { const a = rnd() * TAU, v = any(2, 5) * s, i = born(STAR, x, y, z, Math.cos(a) * v, any(2, 6) * s, Math.sin(a) * v, any(0.9, 1.6), 0.10 * s, any(0.28, 0.46) * s); tint(i, 1.0, any(0.60, 0.78), 0.16, 1); PULL[i] = -4; DRAG[i] = 1.6; RISE[i] = 0.06; FALL[i] = 0.35; } },
    wind(x, y, z, s, n, d) {   // streaks of air and a little white breath, all one way
      const dx = d ? d[0] : 0, dy = d ? d[1] : 0.2, dz = d ? d[2] : -1; for (let k = n || 9; k > 0; k--) { const v = any(15, 25) * s, i = born(GUST, x + any(-1.8, 1.8) * s, y + any(-1.3, 1.5) * s, z + any(-1.8, 1.8) * s, dx * v, dy * v, dz * v, any(0.5, 0.9), any(0.5, 0.9) * s, any(1.2, 2.0) * s); tint(i, 0.86, 0.93, 0.97, 0.62); DRAG[i] = 2.0; LONG[i] = 0.10; RISE[i] = 0.2; FALL[i] = 0.6; COVER[i] = 0.9; AGE[i] = -rnd() * 0.12; }
      for (let k = n || 9; k > 0; k--) { const v = any(6, 18) * s; DRAG[cloud(x + any(-1.2, 1.2) * s, y + any(-1, 1) * s, z + any(-1.2, 1.2) * s, dx * v, dy * v, dz * v, any(0.5, 1.0), 0.4 * s, any(0.8, 1.4) * s, 0.85, 0.90, 0.95, 0.22)] = 2.2; }
    },
    huff(x, y, z, s, n, d) {   // out of both nostrils, and then a small cross cloud that hangs there
      const l = d ? Math.hypot(d[0], d[2]) || 1 : 1, dx = d ? d[0] / l : 0, dz = d ? d[2] / l : -1; for (let k = 0; k < 12; k++) { const e = k & 1 ? 1 : -1, v = any(5, 9) * s, i = cloud(x - dz * e * 0.16 * s, y, z + dx * e * 0.16 * s, (dx * 0.85 - dz * e * 0.55) * v, -0.25 * v, (dz * 0.85 + dx * e * 0.55) * v, any(0.5, 0.9), 0.09 * s, any(0.32, 0.55) * s, 0.30, 0.30, 0.34, 0.8); DRAG[i] = 4.5; AGE[i] = -k * 0.012; }
      for (let k = 0; k < 6; k++) { const i = cloud(x + dx * 1.2 * s + any(-0.35, 0.35) * s, y + any(0.1, 0.5) * s, z + dz * 1.2 * s + any(-0.35, 0.35) * s, any(-0.3, 0.3), any(0.7, 1.2) * s, any(-0.3, 0.3), any(1.0, 1.6), 0.15 * s, any(0.42, 0.62) * s, 0.24, 0.24, 0.29, 0.8); AGE[i] = -0.14 - rnd() * 0.08; }
    },
    cough(x, y, z, s) {   // the mountain blows a smoke ring, up and a little towards you; then a small one that flies through it, and one last tiny puff
      const c = SPK.cam, l = Math.hypot(c[0] - x, c[2] - z), ex = l > 0.1 ? (c[2] - z) / l : 1, ez = l > 0.1 ? (x - c[0]) / l : 0, nx = -ez * 0.62, ny = 0.785, nz = ex * 0.62, hx = ny * ez, hy = nz * ex - nx * ez, hz = -ny * ex;   // (n: the way it flies; e and h: across it)
      const rim = (m, wait, out, on, big, life, r, g, b) => { for (let k = 0; k < m; k++) { const a = (k + any(-0.2, 0.2)) / m * TAU, p = Math.cos(a), q = Math.sin(a), ux = ex * p + hx * q, uy = hy * q, uz = ez * p + hz * q, v = on * any(0.96, 1.04), i = cloud(x + ux * 0.8 * s, y + uy * 0.8 * s, z + uz * 0.8 * s, (ux * out + nx * v) * s, (uy * out + ny * v) * s, (uz * out + nz * v) * s, life * any(0.82, 1.12), big * 0.3 * s, big * any(0.85, 1.12) * s, r, g, b, 0.9); DRAG[i] = 1.45; AGE[i] = -wait; RISE[i] = 0.05; FALL[i] = 0.5; SPIN[i] = 1.4; EXTRA[i] = -0.12; } };
      rim(40, 0, 13, 13.5, 2.5, 3.1, 0.300, 0.235, 0.168); rim(18, 0.62, 4.6, 22, 1.25, 2.3, 0.335, 0.265, 0.192);
      for (let k = 0; k < 18; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.6, i = cloud(x + Math.cos(a) * r * s, y + any(-0.6, 0.6) * s, z + Math.sin(a) * r * s, Math.cos(a) * r * 2.6 * s, any(2, 9) * s, Math.sin(a) * r * 2.6 * s, any(1.5, 2.8), 0.8 * s, any(1.7, 2.8) * s, 0.28, 0.222, 0.162, 0.85); PULL[i] = 1.0; DRAG[i] = 1.8; RISE[i] = 0.06; }
      for (let k = 0; k < 5; k++) { const i = cloud(x + any(-0.3, 0.3) * s, y + 0.4 * s, z + any(-0.3, 0.3) * s, (nx * 9 + any(-0.4, 0.4)) * s, any(8, 11) * s, (nz * 9 + any(-0.4, 0.4)) * s, any(1.2, 1.7), 0.25 * s, any(0.7, 1.1) * s, 0.36, 0.30, 0.24, 0.9); AGE[i] = -1.35 - k * 0.04; RISE[i] = 0.05; }
      for (let k = 0; k < 18; k++) { const a = rnd() * TAU, v = any(2, 7) * s; EXTRA[drop(x, y + 0.5 * s, z, Math.cos(a) * v, any(9, 18) * s, Math.sin(a) * v, any(1.0, 1.7), any(0.12, 0.30) * s, 0.15, 0.12, 0.10)] = 1.2; }
    },
    catch(x, y, z, s) {   // whoomp: a flash, a ring of light, a ring of sparks, and a ball of fire that rises
      if (s > 2.5) s /= 5; let i = born(GLOW, x, y + 3 * s, z, 0, 4 * s, 0, 0.55, 6 * s, 15 * s); tint(i, 1.0, 0.50, 0.14, 0.9); EXTRA[i] = 0.9; COVER[i] = 0.75; RISE[i] = 0.05; FALL[i] = 0.1;   // (told in the measure of flame(), 5 is a great lamp)
      i = born(RING, x, y + 1.0 * s, z, 0, 1.2, 0, 1.25, 2 * s, 30 * s); tint(i, 1.0, 0.50, 0.12, 0.85); COVER[i] = 0.85; RISE[i] = 0.03; FALL[i] = 0.3;
      for (let k = 0; k < 46; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), v = 7.5 * r * s; i = born(FIRE, x + Math.cos(a) * r * 1.3 * s, y + any(0, 1.5) * s, z + Math.sin(a) * r * 1.3 * s, Math.cos(a) * v, any(9, 27) * s * (1.1 - 0.5 * r), Math.sin(a) * v, any(0.55, 1.25), any(0.5, 0.9) * s, any(2.2, 3.6) * s); DRAG[i] = 1.9; PULL[i] = 5; SPIN[i] = any(-1.6, 1.6); }
      for (let k = 0; k < 60; k++) { const a = (k + rnd()) / 60 * TAU, v = any(26, 36) * s; i = ember(x + Math.cos(a) * 2 * s, y + any(0.5, 1.6) * s, z + Math.sin(a) * 2 * s, Math.cos(a) * v, any(-1, 6) * s, Math.sin(a) * v, any(0.8, 1.7), any(0.20, 0.36) * s); DRAG[i] = 1.5; PULL[i] = -5; }
      for (let k = 0; k < 34; k++) { const a = rnd() * TAU, v = any(1, 7) * s; i = ember(x, y + 1.5 * s, z, Math.cos(a) * v, any(12, 30) * s, Math.sin(a) * v, any(1.2, 2.3), any(0.16, 0.30) * s); DRAG[i] = 0.7; }
      for (let k = 0; k < 26; k++) { const a = rnd() * TAU, v = any(4, 22) * s; glint(x + Math.cos(a) * 2 * s, y + any(1, 6) * s, z + Math.sin(a) * 2 * s, Math.cos(a) * v, any(2, 14) * s, Math.sin(a) * v, any(0.9, 2.2), any(0.5, 0.9) * s, 1.0, 0.70, 0.28); }
    },
  };
  fx.burst = function (kind, at, o) { const f = BURST[kind]; if (f && ok(at)) f(at[0], at[1], at[2], o && o.size > 0 ? o.size : 1, o && o.n > 0 ? o.n | 0 : 0, o && ok(o.dir) ? o.dir : null, o && ok(o.color) ? o.color : null); };

  /* ================================================= once per picture ================================================= */
  let nD = 0, nFl = 0, nLi = 0; const DOWN = new Float32Array(48), EMBER = [1.0, 0.42, 0.10];
  function put(x, y, z, big, ax, ay, az, turned, r, g, b, dense, u, sd, look, soil, cover, extra, fast, wide) {   // one sprite into the list for the chip
    const o = nD++ * PER; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = big; D[o + 4] = ax; D[o + 5] = ay; D[o + 6] = az; D[o + 7] = turned; D[o + 8] = r; D[o + 9] = g; D[o + 10] = b; D[o + 11] = dense; D[o + 12] = u; D[o + 13] = sd; D[o + 14] = look; D[o + 15] = soil; D[o + 16] = cover; D[o + 17] = extra; D[o + 18] = fast; D[o + 19] = wide;
  }
  const shine = (x, y, z, big, r, g, b, dense, cover, core) => { if (nD < MORE && dense > 0.004) put(x, y, z, big, 0, 0, 0, 0, r, g, b, dense, 0, 0.5, GLOW, SEA, cover, core, 0, 1); };
  /* flames have no names, so each is matched with the nearest one of the picture before: that gives how fast it is carried, and so how it streams */
  const now = new Float32Array(KN * 7), last = new Float32Array(KN * 7); let nLast = 0;
  function standFlames(dt) {
    const c = SPK.cam; for (let i = 0; i < nF; i++) {
      const o = i * 5, q = i * 12, e = i * 7, x = FL[o], y = FL[o + 1], z = FL[o + 2], size = FL[o + 3], p = FL[o + 4]; let best = 25, j = -1, vx = 0, vy = 0, vz = 0; for (let k = 0; k < nLast * 7; k += 7) { const a = last[k] - x, b = last[k + 1] - y, d = last[k + 2] - z, w = a * a + b * b + d * d; if (w < best) { best = w; j = k; } }
      if (j >= 0) { const k = dt > 0 ? 1 - Math.exp(-7 * dt) : 0, n = Math.max(dt, 0.001); vx = last[j + 3]; vy = last[j + 4]; vz = last[j + 5]; vx += ((x - last[j]) / n - vx) * k; vy += ((y - last[j + 1]) / n - vy) * k; vz += ((z - last[j + 2]) / n - vz) * k; }
      const sd = j >= 0 ? last[j + 6] : rnd(), v = Math.sqrt(vx * vx + vy * vy + vz * vz), k = v > 0.5 ? Math.min(0.095, 2.1 / v) : 0, t = SPK.time * 0.55 + sd * 40, H = 2.35 * size * (0.45 + 0.55 * Math.min(p, 1)), away = Math.sqrt((x - c[0]) * (x - c[0]) + (y - c[1]) * (y - c[1]) + (z - c[2]) * (z - c[2]));
      now[e] = x; now[e + 1] = y; now[e + 2] = z; now[e + 3] = vx; now[e + 4] = vy; now[e + 5] = vz; now[e + 6] = sd;
      FD[q] = x; FD[q + 1] = y; FD[q + 2] = z; FD[q + 3] = Math.max(H, away * 0.036 * Math.min(1, size / 5)); FD[q + 4] = Math.sin(t * 1.3) * 0.10 - vx * k; FD[q + 5] = -vy * k * 0.5; FD[q + 6] = Math.cos(t) * 0.10 - vz * k; FD[q + 7] = Math.min(1, p * 1.6) * sst(2, 7, Math.hypot(x - c[0], z - c[2], Math.max(0, y - c[1], c[1] - y - H))); FD[q + 8] = sd; FD[q + 9] = 0.42; FD[q + 10] = (SPK.time * 2.9 / Math.sqrt(size)) % 1600; FD[q + 11] = clamp(0.24 + (size - 1) * 0.12, 0.24, 0.62);   // (far away it is drawn a little larger, or it would not be seen)
      if (away < 130 && left > 150 && rnd() < dt * (size > 2 ? 5 : 9) * p) { const w = Math.sqrt(size), a = rnd() * TAU, r = 0.26 * size * rnd(), s = ember(x + Math.cos(a) * r, y + H * any(0.25, 0.7), z + Math.sin(a) * r, vx * 0.55 + any(-0.8, 0.8) * w, vy * 0.55 + any(2.0, 4.2) * w, vz * 0.55 + any(-0.8, 0.8) * w, any(0.7, 1.4) * Math.sqrt(w), 0.055 * w); PULL[s] = 0.6; DRAG[s] = 0.9; RISE[s] = 0.12; FALL[s] = 0.6; }   // (now and then a spark flies up)
    }
    last.set(now); nLast = nFl = nF;
  }
  function standLights() {
    const c = SPK.cam; nLi = 0;
    for (let i = 0; i < nB; i++) { const o = i * 9, q = nLi++ * 16, x = BL[o] - c[0], z = BL[o + 2] - c[2], away = Math.sqrt(x * x + z * z), r = Math.max(BL[o + 4], away * 0.0075); for (let k = 0; k < 4; k++) LD[q + k] = BL[o + k]; LD[q + 4] = 0; LD[q + 5] = 1; LD[q + 6] = 0; LD[q + 7] = r; LD[q + 8] = BL[o + 5]; LD[q + 9] = BL[o + 6]; LD[q + 10] = BL[o + 7]; LD[q + 11] = BL[o + 8] * sst(r * 1.2, r * 5, away); LD[q + 12] = r; LD[q + 13] = LD[q + 14] = LD[q + 15] = 0; }   // (never too thin to see from far away; and it melts away as you come close)
    for (let i = 0; i < nC; i++) {
      const o = i * 12, q = nLi++ * 16, L = CL[o + 6]; for (let k = 0; k < 3; k++) { LD[q + k] = CL[o + k]; LD[q + 4 + k] = CL[o + 3 + k]; LD[q + 8 + k] = CL[o + 8 + k]; } LD[q + 3] = L; LD[q + 7] = 0.35; LD[q + 11] = CL[o + 11]; LD[q + 12] = 0.35 + L * Math.tan(CL[o + 7]); LD[q + 13] = 1; LD[q + 14] = LD[q + 15] = 0;
      const x = c[0] - CL[o], y = c[1] - CL[o + 1], z = c[2] - CL[o + 2], d = Math.sqrt(x * x + y * y + z * z) || 1, a = Math.max(0, (x * CL[o + 3] + y * CL[o + 4] + z * CL[o + 5]) / d), g = a * a * a * a; shine(CL[o] + x / d * 0.4, CL[o + 1] + y / d * 0.4, CL[o + 2] + z / d * 0.4, 1.1 + 2.2 * g, CL[o + 8], CL[o + 9], CL[o + 10], CL[o + 11] * (0.4 + 0.6 * g), 0.6, 0.9);   // (it dazzles when it looks at you)
    }
  }
  /* the little lights of a trail: they drift along the path to its end. Counted from the end, because the beginning usually moves with the player */
  const PX = new Float32Array(100), PY = new Float32Array(100), PZ = new Float32Array(100), PL = new Float32Array(100);
  function fireflies(k) {
    const o = k * 40, n = TN[k], per = 8, m = (n - 1) * per; let L = 0;
    for (let j = 0; j <= m; j++) {   // a smooth curve through the points, and how long it is up to each step
      const s = Math.min(n - 2, (j / per) | 0), t = j / per - s, a = o + Math.max(0, s - 1) * 3, b = o + s * 3, c = b + 3, d = o + Math.min(n - 1, s + 2) * 3, w0 = -0.5 * t + t * t - 0.5 * t * t * t, w1 = 1 - 2.5 * t * t + 1.5 * t * t * t, w2 = 0.5 * t + 2 * t * t - 1.5 * t * t * t, w3 = -0.5 * t * t + 0.5 * t * t * t;
      PX[j] = w0 * TL[a] + w1 * TL[b] + w2 * TL[c] + w3 * TL[d]; PY[j] = w0 * TL[a + 1] + w1 * TL[b + 1] + w2 * TL[c + 1] + w3 * TL[d + 1]; PZ[j] = w0 * TL[a + 2] + w1 * TL[b + 2] + w2 * TL[c + 2] + w3 * TL[d + 2]; if (j) { const x = PX[j] - PX[j - 1], y = PY[j] - PY[j - 1], z = PZ[j] - PZ[j - 1]; L += Math.sqrt(x * x + y * y + z * z); } PL[j] = L;
    }
    if (!(L > 1)) return; const gap = L > 270 ? 10 : 5, T = SPK.time, gone = T * 8 / gap, whole = Math.floor(gone), part = gone - whole, r = TL[o + 36], g = TL[o + 37], b = TL[o + 38], p = TL[o + 39], c = SPK.cam; let j = m;
    for (let i = 1; i < 60; i++) {
      const e = (i - part) * gap, at = L - e; if (at <= 0) break; while (j > 1 && PL[j - 1] > at) j--; const u = (at - PL[j - 1]) / Math.max(PL[j] - PL[j - 1], 0.001), h = ((i + whole) % 997 * 0.618034) % 1, a = T * (1.1 + h) + h * 40;   // (h: each keeps its own way of dancing about)
      const x = PX[j - 1] + (PX[j] - PX[j - 1]) * u + Math.sin(a) * 0.7, y = PY[j - 1] + (PY[j] - PY[j - 1]) * u + Math.sin(a * 1.31 + 2) * 0.6, z = PZ[j - 1] + (PZ[j] - PZ[j - 1]) * u + Math.cos(a * 0.93) * 0.7, qx = x - c[0], qy = y - c[1], qz = z - c[2], d = Math.sqrt(qx * qx + qy * qy + qz * qz), run = 0.5 + 0.5 * Math.sin(at * 0.16 - T * 4.2);   // (run: a wave of brightness that hurries ahead, to show which way)
      shine(x, y, z, Math.max(1.1, d * 0.015) * (0.8 + 0.35 * run), r, g, b, p * sst(0, 7, at) * sst(0, 5, e) * sst(1.5, 5, d) * (0.62 + 0.38 * run), 0.8, 2);
    }
  }

  fx.ready = function (dt) {
    SEA = SPK.place === 'cave' || (SPK.deep && SPK.deep.under > 0.5) ? -999 : 28.9;
    dt = dt > 0 ? Math.min(dt, 0.1) : 0; if (!told && dt > 0) none(); const c = SPK.cam; let n = 0, down = 0;
    /* the living ones fly on */
    for (let k = 0; k < count; k++) {
      const i = order[k], a = AGE[i] += dt, rest = Math.min(dt, dt - a + LIFE[i]); if (a > 0 && rest > 0) { TICK[0] = rest; step(i); } if (a < LIFE[i] && (Y[i] > SEA - 0.3 || (LOOK[i] !== GLOW && LOOK[i] !== DROP))) { order[n++] = i; continue; }   // (sparks and drops end in the sea)
      spare[left++] = i; if (NEXT[i] && down < 48) { DOWN[down++] = X[i]; DOWN[down++] = Y[i]; DOWN[down++] = Z[i]; }
    }
    count = n; for (let k = 0; k < down; k += 3) sizzle(DOWN[k], DOWN[k + 1], DOWN[k + 2], 1);
    for (let k = 0; k < 6; k++) { const m = mouths[k]; if (m.on && dt > 0) pour(m, dt); m.on = false; m.hn = m.hx = m.hy = m.hz = 0; } picture++; standFlames(dt);
    /* how far away each is, and where the middle of each fire is */
    for (let k = 0; k < count; k++) { const i = order[k], x = X[i] - c[0], y = Y[i] - c[1], z = Z[i] - c[2]; near[i] = x * x + y * y + z * z; if (MARK[i] && LOOK[i] === FIRE) { const m = mouths[MARK[i] - 1]; m.hn++; m.hx += X[i]; m.hy += Y[i]; m.hz += Z[i]; } }
    /* what is told anew: halos first (they lie behind everything), then the little lights */
    nD = 0; for (let k = 0; k < 6; k++) { const m = mouths[k], h = m.hn; if (h > 8) { const q = m.dye ? fx.dyes.list[m.dye].lamp : EMBER; shine(m.hx / h, m.hy / h, m.hz / h, 5 + Math.min(h, 120) * 0.075, q[0], q[1], q[2], Math.min(h, 120) / 240, 0.3, 0); } }   // (fire lights up the haze around it)
    for (let o = 0; o < nG * 8; o += 8) shine(HL[o], HL[o + 1], HL[o + 2], HL[o + 3], HL[o + 4], HL[o + 5], HL[o + 6], HL[o + 7], 0.35, 0); standLights(); for (let k = 0; k < nT; k++) fireflies(k);
    /* from far to near. (Nearly in order already, from the last picture; the new ones find their places) */
    for (let k = 1; k < count; k++) { const i = order[k], q = near[i]; let j = k - 1; while (j >= 0 && near[order[j]] < q) { order[j + 1] = order[j]; j--; } order[j + 1] = i; }
    for (let k = 0; k < count; k++) {
      const i = order[k], a = AGE[i], look = LOOK[i]; if (a <= 0) continue; const u = a / LIFE[i], v = 1 - u, jet = FAR[i] > 0, big = BIG0[i] + (BIG1[i] - BIG0[i]) * (jet ? 0.8 * WAY[i] / FAR[i] + 0.2 * u : 1 - v * v);
      let f = DENSE[i] * sst(0.9 + big * 0.6, 2.8 + big * 1.6, Math.sqrt(near[i])); f *= look > FROST ? Math.min(1, u / RISE[i]) * Math.min(1, v / FALL[i]) : Math.min(1, v * 6); if (look === ICE) f *= 0.25 + 0.75 * Math.abs(Math.sin(a * 8 + SEED[i] * 30)); if (f < 0.004) continue;   // (what comes close to the eye melts away. Breath hardly fades, it is eaten up; crystals twinkle)
      let ax = VX[i], ay = VY[i], az = VZ[i], l = LONG[i], s = 0, r = CR[i], g = CG[i], b = CB[i], wide = big; if (jet) { const w = Math.min(1, a / TIME[i]), q = 2 * WAY[i]; s = FAR[i] / TIME[i] * (1.8 - 1.6 * w); ax = (JX[i] + BX[i] * q) * s; ay = (JY[i] + BY[i] * q) * s; az = (JZ[i] + BZ[i] * q) * s; } if (look === RING) { ax = 0; ay = 1; az = 0; l = 1; }
      if (look <= FROST) { const w = MARK[i] ? WAY[i] : 0; if (w) wide = 0.30 + 0.155 * w; r *= w; g *= w; b *= w; }   // (instead of a colour, breath carries how far it is from the middle of its stream)
      put(X[i], Y[i], Z[i], big, ax * l, ay * l, az * l, TURN[i], r, g, b, f, u, SEED[i], look + 0.08 * DYED[i], SOIL[i], COVER[i], EXTRA[i], s, wide);
    }
    fx.stats.alive = count; told = false;
    if (warm > 0) {   // the first few pictures, while the page is still loading, use all three programs, if only for something nobody sees: the chip gets them ready at their first use, and that would be felt in flight
      if (!nD) put(c[0], c[1], c[2] - 9, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1); if (!nFl) { nFl = 1; FD.fill(0, 0, 12); FD[0] = c[0]; FD[1] = c[1]; FD[2] = c[2] - 9; FD[3] = 0.01; } if (!nLi) { nLi = 1; LD.fill(0, 0, 16); LD[0] = c[0]; LD[1] = c[1]; LD[2] = c[2] - 9; LD[3] = LD[7] = LD[12] = 0.01; LD[5] = 1; }
    }
    /* handed over in one go, into one of the three copies */
    turn = (turn + 1) % 3; if (nD) { gl.bindBuffer(gl.ARRAY_BUFFER, sprites[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, nD * PER); } if (nFl) { gl.bindBuffer(gl.ARRAY_BUFFER, flames[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, FD, 0, nFl * 12); } if (nLi) { gl.bindBuffer(gl.ARRAY_BUFFER, lights[turn].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LD, 0, nLi * 16); } gl.bindBuffer(gl.ARRAY_BUFFER, null);
  };

  let rx = 1, ry = 0, rz = 0, ux = 0, uy = 1, uz = 0;   // the picture's right and up, in the world
  function begin(P) { SPK.use(P); SPK.bindNoise(P, 4); gl.uniform3f(P.u('uRt'), rx, ry, rz); gl.uniform3f(P.u('uUp'), ux, uy, uz); }
  fx.draw = function () {
    let n = 0; if (nD || nFl || nLi) {
      const m = SPK.vp, s = SPK.E.sun, a = Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]) || 1, b = Math.sqrt(m[1] * m[1] + m[5] * m[5] + m[9] * m[9]) || 1; rx = m[0] / a; ry = m[4] / a; rz = m[8] / a; ux = m[1] / b; uy = m[5] / b; uz = m[9] / b;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);   // (colours come already multiplied by how much they cover: so in one and the same go fire adds light and smoke takes it away)
      if (nLi) { begin(lightP); gl.cullFace(gl.FRONT); gl.bindVertexArray(lights[turn].v); gl.drawElementsInstanced(gl.TRIANGLES, lights[turn].n, gl.UNSIGNED_SHORT, 0, nLi); gl.cullFace(gl.BACK); n++; } gl.disable(gl.CULL_FACE);
      if (nFl) { begin(flameP); gl.bindVertexArray(flames[turn].v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, flames[turn].n, nFl); n++; }
      if (nD) { begin(spriteP); { const q = SPK.place === 'cave' ? 0.24 + 0.16 * SPK.cave.light : 0; gl.uniform3f(spriteP.u('uIn'), q * 1.02, q, q * 0.98); } gl.uniform3f(spriteP.u('uSide'), s[0] * rx + s[1] * ry + s[2] * rz, s[0] * ux + s[1] * uy + s[2] * uz, s[0] * (ry * uz - rz * uy) + s[1] * (rz * ux - rx * uz) + s[2] * (rx * uy - ry * ux)); gl.bindVertexArray(sprites[turn].v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, sprites[turn].n, nD); n++; }
      gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); if (warm > 0) warm--;
    }
    fx.stats.draws = n;
  };
  fx.clear = function () { for (let k = 0; k < count; k++) spare[left++] = order[k]; count = nD = nFl = nLi = 0; none(); for (let k = 0; k < 6; k++) { mouths[k].on = false; mouths[k].seen = -9; mouths[k].who = null; } };
})();
