/* ===== Dragon flying test: small maths helpers and the drawing core =====
   A throwaway test page. y is up; a yaw of 0 looks along -z. Everything is drawn relative to the camera. */
/* ---------- 4x4 matrices (column-major, WebGL layout) ---------- */
const M4 = {
  create() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  identity(o) { o.fill(0); o[0] = o[5] = o[10] = o[15] = 1; return o; },
  copy(o, a) { o.set(a); return o; },
  perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    o.fill(0); o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
    return o;
  },
  mul(o, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7],
      a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      o[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      o[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      o[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return o;
  },
  translate(o, a, x, y, z) {
    if (o !== a) for (let i = 0; i < 12; i++) o[i] = a[i];
    o[12] = a[0] * x + a[4] * y + a[8] * z + a[12];
    o[13] = a[1] * x + a[5] * y + a[9] * z + a[13];
    o[14] = a[2] * x + a[6] * y + a[10] * z + a[14];
    o[15] = a[3] * x + a[7] * y + a[11] * z + a[15];
    return o;
  },
  scale(o, a, x, y, z) {
    for (let i = 0; i < 4; i++) { o[i] = a[i] * x; o[4 + i] = a[4 + i] * y; o[8 + i] = a[8 + i] * z; o[12 + i] = a[12 + i]; }
    return o;
  },
  rotX(o, a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    if (o !== a) { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; o[12] = a[12]; o[13] = a[13]; o[14] = a[14]; o[15] = a[15]; }
    o[4] = a10 * c + a20 * s; o[5] = a11 * c + a21 * s; o[6] = a12 * c + a22 * s; o[7] = a13 * c + a23 * s;
    o[8] = a20 * c - a10 * s; o[9] = a21 * c - a11 * s; o[10] = a22 * c - a12 * s; o[11] = a23 * c - a13 * s;
    return o;
  },
  rotY(o, a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    if (o !== a) { o[4] = a[4]; o[5] = a[5]; o[6] = a[6]; o[7] = a[7]; o[12] = a[12]; o[13] = a[13]; o[14] = a[14]; o[15] = a[15]; }
    o[0] = a00 * c - a20 * s; o[1] = a01 * c - a21 * s; o[2] = a02 * c - a22 * s; o[3] = a03 * c - a23 * s;
    o[8] = a00 * s + a20 * c; o[9] = a01 * s + a21 * c; o[10] = a02 * s + a22 * c; o[11] = a03 * s + a23 * c;
    return o;
  },
  rotZ(o, a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    if (o !== a) { o[8] = a[8]; o[9] = a[9]; o[10] = a[10]; o[11] = a[11]; o[12] = a[12]; o[13] = a[13]; o[14] = a[14]; o[15] = a[15]; }
    o[0] = a00 * c + a10 * s; o[1] = a01 * c + a11 * s; o[2] = a02 * c + a12 * s; o[3] = a03 * c + a13 * s;
    o[4] = a10 * c - a00 * s; o[5] = a11 * c - a01 * s; o[6] = a12 * c - a02 * s; o[7] = a13 * c - a03 * s;
    return o;
  },
};

/* Frustum planes (Gribb-Hartmann) from a clip matrix; boxes tested in the same space. */
function frustumPlanes(m, out) {
  for (let p = 0; p < 6; p++) {
    const r = p >> 1, sgn = (p & 1) ? -1 : 1;
    const a = m[3] + sgn * m[r], b = m[7] + sgn * m[4 + r], c = m[11] + sgn * m[8 + r], d = m[15] + sgn * m[12 + r];
    out[p * 4] = a; out[p * 4 + 1] = b; out[p * 4 + 2] = c; out[p * 4 + 3] = d;
  }
  return out;
}
function boxInFrustum(pl, x0, y0, z0, x1, y1, z1) {
  for (let p = 0; p < 24; p += 4) {
    const a = pl[p], b = pl[p + 1], c = pl[p + 2], d = pl[p + 3];
    if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + d < 0) return false;
  }
  return true;
}


var gl = null;   // (the graphics context, made in start.js)
(function () {
  'use strict';
  const SPK = window.SPK = {};
  const v3 = SPK.v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  /* '#rrggbb' to linear light */
  SPK.lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); };
  const FULL = SPK.FULL = `out vec2 vUv; void main() { int k = int(gl_VertexID); vec2 p = vec2(k == 1 ? 2.0 : 0.0, k == 2 ? 2.0 : 0.0); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  SPK.vp = M4.create(); SPK.cam = [0, 0, 0]; SPK.time = 0; SPK.pass = 'main'; SPK.place = 'bay'; SPK.shVP = M4.create(); const wave = SPK.wave = { x: 0, z: 0, r: 0, k: 0 }, sea = SPK.sea = { on: 0, net: 0, x: 0, y: 0, z: 0, r: 0, k: 0, tex: null }; SPK.snow = 0; SPK.frost = -1;   // (snow: how much of it lies on everything, 0..1: only on a day in the snow, see snow.js. frost: the same for one thing alone, a dragon that has caught a snowball; below 0: as on everything.   sea: the light under water, see deep.js: on when the camera is under water, how strong the moving net of light is, the sunken lamp's flame, how far its light has run and how bright it is)

  /* ---- the shader text everyone shares ---- */
  SPK.GLSL = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision highp sampler2D;
precision highp sampler2DArray;
uniform mat4 uVP;          // camera-relative position -> clip
uniform vec3 uCam;         // where the camera is in the world
uniform float uTime;
uniform vec3 uSun;         // direction TO the sun
uniform vec3 uSunCol;      // sunlight (linear)
uniform vec3 uZen, uHor, uGnd;   // sky overhead, sky at the horizon, light bounced off the ground (linear)
uniform vec4 uAir;         // haze: density, how fast it thins with height, starts at, most
uniform float uExpo;       // exposure
uniform vec4 uHat;         // a cap of snow on somebody's head: where (seen from the camera) and how far round it (0: none; below 0: white on all sides there, a snow dragon)
uniform float uSnow;       // a day in the snow: how much lies on everything (0 at every other hour: then nothing of it is worked out)
uniform vec4 uDeepA;       // under the sea: 1 when the camera is under water (0 above: then nothing of all this is worked out), how high the surface is above the camera, how strong the moving net of light is, how high the sunken lamp's flame is (seen from the camera)
uniform vec4 uDeepB;       // that lamp: x and z seen from the camera, how far its light has run out over the sea floor, how bright it is
uniform highp sampler2D uDeepN;      // the net of light that waves throw on the sea floor, twice (red and green)
/* what smoothstep does, written out: the built-in one may do anything when its first edge is the larger one, and here that is often so */
float ramp(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec2 ramp(float a, float b, vec2 x) { vec2 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec3 ramp(float a, float b, vec3 x) { vec3 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec4 ramp(float a, float b, vec4 x) { vec4 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec4 ramp(vec4 a, vec4 b, vec4 x) { vec4 t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
/* shafts of sunlight standing in the water: the same net, blurred, followed up along the sun's rays from two places on the way to what you see there. d: the direction, far: how far away it is */
vec3 shafts(vec3 hz, vec3 d, float far) {
  vec2 k = uSun.xz / max(uSun.y, 0.25), t = vec2(min(far * 0.45, 12.0), min(far * 0.85, 30.0)); vec3 a = d * t.x, b = d * t.y; vec2 up = max(uDeepA.y - vec2(a.y, b.y), 0.0);
  vec2 s = vec2(textureLod(uDeepN, (a.xz + uCam.xz + k * up.x) * 0.030 + uTime * 0.0035, 3.0).r, textureLod(uDeepN, (b.xz + uCam.xz + k * up.y) * 0.019 - uTime * 0.0030, 3.0).g); s = max(s - 0.16, 0.0); s = s * s * exp(-up * 0.030);
  return hz * (0.84 + uDeepA.z * (s.x + s.y) * (7.0 + 17.0 * max(dot(d, uSun), 0.0)));
}
`;
  SPK.GLSL_FS = SPK.GLSL + `
uniform vec4 uWave;        // a ring of light that runs over the land when a great lamp catches fire: its middle (x and z, seen from the camera), how far it has got, how bright it is
uniform sampler2DShadow uShMap;
uniform mat4 uShMat;       // camera-relative position -> shadow map
uniform float uShOn;
uniform vec4 uL0, uL1, uL2, uL3;      // up to four lamps, flames or glowing things nearby: where (seen from the camera), and how far their light reaches (0: none)
uniform vec3 uC0, uC1, uC2, uC3;      // their colours
/* light from one of them: soft at the edge of its reach, and wrapped a little round the thing it falls on */
vec3 glowOf(vec4 l, vec3 c, vec3 rp, vec3 n) { vec3 d = l.xyz - rp; float q = dot(d, d), k = max(1.0 - q / (l.w * l.w), 0.0); return c * (k * k * (0.35 + 0.65 * max(dot(n, d) / sqrt(q + 0.01), 0.0)) * (l.w * 0.9 / (l.w * 0.12 + sqrt(q)))); }
vec3 lampLight(vec3 rp, vec3 n) { vec3 s = vec3(0.0); if (uL0.w > 0.0) s += glowOf(uL0, uC0, rp, n); if (uL1.w > 0.0) s += glowOf(uL1, uC1, rp, n); if (uL2.w > 0.0) s += glowOf(uL2, uC2, rp, n); if (uL3.w > 0.0) s += glowOf(uL3, uC3, rp, n); return s; }
/* to the fifth, for the shine at a slant. (pow() of a number a hair below nought gives a black or white dot in Safari, whose maths is quick rather than exact) */
float five(float x) { x = clamp(x, 0.0, 1.0); float y = x * x; return y * y * x; }
/* the clear sky in a direction (no clouds): for the sky itself, reflections and haze */
vec3 skyCol(vec3 d) {
  float e = max(d.y, 0.0);
  vec3 c = mix(uHor, uZen, pow(smoothstep(0.0, 0.75, e), 0.62));
  float s = max(dot(d, uSun), 0.0);
  c += uSunCol * (0.020 * pow(s, 6.0) + 0.055 * pow(s, 48.0)) * (0.35 + 0.65 * exp(-e * 3.0));
  return c;
}
/* the colour of the water itself, far away in a direction */
vec3 waterCol(vec3 d) { vec3 c = skyCol(normalize(vec3(d.x, max(d.y, 0.0), d.z) + 0.0001)); return d.y < 0.0 ? mix(c, uGnd, smoothstep(0.0, 0.72, -d.y)) : c; }
/* light that has come down through the water: the deeper, the bluer and the darker. On its way the waves bend it into a net that glides over everything; and when the sunken lamp burns, its light comes on top */
void inSea(vec3 rp, vec3 n, inout vec3 sun, inout vec3 amb) {
  float dep = max(uDeepA.y - rp.y, 0.0); vec2 p = rp.xz + uCam.xz + uSun.xz * (dep / max(uSun.y, 0.25));
  float net = min(texture(uDeepN, p * 0.071 + uTime * vec2(0.021, 0.013)).r, texture(uDeepN, vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) * 0.053 - uTime * vec2(0.014, 0.019)).g);
  sun *= exp(-dep * vec3(0.046, 0.023, 0.018) - max(dep - 27.0, 0.0) * 0.070) * mix(1.0, 0.24 + (2.6 + 18.0 * net) * net, uDeepA.z * exp(-dep * 0.018) * smoothstep(0.02, 0.50, n.y)); amb *= 1.45 * exp(clamp(rp.y * 0.042, -4.0, 0.35));
  if (uDeepB.w > 0.0) { vec3 d = vec3(uDeepB.x - rp.x, uDeepA.w - rp.y, uDeepB.y - rp.z); float l = length(d), g = uDeepB.w * (1.0 - smoothstep(uDeepB.z - 16.0, uDeepB.z, length(d.xz))); amb += vec3(1.05, 1.22, 1.05) * (g * (0.16 + 1.20 * max(dot(n, d) / (l + 0.1), 0.0)) * (0.05 + 19.0 / (19.0 + 1.5 * l))); }
}
/* 1 in sunlight, 0 in shadow. n: the surface normal */
float shadowAt(vec3 rp, vec3 n) {
  if (uShOn < 0.5) return 1.0;
  vec4 q = uShMat * vec4(rp + n * 0.09, 1.0);
  vec3 p = q.xyz / q.w * 0.5 + 0.5;
  vec2 e = abs(p.xy - 0.5);
  if (max(e.x, e.y) > 0.495 || p.z > 1.0) return 1.0;
  vec2 t = 1.0 / vec2(textureSize(uShMap, 0));
  float z = p.z - 0.0006, s = 0.0;
  s += texture(uShMap, vec3(p.xy + t * vec2(-0.94, -0.40), z)); s += texture(uShMap, vec3(p.xy + t * vec2(0.94, -0.77), z));
  s += texture(uShMap, vec3(p.xy + t * vec2(-0.09, 0.93), z)); s += texture(uShMap, vec3(p.xy, z));
  if (s < 0.001 || s > 3.999) s *= 1.5;   // (four looks that agree: not at an edge)
  else { s += texture(uShMap, vec3(p.xy + t * vec2(1.34, 0.59), z)); s += texture(uShMap, vec3(p.xy + t * vec2(-1.31, 0.77), z)); }
  float edge = smoothstep(0.495, 0.42, max(e.x, e.y));
  return mix(1.0, s / 6.0, edge);
}
/* snow on a thing: whatever looks upwards turns white, with a soft edge that is not quite even. When it melts it goes from the steep places first. (Not on what is wet or like glass: eyes, dolphins) */
void snowOn(float s, inout vec3 alb, vec3 n, inout float rough, inout float f0) { float k = smoothstep(1.06 - 0.84 * s, 1.36 - 0.80 * s, n.y + 0.11 * sin(n.x * 19.0 + 1.0) * sin(n.z * 15.0)); alb = mix(alb, vec3(0.80, 0.865, 0.95), k); rough = mix(rough, 0.80, k); f0 = mix(f0, 0.03, k); }
/* light on a surface. n: normal, v: towards the camera (both unit); rough 0..1; f0: shine head-on (0.04 plain, 0.1 scales); ao 0..1 */
vec3 lit(vec3 alb, vec3 n, vec3 v, vec3 rp, float rough, float f0, float ao, float sh) {
  if (uSnow > 0.0 && rough > 0.34 && uDeepA.x < 0.5) snowOn(uHat.w != 0.0 ? mix(uHat.w < 0.0 ? 2.4 : 1.0, uSnow, smoothstep(abs(uHat.w) * 0.55, abs(uHat.w), length(rp - uHat.xyz))) : uSnow, alb, n, rough, f0);
  float nl = max(dot(n, uSun), 0.0), nv = max(dot(n, v), 0.001);
  vec3 h = normalize(uSun + v + 0.00001);
  float nh = max(dot(n, h), 0.0), vh = max(dot(v, h), 0.0);
  float a = max(rough * rough, 0.02), a2 = a * a, dd = nh * nh * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * dd * dd), k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = (nl / (nl * (1.0 - k) + k)) * (nv / (nv * (1.0 - k) + k));
  float F = f0 + (1.0 - f0) * five(1.0 - vh);
  float up = n.y * 0.5 + 0.5;
  vec3 sc = uSunCol * sh, amb = mix(uGnd, mix(uHor, uZen, 0.55), smoothstep(0.0, 1.0, up)) * (0.55 + 0.45 * ao) * ao; if (uDeepA.x > 0.5) inSea(rp, n, sc, amb);
  vec3 sun = sc * (alb * nl + vec3(min(D * G * F / (4.0 * nv + 0.05), 6.0)) );
  float fr = f0 + (max(1.0 - rough, f0) - f0) * five(1.0 - nv);
  vec3 r = reflect(-v, n);
  vec3 env = mix(uGnd, skyCol(normalize(vec3(r.x, max(r.y, 0.02), r.z))), smoothstep(-0.25, 0.25, r.y)) * fr * ao * (1.0 - rough * 0.6);
  return sun + alb * (amb + lampLight(rp, n)) + env;
}
/* that ring of light: sharp in front, with a long glow behind it */
vec3 ring(vec3 c, vec3 rp) {
  if (uWave.w <= 0.0) return c;
  float d = length(rp.xz - uWave.xy) - uWave.z, a = uWave.w * exp(-d * d * (d > 0.0 ? 0.06 : 0.0020)), f = uWave.w * exp(-d * d * 0.05);
  return c * (1.0 + 1.5 * a + 0.8 * f) + vec3(1.0, 0.58, 0.18) * (0.07 * a + 0.30 * f);
}
/* haze between you and it (blue-ish far away, warmer towards the sun) */
vec3 air(vec3 c, vec3 rp) {
  c = ring(c, rp);
  float d = length(rp); vec3 dir = rp / max(d, 0.001);
  float y0 = uCam.y, dy = rp.y, thin = abs(dy * uAir.y) < 0.001 ? 1.0 : (1.0 - exp(-dy * uAir.y)) / (dy * uAir.y);
  float f = 1.0 - exp(-max(d - uAir.z, 0.0) * uAir.x * exp(-max(y0 - 48.0, 0.0) * uAir.y) * thin);
  f = min(f, uAir.w);
  vec3 hz = uDeepA.x > 0.5 ? waterCol(dir) : skyCol(normalize(vec3(dir.x, max(dir.y, 0.03), dir.z)));
  return mix(c, hz, f);
}
/* exposure, a film-like shoulder, and back to screen colours */
vec3 finish(vec3 c) {
  c *= uExpo;
  float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(lu), c, 1.06), 0.0);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
`;

  /* ---- programs, with their uniforms looked up by name when first used ---- */
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { const log = gl.getShaderInfoLog(s) || ''; console.error('SHADER ' + log + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).filter((l, i) => log.includes(':' + (i + 1) + ':')).join('\n')); throw new Error('shader: ' + log.slice(0, 300)); }
    return s;
  }
  /* things to do in free flight. Each file adds its own: { id, name, line, art, ... step(dt), ready(dt), draw(wet), clear(wet), cast(), news(m) } */
  SPK.extras = SPK.extras || [];
  SPK.program = function (vs, fs) {   // vs and fs are the bodies only: the shared text above goes in front of each
    const p = gl.createProgram(), own = t => t.replace(/\bsmoothstep\(/g, 'ramp(');
    gl.attachShader(p, compile(gl.VERTEX_SHADER, own(SPK.GLSL + vs))); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, own(SPK.GLSL_FS + fs))); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const at = new Map();
    return { p, u: n => { let l = at.get(n); if (l === undefined) { l = gl.getUniformLocation(p, n); at.set(n, l); } return l; } };
  };
  /* use a program and give it everything shared (once per program per pass). Texture unit 15 is the shadow map's */
  const hat = SPK.hat = [0, 0, 0, 0];
  SPK.use = function (P) {
    const E = SPK.E, sh = SPK.pass === 'shadow'; gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u('uVP'), false, sh ? SPK.shVP : SPK.vp);
    gl.uniform3fv(P.u('uCam'), SPK.cam); gl.uniform1f(P.u('uTime'), SPK.time);
    gl.uniform3fv(P.u('uSun'), E.sun); gl.uniform3fv(P.u('uSunCol'), E.sunCol); gl.uniform3fv(P.u('uZen'), E.zen); gl.uniform3fv(P.u('uHor'), E.hor); gl.uniform3fv(P.u('uGnd'), E.gnd);
    gl.uniform4fv(P.u('uAir'), E.air); gl.uniform1f(P.u('uExpo'), E.expo); gl.uniform1f(P.u('uSnow'), SPK.frost < 0 ? SPK.snow : SPK.frost); gl.uniform4f(P.u('uHat'), hat[0] - SPK.cam[0], hat[1] - SPK.cam[1], hat[2] - SPK.cam[2], hat[3]); gl.uniform4f(P.u('uDeepA'), sea.on, 28.9 - SPK.cam[1], sea.net, sea.y - SPK.cam[1]); gl.uniform4f(P.u('uDeepB'), sea.x - SPK.cam[0], sea.z - SPK.cam[2], sea.r, sea.k);
    if (!sh) { gl.uniform4f(P.u('uWave'), wave.x - SPK.cam[0], wave.z - SPK.cam[2], wave.r, wave.k); gl.uniformMatrix4fv(P.u('uShMat'), false, SPK.shVP); gl.uniform1f(P.u('uShOn'), shTex ? 1 : 0); for (let i = 0; i < 4; i++) { const l = LT[i]; gl.uniform4f(P.u(LN[i]), l.x - SPK.cam[0], l.y - SPK.cam[1], l.z - SPK.cam[2], l.r); if (l.r > 0) gl.uniform3f(P.u(LC[i]), l.a, l.b, l.c); } gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, shTex || none()); gl.uniform1i(P.u('uShMap'), 15); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, sea.tex || noNet()); gl.uniform1i(P.u('uDeepN'), 13); gl.activeTexture(gl.TEXTURE0); }
  };
  let grey = null; const noNet = () => { if (!grey) { grey = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, grey); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([34, 34, 34, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); } return grey; };   // (as long as the real net is not made yet)
  /* light(): something shines during this picture. Of everything that shines the four that matter most to the camera are taken (night, cave and sea have more of them than the day, when they hardly show).
     at: [x, y, z]; r: how far it reaches; col: [r, g, b], linear, 1 = as bright as a lamp at dusk */
  const LN = ['uL0', 'uL1', 'uL2', 'uL3'], LC = ['uC0', 'uC1', 'uC2', 'uC3'], LT = LN.map(() => ({ x: 0, y: 0, z: 0, r: 0, a: 0, b: 0, c: 0, v: 0 })), LW = Array.from({ length: 24 }, () => ({ x: 0, y: 0, z: 0, r: 0, a: 0, b: 0, c: 0, v: 0 })); let ln = 0;
  SPK.light = function (at, r, col, k, first) { if (ln >= LW.length || !(r > 0)) return; const l = LW[ln++], q = k === undefined ? 1 : k; l.x = at[0]; l.y = at[1]; l.z = at[2]; l.r = r; l.a = col[0] * q; l.b = col[1] * q; l.c = col[2] * q; l.f = first || 1; };
  /* once per picture, after the camera is set and before anything is drawn. dim: 0..1, how little they count (by day) */
  const sides = new Float32Array(24), aside = (x, y, z, r) => { for (let p = 0; p < 20; p += 4) { const a = sides[p], b = sides[p + 1], c = sides[p + 2]; if (a * x + b * y + c * z + sides[p + 3] < -r * Math.sqrt(a * a + b * b + c * c)) return true; } return false; };   // (all it reaches lies outside the picture: it would cost time and light up nothing. Not inside the mountain, whose lake shows things that are not in the picture)
  /* which of the four reach into a box (seen from the camera)? One bit for each. only(): switches the others off for what program P draws next, because every light costs time at every dot, also where it does not reach */
  SPK.reached = function (x0, y0, z0, x1, y1, z1) { const c = SPK.cam; let m = 0; for (let i = 0; i < 4; i++) { const l = LT[i]; if (!(l.r > 0)) continue; const x = l.x - c[0], y = l.y - c[1], z = l.z - c[2], dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1), dz = Math.max(z0 - z, 0, z - z1); if (dx * dx + dy * dy + dz * dz < l.r * l.r) m |= 1 << i; } return m; };
  SPK.only = function (P, m) { const c = SPK.cam; for (let i = 0; i < 4; i++) { const l = LT[i]; if (l.r > 0) gl.uniform4f(P.u(LN[i]), l.x - c[0], l.y - c[1], l.z - c[2], m >> i & 1 ? l.r : 0); } };
  SPK.lightsReady = function (dim, dt) {
    if (!ln && !dt && LT[0].r) return;   // (a still picture: what shone in the last one shines on)
    frustumPlanes(SPK.vp, sides); const c = SPK.cam, f = [-Math.sin(SPK.yaw) * Math.cos(SPK.pitch), Math.sin(SPK.pitch), -Math.cos(SPK.yaw) * Math.cos(SPK.pitch)]; for (let i = 0; i < ln; i++) { const l = LW[i], x = l.x - c[0], y = l.y - c[1], z = l.z - c[2], d = Math.hypot(x, y, z), front = x * f[0] + y * f[1] + z * f[2]; l.v = front < -l.r || (SPK.place === 'bay' && aside(x, y, z, l.r)) ? 0 : (l.a + l.b + l.c) * l.r * l.f / (20 + d); }
    for (let k = 0; k < 4; k++) { let b = -1; for (let i = 0; i < ln; i++) if (LW[i].v > 0 && (b < 0 || LW[i].v > LW[b].v)) b = i; const t = LT[k]; if (b < 0) { t.r = 0; continue; } const l = LW[b]; t.x = l.x; t.y = l.y; t.z = l.z; t.r = l.r; t.a = l.a * dim; t.b = l.b * dim; t.c = l.c * dim; l.v = 0; } ln = 0;
  };
  let dummy = null;
  const depthTex = n => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, n, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const none = () => dummy || (dummy = depthTex(1));

  /* ---- the light for a time of day (0.25 is noon, 0.5 sunset) ---- */
  SPK.env = function (time) {
    const ang = time * Math.PI * 2, sy = Math.sin(ang), sun = v3.norm([Math.cos(ang), sy, 0.42]), el = sun[1], day = Math.min(1, Math.max(0, (el + 0.08) / 0.3)), low = Math.min(1, Math.max(0, 1 - (el - 0.02) / 0.42)), l2 = low * low;
    const E = { sun, day, sunCol: v3.mul(v3.mix([1.0, 0.925, 0.79], [1.0, 0.50, 0.20], l2), 4.7 * Math.min(1, Math.max(0, (el + 0.02) / 0.16))),
      zen: v3.mix([0.010, 0.017, 0.055], v3.mix([0.050, 0.165, 0.54], [0.060, 0.115, 0.33], low), day), hor: v3.mix([0.024, 0.036, 0.085], v3.mix([0.34, 0.545, 0.83], [0.86, 0.44, 0.24], l2), day),
      gnd: v3.mix([0.010, 0.012, 0.018], [0.070, 0.078, 0.050], day), air: [0.00125, 0.011, 24, 0.90], expo: 0.70 };
    if (day < 0.25) { E.moonlit = true; E.sun = v3.norm([-0.5, 0.62, 0.42]); E.sunCol = [0.20, 0.26, 0.44]; E.expo = 1.25; }
    return E;
  };

  /* ---- the shadow map: everything in SPK.casters is drawn into it, seen from the sun. The map moves in whole dots of its
          own picture, so shadows do not crawl as you fly ---- */
  SPK.casters = []; let shTex = null, shFbo = null, shN = 0; const _sv = M4.create(), _sp = M4.create();
  SPK.shadowPass = function (size) {   // size: dots across
    if (shN !== size) {
      if (shTex) { gl.deleteTexture(shTex); gl.deleteFramebuffer(shFbo); } shTex = depthTex(size); shFbo = gl.createFramebuffer(); shN = size;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.activeTexture(gl.TEXTURE0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    SPK.pass = 'shadow'; for (const fn of SPK.casters) fn(); SPK.pass = 'main'; gl.disable(gl.POLYGON_OFFSET_FILL);
  };
  SPK.shadowAim = function (focus, R, size) {   // where it looks. focus: the world spot in the middle; R: how far it reaches
    const f = v3.mul(SPK.E.sun, -1), r = v3.norm(v3.cross(f, Math.abs(f[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0])), u = v3.cross(r, f), dot = 2 * R / size, snap = q => Math.round(q / dot) * dot;
    const cx = snap(v3.dot(r, focus)) - v3.dot(r, SPK.cam), cy = snap(v3.dot(u, focus)) - v3.dot(u, SPK.cam), cz = v3.dot(f, v3.sub(focus, SPK.cam)), N = -R * 3, F = R * 3;
    _sv.set([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -cx, -cy, cz, 1]);
    _sp.fill(0); _sp[0] = 1 / R; _sp[5] = 1 / R; _sp[10] = -2 / (F - N); _sp[14] = -(F + N) / (F - N); _sp[15] = 1; M4.mul(SPK.shVP, _sp, _sv);
  };

  /* ---- where the picture is drawn: into a smoothed picture in memory, from there into a plain one, and that one is shown on the page, larger or
          smaller. (Safari would refuse to put the smoothed one straight onto the page.) The copy is read through a frame that knows nothing
          of the depth, so nothing extra is loaded ---- */
  let T = null, showP = null, showV = null; SPK.notes = [];
  const kill = () => { if (!T) return; for (const f of [T.f, T.g, T.r]) if (f) gl.deleteFramebuffer(f); for (const r of [T.d, T.c]) if (r) gl.deleteRenderbuffer(r); gl.deleteTexture(T.t); T = null; };
  SPK.begin = function (w, h, samples) {
    if (!T || T.w !== w || T.h !== h || T.n !== samples) {
      kill(); T = { w, h, n: samples, t: gl.createTexture(), d: gl.createRenderbuffer(), f: gl.createFramebuffer(), g: null, r: null, c: null };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, null);
      const can = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA8, gl.SAMPLES), n = Math.min(samples, can && can.length ? can[0] : 0); SPK.samples = n;
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.d); if (n > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      if (n > 1) {
        T.c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
        T.r = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.r); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.c); T.g = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.c);
      } else { gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0); }
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.d); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      if (samples && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) { SPK.notes.push('smoothed picture refused'); SPK.noSmooth = true; return SPK.begin(w, h, 0); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, w, h);
  };
  /* the page's own canvas, wiped. Done first thing for every picture too: otherwise Safari does it by itself in the middle of another step, and that step is stored and loaded once more */
  SPK.wipe = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.colorMask(true, true, true, true); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0.35, 0.55, 0.75, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
  SPK.end = function () {
    if (T.c) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.r); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.g); gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    SPK.show();
  };
  /* puts the finished picture on the page (also used alone, to show the last one again without drawing anything) */
  SPK.show = function () {
    if (!T) return;
    if (!showP) { showP = SPK.program(FULL, `in vec2 vUv; out vec4 outColor; uniform sampler2D uPic; void main() { outColor = vec4(textureLod(uPic, vUv, 0.0).rgb, 1.0); }`); showV = gl.createVertexArray(); }
    SPK.wipe(); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.useProgram(showP.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1i(showP.u('uPic'), 0);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(showV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
  };
  /* really waits until everything drawn so far is finished, by colouring one dot of our own and reading it back. (gl.finish() does not wait in Safari.)
     Says false when the dot has the wrong colour: Safari does not always report it when the graphics chip has stopped */
  const dot1 = new Uint8Array(4); let probe = null, turn = 0;
  SPK.finished = function () {
    if (!probe) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); gl.bindTexture(gl.TEXTURE_2D, null); probe = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, probe); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }
    turn = turn % 250 + 1; gl.bindFramebuffer(gl.FRAMEBUFFER, probe); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.clearColor(turn / 255, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot1); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return !gl.isContextLost() && dot1[0] === turn;
  };

  /* ---- the camera: where it is, and which way it looks ---- */
  const _p = M4.create(), _v = M4.create();
  SPK.look = function (pos, target, fovDeg, aspect, roll) {
    const f = v3.norm(v3.sub(target, pos)), yaw = Math.atan2(-f[0], -f[2]), pitch = Math.asin(f[1]);
    SPK.cam = pos.slice(); SPK.yaw = yaw; SPK.pitch = pitch;
    M4.perspective(_p, fovDeg * Math.PI / 180, aspect, 0.25, 2600); M4.identity(_v); if (roll) M4.rotZ(_v, _v, roll); M4.rotX(_v, _v, -pitch); M4.rotY(_v, _v, -yaw); M4.mul(SPK.vp, _p, _v);
  };

  /* ---- noise worked out once: R = cloudy noise, G = plain noise, both repeat every 16 units ---- */
  SPK.GLSL_NZ = `uniform highp sampler2D uNz; float nzF(vec2 p) { return texture(uNz, p / 16.0).r; } float nzV(vec2 p) { return texture(uNz, p / 16.0).g; }`;
  let texNz = null;
  SPK.bakeNoise = function () {
    const S = 512; texNz = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texNz); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, S, S); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const P = SPK.program(FULL, `in vec2 vUv; out vec4 o; float vp(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(hash21(a), hash21(vec2(b.x, a.y)), f.x), mix(hash21(vec2(a.x, b.y)), hash21(b), f.x), f.y); }
      void main() { vec2 p = vUv * 16.0; float s = 0.0, a = 0.5, per = 16.0; vec2 q = p; for (int i = 0; i < 5; i++) { s += a * vp(q, per); q *= 2.0; per *= 2.0; a *= 0.5; } o = vec4(s, vp(p, 16.0), 0.0, 1.0); }`);
    const f = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindVertexArray(vao); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texNz, 0); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, S, S); SPK.use(P); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.bindTexture(gl.TEXTURE_2D, texNz); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteProgram(P.p);
  };
  SPK.bindNoise = (P, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texNz); gl.uniform1i(P.u('uNz'), unit); gl.activeTexture(gl.TEXTURE0); };

  /* ---- the sky: a clear gradient, a soft sun and drifting clouds; drawn after the solid things, only where nothing covers it ---- */
  let skyP = null, skyVao = null;
  SPK.buildSky = function () {
    skyP = SPK.program(`out vec2 vN; void main() { int k = int(gl_VertexID); vec2 p = vec2(k == 1 ? 3.0 : -1.0, k == 2 ? 3.0 : -1.0); vN = p; gl_Position = vec4(p, 1.0, 1.0); }`,
      `${SPK.GLSL_NZ} uniform mat4 uInv; in vec2 vN; out vec4 outColor;
      void main() {
        vec4 q = uInv * vec4(vN, 1.0, 1.0); vec3 d = normalize(q.xyz / q.w); vec3 c = d.y > 0.0 ? skyCol(d) : mix(skyCol(vec3(d.x, 0.0, d.z)), uGnd, smoothstep(0.0, 0.5, -d.y)); float s = max(dot(d, uSun), 0.0);
        c += uSunCol * 6.0 * smoothstep(0.99965, 0.99985, s);
        float e = max(d.y, 0.0); vec2 p = d.xz / (e + 0.10) * 1.15 + vec2(uTime * 0.004, 0.0); float w = nzF(p * 0.9) * 0.9, n = nzF(p * 1.7 + w), cov = smoothstep(0.50, 0.80, n) * smoothstep(0.015, 0.16, d.y), under = nzF(p * 1.7 + uSun.xz * 0.22 + w);
        vec3 cc = mix(vec3(1.0) * dot(uHor, vec3(0.333)) * 1.5 + uSunCol * 0.24, mix(uHor, uZen, 0.35) * 0.85, smoothstep(0.42, 0.80, under) * 0.75); cc += uSunCol * 0.25 * pow(s, 12.0) * (1.0 - cov * 0.6); c = mix(c, cc, cov * 0.94);
        outColor = vec4(finish(c), 1.0);
      }`); skyVao = gl.createVertexArray();
  };
  SPK.drawSky = function () {
    SPK.use(skyP); SPK.bindNoise(skyP, 4); gl.uniformMatrix4fv(skyP.u('uInv'), false, SPK.invert(SPK.vp)); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.bindVertexArray(skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true);
  };
  SPK.invert = function (m) {
    const o = new Float32Array(16), b = [];
    const s = [m[0] * m[5] - m[1] * m[4], m[0] * m[6] - m[2] * m[4], m[0] * m[7] - m[3] * m[4], m[1] * m[6] - m[2] * m[5], m[1] * m[7] - m[3] * m[5], m[2] * m[7] - m[3] * m[6]];
    const c = [m[8] * m[13] - m[9] * m[12], m[8] * m[14] - m[10] * m[12], m[8] * m[15] - m[11] * m[12], m[9] * m[14] - m[10] * m[13], m[9] * m[15] - m[11] * m[13], m[10] * m[15] - m[11] * m[14]];
    const d = 1 / (s[0] * c[5] - s[1] * c[4] + s[2] * c[3] + s[3] * c[2] - s[4] * c[1] + s[5] * c[0]);
    o[0] = (m[5] * c[5] - m[6] * c[4] + m[7] * c[3]) * d; o[1] = (-m[1] * c[5] + m[2] * c[4] - m[3] * c[3]) * d; o[2] = (m[13] * s[5] - m[14] * s[4] + m[15] * s[3]) * d; o[3] = (-m[9] * s[5] + m[10] * s[4] - m[11] * s[3]) * d;
    o[4] = (-m[4] * c[5] + m[6] * c[2] - m[7] * c[1]) * d; o[5] = (m[0] * c[5] - m[2] * c[2] + m[3] * c[1]) * d; o[6] = (-m[12] * s[5] + m[14] * s[2] - m[15] * s[1]) * d; o[7] = (m[8] * s[5] - m[10] * s[2] + m[11] * s[1]) * d;
    o[8] = (m[4] * c[4] - m[5] * c[2] + m[7] * c[0]) * d; o[9] = (-m[0] * c[4] + m[1] * c[2] - m[3] * c[0]) * d; o[10] = (m[12] * s[4] - m[13] * s[2] + m[15] * s[0]) * d; o[11] = (-m[8] * s[4] + m[9] * s[2] - m[11] * s[0]) * d;
    o[12] = (-m[4] * c[3] + m[5] * c[1] - m[6] * c[0]) * d; o[13] = (m[0] * c[3] - m[1] * c[1] + m[2] * c[0]) * d; o[14] = (-m[12] * s[3] + m[13] * s[1] - m[14] * s[0]) * d; o[15] = (m[8] * s[3] - m[9] * s[1] + m[10] * s[0]) * d;
    return o;
  };

})();
