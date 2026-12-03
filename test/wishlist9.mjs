// The eighth wish list, playing alone. Sections can be picked: node test/wishlist9.mjs nether quests helper carnival
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const dir = path.dirname(new URL(import.meta.url).pathname), out = path.join(dir, 'shots');
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(dir, '..', 'dist', 'declan-craft.html'));
const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); }).listen(0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
const want = process.argv.slice(2), on = k => !want.length || want.includes(k);
const FRONT_FACE_OF = d => [4, 1, 5, 0][d & 3];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());   // (the web font can stall the page loading from a test machine; it isn't needed here)
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_CERT|fonts\.g|net::ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('http://localhost:' + server.address().port + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof BOOT !== 'undefined' && BOOT.ok, null, { timeout: 90000 });
  const E = (fn, arg) => p.evaluate(fn, arg);
  const waitFor = (fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const shot = async name => { await p.screenshot({ path: path.join(out, 'w9-' + name + '.png') }); };
  await E(() => { window.__chats = []; const c0 = chat; window.chat = (m, c) => { window.__chats.push(String(m)); return c0(m, c); }; });   // (everything said, from the very start)
  await E(() => { game.startWorld('valley', 'survival', true); });
  await waitFor(() => game.state === 'playing', 90000);
  await E(() => {
    game.dragLook = true; game.settings.difficulty = 2; game.world.time = 0.25;
    window.__toasts = []; const t0 = toast; window.toast = (m, s) => { window.__toasts.push(m); return t0(m, s); };
    window.T = {
      stage(x, y, z, r, h) { const w = game.world; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { w.setBlock(x + dx, y - 1, z + dz, B.STONE, 0); for (let k = 0; k < (h || 6); k++) w.setBlock(x + dx, y + k, z + dz, B.AIR, 0); } },
      clearMobs() { for (const e of game.entities) if (e.mob || e.type === 'proj' || e.type === 'item' || e.type === 'tnt' || e.type === 'xp') e.removed = true; },
      aim(tx, ty, tz) { const pl = game.player, dx = tx - pl.x, dy = ty - (pl.y + pl.eye), dz = tz - pl.z; pl.yaw = Math.atan2(-dx, -dz); pl.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
      put(x, y, z, opts) { Object.assign(game.player, { x, y, z, vx: 0, vy: 0, vz: 0, fallDist: 0, flying: false }, opts || {}); },
      hold(id, count, extra) { const pl = game.player; pl.inv[0] = id ? Object.assign({ id, count: count || 1 }, extra || {}) : null; pl.sel = 0; game.ui.dirty = true; },
      count(id) { return game.player.inv.reduce((n, s) => n + (s && s.id === id ? s.count : 0), 0); },
      ents(type) { return game.entities.filter(e => !e.removed && e.type === type); },
      tap() { game.input.use = true; game.input.usePressed = true; game.input.useOnce = true; },
      chat(re) { return window.__chats.some(m => re.test(m)) || Array.from(document.querySelectorAll('#chat-log div')).some(d => re.test(d.textContent)); },
    };
  });
  const base = await E(() => { const pl = game.player; return { x: Math.floor(pl.x), y: 100, z: Math.floor(pl.z) }; });
  const area = (dx, dz) => ({ x: base.x + dx, y: base.y, z: base.z + dz });
  const goto = async C => {
    await E(C => T.put(C.x + 0.5, C.y + 3, C.z + 0.5, { flying: true }), C);
    await waitFor(C => game.world.readyAround(C.x + 0.5, C.z + 0.5, 1) >= 1, 60000, C);
  };

  if (process.env.DBG) {   // (a quick look at something: DBG='code run in the page' node test/wishlist6.mjs dbg)
    const D = area(0, 0);
    await goto(D);
    console.log(JSON.stringify(await E(new Function('D', 'return (async () => {' + process.env.DBG + '})()'), D)));
  }

  if (on('nether')) {
    // ---------- an easier way to the Nether ----------
    const ob = await E(() => ({ iron: blockDrops(B.OBSIDIAN, toolId(2, 0), null).length, stone: blockDrops(B.OBSIDIAN, toolId(1, 0), null).length, diamond: blockDrops(B.OBSIDIAN, toolId(3, 0), null).length, hard: BLOCKS[B.OBSIDIAN].hardness }));
    check('obsidian can be dug with an iron pickaxe now (not a stone one), and quicker', ob.iron === 1 && ob.stone === 0 && ob.diamond === 1 && ob.hard < 25, ob);
    const kit = await E(() => ({ name: itemName(I.PORTAL_KIT), icon: !!ICONS[I.PORTAL_KIT], creative: CREATIVE_LIST.includes(I.PORTAL_KIT), shop: SHOP_BUY.filter(q => q[0] === I.PORTAL_KIT).map(q => q[2]).join(),
      rec: (o => o && o.out === I.PORTAL_KIT)(matchRecipe([B.OBSIDIAN, B.OBSIDIAN, 0, B.OBSIDIAN, B.OBSIDIAN, 0, I.FLINT_AND_STEEL, 0, 0], 3)), plan: PLANS.map(q => q.name).includes('Nether Portal'), blocks: PLANS.find(q => q.key === 'portal').blocks.length }));
    check('a Portal Kit: in Creative, sold at the Declan-craft Store for $30, or made from four obsidian and a flint and steel', kit.name === 'Portal Kit' && kit.icon && kit.creative && kit.shop === '30' && kit.rec, kit);
    // the plan: the outline of the frame; the last block lights it
    const A = area(40, 0);
    await goto(A);
    await E(A => { T.stage(A.x, A.y, A.z, 8, 8); T.put(A.x + 0.5, A.y, A.z + 4.5, { yaw: 0, pitch: 0 }); game.portals.length = 0; }, A);
    await sleep(500);
    const pl1 = await E(() => { PLANUI.page = PLANS.findIndex(q => q.key === 'portal'); planHere(false); return { cur: PLAN.cur && PLAN.cur.key, total: PLAN.total, list: PLAN.list.map(b => b.slice(0, 3)) }; });
    check('the Book of Building Plans has a Nether Portal: ten blocks of obsidian to put in the outline', kit.plan && kit.blocks === 10 && pl1.cur === 'portal' && pl1.total === 10, { cur: pl1.cur, total: pl1.total });
    await E(list => { const w = game.world; list.slice(0, 9).forEach(b => w.setBlock(b[0], b[1], b[2], B.OBSIDIAN, 0)); }, pl1.list);
    await sleep(1200);
    const part = await E(() => ({ hud: el('plan-hud').textContent, lit: game.portals.length }));
    await E(list => { const b = list[9]; game.world.setBlock(b[0], b[1], b[2], B.OBSIDIAN, 0); window.__toasts.length = 0; }, pl1.list);
    await sleep(1500);
    const lit = await E(list => { const w = game.world, xs = list.map(b => b[0]), ys = list.map(b => b[1]), z = list[0][2]; let n = 0; for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) if (w.getBlock(x, y, z) === B.NETHER_PORTAL) n++; return { n, portals: game.portals.length, done: !PLAN.cur, said: window.__toasts.some(t => /The portal lights up/.test(t)) }; }, pl1.list);
    check('put the last block in and the portal lights by itself (no flint and steel)', /9 of 10/.test(part.hud) && part.lit === 0 && lit.n === 6 && lit.portals === 1 && lit.done && lit.said, { part, lit });
    await shot('portal-plan');
    // the kit: one tap and a lit portal stands there
    const K = area(80, 0);
    await goto(K);
    await E(K => { T.stage(K.x, K.y, K.z, 8, 8); T.put(K.x + 0.5, K.y, K.z + 4.5, { yaw: 0, pitch: 0 }); game.portals.length = 0; }, K);
    await sleep(500);
    const near = await E(K => { T.hold(I.PORTAL_KIT, 1); window.__toasts.length = 0; T.aim(K.x + 0.5, K.y, K.z + 4.2); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, said: window.__toasts.slice() }), 500)); }, K);
    check('tapped right at your feet, it asks you to stand back (and is not used up)', near.kits === 1 && near.portals === 0 && near.said.some(t => /Stand back a little/.test(t)), near);
    const used = await E(K => { window.__toasts.length = 0; T.aim(K.x + 0.5, K.y, K.z + 1.5); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => { const w = game.world; let p = 0, o = 0; for (let x = K.x - 3; x <= K.x + 3; x++) for (let y = K.y - 1; y <= K.y + 4; y++) for (let z = K.z; z <= K.z + 2; z++) { const b = w.getBlock(x, y, z); if (b === B.NETHER_PORTAL) p++; else if (b === B.OBSIDIAN) o++; } res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, p, o, said: window.__toasts.slice() }); }, 600)); }, K);
    check('tap the ground in front of you with a Portal Kit: a lit portal is built there, and the kit is used up', used.kits === 0 && used.portals === 1 && used.p === 6 && used.o === 14 && used.said.some(t => /A Nether portal!/.test(t)), used);
    await shot('portal-kit');
    const room = await E(K => { const w = game.world; for (let y = K.y; y < K.y + 4; y++) w.setBlock(K.x + 5, y, K.z - 4, B.STONE, 0); T.put(K.x + 5.5, K.y, K.z - 0.5, { yaw: 0, pitch: 0 }); T.hold(I.PORTAL_KIT, 1); window.__toasts.length = 0; T.aim(K.x + 5.5, K.y, K.z - 2.5); game.player.useCd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ kits: T.count(I.PORTAL_KIT), portals: game.portals.length, said: window.__toasts.slice() }), 500)); }, K);
    check('where there is no room it says so, and builds nothing', room.kits === 1 && room.portals === 1 && room.said.some(t => /not room for a portal/.test(t)), room);
    // and it works: stand in it, and you are in the Nether
    const rec = await E(() => { const p = game.portals[0], s = portalSpot(p, 0); T.put(s[0], s[1], s[2]); return p; });
    const went = await waitFor(() => game.state === 'playing' && game.dim === 'nether', 90000);
    check('stand in it for a moment: off to the Nether', went && !!rec, rec);
    // and home again through the portal on the other side (the rest of this file is in the Overworld)
    await sleep(2500);
    await E(() => { const pl = game.player; T.put(pl.x + 3, pl.y, pl.z + 3, {}); });
    await sleep(2500);
    await E(() => { const p = game.portals.find(q => q.d === 'nether'), s = p && portalSpot(p, 0); if (s) T.put(s[0], s[1], s[2]); });
    const home = await waitFor(() => game.state === 'playing' && game.dim === 'over', 90000);
    check('and the portal on the other side brings you home', home, await E(() => ({ dim: game.dim, portals: game.portals.map(q => q.d) })));
    await sleep(1500);
  }

  if (on('quests')) {
    // ---------- quests ----------
    const Q = area(40, 60);
    await goto(Q);
    await E(Q => { T.stage(Q.x, Q.y, Q.z, 10, 8); T.clearMobs(); T.put(Q.x + 0.5, Q.y, Q.z + 0.5, { yaw: 0, pitch: 0 }); game.stats.quest = null; game.stats.quests = 0; game.settings.difficulty = 2; game.world.time = 0.3; }, Q);
    await sleep(600);
    // two villagers: one with something to ask (an even number), one without
    const ids = await E(Q => { const a = spawnMob(game, 'villager', Q.x + 0.5, Q.y, Q.z - 2.5, { prof: 'farmer', home: [Q.x + 0.5, Q.z - 2.5], vseed: 1000 }), b = spawnMob(game, 'villager', Q.x + 5.5, Q.y, Q.z - 2.5, { prof: 'mason', home: [Q.x + 5.5, Q.z - 2.5], vseed: 1001 }); a.ai = b.ai = () => {}; return { a: a.nid, b: b.nid, offer: [questHasOffer(a), questHasOffer(b)], shop: questGiver({ type: 'villager', prof: 'shopkeeper' }), marshal: questGiver({ type: 'martian', marshal: 0 }), kinds: [questGiver({ type: 'martian' }), questGiver({ type: 'student' })] }; }, Q);
    await sleep(900);
    const marks = await E(() => [...document.querySelectorAll('#quest-marks .quest-mark')].filter(m => m.style.display !== 'none').map(m => m.textContent));
    check('about half the villagers have something to ask: an exclamation mark floats over their heads (never a shopkeeper or a race marshal)', ids.offer.join() === 'true,false' && ids.shop === null && ids.marshal === null && ids.kinds.join() === 'martian,student' && marks.join('') === '!', { ids, marks });
    await shot('quest-mark');
    const tapEnt = async nid => { await E(nid => { const e = game.entities.find(q => q.nid === nid), pl = game.player; T.put(e.x, e.y, e.z + 2.2, { yaw: 0 }); T.aim(e.x, e.y + 1.2, e.z); pl.useCd = 0; }, nid); await sleep(250); await E(nid => { const e = game.entities.find(q => q.nid === nid); T.aim(e.x, e.y + 1.2, e.z); T.tap(); }, nid); await sleep(600); };
    await tapEnt(ids.b);
    const plain = await E(() => { const o = { talk: !!el('quest-talk') && !el('quest-talk').hidden, screen: ui.screen, kind: ui.inv && ui.inv.kind }; closeInv(); game.closeUI && 0; return o; });
    check('a villager with nothing to ask trades as before', !plain.talk && plain.kind === 'trade', plain);
    await E(() => { if (ui.inv) closeInv(); showScreen(null); game.uiOpen = false; });
    await E(nid => { const e = game.entities.find(q => q.nid === nid); e.questOffer = { g: 'villager', k: 'fetch', id: B.OAK_LOG, n: 8, why: 'My roof needs mending.', r: [[I.EMERALD, 2], [I.COIN, 10], [toolId(2, 3), 1]] }; }, ids.a);
    await tapEnt(ids.a);
    const offer = await E(() => { const r = el('quest-talk'); return { open: !!r && !r.hidden, who: r.querySelector('h3').textContent, text: el('quest-text').textContent, reward: el('quest-reward').textContent, also: el('quest-also') && el('quest-also').textContent }; });
    check('tap one with a quest: it asks for help, says what the reward is, and you can still trade instead', offer.open && offer.who === 'The farmer says:' && /Could you help me\? Please bring me 8 Oak Logs\. My roof needs mending\./.test(offer.text) && offer.reward === 'Your reward: 2 Emeralds, 10 Coins and an Iron Sword.' && offer.also === 'Trade instead', offer);
    await E(() => el('quest-yes').click());
    await sleep(500);
    const taken = await E(() => ({ q: game.stats.quest, hud: el('quest-hud').textContent, hidden: el('quest-hud').hidden, marks: [...document.querySelectorAll('#quest-marks .quest-mark')].filter(m => m.style.display !== 'none').map(m => m.textContent).join(''), who: QUESTS.marks.length }));
    check('"I\'ll do it!": the quest shows at the top left, and question marks show who to go back to (any villager)', !!taken.q && taken.q.k === 'fetch' && taken.hud === 'Quest: bring 8 Oak Logs (0 of 8)' && !taken.hidden && /^\?+$/.test(taken.marks) && taken.who === 2, taken);
    await E(() => { T.hold(B.OAK_LOG, 5); });
    await tapEnt(ids.b);
    const remind = await E(() => { const o = { text: el('quest-text').textContent, hud: el('quest-hud').textContent, drop: !!el('quest-drop') }; el('quest-yes').click(); return o; });
    check('not finished yet: it reminds you how far along you are (and you could give the quest up)', /Remember: bring me 8 Oak Logs\. \(5 of 8 so far\.\)/.test(remind.text) && remind.hud === 'Quest: bring 8 Oak Logs (5 of 8)' && remind.drop, remind);
    await E(() => { T.hold(B.OAK_LOG, 10); window.__toasts.length = 0; });
    await sleep(600);
    const ready = await E(() => ({ hud: el('quest-hud').textContent, cls: el('quest-hud').className, said: window.__toasts.some(t => /Quest done! Go back to a villager/.test(t)), mark: document.querySelector('#quest-marks .quest-mark').className }));
    check('when you have everything it says so, and the marks turn green', /^Quest done! Go back to a villager/.test(ready.hud) && /done/.test(ready.cls) && ready.said && /ready/.test(ready.mark), ready);
    await tapEnt(ids.b);
    const fin = await E(() => { const o = { text: el('quest-text').textContent }; el('quest-yes').click(); return new Promise(res => setTimeout(() => { o.logs = T.count(B.OAK_LOG); o.em = T.count(I.EMERALD); o.coins = T.count(I.COIN); o.sword = T.count(toolId(2, 3)); o.quest = game.stats.quest; o.n = game.stats.quests; o.big = el('big-text').textContent; o.said = T.chat(/Quest done! You got 2 Emeralds, 10 Coins and an Iron Sword\. \(1 quest so far\.\)/); o.hud = el('quest-hud').hidden; res(o); }, 500)); });
    check('back to any villager: the logs are handed over and the reward is yours', /You did it, .*Here is your reward/.test(fin.text) && fin.logs === 2 && fin.em === 2 && fin.coins === 10 && fin.sword === 1 && fin.quest === null && fin.n === 1 && fin.big === 'Quest done!' && fin.said && fin.hud, fin);
    const kinds = await E(() => {
      const S = game.stats, out = {};
      S.mined = 100; S.kills = 7; S.races = 2; S.ruins = 3;
      for (const k of ['mine', 'defeat', 'race', 'ruin']) { const q = { g: 'martian', k, n: k === 'mine' ? 20 : k === 'defeat' ? 3 : 1, r: [[I.EMERALD, 1]] }; questTake(q); const p0 = questProgress(S.quest)[0]; if (k === 'mine') S.mined += 20; if (k === 'defeat') S.kills += 3; if (k === 'race') S.races += 1; if (k === 'ruin') S.ruins |= 4; out[k] = [p0, questDone(S.quest), questTask(S.quest)]; }
      S.quest = null;
      const rw = [1, 2, 4, 5, 10].map(n => questReward(n)), ench = rw[3][2][2], kinds5 = new Set(); for (let i = 0; i < 60; i++) kinds5.add(questOffer({ type: 'martian', variant: 0, homeK: 0, nid: 2 * i }).k);
      return { out, base: rw.every(r => r[0][0] === I.EMERALD && r[1][0] === I.COIN && r.length === 3), fifth: itemName(rw[3][2][0]) + ' ' + JSON.stringify(ench), tenth: itemName(rw[4][2][0]), guns: rw.concat([6, 7, 8, 9, 15, 20, 25].map(n => questReward(n))).some(r => r.some(x => x[0] === I.LASER)), offers: [...kinds5].sort().join(), clean: [questClean({ g: 'villager', k: 'fetch', id: B.OAK_LOG, n: 8, r: [[I.EMERALD, 2, [['sharpness', 9]]]] }), questClean({ g: 'dragon', k: 'fetch' }), questClean('x')] };
    });
    check('other quests: dig a while, see off monsters, and on Mars finish a race or find ruins', Object.values(kinds.out).every(v => v[0] === 0 && v[1] === true) && /dig 20 blocks/.test(kinds.out.mine[2]) && /see off 3 monsters/.test(kinds.out.defeat[2]) && /^(defeat,)?fetch,mine,race,ruin$/.test(kinds.offers), { out: kinds.out, offers: kinds.offers });
    check('rewards: emeralds and coins every time and something more; every fifth quest something enchanted; never a gun', kinds.base && kinds.fifth === 'Diamond Sword [["sharpness",3],["knockback",1]]' && kinds.tenth === 'Bow' && !kinds.guns && kinds.clean[0] && kinds.clean[0].r[0][2][0][1] === 5 && kinds.clean[1] === null && kinds.clean[2] === null, kinds);
    const drop = await E(nid => { const e = game.entities.find(q => q.nid === nid); questTake({ g: 'villager', k: 'mine', n: 20, r: [[I.EMERALD, 1]] }); return new Promise(res => { questTalk(e); setTimeout(() => { el('quest-drop').click(); res({ q: game.stats.quest, hud: el('quest-hud').hidden || true }); }, 200); }); }, ids.a);
    check('a quest can be given up', drop.q === null, drop);
    await E(() => { T.clearMobs(); });
  }

  if (on('carnival')) {
    // ---------- the carnival ----------
    await E(() => { T.clearMobs(); game.settings.difficulty = 0; game.world.time = 0.3; game.stats.tickets = 0; game.stats.carnHi = 0; });
    const site = await E(() => { const c = carnSite(), v = game.gen.findVillage('valley', game.seed, game.spawnPos()[0], game.spawnPos()[2], []), sp = game.spawnPos(); return c && { id: c.id, x: c.x, y: c.y, z: c.z, s: c.s, toVillage: Math.round(Math.hypot(c.x - v[0], c.z - v[2])), toStart: Math.round(Math.hypot(c.x - sp[0], c.z - sp[2])), onStart: sp[0] >= c.bbox[0] && sp[0] <= c.bbox[2] && sp[2] >= c.bbox[1] && sp[2] <= c.bbox[3], spots: game.gen.carnivalTouching('valley', game.seed, [[c.x >> 4, c.z >> 4]]), other: (game.gen.carnival('valley', game.seed, [c.id]) || {}).id, elsewhere: [game.gen.carnival('sky', game.seed, []), game.gen.carnivalTouching('sky', game.seed, [[0, 0]]).length], told: T.chat(/There is a carnival \d+ blocks to the \w+\. Look for the Ferris wheel/) }; });
    check('a Sunny Valley world has a carnival beside the village nearest the start (never on top of where you start)', !!site && site.toVillage < 150 && !site.onStart && site.toStart < 260 && site.told, site);
    check('a world from before keeps it off anything built: the spot is given up, and the next best is used instead (other worlds have none)', !!site && site.spots.includes(site.id) && site.other !== site.id && site.elsewhere[0] === null && site.elsewhere[1] === 0, site && { spots: site.spots, other: site.other });
    const CA = { x: site.x, y: site.y + 1, z: site.z };
    await E(C => T.put(C.x + 0.5, C.y, C.z + 0.5 + 12 * carnSite().s, { yaw: carnSite().s > 0 ? 0 : Math.PI, pitch: 0.1 }), CA);
    await waitFor(C => game.world.readyAround(C.x + 0.5, C.z + 0.5, 3) >= 1, 90000, CA);
    await sleep(1500);
    const built = await E(() => {
      const c = carnSite(), w = game.world, L = c.L, Z = lz => c.z + c.s * lz, g = (lx, dy, lz) => w.getBlock(c.x + lx, c.y + dy, Z(lz));
      let flat = 0, n = 0;
      for (let lz = -L.hd + 1; lz < L.hd; lz += 2) for (let lx = -L.hw + 1; lx < L.hw; lx += 2) { n++; if (g(lx, 0, lz) !== B.AIR && g(lx, 0, lz) !== B.WATER && g(lx, 5, lz) !== B.STONE && g(lx, 5, lz) !== B.DIRT && g(lx, 5, lz) !== B.GRASS) flat++; }
      return { flat, n, hub: g(L.wheel[0], L.wheel[2], L.wheel[1]) === B.GLOWSTONE, legs: g(6, 1, L.wheel[1] - 1) === B.QUARTZ_BLOCK && g(-6, 1, L.wheel[1] + 1) === B.QUARTZ_BLOCK, gate: g(0, 5, L.hd) === B.GLOWSTONE && g(L.hw, 5, 0) === B.GLOWSTONE && g(-L.hw, 5, 0) === B.GLOWSTONE && g(0, 1, L.hd) === B.AIR, wall: g(5, 1, L.hd) >= B.WOOL && g(5, 1, L.hd) < B.WOOL + 16, bell: g(L.bell[0], L.bell[2] + 1, L.bell[1]) === B.GOLD_BLOCK, table: g(L.gnomes[0], 1, 5) === B.COAL_BLOCK && g(L.gnomes[0] + 1, 1, 5) === B.OAK_PLANKS, shelf: g(L.cans[0], 1, -7) === B.OAK_PLANKS, counter: g(L.darts[0], 1, -4) === B.SPRUCE_PLANKS, floor: [g(L.cars[0], 0, L.cars[1]), g(L.cars[0] + 1, 0, L.cars[1])].sort().join() === [B.QUARTZ_BLOCK, B.WOOL + 15].sort().join(), kerbGap: g(15, 1, L.cars[1] - 1) === B.AIR && g(13, 1, L.cars[1] - 1) !== B.AIR, lights: L.lights.every(q => g(q[0], 4, q[1]) === B.GLOWSTONE), path: g(0, 0, 3) === B.GRAVEL && g(8, 0, 0) === B.GRAVEL };
    });
    check('its grounds are level, with a striped wall and three gates, a Ferris wheel on its legs, booths, the strength tester, the bumper cars\' floor and a searchlight at each corner', built.flat === built.n && built.hub && built.legs && built.gate && built.wall && built.bell && built.table && built.shelf && built.counter && built.floor && built.kerbGap && built.lights && built.path, built);
    const staff = await waitFor(() => game.entities.filter(e => e.type === 'villager' && e.prof === 'carnie' && !e.removed).length === 7, 15000);
    const who = await E(() => game.entities.filter(e => e.type === 'villager' && e.prof === 'carnie' && !e.removed).map(e => carnJob(e)).sort().join());
    check('seven carnival helpers in red stand by the rides and games (they give no quests and do not trade)', staff && who === 'bell,cans,cars,darts,gnomes,prizes,wheel' && await E(() => questGiver(game.entities.find(e => e.prof === 'carnie')) === null && !!MODELS.villager_carnie), who);
    await sleep(600);
    const hello = await E(() => ({ hud: el('carn-hud') && !el('carn-hud').hidden && el('carn-hud').textContent, said: T.chat(/Welcome to the carnival!/) }));
    check('walking in, you are welcomed, and your tickets show at the top left', hello.hud === 'Carnival tickets: 0' && hello.said, hello);
    await shot('carnival-day');
    const carnie = job => E(job => { const e = game.entities.find(q => q.prof === 'carnie' && !q.removed && carnJob(q) === job); return e && e.nid; }, job);
    const tapEnt = async nid => { await E(nid => { const e = game.entities.find(q => q.nid === nid), pl = game.player, c = carnSite(); T.put(e.x, c.y + 1.02, e.z - 3 * c.s * Math.sign((e.z - c.z - 0.5) * c.s), {}); T.aim(e.x, e.y + 1.2, e.z); pl.useCd = 0; }, nid); await sleep(300); await E(nid => { const e = game.entities.find(q => q.nid === nid); T.aim(e.x, e.y + 1.2, e.z); game.player.useCd = 0; T.tap(); }, nid); await sleep(600); };
    const ask = () => E(() => { const r = el('carn-talk'); return r && !r.hidden ? { title: r.querySelector('h3').textContent, text: el('carn-text').textContent, yes: el('carn-yes') && el('carn-yes').textContent } : null; });
    // the Ferris wheel
    await tapEnt(await carnie('wheel'));
    const wq = await ask();
    check('tap the helper by the wheel: "Hop on!"', !!wq && wq.title === 'The Ferris Wheel' && /see for miles/.test(wq.text) && wq.yes === 'Hop on!', wq);
    await E(() => el('carn-yes').click());
    await sleep(500);
    const on1 = await E(() => { const c = carnSite(), pl = game.player, st = CARN.seat; return st && { kind: st.kind, y: Math.round((pl.y - c.y) * 10) / 10, flags: carnFlags() >> 20, hud: el('carn-hud').textContent }; });
    for (let i = 0; i < 8; i++) { await E(() => { game.world.clock += 3; }); await sleep(120); }   // (half way round)
    const top = await E(() => { const c = carnSite(), pl = game.player; return { up: Math.round(pl.y - c.y), seat: !!CARN.seat }; });
    await shot('carnival-wheel-top');
    check('you sit in the seat at the bottom and it carries you up and over the top, far above the ground', !!on1 && on1.kind === 'wheel' && on1.y < 4 && on1.flags === 1 && /Ferris Wheel/.test(on1.hud) && top.seat && top.up >= 17, { on1, top });
    await E(() => { window.__toasts.length = 0; });
    for (let i = 0; i < 12 && await E(() => !!CARN.seat); i++) { await E(() => { game.world.clock += 3; }); await sleep(120); }
    const off = await E(() => { const c = carnSite(), pl = game.player; return { seat: !!CARN.seat, y: Math.round((pl.y - c.y) * 10) / 10, near: Math.hypot(pl.x - (c.x + 0.5 + 2.2), pl.z - (c.z + 0.5 - 8 * c.s)) < 1.5, said: window.__toasts.some(t => /What a view!/.test(t)), hp: pl.health }; });
    check('once round and it sets you down beside the wheel, unhurt', !off.seat && off.near && off.y > 0.9 && off.y < 1.6 && off.said && off.hp === 20, off);
    await tapEnt(await carnie('wheel'));
    await E(() => el('carn-yes').click());
    await sleep(300);
    await E(() => { game.world.clock += 12; });
    await sleep(1200);
    await E(() => { game.input.sneak = true; });
    await sleep(300);
    const early = await E(() => { game.input.sneak = false; const c = carnSite(), pl = game.player; return { seat: !!CARN.seat, y: Math.round((pl.y - c.y) * 10) / 10 }; });
    check('Sneak gets you off early, safely on the ground', !early.seat && early.y < 1.6, early);
    // knock down the cans
    await tapEnt(await carnie('cans'));
    const cq = await ask();
    await E(() => el('carn-yes').click());
    await sleep(300);
    const throwAt = async (list, k) => { await E(([list, k]) => { const c = carnSite(), t = CARN[list][k], pl = game.player, L = c.L, bx = list === 'cans' ? L.cans[0] : L.darts[0], p = carnAt(c, bx, -2.6); T.put(p[0], c.y + 1.02, p[1], {}); T.aim(t.x, t.y + (list === 'cans' ? 0.19 : 0.28), t.z); CARN.game.cd = 0; T.tap(); }, [list, k]); await sleep(900); };
    await throwAt('cans', 1);
    const c1 = await E(() => ({ score: CARN.game && CARN.game.score, shots: CARN.game && CARN.game.shots, hud: el('carn-hud').textContent, up: CARN.cans.map(q => q.up ? 1 : 0).join('') }));
    check('"Play!", look at the cans and tap: the ball knocks the middle can out, and the cans standing on it fall too', !!cq && cq.yes === 'Play!' && /5 balls/.test(cq.text) && c1.score === 4 && c1.shots === 4 && c1.up === '101000' && c1.hud === 'Knock Down the Cans: 4 of 6 down, 4 balls left', c1);
    await shot('carnival-cans');
    await throwAt('cans', 0); await throwAt('cans', 2);
    await sleep(1500);
    const c2 = await E(() => ({ game: !!CARN.game, tickets: game.stats.tickets, said: T.chat(/You knocked down every can! You win 5 tickets!/), big: el('big-text').textContent }));
    check('all six down: 5 tickets', !c2.game && c2.tickets === 5 && c2.said && c2.big === '+5 tickets', c2);
    await tapEnt(await carnie('cans'));
    await E(() => el('carn-yes').click());
    await sleep(300);
    const again = await E(() => { const c = carnSite(), pl = game.player, p = carnAt(c, c.L.cans[0], -2.6); T.put(p[0], c.y + 1.02, p[1], {}); const o = { up: CARN.cans.every(q => q.up) }; pl.yaw += Math.PI; return o; });
    for (let i = 0; i < 5; i++) { await E(() => { CARN.game && (CARN.game.cd = 0); T.tap(); }); await sleep(250); }
    await sleep(4500);
    const miss = await E(() => ({ game: !!CARN.game, tickets: game.stats.tickets, said: T.chat(/You knocked down 0 of the 6 cans\. You win 1 ticket!/) }));
    check('the cans are stood up again for the next game; miss with every ball and you still win a ticket', again.up && !miss.game && miss.tickets === 6 && miss.said, { again, miss });
    // pop the balloons
    await tapEnt(await carnie('darts'));
    await E(() => el('carn-yes').click());
    await sleep(300);
    for (const k of [0, 4, 7, 10, 14, 2]) await throwAt('loons', k);
    await sleep(1500);
    const d1 = await E(() => ({ game: !!CARN.game, tickets: game.stats.tickets, said: T.chat(/A balloon with every dart! You win 5 tickets!/), left: CARN.loons ? CARN.loons.filter(q => q.up).length : -1 }));
    check('pop the balloons: six darts, six balloons, 5 tickets', !d1.game && d1.tickets === 11 && d1.said && (d1.left === 9 || d1.left === -1), d1);
    // bop the gnome
    await tapEnt(await carnie('gnomes'));
    await E(() => el('carn-yes').click());
    await sleep(300);
    await E(() => { const c = carnSite(), g = CARN.game, p = carnAt(c, c.L.gnomes[0], 3.4); T.put(p[0], c.y + 1.02, p[1], {}); g.nextT = 99; for (const hl of CARN.holes) hl.until = 0; CARN.holes[3].until = g.t + 6; });
    await sleep(700);
    const g0 = await E(() => { const c = carnSite(), hl = CARN.holes[3]; T.aim(hl.x + 0.9, c.y + 2.42, hl.z); CARN.game.cd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ h: Math.round(hl.h * 10) / 10, score: CARN.game.score }), 300)); });
    await shot('carnival-gnome');
    const g1 = await E(() => { const c = carnSite(), hl = CARN.holes[3]; T.aim(hl.x, c.y + 2.42, hl.z); CARN.game.cd = 0; T.tap(); return new Promise(res => setTimeout(() => res({ score: CARN.game.score, hud: el('carn-hud').textContent, bop: hl.bop > 0 || hl.h < 1 }), 300)); });
    await E(() => { CARN.game.score = 7; CARN.game.left = 0.2; });
    await sleep(1500);
    const g2 = await E(() => ({ game: !!CARN.game, tickets: game.stats.tickets, said: T.chat(/You bopped 7 gnomes\. You win 2 tickets!/) }));
    check('bop the gnome: one pops up out of the table; a tap beside it misses, a tap on it bops it; a ticket for every three', g0.h >= 0.9 && g0.score === 0 && g1.score === 1 && /Bop the Gnome: 1 bopped, \d+ seconds left/.test(g1.hud) && g1.bop && !g2.game && g2.tickets === 13 && g2.said, { g0, g1, g2 });
    // ring the bell
    await tapEnt(await carnie('bell'));
    await E(() => el('carn-yes').click());
    await sleep(300);
    const b0 = await E(() => { const g = CARN.game; g.pt = 0.4; g.cd = 0; const m = { shown: !el('carn-meter').hidden, hud: el('carn-hud').textContent }; T.tap(); return m; });
    await waitFor(() => CARN.game && CARN.game.phase === 'aim' && CARN.game.tries === 2, 15000);
    const b1 = await E(() => { const g = CARN.game; const o = { tries: g.tries, best: Math.round(g.best * 100) / 100, phase: g.phase }; g.pt = 0.99; g.cd = 0; window.__toasts.length = 0; window.__puck = 0; const iv = setInterval(() => { window.__puck = Math.max(window.__puck, CARN.puck); if (!CARN.game) clearInterval(iv); }, 30); T.tap(); return o; });
    await waitFor(() => CARN.puck > 0.5, 8000);
    await shot('carnival-bell');
    await waitFor(() => !CARN.game, 15000);
    await sleep(300);
    const puck = await E(() => Math.round(window.__puck * 100) / 100);
    const b2 = await E(() => ({ game: !!CARN.game, tickets: game.stats.tickets, ding: window.__toasts.some(t => /DING!/.test(t)), said: T.chat(/You rang the bell! You win 5 tickets!/), meter: el('carn-meter').hidden }));
    check('ring the bell: a bar goes up and down; a tap too soon sends the puck part of the way, a tap at the top rings the bell for 5 tickets', b0.shown && /3 goes left/.test(b0.hud) && b1.tries === 2 && b1.best > 0.3 && b1.best < 0.5 && b1.phase === 'aim' && puck > 0.5 && !b2.game && b2.tickets === 18 && b2.ding && b2.said && b2.meter, { b0, b1, puck, b2 });
    // the bumper cars
    await tapEnt(await carnie('cars'));
    const bq = await ask();
    await E(() => el('carn-yes').click());
    await sleep(400);
    const k0 = await E(() => { const c = carnSite(), st = CARN.seat, A = carnArena(c); game.input.fwd = true; return st && { kind: st.kind, flags: carnFlags() >> 20, x: st.x, z: st.z, inA: st.x > A[0] && st.x < A[2] && st.z > A[1] && st.z < A[3] }; });
    await sleep(1200);
    const k1 = await E(k0 => { const st = CARN.seat, pl = game.player; game.input.fwd = false; return { moved: Math.hypot(st.x - k0.x, st.z - k0.z), same: Math.hypot(pl.x - st.x, pl.z - st.z) < 0.01 }; }, k0);
    await shot('carnival-cars');
    await E(() => { game.input.fwd = true; game.input.right = true; });
    await sleep(6000);
    const k2 = await E(() => { const c = carnSite(), st = CARN.seat, A = carnArena(c); game.input.fwd = false; game.input.right = false; const q = carnNpc(c, 0); const o = { inA: st.x >= A[0] + 0.7 && st.x <= A[2] - 0.7 && st.z >= A[1] + 0.7 && st.z <= A[3] - 0.7, bumps: st.bumps }; st.hitT = 0; st.bumps = 3; st.x = q[0] + 0.5; st.z = q[1]; return o; });
    await sleep(500);
    const k3 = await E(() => { const st = CARN.seat; const o = { bumps: st.bumps, pushed: Math.hypot(CARN.npc[0].ox, CARN.npc[0].oz) > 0.05 || Math.hypot(CARN.npc[0].vx, CARN.npc[0].vz) > 0.5, hud: el('carn-hud').textContent }; game.input.sneak = true; return o; });
    await sleep(1300);
    const k4 = await E(() => { game.input.sneak = false; const c = carnSite(), A = carnArena(c), pl = game.player; return { seat: !!CARN.seat, out: !(pl.x > A[0] && pl.x < A[2] && pl.z > A[1] && pl.z < A[3]), tickets: game.stats.tickets, said: T.chat(/You made 4 bumps\. You win 2 tickets!/), hp: pl.health }; });
    check('the bumper cars: "Get in!", steer round the floor (never off it), bump a gnome\'s car and it is shoved aside; Sneak ends the ride with tickets for the bumps', !!bq && bq.yes === 'Get in!' && k0.kind === 'car' && k0.flags === 2 && k0.inA && k1.moved > 1.5 && k1.same && k2.inA && k3.bumps === 4 && k3.pushed && /Bumper cars: 4 bumps, \d+ seconds left/.test(k3.hud) && !k4.seat && k4.out && k4.tickets === 20 && k4.said && k4.hp === 20, { bq, k0, k1, k2, k3, k4 });
    await E(() => { const c = carnSite(), A = carnArena(c); T.put((A[0] + A[2]) / 2, c.y + 9, A[1] - 3 * c.s + (c.s > 0 ? 0 : A[3] - A[1] + 6) * 0, { flying: true, yaw: c.s > 0 ? Math.PI : 0, pitch: -1.0 }); });
    await sleep(900);
    await shot('carnival-cars-above');
    await E(() => { const c = carnSite(), p = carnAt(c, 0, 14); T.put(p[0], c.y + 1.02, p[1], { flying: false, yaw: c.s > 0 ? 0 : Math.PI, pitch: 0.3 }); });
    await sleep(900);
    await shot('carnival-front');
    // the prize stall
    await tapEnt(await carnie('prizes'));
    const pz = await E(() => { const r = el('carn-talk'); const o = { title: r.querySelector('h3').textContent, text: el('carn-text').textContent, list: [...r.querySelectorAll('.carn-prize')].map(b => b.textContent + (b.disabled ? ' (no)' : '')) }; r.querySelector('#carn-prize-0').click(); return o; });
    await sleep(300);
    const pz2 = await E(() => { const r = el('carn-talk'); const o = { tickets: game.stats.tickets, corn: T.count(I.POPCORN), text: el('carn-text').textContent, food: itemDef(I.POPCORN).food > 0 && itemDef(I.COTTON_CANDY).food > 0 && !!ICONS[I.POPCORN] && !!ICONS[I.COTTON_CANDY] }; r.querySelector('#carn-prize-9').click(); return new Promise(res => setTimeout(() => { o.diamond = T.count(I.DIAMOND); o.after = game.stats.tickets; o.robotOff = el('carn-talk').querySelector('#carn-prize-10').disabled; el('carn-no').click(); res(o); }, 300)); });
    check('the prize stall swaps tickets for prizes (popcorn, cotton candy, hats, a diamond, a robot...); you cannot buy what you have not the tickets for', pz.title === 'The Prize Stall' && /You have 20 tickets/.test(pz.text) && pz.list.length === 11 && pz.list[0] === '2 Popcorn: 2 tickets' && pz.list[5] === '10 Coins: 6 tickets' && pz.list[9] === 'Diamond: 20 tickets' && pz.list[10] === 'Robot: 30 tickets (no)' && pz2.tickets === 18 && pz2.corn === 2 && /You have 18 tickets/.test(pz2.text) && pz2.food && pz2.diamond === 0 && pz2.after === 18 && pz2.robotOff, { pz, pz2 });
    // after dark
    await E(() => { const c = carnSite(), p = carnAt(c, 0, 10); game.world.time = 0.75; T.put(p[0], c.y + 1.02, p[1], { yaw: c.s > 0 ? 0 : Math.PI, pitch: 0.45 }); });
    await sleep(1500);
    await shot('carnival-night');
    const far = await E(() => { const c = carnSite(), pl = game.player; T.put(c.x + 0.5 + 600, 110, c.z + 0.5, { flying: true }); T.aim(c.x, c.y + 60, c.z); return { day: Math.round(game.sky.day * 100) / 100 }; });
    await sleep(2500);
    await shot('carnival-searchlights-far');
    const farPix = await E(() => { const c = carnSite(), pl = game.player; return { d: Math.round(Math.hypot(pl.x - c.x, pl.z - c.z)), lit: game.sky.day < 0.3, loaded: game.world.getBlock(c.x, c.y, c.z) !== B.UNLOADED }; });
    check('after dark the searchlights are on, even from 600 blocks away where the carnival itself is far out of sight', far.day < 0.3 && farPix.d >= 590 && !farPix.loaded, { far, farPix });
    await E(() => { game.world.time = 0.3; T.clearMobs(); });
  }

  if (on('helper')) {
    // ---------- your helper ----------
    const H = area(-40, 40);
    await goto(H);
    await E(H => { T.stage(H.x, H.y, H.z, 12, 8); T.clearMobs(); T.put(H.x + 0.5, H.y, H.z + 0.5, { yaw: 0, pitch: 0 }); game.settings.difficulty = 2; game.world.time = 0.3; }, H);
    await sleep(1200);
    const first = await E(() => { const b = PROFILE.buddy, pl = game.player; return { has: !!b, on: b && b.on, met: b && b.met, lvl: buddyLevel(), name: buddyName(), hello: T.chat(/It is your very own helper/), near: BUD.set && Math.hypot(BUD.x - pl.x, BUD.z - pl.z), up: BUD.y - pl.y, models: [1, 2, 3, 4, 5].every(k => !!MODELS['buddy_' + k]), state: buddyState() & 1,
      levels: [0, 59, 60, 180, 400, 800, 5000].map(buddyLevelOf).join(''), colours: BUDDY_COLORS.length }; });
    check('everyone has a helper of their own from the start: it says hello and floats beside you', first.has && first.on && first.met && first.lvl === 1 && first.name === 'Glim' && first.hello && first.near < 2 && first.up > 1 && first.up < 2 && first.models && first.state === 1, first);
    check('five levels, and six colours to pick from', first.levels === '1123455' && first.colours === 6, first.levels);
    await E(() => { const pl = game.player; T.aim(BUD.x, BUD.y, BUD.z); });
    await sleep(500);
    await shot('helper');
    await E(H => T.put(H.x + 8.5, H.y, H.z - 8.5, { yaw: 1.2 }), H);
    await sleep(1500);
    const follow = await E(() => { const pl = game.player; return Math.hypot(BUD.x - pl.x, BUD.z - pl.z); });
    check('it comes along wherever you go', follow < 2.2, follow);
    const light = await E(() => { const a = skyState(0.75, 'valley'), b = skyState(0.75, 'valley'); buddyLight(b); PROFILE.buddy.on = 0; const c = skyState(0.75, 'valley'); buddyLight(c); PROFILE.buddy.on = 1; return { dark: a.minLight[0], lit: b.minLight[0], resting: c.minLight[0] }; });
    check('level 1: dark places are lit while it is out', light.lit > 0.2 && light.dark < 0.1 && light.resting === light.dark, light);
    const xp = await E(() => { const b = PROFILE.buddy; b.xp = 0; BUD.xpT = 9.99; return new Promise(res => setTimeout(() => { const t = b.xp; game.stats.mined = (game.stats.mined | 0) + 4; game.stats.kills = (game.stats.kills | 0) + 1; setTimeout(() => res({ time: t, after: b.xp }), 300); }, 300)); });
    check('it grows by being with you, and by what you do together (mining, defeating monsters)', xp.time >= 1 && xp.time < 2 && Math.abs(xp.after - xp.time - 4) < 0.2, xp);
    const up = await E(() => { PROFILE.buddy.xp = 59.5; buddyXp(1); return new Promise(res => setTimeout(() => res({ lvl: buddyLevel(), big: el('big-text').textContent, said: T.chat(/Glim: I can do something new! Warns you when a monster is near/) }), 300)); });
    check('at 60 it grows to level 2, and tells you what it can do now', up.lvl === 2 && /Glim grew! Level 2/.test(up.big) && up.said, up);
    const warn = await E(() => { const pl = game.player; pl.yaw = 0; const z = spawnMob(game, 'zombie', pl.x, pl.y, pl.z + 7); z.ai = () => {}; z.speedMul = 0; window.__z = z; BUD.warnT = 0; BUD.scanT = 0; return new Promise(res => setTimeout(() => res({ said: T.chat(/Glim: Careful! A zombie is behind you!/), hp: z.hp }), 1200)); });
    check('level 2: it warns you about a monster, and says where it is', warn.said, warn);
    const home = await E(() => { openBuddyMenu(); const r = el('buddy-menu'), o = { open: !r.hidden, title: r.querySelector('h3').textContent, lvl: el('buddy-level').textContent, powers: [...r.querySelectorAll('.buddy-powers li')].map(l => l.className).join(), colours: r.querySelectorAll('.buddy-color').length, home: !!el('buddy-home') }; el('buddy-home').click(); o.shut = r.hidden; return new Promise(res => setTimeout(() => { o.said = T.chat(/Glim: (Home is \d+ blocks to the|You are home already)/); res(o); }, 300)); });
    check('its page (the Helper button, or H): its level, what it can do, and "Which way is home?"', home.open && home.title === 'Glim, your helper' && /^Level 2 of 5: \d+ of 120 to the next level/.test(home.lvl) && home.powers === 'got,got,not,not,not' && home.colours === 6 && home.shut && home.said, home);
    const named = await E(() => { openBuddyMenu(); const inp = el('buddy-name'); inp.value = 'Sparky'; inp.dispatchEvent(new Event('change')); el('buddy-menu').querySelectorAll('.buddy-color')[1].click(); const o = { name: buddyName(), c: PROFILE.buddy.c, title: el('buddy-menu').querySelector('h3').textContent, on: el('buddy-menu').querySelectorAll('.buddy-color')[1].classList.contains('on') }; el('buddy-ok').click(); o.saved = JSON.parse(store.get(PROFILE_KEY)).buddy; return o; });
    check('you give it a name and pick its colour, and they are kept on your iPad', named.name === 'Sparky' && named.c === 1 && named.title === 'Sparky, your helper' && named.on && named.saved.name === 'Sparky' && named.saved.c === 1, named);
    await E(() => { window.__z.removed = true; PROFILE.buddy.xp = 180; });
    const mag = await E(() => { const pl = game.player, n0 = T.count(I.DIAMOND); dropItem(game, pl.x + 4.5, pl.y + 0.5, pl.z, I.DIAMOND, 2); return new Promise(res => setTimeout(() => res({ got: T.count(I.DIAMOND) - n0, lvl: buddyLevel() }), 3500)); });
    check('level 3: things lying a few blocks away come over to you', mag.lvl === 3 && mag.got === 2, mag);
    await E(() => { PROFILE.buddy.xp = 400; });
    const heal = await E(() => { const pl = game.player; pl.health = 10; BUD.hp = 10; BUD.hurtAt = game.t - 20; BUD.healT = 4.9; return new Promise(res => setTimeout(() => res({ hp: pl.health, lvl: buddyLevel() }), 800)); });
    check('level 4: it mends your hearts, a little at a time', heal.lvl === 4 && heal.hp === 11, heal);
    const fall = await E(H => { const pl = game.player; pl.health = 20; BUD.hp = 20; T.put(H.x + 0.5, H.y + 30, H.z + 0.5); return new Promise(res => { const t0 = performance.now(), iv = setInterval(() => { if ((pl.onGround && pl.y < H.y + 1) || performance.now() - t0 > 15000) { clearInterval(iv); setTimeout(() => res({ hp: pl.health, y: pl.y - H.y, said: T.chat(/Sparky: Got you!/) }), 300); } }, 50); }); }, H);
    check('and catches you when you fall: a long drop does not hurt', fall.hp === 20 && fall.y < 1 && fall.said, fall);
    await E(() => { PROFILE.buddy.xp = 800; });
    const zap = await E(() => { const pl = game.player, z = spawnMob(game, 'zombie', pl.x + 3, pl.y, pl.z); BUD.zapT = 0; BUD.scanT = 0; return new Promise(res => setTimeout(() => { const o = { lvl: buddyLevel(), stun: z.stun > 0, frozen: z.frozen > 0, hp: z.hp, me: pl.health }; z.removed = true; res(o); }, 1500)); });
    check('level 5: a monster that comes too close is dazzled (it stops, with stars round its head)', zap.lvl === 5 && zap.stun && zap.frozen && zap.me === 20, zap);
    await E(() => { const pl = game.player; T.aim(BUD.x, BUD.y, BUD.z); });
    await sleep(500);
    await shot('helper-5');
    const rest = await E(() => { openBuddyMenu(); const full = el('buddy-level').textContent; el('buddy-rest').click(); return new Promise(res => setTimeout(() => { const o = { full, on: PROFILE.buddy.on, drawn: BUD.set, state: buddyState() }; openBuddyMenu(); o.label = el('buddy-rest').textContent; el('buddy-rest').click(); setTimeout(() => { o.back = PROFILE.buddy.on === 1 && BUD.set; res(o); }, 400); }, 400)); });
    check('"Have a rest" puts it away, and "Come out again!" brings it back', /Level 5 of 5: all grown up!/.test(rest.full) && rest.on === 0 && !rest.drawn && rest.state === 0 && /Come out again/.test(rest.label) && rest.back, rest);
    // it belongs to you, not to the world: another world, the same helper
    await E(() => { game.quitToTitle(); });
    await sleep(800);
    await E(() => { game.startWorld('sky', 'survival', true); });
    await waitFor(() => game.state === 'playing', 90000);
    await sleep(1500);
    const other = await E(() => ({ map: game.mapId, name: buddyName(), lvl: buddyLevel(), c: PROFILE.buddy.c, out: BUD.set, hello: window.__chats.filter(m => /It is your very own helper/.test(m)).length > 1 }));
    check('it belongs to you, not to one world: in another world it is the same helper, as grown as it was', other.map === 'sky' && other.name === 'Sparky' && other.lvl === 5 && other.c === 1 && other.out && !other.hello, other);
  }

  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close(); server.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
