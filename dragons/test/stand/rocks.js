/* ===== Falling rocks, ice, ledges (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, list = [];
  SPK.rocks = { list, build() { /* made while loading */ }, fall(o) { const r = Object.assign({ from: [0, 0, 0], to: [0, 0, 0], secs: 2, size: 2, t: 0, at: [0, 0, 0], done: false }, o); list.push(r); return r; }, step(dt) { for (let i = list.length - 1; i >= 0; i--) { const r = list[i], k = Math.min(1, (r.t += dt) / r.secs); for (let j = 0; j < 3; j++) r.at[j] = r.from[j] + (r.to[j] - r.from[j]) * (j === 1 ? k * k : k); if (k >= 1) { r.done = true; if (r.land) r.land(r); list.splice(i, 1); } } }, clear() { list.length = 0; }, ready() { /* hands over */ }, draw() { /* draws */ }, seer: false };
})();
