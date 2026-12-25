// Check-up: things kept from one world to the next. Sections can be picked: node test/checkup-sync.mjs quidditch
import { solo, check, done, waitFor, on } from './kit.mjs';
let p = null;
if (on('quidditch')) {
  p = await solo({ world: 'hogwarts', mode: 'creative' });
  const fly = () => { const L = game.gen.hogwarts.pitch; if (game.player.riding) dismountVehicle(game); game.player.flying = true; T.put(L.x + 0.5, L.y + 13, L.z + 0.5); };
  const match = () => !!game.qm && T.ents('qplayer').length === 6 && T.ents('quaffle').length === 1;
  await p.evaluate(fly);
  check('a Quidditch match starts over the pitch', await waitFor(p, match, 20000));
  const go = to => p.evaluate(to => { const pl = game.player, r = T.ents('rocket')[0] || spawnVehicle(game, 'rocket', pl.x + 1, pl.y, pl.z, 0); if (pl.riding !== r) boardVehicle(game, r); r.landing = false; r.padY = r.y; game.rocketTravel(null, r, to); }, to);
  await go('moon'); await waitFor(p, () => game.state === 'playing' && game.dim === 'moon', 60000);
  await go(null); await waitFor(p, () => game.state === 'playing' && game.dim === 'over', 60000);
  await p.evaluate(fly);
  check('and again after a trip to the Moon', await waitFor(p, match, 15000), await p.evaluate(() => [!!game.qm, T.ents('qplayer').length]));
  await p.evaluate(() => { game.quitToTitle(); });
  await p.evaluate(() => { game.startWorld('hogwarts', 'creative', true); });
  await waitFor(p, () => game.state === 'playing', 90000);
  await p.evaluate(fly);
  check('and in a world started afterwards', await waitFor(p, match, 15000), await p.evaluate(() => [!!game.qm, T.ents('qplayer').length]));
}
await done(p);
