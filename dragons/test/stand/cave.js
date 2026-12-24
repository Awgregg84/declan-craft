/* ===== Inside the mountain (stand-in: a big empty round hall) ===== */
(function () {
  'use strict'; const SPK = window.SPK, C = [4000, 0], R = 95, spots = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2; return { at: [C[0] + Math.sin(a) * 62, 4, C[1] + Math.cos(a) * 62], face: a + Math.PI }; });
  SPK.cave = { mid: C, R, spots, heart: { at: [C[0], 6, C[1]] }, gate: { at: [C[0], 14, C[1] + 80], yaw: 0 }, glow: [0, 0, 0, 0, 0, 0, 0], light: 0, sag: 0, shake: 0, build() { /* made while loading */ }, floor: () => 0, roof: (x, z) => 60 - 0.004 * ((x - C[0]) ** 2 + (z - C[1]) ** 2), wall: (x, z) => { const d = Math.hypot(x - C[0], z - C[1]); return d > R ? [-(x - C[0]) / d * (d - R), -(z - C[1]) / d * (d - R)] : null; }, ready() { /* hands over */ }, draw() { /* solid */ }, clear() { /* glow, dust, water */ } };
})();
