/* ===== All the sounds. Nothing is recorded: noise, flames, bells, strings and one rough throat are worked out in plain numbers while the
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

  /* the shape of the mouth for each vowel: the three resonances of a grown man. m: lips closed, r: a growled r, x: nothing in particular, v: as in "hut", w: lips pointed */
  const MOUTH = { i: [280, 2250, 3000], e: [540, 1820, 2500], a: [740, 1150, 2450], o: [560, 860, 2400], u: [320, 830, 2250], v: [630, 1190, 2400], x: [500, 1480, 2500], r: [470, 1180, 1620], m: [240, 1050, 2150], w: [300, 640, 2200] };
  /* the five lamps: every chord stands a step higher than the last, and the fifth is home */
  const LAMPS = [[-2, 5, 10, 14, 17, 22], [0, 7, 12, 16, 19, 24], [2, 9, 14, 17, 21, 26], [3, 10, 15, 19, 22, 27], [-7, 5, 12, 17, 21, 24, 29, 33]];
  const spread = (l, u) => { if (typeof l === 'number') return l; const p = clamp(u, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)); return l.length < 2 ? l[0] : l[i] + (l[i + 1] - l[i]) * (p - i); };   // (a value from a list that is spread evenly over 0..1)

  /* how loud everything is: measured, then set so that all of it is about equally loud to the ear and nothing hides anything else */
  const LEVEL = {
    wind: 0.135, thin: 0.075, wing: 0.36, fire: 0.32, frost: 0.30, venom: 0.46, lamp: 0.24, gloom: 0.062, hope: 0.058, sneak: 0.075,
    catch: [0.337, 0.355, 0.34, 0.371, 0.412], fanfare: 0.253, cough: 0.345, horn: 0.0739, cheer: 0.0974, chime: 0.305,
    roar: [0.182, 0.25, 0.314, 0.296, 0.218, 0.261, 0.243], grunt: [0.236, 0.208], hey: [0.652, 0.314], huff: 0.295,
    squeak: [0.0363, 0.0377, 0.0482, 0.059], pop: [0.24, 0.249, 0.249, 0.245], sizzle: 0.269, spit: 0.342,
    hide: 0.24, show: 0.236, flash: 0.109, gust: 0.668, tumble: 0.123, flap: 0.434, land: 0.316, takeoff: 0.466, tap: 0.305,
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
    const buf = (name, rate, at, len, skip) => { const s = X.createBufferSource(), b = pot(name); s.buffer = b; s.playbackRate.value = rate; if (LOOPS[name]) { s.loop = true; s.start(T + at, skip === undefined ? Math.random() * b.duration * 0.99 : skip); } else s.start(T + at); return plan(s, at, LOOPS[name] ? len : Math.min(len, b.duration / rate)); };
    const lin = (p, a) => { p.setValueAtTime(a[1], T + a[0]); for (let i = 2; i < a.length; i += 2) p.linearRampToValueAtTime(a[i + 1], T + a[i]); };   // [when, value, when, value ...] in straight lines
    const geo = (p, a) => { p.setValueAtTime(a[1], T + a[0]); for (let i = 2; i < a.length; i += 2) p.exponentialRampToValueAtTime(a[i + 1], T + a[i]); };   // the same for pitches: even steps to the ear
    const strain = new Float32Array(1025); for (let i = 0; i < 1025; i++) strain[i] = Math.tanh((i - 512) / 512 * 2.6) * 0.8;   // (at the top of its voice: loud parts are squeezed, which makes them bright)
    const tint = a => { const n = a.length + 1, re = new Float32Array(n), im = new Float32Array(n); a.forEach((v, i) => { im[i + 1] = v; }); return X.createPeriodicWave(re, im); }, pipe = tint([1, 0.10, 0.045, 0.012]), old = tint([1, 0.55, 0.30, 0.13, 0.06, 0.02]);   // (a whistle, and something round and deep that a small loudspeaker can still show)
    const young = tint(Array.from({ length: 24 }, (x, k) => Math.pow(k + 1, -1.05) * (k % 2 ? 0.9 : 1)));   // (a clear young voice, before it goes through the throat)

    /* -- the way out: a gentle hand that holds loud moments down, then a soft edge no sound can get past -- */
    const all = amp(1), lim = X.createDynamicsCompressor(), after = amp(0.564), edge = X.createWaveShaper(), wet = amp(1), room = X.createConvolver(), back = amp(BACK), run = amp(0);
    { fixed += 3; lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.22; const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.5 ? a : 0.5 + 0.205 * Math.tanh((a - 0.5) / 0.205)); } edge.curve = c; if (bare) all.connect(X.destination); else chain(all, lim, after, edge, X.destination); wet.connect(all); chain(wet, room, back, all); run.connect(all); }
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
      /* NightWing: dark velvet, with a long breath at the end */      [{ k: 0.88, soft: 0.09, fade: 0.45, push: 0.3 }, [[0, 0.32, [112, 140], 'mu', [0.3, 0.7], 0.5], [0.32, 1.25, [155, 218, 224, 205, 168, 118], 'uoaaou', [0.8, 1, 1, 0.8, 0.4], [0.3, 0.3, 0.4, 0.7, 1.4]]]],
      /* SandWing: dry, with a rattle in it */                         [{ k: 0.96, soft: 0.05, fade: 0.28, push: 0.3 }, [[0, 0.32, [140, 185], 'er', [0.5, 0.9], 0.4, 21, 0.92], [0.32, 1.0, [225, 292, 284, 246, 178], 'aaaeea', [1, 1, 0.9, 0.7], [0.3, 0.3, 0.6, 0.9], 21, 0.45]]],
      /* MudWing: broad and warm */                                    [{ k: 0.80, soft: 0.07, fade: 0.32, push: 0.3 }, [[0, 0.3, [78, 98], 'mw', [0.4, 0.8], 0.2, 19, 0.6], [0.3, 1.15, [122, 154, 150, 134, 96], 'oaaaou', [0.9, 1, 1, 0.9, 0.6], [0.2, 0.2, 0.3, 0.5]]]],
      /* RainWing: plays about with it */                              [{ k: 1.12, soft: 0.04, fade: 0.2, push: 0.3 }, [[0, 0.16, [290, 430], 'wu', [0.5, 0.9], 0.2], [0.16, 1.0, [450, 520, 410, 360, 540, 610, 430], 'aeoaaie', [1, 1, 0.85, 0.95, 1, 0.7], [0.15, 0.15, 0.2, 0.4]]]],
      /* SeaWing: like a small whale, with bubbles */                  [{ k: 0.94, soft: 0.08, fade: 0.25, push: 0.3 }, [[0, 0.62, [150, 232, 252, 205], 'uoaao', [0.6, 1, 1, 0.9], [0.3, 0.2]], [0.62, 0.8, [205, 172, 180, 285, 370], 'ouuoei', [0.9, 0.85, 0.9, 0.6], [0.2, 0.3, 0.4], 11, 0.7]]],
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
        const v = say([[2.55, 0.2, [76, 72], 'xv', [1.3, 0.9], 0.2], [2.83, 0.12, [66, 72], 'xe', [0.15, 1], [1.9, 1.1]], [2.95, 0.3, [90, 104, 95], 'eee', [1.15, 1.3, 1.1], [0.6, 0.15]], [3.25, 0.35, [90, 76, 62], 'mmm', [0.9, 0.75, 0.35], 0], [3.86, 0.9, [122, 106, 80, 60, 46], 'vaaoou', [1, 1, 0.7, 0.4, 0.2], [2.4, 1.6, 0.9, 0.8, 0.6]]], { k: 0.6, buzz: 'growl', soft: 0.03, fade: 0.1, push: 0.3 }); v.connect(V.in); echo(v, 0.52, 0.36, 900);
        rush('hiss', 1, 'bandpass', 0.8, [3.85, 1500, 4.05, 700], [3.85, 0, 3.88, 1.7, 3.95, 0.8, 4.16, 0]); thump(old, [3.86, 125, 4.04, 62, 4.56, 40], [3.86, 0, 3.895, 0.8, 4.06, 0.5, 4.56, 0]); const g = amp(0.5); chain(buf('stones', 1, 4.45, 3.2), g, V.in); seal(g);
      }],
      roar: [90, 1, 2, 2, 1.2, n => { const [o, l] = ROARS[n], w = any(0.92, 1.12), v = say(l.map(([t, d, ...x]) => [t * w, d * w, ...x]), Object.assign({ buzz: 'call', free: 0.05 }, o)); v.connect(V.in); echo(v, 0.46, 0.26, 1300); if (n === 6) chain(ring('bell', [24, 31, 36], 0.3, 0.09, 0.035, 1.6), V.in); }],
      grunt: [40, 0, 1, 2, 0, n => {   // they hold their lanterns in their mouths, so nobody can make out a word, and it comes out differently every time. The second one likes to make fun of somebody: "mnyeh mnyeh mnyeh"
        const l = [], me = n ? 130 : 86, mock = n && maybe(0.45), c = mock ? 4 : 4 + Math.floor(any(0, 2.99)); let t = 0; for (let i = 0; i < c; i++) { const end = i === c - 1, d = mock ? (end ? 0.26 : 0.17) : end ? any(0.32, 0.42) : any(0.14, 0.24), f = me * (mock ? 1 : any(0.92, 1.16)); l.push([t, d, mock ? [f * 0.92, f * 1.18, f * (end ? 0.84 : 1.08)] : end ? [f, f * 0.95, f * 0.8] : [f * 0.95, f * 1.06, f * 0.97], mock ? 'mie' : end ? pick(['uom', 'xrm', 'rvm']) : pick(['mrx', 'mvu', 'xrm', 'rum', 'mox', 'mvr']), [0.45, 1, end ? 0.35 : 0.75], i ? 0.03 : 0.15, !mock && maybe(0.35) ? 24 : 0, 0.65]); t += d + (mock || maybe(0.6) ? 0 : any(0.07, 0.2)); }
        say(l, { k: n ? 0.94 : 0.80, buzz: 'growl', soft: 0.04, fade: 0.07, push: 0.3 }).connect(V.in);
      }],
      hey: [70, 0, 2, 2, 0.8, n => {   // "hrrrmph - HM?!"
        say(n ? [[0, 0.09, [140, 150], 'vr', [0.2, 0.8], [1.2, 0.4]], [0.09, 0.2, [150, 176], 'rr', [0.9, 1], 0.1, 27, 0.85], [0.29, 0.1, [176, 160], 'rm', [0.9, 0.3], 0], [0.47, 0.34, [190, 330, 400, 300], 'xvae', [0.6, 1, 1, 0.5], [0.9, 0.2, 0.2, 0.4]]]
          : [[0, 0.11, [98, 106], 'vr', [0.2, 0.8], [1.2, 0.5]], [0.11, 0.33, [106, 118, 136], 'rrr', [0.9, 1, 1], 0.1, 24, 0.85], [0.44, 0.14, [136, 118], 'rm', [0.9, 0.3], 0], [0.58, 0.08, [110, 100], 'mu', [0.2, 0], [0.2, 1.4]], [0.76, 0.28, [168, 236, 330], 'mxe', [0.5, 1, 0.6], [0.5, 0.15, 0.3]]], { k: n ? 0.90 : 0.76, buzz: 'growl', soft: 0.03, fade: 0.05, push: 0.28 }).connect(V.in);
      }],
      huff: [55, 0, 2, 2, 0, () => {   // "hmmf!", then a long breath through floppy lips, then one last "hm."
        say([[0, 0.3, [150, 172, 128, 96], 'vmm', [0.9, 0.8, 0.3], [0.9, 0.2, 0.1]], [0.42, 0.98, [80, 76, 70], 'xuu', 0.03, [0.4, 1.2, 1, 0.5]], [1.52, 0.2, [104, 112, 84], 'mm', [0.7, 0.7, 0.3], [0.4, 0]]], { k: 0.8, buzz: 'growl', soft: 0.04, fade: 0.1 }).connect(V.in);
        const l = [0.5, 0]; for (let t = 0.51, k = 0; k < 10; k++) { l.push(t, 0.04, t + 0.016, 0.95 - k * 0.06, t + 0.045, 0.06); t += 0.054 + k * 0.007; } l.push(1.42, 0); rush('air', 1, 'bandpass', 1.4, [0.5, 460, 1.42, 250], l);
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
      cheer: [200, 2, 1, 1, 0, () => { const F = [fil('lowpass', 620, 12), fil('lowpass', 1250, 16), fil('lowpass', 2600, 10)]; V.own += 3; V.had = V.n; chain(...F, V.in); lin(F[0].frequency, [0, 420, 0.5, 700, 1.3, 520, 2.4, 420]); lin(F[1].frequency, [0, 950, 0.5, 1300, 1.3, 1700, 2.4, 900]); [[0, 0.7, 190, 330, 210], [0.22, 0.9, 260, 420, 300], [0.5, 0.8, 150, 240, 160], [0.75, 0.7, 300, 520, 340], [1.05, 0.95, 220, 380, 200], [1.4, 0.8, 280, 470, 260]].forEach(([t_, d, a, b, c], i) => { const t = t_ + (i ? any(0, 0.16) : 0), s = buf('call', 1, t, d + 0.03), g = amp(0), w = any(0.9, 1.12) / 100; geo(s.playbackRate, [t, a * w, t + d * 0.4, b * w, t + d, c * w]); lin(g.gain, [t, 0, t + 0.09, 0.8, t + d * 0.55, 0.7, t + d, 0]); chain(s, g, F[0]); seal(g); }); }],
      chime: [90, 1, 2, 2, 0, () => { chain(ring('bell', [24, 29, 33], 0, 0.11, 0.3, 1.9), V.in); }],
    };
    const MOST = { catch: 4, roar: 6, grunt: 1, hey: 1, squeak: 3, pop: 3 }, TRIBES = ['sky', 'night', 'sand', 'mud', 'rain', 'sea', 'ice'];   // (the highest n each of them knows. A roar without a number is the player's own)
    const last = {}, bulk = {}; let aside = 0;   // (aside: until when the wind steps back, so that something important can be heard)
    function play(name, o) {
      const b = BOOK[name]; if (!b || menu.length) return false; o = o || {}; const t = X.currentTime, [far, big, rank, most, quiet, make] = b, level = bare ? 1 : LEVEL[name], n = clamp(Math.round(name === 'roar' && o.n === undefined && SPK.fly ? TRIBES.indexOf(SPK.fly.s.tribe) : +o.n) || 0, 0, MOST[name] || 0); if (t - (last[name] === undefined ? -9 : last[name]) < 0.045) return false;   // (twice in the same moment is once)
      tidy(t); let same = 0, old = null; for (const v of voices) if (v.name === name && !v.going) { same++; if (!old || v.end < old.end) old = v; } if (same >= most) { if (!rank) return false; end(old, t, 0.03); }
      const need = bulk[name] || 12, full = () => nodes(true) + need > FULL, worth = v => (v.rank === 3 && t > v.keep ? 1 : v.rank); if (full()) { if (!rank) return false; for (let g = 0; g < 9 && full(); g++) { let w = null; for (const v of voices) if (!v.going && worth(v) < 3 && worth(v) <= rank && (!w || worth(v) < worth(w) || (worth(v) === worth(w) && v.born < w.born))) w = v; if (!w) break; end(w, t, 0.022); } if (full() && (rank < 2 || (rank < 3 && nodes(true) + need > FULL + 18))) return false; }   // (too much at once: the least important and the oldest make room. A big moment is safe until its main part is over)
      last[name] = t; T = t + 0.012; const c = SPK.cam, d = o.at && c ? Math.hypot(o.at[0] - c[0], o.at[1] - c[1], o.at[2] - c[2]) : 0, v = open(name, (typeof level === 'number' ? level : level[n]) * (o.loud === undefined ? 1 : clamp(+o.loud || 0, 0, 2)), far, rank, big || d > 70 ? wet : all, o.at, big > 1 || d > 130);   // (from far away one hears the hills more than the thing itself)
      v.keep = t + quiet; try { make(n); } finally { close(v); } let peak = 0; for (const a of v.sets) { let k = v.own; for (const c of v.sets) if (a.a >= c.a && a.a < c.z) k += c.n; peak = Math.max(peak, k); } bulk[name] = peak; if (quiet) { aside = Math.max(aside, t + quiet); alive(t, false); } return true;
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
      const t = X.currentTime, dt = clamp(+o.dt || 0, 0, 0.1), still = !!o.still; if (!air) blow(); clock += dt; if (t >= nextRun) { alive(t, still); if (unmade.length) pot(unmade.pop()); if (bus) bus.gain.setTargetAtTime(t < aside ? 0.12 : still ? 0.35 : 1, t, t < aside ? 0.15 : 0.9); }
      effort += (clamp(+o.effort || 0, 0, 1) - effort) * (1 - Math.exp(-7 * dt)); const hush = 1 - 0.6 * clamp(+o.hide || 0, 0, 1);
      if (t >= nextWing && (effort > 0.012 || blowing)) {   // the wings push the air down while beat goes from 0 to a half; on the way up they only slip through it
        nextWing = t + 0.03; const b = ((+o.beat || 0) + 0.08) % 1, w = Math.sin(TAU * b); if (b < before) strong = any(0.85, 1.15); before = b; blowing = effort > 0.012;   // (gliding: nothing to do)
        air.wing[1].setTargetAtTime(LEVEL.wing * effort * hush * (w > 0 ? strong * w * (0.4 + 0.6 * w) : -0.16 * w), t, 0.035); air.wing[0].setTargetAtTime(w > 0 ? 150 + 260 * w * (0.55 + 0.45 * effort) : 360, t, 0.045);
      }
      if (t >= nextWind) {   // faster and higher: louder, brighter and thinner. Never quite even
        nextWind = t + 0.1; const v = clamp((+o.speed || 0) / 34, 0, 1), h = clamp(+o.high || 0, 0, 1), c = clock, gust = 1 + 0.20 * Math.sin(c * 0.83) + 0.14 * Math.sin(c * 1.91 + 1) + 0.09 * Math.sin(c * 3.7 + 2), k = Math.pow(v, 0.8) * (0.85 + 0.3 * h) * gust * (0.5 + 0.5 * hush);
        air.body[1].setTargetAtTime(LEVEL.wind * (0.05 + k), t, 0.16); air.body[0].setTargetAtTime(230 + 520 * v * gust + 130 * h, t, 0.16); air.thin[1].setTargetAtTime(LEVEL.thin * k * (0.35 + 0.65 * h), t, 0.2); air.thin[0].setTargetAtTime((430 + 430 * v + 200 * h) * (0.86 + 0.14 * gust), t, 0.25);
      }
      breathe(still || !BREATHS[o.breath] ? null : o.breath, t); burn(still ? 0 : clamp(+o.flame || 0, 0, 1), t); if (tune && !still && t >= nextNote - 0.06 && t > aside - 0.5) { due = Math.max(nextNote, t + 0.02); nextNote = due + MOODS[tune](); }   // (asked for a little early, so that it comes on time even when pictures stutter)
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
    return { X, all, play, step, mood, stop, nodes, voices, tune: () => tune, loud: v => { all.gain.cancelScheduledValues(X.currentTime); all.gain.setTargetAtTime(v ? 1 : 0, X.currentTime, 0.03); }, names: Object.keys(BOOK), LEVEL };
  }

  /* ---------- the page's own instrument. It is made inside a tap, and mended when Safari takes it away (a call, a locked screen, another app) ---------- */
  let X = null, R = null, on = true, begun = false, want = '', asked = 0, tries = 0, lastTry = 0, made = 0, lastMade = 0, woke = 0, frozen = 0, seen = -1; const later = [], no = () => {};
  function drop() { const x = X; X = R = null; try { x.onstatechange = null; const p = x.close && x.close(); if (p && p.catch) p.catch(no); } catch (e) { /* it was gone already */ } }
  function build() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C || made > 6) return; made++; lastMade = now(); asked = tries = lastTry = frozen = 0; seen = -1;   // (a browser without sound, or one that never gives any: the game goes on in silence)
    try { X = new C(); R = rig(X); R.loud(on); X.onstatechange = started; const s = X.createBufferSource(); s.buffer = X.createBuffer(1, 1, 22050); s.connect(X.destination); s.start(0); } catch (e) { if (X) drop(); X = R = null; }
  }
  /* it runs: play what was asked for in the last half second (the very tap that woke it, for example) */
  function started() { if (!X || X.state !== 'running') return; asked = tries = made = 0; if (!menu.length) for (const [n, o, t] of later.splice(0)) if (now() - t < 500) play(n, o); }
  function wake() { begun = true; woke = now(); if (on) ask(true); }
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
    if (!R || !on || menu.length || !o || X.state !== 'running') return; const c = X.currentTime; if (c === seen) { frozen += +o.dt || 0.016; return; } seen = c; frozen = 0;   // (the clock moves in small steps: nothing new to do in between)
    try { if (want !== R.tune() && !o.still) R.mood(want); R.step(o); } catch (e) { /* the same here */ }
  }
  /* silence at once. From a menu the background only comes back when mood() is called again; but when the page was merely out of sight (another app, a locked screen), it comes back by itself with the next pictures */
  function stop() { later.length = 0; if (typeof document === 'undefined' || !document.hidden) want = ''; try { if (R) R.stop(); } catch (e) { /* and here */ } }
  SPK.sound = {
    get on() { return on; }, set on(v) { v = !!v; if (v === on) return; on = v; if (R) try { R.loud(v); } catch (e) { /* silent anyway */ } if (v && begun) wake(); },
    wake, play, step, stop, mood(name) { want = name || ''; },
    when: { catch: 0.28, cough: 3.87, fanfare: 1.8 },   // (seconds from play() to the moment itself: the flame leaps up, the mountain coughs, the band has reached its last long note)
    stats: { get nodes() { return R ? R.nodes() : 0; }, get voices() { return R ? R.voices.map(v => v.name) : []; }, get state() { return X ? X.state : 'none'; }, get ready() { return !menu.length; }, get cooked() { return cooked; }, get rig() { return R; } },
    rig, cook, larder,
  };
  const simmer = () => { if (cook(2.5)) started(); else setTimeout(simmer, 12); }; setTimeout(simmer, 50);
  const again = tap => { if (begun && on && X && (X.state !== 'running' || frozen > 1)) ask(tap); };   // (after a call the next touch anywhere brings the sound back, whatever it was meant for)
  if (typeof document !== 'undefined') { for (const n of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(n, () => again(true), { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(false); }); }
})();
