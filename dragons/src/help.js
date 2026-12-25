/* ===== Two small helps for all chapters (after acts.js): lending a hand to the friend who is still at it, and the sign that needs no reading, the stick that shows the way ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, acts = SPK.acts, two = SPK.two; if (!acts) return;
  /* kit.wave(dt): whoever is through already calls it in every step while it waits for its friend. Its big button pulses, and every press gives the friend six seconds of help: over there kit.hint is true
     (show the arrow and the right place, count near as hit, make the rest of this place easy). So nobody waits with nothing to do, and nobody on the easy way is held up by a brave one */
  let hintT = 0, waved = 0, on = 0, held = false, told = 0;
  Object.defineProperty(kit, 'hint', { get: () => hintT > 0 });
  const glow = kit.wave;   // (the older kit.wave(place) of story.js: the ring of light that runs out from a lamp. Chapters 4 and 6 use it)
  kit.wave = function (dt, text) {
    if (typeof dt !== 'number') { if (glow) glow(dt); return; } if (!kit.mate) return; if (on <= 0) { waved = 0; held = true; } on = 0.3; waved -= dt; told -= dt; if (told <= 0) { told = 14; kit.ui.say(text || 'Help your friend! Press!', 3200); } const ready = waved <= 0, press = !!SPK.fly.input.power;
    kit.ui.pulse('power', ready); if (ready && press && !held) { waved = 2.5; two.send({ t: 'hint' }); kit.sound.play('chime', { n: 3 }); kit.ui.pulse('power', false); } held = press;
  };
  /* kit.nudge('up' | 'down' | 'left' | 'right' | ''): the edge of the stick shines on that side, and its knob, when no thumb is on it, moves there. Always end with kit.nudge('') */
  const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }; let shown = '';
  kit.nudge = function (k) {
    k = WAY[k] ? k : ''; if (k === shown || typeof document === 'undefined' || !document.getElementById || !document.head) return; const e = document.getElementById('stick'); if (!e || !e.classList) return;
    if (!document.getElementById('stick-ways')) { const s = document.createElement('style'); s.id = 'stick-ways'; s.textContent = Object.keys(WAY).map(w => { const x = WAY[w][0], y = WAY[w][1]; return `#stick.go-${w} { opacity: 1; border-color: #ffc94d; box-shadow: ${x * 13}px ${y * 13}px 20px 3px rgba(255, 201, 77, .95), 0 0 0 2px rgba(13, 33, 49, .55); } #stick.rest.go-${w} i { background: #ffc94d; animation: go-${w} .87s ease-in-out infinite; } @keyframes go-${w} { 0%, 100% { transform: none; } 45%, 70% { transform: translate(${x * 36}px, ${y * 36}px); } }`; }).join(' '); document.head.appendChild(s); }
    if (shown) e.classList.remove('go-' + shown); if (k) e.classList.add('go-' + k); shown = k;
  };
  kit.near_ = () => acts.sparks.some(q => !q.got && (!q.when || q.when()) && Math.hypot(q.at[0] - kit.S.x, q.at[2] - kit.S.z) < 55);
  const step = acts.step, news = acts.news, begin = acts.begin, end = acts.end, alone = acts.alone, off = () => { if (on > 0) kit.ui.pulse('power', false); hintT = on = waved = told = 0; };
  acts.step = function (dt) { if (hintT > 0) hintT -= dt; if (on > 0 && (on -= dt) <= 0) kit.ui.pulse('power', false); return step.call(acts, dt); };
  acts.news = function (m) { if (m && m.t === 'hint') { if (hintT <= 0) kit.ui.say('Your friend helps you!', 2200); hintT = 6; kit.sound.play('chime', { n: 5 }); return true; } return news.call(acts, m); };
  acts.begin = function (n) { off(); kit.nudge(''); return begin.call(acts, n); };
  acts.end = function () { off(); kit.nudge(''); return end.call(acts); };
  acts.alone = function () { off(); return alone.call(acts); };
})();
