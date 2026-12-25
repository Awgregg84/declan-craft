/* ===================== Playing together =====================
   The host's iPad runs the world: creatures, falling sand, water, furnaces, time of day.
   Guests build the same terrain from the seed, send their own moves and block changes,
   and show the host's creatures. A guest's things are saved inside the host's world. */
const MP_PROTO = 11;   // 2: bows, new TNT, endermen, ghasts, dispensers, minecarts and cars; 3: armor, enchanting, books, signs, potions, fish, boats, made characters, TVs, boards, Hardcore;
                      // 4: weather, golems, Snorks, the flying car and broom, the rocket and the Moon, wands, Hogwarts, plans, cameras, dungeons, robots;
                      // 5: more doors (iron, glass, airlock, garage), planes with passenger seats, parachutes
                      // 6: tanks, Hogwarts students and Quidditch teams, Declan Falls;
                      // 7: lasers, money and stores, trains, planets, the Ghostbusters and Life Cycle worlds
                      // 8: the Mars world: Martians, the rover buggy and the flying saucer, races
                      // 9: more Mars: Air Makers, alien pets, ruins, meteors, the bounce ball, the sandboard
                      // 10: the Portal Kit (in the stores)
                      // 11: everyone's helper; quests; the carnival (its people, its seats, tickets)
const MP_MAX_GUESTS = 3;
const r2 = v => Math.round(v * 100) / 100;
const okXYZ = a => Array.isArray(a) && a.length === 3 && a.every(v => typeof v === 'number' && isFinite(v));
/* what went wrong with each way of finding each other, short enough to read out: P = PeerJS, H = HiveMQ, E = EMQX */
const netFails = fails => Array.from(new Set((fails || []).map(f => (f.way === 'peerjs' ? 'P' : f.way.replace(/^broker\./, '').charAt(0).toUpperCase()) + '-' + f.why + (f.detail && f.why === 'error' ? ' "' + String(f.detail).slice(0, 60) + '"' : '')))).join(', ');
function serviceTrouble(why, fails) {
  const code = ' (' + ({ offline: 'S0', error: 'S1', lost: 'S2', slow: 'S3' }[why] || 'S9') + (fails && fails.length ? ': ' + netFails(fails) : '') + ')';
  if (why === 'offline') return "Couldn't reach the connection services. Check that this iPad is online." + code;
  if (why === 'slow') return "The connection services aren't answering right now. Please try again in a minute." + code;
  return 'The connection services had a problem. Please try again in a minute.' + code;
}
function lerpAngle(a, b, k) { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; }

class RemotePlayer {
  constructor(id, name, skin, look) {
    this.id = id; this.name = name || 'Player';
    this.look = cleanLook(look);   // a character they made: painted into one of the spare skins here
    this.skin = this.look ? remoteLookSkin(this.look, this) : PLAYER_SKINS.includes(skin) ? skin : 'declan';
    this.x = 0; this.y = 0; this.z = 0; this.tx = 0; this.ty = 0; this.tz = 0; this.has = false;
    this.yaw = 0; this.pitch = 0; this.bodyYaw = 0; this.tyaw = 0; this.tpitch = 0; this.tbody = 0;
    this.walk = 0; this.walkAmt = 0; this.sneaking = false; this.flying = false; this.alive = true; this.mode = 'survival';
    this.held = 0; this.swingP = 1; this.swings = 0; this.invuln = 0; this.w = 0.3; this.h = 1.8; this.eye = 1.62;
    this.sleepT = 0; this.link = null; this.tag = null; this.lastState = null;
  }
  heldId() { return this.held; }
  lookDir() { const cp = Math.cos(this.pitch); return [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp]; }
}
/* a player's state, ten times a second: [x, y, z, yaw, pitch, body yaw, flags, held item, swings, armor ids, ...] */
const STATE_LEN = 16;   // (what is passed on about each player to the others)
function encodeState(p) {
  const rd = p.riding, aim = p.drawT > 0 || p.loadT > 0 || p.heldId() === I.CROSSBOW_LOADED, sh = shieldHand(p);
  const f = (p.sneaking ? 1 : 0) | (p.flying ? 2 : 0) | (p.alive ? 4 : 0) | (game.mode === 'creative' ? 8 : 0) | (game.sleeping > 0 ? 16 : 0) |
    (rd ? 32 : 0) | (rd && (rd.type === 'car' || rd.type === 'flycar' || rd.type === 'tank' || rd.type === 'golfcart' || rd.type === 'buggy' || rd.type === 'saucer' || isPlane(rd)) ? 64 : 0) | (aim ? 128 : 0) | (sh === 'off' ? 256 : 0) | (p.blocking ? 512 : 0) |
    (rd && rd.type === 'boat' ? 1024 : 0) | (rd && rd.type === 'submarine' ? 2048 : 0) | (rd && rd.type === 'broom' ? 4096 : 0) | (rd && rd.type === 'rocket' ? 8192 : 0) | (p.chute ? 16384 : 0) | ((p.seat & 7) << 15) | (rd && hasSeats(rd) ? 1 << 18 : 0) | (rd && rd.type === 'sandboard' ? 1 << 19 : 0) | carnFlags();   // (in a plane, and which seat: 1-5 behind the pilot)
  const b = p.bobber && !p.bobber.removed ? [r2(p.bobber.x), r2(p.bobber.y), r2(p.bobber.z)] : 0;
  return [r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), r2(p.bodyYaw), f, p.heldId(), p.swings || 0, wornArmor(p), wornGlint(p), effectBits(p), b, fallsChar(), lifeStageNum(), buddyState()];
}
function applyState(r, a) {
  if (!Array.isArray(a) || a.length < 9 || !a.slice(0, 6).every(v => typeof v === 'number' && isFinite(v))) return;
  r.lastState = a.slice(0, STATE_LEN);
  r.tx = a[0]; r.ty = a[1]; r.tz = a[2]; r.tyaw = a[3]; r.tpitch = clamp(a[4], -1.6, 1.6); r.tbody = a[5];
  const f = a[6] | 0;
  const was = r.alive;
  r.sneaking = !!(f & 1); r.flying = !!(f & 2); r.alive = !!(f & 4); r.mode = (f & 8) ? 'creative' : 'survival';
  if (was && !r.alive) markOut(r);
  r.riding = (f & 32) ? ((f & (1 << 19)) ? 'board' : (f & 64) ? 'car' : (f & 1024) ? 'boat' : (f & 2048) ? 'sub' : (f & 4096) ? 'broom' : (f & 8192) ? 'rocket' : 'cart') : null; r.aiming = !!(f & 128); r.chute = !(f & 32) && !!(f & 16384); r.seat = (f >> 15) & 7; r.inPlane = !!(f & (1 << 18)); r.carn = (f >> 20) & 3; if (r.carn) r.riding = 'car';   // (carn: 1 on the Ferris wheel, 2 in a bumper car)
  const held = a[7] | 0;
  r.held = held > 0 && itemDef(held) ? held : 0;
  r.shield = r.held === I.SHIELD ? 'main' : (f & 256) ? 'off' : null; r.blocking = !!(f & 512) && !!r.shield;
  r.armor = [0, 1, 2, 3].map(k => { const id = Array.isArray(a[9]) ? a[9][k] | 0 : 0, ar = armorOf(id); return ar && ar.slot === k ? id : 0; });
  r.glint = (a[10] | 0) & 31;
  r.fc = clamp(a[13] | 0, 0, FALLS_CHARS.length);   // (who they are in Declan Falls)
  r.life = clamp(a[14] | 0, 0, LIFE_STAGES.length);   // (how grown-up they are, in the Life Cycle world)
  r.buddy = (a[15] | 0) & 127;   // (their helper: out or not, its colour and its level)
  r.fxBits = (a[11] | 0) & ((1 << EFFECTS.length) - 1);
  r.bobberAt = okXYZ(a[12]) && r.held === I.FISHING_ROD && Math.hypot(a[12][0] - a[0], a[12][2] - a[2]) < 40 ? a[12] : null;   // their fishing bobber
  if ((a[8] | 0) !== r.swings) { r.swings = a[8] | 0; r.swingP = 0; }
  if (!r.has) { r.x = r.tx; r.y = r.ty; r.z = r.tz; r.yaw = r.tyaw; r.pitch = r.tpitch; r.bodyYaw = r.tbody; r.has = true; }
}
/* host: a guest used up their one life in this Hardcore world, so they can't come back into it */
function markOut(r) {
  if (!game.hardcore || MP.role !== 'host' || game.hcOut.includes(r.id)) return;
  game.hcOut.push(r.id);
  chat(r.name + ' is out! (Hardcore: one life)', '#ff5555');
  game.save();
}
function updateRemote(r, dt) {
  const k = Math.min(1, dt * 12), ox = r.x, oz = r.z;
  if (Math.abs(r.tx - r.x) + Math.abs(r.ty - r.y) + Math.abs(r.tz - r.z) > 8) { r.x = r.tx; r.y = r.ty; r.z = r.tz; }
  else { r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.z += (r.tz - r.z) * k; }
  r.yaw = lerpAngle(r.yaw, r.tyaw, k); r.pitch = lerp(r.pitch, r.tpitch, k); r.bodyYaw = lerpAngle(r.bodyYaw, r.tbody, k);
  const hs = Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 1e-3);
  r.walk += hs * dt * 2.6;
  r.walkAmt = lerp(r.walkAmt, r.flying ? 0 : Math.min(1, hs / 4.3), Math.min(1, dt * 8));
  if (r.swingP < 1) r.swingP = Math.min(1, r.swingP + dt * 3.3);
  if (r.invuln > 0) r.invuln -= dt;
}
function encodeEnt(e) {
  if (e.mob) {
    const flags = (e.hurt > 0 ? 1 : 0) | (e.dead ? 2 : 0) | (e.armSwing > 0 ? 4 : 0) | (e.onGround ? 8 : 0) | (e.frozen > 0 ? 16 : 0) | (e.fireT > 0 ? 32 : 0) |
      (mobInvisible(e) ? 64 : 0) | (e.effects && e.effects.poison > 0 ? 128 : 0);
    const extra = e.type === 'sheep' ? (e.wool | 0) : e.type === 'villager' ? VILLAGER_PROFS.indexOf(e.prof) * 100000 + ((e.vseed | 0) % 100000)
      : e.type === 'magma' ? (e.size || 1) : e.type === 'piglin' ? (e.angryT > 0 ? 1 : 0)
      : e.type === 'enderman' ? (e.carry | 0) + (e.angryT > 0 ? 1024 : 0) : e.type === 'ghast' ? (e.firing > 0 ? 1 : 0)
      : e.type === 'tropical' ? (e.variant | 0) : e.type === 'pufferfish' ? Math.round((e.puff || 0) * 10) : e.type === 'golem' ? (e.rose > 0 ? 1 : 0)
      : e.type === 'snork' ? (e.variant | 0) | (e.tootT > 0 ? 16 : 0) | (e.happy > 0 ? 32 : 0)
      : e.type === 'robot' ? (e.variant | 0) | (Math.max(0, ROBOT_MODES.indexOf(e.mode)) << 3)
      : e.type === 'student' ? (e.variant | 0) | (e.waveT > 0 ? 8 : 0) : e.type === 'qplayer' ? (e.variant | 0) | (game.qm && game.qm.ball.holder === e.nid ? 8 : 0) | ((e.team | 0) << 4)
      : e.type === 'quaffle' ? qEncode(e) : e.type === 'wisp' ? (e.variant | 0)
      : e.type === 'martian' ? ((e.variant | 0) & 3) | (e.waveT > 0 ? 8 : 0) | (e.marshal !== undefined ? 16 | ((e.marshal & 3) << 5) : 0) : e.type === 'racer' ? (e.variant | 0) & 3
      : e.type === 'blip' ? ((e.variant | 0) & 3) | (((e.stage | 0) & 3) << 2) | (e.sit ? 16 : 0) | (e.happy > 0 ? 32 : 0) | (((e.fed | 0) & 3) << 6) : 0;
    const a = [e.nid, MOB_TYPES.indexOf(e.type), r2(e.x), r2(e.y), r2(e.z), r2(e.bodyYaw), r2(e.headYaw), r2(e.pitch), r2(e.walkAmt), flags, r2(e.fuse || 0), extra];
    if (e.type === 'robot' || e.type === 'blip') a.push(e.owner || '');   // (who it belongs to)
    if (e.type === 'quaffle') a.push(typeof e.holder === 'string' ? e.holder : '');   // (the player who has it)
    return a;
  }
  if (e.type === 'tnt') return [e.nid, -1, r2(e.x), r2(e.y), r2(e.z), r2(e.fuse), TNT_KINDS.indexOf(e.kind), e.small ? 1 : 0];
  if (e.type === 'falling') return [e.nid, -2, r2(e.x), r2(e.y), r2(e.z), e.id];
  if (e.type === 'proj') return [e.nid, -3, r2(e.x), r2(e.y), r2(e.z), r2(e.vx), r2(e.vy), r2(e.vz), PROJ_KINDS.indexOf(e.kind), (e.stuck ? 1 : 0) | (e.crit ? 2 : 0), e.tok || '', e.pk | 0];
  if (e.vehicle) return [e.nid, VEHICLES[e.type].code, r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), r2(e.slope || 0), e.rider ? 1 : 0, vehicleState(e)[5], e.hurt > 0 ? 1 : 0, e.flying ? 1 : 0, r2(e.bank || 0), r2(e.turret || 0), e.type === 'saucer' ? (e.beamOn ? 1 : 0) : r2(e.gun || 0), e.tc | 0];   // (for a saucer: is its tractor beam on?)
  if (e.type === 'xp') return [e.nid, -7, r2(e.x), r2(e.y), r2(e.z), e.value];
  return null;
}
const ENT_CODE = { '-1': 'tnt', '-2': 'falling', '-3': 'proj', '-5': 'minecart', '-6': 'car', '-7': 'xp', '-8': 'boat', '-9': 'submarine', '-10': 'flycar', '-11': 'broom', '-12': 'rocket', '-13': 'plane', '-14': 'jet', '-15': 'airliner', '-16': 'tank', '-17': 'golfcart', '-18': 'train', '-19': 'buggy', '-20': 'saucer', '-21': 'sandboard' };
/* guest: creatures from the host glide to their latest positions */
function updateProxy(e, dt) {
  e.age += dt;
  if (e.type === 'proj') {   // arrows and fireballs keep flying between updates
    if (!e.stuck) { e.vy -= PROJ[e.kind].grav * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; projTrail(e, dt); }
    return;
  }
  const k = Math.min(1, dt * 10);
  if (e.vehicle) { e.yaw = lerpAngle(e.yaw, e.yawT || 0, k); e.slope = lerp(e.slope || 0, e.slopeT || 0, k); e.wheel += (e.flying ? 0 : e.speed || 0) * dt / VEHICLES[e.type].wheel; if (e.hurt > 0) e.hurt -= dt; }
  if (e.type === 'tank') { e.turret = lerpAngle(e.turret === undefined ? e.turretT || 0 : e.turret, e.turretT || 0, k); e.gun = lerp(e.gun || 0, e.gunT || 0, k); tankTracks(e, (e.speed || 0) * dt, 0); }
  if (isPlane(e)) { e.bank = lerp(e.bank || 0, e.bankT || 0, k); e.prop = (e.prop || 0) + dt * (e.rider ? 30 : 0); e.sndT = (e.sndT || 0) - dt; if (e.sndT <= 0) planeSounds(e); }
  if (e.tx !== undefined) {
    const ox = e.x, oy = e.y, oz = e.z;
    if (Math.abs(e.tx - e.x) + Math.abs(e.ty - e.y) + Math.abs(e.tz - e.z) > 10) { e.x = e.tx; e.y = e.ty; e.z = e.tz; }
    else { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.z += (e.tz - e.z) * k; }
    if (e.mob) {
      e.walk += (Math.hypot(e.x - ox, e.z - oz) / Math.max(dt, 1e-3)) * dt * 2.6;
      e.walkAmt = lerp(e.walkAmt, e.walkT || 0, k);
      e.bodyYaw = lerpAngle(e.bodyYaw, e.bodyT || 0, k); e.headYaw = lerpAngle(e.headYaw, e.headT || 0, k); e.pitch = lerp(e.pitch, e.pitchT || 0, k);
      if (e.poisoned && !e.invis) effectSwirls(e.x, e.y, e.z, 1 << EFFECTS.indexOf('poison'), dt, 1);
      if (e.type === 'magma') { e.vy = (e.y - oy) / Math.max(dt, 1e-3); if (e.onGround && !e.wasGround) e.squash = 0.25; e.wasGround = e.onGround; }
      mobFire(game, e, dt);
    }
  }
  if (e.hurt > 0) e.hurt -= dt;
  if (e.armSwing > 0) e.armSwing -= dt;
  if (e.squash > 0) e.squash -= dt;
  if (e.dead) { e.dead += dt; if (e.dead > 0.9) { e.removed = true; smokeParticles(e.x, e.y + e.h * 0.5, e.z, 10, e.w + 0.2, false); } }
  if (e.type === 'tnt') { e.fuse -= dt; if (Math.random() < dt * 20) smokeParticles(e.x, e.y + 1.1, e.z, 1, 0.05, false); }
}
function cleanStack(s) {
  if (!s || typeof s !== 'object') return null;
  const id = s.id | 0;
  if (id <= 0 || id === B.UNLOADED || !itemDef(id)) return null;
  const out = { id, count: clamp(s.count | 0, 1, maxStack(id)) };
  if (s.dmg) out.dmg = clamp(s.dmg | 0, 0, 5000);
  const tag = cleanTag(s.tag);
  if (tag) { out.tag = tag; out.count = 1; }   // (tagged things never pile up)
  return out;
}
function cleanGuestSave(d) {
  if (!d || typeof d !== 'object') return null;
  const num = (v, a, b, def) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : def);
  const inv = Array.isArray(d.inv) ? d.inv.slice(0, INV_SIZE).map(cleanStack) : [];
  while (inv.length < INV_SIZE) inv.push(null);
  const sp = Array.isArray(d.spawn) && d.spawn.length === 3 && d.spawn.every(v => typeof v === 'number' && isFinite(v)) ? d.spawn.map(v => v | 0) : null;
  return {
    x: num(d.x, -1e6, 1e6, 0), y: num(d.y, -60, 300, 90), z: num(d.z, -1e6, 1e6, 0), yaw: num(d.yaw, -1e3, 1e3, 0), pitch: num(d.pitch, -1.6, 1.6, 0),
    health: num(d.health, 1, 20, 20), food: num(d.food, 0, 20, 20), air: num(d.air, 0, 10, 10), inv, sel: num(d.sel | 0, 0, 8, 0), spawn: sp,
    mode: d.mode === 'creative' ? 'creative' : 'survival', flying: !!d.flying, dim: okDim(d.dim),
    xp: num(d.xp, 0, 1e7, 0), enchSeed: num(d.enchSeed, 0, 2147483647, 0) | 0, kit: d.kit ? 1 : 0,
    fc: num(d.fc | 0, 0, FALLS_CHARS.length, 0), myst: num(d.myst | 0, 0, 63, 0), seen: num(d.seen | 0, 0, 255, 0),   // (Declan Falls: who they are, the mysteries and creatures they have found)
    gh: num(d.gh | 0, 0, 1e6, 0), gk: d.gk ? 1 : 0, lb: num(d.lb | 0, 0, 1e7, 0), ls: num(d.ls | 0, 0, 99, 0), rb: Array.isArray(d.rb) ? d.rb.slice(0, 8).map(v => num(v, 0, 9999, 0)) : [], ru: num(d.ru | 0, 0, 31, 0), q: typeof d.q === 'string' && d.q.length < 600 ? d.q : '', qn: num(d.qn | 0, 0, 1e6, 0), tk: num(d.tk | 0, 0, 1e6, 0),   // (their quest, and how many they have done)   // (Life Cycle: the day they were born, and the last birthday they were told about)   // (Ghostbusters: how many ghosts they have caught, and whether they have had their equipment)
    ws: okXYZ(d.ws) ? [num(d.ws[0], -1e6, 1e6, 0), num(d.ws[1], -60, 300, 90), num(d.ws[2], -1e6, 1e6, 0)] : undefined,   // (their own spawn point, set with /spawnpoint)
    hs: num(d.hs | 0, 0, HOUSES.length, 0), mt: num(d.mt | 0, 0, 1e6, 0), eg: d.eg ? 1 : 0,   // (their Hogwarts house plus one, the Martians they have made friends with, and whether they have had a Blip's egg)
    effects: d.effects && typeof d.effects === 'object' ? Object.fromEntries(EFFECTS.filter(k => +d.effects[k] > 0).map(k => [k, Math.min(600, +d.effects[k])])) : {},
  };
}
/* signs (and boards and TVs): what everyone needs to see, from the host's world */
function dataTiles(w) {
  const out = {};
  for (const [k, t] of w.tiles) {
    if (t.type === 'sign') out[k] = { type: 'sign', lines: t.lines };
    else if (t.type === 'board') out[k] = { type: 'board', px: t.px, pic: t.pic };
  }
  return out;
}
function cleanDataTiles(td) {
  const out = {};
  if (!td || typeof td !== 'object') return out;
  let n = 0;
  for (const k in td) {
    if (n++ > 5000 || !/^-?\d+,\d+,-?\d+$/.test(k)) continue;
    const t = td[k];
    if (t && t.type === 'sign' && Array.isArray(t.lines)) out[k] = { type: 'sign', lines: [0, 1, 2, 3].map(i => cleanText(t.lines[i], SIGN_CHARS)) };
    else if (t && t.type === 'board' && cleanBoardPx(t.px)) out[k] = { type: 'board', px: t.px, pic: clamp(t.pic | 0, 0, BOARD_PICS.length - 1) };
  }
  return out;
}
const FX_KINDS = ['break', 'place', 'door', 'boom', 'sfx', 'party', 'ice', 'tele', 'smoke', 'xpb', 'splash', 'spell', 'zap', 'paint', 'laser', 'proton', 'trap', 'slime'];
const SFX_NET = ['leverClick', 'buttonClick', 'honk', 'bowShoot', 'crossbowShoot', 'pearlThrow', 'dispense', 'dispenseFail', 'ghastShoot', 'endermanPortal', 'sonar', 'tvOn', 'tvOff', 'golemBuilt', 'snorkHappy', 'snorkToot', 'spellCast', 'patronus', 'camSwitch', 'airlockDrain', 'airlockHiss', 'planeTakeoff', 'chuteOpen', 'tankFire', 'studentHi', 'whistle', 'quaffleCatch', 'quaffleThrow', 'gnomeGiggle', 'lakemonSay', 'mystery', 'trainHorn', 'trainBell', 'ghostWoo', 'ghostBoo', 'ghostLaugh', 'slimeSplat', 'martianHi', 'martianHappy', 'beamOn', 'beamOff', 'beamCatch', 'blipSay', 'blipHappy', 'blipHatch', 'ballBoing', 'ballGoal'];
const GUEST_SFX = new Set(['leverClick', 'buttonClick', 'honk', 'sonar', 'tvOn', 'tvOff', 'snorkHappy', 'snorkToot', 'camSwitch', 'planeTakeoff', 'chuteOpen', 'trainHorn', 'martianHappy']);   // the sounds a guest can send
const LINK_FAIL = "Found the game, but the two iPads couldn't connect to each other. Put both on the same Wi-Fi, then try again.";
const STALE_T = new Set(['st', 'set', 'open', 'tile', 'close', 'tnt', 'egg', 'portal', 'shoot', 'mount', 'veh', 'dismount', 'veh+', 'sign', 'board', 'rocket', 'launch', 'snitch', 'robot+', 'robot', 'pet+', 'pet', 'quaffle', 'laser', 'shop', 'proton', 'trap']);

/* the blocks with things inside that only one player at a time can use */
const isBoxBlock = id => id === B.CHEST || id === B.FURNACE || id === B.FURNACE_LIT || id === B.DISPENSER || id === B.BREWING_STAND;
const boxName = id => id === B.CHEST ? 'chest' : id === B.DISPENSER ? 'dispenser' : id === B.BREWING_STAND ? 'brewing stand' : 'furnace';
const tileName = kind => (kind === 'brew' ? 'brewing stand' : kind);
const MP = {
  role: null, code: '', token: '', sig: null, roomOpen: false, hostLink: null, hostName: '', we: 0,
  links: new Map(), newLinks: new Set(), pending: [], remotes: new Map(), proxies: new Map(), guestSaves: {},
  boxes: [], outBlocks: [], outFx: [], snapT: 0, timeT: 0, tileT: 0, saveT: 0, applying: false, welcomed: false,
  joinTimer: null, reopenT: null, tries: 0, hostSleep: 0,

  send(m) { if (this.role === 'guest' && this.hostLink) { m.we = this.we; this.hostLink.send(m); } },
  broadcast(m, except) { for (const [id, l] of this.links) if (id !== except) l.send(m); },
  tell(r, text, color) { if (r && r.link) r.link.send({ t: 'chat', m: text, c: color }); },
  allLinks() { return Array.from(this.newLinks).concat(Array.from(this.links.values())); },

  /* ---------- host ---------- */
  startHosting() {
    if (this.role) return;
    if (!window.RTCPeerConnection || !window.WebSocket) { toast("This browser can't play together.", 4); return; }
    this.role = 'host'; game.net = this; this.tries = 0; this.code = ''; this.told = '';
    this.hookWorld();
    this.openRoom(true);
    this.updateUI();
  },
  openRoom(newCode) {
    if (newCode || !this.code) { this.code = randomRoomCode(); this.token = randomId(12); this.hadRoom = false; }
    this.roomOpen = false;
    const sig = this.sig = new Signal(roomPeerId(this.code), {
      onOpen: () => {
        if (this.sig !== sig) return;
        this.roomOpen = true; this.tries = 0; this.roomTrouble = ''; this.hadRoom = true;
        this.updateUI();
        if (this.told === this.code) return;   // back after a network blip, same code
        this.told = this.code;
        chat('Your room code is ' + this.code + '. On the other iPad: Play Together, Join a Game, then type ' + this.code + '.', '#ffff55');
      },
      onSignal: m => { if (this.sig === sig) this.hostSignal(m); },
      onClose: (why, fails) => {
        if (this.sig !== sig || this.role !== 'host') return;
        this.roomOpen = false;
        if (why === 'taken' && this.tries++ < 5) { this.updateUI(); this.openRoom(true); return; }
        this.roomTrouble = serviceTrouble(why, fails);
        this.updateUI();
        if (this.tries++ === 0) toast("Couldn't open a room yet. Trying again...", 4);
        clearTimeout(this.reopenT);
        this.reopenT = setTimeout(() => { if (this.role === 'host' && !this.roomOpen) this.openRoom(false); }, 5000);
      },
    }, this.token, roomPeerId(this.code), this.hadRoom);
  },
  hostSignal(m) {
    const cid = m.payload && m.payload.connectionId;
    if (!cid || !m.src) return;
    let link = this.allLinks().find(l => l.cid === cid && l.remote === m.src);
    if (!link) {
      if (m.type !== 'OFFER' || this.newLinks.size >= 6) return;
      link = new Link(this.sig, m.src, cid, false, {
        onOpen: () => {},
        onMessage: (l, msg) => this.hostMsg(l, msg),
        onClose: (l, why) => this.hostLinkClosed(l, why),
      });
      this.newLinks.add(link);
    }
    link.onSignal(m);
  },
  hostMsg(l, m) {
    if (this.role !== 'host') return;
    if (!l.player) {
      if (m.t !== 'hello' || l.hello) return;
      if (m.v !== MP_PROTO) { l.send({ t: 'deny', why: 'version' }); setTimeout(() => l.close('deny'), 600); return; }
      if (this.links.size + this.pending.length >= MP_MAX_GUESTS) { l.send({ t: 'deny', why: 'full' }); setTimeout(() => l.close('deny'), 600); return; }
      l.hello = { name: cleanName(m.name) || 'Player', skin: PLAYER_SKINS.includes(m.skin) ? m.skin : 'declan', pid: String(m.pid || '').replace(/[^a-z0-9]/gi, '').slice(0, 16) || randomId(8), look: cleanLook(m.look) };
      if (game.hardcore && game.hcOut.includes(l.hello.pid)) { l.send({ t: 'deny', why: 'out' }); setTimeout(() => l.close('deny'), 600); return; }   // (their one Hardcore life is used up)
      this.pending.push(l);
      this.showPrompt();
      return;
    }
    const r = l.player, w = game.world;
    // after going through a portal, messages about the old world are left behind
    if ((m.we | 0) !== this.we && STALE_T.has(m.t)) {
      if ((m.t === 'tile' || m.t === 'close') && (m.we | 0) === this.we - 1) this.staleTile(m, r);   // except a chest's last changes
      else if ((m.t === 'sign' || m.t === 'board') && (m.we | 0) === this.we - 1) this.staleData(m);   // and a sign's or board's
      return;
    }
    switch (m.t) {
      case 'st': applyState(r, m.s); break;
      case 'out': markOut(r); break;   // (they died in Hardcore)
      case 'portal': {   // a guest stepped through: everyone travels
        const x = m.x | 0, y = m.y | 0, z = m.z | 0;
        if (Math.hypot(x + 0.5 - r.tx, z + 0.5 - r.tz) > 3) break;
        if (game.state === 'dead') { this.tell(r, playerName() + " can't come just now. Step out of the portal and try again in a moment!", '#ffd24a'); break; }   // (the host is reading the death screen)
        if (game.state !== 'playing' || (w.getBlock(x, y, z) !== B.NETHER_PORTAL && w.getBlock(x, y + 1, z) !== B.NETHER_PORTAL)) break;
        game.travel(x, w.getBlock(x, y, z) === B.NETHER_PORTAL ? y : y + 1, z, r.name);
        break;
      }
      case 'set': {
        const b = Array.isArray(m.b) ? m.b : [];
        for (let i = 0; i + 4 < b.length && i < 5000; i += 5) {
          const x = b[i] | 0, y = b[i + 1] | 0, z = b[i + 2] | 0, id = b[i + 3] | 0, d = b[i + 4] | 0;
          if (y < 0 || y >= WH || id < 0 || id > 254 || !BLOCKS[id] || Math.abs(x - r.tx) > 64 || Math.abs(z - r.tz) > 64) continue;
          const old = w.getBlock(x, y, z), k = tileKey(x, y, z);
          if (old === B.CHEST && id !== B.CHEST && (w.getData(x, y, z) & 8)) w.getTile(x, y, z, 'chest');   // a village chest no one has opened: fill it now, so its things drop for them
          const t = w.tiles.get(k);
          const keep = t && ((t.type === 'chest' && id === B.CHEST) || (t.type === 'furnace' && (id === B.FURNACE || id === B.FURNACE_LIT)) || (t.type === 'dispenser' && id === B.DISPENSER) || (t.type === 'brew' && id === B.BREWING_STAND) || (t.type === 'sign' && id === B.SIGN) || (t.type === 'board' && id === B.BOARD));
          if (t && !keep && this.tileUser(t, r.id)) { this.outBlocks.push(x, y, z, old, w.getData(x, y, z)); continue; }   // in use by someone else: put it back
          if (t && !keep) {   // they broke a chest or furnace: its things drop for them
            w.tiles.delete(k);
            if (t.slots) this.sendDrops(r, t.slots.filter(Boolean).map(s => dropEntry(s.id, s.count, s)), x + 0.5, y + 0.5, z + 0.5);
            if (ui.inv && ui.inv.tile === t) game.closeUI();
          }
          w.byHand = r;   // (what pops off falls for them)
          w.applyRemote(x, y, z, id, d & 255);
          w.byHand = false;
          if (old === B.UNLOADED) this.outBlocks.push(x, y, z, id, d & 255);   // not loaded here, so pass it on by hand
          if (id === B.PUMPKIN || id === B.JACK_O_LANTERN) golemBuildCheck(game, x, y, z);   // they built an iron golem
        }
        this.takeFx(m.fx, r.id);
        break;
      }
      case 'hit': {
        const e = game.entities.find(q => q.nid === m.e && !q.removed);
        if (!e || Math.hypot(e.x - r.tx, e.z - r.tz) > 8) break;
        const o = m.o && typeof m.o === 'object' ? { kb: clamp(+m.o.kb || 0, 0, 2), fire: clamp(+m.o.fire || 0, 0, 8), loot: clamp(m.o.loot | 0, 0, 3) } : undefined;
        if (e.mob && !e.dead) hurtMob(game, e, clamp(+m.d || 1, 0, 25), isFinite(+m.x) ? +m.x : r.tx, isFinite(+m.z) ? +m.z : r.tz, 'player', r.id, o);
        else if (e.vehicle) hitVehicle(game, e, r.mode, r.id);
        else if (e.type === 'proj' && e.kind === 'fireball') deflectFireball(game, e, r.lookDir(), r.id);
        break;
      }
      case 'tnt': if (tntKindOf(w.getBlock(m.x | 0, m.y | 0, m.z | 0))) igniteTNT(game, m.x | 0, m.y | 0, m.z | 0); break;
      case 'shoot': {   // a guest's arrow, pearl or fire charge: the real one is made here
        const k = m.k === 'arrow' || m.k === 'pearl' || m.k === 'charge' || m.k === 'xpb' || m.k === 'potion' || m.k === 'spell' || m.k === 'paint' ? m.k : null;
        // (their position here can be a moment old: a guest falling fast is a few blocks further down by now)
        if (!k || !okXYZ(m.p) || !okXYZ(m.v) || Math.hypot(m.p[0] - r.tx, m.p[2] - r.tz) > 6 || Math.abs(m.p[1] - r.ty - 1.5) > 12 || Math.hypot(m.v[0], m.v[1], m.v[2]) > 70) break;
        shootProjectile(game, k, m.p[0], m.p[1], m.p[2], m.v[0], m.v[1], m.v[2], { owner: r.id, dmg: k === 'arrow' ? clamp(+m.d || 0, 0, 25) : 0, crit: !!m.c, pickup: k === 'arrow' && r.mode === 'survival' && !m.np, tok: String(m.tok || '').slice(0, 12), kb: clamp(m.kb | 0, 0, 2), fire: m.fl ? 5 : 0, pk: clamp(m.pk | 0, 0, (k === 'spell' ? SPELLS : k === 'paint' ? TANK_COLORS : POTIONS).length - 1) });
        const snd = SFX_NET.includes(m.s) ? m.s : k === 'pearl' ? 'pearlThrow' : k === 'charge' ? 'ghastShoot' : 'bowShoot';
        sfx(snd, m.p[0], m.p[1], m.p[2]); this.sfx(snd, m.p[0], m.p[1], m.p[2], r.id);
        break;
      }
      case 'laser': laserMsg(game, r, m); break;   // a guest fired a laser
      case 'shop': shopMsg(game, r, m); break;   // a guest wants to buy or sell at a store
      case 'bzap': buddyZapMsg(game, r, m); break;   // a guest's helper dazzled a monster
      case 'race': raceHostMsg(game, r, m); break;   // a race on Mars: a guest starts one, or says how far round they are
      case 'pet+': {   // a guest set a Blip's egg down
        const x = +m.x, y = +m.y, z = +m.z;
        if (![x, y, z].every(isFinite) || Math.hypot(x - r.tx, z - r.tz) > 8 || Math.abs(y - r.ty) > 8 || game.entities.filter(e => e.type === 'blip' && !e.removed).length >= 32) break;
        makePet(game, x, y, z, r.id);
        break;
      }
      case 'pet': {   // a guest fed their Blip, or told it to sit or follow
        const e = game.entities.find(q => q.nid === m.e && q.type === 'blip' && !q.removed);
        if (e && e.owner === r.id && Math.hypot(e.x - r.tx, e.z - r.tz) < 10) petDo(game, e, m.a === 'feed' ? 'feed' : 'sit');
        break;
      }
      case 'beam': {   // a guest flying a saucer switched its tractor beam
        const v = game.entities.find(q => q.nid === m.e && q.type === 'saucer' && q.rider === r.id);
        if (v) { v.beamOn = !!m.on; const s = v.beamOn ? 'beamOn' : 'beamOff'; sfx(s, v.x, v.y, v.z); this.sfx(s, v.x, v.y, v.z, r.id); }
        break;
      }
      case 'proton': protonMsg(game, r, m); break;   // a guest's proton stream
      case 'trap': {   // a guest threw a trap: it catches the ghost if someone is holding it in a proton stream (or this guest was a moment ago: switching to the trap takes a second, see throwTrap)
        const e = game.entities.find(q => q.nid === m.e);
        if (isGhost(e) && (e.heldT > 0 || (e.heldBy === r.id && game.t - e.heldAt < 2.5)) && Math.hypot(e.x - r.tx, e.z - r.tz) < TRAP_RANGE + 3) catchGhost(game, e, r.id);
        else if (r.link) r.link.send({ t: 'chat', m: 'The trap snapped shut on nothing! Hold the ghost in a proton stream first, then throw the trap.', c: '#9aff8a' });
        break;
      }   // a guest wants to buy or sell at a store   // a guest fired a laser
      case 'quaffle': quaffleMsg(game, r, m); break;   // a guest grabs or throws the Quaffle
      case 'snitch': {   // a guest reached for the Golden Snitch
        const v = game.entities.find(q => q.nid === m.e && q.type === 'snitch' && !q.removed);
        if (v && Math.hypot(v.x - r.tx, v.y - (r.ty + 0.9), v.z - r.tz) < 4) catchSnitch(game, v, r);
        break;
      }
      case 'launch': { const line = r.name + "'s rocket is blasting off " + (m.home ? 'for home' : 'to ' + PLANETS[isSpace(m.to) ? m.to : 'moon'].name) + '! Everyone is coming along!'; chat(line, '#ffd24a'); this.broadcast({ t: 'chat', m: line, c: '#ffd24a' }, r.id); break; }
      case 'rocket': {   // a guest's rocket has gone up out of sight: everyone goes
        const v = game.entities.find(q => q.nid === m.e && q.type === 'rocket' && q.rider === r.id && !q.removed);
        if (!v || game.dim === 'nether' || game.arrival) break;
        if (game.state !== 'playing') { if (r.link) r.link.send({ t: 'chat', m: playerName() + " can't come just now. Try again in a moment!", c: '#ffd24a', rk: 1 }); break; }   // (the host is reading the death screen: the rocket comes back down)
        game.rocketTravel(r.name, v, isSpace(m.to) ? m.to : 'moon');
        break;
      }
      case 'veh+': {   // a guest put down a minecart, a car, a boat or a submarine
        const type = isVehicleType(m.k) ? m.k : null;
        if (!type || !okXYZ(m.at) || Math.hypot(m.at[0] - r.tx, m.at[2] - r.tz) > 8 || Math.abs(m.at[1] - r.ty) > 8) break;
        if ((type === 'minecart' || type === 'train') && w.getBlock(Math.floor(m.at[0]), Math.floor(m.at[1]), Math.floor(m.at[2])) !== B.RAIL) break;
        spawnVehicle(game, type, m.at[0], m.at[1], m.at[2], isFinite(+m.yaw) ? +m.yaw : 0, m.c | 0);
        break;
      }
      case 'mount': {
        const v = game.entities.find(q => q.nid === m.e && q.vehicle && !q.removed), near = !!v && Math.hypot(v.x - r.tx, v.z - r.tz) < (isPlane(v) ? 9 : v.type === 'train' ? 12 : 6);
        if (v && (v.rider === r.id || (v.pass && v.pass.includes(r.id)))) break;   // (already in it)
        const seat = near && v.rider ? freeSeat(v) : 0, ok = near && (!v.rider || seat > 0);   // (a plane someone is flying: a passenger seat)
        if (ok && seat) v.pass[seat] = r.id;
        else if (ok) { v.rider = r.id; v.vx = v.vz = 0; }
        l.send({ t: 'mount', e: m.e, ok: ok ? 1 : 0, s: v ? vehicleState(v) : null, seat });
        break;
      }
      case 'veh': case 'dismount': {   // where the vehicle a guest is driving has got to (and when they get out)
        const v = game.entities.find(q => q.nid === m.e && q.vehicle && q.rider === r.id);
        if (!v) {   // a passenger getting out
          const pv = m.t === 'dismount' && game.entities.find(q => q.nid === m.e && q.vehicle && q.pass && q.pass.includes(r.id));
          if (pv) pv.pass[pv.pass.indexOf(r.id)] = null;
          break;
        }
        if (Array.isArray(m.s) && m.s.length >= 6 && m.s.every(n => typeof n === 'number' && isFinite(n)) && Math.hypot(m.s[0] - r.tx, m.s[2] - r.tz) < 10 && Math.abs(m.s[1] - r.ty) < 10) applyVehState(v, m.s);
        if (m.t === 'dismount') v.rider = null;
        break;
      }
      case 'egg': if (isMobType(m.m) && isFinite(+m.x) && isFinite(+m.y) && isFinite(+m.z) && Math.hypot(+m.x - r.tx, +m.z - r.tz) < 12 && Math.abs(+m.y - r.ty) < 12) spawnMob(game, m.m, +m.x, +m.y, +m.z, { home: [+m.x, +m.z] }); break;
      case 'robot+': {   // a guest let their robot out
        const x = +m.x, y = +m.y, z = +m.z;
        if (![x, y, z].every(isFinite) || Math.hypot(x - r.tx, z - r.tz) > 8 || Math.abs(y - r.ty) > 8 || game.entities.filter(e => e.type === 'robot' && !e.removed).length >= 32) break;
        makeRobot(game, x, y, z, r.id, m.c | 0, 'follow', +m.yaw || 0);
        break;
      }
      case 'robot': {   // a guest gave their robot a new job
        const e = game.entities.find(q => q.nid === m.e && q.type === 'robot' && !q.removed);
        if (e && e.owner === r.id && ROBOT_MODES.includes(m.m)) e.mode = m.m;
        if (e && e.owner === r.id && okXYZ(m.at) && Math.hypot(m.at[0] - r.tx, m.at[2] - r.tz) < 24) { e.want = m.at; e.wantT = game.t + 1.2; }   // (something lying on their iPad, to collect)
        break;
      }
      case 'trade': { const e = game.entities.find(q => q.nid === m.e && q.type === 'villager'); if (e) e.tradeT = m.end ? 0 : 20; break; }
      case 'sign': {   // a guest wrote on a sign: keep it, and show everyone else
        const x = m.x | 0, y = m.y | 0, z = m.z | 0;
        if (!Array.isArray(m.l) || w.knownBlock(x, y, z) !== B.SIGN || Math.hypot(x + 0.5 - r.tx, z + 0.5 - r.tz) > 12) break;
        setSignText(w, x, y, z, Array.isArray(m.on) ? signMerge(signLines(w, x, y, z), m.l, m.on) : m.l);
        this.flush();   // (a sign just put up goes round before its words)
        this.broadcast({ t: 'sign', x, y, z, l: signLines(w, x, y, z), we: this.we });   // (them too: two who write at once end up with the same words)
        break;
      }
      case 'board': {   // a guest colored in a board
        const x = m.x | 0, y = m.y | 0, z = m.z | 0;
        if (!cleanBoardPx(m.px) || w.knownBlock(x, y, z) !== B.BOARD || Math.hypot(x + 0.5 - r.tx, z + 0.5 - r.tz) > 12) break;
        const now = boardTile(w, x, y, z);
        setBoard(w, x, y, z, now && now.pic === m.pic && cleanBoardPx(m.on) ? boardMerge(now.px, m.px, m.on) : m.px, m.pic);
        const t = boardTile(w, x, y, z);
        this.broadcast({ t: 'board', x, y, z, px: t.px, pic: t.pic, we: this.we });   // (them too: two who color at once end up with the same picture)
        break;
      }
      case 'open': {
        const x = m.x | 0, y = m.y | 0, z = m.z | 0, id = w.getBlock(x, y, z);
        const kind = id === B.CHEST ? 'chest' : (id === B.FURNACE || id === B.FURNACE_LIT) ? 'furnace' : id === B.DISPENSER ? 'dispenser' : id === B.BREWING_STAND ? 'brew' : null;
        if (!kind) { l.send({ t: 'busy', x, y, z }); break; }   // not there (or not loaded yet)
        const t = w.getTile(x, y, z, kind), by = this.tileUser(t, r.id);
        if (by) { l.send({ t: 'busy', x, y, z, by }); break; }   // one player at a time, so nothing is lost or copied
        if (!t.viewers) Object.defineProperty(t, 'viewers', { value: new Set(), enumerable: false });
        t.viewers.add(r.id);
        this.sendTile(t, x, y, z, r.id);
        break;
      }
      case 'tile': {
        const t = w.tiles.get(tileKey(m.x | 0, m.y | 0, m.z | 0));
        if (t && t.viewers && t.viewers.has(r.id) && this.applyTile(t, m)) this.tileChanged(t, r.id);
        break;
      }
      case 'close': { const t = w.tiles.get(tileKey(m.x | 0, m.y | 0, m.z | 0)); if (t && t.viewers) t.viewers.delete(r.id); break; }
      case 'chat': {
        const text = String(m.m || '').replace(/[\u0000-\u001f]/g, '').slice(0, 120).trim();
        if (!text) break;
        const line = m.sys ? text : '<' + r.name + '> ' + text;
        chat(line, m.sys ? '#dddddd' : undefined);
        this.broadcast({ t: 'chat', m: line, c: m.sys ? '#dddddd' : undefined }, r.id);
        break;
      }
      case 'cmd': game.runCommand(String(m.c || '').slice(0, 120), r); break;
      case 'sleep': r.sleepT = performance.now(); this.bedtime(r.name); break;
      case 'save': { const d = cleanGuestSave(m.d); if (d) this.guestSaves[r.id] = Object.assign(d, { name: r.name }); break; }
      case 'bye': l.close('bye'); break;
    }
  },
  showPrompt() {
    const l = this.pending[0], box = el('join-prompt');
    if (!l || this.role !== 'host') { box.hidden = true; return; }
    el('join-face').src = l.hello.look ? lookFace(l.hello.look, 64) : faceIcon(l.hello.skin, 64);
    el('join-prompt-text').textContent = l.hello.name + ' wants to join your world.';
    box.hidden = false;
    game.releasePointer();   // on a computer, free the mouse so the buttons can be clicked
    sfx('join');
  },
  answerPrompt(allow) {
    const l = this.pending.shift();
    if (l && !l.closed) {
      if (allow) this.acceptGuest(l);
      else { l.send({ t: 'deny', why: 'no' }); setTimeout(() => l.close('deny'), 600); }
    }
    this.showPrompt();
  },
  acceptGuest(l) {
    const hi = l.hello, w = game.world, pl = game.player;
    if (this.links.size >= MP_MAX_GUESTS && !this.links.has(hi.pid)) { l.send({ t: 'deny', why: 'full' }); setTimeout(() => l.close('deny'), 600); return; }
    if (game.hardcore && game.hcOut.includes(hi.pid)) { l.send({ t: 'deny', why: 'out' }); setTimeout(() => l.close('deny'), 600); return; }   // one life in Hardcore
    const old = this.links.get(hi.pid);
    if (old) { old.player = null; this.links.delete(hi.pid); old.close('replaced'); this.removeRemote(hi.pid, true); }
    this.newLinks.delete(l);
    const r = new RemotePlayer(hi.pid, hi.name, hi.skin, hi.look);
    r.link = l; l.player = r;
    this.links.set(hi.pid, l); this.remotes.set(hi.pid, r);
    const saved = this.guestSaves[hi.pid] || null, here = saved && (saved.dim || 'over') === game.dim;
    const gy = pl.alive && pl.flying && !pl.riding ? groundUnder(w, pl.x, pl.y, pl.z) : -1, by = !pl.alive ? game.spawnPos() : gy >= 0 ? [Math.floor(pl.x) + 0.5, gy, Math.floor(pl.z) + 0.5] : restPos(pl), at = here ? [saved.x, saved.y, saved.z] : [r2(by[0]), r2(by[1] + 0.05), r2(by[2])];   // (beside the host, or on the ground below while they fly)
    const you = saved ? Object.assign({}, saved, { x: at[0], y: at[1], z: at[2] }) : null;
    r.x = r.tx = at[0]; r.y = r.ty = at[1]; r.z = r.tz = at[2]; r.has = true;
    const players = [{ id: 'host', name: playerName(), skin: PROFILE.skin, look: myLook() }];
    for (const o of this.remotes.values()) if (o !== r) players.push({ id: o.id, name: o.name, skin: o.look ? 'declan' : o.skin, look: o.look });
    l.send({
      t: 'welcome', v: MP_PROTO, map: game.mapId, hc: game.hardcore ? 1 : 0, seed: game.seed, vb: game.overVB, mode: game.mode, time: w.time, day: game.day, clock: w.clock, wx: wxBits(),
      spawn: game.worldSpawn, edits: w.serialize().edits, td: dataTiles(w), you, at, host: playerName(), players, dim: game.dim, we: this.we, ns: game.netherSpawn, ms: game.spaceSpawn(game.dim),
      wait: game.arrival ? 1 : 0,   // we are on the way through a portal: where to step out comes when we get there
    });
    this.broadcast({ t: 'pj', id: hi.pid, name: hi.name, skin: hi.skin, look: hi.look }, hi.pid);
    chat(hi.name + ' joined the game', '#ffff55'); sfx('join');
    this.updateUI();
  },
  hostLinkClosed(l, why) {
    this.newLinks.delete(l);
    const pi = this.pending.indexOf(l);
    if (pi >= 0) { this.pending.splice(pi, 1); this.showPrompt(); }
    const r = l.player;
    if (!r || this.links.get(r.id) !== l) return;
    this.links.delete(r.id);
    this.removeRemote(r.id, false, why === 'bye' ? ' left the game' : ' lost connection');
  },
  removeRemote(id, quiet, msg) {
    const r = this.remotes.get(id);
    if (!r) return;
    this.remotes.delete(id);
    if (r.tag) r.tag.remove();
    if (game.world) for (const t of game.world.tiles.values()) if (t.viewers) t.viewers.delete(id);
    for (const e of game.entities) if (e.vehicle) { if (e.rider === id) e.rider = null; if (e.pass && e.pass.includes(id)) e.pass[e.pass.indexOf(id)] = null; }   // their car or minecart (or seat) is free again
    if (!quiet) { chat(r.name + (msg || ' left the game'), '#ffff55'); sfx('leave'); }
    if (this.role === 'host') this.broadcast({ t: 'pl', id });
    this.updateUI();
  },
  sendTile(t, x, y, z, only) {
    const msg = { t: 'tile', x, y, z, s: t.slots, burn: r2(t.burn || 0), burnMax: r2(t.burnMax || 0), cook: r2(t.cook || 0), bt: r2(t.t || 0) };
    if (only) { const l = this.links.get(only); if (l) l.send(msg); return; }
    if (t.viewers) for (const id of t.viewers) { const l = this.links.get(id); if (l) l.send(msg); }
  },
  /* host: a guest's copy of a chest or furnace they have open */
  applyTile(t, m) {
    if (!Array.isArray(m.s) || m.s.length !== t.slots.length) return false;
    for (let i = 0; i < t.slots.length; i++) t.slots[i] = cleanStack(m.s[i]);
    if (t.type === 'furnace') { const n = (v, hi) => (isFinite(+v) ? clamp(+v, 0, hi) : 0); t.burn = n(m.burn, 3600); t.burnMax = n(m.burnMax, 3600); t.cook = n(m.cook, SMELT_TIME); }
    if (t.type === 'brew') t.t = isFinite(+m.bt) ? clamp(+m.bt, 0, BREW_TIME) : 0;
    return true;
  },
  /* host: a chest or furnace a guest had open when we all went through a portal belongs to the world left behind
     (its saved copy holds the same chest), so the guest's last changes go there and nothing is lost or copied */
  staleTile(m, r) {
    const left = game.dims[game.prevDim], t = left && left.tiles && left.tiles[tileKey(m.x | 0, m.y | 0, m.z | 0)];
    if (!t || !t.viewers || !t.viewers.has(r.id)) return;
    if (m.t === 'close') t.viewers.delete(r.id);
    else this.applyTile(t, m);
  },
  /* a guest's words on a sign (or a board's picture) that were on the way when everyone went through a portal */
  staleData(m) {
    const left = game.dims[game.prevDim], x = m.x | 0, y = m.y | 0, z = m.z | 0;
    if (!left || y < 0 || y >= WH) return;
    const a = left.edits && left.edits[(x >> 4) + ',' + (z >> 4)], i = (x & 15) | ((z & 15) << 4) | (y << 8);
    let id = -1;
    if (Array.isArray(a)) for (let j = 0; j + 1 < a.length; j += 2) if (a[j] === i) id = a[j + 1] & 255;
    if (!left.tiles) left.tiles = {};
    if (m.t === 'sign' && id === B.SIGN && Array.isArray(m.l)) left.tiles[tileKey(x, y, z)] = { type: 'sign', lines: [0, 1, 2, 3].map(n => cleanText(m.l[n], SIGN_CHARS)) };
    if (m.t === 'board' && id === B.BOARD && cleanBoardPx(m.px)) left.tiles[tileKey(x, y, z)] = { type: 'board', px: m.px, pic: clamp(m.pic | 0, 0, BOARD_PICS.length - 1) };
  },
  tileChanged(t, except) {
    if (this.role !== 'host') return;
    if (t.viewers && t.viewers.size) {
      for (const [k, v] of game.world.tiles) if (v === t) {
        const p = k.split(',').map(Number);
        for (const id of t.viewers) if (id !== except) this.sendTile(t, p[0], p[1], p[2], id);
      }
    }
    if (ui.inv && ui.inv.tile === t) refreshInv();
  },
  /* host: the name of someone else who has this chest or furnace open, if anyone */
  tileUser(t, except) {
    if (ui.inv && ui.inv.tile === t && except !== 'host') return playerName();
    if (t.viewers) for (const id of t.viewers) { const o = this.remotes.get(id); if (id !== except && o) return o.name; }
    return null;
  },
  /* this device opens a chest or furnace (null when someone else is using it) */
  useTile(x, y, z, kind) {
    if (this.role === 'guest') return this.openTile(x, y, z, kind);
    const t = game.world.getTile(x, y, z, kind), by = this.role === 'host' ? this.tileUser(t, 'host') : null;
    if (by) { toast(by + ' is using this ' + tileName(kind) + '.', 2.5); return null; }
    return t;
  },
  /* someone clicked a slot in an open chest or furnace screen on this iPad */
  tileTouched(t) {
    if (this.role === 'guest' && t.remote && !t.loading) { this.pushTile(t); this.sendSave(); }   // save right away so the chest and her things always match
    else if (this.role === 'host') this.tileChanged(t);
  },
  pushTile(t) { this.send({ t: 'tile', x: t.x, y: t.y, z: t.z, s: t.slots, burn: r2(t.burn || 0), burnMax: r2(t.burnMax || 0), cook: r2(t.cook || 0), bt: r2(t.t || 0) }); },
  closeTile(t) {
    if (this.role !== 'guest' || !t.remote || t.gone) return;
    if (!t.loading) this.pushTile(t);
    this.send({ t: 'close', x: t.x, y: t.y, z: t.z });
    this.sendSave();
  },
  sendDrops(r, loot, x, y, z, give) { if (r && r.link && loot.length) r.link.send({ t: 'drops', l: loot, x: r2(x), y: r2(y), z: r2(z), g: give ? 1 : 0 }); },   // (give: straight into their bag if it fits)
  hurtRemote(r, dmg, cause, kx, ky, kz, src) {
    if (!r.link) return;
    if (dmg > 0) r.invuln = 0.5;
    r.link.send({ t: 'hurt', a: dmg, c: cause, v: [r2(kx), r2(ky), r2(kz)], e: src && src.mob ? src.nid : undefined });   // (e: the creature that hit them, for Thorns)
  },
  explosion(x, y, z, power, reach) {
    this.outFx.push(['boom', r2(x), r2(y), r2(z), power]);
    for (const r of this.remotes.values()) {
      if (!r.alive || !r.lastState) continue;
      const ex = r.tx, ey = r.ty + 0.9, ez = r.tz, d = Math.hypot(ex - x, ey - y, ez - z);
      if (d >= reach) continue;
      const imp = 1 - d / reach, l = d || 1;
      const dmg = r.mode === 'survival' ? Math.floor(((imp * imp + imp) / 2) * 2.4 * power + 1) : 0;
      this.hurtRemote(r, dmg, 'explosion', ((ex - x) / l) * imp * 14, Math.max(3, ((ey - y) / l) * imp * 10), ((ez - z) / l) * imp * 14);
    }
  },
  syncTime() { if (this.role === 'host') this.broadcast({ t: 'time', w: game.world.time, day: game.day, c: Math.round(game.world.clock * 100) / 100, wx: wxBits() }); },
  bedtime(name) {
    const w = game.world, night = w.time > 0.53 && w.time < 0.97;
    if (!night) return;
    const now = performance.now(), recent = t => now - t < 6000;
    const everyone = recent(this.hostSleep) && Array.from(this.remotes.values()).every(r => recent(r.sleepT) || !r.alive);
    if (everyone) {
      w.time = 0.01; game.day++;
      if (WX.on) { WX.on = WX.thunder = WX.snowAll = false; WX.t = randRange(WX_CLEAR[0], WX_CLEAR[1]); }   // (sleeping through it clears the weather)
      this.hostSleep = 0; for (const r of this.remotes.values()) r.sleepT = 0;
      chat('Good morning! Day ' + game.day + '.');
      this.broadcast({ t: 'chat', m: 'Good morning! Day ' + game.day + '.' });
      this.syncTime();
    } else {
      const line = name + ' is in bed. Everyone needs to sleep to skip the night.';
      chat(line, '#dddddd'); this.broadcast({ t: 'chat', m: line, c: '#dddddd' });
    }
  },

  /* ---------- guest ---------- */
  join(typed) {
    typed = normalizeCode(typed);
    const fix = fixRoomCode(typed), code = fix.code;
    const status = t => { el('join-status').textContent = t; };
    if (code.length < 3) { status('Type the room code shown on the other iPad.'); return; }
    if (code !== typed) el('join-code').value = code;   // a mistyped code, put right
    const was = code !== typed ? ' (you typed ' + typed + ')' : '';
    if (!window.RTCPeerConnection || !window.WebSocket) { status("This browser can't play together."); return; }
    this.reset();
    this.role = 'guest'; game.net = this; this.code = code; this.welcomed = false;
    status(was ? 'Looking for ' + code + was + '...' : 'Connecting...');
    el('btn-join-go').disabled = true;
    const room = roomPeerId(code);
    const notFound = 'No game found with the code ' + code + was + '. ' + (fix.near.length ? 'Did you mean ' + fix.near.join(' or ') + '? ' : '') +
      'Check the code, and that the other iPad is hosting (Play Together, then Host a Game).';
    let stage = 'service', notOnPeer = false;
    const until = (ms, fn) => {
      clearTimeout(this.joinTimer);
      this.joinTimer = setTimeout(() => { if (this.role === 'guest' && !this.welcomed && this.sig === sig) fn(); }, ms);
    };
    // 1. reach a matchmaking service, 2. find the room, 3. connect the two iPads, 4. wait to be let in
    const sig = this.sig = new Signal(PEER_PREFIX + 'g' + randomId(10), {
      onOpen: () => {
        if (this.sig !== sig) return;
        stage = 'find';
        status('Looking for the game ' + code + was + '...');
        until(20000, () => this.joinFailed(notFound + ' (G1' + (notOnPeer ? ', P-none' : '') + ')'));
        this.hostLink = new Link(sig, room, 'dc_' + randomId(10), true, {
          onRemote: () => {
            if (stage !== 'find') return;
            stage = 'link';
            status('Found it! Connecting the two iPads...');
            until(25000, () => this.joinFailed(LINK_FAIL + ' (D2)'));
          },
          onOpen: l => {
            stage = 'wait';
            status('Connected! Waiting for the host to let you in...');
            l.send({ t: 'hello', v: MP_PROTO, name: playerName(), skin: PROFILE.skin, pid: PROFILE.pid, look: myLook() });
            until(150000, () => this.joinFailed('The host did not answer. Ask them to tap Let them in, then try again.'));   // they may take a while to tap it
          },
          onMessage: (l, msg) => this.guestMsg(msg),
          onClose: (l, why) => this.guestClosed(why, l),
        });
      },
      onSignal: m => { if (this.sig === sig && this.hostLink) this.hostLink.onSignal(m); },
      onGone: src => {   // PeerJS doesn't know the room; the backup services still might
        if (this.sig !== sig || this.welcomed || src !== room || stage !== 'find') return;
        notOnPeer = true;
        if (!sig.backupAlive()) this.joinFailed(notFound + ' (G2)');
      },
      onClose: (why, fails) => {
        if (this.sig !== sig || this.welcomed || stage === 'link' || stage === 'wait') return;   // the iPads already have what they need from the services
        this.joinFailed(stage === 'find' && notOnPeer ? notFound + ' (G2)' : serviceTrouble(why, fails));
      },
    }, null, room);
    until(20000, () => this.joinFailed(serviceTrouble('slow', sig.fails.concat(sig.lines.filter(l => l.state === 'connecting').map(l => ({ way: l.kind, why: 'slow' }))))));
  },
  cancelJoin() { if (this.role === 'guest' && !this.welcomed) { if (this.hostLink) this.hostLink.send({ t: 'bye' }); this.reset(); } },
  joinFailed(msg) {
    if (this.role !== 'guest') return;
    const playing = this.welcomed;
    this.reset();
    if (playing) { game.quitToTitle(true); showMsg('Disconnected', msg); return; }
    el('join-status').textContent = msg;
    el('btn-join-go').disabled = false;
  },
  guestClosed(why, l) {
    if (this.role !== 'guest' || (l && l !== this.hostLink)) return;
    if (!this.welcomed) {
      if (why === 'deny') this.joinFailed('The host said not now.');
      else if (l && !l.opened) this.joinFailed(LINK_FAIL + ' (D' + (why === 'error' ? 3 : why === 'timeout' ? 2 : 1) + ')');
      else this.joinFailed('The connection closed while joining. Please try again. (C1)');
      return;
    }
    const who = this.hostName || 'The host';
    this.reset();
    game.quitToTitle(true);
    showMsg('Disconnected', 'Lost the connection to ' + who + "'s world. Your things were saved there a few seconds ago. Check that both iPads are online, then join again.");
  },
  leave() {
    if (this.role !== 'guest') return;
    this.sendSave();
    this.send({ t: 'bye' });
    const l = this.hostLink;
    this.reset(true);
    setTimeout(() => { if (l) l.close('bye'); }, 400);
  },
  /* a guest's bag as it is saved: with what is on their finger, in the crafting squares or on the enchanting table put back in it */
  bagToSave() {
    const pl = game.player, u = ui.inv, loose = u ? [ui.cursor].concat(u.grid || [], u.ench ? u.ench.slots : []).filter(Boolean) : [];
    if (!loose.length) return pl.inv;
    const bag = { inv: pl.inv.map(s => cloneStack(s)) };
    for (const s of loose) pl.give.call(bag, s.id, s.count, s);
    return bag.inv;
  },
  sendSave() {
    if (this.role !== 'guest' || !this.welcomed) return;
    const pl = game.player, at = pl.alive ? restPos(pl) : game.spawnPos();
    this.send({ t: 'save', d: { x: r2(at[0]), y: r2(at[1]), z: r2(at[2]), yaw: r2(pl.yaw), pitch: r2(pl.pitch), health: pl.alive ? pl.health : 20, food: pl.alive ? pl.food : 20, air: pl.air, inv: this.bagToSave(), sel: pl.sel, spawn: pl.spawn, mode: game.mode, flying: pl.flying, dim: game.dim, xp: pl.xp, enchSeed: pl.enchSeed, effects: pl.alive ? saveEffects(pl) : {}, kit: game.stats.hogKit ? 1 : 0, fc: game.stats.fc | 0, myst: game.stats.myst | 0, seen: game.stats.seen | 0, gh: game.stats.ghosts | 0, gk: game.stats.ghKit ? 1 : 0, lb: game.stats.born | 0, ls: game.stats.lifeSeen | 0, rb: raceBests(), ru: game.stats.ruins | 0, q: questSaved(), qn: game.stats.quests | 0, tk: game.stats.tickets | 0, hs: game.stats.house >= 0 ? (game.stats.house | 0) + 1 : 0, mt: game.stats.martians | 0, eg: game.stats.eggGift ? 1 : 0, ws: game.stats.ownSpawn } });
  },
  guestMsg(m) {
    if (this.role !== 'guest') return;
    switch (m.t) {
      case 'deny': this.joinFailed(m.why === 'full' ? 'That game is full.' : m.why === 'out' ? 'You already used your one life in that Hardcore world.' : m.why === 'version' ? 'The two iPads have different versions of Declan-craft. Close the game on both iPads, open it again while online, and try again.' : 'The host said not now.'); break;
      case 'welcome': this.startGuest(m); break;
      case 'b': if ((m.we | 0) === this.we) { this.applyBlocks(Array.isArray(m.b) ? m.b : []); this.playFx(m.fx); } break;
      case 'dim': {
        if (!this.welcomed || !okXYZ(m.at)) break;
        if (game.hardcore && game.state === 'dead') { game.quitToTitle(); showMsg('Game over!', 'You used up your one life in this Hardcore world, so you stay out of it.'); break; }   // (out: not coming along)
        game.closeForTravel();   // first, so a chest still open here sends its last changes for the world being left
        this.we = m.we | 0;
        this.outBlocks = []; this.outFx = [];   // changes to the world being left must not land in the new one
        for (const e of this.proxies.values()) e.removed = true;
        this.proxies.clear();
        for (const r of this.remotes.values()) { r.has = false; r.lastState = null; }
        game.guestDim({ dim: m.dim, edits: m.edits && typeof m.edits === 'object' ? m.edits : {}, td: cleanDataTiles(m.td), at: m.at, time: m.time, clock: m.clock, ns: m.dim === 'nether' && okXYZ(m.ns) ? m.ns : null, ms: isSpace(m.dim) && okXYZ(m.ms) ? m.ms : null });
        break;
      }
      case 'tp': {   // where to step out of the portal
        if ((m.we | 0) !== this.we || !okXYZ(m.at)) break;
        const pl = game.player;
        [pl.x, pl.y, pl.z] = m.at; pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0; pl.portalLock = true;
        if (isFinite(+m.yaw)) pl.yaw = pl.bodyYaw = +m.yaw;
        if (game.dim === 'nether') game.netherSpawn = m.at.slice();
        if (isSpace(game.dim)) game.setSpaceSpawn(game.dim, m.at.slice());
        game.awaitTp = 0;
        break;
      }
      case 'u': {
        if (!this.welcomed) break;
        this.applyEnts(Array.isArray(m.e) ? m.e : []);
        if (Array.isArray(m.p)) for (const ps of m.p) { const r = ps && this.remotes.get(ps.id); if (r) applyState(r, ps.s); }
        break;
      }
      case 'pj': if (m.id && !this.remotes.has(m.id)) { this.remotes.set(m.id, new RemotePlayer(m.id, cleanName(m.name) || 'Player', m.skin, m.look)); chat(cleanName(m.name) + ' joined the game', '#ffff55'); sfx('join'); } break;
      case 'pl': { const r = this.remotes.get(m.id); if (r) { this.removeRemote(m.id, true); chat(r.name + ' left the game', '#ffff55'); sfx('leave'); } break; }
      case 'time': if (game.world && isFinite(+m.w)) {
        game.world.time = +m.w; game.day = m.day | 0 || game.day;
        if (isFinite(+m.c) && +m.c >= 0 && Math.abs(game.world.clock - m.c) > 0.5) game.world.clock = +m.c;   // (TV shows change at the same moment everywhere)
        if (m.wx !== undefined) wxSetBits(m.wx);
      } break;
      case 'snitch': snitchCaught(game); break;   // we caught the Golden Snitch!
      case 'mount': {   // the host says whether we got in
        const v = this.proxies.get(m.e), pl = game.player;
        if (!m.ok) { if (v) toast(isPlane(v) ? 'This plane is full.' : v.type === 'train' ? 'The train is full.' : 'Someone is already in it.', 2); break; }
        if (!v || v.removed || pl.riding || !pl.alive || game.state !== 'playing') { this.send({ t: 'dismount', e: m.e }); break; }
        if (m.seat > 0 && hasSeats(v)) { boardSeat(game, v, m.seat | 0); break; }   // a passenger seat
        if (Array.isArray(m.s) && m.s.length >= 6) { v.x = +m.s[0]; v.y = +m.s[1]; v.z = +m.s[2]; v.yaw = +m.s[3] || 0; v.slope = +m.s[4] || 0; }
        v.vx = v.vy = v.vz = 0; v.local = true;
        boardVehicle(game, v);
        break;
      }
      case 'tele': {   // our ender pearl landed: off we go
        const pl = game.player;
        if (game.state !== 'playing' || !pl.alive || !okXYZ(m.at) || pl.riding || CARN.seat) break;
        [pl.x, pl.y, pl.z] = m.at; pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0;
        pl.damage(3, 'fall');
        break;
      }
      case 'hurt': {
        const pl = game.player;
        if (game.state !== 'playing' || !pl.alive) break;
        if (m.c === 'party') pl.partyT = 5;
        if (m.c === 'ice') pl.chill = 5;
        const v = Array.isArray(m.v) ? m.v.map(q => (isFinite(+q) ? +q : 0)) : [0, 0, 0], push = Math.hypot(v[0], v[2]) > 0.01;   // (the hit came from where it pushes away from)
        const src = m.e !== undefined ? this.proxies.get(m.e) : null;
        pl.damage(clamp(+m.a || 0, 0, 40), typeof m.c === 'string' && Object.prototype.hasOwnProperty.call(DEATH_MSG, m.c) ? m.c : 'zombie', src && src.mob && !src.removed ? src : null, push ? pl.x - v[0] : undefined, push ? pl.z - v[2] : undefined);
        pl.vx += v[0]; pl.vy = Math.max(pl.vy, v[1]); pl.vz += v[2];
        break;
      }
      case 'xp': if (game.state === 'playing' || game.state === 'dead') addXp(game.player, clamp(m.n | 0, 0, 1000)); break;
      case 'eff': if (game.state === 'playing' && POTIONS[m.k | 0]) potionOnPlayer(game.player, m.k | 0, clamp(+m.s || 0, 0, 1)); break;   // splashed by a potion
      case 'sign': if ((m.we | 0) === this.we && game.world && Array.isArray(m.l) && [B.SIGN, B.UNLOADED].includes(game.world.knownBlock(m.x | 0, m.y | 0, m.z | 0))) setSignText(game.world, m.x | 0, m.y | 0, m.z | 0, m.l); break;   // (B.UNLOADED: a store's sign far away, there when we get there)
      case 'board': if ((m.we | 0) === this.we && game.world && cleanBoardPx(m.px) && game.world.knownBlock(m.x | 0, m.y | 0, m.z | 0) === B.BOARD) setBoard(game.world, m.x | 0, m.y | 0, m.z | 0, m.px, m.pic); break;
      case 'shopok': shopReply(m); break;
      case 'ghostc': if (GHOST_TYPES[m.k | 0]) ghostCaught(game, GHOST_TYPES[m.k | 0]); break;   // we caught a ghost!
      case 'drops': if (Array.isArray(m.l)) for (const it of m.l) {
        if (!Array.isArray(it)) continue;
        const s = cleanStack({ id: it[0], count: it[1], dmg: it[2], tag: it[3] });
        if (!s) continue;
        const left = m.g ? game.giveItem(s.id, s.count, s) : s.count;   // (a robot hands things straight to you)
        if (m.g && left < s.count) { sfx('pop'); if (s.id === I.ROBOT) toast('Your robot is back in your bag.', 2); }
        if (left > 0) dropItem(game, +m.x, +m.y, +m.z, s.id, left, true, s);
      } break;
      case 'tile': {   // what is inside a chest or furnace this device just opened (it then runs here until closed)
        const t = ui.inv && ui.inv.tile;
        if (!t || !t.remote || !t.loading || t.x !== m.x || t.y !== m.y || t.z !== m.z) break;
        if (Array.isArray(m.s) && m.s.length === t.slots.length) for (let i = 0; i < t.slots.length; i++) t.slots[i] = cleanStack(m.s[i]);
        t.burn = +m.burn || 0; t.burnMax = +m.burnMax || 0; t.cook = +m.cook || 0; t.t = clamp(+m.bt || 0, 0, BREW_TIME); t.loading = false;
        refreshInv();
        break;
      }
      case 'busy': {
        const t = ui.inv && ui.inv.tile;
        if (!t || !t.remote || t.x !== m.x || t.y !== m.y || t.z !== m.z) break;
        t.loading = false; t.gone = true;
        game.closeUI();
        toast(m.by ? cleanName(m.by) + ' is using this ' + tileName(t.type) + '.' : 'Try that again in a moment.', 2.5);
        break;
      }
      case 'chat': {
        chat(String(m.m || '').slice(0, 160), typeof m.c === 'string' ? m.c : undefined);
        const v = game.player && game.player.riding;
        if (m.rk && v && v.type === 'rocket' && v.gone) v.launchT = ROCKET_UP + 10;   // (the host can't come: our rocket turns round now)
        break;
      }
      case 'race': if ((m.we | 0) === this.we) raceGuestMsg(game, m); break;
      case 'meteor': if ((m.we | 0) === this.we && atMars()) meteorMsg(game, m); break;   // a meteor shower, or a meteorite landing   // a race on Mars: the start, the places, a dust cloud, the end
      case 'closing': {
        const who = this.hostName || 'The host', l = this.hostLink;
        game.closeWriting(); closeInv();   // (a book being written, and what is on their finger, go back in the bag first)
        this.sendSave();   // the host writes this last one into its world
        this.reset(true);
        setTimeout(() => { if (l) l.close('bye'); }, 1000);
        game.quitToTitle(true);
        if (m.hc) showMsg('Game over!', who + ' used up their only life, so the Hardcore world is gone. Start a new one together!');
        else showMsg('Game ended', who + ' saved and closed their world. Your things are saved in it for next time.');
        break;
      }
    }
  },
  startGuest(m) {
    if (this.welcomed) return;
    this.welcomed = true;
    clearTimeout(this.joinTimer);
    if (this.sig) { const s = this.sig; this.sig = null; s.close(); }
    this.hostName = cleanName(m.host) || 'Host';
    this.remotes.clear();
    for (const p of Array.isArray(m.players) ? m.players : []) if (p && p.id) this.remotes.set(p.id, new RemotePlayer(p.id, cleanName(p.name) || 'Player', p.skin, p.look));
    const you = m.you ? cleanGuestSave(m.you) : null;
    const at = okXYZ(m.at) ? m.at : null;
    this.we = m.we | 0;
    const ns = okXYZ(m.ns) ? m.ns : null, ms = okXYZ(m.ms) ? m.ms : null;
    game.startGuestWorld({ map: m.map, seed: m.seed | 0, vb: Array.isArray(m.vb) ? m.vb.map(String) : [], edits: m.edits && typeof m.edits === 'object' ? m.edits : {}, td: cleanDataTiles(m.td), dim: m.dim, ns,
      time: +m.time || 0.02, clock: +m.clock || 0, day: m.day | 0 || 1, mode: m.mode === 'creative' ? 'creative' : 'survival',
      spawn: Array.isArray(m.spawn) ? m.spawn : null, you, at, tpWait: !!m.wait, hc: m.hc === 1, wx: m.wx | 0, ms });
    this.hookWorld();
    this.updateUI();
    chat('You joined ' + this.hostName + "'s world!", '#ffff55'); sfx('join');
  },
  applyBlocks(b) {
    const w = game.world;
    if (!w || !this.welcomed) return;
    this.applying = true;
    for (let i = 0; i + 4 < b.length; i += 5) {
      const id = b[i + 3] | 0;
      if (id >= 0 && id < 255 && BLOCKS[id]) w.applyRemote(b[i] | 0, b[i + 1] | 0, b[i + 2] | 0, id, b[i + 4] & 255);
    }
    this.applying = false;
    if (this.boxes.length) for (let i = 0; i + 4 < b.length; i += 5) for (const q of this.boxes) if (q.x === b[i] && q.y === b[i + 1] && q.z === b[i + 2]) { if (isBoxBlock(b[i + 3] | 0)) q.back = 0.001; else q.ok = true; }
    const t = ui.inv && ui.inv.tile;
    if (t && t.remote) {   // it was broken: shut its screen
      const id = w.getBlock(t.x, t.y, t.z), same = t.type === 'chest' ? id === B.CHEST : t.type === 'dispenser' ? id === B.DISPENSER : t.type === 'brew' ? id === B.BREWING_STAND : id === B.FURNACE || id === B.FURNACE_LIT;
      if (!same && id !== B.UNLOADED) game.closeUI();
    }
  },
  applyEnts(list) {
    const seen = new Set();
    for (const a of list) {
      if (!Array.isArray(a) || a.length < 6) continue;
      const nid = a[0], ti = a[1] | 0;
      seen.add(nid);
      let e = this.proxies.get(nid);
      if (e && e.local) continue;   // the car or minecart this iPad is driving: our own copy leads
      if (e && e.removed) { this.proxies.delete(nid); e = null; if (ti >= 0 && (a[9] & 2)) continue; }
      if (!e) {
        const type = ti >= 0 ? MOB_TYPES[ti] : ENT_CODE[ti] || null;
        if (!type || ![2, 3, 4].every(i => isFinite(+a[i]))) continue;
        e = new Entity(type, +a[2], +a[3], +a[4]);
        e.proxy = true; e.nid = nid;
        if (ti >= 0) { const d = MOB_DEFS[type]; e.mob = true; e.w = d.w; e.h = d.h; e.hp = d.hp; e.bodyYaw = e.headYaw = +a[5] || 0; }
        else if (type === 'proj') {
          e.kind = PROJ_KINDS[a[8] | 0] || 'arrow'; e.w = PROJ[e.kind].r; e.h = 0; e.pk = a[11] | 0;
          if (a[10]) for (const g of game.entities) if (g.ghost && g.tok === a[10]) g.removed = true;   // our own shot: the real one takes over
        } else if (VEHICLES[type]) { e.vehicle = true; e.w = VEHICLES[type].w; e.h = VEHICLES[type].h; e.yaw = e.yawT = +a[5] || 0; e.wheel = 0; e.hits = 0; e.rider = null; }
        else if (type === 'xp') { e.w = 0.12; e.h = 0.25; e.value = clamp(a[5] | 0, 1, 40); e.spin = Math.random() * TAU; }
        else { e.w = 0.49; e.h = 0.98; }
        this.proxies.set(nid, e);
        game.entities.push(e);
      }
      e.tx = +a[2]; e.ty = +a[3]; e.tz = +a[4];
      if (ti === -3) {   // projectiles: keep our own flight unless it is far off; snap to where it stuck
        const stuck = !!(a[9] & 1);
        if ((stuck && !e.stuck) || Math.hypot(e.x - e.tx, e.y - e.ty, e.z - e.tz) > 3) { e.x = e.tx; e.y = e.ty; e.z = e.tz; }
        e.stuck = stuck; e.crit = !!(a[9] & 2);
        e.vx = +a[5] || 0; e.vy = +a[6] || 0; e.vz = +a[7] || 0;
        continue;
      }
      if (ti <= -5) { e.yawT = +a[5] || 0; e.slopeT = +a[6] || 0; e.rider = a[7] === 1 ? 'someone' : null; e.speed = +a[8] || 0; if (a[9]) e.hurt = 0.2; e.flying = a[10] === 1; e.bankT = clamp(+a[11] || 0, -1, 1); if (e.type === 'tank') { e.turretT = +a[12] || 0; e.gunT = clamp(+a[13] || 0, -0.3, 0.6); e.tc = clamp(a[14] | 0, 0, TANK_COLORS.length - 1); } if (e.type === 'saucer') e.beamOn = a[13] === 1; continue; }
      if (ti >= 0) {
        e.bodyT = +a[5] || 0; e.headT = +a[6] || 0; e.pitchT = +a[7] || 0; e.walkT = +a[8] || 0;
        const f = a[9] | 0;
        if (f & 1) e.hurt = Math.max(e.hurt, 0.15);
        if ((f & 2) && !e.dead) e.dead = 0.001;
        if (f & 4) e.armSwing = 0.3;
        e.onGround = !!(f & 8);
        e.fuse = +a[10] || 0;
        const x = a[11] | 0;
        if (e.type === 'sheep' && e.wool !== x) { e.wool = clamp(x, 0, 15); e.color = hexRGB(WOOL_COLORS[e.wool]).map(v => v / 255); }
        if (e.type === 'villager') { e.prof = VILLAGER_PROFS[Math.floor(x / 100000)] || 'farmer'; e.vseed = x % 100000; e.caretaker = atLife() && (e.vseed === 7 || e.vseed === 8); }   // (the two grown-ups at home in Life Cycle)
        if (e.type === 'magma') { e.size = clamp(x, 1, 2); e.w = 0.3 * e.size; e.h = 0.6 * e.size; }
        if (e.type === 'piglin') e.angry = x === 1;
        if (e.type === 'enderman') { e.carry = itemDef(x & 1023) ? x & 1023 : 0; e.angry = !!(x & 1024); }
        if (e.type === 'ghast') e.firing = x ? 0.5 : 0;
        if (e.type === 'tropical' && e.variant !== x) { e.variant = clamp(x, 0, TROPICAL_COLORS.length - 1); e.color = hexRGB(TROPICAL_COLORS[e.variant]).map(v => v / 255); }
        if (e.type === 'pufferfish') e.puff = clamp(x / 10, 0, 1);
        if (e.type === 'golem') e.rose = x ? 1 : 0;
        if (e.type === 'snork') { e.variant = clamp(x & 15, 0, SNORK_COLORS.length - 1); e.tootT = (x & 16) ? 0.3 : 0; e.happy = (x & 32) ? 0.3 : 0; }
        if (e.type === 'robot') { if (e.variant !== (x & 7)) { e.variant = clamp(x & 7, 0, ROBOT_COLORS.length - 1); e.color = robotColor(e.variant); } if (!(e.modeT > game.t)) e.mode = ROBOT_MODES[(x >> 3) & 3]; e.owner = String(a[12] || ''); }
        if (e.type === 'student') { e.variant = x & 7; e.waveT = (x & 8) ? 0.4 : 0; }
        if (e.type === 'martian') { e.variant = x & 3; e.waveT = (x & 8) ? 0.4 : 0; e.marshal = (x & 16) ? (x >> 5) & 3 : undefined; }
        if (e.type === 'racer') e.variant = x & 3;
        if (e.type === 'blip') { e.variant = x & 3; e.stage = (x >> 2) & 3; e.sit = !!(x & 16); e.happy = (x & 32) ? 0.3 : 0; e.fed = (x >> 6) & 3; e.owner = String(a[12] || ''); }
        if (e.type === 'qplayer') { e.variant = x & 7; e.hold = !!(x & 8); e.team = (x >> 4) & 1; }
        if (e.type === 'wisp' && e.variant !== x) { e.variant = clamp(x, 0, WISP_COLORS.length - 1); e.color = hexRGB(WISP_COLORS[e.variant]).map(v => v / 255); }
        if (e.type === 'quaffle') { e.qx = x; e.holder = String(a[12] || '').slice(0, 40); }
        e.frozen = (f & 16) ? 1 : 0;
        e.fireT = (f & 32) ? 0.3 : 0;
        e.invis = !!(f & 64); e.poisoned = !!(f & 128);
      } else if (ti === -1) { e.fuse = +a[5] || 0; e.kind = TNT_KINDS[a[6] | 0] || 'normal'; e.small = a[7] === 1; if (e.small) { e.w = 0.25; e.h = 0.5; } }
      else if (ti === -7) continue;
      else e.id = BLOCKS[a[5] | 0] ? a[5] | 0 : B.SAND;
    }
    for (const [nid, e] of this.proxies) {
      if (seen.has(nid)) continue;
      if (e.dead && e.dead < 0.9 && !e.removed) continue;
      e.removed = true;
      this.proxies.delete(nid);
    }
  },
  openTile(x, y, z, kind) {
    const t = kind === 'chest' ? { type: 'chest', slots: new Array(27).fill(null) } : kind === 'dispenser' ? { type: 'dispenser', slots: new Array(9).fill(null) }
      : kind === 'brew' ? { type: 'brew', slots: [null, null, null, null], t: 0 } : { type: 'furnace', slots: [null, null, null], burn: 0, burnMax: 0, cook: 0 };
    Object.assign(t, { remote: true, loading: true, x, y, z });
    this.send({ t: 'open', x, y, z });
    return t;
  },
  /* a guest broke a chest, furnace, dispenser or brewing stand: the block itself drops when the host has let it go.
     If someone is using it the host puts it back, and then there is nothing to pick up */
  waitBox(x, y, z, id, got) { this.boxes = this.boxes.filter(q => q.ok || !q.back || q.x !== x || q.y !== y || q.z !== z); this.boxes.push({ w: game.world, x, y, z, id, got, t: 0, back: 0, ok: false }); },
  tickBoxes(dt) {
    this.boxes = this.boxes.filter(q => {
      if (q.w !== game.world) return false;
      q.t += dt; if (q.back) q.back += dt;
      if (q.back > 1 && !q.ok && isBoxBlock(q.w.getBlock(q.x, q.y, q.z))) {   // (a moment later, as an older change may still have been on its way)
        const [r, more] = this.remotes.values();
        toast((r && !more ? r.name : 'Someone') + ' is using this ' + boxName(q.id) + '.', 2.5);
        return false;
      }
      if (!q.ok && q.t < 4) return true;
      for (const [id, n] of q.got) dropItem(game, q.x + 0.5, q.y + 0.4, q.z + 0.5, id, n);
      return false;
    });
  },
  sendHit(e, dmg, fx, fz, o) { this.send({ t: 'hit', e: e.nid, d: dmg, x: r2(fx), z: r2(fz), o }); },
  giveXp(r, n) { if (r && r.link) r.link.send({ t: 'xp', n }); },

  /* ---------- both ---------- */
  hookWorld() {
    const w = game.world;
    if (!w) return;
    w.onChange = (x, y, z, id, d) => { if (this.role === 'host' || (this.role === 'guest' && !this.applying)) this.outBlocks.push(x, y, z, id, d); };
  },
  localFx(kind, x, y, z, id) { if (this.role) this.outFx.push([kind, x, y, z, id, this.role === 'host' ? 'host' : PROFILE.pid]); },
  /* host: effects and sounds that happen here, for everyone else to see and hear (from: a guest who already did) */
  fx(kind, x, y, z) { if (this.role === 'host') this.outFx.push([kind, r2(x), r2(y), r2(z), 0, 'host']); },
  fxId(kind, x, y, z, id) { if (this.role === 'host') this.outFx.push([kind, r2(x), r2(y), r2(z), id, 'host']); },
  sfx(name, x, y, z, from) { const i = SFX_NET.indexOf(name); if (this.role === 'host' && i >= 0) this.outFx.push(['sfx', r2(x), r2(y), r2(z), i, from || 'host']); },
  /* host: sounds from a guest's action, played here and passed on to everyone else */
  takeFx(list, from) {
    if (!Array.isArray(list)) return;
    const guestKind = f => f[0] === 'break' || f[0] === 'place' || f[0] === 'door' || (f[0] === 'sfx' && GUEST_SFX.has(SFX_NET[f[4]]));   // a lever, a button, a horn or a sonar ping
    const ok = list.filter(f => Array.isArray(f) && [1, 2, 3, 4].every(i => typeof f[i] === 'number' && isFinite(f[i])) && guestKind(f)).slice(0, 64);
    this.playFx(ok);
    for (const f of ok) this.outFx.push([f[0], f[1], f[2], f[3], f[4], from]);
  },
  playFx(list) {
    if (!Array.isArray(list)) return;
    for (const f of list) {
      if (!Array.isArray(f) || (this.role === 'guest' && f[5] === PROFILE.pid)) continue;
      const k = f[0], x = +f[1], y = +f[2], z = +f[3], id = f[4] | 0;
      if (![x, y, z].every(isFinite)) continue;
      if (k === 'break' && BLOCKS[id]) { sfx('break_' + SOUND_OF(id), x + 0.5, y + 0.5, z + 0.5); blockParticles(x, y, z, id, 10, true); }
      else if (k === 'place' && BLOCKS[id]) sfx('place_' + SOUND_OF(id), x + 0.5, y + 0.5, z + 0.5);
      else if (k === 'door') sfx(DOOR_SFX[id | 0] || 'door', x + 0.5, y + 0.5, z + 0.5);
      else if (k === 'sfx') { if (SFX_NET[id]) sfx(SFX_NET[id], x, y, z); }
      else if (k === 'party') partyEffect(x, y, z);
      else if (k === 'spell') { if (this.role === 'guest' && SPELLS[id] && SPELLS[id].key === 'accio') accioMine(game, x, y, z); spellBurst(x, y, z, (SPELLS[id] || SPELLS[0]).tile, 16); sfx('spellHit', x, y, z); }
      else if (k === 'zap') { const r = game.entities.find(q => q.nid === id && q.type === 'robot'); if (r) zapBeam(r.x, r.y + 1.05, r.z, x, y, z); sfx('robotZap', x, y, z); }
      else if (k === 'proton') protonFx(x, y, z, f[5]);
      else if (k === 'trap') trapFx(x, y, z, id === 1);
      else if (k === 'slime') { slimeDrip(x, y, z, 24); }
      else if (k === 'laser') laserFx(x, y, z, clamp(id, 0, LASER_COLORS.length - 1), f[5]);
      else if (k === 'paint') paintFx(x, y, z, clamp(id, 0, TANK_COLORS.length - 1));
      else if (k === 'ice') iceEffect(x, y, z);
      else if (k === 'tele') { enderParticles(x, y, z, 20); sfx('endermanPortal', x, y + 1.4, z); }
      else if (k === 'smoke') smokeParticles(x, y, z, 5, 0.12, false);
      else if (k === 'splash') splashFx(x, y, z, clamp(id, 0, POTIONS.length - 1));
      else if (k === 'xpb') { sfx('break_glass', x, y, z); for (let i = 0; i < 16 && PARTICLES.length < 1500; i++) PARTICLES.push({ x, y, z, vx: randRange(-2, 2), vy: randRange(0, 3), vz: randRange(-2, 2), life: randRange(0.4, 0.8), tile: TILE.xp_orb, u: 0, v: 0, us: 16, size: 0.05, grav: 4, bright: 1 }); }
      else if (k === 'boom') {
        const p = clamp(+f[4] || 3, 1, 6);
        sfx('explode', x, y, z); smokeParticles(x, y, z, 40, p * 0.6, true);
        if (Math.hypot(game.player.x - x, game.player.z - z) < 24) game.shake = Math.max(game.shake || 0, 0.25 + p * 0.08);
      }
    }
  },
  say(text) {
    if (this.role === 'guest') { chat('<' + playerName() + '> ' + text); this.send({ t: 'chat', m: text }); return; }
    const line = '<' + playerName() + '> ' + text;
    chat(line);
    if (this.role === 'host') this.broadcast({ t: 'chat', m: line });
  },
  system(text) {
    if (this.role === 'guest') this.send({ t: 'chat', m: text, sys: 1 });
    else if (this.role === 'host') this.broadcast({ t: 'chat', m: text, c: '#dddddd' });
  },
  sleepStart() { if (this.role === 'guest') this.send({ t: 'sleep' }); else if (this.role === 'host') { this.hostSleep = performance.now(); this.bedtime(playerName()); } },
  tick(dt) {
    if (!this.role) return;
    const now = performance.now(), w = game.world;
    for (const r of this.remotes.values()) updateRemote(r, dt);
    if (this.role === 'host') {
      if (this.outBlocks.length || this.outFx.length) {
        const msg = { t: 'b', b: this.outBlocks, fx: this.outFx, we: this.we };
        this.broadcast(msg);
        this.outBlocks = []; this.outFx = [];
      }
      if (w) w.extraCenters = Array.from(this.remotes.values()).filter(r => r.lastState).map(r => [r.tx, r.tz]);
      this.snapT += dt;
      if (this.snapT >= 0.1) {
        this.snapT = 0;
        const me = { id: 'host', s: encodeState(game.player) };
        for (const l of this.links.values()) {
          const r = l.player;
          if (!r) continue;
          const ents = [];
          for (const e of game.entities) {
            if (e.removed || !(e.mob || e.vehicle || e.type === 'tnt' || e.type === 'falling' || e.type === 'proj' || e.type === 'xp') || Math.abs(e.x - r.tx) > 72 || Math.abs(e.z - r.tz) > 72) continue;
            const a = encodeEnt(e);
            if (a) ents.push(a);
          }
          const ps = [me];
          for (const o of this.remotes.values()) if (o !== r && o.lastState) ps.push({ id: o.id, s: o.lastState });
          l.send({ t: 'u', e: ents, p: ps });
        }
      }
      this.timeT += dt;
      if (this.timeT >= 2) { this.timeT = 0; this.syncTime(); }
    } else if (this.welcomed) {
      if (this.outBlocks.length || this.outFx.length) {
        this.send({ t: 'set', b: this.outBlocks, fx: this.outFx });   // (send adds the world epoch)
        this.outBlocks = []; this.outFx = [];
      }
      if (this.boxes.length) this.tickBoxes(dt);
      guestRobots(game, dt);
      this.snapT += dt;
      if (this.snapT >= 0.1) {
        this.snapT = 0;
        this.send({ t: 'st', s: encodeState(game.player) });
        const v = game.player.riding;
        if (v && v.local && !v.removed) this.send({ t: 'veh', e: v.nid, s: vehicleState(v) });   // the vehicle we are driving
      }
      this.saveT += dt;
      if (this.saveT >= 3) { this.saveT = 0; this.sendSave(); }
      // a furnace open on this device cooks here, and the host gets its state twice a second
      const ft = ui.inv && ui.inv.tile;
      if (ft && ft.remote && !ft.loading && (ft.type === 'furnace' || ft.type === 'brew')) {
        if (ft.type === 'brew') { if (stepBrew(ft, dt)) { sfx('brewDone', ft.x + 0.5, ft.y + 0.5, ft.z + 0.5); this.pushTile(ft); } }
        else { stepFurnace(ft, dt); if (w) w.lightFurnace(ft.x, ft.y, ft.z, ft); }
        this.tileT += dt;
        if (this.tileT >= 0.5) { this.tileT = 0; this.pushTile(ft); }
      }
      const quiet = this.hostLink ? now - this.hostLink.lastRx : 0;
      el('net-wait').hidden = quiet < 3000;
      if (quiet > 3000) el('net-wait').textContent = 'Waiting for ' + this.hostName + '...';
    }
  },
  updateTags() {
    const box = el('nametags'), W = window.innerWidth, H = window.innerHeight, cam = R.cam, m = R.vp;
    for (const r of this.remotes.values()) {
      if (!r.tag) { r.tag = h('div', { class: 'nametag' }, r.name); box.appendChild(r.tag); }
      const x = r.x - cam.x, y = r.y + (r.sneaking ? 1.95 : 2.2) - cam.y, z = r.z - cam.z;
      const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= 0.1 || !r.has || !r.alive || isInvisible(r) || Math.hypot(x, y, z) > 48 || game.state !== 'playing') { r.tag.style.display = 'none'; continue; }
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13];
      const sx = (cx / cw * 0.5 + 0.5) * W, sy = (1 - (cy / cw * 0.5 + 0.5)) * H;
      r.tag.style.display = '';
      r.tag.style.transform = 'translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px) translate(-50%, -100%)';
    }
  },
  updateUI() {
    const badge = el('room-badge'), box = el('pause-room');
    el('tb-chat').hidden = !(this.role === 'host' || (this.role === 'guest' && this.welcomed));
    if (this.role === 'host') {
      const n = this.remotes.size + 1;
      badge.hidden = false;
      badge.textContent = this.roomOpen ? 'Room ' + this.code + (n > 1 ? ' - ' + n + ' players' : '') : (n > 1 ? n + ' players' : 'Opening room...');
      el('btn-invite').hidden = true; box.hidden = false;
      el('room-code-big').textContent = this.roomOpen ? this.code : '...';
      el('room-help').textContent = (this.roomOpen ? 'On the other iPad, tap Play Together, then Join a Game, and type ' + this.code + '.' : 'Opening a room. The iPad needs to be online.' + (this.roomTrouble ? ' ' + this.roomTrouble : '')) +
        (this.remotes.size ? ' Playing now: ' + Array.from(this.remotes.values(), r => r.name).join(', ') + '.' : '');
      el('btn-quit').textContent = 'Save and Quit to Title';
    } else if (this.role === 'guest' && this.welcomed) {
      badge.hidden = false; badge.textContent = 'In ' + this.hostName + "'s world";
      el('btn-invite').hidden = true; box.hidden = true;
      el('btn-quit').textContent = 'Leave ' + this.hostName + "'s World";
    } else {
      badge.hidden = true; box.hidden = true;
      el('btn-invite').hidden = false;
      el('btn-quit').textContent = 'Save and Quit to Title';
    }
  },
  /* everything back to single-player (sockets are closed quietly) */
  reset(keepHostLink) {
    const links = this.allLinks(), hl = keepHostLink ? null : this.hostLink, sig = this.sig;
    this.role = null; game.net = null;
    this.sig = null; this.hostLink = null; this.roomOpen = false; this.welcomed = false; this.code = '';
    clearTimeout(this.joinTimer); clearTimeout(this.reopenT);
    for (const r of this.remotes.values()) if (r.tag) r.tag.remove();
    this.remotes.clear(); this.links.clear(); this.newLinks.clear(); this.pending = [];
    for (const e of this.proxies.values()) e.removed = true;
    this.proxies.clear();
    this.boxes = []; this.outBlocks = []; this.outFx = []; this.applying = false;
    if (game.world) { game.world.onChange = null; game.world.extraCenters = []; }
    el('join-prompt').hidden = true; el('net-wait').hidden = true;
    if (sig) sig.close();
    for (const l of links) l.close('bye');
    if (hl) hl.close('bye');
    this.updateUI();
  },
  /* send block changes still waiting (before the world changes under them, or before the words of a new sign) */
  flush() {
    if (!(this.role === 'host' || (this.role === 'guest' && this.welcomed)) || !(this.outBlocks.length || this.outFx.length)) return;
    if (this.role === 'host') this.broadcast({ t: 'b', b: this.outBlocks, fx: this.outFx, we: this.we });
    else this.send({ t: 'set', b: this.outBlocks, fx: this.outFx });
    this.outBlocks = []; this.outFx = [];
  },
  /* host: we went through a portal; everyone else comes too */
  dimChanged(who) {
    if (this.role !== 'host') return;
    this.we++;
    const w = game.world, pl = game.player, edits = w.serialize().edits;
    for (const r of this.remotes.values()) { r.lastState = null; r.has = false; r.sleepT = 0; r.tx = r.x = pl.x; r.ty = r.y = pl.y; r.tz = r.z = pl.z; }   // they are coming here
    for (const t of w.tiles.values()) if (t.viewers) t.viewers.clear();
    const line = (who || playerName()) + (game.dim === 'nether' ? ' went into the Nether' : isSpace(game.dim) ? ' blasted off to ' + PLANETS[game.dim].name : isSpace(game.prevDim) ? ' flew home to ' + MAPS[game.mapId].name : ' went back to ' + MAPS[game.mapId].name) + '. Everyone travels together!';
    chat(line, '#ff9966');
    this.broadcast({ t: 'dim', dim: game.dim, we: this.we, edits, td: dataTiles(w), at: [r2(pl.x), r2(pl.y), r2(pl.z)], time: w.time, clock: w.clock, ns: game.netherSpawn, ms: game.spaceSpawn(game.dim) });
    this.broadcast({ t: 'chat', m: line, c: '#ff9966' });
  },
  /* a rocket's countdown has started: tell everyone (a guest asks the host to) */
  rocketLaunch(home, to) {
    if (this.role === 'guest') { this.send({ t: 'launch', home: home ? 1 : 0, to }); return; }
    if (this.role === 'host') this.broadcast({ t: 'chat', m: playerName() + "'s rocket is blasting off " + (home ? 'for home' : 'to ' + PLANETS[isSpace(to) ? to : 'moon'].name) + '! Everyone is coming along!', c: '#ffd24a' });
  },
  /* host: the rocket is coming down here: everyone else waits round it, on the ground */
  landed(x, y, z) {
    if (this.role !== 'host') return;
    const w = game.world;
    let i = 0;
    for (const l of this.links.values()) {
      const a = Math.PI * 0.6 + i * 0.9, sx = x + Math.cos(a) * 2.8, sz = z + Math.sin(a) * 2.8, top = w.topSolid(Math.floor(sx), Math.floor(sz));
      const at = (landNear(w, x, y, z, a, [2.8, 2.2, 3.6, 5]) || (top >= 0 ? [sx, top + 1, sz] : [x, y, z])).map(r2);   // (never over nothing, beside a sky island)
      if (l.player) { const r = l.player; r.tx = r.x = at[0]; r.ty = r.y = at[1]; r.tz = r.z = at[2]; }
      l.send({ t: 'tp', we: this.we, at, yaw: r2(Math.atan2(at[0] - x, at[2] - z)) });   // (facing the rocket)
      i++;
    }
  },
  /* host: the portal on the other side is ready: everyone steps out of it */
  arrived(p) {
    if (this.role !== 'host') return;
    const w = game.world, at = (s, dy) => w.getBlock(Math.floor(s[0]), Math.floor(s[1] + dy), Math.floor(s[2]));
    const safe = s => solidGround(at(s, -0.5)) && roomy(at(s, 0.1)) && roomy(at(s, 1.1));   // firm ground, and no lava or water to stand in
    let i = 0;
    for (const l of this.links.values()) {
      const side = [0, -0.7, 0.7][i % 3];
      let k = i < 3 ? 1 : 2, s = portalSpot(p, k, side);
      if (!safe(s)) { k = -k; s = portalSpot(p, k, side); }
      if (!safe(s)) { k = 0; s = portalSpot(p, 0, 0); }   // inside the portal always has the frame to stand on
      if (l.player) { const r = l.player; r.tx = r.x = s[0]; r.ty = r.y = s[1]; r.tz = r.z = s[2]; }
      l.send({ t: 'tp', we: this.we, at: s.map(r2), yaw: r2(portalYaw(p) + (k < 0 ? Math.PI : 0)) });   // facing away from the portal
      i++;
    }
  },
  /* host leaving (after saving): tell everyone, take each guest's last save for a moment, then close */
  stop(hcOver) {
    if (this.role !== 'host') { this.reset(); return; }
    this.broadcast({ t: 'closing', hc: hcOver ? 1 : 0 });
    const links = this.allLinks(), slot = hcOver ? null : game.slot;   // (a Hardcore world that is over keeps nothing)
    for (const l of links) {
      const r = l.player;
      l.h = { onMessage: (l2, m) => { if (r && slot && m.t === 'save') { const d = cleanGuestSave(m.d); if (d) patchSavedGuest(slot, r.id, Object.assign(d, { name: r.name })); } } };
    }
    this.links.clear(); this.newLinks.clear();
    this.reset();
    setTimeout(() => { for (const l of links) l.close('bye'); }, 1500);
  },
};
function drawRemotePlayers(game, s, t, cam) {
  for (const r of MP.remotes.values()) {
    if (!r.has || !r.alive || r.riding === 'rocket') continue;   // (inside a rocket nobody can be seen)
    effectSwirls(r.x, r.y, r.z, r.fxBits || 0, 1 / 60, 1);
    const dx = r.x - cam.x, dz = r.z - cam.z;
    if (dx * dx + dz * dz > R.fogEnd * R.fogEnd) continue;
    if (!boxInFrustum(R.planes, dx - 1, r.y - cam.y, dz - 1, dx + 1, r.y - cam.y + 2.2, dz + 1)) continue;
    if (r.inPlane) seatRemote(game, r);
    entityBegin(texSkins);
    gl.enable(gl.CULL_FACE);
    drawHumanoid(r, playerModelFor(r.fc ? 'falls_' + (r.fc - 1) : r.skin), r.held, s, t, cam);
  }
  entityBegin(texSkins);
}
/* someone flying a plane, or a passenger in one: drawn in their seat in the plane as this iPad sees it (where
   they say they are is a moment behind, and at a plane's speed that would be well behind it) */
function seatRemote(game, r) {
  let best = null, bd = 14 * 14;
  for (const e of game.entities) {
    if (!hasSeats(e) || e.removed) continue;
    const d = (e.x - r.tx) * (e.x - r.tx) + (e.z - r.tz) * (e.z - r.tz);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  [r.x, r.y, r.z] = seatPos(best, r.seat || 0);
  if (best.type !== 'train') r.bodyYaw = best.yaw;
}
/* write one guest's things into a saved world (used just after the host closed it) */
function patchSavedGuest(slot, id, d) {
  if (MP.guestSavesMap === slot) MP.guestSaves[id] = d;
  const key = saveKey(slot), raw = store.get(key);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (!data.players || typeof data.players !== 'object') data.players = {};
    data.players[id] = d;
    store.set(key, JSON.stringify(data));
  } catch (e) { /* leave the save as it was */ }
}
/* Play Together screen: Check Connection */
function runNetCheck() {
  const box = el('net-check'), btn = el('btn-net-check');
  if (btn.disabled) return;
  btn.disabled = true; box.hidden = false; box.textContent = 'Checking the connection. This takes about 10 seconds...';
  netCheck(r => {
    btn.disabled = false; box.textContent = '';
    const row = (ok, text) => box.appendChild(h('div', { class: ok ? 'ok' : 'bad' }, (ok ? '\u2713 ' : '\u2717 ') + text));
    for (const w of r.ways) row(w.ok, 'Matchmaking (' + w.name + '): ' + w.text);
    if (!r.webrtc) row(false, "This browser can't connect directly to another iPad");
    else {
      row(r.ice.srflx > 0, 'Internet path finder: ' + (r.ice.srflx > 0 ? 'OK' : 'no answer'));
      row(r.ice.relay > 0, 'Relay (for strict networks): ' + (r.ice.relay > 0 ? 'OK' : 'not available'));
    }
    const any = r.ways.some(w => w.ok);
    box.appendChild(h('p', { class: 'verdict' }, !r.webrtc ? "Playing together doesn't work in this browser." :
      !any ? "This iPad can't reach any matchmaking service. Check the Wi-Fi, and any website limits (like Screen Time's content restrictions)." :
      r.ice.srflx || r.ice.relay ? 'Playing together should work from this iPad.' : 'Matchmaking works. This network may block direct connections, so put both iPads on the same Wi-Fi.'));
  });
}
function showMsg(title, text) {
  el('msg-title').textContent = title;
  el('msg-text').textContent = text;
  showScreen('scr-msg');
}
