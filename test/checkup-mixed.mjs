// Check-up: one iPad has this version and the other one still has the version before (both ways round).
// Usage: OLD=/path/to/the/version/before/declan-craft.html node test/checkup-mixed.mjs [newhost] [oldhost]
import { pair, sleep, check, done, waitFor, on, BUILD } from './kit.mjs';
const OLD = process.env.OLD;
if (!OLD) { console.error('usage: OLD=<previous build .html> node test/checkup-mixed.mjs'); process.exit(2); }
const pages = [];
for (const [key, hostFile, guestFile] of [['newhost', BUILD, OLD], ['oldhost', OLD, BUILD]]) {
  if (!on(key)) continue;
  const say = key === 'newhost' ? 'new host, old guest: ' : 'old host, new guest: ';
  const { H, G, code } = await pair({ hostFile, guestFile }); pages.push(H, G);
  check(say + 'they find each other', await H.evaluate(() => MP.links.size === 1) && await G.evaluate(() => MP.welcomed));
  const at = await H.evaluate(() => { game.settings.difficulty = 0; return T.floor(20); });
  await G.evaluate(([x, y, z]) => T.put(x + 4.5, y + 1.05, z + 0.5), at);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 4, y, z) === B.STONE && game.player.onGround, 20000, at);
  await H.evaluate(([x, y, z]) => { const w = game.world; w.setBlock(x + 6, y + 1, z, B.CHEST, 0); w.getTile(x + 6, y + 1, z, 'chest').slots[0] = { id: I.DIAMOND, count: 5 }; w.setBlock(x + 6, y + 1, z + 2, B.SIGN, 0); w.setBlock(x + 6, y + 1, z - 2, B.BOARD, 0); }, at);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 6, y + 1, z - 2) === B.BOARD, 8000, at);
  // the guest opens the chest, takes what is in it, and digs and builds
  await G.evaluate(([x, y, z]) => { openInv('chest', MP.openTile ? MP.openTile(x + 6, y + 1, z, 'chest') : null); }, at).catch(() => {});
  await G.evaluate(() => { game.closeUI(); });
  await G.evaluate(([x, y, z]) => { game.world.setBlock(x + 3, y + 1, z + 3, B.GOLD_BLOCK, 0, true); game.world.setBlock(x + 3, y, z, B.AIR, 0, true); }, at);
  check(say + 'what the guest builds and digs is there for the host', await waitFor(H, ([x, y, z]) => game.world.getBlock(x + 3, y + 1, z + 3) === B.GOLD_BLOCK && game.world.getBlock(x + 3, y, z) === B.AIR, 8000, at));
  // a sign written by each
  await G.evaluate(([x, y, z]) => { openSign(x + 6, y + 1, z + 2); const i = document.querySelectorAll('#scr-sign input'); i[0].value = 'HELLO'; i[0].dispatchEvent(new Event('input')); closeSign(); }, at);
  check(say + 'the guest writes on a sign', await waitFor(H, ([x, y, z]) => /HELLO/i.test(signLines(game.world, x + 6, y + 1, z + 2).join(' ')), 8000, at));
  await H.evaluate(([x, y, z]) => { openSign(x + 6, y + 1, z + 2); const i = document.querySelectorAll('#scr-sign input'); i[1].value = 'BACK'; i[1].dispatchEvent(new Event('input')); closeSign(); }, at);
  check(say + 'the host writes a line under it', await waitFor(G, ([x, y, z]) => /HELLO.*BACK/i.test(signLines(game.world, x + 6, y + 1, z + 2).join(' ')), 8000, at));
  // the guest breaks the chest: chest and diamonds fall for the guest, once
  await G.evaluate(([x, y, z]) => { game.player.inv.fill(null); T.aim(x + 6.5, y + 1.5, z + 0.5); }, at); await sleep(300);
  await G.evaluate(([x, y, z]) => { game.player.breakBlock(x + 6, y + 1, z, true); }, at);
  await sleep(5000);
  const got = await G.evaluate(() => { const n = id => T.count(id) + T.ents('item').filter(e => e.id === id).reduce((a, e) => a + e.count, 0); return { chest: n(B.CHEST), dia: n(I.DIAMOND), bad: T.bad() }; });
  check(say + 'the guest breaks a chest: the chest and the diamonds fall once', got.chest === 1 && got.dia === 5 && !got.bad.length, got);
  // through a portal together and back
  await H.evaluate(([x, y, z]) => { game.travel(x, y + 1, z); }, at);
  check(say + 'to the Nether together', await waitFor(H, () => game.dim === 'nether' && game.state === 'playing', 120000) && await waitFor(G, () => game.dim === 'nether' && game.state === 'playing', 120000));
  await H.evaluate(() => { const p = game.player; game.travel(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)); });
  check(say + 'and home again', await waitFor(H, () => game.dim === 'over' && game.state === 'playing', 120000) && await waitFor(G, () => game.dim === 'over' && game.state === 'playing', 120000));
  // leave, and come back with the same things
  await G.evaluate(() => { game.player.inv.fill(null); game.player.inv[3] = { id: I.EMERALD, count: 9 }; MP.sendSave(); }); await sleep(800);
  await G.evaluate(() => game.quitToTitle()); await waitFor(H, () => MP.links.size === 0, 20000);
  await G.evaluate(c => MP.join(c), code); await waitFor(H, () => !el('join-prompt').hidden, 60000); await H.evaluate(() => MP.answerPrompt(true));
  const back = await waitFor(G, () => game.state === 'playing' && MP.welcomed, 120000);
  check(say + 'the guest comes back with her things', back && await G.evaluate(() => T.count(I.EMERALD)) === 9);
  await H.evaluate(() => game.quitToTitle());
  check(say + 'the host closes the world: the guest is told and is back at the title', await waitFor(G, () => game.state === 'title', 30000));
}
await done(...pages);
