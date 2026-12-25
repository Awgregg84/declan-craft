/* ===================== Game ===================== */
const SETTINGS_KEY = 'declancraft:v1:settings';
const DEFAULT_SETTINGS = {
  renderDist: IS_TOUCH ? 4 : 6, fov: 70, sens: 100, volume: 80, music: true, difficulty: 1, keepInv: true,
  autoJump: IS_TOUCH, bobbing: !REDUCED_MOTION, clouds: true, quality: IS_TOUCH ? 0 : 1, touch: 0, animals: true,
};
function loadSettings() { try { return JSON.parse(store.get(SETTINGS_KEY) || '{}') || {}; } catch (e) { return {}; } }
const saveKey = map => 'declancraft:v1:world:' + map;
const damagedKey = map => 'declancraft:v1:damaged:' + map;   // (a saved world that could not be read, put aside)
const NO_STORE = "This browser won't let the game save, so your world will reset when you leave.";
const NO_ROOM = "There is no room left to save! What you do now will be gone when you leave. To make room, quit and start a new world in place of one you don't need.";
/* chunks where a saved player stands, sleeps or starts (a new village must not appear on top of them) */
function savedSpots(data) {
  const p = data.player || {}, xz = [[p.x, p.z], p.spawn && [p.spawn[0], p.spawn[2]], data.worldSpawn && [data.worldSpawn[0], data.worldSpawn[2]]];
  return xz.filter(q => q && isFinite(q[0]) && isFinite(q[1])).map(([x, z]) => [Math.floor(x / 16), Math.floor(z / 16)]);
}
function loadSaveMeta(map) {
  const s = store.get(saveKey(map));
  if (!s) return null;
  try { const d = JSON.parse(s); return { mode: d.mode, day: d.day, seed: d.seed, nether: d.dim === 'nether', moon: d.dim === 'moon', space: isSpace(d.dim) ? d.dim : null }; } catch (e) { return null; }
}
const touchTip = s => (game.touchOn ? s.replace('Press E to', 'Tap Bag to').replace('Press V to', 'Tap View to') : s);   // (an iPad has no keys)
const LOAD_TIPS = ['Punch a tree to collect wood.', 'Press E to open your inventory and turn logs into planks.', 'A crafting table lets you make tools.',
  'Torches keep monsters away at night.', 'Sleep in a bed to skip the night.', 'Creepers hiss before they explode. Run!', 'Cook food in a furnace to fill up more hunger.',
  'Sneak to stop yourself falling off edges.', 'In Creative, double-tap jump to fly.', 'Press V to see yourself from behind.', 'Diamonds hide deep underground near lava.',
  'Villagers trade emeralds for tools, food and more.', 'A Mason gives an emerald for 16 cobblestone.', 'Type /locate village to find the nearest village.', 'A little old stone tower has stairs inside that go down to a dungeon.', 'Type /locate dungeon to find the nearest dungeon.',
  'Play Together lets two iPads share one world.', 'An obsidian frame lit with flint and steel opens a portal to the Nether.',
  'Flint comes from breaking gravel. Add an iron ingot to make flint and steel.', 'Zombified piglins are peaceful unless you hit one.',
  'In the Nether, 1 block is 8 blocks back home.', 'Hold the place button with a bow to pull it back, then let go to shoot.',
  "Don't look an Enderman in the eyes!", "Hit a ghast's fireball to send it flying back.", 'A lever next to a dispenser makes it shoot.',
  'Party TNT is all fun and no damage.', 'Digging TNT bores a tunnel the way you are looking.', 'Tap a minecart on rails to ride it. Sneak to get out.',
  'Make a car from iron, glass and coal, then drive it with the joystick.', 'Make a character that looks like you, or anyone in your family.',
  'Armor makes monsters hurt less. A shield blocks hits from the front.', 'Bookshelves around an enchanting table make better enchantments.',
  'Fill a glass bottle at some water, then brew it into a potion.', 'When the fishing float dips under, tap quickly to reel in!',
  'A pufferfish puffs up when you get close. Watch out!', 'In a submarine you can breathe under water.', "You can't pick what's on the TV.",
  'In Hardcore you only get one life!', 'A coloring board can stand like an easel or hang on a wall.',
  'Four iron blocks in a T with a pumpkin on top make an iron golem.', 'Give a Snork a fish and it gives you a present.', 'Rain puts out fires, and zombies do not burn in it.',
  'Press Jump in the flying car to take off.', 'Wear a space helmet on the Moon: there is no air there!', 'On the Moon you can jump really high.',
  'The Spell button picks your wand\'s spell.', 'Expecto Patronum chases monsters away.', 'Sit under the Sorting Hat to find your Hogwarts house.',
  'A Book of Building Plans shows you where every block goes.', 'Put a security camera on a wall and watch it on a monitor.', 'Tap your robot to change what it does.',
  'A robot on guard zaps monsters.', 'Hit your robot to put it back in your bag.', 'Treasure Vaults have the best treasure of all.',
  'Fish bite sooner in the rain.', "Zombies don't burn in the rain, and endermen hate getting wet.", 'In cold places it snows instead of raining. Try /weather snow!',
  'Snorks love fish. Give one a fish and it gives you a present!', 'Running out of air? A Snork will share its air with you.',
  'A rocket takes everyone to the Moon. Tap it to get in, then tap again: 3, 2, 1, blast off!', 'On the Moon you can jump really high.',
  'There is no air on the Moon: keep your space helmet on!', 'The Moon is made of cheese. Well, some of it.', 'Put a flag up on the Moon!',
  'A magic wand knows six spells. Lumos lights up dark caves!', 'Expecto Patronum sends a silver stag to chase monsters away.'];
const DEATH_MSG = {
  fall: 'fell from a high place', lava: 'tried to swim in lava', drown: 'ran out of air', zombie: 'was caught by a Zombie',
  explosion: 'was blown up', cactus: 'hugged a cactus', starve: 'got too hungry', void: 'fell out of the world',
  piglin: 'was chased by a Zombified Piglin', magma: 'was squashed by a Magma Cube',
  arrow: 'was shot by an arrow', fireball: 'was hit by a fireball', enderman: 'annoyed an Enderman', ghast: 'was blown up by a Ghast',
  party: 'partied too hard', ice: 'froze solid', poison: 'was poisoned', magic: 'was hit by a potion', pufferfish: 'was stung by a pufferfish',
  golem: 'was flung by an Iron Golem', space: 'forgot to wear a space helmet',
};
const DIMS = ['over', 'nether', 'moon', 'mars', 'jupiter', 'uranus'];   // the Overworld (whichever map it is), the Nether, the Moon and the other planets (new ones go on the end)
const okDim = d => (DIMS.includes(d) ? d : 'over');

const game = {
  state: 'boot', world: null, player: new Player(), entities: [], mode: 'survival', mapId: null, seed: 0, slot: null, hardcore: false, hcOver: false, hcOut: [],
  settings: Object.assign({}, DEFAULT_SETTINGS, loadSettings()),
  input: { fwd: false, back: false, left: false, right: false, jump: false, sneak: false, sprint: false, mine: false, use: false, minePressed: false, usePressed: false, useOnce: false, joyX: 0, joyY: 0, joySprint: false, lookX: 0, lookY: 0 },
  view: 0, uiOpen: false, paused: false, pool: null, sky: null, t: 0, lastT: 0, hurtFlash: 0, hurtTilt: 0, shake: 0, stats: {}, day: 1,
  ui, gen: null, locked: false, dragLook: false, hideHud: false, debug: false, saveT: 0, spawnT: 0, debugT: 0, loadT: 0, sleeping: 0,
  lastJumpT: 0, lastFwdT: 0, touchOn: false, fov: 70, saveBad: '', saveWarnT: -1e9, titleYaw: 0, menuSpawn: [0, 80, 0], net: null, hostAfterLoad: false,
  // dimensions: the live world is this.dim ('over', 'nether' or 'moon'); the others wait here, saved as block changes
  dim: 'over', dims: { over: null, nether: null, moon: null, mars: null, jupiter: null, uranus: null }, portals: [], netherSpawn: null, arrival: null, overVB: [],
  moonSpawn: null, pSpawn: {}, rocketPad: null, prevDim: 'over', viewBefore: undefined,   // where you landed on the Moon, and where you took off from at home
  carry: [], guestItems: {}, awaitTp: 0,   // things that didn't fit in the inventory on the way through a portal; a guest waiting for the host's way out

  giveItem(id, n, ex) { return this.player.give(id, n, ex); },
  applySettings() {
    const S = this.settings;
    store.set(SETTINGS_KEY, JSON.stringify(S));
    setVolume(S.volume / 100);
    setMusic(S.music);
    R.scale = S.quality ? 2 : 1;
    this.touchOn = S.touch === 1 || (S.touch === 0 && (IS_TOUCH || this.sawTouch));
    const few = !this.touchOn && (IS_TOUCH || !!this.sawTouch);   // (switched off, but there may be no keyboard: Bag and Pause stay, or there would be no way back to Settings)
    el('touch').hidden = !this.touchOn && !few;
    el('touch').classList.toggle('few', few);
    el('hud').classList.toggle('touch', this.touchOn);
    el('hud').classList.toggle('topbtns', this.touchOn || few);   // (there are buttons at the top right)
    if (this.touchOn) el('click-hint').hidden = true;
  },
  setMode(m) {
    if (this.hardcore) m = 'survival';   // Hardcore stays in Survival
    this.mode = m;
    if (m === 'survival') this.player.flying = false;
    el('btn-mode').textContent = 'Game Mode: ' + (m === 'creative' ? 'Creative' : 'Survival');
    el('btn-mode').hidden = this.hardcore;
    el('tb-fly').hidden = m !== 'creative';
    for (const e of this.entities) if (e.mob && MOB_DEFS[e.type].hostile) e.fuse = 0;
    ui.hearts = ui.food = ui.armor = -2;
  },

  /* ---- pointer lock ---- */
  requestPointer() {
    if (this.touchOn || this.state !== 'playing' || this.uiOpen) return;
    if (!glCanvas.requestPointerLock) { this.useDragLook(); return; }
    try {
      const r = glCanvas.requestPointerLock();
      if (r && r.catch) r.catch(() => this.useDragLook());
    } catch (e) { this.useDragLook(); }
  },
  useDragLook() {
    if (this.dragLook) return;
    this.dragLook = true;
    el('click-hint').hidden = true; setTimeout(() => { el('click-hint').hidden = true; }, 0);   // (whoever asked for the mouse puts the hint up right after this)
    toast('Drag with the mouse to look around. Click without dragging to break, right-click to place.', 5);
  },
  releasePointer() { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); },

  /* ---- screens ---- */
  toggleInventory() { if (this.state !== 'playing' || this.paused) return; if (this.uiOpen) this.closeUI(); else openInv('inv'); },
  openScreen(kind, tile) { if (kind === 'craft') openInv('craft'); else openInv(kind, tile); },
  closeUI() {
    if (!this.uiOpen) return;
    if (ui.screen === 'scr-book') { closeBook(null); return; }
    if (ui.screen === 'scr-plans') { closePlans(); return; }
    if (ui.screen === 'scr-sign') { closeSign(); return; }
    if (ui.screen === 'scr-board') { closeBoard(); return; }
    if (ui.screen === 'scr-falls') return;   // (pick who you are first)
    closeInv();
    showScreen(null);
    this.releaseKeys();
    if (!this.touchOn && !this.dragLook) { this.requestPointer(); el('click-hint').hidden = !!document.pointerLockElement; }
  },
  pause() {
    if (this.state !== 'playing' || this.paused) return;
    if (this.uiOpen) { if (ui.screen === 'scr-book') closeBook(null); else if (ui.screen === 'scr-sign') closeSign(); else if (ui.screen === 'scr-board') closeBoard(); else if (ui.screen !== 'scr-plans' && ui.screen !== 'scr-falls') closeInv(); }
    this.uiOpen = false;
    this.paused = true;
    this.releaseKeys(); this.player.drawT = 0;   // (a half-drawn bow is let down: it must not fire by itself afterwards)
    this.releasePointer();
    el('click-hint').hidden = true;
    const s = this.stats;
    el('pause-stats').textContent = 'Day ' + this.day + ' - blocks mined ' + (s.mined || 0) + ', placed ' + (s.placed || 0) + ', crafted ' + (s.crafted || 0);
    showScreen('scr-pause');
    el('pause-save').hidden = true;
    this.save();
  },
  resume() {
    if (!this.paused) return;
    this.paused = false;
    showScreen(null);
    if (!this.touchOn && !this.dragLook) { this.requestPointer(); el('click-hint').hidden = false; }
  },
  releaseKeys() { const i = this.input; i.fwd = i.back = i.left = i.right = i.jump = i.sneak = i.sprint = i.mine = i.use = false; i.lookX = i.lookY = 0; },
  cycleView() { this.view = (this.view + 1) % 3; toast(['First person', 'Behind ' + playerName(), 'Facing ' + playerName()][this.view], 1.2); },
  onJumpPress() {
    if (this.player.riding) return;   // (Jump makes a flying car or a broom go up)
    const t = nowS();
    if (this.mode === 'creative' && t - this.lastJumpT < 0.3) { this.player.flying = !this.player.flying; this.lastJumpT = 0; }
    else this.lastJumpT = t;
  },

  /* ---- world lifecycle ---- */
  startMenuWorld() {
    if (this.world) this.world.destroy();
    this.pool.cancelAll();
    const seed = hashString('declan-title');
    this.world = new World('valley', seed);
    this.world.time = 0.06;
    this.menuSpawn = this.gen.spawnPoint('valley', seed);
    this.entities = []; PARTICLES.length = 0;
    wxLoad(null); setPlan(null);
    this.state = 'title';
  },
  startWorld(slot, mode, fresh) {
    initAudio();
    const S = SLOTS[slot] || SLOTS.valley, mapId = S.map;
    this.hostAfterLoad = !!ui.hostMode; ui.hostMode = false;
    if (fresh) store.del(saveKey(slot));
    let data = null;
    const raw = store.get(saveKey(slot));
    if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
    if (raw && !(data && typeof data === 'object' && data.player)) {   // it can't be read: a new world starts, but the old one is moved aside and not written over
      data = null;
      store.del(saveKey(slot));
      store.set(damagedKey(slot), raw);
    }
    this.slot = slot; this.hardcore = !!S.hardcore; this.hcOver = false;
    this.hcOut = data && Array.isArray(data.out) ? data.out.filter(s => typeof s === 'string').slice(0, 50) : [];
    this.mapId = mapId;
    this.seed = data ? data.seed : ((Math.random() * 2147483647) | 0);
    this.dim = okDim(data && data.dim);
    this.dims = { over: data ? data.world || null : null, nether: data ? data.nether || null : null };
    for (const d of SPACE_DIMS) this.dims[d] = data ? data[d] || null : null;
    const xyz = a => (Array.isArray(a) && a.length === 3 && a.every(n => typeof n === 'number' && isFinite(n)) ? a : null);
    this.moonSpawn = data ? xyz(data.moonSpawn) : null;
    this.pSpawn = {}; for (const d of SPACE_DIMS) if (d !== 'moon' && data && data.planetSpawn && xyz(data.planetSpawn[d])) this.pSpawn[d] = data.planetSpawn[d];
    this.rocketPad = data && Array.isArray(data.rocketPad) && data.rocketPad.length === 2 && data.rocketPad.every(n => typeof n === 'number' && isFinite(n)) ? data.rocketPad : null;
    this.prevDim = 'over'; this.viewBefore = undefined;
    this.portals = data && Array.isArray(data.portals) ? data.portals.filter(okPortal).slice(-64) : [];
    this.netherSpawn = data && Array.isArray(data.netherSpawn) && data.netherSpawn.length === 3 ? data.netherSpawn : null;
    this.arrival = null; this.carry = []; this.awaitTp = 0; this.robotsAlong = null;
    // worlds saved before villages existed: no village may appear where anything was already changed
    const built = data ? Object.keys((data.world && data.world.edits) || {}).map(k => k.split(',').map(Number)).concat(savedSpots(data)) : [];
    this.overVB = !data ? [] : data.villages && Array.isArray(data.villages.blocked) ? data.villages.blocked.slice() : this.gen.villagesTouching(mapId, this.seed, built);
    if (data && !data.dungeons) this.overVB = this.overVB.concat(this.gen.dungeonsTouching(mapId, this.seed, built));   // (worlds from before there were dungeons: none where anything was built)
    if (data && !data.stores) this.overVB = this.overVB.concat(this.gen.storesTouching(mapId, this.seed, built));   // (and none of the stores)
    if (data && mapId === 'marsworld' && !data.mars2) this.overVB = this.overVB.concat(this.gen.marsTouching(this.seed, built));   // (a Mars world from before the base, the ruins, the ball field and Dune Dash: none where anything was built)
    if (data && !data.carnival) this.overVB = this.overVB.concat(this.gen.carnivalTouching(mapId, this.seed, built));   // (a world from before the carnival: it goes where nothing was built)
    this.makeWorld();
    wxLoad(data && data.weather);
    const pd = data && data.plan;   // (a plan you were building)
    setPlan(pd && PLANS.some(p => p.key === pd.key) && [pd.x, pd.y, pd.z].every(n => typeof n === 'number' && isFinite(n)) ? { key: pd.key, x: pd.x | 0, y: pd.y | 0, z: pd.z | 0, rot: pd.rot & 3, dim: okDim(pd.dim) } : null);
    const pl = this.player = new Player();
    this.stats = data && data.stats ? data.stats : {};
    this.day = data ? data.day || 1 : 1;
    this.setMode(data ? data.mode : (mode || 'survival'));
    MP.guestSaves = data && data.players && typeof data.players === 'object' ? data.players : {}; MP.guestSavesMap = slot;
    if (data) {
      this.world.time = data.time || 0.02;
      this.world.clock = data.clock || 0;
      const p = data.player;
      Object.assign(pl, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, health: p.health, food: p.food, air: p.air || 10, sel: p.sel || 0, spawn: p.spawn || null, flying: !!p.flying });
      setXp(pl, +p.xp || 0);
      if (p.enchSeed) pl.enchSeed = p.enchSeed | 0;
      loadEffects(pl, p.effects);
      pl.inv = (p.inv || []).slice(0, INV_SIZE);
      while (pl.inv.length < INV_SIZE) pl.inv.push(null);
      this.worldSpawn = data.worldSpawn || this.gen.spawnPoint(mapId, this.seed);
      if (mapId === 'life' && this.worldSpawn[0] === 0.5 && this.worldSpawn[2] === -0.5 && this.worldSpawn[1] > 70) this.worldSpawn = this.gen.spawnPoint(mapId, this.seed);   // (worlds made earlier began on the roof of the house)
      this.fresh = false;
    } else {
      this.worldSpawn = this.gen.spawnPoint(mapId, this.seed);
      [pl.x, pl.y, pl.z] = this.worldSpawn;
      pl.yaw = Math.PI * 0.75;
      this.world.time = 0.02;
      this.fresh = true;
    }
    this.beginLoading('Building ' + MAPS[mapId].name);
  },
  /* the live world for this.dim, with its saved changes */
  makeWorld(remote) {
    if (this.world) this.world.destroy();
    this.pool.cancelAll();
    this.entities = []; PARTICLES.length = 0;
    CARN.key = CARN.seat = CARN.game = null;   // (nor does a ride or a game at the carnival go on: you were put down beside it)
    this.qm = null;   // (a Quidditch match stays behind with its players: the next one starts fresh)
    const w = this.world = new World(this.dim === 'over' ? this.mapId : this.dim, this.seed);
    w.remote = !!remote;
    if (this.dim === 'over') w.villageBlock = this.overVB;
    w.load(this.dims[this.dim]);
    if (!remote && this.dims[this.dim]) { loadVehicles(this, this.dims[this.dim].vehicles); loadRobots(this, this.dims[this.dim].robots); loadGolems(this, this.dims[this.dim].golems); loadItems(this, this.dims[this.dim].items); }
    this.dims[this.dim] = null;   // the live world holds them now
    wxNewWorld();
    this.wireWorld();
    return w;
  },
  addPortal(rec) {
    this.portals = this.portals.filter(p => !(p.d === rec.d && p.x === rec.x && p.y === rec.y && p.z === rec.z));
    this.portals.push(rec);
    if (this.portals.length > 64) this.portals.shift();
  },
  /* leaving this world: close any open screen first (a chest sends its last changes here), and
     whatever doesn't fit back in the inventory comes along instead of being left on the ground */
  closeForTravel() {
    this.closeTalks();
    this.closeWriting();
    if (this.player.riding) dismountVehicle(this);
    if (this.player.bobber) { this.player.bobber.removed = true; this.player.bobber = null; }   // (a fishing line doesn't come along)
    if (this.chatOpen) this.hideChat();
    if (!ui.inv) { this.uiOpen = false; return; }
    const n = this.entities.length;
    closeInv(); this.uiOpen = false;
    for (const e of this.entities.slice(n)) if (e.type === 'item' && !e.removed) { this.carry.push(cloneStack(e)); e.removed = true; }
  },
  /* standing in a portal for a moment takes you through it */
  checkPortal(dt) {
    const pl = this.player, w = this.world;
    const inside = [0.2, 1.2].some(h => w.getBlock(Math.floor(pl.x), Math.floor(pl.y + h), Math.floor(pl.z)) === B.NETHER_PORTAL);
    const need = this.mode === 'creative' ? 1 : 2.5;
    if (inside && !pl.portalLock) {
      if (pl.portalT === 0) sfx('portalNear', pl.x, pl.y + 1, pl.z);
      pl.portalT += dt;
      if (pl.portalT >= need) { pl.portalT = 0; pl.portalLock = true; this.usePortal(); }
    } else {
      if (!inside) pl.portalLock = false;
      pl.portalT = Math.max(0, pl.portalT - dt * 2);
    }
    const fx = el('fx-portal'), op = clamp(pl.portalT / need, 0, 1) * 0.85;
    if (fx.style.opacity !== String(op)) fx.style.opacity = op;
  },
  usePortal() {
    const pl = this.player, x = Math.floor(pl.x), y = Math.floor(pl.y + 0.2), z = Math.floor(pl.z);
    if (MP.role === 'guest') { MP.send({ t: 'portal', x, y, z, we: MP.we }); return; }   // the host takes everyone through
    this.travel(x, y, z);
  },
  /* go to the other dimension: 8 blocks here are 1 block in the Nether */
  travel(px, py, pz, who) {
    const from = this.dim, to = from === 'nether' ? 'over' : 'nether', sc = to === 'nether' ? 1 / 8 : 8;
    const tx = Math.floor((px + 0.5) * sc), tz = Math.floor((pz + 0.5) * sc), ty = to === 'nether' ? clamp(py, 34, 100) : py;
    let best = null, bd = Infinity;
    for (const p of this.portals) if (p.d === to) { const d = Math.hypot(p.x - tx, p.z - tz); if (d < (to === 'nether' ? 16 : 128) && d < bd) { bd = d; best = p; } }
    this.closeForTravel();
    this.world.tickPortals();   // a frame broken just now still takes its portal with it
    const src = findPortalFrame(this.world, px, py, pz);
    if (src) this.addPortal(Object.assign({ d: from }, src));   // so the trip back comes out here
    this.save();   // closing the app on the way loses nothing
    if (MP.role === 'host') MP.flush();   // changes in the world being left go out first
    const time = this.world.time, clock = this.world.clock;
    this.robotsAlong = takeRobots(this);
    this.dims[from] = this.world.serialize();
    this.dims[from].vehicles = saveVehicles(this); this.dims[from].robots = saveRobots(this); this.dims[from].golems = saveGolems(this); this.dims[from].items = saveItems(this);
    this.prevDim = from; this.dim = to;
    this.makeWorld();
    this.world.time = time; this.world.clock = clock;
    const pl = this.player;
    [pl.x, pl.y, pl.z] = best ? portalSpot(best, 0) : [tx + 0.5, to === 'nether' ? ty : 72, tz + 0.5];
    pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0; pl.portalT = 0; pl.portalLock = true;
    this.arrival = { tx, ty, tz, portal: best };
    if (MP.role) MP.hookWorld();
    if (MP.role === 'host') MP.dimChanged(who);
    sfx('portalTravel');
    this.beginLoading(this.travelTitle());
  },
  travelTitle() { return this.dim === 'nether' ? 'Entering the Nether' : isSpace(this.dim) ? 'Flying to ' + PLANETS[this.dim].name : 'Back to ' + MAPS[this.mapId].name; },
  spaceSpawn(d) { return d === 'moon' ? this.moonSpawn : this.pSpawn[d] || null; },
  setSpaceSpawn(d, at) { if (d === 'moon') this.moonSpawn = at; else if (isSpace(d)) this.pSpawn[d] = at; },
  /* a rocket blasted off: everyone goes to the Moon (or home from it). It comes along, and lands with them. */
  rocketTravel(who, rocket, dest) {
    const from = this.dim, to = isSpace(from) ? 'over' : isSpace(dest) ? dest : 'moon', pl = this.player;   // (from home: to the planet picked; from a planet: home)
    const x = Math.floor(rocket ? rocket.x : pl.x), z = Math.floor(rocket ? rocket.z : pl.z);
    if (from === 'over') this.rocketPad = [x, z];   // (the way home comes down here)
    const [tx, tz] = to === 'over' && this.rocketPad ? this.rocketPad : this.gen.planetLanding(to, this.seed, x, z);
    const ride = !!(rocket && rocket.rider === 'me');
    if (rocket) {   // in the save made on the way, it is still standing where it took off (and its rider steps out beside it)
      const gy = rocket.padY !== undefined ? rocket.padY : groundUnder(this.world, rocket.x, rocket.y, rocket.z);
      if (gy >= 0) { rocket.y = gy; rocket.vy = 0; }
      rocket.launchT = 0; rocket.lifted = false;
    }
    this.closeForTravel();
    this.save();   // (closing the app on the way loses nothing: you are beside your rocket, ready to go again)
    if (rocket) rocket.removed = true;
    if (MP.role === 'host') MP.flush();
    const time = this.world.time, clock = this.world.clock;
    this.robotsAlong = takeRobots(this);
    this.dims[from] = this.world.serialize();
    this.dims[from].vehicles = saveVehicles(this); this.dims[from].robots = saveRobots(this); this.dims[from].golems = saveGolems(this); this.dims[from].items = saveItems(this);
    this.prevDim = from; this.dim = to;
    this.makeWorld();
    this.world.time = time; this.world.clock = clock;
    Object.assign(pl, { x: tx + 0.5, y: WH - 8, z: tz + 0.5, vx: 0, vy: 0, vz: 0, fallDist: 0 });
    this.arrival = { rocket: true, tx, tz, ride };
    if (MP.role) MP.hookWorld();
    if (MP.role === 'host') MP.dimChanged(who);
    this.beginLoading(this.travelTitle());
  },
  /* after the other side has loaded: use the linked portal, or build one */
  arrive() {
    const a = this.arrival, w = this.world, pl = this.player;
    this.arrival = null;
    if (a.rocket) {   // the rocket comes down out of the sky (with you in it, if you were) and everyone else waits beside the landing spot
      const top = w.topSolid(a.tx, a.tz), gy = (top >= 0 ? top : 60) + 1, r = spawnVehicle(this, 'rocket', a.tx + 0.5, gy + 24, a.tz + 0.5, pl.yaw);
      r.landing = true; r.vy = -14;
      const st = w.topSolid(a.tx + 2, a.tz), spot = landNear(w, a.tx + 0.5, gy, a.tz + 0.5, 0, [2, 2.8, 3.6, 5]) || (st >= 0 ? [a.tx + 2.5, st + 1, a.tz + 0.5] : [a.tx + 0.5, gy, a.tz + 0.5]);
      if (a.ride) { this.viewBefore = this.viewBefore === undefined ? 0 : this.viewBefore; boardVehicle(this, r); this.view = 1; }
      else { [pl.x, pl.y, pl.z] = spot; pl.yaw = pl.bodyYaw = Math.PI / 2; pl.pitch = 0.3; }
      if (isSpace(this.dim)) this.setSpaceSpawn(this.dim, spot.slice());
      if (MP.role === 'host') MP.landed(a.tx + 0.5, gy, a.tz + 0.5);
      return true;
    }
    let p = a.portal && portalIntact(w, a.portal) ? a.portal : null;
    if (!p && a.portal) {
      this.portals = this.portals.filter(q => q !== a.portal);
      this.arrival = { tx: a.tx, ty: a.ty, tz: a.tz, portal: null };   // that portal is gone: make a new one where it belongs
      [pl.x, pl.y, pl.z] = [a.tx + 0.5, this.dim === 'nether' ? a.ty : 72, a.tz + 0.5];
      this.beginLoading(this.travelTitle());
      return false;
    }
    if (!p) { p = buildPortal(w, findPortalSpot(w, a.tx, a.ty, a.tz, this.dim === 'nether'), this.dim); this.addPortal(p); }
    [pl.x, pl.y, pl.z] = portalSpot(p, 0);
    pl.yaw = pl.bodyYaw = portalYaw(p); pl.pitch = 0;
    pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0; pl.portalLock = true; pl.portalT = 0;
    if (this.dim === 'nether') {
      this.netherSpawn = [pl.x, pl.y, pl.z];
      if (!this.stats.nether) { this.stats.nether = 1; chat('Welcome to the Nether! Watch out for lava. Walk back into the portal to go home.', '#ff9966'); }
    }
    if (MP.role === 'host') MP.arrived(p);
    return true;
  },
  /* guest: build the host's world from its seed and changes */
  startGuestWorld(m) {
    initAudio();
    this.mapId = MAPS[m.map] ? m.map : 'valley';
    this.slot = null; this.hardcore = !!m.hc; this.hcOver = false;
    this.seed = m.seed;
    this.overVB = m.vb;
    this.dim = okDim(m.dim);
    this.dims = { over: null, nether: null, moon: null, mars: null, jupiter: null, uranus: null };
    this.dims[this.dim] = { edits: m.edits, tiles: m.td };
    this.guestItems = {}; this.portals = []; this.arrival = null; this.carry = []; this.robotsAlong = null;
    this.moonSpawn = null; this.pSpawn = {}; if (isSpace(this.dim) && okXYZ(m.ms)) this.setSpaceSpawn(this.dim, m.ms.slice()); this.rocketPad = null; this.prevDim = 'over'; this.viewBefore = undefined;
    this.awaitTp = m.tpWait ? performance.now() : 0;   // the host is on the way through a portal: wait to be shown where to come out
    this.netherSpawn = m.ns;
    this.makeWorld(true);
    this.world.time = m.time; this.world.clock = m.clock;
    wxLoad(null); wxSetBits(m.wx); setPlan(null);
    const pl = this.player = new Player();
    this.stats = {}; this.day = m.day; this.hostAfterLoad = false;
    if (m.you && m.you.kit) this.stats.hogKit = 1;   // (already given a wand and a broom at Hogwarts here)
    if (m.you) { this.stats.fc = m.you.fc | 0; this.stats.myst = m.you.myst | 0; this.stats.seen = m.you.seen | 0; this.stats.ghosts = m.you.gh | 0; this.stats.ghKit = m.you.gk | 0; if (m.you.lb) { this.stats.born = m.you.lb; this.stats.lifeSeen = m.you.ls | 0; } this.stats.ruins = m.you.ru | 0; this.stats.quests = m.you.qn | 0; this.stats.tickets = m.you.tk | 0; try { this.stats.quest = questBack(m.you.q); } catch (e) { this.stats.quest = null; } if (Array.isArray(m.you.rb)) { this.stats.raceBest = {}; m.you.rb.forEach((v, i) => { if (v > 0) this.stats.raceBest[i] = v; }); } }   // (in Declan Falls: who you are, and what you have found)
    if (m.you) { if (m.you.hs) this.stats.house = m.you.hs - 1; this.stats.martians = m.you.mt | 0; this.stats.eggGift = m.you.eg | 0; }   // (their Hogwarts house, and presents from Martians)
    this.worldSpawn = m.spawn && m.spawn.length === 3 ? m.spawn.slice() : this.gen.spawnPoint(this.mapId, this.seed);
    if (m.you && m.you.ws) { this.worldSpawn = m.you.ws.slice(); this.stats.ownSpawn = m.you.ws; }
    const you = m.you;
    this.setMode(you ? you.mode : m.mode);
    if (you) {
      Object.assign(pl, { x: you.x, y: you.y, z: you.z, yaw: you.yaw, pitch: you.pitch, health: you.health, food: you.food, air: you.air, sel: you.sel, spawn: you.spawn, flying: you.flying });
      setXp(pl, you.xp || 0);
      if (you.enchSeed) pl.enchSeed = you.enchSeed;
      loadEffects(pl, you.effects);
      pl.inv = you.inv.slice(0, INV_SIZE);
    } else if (m.at) { [pl.x, pl.y, pl.z] = m.at; }
    else [pl.x, pl.y, pl.z] = this.worldSpawn;
    this.fresh = false;
    this.beginLoading('Joining ' + MP.hostName + "'s world");
  },
  /* guest: the host went through a portal, so we all did */
  guestDim(m) {
    this.prevDim = this.dim; this.dim = okDim(m.dim);
    this.dims = { over: null, nether: null, moon: null, mars: null, jupiter: null, uranus: null };
    this.dims[this.dim] = { edits: m.edits, tiles: m.td };
    const time = this.world.time;
    this.closeForTravel();
    this.guestItems[this.prevDim] = saveItems(this);   // (what lies on the ground here is only known here: it waits until we are back)
    this.makeWorld(true);
    loadItems(this, this.guestItems[this.dim]); this.guestItems[this.dim] = null;
    MP.hookWorld();   // this device's changes in the new world go to the host
    this.world.time = isFinite(+m.time) ? +m.time : time; this.world.clock = +m.clock || 0;
    const pl = this.player;
    [pl.x, pl.y, pl.z] = m.at;
    pl.vx = pl.vy = pl.vz = 0; pl.fallDist = 0; pl.portalT = 0; pl.portalLock = true;
    if (this.state === 'dead' && !this.hardcore) { pl.alive = true; pl.health = 20; }
    if (m.ns) this.netherSpawn = m.ns.slice();
    if (m.ms) this.setSpaceSpawn(this.dim, m.ms.slice());
    this.awaitTp = performance.now();   // m.at is only a first guess: the host says where to step out once it is there
    sfx('portalTravel');
    this.beginLoading(this.travelTitle());
  },
  beginLoading(title) {
    const pl = this.player;
    pl.bodyYaw = pl.yaw;
    this.view = 0; this.paused = false; this.uiOpen = false;
    ui.dirty = true; ui.hearts = ui.food = ui.air = ui.armor = -2;
    this.state = 'loading';
    this.loadT = 0; this.loadBest = 0; this.loadStill = 0;
    el('btn-load-back').hidden = true;
    el('fx-portal').style.opacity = 0;
    el('load-title').textContent = title;
    el('load-tip').textContent = 'Tip: ' + touchTip(LOAD_TIPS[randInt(0, LOAD_TIPS.length - 1)]);
    showScreen('scr-loading');
    el('hud').hidden = true;
  },
  wireWorld() {
    const w = this.world;
    // (w.byHand: true while this player is digging, or the guest whose digging is being done here: things fall for them)
    w.onBreak = (x, y, z, id) => { const by = w.byHand; if (!by || (by === true ? this : by).mode === 'survival') for (const [d, n] of blockDrops(id, 0)) { if (by === true) dropItem(this, x + 0.5, y + 0.3, z + 0.5, d, n); else if (by) MP.sendDrops(by, [dropEntry(d, n)], x + 0.5, y + 0.3, z + 0.5); else dropForNearest(this, x + 0.5, y + 0.3, z + 0.5, d, n, null, true); } blockParticles(x, y, z, id, 6, true); };
    w.onFall = (x, y, z, id) => { const e = new Entity('falling', x + 0.5, y, z + 0.5); e.id = id; e.w = 0.49; e.h = 0.98; this.entities.push(e); };
    w.onDrop = (x, y, z, st) => { if (w.byHand === true) dropItem(this, x, y, z, st.id, st.count, true, st); else if (w.byHand) MP.sendDrops(w.byHand, [dropEntry(st.id, st.count, st)], x, y, z); else dropForNearest(this, x, y, z, st.id, st.count, st); };
    w.onSound = (n, x, y, z) => sfx(n, x, y, z);
    w.onTileGone = t => { if (ui.inv && ui.inv.tile === t) this.closeUI(); };   // its things just fell out: shut its screen
  },
  finishLoading() {
    const pl = this.player, w = this.world;
    if (this.awaitTp) {   // a guest: the host is still finding the way out of the portal
      const wait = 'Waiting for ' + MP.hostName + ' to come through...';
      if (performance.now() - this.awaitTp < 60000) { if (el('load-tip').textContent !== wait) el('load-tip').textContent = wait; return; }
      this.awaitTp = 0;
      const h = MP.remotes.get('host');
      if (h && h.lastState) { [pl.x, pl.y, pl.z] = [h.tx, h.ty + 0.05, h.tz]; return; }   // no word, but the host is here: go to them
    }
    const came = !!this.arrival;
    if (this.arrival && !this.arrive()) return;   // still on the way to where a new portal goes
    if (this.fresh) {
      this.fresh = false;
      const x = Math.floor(pl.x), z = Math.floor(pl.z);
      let y = w.topSolid(x, z);
      if (y < 0) y = 80;
      pl.y = y + 1.01;
      this.worldSpawn = [pl.x, pl.y, pl.z];
      // face an open view; when a village is near, the open view closest to it
      const v = this.gen.findVillage(this.mapId, this.seed, pl.x, pl.z, w.villageBlock);
      const vd = v ? Math.hypot(v[0] - pl.x, v[2] - pl.z) : Infinity, vyaw = vd < 130 ? Math.atan2(-(v[0] - pl.x), -(v[2] - pl.z)) : null;
      const off = a => Math.abs(((a - vyaw + Math.PI) % TAU + TAU) % TAU - Math.PI);
      let best = -1e9;
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * TAU, dx = -Math.sin(a), dz = -Math.cos(a);
        const hit = raycast(w, pl.x, pl.y + 1.6, pl.z, dx, -0.08, dz, 24);
        let d = hit ? hit.t : 24;
        if (vyaw !== null) d = Math.min(d, 16) - off(a) * 5;
        if (d > best) { best = d; pl.yaw = a; }
      }
      pl.pitch = -0.1;
      if (vyaw !== null && off(pl.yaw) < 0.3) pl.pitch = clamp(Math.atan2(v[1] + 2 - (pl.y + 1.6), vd), -0.15, 0.2);
      if (this.mapId === 'hogwarts' || this.mapId === 'ghost') { pl.yaw = 0; pl.pitch = 0.15; }
      if (this.mapId === 'marsworld') { pl.yaw = 0.35; pl.pitch = 0.05; }   // (facing the Martians' village)   // (facing the Great Hall, or the firehouse)
      pl.bodyYaw = pl.yaw;
      if (this.mapId === 'hogwarts' || this.mapId === 'falls' || this.mapId === 'ghost' || this.mapId === 'life' || this.mapId === 'marsworld') { /* (the welcome comes below) */ }
      else if (this.mode === 'survival') chat('Welcome to ' + MAPS[this.mapId].name + '! Punch a tree to get started.', '#ffff55');
      else chat('Creative mode: every block is in your inventory (' + (this.touchOn ? 'tap Bag' : 'E') + '). Double-tap jump to fly.', '#ffff55');
      if (vyaw !== null) {
        const rel = ((vyaw - pl.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;   // turning left makes yaw bigger
        const where = Math.abs(rel) < 0.8 ? 'ahead' : Math.abs(rel) > 2.3 ? 'behind you' : rel > 0 ? 'to your left' : 'to your right';
        chat('There is a village ' + Math.round(vd) + ' blocks ' + where + '. Villagers trade for emeralds!', '#55ff55');
      }
      this.save();
    }
    this.state = 'playing';
    showScreen(null);
    el('hud').hidden = this.hideHud;
    el('click-hint').hidden = this.touchOn || this.dragLook;
    ui.dirty = true;
    for (const c of this.carry.splice(0)) dropItem(this, pl.x, pl.y + 0.5, pl.z, c.id, c.count, false, c);
    if (this.robotsAlong) { if (MP.role !== 'guest') bringRobots(this, this.robotsAlong); this.robotsAlong = null; }   // (robots that came along with you)
    if (isSpace(this.dim)) spaceArrival(this);
    else if (atMars()) spaceHelmet(this);
    if (atHogwarts()) hogwartsWelcome(this);
    if (atFalls()) fallsWelcome(this);
    if (atGhost()) ghostWelcome(this);
    if (atLife()) lifeWelcome(this);
    if (atMars()) marsWelcome(this);
    if (came) this.save();
    if (this.hostAfterLoad) { this.hostAfterLoad = false; MP.startHosting(); }
    MP.updateUI();
  },
  /* disconnected: the connection code already cleaned up; just go back to the title */
  quitToTitle(disconnected) {
    let lost = false;
    if (MP.role === 'guest') MP.leave();
    else if (!disconnected) { lost = this.save() === false; if (MP.role) MP.stop(); }
    this.closeTalks();
    this.sleeping = 0; el('fx-fade').style.opacity = 0;   // (leaving just after getting into bed: the title is not dark)
    if (this.uiOpen) closeInv();
    if (this.chatOpen) this.hideChat();
    this.paused = false; this.uiOpen = false;
    this.releasePointer();
    el('hud').hidden = true; el('click-hint').hidden = true;
    this.startMenuWorld();
    el('splash').textContent = SPLASHES[randInt(0, SPLASHES.length - 1)];
    showScreen('scr-title');
    if (lost) showMsg('Your world was not saved', this.saveBad === NO_ROOM ? "There is no room left for saved worlds, so what you did since the last save is gone. To make room, choose a world you don't need any more and start a new one in its place." : "This browser won't let the game save, so this world could not be kept.");
  },
  /* true: saved. false: it could not be (the player is told, again and again until it works) */
  save() {
    if (!this.world || this.world.remote) { if (MP.role === 'guest') MP.sendSave(); return; }
    if (this.state === 'title' || this.state === 'boot' || this.state === 'loading' || !this.mapId || !this.slot || this.hcOver) return;   // (a Hardcore world that is over is gone)
    const pl = this.player, at = restPos(pl);   // (someone in a car is saved standing beside it)
    const data = {
      v: 1, map: this.mapId, seed: this.seed, mode: this.mode, time: this.world.time, day: this.day, clock: this.world.clock,
      worldSpawn: this.worldSpawn, stats: this.stats,
      player: { x: at[0], y: at[1], z: at[2], yaw: pl.yaw, pitch: pl.pitch, health: pl.alive ? pl.health : 20, food: pl.alive ? pl.food : 20, air: pl.air, inv: pl.inv, sel: pl.sel, spawn: pl.spawn, flying: pl.flying, xp: pl.xp || 0, enchSeed: pl.enchSeed, effects: pl.alive ? saveEffects(pl) : {} },
      villages: { v: 1, blocked: this.overVB }, dungeons: 1, stores: 1, mars2: 1, carnival: 1, players: MP.guestSaves,
      dim: this.dim, portals: this.portals, netherSpawn: this.netherSpawn, weather: wxSave(), moonSpawn: this.moonSpawn, planetSpawn: this.pSpawn, rocketPad: this.rocketPad, plan: PLAN.cur,
    };
    if (this.hardcore) { data.hardcore = true; data.out = this.hcOut; }
    const cur = this.world.serialize();
    cur.vehicles = saveVehicles(this); cur.robots = saveRobots(this); cur.golems = saveGolems(this);
    cur.items = saveItems(this).concat(this.carry.map(c => Object.assign(cloneStack(c), { x: r2(at[0]), y: r2(at[1] + 0.5), z: r2(at[2]) })));   // (and what is being carried through a portal)
    const all = Object.assign({}, this.dims, { [this.dim]: cur });   // (the live world, and the others as they were left)
    data.world = all.over || { edits: {}, tiles: {} };
    if (all.nether) data.nether = all.nether;
    for (const d of SPACE_DIMS) if (all[d]) data[d] = all[d];
    if (!pl.alive) { const sp = this.spawnPos(); data.player.x = sp[0]; data.player.y = sp[1]; data.player.z = sp[2]; }
    const text = JSON.stringify(data);
    let ok = store.set(saveKey(this.slot), text);
    if (!ok) { for (const s of Object.keys(SLOTS)) store.del(damagedKey(s)); ok = store.set(saveKey(this.slot), text); }   // (full: worlds put aside because they can't be read make room)
    this.saveBad = ok ? '' : Object.keys(SLOTS).some(s => store.get(saveKey(s))) ? NO_ROOM : NO_STORE;   // (worlds are kept here, so saving does work: it is full)
    el('pause-save').textContent = this.saveBad; el('pause-save').hidden = ok;
    if (ok) this.saveWarnT = -1e9;
    else if (!this.paused && nowS() - this.saveWarnT > 100) { this.saveWarnT = nowS(); toast(this.saveBad, 8); }   // (behind the pause menu it could not be read: the menu says it)
    return ok;
  },
  spawnPos() {
    const pl = this.player;
    if (this.dim === 'nether') return this.netherSpawn ? this.netherSpawn.slice() : [0.5, 64, 0.5];
    if (isSpace(this.dim)) { const s = this.spaceSpawn(this.dim); return s ? s.slice() : this.gen.spawnPoint(this.dim, this.seed); }
    if (pl.spawn) return [pl.spawn[0] + 0.5, pl.spawn[1] + 0.6, pl.spawn[2] + 0.5];
    return this.worldSpawn.slice();
  },
  /* a book, sign or coloring board open: keep what was written or drawn, and close it */
  closeWriting() {
    if (BOOKUI.st) closeBook(null);
    if (SIGNUI.open) closeSign();
    if (BOARDUI.open) closeBoard();
  },
  /* the boxes that lie over everything (a quest, the helper's page, a race, the carnival, the planets, The End) go away
     when you travel, faint or leave (The End comes back by itself once you are home) */
  closeTalks() {
    document.querySelectorAll('.planet-pick').forEach(b => { b.hidden = true; });
    const end = el('life-end');
    if (end) end.remove();
  },
  onDeath(cause) {
    this.closeTalks();
    this.closeWriting();
    if (this.player.riding) dismountVehicle(this);
    CARN.seat = null;   // (off the Ferris wheel, or out of the bumper car: you must not be put back in it once you are home)
    this.state = 'dead';
    this.paused = false;   // in a shared world the game keeps going behind the menu, so you can die with it open
    el('fx-portal').style.opacity = 0; this.player.portalT = 0;
    this.releasePointer();
    el('click-hint').hidden = true;
    if (this.uiOpen) { closeInv(); this.uiOpen = false; }
    if (this.chatOpen) this.hideChat();
    const pl = this.player;
    if (!this.settings.keepInv) {   // everything falls out, and some of your experience
      for (let i = 0; i < INV_SIZE; i++) if (pl.inv[i]) { dropItem(this, pl.x, pl.y + 1, pl.z, pl.inv[i].id, pl.inv[i].count, true, pl.inv[i]); pl.inv[i] = null; }
      if (pl.xpLevel) dropXp(this, pl.x, pl.y + 1, pl.z, Math.min(100, pl.xpLevel * 7));
      setXp(pl, 0);
      ui.dirty = true;
    }
    const line = playerName() + ' ' + (DEATH_MSG[cause] || 'fainted');
    el('death-msg').textContent = line;
    if (this.net) MP.system(line);
    el('death-h').textContent = this.hardcore ? 'Game Over!' : 'You died!';
    el('btn-respawn').hidden = this.hardcore;
    el('btn-hc-new').hidden = !this.hardcore || MP.role === 'guest';
    if (this.hardcore) {   // one life: the world is over (and, playing together, the host's world closes for everyone)
      const days = this.day || 1;
      if (MP.role === 'guest') { el('death-msg').textContent = line + '. In Hardcore you only get one life, so you are out of this world.'; MP.send({ t: 'out' }); }
      else {
        el('death-msg').textContent = line + '. In Hardcore you only get one life. This world lasted ' + days + (days === 1 ? ' day.' : ' days.');
        store.set(HC_LAST_KEY, JSON.stringify({ days, cause: line }));
        this.hcOver = true;
        store.del(saveKey(this.slot));
        if (MP.role === 'host') MP.stop(true);
      }
    }
    showScreen('scr-death');
    this.stats.deaths = (this.stats.deaths || 0) + 1;
  },
  respawn() {
    const pl = this.player, w = this.world;
    let [x, y, z] = this.spawnPos();
    const bed = this.dim === 'over' && pl.spawn ? w.knownBlock(pl.spawn[0], pl.spawn[1], pl.spawn[2]) : B.UNLOADED;   // (not known: it is far away, in a part of the world that isn't loaded here)
    if (bed !== B.UNLOADED && bed !== B.BED) { pl.spawn = null; chat('Your bed was missing, so you woke up at the world spawn.'); [x, y, z] = this.worldSpawn; }
    Object.assign(pl, { x, y, z, vx: 0, vy: 0, vz: 0, health: 20, food: 20, air: 10, alive: true, fallDist: 0, invuln: 2, portalT: 0, portalLock: true, effects: {} });   // the Nether spawn is inside a portal
    this.state = 'playing'; this.paused = false;
    showScreen(null);
    el('hud').hidden = this.hideHud;
    el('click-hint').hidden = this.touchOn || this.dragLook;
    if (!this.touchOn && !this.dragLook) this.requestPointer();
    ui.hearts = ui.food = ui.armor = -2;
    if (isSpace(this.dim)) spaceArrival(this);
    else if (atMars()) spaceHelmet(this);
  },
  trySleep(x, y, z) {
    const pl = this.player, t = this.world.time;
    if (this.dim !== 'over') { chat(isSpace(this.dim) ? "Beds don't work out in space. Sleep at home." : "Beds don't work in the Nether. Sleep in the Overworld."); return; }
    pl.spawn = [x, y, z];
    const night = t > 0.53 && t < 0.97;
    if (!night) { chat('Respawn point set. You can only sleep at night.'); return; }
    for (const e of this.entities) if (e.mob && MOB_DEFS[e.type].hostile && !e.dead && Math.hypot(e.x - pl.x, e.z - pl.z) < 8 && Math.abs(e.y - pl.y) < 5) { chat('You may not rest now, there are monsters nearby.'); return; }
    this.sleeping = 2.2;
    el('fx-fade').style.opacity = 1;
    sfx('sleep');
    if (this.net) MP.sleepStart();
  },

  /* ---- chat commands ---- */
  openChat(prefix, now) {
    if (this.state !== 'playing' || this.uiOpen || this.paused) return;
    this.chatOpen = true; this.releaseKeys();
    this.releasePointer();
    el('chat-form').hidden = false; el('chat-log').classList.add('open');
    const inp = el('chat-input'); inp.value = prefix || '';
    if (now) inp.focus();   // straight away on a tap: iPads only show the keyboard during the tap itself
    else setTimeout(() => inp.focus(), 0);   // after a key press, so the key isn't typed into the box
  },
  hideChat() {
    this.chatOpen = false;
    el('chat-form').hidden = true; el('chat-log').classList.remove('open');
    el('chat-input').blur();
  },
  closeChat() {
    this.hideChat();
    if (!this.touchOn && !this.dragLook) { this.requestPointer(); el('click-hint').hidden = !!document.pointerLockElement; }
  },
  findItem(name) {
    const q = name.toLowerCase().replace(/[_\s]/g, '');
    const all = CREATIVE_LIST;
    return all.find(id => itemName(id).toLowerCase().replace(/[\s']/g, '') === q) || all.find(id => itemName(id).toLowerCase().replace(/[\s']/g, '').includes(q)) || 0;
  },
  runCommand(text, origin) {
    const remote = !!origin, pl = origin || this.player, w = this.world;
    const a = text.slice(1).trim().split(/\s+/), cmd = (a[0] || '').toLowerCase();
    const say = m => (remote ? MP.tell(origin, m, '#aaaaff') : chat(m, '#aaaaff'));
    const shared = cmd === 'time' || cmd === 'summon' || cmd === 'weather';
    if (this.hardcore && ['gamemode', 'gm', 'give', 'tp', 'teleport', 'summon', 'difficulty', 'heal', 'xp', 'experience', 'time', 'weather'].includes(cmd)) { say('Not in Hardcore! You have to do it the hard way.'); return; }
    if (MP.role === 'guest' && shared) { MP.send({ t: 'cmd', c: text }); return; }
    if (remote && !shared) return;
    const num = (s, base) => s === undefined ? NaN : s.startsWith('~') ? base + (parseFloat(s.slice(1)) || 0) : parseFloat(s);
    switch (cmd) {
      case 'help': say('Commands: /time set day|night, /weather clear|rain|thunder|snow, /gamemode survival|creative, /give <item> [count], /tp x y z, /summon <mob>, /locate village|dungeon|store, /spawnpoint, /seed, /difficulty peaceful|easy|normal, /xp <levels>, /kill, /clear'); break;
      case 'time': {
        const v = (a[2] || a[1] || '').toLowerCase();
        const map = { day: 0.04, morning: 0.02, noon: 0.25, sunset: 0.47, night: 0.56, midnight: 0.75 };
        if (!Object.prototype.hasOwnProperty.call(map, v)) { say('Try /time set day or /time set night'); break; }
        w.time = map[v]; say('Time set to ' + v); MP.syncTime(); break;
      }
      case 'gamemode': case 'gm': {
        const v = (a[1] || '').toLowerCase();
        const m = ['creative', 'c', '1'].includes(v) ? 'creative' : ['survival', 's', '0'].includes(v) ? 'survival' : null;
        if (!m) { say('Try /gamemode creative or /gamemode survival'); break; }
        this.setMode(m); say('Game mode set to ' + m); break;
      }
      case 'give': {
        if (!a[1]) { say('Try /give torch or /give diamond 5'); break; }
        const cnt = parseInt(a[a.length - 1], 10), hasCnt = a.length > 2 && !isNaN(cnt);
        const id = this.findItem(a.slice(1, hasCnt ? -1 : undefined).join(' '));
        if (!id) { say('No item called ' + a.slice(1).join(' ')); break; }
        const n = clamp(hasCnt ? cnt : 1, 1, 640);
        const left = pl.give(id, n);
        say('Gave ' + (n - left) + ' ' + itemName(id)); break;
      }
      case 'tp': case 'teleport': {
        const x = num(a[1], pl.x), y = num(a[2], pl.y), z = num(a[3], pl.z);
        if ([x, y, z].some(isNaN)) { say('Try /tp 0 100 0 (use ~ for your position)'); break; }
        if (pl.riding) dismountVehicle(this);   // (or the seat would take them straight back)
        Object.assign(pl, { x, y: clamp(y, -10, 250), z, chute: false, vx: 0, vy: 0, vz: 0, fallDist: 0 }); say('Teleported'); break;
      }
      case 'summon': {
        const t = (a[1] || '').toLowerCase();
        const px = remote ? pl.tx : pl.x, py = remote ? pl.ty : pl.y, pz = remote ? pl.tz : pl.z;
        if (isMobType(t)) { const [dx, , dz] = pl.lookDir(); spawnMob(this, t, px + dx * 3, py + 0.5, pz + dz * 3, { home: [px + dx * 3, pz + dz * 3] }); say('Summoned a ' + t); }
        else if (t === 'tnt' || TNT_KINDS.includes(t)) { primeTNT(this, Math.floor(px + 2), Math.floor(py + 1), Math.floor(pz), 4, t === 'tnt' ? 'normal' : t, facingFromYaw(pl.yaw) ^ 2); }
        else if (isVehicleType(t)) { const [dx, , dz] = pl.lookDir(); spawnVehicle(this, t, px + dx * 3, py + 0.5, pz + dz * 3, pl.yaw); say('Summoned a ' + t); }
        else say('You can summon: ' + MOB_TYPES.join(', ') + ', tnt (or mega, ice, dig, party, cluster), ' + VEHICLE_TYPES.join(', '));
        break;
      }
      case 'locate': {
        const what = (a[1] || 'village').toLowerCase();
        if (what === 'dungeon') {
          if (this.dim !== 'over' || this.mapId !== 'valley') { say('Dungeons are only under Sunny Valley.'); break; }
          const d = this.gen.findDungeon(this.mapId, this.seed, pl.x, pl.z, w.villageBlock);
          if (!d) { say('No dungeon found nearby.'); break; }
          const dx = d.x - pl.x, dz = d.z - pl.z, dist = Math.round(Math.hypot(dx, dz));
          const dir = (dz < -Math.abs(dx) * 0.4 ? 'north' : dz > Math.abs(dx) * 0.4 ? 'south' : '') + (dx > Math.abs(dz) * 0.4 ? 'east' : dx < -Math.abs(dz) * 0.4 ? 'west' : '');
          say('The nearest dungeon (a ' + d.name + ') is ' + dist + ' blocks ' + (dir || 'away') + ', at x ' + d.x + ', z ' + d.z + '. Look for a little stone tower with stairs inside.');
          break;
        }
        if (what === 'ruins' || what === 'ruin') {
          const ru = atMars() ? this.gen.nearestRuin(pl.x, pl.z, this.overVB) : null;
          if (!ru) { say('Ancient ruins are only in the Mars world.'); break; }
          say('The nearest ruins are ' + Math.round(Math.hypot(ru.x - pl.x, ru.z - pl.z)) + ' blocks ' + (compass(ru.x - pl.x, ru.z - pl.z) || 'away') + ', at x ' + ru.x + ', z ' + ru.z + '.');
          break;
        }
        if (what === 'store' || what === 'shop') {
          const s = this.dim === 'over' ? this.gen.findStore(this.mapId, this.seed, pl.x, pl.z, w.villageBlock) : null;
          if (!s) { say('No Declan-craft Store found nearby. Stores are in villages, and in Declan Falls.'); break; }
          say('The nearest Declan-craft Store is ' + Math.round(Math.hypot(s[0] - pl.x, s[2] - pl.z)) + ' blocks away, at x ' + s[0] + ', z ' + s[2] + '.');
          break;
        }
        if (what === 'carnival') {
          const c = carnSite();
          if (!c) { say(this.mapId === 'valley' && this.dim === 'over' ? 'There is no carnival in this world.' : 'The carnival is in Sunny Valley.'); break; }
          say('The carnival is ' + Math.round(Math.hypot(c.x - pl.x, c.z - pl.z)) + ' blocks ' + (compass(c.x - pl.x, c.z - pl.z) || 'away') + ', at x ' + c.x + ', z ' + c.z + '. After dark, look for its searchlights.');
          break;
        }
        if (what !== 'village') { say('Try /locate village, /locate dungeon, /locate store or /locate carnival'); break; }
        const v = this.gen.findVillage(this.mapId, this.seed, pl.x, pl.z, w.villageBlock);
        if (this.dim === 'nether') { say('There are no villages in the Nether. Go back through the portal to find one.'); break; }
        if (isSpace(this.dim)) { say('There are no villages on ' + PLANETS[this.dim].name + '. Fly home in the rocket to find one.'); break; }
        if (!v) { say(this.mapId === 'sky' ? 'Villages are only in Sunny Valley. Use a villager spawn egg or /summon villager here.' : 'No village found nearby.'); break; }
        const dx = v[0] - pl.x, dz = v[2] - pl.z, dist = Math.round(Math.hypot(dx, dz));
        const dir = (dz < -Math.abs(dx) * 0.4 ? 'north' : dz > Math.abs(dx) * 0.4 ? 'south' : '') + (dx > Math.abs(dz) * 0.4 ? 'east' : dx < -Math.abs(dz) * 0.4 ? 'west' : '');
        say('The nearest village is ' + dist + ' blocks ' + (dir || 'away') + ', at x ' + v[0] + ', z ' + v[2] + '. Press F3 to see where you are.');
        break;
      }
      case 'spawnpoint': case 'setspawn':
        if (this.dim === 'nether') { this.netherSpawn = [pl.x, pl.y, pl.z]; say('Nether spawn point set here'); break; }   // the Overworld one stays as it was
        if (isSpace(this.dim)) { this.setSpaceSpawn(this.dim, [pl.x, pl.y, pl.z]); say(PLANETS[this.dim].title + ' spawn point set here'); break; }
        this.worldSpawn = [pl.x, pl.y, pl.z]; pl.spawn = null; if (MP.role === 'guest') { this.stats.ownSpawn = this.worldSpawn.map(r2); MP.sendSave(); } say('Spawn point set here'); break;
      case 'seed': say('Seed: ' + this.seed); break;
      case 'kill': pl.invuln = 0; if (this.mode === 'creative') say('You cannot be hurt in Creative'); else pl.damage(1000, 'void'); break;
      case 'clear': pl.inv.fill(null); ui.dirty = true; say('Inventory cleared'); break;
      case 'difficulty': {
        const v = ['peaceful', 'easy', 'normal'].indexOf((a[1] || '').toLowerCase());
        if (v < 0) { say('Try /difficulty peaceful, easy or normal'); break; }
        this.settings.difficulty = v; this.applySettings(); say(MP.role === 'guest' ? 'Difficulty set to ' + a[1] + ' for your own hunger and healing. The monsters here follow the setting on ' + (MP.hostName || 'the host') + "'s iPad." : 'Difficulty set to ' + a[1]); break;
      }
      case 'weather': {
        const v = (a[1] || '').toLowerCase();
        const k = ['clear', 'sun', 'sunny'].includes(v) ? 'clear' : v === 'rain' ? 'rain' : ['thunder', 'storm'].includes(v) ? 'thunder' : v === 'snow' ? 'snow' : null;
        if (!k) { say('Try /weather clear, rain, thunder or snow'); break; }
        if (atMars()) { say('No rain or snow on Mars: only dust storms!'); break; }
        wxSet(k);
        say({ clear: 'The sun is coming out.', rain: 'Here comes the rain! (It snows where it is cold.)', thunder: 'A thunderstorm is coming!', snow: 'Let it snow!' }[k] + (this.dim === 'nether' ? ' (Not in the Nether, though.)' : isSpace(this.dim) ? ' (Not on ' + PLANETS[this.dim].name + ', though: back home.)' : ''));
        break;
      }
      case 'heal': pl.health = 20; pl.food = 20; say('Healed'); break;
      case 'xp': case 'experience': {   // /xp 10 gives 10 levels; /xp 50 points gives 50 points
        const n = parseInt(a[1], 10);
        if (!(n > 0)) { say('Try /xp 10 (levels) or /xp 50 points'); break; }
        if (/^p/i.test(a[2] || '')) addXp(pl, Math.min(n, 100000)); else setXp(pl, totalForLevel(Math.min(1000, (pl.xpLevel || 0) + n)) + Math.floor((pl.xpProg || 0) * xpForLevel(Math.min(1000, (pl.xpLevel || 0) + n))));
        ui.xp = -1; say('You are now level ' + pl.xpLevel); break;
      }
      default: say('Unknown command. Type /help');
    }
  },
};

/* ---------- input ---------- */
function setupInput() {
  const inp = game.input, S = game.settings;
  const playing = () => game.state === 'playing' && !game.paused && !game.uiOpen && !game.chatOpen;
  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const c = e.code;
    if (c === 'F5' || c === 'F3' || c === 'F1' || c === 'Space' || c === 'Slash' || c.startsWith('Arrow')) { if (game.state === 'playing') e.preventDefault(); }
    if (game.state === 'playing' && game.uiOpen) {
      if (c === 'KeyE' || c === 'Escape') { e.preventDefault(); game.closeUI(); }
      else if (/^Digit[1-9]$/.test(c) && ui.hoverRef && ui.hoverRef.arr && !(ui.inv && ui.inv.tile && ui.inv.tile.loading)) {
        const n = +c.slice(5) - 1, ref = ui.hoverRef, pl = game.player;
        if (ref.arr !== pl.inv || ref.i !== n) {
          const tmp = pl.inv[n], out = ref.kind === 'furnaceOut', took = out ? ref.arr[ref.i] : null;
          if (out ? !tmp : !tmp || !ref.accept || ref.accept(tmp.id)) {   // (nothing goes into a furnace's output)
            pl.inv[n] = ref.arr[ref.i]; ref.arr[ref.i] = tmp;
            if (took) smeltXp(pl, took.id, took.count);
            updateCraft(); ui.dirty = true; refreshInv(); if (ui.inv && ui.inv.tile) MP.tileTouched(ui.inv.tile);
          }
        }
      }
      return;
    }
    if (game.state === 'playing' && game.paused) { if (c === 'Escape') { e.preventDefault(); game.resume(); } return; }
    if (!playing()) return;
    if (e.repeat && !c.startsWith('Arrow')) { if (c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'Space' || c.startsWith('Shift')) return; }
    switch (c) {
      case 'KeyW': { const t = nowS(); if (t - game.lastFwdT < 0.28) inp.sprint = true; game.lastFwdT = t; inp.fwd = true; break; }
      case 'KeyS': inp.back = true; break;
      case 'KeyA': inp.left = true; break;
      case 'KeyD': inp.right = true; break;
      case 'KeyR': inp.sprint = true; break;
      case 'Space': inp.jump = true; game.onJumpPress(); break;
      case 'ShiftLeft': case 'ShiftRight': inp.sneak = true; break;
      case 'KeyE': openInv('inv'); break;
      case 'KeyQ': game.player.dropHeld(e.shiftKey); break;
      case 'KeyF': nextSpell(game); break;
      case 'KeyH': openBuddyMenu(); break;
      case 'KeyV': case 'F5': game.cycleView(); break;
      case 'F3': game.debug = !game.debug; el('debug').hidden = !game.debug; break;
      case 'F1': game.hideHud = !game.hideHud; el('hud').hidden = game.hideHud; break;
      case 'KeyT': e.preventDefault(); game.openChat(''); break;
      case 'Slash': game.openChat('/'); break;
      case 'Escape': game.pause(); break;
      case 'ArrowLeft': inp.lookX = -1; break;
      case 'ArrowRight': inp.lookX = 1; break;
      case 'ArrowUp': inp.lookY = 1; break;
      case 'ArrowDown': inp.lookY = -1; break;
      default:
        if (/^Digit[1-9]$/.test(c)) selectSlot(+c.slice(5) - 1);
    }
  });
  window.addEventListener('keyup', e => {
    switch (e.code) {
      case 'KeyW': inp.fwd = false; inp.sprint = false; break;
      case 'KeyS': inp.back = false; break;
      case 'KeyA': inp.left = false; break;
      case 'KeyD': inp.right = false; break;
      case 'KeyR': inp.sprint = false; break;
      case 'Space': inp.jump = false; break;
      case 'ShiftLeft': case 'ShiftRight': inp.sneak = false; break;
      case 'ArrowLeft': case 'ArrowRight': inp.lookX = 0; break;
      case 'ArrowUp': case 'ArrowDown': inp.lookY = 0; break;
    }
  });
  window.addEventListener('blur', () => game.releaseKeys());
  document.addEventListener('pointerlockchange', () => {
    game.locked = document.pointerLockElement === glCanvas;
    if (game.locked) { game.lockT = performance.now(); el('click-hint').hidden = true; return; }
    if (game.state === 'playing' && !game.paused && !game.uiOpen && !game.chatOpen && !game.dragLook && !game.touchOn) game.pause();
  });
  document.addEventListener('pointerlockerror', () => game.useDragLook());
  const look = (dx, dy, k) => {
    const pl = game.player, s = (S.sens / 100) * k;
    pl.yaw -= dx * s; pl.pitch = clamp(pl.pitch - dy * s, -1.55, 1.55);
  };
  document.addEventListener('mousemove', e => {
    ui.px = e.clientX; ui.py = e.clientY;
    if (ui.inv) moveCursorEl();
    // browsers can report one huge fake jump right after the mouse is captured
    if (game.locked && playing() && performance.now() - (game.lockT || 0) > 120 && Math.abs(e.movementX) < 500 && Math.abs(e.movementY) < 500) look(e.movementX, e.movementY, 0.0025);
  });
  // mouse on the game canvas
  let drag = null;
  glCanvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    initAudio();
    if (game.state !== 'playing' || game.paused || game.uiOpen || game.chatOpen) return;
    e.preventDefault();
    if (!game.locked && !game.dragLook) { game.requestPointer(); return; }
    if (game.dragLook) { drag = { x: e.clientX, y: e.clientY, moved: false, b: e.button }; try { glCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }
    if (e.button === 0) { if (!game.dragLook) { inp.mine = true; inp.minePressed = true; } else drag.mineTimer = setTimeout(() => { if (drag && !drag.moved) { inp.mine = true; inp.minePressed = true; } }, 170); }
    else if (e.button === 2) { inp.use = true; inp.usePressed = true; }
    else if (e.button === 1) pickBlock();
  });
  glCanvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !drag || !game.dragLook) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) { if (!inp.mine) drag.moved = true; }
    if (drag.moved && playing()) look(dx, dy, 0.005);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const up = e => {
    if (e.pointerType === 'touch') return;
    if (drag) { clearTimeout(drag.mineTimer); if (drag.b === 0 && !drag.moved && !inp.mine && playing()) { inp.mine = true; inp.minePressed = true; setTimeout(() => { inp.mine = false; }, 60); } drag = null; }
    if (e.button === 0) inp.mine = false;
    if (e.button === 2) inp.use = false;
  };
  window.addEventListener('pointerup', up);
  glCanvas.addEventListener('contextmenu', e => e.preventDefault());
  el('app').addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('wheel', e => {
    if (!playing()) return;
    e.preventDefault();
    const pl = game.player;
    selectSlot((pl.sel + (e.deltaY > 0 ? 1 : 8)) % 9);
  }, { passive: false });
  // touch look, tap to place, press and hold to break
  const touches = new Map();
  glCanvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    initAudio();
    if (!game.sawTouch) { game.sawTouch = true; game.applySettings(); }
    if (!playing()) return;
    const t = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false, mining: false };
    t.timer = setTimeout(() => { if (!t.moved) { t.mining = true; inp.mine = true; inp.minePressed = true; } }, 300);
    touches.set(e.pointerId, t);
    try { glCanvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
  });
  glCanvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') return;
    const t = touches.get(e.pointerId);
    if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
    if (Math.hypot(t.x - t.sx, t.y - t.sy) > 10) t.moved = true;
    if (playing()) look(dx, dy, 0.0055);
  });
  const tend = e => {
    if (e.pointerType !== 'touch') return;
    const t = touches.get(e.pointerId);
    if (!t) return;
    touches.delete(e.pointerId);
    clearTimeout(t.timer);
    if (t.mining) inp.mine = false;
    else if (!t.moved && performance.now() - t.t0 < 300 && playing()) { inp.use = true; inp.usePressed = true; inp.useOnce = true; }
  };
  glCanvas.addEventListener('pointerup', tend); glCanvas.addEventListener('pointercancel', tend);
  // title screen head tracking
  el('app').addEventListener('pointermove', e => { ui.px = e.clientX; ui.py = e.clientY; if (ui.inv) moveCursorEl(); });
  // chat
  el('chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = el('chat-input').value.trim();
    game.closeChat();
    if (!v) return;
    if (v.startsWith('/')) game.runCommand(v); else MP.say(v);
  });
  el('chat-input').addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); game.closeChat(); } e.stopPropagation(); });
}
function pickBlock() {
  const pl = game.player, t = pl.target;
  if (!t) return;
  let id = t.id === B.FURNACE_LIT ? B.FURNACE : t.id;
  if (!ICONS[id]) return;
  for (let i = 0; i < 9; i++) if (pl.inv[i] && pl.inv[i].id === id) { selectSlot(i); return; }
  if (game.mode === 'creative') { pl.inv[pl.sel] = { id, count: 64 }; ui.dirty = true; showItemName(itemName(id)); }
}

/* ---------- main loop ---------- */
const TITLE_CAM = { x: 0, y: 90, z: 0, yaw: 0, pitch: -0.18, fov: 70 * Math.PI / 180, roll: 0 };
const GAME_CAM = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 70 * Math.PI / 180, roll: 0 };
function renderWorld(cam, dt, withEntities, camPass) {   // (camPass: what a security camera sees, small, for a monitor)
  const w = game.world, pl = game.player, S = game.settings;
  R.cam = cam;
  setupCamera(cam);
  const under = withEntities && game.view === 0 ? (pl.headInWater ? 'water' : pl.headInLava ? 'lava' : null) : null;
  const s = skyState(w.time, w.map, under);
  wxSky(s, under);   // (rain darkens the sky; lightning lights it up)
  game.sky = s;
  if (withEntities && hasEffect(pl, 'night_vision')) { s.minLight = [0.8, 0.8, 0.8]; s.nightVision = true; }   // everything as if lit
  else if (withEntities && inSubmarine(pl) && pl.headInWater) { s.minLight = [0.5, 0.56, 0.6]; s.subLight = true; }   // a submarine's lamps
  if (withEntities) buddyLight(s);   // (your helper's glow)
  if (withEntities && pl.lumos) s.lumos = 1;   // (a wand lit with Lumos lights up all around)
  const rd = camPass ? Math.min(S.renderDist, S.quality ? 3 : 2) : S.renderDist, clearWater = withEntities && (hasEffect(pl, 'night_vision') || hasEffect(pl, 'water_breathing') || (pl.riding && pl.riding.type === 'submarine'));
  R.fogColor = s.fog;
  if (under === 'water') { R.fogStart = 0; R.fogEnd = clearWater ? 56 : 22; }
  else if (under === 'lava') { R.fogStart = 0; R.fogEnd = 3; }
  else if (s.nether) { R.fogEnd = Math.min(rd * 16 - 6, 84); R.fogStart = R.fogEnd * 0.2; }
  else { R.fogEnd = rd * 16 - 6; R.fogStart = R.fogEnd * 0.55; wxFog(); marsFog(); }
  gl.viewport(0, 0, R.width, R.height);
  gl.clearColor(s.fog[0], s.fog[1], s.fog[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!under && !s.nether) drawSky(s);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
  collectVisible(w, rd);
  terrainUniforms(s, game.t, 0.5);
  drawTerrainList(R.visO, false);
  if (withEntities || camPass) {
    drawEntities(game, s, game.t, cam);
    drawSpecials(game, s, game.t, cam);
  }
  if (withEntities) {
    drawFishingLines(game, s, cam);
    const tg = pl.target;
    if (tg && pl.alive && !game.uiOpen && game.view !== 2) {
      drawOutline(tg.x, tg.y, tg.z);
      if (pl.mining && pl.mining.p > 0) drawCrack(tg.x, tg.y, tg.z, Math.floor(pl.mining.p * 10));
    }
  }
  gl.disable(gl.CULL_FACE);
  if (!camPass) drawParticles(PARTICLES, w, s);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  terrainUniforms(s, game.t, 0.02);
  drawTerrainList(R.visT, true);
  drawQueuedGlass();   // (a submarine's dome: the water behind it shows through)
  if (withEntities) drawSearchlights(s, cam);   // (the carnival's, sweeping the sky at night)
  if (withEntities) { drawPlan(s, cam); drawWeather(s, cam); }
  if (withEntities || camPass) drawPatronuses(s);
  if (S.clouds && !under && !s.nether && !s.moon && !s.space) {
    if (w.map === 'sky') { drawClouds(s, game.t, 26); drawClouds(s, game.t + 400, 126); }
    else drawClouds(s, game.t, 110);
  }
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  if (withEntities && game.view === 0 && pl.alive && !game.hideHud) drawFirstPerson(pl, s, w);
}
function updateCamera(dt) {
  const pl = game.player, cam = GAME_CAM, S = game.settings;
  const bobOn = S.bobbing && !REDUCED_MOTION && game.view === 0 ? pl.bobAmt : 0;
  let ex = pl.x, ey = pl.y + pl.eye + (bobOn ? -Math.abs(Math.cos(pl.bob)) * 0.06 * bobOn : 0), ez = pl.z;
  let yaw = pl.yaw, pitch = pl.pitch;
  if (game.shake > 0 && !REDUCED_MOTION) { ex += randRange(-1, 1) * game.shake * 0.2; ey += randRange(-1, 1) * game.shake * 0.2; }
  if (game.view > 0) {
    const [dx, dy, dz] = pl.lookDir(), sgn = game.view === 1 ? -1 : 1;
    const far = pl.riding && isPlane(pl.riding) ? (pl.riding.type === 'airliner' ? 14 : 8) : pl.riding && pl.riding.type === 'tank' ? 6 : pl.riding && pl.riding.type === 'train' ? 14 : pl.riding && (pl.riding.type === 'buggy' || pl.riding.type === 'saucer') ? 6 : 4;   // (further back from a plane or a train, to see all of it)
    const hit = raycast(game.world, ex, ey, ez, dx * sgn, dy * sgn, dz * sgn, far + 0.2);
    const dist = hit ? Math.max(0.5, hit.t - 0.3) : far;
    ex += dx * sgn * dist; ey += dy * sgn * dist; ez += dz * sgn * dist;
    if (game.view === 2) { yaw += Math.PI; pitch = -pitch; }
  }
  cam.x = ex; cam.y = ey; cam.z = ez; cam.yaw = yaw; cam.pitch = pitch;
  let fov = S.fov;
  if (pl.sprinting) fov *= 1.12;
  if (pl.drawT > 0) fov *= 1 - 0.15 * Math.min(1, pl.drawT);   // pulling a bow back zooms in a little
  if (pl.flying && pl.sprinting) fov *= 1.05;
  game.fov = lerp(game.fov || fov, fov, Math.min(1, dt * 10));
  cam.fov = game.fov * Math.PI / 180;
  cam.roll = game.hurtTilt > 0 && !REDUCED_MOTION ? Math.sin(game.hurtTilt * Math.PI) * 0.1 : 0;
  AUDIO.lx = pl.x; AUDIO.ly = pl.y + pl.eye; AUDIO.lz = pl.z; AUDIO.lyaw = pl.yaw;
}
function debugText() {
  const pl = game.player, w = game.world, x = Math.floor(pl.x), y = Math.floor(pl.y), z = Math.floor(pl.z);
  const L = w.getLight(x, Math.floor(pl.y + 0.5), z);
  const dirs = ['north', 'west', 'south', 'east'];
  const f = dirs[((Math.round(pl.yaw / (Math.PI / 2)) % 4) + 4) % 4];
  const hrs = Math.floor(((w.time * 24) + 6) % 24), mins = Math.floor((((w.time * 24) + 6) % 1) * 60);
  const tg = pl.target;
  return 'Declan-craft  ' + game.fps + ' fps\n' +
    'XYZ: ' + pl.x.toFixed(1) + ' / ' + pl.y.toFixed(1) + ' / ' + pl.z.toFixed(1) + '\n' +
    'Chunk: ' + (x >> 4) + ', ' + (z >> 4) + '   Facing: ' + f + (game.dim === 'nether' ? '   (the Nether)' : isSpace(game.dim) ? '   (' + PLANETS[game.dim].name + ')' : '') + '\n' +
    'Light: sky ' + (L >> 4) + ', block ' + (L & 15) + '\n' +
    'Day ' + game.day + '  ' + String(hrs).padStart(2, '0') + ':' + String(mins).padStart(2, '0') + '   Weather: ' + (!WX.on ? 'clear' : (WX.thunder ? 'thunder, ' : '') + ['dry here', 'rain', 'snow'][WX.kind]) + '\n' +
    'Chunks: ' + w.chunks.size + '  Mobs: ' + game.entities.filter(e => e.mob).length + '\n' +
    (tg ? 'Looking at: ' + itemName(tg.id) + ' (' + tg.x + ', ' + tg.y + ', ' + tg.z + ')' : 'Looking at: sky');
}
let fpsN = 0, fpsT = 0;
function frame(ts) {
  if (game.glLost) return;
  requestAnimationFrame(frame);
  const t = ts / 1000;
  let dt = game.lastT ? t - game.lastT : 0.016;
  game.lastT = t;
  if (dt > 0.1) dt = 0.1;
  if (dt <= 0) dt = 0.001;
  game.t += dt;
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) { game.fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  resizeGL();
  const w = game.world, S = game.settings;
  if (!w) return;
  wxSound(game, dt);
  if (game.state === 'title') {
    const sp = game.menuSpawn;
    w.stream(game.pool, sp[0], sp[2], Math.min(S.renderDist, 6));
    game.pool.pump(8);
    w.meshStep(6, Math.min(S.renderDist, 6));
    game.titleYaw += dt * (REDUCED_MOTION ? 0.004 : 0.03);
    const top = Math.max(w.topSolid(Math.floor(sp[0]), Math.floor(sp[2])), 60);
    Object.assign(TITLE_CAM, { x: sp[0], y: top + 14, z: sp[2], yaw: game.titleYaw, pitch: -0.16, fov: 70 * Math.PI / 180, roll: 0 });
    renderWorld(TITLE_CAM, dt, false);
    const cv = el('title-char');
    if (cv && getComputedStyle(cv).display !== 'none') {
      const r = cv.getBoundingClientRect(), mx = (ui.px - (r.left + r.width / 2)) / window.innerWidth, my = (ui.py - (r.top + r.height * 0.2)) / window.innerHeight;
      const tt = game.t;
      drawPreview(r, { head: [clamp(my, -0.6, 0.6) * 1.2, clamp(mx, -0.8, 0.8) * 1.4, 0], rarm: [Math.sin(tt * 1.3) * 0.08, 0, 0.08], larm: [-Math.sin(tt * 1.3) * 0.08, 0, -0.08] }, 0.35, tt);
    }
    if (ui.screen === 'scr-maker') drawMaker(game.t);
    return;
  }
  const pl = game.player;
  if (game.state === 'loading') {
    game.loadT += dt;
    w.stream(game.pool, pl.x, pl.z, S.renderDist);
    game.pool.pump(20);
    w.meshStep(14, S.renderDist);
    const p = w.readyAround(pl.x, pl.z, Math.min(2, S.renderDist - 1));   // (only as far out as the world is built at this render distance)
    el('load-bar').style.width = Math.round(p * 100) + '%';
    el('load-bar-wrap').setAttribute('aria-valuenow', Math.round(p * 100));
    if (p > game.loadBest + 0.001) { game.loadBest = p; game.loadStill = 0; } else game.loadStill += dt;
    // stuck farther out for a while: start with the ground around you (the rest is built while you play), and offer a way back
    if ((p >= 1 || (game.loadStill > 15 && w.readyAround(pl.x, pl.z, 1) >= 1)) && game.loadT > 0.4) game.finishLoading();
    else if (game.loadStill > 25 && el('btn-load-back').hidden) el('btn-load-back').hidden = false;
    gl.viewport(0, 0, R.width, R.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    return;
  }
  // playing, paused or dead (a shared world keeps going while the menu is open)
  const running = !game.paused || !!game.net;
  if (running) {
    const inp = game.input;
    if (inp.lookX || inp.lookY) { pl.yaw -= inp.lookX * dt * 2.2 * S.sens / 100; pl.pitch = clamp(pl.pitch + inp.lookY * dt * 1.8 * S.sens / 100, -1.55, 1.55); }
    if (game.state === 'playing' && pl.alive && !game.paused) {
      const steps = dt > 0.034 ? 2 : 1;
      for (let i = 0; i < steps; i++) pl.update(dt / steps);
      game.checkPortal(dt);
      if (game.world !== w) return;   // went through a portal: the next frame starts on the other side
    }
    if (inp.useOnce) { inp.useOnce = false; inp.use = false; }
    w.stream(game.pool, pl.x, pl.z, S.renderDist);
    game.pool.pump(6);
    w.tick(dt, pl.x, pl.z);
    updateEntities(game, dt);
    updateParticles(w, dt);
    wxTick(game, dt);
    if (atFalls()) fallsTick(game, dt);
    else if (el('myst-count') && !el('myst-count').hidden) el('myst-count').hidden = true;
    planetTick(game, dt);   // (on another planet: Jupiter's wind, Mars rovers, Uranus's ice)
    if (atGhost()) ghostTick(game, dt);
    else if (atLife()) lifeTick(game, dt);
    else { if (!RACE) hudCount(null); if (el('pke') && !el('pke').hidden) el('pke').hidden = true; }
    marsTick(game, dt);   // (a race on Mars; and flying saucers' tractor beams, in any world)
    buddyTick(game, dt);   // (your helper)
    questTick(game, dt);
    carnivalTick(game, dt);   // (the carnival: see 12s-carnival.js)
    if (atHogwarts()) hogwartsTick(game, dt);
    else if (el('qscore') && el('qscore').style.display !== 'none') el('qscore').style.display = 'none';   // (the Quidditch score: only at Hogwarts)
    planTick(game, dt);
    game.spawnT -= dt;
    if (game.spawnT <= 0) { game.spawnT = 1; spawnTick(game); dungeonTick(game); }
    if (game.sleeping > 0) {
      game.sleeping -= dt;
      if (!game.net && game.sleeping <= 0.9 && w.time > 0.5) { w.time = 0.01; game.day++; chat('Good morning! Day ' + game.day + '.'); if (WX.on) wxSet('clear'); }
      if (game.sleeping <= 0) el('fx-fade').style.opacity = 0;
    } else {
      w.time += dt / dayLength();   // (short days in the Life Cycle world)
      if (w.time >= 1) { w.time -= 1; game.day++; }
    }
    if (game.state === 'playing') {
      game.saveT += dt;
      if (game.saveT > 30) { game.saveT = 0; game.save(); }
    }
  }
  if (game.net) MP.tick(dt);
  w.meshStep(running ? 4 : 8, S.renderDist);
  if (game.hurtFlash > 0) game.hurtFlash = Math.max(0, game.hurtFlash - dt);
  if (game.hurtTilt > 0) game.hurtTilt = Math.max(0, game.hurtTilt - dt * 3);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);
  updateCamera(dt);
  if (ui.inv && ui.inv.kind === 'inv') {
    const ce = el('inv-char');
    if (ce) {
      const r = ce.getBoundingClientRect(), cw = Math.round(r.width * R.dpr), ch = Math.round(r.height * R.dpr);
      if (ce.width !== cw) ce.width = cw;
      if (ce.height !== ch) ce.height = ch;
      const mx = (ui.px - (r.left + r.width / 2)) / 200, my = (ui.py - (r.top + r.height * 0.25)) / 200;
      drawPreview(r, { head: [clamp(my, -0.6, 0.6), clamp(mx, -0.9, 0.9), 0], rarm: [Math.sin(game.t * 1.3) * 0.06, 0, 0.06], larm: [-Math.sin(game.t * 1.3) * 0.06, 0, -0.06] }, 0.3, game.t, ce);
    }
  }
  renderCameras();   // (a monitor's picture, now and then)
  renderWorld(GAME_CAM, dt, true);
  if (MP.remotes.size) MP.updateTags();
  if (ui.inv) updateFurnaceUI();
  el('fx-water').hidden = !(pl.headInWater && game.view === 0);
  el('fx-lava').hidden = !(pl.headInLava && game.view === 0);
  el('fx-hurt').style.opacity = clamp(game.hurtFlash * 2, 0, 1);
  el('crosshair').hidden = game.view === 2 || game.uiOpen;
  renderHUD(dt);
  if (game.debug) { game.debugT -= dt; if (game.debugT <= 0) { game.debugT = 0.25; el('debug').textContent = debugText(); } }
}

/* ---------- boot ---------- */
function wireButtons() {
  const click = (id, fn) => el(id).addEventListener('click', () => { initAudio(); sfx('click'); fn(); });
  click('btn-play', () => { ui.hostMode = false; buildWorldCards(); showScreen('scr-worlds'); });
  click('btn-worlds-back', () => { showScreen(ui.hostMode ? 'scr-mp' : 'scr-title'); ui.hostMode = false; });
  click('btn-together', () => showScreen('scr-mp'));
  if (document.querySelector('link[rel=manifest]')) el('btn-dragons').hidden = false;   // (the dragon missions are a page of their own beside the game, so only the website has them)
  click('btn-dragons', () => { location.href = 'dragons/?from=game'; });
  click('btn-plan-prev', () => planTurn(-1)); click('btn-plan-next', () => planTurn(1));
  click('btn-plan-build', () => planHere(false)); click('btn-plan-all', () => planHere(true));
  click('btn-plan-stop', () => { setPlan(null); closePlans(); toast('Plan put away.', 2); }); click('btn-plan-done', () => closePlans());
  click('btn-char', () => showCharScreen('scr-title'));
  click('btn-mp-char', () => showCharScreen('scr-mp'));
  click('btn-mp-back', () => showScreen('scr-title'));
  click('btn-net-check', runNetCheck);
  const needName = then => { if (cleanName(PROFILE.name)) then(); else showCharScreen('scr-mp', 'Type your name first, so the other player knows who you are.', then); };
  click('btn-host', () => needName(() => { ui.hostMode = true; buildWorldCards(); showScreen('scr-worlds'); }));
  click('btn-join', () => needName(() => { el('join-status').textContent = ''; el('btn-join-go').disabled = false; showScreen('scr-join'); }));
  click('btn-join-go', () => MP.join(el('join-code').value));
  click('btn-join-back', () => { MP.cancelJoin(); showScreen('scr-mp'); });
  click('btn-invite', () => MP.startHosting());
  click('btn-allow', () => MP.answerPrompt(true));
  click('btn-deny', () => MP.answerPrompt(false));
  click('btn-msg-ok', () => showScreen('scr-title'));
  el('join-code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el('btn-join-go').click(); } e.stopPropagation(); });
  el('join-code').addEventListener('input', () => { const c = el('join-code'), v = normalizeCode(c.value); if (c.value !== v) c.value = v; });
  click('btn-help', () => { ui.back = 'scr-title'; showScreen('scr-help'); });
  click('btn-settings', () => { ui.back = 'scr-title'; buildSettings(); showScreen('scr-settings'); });
  click('btn-settings-done', () => showScreen(ui.back));
  click('btn-help-done', () => showScreen(ui.back));
  click('btn-resume', () => game.resume());
  click('btn-mode', () => game.setMode(game.mode === 'creative' ? 'survival' : 'creative'));
  click('btn-p-settings', () => { ui.back = 'scr-pause'; buildSettings(); showScreen('scr-settings'); });
  click('btn-p-help', () => { ui.back = 'scr-pause'; showScreen('scr-help'); });
  click('btn-quit', () => game.quitToTitle());
  click('btn-respawn', () => game.respawn());
  click('btn-hc-new', () => { sfx('click'); game.quitToTitle(true); game.startWorld('hardcore', 'survival', true); });
  click('btn-death-title', () => game.quitToTitle());
  click('btn-load-back', () => game.quitToTitle());
  el('click-hint').addEventListener('click', () => { initAudio(); game.requestPointer(); });
  el('scr-inv').addEventListener('pointerdown', e => {
    if (e.target !== el('scr-inv') && e.target !== el('inv-root')) return;
    if (ui.cursor && game.mode === 'survival') { const pl = game.player, st = ui.cursor; const e2 = dropItem(game, pl.x, pl.y + pl.eye - 0.3, pl.z, st.id, st.count, true, st); if (e2) e2.thrown = 1; ui.cursor = null; moveCursorEl(); }
    else if (ui.cursor) { ui.cursor = null; moveCursorEl(); }
    else game.closeUI();
  });
}
function boot() {
  uiScale();
  window.addEventListener('resize', uiScale);
  if (!initGL()) { BOOT.ok = true; el('nogl').hidden = false; el('scr-title').hidden = true; return null; }
  buildAllArt();
  buildBlockTiles();
  buildTileTexture(); buildSkinTexture(); buildCloudTexture();
  buildModels(); buildOutline(); initRenderExtras(); initDyn(); applyMyLook();
  buildIcons(); buildHudIcons(); buildSlotOutlines(); buildEffectIcons();
  const stoneURL = tileCanvas('stone', 32).toDataURL(), dirtURL = tileCanvas('dirt', 32).toDataURL();
  document.documentElement.style.setProperty('--stone-img', 'url(' + stoneURL + ')');
  document.documentElement.style.setProperty('--dirt-img', 'url(' + dirtURL + ')');
  drawLogo();
  el('splash').textContent = SPLASHES[randInt(0, SPLASHES.length - 1)];
  buildHotbar(); buildHelp(); setupTouch(); setupInput(); wireButtons(); setupCharScreen(); setupMaker(); setupBoardScreen(); setupBookScreen(); setupSignScreen(); MP.updateUI();
  game.gen = genModule(B, genProps());
  game.pool = new GenPool();
  game.applySettings();
  game.startMenuWorld();
  window.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.state === 'playing') game.pause(); game.save(); } });
  window.addEventListener('pagehide', () => game.save());
  glCanvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    game.glLost = true;
    try { game.save(); } catch (x) { /* ignore */ }
    el('gl-lost').hidden = false;
  });
  el('btn-reload').addEventListener('click', () => location.reload());
  el('logo').hidden = false; el('logo-text').hidden = true; el('boot-note').hidden = true; el('title-menu').hidden = false;
  BOOT.ok = true;
  showScreen('scr-title');
  requestAnimationFrame(frame);
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(() => { game.save(); return { resume: (game.state === 'playing' || game.state === 'dead') && !game.hcOver ? game.slot : null }; }); } catch (e) { /* optional */ } }
  return hot;
}
let booted = false;
function start(data) {
  if (booted) return null;
  booted = true;
  let hot = null;
  try { hot = boot(); }
  catch (e) { showBootProblem('Declan-craft could not start on this device.', 'Details: ' + (e && e.message ? e.message : e) + '. Updating the browser usually fixes this. You can also play on a computer.'); return null; }
  if (data && data.resume && SLOTS[data.resume] && loadSaveMeta(data.resume)) game.startWorld(data.resume, null, false);
  return hot;
}
(function () {
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) { try { hot.ready(start); return; } catch (e) { /* fall through */ } }
  start((hot && hot.data) || {});
})();
