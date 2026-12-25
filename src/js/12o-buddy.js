/* ===================== Your helper (the eighth wish list) ===================== */
// Everyone has a little glowing helper of their own that floats along beside them, in a colour they pick and with a
// name they give it. It belongs to the player, not to a world: it is kept on their own iPad and comes along to every
// world, their own or someone else's. It never gets bigger (it fits wherever you do, and is never in the way: it is
// only drawn beside you); growing shows as a halo, wings, a sash and a crown. It grows by doing things together, and
// each level brings a new way of helping:
//   1  lights up dark places, and keeps you company
//   2  warns you when a monster is near, and knows the way home
//   3  brings things lying on the ground over to you
//   4  mends your hearts little by little, and catches you when you fall
//   5  dazzles monsters that come too close
// It is always friendly. The round Helper button (or H) opens its page: name, colour, how far to the next level, the
// way home, and "have a rest" to put it away.
const BUDDY_COLORS = [['Gold', '#ffd24a'], ['Blue', '#5ab4ff'], ['Pink', '#ff8ad0'], ['Green', '#6ae07a'], ['Purple', '#b98aff'], ['Orange', '#ff9a4a']];   // (new colours go on the end)
const BUDDY_SPARK = [5, 2, 4, 1, 3, 0];   // (which sparkle goes with each colour)
const BUDDY_LEVELS = [0, 60, 180, 400, 800];   // what it takes to be level 1, 2, 3, 4 and 5
const BUDDY_POWERS = ['Lights up dark places, and keeps you company', 'Warns you when a monster is near, and knows the way home', 'Brings things lying on the ground over to you', 'Mends your hearts little by little, and catches you when you fall', 'Dazzles monsters that come too close'];
const BUDDY_CHAT = ['What shall we build today, %?', 'I like it here.', 'You are doing really well, %!', 'Ooh, what is over there?', 'I am right beside you.', 'This is fun!', 'Have you had something to eat, %?', 'I wonder what is under that hill.'];
const BUD = { x: 0, y: 0, z: 0, set: false, sayT: 50, warnT: 0, scanT: 0, healT: 0, zapT: 0, xpT: 0, saveT: 0, mined: -1, kills: -1, crafted: -1, hp: 20, hurtAt: -99, caught: false, safe: null, dirty: false, level: 0 };
function buddy() {
  let b = PROFILE.buddy;
  if (!b || typeof b !== 'object') b = PROFILE.buddy = { on: 1, c: randInt(0, BUDDY_COLORS.length - 1), xp: 0, name: '' };
  b.c = clamp(b.c | 0, 0, BUDDY_COLORS.length - 1); b.xp = clamp(+b.xp || 0, 0, 1e6); b.name = cleanName(b.name).slice(0, 12);
  return b;
}
const buddyName = () => buddy().name || 'Glim';
const buddyLevelOf = xp => { let l = 1; for (let i = 1; i < BUDDY_LEVELS.length; i++) if (xp >= BUDDY_LEVELS[i]) l = i + 1; return l; };
const buddyLevel = () => buddyLevelOf(buddy().xp);
const buddyOut = () => !!buddy().on && game.state === 'playing' && game.player.alive;
const buddyHex = () => BUDDY_COLORS[buddy().c][1];
/* what the others are told about your helper, along with where you are: is it out, its colour and its level */
const buddyState = () => { const b = buddy(); return b.on ? 1 | (b.c << 1) | ((buddyLevel() - 1) << 4) : 0; };
function buddySay(text, quiet) {
  chat(buddyName() + ': ' + text.replace('%', playerName()), buddyHex());
  if (!quiet) sfx('buddyChirp', BUD.x, BUD.y, BUD.z);
}
function buddyXp(n) {
  const b = buddy(), before = buddyLevelOf(b.xp);
  b.xp += n; BUD.dirty = true;
  const now = buddyLevelOf(b.xp);
  if (now > before) {   // it grew!
    saveProfile(); BUD.dirty = false;
    bigText(buddyName() + ' grew! Level ' + now, 2.5);
    sfx('buddyLevel'); partyEffect(BUD.x, BUD.y, BUD.z);
    buddySay('I can do something new! ' + BUDDY_POWERS[now - 1] + '.', true);
  }
}
/* where it floats: ahead of you and off to your right (at the edge of what you see, never in the way), bobbing */
function buddySpot(x, y, z, yaw, t, ph) {
  return [x - Math.sin(yaw) * 1.5 + Math.cos(yaw) * 1.0, y + 1.3 + Math.sin(t * 2.2 + ph) * 0.08, z - Math.cos(yaw) * 1.5 - Math.sin(yaw) * 1.0];
}
const aMonster = type => { const n = mobName(type).toLowerCase(); return (/^[aeiou]/.test(n) ? 'An ' : 'A ') + n; };
function buddyTick(game, dt) {
  const b = buddy(), pl = game.player, w = game.world;
  if (game.state !== 'playing' || !w) return;
  const tb = el('tb-buddy');
  if (tb && tb.hidden) tb.hidden = false;
  if (!b.met) {
    b.met = 1; saveProfile();
    chat('A little light floats up to you. It is your very own helper! Tap the Helper button' + (game.touchOn ? '' : ' (or press H)') + ' to give it a name and pick its colour. The more you do together, the more it can help you.', buddyHex());
  }
  if (!buddyOut()) { BUD.set = false; return; }
  // floating along beside you
  const [tx, ty, tz] = buddySpot(pl.x, pl.y, pl.z, pl.yaw, game.t, 0), k = Math.min(1, dt * 5);
  if (!BUD.set || Math.hypot(tx - BUD.x, ty - BUD.y, tz - BUD.z) > 14) { BUD.x = tx; BUD.y = ty; BUD.z = tz; BUD.set = true; }
  else { BUD.x += (tx - BUD.x) * k; BUD.y += (ty - BUD.y) * k; BUD.z += (tz - BUD.z) * k; }
  if (Math.random() < dt * 5 && PARTICLES.length < 1400) PARTICLES.push({ x: BUD.x + randRange(-0.15, 0.15), y: BUD.y + randRange(-0.05, 0.25), z: BUD.z + randRange(-0.15, 0.15), vx: 0, vy: -0.25, vz: 0, life: 0.6, tile: TILE['laser_' + BUDDY_SPARK[b.c]], u: 0, v: 0, us: 16, size: 0.035, grav: 0, bright: 1 });
  // growing: time together, and the things you do
  const S = game.stats, lvl = buddyLevel();
  if (BUD.mined < 0) { BUD.mined = S.mined | 0; BUD.kills = S.kills | 0; BUD.crafted = S.crafted | 0; BUD.hp = pl.health; }
  if ((BUD.xpT += dt) >= 10) { BUD.xpT = 0; buddyXp(1); }
  const dm = (S.mined | 0) - BUD.mined, dk = (S.kills | 0) - BUD.kills, dc = (S.crafted | 0) - BUD.crafted;
  if (dm > 0) buddyXp(Math.min(dm, 5) * 0.25);
  if (dk > 0) buddyXp(Math.min(dk, 3) * 3);
  if (dc > 0) buddyXp(Math.min(dc, 4) * 0.5);
  BUD.mined = S.mined | 0; BUD.kills = S.kills | 0; BUD.crafted = S.crafted | 0;
  if ((BUD.saveT += dt) > 30) { BUD.saveT = 0; if (BUD.dirty) { BUD.dirty = false; saveProfile(); } }
  if (pl.health < BUD.hp) BUD.hurtAt = game.t;
  BUD.hp = pl.health;
  const busy = game.uiOpen || game.paused || !!RACE;
  // 1: company
  if ((BUD.sayT -= dt) <= 0 && !busy) {
    BUD.sayT = randRange(100, 220);
    const night = game.dim === 'over' && w.time > 0.52 && w.time < 0.6;
    buddySay(pl.health <= 8 ? 'You are hurt, %. Eat something and stay close to me.' : pl.food <= 6 ? 'I can hear your tummy rumbling, %! Time for a snack.' : night ? 'It is getting dark. Shall we find somewhere cosy?' : BUDDY_CHAT[randInt(0, BUDDY_CHAT.length - 1)]);
  }
  // 2: a monster is near
  if (BUD.warnT > 0) BUD.warnT -= dt;
  if (lvl >= 2 && (BUD.scanT -= dt) <= 0) {
    BUD.scanT = 0.5;
    let near = null, nd = 12;
    for (const e of game.entities) { if (!e.mob || e.dead || e.removed || !MOB_DEFS[e.type].hostile || e.stun > 0) continue; const d = Math.hypot(e.x - pl.x, e.y - pl.y, e.z - pl.z); if (d < nd) { nd = d; near = e; } }
    if (near && BUD.warnT <= 0 && game.mode === 'survival') {
      BUD.warnT = 25;
      const a = ((Math.atan2(-(near.x - pl.x), -(near.z - pl.z)) - pl.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
      buddySay('Careful! ' + aMonster(near.type) + ' is ' + (Math.abs(a) < 0.8 ? 'just ahead' : Math.abs(a) > 2.3 ? 'behind you' : a > 0 ? 'on your left' : 'on your right') + '!', true);
      sfx('buddyWarn', BUD.x, BUD.y, BUD.z);
    }
    // 5: too close, and it is dazzled
    if (lvl >= 5 && near && nd < 5 && BUD.zapT <= 0) {
      BUD.zapT = 6;
      for (const e of game.entities) {
        if (!e.mob || e.dead || e.removed || !MOB_DEFS[e.type].hostile || Math.hypot(e.x - pl.x, e.y - pl.y, e.z - pl.z) > 6) continue;
        if (e.proxy) MP.send({ t: 'bzap', e: e.nid }); else buddyDazzle(e);
        for (let i = 0; i < 6 && PARTICLES.length < 1400; i++) PARTICLES.push({ x: e.x + randRange(-0.3, 0.3), y: e.y + e.h * randRange(0.3, 1), z: e.z + randRange(-0.3, 0.3), vx: 0, vy: 0.8, vz: 0, life: 0.5, tile: TILE['laser_' + BUDDY_SPARK[b.c]], u: 0, v: 0, us: 16, size: 0.08, grav: 0, bright: 1 });
      }
      sfx('buddyZap', BUD.x, BUD.y, BUD.z);
    }
  }
  if (BUD.zapT > 0) BUD.zapT -= dt;
  // 4: mending, and catching
  if (lvl >= 4) {
    if (pl.health < 20 && game.t - BUD.hurtAt > 8 && (BUD.healT += dt) >= 5) { BUD.healT = 0; pl.health = Math.min(20, pl.health + 1); BUD.hp = pl.health; ui.hearts = -2; }
    if (!pl.onGround && pl.fallDist > 4.5 && !pl.flying && !pl.riding && !pl.chute && game.mode === 'survival') {
      pl.partyT = Math.max(pl.partyT || 0, 0.8); pl.vy = Math.max(pl.vy, -8);
      if (!BUD.caught) { BUD.caught = true; buddySay('Got you!', true); sfx('buddyChirp', BUD.x, BUD.y, BUD.z); }
      // out of the bottom of a world with nothing under it (a sky island): back to where you last stood on firm ground
      if (pl.y < 0 && BUD.safe && BUD.safe.w === w) {
        const s = BUD.safe, firm = solidGround(w.getBlock(Math.floor(s.x), Math.floor(s.y - 0.5), Math.floor(s.z)));
        [pl.x, pl.y, pl.z] = firm ? [s.x, s.y + 0.05, s.z] : landNear(w, s.x, s.y, s.z, 0, [0, 1, 2, 3, 4, 6]) || game.spawnPos();
        pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0;
        toast(buddyName() + ' carried you back up!', 3);
      }
    } else if (pl.onGround) {
      BUD.caught = false;
      if (!pl.riding && !CARN.seat && solidGround(w.getBlock(Math.floor(pl.x), Math.floor(pl.y - 0.5), Math.floor(pl.z)))) BUD.safe = { w, x: pl.x, y: pl.y, z: pl.z };
    }
  }
  // 3: things on the ground come over (things lying about are each player's own, so this is the same for a guest)
  // But not what you threw away on purpose, nor what has no room in your bag; and it gives up after a few tries on
  // something it can't get to you (behind glass, say), until you have been away and come back.
  if (lvl >= 3) for (const e of game.entities) {
    if (e.type !== 'item' || e.removed || e.thrown || e.pickup > 0 || e.reel > 0) continue;
    if (Math.hypot(e.x - pl.x, e.y - pl.y, e.z - pl.z) >= 6) e.pulls = 0;
    else if ((e.pulls | 0) < 5 && buddyFits(pl, e)) { e.pulls = (e.pulls | 0) + 1; e.reel = 0.6; }
  }
}
const buddyFits = (pl, e) => (e.dmg || e.tag ? pl.inv.slice(0, 36).some(s => !s) : pl.room(e.id) > 0);
function buddyDazzle(e) { e.frozen = Math.max(e.frozen || 0, 3); e.stun = 3; e.fuse = 0; }
/* (the host) a guest's helper dazzled a monster */
function buddyZapMsg(game, r, m) {
  const e = game.entities.find(q => q.nid === m.e && q.mob && !q.dead && !q.removed);
  if (e && MOB_DEFS[e.type].hostile && ((r.buddy >> 4) & 7) >= 4 && Math.hypot(e.x - r.tx, e.z - r.tz) < 9) buddyDazzle(e);
}
/* the light it gives: dark places are never quite dark while it is out */
function buddyLight(s) {
  if (!buddyOut()) return;
  const k = 0.2 + buddyLevel() * 0.04, m = s.minLight || [0.035, 0.035, 0.035];
  s.minLight = [Math.max(m[0], k), Math.max(m[1], k), Math.max(m[2], k * 0.92)];
}

/* ---- drawing: yours, and everyone else's beside them ---- */
const _bm = M4.create();
function drawBuddy(x, y, z, yaw, c, level, t, cam) {
  const m = MODELS['buddy_' + clamp(level, 1, 5)], P = PROG.entity;
  if (!m) return;
  gl.uniform1f(P.u.uBright, 1);
  gl.uniform4fv(P.u.uTint, [0, 0, 0, 0]);
  M4.identity(_bm); M4.translate(_bm, _bm, x - cam.x, y - cam.y, z - cam.z); M4.rotY(_bm, _bm, yaw + Math.PI); M4.scale(_bm, _bm, m.scale, m.scale, m.scale);
  const f = Math.sin(t * 9) * 0.5;
  drawModel(m, _bm, { lwing: [0, 0, 0.5 + f], rwing: [0, 0, -0.5 - f], halo: [0, t * 1.5, 0], sash: [0, -t, 0] }, hexRGB(BUDDY_COLORS[clamp(c, 0, BUDDY_COLORS.length - 1)][1]).map(v => v / 255));
}
function drawBuddies(game, t, cam) {
  const pl = game.player;
  if (buddyOut() && BUD.set) drawBuddy(BUD.x, BUD.y, BUD.z, Math.atan2(-(pl.x - BUD.x), -(pl.z - BUD.z)), buddy().c, buddyLevel(), t, cam);   // (yours looks at you)
  for (const r of MP.remotes.values()) {
    if (!r.has || !r.alive || !(r.buddy & 1) || r.riding === 'rocket') continue;
    const [x, y, z] = buddySpot(r.x, r.y, r.z, r.yaw || 0, t, 1.7);
    if ((x - cam.x) * (x - cam.x) + (z - cam.z) * (z - cam.z) > R.fogEnd * R.fogEnd) continue;
    drawBuddy(x, y, z, (r.yaw || 0) + Math.PI, (r.buddy >> 1) & 7, ((r.buddy >> 4) & 7) + 1, t, cam);
  }
}

/* ---- its page ---- */
function openBuddyMenu() {
  if (game.state !== 'playing' || game.uiOpen) return;
  const root = el('buddy-menu') || document.body.appendChild(h('div', { id: 'buddy-menu', class: 'planet-pick', role: 'dialog', 'aria-label': 'Your helper' }));
  const close = () => { root.hidden = true; game.uiOpen = false; saveProfile(); if (!game.touchOn && !game.dragLook) game.requestPointer(); };
  const draw = () => {
    const b = buddy(), lvl = buddyLevel(), next = BUDDY_LEVELS[lvl], pl = game.player;
    root.textContent = '';
    const box = h('div', { class: 'panel buddy-panel' });
    const head = h('h3', { text: buddyName() + ', your helper' });
    box.appendChild(head);
    box.appendChild(h('p', { class: 'race-info', id: 'buddy-level', text: 'Level ' + lvl + ' of 5' + (next ? ': ' + Math.floor(b.xp - BUDDY_LEVELS[lvl - 1]) + ' of ' + (next - BUDDY_LEVELS[lvl - 1]) + ' to the next level' : ': all grown up!') }));
    const bar = h('div', { class: 'buddy-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(next ? Math.round((b.xp - BUDDY_LEVELS[lvl - 1]) / (next - BUDDY_LEVELS[lvl - 1]) * 100) : 100) });
    bar.appendChild(h('i', { style: 'width:' + (next ? clamp((b.xp - BUDDY_LEVELS[lvl - 1]) / (next - BUDDY_LEVELS[lvl - 1]) * 100, 0, 100) : 100) + '%;background:' + buddyHex() }));
    box.appendChild(bar);
    const ul = h('ul', { class: 'buddy-powers' });
    BUDDY_POWERS.forEach((p, i) => ul.appendChild(h('li', { class: i < lvl ? 'got' : 'not', text: (i < lvl ? 'Level ' + (i + 1) + ': ' + p : 'Level ' + (i + 1) + ': a surprise!') })));
    box.appendChild(ul);
    const nameRow = h('label', { class: 'buddy-name' });
    nameRow.appendChild(h('span', { text: 'Its name:' }));
    const inp = h('input', { type: 'text', id: 'buddy-name', maxlength: '12', value: b.name, placeholder: 'Glim', autocomplete: 'off' });
    inp.addEventListener('change', () => { b.name = inp.value = cleanName(inp.value).slice(0, 12); saveProfile(); head.textContent = buddyName() + ', your helper'; });   // (the page is not drawn anew: the button being tapped would be gone before its click came)
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
    nameRow.appendChild(inp);
    box.appendChild(nameRow);
    const cols = h('div', { class: 'buddy-colors', role: 'group', 'aria-label': 'Colour' });
    BUDDY_COLORS.forEach(([n, hex], i) => { const c = h('button', { type: 'button', class: 'buddy-color' + (i === b.c ? ' on' : ''), 'aria-label': n, 'aria-pressed': i === b.c ? 'true' : 'false', style: 'background:' + hex }); c.addEventListener('click', () => { b.c = i; sfx('click'); saveProfile(); draw(); }); cols.appendChild(c); });
    box.appendChild(cols);
    if (lvl >= 2) {
      const home = h('button', { type: 'button', class: 'planet-cancel', id: 'buddy-home', text: 'Which way is home?' });
      home.addEventListener('click', () => { close(); const s = game.spawnPos(), d = Math.round(Math.hypot(s[0] - pl.x, s[2] - pl.z)); buddySay(d < 6 ? 'You are home already, %!' : 'Home is ' + d + ' blocks to the ' + (compass(s[0] - pl.x, s[2] - pl.z) || 'side') + '. Follow me!'); });
      box.appendChild(home);
    }
    const rest = h('button', { type: 'button', class: 'planet-cancel', id: 'buddy-rest', text: b.on ? 'Have a rest (put it away)' : 'Come out again!' });
    rest.addEventListener('click', () => { b.on = b.on ? 0 : 1; sfx('click'); close(); if (b.on) buddySay('Here I am, %!'); else toast(buddyName() + ' is having a rest. The Helper button brings it back.', 3); });
    box.appendChild(rest);
    const ok = h('button', { type: 'button', class: 'planet-btn race-go', id: 'buddy-ok', text: 'Done' });
    ok.addEventListener('click', () => { sfx('click'); close(); });
    box.appendChild(ok);
    root.appendChild(box);
  };
  draw();
  root.hidden = false;
  game.releasePointer();
  game.uiOpen = true;
}
