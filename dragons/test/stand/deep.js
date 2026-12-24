/* ===== Under the sea (stand-in: only knows whether the camera is under water) ===== */
(function () {
  'use strict'; const SPK = window.SPK, SEA = 28.9;
  SPK.deep = { under: 0, build() { /* made while loading */ }, step() { this.under = SPK.place === 'bay' && SPK.cam[1] < SEA ? 1 : 0; }, ready() { /* hands over */ }, draw() { /* solid things on the sea floor */ }, back() { /* the water far away and the surface from below */ }, clear() { /* light shafts, bubbles */ }, light() { /* the light under water: may change SPK.E, after the sky has worked it out */ }, clean() { /* a chapter stops */ } };
})();
