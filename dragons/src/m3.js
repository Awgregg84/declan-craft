/* ===== Chapter 3: The Lamp Under the Sea. The course for an ordinary child, in seconds (about):
     0  film: Crumb on the beach. It is dark down there. He leans too far: plop. And it is wet, too
    14  out over the open water, along the little lights, to a ring of light where Noodle leaps like a dolphin
    26  stick down: splash. (Whoever does not find it is pulled in by the ring, after a while)
    30  under water. Nobody asks for anything for eight seconds: look!
    38  five sleepy glow-jellies down the canyon. Breath on them, once round them or a bump with the nose: ding, awake. They follow like
        ducklings, each has its own note, and the deeper it gets the more they are your lamp. (Quack, quack, quack)
   105  the dark bottom. Somebody snores. Madame Blub sleeps on the lamp like a hat
   115  tickle her three times, each time at another arm (two children: the last time both at once, so they have to count aloud)
   145  film: she floats off laughing, the jellies whirl round the bowl and leap in, one after the other; the lamp burns; the light runs out over the sand as a bright ring, up the canyon and over you
   168  ten seconds before the burning lamp: whoever steers swims where he likes, whoever does nothing is carried slowly round it
   180  film: the whales, out of the sea in front of the setting sun, good night
   198  the end card
   (The deep version: only two jellies sleep in the garden. Then five acts of a3.js lie in between: the grotto, the singing crystals, three rounds with Madame Blub before
   the film in which the lamp burns, and after it the whale road and the way up on the songs of the whales, before the last film)
   A child that does nothing is carried along by the current, more and more; a jelly that nobody wakes yawns and wakes by itself; whoever runs out of
   breath pops up and dives in again where it was. With two each iPad looks after its own dragon and its own row of jellies; the one who opened the room
   also flies Noodle. What adds up (jellies, tickles) is told to the other one, and does no harm when it is heard twice ===== */
(function () {
  'use strict';
  const SPK = window.SPK, kit = SPK.kit, { S, fly, fx, sound, dragon, two, clamp, ease, sst, turnTo, TEAL, GOLD } = kit, PI = Math.PI, TAU = PI * 2, SEA = fly.sea, AIR = 34, USUAL = fly.airTime;
  const COL = [[1.0, 0.36, 0.66], [1.0, 0.66, 0.18], [0.42, 1.0, 0.36], [0.28, 0.70, 1.0], [0.70, 0.42, 1.0]], FOAM = [0.62, 0.92, 1.0], BLUE = [0.12, 0.95, 0.80];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), from = p => Math.hypot(p[0] - S.x, p[1] - S.y - 1, p[2] - S.z), set = (p, x, y, z) => { p[0] = x; p[1] = y; p[2] = z; return p; };
  /* how high the ground is. Working that out takes a while and is asked for thirty times a picture: in the sea each square of 2 blocks is therefore worked out once and remembered */
  const known = new Float32Array(130 * 140); function bed(x, z) { const i = Math.floor((x + 60) / 2), j = Math.floor((z - 140) / 2); if (i < 0 || j < 0 || i >= 130 || j >= 140) return SPK.land.H(x, z) + 1; const k = j * 130 + i; return known[k] || (known[k] = SPK.land.H(i * 2 - 59, j * 2 + 141) + 1); }
  const rock = (x, z) => bed(x, z) + (SPK.deep.tops ? SPK.deep.tops(x, z) : 0), yawTo = (x, z, gx, gz) => Math.atan2(-(gx - x), -(gz - z));

  /* ---------- the places. (Used when the sea has none of its own yet) ---------- */
  const PATH0 = [[60, 26, 185], [60, 19, 204], [66, 16, 224], [58, 15, 244], [68, 14, 262], [72, 14, 280]], BED0 = [[52, 14, 206], [70, 15, 222], [55, 13, 240], [72, 13, 256], [64, 13, 272]];
  let PATH = PATH0, LONG = [0], LAMP = [72, 9, 296], BED = BED0, SPRINGS = [], front = 0; const ring = [60, SEA, 185];
  function places() {
    const d = SPK.deep; PATH = d.PATH && d.PATH.length > 2 ? d.PATH : PATH0; LAMP = d.LAMP || [72, bed(72, 296), 296]; BED = d.JELLIES && d.JELLIES.length === 5 ? d.JELLIES : BED0; SPRINGS = d.SPRINGS || []; LONG = [0]; for (let i = 1; i < PATH.length; i++) LONG[i] = LONG[i - 1] + dist(PATH[i], PATH[i - 1]);
    let n = PATH.length - 1; while (n > 1 && Math.hypot(PATH[n][0] - LAMP[0], PATH[n][2] - LAMP[2]) < 12) n--; front = Math.atan2(PATH[n][0] - LAMP[0], PATH[n][2] - LAMP[2]);   // (front: the side of the lamp from which you come)
    set(ring, PATH[0][0], SEA, PATH[0][2]);
  }
  /* how far along the canyon a place is, and the place that far along */
  function along(p) { let best = 1e9, s = 0; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / (x * x + y * y + z * z), 0, 1), d = Math.hypot(p[0] - a[0] - x * u, p[1] - a[1] - y * u, p[2] - a[2] - z * u); if (d < best) { best = d; s = LONG[i - 1] + (LONG[i] - LONG[i - 1]) * u; } } return s; }
  function spotAt(s, out) { let i = 1; while (i < PATH.length - 1 && LONG[i] < s) i++; const a = PATH[i - 1], b = PATH[i], u = clamp((s - LONG[i - 1]) / (LONG[i] - LONG[i - 1]), 0, 1); for (let k = 0; k < 3; k++) out[k] = a[k] + (b[k] - a[k]) * u; return out; }

  /* ---------- who speaks: one after the other, and never the same twice in a row. (Noodle's lines are told by the storyteller when he is not there) ---------- */
  const line = []; let quiet = 0, last = '';
  function say(who, text, now) { if (SPK.scene.on) return; if (who === 'Noodle' && !pal) who = ''; if (now) { line.length = 0; quiet = Math.min(quiet, 0.5); } else if (line.length > 1) line.shift(); line.push([who, text]); }
  function talk(dt) { quiet -= dt; if (quiet > 0 || !line.length || SPK.scene.on || SPK.scene.talking) return;   // (as long as somebody is speaking the line waits here, where a newer one can still take its place: nobody says 'Two!' when three are awake)
    const [who, text] = line.shift(); if (text === last) return; last = text; const secs = 1.6 + 0.36 * text.split(' ').length; let est = 0; if (SPK.scene.say.length < 3) kit.ui.say(who ? who + ': ' + text : text, secs * 1000); else est = SPK.scene.say(who, text, secs) || 0; quiet = Math.max(est, secs * 0.8) + 0.4; }

  /* ---------- what there is ---------- */
  const parts = { stretch: 0 }; let live = false, time = 0, pull = 0, crumb = null, pal = null, lamp = null, wasWet = false, dives = 0, pops = 0, plug = 0, near = 0, seen = null, tuneT = 0; const tune = [], me3 = [0, 0, 0], tmp = [0, 0, 0], tmp2 = [0, 0, 0];
  const HERE2 = 2, J = Array.from({ length: 5 }, (_, i) => ({ i, own: 0, p: [0, 0, 0], q: null, col: COL[i], heat: 0, round: 0, a: 0, since: 0, note: 9, v: 0, late: 0, boop: 0, trick: 9 })), rows = [null, [], []];   // (own: 0 asleep, 1 mine, 2 the other child's, 3 in the lamp. p: where it is; q: the sea's own notes about it)
  const mate = () => kit.mate, their = () => (kit.mate && kit.mate.n.seen ? kit.mate.n : null), shiner = () => S.tribe === 'sea' || !!(kit.mate && kit.mate.tribe === 'sea'), under = n => !!n && n.y < SEA - 0.6;

  /* ================================================= the glow-jellies ================================================= */
  function bedtime() { for (const j of J) { Object.assign(j, { own: 0, heat: 0, round: 0, a: 0, since: 0, note: 9, v: 0, late: 0, boop: 0, trick: 9, dodge: 0, dash: 9, bed: null }); j.q = (SPK.deep.jelly && SPK.deep.jelly[j.i]) || null; j.col = (j.q && j.q.col) || COL[j.i]; set(j.p, BED[j.i][0], BED[j.i][1], BED[j.i][2]); } rows[1].length = rows[2].length = 0; tune.length = 0; }
  const awake = () => { let n = 0; for (const j of J) if (j.own) n++; return n; };
  const LINES = ['It is awake! Now it follows you.', 'Two! They think you are their mom.', 'Three! Quack, quack, quack!', 'Four! One is still snoring.', 'All five! Listen, they sing.'];
  /* one of them wakes: ding. own: whose row it joins (1 mine, 2 the other child's). mine: I did it. With two children the rows stay equally long: a jelly also likes the one who has fewer */
  function wakeUp(i, own, mine) {
    const j = J[i]; if (j.own) return; stall = 0; j.since = 0; j.heat = 1; j.late = 0; const n = awake() + 1, m = their(); if (mine && m && under(m) && rows[1].length > rows[2].length) own = 2; j.own = own; rows[own].push(i); kit.count = n; mark(n, 5, 'jelly', TINT[i]); if (mine) { T.taught = true; kit.send({ t: 'wake', i, y: own === 2 ? 1 : 0 }); hold = 1.3; calm = 2.7; idle = Math.min(idle, 2); } S.air = Math.min(1, S.air + 0.65);
    chime(j, 1); fx.burst('poof', j.p, { size: 0.8, n: 10, color: j.col }); fx.burst('star', j.p, { size: 0.9, n: 5 });
    if (mine && own === 2) say('', 'This one likes your friend!', true); else if (!mine && own === 1) say('', 'Look! A jelly wants to follow you.', true); else if (mine || n > 2) say('Noodle', LINES[n - 1], true);
    if (n === 9) { const a = S.tribe === 'sea', b = mate() && mate().tribe === 'sea'; say('', a ? 'So dark here! Hold Flash and shine!' : b ? 'So dark here! Your friend can shine!' : 'So dark here! Your jellies are your lamp.'); }
    for (let k = 0, q = 0; k < 5; k++) if (J[k].own) tune.push([time + 1.5 + 0.27 * q++, k]); if (n === 5) for (let k = 0; k < 6; k++) tune.push([time + 3.1 + 0.2 * k, [4, 2, 3, 1, 2, 4][k]]);   // (whoever is awake sings its note, from low to high: with every jelly the little tune gets longer)
  }
  function moveTo(i, own) { const j = J[i]; if (j.own !== 1 && j.own !== 2) return; const r = rows[j.own], k = r.indexOf(i); if (k >= 0) r.splice(k, 1); j.own = own; rows[own].push(i); }
  /* the other iPad says that jelly i is awake, and in whose row (own: seen from here). When both were at it in the same moment, whoever opened the room is right */
  function heardWake(i, own) { const j = J[i]; if (!j.own) wakeUp(i, own, false); else if (j.own !== own && j.own < 3 && (own === 2 ? !two.host : two.host)) moveTo(i, own); }
  /* at the top of the screen: a little jelly for each one that is awake, in its own colour; then a curled arm for each tickle. (The page draws a flame there; the picture in it is changed) */
  const ICON = { jelly: 'M4.200 12.600a7.800 7.800 0 0 1 15.600 0c0 1.500-15.600 1.500-15.600 0zM7.600 14.200c0 2.400-1.300 3.200-.5 6.600M12 14.500c0 2.600 1 3.600 0 7.200M16.400 14.200c0 2.400 1.300 3.200.5 6.600', arm: 'M4.500 21c-.8-6 1.500-10.500 6.800-10.500 3.600 0 5.500-1.800 5.500-4.300 0-1.900-1.300-3.200-3-3.200-1.600 0-2.700 1.100-2.700 2.500 0 1.200.8 2 1.800 2 .8 0 1.400-.5 1.400-1.300M9 21c-.3-3.700.8-6.300 4.200-6.900 5-.8 7.600-3.500 7.300-8.200' }, TINT = ['#ff7ab8', '#ffc24a', '#86f06a', '#6cc4ff', '#c08cff'];
  function mark(n, all, kind, tint) {
    const m = typeof document === 'undefined' ? null : document.getElementById('marks'); if (m && m.children && m.children.length && m.children.length !== all) { kit.ui.marks(null); m.dataset.kind = ''; }   // (the page draws them anew only when the kind changes, not when there are fewer)
    kit.ui.marks('lamp', n, all); if (!m || !m.children || m.dataset.kind !== 'lamp') return; const k = kind || 'jelly';
    if (m.dataset.look !== k || !m.firstElementChild || m.firstElementChild.firstElementChild.getAttribute('d') !== ICON[k]) { m.dataset.look = k; for (const e of m.children) { e.firstElementChild.setAttribute('d', ICON[k]); e.style.setProperty('--gold', '#ffb3e6'); } } if (tint && m.children[n - 1]) m.children[n - 1].style.setProperty('--gold', tint);
  }
  function unmark() { kit.ui.marks(null); if (typeof document === 'undefined') return; const m = document.getElementById('marks'); if (m && m.dataset.look) { m.dataset.look = m.dataset.kind = ''; m.innerHTML = ''; } }
  /* "pull the stick down": the knob shows it by itself, as long as no thumb is on it */
  function showPull() { if (typeof document === 'undefined' || !document.head || document.getElementById('pull-down')) return; const e = document.createElement('style'); e.id = 'pull-down'; e.textContent = '#stick.now { opacity: 1; border-color: #ffc94d; } #stick.rest.now i { background: #ffc94d; animation: pulldown 1.3s ease-in-out infinite; } @keyframes pulldown { 0%, 15% { transform: translateY(0); } 55%, 80% { transform: translateY(40px); } 100% { transform: translateY(0); } }'; document.head.appendChild(e); }
  function chime(j, loud) { j.note = 0; sound.play('jelly', { n: j.i, at: j.p, loud }); }
  function sing() { for (let k = tune.length - 1; k >= 0; k--) if (tune[k][0] <= time) { chime(J[tune[k][1]], 0.7); tune.splice(k, 1); } }
  /* the row: each follows the one before it, in little pushes, as jellies swim, and floats a bit higher than that one (so that the camera, which looks from behind, sees them all). (x, y, z, yaw, pitch: the dragon they take for their mother) */
  function duckle(row, x, y, z, yaw, pitch, whirl, dt) {
    const tight = row === rows[1] ? clamp((15.2 * (1 + pull) - 13) / (3.6 + 2.3 * (row.length - 1)), 0.14, 1) : 1, lead_ = 1.6 + 3.6 * tight; let tx = x + Math.sin(yaw) * lead_, ty = y + 0.4 + 1.3 * (1 - tight) - Math.sin(pitch) * lead_, tz = z + Math.cos(yaw) * lead_; const cx = Math.cos(yaw), cz = -Math.sin(yaw);   // (tight: in a narrow place, where the camera is near, they crowd together and swim closer to you)
    for (let k = 0; k < row.length; k++) {
      const j = J[row[k]], p = j.p; if (j.since < 0.9) { tx = p[0]; ty = p[1]; tz = p[2]; continue; } const gap = (k ? 2.3 * tight : 1.4) * (row === rows[1] ? 1 + parts.stretch : 1); ty += k ? 0.75 * tight : 0.4; if (whirl && j.trick > 9) j.trick = -0.16 * k;
      if (k === row.length - 1 && row.length > 1) { j.late -= dt; if (j.late < -13) { j.late = 2.1; tune.push([time + 1.9, j.i], [time + 2.08, j.i]); } }   // (the last one now and then sees something interesting, stays behind, notices it, and hurries)
      const gx = tx - p[0], gy = ty - p[1], gz = tz - p[2], d = Math.hypot(gx, gy, gz) || 0.01, beat = (time * 1.25 + j.i * 0.31) % 1, push = 0.62 + 0.85 * sst(0, 0.12, beat) * sst(0.62, 0.2, beat), far = d - gap - (j.late > 0 ? 7 : 0); j.v = ease(j.v, far > 0 ? Math.min(far * 3.4 * push, 34) : far * 1.2, 7, dt); const m = Math.min(j.v * dt / d, 0.9); if (d > 95) set(p, tx, ty, tz); else { p[0] += gx * m; p[1] += gy * m; p[2] += gz * m; }
      p[1] = clamp(p[1], rock(p[0], p[2]) + 1.4, SEA - 2.2); tx = p[0]; ty = p[1]; tz = p[2];
      /* where it is shown: in a slanting line to your left, weaving a little (straight behind you they would hide each other, and you); and when their mother rolls, they do it too, one after the other */
      const w = Math.sin(time * 1.9 - k * 1.15) * 0.55 - (2.2 + 1.25 * k), t = j.trick, c = t > 0 && t < 0.8 ? sst(0, 1, t / 0.8) * TAU : 0; j.trick += dt; if (t <= 0 && j.trick > 0 && t > -5) chime(j, 0.5); if (j.trick > 0.8) j.trick = 10; show(j, p[0] + cx * (w + Math.sin(c) * 1.7), p[1] + 0.4 * Math.sin(time * 2.4 + k) + (1 - Math.cos(c)) * 1.5, p[2] + cz * (w + Math.sin(c) * 1.7));
    }
  }
  function show(j, x, y, z) { if (j.q) { j.q.at[0] = x; j.q.at[1] = y; j.q.at[2] = z; j.q.shown = true; } }
  const lampAt = [0, 0, 0], JL = [0, 0, 0], sea = () => !!SPK.deep.pulse;   // (sea: is the real one there? It lets jellies and lamp shine by itself)
  function shine(j, k) { const q = j.q ? j.q.at : j.p, g = k + 0.6 * Math.exp(-j.note * 3.2); if (j.q) { j.q.awake = clamp(j.own ? sst(0, 0.7, j.since) : 0, 0, 1); j.q.glow = clamp(g, 0, 1.4); } if (!sea() && g > 0.05) { set(JL, q[0], q[1] + 0.3, q[2]); fx.glow(JL, 1.9 + 0.9 * g, j.col, 0.30 * g); if (g > 0.3) SPK.light(JL, 13 + 11 * g, j.col, 0.85 * g); } }
  function jellies(dt) {
    sing(); const n = their(); for (const j of J) { j.since += dt; j.note += dt; j.boop = Math.max(0, j.boop - dt); }
    for (const j of J) {
      if (j.own === 0) { const b = BED[j.i], h = j.heat; if (j.i >= HERE2) { if (j.q) j.q.shown = false; continue; } if (j.dash < 0.6) { j.dash += dt; const u = sst(0, 0.6, j.dash); show(j, j.fx + (b[0] - j.fx) * u, j.fy + (b[1] - j.fy) * u + 2.2 * Math.sin(PI * u), j.fz + (b[2] - j.fz) * u); shine(j, 1); continue; } show(j, b[0] + (h > 0.02 ? Math.sin(time * 38) * 0.16 * h : 0), b[1] + 0.22 * Math.sin(time * 0.9 + j.i) + 0.5 * h + 0.6 * Math.sin(PI * sst(0, 0.5, j.boop)), b[2]); shine(j, (j === seen ? 0.85 + 0.25 * Math.sin(time * 2.6) : 0.30 + 0.06 * Math.sin(time * 1.1 + j.i)) + 0.5 * h); }
      else if (j.own < 3 && j.since < 0.9) { const u = sst(0, 0.9, j.since), a = u * TAU, p = j.p, b = BED[j.i]; set(p, b[0] + Math.sin(a) * 1.8, b[1] + 3.2 * Math.sin(PI * u * 0.6), b[2] + (1 - Math.cos(a)) * 1.8); show(j, p[0], p[1], p[2]); shine(j, 0.9); }   // (a somersault for joy)
      else if (j.own < 3) shine(j, 0.62 + 0.08 * Math.sin(time * 3.1 + j.i));
    }
    if (rows[1].length) duckle(rows[1], S.x, S.y, S.z, S.yaw, S.pitch, !!S.whirl, dt); if (rows[2].length) { if (n) duckle(rows[2], n.x, n.y, n.z, n.yaw, n.pitch, false, dt); }
  }
  /* at Madame Blub's they leave you alone for a while: they hang round her like little lamps, look on, and hop when she laughs */
  const SEATS = [[-1.95, 15], [1.95, 15], [-2.45, 21], [2.45, 21], [PI, 27]];   // (seen from you: how far round, how high. A crown of lights behind her head, never in front of the arm that wants to be tickled)
  function audience(dt) {
    sing(); const e = 1 - Math.exp(-1.7 * dt), a0 = Math.atan2(S.x - LAMP[0], S.z - LAMP[2]); let i = 0; for (let r = 1; r < 3; r++) {
      for (let k = 0; k < rows[r].length; k++, i++) { const j = J[rows[r][k]], p = j.p, q = SEATS[i % 5], a = a0 + q[0], d = 13 + (i & 1), y = LAMP[1] + q[1] + 0.5 * Math.sin(time * 1.6 + i * 2) + 2.2 * T.laugh * Math.abs(Math.sin(time * 5.2 + i * 0.9)); j.since += dt; j.note += dt; p[0] += (LAMP[0] + Math.sin(a) * d - p[0]) * e; p[1] += (y - p[1]) * (1 - Math.exp(-4 * dt)); p[2] += (LAMP[2] + Math.cos(a) * d - p[2]) * e; show(j, p[0], p[1], p[2]); shine(j, 0.66 + 0.08 * Math.sin(time * 3.1 + j.i)); }
    }
  }
  /* what you do to a sleeping one: breath on it, swim round it, or bump into it. All of it counts, and it only ever takes a moment */
  function rouse(dt, silent) {   // (silent: nobody has asked for it yet, but it works)
    let aim = null, ad = 27; S.near = false; for (const j of J) if (!j.own && j.i < HERE2) { const b = BED[j.i], x = b[0] - S.x, z = b[2] - S.z, d = from(b); if (d < ad && (d < 8 || Math.abs(turnTo(S.yaw, Math.atan2(-x, -z))) < 1.5)) { ad = d; aim = j; } }
    calm = Math.max(0, calm - dt); if (aim) { S.aim = set(aimT, BED[aim.i][0], BED[aim.i][1] + 0.4, BED[aim.i][2]); S.near = ad < 24 && !(silent && S.breath === 0); }
    const now = tap > 0 || kit.held > 0.12; kit.ui.pulse('power', !silent && !!aim && ad < 24 && S.breath === 0 && hold <= 0);
    for (const j of J) if (!j.own && j.i < HERE2) {
      const b = BED[j.i], d = from(b), a = Math.atan2(S.x - b[0], S.z - b[2]); let k = 0; if (now && j === aim && ad < 26 && calm <= 0) k = 1 / 0.5; if (d < 6.2) { k = Math.max(k, 1 / 0.7); if (!j.boop) { j.boop = 1.6; sound.play('pop', { n: j.i, at: b, loud: 0.5 }); } }
      if (d < 18) { const t = turnTo(j.a, a); if (Math.abs(t) < 0.6) j.round += t; if (Math.abs(j.round) > 5.2) k = 9; } else j.round *= Math.exp(-dt * 0.5); j.a = a;
      if (kit.brave && !silent && j.dodge < 3 && k && !(two.on && j.own)) { dart(j, dt); continue; } j.heat = clamp(j.heat + (k ? k : -0.6) * dt, 0, 1); if (j.heat >= 1) wakeUp(j.i, 1, true);
    }
  }
  /* on the brave way it only pretends to be asleep: three times it giggles and darts off to another place close by, just when you think you have it */
  function dart(j, dt) {
    j.heat = clamp(j.heat + dt * 3.2, 0, 1); if (j.heat < 1) return; const n = ++j.dodge, b = j.bed || (j.bed = BED[j.i].slice()), a = S.yaw + (n & 1 ? -1.15 : 1.25), r = 13 + 2 * n; j.heat = 0; j.round = 0; calm = 0.9; stall = 0; if (!BED[j.i].own) BED = BED.map(q => { const o = q.slice(); o.own = 1; return o; });
    const q = BED[j.i]; let x = b[0] - Math.sin(a) * r, z = b[2] - Math.cos(a) * r; for (let k = 0; k < 8 && rock(x, z) > b[1] + 5; k++) { x += (b[0] - x) * 0.3; z += (b[2] - z) * 0.3; } j.fx = j.p[0] = q[0]; j.fy = q[1]; j.fz = q[2]; j.dash = 0; q[0] = x; q[2] = z; q[1] = clamp(rock(x, z) + 3.5 + n, b[1] - 2, SEA - 5); chime(j, 0.8); sound.play('tickle', { n: n - 1, at: b }); fx.burst('star', b, { size: 0.8, n: 5 }); if (n === 1) say('', 'It was only pretending! Catch it!', true);
  }
  const aimT = [0, 0, 0]; let hold = 0, tap = 0, calm = 0, blew = false;   // (calm: one after the other. The same breath does not wake two of them at once, or the second one would shout the first one down)
     // (tap: even a short tap on the button counts as a third of a second of breath. Some children tap where others hold)
  /* the first time somebody breathes out down here */
  const FUNNY = { fire: 'Fire under water? Only bubbles! Ha ha!', frost: 'Brrr! Now the fish have ice cream.', venom: 'Green bubbles! Say sorry to the fish.', flash: 'Disco! Look, the fish are dancing.' };
  function joke(dt) { if (T.joke > 1e6) return; if (T.joke > 0) { T.joke -= dt; if (T.joke <= 0) { T.joke = 1e9; say('Noodle', FUNNY[kit.GIFTS[S.tribe][0]]); } } else if (kit.held > 0.4) T.joke = 2.6; if (idle > 7 && aid > 0.8 && !T.carried) { T.carried = 1; say('', 'The sea carries you along.'); } }
  /* a SeaWing's stripes light up half the canyon, and every sleeping jelly near it blinks back in its dreams */
  let lit = false; const flashAt = [0, 0, 0];
  const UP = [0, 1, 0]; function stripes(dt) {
    const on = S.tribe === 'sea' && S.breath > 0 && fly.wet, n = their(); if (on) { SPK.light(set(flashAt, S.x, S.y + 2, S.z), 52, SPK.gear ? SPK.gear.glow(SPK.me, TEAL) : TEAL, 1.7 * S.breath); if (SPK.deep.puff) SPK.deep.puff(flashAt, UP, dt, 'flash'); if (!lit) for (const j of J) if (!j.own && j.i < HERE2 && from(BED[j.i]) < 95) tune.push([time + 0.25 + from(BED[j.i]) / 70, j.i]); } lit = on;
    if (n && mate().tribe === 'sea' && n.breath > 0 && under(n)) SPK.light(set(tmp2, n.x, n.y + 2, n.z), 52, SPK.gear ? SPK.gear.glow(mate().d, TEAL) : TEAL, 1.7 * n.breath);
  }

  /* ================================================= the way ================================================= */
  /* little lights along the canyon to where you should go next, and the arrow. The way there: along the middle of the canyon when it is far, straight when it is near */
  const G = Array.from({ length: 9 }, () => [0, 0, 0]), carrot = [0, 0, 0], W = { s0: 0, s1: 0, bend: 0, a: [0, 0, 0], b: [0, 0, 0], me: [0, 0, 0], to: null }; let way = 0;
  function wayAt(u, out) {
    spotAt(W.s0 + (W.s1 - W.s0) * u, out); const a = (1 - u) * (1 - u), b = u * u; for (let k = 0; k < 3; k++) { const l = W.me[k] + (W.to[k] - W.me[k]) * u; out[k] = l + (out[k] + W.a[k] * a + W.b[k] * b - l) * W.bend; } out[1] = clamp(out[1], rock(out[0], out[2]) + 2.4, SEA - 1.5); return out;
  }
  function guide(to, dt, col, tall) {
    const D = from(to); set(W.me, S.x, S.y, S.z); W.to = to; W.s0 = along(W.me); W.s1 = along(to); W.bend = sst(18, 45, Math.abs(W.s1 - W.s0)); spotAt(W.s0, W.a); spotAt(W.s1, W.b); for (let k = 0; k < 3; k++) { W.a[k] = W.me[k] - W.a[k]; W.b[k] = to[k] - W.b[k]; }
    const len = Math.max(D, Math.abs(W.s1 - W.s0), 1), most = Math.min(1, 62 / len), fxd = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); way = ease(way, D > 13 && S.mode === 'fly' ? 1 : 0, 2.5, dt);
    if (way > 0.02) { for (let i = 0; i < G.length; i++) { const u = i / (G.length - 1), w = (1 - u) * (1 - u) * 5; wayAt(0.04 + (most - 0.04) * u, G[i]); G[i][0] += fxd * w; G[i][2] += fz * w; } fx.trail(G, col || GOLD, way); }
    if (D > 32) wayAt(Math.min(1, 24 / len), carrot); else set(carrot, to[0], to[1], to[2]); kit.ui.arrow(carrot); if (tall) { set(tmp, to[0], to[1] + 1, to[2]); fx.beam(tmp, tall, 1.7, col || GOLD, 0.35 + 0.45 * sst(8, 26, D)); halo(tmp, 3.6, col || GOLD, 0.95 * sst(75, 45, D)); }
  }
  /* a ring of little lights that turns round something: it always means "here!" */
  const RING8 = Array.from({ length: 7 }, () => [0, 0, 0]); function halo(p, r, col, k) { for (let i = 0; i < 7; i++) { const a = time * 1.5 + i * TAU / 7, q = RING8[i]; q[0] = p[0] + Math.sin(a) * r; q[1] = p[1] + Math.sin(a * 2 + time) * r * 0.22; q[2] = p[2] + Math.cos(a) * r; fx.glow(q, 0.85 + 0.3 * Math.sin(time * 6 + i * 2), col, k); } }
  /* the current: carries along whoever does nothing, and helps whoever gets no nearer. The longer it takes, the stronger it is */
  let idle = 0, best = 1e9, lost = 0, key = '', aid = 0, flat = 0;   // (flat: for how long nobody has pushed up or down)
  function current(to, name, dt, via) {   // (via: which way, when that is not straight on)
    const I = fly.input, d = from(to); idle = Math.hypot(I.x, I.y) > 0.15 ? 0 : idle + dt; if (name !== key) { key = name; best = d; lost = 0; } lost += dt * (kit.near_ && kit.near_() ? 0.3 : 1); if (d < best) { lost = Math.max(0, lost - (best - d) / 4); best = d; }   // (lost: seconds without getting nearer. Every block nearer makes up for a quarter of a second: who only turns round and round and drifts there by chance is lost, too)
    const need_ = Math.max(sst(3.5, 8, idle), 0.25 * sst(8, 18, lost), 5 * sst(40, 55, lost)); aid = need_ > aid ? ease(aid, need_, 2, dt) : Math.max(need_, aid - dt * (aid > 1 ? 0.22 : 0.5)); const k = aid; flat = Math.abs(I.y) < 0.12 ? flat + dt : 0; if (S.mode !== 'fly' || S.park > 0.05 || (!fly.wet && S.round > 0.3)) return k;   // (it does not stop at once when it has helped, or everything would begin again. Under water it also looks after the height: for whoever only steers left and right, and when the place is close, but far below or above)
    const v = via || to, dx = v[0] - S.x, dz = v[2] - S.z, h = Math.hypot(dx, dz), e = fly.wet ? Math.max(k, 0.7 * sst(1.2, 2.6, flat), (v[1] - S.y) * I.y >= 0 ? 0.6 * sst(34, 18, h) * sst(4, 10, Math.abs(v[1] - S.y)) : 0) : k; if (e < 0.01) return k; const t = clamp(-turnTo(S.yaw, Math.atan2(-dx, -dz)) * 1.7, -1, 1) * sst(1, 6, h), up = clamp(Math.atan2(v[1] - S.y, Math.max(h, 3)), fly.wet ? -0.85 : -0.45, 0.8); S.turn += (t - S.turn) * (1 - Math.exp(-8 * k * dt)); S.pitch += (up - S.pitch) * (1 - Math.exp(-5 * e * dt)); if (fly.wet && h < 30 && Math.abs(t) > 0.75) S.speed += (3 - S.speed) * (1 - Math.exp(-3 * k * dt)); return k;   // (it slows down when the place is near and to one side, or it would go round and round it for ever)
  }

  /* ---------- the ring of light on the water, where one can dive ---------- */
  const R12 = Array.from({ length: 12 }, () => [0, 0, 0]); let ripple = 0; const foot = [0, 0, 0];
  function drawRing(dt) {
    const away = Math.hypot(SPK.cam[0] - ring[0], SPK.cam[2] - ring[2]); if (away > 340 || SPK.cam[1] < SEA) return; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + time * 0.35, k = 0.6 + 0.4 * Math.sin(time * 3 - i * PI / 3); fx.glow(set(R12[i], ring[0] + Math.sin(a) * 8.5, SEA + 1.1 + 0.4 * k, ring[2] + Math.cos(a) * 8.5), Math.max(1.5, away * 0.011), FOAM, 0.85 * k); }
    ripple -= dt; if (ripple < 0 && away < 200) { ripple = 1.15; fx.burst('splash', set(foot, ring[0], SEA + 0.2, ring[2]), { size: 2.2, n: 8 }); if (away < 70) sound.play('bubbles', { at: foot, loud: 0.5 }); }
  }
  function plunge() { S.mode = 'plunge'; S.clock = 0; S.dip = 0; S.from = { y: S.y, pitch: S.pitch, speed: S.speed, wet: false }; }
  const over = [0, 0, 0], STAGE = { at: ring, r: 17, y: SEA + 6 }; let told = 0, dry = 0;
  function above(dt) {   // you fly: out to the ring, and in
    const d = Math.hypot(ring[0] - S.x, ring[2] - S.z), flying = S.mode === 'fly'; set(over, ring[0], d > 45 ? SEA + 8 : SEA + 1, ring[2]); kit.ui.pulse('power', false); drawRing(dt); if (!flying) { fly.stage = null; return; }
    kit.lead(over, dt, FOAM, d > 24 ? 70 : 0); if (d < 44 || (dives && S.z > 165 && deepHere())) near += dt; fly.stage = d < 40 && near < 12 ? STAGE : null; kit.ui.pulse('stick', d < 44);
    dry += dt; if (told < 1 && (dives ? dry > 3.5 : d < 48)) { told = 1; say('Noodle', dives ? 'Breathe in. Now dive again!' : 'Pull the stick down. Dive!', true); } else if (told === 1 && near > 6.5) { told = 2; say('Noodle', 'Down, down, down! Splash!', true); }
    const k = Math.max(sst(5, 10, near), sst(4, 9, idle) * (d < 26 ? 1 : 0)), down = fly.input.y < -0.3, here = d < 44 || (dives && deepHere() && S.z > 165); if (here && (k > 0 || down)) { S.pitch += (-0.42 - S.pitch) * (1 - Math.exp(-3 * k * dt)); if (S.y > SEA + 2) S.y -= 6 * k * dt * (dives ? 1 : sst(44, 20, d)); if (S.y < SEA + 9 && deepHere() && ((down && (dives || d < 40)) || (near > 10 && (dives || d < 32)))) { if (!down) say('', 'Whoosh! The sea pulls you in.', true); plunge(); return; } }
    if (near < 9) current(over, 'ring' + dives, dt);
  }
  const deepHere = () => Math.max(bed(S.x, S.z), bed(S.x - Math.sin(S.yaw) * 12, S.z - Math.cos(S.yaw) * 12)) < SEA - 7;

  /* ================================================= Madame Blub ================================================= */
  /* n: tickles so far. arm: where the arms curl out (second one: only with two children, the last time). out: how far; mine, hers: how much each is being tickled just now; rest: she giggles, wait */
  const T = { n: 0, arms: [[0, 0, 0], [0, 0, 0]], both: false, out: 0, mine: 0, hers: 0, rest: 0, my: 0, laugh: 0, wait: 0, tick: 0, snore: 2, hot: 9, theirHot: 9 }, TURN = [0.60, -1.0, 1.15];   // (each time the arm comes out on the other side of you, and near enough that you see it, and her face)
  const blub = () => SPK.deep.octopus || spare, spare = { at: [0, 0, 0], sit: 1, laugh: 0, look: null, shown: true }, eye = [0, 0, 0];
  function reach(k, a, h) { const r = 12; return set(T.arms[k], LAMP[0] + Math.sin(front + a) * r, Math.max(LAMP[1] + h, rock(LAMP[0] + Math.sin(front + a) * r, LAMP[2] + Math.cos(front + a) * r) + 3.5), LAMP[2] + Math.cos(front + a) * r); }
  function curl() { const o = blub(), n = T.n, m = their(); T.both = n === 2 && under(m) && Math.hypot(m.x - LAMP[0], m.z - LAMP[2]) < 70; T.out = 0; T.mine = T.hers = 0; T.wait = T.nose = 0; T.hot = T.theirHot = 9; const h = 10.5 + 0.8 * n, a0 = m && under(m) ? 0 : turnTo(front, Math.atan2(S.x - LAMP[0], S.z - LAMP[2])); reach(0, T.both ? 1.45 : a0 + TURN[n], h); reach(1, T.both ? -1.45 : a0 + TURN[n], h); o.reach = REACH; }
  const REACH = [{ at: T.arms[0], k: 0 }, { at: T.arms[1], k: 0 }];   // (the sea lets the nearest arm stretch out to each of these places: k, how far)
  const LAUGH = [['Madame Blub', 'Hee hee! Five more minutes, please.'], ['Madame Blub', 'Hoo hoo! Not the other arm!']];
  function tickled(n) {   // one more tickle has worked. (n: how many that makes; heard twice it does nothing)
    if (n <= T.n) return; T.n = n; stall = 0; kit.send({ t: 'tick', n }); T.rest = 3.1; T.laugh = 1; T.out = Math.min(T.out, 1); const o = blub(); if (n < 3) sound.play('octopus', { n, at: o.at }); sound.play('tickle', { n: n - 1, at: o.at }); fx.burst('poof', o.at, { size: 2.4, n: 14 }); fly.cam.shake = Math.max(fly.cam.shake, 0.25); mark(n, 3, 'arm'); kit.ui.pulse('power', false); for (let k = 0; k < 5; k++) tune.push([time + 0.4 + 0.13 * k, k]); if (n < 3) say(LAUGH[n - 1][0], LAUGH[n - 1][1], true); else { T.rest = 1.3; line.length = 0; }
  }
  function blubber(dt) {   // what she does all the time, wherever you are: sleep, snore, giggle
    const o = blub(), p = kit.phase_; if (p === 'off' || p === 'glow' || p === 'end' || p === 'after') return; T.laugh = Math.max(0, T.laugh - dt * 0.34); REACH[0].k = p === 'tickle' ? sst(0, 1, T.out) : 0; REACH[1].k = p === 'tickle' && T.both ? sst(0, 1, T.out) : 0; T.tick = ease(T.tick, Math.max(T.mine, T.hers) * 0.6, 5, dt); o.laugh = clamp(Math.max(T.laugh, T.tick), 0, 1); o.sit = ease(o.sit, 1 - 0.07 * T.n - 0.05 * T.laugh, 2, dt); o.look = T.n && T.rest > 0 ? set(eye, S.x, S.y + 1.5, S.z) : null;
    T.snore -= dt; if (T.snore < 0 && !T.n && T.tick < 0.05) { T.snore = 3.6; if (fly.wet && from(LAMP) < 120) sound.play('snore', { at: o.at }); }
  }
  /* you are down there. Your dragon hovers in front of her and always looks at her, so that she is in the middle of the picture; left and right on the stick move it round her.
     One arm curls out and glows: go there and tickle it, with your breath or with your nose */
  const HANG = { at: [0, 0, 0], r: 19, up: 0 }; let reel = 0;
  function dance(dt, goal) {   // goal: the angle at which it would be right to be, or null
    const I = fly.input, a = Math.atan2(S.x - LAMP[0], S.z - LAMP[2]), push = Math.abs(I.x) > 0.2; T.still = push ? 0 : T.still + dt; let w = push ? I.x * (I.flap ? 1.5 : 1.0) : 0;
    if (goal !== null) { const off_ = turnTo(a, goal); if (!push) w = clamp(off_ * 1.4, -1, 1) * 0.9 * sst(1.4, 3, T.still); else w *= Math.sign(off_) === Math.sign(I.x) ? clamp(Math.abs(off_) * 3, 0.15, 1) : 1; }   // (it slows down where the arm is; and whoever does not steer is turned there softly)
    reel = ease(reel, w, 4, dt); T.lift = clamp(T.lift + (Math.abs(I.y) > 0.2 ? I.y * 5 * dt : -T.lift * 0.4 * dt), -4, 6); const b = a + reel * dt, d = Math.max(2, Math.hypot(S.x - LAMP[0], S.z - LAMP[2])); S.x = LAMP[0] + Math.sin(b) * d; S.z = LAMP[2] + Math.cos(b) * d; S.roll = ease(S.roll, -reel * 0.35, 3, dt);
    HANG.at[0] = LAMP[0]; HANG.at[1] = LAMP[1] + 14; HANG.at[2] = LAMP[2]; HANG.up = ease(HANG.up, T.high - 14 + T.lift, 1.5, dt); fly.anchor = HANG; S.park = Math.max(S.park, 0.03); S.parked = Math.min(S.parked || 0, 0.4);
  }
  function tickle(dt) {
    if (T.rest > 0) {   // she giggles; then the next arm
      T.rest -= dt; T.out = Math.max(0, T.out - dt * 1.2); dance(dt, null); kit.ui.arrow(null); way = 0; if (T.rest > 0 || T.n >= 3) return; curl();
      if (T.both) say('', 'Both together! Your friend too!', true); else say('Noodle', ['Tickle, tickle! Press the glowing button.', 'Look! Another arm. Tickle, tickle!', 'One more! Tickle, tickle!'][T.n], true); return;
    }
    const n = their(); let k = 0; T.out = Math.min(1, T.out + dt * 0.9); T.wait += dt; if (T.both && n) { const a = from(T.arms[0]), b = from(T.arms[1]), c = Math.hypot(n.x - T.arms[0][0], n.z - T.arms[0][2]), e = Math.hypot(n.x - T.arms[1][0], n.z - T.arms[1][2]); k = a + e < b + c ? 0 : 1; }   // (each child gets the arm that is nearer to it)
    const arm = T.arms[T.my = k], at_ = Math.atan2(arm[0] - LAMP[0], arm[2] - LAMP[2]); if (T.out < 0.1) T.side = turnTo(at_, Math.atan2(S.x - LAMP[0], S.z - LAMP[2])) < 0 ? -1 : 1; const goal = at_ + T.side * 0.42, off_ = Math.abs(turnTo(Math.atan2(S.x - LAMP[0], S.z - LAMP[2]), goal)), near_ = off_ < 0.8;   // (you hover a little to one side of the arm: straight on it would point at your eyes, and nobody would see that it is an arm)
    T.high = arm[1] - LAMP[1] + 0.5; dance(dt, goal);
    if (off_ < 1.1) { S.aim = set(aimT, arm[0], arm[1], arm[2]); S.near = near_; }
    for (let i = 0; i < (T.both ? 2 : 1); i++) { const p = T.arms[i], c = i === k ? GOLD : FOAM; set(tmp, p[0], p[1] + 0.5 * Math.sin(time * 4.2), p[2]); fx.glow(tmp, 2.8, c, T.out * (0.45 + 0.15 * Math.sin(time * 5 + i))); halo(tmp, 3.2, c, 0.95 * T.out); SPK.light(tmp, 20, c, 0.8 * T.out); }
    T.nose = near_ && off_ < 0.5 && !kit.held ? T.nose + dt : 0; const on = T.out > 0.5 && near_ && (tap > 0 || kit.held > 0.1 || T.nose > 6.5); T.mine = clamp(T.mine + (on ? dt / (kit.held ? 0.9 : 1.5) : -dt * 0.4), 0, 1); T.hot = on ? 0 : T.hot + dt; T.theirHot += dt;   // (whoever only hangs about in front of it for a while tickles it with the nose)
    kit.ui.pulse('power', near_ && S.breath === 0); if (on && Math.floor(time * 2.6) !== Math.floor((time - dt) * 2.6)) { sound.play('tickle', { n: T.n, at: arm, loud: 0.6 }); fx.burst('star', arm, { size: 0.7, n: 2 }); }
    if (near_) { kit.ui.arrow(null); way = ease(way, 0, 4, dt); } else round(arm, dt);
    if (!T.both) { if (T.mine >= 1) tickled(T.n + 1); return; }
    /* the last time two children have to do it together. When that does not work for a long while, a moment later is together enough, and in the end one is enough */
    const slack = T.wait < 22 ? 0.35 : T.wait < 40 ? 2.5 : 99; if ((T.mine > 0.45 && T.hers > 0.3 && T.theirHot < slack) || (T.mine >= 1 && slack > 90)) { tickled(T.n + 1); return; }
    if (T.mine >= 1 && T.hot === 0) { T.mine = 0.7; if (T.wait > 4 && T.wait - T.scold > 7) { T.scold = T.wait; say('Madame Blub', 'Mmmh. One is not enough.', true); } }
  }
  /* the way round her: the little lights do not lead through the lamp */
  const O = { a: 0, t: 0, r: 0, y: 0 }; function roundAt(u, out) { const a = O.a + O.t * u, r = O.r + (17 - O.r) * Math.min(1, u * 2.5); out[0] = LAMP[0] + Math.sin(a) * r; out[2] = LAMP[2] + Math.cos(a) * r; out[1] = Math.max(S.y + 1 + (O.y - S.y - 1) * u, rock(out[0], out[2]) + 2.4); return out; }
  function round(arm, dt) {
    O.a = Math.atan2(S.x - LAMP[0], S.z - LAMP[2]); O.t = turnTo(O.a, Math.atan2(arm[0] - LAMP[0], arm[2] - LAMP[2])); O.r = Math.max(12, Math.hypot(S.x - LAMP[0], S.z - LAMP[2])); O.y = arm[1]; way = ease(way, 1, 2.5, dt); for (let i = 0; i < G.length - 1; i++) roundAt((i + 0.6) / (G.length - 1), G[i]); set(G[G.length - 1], arm[0], arm[1], arm[2]); fx.trail(G, GOLD, way);
    if (Math.abs(O.t) > 0.5) roundAt(Math.min(1, 0.75 / Math.abs(O.t)), carrot); else set(carrot, arm[0], arm[1], arm[2]); kit.ui.arrow(carrot); set(tmp, arm[0], arm[1] + 1.5, arm[2]); fx.beam(tmp, 14, 1.5, GOLD, 0.5);
  }

  /* ================================================= Noodle, a SeaWing: shines, leads, points with his nose ================================================= */
  function hire() { const a = 0.6; pal = { d: kit.add({ tribe: 'sea', light: 1 }), p: kit.pilot(ring[0] + 15 * Math.sin(a), SEA + 2, ring[2] + 15 * Math.cos(a), 0), a, u: 0, t: 0, happy: 9, g: null, shine: 0 }; kit.put(pal.d, pal.p, 1); }
  function dip(p, wet, x, y, z, top, k, dt) { const w = fly.wet; fly.wet = wet; kit.steer(p, x, y, z, top, k, dt); fly.wet = w; }   // (steering has to know whether it is he who is under water, not you)
  function noodle(dt) {
    const f = pal, p = f.p, d = f.d; f.t += dt; f.happy += dt; const n = their(); if (mate() && !two.host && S.t - mate().g.last < 1.5) { if (f.g) { const w = f.g.show(S.t); if (w.seen) { kit.wear(d, w); set(tmp, w.x, w.y, w.z); p.x = w.x; p.y = w.y; p.z = w.z; p.yaw = w.yaw; beam(f, tmp, w.breath, dt); } } return; }   // (the other iPad flies him)
    if (plug === 1 && kit.phase_ === 'mouth') {   // he wants to go first, and does not fit: only his bottom looks out of the hole, and wiggles
      const near_ = Math.hypot(p.x - MOUTH[0], p.y - MOUTH[1], p.z - MOUTH[2]) < 4.5, wig = near_ ? Math.sin(time * 11) * (0.6 + 0.4 * Math.sin(time * 1.7)) : 0; if (near_) { const e = 1 - Math.exp(-6 * dt); p.x += (MOUTH[0] - 4.2 - p.x) * e; p.y += (MOUTH[1] - 1.5 - p.y) * e; p.z += (MOUTH[2] - p.z) * e; p.vx = p.vy = p.vz = 0; p.yaw += turnTo(p.yaw, -PI / 2 + 0.22 * wig) * e; p.roll = 0.35 * wig; p.pitch = 0.1; p.fold = 0.9; p.legs = 0.4; p.flap = (p.flap + dt * 2) % 1; p.t += dt; } else { p.face = null; dip(p, true, MOUTH[0] - 4, MOUTH[1] - 1, MOUTH[2], 26, 2.6, dt); p.fold = 0.25; }
      f.shine = ease(f.shine, 0.7, 3, dt); set(tmp, p.x, p.y, p.z); kit.put(d, p, 1); beam(f, tmp, f.shine, dt); return;
    }
    const who = fly.wet ? S : under(n) ? n : null, ph = kit.phase_; p.spin = f.happy < 1.3 ? TAU * sst(0, 1.2, f.happy) : 0; p.face = null; p.look = p.lookUp = 0; let shine = 0.5;
    if (ph === 'film' || ph === 'end' || !who) {   // like a dolphin, round and round the ring: that is how it is done
      f.a += dt * 0.55; f.u = (f.u + dt * 0.27) % 1; const s = Math.sin(f.u * TAU), x = ring[0] + Math.sin(f.a) * 13, z = ring[2] + Math.cos(f.a) * 13, y = SEA - 1.5 + 8.5 * s, ox = p.x, oy = p.y, oz = p.z, e = 1 - Math.exp(-3 * dt); if (Math.hypot(ox - x, oz - z) > 60) { p.x = x; p.y = y; p.z = z; } else { p.x += (x - ox) * e; p.y += (y - oy) * e * 2.2; p.z += (z - oz) * e; }
      const vx = (p.x - ox) / Math.max(dt, 0.001), vy = (p.y - oy) / Math.max(dt, 0.001), vz = (p.z - oz) / Math.max(dt, 0.001), v = Math.hypot(vx, vz); if (v > 1) p.yaw += turnTo(p.yaw, Math.atan2(-vx, -vz)) * (1 - Math.exp(-6 * dt)); p.pitch = ease(p.pitch, clamp(Math.atan2(vy, Math.max(v, 5)), -1.1, 1.1), 7, dt); p.roll = ease(p.roll, 0.3, 3, dt); p.turn = 0; p.fold = 0.3; p.glide = p.y > SEA ? 0.2 : 0.9; p.flap = (p.flap + dt * (p.y > SEA ? 1.5 : 0.5)) % 1; p.t += dt; p.vx = vx; p.vy = vy; p.vz = vz;
      if ((oy < SEA) !== (p.y < SEA) && Math.hypot(p.x - SPK.cam[0], p.z - SPK.cam[2]) < 170) { set(tmp, p.x, SEA + 0.3, p.z); fx.burst('splash', tmp, { size: 1.7, n: 14 }); sound.play(p.y < SEA ? 'splash' : 'leap', { at: tmp, loud: 0.7 }); }
    } else {
      const goal = ph === 'tickle' ? null : who === S ? seen : J[Math.max(0, theirGoal)], to = goal && !goal.own ? BED[goal.i] : LAMP, dx = to[0] - who.x, dy = to[1] - who.y, dz = to[2] - who.z, D = Math.hypot(dx, dy, dz) || 1; let gx, gy, gz, top = Math.max(17, (who.speed || 9) + 8);
      if (ph === 'tickle' || ph === 'down' || !goal) { const a = front + (ph === 'off' || ph === 'glow' ? (n ? 2.7 : -2.2) : 0.95); gx = LAMP[0] + Math.sin(a) * 17; gy = LAMP[1] + 9 + Math.sin(f.t * 1.2); gz = LAMP[2] + Math.cos(a) * 17; if (ph !== 'tickle' && Math.hypot(who.x - LAMP[0], who.z - LAMP[2]) > 34) { spotAt(Math.min(LONG[LONG.length - 1], along(set(me3, who.x, who.y, who.z)) + 17), tmp); gx = tmp[0]; gy = tmp[1] + 2; gz = tmp[2]; } p.face = yawTo(p.x, p.z, LAMP[0], LAMP[2]); p.lookUp = 0.25; }
      else if (ph === 'look') { const a = f.t * 0.9; gx = who.x - Math.sin(who.yaw) * 13 + Math.sin(a) * 8; gy = who.y + 2.5 * Math.sin(a * 1.3); gz = who.z - Math.cos(who.yaw) * 13 + Math.cos(a) * 8; }   // (at first he only swims round in front of you, because he is so happy)
      else if (D < 34) { const h = Math.hypot(dx, dz) || 1, sx = -dz / h, sz = dx / h; gx = to[0] + sx * 7.5 + dx / h * 2; gy = to[1] + 1.2 + 0.4 * Math.sin(f.t * 2); gz = to[2] + sz * 7.5 + dz / h * 2; p.face = yawTo(p.x, p.z, to[0], to[2]); const poke = Math.sin(f.t * 2.1); p.lookUp = poke > 0 ? 0.35 * Math.sin(f.t * 9) - 0.1 : 0; p.look = poke > 0 ? 0 : clamp(turnTo(p.yaw, yawTo(p.x, p.z, who.x, who.z)), -1.2, 1.2); shine = 0.7; }   // (beside it: nods at it, looks at you, nods again)
      else { spotAt(Math.min(along(to), along(set(me3, who.x, who.y, who.z)) + 20), tmp); const u = 18 / D; gx = (tmp[0] + who.x + dx * u) / 2; gy = (tmp[1] + who.y + dy * u) / 2 + 1; gz = (tmp[2] + who.z + dz * u) / 2; }
      gy = clamp(gy, rock(gx, gz) + 3, SEA - 3); dip(p, true, gx, gy, gz, top, 1.7, dt); p.fold = 0.25; p.flap = (p.flap + 1 - dt * 0.35) % 1; if (p.y > SEA - 2) p.y = SEA - 2;
    }
    f.shine = ease(f.shine, shine, 3, dt); set(tmp, p.x, p.y, p.z); kit.put(d, p, 1); beam(f, tmp, f.shine, dt); p.jaw = 0;
  }
  function beam(f, at, k, dt) { f.d.flash = ease(f.d.flash, k > 0.05 ? k * (0.75 + 0.25 * Math.sin(time * 6)) : 0.12, 6, dt); if (at[1] < SEA) { set(flashAt, at[0], at[1] + 2, at[2]); SPK.light(flashAt, 34, TEAL, 1.5 * k); fx.glow(flashAt, 6, TEAL, 0.16 * k); } }

  /* ================================================= Crumb on the beach ================================================= */
  const SHORE = [20, 0, 11];
  function crumbs(dt) {
    const c = crumb; if (!c) return; const p = c.p, q = c.d.pose; c.t += dt; p.t += dt; const t = c.t; c.d.shown = Math.hypot(SPK.cam[0] - SHORE[0], SPK.cam[2] - SHORE[2]) < 150 && SPK.cam[1] > SEA; let x = SHORE[0], z = SHORE[2], y = bed(x, z), yaw = PI, pitch = 0, roll = 0, fold = 1, look = 0, up = 0, jaw = 0, sit = 0, mood = 'sad', scale = 0.52;
    if (c.at === 'look') { up = -0.16 + 0.10 * Math.sin(t * 1.1); look = 0.30 * Math.sin(t * 0.8); jaw = c.talk > 0 ? 0.35 + 0.35 * Math.sin(t * 17) : 0; sit = 0.5; }
    else if (c.at === 'lean') { const k = sst(0.1, 1.5, t), w = sst(0.9, 1.6, t); z += 1.0 * k; y = bed(x, z); pitch = -0.52 * k; up = -0.3; fold = 1 - 0.7 * w; p.flap = (p.flap + dt * 3.4) % 1; roll = 0.12 * Math.sin(t * 19) * w; mood = 'surprised'; jaw = 0.5 * w; if (t > 1.75) { c.at = 'fall'; c.t = 0; } }
    else if (c.at === 'fall') { const k = clamp(t / 0.34, 0, 1); z += 1.0 + 1.9 * k; y = bed(x, z) + 0.5 * (1 - k); pitch = -0.52 - 0.6 * k; fold = 0.3; mood = 'surprised'; jaw = 1; if (k >= 1) { c.at = 'wet'; c.t = 0; set(tmp, x, SEA + 0.2, z + 0.6); fx.burst('splash', tmp, { size: 1.5, n: 26 }); sound.play('splash', { at: tmp, loud: 0.8 }); sound.play('squeak', { n: 1, at: tmp }); } }
    else if (c.at === 'wet') { const k = sst(0.35, 0.8, t), s = Math.exp(-Math.max(0, t - 1.1) * 1.6) * sst(0.95, 1.1, t); z += 2.9; y = Math.max(bed(x, z) - 0.1, SEA - 0.45); pitch = -1.0 * (1 - k); yaw = PI + 0.85 * sst(0.8, 1.4, t); roll = 0.3 * Math.sin(t * 34) * s; fold = 1 - 0.5 * s; mood = t < 1 ? 'surprised' : 'cross'; jaw = c.talk > 0 ? 0.3 + 0.4 * Math.sin(t * 17) : 0; if (s > 0.3 && Math.floor(t * 9) !== Math.floor((t - dt) * 9)) { set(tmp, x, y + 1.2, z); fx.burst('splash', tmp, { size: 0.7, n: 5 }); } }
    else if (c.at === 'wave') { const h = Math.abs(Math.sin(t * 3.4)); y = bed(x, z) + 0.8 * h; yaw = PI + 0.25 * Math.sin(t * 1.7); fold = 0.35; p.flap = (p.flap + dt * 2.4) % 1; up = 0.35; mood = 'happy'; jaw = 0.3; }
    else if (c.at === 'sleep') { sit = 1; up = -0.62; yaw = PI - 1.05; mood = 'asleep'; scale = 0.52 + 0.012 * Math.sin(t * 1.8); if (t < 2.4) { mood = 'sleepy'; up = -0.62 * sst(1.2, 2.4, t); jaw = 0.9 * Math.sin(PI * clamp((t - 0.2) / 1.1, 0, 1)); } }   // (a big yawn first)
    c.talk = Math.max(0, (c.talk || 0) - dt); p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.pitch = pitch; p.roll = roll; p.fold = fold; p.legs = 0; p.look = look; p.lookUp = up; p.jaw = jaw; p.turn = 0; p.glide = 0; kit.put(c.d, p, scale); q.sit = sit; q.mood = mood; q.moodK = 1;
  }

  /* ================================================= your dragon in a film ================================================= */
  const side = () => (kit.mate ? (two.host ? -1 : 1) : 0), back = a => Math.max(1, 1.3 / a), dune = p => { p[1] = Math.max(p[1], fly.bed(p[0], p[2]) + 1.5); return p; };   // (on an upright iPad the camera steps back, but not into the dune)
  function pose(x, y, z, yaw, pitch, roll) { S.x = x; S.y = y; S.z = z; S.yaw = yaw; S.pitch = pitch || 0; S.roll = roll || 0; S.turn = S.lift = S.slow = S.brake = S.breath = S.hide = 0; S.aim = null; S.near = S.hang = false; fly.wet = y < SEA; }
  function stand(x, z, yaw) { pose(x, fly.bed(x, z), z, yaw); fly.wet = false; S.fold = 1; S.legs = 0; S.glide = 0; S.speed = 0; S.beat = 0; }
  const P0 = [0, 0, 0], P1 = [0, 0, 0]; function ride(path, u, tip) { const a = path(clamp(u, 0, 1)), b = path(clamp(u + 0.02, 0.02, 1)), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; set(P0, a[0], a[1], a[2]); pose(a[0], a[1], a[2], Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)) * 0.8, tip || 0); S.fold = 0.05; S.legs = 1; S.glide = 0.3; S.speed = 12; S.beat = 0.95; }
  const smooth = P => SPK.scene.path ? SPK.scene.path(P) : u => { const n = P.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, x | 0), w = x - i; return [0, 1, 2].map(k => P[i][k] + (P[i + 1][k] - P[i][k]) * w); };
  const goFly = (x, y, z, yaw) => { pose(x, y, z, yaw); S.mode = 'fly'; S.speed = 12; S.fold = 0; S.legs = 1; S.park = S.parked = 0; S.beat = undefined; fly.cam.snap = true; };

  /* ---------- the first film: on the beach ---------- */
  function filmOne() {
    const X = SHORE[0], Z = SHORE[2], Y = bed(X, Z), sx = side() || -1, lone = side() ? 0 : 1, mx = X + sx * 6.6, mz = Z - 5.2; let up = null; crumb.at = 'look'; crumb.t = 0; const START = [X + 4 + sx * 6 * (side() ? 1 : 0), SEA + 9, Z + 24];
    SPK.scene.play({ shots: [
      { secs: 6.2, cam: (t, u, a) => ({ pos: dune([X + 1.8 - 0.6 * u, Y + 1.7, Z + (8.6 - 1.8 * u) * back(a)]), at: [X + sx * (1.6 + 2.0 * (back(a) - 1)), Y + 2.3, Z - 1], fov: 47 + 5 * (back(a) - 1) }), start() { S.mode = 'film'; crumb.talk = 1.7; }, step(t, dt) { stand(mx, mz, PI + sx * 0.35); S.aimYaw = -sx * 0.5; S.aimPitch = -0.35; if (t >= 3.1 && t - dt < 3.1) crumb.talk = 2.4; }, say: [[0.4, 'Crumb', 'It is dark down there.'], [3.1, 'Crumb', 'The fish cannot find their beds.']] },
      { secs: 5.4, cam: (t, u, a) => ({ pos: dune([X + 7.4 * back(a), Y + 1.9, Z + 4.8]), at: [X, Y + 1.9, Z + 1.0], fov: 50 }), start() { crumb.at = 'lean'; crumb.t = 0; }, step(t, dt) { stand(mx, mz, PI + sx * 0.35); S.aimYaw = -sx * 0.6; S.aimPitch = -0.3; if (t >= 3.3 && t - dt < 3.3) crumb.talk = 1.2; }, say: [[3.3, 'Crumb', 'And it is wet!']] },
      { secs: 5.0, cam: (t, u, a) => { const k = sst(0, 1, u); return { pos: dune([X - 1.5 - 2.5 * lone * (1 - k) + 7.5 * k, Y + 5 + 9 * k, Z - 15 - 3 * lone * (1 - k) - 3 * (back(a) - 1) + 16 * k]), at: [X + 2 - (4 + 9 * lone * (1 - k)) * (back(a) - 1) + 18 * k, Y + 3 + 5 * k, Z + 30 + 30 * k], fov: 50 + 14 * (back(a) - 1) }; }, start() { crumb.at = 'wave'; crumb.t = 0; const y0 = bed(mx, mz); up = smooth([[mx - 2.6 * lone, y0 + 0.6, mz], [mx + 0.8 - 1.6 * lone, y0 + 3.4, mz + 5], [mx + (START[0] - mx) * 0.6, y0 + 5.5, Z + 10], START]); sound.play('takeoff'); }, step(t, dt) { ride(up, sst(-0.6, 5.0, t) * 1.07 - 0.07, 0); S.aimYaw = S.aimPitch = 0; S.beat = 1.35; drawRing(dt); set(tmp, ring[0], SEA + 1, ring[2]); fx.beam(tmp, 70, 2.2, FOAM, 0.75); }, say: [[0.5, '', 'The sixth lamp sleeps on the sea floor.']] },
    ] }, () => { crumb.at = 'wave'; crumb.t = 0; goFly(START[0], START[1], START[2], PI); fly.cam.snap = false; kit.phase('out'); say('', 'Fly out over the sea. Follow the lights!'); });
  }

  /* ---------- the second film: she floats off, and the lamp burns ---------- */
  let whirlT = -1, burn = 0, rise = null; const bowl = [0, 0, 0];
  const L = (a, r, h) => [LAMP[0] + Math.sin(front + a) * r, LAMP[1] + h, LAMP[2] + Math.cos(front + a) * r], free = p => { p[1] = clamp(p[1], rock(p[0], p[2]) + 1.6, SEA - 1.2); return p; };
  /* the corals ring as they open, higher and higher */
  function pling(t, dt, every) { const n = Math.floor(t / every); if (t > 0 && n < 7 && dt < 0.3 && n !== Math.floor((t - dt) / every)) sound.play('crystal', { n, at: [S.x, S.y, S.z], loud: 0.45 }); }
  function off() {
    kit.phase('off'); kit.ui.pulse('power', false); kit.ui.arrow(null); unmark(); fly.anchor = null; S.air = 1; line.length = 0; const o = blub(), home = o.at.slice(), sx = side() || 1, spot = free(L(2.1 * sx, 14, 10)), look = yawTo(spot[0], spot[2], LAMP[0], LAMP[2]); set(bowl, LAMP[0], LAMP[1] + SPK.things.BOWL + 1.2, LAMP[2]); o.look = null; crowdT = 0; if (pal && !(mate() && !two.host)) { const a = front + (their() ? 2.7 : -2.2), p = pal.p; p.x = LAMP[0] + Math.sin(a) * 17; p.y = LAMP[1] + 9; p.z = LAMP[2] + Math.cos(a) * 17; p.yaw = yawTo(p.x, p.z, LAMP[0], LAMP[2]); }   // (Noodle is on her other side at once, and does not swim through the picture)
    const me = t => { pose(spot[0], spot[1] + 0.5 * Math.sin(t * 1.3), spot[2], look); S.fold = 0.1; S.legs = 1; S.glide = 0.2; S.beat = 0.55; S.aimPitch = 0.3; };
    rise = u => { const r = 9 * u * u, w = 5 * Math.sin(u * 2.6) * -sx; return [home[0] - Math.sin(front) * r + Math.cos(front) * w, Math.min(home[1] + 2.2 * sst(0, 0.1, u) + 25 * Math.pow(u, 1.5), SEA - 7), home[2] - Math.cos(front) * r - Math.sin(front) * w]; };
    const place = free(L(-0.30 * sx, 28, 13)), there = yawTo(place[0], place[2], LAMP[0], LAMP[2]) + 0.10 * sx, eye5 = free(L(-0.30 * sx - 0.10, 45.5, 18)); SPK.deep.room = 1; runR = 0;   // (place: where you hover when the light comes up the canyon towards you, and from where you swim on afterwards)
    SPK.scene.play({ shots: [
      { secs: 4.4, cam: (t, u) => ({ pos: free(L(-0.12, 18.6 - 2.0 * u, 20 - 0.8 * u)), at: [home[0], home[1] + 3.6, home[2]], fov: 55, roll: 0.025 * Math.sin(t * 21) * (1 - u) }), start() { S.mode = 'film'; sound.play('octopus', { n: 3, at: home }); fly.wide = 0; o.yaw = front - 0.12 + PI; }, step(t, dt) { me(t); toUs(o, 0.7); o.laugh = 1; o.sit = 0.8 + 0.06 * Math.sin(t * 23); if (Math.floor(t * 2.4) !== Math.floor((t - dt) * 2.4)) sound.play('tickle', { n: 2, at: home, loud: 0.7 }); }, say: [[0.2, 'Madame Blub', 'HA HA HA! Stop! I am awake!'], [2.6, 'Madame Blub', 'Oops! I sat on your lamp!']] },
      { secs: 6.2, cam: (t, u) => { const k = o.at[1] - home[1]; return { pos: free(L(-0.2, 18.5, 18 + 0.80 * k)), at: [LAMP[0] + (o.at[0] - LAMP[0]) * 0.85, home[1] + 1.6 + k * 0.97, LAMP[2] + (o.at[2] - LAMP[2]) * 0.85], fov: 56 }; }, start() { sound.play('pop', { n: 4, at: home }); sound.play('bubbles', { at: home }); fly.cam.shake = 0.6; }, step(t, dt) { me(t); drift(o, t / 6.2, dt); }, say: [[0.5, 'Madame Blub', 'That is why my bottom was cold!'], [3.6, 'Madame Blub', 'Toodle-oo, my darlings!']] },
      { secs: 5.4, cam: (t, u) => { const k = sst(0, 1, u); return { pos: free(L(0.3 - 0.9 * k, 17 - 2.5 * k, SPK.things.BOWL + 6 - 2.5 * k)), at: [bowl[0], bowl[1] + 1.8, bowl[2]], fov: 58 }; }, start() { whirl(); }, step(t, dt) { me(t); drift(o, 1, dt); if (t >= ALL_IN && t - dt < ALL_IN) kindle(); }, say: [[0.3, '', 'Look at them go!']] },
      /* the light runs out over the sand, a bright ring in the dark, and wherever it comes by the corals open */
      { secs: 3.7, cam: (t, u) => { const k = sst(0, 1, u); return { pos: free(L(0.5 + 0.25 * k, 29 + 8 * k, 24 + 5 * k)), at: [LAMP[0], LAMP[1] + 5, LAMP[2]], fov: 58 }; }, start() { if (!burn) kindle(); runR = 11; }, step(t, dt) { me(t); runR = 11 + 10.5 * t; pling(t - 0.2, dt, 0.42); }, say: [[0.6, '', 'The sixth lamp burns again!']] },
      /* ... up the canyon and over you */
      { secs: 3.9, cam: (t, u) => { const k = sst(0, 1, u); return { pos: free([eye5[0], eye5[1] + 1.2 * k, eye5[2]]), at: [place[0] + (LAMP[0] - place[0]) * 0.4, place[1] - 0.5 + 1.0 * k, place[2] + (LAMP[2] - place[2]) * 0.4], fov: 60 }; }, start() { runR = 14; sound.play('crystal', { n: 6, at: bowl }); }, step(t, dt) { runR = 14 + 9 * t + 3.4 * t * t; pling(t - 0.5, dt, 0.24); pose(place[0], place[1] + 0.4 * Math.sin(t * 1.3), place[2], there); S.fold = 0; S.legs = 1; S.glide = 0.15; S.beat = 0.6; S.aimPitch = 0.1; } },
    ] }, () => { gone(); shining(place, there); });
  }
  /* she looks at the camera, and a warm light from the camera's side falls on her: her face must be seen */
  const sun = [0, 0, 0], PEACH = [1.0, 0.72, 0.62]; function toUs(o, k) { const c = SPK.cam; o.look = set(eye, c[0], c[1], c[2]); const a = o.at, d = dist(c, a) || 1, u = Math.min(0.55, 11 / d); SPK.light(set(sun, a[0] + (c[0] - a[0]) * u, a[1] + 5 + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u), 26, PEACH, k); }
  function drift(o, u, dt) {   // up and away, laughing, in a cloud of bubbles; and then she waves goodbye
    o.sit = 1 - sst(0, 0.12, u); if (u < 1) toUs(o, 0.7 + 0.9 * sst(0.45, 0.62, u)); o.laugh = u < 0.5 ? 1 - 0.3 * u : Math.max(0.09, o.laugh - dt * 1.6); const p = rise(clamp(u, 0, 1)); o.at[0] = p[0]; o.at[1] = p[1]; o.at[2] = p[2]; o.shown = u < 1; if (!SPK.deep.puff || u > 0.75 || !dt) return;
    for (let k = 0; k < 3; k++) { const a = time * 2.3 + k * TAU / 3; set(P1, p[0] + Math.sin(a) * 4.5, p[1] - 2.5, p[2] + Math.cos(a) * 4.5); SPK.deep.puff(P1, k ? OUT : DOWN, dt, 'fire'); }
  }
  const DOWN = [0, -0.6, 0], OUT = [0, 0.5, 0]; function gone() { SPK.deep.room = 0; const o = blub(); o.sit = 0; o.laugh = 0; o.shown = false; o.look = null; if (whirlT < 0) whirl(); whirlT = Math.max(whirlT, 6); if (!burn) kindle(); }
  /* while she laughs, the jellies come from both rows and stand behind her in a half circle */
  let crowdT = 0; function gather(dt) { crowdT += dt; const e = 1 - Math.exp(-2.2 * dt); for (const j of J) { j.note += dt; j.since += dt; const a = front + PI + (j.i - 2) * 0.62, r = 13 + (j.i & 1), p = j.p, x = LAMP[0] + Math.sin(a) * r, y = LAMP[1] + SPK.things.BOWL + 3 + (j.i & 1) * 4 + 1.1 * Math.abs(Math.sin(crowdT * 3.4 + j.i * 0.8)), z = LAMP[2] + Math.cos(a) * r; p[0] += (x - p[0]) * e; p[1] += (y - p[1]) * e; p[2] += (z - p[2]) * e; show(j, p[0], p[1], p[2]); shine(j, 0.7); } }
  /* the jellies leave you and whirl round the bowl, faster and faster, until they are the flame */
  const HOP = 2.0, EACH = 0.44, LEAP = 0.62, ALL_IN = HOP + 4 * EACH + LEAP;   // (when the first one leaps, how long until the next one does, how long a leap takes)
  let danceT = 0, runR = 0, last_ = 0, flashT = 9; function whirl() { whirlT = 0; danceT = 0; for (const j of J) { if (!j.own) { j.own = 3; j.since = 9; } j.own = 3; j.in_ = false; j.w = [j.p[0], j.p[1], j.p[2]]; } rows[1].length = rows[2].length = 0; tune.length = 0; }
  function landed(j) { j.in_ = true; last_ = j.i; chime(j, 1); fx.burst('poof', bowl, { size: 0.9, n: 9, color: j.col }); fx.burst('star', bowl, { size: 1.1, n: 4 }); }
  function kindle() {
    burn = 0.01; const at = bowl[0] ? bowl : set(bowl, LAMP[0], LAMP[1] + SPK.things.BOWL + 1.2, LAMP[2]); sound.play('catch', { n: 4, at }); sound.play('crystal', { n: 4, at }); flashT = 0; fx.burst('poof', at, { size: 1.7, n: 12, color: BLUE }); fx.burst('star', at, { size: 2, n: 16 }); if (SPK.music.now !== 'deep') SPK.music.play('deep'); fly.cam.shake = Math.max(fly.cam.shake, 0.5);
  }
  function lampStep(dt) {
    if (whirlT >= 0) {
      whirlT += dt; if (burn > 0) danceT += dt; const k = sst(0, HOP, whirlT), spin = 1.65 * whirlT + 0.30 * whirlT * whirlT, e = sst(0, 1.3, whirlT); let in_ = 0;
      for (const j of J) {
        j.note += dt; const q = j.q, w = j.w; if (burn > 0) {   // out again: they dance round their own flame
          const t = danceT - 0.7 - 0.16 * j.i, u = sst(0, 1.3, t), a = 0.42 * time + j.i * TAU / 5, r = (9.6 + 1.6 * Math.sin(time * 0.5 + j.i * 2)) * u; j.in_ = true; if (q) { q.shown = t > 0; q.size = 0.4 + 0.6 * u; } if (t <= 0) continue; show(j, bowl[0] + Math.sin(a) * r, bowl[1] + 3.2 + 2.6 * Math.sin(time * 0.7 + j.i * 1.7) * u + 3 * Math.sin(PI * u), bowl[2] + Math.cos(a) * r); shine(j, 0.9);
        } else {
          const v = clamp((whirlT - HOP - EACH * j.i) / LEAP, 0, 1); if (v >= 1) { in_++; if (!j.in_) landed(j); if (q) q.shown = false; continue; } const a = spin * 1.1 + j.i * TAU / 5, r = (11 - 4.8 * k) * (1 - sst(0, 1, v)), h = 0.9 * Math.sin(time * 3.2 + j.i * 1.3) * (1 - v) + 3.5 * (1 - k) * Math.sin(j.i * 2.1), x = bowl[0] + Math.sin(a) * r, y = bowl[1] + 2.2 + h + 4.2 * Math.sin(PI * v) - 3.2 * v * v, z = bowl[2] + Math.cos(a) * r;
          if (q) q.size = 1 - 0.5 * v * v; show(j, w[0] + (x - w[0]) * e, w[1] + (y - w[1]) * e, w[2] + (z - w[2]) * e); shine(j, 0.6 + 0.5 * k + 0.3 * v);
        }
        if (q) set(j.p, q.at[0], q.at[1], q.at[2]);
      }
      if (in_ && !burn) { set(tmp, bowl[0], bowl[1] + 0.8, bowl[2]); fx.glow(tmp, 2.6 + 0.9 * in_, J[last_].col, 0.35 + 0.07 * in_); set(tmp, bowl[0], bowl[1] + 4, bowl[2]); SPK.light(tmp, 20 + 5 * in_, J[last_].col, 0.7 + 0.18 * in_); }   // (it glows in the colour of whoever has just come)
      if (whirlT < HOP) { tuneT -= dt; if (tuneT < 0) { tuneT = 0.40 - 0.10 * whirlT; tuneN = (tuneN + 1) % 5; chime(J[tuneN], 0.5); } }
    }
    if (flashT < 1.2) { flashT += dt; const k = sst(0, 0.08, flashT) * Math.exp(-flashT * 3.4); set(tmp, bowl[0], bowl[1] + 1.5, bowl[2]); fx.glow(tmp, 7 + 16 * flashT, FOAM, 1.1 * k); set(tmp2, bowl[0], bowl[1] + 7, bowl[2]); SPK.light(tmp2, 60, FOAM, 2.6 * k); }   // (one white flash, and the flame stands there)
    if (burn > 0) { burn = Math.min(1, burn + dt / 0.8); SPK.deep.burn = burn; const k = burn * (0.94 + 0.06 * Math.sin(time * 9)); if (kit.phase_ !== 'off') runR += dt * (18 + 0.5 * runR); SPK.deep.glow = clamp((runR - 6) / 235, 0.004, 1); SPK.deep.ring = 0.6 * sst(9, 14, runR) * sst(135, 70, runR); set(tmp, bowl[0], bowl[1] + 0.8, bowl[2]); fx.beam(tmp, 34, 2.4, BLUE, 0.5 * k); if (!sea()) { set(lampAt, bowl[0], bowl[1] + 2.2, bowl[2]); SPK.light(lampAt, 70, BLUE, 2.2 * k); fx.glow(lampAt, 9, BLUE, 0.55 * k); fx.glow(tmp, 3.4, FOAM, 0.8 * k); } }
  }
  let tuneN = 0;
  function shining(spot, look) { kit.phase('glow'); goFly(spot[0], spot[1], spot[2], look); fly.wet = true; S.speed = 8; fly.cam.snap = false; say('Noodle', 'Look! So many fish.'); if (pal) pal.happy = -0.5; if (crumb) { crumb.at = 'wave'; } }

  /* ---------- the last film: the whales, and up into the evening ---------- */
  function filmEnd() {
    kit.phase('end'); fly.anchor = null; kit.ui.arrow(null); line.length = 0; set(ring, PATH[0][0], SEA, PATH[0][2]); const w = SPK.deep.whales, sx = side(), X = SHORE[0], Z = SHORE[2], Y = bed(X, Z), me = free(L(sx > 0 ? 2.1 : -0.6, 18, 20)); let up = null, out = false; if (w) { w.t = 0; w.shown = true; }
    const base = [PATH[1][0], 0, PATH[1][2]];
    SPK.scene.play({ shots: [
      { secs: 8.6, cam: (t, u) => { const k = sst(0, 1, u); return { pos: free(L(0.70 + 0.12 * k, 33, 4)), at: [LAMP[0], LAMP[1] + 30 + 4 * k, LAMP[2]], fov: 70 }; }, start() { S.mode = 'film'; sound.play('whale', { at: [LAMP[0], LAMP[1] + 40, LAMP[2]] }); }, step(t, dt) { pose(me[0], me[1] + 0.6 * Math.sin(t), me[2], yawTo(me[0], me[2], LAMP[0], LAMP[2]) + 0.3); S.fold = 0.1; S.glide = 0.4; S.legs = 1; S.beat = 0.5; S.aimPitch = 0.6; if (w) w.t = Math.min(1, 0.13 + t * 0.072); if (t >= 4.4 && t - dt < 4.4) sound.play('whale', { at: [LAMP[0] + 20, LAMP[1] + 40, LAMP[2]] }); }, say: [[0.8, '', 'Listen! They sing.']] },
      /* out of the sea, in front of the low sun and over our heads. (Camera a hand above the water, looking out to sea) */
      { secs: 4.4, cam: (t, u, a) => ({ pos: [base[0] + 6 + sx * 5, SEA + 2.6, base[2] - 27 * Math.sqrt(back(a))], at: [base[0] + 4 + sx * 5, SEA + 5 + 5 * sst(0.25, 0.7, u), base[2] + 3], fov: 52 }), start() { evening(); if (w) { w.t = 1; w.shown = false; } const x = base[0] + sx * 5; up = smooth([[x, SEA - 13, base[2] + 18], [x, SEA - 2, base[2] + 6], [x, SEA + 9, base[2] - 8], [x, SEA + 12, base[2] - 24], [x, SEA + 14, base[2] - 46]]); out = false; }, step(t) { ride(up, (t - 0.5) / 4.3, 0); if (!out && S.y > SEA) { out = true; fly.splash(S.x, S.z, 1.2); sound.play('leap', { at: P0 }); } }, say: [] },
      /* Crumb sleeps on the beach, and your dragon flies round and round in front of the setting sun, also behind the end card. (Then the camera looks down a little, so that Crumb is above the card) */
      { secs: 5.8, cam: (t, u, a) => { const p = dune([X - 3.0, Y + 1.9, Z - 7.5 * back(a)]); return { pos: p, at: [X - 1.0, p[1] - 0.75 + 0.2 * u - 2.35 * sst(5.4, 7.2, t), Z + 4], fov: 56 - 2 * u }; }, start() { crumb.at = 'sleep'; crumb.t = 0; crumb.talk = 0; }, step(t, dt) { const a = 0.40 * (t - 3), c = Math.cos(a), q = Math.sin(a); SPK.light(set(tmp2, X - 2, Y + 3, Z - 2.8), 11, PEACH, 1.5); pose(X + 6 + 21 * q, Y + 9.8 + 1.0 * Math.sin(t * 0.9), Z + 62 - 13 * c, Math.atan2(-21 * c, -13 * q), 0, -0.22); S.turn = 0.25; S.fold = 0; S.glide = 0.35; S.legs = 1; S.beat = 0.8; if (t >= 3.2 && t - dt < 3.2) sound.play('snore', { n: 1, at: [X, Y + 1, Z] }); }, say: [[0.5, 'Crumb', 'Good night, little fish.']] },
    ], keep: true }, () => { evening(); if (w) { w.t = 1; w.shown = false; } if (!burn) kindle(); crumb.at = 'sleep'; crumb.t = Math.max(crumb.t, 3); if (!SPK.scene.on) again(); kit.phase('after'); sound.play('fanfare'); SPK.music.play('friends'); kit.finish('The sixth lamp burns!', 'And the seventh ... was a secret.', [['m4', 'Next chapter'], ['on', 'Fly on'], ['title', 'Back to the book']]); });
  }
  function again() { goFly(SHORE[0] + 6 + side() * 7, SEA + 15, SHORE[2] + 48, PI + 0.05); }   // (you fly on, into the sunset)
  let late = false; function evening() { if (!late) { late = true; SPK.sky.set('sunset', 0); } }

  /* ================================================= under water ================================================= */
  function below(dt) {
    const p = kit.phase_, c = kit.clock, flying = S.mode === 'fly'; fly.stage = null; kit.ui.pulse('stick', false); hold = Math.max(0, hold - dt); S.hang = hold > 0; const blows = S.breath > 0; tap = blows && !blew ? 0.35 : Math.max(0, tap - dt); blew = blows; stripes(dt); breathe(dt); joke(dt);
    if (p === 'out') { kit.phase('look'); return; }
    if (p === 'look') { kit.ui.arrow(null); way = 0; if (kit.at(2.6, dt)) say('Noodle', 'Look around! So many fish.'); if (!fly.input.flap) S.speed = Math.min(S.speed, 6.5 - 2.7 * sst(1, 3.5, c)); if (c < 3 && flying && fly.input.y < 0.2) S.pitch += (-0.34 - S.pitch) * (1 - Math.exp(-2 * dt)); if (flying && c > 3) current(HERE, 'look', dt); if (c > 8.5 || (c > 5.5 && from(BED[0]) < 26)) { kit.phase('wake'); say('Noodle', 'Over there! A little jelly, fast asleep.'); } if (c > 2) rouse(dt, true); return; }
    if (awake() < HERE2) { rouse(dt); next(); if (seen && flying) { const air = need(); if (air) guide(air, dt, FOAM, 20); else guide(BED[seen.i], dt, GOLD, 24); if (from(BED[seen.i]) < 30 && !T.taught && hold <= 0) { T.taught = true; say('Noodle', 'Wake it up! Press the glowing button.', true); } current(air || BED[seen.i], air ? 'air' : 'j' + seen.i, dt, carrot); } return; }
    /* two are awake: the grotto; and later, when all five are: down to the lamp */
    seen = null; if (!acts_().grotto) { toMouth(dt); return; }
    const d = Math.hypot(S.x - LAMP[0], S.z - LAMP[2]); if (p !== 'down' && p !== 'tickle') { kit.phase('down'); T.rest = 0; kit.ui.pulse('power', false); } S.near = false;
    if (kit.phase_ === 'down') { set(over, LAMP[0], LAMP[1] + 11, LAMP[2]); const air = need(); if (flying) { guide(air || over, dt, air ? FOAM : GOLD, air ? 20 : 0); current(air || over, air ? 'air' : 'lamp', dt, carrot); } if (kit.clock > 3.8 && !T.shh) { T.shh = 1; SPK.music.play(''); say('Noodle', 'Listen!', true); say('Noodle', 'Who is snoring down there?'); } if (d < 27) { acts3('blub'); return; } if (d < 0) { kit.phase('tickle'); if (!T.n) sound.play('octopus', { n: 0, at: blub().at }); blub().follow = true; SPK.deep.room = 1; mark(T.n, 3, 'arm'); if (!T.n) say('Noodle', 'Madame Blub! She sleeps on our lamp!', true); T.rest = T.n >= 3 ? 0.5 : 2.9; } return; }
    if (d > 62) { fly.anchor = null; kit.phase('down'); return; } S.air = Math.max(S.air, 0.4); tickle(dt);   // (down here nobody runs out of breath: Madame Blub's bubbles are full of air)
  }
  /* the way into the grotto: a round black hole in the wall of the canyon */
  const MOUTH = [101, -8.5, 245]; const acts_ = () => (SPK.acts ? SPK.acts.done : {}), acts3 = id => { if (parts.act) parts.act(id); else if (id === 'blub') off(); };
  function toMouth(dt) {
    if (kit.phase_ !== 'mouth') { kit.phase('mouth'); kit.ui.pulse('power', false); T.mouth = 0; best = 1e9; plug = pal ? 1 : 0; T.nudge = 0; T.stuck = 0; if (parts.hands) parts.hands(0, true); } if (parts.hands) parts.hands(dt); S.near = false; const d = from(MOUTH), flying = S.mode === 'fly', air = d < 24 ? null : need(); if (kit.at(2.4, dt)) say('', 'Look! A dark hole in the rock.');
    if (flying) { guide(air || MOUTH, dt, air ? FOAM : GOLD, air ? 20 : 0); halo(MOUTH, 7.5, J[0].col, 0.9 * sst(70, 40, d)); current(air || MOUTH, air ? 'air' : 'mouth', dt, carrot); } if (plug === 1 && kit.clock > 0.5 && kit.phase_ === 'mouth' && d < 44 && !T.stuck) { T.stuck = 1; say('Noodle', 'Oh no! I am stuck!', true); }
    if (plug === 1 && T.nudge === 0 && (d < 19 || kit.clock > 45)) { T.nudge = 0.01; if (parts.view) parts.view(true); if (pal) { sound.play('pop', { n: 0, at: MOUTH }); sound.play('tickle', { n: 1, at: MOUTH }); } }
    if (plug === 1 && T.nudge > 0) { S.hang = true; T.nudge += dt; if (T.nudge > 1.1) { plug = 2; T.nudge = 0.01; sound.play('pop', { n: 3, at: MOUTH }); sound.play('bubbles', { at: MOUTH }); fx.burst('pop', MOUTH, { size: 2.6 }); fx.burst('poof', MOUTH, { size: 2.2, n: 14 }); fly.cam.shake = Math.max(fly.cam.shake, 0.4); if (parts.plop) parts.plop(); say('Noodle', 'That noise was the cave!', true); if (pal) { pal.happy = 0; pal.p.vx = -26; pal.p.vy = 9; } } return; }
    if (plug === 2) { S.hang = true; T.nudge += dt; if (T.nudge > 2.4) acts3('grotto'); return; }
    if (d < 17 || kit.clock > 60) acts3('grotto');
  }
  /* which one next: the first that still sleeps, or one that is much nearer. With two children each gets its own */
  function next() {
    let b = null, bd = 1e9; const m = their(); for (const j of J) if (!j.own && j.i < HERE2) { const d = from(BED[j.i]) + j.i * 26 - (j === seen ? 12 : 0) + (m && !two.host && under(m) && j.i === theirGoal ? 70 : 0); if (d < bd) { bd = d; b = j; } } seen = b;
  }
  const FLAME = { at: [0, 0, 0], r: 27, up: 0 }, HERE = [60, 15.5, 203]; let theirGoal = -1, stall = 0, helped = 0;   // (HERE: from there one looks through the arch, down to the first jelly)
  /* nothing runs on for ever: when nothing has happened for a long while, the next thing happens by itself, wherever the child is */
  function patience(dt) {
    const p = kit.phase_; if (!dives || (p !== 'wake' && p !== 'down' && p !== 'tickle' && p !== 'look')) return; stall += dt; if (stall < Math.max(26, 50 - 8 * helped)) return; helped++; stall = 0;
    if (awake() < HERE2) { next(); if (seen) { wakeUp(seen.i, 1, true); say('', 'It woke up by itself. Good morning!', true); } } else if (p === 'tickle' && T.n < 3) { tickled(T.n + 1); if (T.n < 3) say('', 'Tickle, tickle!', true); }
  }
  /* breath: a SeaWing needs none. For the others there are springs of air: bubbles rise there from the floor to the surface, and one can swim through them at any height */
  const airAt = [0, 0, 0]; function need() {
    if (S.tribe === 'sea' || S.air > 0.34) return null; let b = null, bd = 55; for (const s of SPRINGS) { const d = Math.hypot(s[0] - S.x, s[2] - S.z); if (d < bd) { bd = d; b = s; } } if (!b) return null; if (!T.air) { T.air = 1; say('Noodle', 'Swim through the bubbles and breathe.', true); } return set(airAt, b[0], clamp(S.y, rock(b[0], b[2]) + 4, SEA - 4), b[2]);
  }
  function breathe(dt) { if (S.tribe === 'sea') return; T.gulp -= dt; for (const s of SPRINGS) if (Math.hypot(S.x - s[0], S.z - s[2]) < 7) { if (S.air < 0.7 && T.gulp <= 0) { sound.play('bubbles', { at: s }); T.gulp = 2; T.air = 0; } S.air = Math.min(1, S.air + dt * 1.6); } }

  /* ================================================= every picture ================================================= */
  function step(dt) {
    if (!live) return; time += dt; const p = kit.phase_, film = p === 'film' || p === 'off' || p === 'end'; talk(dt); crumbs(dt); if (pal) noodle(dt); if (whirlT < 0) { if (p === 'off') gather(dt); else if (p === 'tickle' && awake() === 5) audience(dt); else jellies(dt); } lampStep(dt); blubber(dt);
    if (film || p === 'after') { if (p === 'after' && fly.wet) S.air = 1; wasWet = fly.wet; return; }
    /* in and out of the water */
    if (fly.wet !== wasWet) {
      wasWet = fly.wet; S.round = 0; if (fly.wet) { dives++; near = 0; told = 1; idle = Math.min(idle, 3); sound.play('bubbles', { loud: 0.7 }); if (dives === 1) { SPK.music.play('deep'); line.length = 0; } }
      else { told = dry = near = 0; fly.anchor = null; kit.ui.pulse('power', false); S.aim = null; S.near = S.hang = false; if (S.air <= 0.02 && S.tribe !== 'sea') { pops++; fly.airTime = pops > 1 ? 120 : 60; say('', 'Phew! Breathe. Then dive in again.', true); told = 1; } const f = 20, x = S.x - Math.sin(S.yaw) * f, z = S.z - Math.cos(S.yaw) * f, s = spotAt(along(set(me3, x, 0, z)), tmp); if (awake() < 5 ? dives : true) set(ring, s[0] + clamp(x - s[0], -9, 9), SEA, s[2] + clamp(z - s[2], -9, 9)); }   // (the ring comes to where you are: dive in again right here)
    }
    S.aim = null; S.near = false; if (p === 'glow') { S.air = 1; if (parts.hands) parts.hands(dt); const h = Math.hypot(LAMP[0] - S.x, LAMP[2] - S.z), o = turnTo(S.yaw, yawTo(S.x, S.z, LAMP[0], LAMP[2])), k = sst(30, 17, h) * sst(1.45, 0.9, Math.abs(o)); if (kit.clock < dt * 1.5) { T.way = o > 0 ? 1 : -1; T.still = 9; } if (S.mode === 'fly') { const I = fly.input; T.still = Math.abs(I.x) > 0.15 || Math.abs(I.y) > 0.15 || I.flap ? 0 : T.still + dt; fly.anchor = T.still > 0.9 ? FLAME : null; set(FLAME.at, LAMP[0], LAMP[1] + 14.5, LAMP[2]); if (S.park > 0.05) { const a = T.way * 0.17 * S.park * dt, c = Math.cos(a), q = Math.sin(a), x = S.x - LAMP[0], z = S.z - LAMP[2]; S.x = LAMP[0] + x * c + z * q; S.z = LAMP[2] + z * c - x * q; } else if (k > 0 && S.y < LAMP[1] + 36) S.turn += ((o > 0 ? 1.05 : -1.05) - S.turn) * (1 - Math.exp(-3.4 * k * dt)); }   // (whoever does nothing hovers in front of the flame and is carried slowly round it; whoever steers swims where he likes, but round the flame and not through it)
      if (from(bowl) < 17) { if ((tuneT -= dt) < 0) { tuneT = 0.32; tuneN = (tuneN + 1) % 5; chime(J[tuneN], 0.5); set(tmp, S.x, S.y + 2, S.z); fx.burst('star', tmp, { size: 0.8, n: 2 }); } } if (kit.at(5.5, dt)) { if (parts.cry) parts.cry(); say('', 'Listen!'); } if (kit.clock > 9) { if (parts.act) acts3('road'); else filmEnd(); } return; }
    patience(dt); if (fly.wet || S.mode === 'plunge') { if (fly.wet) below(dt); } else above(dt);
    if (T.n >= 3 && awake() === 5 && !parts.act) { if (kit.phase_ !== 'tickle' || !fly.wet) T.rest -= dt; if (T.rest <= 0) off(); }
  }

  /* ---------- the camera: under water it steps back, so that the whole row of jellies is in the picture ---------- */
  const look0 = fly.look, M = [0, 0, 0], N = [0, 0, 0], D = [0, 0, 0], O0 = [0, 0, 0], Q = [0, 0, 0], was = [0, 0, 0, 0, 0, 0, 0, 0], DEEP = () => -999; let rise_ = 0, fresh = true;
  fly.look = function (dt, aspect) {
    if (!live || !fly.wet || (S.mode !== 'fly' && S.mode !== 'plunge')) { pull = ease(pull, 0, 3, dt); fresh = true; return look0.call(fly, dt, aspect); }
    /* (the usual camera jumps on top of whatever is under it, and in the canyon that is a wall every few seconds. So it is asked as if there were no ground at all, and rock and ground are looked after here, softly) */
    const jump = fly.cam.snap || fresh, land = SPK.land, H = land.H; let c; land.H = DEEP; try { c = look0.call(fly, dt, aspect); } finally { land.H = H; } fresh = false;
    const n = rows[1].length, parked = S.park > 0.05; let want = parked ? 0.25 : 0.22 + 0.14 * n; if (kit.phase_ === 'look') want = 0.55 * sst(0, 3.5, kit.clock); const o = fly.orbit.held ? 0.6 : 1; set(M, S.x, S.y + 1.9, S.z);
    /* not into the rock and not among the corals: the furthest place from which your dragon can be seen, now and in a moment */
    const p = c.pos, s = jump || !(dt > 0) || Math.hypot(M[0] - was[0], M[2] - was[2]) > 6 ? 0 : 0.5 / dt; for (let i = 0; i < 3; i++) { O0[i] = p[i] - M[i]; N[i] = M[i] + clamp((M[i] - was[i]) * s, -7, 7); D[i] = O0[i] + clamp((O0[i] - was[3 + i]) * s, -8, 8); }   // (N, D: where your dragon will be in half a second, and the camera seen from it)
    let k = 1 + pull; for (; k > 0.5; k -= 0.07) if (clear(M[0] + O0[0] * k, M[1] + O0[1] * k, M[2] + O0[2] * k, M) && clear(N[0] + D[0] * k, N[1] + D[1] * k, N[2] + D[2] * k, N)) break; const free_ = k >= 1 + pull - 0.001; pull = jump ? Math.min(want * o, k - 1) : free_ ? ease(pull, want * o, want < pull ? 2.4 : 1.1, dt) : ease(pull, k - 1, 5.5, dt); k = 1 + pull;
    if (dt > 0) for (let i = 0; i < 3; i++) { was[i] = M[i]; was[3 + i] = O0[i]; }
    for (let i = 0; i < 3; i++) p[i] = M[i] + O0[i] * k; duck(p); const y = Math.min(p[1], SEA - 0.8), vx = s ? clamp((p[0] - was[6]) * s * 0.6, -5, 5) : 0, vz = s ? clamp((p[2] - was[7]) * s * 0.6, -5, 5) : 0, up = Math.max(0, Math.max(rock(p[0], p[2]), rock(p[0] + vx, p[2] + vz)) + 1.6 - y); was[6] = p[0]; was[7] = p[2]; if (jump) rise_ = up; else if (dt > 0) rise_ = ease(rise_, up, up > rise_ ? 6 : 2, dt); p[1] = Math.min(y + rise_, SEA - 0.8);
    for (let i = 0; i < 3; i++) { const g = p[i] - M[i]; Q[i] = jump || !(dt > 0) ? g : Q[i] + (g - Q[i]) * (1 - Math.exp(-10 * dt)); p[i] = M[i] + Q[i]; } p[1] = Math.max(p[1], H(p[0], p[2]) + 1.1); return c;
  };
  /* the two great arches of rock over the canyon: from here, to there. (Nobody bumps into them, but the camera must not look into one) */
  const ARCH = [[42, 11.5, 218, 93, 11, 206], [66, -1, 250, 108, -3, 246]];
  /* the camera ducks when it follows you through underneath, or the rock would fill the picture */
  function duck(p) { for (const A of ARCH) { const x = A[3] - A[0], z = A[5] - A[2], l = Math.hypot(x, z), t = clamp(((p[0] - A[0]) * x + (p[2] - A[2]) * z) / (l * l), 0.04, 0.96), side_ = Math.abs((p[0] - A[0]) * z - (p[2] - A[2]) * x) / l, y = A[1] + (A[4] - A[1]) * t + 0.92 * t * (1 - t) * l, low = y - 0.062 * l - 3; if (side_ < 15 && S.y < y && p[1] > low) p[1] += (low - p[1]) * sst(15, 7, side_) * sst(y, y - 4, S.y); } }
  function clear(x, y, z, M) {
    if (rock(x, z) + 3 > Math.min(y + 1.5, SEA - 1) || rock((x + M[0]) / 2, (z + M[2]) / 2) + 1 > (y + M[1]) / 2 + 1) return false; const dx = M[0] - x, dy = M[1] - y, dz = M[2] - z, l2 = dx * dx + dy * dy + dz * dz;
    for (const A of ARCH) { const l = Math.hypot(A[3] - A[0], A[5] - A[2]), r = 0.062 * l + 1.4; for (let i = 0; i <= 10; i++) { const t = 0.05 + i * 0.09, px = A[0] + (A[3] - A[0]) * t - x, py = A[1] + (A[4] - A[1]) * t + 0.92 * t * (1 - t) * l - y, pz = A[2] + (A[5] - A[2]) * t - z, u = clamp((px * dx + py * dy + pz * dz) / l2, 0, 0.85); if (Math.hypot(px - dx * u, py - dy * u, pz - dz * u) < r) return false; } } return true;
  }

  /* ================================================= starting, stopping, playing together ================================================= */
  function start(from_) { plug = 0;
    places(); live = true; time = 0; dives = pops = near = told = dry = 0; seen = null; quiet = 0; last = ''; line.length = 0; wasWet = false; whirlT = -1; burn = danceT = runR = 0; flashT = 9; SPK.deep.ring = SPK.deep.room = 0; late = false; idle = lost = aid = 0; best = 1e9; key = ''; way = 0; pull = 0; hold = tap = calm = 0; blew = lit = false; ripple = 0; theirGoal = -1; stall = helped = reel = 0;
    Object.assign(T, { n: 0, both: false, out: 0, mine: 0, hers: 0, rest: 0, laugh: 0, wait: 0, tick: 0, snore: 2, taught: false, joke: 0, carried: 0, shh: 0, air: 0, gulp: 0, scold: -9, still: 0, lift: 0, high: 11, side: 1, hot: 9, theirHot: 9 }); bedtime(); const o = blub(); o.sit = 1; o.laugh = 0; o.look = null; o.follow = false; o.shown = true; if (SPK.deep.whales) { SPK.deep.whales.t = 0; SPK.deep.whales.shown = false; } SPK.deep.glow = 0; fly.airTime = AIR;
    lamp = kit.thing('lamp', LAMP.slice(), { yaw: 0.6, lit: 0 }); crumb = { d: kit.add({ tribe: 'ice', baby: 1, light: 1 }), p: kit.pilot(SHORE[0], bed(SHORE[0], SHORE[2]), SHORE[2], PI), at: 'look', t: 0, talk: 0 }; pal = null; if (!shiner()) hire();
    kit.count = 0; kit.mood(''); kit.murk(0); SPK.music.play('bay'); mark(0, 5); showPull(); if (kit.sparks) kit.sparks(kit.brave ? parts.sparksBrave || [] : parts.sparks || []); if (from_ > 0 && parts.from) { showPull(); parts.from(from_); return; } kit.phase('film'); filmOne();
  }
  function stop() { live = false; parts.stretch = 0; if (parts.stop) parts.stop(); fly.airTime = USUAL; fly.anchor = fly.stage = null; S.beat = undefined; S.aimYaw = S.aimPitch = 0; line.length = 0; tune.length = 0; crumb = pal = lamp = null; whirlT = -1; burn = 0; kit.ui.pulse('stick', false); unmark(); if (late) { late = false; SPK.sky.set('noon', 1.5); } }   // (softly, because a page is still turning. The land was lit for noon: it has to be noon again, or the next chapter would not light it anew)

  /* twenty times a second: my jellies (one bit each), tickles, which arm and how much; and Noodle, if this iPad flies him */
  const r2 = v => Math.round(v * 100) / 100;
  function share() { let b = 0; for (const i of rows[1]) b |= 1 << i; const o = { j: b, k: T.n, m: r2(T.mine), h: T.hot < 0.25 ? 1 : 0, g: seen ? seen.i : -1 }; if (pal && two.host) o.f = two.pack(pal.d.pose, 0, pal.shine); return o; }
  function heard(w, c) {
    const num = v => typeof v === 'number' && Number.isFinite(v); if (num(w.j)) for (let i = 0; i < 5; i++) if (w.j >> i & 1 && whirlT < 0) heardWake(i, 2); if (num(w.k) && w.k > T.n) learn(w.k); if (num(w.m)) T.hers = clamp(w.m, 0, 1); if (w.h === 1) T.theirHot = 0; if (num(w.g)) theirGoal = Math.min(w.g | 0, HERE2 - 1);
    if (!two.host && pal && w.f) { if (!pal.g) pal.g = new two.Ghost(); pal.g.put(c, w.f, 'fly', null, S.t); }
  }
  function learn(n) { n = clamp(n | 0, 0, 3); if (n > T.n && !parts.act) { const p = kit.phase_; if (awake() < 5) for (let i = 0; i < 5; i++) if (!J[i].own) wakeUp(i, 2, false); tickled(n); if (p !== 'tickle' && n < 3) T.rest = 0; } }
  function news(m) { if (!live) return; if (m.t === 'wake') heardWake(clamp(m.i | 0, 0, 4), m.y ? 1 : 2); else if (m.t === 'tick') learn(m.n); }
  function alone() { for (const i of rows[2]) { J[i].own = 1; rows[1].push(i); } rows[2].length = 0; if (live) { T.both = false; if (!pal && !(SPK.acts && SPK.acts.now) && S.tribe !== 'sea' && kit.phase_ !== 'after') { hire(); if (fly.wet) { pal.p.x = S.x + 14; pal.p.y = S.y; pal.p.z = S.z + 6; } } } }

  /* what the new acts (a3.js) use of all this */
  Object.defineProperties(parts, Object.getOwnPropertyDescriptors({
    say, talk, mark, unmark, chime, wakeUp, heardWake, jellies, show, shine, halo, current, crumbs, lampStep, blubber, noodle, hire, pose, goFly, set, from, dist, dance, curl, round, reach, look0, duckle, off, share, heard, awake, filmEnd, kindle, whirl, free, evening, places, audience, breathe, stripes, rock, side, their, tune, REACH, LAMP_: () => LAMP, MOUTH, bowl, AIR,
    get time() { return time; }, set time(v) { time = v; }, get pal() { return pal; }, set pal(v) { pal = v; }, get aid() { return aid; }, get idle() { return idle; }, set calmDown(v) { idle = Math.min(idle, v); lost = 0; aid = 0; best = 1e9; key = ''; }, set pull(v) { pull = v; }, set wet(v) { wasWet = v; dives = Math.max(dives, 1); near = 0; told = 1; }, set burning(v) { burn = v; whirlT = 9; runR = 400; }, get tap() { return tap; },
    tickle, tickled, clear3() { hold = tap = calm = 0; }, bed2(i, p) { BED = BED.map(q => q.slice()); BED[i] = p.slice(); set(J[i].p, p[0], p[1], p[2]); }, hush() { line.length = 0; quiet = 0; }, press(dt) { const on = S.breath > 0; tap = on && !blew ? 0.35 : Math.max(0, tap - dt); blew = on; return tap > 0 || kit.held > 0.12; }, get front() { return front; }, set stall(v) { stall = v; },
  }));
  SPK.chapters[3] = {
    name: 'The Lamp Under the Sea', short: 'Wake the lamp on the sea floor', needs: ['deep'], hour: 'noon', prepare: [() => parts.build && parts.build(0), () => parts.build && parts.build(1), () => parts.build && parts.build(2), () => dragon.prepare('sea', { light: 1 }), () => dragon.prepare('ice', { light: 1, baby: 1 })],
    begin() { places(); if (parts.begin) parts.begin(); }, start, stop, step, share, heard, news, alone, more() { kit.phase('after'); unmark(); if (S.mode === 'film') again(); },
    job: (tribe, friend) => (tribe === 'sea' ? (friend ? 'You are the light in the dark' : 'You shine and wake the jellies') : friend === 'sea' ? 'You wake and lead the jellies' : friend ? 'You both wake the jellies' : 'You wake the jellies, Noodle shines'),
    T, J, rows, parts,
  };
})();
