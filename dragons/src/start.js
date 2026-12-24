/* ===== Starting up, drawing each picture, the controls and the speed check ===== */
(function () {
  'use strict';
  const SPK = window.SPK, fly = SPK.fly, land = SPK.land, story = SPK.story, sound = SPK.sound, two = SPK.two, $ = id => document.getElementById(id), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TRIBES = [['mud', 'MudWing', '#8a5426', '#d98f2b'], ['sand', 'SandWing', '#ecd48f', '#c99a3d'], ['sky', 'SkyWing', '#d8321c', '#ff9a24'], ['sea', 'SeaWing', '#1767a8', '#2fd0c8'], ['rain', 'RainWing', '#23b7b0', '#d94fd0'], ['ice', 'IceWing', '#eaf6ff', '#8cc3e8'], ['night', 'NightWing', '#2a1a4e', '#7a48c8']];
  /* how sharp and how full the picture is. scale: dots drawn for each point of the screen (the game itself uses 1 on iPads) */
  const LEVELS = [
    { name: 'Light', scale: 0.75, samples: 4, shadow: 1024, trees: 300, near: 38, grass: 0, detail: 1.1 },
    { name: 'Medium', scale: 1, samples: 4, shadow: 2048, trees: 410, near: 52, grass: 0.6, detail: 1.35 },
    { name: 'Sharp', scale: 1.5, samples: 2, shadow: 2048, trees: 470, near: 62, grass: 1, detail: 1.35 },
    { name: 'Sharpest', scale: 2, samples: 2, shadow: 2048, trees: 470, near: 62, grass: 1, detail: 1.5 },
  ];
  const T = window.FLYTEST = { state: 'load', LEVELS, log: [], shot: 0 }, view = $('view'); let level = 1, last = 0, lost = false, pace = 16;
  const box = { w: 0, h: 0, nw: 0, nh: 0, since: 0 }, cssW = () => box.w, cssH = () => box.h;
  /* the size of the page: only believed once it has stood still for a moment, because an iPad reports odd sizes while it turns */
  function measure(now) { const w = Math.max(1, view.clientWidth || window.innerWidth), h = Math.max(1, view.clientHeight || window.innerHeight); if (!box.w) { box.w = w; box.h = h; } if (w === box.w && h === box.h) { box.since = 0; return true; } if (w !== box.nw || h !== box.nh || !box.since) { box.nw = w; box.nh = h; box.since = now; } if (now - box.since < 320) return false; box.w = w; box.h = h; box.since = 0; settle(); if (T.state === 'check' && !lost) startCheck(); return true; }
  const settle = () => { gaps.length = 0; sum = 0; skip = 12; };   // (forget the last pictures' times: they were not normal ones)
  function setLevel(n) { level = clamp(n, 0, LEVELS.length - 1); SPK.Q = LEVELS[level]; }
  setLevel((navigator.hardwareConcurrency || 4) > 7 ? 2 : 1);   // (8 cores or more: probably an M chip, so a sharper first guess. How fast it really runs decides soon after)

  /* ---------- one picture ---------- */
  /* the canvas keeps one size (some browsers show a black picture for a moment when it changes); only the picture drawn inside it gets sharper or plainer */
  const most = () => Math.min(Math.max(1, Math.min(window.devicePixelRatio || 1, 2)), Math.sqrt(4.4e6 / (cssW() * cssH()))), inner = [2, 2];
  function size() { const k = T.view || most(), w = Math.max(2, Math.round(cssW() * k)), h = Math.max(2, Math.round(cssH() * k)), q = T.scale || Math.min(SPK.Q.scale, most()); if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } inner[0] = Math.max(2, Math.round(cssW() * q)); inner[1] = Math.max(2, Math.round(cssH() * q)); }
  /* is any part of a dragon (a ball of 8 blocks round its middle) in the picture? */
  function inView(q) { const m = SPK.vp, x = q.x - SPK.cam[0], y = q.y + 1.9 - SPK.cam[1], z = q.z - SPK.cam[2], r = 8.5 * (q.scale || 1), w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < -r) return false; const a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13]; return Math.abs(a) < w + r * (kx + 1) && Math.abs(b) < w + r * (ky + 1); } let kx = 2, ky = 2;
  let reach = 38, spread = 38; const me = SPK.me = SPK.dragon.make({ tribe: 'sky' }), herd = SPK.herd = [me];   // (every dragon in the picture; you are the first)
  function picture(dt) {
    size(); SPK.time += dt; const [w, h] = inner, S = fly.s, cut = fly.cam.snap, c = fly.look(dt, w / h), ground = fly.floor(S.x, S.z), high = S.y - ground; SPK.look(c.pos, c.at, c.fov, w / h, c.roll); ky = 1 / Math.tan(c.fov * Math.PI / 360); kx = ky / (w / h);
    me.tribe = S.tribe; me.pose = fly.shape(); if (story.crowded()) story.crowdStep(dt); land.update();
    const need = high > 62 ? 122 : high > 34 ? 82 : high > 14 ? 56 : 38; if (need > reach || need < reach * 0.6 || (need < reach && high < (need === 82 ? 58 : need === 56 ? 31 : 12))) reach = need; spread = cut || c.snap ? reach : spread + clamp(reach - spread, -45 * dt, 45 * dt); SPK.reach = SPK.Q.noShadow ? 0 : spread;   // (the higher you are, the wider the shadows are spread; little by little, or they would blink)
    const f = S.mode === 'stand' ? 0 : 9; SPK.casters = SPK.Q.noShadow ? [] : casters; SPK.shadowAim([S.x - Math.sin(S.yaw) * f, S.y, S.z - Math.cos(S.yaw) * f], spread, SPK.Q.shadow); land.gather(fly.floor(c.pos[0], c.pos[2]));
    for (const d of herd) { d.seen = d.shown && inView(d.pose); d.casts = d.shown && Math.hypot(d.pose.x - S.x, d.pose.y - S.y, d.pose.z - S.z) < SPK.reach + 14; if (d.seen || d.casts) SPK.dragon.ready(d); } SPK.things.ready(dt); SPK.fx.ready(dt);
    SPK.wipe(); SPK.shadowPass(SPK.Q.shadow);   // (from here on nothing more is handed over, only drawn)
    SPK.begin(w, h, SPK.noSmooth ? 0 : SPK.Q.samples); gl.clearColor(0.35, 0.55, 0.75, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const d of herd) if (d.seen && d.hide < 0.02) SPK.dragon.draw(d); SPK.things.draw(); land.solid(); SPK.drawSky(); land.clear(); for (const d of herd) if (d.seen && d.hide >= 0.02) SPK.dragon.drawHidden(d); SPK.fx.draw(); SPK.end(); T.shot++;
  }
  /* what throws a shadow: the land, the dragons near enough to matter, and the things standing about */
  const casters = [() => land.shadows(), () => { for (const d of herd) if (d.casts) SPK.dragon.draw(d); }, () => SPK.things.draw()];
  const wait = SPK.finished;

  /* ---------- counting pictures ---------- */
  const gaps = []; let shown = 0, sum = 0, skip = 0; const flights = [];   // (flights: for each 10 seconds of free flying, pictures a second and the level)
  let ten = { n: 0, t: 0 }, sinceStep = 0, calm = 0;
  function count(ms) {
    if (ms > 2000) return; if (skip > 0) { skip--; return; } gaps.push(ms); sum += ms; if (gaps.length > 45) sum -= gaps.shift(); if (performance.now() - shown > 350 && sum > 0) { shown = performance.now(); $('speed').firstChild.textContent = Math.round(1000 * gaps.length / sum); }
    if (T.state !== 'fly') return; ten.n++; ten.t += ms; if (ten.t >= 10000) { flights.push([Math.round(1000 * ten.n / ten.t), level]); ten = { n: 0, t: 0 }; }
    if (!T.fixed) tune(ms);
  }
  /* sharper when there is room, plainer when it stutters. Nothing extra is ever drawn for this in free flight, so it cannot be felt: a sharper picture is
     simply tried for a moment, and taken back at once if the pictures come slower. What did not work twice is not tried again */
  let cap30 = false, nextUp = 7000, trial = 0, probe = null; const fails = LEVELS.map(() => 0);   // (cap30: the iPad itself allows only 30 a second)
  function change(n, wait) { setLevel(n); sinceStep = calm = 0; nextUp = wait; settle(); }
  function tune(ms) {
    sinceStep += ms; if (probe || gaps.length < 40) return; const s = gaps.slice().sort((a, b) => a - b), n = s.length, fps = 1000 * (n - 2) / (sum - s[n - 1] - s[n - 2]), even = s[4] > 28 && s[n - 5] < 39; if (fps > 40) cap30 = false; const slow = cap30 ? 25 : 46;   // (the two longest gaps are left out: one hiccup says nothing. even: a steady 30 a second)
    if (trial) { const before = trial; trial = 0; if (fps < before * 0.96) { fails[level]++; change(level - 1, 45000); return; } }   // (against how it was just before, not against 60: some iPads stay a little under 60 whatever they draw)
    if (sinceStep < 2500) return;
    if (fps < slow) { calm = 0; if (!cap30 && even) { probe = []; return; } if (level > 0) { fails[level]++; change(level - 1, 45000); } else sinceStep = 0; return; }
    calm += ms; if (cap30 || calm < nextUp || fps < 50 || level > 2 || fails[level + 1] > 1 || LEVELS[level + 1].scale > most() + 0.25) return; trial = fps; change(level + 1, 7000);
  }
  /* 30 a second can mean "too heavy" or "held back to save battery". For six ordinary pictures the script waits for the chip to finish: that tells which */
  function probed(took) { probe.push(took); if (probe.length < 6) return; const c = mid(probe); probe = null; if (c < 12) { cap30 = true; sinceStep = calm = 0; } else if (level > 0) { fails[level]++; change(level - 1, 45000); } else sinceStep = -20000; }
  /* how long one picture takes, script and graphics together, with the chip kept busy: a run of pictures, minus what a run of one costs */
  let dead = false, own = 0;   // (dead: the chip did not colour a dot when asked to. own: the page's own share of the last run, for each picture: when this is most of it, the script is what holds the iPad back, not the graphics)
  function burst(k, move) { const a = performance.now(); let mine = 0; for (let i = 0; i < k; i++) { if (move) move(i); const b = performance.now(); picture(1 / 60); mine += performance.now() - b; } own = mine / k; if (!wait()) dead = true; return performance.now() - a; }
  function cost(tries, move) { const one = burst(1, move), k = clamp(Math.round(180 / Math.max(one, 4)), 2, 8), all = [], mine = [], single = [one]; for (let i = 0; i < tries; i++) { const many = burst(k, move); mine.push(own); const s = burst(1, move); single.push(s); all.push((many - s) / (k - 1)); } last = 0; skip = 3; return [mid(all), mid(mine), mid(single)].map(x => +x.toFixed(1)); }   // [in a row, the script's share, one at a time with nothing else going on]

  /* ---------- the loop ---------- */
  let rested = 0;
  function tick(now) {
    requestAnimationFrame(tick); const real = last > 0, ms = real ? now - last : 16; last = now; measure(now); if (lost || document.hidden || T.state === 'load' || T.state === 'failed' || T.busy) return; pace += 0.25 * (clamp(ms, 4, 100) - pace); if (ms > 60) pace = Math.min(ms, 100); const dt = pace / 1000;   // (evened out a little: Safari's clock moves in whole thousandths)
    const still = !two.on && (T.state === 'menu' || T.state === 'result'); if (still && ++rested % 20) return;   // (having a rest, or reading the answer: the iPad may rest too)
    try { if (real) count(ms); if (T.state === 'check') runCheck(ms, dt); else { const a = probe && T.state === 'fly' ? performance.now() : 0; if (!still) for (let k = T.steps || 1; k > 0; k--) { fly.step(dt); fly.shape(); story.step(dt); two.step(); } hints(); picture(still ? 0 : dt); if (!still) pointer(); if (a) { if (!wait()) { stopped(); return; } probed(performance.now() - a); } } land.pump(T.state === 'title' ? 5 : 2.5); } catch (e) { fail(e); }
  }
  /* a page inside another page's frame may not be able to load itself again */
  const alone = (() => { try { return window.self === window.top; } catch (e) { return false; } })(), again = alone ? '<div class="row"><button data-do="again">Start again</button></div>' : '<p>To start again, please close this page and open it once more.</p>';
  function fail(e) { if (T.state === 'failed') return; console.error(e); T.error = String(e && e.stack || e); T.state = 'failed'; let more = ''; try { more = facts(); } catch (err) { /* the problem itself is what matters */ } sheet('This did not work here', `<p>The page stopped with a problem. Please take a screenshot: this line says what went wrong.</p><p id="line"></p>${again}`, (T.error + ' | ' + more).slice(0, 900)); }

  /* Safari does not always say so when the graphics chip has stopped: the last picture just stays, and the counter goes on */
  function stopped() { if (T.state === 'failed') return; check = null; T.fixed = false; T.state = 'failed'; SPK.notes.push('the graphics stopped'); sheet('The graphics stopped', `<p>The iPad stopped drawing this page. Please close Safari completely, open it again and try once more. If it happens again, please take a screenshot of this page and pass it on.</p><p id="line"></p>${again}`, facts()); }

  /* ---------- title screen ---------- */
  $('tribes').innerHTML = TRIBES.map(([k, n, a, b]) => `<button role="radio" aria-checked="${k === 'sky'}" data-tribe="${k}"><i style="background:linear-gradient(135deg, ${a} 48%, ${b} 52%)"></i>${n}</button>`).join('');
  $('tribes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const o of $('tribes').children) o.setAttribute('aria-checked', o === b); fly.s.tribe = b.dataset.tribe; if (fly.s.mode === 'stand') fly.s.clock = 3.4; gift(); sound.wake(); sound.play('tap'); two.send({ t: 'tribe', k: b.dataset.tribe }); });
  /* what the chosen dragon can do, and which job that gives it in each mission */
  function gift() {
    const t = fly.s.tribe, g = story.GIFTS[t], fire = g[0] === 'fire', name = k => TRIBES.find(x => x[0] === k)[1], o = two.on && two.mate ? two.mate.tribe : ''; $('gift').innerHTML = o ? `<b>You</b> are a ${name(t)}. <b>Your friend</b> is ${o === 'ice' ? 'an' : 'a'} ${name(o)}` : `<b>${name(t)}</b> ${g[2]}`; if (o && t === 'ice') $('gift').innerHTML = $('gift').innerHTML.replace('are a ', 'are an ');
    $('m1').querySelector('small').textContent = o ? 'Light all five together' : fire ? 'Breathe fire into all five' : 'Carry the flame to all five'; $('m2').querySelector('small').textContent = o ? (t === 'rain' ? (o === 'rain' ? 'You both sneak' : 'You sneak, your friend shows off') : o === 'rain' ? 'You show off, your friend sneaks' : 'You both show off. A RainWing can sneak') : t === 'rain' ? 'You are the sneak' : 'You are the show-off';
    for (const b of $('tribes').children) b.classList.toggle('pal', b.dataset.tribe === o); $('both').textContent = o ? 'Play alone again' : 'Play together'; $('title').querySelector('header p').textContent = o ? 'You are together! Pick your dragons, then a mission.' : 'Pick a dragon, then a mission.';
    $('power').textContent = g[1]; $('power').dataset.gift = g[0]; $('slow').textContent = t === 'rain' ? 'Hide' : 'Slow';
  }
  function show(what) { fly.low = what === 'title' ? 0.55 : 0; $('title').hidden = what !== 'title'; $('play').hidden = what !== 'play'; $('sheet').hidden = what !== 'sheet'; }
  const hush = () => { sayOff = 0; $('say').classList.add('off'); };
  function toTitle(told) { if (T.state !== 'title' && T.state !== 'room' && told !== true) two.send({ t: 'home' }); if (check) { setLevel(check.back); check = null; story.crowd(false); fly.s.jaw = 0; } hush(); card(null); story.stop(); sound.stop(); fly.stand(); T.state = 'title'; T.fixed = false; show('title'); gift(); if (two.on) stay(); else letGo(); }
  let goAt = -9e9; function toFly(n, told) { if (told !== true) { goAt = performance.now(); two.send({ t: 'go', n: n || 0 }); } stay(); hush(); card(null); sound.wake(); if (fly.s.mode !== 'stand') { fly.stand(); fly.look(0, cssW() / cssH()); } story.start(n || 0); fly.takeOff(); sound.play('takeoff'); T.state = 'fly'; story.told = false; hintAt = 0; seen.clear(); trial = 0; probe = null; cap30 = false; sinceStep = calm = 0; nextUp = 7000; settle(); show('play'); for (const id of ['stick', 'slow', 'flap', 'power']) $(id).hidden = false; restStick(); }
  $('go').addEventListener('click', () => { if (T.state === 'title') toFly(0); }); $('both').addEventListener('click', () => { if (T.state !== 'title') return; sound.wake(); sound.play('tap'); if (two.on) { two.leave(); return; } T.state = 'room'; page = 'start'; stay(); room(); }); $('m1').addEventListener('click', () => { if (T.state === 'title') toFly(1); }); $('m2').addEventListener('click', () => { if (T.state === 'title') toFly(2); });
  $('game').hidden = !/[?&]from=game\b/.test(location.search);   // (opened from the block game's title: a way back)
  $('check').addEventListener('click', () => { if (T.state === 'title') startCheck(); });
  let restAt = 0; const rest = () => { if (T.state === 'check') { toTitle(); return; } if (T.state !== 'fly') return; T.state = 'menu'; restAt = performance.now(); release(); sound.stop(); if (!wait()) { stopped(); return; } const n = flights.length, t = n * 10; sheet('Having a rest', `<p>${n ? `You have flown for ${t >= 60 ? Math.floor(t / 60) + ' min ' : ''}${t % 60} s. At the start: ${flights[0][0]} pictures a second (${LEVELS[flights[0][1]].name}). Just now: ${flights[n - 1][0]} (${LEVELS[flights[n - 1][1]].name}).` : 'Your dragon is waiting.'}</p><p id="line"></p><div class="row"><button data-do="on">Fly on</button><button data-do="title">Back to the start</button><button data-do="sound">${sound.on ? 'Sound is on' : 'Sound is off'}</button><button data-do="check">Speed check</button></div>`, facts()); };
  $('menu').addEventListener('click', rest);
  function sheet(title, html, line) { $('sheet').firstElementChild.innerHTML = `<h2></h2>${html}`; $('sheet').querySelector('h2').textContent = title; const l = $('line'); if (l) l.textContent = line || ''; show('sheet'); letGo(); }
  $('sheet').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset.do; sound.wake(); if (T.state === 'room') { sound.play('tap'); doRoom(d, +b.dataset.n); return; } if (d === 'on') { sound.mood(story.tune || ''); stay(); T.state = 'fly'; last = 0; settle(); if (hintAt) hintAt += performance.now() - restAt; show('play'); } else if (d === 'sound') { sound.on = !sound.on; b.textContent = sound.on ? 'Sound is on' : 'Sound is off'; if (sound.on) sound.play('tap'); else sound.stop(); } else if (d === 'title') toTitle(); else if (d === 'check') startCheck(); else if (d === 'fly') { fly.stand(); fly.look(0, cssW() / cssH()); toFly(0); } else if (d === 'again') location.reload(); else if (d === 'copy') { const t = $('line').textContent; const ok = () => { b.textContent = 'Copied'; }, no = () => { b.textContent = 'Please take a screenshot'; }; try { navigator.clipboard.writeText(t).then(ok, no); } catch (err) { no(); } } });

  /* ---------- playing together: opening a room, finding one, letting somebody in ---------- */
  let page = 'start', picked = -1; const pic = i => String.fromCodePoint(two.PICS[i][1]);
  const WHY = { browser: 'This browser cannot play together.', service: 'No answer from the internet. Is this iPad online?', none: 'There is no room with this picture and number. Does the other iPad still show it?', link: 'The two iPads found each other but could not talk. It works best when both are on the same Wi-Fi.', answer: 'Nobody answered. On the other iPad somebody has to tap <b>Let them in</b>.', no: 'Not now, says the other iPad.', full: 'Somebody is playing there already.', version: 'The two iPads have different versions of this page. Please close it on both, open it again and try once more.' };
  function room() {
    const st = two.state, back = '<button class="plain" data-do="r-back">Back</button>'; if (page === 'start') { sheet('Play together', `<p>You need two iPads, both on the internet.</p><div class="row tall"><button data-do="r-open">Open a room</button><button data-do="r-find">Find my friend's room</button></div><div class="row">${back}</div>`); return; }
    if (page === 'open') {
      if (st === 'asked') sheet('Somebody wants to play with you!', '<p>Is it your friend?</p><div class="row tall"><button data-do="r-yes">Let them in</button><button data-do="r-no">Not now</button></div>');
      else if (st === 'open') sheet('Your room is open', `<div class="room"><i>${pic(two.code[0])}</i><b>${two.code[1]}</b></div><p>On the other iPad: tap <b>Play together</b>, then <b>Find my friend's room</b>, then this picture and this number.</p><div class="row">${back}</div>`);
      else sheet('Opening a room ...', `<p>${two.why ? 'That takes longer than usual. Is this iPad online?' : 'One moment.'}</p><div class="row">${back}</div>`); return;
    }
    if (st === 'failed') { sheet('That did not work', `<p>${WHY[two.why] || WHY.service}</p><div class="row"><button data-do="r-find">Try again</button>${back}</div>`); return; }
    if (page === 'picture') { sheet('Which picture does the other iPad show?', `<div class="pics">${two.PICS.map((x, i) => `<button data-do="r-pic" data-n="${i}" aria-label="${x[0]}">${pic(i)}</button>`).join('')}</div><div class="row">${back}</div>`); return; }
    if (page === 'number') { sheet('And which number?', `<div class="room"><i>${pic(picked)}</i></div><div class="pics nums">${[2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-do="r-num" data-n="${n}">${n}</button>`).join('')}</div><div class="row">${back}</div>`); return; }
    sheet(st === 'asking' ? 'Found it!' : 'Looking for your friend ...', `<div class="room"><i>${pic(two.code[0])}</i><b>${two.code[1]}</b></div><p>${st === 'asking' ? 'Now somebody has to tap <b>Let them in</b> on the other iPad.' : st === 'linking' ? 'Found the room. The two iPads say hello.' : 'One moment.'}</p><div class="row">${back}</div>`);
  }
  function doRoom(d, n) {
    if (d === 'r-open') { page = 'open'; two.open(); } else if (d === 'r-find') { two.leave(); page = 'picture'; } else if (d === 'r-pic') { picked = clamp(n | 0, 0, two.PICS.length - 1); page = 'number'; } else if (d === 'r-num') { page = 'find'; two.join([picked, clamp(n | 0, 2, 9)]); } else if (d === 'r-yes') two.letIn(true); else if (d === 'r-no') two.letIn(false);
    else if (d === 'r-back') { if (page === 'start') { T.state = 'title'; show('title'); letGo(); return; } if (page === 'number') page = 'picture'; else { two.leave(); page = 'start'; } } if (T.state === 'room') room();
  }
  two.changed = () => { if (T.state === 'room') room(); else gift(); };
  two.event = m => {
    if (m.t === 'met') { sound.play('chime', { n: 4 }); T.state = 'title'; T.fixed = false; story.stop(); fly.stand(); show('title'); gift(); stay(); }
    else if (m.t === 'gone') { story.alone(); if (T.state === 'title' || T.state === 'room') { fly.stand(); gift(); } else { say('Your friend has gone home. Fly on!', 5000); gift(); } }
    else if (m.t === 'tribe') { if (!story.which || T.state === 'title') story.company(); gift(); }
    else if (m.t === 'go') { const n = m.n === 1 || m.n === 2 ? m.n : 0; if (T.state === 'load' || T.state === 'failed' || (two.host && performance.now() - goAt < 1500)) return; if (check) { setLevel(check.back); check = null; story.crowd(false); T.fixed = false; } toFly(n, true); }
    else if (m.t === 'home') { if (story.which === 2) story.alone(); } else story.news(m);
  };

  /* ---------- little hints for the first flight ---------- */
  let hintAt = 0; const seen = new Set(); let sayOff = 0; function say(t, ms) { $('say').textContent = t; $('say').classList.remove('off'); sayOff = performance.now() + ms; }
  function hints() {
    const S = fly.s, now = performance.now(); if (sayOff && now > sayOff) { sayOff = 0; $('say').classList.add('off'); } if (T.state !== 'fly') return;
    if (S.windy > 0.3 && !seen.has('w')) { seen.add('w'); say('The wind turns you round here', 3000); setTimeout(() => seen.delete('w'), 12000); }
    if (S.mode !== 'fly' || story.on) return; if (!hintAt) hintAt = now; const t = now - hintAt; if (t > 300 && !seen.has(1)) { seen.add(1); say('Left thumb: steer. Push up to climb, down to dive', 7000); } if (t > 7500 && !seen.has(2)) { seen.add(2); say(fly.s.tribe === 'rain' ? 'Hold Flap to go fast, Hide to fade away' : 'Hold Flap to go fast, Slow to hover', 6800); } if (t > 14500 && !seen.has(3)) { seen.add(3); say('Slide a finger on the right to look around', 7000); } if (t > 22000 && cap30 && !seen.has('b')) { seen.add('b'); say('Something holds this iPad to 30 pictures a second. Is Low Power Mode on?', 7000); }
  }

  /* ---------- what a mission shows on the screen: how many are done, who is looking, which way to go, and the end ---------- */
  const ICON = { lamp: 'M12 2.2c.6 3.6 5.6 5.8 5.6 11a5.6 5.6 0 0 1-11.2 0c0-2.700 1.500-3.900 1.900-6.400 1.500.9 2.200 2 2.500 3.300C12 8.200 12.400 5 12 2.200z', knot: 'M12 3.200l8.800 8.800-8.800 8.800L3.200 12zM7.600 7.600l8.800 8.800M16.400 7.600l-8.800 8.800', lantern: 'M9 3h6M12 3v3M7.500 6h9l1 3v8l-1.500 3h-8L6.500 17V9zM9.500 9.500h5v7h-5z' };
  let marks = '', eyes = '', target = null; const now_ = { power: false, slow: false };
  const ui = SPK.ui = {
    say: (t, ms) => say(t, ms),
    marks(kind, n, all) { const k = kind ? kind + n : ''; if (k === marks) return; marks = k; const m = $('marks'); m.hidden = !kind; if (!kind) return; if (m.dataset.kind !== kind) { m.dataset.kind = kind; m.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICON[kind]}"/></svg>`.repeat(all); } for (let i = 0; i < m.children.length; i++) m.children[i].classList.toggle('on', i < n); },
    eyes(bits) { const k = bits === null ? '' : 'e' + bits; if (k === eyes) return; eyes = k; const e = $('eyes'); e.hidden = bits === null; if (bits === null) return; if (!e.children.length) e.innerHTML = `<span><svg viewBox="0 0 24 24"><path d="${ICON.lantern}"/></svg>sees you</span>`.repeat(2); for (let i = 0; i < 2; i++) e.children[i].classList.toggle('on', !!(bits >> i & 1)); },
    arrow(p) { target = p; }, quiet(on) { $('play').classList.toggle('quiet', on); }, pulse(id, on) { if (now_[id] !== on) { now_[id] = on; $(id).classList.toggle('now', on); } }, card: (h, p, b) => card(h, p, b),
  };
  /* the arrow: only when the place to go to is not in the picture, near the edge on that side */
  const friendAt = [0, 0, 0]; function pointer() { const n = two.on && two.mate ? two.mate.now : null; if (n && n.seen) { friendAt[0] = n.x; friendAt[1] = n.y + 1.5; friendAt[2] = n.z; } point(PAL, n && n.seen && Math.hypot(n.x - fly.s.x, n.z - fly.s.z) > 14 ? friendAt : null); point(WAY, target); }
  const WAY = { id: 'way', dir: 0, on: false, side: 54 }, PAL = { id: 'pal', dir: 0, on: false, side: 40 };
  function point(A, target) {
    let on = false; if (target && T.state === 'fly' && fly.s.mode === 'fly') {
      const m = SPK.vp, x = target[0] - SPK.cam[0], y = target[1] - SPK.cam[1], z = target[2] - SPK.cam[2], w = m[3] * x + m[7] * y + m[11] * z + m[15], a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13]; on = w <= 0.1 || Math.abs(a) > w * 0.94 || Math.abs(b) > w * 0.92;
      if (on) { const W = cssW(), H = cssH(), l = Math.hypot(a, b) || 1, ux = a / l, uy = -b / l, to = Math.atan2(uy, ux); let d = to - A.dir; d -= Math.round(d / 6.28319) * 6.28319; A.dir += A.on ? d * 0.18 : d; const c = Math.cos(A.dir), s = Math.sin(A.dir), k = Math.min((W / 2 - A.side) / Math.max(Math.abs(c), 0.001), (H * 0.33 + (54 - A.side)) / Math.max(Math.abs(s), 0.001)); $(A.id).style.transform = `translate(${(W / 2 + c * k).toFixed(1)}px, ${(H * 0.46 + s * k).toFixed(1)}px) rotate(${A.dir.toFixed(3)}rad)`; }
    } if (on !== A.on) { A.on = on; $(A.id).hidden = !on; }
  }
  /* the end of a mission: a few words and what to do next. The world goes on behind it */
  let cardAt = 0; function card(head, text, buttons) {
    const c = $('card'); c.hidden = !head; if (!head) return; ui.quiet(false); release(); T.state = 'card'; for (const id of ['stick', 'slow', 'flap', 'power']) $(id).hidden = true; hush(); cardAt = performance.now(); c.innerHTML = '<h2></h2><p></p><div class="row"></div>'; c.children[0].textContent = head; c.children[1].textContent = text;
    for (const [d, n] of buttons) { const b = document.createElement('button'); b.dataset.do = d; b.textContent = n; c.children[2].appendChild(b); }
  }
  $('card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || T.state !== 'card' || performance.now() - cardAt < 700) return; const d = b.dataset.do; sound.wake(); sound.play('tap'); if (d === 'title') toTitle(); else if (d === 'on') { card(null); T.state = 'fly'; for (const id of ['stick', 'slow', 'flap', 'power']) $(id).hidden = false; story.more(); if (fly.s.mode === 'stand') fly.takeOff(); restStick(); } else toFly(d === 'm2' ? 2 : 1); });

  /* ---------- thumbs, mouse and keys ---------- */
  const stick = $('stick'), knob = stick.firstElementChild, R = 52; let steering = false, looking = false, ox = 0, oy = 0;
  function restStick() { stick.classList.add('rest'); stick.style.left = 'calc(104px + env(safe-area-inset-left, 0px))'; stick.style.top = 'calc(100% - 112px - env(safe-area-inset-bottom, 0px))'; knob.style.transform = ''; }
  function release() { for (const id of [...held.keys()]) drop(id); steering = looking = false; fly.input.x = fly.input.y = 0; fly.input.flap = fly.input.slow = fly.input.power = false; fly.orbit.held = false; for (const id of ['flap', 'slow', 'power']) $(id).classList.remove('on'); keys.clear(); restStick(); }
  function steerTo(x, y) { let dx = x - ox, dy = y - oy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px, ${dy}px)`; const dz = (v, room) => { const a = Math.min(1, Math.abs(v) / clamp(room, 24, R)); return a < 0.12 ? 0 : Math.sign(v) * (a - 0.12) / 0.88; }; fly.input.x = dz(dx, dx < 0 ? ox - 6 : R); fly.input.y = -dz(dy, dy > 0 ? cssH() - 6 - oy : R); }   // (near the edge of the screen a shorter push is a full one)
  /* one finger (or the mouse) goes down on the open screen: left half steers, right half looks around. Gives back what to do as it moves and lifts */
  function grab(x, y) {
    if (x < cssW() * 0.46 && !steering) { steering = true; ox = x; oy = y; stick.classList.remove('rest'); stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; steerTo(x, y); return { move: steerTo, end: () => { steering = false; fly.input.x = fly.input.y = 0; restStick(); } }; }
    if (looking) return { move() {}, end() {} }; looking = true; let lx = x, ly = y; const O = fly.orbit; O.held = true; O.idle = 0; return { move: (a, b) => { O.yaw -= (a - lx) * 0.0062; O.pitch = clamp(O.pitch - (b - ly) * 0.0045, -0.95, 0.7); lx = a; ly = b; }, end: () => { looking = false; O.held = false; O.idle = 0; } };
  }
  const press = n => { const b = $(n); fly.input[n] = true; b.classList.add('on'); return { move() {}, end: () => { fly.input[n] = false; b.classList.remove('on'); } }; };
  const what = (el, x, y) => { const b = el && el.closest && el.closest('button'); return b ? (b.id === 'flap' || b.id === 'slow' || b.id === 'power' ? press(b.id) : null) : grab(x, y); };
  const held = new Map(), drop = id => { const c = held.get(id); if (c) { held.delete(id); c.end(); } }, sync = e => { const now = new Set(); for (const t of e.touches) now.add(t.identifier); for (const id of [...held.keys()]) if (id !== 'mouse' && !now.has(id)) drop(id); };
  const play = $('play'), hard = { passive: false };
  play.addEventListener('touchstart', e => { sync(e); if (T.state !== 'fly') return; let mine = false; for (const t of e.changedTouches) { const c = what(t.target, t.clientX, t.clientY); if (c) { drop(t.identifier); held.set(t.identifier, c); mine = true; } } if (mine && e.cancelable) e.preventDefault(); }, hard);
  play.addEventListener('touchmove', e => { sync(e); for (const t of e.changedTouches) { const c = held.get(t.identifier); if (c) c.move(t.clientX, t.clientY); } if (e.cancelable && !(e.target.closest && e.target.closest('#menu, #card'))) e.preventDefault(); }, hard);   // (a wobbly tap on Menu still counts as a tap)
  for (const n of ['touchend', 'touchcancel']) play.addEventListener(n, e => { let mine = false, menu = false; for (const t of e.changedTouches) { if (held.has(t.identifier)) { drop(t.identifier); mine = true; } else if (n === 'touchend' && e.touches.length && t.target.closest && t.target.closest('#menu')) menu = mine = true; } sync(e); if (mine && e.cancelable) e.preventDefault(); if (n === 'touchend') sound.wake(); if (menu) rest(); }, hard);   // (Menu while the other thumb steers: a second finger makes no click)
  /* two fingers on the glass make no click in Safari: a button that is touched while the other thumb still steers is pressed by hand */
  let multi = false; document.addEventListener('touchstart', e => { multi = e.touches.length > 1; }, { capture: true, passive: true }); document.addEventListener('touchend', e => { const b = multi && !e.defaultPrevented && e.target.closest && e.target.closest('#menu, #card button, #sheet button, #title button'); if (b) { e.preventDefault(); b.click(); } }, hard);
  play.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || T.state !== 'fly') return; const c = what(e.target, e.clientX, e.clientY); if (!c) return; e.preventDefault(); drop('mouse'); held.set('mouse', c); }); window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const c = held.get('mouse'); if (c) c.move(e.clientX, e.clientY); } }); for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => { if (e.pointerType === 'mouse') drop('mouse'); });   // (fingers and an Apple Pencil come as touches, above)
  const keys = new Set(), K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f', ShiftLeft: 's', ShiftRight: 's', KeyF: 'p', KeyE: 'p', Enter: 'p' };
  const key = (e, on) => { const k = K[e.code]; if (!k || T.state !== 'fly') return; e.preventDefault(); if (on) keys.add(k); else keys.delete(k); if (!steering) { fly.input.x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); fly.input.y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); } fly.input.flap = keys.has('f'); fly.input.slow = keys.has('s'); fly.input.power = keys.has('p'); $('power').classList.toggle('on', fly.input.power); $('flap').classList.toggle('on', fly.input.flap); $('slow').classList.toggle('on', fly.input.slow); };
  window.addEventListener('keydown', e => key(e, true)); window.addEventListener('keyup', e => key(e, false)); window.addEventListener('blur', release);
  for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => { if (!(e.target && e.target.closest && e.target.closest('#line'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { land.work.last = performance.now(); last = 0; settle(); skip = 45; release(); if (document.hidden) sound.stop(); if (!document.hidden && (T.state === 'fly' || T.state === 'check')) stay(); if (document.hidden && T.state === 'check' && !lost) { toTitle(); T.state = 'menu'; sheet('The speed check stopped', '<p>It stops when you leave the page. Please run it again, and leave the iPad alone until it has finished.</p><div class="row"><button data-do="check">Speed check</button><button data-do="title">Back to the start</button></div>'); } });
  let lock = null; async function stay() { try { if (navigator.wakeLock && !lock) { const L = lock = await navigator.wakeLock.request('screen'); L.addEventListener('release', () => { if (lock === L) lock = null; }); } } catch (e) { lock = null; } }
  function letGo() { const L = lock; lock = null; if (L) L.release().catch(() => { /* gone already */ }); }   // (the screen is only kept on while flying or checking)

  /* ---------- the speed check: the same short flight at four settings, then a longer one to see whether it slows as it warms ---------- */
  let check = null; T.result = null;
  function startCheck() { const back = check ? check.back : level; two.leave(); stay(); hush(); card(null); story.stop(); sound.stop(); show('play'); for (const id of ['stick', 'slow', 'flap', 'power']) $(id).hidden = true; T.state = 'check'; T.fixed = true; check = { back, at: 0, t: 0, n: 0, gaps: [], out: [], phase: 'limit', limit: 0, limit2: 0, lab: [], long: [] }; story.crowd(true); setLevel(0); fly.cam.snap = true; part_(1); }
  const part_ = n => say(`Speed check, part ${n} of 6: ${n === 5 ? 'trees and sea vanish for a moment, on purpose' : 'please leave the iPad alone'}`, 90000);
  const mid = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; }, part = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * q))] : 0; };
  const WARM = 1.2, RUN = 5.2, LONG = 28, CRAWL = () => (T.crawl === undefined ? 12 : T.crawl);   // (T.crawl: only for trying the page out on a slow computer)
  /* what each part of the picture costs on this very iPad: the same three views again and again, each time with one thing changed. For the small print only */
  const LAB = [['all', {}], ['order', { plain: true }], ['smooth2', { samples: 2 }], ['smooth0', { samples: 0 }], ['-trees', { noTrees: true }], ['-shade', { noShadow: true }], ['-sea', { noWater: true }], ['-grass', { grass: 0 }], ['-friends', { noCrowd: true }], ['-fire', { noFire: true }]], VIEWS = [2.7, 5.4, 8.2];
  function lab(k) { const [name, change] = LAB[k], move = i => { fly.follow(VIEWS[i % 3]); fly.cam.snap = true; land.pump(1); }; SPK.Q = Object.assign({}, LEVELS[1], change); burst(3, move); return [name, cost(T.quick ? 1 : 3, move)[0]]; }
  function runCheck(ms, dt) {
    const c = check; if (!c) return; c.t += Math.min(ms, 250) / 1000;
    if (c.phase === 'limit' || c.phase === 'limit2') { SPK.show(); if (++c.n > 6) c.gaps.push(ms); if (c.gaps.length < 50) return; const g = c.gaps.slice().sort((a, b) => a - b).slice(5, 45); c[c.phase] = Math.round(1000 * g.length / g.reduce((a, b) => a + b, 0)); if (c.phase === 'limit2') { finish(); return; } c.phase = 'warm'; c.t = c.n = 0; c.gaps = []; return; }   // (only the last picture is shown again for a moment: this tells how many a second the iPad allows at all. Once before the check, and once more after it)
    if (dead) { stopped(); return; }
    if (c.phase === 'lab') { c.lab.push(lab(c.lab.length)); if (c.lab.length === LAB.length) { setLevel(c.best); c.phase = 'long'; c.t = 0; fly.cam.snap = true; part_(6); } return; }
    if (c.phase === 'long') { fly.circle(c.t); fly.s.t += dt; picture(dt); if (c.t > 1) c.long.push([c.t, Math.min(ms, 1000)]); if (c.t >= LONG * (T.quick || 1) + 1) { c.warm = cost(3, stretch); c.phase = 'limit2'; c.n = 0; c.gaps = []; } return; }
    const k = c.phase === 'warm' ? 0 : c.t; fly.follow(2.6 + clamp(k, 0, RUN) * 1.12); fly.s.t += dt; picture(dt);
    if (c.phase === 'warm') { if (c.t >= WARM * (T.quick || 1) && c.n++ > 3 && (land.settled() || c.t > 5)) { c.phase = 'run'; c.t = 0; c.gaps = []; } return; }
    c.gaps.push(Math.min(ms, 250)); if (c.t < RUN * (T.quick || 1)) return; if (!wait()) { stopped(); return; }
    // how long one picture really takes when the graphics chip is kept busy: half a second to get going, then short runs over the same stretch
    const go = performance.now(); do burst(3, stretch); while (performance.now() - go < 450 * (T.quick || 1)); const [took, mine, single] = cost(T.quick ? 2 : 5, stretch), left = land.stats.waiting;
    const g = c.gaps.slice(1), usual = mid(g), fps = Math.round(1000 * g.length / g.reduce((a, b) => a + b, 0)); c.out.push({ name: SPK.Q.name, w: inner[0], h: inner[1], fps, low: Math.round(1000 / part(g, 0.95)), hitch: Math.round(100 * g.filter(x => x > 1.5 * usual && x > 25).length / g.length), jerks: g.filter(x => x > 45 && x > 2.2 * usual).length, worst: Math.round(Math.max(...g)), cost: took, own: mine, single, left, trees: land.stats.trees }); last = 0;
    c.at++; c.t = 0; c.n = 0; c.phase = 'warm'; if (c.at < LEVELS.length && fps >= CRAWL()) { setLevel(c.at); fly.cam.snap = true; part_(c.at + 1); return; }   // (once it crawls, the sharper ones say nothing more)
    c.best = 0; c.out.forEach((o, i) => { if (runs(c, o)) c.best = i; }); if (c.out[0].fps < CRAWL() || c.limit < 36) { finish(); return; } c.phase = 'lab'; part_(5);
  }
  const stretch = i => { fly.follow(3.2 + (i % 6) * 0.95); land.pump(1); }, runs = (c, o) => o.fps >= 0.86 * Math.min(c.limit, 60) && (c.limit > 36 || o.cost < 20);
  /* the verdict. "Runs well" is not enough: the finished world will have more in it than this one (other dragons, people, buildings), so a good part
     of the time for each picture should still be free. (Newer iPads do one picture at a time, script first and graphics after, so both count) */
  function finish() {
    if (dead || !wait()) { stopped(); return; }
    const c = check, o = c.out, L = c.long, q4 = LONG * (T.quick || 1) / 4, f = (a, b) => { const x = L.filter(e => e[0] > a && e[0] <= b); return x.length ? Math.round(1000 * x.length / x.reduce((n, e) => n + e[1], 0)) : 0; }, start = f(1, 1 + q4), end = f(1 + 3 * q4, 1e9), cut = c.limit >= 36 && c.limit2 > 0 && c.limit2 < 36, held = cut && o.some(q => !runs(c, q) && q.single < 16); cap30 = c.limit < 36 || held;
    const good = o.filter(q => runs(c, q)), top = good[good.length - 1], free = good.filter(q => q.single <= 12), roomy = free[free.length - 1], okay = o.some(q => q.fps >= 28); let head, text;
    if (held) { head = 'Please run it once more'; text = 'In the middle of the check the iPad cut itself down to 30 pictures a second, so the answer would not be fair. iPads do that when they get hot or start saving battery. Let it cool down, turn off Low Power Mode (Settings, Battery) and run the check again.'; }
    else if (cap30) { head = 'Something is holding this iPad back'; text = 'It is not allowed more than 30 pictures a second, so this check cannot tell how fast it really is. Usually that is Low Power Mode: please turn it off (Settings, Battery) and run the check again. A very hot iPad does it too.'; }
    else if (loopMs > 60 && o[0].own > 10 && !(roomy && roomy !== o[0])) { head = 'Safari is running this page slowly'; text = 'Safari has switched off its fast script engine for this page, so this check cannot tell how fast the iPad really is. It does that for some links. Please take a screenshot of this page and pass it on.'; }
    else if (roomy && roomy !== o[0]) { head = 'Yes, this iPad can fly the smooth world'; text = `It runs well up to the "${top.name}" picture` + (roomy === top ? ', with room to spare.' : `, and has room to spare up to "${roomy.name}".`); }
    else if (roomy) { head = 'Yes, with a plainer picture'; text = 'It has room to spare on the "Light" picture. ' + (top === roomy ? 'The sharper ones are too much for it.' : `Up to "${top.name}" it still runs well, but that keeps it busy all the time.`); }
    else if (top) { head = 'Nearly'; text = `It flies well up to the "${top.name}" picture, but that keeps it busy all the time. The finished world will have more in it, so it needs to be made lighter for this iPad.`; }
    else if (okay) { head = 'Only just'; text = 'It manages, but not smoothly. Please send this page: the small print shows what holds it back.'; } else { head = 'This iPad is too slow for it'; text = 'It would show the dragon world in blocks instead.'; }
    if (cut && !held) text += ' In the middle of the check the iPad cut itself down to 30 pictures a second. iPads do that when they get hot or start saving battery.'; else if (!cap30 && L.length) { const was = Math.max(start, o[c.best].fps), sank = was - end > Math.max(6, was * 0.14), hot = c.warm && c.warm[0] > 1.25 * o[c.best].cost + 0.5; if (sank && top && end < 50) head = 'Yes at first, but it slows down'; if (sank) text += ` In the longer flight it sank from ${was} to ${end} pictures a second.`; else if (hot) text += ' It got a little slower as it warmed up.'; } if (o[c.best].jerks > 2) text += ' It jerks now and then.';
    const sc = window.screen; if (sc && sc.width && cssW() * cssH() < 0.65 * sc.width * sc.height) text += ' This page filled only a part of the screen: for a fair answer, please open it over the whole screen and run the check again.';
    T.result = { lab: c.lab, levels: o, start, end, best: c.best, cap30, limit: c.limit, limit2: c.limit2, warm: c.warm || [0, 0, 0], head }; T.state = 'result'; setLevel(cap30 ? 1 : c.best); for (let i = 0; i < LEVELS.length; i++) fails[i] = !cap30 && i > c.best ? 2 : 0; check = null; story.crowd(false); fly.s.jaw = 0; $('say').classList.add('off'); sayOff = 0; T.fixed = false;
    sheet(head, `<p>${text}</p><div class="bars">${o.map(q => `<div><span>${q.name}</span><u><i style="width:${clamp(q.fps / 60 * 100, 2, 100)}%"></i></u><span>${q.fps} a second</span></div>`).join('')}</div><p>To pass this on, take a screenshot of this page (the small print belongs to it; it is also under Menu) and say which iPad it is: Settings, General, About.${cut && !held ? ' Please let the iPad cool down, then run the check once more.' : top && !cap30 ? ' A warm iPad is slower, so please run the check once more after ten minutes of flying.' : ''}</p><p id="line"></p><div class="row"><button data-do="fly">Fly</button><button data-do="copy">Copy the small print</button><button data-do="title">Back to the start</button></div>`, facts());
  }
  /* Safari never says which iPad it is, but newer chips know more kinds of squeezed pictures: hdr from the A13 on, bc on M chips and the A17 Pro */
  function hint() { try { const a = gl.getExtension('WEBGL_compressed_texture_astc'); return (a && a.getSupportedProfiles && a.getSupportedProfiles().includes('hdr') ? ' hdr' : '') + (gl.getExtension('WEBGL_compressed_texture_s3tc') ? ' bc' : ''); } catch (e) { return ''; } }
  /* one line that says what this iPad is and how it did */
  function facts() {
    let chip = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); chip = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { /* not told */ }
    const s = window.screen || {}, r = T.result, ua = (navigator.userAgent.match(/Version\/[\d.]+|CriOS\/[\d.]+|OS [\d_]+/g) || []).join(' '), a = [`v2 ${s.width}x${s.height}@${window.devicePixelRatio || 1} page ${cssW()}x${cssH()}`, chip, ua, `cores ${navigator.hardwareConcurrency || '?'}${hint()}`, `smooth ${SPK.samples || 0}`, `helpers ${land.work.count}`, alone ? 'own page' : 'in a frame', `loop ${loopMs}ms`, `open ${Math.round(performance.now() / 1000)}s ${T.shot} pictures`];
    if (r) a.push(`limit ${r.limit}/${r.limit2}`, r.levels.map(q => `${q.name} ${q.w}x${q.h} ${q.fps}/${q.low} ${q.cost}ms script ${q.own} single ${q.single} late ${q.hitch}% jerks ${q.jerks} max ${q.worst}${q.left ? ' land waiting ' + q.left : ''}`).join(', '), r.lab.length ? `lab ${r.lab.map(x => x.join(' ')).join(', ')}` : 'no lab', r.start ? `long ${LEVELS[r.best].name} ${r.start} to ${r.end}, then ${r.warm[0]}ms script ${r.warm[1]} single ${r.warm[2]}` : 'no long flight'); if (flights.length) { const k = Math.max(1, Math.ceil(flights.length / 9)); a.push(`flown ${flights.length * 10}s, slowest ${Math.min(...flights.map(f => f[0]))}: ` + flights.filter((x, i) => i % k === 0 || i === flights.length - 1).map(([n, l]) => n + LEVELS[l].name.replace('Sharpest', 'SS')[0] + (l === 3 ? 'S' : '')).join(' ')); } if (SPK.notes.length) a.push('notes: ' + SPK.notes.join('; ')); return a.join(' | ');
  }
  T.facts = facts;

  /* ---------- getting ready ---------- */
  const bar = $('wait').querySelector('b'), line_ = new MessageChannel(), next = [], breathe = () => new Promise(r => { next.push(r); line_.port2.postMessage(0); }); line_.port1.onmessage = () => { const r = next.shift(); if (r) r(); };   // (before the first tap Safari slows page timers down, but not these messages)
  let done = 0; const progress = v => { done = Math.max(done, v); bar.style.width = Math.round(done * 100) + '%'; };
  /* how fast plain script runs here. Safari switches its fast script engine off for some pages, and that must not be mistaken for a slow iPad */
  let loopMs = 0; function loop() { let x = 1; for (let r = 0; r < 3; r++) { const t = performance.now(); for (let i = 0; i < 3e6; i++) x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; loopMs = Math.round(performance.now() - t); } return x; }
  /* draws a few small pictures nobody sees, over beach and forest, with both kinds of smoothing: the chip gets its programs ready the first time each is used, and that should not happen in the middle of a flight */
  function rehearse() { const Q = SPK.Q, was = T.scale; T.scale = 0.1; for (const n of [2, 4]) for (const t of [2.7, 6]) { SPK.Q = Object.assign({}, Q, { samples: n }); fly.follow(t); fly.shape(); fly.cam.snap = true; story.rehearse(true); picture(0.03); picture(0.03); story.rehearse(false); } SPK.Q = Q; T.scale = was; fly.stand(); wait(); }
  async function start() {
    const opt = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };   // (asking for "high-performance" makes some Safari versions much slower)
    gl = view.getContext('webgl2', opt);
    if (!gl) { sheet('This browser cannot show it', '<p>The test needs a newer browser: Safari on iPadOS 15 or later.</p><p id="line"></p>', facts()); T.state = 'failed'; return; }
    view.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; T.lost = true; sheet('The iPad needed its graphics memory back', `<p>That can happen when other apps are open. Closing them helps. If it happens twice, please take a screenshot of this page and pass it on.</p><p id="line"></p>${again}`, `graphics lost in ${T.state}, ${SPK.Q.name} | ${check ? check.out.map(q => `${q.name} ${q.fps}/${q.low} ${q.cost}ms`).join(', ') + ' | ' : ''}${facts()}`); });
    SPK.E = SPK.env(0.105); land.work.start(); let got = false; land.askHeights(() => { got = true; }); fly.stand(); size(); fly.look(0, view.width / view.height); SPK.look(fly.cam.pos, fly.cam.at, fly.cam.fov, view.width / view.height, 0); progress(0.04);
    const steps = [loop, SPK.bakeNoise, SPK.buildSky, ...land.steps, SPK.things.build, SPK.fx.build, () => SPK.dragon.prepare(fly.s.tribe, {}), ...story.prepare, story.furnish, gift], t0 = performance.now(); let i = 0; for (const s of steps) { s(); progress(0.04 + 0.56 * ++i / steps.length); land.pump(4); await breathe(); }
    const most = 26, first = performance.now(); let peak = 1; for (;;) { SPK.look(fly.cam.pos, fly.cam.at, fly.cam.fov, view.width / view.height, 0); land.update(); land.gather(fly.floor(fly.cam.pos[0], fly.cam.pos[2])); land.pump(12); if (sound.cook) sound.cook(3); peak = Math.max(peak, land.stats.waiting); progress(0.6 + 0.38 * (1 - land.stats.waiting / peak)); if ((got && land.settled()) || performance.now() - first > most * 1000) break; await breathe(); }
    if (!got) await new Promise(r => { const w = () => { land.pump(20); if (got) r(); else breathe().then(w); }; w(); });   // (if the helpers have stopped, pump notices after a while and does their work itself)
    rehearse(); picture(0); view.style.visibility = 'visible'; const wrong = gl.getError(); if (wrong) SPK.notes.push('graphics said ' + wrong); if (blank()) { SPK.notes.push('smoothed picture came out empty'); SPK.noSmooth = true; picture(0); if (blank()) SPK.notes.push('plain picture came out empty too'); }
    T.ready = Math.round(performance.now() - t0); progress(1); $('wait').hidden = true; $('picks').hidden = false; T.state = 'title'; last = 0;
  }
  /* looks at a few dots of the finished picture: all the same colour means that nothing was drawn */
  function blank() { const a = new Uint8Array(4), s = new Set(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (let i = 1; i < 9; i++) { gl.readPixels(Math.floor(view.width * i / 9), Math.floor(view.height * (0.15 + 0.09 * i)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); s.add(a[0] + ',' + a[1] + ',' + a[2]); } return s.size < 3 && !gl.isContextLost(); }
  Object.assign(T, { picture, wait, setLevel, startCheck, toFly, toTitle }); Object.defineProperty(T, 'level', { get: () => level }); requestAnimationFrame(tick); start().catch(fail);
})();
