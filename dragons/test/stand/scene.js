/* ===== Little films between the missions, and the storyteller (stand-in: everything is over at once) ===== */
(function () {
  'use strict'; const SPK = window.SPK;
  SPK.scene = { on: false, look: () => null, step() { /* moves the film on */ }, play(film, done) { if (done) done(); }, skip() { /* the rest of the film */ }, stop() { this.on = false; }, say(t, ms) { if (SPK.ui) SPK.ui.say(t, ms || 4000); }, voice: { on: true, say() { /* reads aloud */ }, stop() { /* quiet */ } } };
})();
