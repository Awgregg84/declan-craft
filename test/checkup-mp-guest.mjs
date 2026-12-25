// Check-up: what a guest keeps when leaving and joining again, and what is on the screen when a world closes.
// Sections can be picked: node test/checkup-mp-guest.mjs quest house command hold talks prompt brew life
// (a mixed pair: HOST_BUILD=old.html or GUEST_BUILD=old.html)
import { pair, join, sleep, check, done, waitFor, on } from './kit.mjs';
const files = { hostFile: process.env.HOST_BUILD, guestFile: process.env.GUEST_BUILD };
async function again(H, G, code) {   // the guest leaves through the menu's way out, and joins again
  await G.evaluate(() => game.quitToTitle());
  await waitFor(H, () => !MP.links.size, 20000);
  await join(H, G, code || await H.evaluate(() => MP.code));
}
const pages = [];
if (['quest', 'house', 'command', 'hold', 'talks', 'prompt', 'brew'].some(on)) {
  const { H, G, code } = await pair(files); pages.push(H, G);
  await H.evaluate(() => { game.settings.difficulty = 0; T.floor(6); });
  if (on('quest')) {
    const take = k => G.evaluate(k => { const S = game.stats; S.mined = 50; S.races = 2; questTake({ g: 'villager', k, n: k === 'mine' ? 20 : 3, r: [[I.EMERALD, 1]] }); S.mined += 5; S.races++; MP.sendSave(); return [S.quest.b, questProgress(S.quest)]; }, k);
    const before = await take('mine');
    await again(H, G, code);
    const mine = await G.evaluate(() => { const p = questProgress(game.stats.quest)[0]; game.stats.mined = (game.stats.mined || 0) + 1; return [p, questProgress(game.stats.quest)[0]]; });
    check('a digging quest goes on where it was after joining again', before[1][0] === 5 && mine[0] === 5 && mine[1] === 6, { before, mine });
    await again(H, G, code);
    const twice = await G.evaluate(() => questProgress(game.stats.quest)[0]);
    check('and once more', twice === 6, twice);
    await take('race');
    await again(H, G, code);
    const race = await G.evaluate(() => { const p = questProgress(game.stats.quest)[0]; game.stats.races = (game.stats.races || 0) + 1; return [p, questProgress(game.stats.quest)[0]]; });
    check('a race quest goes on where it was after joining again', race[0] === 1 && race[1] === 2, race);
    if (await G.evaluate(() => typeof questBack === 'function')) {
      const old = await G.evaluate(() => { const S = game.stats; S.mined = 0; S.quest = questBack('{"g":"villager","k":"mine","id":0,"n":20,"b":200,"r":[]}'); S.mined = 1; const r = questProgress(S.quest)[0]; S.quest = null; return r; });
      check('a quest kept by the older version counts from now instead of being stuck', old === 1, old);
    }
  }
  if (on('house')) {
    const was = await G.evaluate(() => { Object.assign(game.stats, { house: 0, martians: 2, eggGift: 1 }); return houseOf().name; });
    await again(H, G, code);
    const now = await G.evaluate(() => [houseOf() && houseOf().name, game.stats.martians, game.stats.eggGift]);
    check('a guest keeps their Hogwarts house and their Martian friends', now[0] === was && now[1] === 2 && now[2] === 1, { was, now });
    await G.evaluate(() => { delete game.stats.house; });
    await again(H, G, code);
    check('no house stays no house', await G.evaluate(() => houseOf() === null));
  }
  if (on('command')) {
    const sp = await G.evaluate(() => { const p = game.player; T.put(Math.floor(p.x) + 3.5, p.y + 0.2, Math.floor(p.z) + 2.5); game.runCommand('/spawnpoint'); return [p.x, p.y, p.z]; });
    await G.evaluate(() => { const p = game.player; T.put(p.x - 5, p.y, p.z); });
    await again(H, G, code);
    const got = await G.evaluate(() => { game.mode = 'survival'; game.player.invuln = 0; game.player.damage(1000, 'void'); game.respawn(); const p = game.player; return [p.x, p.y, p.z]; });
    check('a guest who set a spawn point wakes up there, also after joining again', got.every((v, i) => Math.abs(v - sp[i]) < 0.6), { sp, got });
    check('and the host\'s own spawn point stays as it was', await H.evaluate(sp => Math.hypot(game.worldSpawn[0] - sp[0], game.worldSpawn[2] - sp[2]) > 0.5, sp));
    const said = await G.evaluate(() => { game.runCommand('/difficulty peaceful'); return T.chat().pop(); });
    check('a guest\'s /difficulty says whose monsters they are', /Declan's iPad/.test(said), said);
  }
  if (on('brew')) {
    await H.evaluate(() => { const p = game.player, w = game.world, x = Math.floor(p.x) + 2, y = Math.floor(p.y), z = Math.floor(p.z); w.setBlock(x, y, z, B.BREWING_STAND, 0); window.__b = [x, y, z]; });
    const b = await H.evaluate(() => __b);
    await waitFor(G, b => game.world.getBlock(...b) === B.BREWING_STAND, 20000, b);
    await H.evaluate(b => { game.openScreen('brew', MP.useTile(...b, 'brew')); }, b);
    await G.evaluate(b => { el('toast').textContent = ''; game.openScreen('brew', MP.useTile(...b, 'brew')); }, b);
    await waitFor(G, () => /is using/.test(el('toast').textContent), 8000);
    const g = await G.evaluate(() => el('toast').textContent);
    await H.evaluate(() => game.closeUI());
    await G.evaluate(b => { game.openScreen('brew', MP.useTile(...b, 'brew')); }, b);
    await waitFor(H, b => MP.tileUser(game.world.getTile(...b, 'brew'), 'host'), 8000, b);
    const h = await H.evaluate(b => { MP.useTile(...b, 'brew'); return el('toast').textContent; }, b);
    await G.evaluate(() => game.closeUI());
    check('a brewing stand in use is called a brewing stand', /using this brewing stand\./.test(g) && /using this brewing stand\./.test(h), { g, h });
  }
  if (on('prompt')) {
    for (const page of ['openBuddyMenu()', "carnAsk('The Test', ['x'], 'Yes', null)"]) {
      await G.evaluate(() => game.quitToTitle());
      await waitFor(H, () => !MP.links.size, 20000);
      await H.evaluate(s => { (0, eval)(s); }, page);
      await G.evaluate(c => { game.dragLook = true; MP.join(c); }, code);
      await waitFor(H, () => !el('join-prompt').hidden, 60000);
      const top = await H.evaluate(() => { const r = el('btn-allow').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e.id || e.className); });
      check('the join question can be tapped over ' + page.split('(')[0], top === 'btn-allow', top);
      await H.evaluate(() => { MP.answerPrompt(true); document.querySelectorAll('.planet-pick').forEach(d => { d.hidden = true; }); game.uiOpen = false; });
      await waitFor(G, () => game.state === 'playing' && MP.welcomed, 150000);
    }
  }
  if (on('talks')) {
    const died = await G.evaluate(() => { carnAsk('The Test', ['x'], 'Yes', null); game.mode = 'survival'; game.player.invuln = 0; game.player.damage(1000, 'void'); const r = [game.state, el('carn-talk').hidden]; game.respawn(); return r; });
    check('an open box goes away when you faint', died[0] === 'dead' && died[1], died);
  }
  if (on('hold')) {
    const things = () => G.evaluate(() => {
      const p = game.player; if (ui.inv) game.closeUI(); p.inv.fill(null); p.inv[3] = { id: I.DIAMOND, count: 5 }; p.inv[4] = { id: I.COAL, count: 7 };
      openInv('inv'); ui.cursor = p.inv[3]; p.inv[3] = null; ui.inv.grid[1] = { id: I.STICK, count: 4 };
    });
    const kept = "id => id.map(k => MP.guestSaves.guestpid002.inv.reduce((n, s) => n + (s && s.id === k ? s.count : 0), 0))";
    await things();
    await sleep(4500);   // (the save every 3 seconds)
    const a = await H.evaluate(k => (0, eval)(k)([I.DIAMOND, I.COAL, I.STICK]), kept);
    const mine = await G.evaluate(() => [ui.cursor && ui.cursor.count, T.count(I.DIAMOND), ui.inv.grid[1] && ui.inv.grid[1].count]);
    check('if the line drops, what is on the finger and in the crafting squares is in the save', a.join() === '5,7,4' && mine.join() === '5,0,4', { a, mine });
    await G.evaluate(() => { game.closeUI(); const p = game.player; p.inv.fill(null); p.inv[0] = null; openEnchant(Math.floor(p.x) + 1, Math.floor(p.y), Math.floor(p.z)); ui.inv.ench.slots[0] = { id: toolId(3, 3), count: 1, dmg: 9 }; ui.inv.ench.slots[1] = { id: I.LAPIS, count: 3 }; MP.sendSave(); });
    await sleep(700);
    const e = await H.evaluate(() => MP.guestSaves.guestpid002.inv.filter(Boolean).map(s => [s.id === toolId(3, 3) ? 'sword' : s.id === I.LAPIS ? 'lapis' : s.id, s.count, s.dmg | 0]));
    check('so is a tool on the enchanting table', JSON.stringify(e) === '[["sword",1,9],["lapis",3,0]]', e);
    await things();
    await G.evaluate(() => { carnAsk('The Test', ['x'], 'Yes', null); });
    const slot = await H.evaluate(() => { const s = game.slot; game.quitToTitle(); return s; });
    await waitFor(G, () => game.state === 'title', 15000); await sleep(1500);
    const s = await H.evaluate(slot => { const d = JSON.parse(store.get(saveKey(slot))).players.guestpid002; return [I.DIAMOND, I.COAL, I.STICK].map(k => d.inv.reduce((n, s) => n + (s && s.id === k ? s.count : 0), 0)); }, slot);
    check('when the host closes the world, so is everything', s.join() === '5,7,4', s);
    const t = await G.evaluate(() => [ui.screen, el('carn-talk').hidden]);
    check('and no box is left over the title', t[0] === 'scr-msg' && t[1], t);
  }
}
if (on('life')) {
  const { H, G, code } = await pair({ ...files, world: 'life' }); pages.push(H, G);
  await waitFor(G, () => T.ents('villager').filter(e => e.vseed === 7 || e.vseed === 8).length === 2, 60000);
  const care = await G.evaluate(() => T.ents('villager').filter(e => e.vseed === 7 || e.vseed === 8).map(e => [questGiver(e), questHasOffer(e)]));
  check('the grown-ups at home ask a guest for nothing', care.length === 2 && care.every(c => c[0] === null && !c[1]), care);
  await waitFor(G, () => game.stats.lifeSeen > 0, 20000);
  check('a new baby is welcomed', await G.evaluate(() => T.chat().some(l => /brand new baby/.test(l))));
  await H.evaluate(() => { game.day += 6; MP.syncTime(); });
  await waitFor(G, () => game.stats.lifeSeen === 7, 20000);
  await G.evaluate(() => { el('chat-log').textContent = ''; });
  await again(H, G, code); await sleep(500);
  const teen = await G.evaluate(() => [lifeDay(), lifeStage().title, T.chat().filter(l => /brand new baby/.test(l)).length]);
  check('a teen who joins again is not a brand new baby', teen[1] === 'Teen' && !teen[2], teen);
  // The End is up on the guest's iPad when the host flies to the Moon
  const go = to => H.evaluate(to => { const p = game.player, r = T.ents('rocket')[0] || spawnVehicle(game, 'rocket', p.x + 1, p.y, p.z, 0); if (p.riding !== r) boardVehicle(game, r); r.landing = false; r.padY = r.y; game.rocketTravel(null, r, to); }, to);
  await H.evaluate(() => { game.stats.born = game.day + 3; game.day += 4; MP.syncTime(); });
  await waitFor(G, () => !!el('life-end'), 20000);
  await G.evaluate(() => carnAsk('The Test', ['x'], 'Yes', null));
  await go('moon');
  await waitFor(G, () => game.state === 'playing' && game.dim === 'moon', 90000);
  const moon = await G.evaluate(() => [!!el('life-end'), el('carn-talk').hidden, game.uiOpen]);
  check('no box and no The End stay on the screen on the way to the Moon', !moon[0] && moon[1] && !moon[2], moon);
  await waitFor(H, () => game.state === 'playing' && game.dim === 'moon', 60000);
  await go(null);
  await waitFor(G, () => game.state === 'playing' && game.dim === 'over', 90000);
  check('The End comes back at home', await waitFor(G, () => !!el('life-end') && game.uiOpen, 15000));
}
await done(...pages);
