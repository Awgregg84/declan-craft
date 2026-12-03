/* ===================== Sounds for the eighth wish list (added to SFX; see 11-audio.js) ===================== */
Object.assign(SFX, {
  // your helper: a little chirp when it talks, a fanfare when it grows, a ping of warning, and a sparkle when it dazzles a monster
  buddyChirp: (v, p) => { [1568, 2093].forEach((f, i) => tone({ f, fEnd: f * 1.1, dur: 0.07, type: 'sine', vol: 0.04 * v, when: i * 0.08, pan: p })); },
  buddyLevel: (v, p) => { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ f, dur: 0.16, type: 'triangle', vol: 0.07 * v, when: i * 0.09, pan: p })); },
  buddyWarn: (v, p) => { [1320, 1320].forEach((f, i) => tone({ f, dur: 0.09, type: 'square', vol: 0.035 * v, lp: 3000, when: i * 0.14, pan: p })); },
  questTake: (v, p) => { [659, 880, 1319].forEach((f, i) => tone({ f, dur: 0.14, type: 'triangle', vol: 0.07 * v, when: i * 0.1, pan: p })); },
  // the carnival: a throw, a can going over, a balloon popping, a gnome popping up and being bopped, the strength
  // tester's thud and its bell, bumper cars bumping, tickets won, and a snatch of the organ's tune
  carnThrow: (v, p) => { nz({ f: 1800, q: 1, dur: 0.12, vol: 0.06 * v, pan: p }); },
  carnCan: (v, p) => { [820, 1240].forEach((f, i) => tone({ f: f + Math.random() * 60, fEnd: f * 0.7, dur: 0.12, type: 'square', vol: 0.05 * v, lp: 2600, when: i * 0.03, pan: p })); nz({ f: 3000, q: 2, dur: 0.08, vol: 0.05 * v, pan: p }); },
  carnPop: (v, p) => { nz({ f: 2400, q: 0.7, dur: 0.07, vol: 0.14 * v, pan: p }); tone({ f: 520, fEnd: 120, dur: 0.07, type: 'square', vol: 0.05 * v, pan: p }); },
  carnUp: (v, p) => { tone({ f: 500, fEnd: 900, dur: 0.09, type: 'sine', vol: 0.04 * v, pan: p }); },
  carnBop: (v, p) => { tone({ f: 260, fEnd: 110, dur: 0.12, type: 'triangle', vol: 0.1 * v, pan: p }); [1320, 1760].forEach((f, i) => tone({ f, dur: 0.06, type: 'sine', vol: 0.04 * v, when: 0.08 + i * 0.07, pan: p })); },
  carnThud: (v, p) => { tone({ f: 150, fEnd: 60, dur: 0.16, type: 'sine', vol: 0.14 * v, pan: p }); nz({ f: 400, q: 1, dur: 0.08, vol: 0.06 * v, pan: p }); },
  carnBell: (v, p) => { [2093, 2637, 4186].forEach(f => tone({ f, dur: 0.9, type: 'sine', vol: 0.06 * v, pan: p })); },
  carnBump: (v, p) => { tone({ f: 180, fEnd: 420, dur: 0.14, type: 'triangle', vol: 0.1 * v, pan: p }); nz({ f: 900, q: 1, dur: 0.06, vol: 0.05 * v, pan: p }); },
  carnWin: (v, p) => { [784, 988, 1175, 1568].forEach((f, i) => tone({ f, dur: 0.13, type: 'square', vol: 0.045 * v, lp: 3200, when: i * 0.08, pan: p })); },
  carnTune: (v, p) => { [523, 659, 784, 659, 698, 880, 784, 0, 659, 587, 523].forEach((f, i) => { if (f) { tone({ f, dur: 0.2, type: 'square', vol: 0.016 * v, lp: 1800, when: i * 0.22, pan: p }); tone({ f: f / 2, dur: 0.2, type: 'triangle', vol: 0.02 * v, when: i * 0.22, pan: p }); } }); },
  buddyZap: (v, p) => { tone({ f: 2400, fEnd: 900, dur: 0.25, type: 'sine', vol: 0.06 * v, pan: p }); nz({ f: 5000, q: 2, dur: 0.15, vol: 0.05 * v, pan: p }); },
});
