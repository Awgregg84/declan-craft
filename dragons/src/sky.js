/* ===== The sky and the light of the hour. SPK.E is the light that every part uses; this file works it out anew for every picture.
   At noon the sky is drawn exactly as before (by core.js). At every other hour one program paints gradient, sun and clouds in a single go, and everything that
   is small on the screen (stars, moon, a falling star, lightning, rain) or often switched off (northern lights) is drawn by itself, so that it costs nothing when it is not there ===== */
(function () {
  'use strict';
  const SPK = window.SPK, TAU = Math.PI * 2, RAD = Math.PI / 180, SEA = 28.9, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const dice = new Int32Array([20261225]), rnd = () => { let d = dice[0]; d ^= d << 13; d ^= d >>> 17; d ^= d << 5; dice[0] = d; return (d >>> 0) / 4294967296; }, any = (a, b) => a + (b - a) * rnd();
  const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

  /* ================================================= the hours ================================================= */
  /* where the light comes from. Sunset and night share one direction, and so do storm and dawn: the land remembers what lies in the mountains' shade, so only these can follow each other while somebody is
     looking. Sunset and moon stand over the open mouth of the bay, seen from home between the two islands; dawn comes from the sea on the left hand of the mountains */
  const BAY = unit(0.12, 0.25, 0.99), EAST = unit(0.72, 0.27, 0.69), DIR = { noon: SPK.env(0.105).sun, gold: unit(-0.74, 0.42, 0.55), sunset: BAY, night: BAY, storm: EAST, dawn: EAST, cave: unit(0.10, 0.99, 0.12) };
  /* Colours are linear light.
     sunCol zen hor gnd expo air: what everything is lit by (see core.js).   glo: the horizon on the sun's side (hor is the other side; what SPK.E gets depends on which way you look).   mid: added between horizon and overhead; thin: how soon the glow over the sun fades with height
     top: the sky overhead as it is painted (zen is the light it gives).   near, far: the lit side of the clouds towards the sun and away from it; dark: their shaded side; rim: how they shine against the light
     cover: clouds from .. to (of the noise), how solid they are, and streaks high above them.   shade: from .. to, how much, how rough they look
     disc: the sun; size: how wide it is, low: how high it is seen (degrees, may be lower than where its light comes from), high: the same for the light that catches the edges of the clouds
     moon stars milk (the Milky Way) 0..1; veil: how well northern lights can be seen.   scud: torn clouds racing underneath.   night: how dark it is, for others to ask.   speed: of the clouds */
  const noonE = SPK.env(0.105), avg = (noonE.hor[0] + noonE.hor[1] + noonE.hor[2]) / 3 * 1.5, HOURS = {
    noon: { sunCol: noonE.sunCol, zen: noonE.zen, hor: noonE.hor, glo: noonE.hor, top: noonE.zen, gnd: noonE.gnd, expo: noonE.expo, thin: 0, air: noonE.air, mid: [0, 0, 0], near: noonE.sunCol.map(v => avg + v * 0.24), far: noonE.sunCol.map(v => avg + v * 0.24), dark: noonE.hor.map((h, i) => (h + (noonE.zen[i] - h) * 0.35) * 0.85), rim: noonE.sunCol.map(v => v * 0.25),
      cover: [0.50, 0.80, 0.94, 0], shade: [0.42, 0.80, 0.90, 0], disc: noonE.sunCol.map(v => v * 6), size: 1.516, low: Math.asin(DIR.noon[1]) / RAD, high: Math.asin(DIR.noon[1]) / RAD, moon: 0, stars: 0, milk: 0, veil: 0, scud: 0, night: 0, speed: 1 },
    gold: { sunCol: [4.7, 2.80, 1.15], zen: [0.062, 0.165, 0.46], hor: [0.42, 0.52, 0.70], glo: [1.80, 0.66, 0.20], top: [0.062, 0.165, 0.52], gnd: [0.085, 0.064, 0.036], expo: 0.72, thin: 1.6, air: [0.0012, 0.012, 24, 0.90], mid: [0.16, 0.055, 0.0], near: [2.9, 1.62, 0.60], far: [2.0, 1.40, 0.92], dark: [0.42, 0.36, 0.46], rim: [1.6, 0.95, 0.30],
      cover: [0.47, 0.72, 0.95, 0.35], shade: [0.44, 0.82, 0.80, 1.2], disc: [24, 14, 4], size: 1.6, low: 24, high: 24, moon: 0, stars: 0, milk: 0, veil: 0, scud: 0, night: 0.05, speed: 1 },
    sunset: { sunCol: [3.6, 1.06, 0.36], zen: [0.046, 0.062, 0.190], hor: [0.200, 0.092, 0.175], glo: [1.60, 0.230, 0.022], top: [0.030, 0.032, 0.108], gnd: [0.070, 0.036, 0.046], expo: 0.95, thin: 0.8, air: [0.0010, 0.012, 24, 0.90], mid: [0.27, 0.022, 0.030], near: [2.0, 0.300, 0.030], far: [1.10, 0.205, 0.150], dark: [0.120, 0.042, 0.087], rim: [1.9, 0.52, 0.045],
      cover: [0.42, 0.66, 0.96, 0.75], shade: [0.40, 0.66, 0.92, 1.9], disc: [14, 6.4, 1.2], size: 2.5, low: 5.2, high: 5.2, moon: 0, stars: 0, milk: 0, veil: 0.35, scud: 0, night: 0.25, speed: 1 },
    dusk: { sunCol: [0.42, 0.24, 0.40], zen: [0.018, 0.026, 0.100], hor: [0.060, 0.040, 0.100], glo: [0.95, 0.135, 0.040], top: [0.011, 0.015, 0.062], gnd: [0.022, 0.017, 0.032], expo: 1.15, thin: 4.5, air: [0.0011, 0.012, 24, 0.90], mid: [0.055, 0.010, 0.046], near: [0.70, 0.095, 0.050], far: [0.125, 0.050, 0.110], dark: [0.024, 0.017, 0.052], rim: [0.6, 0.15, 0.05],
      cover: [0.45, 0.70, 0.92, 0.5], shade: [0.40, 0.68, 0.88, 1.4], disc: [6, 1.5, 0.2], size: 2.5, low: -5, high: 6, moon: 0.2, stars: 0.35, milk: 0.1, veil: 0.8, scud: 0, night: 0.6, speed: 1 },
    night: { sunCol: [0.40, 0.56, 0.92], zen: [0.0100, 0.0215, 0.080], hor: [0.0185, 0.0410, 0.100], glo: [0.029, 0.062, 0.140], top: [0.0028, 0.0076, 0.0285], gnd: [0.011, 0.016, 0.028], expo: 1.55, thin: 1, air: [0.0012, 0.012, 24, 0.90], mid: [0.0, 0.001, 0.004], near: [0.040, 0.060, 0.108], far: [0.018, 0.033, 0.072], dark: [0.0066, 0.0128, 0.037], rim: [0.30, 0.37, 0.50],
      cover: [0.54, 0.80, 0.88, 0.25], shade: [0.42, 0.74, 0.90, 1.0], disc: [0, 0, 0], size: 2.5, low: -14, high: 15, moon: 1, stars: 1, milk: 1, veil: 1, scud: 0, night: 1, speed: 1 },
    storm: { sunCol: [0.36, 0.48, 0.66], zen: [0.045, 0.060, 0.098], hor: [0.058, 0.084, 0.130], glo: [0.062, 0.092, 0.118], top: [0.020, 0.027, 0.040], gnd: [0.013, 0.017, 0.022], expo: 1.50, thin: 0, air: [0.0036, 0.006, 18, 0.93], mid: [0, 0, 0], near: [0.066, 0.096, 0.138], far: [0.044, 0.066, 0.102], dark: [0.0095, 0.0155, 0.0290], rim: [0.17, 0.22, 0.28],
      cover: [0.20, 0.48, 1.0, 0], shade: [0.38, 0.70, 0.95, 2.6], disc: [0, 0, 0], size: 2.5, low: -14, high: 17, moon: 0, stars: 0, milk: 0, veil: 0.3, scud: 1, night: 1, speed: 9 },
    clearing: { sunCol: [0.85, 0.46, 0.44], zen: [0.032, 0.048, 0.115], hor: [0.098, 0.078, 0.140], glo: [1.10, 0.230, 0.115], top: [0.034, 0.046, 0.104], gnd: [0.026, 0.024, 0.030], expo: 1.15, thin: 2.5, air: [0.0020, 0.011, 20, 0.92], mid: [0.050, 0.010, 0.012], near: [1.05, 0.215, 0.140], far: [0.190, 0.115, 0.180], dark: [0.042, 0.038, 0.072], rim: [0.9, 0.32, 0.14],
      cover: [0.38, 0.64, 0.97, 0.3], shade: [0.40, 0.68, 0.92, 1.9], disc: [9, 3.0, 0.9], size: 2.4, low: -3, high: 6, moon: 0, stars: 0.12, milk: 0, veil: 0.5, scud: 0.3, night: 0.5, speed: 4 },
    dawn: { sunCol: [3.7, 2.15, 1.30], zen: [0.090, 0.165, 0.42], hor: [0.34, 0.255, 0.52], glo: [1.60, 0.56, 0.22], top: [0.070, 0.165, 0.50], gnd: [0.070, 0.056, 0.060], expo: 0.82, thin: 1.2, air: [0.0015, 0.024, 26, 0.90], mid: [0.52, 0.060, 0.105], near: [2.2, 0.90, 0.38], far: [1.60, 0.44, 0.50], dark: [0.27, 0.185, 0.37], rim: [1.9, 1.00, 0.42],
      cover: [0.49, 0.74, 0.92, 0.8], shade: [0.42, 0.74, 0.82, 1.4], disc: [20, 13, 6], size: 2.3, low: 6.5, high: 6.5, moon: 0, stars: 0, milk: 0, veil: 0.75, scud: 0, night: 0.12, speed: 1 },
    cave: { sunCol: [0.030, 0.036, 0.060], zen: [0.0060, 0.0075, 0.0170], hor: [0.0110, 0.0130, 0.0270], glo: [0.0110, 0.0130, 0.0270], top: [0.0060, 0.0075, 0.0170], gnd: [0.0060, 0.0062, 0.0110], expo: 1.55, thin: 0, air: [0.0040, 0.0, 26, 0.80], mid: [0, 0, 0], near: [0, 0, 0], far: [0, 0, 0], dark: [0, 0, 0], rim: [0, 0, 0],
      cover: [0.9, 1.0, 0, 0], shade: [0.42, 0.80, 0.75, 0], disc: [0, 0, 0], size: 2.5, low: -14, high: 24, moon: 0, stars: 0, milk: 0, veil: 0, scud: 0, night: 1, speed: 0 },
  };
  DIR.dusk = BAY; DIR.clearing = EAST; const dirOf = name => (HOURS[name] && (HOURS[name].dir || DIR[name])) || DIR.noon;
  /* on the way from one hour to another: what lies between them, and when. (Straight from orange to dark blue would be a muddy grey) */
  const VIA = { 'sunset>night': ['dusk', 0.46], 'night>sunset': ['dusk', 0.5], 'storm>dawn': ['clearing', 0.5], 'dawn>storm': ['clearing', 0.5], 'night>dawn': ['clearing', 0.5] };
  /* all numbers of an hour in one row. The first ones are light: on the way from one hour to the next they are mixed as the eye sees them, not as they are */
  const ORDER = [['sunCol', 3], ['zen', 3], ['hor', 3], ['gnd', 3], ['expo', 1], ['glo', 3], ['top', 3], ['mid', 3], ['near', 3], ['far', 3], ['dark', 3], ['rim', 3], ['disc', 3], ['air', 4], ['thin', 1], ['cover', 4], ['shade', 4], ['size', 1], ['low', 1], ['high', 1], ['moon', 1], ['stars', 1], ['milk', 1], ['veil', 1], ['scud', 1], ['night', 1], ['speed', 1]], AT = {}; let SUM = 0, LIGHT = 0;
  for (const [k, n] of ORDER) { AT[k] = SUM; SUM += n; if (k === 'disc') LIGHT = SUM; } const { sunCol: iSun, zen: iZen, hor: iHor, gnd: iGnd, expo: iExpo, glo: iGlo, top: iTop, mid: iMid, near: iNear, far: iFar, dark: iDark, rim: iRim, disc: iDisc, air: iAir, thin: iThin, cover: iCov, shade: iShade, size: iSize, low: iLow, high: iHigh, moon: iMoon, stars: iStars, milk: iMilk, veil: iVeil, scud: iScud, night: iNight, speed: iSpeed } = AT;
  const rows = {}, row = name => rows[name] || fill(name), fill = name => { const h = HOURS[name], r = rows[name] || (rows[name] = new Float64Array(SUM)); for (const [k, n] of ORDER) for (let i = 0; i < n; i++) r[AT[k] + i] = n > 1 ? h[k][i] : h[k]; return r; };

  const now = new Float64Array(SUM), from = new Float64Array(SUM), dir = DIR.noon.slice(), dir0 = [0, 0, 0]; now.set(row('noon'));
  let glide = 0, glideT = 0, via = null, viaAt = 0.5, snap = true, was = 'noon';   // (glide: how many seconds the change takes, 0 when nothing is changing)
  /* murk: 0 a clear day, 1 dim and hazy, as it is while the great lamps are out */
  const DIM = { sunCol: [0.36, 0.30, 0.26], zen: [0.050, 0.066, 0.105], hor: [0.215, 0.205, 0.225], gnd: [0.042, 0.043, 0.040], air: [0.0088, 0.0085, 14, 0.96], expo: 0.82 }, lum = (a, i) => a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11, NOON = lum(noonE.hor, 0);

  const soft = { aurora: 0, rain: 0, stars: 0, wind: 0, figure: 0, rainbow: 0 }, drift = [0, 0, 0, 0];   // (what sky.aurora and the others have really got to; how far the clouds have come)
  const sky = SPK.sky = {
    name: 'noon', murk: 0, aurora: 0, rain: 0, stars: 0, wind: 0, figure: null, rainbow: null, windDir: [0.82, 0.57], auto: true, gentle: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches), hours: HOURS, moon: unit(0.12 * Math.cos(15 * RAD), Math.sin(15 * RAD) * 0.9972, 0.99 * Math.cos(15 * RAD)), sunAt: DIR.noon.slice(), dark: 0, light: 0, moving: 0,
    sun: name => dirOf(name),   // (an hour of another file may bring its own direction: SPK.sky.hours.<name> = { ..., dir: [x, y, z] })
    set(name, secs) {
      if (!HOURS[name]) name = 'noon'; const old = sky.name; sky.name = name; sky.rain = name === 'storm' ? 1 : 0; sky.wind = name === 'storm' ? 1 : 0; sky.auto = true;
      if (!(secs > 0)) { plain = name === 'noon'; fill(name); now.set(row(name)); glide = sky.moving = 0; snap = true; sky.stars = 0; itself.figure = itself.rainbow = 0; tale.left = 0; strike.next = 0; strike.wait = any(2.5, 5); for (let i = 0; i < 3; i++) dir[i] = dirOf(name)[i]; strike.t = 9; star.t = 9; return; }
      if (old === name && !glide) return; from.set(now); for (let i = 0; i < 3; i++) dir0[i] = dir[i]; const v = VIA[(glide ? was : old) + '>' + name]; via = v && !glide ? row(v[0]) : null; viaAt = v ? v[1] : 0.5; was = old; glide = secs; glideT = 0; fill(name); row(name);
    },
    step, draw, over, flash, shoot, build,
  };
  const mixTo = (o, a, b, t) => { for (let i = 0; i < LIGHT; i++) { const v = Math.cbrt(a[i]) + (Math.cbrt(b[i]) - Math.cbrt(a[i])) * t; o[i] = v * v * v; } for (let i = LIGHT; i < SUM; i++) o[i] = a[i] + (b[i] - a[i]) * t; };

  /* ---------- once a picture ---------- */
  const itself = { figure: 0, rainbow: 0 };   // (these two come and go by themselves as long as sky.figure and sky.rainbow are null)
  const wetness = () => soft.rain * (1 - now[iScud]) * 0.7;   // (rain at any other hour than the storm, which is dark enough: clouds close and the sun goes)
  const cam0 = [0, 0, 0], fly = [0, 0, 0], fall = [0, 0, 0], horF = [0, 0, 0], horN = [0, 0, 0], zenS = [0, 0, 0]; let plain = true;   // (the horizon away from the sun and on its side, and the sky overhead, as they are painted)
  function step(dt) {
    dt = dt > 0 ? Math.min(dt, 0.25) : 0; const E = SPK.E;
    if (glide) {
      glideT += dt; const u = Math.min(1, glideT / glide), t = u * u * (3 - 2 * u) * 0.4 + u * 0.6, to = row(sky.name); if (via) { if (t < viaAt) mixTo(now, from, via, t / viaAt); else mixTo(now, via, to, (t - viaAt) / (1 - viaAt)); } else mixTo(now, from, to, t);
      const b = dirOf(sky.name); for (let i = 0; i < 3; i++) dir[i] = dir0[i] + (b[i] - dir0[i]) * t; const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; for (let i = 0; i < 3; i++) dir[i] /= l; sky.moving = 1 - u; if (u >= 1) { glide = 0; now.set(to); sky.moving = 0; }
    }
    const e = snap ? 1 : 1 - Math.exp(-dt * 0.7); for (const k in soft) { soft[k] += (clamp(+(sky[k] === null ? itself[k] : sky[k]) || 0, 0, 3) - soft[k]) * e; if (Math.abs(soft[k]) < 0.0005) soft[k] = 0; } snap = false;
    /* the light, from the numbers of the hour */
    const k = clamp(sky.murk, 0, 1) * (1 - 0.6 * now[iNight]), f = Math.min(1, lum(now, iHor) / NOON), wet = wetness();
    for (let i = 0; i < 3; i++) {
      const s = now[iSun + i], z = now[iZen + i], h = now[iHor + i], q = now[iGlo + i], g = now[iGnd + i]; E.sun[i] = dir[i]; E.sunCol[i] = s * (1 - k) + s * DIM.sunCol[i] * k; E.zen[i] = z + (DIM.zen[i] * f - z) * k; horF[i] = h + (DIM.hor[i] * f - h) * k; horN[i] = q + (DIM.hor[i] * f - q) * k; E.gnd[i] = g + (DIM.gnd[i] * f - g) * k;
    }
    for (let i = 0; i < 4; i++) E.air[i] = now[iAir + i] + (DIM.air[i] - now[iAir + i]) * (i ? k : k * k); E.expo = now[iExpo] + (DIM.expo - noonE.expo) * now[iExpo] / noonE.expo * k;
    if (wet > 0) { const g = lum(horF, 0); for (let i = 0; i < 3; i++) { E.sunCol[i] *= 1 - 0.8 * wet; horF[i] += (g * (0.62 + 0.05 * i) - horF[i]) * wet; horN[i] += (g * (0.62 + 0.05 * i) - horN[i]) * wet; E.zen[i] += (g * (0.40 + 0.05 * i) - E.zen[i]) * wet; } E.air[0] += 0.003 * wet; }
    /* northern lights: a little green, breathing slowly, on everything. (By day they are not to be seen, whatever sky.aurora says) */
    const au = lights = Math.min(1, soft.aurora) * now[iVeil]; if (au > 0) { const b = au * (0.4 + 0.6 * now[iNight]) * (0.85 + 0.15 * Math.sin(SPK.time * 0.41) + 0.08 * Math.sin(SPK.time * 1.07)); horF[0] += 0.002 * b; horF[1] += 0.020 * b; horF[2] += 0.008 * b; horN[1] += 0.010 * b; horN[2] += 0.004 * b; E.zen[0] += 0.005 * b; E.zen[1] += 0.022 * b; E.zen[2] += 0.012 * b; E.gnd[1] += 0.006 * b; E.gnd[2] += 0.003 * b; }
    /* lightning: for a few pictures the whole land is white */
    strikeStep(dt); const l = sky.light; if (l > 0) { E.sunCol[0] += 1.45 * l; E.sunCol[1] += 1.80 * l; E.sunCol[2] += 2.8 * l; for (let i = 0; i < 3; i++) { const q = (0.065 + 0.045 * i) * l; horF[i] += q; horN[i] += q; E.zen[i] += q * 1.1; E.gnd[i] += q * 0.4; } }
    /* which side of the sky you look at: haze and sea get the colour that the horizon has there */
    const az = Math.hypot(dir[0], dir[2]) || 1; let v = clamp(0.5 - 0.5 * (Math.sin(SPK.yaw || 0) * dir[0] + Math.cos(SPK.yaw || 0) * dir[2]) / az, 0, 1); v *= v * v; v *= 0.43 * v; for (let i = 0; i < 3; i++) { E.hor[i] = horF[i] + (horN[i] - horF[i]) * v; zenS[i] = E.zen[i] * now[iTop + i] / (now[iZen + i] || 1) * (1 - au * (0.5 - 0.2 * now[iNight])); }
    sky.dark = now[iNight]; const low = now[iLow] * RAD; sky.sunAt[0] = dir[0] / az * Math.cos(low); sky.sunAt[1] = Math.sin(low); sky.sunAt[2] = dir[2] / az * Math.cos(low);
    /* where it has just rained a rainbow stands as soon as the sun comes, for about a minute */
    itself.rainbow = Math.max(itself.rainbow - dt / 70, Math.min(1, soft.rain * 1.6)); const day = 1 - now[iNight]; bow = Math.min(1, soft.rainbow) * day * day * (1 - wet);
    /* clouds drift, rain falls, stars fall */
    const w = sky.windDir, tide = SPK.time * 0.004; if (plain) { drift[0] = tide; drift[1] = 0; } const go = 0.004 * (now[iSpeed] + 8 * Math.max(0, soft.wind - now[iScud])) * dt; drift[0] = (drift[0] + go * (w[0] + 0.18 * (1 - now[iScud]))) % 160; drift[1] = (drift[1] + go * w[1] * now[iScud]) % 160; drift[2] = (drift[2] + go * w[0] * 2.1) % 160; drift[3] = (drift[3] + go * w[1] * 2.1) % 160;
    const c = SPK.cam; for (let i = 0; i < 3; i++) { const g = dt > 0 ? (c[i] - cam0[i]) / dt : 0; fly[i] += ((Math.abs(g) < 80 ? g : 0) - fly[i]) * Math.min(1, dt * 12); cam0[i] = c[i]; } const gust = 9 * soft.wind * (0.8 + 0.2 * Math.sin(SPK.time * 0.9)); drop[0] = w[0] * gust; drop[1] = -25; drop[2] = w[1] * gust; for (let i = 0; i < 3; i++) fall[i] = (fall[i] + drop[i] * dt) % BOX[i];
    starStep(dt); plain = sky.name === 'noon' && !glide && !(wet > 0) && !(l > 0) && star.t >= star.T && bow < 0.004 && Math.abs(drift[0] - SPK.time * 0.004) < 0.004 && Math.abs(drift[1]) < 0.001;
  }

  /* ---------- lightning. Never more than two flashes of light in a second, and the second one softer: faster flicker is not good for some children ---------- */
  const strike = { t: 9, k: 0, bolt: false, which: 0, flip: 1, x: 0, y: 0, z: 0, high: 260, wide: 200, dx: 0, dy: 0.3, dz: -1, wait: 4, rumble: -1, far: 0, next: 0, at: null }, drop = [0, -25, 0], place = [0, 0, 0]; let lights = 0, bow = 0;
  function flash(k, at, quiet) {
    const c = SPK.cam, s = strike; if (s.t < 0.95) { if (quiet) return false; s.next = k === undefined ? 1 : k; s.at = at ? place : null; if (at) for (let i = 0; i < 3; i++) place[i] = at[i]; return true; }   // (too soon after the last one: it comes a moment later)
    s.t = 0; s.k = clamp(k === undefined ? 1 : k, 0, 1.4); s.which = Math.floor(rnd() * FORKS); s.flip = rnd() < 0.5 ? -1 : 1; s.bolt = s.k > 0.3 || !!at;
    if (at) { s.x = at[0]; s.z = at[2]; const g = SPK.land.H ? Math.max(SEA, SPK.land.H(at[0], at[2]) + 1) : SEA; s.y = at[1] > g + 20 ? g : at[1]; } else { const a = SPK.yaw + any(-0.55, 0.55), d = any(420, 900); s.x = c[0] - Math.sin(a) * d; s.z = c[2] - Math.cos(a) * d; s.y = Math.max(SEA, SPK.land.H ? SPK.land.H(s.x, s.z) : SEA); }
    const X = s.x - c[0], Z = s.z - c[2], d = Math.hypot(X, Z) || 1, top = Math.max(s.y + 90, c[1] + d * 0.62); s.high = top - s.y; s.wide = s.high * any(0.62, 0.95); const Y = s.y + s.high * 0.72 - c[1], l = Math.hypot(X, Y, Z) || 1; s.dx = X / l; s.dy = Y / l; s.dz = Z / l; s.wait = any(6, 11); s.far = d; if (!quiet) s.rumble = -1; return true;
  }
  function strikeStep(dt) {
    const s = strike; s.t += dt; if (s.next && s.t >= 0.95) { const k = s.next; s.next = 0; flash(k, s.at); } let l = 0; if (s.t < 1.2) { const t = s.t, a = sst(0, 0.05, t) * (1 - 0.42 * sst(0.10, 0.16, t)) + 0.22 * sst(0.17, 0.21, t); l = s.k * a * Math.exp(-Math.max(0, t - 0.22) * 6.5) * (sky.gentle ? 0.4 : 1); if (l < 0.004) l = 0; } sky.light = l;
    /* in a storm it does it by itself, now and then, unless somebody else is doing it (then sky.auto = false, or they simply call flash() more often) */
    if (s.rumble > 0 && (s.rumble -= dt) <= 0 && SPK.sound) SPK.sound.play('thunder', { at: [s.x, s.y + 60, s.z], n: s.far > 560 ? 1 : 0, loud: 0.5 + 0.5 * s.k }); if (now[iScud] < 0.75 || !sky.auto || !dt) return; s.wait -= dt; if (s.wait <= 0 && flash(rnd() < 0.3 ? 0.28 : any(0.65, 1), null, true)) s.rumble = clamp(s.far / 420, 0.3, 2.4);
  }

  /* a dragon among the stars, over the mountains, left of the Milky Way. Its stars are always there; the lines between them appear when somebody sets sky.figure (0..1), from the tail to the mouth */
  const DOTS = [[0.56, -0.84], [0.30, -0.80], [0.09, -0.54], [0.00, -0.20], [0.00, 0.20], [0.02, 0.52], [0.08, 0.80], [-0.10, 1.00], [0.25, 0.99], [-0.50, 0.60], [-1.28, 0.40], [-0.88, 0.04], [-0.52, -0.16], [0.52, 0.62], [1.27, 0.34], [0.88, 0.02], [0.50, -0.14]],
    LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 9], [4, 13], [9, 10], [13, 14], [10, 11], [14, 15], [9, 11], [13, 15], [11, 12], [15, 16], [12, 3], [16, 3], [4, 5], [5, 6], [6, 7], [6, 8]];
  const FIG = (() => { const a = -9 * RAD, h = 15.4 * RAD, k = 0.153, C = [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)], X = [Math.cos(a) * k, 0, Math.sin(a) * k], Y = [-Math.sin(a) * Math.sin(h) * k, Math.cos(h) * k, Math.cos(a) * Math.sin(h) * k]; return { C, X, Y, at: (x, y) => unit(C[0] + X[0] * x + Y[0] * y, C[1] + Y[1] * y, C[2] + X[2] * x + Y[2] * y) }; })();

  /* ---------- falling stars ---------- */
  const star = { t: 9, T: 1, a: [0, 1, 0], b: [0, 1, 0], big: 1, wait: 6 };
  /* o: { from, to: directions; secs; big }, all of it may be missing */
  function shoot(o) {
    o = o || {}; const s = star; s.t = 0; s.T = o.secs || any(0.8, 1.25); s.big = o.big || any(0.7, 1.15); if (o.from && o.to) { for (let i = 0; i < 3; i++) { s.a[i] = o.from[i]; s.b[i] = o.to[i]; } return; }
    const side = rnd() < 0.5 ? -1 : 1, a = SPK.yaw + side * any(0.1, 0.5), b = a - side * any(0.35, 0.6), h = any(0.42, 0.62), g = h - any(0.16, 0.30); s.a[0] = -Math.sin(a) * Math.cos(h); s.a[1] = Math.sin(h); s.a[2] = -Math.cos(a) * Math.cos(h); s.b[0] = -Math.sin(b) * Math.cos(g); s.b[1] = Math.sin(g); s.b[2] = -Math.cos(b) * Math.cos(g);
  }
  /* the dragon among the stars. Unless somebody else decides about it (sky.figure = 0..1), it shows itself now and then, in free flight, to whoever looks its way at night: line by line from tail to horns, and then it breathes a falling star */
  const tale = { left: 0, wait: 14, seen: 0 };
  function taleStep(dt) {
    const T = tale, C = FIG.C, y = SPK.yaw || 0, p = SPK.pitch || 0, on = -Math.sin(y) * Math.cos(p) * C[0] + Math.sin(p) * C[1] - Math.cos(y) * Math.cos(p) * C[2]; T.seen = clamp(T.seen + (on > 0.86 ? dt : -dt), 0, 3); T.wait -= dt;
    if (T.left > 0) { const was = T.left; T.left -= dt; if (was > 5.6 && T.left <= 5.6) { shoot({ from: FIG.at(0.10, 0.84), to: FIG.at(-1.9, 0.35), secs: 1.1, big: 1.5 }); if (SPK.sound) SPK.sound.play('star', { loud: 0.7 }); } if (T.left <= 0) { itself.figure = 0; T.wait = any(40, 75); } } else if (T.wait < 0 && T.seen > 1.6) { T.left = 11; itself.figure = 1; if (SPK.sound) SPK.sound.play('star', { loud: 0.5 }); }
  }
  function starStep(dt) { const s = star; s.t += dt; if (!dt) return; if (now[iStars] < 0.8 || now[iScud] > 0.2) { itself.figure = tale.left = 0; return; } if (sky.figure === null && !(SPK.story && SPK.story.which)) taleStep(dt); else itself.figure = tale.left = 0; s.wait -= dt; if (s.wait <= 0) { s.wait = any(7, 18); if (s.t > s.T) shoot(); } }

  /* ================================================= the shaders ================================================= */
  const COVER = `uniform vec2 uOff; uniform vec4 uCv; vec2 where(vec3 d, float e) { return d.xz / (e + 0.10) * 1.15 + uOff; }`;   // (the clouds lie on a slightly bent ceiling)
  /* gradient, glow, Milky Way, sun and clouds. The gradient is that of skyCol() in core.js, which also colours the haze over land and sea, but with a horizon of its own on the sun's side */
  const SKY = [`uniform vec3 uF, uR, uU; out vec3 vD; void main() { int k = int(gl_VertexID); vec2 p = vec2(k == 1 ? 3.0 : -1.0, k == 2 ? 3.0 : -1.0); vD = uF + uR * p.x + uU * p.y; gl_Position = vec4(p, 1.0, 1.0); }`,
    `${SPK.GLSL_NZ} ${COVER} uniform highp sampler2D uDome; uniform vec2 uOff2, uSide; uniform vec3 uHorF, uHorN, uZenS, uMid, uNear, uFar, uDark, uRim, uDiscAt, uRimAt; uniform vec4 uLi, uDisc, uGlow; uniform float uMilk, uScud, uHalo, uThin, uShine, uEdge; in vec3 vD; out vec4 outColor;
      void main() {
        vec3 d = normalize(vD); float e = max(d.y, 0.0), side = clamp(0.5 + 0.5 * dot(d.xz, uSide), 0.0, 1.0); float s2 = side * side, up = pow(smoothstep(0.0, 0.75, e), 0.62), s = max(dot(d, uSun), 0.0);
        s *= s * s; s *= s; float s48 = s * s; s48 *= s48; s48 *= s48;
        vec3 c = mix(mix(uHorF, uHorN, s2 * s2 * s2 * exp(-e * uThin)), uZenS, up) + uMid * (4.0 * (up - up * up)) + uSunCol * ((0.020 * s + 0.055 * s48) * uShine * (0.35 + 0.65 * exp(-e * 3.0))); if (d.y < 0.0) c = mix(c, uGnd, smoothstep(0.0, 0.5, -d.y));
        if (uMilk > 0.0 && d.y > 0.0) { vec2 g = texture(uDome, d.xz / (1.0 + e) * 0.4854 + 0.5).rg; c += mix(vec3(0.27, 0.42, 1.0), vec3(0.95, 0.66, 0.80), g.g) * (g.r * g.r * uMilk * smoothstep(0.0, 0.22, e)); }
        if (uDisc.r > 0.0) { float q = dot(d, uDiscAt); if (q > 0.92) c += uDisc.rgb * (smoothstep(uDisc.w, uDisc.w + 0.00020, q) + uHalo * (0.050 * pow(q, 900.0) + 0.012 * pow(q, 110.0))); }
        if (uCv.z > 0.0) {
          vec2 p = where(d, e); float w = nzF(p * 0.9) * 0.9, n = nzF(p * 1.7 + w), u = nzF(p * 1.7 + uSun.xz * 0.22 + w), rise = smoothstep(0.015, 0.16, d.y); vec3 lit_ = mix(uFar, uNear, s2 * side);
          if (uCv.w > 0.0) { vec2 q = d.xz / (e + 0.24); q = vec2(q.x * 0.34 - q.y * 0.94, q.x * 0.94 + q.y * 0.34); float f = nzF(vec2(dot(q, uSide) * 0.62, (uSide.x * q.y - uSide.y * q.x) * 2.4) + w * 0.9 + uOff * 0.5 + 4.0); c = mix(c, lit_ * 0.85, smoothstep(0.50, 0.86, f) * uCv.w * smoothstep(0.0, 0.10, d.y)); }
          float cov = smoothstep(uCv.x, uCv.y, n) * rise, li = clamp(1.0 - smoothstep(uLi.x, uLi.y, u) * uLi.z * (0.45 + 0.55 * side) + uLi.w * (n - u), 0.0, 1.0); vec3 cc = mix(uDark, lit_, li);
          float r = max(dot(d, uRimAt), 0.0); r *= r; r *= r; r *= r * r; cc += uRim * r * (1.0 - cov * uEdge);
          if (uScud > 0.0) { vec2 q = d.xz / (e + 0.17) * 0.9 + uOff2; float a = nzF(q * 1.1 + 7.0), b = nzF(q * 2.6 + a * 1.3); cc = mix(cc, uDark * 0.85 + uFar * 0.10, smoothstep(0.50, 0.78, b) * 0.80 * uScud); }
          if (uGlow.w > 0.0) { float g = max(dot(d, uGlow.xyz), 0.0); g *= g; g *= g; cc += vec3(0.42, 0.50, 1.0) * (uGlow.w * (0.04 + 0.18 * g + 0.72 * g * g * g * g) * (0.20 + li)); }
          c = mix(c, cc, cov * uCv.z);
          if (uScud > 0.0) { vec2 q = d.xz / max(length(d.xz), 0.05); float f = nzF(q * 9.0 + uSide * e * 2.6 + uOff * 0.4); c = mix(c, uDark * 1.5 + uHorF * 0.25, smoothstep(0.48, 0.74, f) * smoothstep(0.26, 0.04, e) * 0.62 * uScud); }   // (far away it pours in columns)
        }
        outColor = vec4(finish(c) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0, 1.0);
      }`];   // (the last line adds a hair of grain: without it a dark sky shows steps)
  /* everything from here on is drawn over it, at the very back of the picture. Far away things are given as directions */
  const FARV = `vec4 farAway(vec3 d) { vec4 q = uVP * vec4(d * 900.0, 1.0); return q.xyww; }`;
  const STARS = [`layout(location=0) in vec4 aS; layout(location=1) in vec2 aT; uniform highp sampler2D uNz; uniform float uK, uPx; ${COVER} ${FARV} out vec4 vC;
      void main() { vec3 d = aS.xyz; float e = max(d.y, 0.0), m = aS.w; vec2 p = where(d, e); float w = textureLod(uNz, p * 0.05625, 0.0).r * 0.9, n = textureLod(uNz, (p * 1.7 + w) / 16.0, 0.0).r;
        float k = clamp((uK * 1.35 - (1.0 - m)) * 3.0, 0.0, 1.0) * smoothstep(0.005, 0.14, d.y) * (1.0 - smoothstep(uCv.x - 0.04, uCv.y - 0.06, n) * uCv.z), tw = 1.0 - (0.18 + 0.42 * (1.0 - e)) * (0.5 + 0.5 * sin(uTime * (1.2 + 4.0 * aT.y) + aT.y * 57.0));
        float b = (0.52 + 0.75 * m) * k * tw; vC = vec4(mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.82, 0.60), smoothstep(0.55, 1.0, aT.x)) * b, m); gl_Position = b < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : farAway(d); gl_PointSize = uPx * (2.1 + 1.6 * m + 9.5 * smoothstep(0.62, 1.0, m)); }`,
    `in vec4 vC; out vec4 outColor; void main() { vec2 q = abs(gl_PointCoord - 0.5) * 2.0; float r = dot(q, q), big = smoothstep(0.62, 1.0, vC.a), a = mix(exp(-r * 3.0), exp(-r * 26.0) + 0.20 * exp(-r * 4.0) + 0.45 * exp(-(q.x + q.y) * 3.0 - min(q.x, q.y) * 46.0), big) * smoothstep(1.0, 0.6, r); outColor = vec4(vC.rgb * a, 0.0); }`];
  const MOON = [`uniform vec3 uAt, uX, uY; ${FARV} out vec2 vQ; out vec3 vD; void main() { int k = int(gl_VertexID); vQ = vec2(float(k & 1) * 2.0 - 1.0, float(k >> 1) * 2.0 - 1.0) * 3.2; vD = uAt + uX * vQ.x + uY * vQ.y; gl_Position = farAway(vD); }`,
    `${SPK.GLSL_NZ} ${COVER} uniform highp sampler2D uFace; uniform float uK; in vec2 vQ; in vec3 vD; out vec4 outColor;
      void main() { float r = length(vQ), px = fwidth(r), on = smoothstep(1.0 + px, 1.0 - px, r); vec3 d = normalize(vD); float e = max(d.y, 0.0); vec2 p = where(d, e); float n = nzF(p * 1.7 + nzF(p * 0.9) * 0.9), cov = smoothstep(uCv.x, uCv.y, n) * uCv.z;
        float edge = max(1.0 - r * 0.3125, 0.0), halo = (0.17 * exp(-max(r - 1.0, 0.0) * 3.4) + 0.17 * exp(-max(r - 1.0, 0.0) * 0.9)) * edge; vec3 f = texture(uFace, vQ * 0.4808 + 0.5).rgb; f = pow(f, vec3(1.35)) * (1.12 - 0.20 * r * r);
        on *= uK * (1.0 - 0.80 * cov); outColor = vec4(f * on + vec3(0.50, 0.66, 1.0) * halo * uK * (1.0 - on) * (1.0 - 0.35 * cov), on); }`];
  /* the northern lights: long folded curtains, hung up in the sky as real cloth, so that they grow bright by themselves where a fold is seen from its side */
  const LIGHTS = [`layout(location=0) in vec2 aP; ${FARV} out vec4 vU; out vec2 vW;
      void main() { float k = float(gl_InstanceID), u = aP.x, a = u * 2.0 - 1.0, t = uTime, back = step(3.5, k); vec3 p;
        p.x = a * (1350.0 + 260.0 * k) + 150.0 * sin(u * 8.0 + k * 2.1 + t * 0.050) + 112.0 * sin(u * 25.0 - t * 0.110 + k);
        p.z = -(640.0 + 330.0 * k) + 260.0 * a * a + 210.0 * sin(u * 6.3 + k * 1.7 - t * 0.060) + 96.0 * sin(u * 23.0 + 1.4 + t * 0.130 + k * 3.0); p.y = 150.0 + 70.0 * k + 45.0 * sin(u * 5.0 + k * 1.3 + t * 0.070);
        if (back > 0.5) { p.z = 330.0 + 200.0 * sin(u * 7.0 + t * 0.05) + 60.0 * sin(u * 23.0 - t * 0.12); p.y = 820.0 + 80.0 * sin(u * 4.0 + t * 0.06); }
        p.y += (400.0 + 90.0 * k + 120.0 * sin(u * 7.0 + k * 2.7 - t * 0.080)) * aP.y; vec2 g = vec2(2700.0 + 520.0 * k + 1200.0 * cos(u * 8.0 + k * 2.1 + t * 0.050) + 2800.0 * cos(u * 25.0 - t * 0.110 + k), back > 0.5 ? 1400.0 * cos(u * 7.0 + t * 0.05) + 1380.0 * cos(u * 23.0 - t * 0.12) : 1040.0 * a + 1323.0 * cos(u * 6.3 + k * 1.7 - t * 0.060) + 2208.0 * cos(u * 23.0 + 1.4 + t * 0.130 + k * 3.0));
        float turned = abs(g.y * p.x - g.x * p.z) / (length(g) * length(p.xz) + 1.0); vU = vec4(u, aP.y, k, smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u) * mix(1.0 - 0.13 * k, 0.45, back) * 1.16 * smoothstep(0.12, 0.95, turned));   // (turned: how much of the cloth's face you see here. Where a fold turns away it thins out, or its rim would stand in the sky as a hard line)
        vW = vec2(u * (38.0 + 5.0 * k) + k * 5.3 + t * 0.012, u * 2.3 + k * 3.1 - t * 0.022); gl_Position = farAway(p * 0.001); }`,
    `uniform highp sampler2D uNz; uniform float uK; in vec4 vU; in vec2 vW; out vec4 outColor;
      void main() { float ray = texture(uNz, vec2(vW.x, uTime * 0.020 + vU.z * 2.0) / 16.0).g, fine = texture(uNz, vec2(vW.x * 4.0, uTime * 0.05 + vU.z) / 16.0).g, wide = texture(uNz, vec2(vW.y, uTime * 0.012 + vU.z * 4.0) / 16.0).r, v = vU.y;
        float r = 0.16 + 0.84 * ray * ray + 0.30 * (fine - 0.5), tall = 0.18 + 0.66 * ray * ray + 0.20 * wide, h = v / tall, a = smoothstep(0.0, 0.055, v) * exp(-h * h * 1.1) * r * smoothstep(0.26, 0.62, wide) * vU.w * smoothstep(1.0, 0.75, v);
        vec3 c = mix(vec3(0.10, 0.90, 0.19), vec3(0.06, 0.52, 0.52), smoothstep(0.14, 0.44, v)); c = mix(c, vec3(0.50, 0.15, 0.86), smoothstep(0.20, 0.66, v + 0.15 * wide)); c += vec3(0.75, 0.10, 0.35) * smoothstep(0.08, 0.0, v) * 0.5 * ray; outColor = vec4(c * (max(a, 0.0) * uK), 0.0); }`];
  /* a rainbow: a ring round the place opposite the sun, red outside, as wide as a real one */
  const BOW = [`layout(location=0) in vec2 aP; uniform vec3 uAt, uX, uY; ${FARV} out vec2 vB; void main() { float a = aP.x * 6.28319, r = mix(0.640, 0.800, aP.y); vec3 d = uAt * cos(r) + (uX * cos(a) + uY * sin(a)) * sin(r); vB = vec2(aP.y, d.y); gl_Position = farAway(d); }`,
    `uniform float uK; in vec2 vB; out vec4 outColor; vec3 hill(vec3 x) { x = max(1.0 - x * x, 0.0); return x * x; }
      void main() { float v = vB.x; vec3 c = hill((vec3(v) - vec3(0.735, 0.575, 0.405)) / vec3(0.200, 0.185, 0.185)); c.r += 0.45 * hill((vec3(v) - 0.29) / 0.13).x; c += 0.10 * smoothstep(0.75, 0.30, v) * smoothstep(0.0, 0.30, v); float k = uK * smoothstep(-0.02, 0.10, vB.y) * (1.0 - 0.45 * smoothstep(0.1, 0.45, vB.y)); outColor = vec4(c * vec3(0.95, 0.80, 1.0) * k, 0.62 * k * hill((vec3(v) - 0.54) / 0.42).x); }`];
  /* lightning, falling stars: bright lines. Each is a flat strip turned towards you, a hot core in a soft glow */
  const LINE = [`layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform vec3 uO, uX, uY; uniform vec4 uHow; uniform vec2 uGrow; out vec4 vL;   // uHow: width (share of the picture's height), picture's shape, how far back it is drawn (1: behind everything), tail
      void main() { int k = int(gl_VertexID); float far = float(k >> 1), s = float(k & 1) * 2.0 - 1.0; vec4 A = uVP * vec4(uO + uX * aA.x + uY * aA.y, 1.0), B = uVP * vec4(uO + uX * aA.z + uY * aA.w, 1.0); vec2 q = vec2(uHow.y, 1.0);
        if (A.w < 1.0 || B.w < 1.0 || aB.y > uGrow.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vL = vec4(0.0); return; } vec2 a = A.xy / A.w * q, b = B.xy / B.w * q, d = b - a; float l = length(d); d = l > 0.00001 ? d / l : vec2(0.0, 1.0); float w = uHow.x * aB.x;
        vec4 P = far < 0.5 ? A : B; vec2 at = (far < 0.5 ? a : b) + vec2(-d.y, d.x) * s * w + d * (far * 2.0 - 1.0) * w * 0.35; gl_Position = vec4(at / q * P.w, uHow.z > 0.5 ? P.w : P.z, P.w); vL = vec4(s, aB.x, mix(1.0, far, uHow.w), aB.z); }`,
    `uniform vec4 uCol; in vec4 vL; out vec4 outColor; void main() { float x = abs(vL.x), core = smoothstep(0.30, 0.10, x), g = max(1.0 - x, 0.0); vec3 c = vec3(1.0) * core + uCol.rgb * (g * g * g * 0.55); outColor = vec4(c * (uCol.a * vL.z * vL.z * (0.35 + 0.65 * vL.y)), 0.0); }`];
  /* rain: thin streaks in a box that goes along with you. Each is drawn out along the way it flies past the eye */
  const RAIN = [`layout(location=0) in vec4 aR; uniform vec3 uFall, uBox, uMidd, uRun; uniform vec4 uHow; out float vA;
      void main() { int k = int(gl_VertexID); float far = float(k >> 1), s = float(k & 1) * 2.0 - 1.0; vec3 p = mod(aR.xyz * uBox + uFall - uCam - uMidd, uBox) - uBox * 0.5 + uMidd; vec4 A = uVP * vec4(p, 1.0), B = uVP * vec4(p + uRun * (0.7 + 0.6 * aR.w), 1.0); vec2 q = vec2(uHow.y, 1.0);
        if (A.w < 0.7 || B.w < 0.7 || aR.w > uHow.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; } vec2 a = A.xy / A.w * q, b = B.xy / B.w * q, d = b - a; float l = length(d); d = l > 0.00001 ? d / l : vec2(0.0, 1.0); vec4 P = far < 0.5 ? A : B; float w = max(0.012 / P.w, uHow.x);
        gl_Position = vec4(((far < 0.5 ? a : b) + vec2(-d.y, d.x) * s * w) / q * P.w, P.z, P.w); vA = uHow.w * smoothstep(0.7, 2.2, P.w) * smoothstep(26.0, 9.0, P.w) * mix(1.0, 0.25, far) * min(1.0, 0.09 / max(l, 0.02) + 0.45); }`,
    `uniform vec3 uCol; in float vA; out vec4 outColor; void main() { outColor = vec4(uCol * vA, vA); }`];

  /* ================================================= getting ready ================================================= */
  const FORKS = 6, DROPS = 900, BOX = [34, 26, 34]; let skyP, starP, moonP, lightP, lineP, rainP, bowP, none, starV, starN, clothV, clothN, lineV, forks = [], rainV, domeT, moonT;
  /* the Milky Way: a great circle that rises from behind the mountains on the right, leans to the left over the summits and comes down again behind the bay */
  const WAY = (() => { const a = 30 * RAD, i = 57 * RAD, h = [Math.sin(a), 0, -Math.cos(a)], t = [-Math.cos(a) * Math.cos(i), Math.sin(i), -Math.sin(a) * Math.cos(i)], m = 24 * RAD, A = [0, 1, 2].map(k => h[k] * Math.cos(m) + t[k] * Math.sin(m)), B = [0, 1, 2].map(k => -h[k] * Math.sin(m) + t[k] * Math.cos(m)); return { A, B, N: SPK.v3.cross(A, B) }; })();
  const lay = (loc, n, stride, off, each) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); if (each) gl.vertexAttribDivisor(loc, 1); };
  const keep = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  function paint(P, size, format, set) {   // paints a square picture once, on the graphics chip
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, size, size); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, size, size); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(P.p); SPK.bindNoise(P, 4); if (set) set(P); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteProgram(P.p); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); return t;
  }
  function build() {
    SPK.buildSky(); skyP = SPK.program(...SKY); starP = SPK.program(...STARS); moonP = SPK.program(...MOON); lightP = SPK.program(...LIGHTS); lineP = SPK.program(...LINE); rainP = SPK.program(...RAIN); bowP = SPK.program(...BOW); none = gl.createVertexArray();
    /* the whole dome of the night sky, seen from below: the band of light with its dark clouds of dust */
    domeT = paint(SPK.program(SPK.FULL, `uniform highp sampler2D uNz; uniform vec3 uA, uB, uN, uMo; in vec2 vUv; out vec4 o; float f(vec2 p) { return textureLod(uNz, p / 16.0, 0.0).r; }
      void main() { vec2 g = (vUv * 2.0 - 1.0) * 1.03; float rr = dot(g, g); vec3 d = vec3(2.0 * g.x, 1.0 - rr, 2.0 * g.y) / (1.0 + rr); float y = dot(d, uN), x = atan(dot(d, uB), dot(d, uA)); vec2 q = vec2(x, y) * 2.7 + 8.0;
        float w = f(q * 1.2), a = f(q * 2.7 + w * 1.7), b = f(q * 6.1 + a * 1.3 + 3.0), mid = exp(-x * x * 1.3), wide = 0.115 + 0.075 * mid + 0.10 * (w - 0.5), k = exp(-y * y / (wide * wide)), core = exp(-y * y / (wide * wide * 0.22));
        float lane = smoothstep(0.40, 0.60, a + 0.30 * exp(-(y + 0.022 * sin(x * 4.0) + 0.05 * (w - 0.5)) * (y + 0.022 * sin(x * 4.0) + 0.05 * (w - 0.5)) * 625.0) - 0.12); float m = (0.30 + 0.42 * core + 0.20 * mid * core) * k * (0.45 + 1.1 * b) * (1.0 - 0.72 * lane * k); float mo = max(dot(d, uMo), 0.0); m *= 1.0 - 0.85 * mo * mo * mo * mo;
        o = vec4(clamp(m, 0.0, 1.0), clamp(0.10 + 0.75 * mid * core + 0.5 * (a - 0.5), 0.0, 1.0), 0.0, 1.0); }`), 512, gl.RG8, P => { gl.uniform3fv(P.u('uA'), WAY.A); gl.uniform3fv(P.u('uB'), WAY.B); gl.uniform3fv(P.u('uN'), WAY.N); gl.uniform3fv(P.u('uMo'), sky.moon); });
    /* the moon's face: craters, and a grey plain in which, if you know where to look, a dragon sleeps, rolled up with its head on its tail. (Each piece of it: from, to, how thick) */
    const num = v => { const t = String(+v.toFixed(3)); return t.includes('.') ? t : t + '.0'; }, BACK = [[-0.47, -0.16, 0.080], [-0.53, 0.04, 0.072], [-0.43, 0.27, 0.095], [-0.20, 0.43, 0.140], [0.10, 0.46, 0.175], [0.37, 0.29, 0.190], [0.49, 0, 0.175], [0.40, -0.28, 0.125], [0.16, -0.45, 0.088], [-0.12, -0.51, 0.066], [-0.40, -0.48, 0.046], [-0.60, -0.33, 0.028], [-0.68, -0.13, 0.010]],
      LIMBS = [[-0.47, -0.17, -0.20, -0.27, 0.088, 0.046], [-0.52, -0.09, -0.71, 0.06, 0.036, 0.010], [-0.46, -0.08, -0.62, 0.14, 0.030, 0.010], [-0.02, 0.36, 0.06, 0, 0.10, 0.022], [0.17, 0.36, 0.20, -0.06, 0.10, 0.022], [0.34, 0.22, 0.32, -0.10, 0.09, 0.022]].concat(BACK.slice(1).map((b, k) => [BACK[k][0], BACK[k][1], b[0], b[1], BACK[k][2], b[2]])),
      PITS = [[0.70, 0.42, 0.075], [-0.72, 0.52, 0.10], [-0.30, -0.74, 0.085], [0.62, -0.55, 0.11], [-0.80, -0.40, 0.06], [0.05, 0.80, 0.07], [0.30, -0.72, 0.045], [-0.45, 0.72, 0.045], [0.82, 0.05, 0.05], [-0.08, 0.12, 0.035], [-0.22, 0.04, 0.022], [0.86, -0.28, 0.035], [0.40, 0.74, 0.03], [-0.60, -0.60, 0.03], [-0.02, -0.22, 0.025], [0.02, -0.86, 0.035]];
    moonT = paint(SPK.program(SPK.FULL, `uniform highp sampler2D uNz; in vec2 vUv; out vec4 o; float f(vec2 p) { return textureLod(uNz, p / 16.0, 0.0).r; }
      float bar(vec2 p, vec4 l, float r0, float r1) { vec2 q = p - l.xy, d = l.zw - l.xy; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r0, r1, h); }
      float pit(vec2 q, vec2 c, float s) { vec2 d = (q - c) / s; float e = length(d), k = dot(d, vec2(-0.75, 0.66)) / max(e, 0.3); return 0.13 * exp(-(e - 1.0) * (e - 1.0) * 14.0) * (0.35 - k * (e < 1.0 ? 0.9 : -0.54)) - 0.05 * clamp(1.1 - e, 0.0, 1.0); }
      void main() { vec2 p = (vUv * 2.0 - 1.0) * 1.04; float r = min(length(p), 1.0), z = sqrt(max(1.0 - r * r, 0.0)); vec2 q = p / (0.72 + 0.28 * z); float a = f(q * 1.9 + 3.0), b = f(q * 5.0 + 9.0), m = 9.0;
        ${LIMBS.map(l => `m = min(m, bar(q, vec4(${l.slice(0, 4).map(num).join(', ')}), ${num(l[4])}, ${num(l[5])}));`).join(' ')}
        float sea = smoothstep(0.034, -0.030, m + (b - 0.5) * 0.10 + (a - 0.5) * 0.07), h = 0.92 + 0.22 * (a - 0.5) + 0.24 * (b - 0.5); ${PITS.map(c => `h += pit(q, vec2(${num(c[0])}, ${num(c[1])}), ${num(c[2])});`).join(' ')}
        o = vec4(clamp(mix(vec3(1.0, 0.972, 0.90) * h, vec3(0.62, 0.68, 0.80) * (0.42 + 0.60 * h), sea * (0.50 + 0.35 * b)), 0.0, 1.0), 1.0); }`), 256, gl.RGBA8);
    /* stars one by one: direction, how bright (0..1, few are), colour, chance number. More of them along the Milky Way (every third one belongs to it), none behind the moon */
    const S = [], N = WAY.N, M = sky.moon; while (S.length < 12000 * 6) { const crowd = S.length % 18 === 12; const y = rnd(), a = rnd() * TAU, h = Math.sqrt(1 - y * y), d = [Math.cos(a) * h, y, Math.sin(a) * h], l = d[0] * N[0] + d[1] * N[1] + d[2] * N[2], mo = d[0] * M[0] + d[1] * M[1] + d[2] * M[2]; if (mo > 0.985 || rnd() > (crowd ? Math.exp(-l * l * 34) : 0.7 + 0.3 * Math.exp(-l * l * 22)) * (1 - 0.7 * sst(0.86, 0.985, mo))) continue; S.push(d[0], d[1], d[2], Math.pow(rnd(), 2.4) * (1 - 0.35 * sst(0.8, 0.98, mo)) * (crowd ? 0.62 : 1), rnd(), rnd()); }
    for (const [x, y] of DOTS) { const d = FIG.at(x, y); S.push(d[0], d[1], d[2], 0.86 + 0.10 * rnd(), 0.15, rnd()); } starN = S.length / 6; starV = gl.createVertexArray(); gl.bindVertexArray(starV); keep(new Float32Array(S)); lay(0, 4, 24, 0); lay(1, 2, 24, 16);
    const C = [], LONG = 170; for (let i = 0; i <= LONG; i++) C.push(i / LONG, 0, i / LONG, 1); clothN = LONG * 2 + 2; clothV = gl.createVertexArray(); gl.bindVertexArray(clothV); keep(new Float32Array(C)); lay(0, 2, 8, 0);
    /* six bolts, each a crooked way from the cloud (1) to the ground (0) with branches that fork again. For each piece: from, to; how thick, when it appears (0..1), which branch */
    const L = [0, 0, 0, 1, 1, 0, 0, 0]; const crooked = (x0, y0, x1, y1, deep, rough) => { let p = [[x0, y0], [x1, y1]]; for (let k = 0; k < deep; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], s = any(-1, 1) * rough; q.push([(a[0] + b[0]) / 2 - dy * s, (a[1] + b[1]) / 2 + dx * s * 0.6], b); } p = q; } return p; };
    const branch = (p, thick, t0, t1, depth) => { for (let i = 1; i < p.length; i++) { const u = i / (p.length - 1), w = thick * (depth ? 1 - 0.75 * u : 1 - 0.15 * u); L.push(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], w, t0 + (t1 - t0) * u, depth, 0); if (depth < 2 && i > 1 && i < p.length - 2 && rnd() < (depth ? 0.10 : 0.17)) { const a = any(0.35, 1.05) * (rnd() < 0.5 ? -1 : 1), l = any(0.16, 0.42) * (depth ? 0.45 : 1) * (0.35 + p[i][1]), t = t0 + (t1 - t0) * u; branch(crooked(p[i][0], p[i][1], p[i][0] + Math.sin(a) * l, Math.max(0.02, p[i][1] - Math.cos(a) * l), depth ? 2 : 4, 0.22), w * 0.55, t, Math.min(1, t + 0.35), depth + 1); } } };
    for (let k = 0; k < FORKS; k++) { const a = L.length / 8; branch(crooked(any(-0.22, 0.22), 1, 0, 0, 6, 0.20), 1, 0, 1, 0); forks.push([a, L.length / 8 - a]); } const links = L.length / 8; LINKS.forEach(([i, j], k) => L.push(DOTS[i][0], DOTS[i][1], DOTS[j][0], DOTS[j][1], 1, (k + 0.5) / LINKS.length, 0, 0)); const lb = keep(new Float32Array(L)); lineV = [0, ...forks.map(f => f[0]), links].map(o => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, lb); lay(0, 4, 32, o * 32, true); lay(1, 4, 32, o * 32 + 16, true); return v; });
    const R = new Float32Array(DROPS * 4); for (let i = 0; i < R.length; i++) R[i] = rnd(); for (let i = 0; i < DROPS; i++) R[i * 4 + 3] = (i + 0.5) / DROPS; rainV = gl.createVertexArray(); gl.bindVertexArray(rainV); keep(R); lay(0, 4, 16, 0, true); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  /* ================================================= drawing ================================================= */
  const u3 = (P, n, a, i) => gl.uniform3f(P.u(n), a[i], a[i + 1], a[i + 2]), tex = (P, n, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(n), unit); gl.activeTexture(gl.TEXTURE0); }, loading = () => window.FLYTEST && window.FLYTEST.state === 'load';
  const light = P => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('uVP'), false, SPK.vp); gl.uniform1f(P.u('uTime'), SPK.time); }, clouds = P => { SPK.bindNoise(P, 4); gl.uniform2f(P.u('uOff'), drift[0], drift[1]); gl.uniform4f(P.u('uCv'), cv[0], cv[1], cv[2], cv[3]); }, cv = [0, 0, 0, 0];
  let shape = 1, tall = 820; const begin = SPK.begin; SPK.begin = function (w, h, n) { tall = h; return begin(w, h, n); };   // (shape: the picture's width by its height; tall: its height in dots, noted when a picture is begun)
  /* when the sun is low every tree throws a long shadow, and many more of them have to be drawn into the shadow map. So it reaches a little less far then, and as it covers less it can be smaller and is still just as sharp:
     that makes up for it. (It is made anew only when the hour changes) */
  const steep = () => sst(0.26, 0.54, SPK.E.sun[1]), fewer = size => (steep() < 0.5 ? Math.round(size * 0.0029296875) * 256 : size), aim = SPK.shadowAim, pass = SPK.shadowPass; SPK.shadowAim = function (focus, R, size) { aim(focus, R * (0.8 + 0.2 * steep()), fewer(size)); }; SPK.shadowPass = function (size) { pass(fewer(size)); };
  function draw() {
    const try_ = loading(); if (plain && !try_) { SPK.drawSky(); return; }   // (while the page is loading everything is drawn once, under the noon sky: the chip gets a program ready at its first use, and that would be felt in flight)
    const m = SPK.vp, a = m[0] * m[0] + m[4] * m[4] + m[8] * m[8], b = m[1] * m[1] + m[5] * m[5] + m[9] * m[9], n = now, l = sky.light, P = skyP; shape = Math.sqrt(b / a);
    const wet = wetness(), clearer = 0.06 * lights; cv[0] = n[iCov] - 0.22 * wet + clearer; cv[1] = n[iCov + 1] - 0.20 * wet + clearer; cv[2] = n[iCov + 2] + (1 - n[iCov + 2]) * wet; cv[3] = n[iCov + 3] * (1 - wet);
    SPK.use(P); clouds(P); tex(P, 'uDome', 5, domeT); gl.uniform3f(P.u('uF'), m[3], m[7], m[11]); gl.uniform3f(P.u('uR'), m[0] / a, m[4] / a, m[8] / a); gl.uniform3f(P.u('uU'), m[1] / b, m[5] / b, m[9] / b);
    const h = Math.hypot(dir[0], dir[2]) || 1, dim = (1 - 0.55 * wet) * (1 - 0.5 * clamp(sky.murk, 0, 1)), hi = n[iHigh] * RAD; gl.uniform2f(P.u('uSide'), dir[0] / h, dir[2] / h); u3(P, 'uHorF', horF, 0); u3(P, 'uHorN', horN, 0); u3(P, 'uZenS', zenS, 0); gl.uniform3f(P.u('uMid'), n[iMid] * dim, n[iMid + 1] * dim, n[iMid + 2] * dim); gl.uniform3f(P.u('uNear'), n[iNear] * dim, n[iNear + 1] * dim, n[iNear + 2] * dim); gl.uniform3f(P.u('uFar'), n[iFar] * dim, n[iFar + 1] * dim, n[iFar + 2] * dim); u3(P, 'uDark', n, iDark); gl.uniform3f(P.u('uRim'), n[iRim] * dim, n[iRim + 1] * dim, n[iRim + 2] * dim);
    gl.uniform3f(P.u('uRimAt'), dir[0] / h * Math.cos(hi), Math.sin(hi), dir[2] / h * Math.cos(hi)); gl.uniform3f(P.u('uDiscAt'), sky.sunAt[0], sky.sunAt[1], sky.sunAt[2]); gl.uniform4f(P.u('uDisc'), n[iDisc] * dim, n[iDisc + 1] * dim, n[iDisc + 2] * dim, Math.cos(n[iSize] * RAD)); gl.uniform4f(P.u('uLi'), n[iShade], n[iShade + 1], n[iShade + 2], n[iShade + 3]);
    gl.uniform4f(P.u('uGlow'), strike.dx, strike.dy, strike.dz, l); gl.uniform1f(P.u('uMilk'), n[iMilk] * 0.34); gl.uniform1f(P.u('uScud'), n[iScud]); gl.uniform1f(P.u('uThin'), n[iThin]); gl.uniform1f(P.u('uEdge'), 0.6 + 0.35 * n[iMoon]); gl.uniform1f(P.u('uShine'), 1 - 0.7 * n[iMoon]); gl.uniform1f(P.u('uHalo'), sst(0, 0.05, n[iNight])); gl.uniform2f(P.u('uOff2'), drift[2], drift[3]);
    gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const st = Math.min(1, n[iStars] + soft.stars * (n[iNight] > 0.1 ? 1 : 0)) * (1 - 0.9 * n[iScud]); if (st > 0.01 || try_) { light(starP); clouds(starP); gl.uniform1f(starP.u('uK'), st); gl.uniform1f(starP.u('uPx'), Math.max(0.75, tall / 820)); gl.bindVertexArray(starV); gl.drawArrays(gl.POINTS, 0, starN); }
    if (lights > 0.01 || try_) { light(lightP); SPK.bindNoise(lightP, 4); gl.uniform1f(lightP.u('uK'), lights * 0.80); gl.bindVertexArray(clothV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, clothN, 5); }
    if (bow > 0.004 || try_) { const D = SPK.E.sun, x = Math.hypot(D[0], D[2]) || 1; light(bowP); gl.uniform1f(bowP.u('uK'), 0.60 * bow); gl.uniform3f(bowP.u('uAt'), -D[0], -D[1], -D[2]); gl.uniform3f(bowP.u('uX'), D[2] / x, 0, -D[0] / x); gl.uniform3f(bowP.u('uY'), -D[1] * D[0] / x, x, -D[1] * D[2] / x); gl.bindVertexArray(clothV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, clothN); }
    if (star.t < star.T || try_) { const s = star, u = Math.min(1, s.t / s.T), v = Math.max(0, u - 0.30), e = Math.sin(Math.PI * Math.min(1, u * 1.02)), q = 900; light(lineP); gl.uniform3f(lineP.u('uO'), (s.a[0] + (s.b[0] - s.a[0]) * v) * q, (s.a[1] + (s.b[1] - s.a[1]) * v) * q, (s.a[2] + (s.b[2] - s.a[2]) * v) * q); gl.uniform3f(lineP.u('uX'), 0, 0, 0); gl.uniform3f(lineP.u('uY'), (s.b[0] - s.a[0]) * (u - v) * q, (s.b[1] - s.a[1]) * (u - v) * q, (s.b[2] - s.a[2]) * (u - v) * q); gl.uniform4f(lineP.u('uHow'), 0.0085 * s.big, shape, 1, 1); gl.uniform2f(lineP.u('uGrow'), 1, 0); gl.uniform4f(lineP.u('uCol'), 0.55, 0.75, 1.0, try_ ? 0 : e); gl.bindVertexArray(lineV[0]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); }
    if (n[iMoon] > 0.01 || try_) { const M = sky.moon, r = Math.tan(4.6 * RAD), x = Math.hypot(M[0], M[2]); light(moonP); clouds(moonP); tex(moonP, 'uFace', 5, moonT); gl.uniform1f(moonP.u('uK'), try_ && !(n[iMoon] > 0) ? 0.001 : n[iMoon]); gl.uniform3f(moonP.u('uAt'), M[0], M[1], M[2]); gl.uniform3f(moonP.u('uX'), -M[2] / x * r, 0, M[0] / x * r); gl.uniform3f(moonP.u('uY'), -M[1] * M[0] / x * r, x * r, -M[1] * M[2] / x * r); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (soft.figure > 0.01 && st > 0.3) { const q = 900, C = FIG.C, X = FIG.X, Y = FIG.Y; light(lineP); gl.uniform3f(lineP.u('uO'), C[0] * q, C[1] * q, C[2] * q); gl.uniform3f(lineP.u('uX'), X[0] * q, X[1] * q, X[2] * q); gl.uniform3f(lineP.u('uY'), Y[0] * q, Y[1] * q, Y[2] * q); gl.uniform4f(lineP.u('uHow'), 0.0044, shape, 1, 0); gl.uniform2f(lineP.u('uGrow'), soft.figure * 1.2, 0); gl.uniform4f(lineP.u('uCol'), 0.50, 0.75, 1.0, 0.55 * st * Math.min(1, soft.figure * 3)); gl.bindVertexArray(lineV[1 + FORKS]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, LINKS.length); }
    if (strike.bolt && l > 0.01) bolt(l);
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(true); if (try_) SPK.drawSky();
  }
  /* the bolt stands in the world: mountains in front of it hide it */
  function bolt(l) {
    const s = strike, c = SPK.cam, X = s.x - c[0], Z = s.z - c[2], d = Math.hypot(X, Z) || 1, f = forks[s.which], w = s.wide * s.flip; light(lineP); gl.uniform3f(lineP.u('uO'), X, s.y - c[1], Z); gl.uniform3f(lineP.u('uX'), -Z / d * w, 0, X / d * w); gl.uniform3f(lineP.u('uY'), 0, s.high, 0);
    gl.uniform4f(lineP.u('uHow'), clamp(7.5 / d, 0.013, 0.06), shape, 0, 0); gl.uniform2f(lineP.u('uGrow'), 0.12 + s.t / 0.05, 0); gl.uniform4f(lineP.u('uCol'), 0.42, 0.58, 1.0, Math.min(1.3, 0.25 + l * 1.3) * sst(0, 0.12, l)); gl.bindVertexArray(lineV[1 + s.which]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f[1]);
  }
  const wetLook = (E, i, x) => { const v = (E.hor[i] * 1.5 + E.zen[i] * 0.4 + 0.016) * x; return clamp(Math.pow(v / (v + 0.42), 0.6), 0, 1); };   // (rain has the colour of the air around it, a little brighter)
  function over() {
    const try_ = loading(), k = soft.rain; if (k < 0.02 && !try_) return; const E = SPK.E, P = rainP, c = SPK.cam, run = 0.030, few = SPK.Q && SPK.Q.detail < 1.2 ? 0.5 : 1, x = E.expo * 1.15;
    light(P); gl.uniform3f(P.u('uCam'), c[0], c[1], c[2]); gl.uniform3f(P.u('uFall'), fall[0], fall[1], fall[2]); gl.uniform3f(P.u('uBox'), BOX[0], BOX[1], BOX[2]); const yaw = SPK.yaw || 0; gl.uniform3f(P.u('uMidd'), -Math.sin(yaw) * 11, 0, -Math.cos(yaw) * 11); let rx = (drop[0] - fly[0]) * run, ry = (drop[1] - fly[1]) * run, rz = (drop[2] - fly[2]) * run; const l = Math.hypot(rx, ry, rz) || 1, q = Math.min(1, 1.9 / l); rx *= q; ry *= q; rz *= q; gl.uniform3f(P.u('uRun'), rx, ry, rz);
    gl.uniform4f(P.u('uHow'), 1.0 / Math.max(300, tall), shape, Math.min(1, k) * few, try_ && k < 0.02 ? 0 : 0.52 * Math.min(1, 0.5 + k * 0.5)); gl.uniform3f(P.u('uCol'), wetLook(E, 0, x), wetLook(E, 1, x), wetLook(E, 2, x)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(rainV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(DROPS * few * clamp(k, 0.05, 1))); gl.bindVertexArray(null); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }
})();
