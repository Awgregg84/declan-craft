/* ===== Chapter 5: Left! Left! LEFT!   Night and storm. The mountain shakes itself, and five little ones sit on its ledges. One flies, the other shouts.
   The course for an ordinary child, in seconds (the two films, 16 and 19 seconds, are not counted):
     0  (part 1) you are flying along the mountain already; Button, a NightWing with a lantern, a little ahead of you. Quiet: only wind and rain, the stick moves you left and right
     4  the first rock, alone and slow. Button turns round in the air: "LEFT!" and a huge arrow.          8  "RIGHT!"          12  "LEFT!", two at a time
    19  first ledge: your dragon hovers, a little one hops on, and off you go. (quiet)
    24  "RIGHT!"          27  "UP!": a boulder as big as a hut breaks out of the wall and leaps across the way
    32  second ledge: a fat one. Your dragon sinks. "I had a big breakfast."
    36  Button shouts so much, flying backwards, that he hits a wall. "I found a wall."          40  "UP!"
    45  third ledge: this one sleeps. ROAR! It shoots up, turns over twice, lands the wrong way round, and flies the rest of the way backwards
    51  a gust: the acts of a5.js: (2) the thundercloud, (3) the free fall. Then back onto the way (4); the seconds go on as if there had been nothing in between
    51  "RIGHT!", a group of three          56  fourth ledge: this one sits down on your head. "I can see everything!" - "I can not see at all!"
    62  "LEFT!" and at once "RIGHT!"          69  fifth ledge: your back is full, so it holds on to your tail
    73  close to the wall: "LEFT! LEFT! LEEEFT!", each rock further over, until your wing nearly touches the stone
    78  (5) the gorge with the rock as big as a house (a5.js), then (6):
    78  the whole mountain comes down behind you, seen from in front: five screaming little ones and behind them a whole slope of boulders. FLAP! FLAP! FLAP!
    86  it swallows you. All brown, all quiet. "Cough!"          88  and out into the first light. Nothing but wind; the sun comes up over the bay; you glide. (quiet)
    98  the meadow: they tumble off your back in a heap, one by one; the sleepy one last, on top. "Are we there yet?"          Film: the mountain is not angry, it is cold
   How it works: the dragon flies along a way of its own, laid close to the rock; the stick moves it across that way and up, so nobody can get lost and every rock can be aimed.
   Whoever is hit tumbles and flies on, and is helped a little more each time, in the end the whole way. With two, one iPad (the one that opened the room) says how far the
   way has been flown; everything else (rocks, ledges) follows from that on both. A NightWing's iPad alone shows where the rocks will land, and its big button sends the shout across ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, ground, GIFTS, VOICE, WARM, GOLD, LAMPLIGHT } = kit, PI = Math.PI, rocks = SPK.rocks, page = typeof document === 'undefined' ? null : document;
  const GLOW = [1.0, 0.72, 0.42], EMBER = [1.0, 0.40, 0.14], can = n => typeof rocks[n] === 'function', VIOLET = [0.62, 0.30, 1.0], tmp = [0, 0, 0], tmp2 = [0, 0, 0], lerp = (a, b, t) => a + (b - a) * t;

  /* ================================================= the way =================================================
     a place every 10 steps, laid by hand along the steepest faces of three mountains (round the eastern one, through the canyon behind the middle one, round the one with the lamp, home) */
  const PLACES = [48, 59.7, -120, 53.3, 60.1, -128.5, 58.7, 61.3, -136.9, 64.2, 64.6, -145.3, 69.7, 71.3, -153.6, 75.3, 77, -161.9, 80.8, 77.8, -170.2, 86.1, 78.4, -178.7, 91.3, 79.4, -187.2, 96.6, 76.5, -195.7, 102.1, 72.1, -204.1, 108.3, 71.3, -211.9, 115.3, 73.2, -219.1, 123.3, 73.4, -225, 132.1, 73.7, -229.7, 141.5, 75, -233.1, 151.1, 75.8, -236.1, 160.6, 76.4, -239.2, 170.1, 77, -242.1, 180, 77.1, -243.5,
    189.9, 77.9, -242.2, 198.8, 79.7, -237.8, 205.8, 82.6, -230.6, 210.5, 85.4, -221.9, 213.5, 87.4, -212.3, 214.6, 87.2, -202.4, 213.6, 86.7, -192.5, 210.8, 86.5, -182.9, 206.5, 85.9, -173.9, 201, 84.5, -165.5, 194.5, 83.7, -158, 186.7, 84.6, -151.8, 177.4, 87, -148.2, 167.4, 88.3, -148.1, 158.2, 90.1, -151.6, 150.6, 89.5, -158.2, 144.4, 84.1, -166, 138.5, 79.7, -174.1, 132.4, 76.7, -182, 125.9, 76.1, -189.6,
    119.6, 77.1, -197.3, 114, 73, -205.6, 109.3, 70.2, -214.4, 105, 72.3, -223.5, 101, 77.1, -232.6, 97, 82.8, -241.8, 92.5, 87.7, -250.7, 87.2, 90.2, -259.2, 80.8, 89.4, -266.8, 73.3, 87.6, -273.4, 65, 85.9, -279.1, 56.6, 83.1, -284.5, 47.9, 81, -289.3, 38.5, 80.6, -292.7, 28.6, 81.2, -292.4, 20.3, 81.4, -287, 14.9, 81.5, -278.7, 11.9, 82.2, -269.2, 9.8, 85.7, -259.4, 7, 92.8, -249.8,
    2.2, 100.6, -241, -4.2, 96.8, -233.4, -11.8, 89, -226.9, -20.4, 84.7, -221.8, -29.8, 83.1, -218.5, -39.7, 83.1, -217.4, -49.7, 84.4, -218, -59.7, 85.7, -218.7, -69.8, 84.2, -220.4, -80.6, 83.6, -221.4, -91.6, 84.3, -218.5, -101.1, 84.1, -211.2, -106.3, 84.6, -200.1, -106.6, 86.5, -188.2, -103, 88.9, -177.7, -96.8, 91.4, -169, -90.2, 94.7, -161.1, -85.8, 94.1, -152.2, -81.3, 88.9, -143.2, -76.1, 79.4, -134.7,
    -70, 69, -126.8, -63.2, 62.3, -119.5, -55.8, 58.7, -112.7, -48.1, 57.6, -106.4, -40.3, 58.4, -100.2, -32.4, 56.9, -94.1, -24.6, 54, -87.7, -17.2, 52.9, -81, -10.2, 51.9, -73.9, -3.6, 47.5, -66.4, 2.5, 44.1, -58.4, 8.1, 42.8, -50.1, 13.3, 42.9, -41.6, 18.2, 42.5, -32.9];
  const N = PLACES.length / 3, END = (N - 1) * 10, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), crd = (a, b, c, d, t) => 0.5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t * t);
  /* the place u steps along the way: x y z, which way it goes (yaw) and how steeply (tilt) */
  const spot = () => ({ x: 0, y: 0, z: 0, yaw: 0, tilt: 0 });
  function way(u, o) {
    const q = clamp(u / 10, 0, N - 1.001), i = Math.floor(q), t = q - i, a = Math.max(0, i - 1) * 3, b = i * 3, c = (i + 1) * 3, d = Math.min(N - 1, i + 2) * 3, P = PLACES; o.x = cr(P[a], P[b], P[c], P[d], t); o.y = cr(P[a + 1], P[b + 1], P[c + 1], P[d + 1], t); o.z = cr(P[a + 2], P[b + 2], P[c + 2], P[d + 2], t);
    const dx = crd(P[a], P[b], P[c], P[d], t), dy = crd(P[a + 1], P[b + 1], P[c + 1], P[d + 1], t), dz = crd(P[a + 2], P[b + 2], P[c + 2], P[d + 2], t); o.yaw = Math.atan2(-dx, -dz); o.tilt = Math.atan2(dy, Math.hypot(dx, dz)); const over = u - END; if (over > 0) { o.x -= Math.sin(o.yaw) * over; o.z -= Math.cos(o.yaw) * over; } else if (u < 0) { o.x -= Math.sin(o.yaw) * u; o.z -= Math.cos(o.yaw) * u; } return o;
  }
  /* `side` steps to the right of the way, `up` above it */
  const W0 = spot(); function beside(u, side, up, o) { way(u, W0); o[0] = W0.x + Math.cos(W0.yaw) * side; o[1] = W0.y + up; o[2] = W0.z - Math.sin(W0.yaw) * side; return o; }

  /* ================================================= what happens on it =================================================
     the rocks. u: where on the way they cross it; go: which way out; secs: how long before that Button shouts; at: [how far to the right, a little earlier (-) or later, how big] for each stone; from: which side the mountain is on */
  const BEATS = [
    { u: 94, go: 'left', secs: 3.7, from: 1, at: [[1.5, 0, 3]] },
    { u: 148, go: 'right', secs: 3.4, from: 1, at: [[-1.5, 0, 3]] },
    { u: 202, go: 'left', secs: 3.2, from: 1, at: [[0.5, 0, 3], [8, 0.18, 2.4]] },
    { u: 296, go: 'right', secs: 3.0, from: 1, at: [[-0.5, 0, 3.4], [-8, 0.15, 2.6]] },
    { u: 341, go: 'up', secs: 3.0, from: 1, at: [[0, 0, 5]] },
    { u: 470, go: 'up', secs: 2.8, from: -1, at: [[0, 0, 5]] },
    { u: 552, go: 'right', secs: 2.8, from: -1, at: [[-0.5, 0, 3], [-8, 0.2, 3], [-3.5, 0.5, 2]] },
    { u: 612, go: 'left', secs: 2.7, from: 1, at: [[0.5, 0, 3.4], [8, 0.15, 3], [4, 0.45, 2]] },
    { u: 648, go: 'right', secs: 2.4, from: -1, at: [[-0.5, 0, 3], [-8, 0.2, 3], [-4, 0.5, 2]] },
    { u: 704, go: 'left', secs: 2.5, from: 1, at: [[3.5, 0, 3.2]], to: -5.5, first: 1 },
    { u: 720, go: 'left', secs: 2.6, from: 1, at: [[-1.5, 0, 3.2]], to: -9.5, more: 1 },
    { u: 736, go: 'left', secs: 2.6, from: 1, at: [[-6, 0, 3.4], [2, 0.1, 2.6]], to: -13, more: 2 },
  ];
  /* The brave way adds to them, only on the iPad of the brave child. late: how long before the rock the shout comes; more stones; split: the stone bursts in the air into two (the shout tells the side that stays free);
     go2: up AND to a side; not: the shout says where NOT to fly */
  const BRAVE = [{ late: 2.1 }, { late: 1.9 }, { late: 1.8, split: [0.5, 8] }, { late: 1.8, split: [-0.5, -8] }, { late: 1.8 }, { late: 2.0, go2: 'left', at: [[1.5, 0, 3], [9, 0.1, 2.6]] }, { late: 2.1, not: 'left' }, { late: 1.8, split: [0.5, 8] }, { late: 2.0, not: 'left' }, { late: 1.7 }, { late: 1.5 }, { late: 1.5 }], extra = b => (kit.brave ? BRAVE[BEATS.indexOf(b)] || null : null);
  /* the ledges. side: which side of the way (1 right). The little ones: who, how big, and where on your back each one sits (see seat) */
  const LEDGES = [{ u: 250, side: 1 }, { u: 368, side: 1 }, { u: 492, side: -1 }, { u: 570, side: -1 }, { u: 668, side: -1 }];
  const LITTLE = [{ tribe: 'sand', size: 0.36, seat: 'neck' }, { tribe: 'mud', size: 0.47, seat: 'middle', fat: 1 }, { tribe: 'rain', size: 0.37, seat: 'hips', sleepy: 1 }, { tribe: 'sea', size: 0.33, seat: 'head' }, { tribe: 'sky', size: 0.29, seat: 'tail' }];
  const SLIDE = 752, DAWN = 868, BONK = 386, REACH = 9.5;   // (where the mountain comes down, where you come out of the dust, where Button finds a wall; and how far the stick takes you to the side)
  const speedAt = u => (u < 250 ? 13.5 : u < 368 ? 14 : u < 492 ? 14.6 : u < SLIDE ? 15 : u < DAWN - 12 ? 13.6 : 7);
  const WORD = { left: 'LEFT!', right: 'RIGHT!', up: 'UP!', down: 'DOWN!' }, LONG = ['LEFT!', 'LEFT! LEFT!', 'LEFT! LEFT! LEEEFT!'];

  /* ================================================= what is going on just now ================================================= */
  const R = { on: false, u: 0, v: 0, next: 0, beat: 0, side: 0, vs: 0, high: 0, vh: 0, fore: 0, idle: 9, hurt: 9, safe: 0, help: 0, row: 0, hits: 0, cam: 0, front: 0, perch: 0, duck: 0, dip: 0, turn: 0, pile: 0, push: 0, lift: 0, close: 0, whirl: false, gone: false, told: 0, far: { u: 0, v: 0, t: -9 } };
  const LIFT = 500, BACK_AT = 508;   // (here a gust carries you up into the thundercloud)
  let falls = [], kids = [], ledges = [], button = null, crumb = null, crack = null, gap = 0, effort = 0, tapped = false, waked = false, asked = 0, called = null, filmOver = false, friendOver = false, shout = null, lastSaid = '', quietTill = 0, oldLook = null, swapped = 0, ended = false;
  const W = spot(), V = spot(), Q = spot();

  /* ---------- who does what ---------- */
  const partner = () => (R.gone ? null : kit.mate), night = t => t === 'night', lead = () => !partner() || two.host;   // (lead: this iPad says how far the way has been flown)
  const iSee = () => night(S.tribe), theySee = () => !!partner() && night(partner().tribe), iCarry = () => !partner() || !(iSee() && !theySee()), theyCarry = () => !!partner() && !(theySee() && !iSee()), iShout = () => iSee() && theyCarry();
  /* on whose back little one k goes */
  const whose = k => (!partner() || !theyCarry() ? 'me' : !iCarry() ? 'mate' : (k % 2 === 0) === two.host ? 'me' : 'mate');

  /* ---------- talking. Never the same twice in a row, and nothing long just before a shout ---------- */
  const calm = secs => S.t + secs < quietTill;   // (is it quiet for that long?)
  function tell(t, ms) { if (t === lastSaid) return; lastSaid = t; kit.ui.say(t, ms || 3000); }
  function talk(who, t, secs) { if (t === lastSaid) return; lastSaid = t; SPK.scene.say(who, t, secs || 2.6); }
  const list = (...a) => { let i = Math.floor(Math.random() * a.length); return () => a[i++ % a.length]; }, PHEW = list('Phew! That was close!', 'Good flying!', 'Not one scratch!', 'Ha! It missed us!', 'My wings are shaking!'), OUCH = list('Hold on tight!', 'Whoops! Shake it off!', 'Bonk! Fly on!', 'Nobody fell off!');

  /* ================================================= the huge arrow, and the word on the big button ================================================= */
  let big = null, bigFor = 0, plate = '';
  function arrowBox() {
    if (big || !page || !page.getElementById) return big; const play = page.getElementById('play'); if (!play) return null; const st = page.createElement('style'); st.textContent = `
#m5a { position: absolute; width: min(36vmin, 330px); height: min(36vmin, 330px); pointer-events: none; opacity: 0; transition: opacity .16s; z-index: 1; } #m5a.on { opacity: 1; } #m5a svg { width: 100%; height: 100%; display: block; overflow: visible; filter: drop-shadow(0 5px 12px rgba(0, 0, 0, .45)); } #m5a b { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: min(6.600vmin, 58px); line-height: 1; font-weight: 900; color: #3c1f00; letter-spacing: .01em; }
#m5a.left { left: 2.500%; top: 13%; } #m5a.right { right: 2.500%; top: 13%; } #m5a.up, #m5a.down { left: 7%; top: 13%; } #m5a.left b { left: 57%; } #m5a.right b { left: 43%; } #m5a.up b { top: 62%; } #m5a.down b { top: 38%; }
#m5a.left.on div { animation: m5l .34s ease-in-out infinite alternate; } #m5a.right.on div { animation: m5r .34s ease-in-out infinite alternate; } #m5a.up.on div { animation: m5u .34s ease-in-out infinite alternate; } #m5a.down.on div { animation: m5u .34s ease-in-out infinite alternate-reverse; } #m5a.more { width: min(43vmin, 400px); height: min(43vmin, 400px); }
@keyframes m5l { from { transform: translateX(9%) scale(.96); } to { transform: translateX(-3%) scale(1.05); } } @keyframes m5r { from { transform: translateX(-9%) scale(.96); } to { transform: translateX(3%) scale(1.05); } } @keyframes m5u { from { transform: translateY(9%) scale(.96); } to { transform: translateY(-3%) scale(1.05); } }
#marks .m5k { width: 46px; height: 46px; border-radius: 50%; overflow: hidden; background: rgba(255, 255, 255, .28); opacity: .42; transition: transform .45s cubic-bezier(.3, 2.2, .5, 1), opacity .3s, background .3s; } #marks .m5k.on { opacity: 1; background: #fff3d6; transform: scale(1.14); } #marks .m5k svg { width: 100%; height: 100%; stroke: none; fill: #000; transform: none; transition: none; }
#power svg.m5 { width: 74%; height: 74%; display: block; fill: #ffd04a; stroke: #3c1f00; stroke-width: 5; stroke-linejoin: round; }
@media (max-width: 760px) { #m5a.left, #m5a.right { top: 26%; } } @media (prefers-reduced-motion: reduce) { #m5a div { animation: none !important; } }`; page.head.appendChild(st);
    big = page.createElement('div'); big.id = 'm5a'; big.innerHTML = '<div style="width:100%;height:100%"><svg viewBox="0 0 120 120"><path fill="#ffc62e" stroke="#4a2600" stroke-width="5" stroke-linejoin="round"/><path class="no" d="M18 18 L102 102 M102 18 L18 102" fill="none" stroke="#e0261c" stroke-width="13" stroke-linecap="round" style="display:none"/></svg><b></b></div>'; play.insertBefore(big, play.firstChild); return big;
  }
  /* the five little ones at the top of the picture: pale while they still sit on the mountain */
  let marked = -9; function marks(n) {
    if (marked === n) return; marked = n; const m = page && page.getElementById && page.getElementById('marks'); if (!m) return; arrowBox(); if (n < 0) { if (m.dataset.kind === 'm5') { m.dataset.kind = ''; m.innerHTML = ''; m.hidden = true; } return; }
    if (m.dataset.kind !== 'm5') { m.dataset.kind = 'm5'; m.innerHTML = LITTLE.map(l => '<i class="m5k">' + (SPK.scene.face ? SPK.scene.face(l.tribe, true) : '') + '</i>').join(''); } m.hidden = false; for (let i = 0; i < m.children.length; i++) m.children[i].classList.toggle('on', i < n);
  }
  const SHAPE = { left: 'M5 60 L55 12 V36 H115 V84 H55 V108Z', right: 'M115 60 L65 12 V36 H5 V84 H65 V108Z', up: 'M60 5 L108 55 H84 V115 H36 V55 H12Z', down: 'M60 115 L108 65 H84 V5 H36 V65 H12Z' };
  function show(go, secs, size, tilt_, no_) { const b = arrowBox(); bigFor = secs; if (!b) return; if (b.className.split(' ')[0] !== go) { b.querySelector('path').setAttribute('d', SHAPE[go]); b.querySelector('b').textContent = WORD[go]; } b.className = go + ' on' + (size ? ' more' : ''); const p = b.querySelector('path'), t = tilt_ === 'left' ? 'rotate(-42 60 60)' : tilt_ === 'right' ? 'rotate(42 60 60)' : ''; if (t) p.setAttribute('transform', t); else p.removeAttribute('transform'); if (tilt_) b.querySelector('b').textContent = 'UP!'; const x = b.querySelector('.no'); if (x) x.style.display = no_ ? '' : 'none'; }
  function hideArrow() { bigFor = 0; if (big) big.classList.remove('on'); }
  /* the big button: for a NightWing with a friend it is an arrow while a rock is coming, else what it always is */
  let usual = null; function label(go) { if (plate === go) return; const b = page && page.getElementById && page.getElementById('power'); if (b && !plate) usual = b.innerHTML; plate = go; if (!b) return; if (go) b.innerHTML = '<svg class="m5" viewBox="0 0 120 120"><path d="' + SHAPE[go] + '"/></svg>'; else if (usual !== null) { b.innerHTML = usual; usual = null; } }
  /* somebody shouts which way to fly. by: where the shout comes from */
  function call(b, at, name) {
    const go = b.go, n = b.more || 0; const e = b.secs ? extra(b) : null, not = e && e.not, t2 = e && e.go2; called = { go, go2: t2, till: b.when }; show(not || go, clamp(b.when - S.t, 1.1, 4), n, t2, !!not); sound.play(go, { at, n, loud: 1 }); const t = not ? 'NOT ' + not + '!' : t2 ? 'UP and ' + t2 + '!' : b.first || b.more ? LONG[n] : WORD[go]; if (n !== 1) { if (SPK.scene.hush) SPK.scene.hush(); SPK.scene.voice.say(t, name); } lastSaid = t;
  }

  /* ================================================= rocks ================================================= */
  /* how many seconds until the way has been flown as far as `to`, with the stop at a ledge counted in */
  function eta(to) { let u = R.u, v = R.v, t = 0; while (u < to && t < 9) { v += (wish(u) - v) * 0.2; u += v * 0.1; t += 0.1; } return t; }
  const wish = u => { const l = LEDGES[R.next], top = speedAt(u); return l && l.u > u - 1 ? Math.min(top, Math.sqrt(Math.max(0, 11 * (l.u - u))) + 0.4) : top; };
  const HIGH = 46;
  function release(b) {
    b.when = S.t + b.secs; b.judged = b.hit = b.sent = b.theirs = false; b.best = 99; way(b.u, Q); const c = Math.cos(Q.yaw), s = -Math.sin(Q.yaw), f = [-Math.sin(Q.yaw), -Math.cos(Q.yaw)];
    const E = extra(b), at = E && E.at ? b.at.concat(E.at.map(q => q.concat(1))) : b.at;
    if (E && E.split && b.go !== 'up') { b.split = b.when - 1.0; b.half = E.split; const T = b.secs, top = Q.y + HIGH, g = ground(Q.x, Q.z), k = Math.sqrt(HIGH / Math.max(HIGH + 4, top - g)); falls.push({ b, r: drop({ from: [Q.x, top, Q.z], to: [Q.x, g, Q.z], secs: T / k, size: 4, kind: 'stone', meet: T }), wait: 0, o: null, x: Q.x, y: Q.y, z: Q.z, whole: true }); falls.b = b; if (!b.more) quietTill = 0; return; }
    b.split = 0; for (const [side, late, size, plain_] of at) {
      const x = Q.x + c * side, z = Q.z + s * side, T = b.secs + late; let from, to, secs;
      if (b.go === 'up' && !plain_) {   // a boulder as big as a hut: it breaks out of the wall and leaps across the way
        let w = 9; while (w < 30 && ground(Q.x + c * w * b.from, Q.z + s * w * b.from) < Q.y + 2) w += 0.5; const e = w + 1.5, l = e + 34, k = e / l, d = b.from; from = [Q.x + c * e * d, Q.y + 1.2, Q.z + s * e * d]; to = [Q.x - c * 34 * d, 0, Q.z - s * 34 * d]; to[1] = Math.min(ground(to[0], to[2]) + 2, Q.y - 12); secs = 1.5 / k; b.wall = [from[0], from[1], from[2]]; falls.push({ b, r: null, wait: T - 1.5, o: { from, to, secs, size, kind: 'stone', meet: 1.5 }, x: from[0], y: from[1], z: from[2] }); continue;
      }
      /* the others fall from high up on the mountain, nearly straight down, through your way and down to the ground. (How far they still have to go when they cross it follows from the rocks' own simple curve) */
      const top = Q.y + HIGH, g = ground(x, z), k = Math.sqrt(HIGH / Math.max(HIGH + 4, top - g)), back = b.from * 12; from = [x + c * back + f[0] * 5, top, z + s * back + f[1] * 5]; to = [from[0] + (x - from[0]) / k, 0, from[2] + (z - from[2]) / k]; to[1] = ground(to[0], to[2]); secs = T / Math.sqrt(HIGH / Math.max(HIGH + 4, top - to[1])); falls.push({ b, r: drop({ from, to, secs, size, kind: 'stone', meet: T }), wait: 0, o: null, x, y: Q.y, z });
    }
    falls.b = b; if (b.go === 'up') { if (can('dust')) rocks.dust(b.wall, 2); sound.play('rumble', { at: b.wall, loud: 0.9 }); } if (!b.more) quietTill = 0;
  }
  /* it bursts high above you, and its two halves come down where the shout said they would */
  function burst(f) {
    const b = f.b, r = f.r, y = r.at[1]; b.split = 0; way(b.u, Q); const c = Math.cos(Q.yaw), s = -Math.sin(Q.yaw); f.r = null; f.gone = true; fx.burst('star', r.at, { size: 1.6, n: 10 }); if (can('smash')) rocks.smash(r); r.done = true; sound.play('crash', { at: r.at }); fly.cam.shake = Math.max(fly.cam.shake, 0.4); const T = Math.max(0.35, b.when - S.t);
    for (const side of b.half) { const x = Q.x + c * side, z = Q.z + s * side, g = ground(x, z), h = Math.max(y - Q.y - 1, 2), k = Math.sqrt(h / Math.max(h + 2, y - g)); falls.push({ b, r: drop({ from: [r.at[0] + (x - r.at[0]) * 0.25, y, r.at[2] + (z - r.at[2]) * 0.25], to: [x + (x - r.at[0]) * 0.75 * (1 / k - 1), g, z + (z - r.at[2]) * 0.75 * (1 / k - 1)], secs: T / k, size: 3, kind: 'stone', meet: T }), wait: 0, o: null, x, y: Q.y, z }); }
  }
  function drop(o) { o.land = landed; return rocks.fall(o); }
  function landed(r) { const d = Math.hypot(r.at[0] - S.x, r.at[1] - S.y, r.at[2] - S.z); if (d < 60) fly.cam.shake = Math.max(fly.cam.shake, 0.55 * sst(60, 14, d)); }
  /* the way out: how far to the right (for up: 0) one has to be */
  const out = b => (b.go === 'up' && extra(b) && extra(b).go2 ? (extra(b).go2 === 'left' ? -7.5 : 7.5) : b.to !== undefined ? b.to : b.go === 'left' ? -7.5 : b.go === 'right' ? 7.5 : 0);
  function stepRocks(dt) {
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i], b = f.b; if (f.gone) { falls.splice(i, 1); continue; } if (f.whole && b.split && S.t > b.split) { burst(f); continue; } if (!f.r) { f.wait -= dt; if (Math.random() < dt * 9) { tmp[0] = f.x; tmp[1] = f.y; tmp[2] = f.z; fx.burst('dust', tmp, { size: 0.8, n: 3 }); } if (f.wait > 0) continue; f.r = drop(f.o); tmp[0] = f.x; tmp[1] = f.y; tmp[2] = f.z; if (can('dust')) rocks.dust(tmp, 2.4); else fx.burst('dust', tmp, { size: 2.4 }); sound.play('rockfall', { at: tmp }); fly.cam.shake = Math.max(fly.cam.shake, 0.4); }
      const r = f.r; if (r.done) { falls.splice(i, 1); continue; }
      /* gravel comes first: a trickle of pebbles and dust, exactly where the rock will cross your way. So everybody can see the place, two seconds before */
      if (rocks.chip && b.go !== 'up' && S.t > b.when - 2.7 && S.t < b.when - 0.3 && (f.drip = (f.drip || 0) - dt) < 0) { f.drip = 0.085; f.n = (f.n || 0) + 1; const w = r.r * 1.5, x = f.x + (Math.random() - 0.5) * w, z = f.z + (Math.random() - 0.5) * w, y = f.y + 15 + 7 * Math.random(); rocks.chip(x, y, z, 0, -8 - 5 * Math.random(), 0, 0.16 + 0.30 * Math.random(), 1.7, 0.4); if (f.n % 3 === 0) rocks.puff(x, y, z, 0, -11, 0, 1.1, 0.55, 1.7, 0.45, 0.5); }
      /* does it touch you? A dragon is a sausage, seven steps long */
      const dx = r.at[0] - S.x, dy = r.at[1] - S.y - 1.7, dz = r.at[2] - S.z, a = clamp(-dx * Math.sin(S.yaw) - dz * Math.cos(S.yaw), -3.4, 3.2), ex = dx + Math.sin(S.yaw) * a, ez = dz + Math.cos(S.yaw) * a, rad = r.r || 0.32 + 0.66 * (r.size || 2), d = Math.hypot(ex, dy * 0.92, ez) - rad; if (d < b.best) b.best = d;
      if (d < 1.0 && R.hurt > 3.6 && R.safe <= 0 && R.on) { if (R.help >= 3) save(r); else hit(b, r); }
    }
    /* what became of it */
    for (let i = R.beat - 1; i >= 0 && i > R.beat - 5; i--) { const b = BEATS[i]; if (b.judged || !b.when || S.t < b.when + 0.45) continue; b.judged = true; if (b.hit) continue; if (kit.brave && SPK.a5 && b.best > 0 && b.best < 3.2) { tmp[0] = S.x; tmp[1] = S.y + 2; tmp[2] = S.z; SPK.a5.snd.zing(tmp); fx.burst('spark', tmp, { size: 1.5, n: 10 }); if (++R.shave % 3 === 1) talk({ name: 'Pip', tribe: 'sand', baby: 1 }, 'So close! Again!', 1.4); } R.row++; if (R.idle < 1.6) R.help = Math.max(0, R.help - 0.6); if (b.best < 7.5) { R.duck = 1; sound.play('gust', { loud: 0.8 }); fly.cam.shake = Math.max(fly.cam.shake, 0.3); } for (const k of kids) if (k.at === 'back') { k.joy = 0.9 + 0.2 * k.i; if ((k.i + i) % 2 === 0) k.peek = 1.9; if (k.fat && k.on === 'me') R.dip = Math.max(R.dip, 1.3); } if (b.sent && partner() && !b.theirs) { const n = partner().n; tmp[0] = n.x; tmp[1] = n.y + 3; tmp[2] = n.z; fx.burst('heart', tmp, { size: 1.3, n: 7 }); sound.play('chime', { n: i % 5, at: tmp }); } if (b.go === 'left' && b.more === 2) { sound.play('chime', { n: 2 }); talk(button ? 'Button' : '', 'Phew! That was a LOT of left!', 2.4); } else if (b.best < 9 && i % 2 === 1 && waiting() > 3.4) talk(button ? 'Button' : '', PHEW(), 1.8); }
  }
  const yell = b => { button.to = 1; button.yell = 1.1; call(b, button.at, 'Button'); b.said = true; };
  const waiting = () => { const b = BEATS[R.beat]; return b ? eta(b.u) - b.secs : 9; };   // (seconds until the next shout)
  /* hit: a tumble, stars, and the little ones fly up from your back, hang in the air, and plop down again */
  function hit(b, r) {
    R.hurt = 0; R.row = 0; R.hits++; R.help = kit.brave ? 0 : Math.min(3, R.help + 1); b.hit = true; const a = turnTo(S.yaw, Math.atan2(-(r.at[0] - S.x), -(r.at[2] - S.z))); R.spin = a > 0 ? 1 : -1; tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; fx.burst('star', tmp, { size: 1.5, n: 12 }); fx.burst('dust', tmp, { size: 1.4 }); sound.play('tumble'); sound.play('crash', { at: tmp, loud: 0.6 }); fly.cam.shake = 0.9; hideArrow(); let n = 0; for (const k of kids) if (k.on === 'me' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } if (n) sound.play('squeak', { n: 2 }); tell(OUCH(), 1900); two.send({ t: 'hit', b: BEATS.indexOf(b) });
  }
  /* after three hits nobody is hit any more: Button (or a tiny sneeze of fire from your back) bursts the rock in time */
  function save(r) { R.safe = 1.2; const by = button ? button.p : S; tmp[0] = by.x; tmp[1] = by.y + 2; tmp[2] = by.z; if (can('smash')) rocks.smash(r); else fx.burst('spark', r.at, { size: 2, n: 14 }); fx.stream('fire', tmp, [0, 1, 0], [r.at[0], r.at[1], r.at[2]], 0.03, 1); sound.play('crash', { at: r.at }); if (button) talk('Button', 'I got it!', 1.4); r.done = true; }

  /* what each tribe can do to a rock. Fun, never needed */
  let doing = 0; function gifts(dt) {
    S.aim = null; S.near = false; if (doing > 0) doing -= dt; const kind = GIFTS[S.tribe][0]; if (iShout() && partner()) return; let best = null, bd = 34; for (const f of falls) { const r = f.r; if (!r || r.done) continue; const dx = r.at[0] - S.x, dy = r.at[1] - S.y, dz = r.at[2] - S.z, d = Math.hypot(dx, dy, dz), ahead = -dx * Math.sin(S.yaw) - dz * Math.cos(S.yaw); if (ahead > 1 && d < bd) { bd = d; best = r; } }
    if (S.breath <= 0 || S.tribe === 'sea') return; if (!best) return; S.aim = best.at; if (doing > 0 || S.breath < 0.6) return;
    if (S.tribe === 'mud' && can('catch') && bd < 17) { doing = 1.6; const r = best; rocks.catch(r, () => dragon.spot(SPK.me, 'claws', CLAWS), { under: true }); r.done = true; sound.play('catchrock', { at: r.at }); talk('', 'Got it! And away with it!', 1.6); held.push({ r, t: 0 }); }
    else if (S.tribe === 'ice' && can('freeze')) { doing = 0.5; rocks.freeze(best, { hang: 1.6 }); best.done = true; } else if (kind !== 'flash' && can('smash') && best.size < 2.9) { doing = 0.25; rocks.smash(best); best.done = true; } else if (kind !== 'flash') { doing = 0.3; fx.burst('spark', best.at, { size: 1.5, n: 7 }); if (can('dust')) sound.play('crash', { at: best.at, loud: 0.25, n: 1 }); }
  }
  const CLAWS = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, held = []; function stepHeld(dt) { for (let i = held.length - 1; i >= 0; i--) { const h = held[i]; h.t += dt; if (h.t < 0.75) continue; held.splice(i, 1); if (can('toss')) { const s = R.side < 0 ? -1 : 1; rocks.toss(h.r, [Math.cos(S.yaw) * 20 * s - Math.sin(S.yaw) * 26, 9, -Math.sin(S.yaw) * 20 * s - Math.cos(S.yaw) * 26]); } sound.play('gust'); } }

  /* ================================================= flying along the way =================================================
     fly.js has just moved the dragon as in free flight. Here it is put onto the way instead; its wing beats, its breath and its hiding stay as they are */
  function ride(dt, hover) {
    const I = fly.input, ix = Math.sign(I.x) * Math.pow(Math.abs(clamp(I.x, -1, 1)), 1.3), iy = clamp(I.y, -1, 1), push = Math.abs(I.x) > 0.15 || Math.abs(I.y) > 0.15; R.idle = push ? 0 : R.idle + dt; R.hurt += dt; R.safe = Math.max(0, R.safe - dt); R.duck = Math.max(0, R.duck - dt * 1.4); R.dip = ease(R.dip, 0, 1.7, dt);
    const m = partner(), front = R.front > 0.5; let to = ix * 15.5, wide = REACH, up = iy > 0 ? iy * 11.5 : iy * 3;
    /* let go, and it drifts back to the middle, slowly */
    const b = coming(), way_ = b ? out(b) : 0, safe = way_ < 0 ? R.side < way_ * 0.75 : way_ > 0 ? R.side > way_ * 0.75 : false; if (!push && R.idle > 1.1) to = safe ? 0 : clamp(-R.side * 0.6, -2.4, 2.4); if (b && b.go === 'up' && iy <= 0 && R.high > 3.5) up = Math.max(up, R.high);   // (whoever is out of the way already stays there until the rock has passed, even with the thumb off the glass)
    if (hover || kit.phase_ !== 'ride') S.whirl = 0; else if (S.whirl) R.whirl = true; else if (R.whirl) { R.whirl = false; let n = 0; for (const k of kids) if (k.on === 'me' && k.at === 'back') { k.joy = 1; k.peek = 2; n++; } if (n) sound.play('squeak', { n: 3 }); }   // (a roll with all of them on your back: again!)
    if (b && b.to !== undefined) wide = 13.5; if (b && R.help > 0 && !hover) { const k = R.help / 3, d = out(b) - R.side, need = b.go === 'left' ? d < 0 : b.go === 'right' ? d > 0 : false; if (need) to += clamp(d * 1.9, -13, 13) * k; if (b.go === 'up') up = Math.max(up, 10.5 * k); }   // (helped after a hit: a little, more, all the way)
    if (hover) { to = (hover.side - R.side) * 1.5; up = hover.high; } else if (front) { to = ((m ? (two.host ? 6.5 : -6.5) : 0) + ix * (kit.brave ? -7.5 : -4) - R.side) * 1.6; up = 1 + 1.5 * Math.sin(S.t * 1.7); }
    /* two dragons do not fly through each other */
    let near = 0; if (m && m.n.seen && !hover) { const dx = S.x - m.n.x, dz = S.z - m.n.z, d = Math.hypot(dx, dz, (S.y - m.n.y) * 1.5); if (d < 10) near = (10 - d) / 10 * (two.host ? 1 : -1); }
    R.vs = ease(R.vs, to, 5.5, dt); R.side += R.vs * dt; if (Math.abs(R.side) > wide) { const e = Math.sign(R.side) * wide; R.side = ease(R.side, e, 7, dt); if (R.vs * e > 0) R.vs *= Math.exp(-6 * dt); }
    const h0 = R.high; R.high = ease(R.high, up + near * 5, up > R.high ? 2.9 : 1.15, dt);   // (up quickly, down slowly: whoever lets go a little too early is still high enough)
    R.vh = (R.high - h0) / Math.max(dt, 0.001);
    const fore0 = R.fore; R.fore = ease(R.fore, (hover ? hover.fore : front ? 0 : I.flap ? 8 : I.slow && S.tribe !== 'rain' ? -5 : 0) + (front ? (effort - 0.5) * 7 : 0), 1.5, dt);
    way(R.u + R.fore, W); way(R.u + R.fore + 7, V); const bend = -turnTo(W.yaw, V.yaw), tum = R.hurt < 1.5 ? 1 - sst(0.2, 1.5, R.hurt) : 0; let y = W.y + R.high - R.dip + 0.35 * Math.sin(S.t * 1.3); S.x = W.x + Math.cos(W.yaw) * R.side; S.z = W.z - Math.sin(W.yaw) * R.side; y += 1.6 * Math.sin(Math.min(1, R.hurt / 1.1) * PI) * (R.hurt < 1.1 ? -1 : 0); S.y = Math.max(y, ground(S.x, S.z) + 3.2);
    R.turn = ease(R.turn, clamp(R.vs / 12, -1.2, 1.2) * (hover ? 0.4 : 1) + bend * 1.5, 5, dt); S.turn = clamp(R.turn, -1.2, 1.2); S.yaw = W.yaw + bend * -0.35 - clamp(R.vs * 0.036, -0.6, 0.6) + (hover ? hover.turn : 0) * R.perch; S.roll = -R.turn * 0.74 * (1 - 0.6 * R.perch) + (R.spin || 1) * PI * 2 * (R.hurt < 1.25 ? sst(0, 1.25, R.hurt) : 0) + tum * 0.3 * Math.sin(S.t * 19);
    S.pitch = clamp(W.tilt * 0.85 + R.vh * 0.05, -0.8, 0.8) * (1 - R.perch) + tum * 0.3 * Math.sin(S.t * 13); S.speed = Math.max(3, R.v + (R.fore - fore0) / Math.max(dt, 0.004)); S.lift = 0; S.brake = 0; S.hang = false; S.windy = 0; S.legs = 1; if (!hover && !front) S.fold = ease(S.fold, 0.42 * sst(-9.5, -12.5, R.side), 7, dt); S.slow = ease(S.slow, hover ? 0.85 : 0, 3, dt); if (hover) { S.glide = ease(S.glide, 0, 4, dt); S.fold = ease(S.fold, 0, 4, dt); S.flap = (S.flap + dt * 0.35) % 1; } fly.shape();
  }
  /* With two, both fly at the same place of the way, and each iPad shows the friend a little further ahead than it is: so everybody has the friend (and the little ones on its back) in front of the camera, and nobody has it in the way */
  const G0 = spot(), G1 = spot(), G2 = spot(); let ghost = null; function forward(dt) {
    R.push = ease(R.push, kit.phase_ === 'ride' || kit.phase_ === 'dawn' || (kit.phase_ === 'gulp' && R.front > 1.3) ? 1 : kit.phase_ === 'perch' && whose(Math.min(R.next, 4)) === 'me' ? 1.9 : 0, 2, dt); const g = R.gone ? null : two.mate; if (g === ghost) return; if (ghost) delete ghost.show; ghost = g; if (!g || !two.Ghost) return;
    g.show = function (here) {
      const n = two.Ghost.prototype.show.call(g, here); if (!n.seen || !R.on || R.push < 0.01) return n; way(R.u, G0); const c = Math.cos(G0.yaw), s = -Math.sin(G0.yaw), dx = n.x - G0.x, dz = n.z - G0.z, side = dx * c + dz * s, along = dx * s - dz * c; if (Math.abs(along) > 30 || Math.abs(side) > 30) return n;
      way(R.u + along, G1); way(R.u + along + 10 * R.push, G2); const p1 = Math.min(1, R.push), side2 = side + (two.host ? 2.2 : -2.2) * p1; n.x = G2.x + Math.cos(G2.yaw) * side2; n.z = G2.z - Math.sin(G2.yaw) * side2; n.y += G2.y - G1.y + 2.6 * p1;   // (a little higher and to the side, so that your own dragon does not hide it)
      n.yaw += turnTo(G1.yaw, G2.yaw); return n;
    };
  }
  /* the rock you should mind now */
  function coming() { let b = null; for (let i = Math.max(0, R.beat - 4); i < R.beat; i++) { const x = BEATS[i]; if (!x.judged && x.when && S.t < x.when + 0.15) { b = x; break; } } return b; }

  /* how far the way has been flown. One iPad says it, the other follows */
  function onward(dt, still) {
    let to = still ? 0 : wish(R.u); if (R.hurt < 1.1) to *= 0.6; if (lead()) { R.v = ease(R.v, to, to < R.v ? 5 : 2, dt); R.u += R.v * dt; return; }
    const q = R.far, age = S.t - q.t; if (age > 1.6) { R.v = ease(R.v, to, 2, dt); R.u += R.v * dt; return; } const off = q.u + q.v * (age + 0.06) - R.u; if (off > 70) { R.u = q.u; return; } R.v = ease(R.v, off < -8 ? 0 : q.v, 6, dt); R.u += Math.max(0, R.v * dt + clamp(off, -30, 30) * (1 - Math.exp(-3 * dt)));
  }

  /* ================================================= Button ================================================= */
  function hire() { if (button || iSee() || theySee()) return; way(R.u + 16, Q); const p = kit.pilot(Q.x, Q.y + 3, Q.z, Q.yaw); button = { d: kit.add({ tribe: 'night', light: 1 }), p, side: 3, vs: 0, high: 3, face: 0, to: 0, yell: 0, t: 0, bonk: 0, fore: 30, at: [0, 0, 0], lamp: kit.thing('lantern', [Q.x, Q.y, Q.z], { dir: [0, -1, 0], glow: 1 }), dir: [0, -1, 0] }; }
  function stepButton(dt) {
    const o = button; if (!o) return; const p = o.p, d = o.d, q = d.pose; o.t += dt; o.yell = Math.max(0, o.yell - dt); const b = coming(), front = R.front > 0.5 && R.front < 1.3, calm_ = R.front >= 1.3; let want = b ? (b.go === 'up' ? 0 : out(b) * 0.9) : 4.5 * Math.sin(o.t * 0.7), high = b && b.go === 'up' ? 10 : 3.4 + Math.sin(o.t * 1.1);
    if (o.bonk > 0) { bonk(o, dt); return; }
    if (R.perch > 0.3) { const l = LEDGES[Math.min(R.next, 4)]; want = -l.side * 7; high = 4.5; } const swing = front && R.front < 0.98; if (front) { want = o.fore > 7 ? (partner() ? -17 : -13) : partner() ? 0 : -9.5; high = 5.5; }   // (while the picture swings round to the front he is out of it, behind the camera; then he comes in beside you)
    if (calm_) { want = partner() ? 0 : -8; high = 4.2 + 0.6 * Math.sin(o.t * 0.9); }
    if (o.show) { want = 8.5; high = 1.5; } const vs = o.vs; o.vs = ease(o.vs, clamp((want - o.side) * 2.6, -13, 13), 6, dt); o.side += o.vs * dt; o.high = ease(o.high, high, 2.6, dt); o.fore = ease(o.fore, o.show ? 5 : swing ? 34 : front ? -6 : calm_ ? 15 : R.perch > 0.3 ? 9 : 16.5, o.show ? 6 : swing ? 4 : front ? 1.7 : 1.3, dt); o.face = ease(o.face, o.to, 9, dt); if (o.yell <= 0 && o.to === 1) o.to = 0;
    way(R.u + R.fore * 0.5 + o.fore, Q); p.x = Q.x + Math.cos(Q.yaw) * o.side; p.z = Q.z - Math.sin(Q.yaw) * o.side; p.y = Math.max(Q.y + o.high, ground(p.x, p.z) + 4); p.vx = -Math.sin(Q.yaw) * R.v; p.vz = -Math.cos(Q.yaw) * R.v; const back = sst(0, 1, o.face); p.yaw = Q.yaw + PI * back - o.vs * 0.035 * (1 - 2 * back); p.pitch = Q.tilt * 0.7 * (1 - 2 * back) + 0.25 * back; p.roll = -o.vs * 0.055 * (1 - 2 * back); p.turn = clamp(o.vs * 0.06, -1, 1); p.flap = (p.flap + dt * (1.0 + 0.55 * back + 0.5 * (front ? 1 : 0))) % 1; p.glide = ease(p.glide, back > 0.3 || front ? 0 : 0.35 + 0.3 * Math.sin(o.t * 0.8), 3, dt); p.legs = 1; p.fold = 0; p.t += dt; p.jaw = ease(p.jaw, o.yell > 0 ? 0.55 + 0.45 * Math.sin(o.t * 17) : 0.05, 14, dt); p.look = o.show ? 0.55 + 0.1 * Math.sin(o.t * 2) : back > 0.5 ? 0 : 0.5 * Math.sin(o.t * 0.9); p.lookUp = back > 0.5 ? -0.05 : 0; p.spin = 0;
    kit.put(d, p, 1); q.mood = o.yell > 0 ? 'surprised' : 'calm'; q.moodK = o.yell > 0 ? 1 : 0.4; o.at[0] = p.x; o.at[1] = p.y + 2; o.at[2] = p.z;
    if (R.u > BONK && !o.bonked && R.next === 2) { o.bonked = true; o.bonk = 0.001; }
  }
  /* he carries a lantern in his claws, so that you can always see where he is: fly where the light flies */
  const HOOK = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }; function lantern() {
    const o = button; if (!o || !o.lamp) return; const l = o.lamp, h = dragon.spot(o.d, 'claws', HOOK), p = o.p, sw = 0.22 * Math.sin(o.t * 3.1) - 0.02 * o.vs; l.at[0] = h.p[0]; l.at[1] = h.p[1] - 0.1; l.at[2] = h.p[2]; const cx = SPK.cam[0] - l.at[0], cz = SPK.cam[2] - l.at[2], cd = Math.hypot(cx, cz) || 1, dx = cx / cd + Math.cos(p.yaw) * sw, dz = cz / cd - Math.sin(p.yaw) * sw, dy = clamp((SPK.cam[1] - l.at[1]) / cd, -0.35, 0.25), dl = Math.hypot(dx, dy, dz) || 1; o.dir[0] = dx / dl; o.dir[1] = dy / dl; o.dir[2] = dz / dl; l.dir = o.dir;   // (its glass always looks at you)
    l.shown = o.d.shown !== false; if (!l.shown) return; tmp[0] = l.at[0]; tmp[1] = l.at[1] - 0.9; tmp[2] = l.at[2]; fx.glow(tmp, 2.6, LAMPLIGHT, 0.55); SPK.light(tmp, 19, LAMPLIGHT, 1.25 - 0.75 * Math.min(1, R.front));
  }
  /* he shouts so much, flying backwards, that he does not see the wall */
  const wallAt = [46]; function bonk(o, dt) {
    const p = o.p, d = o.d, q = d.pose, t0 = o.bonk; o.bonk += dt; const t = o.bonk, was = x => t0 < x && t >= x;
    if (!o.w) { o.to = 1; o.w = [p.x, p.y, p.z, p.yaw]; way(BONK + wallAt[0], Q); let k = 9; for (; k < 26; k += 0.5) if (ground(Q.x - Math.cos(Q.yaw) * k, Q.z + Math.sin(Q.yaw) * k) > Q.y + 2.5) break; o.wall = [Q.x - Math.cos(Q.yaw) * (k - 1.4), Q.y + 2.5, Q.z + Math.sin(Q.yaw) * (k - 1.4), Q.yaw + PI / 2];   // (a rock face to the left of the way, well in the picture)
       SPK.scene.voice.say('LEFT! LEFT! LE...', 'Button'); lastSaid = 'LEFT! LEFT! LE...'; sound.play('left', { at: o.at }); }
    const T = 1.35; if (t < T) { const k = sst(0, T, t), a = o.w, w = o.wall; p.x = lerp(a[0], w[0], k); p.y = lerp(a[1], w[1], k) + 2 * Math.sin(k * PI); p.z = lerp(a[2], w[2], k); p.yaw = a[3] + turnTo(a[3], w[3] + PI) * sst(0, 0.35, t); p.pitch = 0.2; p.roll = 0; p.jaw = 0.5 + 0.5 * Math.sin(t * 17); p.flap = (p.flap + dt * 1.6) % 1; p.glide = 0; p.legs = 1; }
    else {
      if (was(T)) { sound.play('crash', { at: o.wall }); sound.play('tumble', { at: o.wall }); fx.burst('star', o.wall, { size: 2, n: 14 }); fx.burst('dust', o.wall, { size: 2.2 }); if (can('dust')) rocks.dust(o.wall, 1.8); fly.cam.shake = Math.max(fly.cam.shake, 0.5); sound.play('squeak', { n: 3 }); for (const k of kids) if (k.at === 'back') { k.joy = 1.2; k.peek = 0; } }
      if (was(T + 0.25)) talk('Button', 'I found a wall.', 1.3);
      p.jaw = t < T + 0.25 ? 0.9 : 0.25; const s = Math.max(0, t - T - 0.85); p.y = o.wall[1] - 3 * s * s; p.pitch = 1.15; p.roll = 0.2 * Math.sin(t * 9) * (s > 0 ? 1 : 0.2); p.flap = 0.25; p.glide = 1; p.fold = 0.1; p.legs = 0.1; p.vx = p.vz = 0;   // (flat against it for a moment, like a leaf on a window; then he slides off)
      if (t > 2.95) { o.bonk = 0; o.to = 0; o.face = 0; o.side = 9; o.fore = -34; o.high = 7; p.fold = 0; }
    }
    p.t += dt; kit.put(d, p, 1); q.mood = 'surprised'; q.moodK = 1; o.at[0] = p.x; o.at[1] = p.y + 2; o.at[2] = p.z;
  }

  /* ================================================= the little ones ================================================= */
  const BACK = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, HEAD = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0] }, seatAt = [0, 0, 0], seatYaw = { yaw: 0, pitch: 0, roll: 0 };
  function setLedges() {
    LEDGES.forEach((l, i) => {
      way(l.u, Q); let k = 9.5; for (; k < 34; k += 0.5) if (ground(Q.x + Math.cos(Q.yaw) * k * l.side, Q.z - Math.sin(Q.yaw) * k * l.side) > Q.y + 0.6) break; k = Math.max(k, 11); const x = Q.x + Math.cos(Q.yaw) * k * l.side, z = Q.z - Math.sin(Q.yaw) * k * l.side, at = [x, Q.y + 0.4, z], yaw = Q.yaw + l.side * PI / 2, seat = [x - Math.cos(Q.yaw) * 1.75 * l.side, Q.y + 1.0, z + Math.sin(Q.yaw) * 1.75 * l.side], o = { u: l.u, side: l.side, at, yaw, k, seat, l: null, nest: null };
      if (can('ledge')) { o.l = rocks.ledge(at, yaw); if (o.l && o.l.seat) o.seat = o.l.seat; } else o.nest = kit.thing('nest', [seat[0], seat[1] - 0.9, seat[2]], {}); ledges.push(o);
      const L = LITTLE[i], p = kit.pilot(o.seat[0], o.seat[1], o.seat[2], yaw); p.legs = 0; p.fold = 1; kids.push({ i, d: kit.add({ tribe: L.tribe, light: 1, baby: 1 }), p, size: 0.62, small: L.size, seat: L.seat, fat: !!L.fat, sleepy: !!L.sleepy, at: 'ledge', on: 'me', t: i * 1.3, call: 1 + i, open: 0, from: [0, 0, 0], long: 1.3, lean: 0, leanV: 0, joy: 0, duck: 0, back: 0, asleep: !!L.sleepy, home: o, heap: null });
    });
  }
  /* where on a dragon's back each one sits, from the neck to the tail; the fourth on the head, the fifth holds on to the tail */
  function seat(k, o) {
    const me = k.on === 'me' || !kit.mate, d = me ? SPK.me : kit.mate.d, D = d.pose, s = k.seat, a = dragon.spot(d, 'back', BACK); let f = 0, u = 0; seatYaw.yaw = D.yaw; seatYaw.pitch = D.pitch; seatYaw.roll = D.roll;
    if (s === 'head') { const h = dragon.spot(d, 'head', HEAD); const on = 0.35 * R.close - 0.15, up = 0.06 - 0.10 * R.close; for (let i = 0; i < 3; i++) o[i] = h.p[i] + h.u[i] * up + h.f[i] * on; seatYaw.yaw = Math.atan2(-h.f[0], -h.f[2]); seatYaw.pitch = Math.asin(clamp(h.f[1], -1, 1)) * 0.7; return o; }
    if (s === 'neck') { f = 1.25; u = 0.16; } else if (s === 'middle') { f = -0.05; u = -0.03; } else if (s === 'hips') { f = -1.5; u = -0.04; } else { f = -4.9 + 0.2 * Math.sin(S.t * 5); u = 0.25 + 0.25 * Math.sin(S.t * 3.1); }
    const rx = a.f[1] * a.u[2] - a.f[2] * a.u[1], ry = a.f[2] * a.u[0] - a.f[0] * a.u[2], rz = a.f[0] * a.u[1] - a.f[1] * a.u[0], w = s === 'tail' ? 0.55 * Math.sin(D.t * 1.15 - 3.2) + (D.turn || 0) * -1.7 : 0; for (let i = 0; i < 3; i++) o[i] = a.p[i] + a.f[i] * f + a.u[i] * u; o[0] += rx * w; o[1] += ry * w; o[2] += rz * w; return o;
  }
  function squeak(k, n) { k.open = 0.5; sound.play('squeak', { n: n === undefined ? k.i % 4 : n, at: [k.p.x, k.p.y, k.p.z] }); }
  function hop(k, on, long) { k.on = on; k.at = 'hop'; k.t = 0; k.from[0] = k.p.x; k.from[1] = k.p.y; k.from[2] = k.p.z; k.long = long || 1.25; k.asleep = false; squeak(k, 3); }
  function stepKid(k, dt) {
    const p = k.p, d = k.d, q = d.pose; k.t += dt; p.t += dt; k.open = Math.max(0, k.open - dt); k.joy = Math.max(0, k.joy - dt * 0.55); let jaw = 0, fold = 1, legs = 0, sit, pitch = 0, roll = 0, y = 0, mood = 'happy', far = Math.hypot(S.x - p.x, S.y - p.y, S.z - p.z); d.shown = Math.hypot(SPK.cam[0] - p.x, SPK.cam[2] - p.z) < 135;   // (further away it is only a dot)
   
    if (k.at === 'ledge') {   // it hops up and down and calls. The sleepy one sleeps
      p.x = k.home.seat[0]; p.y = k.home.seat[1]; p.z = k.home.seat[2]; const film = kit.phase_ === 'film', look = film ? k.home.yaw + (k.i ? -0.35 : 0.35) : Math.atan2(-(S.x - p.x), -(S.z - p.z)); far = film ? 30 : far; if (!k.asleep) { p.yaw += clamp(turnTo(p.yaw, look) * 4, -3, 3) * dt; const j = Math.max(0, Math.sin(k.t * 6.5)) * sst(95, 40, far); y = 0.55 * j; fold = 1 - 0.8 * j; k.call -= dt; if (k.call < 0 && far < 120) { k.call = 1.5 + Math.random() * 1.4; squeak(k, far < 40 ? 2 : 1); } mood = far < 30 ? 'happy' : 'sad'; } else { mood = 'asleep'; pitch = -0.12; roll = 0.16 * Math.sin(k.t * 1.3); k.call -= dt; if (k.call < 0 && far < 45) { k.call = 1.9; sound.play('snore', { at: k.home.seat, n: 1, loud: 0.5 }); tmp[0] = p.x; tmp[1] = p.y + 1.6; tmp[2] = p.z; fx.burst('huff', tmp, { size: 0.5 }); } }
    } else if (k.at === 'hop') {   // through the air onto somebody's back
      seat(k, seatAt); const e = clamp(k.t / k.long, 0, 1), s = e * e * (3 - 2 * e), h = Math.sin(PI * e), high = k.wrong ? 7.5 : 3.6; for (let i = 0; i < 3; i++) tmp2[i] = k.from[i] + (seatAt[i] - k.from[i]) * s; p.x = tmp2[0]; p.y = tmp2[1] + h * high; p.z = tmp2[2]; const face = e > 0.75 ? seatYaw.yaw + k.back * PI : Math.atan2(-(seatAt[0] - k.from[0]), -(seatAt[2] - k.from[2])); p.yaw += turnTo(p.yaw, face) * (1 - Math.exp(-9 * dt)); fold = 1 - 0.98 * h; legs = h; p.flap = (p.flap + dt * 3.4) % 1; roll = k.wrong ? PI * 4 * s : 0; pitch = 0.3 * h; jaw = 0.7; mood = k.wrong ? 'surprised' : 'happy'; if (e >= 1) land(k);
    } else if (k.at === 'toss') {   // flung up by a hit: it hangs in the air for a moment, as in a cartoon, and plops down again
      seat(k, seatAt); const T = 1.25, e = clamp(k.t / T, 0, 1), h = 4 * e * (1 - e); p.x = seatAt[0]; p.y = seatAt[1] + h * (3.4 + 0.5 * k.i); p.z = seatAt[2]; p.yaw = seatYaw.yaw + k.back * PI + h * 1.2 * Math.sin(k.t * 9 + k.i); roll = 0.8 * h * Math.sin(k.t * 11 + k.i * 2); fold = 1 - 0.95 * h; legs = h; p.flap = (p.flap + dt * 4.2) % 1; jaw = h > 0.1 ? 1 : 0; mood = 'surprised'; if (e >= 1) { k.at = 'back'; k.joy = 0.7; fx.burst('dust', seatAt, { size: 0.5, n: 3 }); sound.play('pop', { n: k.i % 4, at: seatAt }); }
    } else if (k.at === 'back') {   // it wobbles and leans like somebody standing in a bus
      seat(k, seatAt); const c = k.on === 'me' ? S.turn : (kit.mate ? kit.mate.n.turn : 0), stiff = 34 - 3 * k.i; k.leanV += (-stiff * k.lean - 2.6 * k.leanV - 15 * (c - (k.was || 0)) / Math.max(dt, 0.008) * 0.06) * dt; k.was = c; k.lean = clamp(k.lean + k.leanV * dt, -0.7, 0.7); p.x = seatAt[0]; p.y = seatAt[1]; p.z = seatAt[2]; const b = R.front > 0.3 ? null : coming(), soon = !!b && S.t > b.when - 1.5; k.peek = Math.max(0, (k.peek || 0) - dt); if (k.seat === 'head' && kit.phase_ === 'perch') k.peek = 0; k.turn = ease(k.turn || 0, k.peek > 0 && !soon && !k.back && !k.dozing && k.seat !== 'tail' && R.front < 0.3 ? 1 : 0, 7, dt);   // (it turns round to you, beaming, whenever it has been fun)
      const ang = k.back * PI + k.turn * (k.i % 2 ? 2.6 : -2.6), ca = Math.cos(ang), sa = Math.sin(ang); p.yaw = seatYaw.yaw + ang + 0.12 * Math.sin(k.t * 1.9 + k.i); pitch = seatYaw.pitch * ca - seatYaw.roll * sa + 0.08 * Math.sin(k.t * 5.1 + k.i) - 0.25 * R.duck; roll = seatYaw.roll * ca + seatYaw.pitch * sa + k.lean; const j = Math.abs(Math.sin(k.t * 8.5 + k.i * 1.1)) * sst(0, 0.4, k.joy); y = 0.42 * j; fold = 1 - 0.7 * Math.max(j, sst(0.93, 1, Math.sin(k.t * 0.8 + k.i * 2)) * 0.6); if (j > 0.1) p.flap = (p.flap + dt * 3) % 1;
      if (soon && R.hurt > 1.5) { if (k.i) { mood = 'scared'; pitch -= 0.10; fold = 1; y = 0; } else { mood = 'laugh'; fold = 0.15; jaw = 0.5; p.flap = 0.12 + 0.05 * Math.sin(k.t * 9); } } else if (k.turn > 0.3 || k.joy > 0.25) { mood = 'laugh'; jaw = 0.25 + 0.3 * Math.abs(Math.sin(k.t * 7 + k.i)); }   // (a rock is coming: all of them make themselves small. Only Pip holds up his arms, as in a roller coaster)
      if (k.start > 0) { k.start -= dt; const h = Math.sin(PI * clamp((0.75 - k.start) / 0.4, 0, 1)); y = Math.max(y, 0.5 * h); fold = Math.min(fold, 1 - 0.85 * h); if (k.i && h > 0) { mood = 'surprised'; jaw = Math.max(jaw, 0.6 * h); p.flap = 0.1; } }   // (lightning: all of them jump)
      /* the sleepy one drops off again and again, sitting the wrong way round, and wakes with a start when somebody shouts */
      if (k.sleepy && !k.dozing) { if (b || R.front > 0.1 || k.on !== 'me' && kit.phase_ === 'perch') { if ((k.nod || 0) > 1) { k.joy = Math.max(k.joy, 0.6); k.open = 0.5; } k.nod = -1.5; } else k.nod = (k.nod === undefined ? -2.5 : k.nod) + dt; if (k.nod > 1) { mood = 'asleep'; jaw = 0; fold = 1; y = 0; roll += 0.20 * Math.sin(k.t * 1.3); if ((k.zz = (k.zz || 0) - dt) < 0) { k.zz = 1.9; tmp[0] = p.x; tmp[1] = p.y + 1.1; tmp[2] = p.z; fx.burst('huff', tmp, { size: 0.32 }); sound.play('snore', { n: 1, at: tmp, loud: 0.25 }); } } }
      if (k.seat === 'head' && R.close > 0.3 && k.on === 'me') { fold = 0.62; k.joy = Math.min(k.joy, 0.2); }
      if (k.seat === 'tail') { sit = 0; fold = 0; legs = 1; p.flap = (p.flap + dt * 2.7) % 1; pitch = seatYaw.pitch + 0.25 + 0.2 * Math.sin(k.t * 4); roll = seatYaw.roll * 0.5 + 0.5 * Math.sin(k.t * 2.7); jaw = 0.55 + 0.4 * Math.sin(k.t * 9); mood = 'surprised'; }
      if (k.sleepy && k.dozing) { mood = 'asleep'; roll += 0.14 * Math.sin(k.t * 1.1); fold = 1; y = 0; } else if (R.front > 0.4 && R.u < DAWN - 11) { jaw = 0.75 + 0.25 * Math.sin(k.t * 14 + k.i); mood = k.i === 0 ? 'laugh' : 'scared'; if (k.i === 0) fold = 0.1; k.joy = Math.max(k.joy, 0.5); } if ((k.call -= dt) < 0) { k.call = 4.5 + Math.random() * 5 + k.i; if (R.on && !k.dozing && !(k.nod > 1)) { squeak(k, Math.random() < 0.5 ? 0 : 3); if (Math.random() < 0.7) k.peek = 1.8; } }
    } else if (k.at === 'free') {   // (an act says where it is and what it does)
      const f = k.free; p.x = f.x; p.y = f.y; p.z = f.z; p.yaw = f.yaw; pitch = f.pitch; roll = f.roll; fold = f.fold; legs = f.legs; jaw = f.jaw; mood = f.mood; p.flap = (p.flap + dt * f.beat) % 1;
    } else if (k.at === 'down') {   // off your back, into the heap
      const H = k.heap, T = 0.85, e = clamp(k.t / T, 0, 1); if (e < 1) { p.x = lerp(k.from[0], H[0], e); p.z = lerp(k.from[2], H[2], e); p.y = lerp(k.from[1], H[1], e * e) + 3.6 * e * (1 - e); p.flap = (p.flap + dt * 3.6) % 1; fold = 0.15; legs = 0.7; p.yaw += dt * 7; roll = PI * 2 * e * (k.i % 2 ? 1 : -1); jaw = 0.9; mood = 'surprised'; } else { if (!k.lay) { k.lay = true; sound.play('land', { at: H, loud: 0.5 }); squeak(k, k.i % 4); tmp[0] = H[0]; tmp[1] = H[1] + 0.8; tmp[2] = H[2]; fx.burst(k.i % 2 ? 'heart' : 'star', tmp, { size: 0.9, n: 4 }); for (const o of kids) if (o !== k && o.lay) { o.joy = 0.6; } } p.x = H[0]; p.z = H[2]; const j = Math.abs(Math.sin(k.t * 7 + k.i)) * sst(0, 0.4, k.joy); p.y = H[1] + 0.25 * j; p.yaw = H[3]; roll = H[4] + 0.07 * Math.sin(k.t * 3 + k.i * 1.7); pitch = H[5]; fold = 1 - 0.6 * j; if (k.dozing) { mood = 'asleep'; } else if (Math.random() < dt * 0.25) k.joy = 0.7; }
    }
    p.jaw = Math.max(jaw, sst(0, 0.15, k.open) * (0.6 + 0.4 * Math.sin(k.t * 20))); k.big = ease(k.big || k.size, k.at === 'ledge' ? k.size : k.at === 'down' ? 0.5 : k.small, 3.2, dt); q.x = p.x; q.y = p.y + y; q.z = p.z; q.yaw = p.yaw; q.pitch = pitch; q.roll = roll; q.flap = p.flap; q.glide = 0; q.fold = clamp(fold, 0, 1); q.legs = legs; q.turn = 0; q.t = p.t; q.walk = q.walkAmt = 0; q.jaw = p.jaw; q.scale = k.big; q.sit = sit; q.mood = mood; q.moodK = 1; q.lookYaw = k.at === 'back' && !k.dozing && !(k.nod > 1) ? (1 - 0.75 * (k.turn || 0)) * 0.75 * Math.sin(k.t * 0.9 + k.i * 1.9) * sst(-0.4, 0.4, Math.sin(k.t * 0.43 + k.i)) : 0; q.lookPitch = k.at === 'ledge' && !k.asleep ? (kit.phase_ === 'film' ? 0.22 : clamp(Math.atan2(S.y - p.y, far), -0.2, 0.5)) : 0.1 + 0.30 * (k.at === 'back' ? k.turn || 0 : 0);
  }
  /* it has landed on a back: plop */
  function land(k) {
    k.at = 'back'; k.t = 0; k.lean = 0.35; k.wrong = 0; const mine = k.on === 'me'; fx.burst('heart', seatAt, { size: 1, n: 6 }); squeak(k, 3); sound.play('pop', { n: k.i % 4, at: seatAt }); for (const o of kids) if (o !== k && o.on === k.on && o.at === 'back') { o.leanV += 4 - o.i; o.joy = 0.8; } if (mine) { R.dip = k.fat ? 4.2 : 0.9; if (k.fat) { sound.play('grunt', { n: 1, loud: 0.8 }); fly.cam.shake = Math.max(fly.cam.shake, 0.45); } } kit.count = kids.filter(o => o.at !== 'ledge').length;
    const L = [[0, 'Wheee! Faster! Faster!'], [1, 'I had a big breakfast.'], [2, 'Why do we fly backwards?'], [3, 'I can see everything!'], [4, 'All full? I take the tail!']][k.i]; if (R.on) { talk({ name: ['Pip', 'Dumpling', 'Snooze', 'Bubble', 'Spark'][k.i], tribe: LITTLE[k.i].tribe, baby: 1 }, L[1], 2.2); if (k.i === 3 && mine) k.then = 2.3; }
  }

  /* ================================================= at a ledge ================================================= */
  const HOVER = { side: 0, high: 0, fore: 0, turn: 0 };
  function perch(dt) {
    rocks.quake = ease(rocks.quake, 0.05, 4, dt); const i = R.next, k = kids[i], l = ledges[i], c = kit.clock, mine = whose(i) === 'me'; HOVER.side = mine ? l.side * Math.max(0.5, l.k - 11.5) : -l.side * 6; HOVER.high = mine ? -2.6 : 2.5; HOVER.fore = mine ? 0 : -9; HOVER.turn = -l.side * (mine ? 0.85 : 0.6); onward(dt, true); if (lead()) R.u = ease(R.u, l.u, 3, dt); ride(dt, HOVER); lights(l, dt); if (kit.at(0.12, dt) && !k.asleep) kit.ui.quiet(true);
    if (k.at === 'ledge') {
      if (k.asleep) {
        if (kit.at(0.35, dt)) { tell(mine ? 'This one is asleep! ROAR!' : 'This one is asleep!', 4200); asked = 0; } const press = mine && c > 0.6 && fly.input.power; if (mine) { fly.gift = 'none'; kit.ui.pulse('power', c > 0.8); } if (press || (mine && c > 6.5) || waked || c > 9) { kit.ui.pulse('power', false); if (mine) two.send({ t: 'woke' }); waked = false; roar(k, mine); k.back = 1; k.wrong = 1; hop(k, whose(i), 1.7); }
      } else if (c > 0.55) hop(k, whose(i));
    } else if (k.at === 'back' && k.t > (k.i === 3 ? 3.4 : 1.7) && lead()) { depart(); return; }
    if (!lead() && R.far.u > l.u + 1.5 && S.t - R.far.t < 1) { if (k.at === 'ledge') hop(k, whose(i)); depart(); }
  }
  function roar(k, mine) { const d = mine || !kit.mate ? SPK.me : kit.mate.d, m = dragon.spot(d, 'mouth'); roaring = 0.9; sound.play('roar', { n: VOICE[d.tribe], at: m.p }); fx.burst('wind', m.p, { size: 2, dir: m.f }); tmp[0] = k.p.x; tmp[1] = k.p.y + 1; tmp[2] = k.p.z; fx.burst('star', tmp, { size: 1.2, n: 9 }); fly.cam.shake = Math.max(fly.cam.shake, 0.6); }
  let roaring = 0;
  function depart() { const l = ledges[R.next]; if (roaring <= 0) fly.gift = GIFTS[S.tribe][0]; kit.ui.pulse('power', false); kit.ui.quiet(false); if (l.l && can('unledge') && R.next % 2 === 1) rocks.unledge(l.l, true); else if (l.nest) { /* it stays where it is */ } R.next++; kit.phase('ride'); if (R.next === 5) for (const k of kids) k.joy = 1; }
  /* the next little one can be seen from far away: a warm light round its nest, and a tall one above it */
  function lights(l, dt) { const k = kids[ledges.indexOf(l)]; if (!k || k.at !== 'ledge') return; tmp[0] = l.seat[0]; tmp[1] = l.seat[1] + 1.4; tmp[2] = l.seat[2]; const d = Math.hypot(tmp[0] - S.x, tmp[1] - S.y, tmp[2] - S.z); fx.glow(tmp, 2.8, WARM, 0.20 + 0.04 * Math.sin(S.t * 5)); tmp2[0] = tmp[0] - Math.sin(l.yaw) * 2.6; tmp2[1] = tmp[1] + 1.6; tmp2[2] = tmp[2] - Math.cos(l.yaw) * 2.6; SPK.light(tmp2, 17, WARM, 0.42); tmp2[0] = tmp[0]; tmp2[1] = tmp[1] + 1; tmp2[2] = tmp[2]; if (d > 22) fx.beam(tmp2, 46, 1.8, GOLD, 0.7 * sst(20, 46, d)); }

  /* ================================================= the great slide, and out of it =================================================
     A wave of stone: big boulders break out of its crest, leap down over one another and go under at its foot (they are the rocks of rocks.js, laid out here for every picture).
     Behind them, row upon row, the slope itself: huge blocks that sink slowly, so that nobody sees through; and a little real dust round its foot and its crest */
  const wall = { up: 0 }, D0 = spot(), low = (x, z) => (can('ground') ? rocks.ground(x, z) : ground(x, z));
  const frac = v => v - Math.floor(v), STONES = []; for (let i = 0; i < 90; i++) { const a = frac(Math.sin(i * 12.989 + 3.1) * 43758.5), b = frac(Math.sin(i * 39.346 + 1.7) * 24634.6), c = frac(Math.sin(i * 7.77 + 5.3) * 9871.3); STONES.push({ side: ((i % 21) - 10 + (a - 0.5) * 1.3) * 3.5, a: b, v: 0.26 + 0.16 * c, r: 0.9 + 3.3 * c * c * c + 0.7 * a, top: 9 + 7 * frac(a * 7) + 3 * Math.sin((i % 21) * 0.9 + 1), far: 3 + 9 * frac(b * 5), w: 2.0 + 2.6 * a }); }
  const SLOPE = []; for (let i = 0; i < 48; i++) { const a = frac(Math.sin(i * 17.13 + 2.2) * 43758.5), b = frac(Math.sin(i * 5.71 + 0.7) * 24634.6), row = i >> 3; SLOPE.push({ side: (i % 8 - 3.5 + (row & 1) * 0.5 + (a - 0.5) * 0.4) * 8.4, a: (row + 0.25 * b) / 6, r: 5.7 + 2.3 * b, top: 13 + 5 * Math.sin((i % 8) * 1.7), own: a }); }
  function stones(put) {
    if (!(wall.up > 0)) return; const grow = Math.min(1, wall.up); way(R.u - gap, D0); const c = Math.cos(D0.yaw), s = -Math.sin(D0.yaw), step = SPK.Q && !(SPK.Q.grass > 0) ? 2 : 1;
    for (let i = 0; i < STONES.length; i += step) { const o = STONES[i], f = frac(o.a + S.t * o.v), out = 1 + o.far * f * (2 - f), x = D0.x + c * o.side + s * out, z = D0.z + s * o.side - c * out, top = D0.y + o.top * grow, foot = Math.min(low(x, z) + o.r * 0.3, top); put(x, lerp(top, foot, f * f) + 3.4 * (1 - f) * Math.abs(Math.sin(f * 9 + o.a * 6)), z, o.r * grow * sst(0, 0.12, f) * sst(1, 0.92, f), c, 0, s, -S.t * o.w - o.a * 40, frac(o.a * 7.3), 0.04 + 0.18 * frac(o.a * 3.1)); }
    for (const o of SLOPE) { const f = frac(o.a + S.t * 0.10), out = -5 + 4 * f + 1.5 * o.own; put(D0.x + c * o.side + s * out, D0.y + lerp(o.top * grow, -18, f), D0.z + s * o.side - c * out, o.r * (0.4 + 0.6 * grow) * sst(0, 0.10, f), c, 0, s, -S.t * 0.35 - o.own * 40, o.own, 0.12 * o.own); }
  }
  /* everything brown for a moment: you are in the middle of it. (Under it the hour of the day changes, and the camera jumps) */
  const VEILS = ['radial-gradient(circle at 50% 45%, #6b5846, #3c3027)', 'radial-gradient(circle at 42% 40%, #ffd9a0, #c98a5c 75%)', '#eef2ff', '#0b0d18'];   // (dust, morning, lightning, dark)
  let veil = null, veilK = 0; function cover(k, golden) { if (!veil) { const play = page && page.getElementById && page.getElementById('play'); if (!play || k <= 0) { veilK = 0; return; } veil = page.createElement('div'); veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%, #6b5846, #3c3027);transition:background-color .7s'; play.insertBefore(veil, play.firstChild); veil.g = 0; } if (k === veilK && golden === veil.g) return; veilK = k; if (golden !== veil.g) { veil.g = golden; veil.style.background = VEILS[golden | 0]; } veil.style.opacity = k.toFixed(3); veil.style.display = k > 0 ? '' : 'none'; }
  /* lightning behind the wave: then it stands black against the sky */
  const BOLT = [0, 0, 0]; function bolt(k, side) { const a = S.yaw + PI + side; BOLT[0] = S.x - Math.sin(a) * 230; BOLT[1] = 120; BOLT[2] = S.z - Math.cos(a) * 230; SPK.sky.flash(k, BOLT); }
  let due = 0, smoke = 0, chase = null; const front3 = [0, 0, 0]; function slide(dt) {
    const I = fly.input; if (I.flap && !tapped) effort = Math.min(1, effort + 0.3); tapped = I.flap; effort = ease(effort, I.flap ? 1 : 0, I.flap ? 2.6 : 0.5, dt); gap = ease(gap, 14 + 10 * effort, 0.9, dt); wall.up = Math.min(1, wall.up + dt / 1.3); rocks.quake = 1; rocks.sounds = false; fly.cam.shake = Math.max(fly.cam.shake, 0.32 + 0.3 * sst(22, 13, gap)); kit.ui.pulse('flap', effort < 0.75);
    /* boulders leap along in front of it, as fast as you fly */
    const few = SPK.Q && !(SPK.Q.grass > 0); rocks.more = stones; due -= dt; if (due < 0 && R.u < DAWN - 22) { due = few ? 0.5 : 0.30; const T = 2.2 + 0.6 * Math.random(), u0 = R.u - gap + 4 + 5 * Math.random(), a = (6 + 13 * Math.random()) * (Math.random() < 0.5 ? -1 : 1), L = R.v * T * (0.97 + 0.09 * Math.random()); beside(u0, a, 0, tmp); beside(u0 + L, a * 0.9, 0, tmp2);   // (never through you: beside you)
      rocks.fall({ from: [tmp[0], low(tmp[0], tmp[2]) + 3 + 6 * Math.random(), tmp[2]], to: [tmp2[0], low(tmp2[0], tmp2[2]), tmp2[2]], secs: T, size: 1.4 + 3.2 * Math.random() * Math.random(), kind: 'stone', hops: 3 }); }
    if (can('puff')) for (smoke = Math.min(smoke + dt * (few ? 8 : 19), 3); smoke >= 1; smoke--) { const foot = Math.random() < 0.65, a = (Math.random() - 0.5) * 58, f = R.v * 1.1; beside(R.u - gap + (foot ? 7 : 1) + 5 * Math.random(), a, 0, tmp); rocks.puff(tmp[0], foot ? low(tmp[0], tmp[2]) + 1 + 4 * Math.random() : tmp[1] + 10 + 5 * Math.random(), tmp[2], -Math.sin(W.yaw) * f, foot ? 3 + 4 * Math.random() : 1, -Math.cos(W.yaw) * f, 0.9 + 0.5 * Math.random(), 1.5, 3.6 + 0.8 * Math.random(), 0.2, 0.58); }
    beside(R.u - gap + 9, 0, -6, front3); SPK.light(front3, 25, EMBER, 0.42 + 0.08 * Math.sin(S.t * 9));   // (stone grinds on stone: at its foot it glows)
    /* the brave way: some of them come right at you, and you see them coming, behind you */
    if (kit.brave) { for (let i = 0; i < 3; i++) if (kit.at(1.9 + 1.75 * i, dt)) { const w = i === 1 ? -1 : 1, T = 1.75; beside(R.u - gap + 5, w * 6, 0, tmp); beside(R.u + R.v * T, w * 5, 2, tmp2); const e = tmp2[0] - tmp[0], g = tmp2[2] - tmp[2]; chase = { r: rocks.fall({ from: [tmp[0], low(tmp[0], tmp[2]) + 9, tmp[2]], to: [tmp2[0] + e * 0.6, low(tmp2[0] + e * 0.6, tmp2[2] + g * 0.6), tmp2[2] + g * 0.6], secs: T * 1.6, size: 4, kind: 'stone', hops: 0 }), t: 0, w }; const b = { go: w > 0 ? 'right' : 'left', when: S.t + T }; tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; call(b, tmp, button ? 'Button' : 'Pip'); }   // (from in front right is left: so the shout is the right one for the picture)
      if (chase && !chase.r.done) { chase.t += dt; const q = chase.r.at; if (Math.abs(chase.t - 1.75) < 0.5 && Math.hypot(q[0] - S.x, q[2] - S.z) < chase.r.r + 2.2 && Math.sign(R.side) !== -chase.w && R.hurt > 3) hit({ hit: false }, chase.r); } }
    if (kit.at(0.3, dt)) { sound.play('rockfall', { loud: 1 }); sound.play('rumble', { loud: 1 }); tell('The whole mountain is coming down!', 2200); bolt(1, 0.12); } if (kit.at(2.6, dt)) talk(button ? 'Button' : '', 'FLAP! FLAP! FLAP!', 2.2); if (kit.at(3.4, dt)) sound.play('rockfall', { loud: 0.9 }); if (kit.at(2.4, dt) || kit.at(4.6, dt) || kit.at(6.6, dt)) { sound.play('crash', { loud: 0.8 }); bolt(0.85, kit.clock > 4 && kit.clock < 6 ? -0.35 : 0.3); sound.play('thunder', { n: 0 }); } if (kit.at(6.4, dt)) sound.play('rumble', { loud: 1 });
    if (gap < 16.5 && S.t - asked > 2.6 && kit.clock > 2) { asked = S.t; sound.play('gust'); tmp[0] = S.x; tmp[1] = S.y + 1; tmp[2] = S.z; fx.burst('dust', tmp, { size: 1.6 }); effort = Math.min(1, effort + 0.35); for (const k of kids) k.joy = 1; }
  }
  /* it swallows you; then it is quiet; then it is morning */
  function gulp(dt) {
    const c = kit.clock; if (c < 1.5) { gap = ease(gap, -20, 1.35, dt); wall.up = 1; fly.cam.shake = Math.max(fly.cam.shake, 0.7 * sst(1.4, 0.6, c)); cover(sst(0.22, 0.66, c), 0); } kit.ui.pulse('flap', false); rocks.quake = ease(rocks.quake, 0, 2, dt);
    if (kit.at(0.02, dt)) { sound.play('crash', { loud: 1 }); sound.play('gust', { loud: 1 }); SPK.music.play(''); hideArrow(); } if (kit.at(1.15, dt)) talk({ name: 'Pip', tribe: 'sand', baby: 1 }, 'Cough! Cough!', 1.2);
    if (c >= 1.6 && wall.up > 0) { wall.up = 0; rocks.more = null; rocks.quake = 0; rocks.sounds = true; SPK.sky.set('dawn', 0); fly.cam.snap = true; R.front = 1.42; if (button) { button.fore = 15; button.side = partner() ? 0 : -8; button.high = 4.2; button.vs = 0; } cover(1, 1); for (const k of kids) { k.joy = 0; if (k.sleepy) k.dozing = true; } SPK.music.play('end'); for (const r of rocks.list.slice()) { r.land = null; r.t = Math.max(r.t, r.secs - 0.01); r.from = r.to; } }
    if (c > 1.9) cover(sst(3.7, 1.95, c), 1); if (kit.at(2.5, dt)) sound.play('gasp', { loud: 0.7 });
  }
  function dawn(dt) { if (veilK > 0) cover(0, 1); if (kit.at(0.5, dt)) talk({ name: 'Pip', tribe: 'sand', baby: 1 }, 'Look! The sun!', 2.4); if (kit.at(1.4, dt)) for (const k of kids) if (!k.sleepy) k.joy = 0.8; }

  /* ================================================= the heap on the meadow ================================================= */
  function heap() { const [x, z] = fly.middle, X = x + (partner() ? 0.3 : 4.7), Z = z + (partner() ? 4.8 : 2.6), at = [[-1.0, 0, 0.3, 2.6, 0.5, 0], [1.1, 0, 0.1, 4.0, -0.4, 0], [0.1, 1.55, 0.1, 5.2, 0.3, 0.1], [0.2, 0, 1.4, 3.4, 0.15, 0.2], [0.0, 0.85, 0.9, 1.9, 0.6, 0]]; for (const k of kids) { const a = at[k.i], gx = X + a[0], gz = Z + a[2]; k.heap = [gx, fly.floor(gx, gz) + a[1], gz, a[3], a[4], a[5]]; } }
  const ORDER = [4, 0, 3, 1, 2];   // (who comes off your back when; the sleepy one last, and on top)

  /* ================================================= the picture: from behind and a little above, so that you see where the rocks come down; from beside at a ledge; from in front in the great slide ================================================= */
  const cam = { pos: [0, 0, 0], at: [0, 0, 0], fov: 56, roll: 0 }, B = spot(), A = spot(), wantP = [0, 0, 0], wantA = [0, 0, 0], heapP = [0, 0, 0], heapA = [0, 0, 0];
  function look(dt, aspect) {
    const V5 = SPK.chapters[5].lend.view; if (V5) return V5(dt, aspect);
    const C = fly.cam; if (!R.on) { const o = oldLook.call(fly, dt, aspect); if (swapped < 1) { swapped = Math.min(1, swapped + dt / 1.4); const k = sst(0, 1, swapped); for (let i = 0; i < 3; i++) { o.pos[i] = lerp(cam.pos[i], o.pos[i], k); o.at[i] = lerp(cam.at[i], o.at[i], k); } }
      const ph = kit.phase_; R.pile = clamp(R.pile + (ph === 'heap' || ph === 'end' || (ph === 'landing' && kit.clock > 0.8) ? dt : -dt) * 0.8, 0, 1); if (R.pile > 0 && kids.length && kids[0].heap) { const k = sst(0, 1, R.pile), [x, z] = fly.middle, y = fly.floor(x, z), f = clamp(1.15 / aspect, 0.95, 1.45), d = partner() ? 1.18 : 1; heapP[0] = x + (partner() ? 0 : 3.4) + 1.6 * Math.sin(S.t * 0.2); heapP[1] = y + 3.7; heapP[2] = z + 15.2 * f * d; heapA[0] = x + (partner() ? 0 : 1.9); heapA[1] = y + 1.6; heapA[2] = z; for (let i = 0; i < 3; i++) { o.pos[i] = lerp(o.pos[i], heapP[i], k); o.at[i] = lerp(o.at[i], heapA[i], k); } o.fov = lerp(o.fov, 40 * clamp(0.92 / aspect, 1, 1.34), k); } return o; }
    const O = fly.orbit; if (!O.held) { O.idle += dt; if (O.idle > 0.9) { O.yaw = ease(turnTo(0, O.yaw), 0, 2.2, dt); O.pitch = ease(O.pitch, 0, 2.2, dt); } } const u = R.u + R.fore * 0.75, tall = clamp(1.2 / aspect, 1, 1.5), rise = Math.max(R.high, 0), back = 17.5 * Math.pow(tall, 0.35) + rise * 0.5, fr = sst(0, 1, R.front), pe = sst(0, 1, R.perch) * (1 - fr);
    way(u - back, B); way(u + 13, A); way(u, W0); const wy = W0.y, wyaw = W0.yaw, side = R.side * 0.73, s2 = R.side * 0.62, hi = R.high > 0 ? rise * 0.78 : R.high * 0.55, ha = R.high > 0 ? rise * 0.36 : hi, dive = clamp(-W0.tilt / 0.55, 0, 1);   // (when you leap over a boulder the picture steps back and looks down: you see it pass under you)
    wantP[0] = B.x + Math.cos(B.yaw) * side; wantP[2] = B.z - Math.sin(B.yaw) * side; wantP[1] = lerp(B.y, wy, 0.6) + 6.4 + hi; wantA[0] = A.x + Math.cos(A.yaw) * s2; wantA[2] = A.z - Math.sin(A.yaw) * s2; wantA[1] = lerp(A.y, wy, 0.5) + 2.6 + ha;
    if (O.yaw || O.pitch) { const dx = wantP[0] - S.x, dz = wantP[2] - S.z, c = Math.cos(O.yaw), s = Math.sin(O.yaw); wantP[0] = S.x + dx * c + dz * s; wantP[2] = S.z - dx * s + dz * c; wantP[1] -= O.pitch * 11; const e = Math.min(1, Math.abs(O.yaw) * 1.5 + Math.abs(O.pitch)); wantA[0] = lerp(wantA[0], S.x, e); wantA[1] = lerp(wantA[1], S.y + 2, e); wantA[2] = lerp(wantA[2], S.z, e); }
    let fov = 2 * Math.atan(Math.tan(27.5 * PI / 180) * Math.max(1.05, 1.02 / aspect)) * 180 / PI + clamp((R.v - 13) * 0.8, -2, 6);
    if (pe > 0) {   // (from the open side, past your dragon to the nest)
      const l = ledges[Math.min(R.next, 4)] || ledges[4], q = l.side, c = Math.cos(wyaw), s = -Math.sin(wyaw), fx_ = -Math.sin(wyaw), fz_ = -Math.cos(wyaw), px = S.x - c * q * 5.5 * tall - fx_ * 15 * tall, pz = S.z - s * q * 5.5 * tall - fz_ * 15 * tall; wantP[0] = lerp(wantP[0], px, pe); wantP[1] = lerp(wantP[1], S.y + 6.8 * tall, pe); wantP[2] = lerp(wantP[2], pz, pe); const e = q < 0 ? 0.42 : 0.6; wantA[0] = lerp(wantA[0], lerp(S.x, l.seat[0], e), pe); wantA[1] = lerp(wantA[1], lerp(S.y, l.seat[1], e) + 1.6 - 5 * (tall - 1), pe);   // (held upright, the talking is in the lower half: so everything sits a little higher)
      wantA[2] = lerp(wantA[2], lerp(S.z, l.seat[2], e), pe); fov = lerp(fov, 46 * Math.pow(tall, 0.6), pe);
      if (R.close > 0.005) {   // (somebody sits on your head: round to the front, close up)
        const e2 = sst(0, 1, R.close) * pe, h = dragon.spot(SPK.me, 'head', HEAD).p, b2 = lerp(2.5, 0.62, e2), r2 = lerp(15, 8.4, e2) * tall, f2 = Math.cos(b2) * r2, o2 = -q * Math.sin(b2) * r2, X = -Math.sin(S.yaw), Z = -Math.cos(S.yaw); wantP[0] = lerp(wantP[0], h[0] + X * f2 - Z * o2, e2); wantP[1] = lerp(wantP[1], h[1] + 1.3, e2); wantP[2] = lerp(wantP[2], h[2] + Z * f2 + X * o2, e2); wantA[0] = lerp(wantA[0], h[0] - X * 0.8, e2); wantA[1] = lerp(wantA[1], h[1] + 0.35 - 2.2 * (tall - 1), e2); wantA[2] = lerp(wantA[2], h[2] - Z * 0.8, e2); fov = lerp(fov, 42, e2);
      }
    }
    if (fr > 0) {   // (swings round your dragon: from in front you see all the little ones, and what comes behind)
      const turn = R.front <= 1 ? PI * fr : PI * (1 + sst(1, 2, R.front)), r = lerp(17.5, 15.6, fr) * Math.pow(tall, 0.7), a = wyaw + turn - 0.42 * Math.sin(turn / 2) * (R.front <= 1 ? 1 : 1 - sst(1, 1.6, R.front)), px = S.x + Math.sin(a) * r, pz = S.z + Math.cos(a) * r, k = R.front > 1 ? 1 - sst(1.55, 2, R.front) : fr; wantP[0] = lerp(wantP[0], px, k); wantP[2] = lerp(wantP[2], pz, k); const early_ = R.front <= 1; wantP[1] = lerp(wantP[1], S.y + (early_ ? lerp(4.4, 1.2, dive) : 6.2) + 1.8 * Math.sin(turn), k); wantA[0] = lerp(wantA[0], S.x, k); wantA[1] = lerp(wantA[1], S.y + (early_ ? lerp(4.6, 2.2, dive) : 3.0) - 8 * (tall - 1), k);   // (low in front of you in the great slide, so that the wall of stone stands high over all of you)
      wantA[2] = lerp(wantA[2], S.z, k); fov = lerp(fov, 58 * Math.max(1, 0.95 / aspect), k);
    }
    if (button && button.bonk > 0 && button.wall && fr === 0) { const k = 0.34 * sst(0.1, 0.8, button.bonk) * sst(2.9, 2.2, button.bonk); for (let i = 0; i < 3; i++) wantA[i] = lerp(wantA[i], button.wall[i], k); }   // (a glance at him)
    /* a ridge between you and the camera? Then over it: nobody is ever hit by a rock behind a hill */
    let need = 0; for (let i = 1; i < 6; i++) { const t = i / 6, x = lerp(wantP[0], S.x, t), z = lerp(wantP[2], S.z, t), g = low(x, z) + 1.7 - lerp(wantP[1], S.y + 0.8, t); if (g > 0) need = Math.max(need, g / (1 - t)); } R.lift = ease(R.lift, Math.min(need, 15), need > R.lift ? 9 : 1.5, dt); wantP[1] += R.lift;
    const g = Math.max(fly.floor(wantP[0], wantP[2]) + 1.8, fr > 0.3 && R.front <= 1 ? fly.tops(wantP[0], wantP[2]) + 0.9 : -99); if (wantP[1] < g) wantP[1] = g; const hard = C.snap ? 1 : 1 - Math.exp(-(pe > 0.01 || fr > 0.01 ? 7 : 11) * Math.max(dt, 0.001)); for (let i = 0; i < 3; i++) { cam.pos[i] += (wantP[i] - cam.pos[i]) * hard; cam.at[i] += (wantA[i] - cam.at[i]) * hard; } if (cam.pos[1] < fly.floor(cam.pos[0], cam.pos[2]) + 1.3) cam.pos[1] = fly.floor(cam.pos[0], cam.pos[2]) + 1.3;
    cam.fov = C.snap ? fov : ease(cam.fov, fov, 4, dt); cam.roll = ease(cam.roll, -S.turn * 0.07 * (1 - fr) * (1 - pe), 3, dt); C.snap = false; C.pos = cam.pos.slice(); C.at = cam.at.slice(); C.fov = cam.fov; C.roll = cam.roll; C.yaw = wyaw; C.pitch = 0;
    if (C.shake > 0.001) { const t = S.t * 37, k = 0.55 * Math.min(1, C.shake) * Math.min(1, C.shake); C.pos[0] += Math.sin(t) * k; C.pos[1] += Math.sin(t * 1.31 + 1) * k; C.pos[2] += Math.sin(t * 0.83 + 2) * k; } return C;
  }

  /* ================================================= the two films ================================================= */
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], glide = t => t * t * (3 - 2 * t), now = (t, dt, x) => dt < 0.5 && t > x && t - dt <= x;   // (now: just when the film passes that second. Whoever skips a film does not get all its noise at once)
  function opening(done) {
    const duo = partner(), a = ledges[0], b = ledges[1], from = (l, r, h, turn) => { const y = l.yaw + turn; return [l.seat[0] - Math.sin(y) * r, l.seat[1] + h, l.seat[2] - Math.cos(y) * r]; };
    const last = duo ? (iShout() ? ['', 'You see the rocks. Shout to your friend!'] : theySee() ? ['', 'Your friend sees the rocks. Listen!'] : ['Button', 'I see the rocks. I shout, you fly!']) : iSee() ? ['', 'You can see where the rocks will land!'] : ['Button', 'I see the rocks. I shout, you fly!'];
    SPK.scene.play({ shots: [
      { secs: 5.4, cam: (t, u) => ({ pos: mix3([-1, 82, -40], [-10, 87, -63], glide(u)), at: mix3([-57, 92, -163], [-59, 95, -163], u), fov: 45, roll: 0.010 * Math.sin(t * 29) * sst(1.5, 1.8, t) * sst(4.6, 3.4, t) }), start() { SPK.sky.flash(0.5, [-150, 118, -300]); sound.play('thunder', { n: 1 }); }, step(t, dt) { const at = x => now(t, dt, x); if (at(1.6)) { rocks.quake = 1; fly.cam.shake = 1; sound.play('rumble', { loud: 1 }); }
         for (let i = 0; i < 9; i++) if (at(1.6 + i * 0.22)) { const a = [2.35, 1.9, 2.8, 2.1, 2.6, 1.7, 2.45, 2.0, 2.7][i], x = PEAK[0] + 5 * Math.sin(a), z = PEAK[1] - 5 * Math.cos(a), r = 48 + 5 * (i % 3), X = PEAK[0] + r * Math.sin(a), Z = PEAK[1] - r * Math.cos(a); rocks.fall({ from: [x, ground(x, z) + 1, z], to: [X, ground(X, Z), Z], secs: 2.7 + 0.12 * i, size: 2.4 + (i * 7 % 5) * 0.55, kind: 'stone', hops: 5 }); }   // (it shakes the stones off itself, towards you)
         if (at(3.4)) { SPK.sky.flash(0.8, [40, 120, -330]); sound.play('thunder', { n: 1 }); } }, say: [0.6, '', 'At night, the mountain shook itself.'] },
      { secs: 4, start() { rocks.quake = 0.2; }, cam: (t, u) => ({ pos: from(a, 13 - 3 * u, 3.4, 0.5 - 0.3 * u), at: [a.seat[0], a.seat[1] + 1.0, a.seat[2]], fov: 40, roll: 0.02 * Math.sin(t * 9) }), step(t, dt) { lights(a, dt); if (now(t, dt, 0.5)) squeak(kids[0], 1); if (now(t, dt, 2.2)) squeak(kids[0], 2); }, say: [0.3, '', 'Five little dragons sat up there. Alone!'] },
      { secs: 3, cam: (t, u) => ({ pos: from(b, 11, 2.6, -0.5 + 0.3 * u), at: [b.seat[0], b.seat[1] + 1.1, b.seat[2]], fov: 40, roll: 0 }), step(t, dt) { lights(b, dt); if (now(t, dt, 0.3)) squeak(kids[1], 2); if (now(t, dt, 1.8)) { SPK.sky.flash(0.6); sound.play('thunder', { n: 1 }); } }, say: [0.4, { name: 'Dumpling', tribe: 'mud', baby: 1 }, 'Help! We can not fly yet!'] },
      { secs: 4.2, cam: (t, u, as) => { way(R.u + 1, Q); const f = as && as < 1 ? 1.35 : 1, y = Q.yaw + PI + 0.40 - 0.30 * u, k = button ? 4.2 : 0, c = Math.cos(Q.yaw), s = -Math.sin(Q.yaw); return { pos: [S.x + c * k + Math.sin(y) * 18 * f, S.y + 3.4, S.z + s * k + Math.cos(y) * 18 * f], at: [S.x + c * k, S.y + 2.6, S.z + s * k], fov: 46, roll: 0 }; }, start() { if (button) { button.show = true; button.side = 8.5; button.vs = 0; button.high = 1.5; button.fore = 5; button.face = button.to = 0; } }, step(t) { if (button) button.yell = t > 0.5 && t < 3.2 ? 0.3 : 0; }, say: [0.5, last[0], last[1]] } ] }, () => { if (button) button.show = false; done(); });
  }
  /* the mountain from far away, quite alone, and it sighs; then its crack from near: the smallest sneeze in the world, and one tiny stone; then Crumb, who listens */
  const PEAK = [-60, -163], NOOK = [-64.3, -162.8];
  function closing(done) {
    const y = ground(PEAK[0], PEAK[1]), cx = NOOK[0], cz = NOOK[1], cy = ground(cx, cz), at = now; if (!crack) crack = kit.thing('crack', [PEAK[0], y, PEAK[1]], { open: 0.5, yaw: 0.6 }); if (!crumb) crumb = { d: kit.add({ tribe: 'ice', light: 1, baby: 1 }), t: 0, ear: 0, jump: 0, x: cx, y: cy, z: cz }; const hx = kids[0].heap ? kids[2].heap : [35, 34, -5], H = [hx[0], hx[1], hx[2]]; stepCrumb(0);
    SPK.scene.play({ shots: [
      { secs: 3.6, cam: (t, u, as) => { const f = as && as < 1 ? 1.25 : 1, a = 0.5 - 0.35 * u; return { pos: [H[0] + Math.sin(a) * 11 * f, H[1] + 2.4, H[2] + Math.cos(a) * 11 * f], at: [H[0] - 0.4, H[1] - 0.2, H[2]], fov: 42, roll: 0 }; }, step(t, dt) { if (at(t, dt, 0.4) || at(t, dt, 1.3)) { const k = kids[t < 1 ? 0 : 3]; k.joy = 1; squeak(k, 0); } }, say: [0.3, '', 'All five are safe.'] },
      { secs: 4.4, cam: (t, u) => ({ pos: mix3([5, 89, -48], [-17, 98, -94], u), at: mix3([-58, 95, -163], [-61, 102, -163], u), fov: 37, roll: 0 }), start() { SPK.music.play(''); sound.play('sigh', { loud: 0.9 }); }, step(t, dt) { if (at(t, dt, 1.2) || at(t, dt, 1.7) || at(t, dt, 2.3)) fx.burst('huff', [PEAK[0], y + 3, PEAK[1]], { size: 5 }); }, say: [0.7, '', 'But the mountain was very sad.'] },
      { secs: 5.6, cam: (t, u) => ({ pos: mix3([-53.4, 102.8, -151.2], [-55.0, 103.8, -153.6], u), at: [-60.6, 107.7, -162.6], fov: 43, roll: 0 }), step(t, dt) {
         crack.open = 0.45 + 0.17 * sst(0.4, 0.9, t) * sst(1.6, 1.1, t) + 0.44 * sst(1.8, 3.0, t) * sst(3.32, 3.24, t) - 0.2 * sst(3.26, 3.32, t) * sst(4.3, 3.6, t); if (at(t, dt, 0.5)) sound.play('snore', { n: 0, loud: 0.35 });
         if (at(t, dt, 3.3)) { const o = [PEAK[0] + 1.6, ground(PEAK[0] + 1.6, PEAK[1] + 2.6) + 0.9, PEAK[1] + 2.6], gx = -62.6, gz = -158.3; fx.burst('huff', o, { size: 2.2 }); fx.burst('dust', o, { size: 0.9, n: 5 }); sound.play('sneeze'); sound.play('squeak', { n: 1, at: [cx, cy, cz], loud: 0.7 }); fly.cam.shake = 0.25; crumb.jump = 1; rocks.fall({ from: o, to: [gx, ground(gx, gz), gz], secs: 1.7, size: 0.12, kind: 'stone', hops: 3, end: 'dust' }); } }, say: [0.35, 'Old Grumbler', 'Ah ... ah ... tchoo!'] },
      { secs: 6.4, cam: (t, u, as) => { const f = as && as < 1 ? 1.2 : 1; return { pos: [-63.9 + 2.0 * f - 0.6 * u, 106.9 + 0.2 * u, -162.8 + 8.6 * f - 1.4 * u], at: [-64.2 + 0.1 * u, cy + 0.95, cz], fov: 42, roll: 0.02 }; }, step(t) { crumb.ear = sst(0.2, 0.9, t) * sst(3.7, 3.2, t); if (Math.random() < 0.05) fx.burst('huff', [PEAK[0] - 1, y + 0.6, PEAK[1] - 1], { size: 0.8 }); }, say: [[1.5, 'Crumb', 'It is not angry.'], [3.9, 'Crumb', 'It is COLD.']] } ], keep: false }, () => { rocks.quake = 0; crumb.d.shown = false; if (done) done(); });
  }
  /* Crumb jumps when it sneezes; then he puts his ear to the ground */
  function stepCrumb(dt) { if (!crumb) return; const c = crumb, q = c.d.pose, e = c.ear; c.t += dt; c.jump = Math.max(0, c.jump - dt * 1.1); const j = Math.sin(Math.min(1, (1 - c.jump) * 2.2) * PI) * (c.jump > 0 ? 1 : 0); q.x = c.x; q.y = c.y + 0.35 * j - 0.1 * e; q.z = c.z; q.yaw = -2.35 - 0.25 * e; q.scale = 0.75; q.t = c.t; q.fold = 1 - 0.8 * j; q.legs = 0; q.sit = (1 - e) * (1 - j); q.pitch = -0.30 * e; q.roll = 0.22 * e; q.lookPitch = -0.75 * e; q.lookYaw = 0.75 * e + 0.25 * Math.sin(c.t) * (1 - e); q.flap = (c.t * 2.5) % 1; q.glide = 0; q.turn = 0; q.jaw = j * 0.8; q.mood = j > 0.05 || c.jump > 0.35 ? 'surprised' : e > 0.3 ? 'calm' : 'sad'; q.moodK = 1; }

  /* ================================================= the chapter ================================================= */
  function put(u) { R.u = u; R.fore = 0; way(u, W); Object.assign(S, { mode: 'fly', x: W.x, y: W.y, z: W.z, yaw: W.yaw, pitch: 0, roll: 0, turn: 0, speed: 13, fold: 0, legs: 1, glide: 0.4, slow: 0 }); }
  function go() { if (kit.phase_ !== 'film' || !R.on) return; S.mode = 'fly'; R.v = 6; rocks.quake = 0.35; kit.phase('ride'); kit.ui.quiet(false); hush = S.t; if (iShout()) tell('Rocks! Press the arrow and shout!', 3600); else if (theySee()) tell('Listen! Your friend shouts LEFT or RIGHT', 3600); else if (iSee()) tell('Violet light: a rock lands there!', 3600); else tell('Fly where Button shouts!', 3200); }
  /* what those on your back think about it, in the quiet moments. [where, who, what] */
  const CHAT = [[312, 0, 'Again! Again!'], [424, 1, 'That rock looks like a potato.'], [434, 0, 'Bigger ones, please!'], [596, 3, 'I see a rock! No. A cloud.'], [746, 4, 'I am pushing!']], WHO = ['Pip', 'Dumpling', 'Snooze', 'Bubble', 'Spark'];
  function chat() { for (let i = 0; i < CHAT.length; i++) { const c = CHAT[i]; if (R.talked >> i & 1 || R.u < c[0]) continue; R.talked |= 1 << i; if (R.u > c[0] + 12 || !kids[c[1]] || kids[c[1]].at !== 'back' || (coming() && !coming().said) || waiting() < 1.4) continue; talk({ name: WHO[c[1]], tribe: LITTLE[c[1]].tribe, baby: 1 }, c[2], 1.8); return; } }
  /* the lost sparks, and the goat, who is already there */
  function treasures() {
    const A = SPK.a5; if (!A || !kit.sparks) return; const put = (f, id) => { const at = [0, -900, 0]; return { at, r: 5.5, when: () => { if (!A.now || A.now.id !== id || !A[f]) return false; const p = A[f](), q = SPK.acts.sparks.find(o => o.f === f); if (!p || !q) return false; q.at[0] = p[0]; q.at[1] = p[1]; q.at[2] = p[2]; return true; }, f }; };
    const l = kit.brave ? [{ at: beside(436, 12.5, 1, [0, 0, 0]), r: 5.5, when: () => R.on && !A.now && R.u > 372 && R.u < 450 }, put('sparkFall', 'fall'), put('sparkFork', 'gorge')] : [{ at: beside(356, -6, 12, [0, 0, 0]), r: 5.5, when: () => R.on && !A.now && R.u > 262 && R.u < 372 }, put('sparkCloud', 'cloud'), put('sparkGorge', 'gorge')]; kit.sparks(l); l.forEach((q, i) => { SPK.acts.sparks[i].f = q.f; });
    goat = null; A.kept(); if (can('ledge')) { way(GOAT, Q); let k = 9; for (; k < 24; k += 0.5) if (ground(Q.x + Math.cos(Q.yaw) * k, Q.z - Math.sin(Q.yaw) * k) > Q.y + 1.2) break; k = Math.max(k, 13.5); const x = Q.x + Math.cos(Q.yaw) * k, z = Q.z - Math.sin(Q.yaw) * k, l2 = rocks.ledge([x, Q.y - 1, z], Q.yaw + PI / 2); l2.glow = 0; goat = { x: x - Math.cos(Q.yaw) * 3.4, y: Q.y - 0.95, z: z + Math.sin(Q.yaw) * 3.4, yaw: Q.yaw - PI * 0.8, size: 1.15, id: 0, r: 8 }; }
  }
  const GOAT = 317; let goat = null;
  function goatStep(dt) { const A = SPK.a5; if (!A) return; const w = A.want, g = bigFor > 0 && called && S.t < called.till + 0.2 && R.on ? called.go : ''; A.guide = R.on && !A.now; if (A.guide) { w.x = g === 'left' || called && g && called.go2 === 'left' ? -1 : g === 'right' ? 1 : 0; w.y = g === 'up' ? 1 : 0; w.flap = kit.phase_ === 'slide'; w.power = w.slow = false; } const on = !!goat && R.on && !A.now && R.u > GOAT - 130 && R.u < GOAT + 40; if (on !== !!A.zooOn) { A.zooOn = on; A.zoo(on); if (!on && !A.now) A.goats.length = 0; } if (kids.length && (kit.phase_ === 'heap' || kit.phase_ === 'end' || kit.phase_ === 'after' || kit.phase_ === 'landing')) { const m = fly.middle; A.meadow(m[0] + (partner() ? 4.8 : 0.4), m[1] + 6.2, 2.5, dt); } if (on) { if (A.goats[0] !== goat) { A.goats.length = 0; A.goats.push(goat); } A.herd(dt); } }
  /* on another day: at the beginning of a later part */
  function onFrom(k) { filmOver = true; S.mode = 'fly'; R.v = 8; kit.ui.quiet(false); hush = S.t; SPK.chapters[5].jump(k < 4 ? LIFT - 14 : SLIDE - 12); if (k === 2 || k === 3) SPK.acts.done.cloud = 1; if (k === 3) SPK.acts.done.fall = 1; if (k > 4) SPK.acts.done.gorge = 1; }
  function down() { R.from = R.hits; kit.phase('slide'); gap = 34; effort = 0.5; due = 0; kit.reach(5); }
  /* back from an act onto the way */
  function part(k) { if (SPK.a5 && R.hits === R.from) SPK.a5.clean(k); }   // (a part without one bonk)
  function again() { R.from = R.hits; fly.cam.snap = true; R.vs = R.vh = 0; R.high = Math.max(R.high, 0); R.v = 11; R.lift = 0; R.far.t = -9; R.hurt = 9; hideArrow(); label(''); fly.gift = GIFTS[S.tribe][0]; kit.ui.pulse('power', false); kit.ui.pulse('flap', false); kit.ui.arrow(null); SPK.sky.auto = false; if (button) { button.bonk = 0; button.fore = 16; button.side = 3; button.vs = 0; button.high = 4; } if (R.next === 3) { R.u = Math.max(R.u, BACK_AT); kit.reach(3); } kit.phase('ride'); }
  let hush = 0, flashAt = 6, early = '', earlyTill = 0;
  SPK.chapters[5] = {
    name: 'Left! Left! LEFT!', short: 'Fetch the little ones from the falling mountain', place: 'bay', hour: 'storm',
    prepare: LITTLE.map(l => () => dragon.prepare(l.tribe, { light: 1, baby: 1 })).concat([() => dragon.prepare('ice', { light: 1, baby: 1 }), () => dragon.prepare('night', { light: 1 })]),
    job: (t, o) => (!o ? (t === 'night' ? 'You see where rocks will land' : 'Button shouts, you fly') : t === 'night' ? (o === 'night' ? 'You both see the rocks' : 'You see the rocks and shout') : o === 'night' ? 'Your friend shouts, you fly' : 'You both carry the little ones'),
    begin() { put(0); },
    start(from) {
      SPK.chapters[5].lend.view = null; Object.assign(R, { on: true, u: 0, v: 0, next: 0, beat: 0, side: 0, vs: 0, high: 0, vh: 0, fore: 0, idle: 9, hurt: 9, safe: 0, help: 0, row: 0, hits: 0, front: 0, perch: 0, duck: 0, dip: 0, turn: 0, pile: 0, push: 0, lift: 0, close: 0, whirl: false, gone: false, told: 0, flown: false, ran: false, shave: 0, mark: false, from: 0, talked: 0 }); R.far.t = -9; if (ghost) delete ghost.show; ghost = null; falls = []; kids = []; ledges = []; button = crumb = crack = null; held.length = 0; gap = 30; effort = 0.6; waked = filmOver = friendOver = ended = false; called = null; swapped = 1; asked = 0; roaring = 0; lastSaid = ''; quietTill = 0; flashAt = 5; for (const b of BEATS) { b.when = 0; b.judged = b.hit = b.said = false; b.best = 99; }
      fly.dive = false; oldLook = fly.look; fly.look = look; SPK.sky.auto = false; put(0); setLedges(); hire(); treasures(); kit.phase('film'); kit.mood(''); SPK.music.play('storm'); kit.ui.quiet(true); fly.shape(); fly.cam.snap = true; stepButton(0.01); if (from > 0) { onFrom(from); return; } opening(() => { filmOver = true; two.send({ t: 'm5go' }); go(); });
    },
    stop() { SPK.chapters[5].lend.view = null; if (ghost) { delete ghost.show; ghost = null; } if (oldLook) { fly.look = oldLook; oldLook = null; } R.on = false; hideArrow(); label(''); marks(-1); cover(0, 0); wall.up = 0; rocks.more = null; SPK.sky.auto = true; if (SPK.me && SPK.me.pose) { SPK.me.pose.mood = 'calm'; SPK.me.pose.moodK = 0; } rocks.sounds = true; rocks.seer = false; rocks.quake = 0; falls = []; kids = []; ledges = []; button = crumb = crack = null; held.length = 0; fly.gift = GIFTS[S.tribe][0]; if (kit.ui) { kit.ui.quiet(false); kit.ui.pulse('flap', false); kit.ui.pulse('power', false); } fly.cam.snap = true; },
    step(dt) {
      const ph = kit.phase_; if (ph !== 'ride' && plate) { label(''); fly.gift = GIFTS[S.tribe][0]; kit.ui.pulse('power', false); } if (bigFor > 0 && (bigFor -= dt) <= 0) hideArrow(); if (roaring > 0) { roaring -= dt; S.jaw = Math.max(S.jaw, sst(0, 0.2, roaring)); if (ph === 'perch' || ph === 'ride') fly.gift = roaring > 0 ? 'none' : GIFTS[S.tribe][0]; } rocks.seer = ph !== 'slide' && ph !== 'gulp' && ph !== 'film' && (iSee() || (S.tribe === 'sea' && S.breath > 0.3));
      if (R.on && ph !== 'dawn' && ph !== 'gulp') { flashAt -= dt; if (flashAt < 0) { flashAt = 6 + Math.random() * 6; if (ph !== 'film' && ph !== 'slide') { for (const k of kids) if (k.at === 'back') k.start = 0.75 + 0.05 * k.i; const a = S.yaw + (Math.random() - 0.5) * 1.1; SPK.sky.flash(0.55 + 0.4 * Math.random(), [S.x - Math.sin(a) * 240, 120, S.z - Math.cos(a) * 240]); sound.play('thunder', { n: Math.random() < 0.4 ? 0 : 1 }); } } }
      R.close = ease(R.close, ph === 'perch' && R.next === 3 && kids[3].at === 'back' && kids[3].on === 'me' && kids[3].t < 2.75 ? 1 : 0, 3.4, dt); R.perch = clamp(R.perch + (ph === 'perch' ? dt : -dt) * 1.1, 0, 1); R.front = ph === 'slide' ? Math.min(1, R.front + dt / 1.5) : ph === 'dawn' || (ph === 'gulp' && R.front > 1) ? Math.min(2, R.front + dt / 6.5) : R.front;
      if (ph === 'film') { S.pitch = S.roll = S.turn = 0; S.slow = 0.5; way(R.u, W); S.x = W.x; S.y = W.y + 0.5 * Math.sin(S.t * 1.3); S.z = W.z; S.yaw = W.yaw; S.legs = 1; S.fold = 0; S.speed = 4; S.lift = 0; fly.shape(); if (friendOver && !filmOver && SPK.scene.on) SPK.scene.skip(); }
      else if (ph === 'ride') {
        if (SPK.a5 && R.next === 3 && R.u > LIFT && !R.flown) { R.flown = true; part(0); SPK.a5.play('cloud', () => SPK.a5.play('fall', () => { again(); })); return; }
        rocks.quake = ease(rocks.quake, 0.35, 0.8, dt); onward(dt); const l = LEDGES[R.next]; if (l) { if (R.u > l.u - 0.5) { if (lead()) R.u = l.u; R.v = Math.min(R.v, 2); kit.phase('perch'); ride(dt, null); } else { ride(dt, null); lights(ledges[R.next], dt); } } else { ride(dt, null); if (R.u > SLIDE) { if (SPK.a5 && !R.ran) { R.ran = true; R.mark = R.mark || R.hits !== R.from; SPK.a5.play('gorge', () => { again(); down(); }); return; } down(); } }
        const b = BEATS[R.beat]; if (b && R.u > b.u - 90 && R.u < b.u && eta(b.u - R.fore) <= b.secs) { R.beat++; release(b); if (button && !button.bonk && !kit.brave) yell(b); else if (early === b.go && S.t < earlyTill) { b.said = true; called = { go: b.go, till: b.when }; bigFor = b.when - S.t; } } if (kit.brave && button && !button.bonk) for (let i = Math.max(0, R.beat - 4); i < R.beat; i++) { const x = BEATS[i]; if (!x.said && !x.judged && S.t > x.when - (extra(x) ? extra(x).late : 2)) yell(x); } gifts(dt); chat(); if (iShout()) shouting(dt); else late(dt);
      } else if (ph === 'perch') perch(dt); else if (ph === 'slide') { onward(dt); ride(dt, null); slide(dt); if (R.u > DAWN - 12) { chase = null; if (!R.mark) part(4); kit.phase('gulp'); } }
      else if (ph === 'gulp') { onward(dt); ride(dt, null); gulp(dt); if (kit.clock > 3.6) kit.phase('dawn'); }
      else if (ph === 'dawn') { onward(dt); ride(dt, null); dawn(dt); if (R.u > END - 6) { R.on = false; swapped = 0; heap(); C0(); fly.land(); kit.ui.quiet(true); kit.phase('landing'); } }
      else if (ph === 'landing') { fly.wide = ease(fly.wide, 1, 1.2, dt); if (S.mode === 'stand') { kit.phase('heap'); sound.play('land'); tmp[0] = S.x; tmp[1] = S.y; tmp[2] = S.z; fx.burst('dust', tmp, { size: 1.4 }); } }
      else if (ph === 'heap') {
        fly.wide = ease(fly.wide, 1, 1.2, dt); const c = kit.clock; ORDER.forEach((i, n) => { const k = kids[i]; if (k.at !== 'down' && c > 0.5 + n * 0.62 + (n === 4 ? 0.7 : 0)) { k.from[0] = k.p.x; k.from[1] = k.p.y; k.from[2] = k.p.z; k.at = 'down'; k.t = 0; k.lay = false; k.dozing = k.sleepy; sound.play('gust', { at: k.from, loud: 0.3 }); } }); if (kit.at(1.6, dt)) sound.play('fanfare'); if (kit.at(5.0, dt)) talk({ name: 'Snooze', tribe: 'rain', baby: 1 }, 'Are we there yet?', 2.2); if (c > 7.2 && !ended) { ended = true; kit.phase('end'); closing(() => { SPK.music.play('bay'); kit.phase('after'); kit.finish('All five are safe!', partner() ? 'What a team! But the mountain is cold ...' : 'But the mountain is cold ...', [['m6', 'Next chapter'], ['on', 'Fly on'], ['title', 'Back to the book']]); }); }
      } else if (ph === 'after' && S.mode !== 'stand') fly.wide = ease(fly.wide, partner() ? 1 : 0, 1, dt);
      if (R.on) stepButton(dt); else if (button) homeward(dt); company(dt); goatStep(dt);
    },
    /* what the other iPad must know: how far the way has been flown (the one that opened the room says it) */
    share: () => ({ u: Math.round(R.u * 100) / 100, v: Math.round(R.v * 100) / 100, p: kit.phase_ === 'film' ? 0 : 1 }),
    heard(w) { if (!two.host && typeof w.u === 'number' && typeof w.v === 'number' && w.p && w.u >= 0 && w.u < 2000 && Math.abs(w.v) < 60) { R.far.u = w.u; R.far.v = w.v; R.far.t = S.t; } },
    news(m) { if (m.t === 'm5go') { friendOver = true; if (!filmOver && SPK.scene.on) SPK.scene.skip(); } else if (m.t === 'woke') { waked = true; } else if (m.t === 'hit') { const b = BEATS[m.b]; if (b) b.theirs = true; let n = 0; for (const k of kids) if (k.on === 'mate' && k.at === 'back') { k.at = 'toss'; k.t = -0.05 * n++; } if (n) sound.play('squeak', { n: 2 }); } else if (m.t === 'call' && WORD[m.go] && partner()) { const b = coming(); const n = partner().n; tmp[0] = n.x; tmp[1] = n.y + 2; tmp[2] = n.z; if (b && b.go === m.go) { b.said = true; call(b, tmp, 'Your friend'); } else { early = m.go; earlyTill = S.t + 2.4; call({ go: m.go, when: S.t + 2.4 }, tmp, 'Your friend'); } } },   // (your friend flies ahead and sees a rock a moment before it is there for you)
    /* the other child has gone: its little ones come over to you, and Button shouts if nobody else can see the rocks */
    alone() { R.gone = true; let n = 0; for (const k of kids) if (k.on === 'mate' && k.at !== 'ledge') { if (k.at === 'down') continue; k.from[0] = k.p.x; k.from[1] = k.p.y; k.from[2] = k.p.z; k.on = 'me'; k.at = 'hop'; k.t = -0.15 * n++; k.long = 1.7; } waked = kit.phase_ === 'perch'; hire(); label(''); fly.gift = GIFTS[S.tribe][0]; },
    /* for the acts (a5.js) */
    lend: { R, BEATS, LEDGES, spot, way, beside, W, talk, tell, call, show, hideArrow, label, marks, cover, partner, lead, iSee, theySee, iCarry, theyCarry, whose, company, hire, seat, squeak, hop, OUCH, PHEW, WORD, lerp, get kids() { return kids; }, get button() { return button; }, get plate() { return plate; }, view: null },
    more() { kit.phase('after'); }, get call() { return coming(); }, get arrow() { return bigFor > 0 && called && S.t < called.till ? called.go : null; }, R, BEATS, beside, wall, wallAt, get button() { return button; }, get kids() { return kids; },   // (for trying it out)
    /* and to look at a later part at once: as if the way had been flown so far already */
    jump(u) { if (kit.phase_ === 'film' && SPK.scene.on) SPK.scene.skip(); R.u = u; R.next = 0; for (let i = 0; i < 5; i++) if (LEDGES[i].u < u) { const k = kids[i]; R.next = i + 1; k.on = whose(i); k.at = 'back'; k.asleep = false; k.back = i === 2 ? 1 : 0; } kit.count = R.next; R.beat = BEATS.findIndex(b => b.u > u + 44); if (R.beat < 0) R.beat = BEATS.length; if (button) { button.fore = 16; button.bonked = u > BONK - 20; } fly.cam.snap = true; kit.phase('ride'); },
  };
  /* everybody who is with you, in every picture, also while an act is played */
  function company(dt) {
    const ph = kit.phase_; forward(dt); stepRocks(dt); stepHeld(dt); lantern(); for (const k of kids) stepKid(k, dt); stepCrumb(dt); if (kids[3] && kids[3].then > 0 && (kids[3].then -= dt) <= 0) talk('You', 'I can not see at all!', 2); if (R.on && ph !== 'film') { let n = 0; for (const k of kids) if (k.at !== 'ledge') n++; marks(n); tmp[0] = lerp(S.x, SPK.cam[0], 0.34); tmp[1] = lerp(S.y, SPK.cam[1], 0.34) + 2.5; tmp[2] = lerp(S.z, SPK.cam[2], 0.34); SPK.light(tmp, 20, GLOW, (1.25 - 0.55 * Math.min(1, R.front)) * (1 - 0.6 * R.close));   // (from your side: so what you see of your dragon and of the little ones is never black)
       
        if (R.close > 0.05) { const h = dragon.spot(SPK.me, 'head', HEAD); for (let i = 0; i < 3; i++) tmp[i] = h.p[i] + h.f[i] * 4.5; tmp[1] += 2.6; SPK.light(tmp, 13, GLOW, 0.95 * R.close); }
        const me = SPK.me.pose; me.mood = R.hurt < 1.6 || (R.close > 0.3 && kids[3].t < 1.9) ? 'surprised' : R.close > 0.3 ? 'cross' : ph === 'slide' || ph === 'gulp' ? 'scared' : ph === 'dawn' ? 'happy' : 'calm'; me.moodK = me.mood === 'calm' ? 0 : 1; }
  }
  /* before landing, the usual camera takes over where this one is */
  function C0() { const C = fly.cam; C.yaw = S.yaw; C.pitch = 0; C.fov = cam.fov; C.snap = false; }
  /* Button comes home with you and sits down on the grass */
  function homeward(dt) { const o = button, p = o.p, gx = fly.middle[0] - 9.5, gz = fly.middle[1] - 4.2, gy = fly.floor(gx, gz); if (!o.down) { p.face = PI - 0.1; kit.steer(p, gx, gy + 6 * (1 - sst(0, 3, kit.phase_ === 'landing' ? kit.clock : 9)), gz, 17, 2.4, dt); p.jaw = 0; if (Math.hypot(p.x - gx, p.z - gz) < 2.5 && kit.phase_ !== 'landing') { o.down = 0.001; o.p0 = [p.x, p.y, p.z, p.yaw]; } } else { o.down = Math.min(1, o.down + dt * 1.1); const k = sst(0, 1, o.down); p.x = lerp(o.p0[0], gx, k); p.y = lerp(o.p0[1], gy, k); p.z = lerp(o.p0[2], gz, k); p.yaw = o.p0[3] + turnTo(o.p0[3], PI - 0.1) * k; p.pitch *= 1 - k; p.roll *= 1 - k; p.legs = 1 - sst(0.4, 0.9, o.down); p.fold = sst(0.8, 1, o.down); p.turn = 0; p.flap = (p.flap + dt * 1.3 * (1 - k)) % 1; p.t += dt; p.look = 0.4 * Math.sin(p.t * 0.7) - 0.3; } p.spin = 0; kit.put(o.d, p, 1); o.d.pose.mood = 'happy'; o.d.pose.moodK = 1; }
  /* a NightWing with a friend: while a rock is coming, the big button is the shout. Nobody has to choose, the arrow on it is always the right one */
  let pressed = false; function shouting() {
    const b = coming(), I = fly.input, ready = b && !b.sent && S.t < b.when - 0.25; label(ready ? b.go : ''); fly.gift = ready || (b && b.sent) ? 'none' : GIFTS[S.tribe][0]; kit.ui.pulse('power', !!ready); if (ready && I.power && !pressed) { b.sent = true; two.send({ t: 'call', go: b.go }); roaring = 0.7; sound.play(b.go, { n: b.more || 0 }); show(b.go, 0.8); SPK.scene.voice.say(WORD[b.go], 'You'); tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; fx.burst('wind', tmp, { size: 1.4, dir: [0, 0.3, 0] }); } pressed = I.power; for (const x of BEATS) if (x.judged) x.sent = false;
  }
  /* nobody has shouted (your friend was busy, or you see the rocks yourself): for the first two rocks, and when you have been hit before, somebody shouts all the same, a little late */
  function late() { const b = coming(); if (!b || b.said || (button && !button.bonk) || (!kit.brave && R.help < 1 && b.u > 160 && !(iSee() && R.hits > 0) && !partner()) || S.t < b.when - (partner() ? 2.0 : 1.9)) return; b.said = true; tmp[0] = S.x; tmp[1] = S.y + 3; tmp[2] = S.z; call(b, tmp, kids[0] && kids[0].on === 'me' && kids[0].at === 'back' ? 'Pip' : 'You'); }
})();
