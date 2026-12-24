/* ===== Many dragons at once (stand-in) ===== */
(function () {
  'use strict'; const SPK = window.SPK, list = [];
  SPK.army = { list, build() { /* made while loading */ }, add(o) { const a = Object.assign({ n: 20, side: 0, at: [0, 90, 0], r: 40, mood: 'circle', fire: 0, shown: true }, o); list.push(a); return a; }, remove(a) { const i = list.indexOf(a); if (i >= 0) list.splice(i, 1); }, clear() { list.length = 0; }, ready() { /* hands over */ }, draw() { /* draws */ }, count: () => 0, spot: () => null };
})();
