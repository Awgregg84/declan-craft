// Check-up: saving while two play. Sections can be picked: node test/checkup-mp-save.mjs wheel
// (another version on one side: HOST=/path/to/declan-craft.html or GUEST=...)
import { pair, check, done, waitFor, on } from './kit.mjs';
const { H, G } = await pair({ hostFile: process.env.HOST, guestFile: process.env.GUEST });
if (on('wheel')) {
  await H.evaluate(() => { const c = carnSite(), [x, z] = carnAt(c, 2.2, -8); game.settings.difficulty = 0; T.put(x, c.y + 1.02, z); });
  await waitFor(H, () => { const c = carnSite(); return game.world.readyAround(c.x, c.z, 2) >= 1; }, 60000);
  await G.evaluate(() => { const c = carnSite(), [x, z] = carnAt(c, 2.2, -8); T.put(x, c.y + 1.02, z); });
  await waitFor(G, () => { const c = carnSite(); return game.world.readyAround(c.x, c.z, 2) >= 1 && game.player.onGround; }, 60000);
  await G.evaluate(() => { carnStart('wheel'); });
  const up = await waitFor(G, () => CARN.seat && game.player.y > carnSite().y + 12, 90000);
  await G.evaluate(() => MP.sendSave());
  const ok = await waitFor(H, () => { const s = Object.values(MP.guestSaves)[0], c = carnSite(); return s && Math.abs(s.y - c.y - 1) < 0.6 && Math.hypot(s.x - carnAt(c, 2.2, -8)[0], s.z - carnAt(c, 2.2, -8)[1]) < 0.6; }, 8000);
  check('a guest up on the Ferris wheel is kept standing beside it', up && ok, await H.evaluate(() => { const s = Object.values(MP.guestSaves)[0]; return s && s.y - carnSite().y; }));
}
if (on('golem')) {
  await H.evaluate(() => { const [x, y, z] = T.floor(10); window.b = [x, y, z]; spawnMob(game, 'golem', x + 3.5, y + 1, z + 0.5, { built: true }); dropItem(game, x - 6.5, y + 1.2, z + 0.5, I.EMERALD, 2); });
  const at = await H.evaluate(() => b);
  await G.evaluate(([x, y, z]) => T.put(x + 0.5, y + 1.05, z + 2.5), at);
  await H.evaluate(() => { game.save(); game.quitToTitle(); ui.hostMode = true; game.startWorld('valley', null, false); });
  const r = await waitFor(H, () => game.state === 'playing' && T.ents('golem').filter(e => e.built).length === 1 && T.ents('item').some(e => e.id === I.EMERALD), 120000);
  check('the host opens the world again: the golem and the things on the ground are there', r, await H.evaluate(() => [game.state, T.ents('golem').length, T.ents('item').length]));
}
await done(H, G);
