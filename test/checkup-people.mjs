// Check-up: people, quests and the Mars world. Sections can be picked:
// node test/checkup-people.mjs shield quests dead foes words racen saucer garage blip lawn ruins
import { solo, check, done, waitFor, on } from './kit.mjs';
const some = (...k) => k.some(on);
let H, M;
if (some('shield', 'quests', 'dead', 'foes', 'words')) {
  H = await solo({ world: 'hogwarts' });
  const E = (fn, a) => H.evaluate(fn, a);
  await E(() => { game.settings.difficulty = 2; game.world.time = 0.3; window.__at = T.floor(6, 112); window.__toasts = []; const t0 = toast; toast = (m, s) => { __toasts.push(m); return t0(m, s); }; });
  if (on('shield')) {
    const talks = async (what, held) => {
      await E(([what, held]) => {
        const [x, y, z] = __at; game.entities.length = 0; T.put(x + 0.5, y + 1, z + 0.5); game.stats.quest = null; game.player.useCd = 0;
        T.hold(held ? I[held] : 0, 1); game.player.inv[OFFHAND] = { id: I.SHIELD, count: 1 };
        const e = what === 'blip' ? makePet(game, x + 0.5, y + 1, z - 1.5, myPid(), { s: 2 }) : spawnMob(game, 'student', x + 0.5, y + 1, z - 1.5);
        e.variant = 0; e.homeK = 0; e.nid = 2 * (e.nid | 0); e.home = [e.x, e.z]; window.__e = e; __toasts.length = 0; T.aim(e.x, e.y + e.h * 0.6, e.z); T.tap();
      }, [what, held]);
      const ok = await waitFor(H, () => (el('quest-talk') && !el('quest-talk').hidden) || __toasts.some(t => /Your Blip/.test(t)), 5000);
      await E(() => { document.querySelectorAll('.planet-pick').forEach(b => { b.hidden = true; }); game.uiOpen = false; game.input.use = false; });
      return ok;
    };
    check('a shield on: a tap on a student with a quest still talks to them', await talks('student'));
    check('the shield in the hand: the same', await talks('student', 'SHIELD'));
    check('a shield on: a tap on your Blip still tells it to sit', await talks('blip'));
    await E(() => { const e = __e; game.entities.length = 0; T.hold(0); game.player.inv[OFFHAND] = { id: I.SHIELD, count: 1 }; game.input.use = true; });
    check('and with nobody to talk to it is raised as before', await waitFor(H, () => game.player.blocking, 5000));
    await E(() => { game.input.use = false; game.player.inv[OFFHAND] = null; game.entities.length = 0; });
  }
  if (on('quests')) {
    const r = await E(() => { const n = {}; for (const type of ['student', 'villager']) for (let i = 0; i < 1500; i++) { const q = questOffer({ type, variant: 0, nid: 2, vseed: 2 }); if (q.k === 'fetch') n[itemName(q.id)] = (n[itemName(q.id)] || 0) + 1; } return n; });
    check('at Hogwarts nobody asks for feathers, leather or books', !r.Feather && !r.Leather && !r.Book && r.Poppy > 0 && r.Paper > 0, r);
    await E(() => { game.stats.quest = { g: 'student', k: 'fetch', id: I.FEATHER, n: 3, b: 0, r: [[I.EMERALD, 2]] }; });
    const m = await waitFor(H, () => game.stats.quest && game.stats.quest.id !== I.FEATHER, 4000);
    check('a quest for feathers taken earlier is swapped for one that can be done, with the same reward', m, await E(() => [questTask(game.stats.quest), JSON.stringify(game.stats.quest.r), el('quest-hud').textContent]));
    const keep = await E(async () => { T.hold(I.FEATHER, 3); game.stats.quest = { g: 'student', k: 'fetch', id: I.FEATHER, n: 3, b: 0, r: [[I.EMERALD, 2]] }; await new Promise(r => setTimeout(r, 1200)); const a = game.stats.quest.id === I.FEATHER; game.stats.quest = { g: 'student', k: 'fetch', id: B.POPPY, n: 3, b: 0, r: [[I.EMERALD, 2]] }; await new Promise(r => setTimeout(r, 1200)); const b = game.stats.quest.id === B.POPPY; T.hold(0); game.stats.quest = null; return [a, b]; });
    check('one that is done already, or can be done, is left as it is', keep.every(Boolean), keep);
  }
  if (on('words')) {
    const w = await E(() => [plural(B.POPPY, 3), plural(B.TORCH, 6), plural(I.PAPER, 4), plural(B.WOOL, 4), plural(I.COAL, 6), plural(I.BREAD, 3), plural(I.LEATHER, 2), plural(I.COD, 3), plural(I.APPLE, 3), plural(B.POPPY, 1), plural(I.GLASS_BOTTLE, 2), plural(I.EMERALD, 2), plural(I.ARROW, 24)].join());
    check('more than one thing is spelled right', w === '3 Poppies,6 Torches,4 Paper,4 White Wool,6 Coal,3 Bread,2 Leather,3 Raw Cod,3 Apples,1 Poppy,2 Glass Bottles,2 Emeralds,24 Arrows', w);
    const odd = await E(() => { const o = new Set(); for (const type of ['villager', 'martian', 'student']) for (let i = 0; i < 1500; i++) { const q = questOffer({ type, variant: 0, nid: 2, vseed: 2 }); if (/baking/.test(q.why) && !(q.k === 'fetch' && [I.APPLE, I.BREAD, B.PUMPKIN, B.SUGAR_CANE].includes(q.id)) || /roof/.test(q.why) && !(q.k === 'fetch' && [B.OAK_LOG, B.COBBLE].includes(q.id)) || /none of those/.test(q.why) && (q.k !== 'fetch' || q.id === I.MARS_CRYSTAL)) o.add(questTask(q) + '. ' + q.why); } return [...o]; });
    check('the reason fits what is asked for', !odd.length, odd.slice(0, 5));
  }
  if (on('foes')) {
    const f = await E(() => {
      const [x, y, z] = __at, S = game.stats, out = []; game.entities.length = 0;
      const kill = (type, cause, by) => { const e = spawnMob(game, type, x + 2.5, y + 1, z + 0.5); hurtMob(game, e, 1000, x, z, cause, by); e.removed = true; out.push(questProgress(S.quest)[0]); };
      S.quest = { g: 'villager', k: 'defeat', id: 0, n: 5, b: S.kills | 0, r: [[I.EMERALD, 1]] }; QUESTS.seen = S.quest;
      kill('chicken', 'player'); kill('cod', 'drown'); kill('zombie', 'fire'); kill('zombie', 'golem'); kill('zombie', 'player'); kill('zombie', 'explosion'); kill('chicken', 'player');
      const kills = S.kills, r = { out, kills }; S.quest = null; return r;
    });
    check('see off monsters: animals, and monsters that go by themselves, do not count; yours do', f.out.join() === '0,0,0,0,1,2,2' && f.kills >= 7, f);
    const c = await E(() => { const n = { survival: 0, creative: 0 }, was = game.mode; for (const m in n) { game.mode = m; for (let i = 0; i < 500; i++) if (questOffer({ type: 'villager', vseed: 2 }).k === 'defeat') n[m]++; } game.mode = was; return n; });
    check('a Creative world does not ask you to see off monsters', c.survival > 0 && c.creative === 0, c);
  }
  if (on('dead')) {
    const d = await E(() => { const [x, y, z] = __at; game.entities.length = 0; T.put(x + 0.5, y + 1, z + 0.5); const v = spawnMob(game, 'villager', x + 0.5, y + 1, z - 1.5, { prof: 'farmer', home: [x, z], vseed: 2 }), s = spawnMob(game, 'villager', x + 2.5, y + 1, z - 1.5, { prof: 'shopkeeper', home: [x, z], vseed: 2 });
      game.player.invuln = 0; game.player.damage(1000, 'zombie'); const st = game.state; openTrade(v); const a = ui.screen; if (ui.inv) game.closeUI(); showScreen('scr-death'); openTrade(s); const b = ui.screen; if (ui.inv) game.closeUI(); showScreen('scr-death'); return { st, a, b }; });
    check('after fainting no trade window or store takes the place of the Respawn button', d.st === 'dead' && d.a === 'scr-death' && d.b === 'scr-death', d);
    await E(() => { game.respawn(); });
    await waitFor(H, () => game.state === 'playing', 20000);
    const a = await E(() => { const v = spawnMob(game, 'villager', game.player.x, game.player.y, game.player.z - 1.5, { prof: 'farmer', home: [0, 0], vseed: 2 }); openTrade(v); const s = ui.screen; game.closeUI(); return s; });
    check('and alive you trade as before', a === 'scr-inv', a);
  }
}
if (some('racen', 'saucer', 'garage', 'blip', 'lawn', 'ruins', 'martian', 'shield')) {
  if (H) await H.close();
  M = await solo({ world: 'marsworld' });
  const E = (fn, a) => M.evaluate(fn, a);
  await E(() => {
    window.__toasts = []; const t0 = toast; toast = (m, s) => { __toasts.push(m); return t0(m, s); };
    // run the game quickly without drawing, with the ground loaded round the player; each(t) before every step (false: stop)
    window.go = async (sec, each) => {
      const real = renderWorld, raf = window.requestAnimationFrame, w = game.world, ms = w.meshStep; let ts = performance.now() + 1e7 * (window.__k = (window.__k || 0) + 1);
      renderWorld = () => {}; w.meshStep = () => {}; window.requestAnimationFrame = () => 0; game.lastT = ts / 1000;
      try { for (let i = 0; i < sec / 0.033; i++) { if (each && each(i * 0.033) === false) break; ts += 33; frame(ts); if (i % 15 === 14) { await new Promise(r => setTimeout(r, 0)); await ground(); } } }
      finally { renderWorld = real; w.meshStep = ms; window.requestAnimationFrame = raf; game.lastT = 0; raf(frame); }
    };
    window.ground = async () => { const pl = game.player, w = game.world; for (let k = 0; k < 600 && [-20, 0, 20].some(a => [-20, 0, 20].some(b => w.getBlock(Math.floor(pl.x + a), 5, Math.floor(pl.z + b)) === B.UNLOADED)); k++) { w.stream(game.pool, pl.x, pl.z, 4); game.pool.pump(20); await new Promise(r => setTimeout(r, 10)); } };
  });
  if (some('martian', 'shield')) {
    await E(() => { game.entities.length = 0; const [x, y, z] = window.__at = T.floor(6, 112); T.hold(0); game.player.inv[OFFHAND] = { id: I.SHIELD, count: 1 }; const e = spawnMob(game, 'martian', x + 0.5, y + 1, z - 1.5); e.marshal = 0; e.variant = 3; e.home = [e.x, e.z]; T.aim(e.x, e.y + e.h * 0.6, e.z); T.tap(); });
    check('a shield on: a tap on the race marshal opens the race menu', await waitFor(M, () => el('race-menu') && !el('race-menu').hidden, 5000));
    await E(() => { document.querySelectorAll('.planet-pick').forEach(b => { b.hidden = true; }); game.uiOpen = false; game.input.use = false; game.player.inv[OFFHAND] = null; game.entities.length = 0; });
  }
  if (on('racen')) {
    const c = await E(() => { openRaceMenu(0); const r = [...el('race-menu').querySelectorAll('.race-n')].map(b => { const s = getComputedStyle(b), f = q => q.match(/\d+/g).slice(0, 3).reduce((a, v, i) => a + v * [0.3, 0.6, 0.1][i], 0); return Math.round(Math.abs(f(s.color) - f(s.backgroundColor))); }); document.querySelectorAll('.planet-pick').forEach(b => { b.hidden = true; }); game.uiOpen = false; return r; });
    check('the numbers of alien racers stand out from their buttons', c.length === 4 && c.every(v => v > 120), c);
  }
  if (on('ruins')) {
    const r = await E(() => { const S = game.stats, vb = game.overVB, n = f => { let k = 0; for (let i = 0; i < 600; i++) if (questOffer({ type: 'martian', variant: 0, homeK: 0, nid: 2 }).k === f) k++; return k; }; S.ruins = 30; game.overVB = ['mruin0']; const none = n('ruin'); S.ruins = 14; const one = n('ruin'); game.overVB = vb; S.ruins = 0;
      const book = {}; for (let i = 0; i < 600; i++) { const q = questOffer({ type: 'martian', variant: 0, homeK: 0, nid: 2 }); if (q.k === 'fetch') book[itemName(q.id)] = 1; } return { none, one, book: Object.keys(book) }; });
    check('no Martian asks for ruins when none are left to find (and they do while one is)', r.none === 0 && r.one > 0, r);
    check('nor for a book, which cannot be had there', !r.book.includes('Book') && r.book.includes('Oak Log'), r.book);
    await E(() => { game.stats.quest = { g: 'martian', k: 'fetch', id: I.BOOK, n: 1, b: 0, r: [[I.EMERALD, 2]] }; });
    check('a quest for a book taken earlier is swapped', await waitFor(M, () => game.stats.quest.id !== I.BOOK, 4000), await E(() => questTask(game.stats.quest)));
    await E(() => { window.__vb = game.overVB; game.overVB = ['mruin0']; game.stats.ruins = 30; game.stats.quest = { g: 'martian', k: 'ruin', id: 0, n: 1, b: 4, r: [[I.EMERALD, 2]] }; });
    check('and one for ruins that are not there', await waitFor(M, () => game.stats.quest.k === 'race', 4000), await E(() => questTask(game.stats.quest)));
    await E(() => { game.overVB = __vb; game.stats.ruins = 0; game.stats.quest = null; });
  }
  if (on('blip')) {
    const b = await E(() => { const pl = game.player, e = makePet(game, pl.x + 1, pl.y, pl.z, myPid(), { s: 1, f: 1 }); const say = []; for (let i = 0; i < 3; i++) { petTap(game, pl, e, I.APPLE, true); say.push(__toasts[__toasts.length - 1]); } e.removed = true; return say; });
    check('when your Blip grows up, that is the message that stays', /growing \(2 of 3/.test(b[0]) && /grew up/.test(b[1]) && /happy/.test(b[2]), b);
  }
  if (on('lawn')) {
    const l = await E(() => { const w = game.world, [x, y, z] = T.floor(11, 100); for (let a = -11; a <= 11; a++) for (let b = -11; b <= 11; b++) w.setBlock(x + a, y, z + b, B.GRASS, 0); w.setBlock(x, y + 1, z, B.AIR_MAKER, 0); T.put(x + 2.5, y + 1, z + 0.5);
      for (let i = 0; i < 3600; i++) { AIRM.greenT = 0; AIRM.t = -9; airTick(game, 0.001); } let grass = 0, plants = 0; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) if (Math.hypot(a, b) < 8) { grass++; if (w.getBlock(x + a, y + 1, z + b) !== B.AIR) plants++; } w.setBlock(x, y + 1, z, B.AIR, 0); return { grass, plants }; });
    check('an hour beside an Air Maker: some flowers, and still a lawn to build on', l.plants >= 8 && l.plants < l.grass * 0.4, l);
  }
  if (on('garage')) {
    const g = await E(async () => { const mw = game.gen.marsw, [gx, gz] = mw.tracks[0].garage, Y = mw.town.y + 1, near = () => T.ents('buggy').filter(e => Math.hypot(e.x - gx, e.z - gz) < 7).length;
      game.entities.length = 0; T.put(gx + 0.5, Y + 0.2, gz + 12.5); await ground(); marsSpawnTick(game);
      for (const e of T.ents('buggy')) e.removed = true; game.entities = game.entities.filter(e => !e.removed);
      for (let i = 0; i < 14; i++) spawnVehicle(game, 'buggy', gx + 100 + i * 4, 90, gz + 200, 0); const mine = T.ents('buggy')[13]; mine.rider = 'me';
      marsSpawnTick(game); const a = near(), all = T.ents('buggy').length; marsSpawnTick(game); const again = near(), kept = Math.hypot(mine.x - gx, mine.z - gz) > 100; for (const e of T.ents('buggy')) e.removed = true; return { a, again, all, kept }; });
    check('a garage gets a buggy back even with 14 about, and none that someone sits in', g.a === 1 && g.again === 1 && g.all === 14 && g.kept, g);
  }
  if (on('saucer')) for (const ti of on('all') && process.argv.includes('all') ? [0, 1, 2] : [2]) {
    const s = await E(async ([ti, whole]) => {
      const tr = game.gen.marsTracks()[ti], g = marshalSpot(tr), pl = game.player, inp = game.input; if (pl.riding) dismountVehicle(game);
      T.put(g[0], g[1] + 0.5, g[2]); await ground(); T.put(g[0], g[1] + 0.5, g[2]); await go(1);
      const v = spawnVehicle(game, 'saucer', g[0], g[1], g[2], 0); boardVehicle(game, v); raceStart(game, ti, 0);
      const out = { on: !!RACE, N: tr.N };
      await go(whole ? 440 : 40, () => { const R = RACE; if (!R) return false; out.d = R.me.d; out.t = Math.round(R.t); if (R.me.fin) { out.fin = R.me.fin; return false; } if (R.state !== 'run') return;
        const N = tr.N, cur = ((Math.floor(R.me.d) % N) + N) % N, a = tr.pts[(cur + 9) % N], want = Math.atan2(-(a[0] - v.x), -(a[1] - v.z)), d = ((want - pl.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; inp.fwd = true; inp.joyX = clamp(-d * 2.5, -1, 1); });   // (forward, and steering along the track: Jump is never pressed)
      inp.fwd = false; inp.joyX = 0; if (RACE) raceEnd(game, []); v.removed = true; pl.riding = null; return out;
    }, [ti, process.argv.includes('all')]);
    check('racing in the saucer: it gets over the ramps by itself (track ' + ti + ')', s.on && (process.argv.includes('all') ? s.fin > 0 : s.d > 130), s);
  }
  const bad = await E(() => T.bad());
  check('nothing broken', !bad.length, bad);
}
await done(H, M);
