/* ===== Music (stand-in: silent) ===== */
(function () {
  'use strict'; const SPK = window.SPK;
  SPK.music = { on: true, now: '', wake() { /* inside a tap */ }, play(name) { this.now = name || ''; }, step() { /* fades */ }, stop() { this.now = ''; }, duck() { /* quieter while somebody speaks */ } };
})();
