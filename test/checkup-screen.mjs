// Check-up: the screen, fingers, sound and settings. Sections can be picked: node test/checkup-screen.mjs zoom counters
// (zoom counters lists recipe stick hints off sound name commands slowweb)   PICS=1 also takes pictures
import http from 'http'; import fs from 'fs'; import path from 'path';
import { open, solo, sleep, check, done, waitFor, shot, on, BUILD } from './kit.mjs';
const PICS = !!process.env.PICS, OLD = process.env.BUILD ? '-old' : '';
const pages = [];
let p = null;
const E = (fn, a) => p.evaluate(fn, a);
/* real fingers */
let cdp = null;
const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const mid = sel => E(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
const swipe = async (x, y, dy) => { await send('touchStart', [{ id: 1, x, y }]); for (let i = 1; i <= 10; i++) { await send('touchMove', [{ id: 1, x, y: y + dy * i / 10 }]); await sleep(16); } await send('touchEnd', []); await sleep(300); };
const tap = async (x, y) => { await send('touchStart', [{ id: 1, x, y }]); await sleep(30); await send('touchEnd', []); await sleep(200); };
const touchPage = ['zoom', 'counters', 'lists', 'recipe', 'stick', 'hints', 'off'].some(on);
if (touchPage) {
  p = await solo({ w: 1180, h: 820, touch: true }); pages.push(p); cdp = await p.context().newCDPSession(p);
  await E(() => { game.settings.difficulty = 0; game.entities.length = 0; T.floor(8); });
}
if (on('zoom')) {
  // (iPad Safari does not listen to "no zoom" in the page's own viewport line, so it is taken out here)
  const tag = await E(() => { const m = document.querySelector('meta[name=viewport]'), t = m.content; m.content = 'width=device-width, initial-scale=1, viewport-fit=cover'; return t; });
  await sleep(300);
  const pinch = async y => { const at = d => [{ id: 1, x: 590 - d, y }, { id: 2, x: 590 + d, y }]; await send('touchStart', at(30)); for (let i = 1; i <= 12; i++) { await send('touchMove', at(30 + 15 * i)); await sleep(20); } await send('touchEnd', []); await sleep(400); return E(() => +visualViewport.scale.toFixed(2)); };
  const got = {};
  for (const [name, show, hide] of [['race card', () => { const r = document.body.appendChild(h('div', { id: 'zz', class: 'planet-pick' }, h('div', { class: 'panel' }, h('p', { text: 'Hello' })))); game.uiOpen = true; return !!r; }, () => { el('zz').remove(); game.uiOpen = false; }],
    ['helper page', () => { openBuddyMenu(); }, () => { el('buddy-ok').click(); }],
    ['join question', () => { el('join-prompt').hidden = false; }, () => { el('join-prompt').hidden = true; }]]) {
    await E(show); await sleep(150);
    const y = name === 'join question' ? (await mid('#join-prompt'))[1] : 400;
    got[name] = await pinch(y); await E(hide);
  }
  check('two fingers on a card do not zoom the page', Object.values(got).every(z => z === 1), got);
  const lists = await E(() => ['shop-list', 'buddy-panel', 'carn-prizes', 'planet-pick', 'life-end', 'dialog'].map(c => { const d = document.body.appendChild(h('div', { class: c })), t = getComputedStyle(d).touchAction; d.remove(); return c + ' ' + t; }));
  check('every card and list that scrolls says so itself (Safari asks each one)', lists.every(t => / pan-y$/.test(t)), lists);
  await E(t => { document.querySelector('meta[name=viewport]').content = t; }, tag);
  if (got['helper page'] !== 1) { p = await solo({ w: 1180, h: 820, touch: true }); pages.push(p); cdp = await p.context().newCDPSession(p); await E(() => { game.settings.difficulty = 0; game.entities.length = 0; T.floor(8); }); }
}
if (on('counters')) {
  await waitFor(p, () => el('carn-hud') && el('quest-hud'), 20000);
  for (const [w, h] of [[1180, 820], [1024, 672], [820, 1180], [744, 1133], [390, 664]]) {
    await p.setViewportSize({ width: w, height: h }); await sleep(300);
    const r = await E(() => {
      const box = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
      const hit = (a, b) => a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
      const was = [...document.querySelectorAll('.tb-top .tb')].map(b => [b, b.hidden]);
      was.forEach(q => { q[0].hidden = false; });   // (all seven buttons at once: the fullest row)
      const badge = el('room-badge'), bh = badge.hidden; badge.hidden = false; const bt = badge.textContent; badge.textContent = 'Room TIGER42 - 2 players';
      const btns = [...document.querySelectorAll('#touch .tb')].map(box);
      const bad = [], out = [], see = (name, d, others) => { const q = box(d); if (q[0] < -0.5 || q[2] > innerWidth + 0.5) out.push(name + ' ' + q.map(Math.round)); if (btns.some(b => hit(q, b))) bad.push(name + ' on the buttons ' + q.map(Math.round)); for (const [n, o] of others || []) if (hit(q, box(o))) bad.push(name + ' on ' + n + ' ' + q.map(Math.round) + ' / ' + box(o).map(Math.round)); };
      const quest = el('quest-hud'), qh = quest.hidden, qt = quest.textContent; quest.hidden = false; quest.textContent = 'Quest: bring 10 Oak Logs (3 of 10)';
      for (const t of ['Ghosts caught: 12', 'Day 14 of 30: Grown-up', 'Canyon Loop: get ready!', 'Lap 2/3   1:05.3   2nd']) { hudCount(t); see(t, el('hud-count'), [['the quest', quest], ['the room code', badge]]); }
      hudCount(null);
      const my = el('myst-count'), mh = my.hidden; my.hidden = false; my.textContent = 'Mysteries found 1/6'; see('mysteries', my, [['the room code', badge]]); my.hidden = mh;
      const plan = el('plan-hud'), ph = plan.hidden, pt = plan.textContent; plan.hidden = false; plan.textContent = 'Cozy Cottage: 34 of 186 blocks'; see('building plan', plan, [['the quest', quest], ['the room code', badge]]); plan.hidden = ph; plan.textContent = pt;
      qmatchHud(game); const sc = el('qscore'); sc.style.display = ''; sc.textContent = 'Gryffindor 10  -  20 Slytherin'; see('Quidditch score', sc, [['the room code', badge]]); sc.style.display = 'none';
      // the quest and the potion effects
      const fx = el('effects'), kids = [...fx.childNodes]; for (let i = 0; i < 3; i++) fx.appendChild(document.importNode(new DOMParser().parseFromString('<div class="fx-row"><span>Swiftness 1:20</span></div>', 'text/html').body.firstChild, true));
      const q1 = quest.getBoundingClientRect(), f1 = fx.getBoundingClientRect(), fxq = hit(box(quest), box(fx)); fx.textContent = ''; kids.forEach(k => fx.appendChild(k));
      // the carnival's strip and a full chat
      quest.hidden = qh; quest.textContent = qt; badge.hidden = bh; badge.textContent = bt;
      const carn = el('carn-hud'), ch = carn.hidden, ct = carn.textContent; carn.hidden = false; carn.textContent = 'The Ferris Wheel (Sneak gets you off)'; see('carnival strip', carn);
      const log = el('chat-log'), adds = []; for (let i = 0; i < 8; i++) { const d = h('div', { text: 'Welcome to the carnival! Tap the ticket booth to buy tickets, and then have a go on the rides and at the stalls.' }); log.appendChild(d); adds.push(d); }
      const chat = innerWidth > 700 && hit(box(carn), box(log)), cb = [box(carn), box(log)].map(b => b.map(Math.round)); adds.forEach(d => d.remove()); carn.hidden = ch; carn.textContent = ct;
      was.forEach(q => { q[0].hidden = q[1]; });
      return { bad, out, fxq, fx: [Math.round(q1.bottom), Math.round(f1.top)], chat, cb };
    });
    check(w + 'x' + h + ': no counter lies over the buttons or over the other lines', !r.bad.length && !r.out.length, r.bad.concat(r.out));
    check(w + 'x' + h + ': the potion effects are under the quest, not behind it', !r.fxq, r.fx);
    check(w + 'x' + h + ': the carnival strip does not lie across a full chat', !r.chat, r.cb);
    if (PICS) {
      await E(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__next = f; return 0; }; }); await sleep(300);
      const set = await E(() => { const keep = [...document.querySelectorAll('.tb-top .tb')].map(b => b.hidden); document.querySelectorAll('.tb-top .tb').forEach(b => { b.hidden = false; }); window.__keep = keep;
        el('room-badge').hidden = false; el('room-badge').textContent = 'Room TIGER42 - 2 players'; hudCount('Day 14 of 30: Grown-up'); el('quest-hud').hidden = false; el('quest-hud').textContent = 'Quest: bring 10 Oak Logs (3 of 10)';
        (game.player.effects = game.player.effects || {}).swiftness = { t: 80, lvl: 0 }; ui.fx = ''; renderEffects(); el('plan-hud').hidden = false; el('plan-hud').textContent = 'Cozy Cottage: 34 of 186 blocks'; });
      await shot(p, 'screen-' + w + OLD);
      await E(() => { hudCount(null); el('plan-hud').hidden = true; el('quest-hud').hidden = true; el('carn-hud').hidden = false; el('carn-hud').textContent = 'The Ferris Wheel (Sneak gets you off)'; });
      await shot(p, 'screen-carn-' + w + OLD);
      await E(() => { delete game.player.effects.swiftness; ui.fx = ''; el('room-badge').hidden = true; el('carn-hud').hidden = true; [...document.querySelectorAll('.tb-top .tb')].forEach((b, i) => { b.hidden = window.__keep[i]; }); window.requestAnimationFrame = window.__raf; window.requestAnimationFrame(window.__next || frame); });
    }
  }
  await p.setViewportSize({ width: 1180, height: 820 }); await sleep(300);
}
if (on('lists')) {
  await E(() => { const pl = game.player; pl.inv.fill(null); pl.inv[0] = { id: B.OAK_LOG, count: 20 }; pl.inv[1] = { id: B.OAK_PLANKS, count: 30 }; ui.dirty = true; openInv('craft'); ui.inv.book = true; ui.inv.grid[4] = { id: B.DIRT, count: 1 }; buildInv(); });
  await sleep(300);
  const b = await E(() => { const r = document.querySelector('.book').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), y0 = b[1] + b[3] - 90;
  await swipe(b[0] + b[2] / 2 - 10, y0, -180);
  const s1 = await E(() => ({ top: document.querySelector('.book').scrollTop, grid: ui.inv.grid.filter(Boolean).length, logs: T.count(B.OAK_LOG), planks: T.count(B.OAK_PLANKS) }));
  await swipe(b[0] + b[2] / 2 - 10, y0 - 150, 180);
  const s2 = await E(() => ui.inv.grid.filter(Boolean).length);
  check('scrolling the recipes with a finger does not start a recipe', s1.top > 50 && s1.grid === 1 && s2 === 1 && s1.logs === 20 && s1.planks === 30, { s1, s2 });
  await E(() => { document.querySelector('.book').scrollTop = 0; }); await sleep(100);
  const c = await mid('.book .slot.can'); await tap(c[0], c[1]);
  check('a tap on a green recipe still fills the grid', await E(() => ui.inv.grid.some(Boolean) && !!ui.inv.out));
  await E(() => { game.closeUI(); game.setMode('creative'); openInv('inv'); }); await sleep(300);
  const g = await E(() => { const r = document.querySelector('.creative-grid').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), held = [];
  for (let i = 0; i < 3; i++) { await swipe(g[0] + 70, g[1] + g[3] - 20, -150); held.push(await E(() => (ui.cursor ? itemName(ui.cursor.id) : null))); }
  const top = await E(() => document.querySelector('.creative-grid').scrollTop);
  check('scrolling the Creative list picks nothing up', top > 100 && held.every(q => q === null), { top, held });
  await tap(g[0] + 70, g[1] + g[3] / 2); const h1 = await E(() => ui.cursor && ui.cursor.count);
  const slot = await mid('#inv-root .panel > .grid:last-child .slot:nth-child(5)'); await tap(slot[0], slot[1]);
  const h2 = await E(() => ({ hand: ui.cursor, bag: !!game.player.inv[4] }));
  check('a tap picks one up, and a tap on the hotbar puts it there', h1 > 0 && !h2.hand && h2.bag, { h1, h2 });
  await tap(g[0] + 70, g[1] + g[3] / 2); await tap(g[0] + 110, g[1] + g[3] / 2);
  check('a tap on the list with something in hand throws it away', await E(() => ui.cursor === null));
  await E(() => { game.closeUI(); game.player.inv.fill(null); game.setMode('survival'); });
}
if (on('recipe')) {
  await E(() => { game.player.inv.fill(null); game.player.inv[0] = { id: B.OAK_PLANKS, count: 1 }; openInv('craft'); ui.inv.book = true; buildInv(); }); await sleep(300);
  const c = await mid('.book .slot.ghost'); await tap(c[0], c[1]); await sleep(300);
  const r = await E(() => { const d = [...document.querySelectorAll('#inv-root *, #toast')].filter(e => /You need more ingredients for/.test(e.textContent) && !e.children.length); let seen = 0; for (const e of d) { const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.x + 20, q.y + q.height / 2); if (t === e) seen++; } return { n: d.length, seen, text: d.map(e => e.textContent) }; });
  check('a tap on a grey recipe says what is missing where you can see it', r.seen > 0 && r.text.some(t => /Needs \d/.test(t)), r);
  if (PICS) await shot(p, 'screen-recipe' + OLD);
  await E(() => game.closeUI());
}
if (on('stick')) {
  await E(() => { T.floor(10); }); await waitFor(p, () => game.player.onGround, 8000);
  const [x, y] = await mid('#joy');
  await send('touchStart', [{ id: 1, x, y }]); await send('touchMove', [{ id: 1, x, y: y - 60 }]); await sleep(100);
  const r = await E(() => { const pl = game.player, d = f => { const a = [pl.x, pl.z]; f(); return Math.hypot(pl.x - a[0], pl.z - a[1]); }; openInv('inv'); T.fast(0.5); const bag = d(() => T.fast(1)); game.closeUI(); const walk = d(() => T.fast(0.7)); return { bag, walk }; });
  await send('touchEnd', []);
  check('with the bag open the stick does not walk you on, and it does again after', r.bag < 0.2 && r.walk > 1, r);
}
if (on('hints')) {
  const r = await E(() => { game.setMode('creative'); openInv('inv'); const bag = [...document.querySelectorAll('#inv-root .hint')].map(e => e.textContent).join(' '); game.closeUI(); game.setMode('survival');
    const tips = [], real = randInt; for (let i = 0; i < LOAD_TIPS.length; i++) tips.push(typeof touchTip === 'function' ? touchTip(LOAD_TIPS[i]) : LOAD_TIPS[i]); return { bag, keys: tips.filter(t => /Press [A-Z]\b/.test(t)) }; });
  check('hints on an iPad talk about tapping', !/Click/.test(r.bag) && !r.keys.length, r);
}
if (on('off')) {
  const seen = () => E(() => [...document.querySelectorAll('#touch .tb, #joy')].filter(b => b.offsetParent && b.getBoundingClientRect().width).map(b => b.id));
  const all = await seen();
  await E(() => { game.settings.touch = 2; game.applySettings(); }); await sleep(100); const off = await seen();
  if (PICS) await shot(p, 'screen-off' + OLD);
  let paused = false;
  if (off.includes('tb-pause')) { const [x, y] = await mid('#tb-pause'); await tap(x, y); paused = await E(() => game.paused && ui.screen === 'scr-pause'); await E(() => game.resume()); }
  check('Touch controls Off on an iPad: Bag and Pause stay, so there is a way back', off.join() === 'tb-inv,tb-pause' && paused, { off, paused });
  await E(() => { game.settings.touch = 0; game.applySettings(); });
  check('...and Auto brings all of them back', (await seen()).join() === all.join() && all.length > 5);
}
if (['sound', 'commands', 'name'].some(on)) { p = await solo({}); pages.push(p); await E(() => { game.settings.difficulty = 0; T.floor(4); }); }
if (on('sound')) {
  const r = await E(async () => { const real = { ctx: AUDIO.ctx, sfx: AUDIO.sfx }, res = {};
    for (const [name, len] of [['hiss', 1.4], ['fuse', 1.2]]) { let quiet = 9, short = 9; for (let i = 0; i < 20; i++) { const o = new OfflineAudioContext(1, 44100 * 1.6, 44100); AUDIO.ctx = o; AUDIO.sfx = o.destination; try { SFX[name](1, 0); } finally { AUDIO.ctx = real.ctx; AUDIO.sfx = real.sfx; }
      const b = (await o.startRendering()).getChannelData(0); let pk = 0, last = 0; for (let k = 0; k < b.length; k++) { const a = Math.abs(b[k]); if (a > pk) pk = a; if (a > 0.0005) last = k; } quiet = Math.min(quiet, pk); short = Math.min(short, last / 44100 / len); } res[name] = { quiet, short }; }
    return res; });
  check('the creeper hisses loud and long every time', r.hiss.quiet > 0.1 && r.hiss.short > 0.6 && r.fuse.short > 0.6, r);
  const m = await E(async () => { const an = AUDIO.ctx.createAnalyser(); an.fftSize = 2048; AUDIO.music.connect(an); const d = new Float32Array(2048), wait = ms => new Promise(q => setTimeout(q, ms));
    const lev = async () => { let m = 0; for (let i = 0; i < 10; i++) { an.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); await wait(60); } return m; };
    playPhrase(); let before = 0; for (let i = 0; i < 6 && before < 0.005; i++) before = await lev(); game.settings.music = false; game.applySettings(); await wait(1200); const off = await lev(); game.settings.music = true; game.applySettings(); await wait(600); return { before, off, back: AUDIO.music.gain.value }; });
  check('Music: Off is quiet at once, and On brings it back', m.before > 0.005 && m.off < 0.001 && m.back > 0.25, m);
  const k = await E(() => { const c = AUDIO.ctx; let n = 0; c.resume = () => { n++; return Promise.resolve(); }; Object.defineProperty(c, 'state', { configurable: true, get: () => 'interrupted' }); initAudio(); const cut = n; Object.defineProperty(c, 'state', { configurable: true, get: () => 'running' }); initAudio(); const running = n - cut; delete c.state; delete c.resume; return { cut, running }; });
  check('sound that was interrupted is started again with the next tap', k.cut === 1 && k.running === 0, k);
}
if (on('commands')) {
  const g = await E(() => { game.player.inv.fill(null); game.runCommand('/give'); const n = game.player.inv.filter(Boolean).length, said = T.chat().at(-1); game.runCommand('/give torch 5'); return { n, said, torches: T.count(B.TORCH) }; });
  check('/give alone explains itself, /give torch 5 works', g.n === 0 && /Try \/give/.test(g.said) && g.torches === 5, g);
  const w = await E(() => { const out = {}, map = game.mapId, dim = game.dim; game.runCommand('/weather rain'); out.home = T.chat().at(-1); game.runCommand('/weather clear'); game.mapId = 'marsworld'; game.runCommand('/weather rain'); out.mars = T.chat().at(-1); out.on = WX.on; game.mapId = map; game.dim = 'jupiter'; game.runCommand('/weather rain'); out.jupiter = T.chat().at(-1); game.dim = dim; game.runCommand('/weather clear'); return out; });
  check('/weather does not promise rain where none can fall', /^Here comes the rain/.test(w.home) && !/Here comes/.test(w.mars) && !w.on && /Not on Jupiter/.test(w.jupiter), w);
}
if (on('name')) {
  const r = await E(() => { const card = t => [...document.querySelectorAll('#char-pick .char-card')].find(b => b.textContent.includes(t)), out = []; const now = () => out.push(playerName() + '/' + el('char-name').value); showCharScreen(); now();
    const [a, b] = PROFILE.chars.map(c => c.name); card(a).click(); now(); card(b).click(); now(); card('Blonde hair').click(); now();
    card(a).click(); const at = PROFILE.cur; openMaker(at); el('btn-maker-delete').click(); el('btn-maker-delete').click(); now();
    card(b).click(); const i = el('char-name'); i.value = 'Max'; i.dispatchEvent(new Event('input')); card('Brown hair').click(); now(); return { out, a, b }; });
  check('trying another character and going back keeps your own name', r.out[0] === 'Declan/Declan' && r.out[1] === r.a + '/' + r.a && r.out[2] === r.b + '/' + r.b && r.out[3] === 'Declan/Declan', r);
  check('...also after deleting that character, and a name you type is yours', r.out[4] === 'Declan/Declan' && r.out[5] === 'Max/Max', r.out);
}
if (on('slowweb')) {   // (the website with its offline helper: SITE=/path/to/dist/site for another build)
  const site = process.env.SITE || path.join(path.dirname(BUILD), 'site'); let mode = 'up', whole = 0;
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { const n = q.url.split('?')[0].replace('/declan-craft/', '') || 'index.html', f = path.join(site, n); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    const b = fs.readFileSync(f), page = n === 'index.html'; r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': b.length });
    if (page && mode === 'slow') { r.write(b.subarray(0, 20000)); let o = 20000; const iv = setInterval(() => { if (r.destroyed || o >= b.length) { clearInterval(iv); r.end(); return; } r.write(b.subarray(o, o + 3000)); o += 3000; }, 500); }
    else if (page && mode === 'cut') { r.write(b.subarray(0, 300000)); setTimeout(() => r.destroy(), 500); }
    else { if (page) whole++; r.end(b); } }).listen(0);
  const url = 'http://localhost:' + srv.address().port + '/declan-craft/', t = await open({}); const ctx = t.context(); let q = await ctx.newPage();
  const booted = (pg, ms) => pg.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: ms }).then(() => true, () => false);
  await q.goto(url); await booted(q, 60000);
  await q.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 80 && !navigator.serviceWorker.controller; i++) await new Promise(r => setTimeout(r, 100)); });
  for (const [m, text] of [['slow', 'the page hardly moves: the game starts from the saved copy'], ['cut', 'the page breaks off: the game starts from the saved copy'], ['up', 'good internet again: the page from the website is used']]) {
    mode = m; const n = whole; await q.close(); q = await ctx.newPage(); const t0 = Date.now(); q.goto(url, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
    const ok = await booted(q, 25000); check(text, ok && (m !== 'up' || whole > n), { ms: Date.now() - t0 });
  }
  await q.close(); srv.close(); srv.closeAllConnections(); pages.push(t);
}
await done(...pages);
