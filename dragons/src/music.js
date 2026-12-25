/* ===== Music. One tune of eight notes (seven lamps, and home) in many clothes: our own score, played by an orchestra. The files lie beside the page in
   audio/ and are only fetched when they are needed. Without them (no internet, no permission, no file) the game goes on with the quiet notes of sound.js.
   Old iPads have little memory: never more than two files are unpacked at the same time, and what has faded away is forgotten ===== */
(function () {
  'use strict';
  const SPK = window.SPK, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), now = () => performance.now() / 1000;
  /* where the music is in the files, in seconds. go: goes round and round between these two places without a seam. from: the first time it begins here (an introduction that runs into the round).
     once: played from here to there and not again; vol: how loud (all files are equally loud); hit: the great moment in it; then: what follows by itself. next: made ready while this one plays.
     great: the piece that music.hit() starts right in its great moment. bar: the length of a bar; more: the same music with the whole orchestra, taken up at a bar line (every `turn` bars) and at the beginning of one of its phrases (every `enter` bars) */
  const FILES = { flight: 'flight2.mp3', lamps: 'lamps1.mp3', sneak: 'sneak1.mp3', deep: 'deep1.mp3', battle: 'battle3.mp3', friends: 'friends2.mp3', storm: 'storm1.mp3', cave: 'cave1.mp3', heart: 'heart2.mp3', end: 'end1.mp3' };
  const PIECES = {
    title: { file: 'flight', from: 0, go: [4.496, 52.5015] },
    bay: { file: 'flight', go: [4.496, 52.5015], bar: 1.2, turn: 2, enter: 8, more: 'soar' },
    soar: { file: 'flight', go: [53.9515, 111.5768], bar: 1.2, turn: 4, enter: 16, more: 'bay' },
    lamps: { file: 'lamps', from: 0, go: [4.9649, 56.3598] },
    sneak: { file: 'sneak', from: 0, go: [20.24, 69.32], vol: 1.1 },
    deep: { file: 'deep', from: 0, go: [7.4079, 105.8139], vol: 1.1 },
    battle: { file: 'battle', from: 0, go: [6.525, 70.645], next: 'friends' },
    friends: { file: 'friends', from: 0, go: [2.0, 50.83] },
    storm: { file: 'storm', from: 0, go: [5.9798, 67.5236], vol: 1.15 },
    cave: { file: 'cave', from: 0, go: [10.84, 54.66], next: 'heart', vol: 1.3 },
    heart: { file: 'heart', from: 0, go: [20.4, 28.8], great: 'blaze' },   // (it gathers, and then it waits on one long chord, wave after wave, until the story says: now)
    blaze: { file: 'heart', once: [29.65, 95.324], hit: 1.10, then: 'bay', as: 'heart', vol: 1.35 },
    end: { file: 'end', once: [0, 112.75], then: 'bay', vol: 1.15 },
  };
  const WORDS = { blaze: 0.28, end: 0.35 };   // (how far a piece steps back under words: the two loudest ones further than the others)
  const LEVEL = 0.5, MOODS = { gloom: 'lamps', sneak: 'sneak', hope: 'bay' }, INSTEAD = { title: 'hope', bay: 'hope', lamps: 'gloom', sneak: 'sneak', deep: 'hope', friends: 'hope', storm: 'gloom', cave: 'gloom', heart: 'gloom', blaze: 'hope', end: 'hope' }, RATE = (navigator.hardwareConcurrency || 4) < 4 ? 24000 : 32000;   // (unpacked at 32000 numbers a second a minute of music takes 15 MB)

  /* ---------- the files: fetched, unpacked, forgotten ---------- */
  const store = {}, packed = [];   // (store: what is unpacked or on its way. packed: the last few files as they came, small)
  const fetched = name => { const k = packed.find(p => p[0] === name); if (k) return Promise.resolve(k[1]); return Promise.resolve(fetch('audio/' + FILES[name])).then(r => { if (!r.ok || /text\/html/.test(r.headers.get('Content-Type') || '')) throw new Error('no file'); return r.arrayBuffer(); }).then(b => { packed.push([name, b]); if (packed.length > 3) packed.shift(); return b; }); };
  /* unpacks without needing the running instrument, and at a rate of our own: that saves a third of the memory */
  let desk = null; function unpack(bytes) { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!desk) { try { desk = new C(2, 1, RATE); } catch (e) { desk = new C(2, 1, 44100); } } return new Promise((ok, bad) => { const p = desk.decodeAudioData(bytes.slice(0), ok, bad); if (p && p.then) p.then(ok, bad); }); }
  function need(name) {   // -> the unpacked file, or null while it is not there (yet)
    const f = store[name]; if (f && f.buf) return f.buf; if (f && (f.busy || now() < f.again)) return null; if (typeof fetch !== 'function' || !FILES[name]) return null;
    let n = 0; for (const k in store) if (k !== name && !wanted(k) && !store[k].busy) delete store[k]; for (const k in store) if (k !== name && (store[k].buf || store[k].busy > 1)) n++; if (n > 1) { if (X) hurry(); return null; }   // (room first: only what is sounding stays, and there is never a third)
    const o = store[name] = { buf: null, busy: 1, again: 0, tries: f ? f.tries + 1 : 1 }; let p; try { p = fetched(name).then(b => { if (!wanted(name)) return null; o.busy = 2; return unpack(b); }); } catch (e) { p = Promise.reject(e); }
    p.then(b => { o.buf = b; o.busy = 0; o.tries = 0; if (!b || !wanted(name)) delete store[name]; }, () => { o.busy = 0; o.again = now() + Math.min(600, 15 * o.tries * o.tries); }); return null;   // (not there: asked for again after a while, and then ever more rarely)
  }
  const fileOf = name => (PIECES[name] ? PIECES[name].file : ''), ahead = () => fileOf(soon) || (PIECES[want] ? fileOf(PIECES[want].next) : '');
  const wanted = file => fileOf(want) === file || ahead() === file || decks.some(d => d.file === file);
  const missing = name => { const f = store[fileOf(name)]; return !PIECES[name] || !!(f && !f.buf && !f.busy); };

  /* ---------- the decks: one that plays, and those that fade away ---------- */
  let want = '', asked = false, soon = '', bus = null, X = null, decks = [], hitAt = 0, resting = false, pausing = false, keep = null, on = true, watch = 0, low = 0, depth = 0.35, cross = 2.6, since = 0, great = -99;
  let big = false, full = null, lively = 0, turned = 0, still = false; const mark = {}, shown = () => (PIECES[want] && PIECES[want].as) || want;   // (big: the whole orchestra is wanted; mark: where a piece goes on when it is taken up again)
  /* the instrument is shared with sound.js; when Safari took it away and a new one was made, everything is built again */
  function wire() { const s = SPK.sound && SPK.sound.share ? SPK.sound.share(true) : null; if (!s) return false; if (s.X !== X) { if (decks.length && !keep) keep = where(); decks = []; X = s.X; bus = X.createGain(); bus.gain.value = 0; bus.connect(s.out); watch = 0; low = 0; } return true; }
  const head = p => (p.go && p.from !== undefined ? p.go[0] - p.from : 0), where = () => { const d = decks[decks.length - 1]; return d && !d.gone ? { name: d.name, at: Math.max(0, d.pos() - d.intro + head(PIECES[d.name])) } : null; };
  function start(name, buf, at, fade, when) {   // at: seconds into the piece. when: at which moment of the instrument's clock
    const p = PIECES[name], t = when || X.currentTime + 0.02, out = X.createGain(), s = X.createBufferSource(), r = p.go || p.once, intro = head(p), len = r[1] - r[0], d = { name, file: p.file, src: s, out, gone: 0, over: 0, t, at, intro };
    s.buffer = buf; if (p.go) { s.loop = true; s.loopStart = r[0]; s.loopEnd = r[1]; } s.connect(out); out.connect(bus); d.pos = () => Math.max(0, X.currentTime - d.t) + d.at;
    s.start(t, p.go ? (at < intro ? p.from + at : r[0] + (at - intro) % len) : r[0] + Math.min(at, len)); if (!p.go) { d.over = t + len - at; s.stop(d.over + 0.05); }
    out.gain.value = 0; out.gain.setValueAtTime(0, X.currentTime); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(p.vol || 1, t + Math.max(fade, 0.012)); decks.push(d); return d;
  }
  function away(d, secs, when) { if (d.gone) return; const t = when || X.currentTime, g = d.out.gain, v = X.currentTime < d.t ? 0 : g.value; const top = (PIECES[d.name] || {}).vol || 1; g.cancelScheduledValues(X.currentTime); g.setValueAtTime(when && v > top * 0.9 ? top : v, X.currentTime); g.setTargetAtTime(0, t, secs / 3.5); d.gone = t + secs * 1.6; try { d.src.stop(d.gone); } catch (e) { /* it has ended already */ } }
  const hurry = () => { const T = X.currentTime; for (const d of decks) if (d.gone > T + 0.5) { d.out.gain.cancelScheduledValues(T); d.out.gain.setTargetAtTime(0, T, 0.1); d.gone = T + 0.5; } };   // (too much at once: what is fading makes haste)
  function sweep(t) { for (let i = decks.length - 1; i >= 0; i--) { const d = decks[i]; if (d.gone ? t < d.gone : !d.over || t < d.over + 0.3) continue; d.out.disconnect(); try { d.src.buffer = null; } catch (e) { /* some do not let go before they are tidied up */ } decks.splice(i, 1); } for (const f in store) if (!wanted(f) && !store[f].busy) delete store[f]; }

  /* two iPads side by side on one sofa (a switch in the grown-ups' corner, book.opt.sofa): everything would be heard twice, a little apart. So the music comes from one of them only, from the one that opened the room */
  let other = false; const beside = () => { const two = SPK.two, o = SPK.book && SPK.book.opt; return !!(o && o.sofa && two && two.on && !two.host); };
  /* once a picture: brings about what is wanted */
  function bring(dt) {
    if (!want) auto(); feel(dt); { const b = beside(); if (b !== other) { other = b; if (b) music.rest(true); else resting = false; } } if (!on || other) return; if (!wire()) { if (want === 'title' && !X) need('flight'); return; }   // (the first piece gets ready before the first tap, so that the music begins with it)
    const T = X.currentTime, d = decks[decks.length - 1], playing = d && !d.gone ? d : null; resting = pausing = false;
    if (decks.length > 1) sweep(T); if (T >= watch) { watch = T + 0.8; const g = bus.gain; g.cancelScheduledValues(T); g.setTargetAtTime(T < low ? LEVEL * depth : LEVEL, T, T < low ? 0.12 : 0.45); g.setTargetAtTime(0, T + 25, 1.5); sweep(T); if (ahead() && decks.length < 2 && playing) need(ahead()); }   // (nobody calls any more: it fades by itself)
    if (playing && playing.over && T > playing.over - 0.05) { const n = PIECES[playing.name].then || ''; if (want === playing.name) { want = n; asked = asked && !!n; } playing.gone = playing.over + 0.4; return; }
    const name = want === 'bay' && big ? 'soar' : want, p = PIECES[name]; if (playing && playing.name === name) return; if (!p) { if (playing) away(playing, Math.min(2.2, cross)); return; }   // (a piece that is not there: silence is better than the wrong one)
    const buf = need(p.file); if (!buf) { if (playing && (missing(name) || now() - since > 5)) away(playing, 2.2); return; }
    if (playing && !hitAt && playing.file === p.file) {
      const q = PIECES[playing.name]; if (q.go && p.go && q.go[0] === p.go[0]) { playing.name = name; return; }   // (the title and free flight are the same music: it simply goes on)
      if (q.more === name) { const u = playing.pos() - playing.intro, step = q.turn * q.bar, t = T + Math.ceil((u + 0.2) / step) * step - u, h = q.enter * q.bar; mark[playing.name] = Math.ceil((u + t - T - 0.1) / h) * h % (q.go[1] - q.go[0]); const m = mark[name] || 0; start(name, buf, m > p.go[1] - p.go[0] - 2 ? 0 : m, 0.05, t); away(playing, name === 'soar' ? 0.5 : 1.1, t); return; }
    }
    if (!hitAt && depth < 0.2 && T < low - 0.6) { if (playing) away(playing, 1.4); pausing = true; return; }   // (the little band of the fanfare plays first; then it is the orchestra's turn)
    const last = keep && keep.name === name ? keep.at : 0; keep = null; const at = hitAt ? (p.hit || 0) + Math.max(0, now() - hitAt) : last; if (decks.length > 1) hurry(); for (const o of decks) away(o, hitAt ? 0.35 : cross); start(name, buf, at, hitAt ? 0.012 : !at && p.from !== undefined ? 0.2 : playing ? cross * 0.6 : 1); hitAt = 0;
  }
  /* the few or the whole orchestra: asked for by the story, or felt from how you fly (fast, or high) */
  function feel(dt) {
    const S = SPK.fly && SPK.fly.s; if (S) { const v = S.mode === 'stand' ? 0 : clamp((S.speed - 13) / 11, 0, 1) + clamp((S.y - 95) / 90, 0, 0.45); lively += (v - lively) * (1 - Math.exp(-0.55 * dt)); }
    turned += dt; const b = want !== 'bay' ? false : full !== null ? full > 0.5 : big ? lively > 0.3 : lively > 0.55; if (b !== big && (want !== 'bay' || turned > (big ? 10 : 5))) { big = b; turned = 0; }   // (it does not change its mind every moment)
  }
  function auto() { const s = window.FLYTEST && FLYTEST.state, n = s === 'title' || s === 'room' || s === 'book' ? 'title' : s === 'fly' && !asked && SPK.story && !SPK.story.on ? 'bay' : ''; if (n) { want = n; asked = false; since = now(); } }

  const music = SPK.music = {
    now: '',
    get on() { return on; }, set on(v) { v = !!v; if (v === on) return; on = v; if (!v) music.rest(true); else { resting = false; music.wake(); } },
    wake() { if (SPK.sound && SPK.sound.wake) SPK.sound.wake(); },
    /* another piece: the old one fades while the new one comes. secs: how slowly */
    play(name, secs) { name = name || ''; asked = true; soon = (!name && PIECES[want] && PIECES[want].great) || ''; /* (a silence before a great moment: its file stays ready) */ if (name === want && !hitAt) return; if (SPK.sound && SPK.sound.ahead) SPK.sound.ahead(name); if (PIECES[name] && PIECES[name].great) { const g = PIECES[name].great; if (want === g) return; if (!want && still) name = g; } still = !name; want = name; since = now(); cross = secs || 2.6; hitAt = 0; keep = null; full = null; music.now = shown(); },   // (asked for right after a silence, the heart is burning already: somebody has skipped the film in which that happens)
    /* the great moment of a piece, exactly now */
    hit(name) { asked = true; still = false; const d = decks[decks.length - 1]; name = (PIECES[name] && PIECES[name].great) || name; want = name; since = hitAt = great = now(); keep = null; low = 0; music.now = shown(); if (d && d.name === name) d.name = ''; try { bring(0); } catch (e) { /* silence, then */ } },
    /* fetched and unpacked ahead of time, so that it can begin at once */
    prepare(name) { soon = PIECES[name] ? name : ''; watch = 0; },
    /* a chapter is about to begin behind the curtain: the piece it begins with is fetched meanwhile */
    soon(n) { const p = { 1: 'lamps', 2: 'sneak', 3: 'bay', 4: 'battle', 5: 'storm', 6: 'cave' }[n]; if (p) music.prepare(p); },
    /* free flight with the whole orchestra (1) or the few (0); null: as you fly */
    full(v) { full = v === null || v === undefined ? null : clamp(+v || 0, 0, 1); },
    /* quieter for a while: somebody speaks, or something big happens */
    duck(secs, to) { if (to === undefined && SPK.sound && SPK.sound.hold) SPK.sound.hold(+secs || 2, 0.38); if (!X || (to !== undefined && now() - great < 5)) return; const T = X.currentTime, k = to === undefined ? WORDS[want] || 0.42 : clamp(+to || 0, 0, 1); depth = T < low ? Math.min(depth, k) : k; low = Math.max(low, T + (+secs || 2)); watch = 0; },   // (only words may talk into the great moment)
    step(dt) { try { bring(dt || 0.016); } catch (e) { /* music must never stop the game */ } music.now = shown(); },
    /* a mood of sound.js: followed as long as nobody asked for a certain piece */
    hint(m) { if (asked) return; const n = MOODS[m] || ''; if (n === want) return; want = n; since = now(); cross = 2.6; hitAt = 0; keep = null; },
    /* silence at once; it goes on where it was with the next picture (a menu, another app) */
    rest(drop) { resting = true; pausing = false; try { if (X && decks.length) { keep = keep || where(); for (const d of decks) away(d, 0.12); } } catch (e) { /* it is silent anyway */ } if (drop) for (const f in store) if (!store[f].busy) delete store[f]; },
    stop() { want = ''; asked = still = false; soon = ''; full = null; hitAt = 0; music.rest(); keep = null; music.now = ''; },
    /* seconds since the great moment was struck */
    get struck() { return now() - great; },
    /* is music to be heard just now? (then the quiet notes of sound.js keep still) */
    get other() { return other; }, get sounding() { const d = decks[decks.length - 1]; return other || on && !resting && (pausing || (!!d && !d.gone)); },
    /* the quiet notes of sound.js that suit the piece that cannot be played (no file, no internet) */
    get instead() { return on && !other && want && missing(want) ? INSTEAD[want] || '' : ''; },
    /* where the present piece is: seconds since it began, or since its great moment (less than nothing: it is still to come) */
    get time() { const d = decks[decks.length - 1]; if (!d || d.gone) return 0; return d.pos() - (PIECES[d.name] && PIECES[d.name].hit || 0); },
    PIECES, FILES, get stats() { let mb = 0; for (const f in store) if (store[f].buf) mb += store[f].buf.length * store[f].buf.numberOfChannels * 4 / 1e6; return { want, decks: decks.map(d => d.name + (d.gone ? ' fading' : '')), files: Object.keys(store).map(f => f + (store[f].buf ? '' : store[f].busy ? ' coming' : ' not there')), mb: +mb.toFixed(1), big, lively: +lively.toFixed(2) }; },
  };
})();
