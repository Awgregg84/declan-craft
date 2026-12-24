/* ===== The sky and the light of the hour (stand-in: always the same bright day). SPK.E is the light that every part uses; this file works it out ===== */
(function () {
  'use strict'; const SPK = window.SPK; let clear = null, done = -1;
  /* murk: 0 a clear day, 1 dim and hazy, as it is while the great lamps are out */
  const DIM = { sunCol: [0.36, 0.30, 0.26], zen: [0.050, 0.066, 0.105], hor: [0.215, 0.205, 0.225], gnd: [0.042, 0.043, 0.040], air: [0.0088, 0.0085, 14, 0.96], expo: 0.82 };
  const sky = SPK.sky = {
    name: 'noon', murk: 0, aurora: 0, rain: 0, build() { SPK.buildSky(); }, set(name) { sky.name = name; }, sun: () => SPK.env(0.105).sun,
    step() {
      if (!clear) clear = JSON.parse(JSON.stringify(SPK.E)); const E = SPK.E, k = sky.murk; if (k === done) return; done = k;
      for (let i = 0; i < 3; i++) { E.sunCol[i] = clear.sunCol[i] * (1 - k) + clear.sunCol[i] * DIM.sunCol[i] * k; E.zen[i] = clear.zen[i] + (DIM.zen[i] - clear.zen[i]) * k; E.hor[i] = clear.hor[i] + (DIM.hor[i] - clear.hor[i]) * k; E.gnd[i] = clear.gnd[i] + (DIM.gnd[i] - clear.gnd[i]) * k; }
      for (let i = 0; i < 4; i++) E.air[i] = clear.air[i] + (DIM.air[i] - clear.air[i]) * (i ? k : k * k); E.expo = clear.expo + (DIM.expo - clear.expo) * k;
    },
    draw() { SPK.drawSky(); }, over() { /* rain in front of everything */ }, flash() { /* lightning */ },
  };
})();
