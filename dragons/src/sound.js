/* ===== All the sounds. Nearly nothing is recorded: noise, flames, bells, strings and one rough throat are worked out in plain numbers while the
   page loads, and every sound is put together from them at the moment it is wanted. Children wear headphones: it should be warm, big and
   funny, but never sudden and never shrill ===== */
(function () {
  'use strict';
  const SPK = window.SPK, TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), now = () => performance.now(), any = (a, b) => a + (b - a) * Math.random(), pick = l => l[Math.floor(Math.random() * l.length)], maybe = p => Math.random() < p, hz = s => 220 * Math.pow(2, s / 12);   // (hz: a note, counted in half steps from the A below the middle of the piano)

  /* ---------- the larder: what everything is made of. Each recipe stops for breath every thousand samples, so that the work can be spread
                thinly over the time the page loads and never holds up a picture. The chance in here is the same on every iPad ---------- */
  let seed = 7; const n2 = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648, n1 = () => n2() * 0.5 + 0.5, BITE = 1024;
  const fold = (a, n) => { const x = a.length - n; for (let i = 0; i < x; i++) { const k = i / x; a[i] = a[i] * Math.sqrt(k) + a[n + i] * Math.sqrt(1 - k); } return a.subarray(0, n); };   // (the end flows into the beginning, so a loop has no seam)
  /* adds one small knock to a loop (round the end, if need be): it rings at hz, begins within `soft` seconds and is a third as loud after `sec`. rough: 0 a clean ring, 1 or more: a crack of noise around that pitch */
  function knock(a, at, r, hz, sec, v, soft, rough) { const n = a.length, len = Math.min(n, Math.round(sec * r * 6)), q = Math.exp(-1 / (sec * r)), p = Math.max(1, soft * r), w = TAU * hz / r; let j = Math.floor(at) % n, ph = 0, e = v; for (let i = 0; i < len; i++) { ph += w * (1 + rough * n2()); a[j] += Math.sin(ph) * (i < p ? e * i / p : e) * (i > len - 40 ? (len - i) / 40 : 1); e *= q; if (++j === n) j = 0; } }
  /* adds one steady or fading tone. fade: seconds until it is a third as loud (0: never), rise: how gently it begins */
  function* tone(a, r, hz, v, fade, rise, ph) {
    const w = TAU * hz / r, c = Math.cos(w), s = Math.sin(w), d = fade ? Math.exp(-1 / (fade * r)) : 1, up = Math.floor(rise * r); let x = Math.sin(ph || 0), y = Math.cos(ph || 0), e = v, i = 0;
    for (; i < up; i++) { a[i] += x * e * (0.5 - 0.5 * Math.cos(Math.PI * i / up)); const t = x * c + y * s; y = y * c - x * s; x = t; e *= d; }
    while (i < a.length) { for (const m = Math.min(a.length, i + BITE * 4); i < m; i++) { a[i] += x * e; const t = x * c + y * s; y = y * c - x * s; x = t; e *= d; } yield; }
  }
  function* throat(weak, wobble, uneven, breath) {
    const r = 32000, a = new Float32Array(80000); let at = 0, lp = 0, wob = 0;
    for (let b = 0; b < 240; b++) {
      wob += 0.35 * (n2() * wobble - wob); const odd = b & 1, T = Math.round(320 * (1 + wob + (odd ? 1 : -1) * (1 - weak) * 0.055)), v = (odd ? weak : 1) * (1 + uneven * n2()), up = 0.44 * T, dn = 0.17 * T;
      for (let i = 0; i < T; i++) { const open = i < up ? Math.sin(Math.PI * i / up) * 0.36 : i < up + dn ? -Math.sin(Math.PI / 2 * (i - up) / dn) : 0; lp += 0.70 * (open * v + n2() * breath * (i < up + dn ? 1 : 0.25) - lp); a[at + i] = lp * 0.6; }   // (the air rushes through, then the throat snaps shut: that snap is what gives a voice its colour)
      at += T; if (b % 3 === 2) yield;
    }
    return [r, a.subarray(0, at)];
  }
  const RECIPES = {
    /* plain hiss */
    *hiss() { const a = new Float32Array(100000); for (let i = 0; i < a.length;) { for (const e = Math.min(a.length, i + BITE); i < e; i++) a[i] = n2() * 0.5; yield; } return [44100, a]; },
    /* moving air: soft noise with more depth than hiss, different in each ear */
    *air() { const n = 132000, ch = []; for (let c = 0; c < 2; c++) { const a = new Float32Array(n + 6000); let p = 0, q = 0, s = 0, lo = 0; for (let i = 0; i < a.length;) { for (const e = Math.min(a.length, i + BITE); i < e; i++) { const w = n2(); p = 0.9953 * p + w * 0.099; q = 0.926 * q + w * 0.297; s = 0.35 * s + w * 1.05; const v = p + q + s + w * 0.18; lo += 0.013 * (v - lo); a[i] = (v - lo) * 0.24; } yield; } ch.push(fold(a, n)); } return [22050, ...ch]; },
    /* a bell, struck softly, 440 beats a second: a few clean partials that die away one after the other, the high ones first */
    *bell() { const r = 32000, a = new Float32Array(r * 3.4); for (const [k, v, d] of [[0.5, 0.10, 1.5], [1, 0.54, 1.25], [1.0035, 0.13, 1.4], [2, 0.21, 0.75], [2.995, 0.095, 0.40], [4.16, 0.055, 0.22], [5.42, 0.026, 0.12]]) yield* tone(a, r, 440 * k, v, d, 0.004); for (let i = 0; i < 24000; i++) a[a.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / 24000); return [r, a]; },
    /* two throats that are not quite clean: 100 beats a second of voice, every second beat a little weaker, none quite like the last. The rough one is for old grumblers and mountains, the other one for young dragons */
    *growl() { return yield* throat(0.60, 0.045, 0.22, 0.17); }, *call() { return yield* throat(0.86, 0.026, 0.14, 0.12); },
    /* a plucked string, 220 beats a second: a little noise runs round and round and gets softer at every turn */
    *pluck() { const r = 32000, a = new Float32Array(r * 1.7), P = r / 220 - 0.5, ip = Math.floor(P), f = P - ip; let lp = 0, l2 = 0, dc = 0; for (let i = 0; i < a.length;) { for (const e = Math.min(a.length, i + BITE); i < e; i++) { let x = 0; if (i < ip + 1) { lp += 0.30 * (n2() - lp); l2 += 0.45 * (lp - l2); x = l2 * Math.sin(Math.PI * (i + 1) / (ip + 2)) * 1.9; } const j = i - ip, g = j > 1 ? a[j] * (1 - f) + a[j - 1] * f : 0, h = j > 2 ? a[j - 1] * (1 - f) + a[j - 2] * f : 0; a[i] = x + (g * 0.52 + h * 0.48) * 0.9965; } yield; } for (let i = 0; i < a.length; i++) { dc += 0.004 * (a[i] - dc); a[i] -= dc; } for (let i = 0; i < 12000; i++) a[a.length - 1 - i] *= i / 12000; return [r, a]; },
    /* a fire that is blown: a roaring body that laps and flaps, with crackling in it */
    *fire() {
      const r = 32000, n = 160000, a = new Float32Array(n + 8000); let p = 0, q = 0, lo = 0, s = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < a.length;) { for (const e = Math.min(a.length, i + BITE); i < e; i++) { const w = n2(); s += 0.0028 * (n2() - s); let m = 0.80 + 15 * s; m *= m; p = 0.9967 * p + w * 0.099; q = 0.949 * q + w * 0.297; const v = p + q + w * 0.30, y = w * m + 1.9880 * y1 - 0.98900 * y2; y2 = y1; y1 = y; lo += 0.010 * (v - lo); a[i] = (v - lo) * m * 0.17 + (y - y2) * 0.030; } yield; }
      const b = fold(a, n); for (let k = 0; k < 330; k++) { const z = n1(); knock(b, n1() * n, r, 800 + 3000 * n1() * n1(), 0.0012 + 0.004 * n1(), 0.10 + 1.15 * z * z * z * z * z, 0.0004, 1.3); if (k % 6 === 5) yield; } return [r, b];
    },
    /* a fire that burns by itself: mostly quiet lapping, then two or three cracks at once */
    *lamp() {
      const r = 32000, n = 224000, a = new Float32Array(n + 8000); let p = 0, lo = 0, s = 0; for (let i = 0; i < a.length;) { for (const e = Math.min(a.length, i + BITE); i < e; i++) { const w = n2(); s += 0.0014 * (n2() - s); let m = 0.62 + 20 * s; m *= m; p = 0.978 * p + w * 0.15; lo += 0.012 * (p - lo); a[i] = (p - lo) * m * 0.30; } yield; }
      const b = fold(a, n); let t = 0; for (let k = 0; k < 150; k++) { t += n1() < 0.6 ? n1() * 0.035 : n1() * 0.13; const z = n1(); knock(b, t * r, r, 450 + 2200 * n1() * n1(), 0.0020 + 0.006 * n1(), 0.12 + 0.70 * z * z * z, 0.0006, 1.0); if (k % 6 === 5) yield; } return [r, b];
    },
    /* a small canyon in numbers: what a clap would sound like in it. Everything that should sound far or big is sent through this */
    *room() {
      const r = 48000, n = 76800, ch = []; for (let c = 0; c < 2; c++) { const a = new Float32Array(n); let l = 0, m = 0, e = 1, k = 0.42; const d = Math.exp(-1 / (0.28 * r)); for (let i = 0; i < n;) { for (const z = Math.min(n, i + BITE); i < z; i++) { l += k * (n2() - l); m += k * (l - m); a[i] = i < 900 ? 0 : m * e * Math.min(1, (i - 900) / 2400) * (i > n - 9000 ? (n - i) / 9000 : 1); e *= d; } k = Math.max(0.055, k * 0.968); yield; }
        for (const [t, v] of c ? [[0.027, 0.30], [0.049, 0.24], [0.083, 0.20], [0.121, 0.12]] : [[0.021, 0.32], [0.041, 0.25], [0.071, 0.21], [0.108, 0.14]]) for (let i = 0; i < 260; i++) a[Math.round(t * r) + i] += v * (0.5 - 0.5 * Math.cos(TAU * i / 260)) * 0.22 * (0.7 + 0.3 * n2()); ch.push(a); } return [r, ...ch];
    },
    /* three soft voices that are not quite in tune, 220 beats a second. Every tone fits a whole number of times, so it goes round for ever */
    *pad() { const r = 22050, a = new Float32Array(r * 4); let k = 0; for (const hz of [220, 219.25, 221]) for (let h = 1; h < 9; h++) yield* tone(a, r, hz * h, 0.24 * Math.pow(h, -1.75) * (k < 8 ? 1 : 0.32), 0, 0, (k++ * 2.4) % TAU); return [r, a]; },
    /* little stones coming down after the mountain has coughed; the last ones take their time */
    *stones() { const r = 32000, a = new Float32Array(r * 3.2); for (let k = 0; k < 74; k++) { const t = 0.02 + 1.9 * Math.pow(n1(), 1.7), z = 1 - t / 2.4; for (let h = 0; h < 2; h++) knock(a, (t + h * (0.03 + 0.05 * n1())) * r, r, 620 + 1500 * n1() * n1(), 0.005 + 0.010 * n1(), (0.20 + 0.55 * n1() * n1()) * z * (h ? 0.5 : 1), 0.0009, 0.35); if (k % 3 === 2) yield; } for (const [t, hz, v] of [[2.08, 980, 0.62], [2.42, 1220, 0.52], [2.55, 1130, 0.40], [2.82, 860, 0.50]]) knock(a, t * r, r, hz, 0.012, v, 0.0009, 0.25); return [r, a]; },
    /* breath of ice: a thin hiss that sings like the rim of a glass, with tiny tinkles */
    *frost() {
      const r = 44100, n = 150000, a = new Float32Array(n + 8000), q = 1 - Math.PI * 60 / r, qq = q * q; let h1 = 0, h2 = 0, s = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0;
      for (let i = 0; i < a.length;) { const u = TAU * i / n, A = 2 * q * Math.cos(TAU * 2140 * (1 + 0.06 * Math.sin(3 * u)) / r), B = 2 * q * Math.cos(TAU * 2960 * (1 + 0.05 * Math.sin(2 * u + 1)) / r), C = 2 * q * Math.cos(TAU * 4010 * (1 + 0.05 * Math.sin(5 * u + 2)) / r);   // (the ringing wanders a little: a tone that stands still would soon hurt)
        for (const e = Math.min(a.length, i + BITE); i < e; i++) { const w = n2(); s += 0.0009 * (n2() - s); h1 += 0.20 * (w - h1); h2 += 0.46 * (w - h2); const m = 0.7 + 14 * s, x = w + A * a1 - qq * a2, y = w + B * b1 - qq * b2, z = w + C * c1 - qq * c2; a2 = a1; a1 = x; b2 = b1; b1 = y; c2 = c1; c1 = z; a[i] = (h2 - h1) * 0.30 * m + x * 0.0026 * m + y * 0.0024 + z * 0.0014 * m; } yield; }
      const b = fold(a, n); for (let k = 0; k < 60; k++) { knock(b, n1() * n, r, 1700 + 2300 * n1(), 0.018 + 0.05 * n1(), 0.03 + 0.12 * n1() * n1(), 0.0014, 0); yield; } return [r, b];
    },
    /* bubbles: big slow ones first, then smaller and fewer. Each is a tiny tone that slides up while it dies away */
    *bub() { const r = 32000, a = new Float32Array(r * 2.3); for (let k = 0; k < 64; k++) { const u = (k + n1()) / 64, z = n1(), hz = 300 + 1500 * z * z * (0.35 + 0.65 * u), d = Math.min(0.055, 16 / hz), up = 1.25 + 0.9 * n1(), len = Math.round(d * r * 4.5), v = (0.30 + 0.55 * n1()) * (1.05 - 0.75 * u) * Math.pow(420 / hz, 0.35), w = TAU * hz / r; let j = Math.round((0.01 + 1.95 * Math.pow(u, 1.25)) * r), ph = 0; for (let i = 0; i < len && j < a.length; i++, j++) { const x = i / len; ph += w * (1 + (up - 1) * x); a[j] += Math.sin(ph) * v * Math.min(1, i / 70) * Math.exp(-i / (d * r)) * (1 - x); } if (k % 6 === 5) yield; } return [r, a]; },
    /* small wet spits, one after the other, never quite evenly */
    *spits() {
      const r = 32000, n = 83200, a = new Float32Array(n); let t = 0.02;
      for (let k = 0; k < 17; k++) { const len = Math.round((0.045 + 0.035 * n1()) * r), hz = 1900 + 1100 * n1(), v = 0.55 + 0.45 * n1(), dr = 520 + 380 * n1(); let y1 = 0, y2 = 0, ph = 0, j = Math.round(t * r) % n; for (let i = 0; i < len + 1400; i++) { const u = i / len, w = TAU * hz * (1 - 0.55 * Math.min(1, u)) / r, e = u < 1 ? Math.min(1, u * 9) * (1 - u) * (1 - u) : 0, y = n2() * e * v + 1.80 * Math.cos(w) * y1 - 0.81 * y2, o = y - y2; y2 = y1; y1 = y; const z = i - len * 0.6; ph += TAU * dr * (1 + 0.9 * clamp(z / 1400, 0, 1)) / r; a[j] += o * 0.12 + (z > 0 && z < 1400 ? Math.sin(ph) * 0.16 * v * Math.sin(Math.PI * z / 1400) : 0); if (++j === n) j = 0; } t += 0.105 + 0.095 * n1(); yield; }
      return [r, a];
    },
  };
  const LOOPS = { hiss: 1, air: 1, growl: 1, call: 1, fire: 1, lamp: 1, pad: 1, frost: 1, spits: 1 }, larder = {}, pots = {}, menu = Object.keys(RECIPES); let dish = null, cooked = 0;
  const fill = (b, l) => { for (let c = 1; c < l.length; c++) b.getChannelData(c - 1).set(l[c]); return b; };
  /* works for at most ms thousandths of a second, and says true when everything is ready. What is ready is handed to the browser at once, if it takes it without an audio context (older ones do not: then pot() does it later) */
  function cook(ms) { const t0 = now(); while (menu.length) { if (!dish) dish = RECIPES[menu[0]](); const s = dish.next(); if (s.done) { const l = s.value, k = menu.shift(); dish = null; larder[k] = l; try { pots[k] = fill(new AudioBuffer({ numberOfChannels: l.length - 1, length: l[1].length, sampleRate: l[0] }), l); larder[k] = 0; } catch (e) { /* later, then */ } } if (now() - t0 > ms) break; } cooked += now() - t0; return !menu.length; }

  /* some sounds are recordings that lie beside the page (a whale, thunder and falling rocks, a crowd, a man's cough and sigh, which played slowly become a mountain's). They come when the music says that the story will soon need them; until then, or without internet, a sound of our own stands in */
  const TAPES = { whale: 'whale1.mp3', rocks: 'rocks1.mp3', crowd: 'crowd2.mp3', giant: 'giant1.mp3' }, SOON = { lamps: ['giant', 'crowd'], sneak: ['crowd', 'giant'], deep: ['whale', 'giant'], battle: ['crowd', 'giant'], friends: ['crowd', 'giant'], storm: ['rocks', 'giant'], cave: ['giant', 'rocks', 'crowd'], heart: ['crowd', 'giant'], end: ['crowd', 'giant'] }, asking = {};
  function tape(name) {
    if (typeof fetch !== 'function' || asking[name] > now()) return false; asking[name] = now() + 90000; const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;   // (not there: asked for again after a while)
    try { fetch('audio/' + TAPES[name]).then(r => { if (!r.ok || /text\/html/.test(r.headers.get('Content-Type') || '')) throw new Error('no file'); return r.arrayBuffer(); }).then(b => new Promise((ok, bad) => { let Y; try { Y = new C(1, 1, 32000); } catch (e) { Y = new C(1, 1, 44100); } const p = Y.decodeAudioData(b, ok, bad); if (p && p.then) p.then(ok, bad); })).then(b => { pots[name] = b; }, () => { /* without it, then */ }); } catch (e) { /* not allowed here */ } return false;
  }
  const ahead = piece => { if (on && SOON[piece]) for (const n of SOON[piece]) if (!pots[n]) tape(n); };

  /* the shape of the mouth for each vowel: the three resonances of a grown man. m: lips closed, r: a growled r, x: nothing in particular, v: as in "hut", w: lips pointed */
  const MOUTH = { i: [280, 2250, 3000], e: [540, 1820, 2500], a: [740, 1150, 2450], o: [560, 860, 2400], u: [320, 830, 2250], v: [630, 1190, 2400], x: [500, 1480, 2500], r: [470, 1180, 1620], m: [240, 1050, 2150], w: [300, 640, 2200] };
  /* the five lamps: every chord stands a step higher than the last, and the fifth is home */
  const TUNE = [12, 17, 19, 21, 26, 24, 19, 17];   // (the tune of all the music: seven lamps, and home. Whoever wakes the jellies or the crystals one after the other plays it)
  const LAMPS = [[-2, 5, 10, 14, 17, 22], [0, 7, 12, 16, 19, 24], [2, 9, 14, 17, 21, 26], [3, 10, 15, 19, 22, 27], [-7, 5, 12, 17, 21, 24, 29, 33]];
  const spread = (l, u) => { if (typeof l === 'number') return l; const p = clamp(u, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)); return l.length < 2 ? l[0] : l[i] + (l[i + 1] - l[i]) * (p - i); };   // (a value from a list that is spread evenly over 0..1)

  /* how loud everything is: measured, then set so that all of it is about equally loud to the ear and nothing hides anything else */
  const LEVEL = {
    wind: 0.135, thin: 0.075, wing: 0.36, fire: 0.32, frost: 0.30, venom: 0.46, lamp: 0.24, gloom: 0.062, hope: 0.058, sneak: 0.075,
    catch: [0.327, 0.341, 0.338, 0.37, 0.411], fanfare: 0.253, cough: 0.395, horn: 0.0741, cheer: 0.26, chime: 0.305,
    roar: [0.186, 0.246, 0.306, 0.481, 0.296, 0.224, 0.249], grunt: [0.271, 0.254], hey: [0.364, 0.364], huff: 0.207,
    squeak: [0.0358, 0.0386, 0.0489, 0.0578], pop: [0.237, 0.246, 0.25, 0.245], sizzle: 0.293, spit: 0.343,
    hide: 0.24, show: 0.236, flash: 0.109, gust: 0.683, tumble: 0.124, flap: 0.424, land: 0.314, takeoff: 0.461, tap: 0.305,
    splash: 0.323, leap: 0.322, bubbles: 0.166, jelly: [0.144, 0.145, 0.134, 0.149, 0.145], tickle: 0.34, whale: 0.363, octopus: [0.323, 0.197, 0.186, 0.18], mask: [0.261, 0.261, 0.261, 0.261, 0.31],
    gasp: 0.218, hug: 0.321, crowd: 0.296, crowdcheer: 0.601, firework: 0.287, thunder: [0.443, 0.593], rumble: 0.297,
    rockfall: 0.51, crash: 0.31, freeze: 0.37, catchrock: 0.298, left: 0.191, right: 0.208, up: 0.182,
    crystal: [0.332, 0.322, 0.314, 0.309, 0.331, 0.378, 0.316], prop: 0.244, heart: 0.27, sigh: 0.311, snore: [0.58, 0.129], page: 0.373, star: 0.225,
    gull: [0.0306, 0.0471, 0.0309], goat: [0.156, 0.185, 0.207], deer: 0.232, dolphin: 0.0738, blow: 0.216, sneeze: 0.174, click: 0.363,
  };

  /* ---------- the instrument: everything that sounds, on any audio context (also on one that only writes the sound down, for measuring) ---------- */
  const FULL = 48, NEAR = 18, BACK = 0.30;   // (most parts sounding at once; how near is "right here": the camera floats about 15 behind the dragon)
  function rig(X, bare) {   // (bare: without the limiter, to measure the raw sounds)
    let V = null, T = 0, fixed = 0; const voices = [];
    const pot = name => { if (pots[name]) return pots[name]; const l = larder[name]; if (!l) return null; larder[name] = 0; return pots[name] = fill(X.createBuffer(l.length - 1, l[1].length, l[0]), l); };
    /* -- the small parts. T is the moment the present sound begins, V the list of its parts -- */
    const count = () => { if (V) V.n++; else fixed++; };
    const amp = v => { const g = X.createGain(); g.gain.value = v; count(); return g; };
    const fil = (type, f, q) => { const b = X.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; count(); return b; };
    const chain = (...a) => { for (let i = 1; i < a.length; i++) a[i - 1].connect(a[i]); return a[a.length - 1]; };
    const plan = (s, at, len) => { const a = T + at, z = a + len; V.src.push(s, z); V.n++; V.a = Math.min(V.a, a); V.z = Math.max(V.z, z); V.end = Math.max(V.end, z); s.stop(z); return s; };
    const seal = out => { V.sets.push({ out, n: V.n - V.had, a: V.a, z: V.z + 0.06 }); V.had = V.n; V.a = Infinity; V.z = 0; return out; };   // (everything built since the last time belongs together: from its first sound to its last, then it is taken off the wires)
    const osc = (type, f, at, len) => { const s = X.createOscillator(); if (typeof type === 'string') s.type = type; else s.setPeriodicWave(type); s.frequency.value = f; s.start(T + at); return plan(s, at, len); };
    const buf = (name, rate, at, len, skip) => { const s = X.createBufferSource(), b = pot(name); s.buffer = b; s.playbackRate.value = rate; if (LOOPS[name]) { s.loop = true; s.start(T + at, skip === undefined ? Math.random() * b.duration * 0.99 : skip); } else s.start(T + at, skip || 0); return plan(s, at, LOOPS[name] ? len : Math.min(len, (b.duration - (skip || 0)) / rate)); };
    const lin = (p, a) => { p.setValueAtTime(a[1], T + a[0]); for (let i = 2; i < a.length; i += 2) p.linearRampToValueAtTime(a[i + 1], T + a[i]); };   // [when, value, when, value ...] in straight lines
    const geo = (p, a) => { p.setValueAtTime(a[1], T + a[0]); for (let i = 2; i < a.length; i += 2) p.exponentialRampToValueAtTime(a[i + 1], T + a[i]); };   // the same for pitches: even steps to the ear
    const strain = new Float32Array(1025); for (let i = 0; i < 1025; i++) strain[i] = Math.tanh((i - 512) / 512 * 2.6) * 0.8;   // (at the top of its voice: loud parts are squeezed, which makes them bright)
    const tint = a => { const n = a.length + 1, re = new Float32Array(n), im = new Float32Array(n); a.forEach((v, i) => { im[i + 1] = v; }); return X.createPeriodicWave(re, im); }, pipe = tint([1, 0.10, 0.045, 0.012]), old = tint([1, 0.55, 0.30, 0.13, 0.06, 0.02]);   // (a whistle, and something round and deep that a small loudspeaker can still show)
    const young = tint(Array.from({ length: 24 }, (x, k) => Math.pow(k + 1, -1.05) * (k % 2 ? 0.9 : 1)));   // (a clear young voice, before it goes through the throat)

    /* -- the way out: a gentle hand that holds loud moments down, then a soft edge no sound can get past. The music (music.js) and spoken words come in beside it, so that sounds do not push them down -- */
    const all = amp(1), calm = amp(1), lim = X.createDynamicsCompressor(), after = amp(0.564), edge = X.createWaveShaper(), wet = amp(1), room = X.createConvolver(), back = amp(BACK), run = amp(0), side = amp(1), near = amp(1);
    { fixed += 3; lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.22; const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.56 ? a : 0.56 + 0.27 * Math.tanh((a - 0.56) / 0.27)); } edge.curve = c; if (bare) all.connect(X.destination); else chain(all, calm, lim, after, edge, X.destination); side.connect(bare ? X.destination : edge); near.connect(bare ? X.destination : edge); wet.connect(all); chain(wet, room, back, all); run.connect(all); }
    /* somebody speaks: all the sounds step back for so many seconds, softly, and come back slowly */
    const hold = (secs, to) => { const t = X.currentTime; for (const [g, v] of [[calm.gain, to], [near.gain, Math.max(to, 0.5)]]) { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, 0.13); g.setTargetAtTime(1, t + secs, 0.45); } };
    const furnish = () => { if (room.buffer || !pot('room')) return; let b = pots.room; if (b.sampleRate !== X.sampleRate) { const c = X.createBuffer(2, b.length, X.sampleRate); for (let k = 0; k < 2; k++) c.getChannelData(k).set(b.getChannelData(k)); b = c; } room.buffer = b; }; furnish();   // (the canyon has to be written at the speed of this very context)

    /* where a sound comes from: further away is quieter and duller, and it is on the left or the right of where the camera looks */
    function place(v, t, soft) {
      const a = v.at, c = SPK.cam || a, dx = a[0] - c[0], dy = a[1] - c[1], dz = a[2] - c[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), y = SPK.yaw || 0, r = Math.max(d, 10), side = (dx * Math.cos(y) - dz * Math.sin(y)) / r, back_ = (dx * Math.sin(y) + dz * Math.cos(y)) / r, out = Math.max(0, d - NEAR);
      const g = v.level * 1.35 * v.far / (v.far + out), f = clamp(17000 * Math.exp(-out / (v.far * 1.5)) * (1 - 0.35 * Math.max(0, back_)), 650, 17000), p = clamp(side, -1, 1) * 0.72;   // (never all in one ear)
      if (soft) { v.in.gain.setTargetAtTime(g, t, soft); v.dull.frequency.setTargetAtTime(f, t, soft); if (v.pan) v.pan.pan.setTargetAtTime(p, t, soft); } else { v.in.gain.value = g; v.dull.frequency.value = f; if (v.pan) v.pan.pan.value = p; }
    }
    function open(name, level, far, rank, bus, at, lost) {
      V = { name, level, far, rank, at: null, in: null, dull: null, pan: null, out: null, born: T, keep: 0, going: false, end: T, tail: 0, src: [], sets: [], own: 0, n: 0, had: 0, a: Infinity, z: 0 }; const v = V; v.in = v.out = amp(level);
      if (at && isFinite(at[0] + at[1] + at[2])) { v.at = [at[0], at[1], at[2]]; v.dull = fil('lowpass', 17000, -3); v.out = v.dull; v.in.connect(v.dull); if (X.createStereoPanner) { v.pan = X.createStereoPanner(); count(); v.dull.connect(v.pan); v.out = v.pan; } place(v, T, 0); }
      v.out.connect(bus); if (lost) v.out.connect(room); v.own = v.had = v.n; return v;
    }
    const close = v => { V = null; voices.push(v); };
    /* ends a sound early, within `soft` seconds or so */
    function end(v, t, soft) { const g = v.in.gain, h = g.value; g.cancelScheduledValues(t); g.setValueAtTime(h, t); g.setTargetAtTime(0, t, soft); v.end = t + soft * 6.5; v.tail = 0; v.at = null; v.going = true; for (let i = 0; i < v.src.length; i += 2) if (v.src[i + 1] > v.end) { v.src[i + 1] = v.end; try { v.src[i].stop(v.end); } catch (e) { /* it has ended already */ } } }
    /* takes what is over off the wires */
    function tidy(t) { for (let i = voices.length - 1; i >= 0; i--) { const v = voices[i], l = v.sets; if (t < v.end + v.tail) { for (let k = l.length - 1; k >= 0; k--) if (t > l[k].z) { l[k].out.disconnect(); l[k] = l[l.length - 1]; l.pop(); } continue; } v.out.disconnect(); voices[i] = voices[voices.length - 1]; voices.pop(); } }
    function nodes(but) { const t = X.currentTime; let n = fixed; for (const v of voices) { if ((but && v.going) || t >= v.end + v.tail) continue; n += v.own; for (const s of v.sets) if (t > s.a - 0.03 && t <= s.z) n += s.n; } return n; }   // (but: without those that are on their way out)

    /* something alive speaks: a buzz and some breath go through a throat that changes its shape.
       list: syllables [when, how long, [pitches], 'vowels', loudness, breath, trills a second, how deep they are]; everything in a list is spread evenly over the syllable; syllables that touch flow into each other.
       o: { k: how small the animal is (1 a grown man, 0.5 a mountain, 1.5 a baby), buzz: 'growl', 'call' or nothing for a clear voice, soft, fade: how gently it begins and ends, vib: [times a second, how much], ring: how strongly the throat rings, free: how much the pitch may differ from one time to the next, gain, push: 0 easy, more: at the top of its voice } */
    function say(list, o) {
      const a = list[0][0], z = list[list.length - 1], len = z[0] + z[1] - a + 0.06, k = o.k * any(0.97, 1.03), tune = 1 + any(-1, 1) * (o.free || 0.03), src = o.buzz ? buf(o.buzz, 1, a, len) : osc(young, 100, a, len), pitch = o.buzz ? src.playbackRate : src.frequency, per = o.buzz ? 0.01 : 1;
      const loud = amp(0), puff = amp(0), q = o.ring || 1, F = [fil('lowpass', 500 * k, 15 * q), fil('lowpass', 1500 * k, 21 * q), fil('lowpass', 2500 * k, 21 * q), fil('lowpass', 3500 * k, 19 * q)], l = [], p = [], h = [], w = [[], [], []]; chain(src, loud, ...F); chain(buf('hiss', 1, a, len), puff, F[0]);
      list.forEach(([t, d, f, vow, L, B, tr, deep], n) => {
        const x = list[n - 1], y = list[n + 1], from = x && t - x[0] - x[1] < 0.004, on = y && y[0] - t - d < 0.004, up = from ? 0 : Math.min(o.soft || 0.022, d * 0.4), dn = on ? 0 : Math.min(o.fade || 0.05, d * 0.5), logs = f.map(v => Math.log(v * tune)), at = u => Math.exp(spread(logs, u)), much = (o.push || 1) * (o.gain || 1);
        for (let i = from ? 1 : 0, N = Math.max(10, Math.ceil(d * (tr || 0) * 6)); i <= N; i++) { const u = i / N, s = u * d, e = much * (up ? Math.min(1, s / up) : 1) * (dn ? Math.min(1, (d - s) / dn) : 1), end = i === N && on; l.push(t + s, (end ? (spread(L, 1) + spread(y[4], 0)) / 2 : spread(L, u)) * e * (tr ? 1 - (deep || 0.8) * (0.5 - 0.5 * Math.cos(TAU * tr * s)) : 1)); p.push(t + s, (end ? (spread(B || 0, 1) + spread(y[5] || 0, 0)) / 2 : spread(B || 0, u)) * e); }
        for (let i = from ? 1 : 0, N = Math.max(f.length * 3, o.vib ? Math.ceil(d * o.vib[0] * 6) : 0); i <= N; i++) { const u = i / N; h.push(t + u * d, at(u) * per * any(0.994, 1.006) * (o.vib ? 1 + o.vib[1] * Math.sin(TAU * o.vib[0] * u * d) * Math.min(1, u * 2.5) : 1)); }
        for (let i = from ? 1 : 0, N = Math.max(vow.length, f.length, 2) * 2; i <= N; i++) { const u = i / N; for (let m = 0; m < 3; m++) { const g = spread(vow.length < 2 ? MOUTH[vow][m] : Array.from(vow, c => MOUTH[c][m]), u) * k; w[m].push(t + u * d, m ? g : Math.max(g, at(u) * 1.06)); } }   // (nobody sings a note higher than the lowest resonance of the mouth: they open it instead)
      });
      lin(loud.gain, l); lin(puff.gain, p); geo(pitch, h); for (let m = 0; m < 3; m++) lin(F[m].frequency, w[m]); if (!o.push) return seal(F[3]);
      const hard = X.createWaveShaper(); count(); hard.curve = strain; return seal(chain(F[3], hard));
    }
    /* the valley answers: the sound comes back from the hills, quieter and duller every time */
    function echo(from, sec, v, dull) { const d = X.createDelay(1); count(); d.delayTime.value = sec; const f = fil('lowpass', dull, -3), g = amp(v); chain(from, d, f, g, V.in); g.connect(d); V.tail = Math.max(V.tail, sec * 3.2); V.own += 3; V.had = V.n; }
    /* some notes, one after the other, on bells or strings; they ring until `len` after the first and are let go gently. v: how loud, or a whole list for lin() */
    const ring = (jar, notes, at, gap, v, len) => { const g = amp(0), base = jar === 'bell' ? 440 : 220; lin(g.gain, typeof v === 'number' ? [at, v, at + len * 0.55, v, at + len, 0] : v); notes.forEach((s, i) => chain(buf(jar, hz(s) / base, at + i * gap, len - i * gap), g)); return seal(g); };
    /* a rush of air: [when, colour, when, colour ...] and [when, loudness ...]. (Air is different in each ear, so it would come out louder than the rest once it has a place: `even` puts that right) */
    const rush = (jar, rate, type, q, col, vol) => { const f = fil(type, col[1], q), g = amp(0), even = V.pan && jar === 'air' ? 0.74 : 1; geo(f.frequency, col); lin(g.gain, even < 1 ? vol.map((x, i) => (i & 1 ? x * even : x)) : vol); chain(buf(jar, rate, vol[0], vol[vol.length - 2] - vol[0] + 0.02), f, g, V.in); return seal(g); };
    /* a soft low thump. f: pitches, vol: loudness, both over time */
    const thump = (type, f, vol) => { const g = amp(0), s = osc(type, f[1], vol[0], vol[vol.length - 2] - vol[0] + 0.02); geo(s.frequency, f); lin(g.gain, vol); chain(s, g, V.in); return seal(g); };

    /* is a recording there? (if not, it is sent for, and the sound of our own is played this time) */
    const have = n => !!pot(n) || tape(n);
    const giant = (t, rate, skip, len, v, top, up, dn) => { const g = amp(0), f = fil('lowpass', top, 0), z = t + len / rate; lin(g.gain, [t, 0, t + (up || 0.008), v, z - (dn || 0.08), v, z, 0]); chain(buf('giant', rate, t, len / rate, skip), f, g, V.in); return seal(g); };   // (a stretch of the recording, slower and so bigger)
    /* evens out: a sound of our own that stands in for a recording is as loud as the recording */
    const even = k => { V.level *= k; V.in.gain.value *= k; };
    /* somebody calls so that everybody hears it */
    const shout = l => { const v = say(l, { k: 0.95, buzz: 'call', soft: 0.02, fade: 0.1, push: 0.4, free: 0.02 }); v.connect(V.in); echo(v, 0.38, 0.22, 1400); };
    /* some big throats, all at once, none like the other: [when, how long, three pitches] */
    const throats = (list, much) => { const F = [fil('lowpass', 620, 11), fil('lowpass', 1250, 14), fil('lowpass', 2600, 9)], e = list[list.length - 1], end = e[0] + e[1]; V.own += 3; V.had = V.n; chain(...F, V.in); lin(F[0].frequency, [0, 420, end * 0.25, 700, end * 0.6, 540, end, 420]); lin(F[1].frequency, [0, 950, end * 0.25, 1300, end * 0.6, 1650, end, 900]); list.forEach(([t_, d, a, b, c], i) => { const t = t_ + (i ? any(0, 0.16) : 0), s = buf(i % 3 === 1 ? 'growl' : 'call', 1, t, d + 0.03), g = amp(0), w = any(0.9, 1.12) / 100, v = much * any(0.75, 1.1); geo(s.playbackRate, [t, a * w, t + d * 0.4, b * w, t + d * 0.6, b * w * 0.96, t + d, c * w]); lin(g.gain, [t, 0, t + 0.09, v, t + d * 0.55, v * 0.9, t + d, 0]); chain(s, g, F[0]); seal(g); }); };
    /* what the baby has to say. It never says anything in quite the same words twice running */
    const CRUMB = [
      [ // happy: "yip, yip, weee-ah!", "a-woo-weee! yip!", "prrrr-ip!"
        () => [[[0, 0.13, [480, 760, 700], 'iee', 0.9, 0.12], [0.19, 0.11, [560, 840, 760], 'iee', 0.9, 0.12], [0.36, 0.48, [540, 880, 960, 850, 620], 'uieaa', [0.8, 1, 1, 0.8, 0.5], 0.1]], { vib: [7.5, 0.02] }],
        () => [[[0, 0.17, [430, 560, 520], 'ae', [0.7, 0.9], 0.12], [0.17, 0.40, [520, 700, 960, 900, 760], 'wuiie', [0.7, 1, 1, 0.9, 0.6], 0.1], [0.68, 0.12, [640, 930, 840], 'iee', 0.9, 0.12]], { vib: [7, 0.015] }],
        () => [[[0, 0.30, [380, 470, 640], 'mue', [0.6, 1, 0.9], 0.1, 26, 0.75], [0.30, 0.15, [660, 930, 860], 'iie', [0.9, 1, 0.7], 0.1], [0.55, 0.12, [600, 880, 800], 'iee', 0.8, 0.12]], { gain: 1.45 }]],
      [ // frightened: a gasp and a shaky little whimper; two sniffs and a long one
        () => [[[0, 0.13, [700, 720], 'xi', 0.03, [0.2, 1.3]], [0.2, 0.26, [820, 780, 620], 'iiu', [0.8, 0.8, 0.4], 0.3], [0.54, 0.16, [760, 700, 590], 'iu', [0.7, 0.4], 0.3], [0.79, 0.42, [690, 800, 720, 540], 'ieiu', [0.6, 0.9, 0.7, 0.3], 0.3]], { vib: [13, 0.045] }],
        () => [[[0, 0.09, [700, 740], 'xi', 0.02, [0.3, 1.1]], [0.15, 0.10, [700, 760], 'xi', 0.02, [0.3, 1.2]], [0.34, 0.62, [720, 840, 800, 690, 520], 'uiieu', [0.5, 0.9, 0.9, 0.6, 0.25], 0.32]], { vib: [12, 0.05] }]],
      [ // asking: "prrrt? oo-ee?", "mm? a-wee?"
        () => [[[0, 0.24, [330, 380, 560], 'mue', [0.6, 1, 0.7], 0.1, 27, 0.75], [0.37, 0.4, [440, 465, 560, 880], 'wuei', [0.6, 0.9, 1, 0.6], 0.1]], {}],
        () => [[[0, 0.20, [410, 390, 520], 'mmm', [0.7, 0.9, 0.6], 0.06], [0.34, 0.13, [470, 520], 'ae', 0.85, 0.12], [0.47, 0.32, [510, 600, 900], 'wui', [0.7, 1, 0.6], 0.1]], { gain: 0.72 }]],
      [ // giggling: up and down, then a little squeal; or running away with it
        () => [[0, 1, 2, 3, 4, 5].map(i => [i * 0.125, 0.09, [[620, 560], [660, 590], [760, 660], [720, 630], [800, 700], [700, 590]][i], i & 1 ? 'ei' : 'xe', 0.95 - i * 0.08, [1.1, 0.2]]).concat([[0.82, 0.22, [600, 820, 920], 'uii', [0.8, 0.8, 0.4], 0.12]]), {}],
        () => [[0, 1, 2, 3, 4, 5, 6].map(i => [i * 0.112, 0.08, [860 - i * 45, 760 - i * 45], i & 1 ? 'ei' : 'xi', 0.95 - i * 0.06, [1.1, 0.25]]).concat([[0.86, 0.30, [560, 700, 520], 'aae', [0.6, 0.8, 0.3], 0.3]]), {}]]];
    /* one voice for every tribe. Each gathers itself first (lips almost closed, a rolling r), then opens wide */
    const ROARS = [
      /* SkyWing: bright and eager; the voice still cracks a little */ [{ k: 1.0, soft: 0.05, fade: 0.3, push: 0.3 }, [[0, 0.22, [165, 215], 'xr', [0.3, 0.8], 0.3, 26, 0.8], [0.22, 1.05, [240, 365, 390, 372, 335, 430, 300, 215], 'aaaaeao', [0.9, 1, 1, 0.95, 0.9, 0.5], [0.2, 0.2, 0.25, 0.6]]]],
      /* NightWing: dark velvet, with a long breath at the end */      [{ k: 0.88, soft: 0.08, fade: 0.5, push: 0.3 }, [[0, 0.30, [118, 150], 'xr', [0.3, 0.8], 0.5, 23, 0.7], [0.30, 1.3, [176, 240, 246, 228, 190, 128], 'aaaavx', [0.9, 1, 1, 0.8, 0.35], [0.3, 0.3, 0.45, 0.9, 1.6]]]],
      /* SandWing: dry, with a rattle in it */                         [{ k: 0.96, soft: 0.05, fade: 0.28, push: 0.3 }, [[0, 0.32, [140, 185], 'er', [0.5, 0.9], 0.4, 21, 0.92], [0.32, 1.0, [225, 292, 284, 246, 178], 'aaaeea', [1, 1, 0.9, 0.7], [0.3, 0.3, 0.6, 0.9], 21, 0.45]]],
      /* MudWing: broad and warm, and glad at the end */               [{ k: 0.86, buzz: 'growl', soft: 0.07, fade: 0.25, push: 0.15 }, [[0, 0.24, [110, 140], 'xr', [0.4, 0.9], 0.35, 19, 0.5], [0.24, 0.85, [176, 228, 220, 190, 156], 'aaaav', [1, 1, 1, 0.8], [0.2, 0.2, 0.3, 0.5]], [1.09, 0.42, [156, 172, 232], 'vea', [0.8, 0.9, 0.4], [0.5, 0.4, 0.9]]]],
      /* RainWing: plays about with it */                              [{ k: 1.12, soft: 0.04, fade: 0.2, push: 0.3 }, [[0, 0.14, [300, 420], 'xe', [0.5, 0.9], 0.3, 24, 0.6], [0.14, 1.05, [440, 540, 420, 370, 560, 640, 430], 'aeaeaea', [1, 1, 0.85, 0.95, 1, 0.6], [0.15, 0.15, 0.25, 0.6]]]],
      /* SeaWing: as if it gargled */                                  [{ k: 0.98, soft: 0.05, fade: 0.3, push: 0.25 }, [[0, 0.22, [200, 262], 'xr', [0.3, 0.8], 0.3, 13, 0.8], [0.22, 1.15, [300, 372, 356, 318, 280, 204], 'aaaavx', [1, 1, 0.9, 0.8, 0.4], [0.2, 0.2, 0.3, 0.8], 12.5, 0.42]]],
      /* IceWing: crisp, and cold at the edges */                      [{ k: 1.02, soft: 0.05, fade: 0.4, push: 0.3 }, [[0, 0.14, [205, 260], 'xe', [0.2, 0.8], [1.6, 0.9]], [0.14, 1.12, [290, 318, 312, 298, 255], 'eaaaei', [1, 1, 0.95, 0.5], [0.5, 0.5, 0.9, 1.8]]]]];
    /* name: [how far it carries (half as loud), 1 if it goes through the canyon, 2 if it is lost in it, rank (0 may be left out), at most so many at once, how long the wind steps back for it, how it is made] */
    const BOOK = {
      catch: [160, 1, 3, 2, 2.6, n => {   // the flame draws breath, WHOOMP, and then the chord blooms out of it
        rush('air', 1, 'bandpass', 0.5, [0, 260, 0.17, 620, 0.30, 1500, 0.75, 560, 1.7, 280], [0, 0, 0.13, 0.32, 0.19, 0.26, 0.28, 1.35, 0.42, 0.9, 0.8, 0.26, 1.7, 0]);
        thump(old, [0.15, 165, 0.30, 88, 0.85, 50], [0.15, 0, 0.195, 0.62, 0.32, 0.46, 0.85, 0]); const g = amp(0), top = n > 3, l = LAMPS[n], len = top ? 4.6 : 3.4; lin(g.gain, [0.2, 0, 0.36, 0.6, 1, 0.24, 2.4, 0]); chain(buf('fire', 1, 0.2, 2.2), g, V.in); seal(g);
        chain(ring('bell', l, 0.44, top ? 0.07 : 0.055, 0.34, len), V.in); chain(ring('pad', top ? [-7, 0, 5, 9] : [l[0], l[1]], 0.5, 0, [0.5, 0, top ? 1.3 : 1.0, top ? 0.26 : 0.27, len - 1.6, top ? 0.14 : 0.18, len + 0.48, 0], len), V.in);
      }],
      fanfare: [200, 1, 3, 1, 2.6, () => {   // a small band that has practised at home: two toy trumpets, a few strings, a drum and one bell
        const u = 0.15, A = [[0, 2, 0], [2, 1, 5], [3, 2, 9], [5, 1, 5], [6, 1, 10], [7, 1, 9], [8, 1, 7], [9, 2, 9], [11, 1, 12], [12, 5.6, 17]], B = [[0, 2, -3], [2, 1, 0], [3, 2, 5], [5, 1, 0], [6, 1, 5], [7, 1, 5], [8, 1, 2], [9, 2, 4], [11, 1, 7], [12, 5.6, 9]], f = fil('lowpass', 900, 2), c = []; chain(f, V.in);
        for (const [part, v, late, flat] of [[A, 0.50, 0, 1], [B, 0.25, 0.014, 0.9965]]) { const o = osc('sawtooth', 440, 0, 18 * u + 0.05), g = amp(0), h = [], l = [0, 0]; for (const [t, d, s] of part) { const a = t * u + late, e = a + d * u, p = hz(s + 12) * flat; h.push(a, p * 0.98, a + 0.025, p); if (d > 4) for (let i = 1; i <= 21; i++) h.push(a + 0.18 + i * 0.03, p * (1 + 0.009 * Math.sin(i * 1.05))); h.push(e - 0.012, p); l.push(a + 0.004, 0, a + 0.024, v, Math.max(a + 0.03, e - 0.06), v * (d > 4 ? 0.5 : 0.72), e - 0.012, 0); } geo(o.frequency, h); lin(g.gain, l); chain(o, g, f); }
        for (const [t, d] of A) c.push(t * u + 0.001, 850, t * u + 0.035, 2300, (t + d) * u - 0.01, 1150); geo(f.frequency, c); seal(f);
        for (const [t, l, d] of [[0, [-7, 5, 9], 0.5], [2.9, [5, 9, 12], 0.5], [5.9, [-2, 2, 5, 10], 0.5], [8.9, [0, 4, 7], 0.5], [12, [-7, 0, 5, 9, 12, 17], 1], [18, [-7, 5], 0.9]]) chain(ring('pluck', l, t * u, 0.014, 0.42, d), V.in);
        chain(ring('bell', [29], 12 * u, 0, 0.22, 1.6), V.in); for (const t of [0, 6, 12, 18]) { rush('air', 0.8, 'bandpass', 0.8, [t * u, 420, t * u + 0.16, 160], [t * u, 0, t * u + 0.010, 0.8, t * u + 0.17, 0]); }
      }],
      cough: [700, 2, 3, 1, 5, () => {   // something stirs deep down, louder and louder; it clears its throat; and then
        rush('air', 0.5, 'lowpass', 4, [0, 90, 1.6, 210, 2.15, 260, 2.4, 110], [0, 0, 0.9, 0.25, 1.7, 0.72, 2.1, 0.58, 2.42, 0]); rush('fire', 0.36, 'bandpass', 0.7, [0, 260, 1.8, 560, 2.4, 300], [0, 0, 1, 0.36, 1.8, 1.25, 2.15, 0.9, 2.42, 0]);
        if (have('giant')) { giant(2.40, 0.54, 0.05, 0.76, 0.75, 2600); echo(giant(3.82, 0.50, 0.94, 1.4, 1, 3400), 0.52, 0.34, 900); thump(old, [4.98, 110, 5.5, 44], [4.98, 0, 5.01, 0.5, 5.2, 0.28, 5.5, 0]); } else { even(0.67);
          const v = say([[2.55, 0.2, [76, 72], 'xv', [1.3, 0.9], 0.2], [2.83, 0.12, [66, 72], 'xe', [0.15, 1], [1.9, 1.1]], [2.95, 0.3, [90, 104, 95], 'eee', [1.15, 1.3, 1.1], [0.6, 0.15]], [3.25, 0.35, [90, 76, 62], 'mmm', [0.9, 0.75, 0.35], 0], [3.86, 0.42, [128, 108, 78], 'vavo', [0.9, 1, 0.35], [2.2, 1.4, 0.8]], [4.40, 0.55, [114, 96, 70, 54], 'vavo', [0.6, 0.7, 0.4, 0.1], [1.7, 1.1, 0.8, 0.5]]], { k: 0.56, buzz: 'growl', soft: 0.03, fade: 0.1, push: 0.3 }); v.connect(V.in); echo(v, 0.52, 0.36, 900);
          rush('air', 1, 'bandpass', 0.7, [3.85, 950, 4.05, 420, 4.39, 850, 4.6, 380], [3.85, 0, 3.885, 3, 3.96, 1.4, 4.16, 0.05, 4.39, 0.05, 4.425, 1.9, 4.5, 0.8, 4.66, 0]); }
        thump(old, [3.86, 125, 4.04, 62, 4.56, 40], [3.86, 0, 3.895, 0.8, 4.06, 0.5, 4.56, 0]); const g = amp(0.5); chain(buf('stones', 1, 4.45, 3.2), g, V.in); seal(g);
      }],
      roar: [90, 1, 2, 2, 1.2, n => { const [o, l] = ROARS[n], w = any(0.92, 1.12), v = say(l.map(([t, d, ...x]) => [t * w, d * w, ...x]), Object.assign({ buzz: 'call', free: 0.05 }, o)); v.connect(V.in); echo(v, 0.46, 0.26, 1300); if (n === 6) chain(ring('bell', [24, 31, 36], 0.3, 0.09, 0.035, 1.6), V.in); if (n === 5) { const g = amp(0.5); chain(buf('bub', 0.75, 0.2, 1.7), g, V.in); seal(g); } }],
      grunt: [40, 0, 1, 2, 0, n => {   // they hold their lanterns in their mouths, so nobody can make out a word, and it comes out differently every time. The second one likes to make fun of somebody: "mnyeh mnyeh mnyeh"
        const l = [], me = n ? 150 : 104, mock = n && maybe(0.45), c = mock ? 4 : 4 + Math.floor(any(0, 2.99)); let t = 0; for (let i = 0; i < c; i++) { const end = i === c - 1, d = mock ? (end ? 0.26 : 0.17) : end ? any(0.32, 0.42) : any(0.14, 0.24), f = me * (mock ? 1 : any(0.92, 1.16)); l.push([t, d, mock ? [f * 0.92, f * 1.18, f * (end ? 0.84 : 1.08)] : end ? [f, f * 0.95, f * 0.8] : [f * 0.95, f * 1.06, f * 0.97], mock ? 'mie' : end ? pick(['uom', 'xrm', 'rvm']) : pick(['mrx', 'mvu', 'xrm', 'rum', 'mox', 'mvr']), [0.45, 1, end ? 0.35 : 0.75], i ? 0.03 : 0.15, !mock && maybe(0.35) ? 24 : 0, 0.65]); t += d + (mock || maybe(0.6) ? 0 : any(0.07, 0.2)); }
        say(l, { k: n ? 1 : 0.86, buzz: 'call', soft: 0.04, fade: 0.07, push: 0.2 }).connect(V.in);
      }],
      hey: [70, 0, 2, 2, 0.8, n => {   // "hrrm? HEY!" and the younger one: "heh? hey!"
        say(n ? [[0, 0.07, [230, 250], 'xx', [0.1, 0.4], [2, 1]], [0.07, 0.14, [250, 330], 'ei', [0.9, 0.6], 0.25], [0.36, 0.07, [270, 300], 'xx', [0.1, 0.4], [2.2, 1.1]], [0.43, 0.36, [310, 430, 440, 350], 'eeei', [0.9, 1, 1, 0.5], [0.45, 0.15, 0.15, 0.4]]]
          : [[0, 0.09, [104, 112], 'vr', [0.2, 0.7], [1.2, 0.5]], [0.09, 0.26, [112, 128, 156], 'rrr', [0.8, 0.9, 0.8], 0.1, 24, 0.7], [0.50, 0.08, [150, 170], 'xx', [0.1, 0.4], [2.2, 1.1]], [0.58, 0.40, [172, 246, 252, 196], 'eeei', [0.9, 1, 1, 0.5], [0.45, 0.15, 0.15, 0.4]]], { k: n ? 1 : 0.76, buzz: 'call', soft: 0.03, fade: 0.06, push: 0.3 }).connect(V.in);
      }],
      huff: [55, 0, 2, 2, 0, () => {   // "hmpf!", then a long breath that makes the lips flutter, like a horse, and one last "hm."
        say([[0, 0.07, [200, 220], 'xv', [0.1, 0.5], [1.8, 0.8]], [0.07, 0.22, [220, 200, 150], 'vmm', [0.9, 0.7, 0.25], [0.3, 0.1]], [1.62, 0.22, [150, 165, 128], 'mm', [0.7, 0.7, 0.3], 0.1]], { k: 0.88, buzz: 'call', soft: 0.03, fade: 0.08 }).connect(V.in);
        const l = [0.42, 0], m = [0.42, 0]; for (let t = 0.44, k = 0; k < 17; k++) { const v = Math.min(1, 0.4 + k * 0.2) * (1 - k * 0.045); l.push(t, 0.08, t + 0.012, v, t + 0.034, 0.12); m.push(t, 0, t + 0.010, v * 0.5, t + 0.03, 0.02); t += 0.042 + k * 0.0032; } l.push(1.58, 0); m.push(1.58, 0); rush('air', 1.2, 'bandpass', 0.9, [0.42, 760, 1.58, 330], l); rush('hiss', 1, 'bandpass', 0.8, [0.42, 2300, 1.58, 1300], m);
      }],
      squeak: [60, 0, 2, 2, 0, n => { const [l, o] = pick(CRUMB[n])(); say(l, Object.assign({ k: 1.5, soft: 0.018, fade: 0.05, ring: 0.8, free: 0.04 }, o)).connect(V.in); }],
      sizzle: [45, 0, 0, 3, 0, () => { const l = [0, 0, 0.02, 1]; for (let t = 0.035; t < 0.95; t += any(0.012, 0.03)) l.push(t, any(0.3, 1) * Math.pow(1 - t, 1.3)); l.push(1, 0); rush('hiss', 1, 'bandpass', 0.7, [0, 2400, 0.2, 3400, 1, 2600], l); for (let i = 0; i < 3; i++) { const t = 0.08 + i * 0.22 + any(0, 0.1), f = any(320, 520); thump(pipe, [t, f, t + 0.07, f * 2.1], [t, 0, t + 0.02, 0.16, t + 0.07, 0]); } }],
      pop: [60, 1, 2, 3, 0, n => { thump(pipe, [0, 240, 0.05, 880], [0, 0, 0.008, 0.9, 0.03, 0.8, 0.06, 0]); rush('hiss', 1, 'bandpass', 0.8, [0, 1700, 0.06, 900], [0, 0, 0.006, 2.6, 0.07, 0]); chain(ring('bell', [[17], [21], [24], [29]][n], 0.07, 0, 0.45, 1.3), V.in); }],
      spit: [40, 0, 0, 3, 0, () => { rush('hiss', 1, 'bandpass', 1.2, [0, 2600, 0.16, 900], [0, 0, 0.014, 1, 0.06, 0.4, 0.17, 0]); thump(pipe, [0, 520, 0.12, 190], [0, 0, 0.012, 0.4, 0.13, 0]); }],
      hide: [45, 1, 2, 1, 0, () => { chain(ring('bell', [33, 29, 26, 24, 21, 17, 14], 0, 0.07, 0.16, 1.5), V.in); rush('hiss', 1, 'bandpass', 2, [0, 5200, 0.8, 1300], [0, 0, 0.12, 0.5, 0.8, 0]); thump(pipe, [0, 1175, 0.75, 392], [0, 0, 0.12, 0.14, 0.4, 0.11, 0.75, 0]); }],
      show: [45, 1, 2, 1, 0, () => { chain(ring('bell', [14, 17, 21, 24, 26, 29, 33], 0, 0.06, 0.16, 1.5), V.in); rush('hiss', 1, 'bandpass', 2, [0, 1300, 0.6, 5200], [0, 0, 0.4, 0.5, 0.8, 0]); thump(pipe, [0, 392, 0.55, 1175], [0, 0, 0.12, 0.10, 0.4, 0.15, 0.6, 0]); }],
      flash: [60, 1, 2, 2, 0, () => {   // three waves of light run along the body, each a little brighter, each with a glint at its top
        const f = fil('lowpass', 500, 8), g = amp(0), c = [], l = [0, 0]; for (const n of [5, 12.05, 20.95]) chain(osc(young, hz(n), 0, 0.95), f); for (let i = 0; i < 3; i++) { const t = i * 0.22; c.push(t + 0.001, 330 + i * 60, t + 0.11, 1150 + i * 420, t + 0.21, 420 + i * 90); l.push(t + 0.09, 0.30 + i * 0.10, t + 0.21, 0.07 + i * 0.03); } l.push(0.95, 0); geo(f.frequency, c); lin(g.gain, l); chain(f, g, V.in); seal(g); chain(ring('bell', [17, 24, 29], 0.09, 0.22, 0.44, 1.6), V.in);
      }],
      gust: [70, 0, 2, 2, 0, () => { rush('air', 1.1, 'bandpass', 0.8, [0, 170, 0.16, 640, 0.9, 210], [0, 0, 0.05, 0.3, 0.13, 1, 0.2, 0.7, 0.26, 0.85, 0.45, 0.35, 0.95, 0]); }],
      tumble: [80, 0, 2, 1, 0, () => {   // up goes the whistle, and down, down, down, wobbling more and more, with wings flapping all over the place
        const f = [0, 480, 0.26, 1180], l = [0, 0, 0.04, 0.5, 0.26, 0.7]; for (let t = 0.29; t < 1.5; t += 0.02) { const u = (t - 0.26) / 1.24; f.push(t, 1180 * Math.pow(0.27, u) * (1 + 0.10 * Math.min(1, u * 2) * Math.sin(TAU * 6.5 * t))); } f.push(1.52, 330, 1.68, 520); l.push(1.1, 0.6, 1.5, 0.45, 1.70, 0); thump(pipe, f, l); rush('hiss', 1, 'bandpass', 5, f.filter((x, i) => (i >> 1) % 3 === 0 || i > f.length - 3), l.map((x, i) => (i & 1 ? x * 2.2 : x)));
        const p = [0.2, 0]; for (let t = 0.22, k = 0; k < 11; k++) { p.push(t, 0.2, t + 0.03, 4 - k * 0.2, t + 0.07, 0.2); t += 0.09 + k * 0.007; } p.push(1.6, 0); rush('air', 1, 'bandpass', 1, [0.2, 560, 1.6, 320], p);
      }],
      flap: [60, 0, 0, 2, 0, () => { rush('air', 1, 'bandpass', 0.6, [0, 190, 0.15, 620, 0.6, 210], [0, 0, 0.05, 0.3, 0.14, 1, 0.25, 0.6, 0.62, 0]); thump(old, [0.05, 125, 0.33, 60], [0.05, 0, 0.11, 0.22, 0.34, 0]); rush('hiss', 1, 'bandpass', 1.2, [0.03, 700, 0.17, 1500], [0.03, 0, 0.09, 0.09, 0.17, 0]); }],
      land: [60, 0, 1, 2, 0, () => { for (const [t, v] of [[0, 1], [0.12, 0.7]]) thump(old, [t, 210, t + 0.24, 84], [t, 0, t + 0.014, v * 0.45, t + 0.25, 0]); rush('air', 1, 'bandpass', 0.7, [0, 900, 0.12, 480, 0.13, 820, 0.36, 300], [0, 0, 0.014, 1.2, 0.11, 0.25, 0.134, 0.95, 0.36, 0]); const g = amp(0); lin(g.gain, [0.03, 0, 0.05, 0.36, 0.4, 0]); chain(buf('stones', 1.25, 0.03, 0.38), g, V.in); seal(g); rush('air', 1.3, 'bandpass', 1, [0.30, 480, 0.75, 900], [0.30, 0, 0.38, 0.32, 0.45, 0.12, 0.53, 0.3, 0.76, 0]); }],
      takeoff: [80, 0, 2, 1, 0, () => { const g = amp(0); lin(g.gain, [0, 0, 0.03, 0.2, 0.3, 0]); chain(buf('stones', 1.1, 0, 0.32), g, V.in); seal(g); rush('air', 1, 'bandpass', 0.6, [0, 200, 0.28, 780, 0.6, 260, 0.80, 640, 1.3, 220], [0, 0, 0.26, 1, 0.5, 0.35, 0.62, 0.25, 0.8, 0.8, 1.3, 0]); thump(old, [0.12, 140, 0.45, 66], [0.12, 0, 0.2, 0.3, 0.46, 0]); }],
      tap: [60, 0, 2, 2, 0, () => { thump(pipe, [0, 640, 0.05, 430], [0, 0, 0.004, 0.7, 0.06, 0]); chain(ring('bell', [24], 0.004, 0, 0.16, 0.4), V.in); }],
      horn: [320, 2, 1, 1, 0, () => { const f = fil('lowpass', 300, 4), g = amp(0), p = [0, 104, 0.12, 110, 1.25, 110, 1.42, 164.8, 3.1, 164.8, 3.6, 158]; for (const k of [1, 1.004]) { const o = osc('sawtooth', 110, 0, 3.7); geo(o.frequency, p.map((v, i) => (i & 1 ? v * k : v))); o.connect(f); } geo(f.frequency, [0, 300, 0.6, 760, 1.25, 560, 1.9, 1200, 3.6, 360]); lin(g.gain, [0, 0, 0.5, 0.6, 1.2, 0.5, 1.7, 0.9, 2.6, 0.8, 3.65, 0]); chain(f, g, V.in); seal(g); echo(g, 0.62, 0.3, 700); }],
      cheer: [200, 2, 1, 1, 0, () => {   // somebody far away has seen it, and all of them are happy
        if (have('crowd')) { const g = amp(0); lin(g.gain, [0, 0, 0.05, 1, 2.2, 0.9, 3.4, 0]); chain(buf('crowd', any(1.05, 1.15), 0, 3.4, 0.1), g, V.in); seal(g); return; }
        even(0.54); throats([[0, 0.9, 150, 270, 170], [0.12, 1, 230, 380, 240], [0.4, 1.1, 110, 205, 125], [0.8, 0.85, 280, 450, 290], [1.1, 1.1, 170, 310, 180], [1.5, 1, 245, 400, 230], [1.95, 0.9, 130, 240, 140]], 0.6); rush('air', 1.2, 'bandpass', 0.9, [0, 520, 0.5, 900, 1.6, 760, 3, 500], [0, 0, 0.3, 0.8, 1.4, 0.6, 3, 0]);
      }],
      chime: [90, 1, 2, 2, 0, n => { chain(ring('bell', [[24, 29, 33], [26, 31, 34], [28, 33, 36], [29, 34, 38], [31, 36, 40]][n], 0, 0.11, 0.3, 1.9), V.in); }],
      /*NEW*/
      splash: [80, 1, 2, 2, 0.4, () => {   // a slap, a plunge, a curtain of drops, and bubbles on their way up
        rush('hiss', 1, 'bandpass', 0.5, [0, 1300, 0.05, 3000, 0.5, 2100, 1.5, 3300], [0, 0, 0.02, 1.2, 0.09, 0.55, 0.5, 0.26, 1.5, 0]); rush('air', 1.2, 'lowpass', 1, [0, 1500, 0.1, 800, 0.8, 240], [0, 0, 0.022, 1.7, 0.12, 1, 0.35, 0.35, 0.9, 0]);
        thump(old, [0, 210, 0.22, 74], [0, 0, 0.02, 0.5, 0.25, 0]); const g = amp(0); lin(g.gain, [0.14, 0, 0.34, 0.8, 1.2, 0.5, 2.3, 0]); chain(buf('bub', 0.9, 0.14, 2.2), g, V.in); seal(g);
      }],
      leap: [80, 1, 2, 2, 0, () => {   // up and out: the water lets go with a rush, and the drops rain down behind
        rush('air', 1.1, 'bandpass', 0.7, [0, 260, 0.35, 1100, 0.95, 620], [0, 0, 0.1, 0.5, 0.3, 1.3, 0.55, 0.5, 1.0, 0]); rush('hiss', 1, 'bandpass', 0.7, [0.05, 900, 0.4, 3600, 1.5, 2600], [0.05, 0, 0.32, 0.9, 0.6, 0.4, 1.5, 0]); thump(pipe, [0, 170, 0.3, 430], [0, 0, 0.1, 0.34, 0.32, 0]);
        const g = amp(0); lin(g.gain, [0.45, 0, 0.7, 0.7, 1.7, 0]); chain(buf('bub', 1.8, 0.45, 1.25), g, V.in); seal(g);
      }],
      bubbles: [45, 0, 1, 2, 0, () => { const r = any(0.85, 1.15), g = amp(0); lin(g.gain, [0, 0, 0.02, 1, 1, 0.9, 1.9, 0]); chain(buf('bub', r, 0, 2), g, V.in); seal(g); rush('air', 1, 'lowpass', 4, [0, 420, 0.6, 900], [0, 0, 0.07, 0.35, 0.3, 0.2, 0.75, 0]); }],
      jelly: [90, 1, 2, 5, 0, n => {   // a sleepy lamp of jelly lights up: a round tone that wobbles, the next note of the tune, with a sparkle on it
        const s = TUNE[n], f = hz(s), h = [0, f * 0.93, 0.08, f]; for (let i = 1; i < 34; i++) h.push(0.08 + i * 0.032, f * (1 + 0.045 * Math.exp(-i / 11) * Math.sin(i * 1.25))); thump(pipe, h, [0, 0, 0.05, 0.55, 0.35, 0.34, 1.2, 0.16, 1.9, 0]); thump(old, h.map((x, i) => (i & 1 ? x / 2 : x)), [0, 0, 0.06, 0.18, 0.5, 0.1, 1.4, 0]);
        chain(ring('bell', [s, s + 12], 0.03, 0.05, 0.34, 2.4), V.in); chain(ring('bell', [s + 19, s + 24, s + 28], 0.3, 0.085, 0.075, 1.4), V.in);
      }],
      tickle: [45, 0, 1, 3, 0, n => { const b = [17, 19, 21, 24, 26, 29][n]; chain(ring('pluck', [b + 12, b + 16, b + 14, b + 19, b + 16], 0, 0.052, 0.5, 0.5), V.in); const g = amp(0); lin(g.gain, [0, 0, 0.02, 0.4, 0.3, 0.3, 0.42, 0]); chain(buf('bub', 1.7, 0, 0.42), g, V.in); seal(g); }],
      whale: [330, 2, 3, 1, 1.5, () => {   // the mother sings, long and low; after a while a small voice answers her
        if (have('whale')) { const sing = (t, rate, skip, len, v, top) => { const g = amp(0), f = fil('lowpass', top, 0); lin(g.gain, [t, 0, t + 0.3, v, t + len - 1.4, v, t + len, 0]); chain(buf('whale', rate, t, len, skip), f, g, V.in); return seal(g); }; const m = sing(0, 0.98, 0.05, 10.9, 1, 4000); sing(5.6, 2.2, 1.0, 4.2, 0.30, 6000); echo(m, 0.8, 0.28, 800); return; }
        even(0.61); const cry = (type, t, d, f, v, top) => { const o = osc(type, 100, t, d), l = fil('lowpass', top, 3), g = amp(0), h = [], lf = f.map(x => Math.log(x)); for (let i = 0; i <= 30; i++) { const u = i / 30; h.push(t + u * d, Math.exp(spread(lf, u)) * (1 + 0.012 * Math.sin(TAU * 4.3 * u * d) * Math.min(1, u * 3))); } geo(o.frequency, h); geo(l.frequency, [t, top * 0.4, t + d * 0.45, top, t + d, top * 0.4]); lin(g.gain, [t, 0, t + d * 0.28, v, t + d * 0.7, v * 0.8, t + d, 0]); chain(o, l, g, V.in); return seal(g); };
        const a = cry(old, 0, 3, [147, 220, 247, 220, 165], 0.6, 900); cry(old, 3.5, 2.6, [220, 196, 294, 330, 294], 0.5, 1000); cry(pipe, 5.6, 2.2, [440, 587, 660, 587, 740], 0.16, 3000); echo(a, 0.8, 0.4, 800);
      }],
      octopus: [70, 0, 2, 1, 0, n => {   // Madame has a round, wet voice, and she is ticklish. 0: "blub?" 1: hee hee 2: hoo hoo 3: she cannot stop
        const L = [
          [[0, 0.24, [190, 250, 215], 'wuv', [0.5, 1, 0.4], 0.1, 12, 0.6], [0.32, 0.42, [215, 280, 430], 'wuo', [0.6, 1, 0.5], 0.1, 10, 0.5]],
          [0, 1, 2, 3, 4].map(i => [i * 0.17, 0.12, [520 - i * 22, 440 - i * 22], i & 1 ? 'ei' : 'xi', 0.95 - i * 0.08, [1.1, 0.2]]).concat([[0.92, 0.5, [330, 470, 300], 'uiu', [0.7, 0.9, 0.3], 0.15, 13, 0.7]]),
          [0, 1, 2, 3, 4].map(i => [i * 0.20, 0.15, [360 - i * 14, 300 - i * 14], 'xu', 0.95 - i * 0.07, [1.1, 0.2]]).concat([[1.06, 0.6, [270, 400, 560], 'wui', [0.6, 1, 0.4], 0.12, 12, 0.6]]),
          [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i * 0.155, 0.115, [[380, 310], [420, 340], [500, 400], [560, 440], [600, 470], [540, 430], [470, 370], [400, 310]][i], i & 1 ? 'xa' : 'xe', 1 - Math.abs(i - 4) * 0.06, [1.1, 0.25]]).concat([[1.34, 0.7, [420, 640, 700, 330], 'uiio', [0.8, 1, 0.8, 0.2], 0.12, 12, 0.6]])][n];
        say(L, { k: 1.02, buzz: 'call', soft: 0.02, fade: 0.06, ring: 0.9, free: 0.04 }).connect(V.in); const g = amp(0), z = L[L.length - 1], len = z[0] + z[1]; lin(g.gain, [0, 0, 0.05, 0.35, len, 0.3, len + 0.4, 0]); chain(buf('bub', 1.05, 0, len + 0.4), g, V.in); seal(g);
      }],
      mask: [90, 0, 2, 3, 0, n => {   // painted wood: a knock, and it rattles, longer every time. 4: it comes off, spins away and lands somewhere
        const knock_ = (t, v, f) => { thump(pipe, [t, f * 1.35, t + 0.014, f, t + 0.15, f * 0.98], [t, 0, t + 0.003, v, t + 0.035, v * 0.45, t + 0.16, 0]); thump(pipe, [t, f * 2.7, t + 0.07, f * 2.62], [t, 0, t + 0.002, v * 0.5, t + 0.075, 0]); rush('hiss', 1, 'bandpass', 2, [t, 2300, t + 0.03, 1300], [t, 0, t + 0.002, v * 0.9, t + 0.04, 0]); };
        knock_(0, 1, 330); let t = 0.15; const many = n > 3 ? 1 : 2 + n; for (let i = 0; i < many; i++) { knock_(t, 0.55 - i * 0.07, i & 1 ? 410 : 350); t += 0.115 * Math.pow(0.90, i) + any(0, 0.02); } if (n < 4) return;
        const w = [0.2, 0], f = [0.2, 420]; for (let q = 0.24, k = 0; k < 13; k++) { const v = Math.sin(Math.PI * (k + 1) / 15); w.push(q, v * 1.5, q + 0.04, v * 0.25); f.push(q, 520 + 500 * v); q += 0.075; } w.push(1.3, 0); f.push(1.3, 420); rush('air', 1.2, 'bandpass', 1.6, f, w); thump(pipe, [0.2, 500, 0.65, 1250, 1.25, 640], [0.2, 0, 0.5, 0.13, 1.1, 0.08, 1.28, 0]); for (const [q, v, h] of [[1.36, 0.5, 300], [1.49, 0.3, 360], [1.57, 0.2, 340]]) knock_(q, v, h);
      }],
      gasp: [170, 1, 2, 1, 0, () => {   // everybody draws breath at once: hhhh!
        if (have('giant')) { for (const [r, t, v] of [[0.80, 0, 0.9], [1.0, 0.03, 1], [1.28, 0.07, 0.8], [0.9, 0.09, 0.7], [1.6, 0.05, 0.6]]) giant(t, r * any(0.96, 1.04), 5.3, 0.46, v, 9000, 0.16, 0.07); rush('air', 1.3, 'bandpass', 1.0, [0, 480, 0.34, 1300, 0.55, 1500], [0, 0, 0.12, 0.4, 0.34, 1, 0.55, 0]); return; }
        even(0.6); rush('air', 1.3, 'bandpass', 1.0, [0, 480, 0.34, 1300, 0.5, 1500], [0, 0, 0.10, 0.5, 0.30, 1.2, 0.42, 0.2, 0.52, 0]); rush('hiss', 1, 'bandpass', 1.4, [0, 1100, 0.4, 2700], [0, 0, 0.12, 0.4, 0.32, 1, 0.46, 0]);
        for (const [k, t, d] of [[0.72, 0, 0.44], [1.02, 0.05, 0.38], [1.36, 0.09, 0.32]]) say([[t, d, [150, 170], 'xxa', 0.02, [0.5, 2.2, 0.3]]], { k, buzz: 'call', soft: 0.09, fade: 0.08 }).connect(V.in);
      }],
      hug: [70, 0, 2, 1, 0, () => {   // two big warm hums, two hearts, and a chord like a blanket
        say([[0, 0.45, [165, 196, 185], 'mmm', [0.4, 1, 0.8], 0.06], [0.45, 1.15, [185, 175, 147], 'mmm', [0.8, 0.9, 0.1], 0.06]], { k: 0.9, buzz: 'call', soft: 0.12, fade: 0.6, ring: 0.7 }).connect(V.in); say([[1.0, 1.6, [110, 147, 138, 110], 'mmm', [0.3, 1, 0.8, 0.1], 0.05]], { k: 0.72, buzz: 'call', soft: 0.18, fade: 0.7, ring: 0.7 }).connect(V.in);
        for (const t of [0.5, 1.45, 2.4]) for (const [d, v] of [[0, 0.7], [0.25, 0.45]]) thump(old, [t + d, 100, t + d + 0.13, 62], [t + d, 0, t + d + 0.03, v, t + d + 0.15, 0]); chain(ring('pad', [-7, 0, 5, 9], 0.2, 0, [0.2, 0, 1.3, 0.24, 2.6, 0.2, 4, 0], 3.9), V.in); chain(ring('bell', [17, 21, 24], 0.9, 0.17, 0.14, 2.2), V.in);
      }],
      crowd: [260, 0, 1, 2, 0, () => {   // an army in the air: many throats, many wings
        if (have('crowd')) { chain(buf('crowd', any(0.9, 1.08), 0, 5.3, 7.37), V.in); seal(V.src[0]); return; }
        even(0.6); throats([[0, 1.5, 95, 130, 90], [0.4, 1.7, 130, 175, 110], [1.1, 1.6, 80, 120, 85], [1.7, 1.6, 150, 205, 130], [2.3, 1.7, 100, 140, 90]], 0.7); const d = 4.2, w = [0, 0]; for (let t = 0.1; t < d - 0.5; t += any(0.16, 0.34)) w.push(t, 0.15, t + 0.07, any(0.5, 1.1), t + 0.15, 0.15); w.push(d, 0); rush('air', 0.9, 'bandpass', 0.7, [0, 330, d / 2, 420, d, 320], w);
      }],
      crowdcheer: [420, 0, 2, 1, 2, () => {   // everybody is happy, and everybody has a big throat
        if (have('crowd')) { chain(buf('crowd', any(0.95, 1.04), 0, 7.2, 0.06), V.in); seal(V.src[0]); return; }
        even(0.52); rush('air', 1.2, 'bandpass', 0.9, [0, 480, 0.5, 900, 3, 760, 5, 480], [0, 0, 0.3, 1.5, 1.6, 1.2, 3.2, 0.8, 5, 0]); throats([[0.05, 1.0, 190, 330, 220], [0.3, 1.2, 130, 240, 150], [0.75, 0.9, 260, 430, 270], [1.2, 1.2, 100, 190, 110], [1.6, 0.9, 300, 480, 330], [2.1, 1.3, 160, 290, 180], [2.8, 1.1, 210, 350, 210], [3.5, 1.3, 120, 220, 120]], 0.6);
      }],
      firework: [300, 2, 2, 3, 0, () => {   // up it goes, a soft boom, and golden rain
        const t = 0.6; thump(pipe, [0, 480, 0.55, 1500], [0, 0, 0.1, 0.14, 0.45, 0.2, 0.56, 0]); rush('hiss', 1, 'bandpass', 3, [0, 900, 0.55, 2800], [0, 0, 0.1, 0.2, 0.5, 0.3, 0.57, 0]); thump(old, [t, 150, t + 0.5, 50], [t, 0, t + 0.014, 0.9, t + 0.2, 0.4, t + 0.6, 0]); rush('air', 0.8, 'lowpass', 1, [t, 2200, t + 0.15, 900, t + 1.1, 240], [t, 0, t + 0.016, 1.9, t + 0.2, 0.7, t + 1.1, 0]);
        const g = amp(0), f = fil('highpass', 1300, 0); lin(g.gain, [t + 0.12, 0, t + 0.4, 1.5, t + 1.3, 0.9, t + 2.3, 0]); chain(buf('fire', 1.7, t + 0.12, 2.2), f, g, V.in); seal(g); chain(ring('bell', [41, 36, 38, 33, 45, 29, 36, 33], t + 0.12, 0.13, 0.13, 2.4), V.in);
      }],
      thunder: [1500, 2, 2, 2, 1.5, n => {   // 0: right above. 1: beyond the mountains
        const l = [], len = n ? 6 : 5.4; if (have('rocks')) { const r = n ? any(0.62, 0.75) : any(0.9, 1.05), g = amp(0), f = fil('lowpass', n ? 420 : 7000, 0); lin(g.gain, [0, 0, n ? 1.1 : 0.03, 1, 4, 0.9, len, 0]); chain(buf('rocks', r, 0, Math.min(len, 4.95 / r), 0.05), f, g, V.in); seal(g); } else {
          even(n ? 1.35 : 0.8); for (let t = n ? 0.6 : 0.12; t < len - 1.2; t += any(0.16, 0.5)) l.push(t, any(0.35, 1.2) * (1 - 0.75 * t / len)); for (const [jar, r, top, v] of [['air', 0.36, 210, 1], ['fire', 0.30, 420, 0.8]]) rush(jar, r, 'lowpass', 2, [0, n ? 110 : top * 1.6, 1, n ? 170 : top, len, 90], [0, 0, ...l.map((x, i) => (i & 1 ? x * v : x)), len, 0]); }
        if (!n) { rush('hiss', 1, 'bandpass', 0.6, [0, 2400, 0.3, 1100, 0.7, 500], [0, 0, 0.03, 0.45, 0.07, 0.15, 0.10, 0.8, 0.15, 0.3, 0.19, 1, 0.3, 0.35, 0.75, 0]); thump(old, [0.1, 120, 0.9, 42], [0.1, 0, 0.16, 0.8, 0.4, 0.5, 0.95, 0]); }
      }],
      rumble: [600, 2, 2, 1, 0, () => {   // the mountain trembles, and small things begin to dance on it
        const l = [0, 0]; for (let t = 0.1; t < 3.9; t += 0.055) l.push(t, Math.sin(Math.PI * Math.min(1, t / 4)) * ((l.length >> 1) & 1 ? 1.2 : 0.55) * any(0.8, 1.15)); l.push(4.1, 0); rush('air', 0.5, 'lowpass', 4, [0, 150, 1.6, 260, 4.1, 130], l); rush('fire', 0.34, 'lowpass', 3, [0, 200, 1.6, 420, 4.1, 180], [0, 0, 1.2, 0.9, 2.6, 0.8, 4.1, 0]);
        if (have('rocks')) { const g = amp(0), f = fil('lowpass', 380, 0); lin(g.gain, [0, 0, 1, 0.9, 3, 0.7, 4.3, 0]); chain(buf('rocks', 0.7, 0, 4.3, 0.4), f, g, V.in); seal(g); } const h = amp(0); lin(h.gain, [0.5, 0, 1.3, 0.32, 3.4, 0]); chain(buf('stones', 0.9, 0.5, 3), h, V.in); seal(h);
      }],
      rockfall: [260, 1, 2, 2, 0, () => {   // big ones first, then the small ones that take their time
        if (have('rocks')) { const r = any(0.9, 1.12), g = amp(0); lin(g.gain, [0, 0, 0.015, 1, 3.4, 1, 4.6, 0]); chain(buf('rocks', r, 0, 4.7 / r, 5.13), g, V.in); seal(g); } else for (const [t, r, v] of [[0, 0.30, 0.66], [0.25, 0.42, 0.53], [0.6, 0.36, 0.48]]) { const g = amp(0), f = fil('lowpass', 1600, 0); lin(g.gain, [t, 0, t + 0.02, v, t + 2.6, v * 0.5, t + 3.4, 0]); chain(buf('stones', r, t, 3.4), f, g, V.in); seal(g); }
        rush('air', 0.5, 'lowpass', 3, [0, 240, 1, 180, 3.4, 110], [0, 0, 0.12, 1, 1.2, 0.7, 2.4, 0.4, 3.4, 0]); for (const [t, r, v] of [[0.1, 0.50, 0.36], [1.4, 0.72, 0.30]]) { const g = amp(v), f = fil('lowpass', 1900, 0); chain(buf('stones', r, t, 3.4), f, g, V.in); seal(g); }
      }],
      crash: [260, 1, 2, 3, 0, () => {   // a rock as big as a hut comes down
        thump(old, [0, 150, 0.12, 74, 0.6, 40], [0, 0, 0.014, 1, 0.16, 0.6, 0.62, 0]); rush('air', 0.8, 'lowpass', 1, [0, 1700, 0.12, 700, 0.8, 170], [0, 0, 0.012, 2, 0.12, 0.9, 0.4, 0.35, 0.85, 0]); if (have('rocks')) { const g = amp(1); chain(buf('rocks', any(0.85, 1.1), 0, 1.5, 8.53), g, V.in); seal(g); }
        const g = amp(0); lin(g.gain, [0.04, 0, 0.09, 0.8, 1.4, 0.4, 2.2, 0]); chain(buf('stones', any(0.6, 0.8), 0.04, 2.2), g, V.in); seal(g);
      }],
      freeze: [90, 1, 2, 2, 0, () => {   // the breath of ice runs up the stone, creaks, and holds it: tink!
        rush('frost', 1, 'highpass', 0, [0, 500, 1, 900], [0, 0, 0.12, 1.1, 0.75, 0.9, 1.15, 0]); const g = amp(0), f = fil('highpass', 1500, 0); lin(g.gain, [0.1, 0, 0.3, 0.75, 0.95, 0.9, 1.1, 0]); chain(buf('stones', 2.3, 0.1, 1.05), f, g, V.in); seal(g); chain(ring('bell', [17, 21, 24, 26, 29, 33, 36, 38], 0.12, 0.095, 0.15, 1.9), V.in);
        chain(ring('bell', [41, 36, 45], 1.05, 0.03, 0.30, 1.5), V.in); rush('hiss', 1, 'bandpass', 2, [1.03, 3600, 1.12, 2200], [1.03, 0, 1.036, 1.1, 1.13, 0]); thump(pipe, [1.03, 700, 1.15, 420], [1.03, 0, 1.036, 0.4, 1.16, 0]);
      }],
      catchrock: [90, 1, 2, 2, 0, () => {   // whump: a heavy thing in strong arms. Hnnngh! Phew
        thump(old, [0, 190, 0.3, 70], [0, 0, 0.018, 0.8, 0.12, 0.45, 0.34, 0]); rush('air', 1, 'lowpass', 1, [0, 1100, 0.3, 300], [0, 0, 0.016, 1.7, 0.1, 0.6, 0.35, 0]); const g = amp(0.45); chain(buf('stones', 0.9, 0.04, 0.8), g, V.in); seal(g);
        say([[0.05, 0.13, [135, 160], 'xv', [0.5, 1], [1.4, 0.6]], [0.18, 0.62, [160, 182, 174, 140], 'veev', [1, 1, 0.9, 0.4], [0.3, 0.25, 0.4], 23, 0.5], [0.98, 0.5, [150, 120, 92], 'xaa', [0.12, 0.2, 0.05], [1.5, 1.6, 0.3]]], { k: 0.82, buzz: 'call', soft: 0.03, fade: 0.12, push: 0.3 }).connect(V.in);
      }],
      /* the one who sees where the rocks will fall calls to the others. No words: high-low is left, low-high is right, a yelp that shoots up is up */
      left: [160, 1, 2, 1, 0, () => shout([[0, 0.17, [470, 500, 480], 'xaa', [0.7, 1], [0.8, 0.2]], [0.21, 0.36, [330, 335, 290], 'eaa', [1, 1, 0.5], [0.25, 0.2, 0.5]]])], right: [160, 1, 2, 1, 0, () => shout([[0, 0.17, [310, 330, 325], 'xaa', [0.7, 1], [0.8, 0.2]], [0.21, 0.36, [470, 510, 470], 'eaa', [1, 1, 0.5], [0.25, 0.2, 0.5]]])], up: [160, 1, 2, 1, 0, () => shout([[0, 0.11, [330, 350], 'xa', [0.7, 1], [0.8, 0.2]], [0.13, 0.11, [400, 430], 'ea', [0.9, 1], 0.2], [0.26, 0.42, [480, 640, 780], 'aei', [1, 1, 0.5], [0.2, 0.2, 0.5]]])],
      crystal: [150, 1, 2, 4, 0, n => {   // a crystal as big as a tree wakes up: the next note of the tune
        const s = TUNE[n]; chain(ring('bell', [s, s + 12, s + 19, s + 24], 0, 0.035, 0.36, 3.4), V.in); chain(ring('pad', [s - 12, s, s + 7], 0.05, 0, [0.05, 0, 0.5, 0.26, 1.6, 0.14, 3, 0], 2.95), V.in); rush('frost', 0.9, 'bandpass', 1.5, [0, 2200, 0.5, 4200, 1.6, 3000], [0, 0, 0.1, 0.5, 0.5, 0.3, 1.6, 0]);
      }],
      prop: [150, 1, 2, 2, 0, () => {   // something heavy slides under the roof, and now it holds
        rush('fire', 0.42, 'bandpass', 0.8, [0, 420, 0.42, 760], [0, 0, 0.1, 0.9, 0.36, 1.1, 0.46, 0]); const t = 0.46; thump(old, [t, 170, t + 0.14, 98, t + 0.7, 73], [t, 0, t + 0.012, 1, t + 0.2, 0.45, t + 0.75, 0]); rush('air', 0.9, 'lowpass', 1, [t, 1500, t + 0.3, 300], [t, 0, t + 0.012, 1.7, t + 0.1, 0.7, t + 0.45, 0]); const g = amp(0.42); chain(buf('stones', 0.85, t + 0.03, 1.6), g, V.in); seal(g); chain(ring('pluck', [-7, 0, 5, 9], t + 0.02, 0.02, 0.5, 1.5), V.in); chain(ring('bell', [17, 24], t + 0.1, 0.09, 0.2, 1.7), V.in);
      }],
      heart: [220, 1, 3, 3, 0, (n, loud) => {   // the heart of the mountain beats: lub-dub, and light runs through the stone. Very loud: it wakes for good, the last note of the tune with everything that belongs to it
        for (const [t, v] of [[0, 1], [0.27, 0.62]]) { thump(old, [t, 165, t + 0.09, 110, t + 0.26, 82], [t, 0, t + 0.022, v, t + 0.12, v * 0.5, t + 0.28, 0]); rush('air', 0.8, 'lowpass', 1, [t, 700, t + 0.2, 200], [t, 0, t + 0.02, v * 1.1, t + 0.22, 0]); }
        if (loud < 1.3) { chain(ring('pad', [5, 12, 17], 0.02, 0, [0.02, 0, 0.16, 0.26, 0.4, 0.2, 1.15, 0], 1.15), V.in); chain(ring('bell', [17, 29], 0.03, 0.02, 0.13, 1.2), V.in); return; }
        rush('air', 1, 'bandpass', 0.5, [0.2, 300, 0.45, 1700, 1.2, 600, 2.6, 260], [0.2, 0, 0.42, 2, 0.8, 1.2, 2.6, 0]); chain(ring('bell', [17, 21, 24, 29, 33, 36, 41, 45], 0.3, 0.075, 0.5, 5), V.in); chain(ring('pad', [-7, 0, 5, 9, 12, 17], 0.3, 0, [0.3, 0, 1, 0.5, 2.6, 0.42, 5.6, 0], 5.3), V.in);
      }],
      sigh: [260, 2, 2, 1, 0, () => {   // something very big and very old is not in pain any more
        if (have('giant')) { giant(0, any(0.60, 0.68), 3.28, 1.7, 1, 2400); rush('air', 0.8, 'bandpass', 0.8, [0, 420, 0.6, 620, 2.7, 240], [0, 0, 0.4, 0.2, 0.9, 0.35, 1.5, 0.25, 2.7, 0]); return; }
        even(0.24); say([[0, 0.45, [110, 120], 'xx', 0.02, [0.3, 0.9]], [0.62, 1.9, [168, 176, 150, 122, 100], 'aaavx', [0.10, 0.20, 0.14, 0.06, 0], [1.2, 2, 1.7, 1, 0.3]]], { k: 0.78, buzz: 'call', soft: 0.2, fade: 0.9 }).connect(V.in); rush('air', 0.8, 'bandpass', 0.8, [0, 420, 0.5, 620, 2.6, 240], [0, 0, 0.35, 0.25, 0.6, 0.9, 1.2, 0.8, 2.6, 0]);
      }],
      snore: [60, 0, 1, 2, 0, n => {   // in: krrrr. out: puuuh, with a little whistle. 1: a very small one
        const k = n ? 1.45 : 0.86, f = n ? 2.3 : 1; say([[0, 0.95, [92 * f, 108 * f, 118 * f], 'vxe', [0.25, 0.9, 0.5], [0.5, 1.2, 0.8], n ? 30 : 21, 0.92]], { k, buzz: 'growl', soft: 0.2, fade: 0.12, push: n ? 0 : 0.2 }).connect(V.in);
        const l = [1.25, 0]; for (let t = 1.29, i = 0; i < (n ? 3 : 6); i++) { l.push(t, 0.1, t + 0.025, 1 - i * 0.12, t + 0.06, 0.2); t += 0.07 + i * 0.006; } l.push(1.95, 0.45, 2.7, 0); rush('air', n ? 1.6 : 1, 'bandpass', 1.4, [1.25, 420 * f, 2.7, 260 * f], l); rush('hiss', 1, 'bandpass', 16, [1.6, 900 * k, 2.1, 1020 * k, 2.72, 860 * k], [1.6, 0, 1.95, 0.8, 2.4, 0.6, 2.74, 0]);
      }],
      page: [40, 0, 1, 1, 0, () => { const l = [0, 0, 0.05, 0.5]; for (let t = 0.07; t < 0.3; t += any(0.012, 0.03)) l.push(t, any(0.35, 1)); l.push(0.34, 0.25, 0.42, 0.8, 0.5, 0); rush('hiss', 1, 'bandpass', 1, [0, 1700, 0.22, 4300, 0.34, 2600, 0.5, 1500], l); rush('air', 1.4, 'bandpass', 1, [0, 500, 0.25, 950, 0.5, 500], [0, 0, 0.18, 0.5, 0.4, 0.25, 0.52, 0]); thump(pipe, [0.40, 260, 0.48, 180], [0.40, 0, 0.41, 0.2, 0.49, 0]); }],
      star: [60, 1, 1, 3, 0, () => { const l = [29, 33, 36, 41, 45], k = Math.floor(any(0, 2.99)); chain(ring('bell', [l[k], l[k + 2], l[k + 1] + 12], 0, 0.075, 0.3, 1.5), V.in); }],
      click: [50, 0, 2, 2, 0, () => {   // a small camera: k-chick, and a tiny spring
        for (const [t, v, f] of [[0, 1, 3200], [0.075, 0.8, 2200]]) { rush('hiss', 1, 'bandpass', 2.2, [t, f, t + 0.03, f * 0.7], [t, 0, t + 0.002, 1.6 * v, t + 0.03, 0]); thump(pipe, [t, f * 0.25, t + 0.02, f * 0.16], [t, 0, t + 0.002, 0.5 * v, t + 0.04, 0]); }
      }],
      /* the animals of the bay (life.js), and the smallest sneeze a mountain can do */
      gull: [110, 1, 1, 2, 0, n => {   // 0: "kyaow". 1: something big comes: "kek kek kek!". 2: a whole story, and it laughs at the end of it
        const cry = (t, d, f, v) => [t, d, [f * 0.74, f, f * 0.97, f * 0.80, f * 0.62], 'eiaaw', [0.5 * v, v, v, 0.7 * v, 0.2 * v], 0.12];
        say(n === 1 ? [0, 1, 2, 3].map(i => [i * 0.15 + any(0, 0.02), 0.09, [860, 1010 - i * 25, 830 - i * 25], 'iea', 0.95 - i * 0.13, 0.35]) : n ? [cry(0, 0.40, 880, 0.8), cry(0.50, 0.34, 960, 1), ...[0, 1, 2, 3].map(i => cry(0.94 + i * 0.21, 0.17, 930 - i * 45, 0.9 - i * 0.15))] : [cry(0, 0.5, 900, 1)], { k: 1.75, soft: 0.02, fade: 0.06, ring: 0.7, free: 0.09, gain: 1 }).connect(V.in);
      }],
      goat: [70, 0, 1, 2, 0, n => {   // 0: "mehehe", to nobody in particular. 1: the same with a question in it. 2: MEH! and off it goes, hooves on stone
        const f = any(300, 390); say(n > 1 ? [[0, 0.07, [f * 1.1, f * 1.4], 'me', [0.4, 1], 0.2], [0.07, 0.33, [f * 1.5, f * 1.42, f * 1.15], 'eea', [1, 0.9, 0.3], 0.25, 13, 0.5]] : [[0, 0.09, [f * 0.9, f], 'me', [0.3, 0.9], 0.12], [0.09, 0.72, n ? [f, f * 0.96, f * 1.02, f * 1.25] : [f * 1.04, f, f * 0.95, f * 0.86], 'eeea', [1, 0.9, 0.75, 0.25], 0.16, 8.5, 0.86]], { k: 1.18, buzz: 'call', soft: 0.02, fade: 0.08, ring: 0.8, free: 0.05 }).connect(V.in);
        if (n > 1) for (let i = 0, t = 0.30; i < 5; i++) { thump(pipe, [t, 700, t + 0.03, 430], [t, 0, t + 0.004, 0.30 - i * 0.045, t + 0.05, 0]); t += i & 1 ? 0.13 : 0.07; }
      }],
      deer: [90, 1, 1, 1, 0, () => { for (const [t, v] of maybe(0.5) ? [[0, 1], [0.52, 0.6]] : [[0, 1]]) say([[t, 0.05, [170, 260], 'xo', [0.4, 1], [1.6, 0.7]], [t + 0.05, 0.17, [270, 235, 165], 'oav', [v, 0.8 * v, 0.15 * v], [0.6, 0.6, 0.9]]], { k: 0.92, buzz: 'growl', soft: 0.012, fade: 0.08, push: 0.3, free: 0.06 }).connect(V.in); }],   // "boh!", hoarse and short: a roebuck that has seen you
      dolphin: [110, 0, 1, 2, 0, () => {   // a creaking door, a laugh that runs downhill, and two whistles on top of it: all of them talk at once
        const l = []; for (let i = 0, t = 0; i < 9; i++) { l.push([t, 0.055, [760 - i * 22, 880 - i * 26, 700 - i * 22], i & 1 ? 'ea' : 'ie', 0.95 - Math.abs(i - 3) * 0.09, 0.25]); t += 0.078 + i * 0.004; } say(l, { k: 1.7, soft: 0.012, fade: 0.025, ring: 0.7, free: 0.07 }).connect(V.in);
        const w = any(0.93, 1.08); for (const [t, d, a, b, c, v] of [[0.18, 0.34, 1250, 2250, 1700, 0.17], [0.72, 0.42, 1500, 1350, 2550, 0.16], [0.88, 0.30, 1900, 2500, 1600, 0.08]]) thump(pipe, [t, a * w, t + d * 0.5, b * w, t + d, c * w], [t, 0, t + 0.05, v, t + d * 0.7, v * 0.8, t + d, 0]);
        rush('spits', 1.5, 'bandpass', 2, [0, 1500, 0.5, 2300], [0, 0, 0.03, 0.35, 0.4, 0.2, 0.55, 0]);
      }],
      blow: [210, 1, 1, 2, 0, () => {   // PFFFHHH: a chest as big as a boat empties itself in one breath, drops rain down, and it draws a new one
        const r = any(0.9, 1.1); rush('air', 1.05 * r, 'bandpass', 0.5, [0, 420, 0.07, 980, 0.5, 620, 1.25, 330], [0, 0, 0.035, 1.5, 0.16, 1.7, 0.5, 0.75, 1.25, 0]); rush('hiss', 1, 'bandpass', 0.6, [0, 1500, 0.1, 2700, 0.9, 1700, 1.6, 2600], [0, 0, 0.04, 0.42, 0.2, 0.36, 0.7, 0.12, 1.1, 0.09, 1.7, 0]);
        thump(old, [0, 74, 0.12, 105, 0.6, 62], [0, 0, 0.06, 0.38, 0.25, 0.24, 0.62, 0]); rush('air', 0.8, 'bandpass', 2.2, [1.45, 210, 1.8, 430, 2.15, 520], [1.45, 0, 1.75, 0.55, 2.05, 0.75, 2.17, 0]);
      }],
      sneeze: [320, 2, 2, 1, 0.6, () => {   // everybody waits for the big one, and then: "tsi!". Two little stones, that is all
        rush('hiss', 1, 'bandpass', 1.1, [0, 4300, 0.05, 3300, 0.2, 1700], [0, 0, 0.008, 1.3, 0.05, 0.9, 0.1, 0.5, 0.22, 0]); const v = say([[0.02, 0.06, [250, 330], 'xi', [0.1, 0.8], [1.6, 1]], [0.08, 0.17, [390, 430, 250], 'iiu', [1, 0.9, 0.2], [0.7, 0.3, 0.4]]], { k: 0.92, buzz: 'call', soft: 0.012, fade: 0.07, free: 0.03 }); v.connect(V.in); echo(v, 0.42, 0.24, 1500);
        thump(old, [0.03, 150, 0.2, 70], [0.03, 0, 0.05, 0.5, 0.12, 0.22, 0.24, 0]); for (const [t, f, a] of [[0.36, 1500, 0.5], [0.47, 1180, 0.32], [0.53, 1330, 0.16]]) thump(pipe, [t, f, t + 0.03, f * 0.8], [t, 0, t + 0.003, a, t + 0.045, 0]);
      }],
      /*END*/
    };
    const MOST = { catch: 4, roar: 6, grunt: 1, hey: 1, squeak: 3, pop: 3, jelly: 4, tickle: 5, octopus: 3, mask: 4, thunder: 1, crystal: 6, snore: 1, gull: 2, goat: 2, chime: 4 }, TRIBES = ['sky', 'night', 'sand', 'mud', 'rain', 'sea', 'ice'];   // (the highest n each of them knows. A roar without a number is the player's own)
    /* where the music steps back, for how long and how far: the band plays its own tune; the jellies and the crystals play the notes of the great tune, and one should hear them */
    const HUSH = { fanfare: [3.7, 0.08], cough: [5.6, 0.22], catch: [1.7, 0.5], crystal: [2, 0.4], jelly: [1.6, 0.55], crowdcheer: [2.6, 0.6], thunder: [1.4, 0.6], whale: [7.5, 0.55], hug: [3, 0.6], horn: [3, 0.5] };
    /* the silence before the great light (chapter 6): only the heart is heard in it, until the light is there */
    const silent = () => SPK.place === 'cave' && !!SPK.cave && SPK.cave.pulse >= 0 && !(SPK.music && SPK.music.struck < 9); let muted = false;
    /* the ear gets used to things: what is played again and again within some seconds becomes quieter each time, and comes back to its full strength when it has been quiet for a while. [how many seconds that takes, how much each time counts, from how many on every second one is left out] */
    const WORN = { rockfall: [9, 0.75, 3], crash: [6, 0.45, 4], rumble: [9, 0.5], gust: [5, 0.3, 2.5], squeak: [6, 0.35, 2.5], grunt: [6, 0.3, 3], spit: [2, 0.25], sizzle: [3, 0.3], roar: [4, 0.25], thunder: [8, 0.35], gull: [12, 0.4], goat: [12, 0.4], deer: [15, 0.4], dolphin: [12, 0.4], blow: [12, 0.3], catchrock: [6, 0.3], crowdcheer: [9, 0.5], crowd: [9, 0.5], firework: [5, 0.3], bubbles: [6, 0.4], splash: [4, 0.3], left: [3, 0.12], right: [3, 0.12], up: [3, 0.12], tickle: [3, 0.25], jelly: [6, 0.14], crystal: [6, 0.12], heart: [7, 0.22], leap: [5, 0.35, 3] }, worn = {}, wornAt = {};
    const often = (name, t) => (WORN[name] && !bare ? (worn[name] || 0) * Math.exp(-(t - (wornAt[name] || 0)) / WORN[name][0]) : 0);
    const wear = (name, t, loud) => { const w = WORN[name]; if (!w || bare) return 1; const k = often(name, t); worn[name] = Math.min(6, k + 1); wornAt[name] = t; return loud >= 0.95 && (name === 'jelly' || name === 'crystal' || name === 'heart' || name === 'leap') ? 1 : 1 / (1 + w[1] * k); };   // (a jelly that wakes, a lamp that burns, the great heartbeats: always at full strength)
    const last = {}, bulk = {}; let aside = 0;   // (aside: until when the wind steps back, so that something important can be heard)
    function play(name, o) {
      const b = BOOK[name]; if (!b || menu.length || (muted && name !== 'heart' && name !== 'catch' && silent())) return false; o = o || {}; const t = X.currentTime, [far, big, rank, most, quiet, make] = b, level = bare ? 1 : LEVEL[name], n = clamp(Math.round(name === 'roar' && o.n === undefined && SPK.fly ? TRIBES.indexOf(SPK.fly.s.tribe) : +o.n) || 0, 0, MOST[name] || 0); if (t - (last[name] === undefined ? -9 : last[name]) < 0.045 || (WORN[name] && WORN[name][2] && often(name, t) > WORN[name][2] && maybe(0.5))) return false;   // (twice in the same moment is once)
      tidy(t); let same = 0, old = null; for (const v of voices) if (v.name === name && !v.going) { same++; if (!old || v.end < old.end) old = v; } if (same >= most) { if (!rank) return false; end(old, t, 0.03); }
      const need = bulk[name] || 12, full = () => nodes(true) + need > FULL, worth = v => (v.rank === 3 && t > v.keep ? 1 : v.rank); if (full()) { if (!rank) return false; for (let g = 0; g < 9 && full(); g++) { let w = null; for (const v of voices) if (!v.going && worth(v) < 3 && worth(v) <= rank && (!w || worth(v) < worth(w) || (worth(v) === worth(w) && v.born < w.born))) w = v; if (!w) break; end(w, t, 0.022); } if (full() && (rank < 2 || (rank < 3 && nodes(true) + need > FULL + 18))) return false; }   // (too much at once: the least important and the oldest make room. A big moment is safe until its main part is over)
      last[name] = t; T = t + 0.012; const c = SPK.cam, d = o.at && c ? Math.hypot(o.at[0] - c[0], o.at[1] - c[1], o.at[2] - c[2]) : 0, v = open(name, (typeof level === 'number' ? level : level[n]) * (o.loud === undefined ? 1 : clamp(+o.loud || 0, 0, 2)) * wear(name, t, o.loud === undefined ? 1 : +o.loud || 0), far, rank, big || d > 70 ? wet : all, o.at, big > 1 || d > 130);   // (from far away one hears the hills more than the thing itself)
      v.keep = t + quiet; try { make(n, o.loud === undefined ? 1 : +o.loud || 0); } finally { close(v); } let peak = 0; for (const a of v.sets) { let k = v.own; for (const c of v.sets) if (a.a >= c.a && a.a < c.z) k += c.n; peak = Math.max(peak, k); } bulk[name] = peak; if (quiet) { aside = Math.max(aside, t + quiet); alive(t, false); } const q = HUSH[name], m = SPK.music; if (q && !bare && d < 110 && m && m.duck) m.duck(q[0], q[1]); return true;
    }

    /* ---- the sounds that go on all the time. step() is called for every picture: it only turns a few knobs, a few times a second, and makes nothing new ---- */
    let air = null, nextRun = 0, nextWind = 0, nextWing = 0, nextLook = 0, nextLamp = 0, clock = Math.random() * 100, effort = 0, before = 0, strong = 1, blowing = false;
    /* nobody has called for most of a second (the page is resting, or somewhere something went wrong): it all dies down by itself */
    function alive(t, still) { nextRun = t + 0.2; const g = run.gain; g.cancelScheduledValues(t); g.setTargetAtTime(still ? 0 : t < aside ? 0.40 : 1, t, still ? 0.3 : 0.12); g.setTargetAtTime(0, t + 0.7, 0.2); }
    function blow() {   // the wind: one stream of air, heard three ways: its body, a thin whistle in it, and gathered up by the wings
      const s = X.createBufferSource(), part = (type, f, q) => { const b = fil(type, f, q), g = amp(0); chain(s, b, g, run); return [b.frequency, g.gain]; }; s.buffer = pot('air'); s.loop = true; fixed++; air = { body: part('bandpass', 260, 0.45), thin: part('bandpass', 520, 5), wing: part('bandpass', 180, 0.6) }; s.start(X.currentTime + 0.01);
    }
    const BREATHS = { fire: 'fire', frost: 'frost', venom: 'spits' }; let breath = null, kind = null, gone = 0, lamp = null, dark = 0;
    function breathe(k, t) {
      if (k === kind) { gone = 0; return; } if (!k) { if (!gone) { gone = t + 0.08; return; } if (t < gone) return; }   // (a gap of a picture or two is not yet the end of a breath)
      if (breath) { end(breath, t, k ? 0.05 : 0.12); breath = null; } kind = k; gone = 0; if (!k) return;
      T = t + 0.008; const v = breath = open('breath', LEVEL[k], 60, 4, run), g = amp(0), s = buf(BREATHS[k], 1, 0, 9999);
      if (k === 'fire') { const f = fil('lowpass', 300, 0); geo(f.frequency, [0, 320, 0.15, 4200, 0.6, 3000]); lin(g.gain, [0, 0, 0.05, 0.4, 0.14, 1.2, 0.5, 1]); chain(s, f, g, V.in); } else { lin(g.gain, [0, 0, k === 'frost' ? 0.14 : 0.03, 1]); chain(s, g, V.in); } v.own = v.n; close(v);
    }
    function burn(x, t) {   // the crackle of a lamp that is near
      if (t < nextLamp) return; nextLamp = t + 0.1; if (x < 0.02) { if (lamp && !dark) dark = t + 1.5; if (lamp && t > dark) { end(lamp, t, 0.1); lamp = null; } else if (lamp) lamp.in.gain.setTargetAtTime(0, t, 0.2); return; }
      dark = 0; if (!lamp) { T = t + 0.008; const v = lamp = open('lamp', 0, 60, 4, run); chain(buf('lamp', 1, 0, 99999), V.in); v.own = v.n; close(v); } lamp.in.gain.setTargetAtTime(LEVEL.lamp * x * (0.35 + 0.65 * x), t, 0.15);
    }
    function step(o) {
      const t = X.currentTime, dt = clamp(+o.dt || 0, 0, 0.1), mute = silent(), still = !!o.still || mute; if (!air) blow(); if (mute !== muted) { muted = mute; nextRun = 0; if (mute) for (const v of voices) if (v.name !== 'heart' && v.name !== 'catch' && !v.going && v !== breath && v !== lamp) end(v, t, 0.09); } clock += dt; if (t >= nextRun) { alive(t, still); if (unmade.length) pot(unmade.pop()); if (bus) bus.gain.setTargetAtTime(t < aside ? 0.12 : still ? 0.35 : 1, t, t < aside ? 0.15 : 0.9); }
      effort += (clamp(+o.effort || 0, 0, 1) - effort) * (1 - Math.exp(-7 * dt)); const hush = (1 - 0.6 * clamp(+o.hide || 0, 0, 1)) * (SPK.music && SPK.music.sounding ? 0.74 : 1);   // (with music, the wind and the wings step back a little)
      if (t >= nextWing && (effort > 0.012 || blowing)) {   // the wings push the air down while beat goes from 0 to a half; on the way up they only slip through it
        nextWing = t + 0.03; const b = ((+o.beat || 0) + 0.08) % 1, w = Math.sin(TAU * b); if (b < before) strong = any(0.85, 1.15); before = b; blowing = effort > 0.012;   // (gliding: nothing to do)
        air.wing[1].setTargetAtTime(LEVEL.wing * effort * hush * (w > 0 ? strong * w * (0.4 + 0.6 * w) : -0.16 * w), t, 0.035); air.wing[0].setTargetAtTime(w > 0 ? 150 + 260 * w * (0.55 + 0.45 * effort) : 360, t, 0.045);
      }
      if (t >= nextWind) {   // faster and higher: louder, brighter and thinner. Never quite even
        nextWind = t + 0.1; const v = clamp((+o.speed || 0) / 34, 0, 1), h = clamp(+o.high || 0, 0, 1), c = clock, gust = 1 + 0.20 * Math.sin(c * 0.83) + 0.14 * Math.sin(c * 1.91 + 1) + 0.09 * Math.sin(c * 3.7 + 2), k = Math.pow(v, 0.8) * (0.85 + 0.3 * h) * gust * (0.5 + 0.5 * hush);
        air.body[1].setTargetAtTime(LEVEL.wind * (0.05 + k), t, 0.16); air.body[0].setTargetAtTime(230 + 520 * v * gust + 130 * h, t, 0.16); air.thin[1].setTargetAtTime(LEVEL.thin * k * (0.35 + 0.65 * h), t, 0.2); air.thin[0].setTargetAtTime((430 + 430 * v + 200 * h) * (0.86 + 0.14 * gust), t, 0.25);
      }
      breathe(still || !BREATHS[o.breath] ? null : o.breath, t); burn(still ? 0 : clamp(+o.flame || 0, 0, 1), t); if (tune && !still && t >= nextNote - 0.06 && t > aside - 0.5 && !(SPK.music && SPK.music.sounding)) { due = Math.max(nextNote, t + 0.02); nextNote = due + MOODS[tune](); }   // (asked for a little early, so that it comes on time even when pictures stutter)
      if (t >= nextLook) { nextLook = t + 0.12; tidy(t); for (let i = 0; i < voices.length; i++) { const v = voices[i]; if (v.at && v.end + v.tail > t + 0.2) place(v, t, 0.09); } for (let i = leaving.length - 1; i >= 0; i--) if (t > leaving[i].until) { leaving[i].disconnect(); leaving.splice(i, 1); fixed--; } }   // (a long sound stays where it is in the world while you turn round)
    }

    /* ---- the background: a few slow notes, chosen as it goes. Each mood plays its next note and says how long to wait for the one after it; now and then it holds its breath ---- */
    let tune = '', bus = null, nextNote = 0, due = 0, spot = 2, steps = 0, way = 1; const leaving = [];
    const wander = (n, most) => { let k = spot; while (k === spot) { k = spot + Math.round(any(-most, most)); if (k < 0 || k >= n) k = spot; } return spot = k; };
    /* one note, `wait` seconds after the one that is due. env as for lin(). (Only the short ones go into the canyon: it may rest while nothing else is in it, and it is the one part that costs the iPad something) */
    const note = (jar, s, env, wait) => { T = due + (wait || 0); const v = open('note', 0, 60, 1, bus, null, jar !== 'pad'); lin(v.in.gain, env); chain(buf(jar, hz(s) / (jar === 'bell' ? 440 : 220), 0, env[env.length - 2] + 0.02), v.in); v.own = v.n; close(v); };
    const MOODS = {
      /* something is wrong, but far away: an open sound with a wrong neighbour now and then, and sometimes a lost bell */
      gloom() { const l = [-19, -7, -4, 0, 1, 3, 5, 8], len = any(5, 6.8), v = LEVEL.gloom * any(0.8, 1.1), s = l[wander(l.length, 3)]; note('pad', s, [0, 0, len * 0.35, v, len * 0.55, v * 0.8, len, 0]); if (maybe(0.26)) note('bell', pick([5, 8, 12, 13]), [0, v * 0.45, 1.6, v * 0.4, 3.4, 0]); return maybe(0.15) ? any(5, 7.5) : any(2.2, 3.9); },
      /* wide and warm: long open notes, with a drop of light here and there */
      hope() { const l = [-7, 0, 5, 7, 9, 12, 14], len = any(4.4, 6.2), v = LEVEL.hope * any(0.8, 1.1); note('pad', l[wander(l.length, 3)], [0, 0, len * 0.3, v, len * 0.55, v * 0.8, len, 0]); if (maybe(0.62)) { const bell = maybe(0.4), w = v * (bell ? 0.55 : 1.1); note(bell ? 'bell' : 'pluck', pick([17, 19, 21, 24, 26]), [0, w, 0.9, w, 1.7, 0]); } return maybe(0.15) ? any(4.5, 7) : any(1.7, 3.2); },
      /* on tiptoe: a few short steps up or down, then it stops and listens */
      sneak() { const l = [-7, -4, -2, -1, 0, 3, 5, 8, 10], v = LEVEL.sneak * any(0.75, 1.1); if (!steps) { steps = 3 + Math.floor(Math.random() * 4); way = maybe(0.6) ? 1 : -1; } spot = clamp(spot + (maybe(0.78) ? way : -way), 0, l.length - 1); if (spot === 0 || spot === l.length - 1) way = -way; note('pluck', l[spot], [0, v, 0.07, v * 0.8, 0.24, 0]); if (--steps) return maybe(0.18) ? 0.42 : 0.28; if (maybe(0.3)) { note('pluck', l[clamp(spot + 2, 0, 8)] + 12, [0, v * 0.6, 0.05, v * 0.5, 0.2, 0], 0.17); } return maybe(0.22) ? any(3.5, 6) : any(1.3, 2.9); },
    };
    function mood(name) {   // the old one goes and the new one comes, both within three seconds or so
      if (!MOODS[name]) name = ''; if (name === tune) return; const t = X.currentTime; if (bus) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, 0.8); bus.until = t + 5; leaving.push(bus); bus = null; }
      tune = name; if (!name) return; bus = amp(0); bus.gain.setTargetAtTime(1, t, 0.9); bus.connect(all); nextNote = t + 0.3; steps = 0; spot = 2;
    }
    const unmade = Object.keys(RECIPES);
    function stop() {
      const t = X.currentTime; for (const v of voices) end(v, t, 0.012); breath = lamp = kind = null; if (bus) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, 0.012); bus.until = t + 0.2; leaving.push(bus); bus = null; } tune = '';
      back.gain.cancelScheduledValues(t); back.gain.setTargetAtTime(0, t, 0.012); back.gain.setTargetAtTime(BACK, t + 1.4, 0.15); run.gain.cancelScheduledValues(t); run.gain.setTargetAtTime(0, t, 0.015); nextRun = t + 0.1; aside = 0;   // (the canyon is still full of old sound: its door stays shut for a moment)
    }
    return { X, all, calm, side, near, play, step, mood, stop, nodes, voices, hold, tune: () => tune, loud: v => { all.gain.cancelScheduledValues(X.currentTime); all.gain.setTargetAtTime(v ? 1 : 0, X.currentTime, 0.03); }, names: Object.keys(BOOK), LEVEL };
  }

  /* ---------- the page's own instrument. It is made inside a tap, and mended when Safari takes it away (a call, a locked screen, another app) ---------- */
  let X = null, R = null, on = true, begun = false, want = '', asked = 0, tries = 0, lastTry = 0, made = 0, lastMade = 0, woke = 0, frozen = 0, seen = -1; const later = [], no = () => {};
  function drop() { const x = X; X = R = null; try { x.onstatechange = null; const p = x.close && x.close(); if (p && p.catch) p.catch(no); } catch (e) { /* it was gone already */ } }
  function build() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C || made > 6) return; made++; lastMade = now(); asked = tries = lastTry = frozen = 0; seen = -1;   // (a browser without sound, or one that never gives any: the game goes on in silence)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* only newer ones know it: then the bell in the Control Center silences the page */ } try { X = new C(); R = rig(X); R.loud(on); X.onstatechange = started; const s = X.createBufferSource(); s.buffer = X.createBuffer(1, 1, 22050); s.connect(X.destination); s.start(0); } catch (e) { if (X) drop(); X = R = null; }
  }
  /* it runs: play what was asked for in the last half second (the very tap that woke it, for example) */
  function started() { if (!X || X.state !== 'running') return; asked = tries = made = 0; if (!menu.length) for (const [n, o, t] of later.splice(0)) if (now() - t < 500) play(n, o); }
  const wantedAtAll = () => on || !!(SPK.music && SPK.music.on) || !!(SPK.voices && SPK.scene && SPK.scene.voice && SPK.scene.voice.on); function wake() { begun = true; woke = now(); if (wantedAtAll()) ask(true); }
  function ask(tap) {   // (tap: really inside a tap. Without one Safari may refuse, and that says nothing about the instrument)
    const t = now(); try {
      if (menu.length) cook(tap ? 30 : 5); if (X && (X.state === 'closed' || (made < 7 && (frozen > 1 || (X.state !== 'running' && tries > 1 && t - asked > 1800 && t - lastTry > 700))))) drop();   // (asked again and again, and it does not come back, or it says it runs and its clock stands still: a new one)
      if (!X && (!made || t - lastMade > 1500)) build(); if (!X) return; if (X.state === 'running') { started(); return; }
      if (tap) { if (!asked) asked = t; if (t - lastTry > 300) tries++; lastTry = t; } const p = X.resume(); if (p && p.then) p.then(started, no);
    } catch (e) { /* no sound this time: the next tap tries again */ }
  }
  function play(name, o) {
    if (!on) return; try { if (R && X.state === 'running' && frozen < 1 && !menu.length) R.play(name, o); else if (!begun || now() - woke < 900) { if (later.length > 3) later.shift(); later.push([name, { at: o && o.at && [o.at[0], o.at[1], o.at[2]], n: o && o.n, loud: o && o.loud }, now()]); } } catch (e) { /* a sound must never stop the game */ }
  }
  function step(o) {
    if (!R || !o || X.state !== 'running') return; const c = X.currentTime; if (c === seen) { frozen += +o.dt || 0.016; return; } seen = c; frozen = 0; if (!on || menu.length) return;   // (the clock moves in small steps: nothing new to do in between)
    try { const m = SPK.music, w = want || (m && m.instead) || ''; if (w !== R.tune() && !o.still) R.mood(w); R.step(o); } catch (e) { /* the same here */ }
  }
  /* silence at once. From a menu the background only comes back when mood() is called again; but when the page was merely out of sight (another app, a locked screen), it comes back by itself with the next pictures.
     The music rests with it: in the middle of a story it goes on later where it was, otherwise it is over */
  function stop() { later.length = 0; const away = typeof document !== 'undefined' && document.hidden, m = SPK.music, st = SPK.story; if (!away) want = ''; try { if (R) R.stop(); if (m && m.rest) { if (away || (st && (st.on || st.tune))) m.rest(); else m.stop(); } } catch (e) { /* and here */ } }
  const pack = { X: null, out: null };
  SPK.sound = {
    get on() { return on; }, set on(v) { v = !!v; if (v === on) return; on = v; if (R) try { R.loud(v); if (!v) R.stop(); } catch (e) { /* silent anyway */ } if (v && begun) wake(); },
    wake, play, step, stop, mood(name) { want = name || ''; if (SPK.music && SPK.music.hint) SPK.music.hint(want); },
    hold(secs, to) { if (R && on && X.state === 'running') try { R.hold(secs, to); } catch (e) { /* as loud as before, then */ } },
    share(mine) { if (!R || X.state !== 'running' || frozen > 1) return null; pack.X = X; pack.out = mine ? R.side : R.near; return pack; },   // (for music and recorded words: the running instrument and the place to connect to, or null)
    when: { catch: 0.28, cough: 3.87, fanfare: 1.8 },   // (seconds from play() to the moment itself: the flame leaps up, the mountain coughs, the band has reached its last long note)
    stats: { get nodes() { return R ? R.nodes() : 0; }, get voices() { return R ? R.voices.map(v => v.name) : []; }, get state() { return X ? X.state : 'none'; }, get ready() { return !menu.length; }, get cooked() { return cooked; }, get rig() { return R; } },
    rig, cook, larder, ahead,
  };
  const simmer = () => { if (cook(2.5)) started(); else setTimeout(simmer, 12); }; setTimeout(simmer, 50);
  const again = tap => { if (begun && wantedAtAll() && X && (X.state !== 'running' || frozen > 1)) ask(tap); };   // (after a call the next touch anywhere brings the sound back, whatever it was meant for)
  if (typeof document !== 'undefined') { for (const n of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(n, () => again(true), { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(false); }); }
})();
