// Check-up: two players see and get the same things. Sections can be picked: node test/checkup-mp-sync.mjs board
// (old and new version together: HOST_BUILD=... or GUEST_BUILD=... for the other iPad)
import { pair, sleep, check, done, waitFor, on } from './kit.mjs';
const opts = { hostFile: process.env.HOST_BUILD, guestFile: process.env.GUEST_BUILD }, pages = [];
const J = JSON.stringify, clear = p => p.evaluate(() => { for (const e of T.ents('item')) e.removed = true; game.player.inv.fill(null); });
if (['board', 'sign', 'station', 'box', 'modes', 'crops', 'accio', 'robot', 'rocket'].some(on)) {
  const { H, G } = await pair(opts); pages.push(H, G);
  const at = await H.evaluate(() => { game.settings.difficulty = 0; game.settings.animals = false; return T.floor(10); }), [bx, by, bz] = at;
  await G.evaluate(([x, y, z]) => T.put(x + 1.5, y + 1.05, z + 0.5), at);
  await waitFor(G, ([x, y, z]) => game.world.getBlock(x + 9, y, z + 9) === B.STONE && game.player.onGround, 30000, at);
  const set = async (x, y, z, id, d) => { await H.evaluate(([x, y, z, id, d]) => game.world.setBlock(x, y, z, id, d || 0), [x, y, z, id, d]); await waitFor(G, ([x, y, z, id]) => game.world.getBlock(x, y, z) === id, 10000, [x, y, z, id]); };
  const id = await H.evaluate(() => ({ BOARD: B.BOARD, SIGN: B.SIGN, CHEST: B.CHEST, DIRT: B.DIRT, TORCH: B.TORCH, STONE: B.STONE, RAIL: B.RAIL, STATION: B.STATION }));
  if (on('board')) {
    const b = [bx, by + 1, bz - 2]; await set(...b, id.BOARD);
    const n = (p, k) => waitFor(p, ([b, k]) => { const t = boardTile(game.world, ...b); return !!t && t.px.replace(/\./g, '').length === k; }, 6000, [b, k]);
    const px = p => p.evaluate(b => boardTile(game.world, ...b).px, b), op = p => p.evaluate(b => openBoard(...b), b), paint = (p, i) => p.evaluate(i => { for (let k = i; k < i + 60; k++) boardPaint(k, true); }, i), shut = p => p.evaluate(() => closeBoard());
    await op(G); await paint(G, 0); await op(H); const one = await G.evaluate(() => BOARDUI.px.filter(c => c !== '.').length);
    await shut(G); await n(H, one); await shut(H); await sleep(500);
    check('looking at a board does not wipe what the other just colored', await n(H, one) && await n(G, one), one);
    await op(G); await op(H); await paint(G, 60); await paint(H, 150);
    const both = await H.evaluate(([b]) => { const t = boardTile(game.world, ...b); return t.px.replace(/\./g, '').length; }, [b]);
    await Promise.all([shut(G), shut(H)]); await sleep(1200);
    const [p1, p2] = [await px(H), await px(G)], cnt = p1.replace(/\./g, '').length;
    check('both Done at the same moment: the same picture on both, with the coloring of both', p1 === p2 && cnt > both + 40, { same: p1 === p2, cnt, both });
    await op(G); await op(H); await G.evaluate(() => { boardTurnPage(1); boardTurnPage(1); }); await shut(G); await shut(H); await sleep(700);
    check('a new page stays turned on both', (await px(H)).replace(/\./g, '') === '' && (await px(G)).replace(/\./g, '') === '');
  }
  if (on('sign')) {
    const s = [bx + 2, by + 1, bz - 2]; await set(...s, id.SIGN);
    const op = p => p.evaluate(s => openSign(...s), s), shut = p => p.evaluate(() => closeSign()), type = (p, i, t) => p.evaluate(([i, t]) => { document.querySelectorAll('.sign-line')[i].value = t; }, [i, t]);
    const is = (p, l) => waitFor(p, ([s, l]) => JSON.stringify(signLines(game.world, ...s)) === l, 5000, [s, J(l)]), ln = p => p.evaluate(s => signLines(game.world, ...s), s);
    await op(G); await op(H); await type(G, 0, 'CORA HOUSE'); await shut(G); await is(H, ['CORA HOUSE', '', '', '']); await shut(H); await sleep(500);
    check('reading a sign does not wipe its words', await is(H, ['CORA HOUSE', '', '', '']) && await is(G, ['CORA HOUSE', '', '', '']), [await ln(H), await ln(G)]);
    await op(G); await op(H); await type(G, 1, 'and'); await type(H, 2, 'Declan'); await Promise.all([shut(G), shut(H)]);
    check('both write at once: the same words on both', await is(H, ['CORA HOUSE', 'and', 'Declan', '']) && await is(G, ['CORA HOUSE', 'and', 'Declan', '']), [await ln(H), await ln(G)]);
    await op(H); for (const i of [0, 1, 2]) await type(H, i, ''); await shut(H);
    check('a sign can still be rubbed out', await is(H, ['', '', '', '']) && await is(G, ['', '', '', '']));
  }
  if (on('station')) for (const [who, p, x] of [['a guest', G, bx - 6], ['the host', H, bx - 3]]) {
    await set(x, by + 1, bz - 7, id.RAIL);
    await p.evaluate(([x, y, z]) => { game.world.setBlock(x, y, z, B.STATION, 0, true); stationPlaced(game, x, y, z); }, [x, by + 1, bz - 6]);
    const ok = []; for (const q of [H, G]) ok.push(await waitFor(q, ([x, y, z]) => { const l = signLines(game.world, x, y, z); return !!l && l[0] === 'Train Station'; }, 5000, [x, by + 2, bz - 6]));
    check('a Train Station by ' + who + ' has its name on both iPads', ok[0] && ok[1], ok);
  }
  if (on('box')) {
    const c = [bx + 3, by + 1, bz + 3]; await set(...c, id.CHEST); await clear(G);
    await H.evaluate(c => { const t = MP.useTile(...c, 'chest'); t.slots[0] = { id: I.DIAMOND, count: 3 }; ui.inv = { tile: t }; }, c);
    const count = () => G.evaluate(() => T.ents('item').filter(e => e.id === B.CHEST).reduce((n, e) => n + e.count, 0) + T.count(B.CHEST));
    await G.evaluate(c => game.player.breakBlock(...c, true), c); await sleep(300);
    await waitFor(G, c => game.world.getBlock(...c) === B.CHEST, 6000, c); await sleep(2500);
    check('breaking a chest someone is using gives no free chest', await count() === 0, await count());
    check('and says who is using it', await G.evaluate(() => /Declan is using this chest/.test(document.body.textContent)));
    await H.evaluate(() => { ui.inv = null; });
    await G.evaluate(c => game.player.breakBlock(...c, true), c);
    const ok = await waitFor(G, () => T.ents('item').some(e => e.id === B.CHEST) || T.count(B.CHEST) > 0, 6000), dia = await waitFor(G, () => T.ents('item').filter(e => e.id === I.DIAMOND).reduce((n, e) => n + e.count, 0) + T.count(I.DIAMOND) === 3, 6000);
    await sleep(4500);
    check('one nobody is using drops once, with its things', ok && dia && await count() === 1, await count());
    await clear(G);
    await G.evaluate(([x, y, z]) => { game.world.setBlock(x, y, z, B.FURNACE, 0, true); game.world.setBlock(x, y, z, B.AIR, 0, true); game.world.setBlock(x, y, z, B.FURNACE, 0, true); T.hold(toolId(2, 0), 1); game.player.breakBlock(x, y, z, true); }, [bx + 4, by + 1, bz + 3]);
    check('a furnace put down and broken at once still drops', await waitFor(G, () => T.ents('item').some(e => e.id === B.FURNACE) || T.count(B.FURNACE) > 0, 7000));
  }
  if (on('modes')) {
    await H.evaluate(([x, y, z]) => { game.setMode('creative'); T.put(x - 8.5, y + 1, z - 8.5); }, at); await G.evaluate(([x, y, z]) => T.put(x + 6.5, y + 1, z + 6.5), at); await clear(G); await clear(H);
    await waitFor(H, x => [...MP.remotes.values()][0].tx > x + 5, 5000, bx);
    await set(bx + 6, by + 1, bz + 8, id.DIRT); await set(bx + 6, by + 2, bz + 8, id.TORCH);
    await G.evaluate(([x, y, z]) => game.world.setBlock(x + 6, y + 1, z + 8, B.AIR, 0, true), at);
    const got = k => waitFor(G, k => T.ents('item').some(e => e.id === k) || T.count(k) > 0, 6000, k);
    check('host in Creative: a guest in Survival still gets what pops off', await got(id.TORCH));
    await H.evaluate(([x, y, z]) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) game.world.setBlock(x + 6 + a, y + 5, z + 6 + b, B.COBBLE, 0); explode(game, x + 6.5, y + 6.5, z + 6.5, 3); }, at);
    check('and what an explosion breaks', await got(await H.evaluate(() => B.COBBLE)));
    await H.evaluate(([x, y, z]) => { game.setMode('survival'); const c = spawnMob(game, 'cow', x + 5.5, y + 1, z + 5.5); hurtMob(game, c, 100, x, z, 'fall'); const d = spawnMob(game, 'cow', x + 5.5, y + 1, z + 5.5); hurtMob(game, d, 100, x, z, 'explosion'); }, at);
    const cow = await H.evaluate(() => MOB_DEFS.cow.drops.map(d => d[0]));
    check('what a creature leaves behind falls for the nearest player', await waitFor(G, k => k.some(i => T.ents('item').some(e => e.id === i) || T.count(i) > 0), 6000, cow) && await H.evaluate(k => !T.ents('item').some(e => k.includes(e.id)), cow));
    await clear(H); await H.evaluate(([x, y, z]) => { const c = spawnMob(game, 'cow', x + 5.5, y + 1, z + 5.5); hurtMob(game, c, 100, x, z, 'player'); }, at);
    check('and for the one who defeated it, wherever that is', await H.evaluate(k => T.ents('item').some(e => k.includes(e.id)), cow));
  }
  if (on('accio')) {
    await clear(G);
    await G.evaluate(([x, y, z]) => { const pl = game.player; T.put(x - 6.5, y + 1, z + 0.5); T.hold(I.WAND, 1); pl.spell = SPELLS.findIndex(s => s.key === 'accio'); const e = dropItem(game, x - 1.5, y + 1, z + 0.5, I.DIAMOND, 1); e.vx = e.vy = e.vz = 0; T.aim(x - 1.5, y + 0.95, z + 0.5); }, at);
    await waitFor(H, x => [...MP.remotes.values()][0].tx < x - 6, 5000, bx); await sleep(500);
    await G.evaluate(() => T.tap());
    check("a guest's Accio brings a thing lying on the ground", await waitFor(G, () => T.count(I.DIAMOND) === 1, 6000), await G.evaluate(() => T.ents('item').map(e => e.id)));
  }
  if (on('robot')) {
    await clear(G);
    await G.evaluate(([x, y, z]) => { T.put(x - 6.5, y + 1, z + 4.5); }, at); await waitFor(H, z => [...MP.remotes.values()][0].tz > z + 4, 5000, bz);
    await H.evaluate(([x, y, z]) => { const r = [...MP.remotes.values()][0]; makeRobot(game, x - 5.5, y + 1, z + 4.5, r.id, 0, 'collect', 0); }, at);
    await waitFor(G, () => T.ents('robot').some(e => e.owner === myPid() && e.mode === 'collect'), 6000);
    await G.evaluate(([x, y, z]) => { const e = dropItem(game, x + 1.5, y + 1, z + 5.5, B.DIRT, 2); e.vx = e.vz = 0; }, at);
    check("a guest's robot fetches what lies on her iPad", await waitFor(G, () => T.count(B.DIRT) === 2, 15000), await G.evaluate(() => T.ents('robot').map(e => [e.mode, r2(e.x), r2(e.z)]).concat(T.ents('item').map(e => [r2(e.x), r2(e.z)]))));
    check('and comes back to her', await waitFor(G, () => T.ents('robot').some(e => Math.hypot(e.x - game.player.x, e.z - game.player.z) < 4), 10000));
    await H.evaluate(() => { for (const e of T.ents('robot')) e.removed = true; });
  }
  if (on('crops')) {
    await G.evaluate(([x, y, z]) => { game.mode = 'creative'; game.player.flying = true; T.put(x + 96.5, y + 1, z + 0.5); }, at);
    await waitFor(H, ([x, z]) => [0, 1].every(k => game.world.getChunk(((x + 96) >> 4) + k, z >> 4) && game.world.getChunk(((x + 96) >> 4) + k, (z >> 4) + 1)), 60000, [bx, bz]);
    const r = await H.evaluate(([x, y, z]) => {
      const w = game.world, farm = ox => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { w.setBlock(x + ox + i, y + 7, z + j, B.STONE, 0); w.setBlock(x + ox + i, y + 8, z + j, j % 3 ? B.SAND : B.WATER, 0); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (j % 3) w.setBlock(x + ox + i, y + 9, z + j, B.SUGAR_CANE, 0); };
      const cane = ox => { let n = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let k = 9; k < 12; k++) if (w.getBlock(x + ox + i, y + k, z + j) === B.SUGAR_CANE) n++; return n; };
      farm(0); farm(92); const a = [cane(0), cane(92)]; w.extraCenters = [[x + 96.5, z + 0.5]]; for (let i = 0; i < 2400; i++) w.tick(0.26, game.player.x, game.player.z); return [a, [cane(0), cane(92)]];
    }, at);
    const near = r[1][0] - r[0][0], far = r[1][1] - r[0][1];
    check('sugar cane grows by a guest far away as it does by the host', near > 0 && far > near * 0.4 && far < near * 2.5, r);
    await G.evaluate(([x, y, z]) => { game.mode = 'survival'; game.player.flying = false; T.put(x + 1.5, y + 1.05, z + 0.5); }, at);
  }
  if (on('rocket')) {
    await waitFor(G, ([x, y, z]) => game.world.getBlock(x, y, z) === B.STONE, 30000, at);
    await H.evaluate(([x, y, z]) => { spawnVehicle(game, 'rocket', x + 2.5, y + 1, z + 0.5, 0); }, at);
    await G.evaluate(([x, y, z]) => T.put(x + 1.3, y + 1.05, z + 0.5), at);
    await waitFor(G, () => T.ents('rocket').length > 0, 8000); await sleep(600);
    await G.evaluate(() => MP.send({ t: 'mount', e: T.ents('rocket')[0].nid }));
    await waitFor(G, () => game.player.riding && game.player.riding.type === 'rocket', 8000);
    await H.evaluate(() => { game.player.damage(1000, 'void'); });
    await G.evaluate(() => { const v = game.player.riding; Object.assign(v, { dest: 'moon', launchT: 0.001, shown: 0, lifted: false, gone: false }); window.__top = 0; setInterval(() => { __top = Math.max(__top, v.y); }, 50); });
    const told = await waitFor(G, () => T.chat().some(c => /can't come just now/.test(c)), 40000), t0 = Date.now();
    const back = await waitFor(G, () => { const v = game.player.riding; return v && !v.launchT && !v.landing; }, 30000);
    check("the host can't come along: the guest's rocket is soon back on the ground", told && back, { told, secs: (Date.now() - t0) / 1000, top: await G.evaluate(() => Math.round(__top)), y: await G.evaluate(() => game.player.y), by });
    check('and she is well', await G.evaluate(() => game.state === 'playing' && game.player.health === 20 && !T.bad().length), await G.evaluate(() => [game.state, game.player.health]));
  }
}
if (on('trap')) {
  const { H, G } = await pair({ ...opts, world: 'ghost' }); pages.push(H, G);
  await waitFor(H, () => { const r = [...MP.remotes.values()][0]; return r && r.lastState; }, 10000);
  for (const gap of [300, 900]) {
    const nid = await H.evaluate(() => { const r = [...MP.remotes.values()][0]; for (const e of game.entities) if (isGhost(e)) e.removed = true; const e = spawnMob(game, 'sheetghost', r.tx + 4, r.ty + 1, r.tz); e.home = [r.tx + 4, r.tz]; e.aiT = 5; e.cdT = 99; return e.nid; });
    await waitFor(G, n => game.entities.some(e => e.nid === n), 6000, nid);
    const r = await G.evaluate(async ([nid, gap]) => {
      const s = ms => new Promise(r => setTimeout(r, ms)), n0 = game.stats.ghosts | 0;
      T.hold(I.PROTON_PACK); const iv = setInterval(() => { const e = game.entities.find(q => q.nid === nid && !q.removed); if (e) T.aim(e.x, e.y + e.h / 2, e.z); }, 30);
      game.input.use = true; await s(2200); game.input.use = false; await s(gap); T.hold(I.GHOST_TRAP); await s(60); T.tap(); await s(3500); clearInterval(iv); return [n0, game.stats.ghosts | 0, T.chat().slice(-1)];
    }, [nid, gap]);
    check('a guest catches the ghost she held ' + gap + ' ms ago', r[1] === r[0] + 1, r);
  }
}
if (on('blip')) {
  const { H, G } = await pair({ ...opts, world: 'marsworld' }); pages.push(H, G);
  await waitFor(H, () => { const r = [...MP.remotes.values()][0]; return r && r.has; }, 10000);
  await H.evaluate(() => { const r = [...MP.remotes.values()][0], e = makePet(game, r.tx + 1, r.ty, r.tz, r.id) || T.ents('blip').pop(); e.stage = 2; e.sit = false; e.digT = 0.5; });
  const ok = await waitFor(G, () => T.ents('item').some(e => e.id === I.MARS_CRYSTAL) || T.count(I.MARS_CRYSTAL) > 0, 10000);
  check("a guest's Blip digs up its crystal on her iPad", ok && await H.evaluate(() => !T.ents('item').some(e => e.id === I.MARS_CRYSTAL)), await G.evaluate(() => T.chat().slice(-1)));
}
await done(...pages);
