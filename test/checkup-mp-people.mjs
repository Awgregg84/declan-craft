// Check-up: people and quests with two players. Sections can be picked: node test/checkup-mp-people.mjs shield quest foes
import { pair, check, done, waitFor, on } from './kit.mjs';
const { H, G } = await pair({ world: 'hogwarts' });
const at = await H.evaluate(() => { game.settings.difficulty = 2; game.world.time = 0.3; return T.floor(12, 112); });
await G.evaluate(([x, y, z]) => T.put(x + 6.5, y + 1.05, z + 0.5), at);
await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 6, y, z) === B.STONE && game.player.onGround, 20000, at);
if (on('shield')) {
  await H.evaluate(([x, y, z]) => { game.entities.length = 0; const e = spawnMob(game, 'student', x + 6.5, y + 1, z - 1.5); e.variant = 0; e.home = [e.x, e.z]; e.speed = 0; }, at);
  await waitFor(G, () => T.ents('student').length > 0, 10000);
  // (a guest with a quest of the students': any student can be tapped about it)
  await G.evaluate(() => { game.stats.quest = { g: 'student', k: 'mine', id: 0, n: 20, b: 0, r: [[I.EMERALD, 2]] }; T.hold(0); game.player.inv[OFFHAND] = { id: I.SHIELD, count: 1 }; window.__t = setInterval(() => { const e = T.ents('student')[0]; if (!e || (el('quest-talk') && !el('quest-talk').hidden)) return; T.put(e.x, e.y + 0.05, e.z + 2); T.aim(e.x, e.y + 1.1, e.z); T.tap(); }, 400); });
  check('the guest, a shield on, taps a student: they talk', await waitFor(G, () => el('quest-talk') && !el('quest-talk').hidden, 8000));
  await G.evaluate(() => { clearInterval(__t); el('quest-talk') && (el('quest-talk').hidden = true); game.uiOpen = false; game.input.use = false; game.stats.quest = null; game.player.inv[OFFHAND] = null; });
}
if (on('quest')) {
  await G.evaluate(() => { game.stats.quest = { g: 'student', k: 'fetch', id: I.BOOK, n: 2, b: 0, r: [[I.EMERALD, 2]] }; });
  check("a guest's quest for books at Hogwarts is swapped", await waitFor(G, () => game.stats.quest.id !== I.BOOK, 5000), await G.evaluate(() => questTask(game.stats.quest)));
  const kept = await waitFor(H, () => { const s = MP.guestSaves && Object.values(MP.guestSaves)[0]; return !!s && JSON.stringify(s).includes('fetch') && !JSON.stringify(s).includes('\\"id\\":' + I.BOOK + ','); }, 8000);
  check('and the host keeps the new one for them', kept);
}
if (on('foes')) {
  await H.evaluate(([x, y, z]) => { const S = game.stats; game.entities.length = 0; S.quest = { g: 'villager', k: 'defeat', id: 0, n: 3, b: S.kills | 0, r: [[I.EMERALD, 1]] }; for (let i = 0; i < 2; i++) { const e = spawnMob(game, 'zombie', x + 7.5 + i, y + 1, z - 1.5); e.hp = 1; } }, at);
  await waitFor(G, () => T.ents('zombie').length === 2, 8000);
  await G.evaluate(() => { for (const e of T.ents('zombie')) hurtMob(game, e, 10, game.player.x, game.player.z, 'player'); });
  await waitFor(H, () => !T.ents('zombie').some(e => !e.dead), 8000);
  const r = await H.evaluate(([x, y, z]) => { const a = questProgress(game.stats.quest)[0]; const e = spawnMob(game, 'zombie', x + 2.5, y + 1, z); hurtMob(game, e, 1000, x, z, 'player'); const b = questProgress(game.stats.quest)[0]; game.stats.quest = null; return [a, b]; }, at);
  check("the guest's monsters do not count for the host's quest, the host's own do", r.join() === '0,1', r);
}
await done(H, G);
