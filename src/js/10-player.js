/* ===================== Player ===================== */
function rayBox(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tmin = -Infinity, tmax = Infinity;
  const o = [ox, oy, oz], d = [dx, dy, dz], lo = [x0, y0, z0], hi = [x1, y1, z1];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return -1; continue; }
    let t1 = (lo[a] - o[a]) / d[a], t2 = (hi[a] - o[a]) / d[a];
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmax < 0 ? -1 : Math.max(tmin, 0);
}
/* the first block along a ray (solidOnly: only blocks you bump into, the way arrows see them) */
function raycast(world, ox, oy, oz, dx, dy, dz, maxD, solidOnly) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
  let tmx = dx ? (dx > 0 ? x + 1 - ox : ox - x) * tdx : Infinity;
  let tmy = dy ? (dy > 0 ? y + 1 - oy : oy - y) * tdy : Infinity;
  let tmz = dz ? (dz > 0 ? z + 1 - oz : oz - z) * tdz : Infinity;
  let face = -1, t = 0;
  const cells = Math.max(64, Math.ceil(maxD * 3) + 3);   // a long diagonal ray passes through up to 3 blocks per block of length
  for (let i = 0; i < cells && t <= maxD; i++) {
    const b = world.getBlock(x, y, z);
    if ((solidOnly ? SOLID[b] : TARGETABLE[b]) && !(b === B.GARAGE_OPEN && isGarage(world.getBlock(x, y + 1, z)))) {   // (a rolled-up garage door: only its top, where it is rolled up, is there)
      const bd = BLOCKS[b], bx = bd.boxFn ? bd.boxFn(world.getData(x, y, z)) : bd.box;
      if (!bx) return { x, y, z, id: b, face, t };
      const tb = rayBox(ox, oy, oz, dx, dy, dz, x + bx[0], y + bx[1], z + bx[2], x + bx[3], y + bx[4], z + bx[5]);
      if (tb >= 0 && tb <= maxD) return { x, y, z, id: b, face, t: tb };
    }
    if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; face = sx > 0 ? 1 : 0; }
    else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; face = sy > 0 ? 3 : 2; }
    else { z += sz; t = tmz; tmz += tdz; face = sz > 0 ? 5 : 4; }
  }
  return null;
}
function facingFromYaw(yaw) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  if (Math.abs(s) > Math.abs(c)) return s > 0 ? 3 : 1;
  return c > 0 ? 0 : 2;
}
function breakTime(id, held, st) {
  const d = BLOCKS[id];
  if (!d || d.hardness < 0) return -1;
  if (d.hardness === 0) return 0.05;
  const tool = toolOf(held);
  const right = tool && tool.kind === d.tool;
  const can = d.tier === 0 || (right && tool.tier >= d.tier);
  let speed = right ? tool.speed : 1;
  const eff = right && st ? enchLvl(st, 'efficiency') : 0;
  if (eff) speed += eff * eff + 1;   // Efficiency
  if (tool && tool.kind === 'sword' && (id === B.OAK_LEAVES || id === B.BIRCH_LEAVES || id === B.SPRUCE_LEAVES)) speed = 1.5;
  return (d.hardness * (can ? 1.5 : 5)) / speed;
}
const SOUND_OF = id => (BLOCKS[id] && BLOCKS[id].sound) || 'stone';

class Player {
  constructor() {
    this.x = 0.5; this.y = 90; this.z = 0.5; this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = 0; this.pitch = 0; this.w = 0.3; this.h = 1.8; this.eye = 1.62;
    this.onGround = false; this.flying = false; this.sneaking = false; this.sprinting = false;
    this.inWater = false; this.inLava = false; this.headInWater = false;
    this.health = 20; this.food = 20; this.air = 10; this.alive = true;
    this.inv = new Array(INV_SIZE).fill(null); this.sel = 0;   // (36-39 armor, 40 the off-hand)
    this.spawn = null; this.fallDist = 0; this.invuln = 0;
    this.regenT = 0; this.foodT = 0; this.airT = 0; this.hazardT = 0; this.starveT = 0;
    this.walk = 0; this.walkAmt = 0; this.bodyYaw = 0; this.swingP = 1; this.equip = 1; this.lastHeld = -2;
    this.mining = null; this.eatT = 0; this.eatSndT = 0; this.useCd = 0; this.breakCd = 0; this.attackCd = 0; this.jumpCd = 0;
    this.bob = 0; this.bobAmt = 0; this.stepT = 0; this.target = null; this.targetEnt = null; this.digSndT = 0;
    this.lastJump = -1; this.lastFwd = -1;
    this.portalT = 0; this.portalLock = true;   // seconds spent in a portal; locked until you step out (after travelling, loading or respawning)
    this.drawT = 0; this.loadT = 0; this.shotCd = 0;   // pulling a bow back; loading a crossbow
    this.riding = null; this.sneakHeld = false;      // the minecart or car you are in
    this.seat = 0; this.chute = false;             // (a passenger's seat in a plane; floating down on a parachute)
    this.chill = 0; this.partyT = 0;                 // slowed by Ice TNT; bounced by Party TNT (no fall damage)
    this.blocking = false; this.blockT = 0; this.blockJolt = 0;   // a raised shield
    this.xp = 0; this.xpLevel = 0; this.xpProg = 0; this.enchSeed = (Math.random() * 2147483647) | 0;   // experience, and what the enchanting table offers
  }
  held() { return this.inv[this.sel]; }
  heldId() { const s = this.inv[this.sel]; return s ? s.id : 0; }
  swing() { if (this.swingP >= 0.5 || this.swingP === 1) { this.swingP = 0; this.swings = (this.swings || 0) + 1; } }
  /* fx, fz: where the hit came from (a raised shield stops it if that is in front) */
  damage(amount, cause, src, fx, fz) {
    if (!this.alive || game.mode === 'creative' || amount <= 0) return;
    if (this.invuln > 0 && cause !== 'void') return;
    if ((cause === 'lava' || cause === 'fire') && hasEffect(this, 'fire_resistance')) return;
    if (this.blocking && SHIELD_CAUSES.has(cause) && fx !== undefined && shieldFacing(this, fx, fz)) { shieldBlock(this, amount, src); return; }
    if (ARMOR_CAUSES.has(cause)) { const pts = armorPoints(this.inv); if (pts) { wearArmor(this, amount); amount *= 1 - armorCut(pts); } }
    amount *= 1 - armorEnchCut(this, cause);   // Protection and Feather Falling
    if (src && src.mob && !src.dead) thornsBack(this, src);
    this.health -= amount;
    this.invuln = 0.5;
    game.hurtFlash = 0.45;
    game.hurtTilt = 1;
    this.lastCause = cause;
    sfx('hurt');
    if (this.health <= 0) { this.health = 0; this.alive = false; game.onDeath(cause, src); }
  }
  addFoodExhaust(v) { if (game.mode === 'survival' && difficulty() > 0) this.foodT += v; }

  update(dt) {
    const inp = game.input, world = game.world, creative = game.mode === 'creative';
    if (this.invuln > 0) this.invuln -= dt;
    if (this.jumpCd > 0) this.jumpCd -= dt;
    const stick = game.uiOpen || game.chatOpen || game.paused ? 0 : 1;   // (a thumb still on the stick does not walk you on behind an open window)
    let fx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + inp.joyX * stick;
    let fz = (inp.fwd ? 1 : 0) - (inp.back ? 1 : 0) + inp.joyY * stick;
    const len = Math.hypot(fx, fz);
    if (len > 1) { fx /= len; fz /= len; }
    this.sneaking = !!inp.sneak && !this.flying && !this.riding;
    if (this.chill > 0) this.chill -= dt;
    if (this.partyT > 0) this.partyT -= dt;
    if (this.riding) rideControls(game, this, fx, fz, inp, dt);
    if (this.riding || carnHold(game, this, fx, fz, inp, dt)) { this.vx = this.riding ? this.vx : 0; this.vz = this.riding ? this.vz : 0; this.vy = 0; this.fallDist = 0; this.onGround = true; this.sprinting = false; liquidAt(world, this); }   // (in a car and so on; or on the Ferris wheel or in a bumper car: see 12s-carnival.js)
    else {
    if ((inp.sprint || inp.joySprint) && fz > 0.5 && !this.sneaking && (this.food > 6 || creative)) this.sprinting = true;
    if (fz <= 0.2 || this.sneaking || (this.collidedH && !this.flying)) this.sprinting = false;
    let speed = (this.flying ? (this.sprinting ? 21.6 : 10.9) : this.sneaking ? 1.3 : this.sprinting ? 5.6 : 4.317) * lifeSpeed();   // (a baby crawls along; see 12l-life.js)
    if ((this.inWater || this.inLava) && !this.flying) speed *= this.inLava ? 0.35 : 0.55 + enchLvl(this.inv[ARMOR_INV + 3], 'depth_strider') * 0.15;
    if (this.eatT > 0 || this.drawT > 0 || this.loadT > 0) speed *= 0.4;
    if (this.blocking) speed *= 0.35;
    if (!this.flying) { if (hasEffect(this, 'swiftness')) speed *= 1.4; if (hasEffect(this, 'slowness')) speed *= 0.6; }
    if (this.chill > 0) speed *= 0.45;
    if (this.onGround && !this.flying) { const under = BLOCKS[game.world.getBlock(Math.floor(this.x), Math.floor(this.y - 0.1), Math.floor(this.z))]; if (under && under.slow) speed *= under.slow; }   // soul sand
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const wx = (-sy * fz + cy * fx) * speed, wz = (-cy * fz - sy * fx) * speed;
    const ice = world.getBlock(Math.floor(this.x), Math.floor(this.y - 0.1), Math.floor(this.z)) === B.ICE;
    const acc = this.flying ? 6 : this.onGround ? (ice ? 2 : 14) : (this.inWater ? 6 : 2.4);
    this.vx += (wx - this.vx) * Math.min(1, acc * dt);
    this.vz += (wz - this.vz) * Math.min(1, acc * dt);
    if (this.flying) {
      const tv = (inp.jump ? 8 : 0) - (inp.sneak ? 8 : 0);
      this.vy += (tv - this.vy) * Math.min(1, 10 * dt);
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(this.vx), Math.abs(this.vz), Math.abs(this.vy)) * dt / 0.4));
      for (let i = 0; i < steps; i++) moveEntity(world, this, this.vx * dt / steps, this.vy * dt / steps, this.vz * dt / steps);
      liquidAt(world, this);
      if (this.onGround && !creative) this.flying = false;
      if (this.onGround && inp.sneak) this.flying = false;
      this.fallDist = 0;
    } else {
      if (inp.jump) {
        if (this.inWater || this.inLava) this.vy = Math.min(this.vy + 26 * dt, 3.4);
        else if (this.onGround && this.jumpCd <= 0) {
          this.vy = (hasEffect(this, 'leaping') ? 11.2 : 8.7) * Math.sqrt(Math.max(1, gravOf(world.map))); this.jumpCd = 0.12;   // (on Jupiter: a harder jump, to get as high)
          if (this.sprinting) { this.vx += -sy * 1.4; this.vz += -cy * 1.4; }
          this.addFoodExhaust(this.sprinting ? 0.8 : 0.2);
        }
      }
      if (this.sneaking && this.onGround) {
        let dx = this.vx * dt, dz = this.vz * dt;
        const st = 0.02;
        while (dx !== 0 && boxFree(world, this.x + dx, this.y - 0.6, this.z, this.w - 0.02, 0.58)) dx = Math.abs(dx) <= st ? 0 : dx - Math.sign(dx) * st;
        while (dz !== 0 && boxFree(world, this.x + dx, this.y - 0.6, this.z + dz, this.w - 0.02, 0.58)) dz = Math.abs(dz) <= st ? 0 : dz - Math.sign(dz) * st;
        this.vx = dx / dt; this.vz = dz / dt;
      }
      chuteStep(this);
      physicsStep(world, this, dt, 30);
      chuteStep(this);
      if (this.landed) {
        const safe = hasEffect(this, 'leaping') ? 5.5 : 3.5, fall = this.fallDist * Math.min(1, gravOf(world.map));   // (leaping: a softer landing too; on the Moon, much softer)
        if (fall > safe && !creative && !(this.partyT > 0)) this.damage(Math.floor(fall - safe + 0.5), 'fall');
        if (this.fallDist > 1.2) sfx('step_' + SOUND_OF(world.getBlock(Math.floor(this.x), Math.floor(this.y - 0.2), Math.floor(this.z))), this.x, this.y, this.z, 0.6);
        this.fallDist = 0;
      }
      if (this.onGround) this.fallDist = 0;
      if (game.settings.autoJump && this.onGround && this.collidedH && len > 0.3) {
        const dirx = wx / (speed || 1), dirz = wz / (speed || 1);
        if (boxFree(world, this.x + dirx * 0.45, this.y + 1.05, this.z + dirz * 0.45, this.w, this.h)) this.vy = world.map === 'moon' ? 5.2 : 8.7 * Math.sqrt(gravOf(world.map));   // (just up the step, even on the Moon or Jupiter)
      }
    }
    }
    const ls = lifeScaleOf(this);   // (smaller when you are little: see 12l-life.js)
    this.h = (this.sneaking ? 1.5 : 1.8) * Math.max(0.5, ls);
    const eyeT = (this.sneaking ? 1.27 : 1.62) * ls;
    this.eye += (eyeT - this.eye) * Math.min(1, dt * 12);
    this.collidedH = this.collidedH || false;
    const eb = world.getBlock(Math.floor(this.x), Math.floor(this.y + this.eye), Math.floor(this.z));
    this.headInWater = eb === B.WATER; this.headInLava = eb === B.LAVA;
    // walking animation and footsteps (none while riding)
    const hs = this.riding ? 0 : Math.hypot(this.vx, this.vz);
    this.walk += hs * dt * 2.6;
    this.walkAmt = lerp(this.walkAmt, this.onGround || this.flying ? Math.min(1, hs / 4.3) : 0, Math.min(1, dt * 8));
    if (this.onGround && hs > 1 && !this.sneaking) {
      this.stepT -= dt * hs;
      if (this.stepT <= 0) { this.stepT = 1.9; sfx('step_' + SOUND_OF(world.getBlock(Math.floor(this.x), Math.floor(this.y - 0.2), Math.floor(this.z))), this.x, this.y, this.z, 0.35); }
    }
    this.bob += hs * dt * 1.9;
    this.bobAmt = lerp(this.bobAmt, this.onGround && !this.flying ? Math.min(1, hs / 4.3) : 0, Math.min(1, dt * 6));
    if (hs > 0.5) this.bodyYaw = approachAngle(this.bodyYaw, Math.atan2(-this.vx, -this.vz), dt * 8);
    const d = ((this.yaw - this.bodyYaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (Math.abs(d) > 0.9) this.bodyYaw = this.yaw - Math.sign(d) * 0.9;
    if (this.swingP < 1) this.swingP = Math.min(1, this.swingP + dt * 3.3);
    const hid = this.heldId(), fam = hid === I.CROSSBOW_LOADED ? I.CROSSBOW : hid;
    if (fam !== this.lastHeld) { this.equip = 0; this.lastHeld = fam; this.drawT = 0; this.loadT = 0; heldTip(fam); wandHeld(this, fam); }
    if (this.lumos && game.view === 0 && Math.random() < 0.7 && PARTICLES.length < 1500) {   // the tip of the wand glows (Lumos)
      const [dx, dy, dz] = this.lookDir(), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), [ex, ey, ez] = this.eyePos();
      PARTICLES.push({ x: ex + dx * 0.55 + rx * 0.22, y: ey + dy * 0.55 - 0.12, z: ez + dz * 0.55 + rz * 0.22, vx: 0, vy: 0, vz: 0, life: 0.05, tile: TILE.spark_yellow, u: 0, v: 0, us: 16, size: 0.035, grav: 0, bright: 1 });
    }
    this.equip = Math.min(1, this.equip + dt * 5);
    this.vitals(dt, creative);
    this.interact(dt, creative);
  }
  vitals(dt, creative) {
    const world = game.world;
    if (!this.alive) return;
    if (this.y < -24) {
      if (creative) { this.y = Math.max(world.topSolid(Math.floor(this.x), Math.floor(this.z)), 70) + 3; this.vy = 0; this.flying = true; }
      else this.damage(1000, 'void');
      return;
    }
    tickEffects(this, dt);
    if (creative) { this.health = 20; this.food = 20; this.air = 10; return; }
    this.hazardT -= dt;
    if (this.inLava && this.hazardT <= 0) { this.hazardT = 0.5; this.damage(4, 'lava'); }
    if (this.hazardT <= 0) {
      collideBoxes(world, this.x - this.w - 0.05, this.y - 0.05, this.z - this.w - 0.05, this.x + this.w + 0.05, this.y + this.h, this.z + this.w + 0.05, _boxes);
      for (let i = 0; i < _boxes.length; i += 6) {
        const b = world.getBlock(Math.floor(_boxes[i]), Math.floor(_boxes[i + 1]), Math.floor(_boxes[i + 2]));
        if (b === B.CACTUS && this.x + this.w + 0.05 > _boxes[i] && this.x - this.w - 0.05 < _boxes[i + 3] && this.z + this.w + 0.05 > _boxes[i + 2] && this.z - this.w - 0.05 < _boxes[i + 5] && this.y < _boxes[i + 4] && this.y + this.h > _boxes[i + 1]) {
          this.hazardT = 0.5; this.damage(1, 'cactus'); break;
        }
      }
    }
    const space = !canBreatheHere(this);   // (on the Moon without a space helmet)
    if ((this.headInWater && !hasEffect(this, 'water_breathing') && !inSubmarine(this)) || space) {
      this.airT += dt;
      if (this.airT > 1.5 * (1 + enchLvl(this.inv[ARMOR_INV], 'respiration'))) { this.airT = 0; if (this.air > 0) this.air--; else this.damage(2, space ? 'space' : 'drown'); }
      if (this.air <= 3 && !space) snorkShareAir(game, this);   // (a Snork close by gives you some of its air)
      if (space && !this.toldSpace) { this.toldSpace = true; toast('There is no air on ' + (PLANETS[game.dim] || PLANETS.mars).name + '! Put on your space helmet, or get back in the rocket.', 4); }
    } else { this.airT = 0; if (this.air < 10) { this.regAirT = (this.regAirT || 0) + dt; if (this.regAirT > 0.2) { this.regAirT = 0; this.air++; } } }
    const diff = difficulty();
    const moving = Math.hypot(this.vx, this.vz) > 0.5;
    if (diff > 0) {
      this.foodT += dt * (this.sprinting ? 3 : moving ? 1 : 0.6);
      if (this.foodT >= 45) { this.foodT -= 45; this.food = Math.max(0, this.food - 1); }
    } else this.food = 20;
    if (this.health < 20 && (this.food >= 18 || diff === 0)) {
      this.regenT += dt;
      if (this.regenT >= (diff === 0 ? 1.5 : 3)) { this.regenT = 0; this.health = Math.min(20, this.health + 1); this.addFoodExhaust(6); }
    } else this.regenT = 0;
    if (this.food <= 0 && this.health > 1) {
      this.starveT += dt;
      if (this.starveT > 4) { this.starveT = 0; this.damage(1, 'starve'); }
    }
  }
  eyePos() { return [this.x, this.y + this.eye, this.z]; }
  lookDir() { const cp = Math.cos(this.pitch); return [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp]; }
  pickTarget() {
    const [ox, oy, oz] = this.eyePos(), [dx, dy, dz] = this.lookDir();
    const reach = game.mode === 'creative' ? 5.5 : 4.6;
    const hit = raycast(game.world, ox, oy, oz, dx, dy, dz, reach);
    let best = null, bt = hit ? hit.t : reach;
    for (const e of game.entities) {
      if (e.mob ? e.dead : !(e.vehicle || (e.type === 'proj' && e.kind === 'fireball'))) continue;
      if (e === this.riding || e.removed) continue;
      const pad = e.type === 'proj' ? 0.6 : 0, y0 = e.type === 'proj' ? e.y - pad : e.y;
      const t = rayBox(ox, oy, oz, dx, dy, dz, e.x - e.w - pad, y0, e.z - e.w - pad, e.x + e.w + pad, e.y + e.h + pad, e.z + e.w + pad);
      if (t >= 0 && t < bt) { bt = t; best = e; }
    }
    this.targetEnt = best;
    this.target = best ? null : hit;
  }
  interact(dt, creative) {
    const inp = game.input, world = game.world;
    if (this.useCd > 0) this.useCd -= dt;
    if (this.shotCd > 0) this.shotCd -= dt;
    if (this.breakCd > 0) this.breakCd -= dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.blockJolt > 0) this.blockJolt -= dt;
    if (!this.alive || game.uiOpen) { this.mining = null; this.eatT = 0; this.drawT = 0; this.blocking = false; this.blockT = 0; return; }
    this.pickTarget();
    if (carnInteract(game, this, inp)) { this.mining = null; return; }   // (playing a game at the carnival: a tap throws, or bops)
    const held = this.held(), hid = held ? held.id : 0;
    // a raised shield: held in the hand, or in the off-hand slot while the hand has nothing else to do
    const shield = shieldHand(this), tgtUse = this.target && !this.sneaking && this.isInteractive(this.target.id);
    const tEnt0 = this.targetEnt, entUse = tEnt0 && (['villager', 'snork', 'martian', 'blip', 'robot'].includes(tEnt0.type) || (tEnt0.type === 'student' && questWants(tEnt0)) || (tEnt0.vehicle && !this.riding));
    if (inp.use && shield && !this.riding && !tgtUse && !entUse && (shield === 'main' || offhandFree(this, hid))) {
      this.blockT += dt;
      this.blocking = this.blockT >= 0.15;
      this.mining = null; this.eatT = 0;
      inp.minePressed = false; inp.usePressed = false;
      return;
    }
    this.blockT = 0; this.blocking = false;
    // attack / mine
    if (inp.mine) {
      if (this.targetEnt) {
        this.mining = null;
        if (inp.minePressed || this.attackCd <= 0) {
          if (this.attackCd <= 0) {
            const tool = toolOf(hid), te = this.targetEnt;
            const dmg = (tool ? tool.dmg : 1) + enchLvl(held, 'sharpness') + (hasEffect(this, 'strength') ? 3 : 0);
            if (te.vehicle) { if (te.proxy) MP.sendHit(te, 1, this.x, this.z); else hitVehicle(game, te, game.mode, 'me'); }
            else if (te.type === 'proj') { if (te.proxy) MP.sendHit(te, 0, this.x, this.z); else deflectFireball(game, te, this.lookDir(), 'me'); }
            else {
              const kb = enchLvl(held, 'knockback'), fire = enchLvl(held, 'fire_aspect'), loot = enchLvl(held, 'looting');
              hurtMob(game, te, this.sprinting ? dmg + 1 : dmg, this.x, this.z, 'player', undefined, kb || fire || loot ? { kb: kb * 0.8, fire: fire * 4, loot } : undefined);
            }
            this.attackCd = 0.4;
            this.swing();
            if (wearsOnHit(tool) && te.mob && !creative) this.damageTool(tool.kind === 'sword' ? 1 : 2);
            this.addFoodExhaust(0.5);
          }
        }
      } else if (this.target && BLOCKS[this.target.id] && BLOCKS[this.target.id].hardness > 0 && !lifeCan('mine', !inp.minePressed)) { this.mining = null; if (inp.minePressed) this.swing(); }   // (too little to dig: Life Cycle)
      else if (this.target) {
        const t = this.target;
        if (creative) {
          if (this.breakCd <= 0 && !(toolOf(hid) && toolOf(hid).kind === 'sword')) { this.breakBlock(t.x, t.y, t.z, false); this.breakCd = 0.22; this.swing(); }
        } else {
          if (!this.mining || this.mining.x !== t.x || this.mining.y !== t.y || this.mining.z !== t.z || this.mining.id !== t.id) this.mining = { x: t.x, y: t.y, z: t.z, id: t.id, p: 0 };
          const bt = breakTime(t.id, hid, held);
          if (bt >= 0 && this.breakCd <= 0) {
            this.mining.p += dt / Math.max(bt, 0.05);
            if (this.swingP >= 0.6) this.swing();
            this.digSndT -= dt;
            if (this.digSndT <= 0) { this.digSndT = 0.24; sfx('dig_' + SOUND_OF(t.id), t.x + 0.5, t.y + 0.5, t.z + 0.5, 0.5); blockParticles(t.x, t.y, t.z, t.id, 2, false); }
            if (this.mining.p >= 1) { this.breakBlock(t.x, t.y, t.z, true); this.mining = null; this.breakCd = 0.18; }
          }
        }
      } else { this.mining = null; if (inp.minePressed) this.swing(); }
    } else this.mining = null;
    inp.minePressed = false;
    // talk to a villager
    const tEnt = this.targetEnt;
    // in a race on Mars: a tap uses your pickup
    if (inp.use && inp.usePressed && RACE && RACE.me.in && RACE.state === 'run' && this.riding && !this.seat) {
      if (this.useCd <= 0) { this.useCd = 0.3; raceUsePickup(game, this); }
      inp.use = false; inp.usePressed = false;
      return;
    }
    // tap a Hogwarts student who has a quest for you (or is waiting for one you took)
    if (inp.use && inp.usePressed && tEnt && tEnt.type === 'student' && this.useCd <= 0 && !tEnt.dead && questTalk(tEnt)) {
      this.swing(); this.useCd = 0.4;
      inp.use = false; inp.usePressed = false;
      return;
    }
    // tap your alien pet: feed it, or tell it to sit or follow
    if (inp.use && inp.usePressed && tEnt && tEnt.type === 'blip' && this.useCd <= 0 && !tEnt.dead) {
      this.swing(); petTap(game, this, tEnt, hid, creative); this.useCd = 0.4;
      inp.use = false; inp.usePressed = false;
      return;
    }
    // tap a Martian: a present for something from Earth (the race marshal starts a race)
    if (inp.use && inp.usePressed && tEnt && tEnt.type === 'martian' && this.useCd <= 0 && !tEnt.dead) {
      this.swing(); martianTap(game, this, tEnt, hid, creative); this.useCd = 0.4;
      inp.use = false; inp.usePressed = false;
      return;
    }
    if (inp.use && tEnt && tEnt.type === 'villager' && this.useCd <= 0 && !tEnt.dead) {
      this.swing(); if (tEnt.prof === 'carnie') carnieTap(game, tEnt); else if (!questTalk(tEnt, ['Trade instead', () => openTrade(tEnt)])) openTrade(tEnt); this.useCd = 0.3;   // (a villager with a quest asks first; the carnival's people run its rides and games)
      inp.use = false; inp.usePressed = false;
      return;
    }
    // tap your robot: it does the next thing (follow, guard, collect, stay)
    if (inp.use && inp.usePressed && tEnt && tEnt.type === 'robot' && this.useCd <= 0 && !tEnt.dead) {
      this.swing(); robotTap(game, this, tEnt); this.useCd = 0.3;
      inp.use = false; inp.usePressed = false;
      return;
    }
    // give a Snork a fish: it gives you a present back
    if (inp.use && inp.usePressed && tEnt && tEnt.type === 'snork' && this.useCd <= 0 && !tEnt.dead) {
      this.swing(); snorkGift(game, this, tEnt, hid, creative); this.useCd = 0.4;
      inp.use = false; inp.usePressed = false;
      return;
    }
    // holding the Quaffle (at Hogwarts): a tap throws it
    if (inp.use && inp.usePressed && this.useCd <= 0 && quaffleHeld(game)) { inp.usePressed = false; inp.use = false; this.useCd = 0.4; throwQuaffle(game, this); return; }
    // in a rocket: a tap starts the countdown
    if (this.riding && this.riding.type === 'rocket' && inp.use) {
      if (inp.usePressed && this.useCd <= 0) { this.useCd = 0.5; rocketLaunch(game, this, this.riding); }
      inp.usePressed = false;
      return;
    }
    // get into a minecart or car; in the car, a tap honks the horn
    if (inp.use && inp.usePressed && tEnt && tEnt.vehicle && !this.riding) { this.swing(); mountVehicle(game, tEnt); inp.use = false; inp.usePressed = false; return; }
    if (this.riding && this.riding.type === 'train' && !this.seat && inp.use) {   // driving a train: a tap sounds the horn
      if (inp.usePressed && this.useCd <= 0) { this.useCd = 0.8; sfx('trainHorn', this.x, this.y + 1, this.z); if (game.net) MP.localFx('sfx', this.x, this.y + 1, this.z, SFX_NET.indexOf('trainHorn')); }
      inp.usePressed = false;
      return;
    }
    if (this.riding && this.riding.type === 'saucer' && !this.seat && inp.use) {   // flying a saucer: a tap switches its tractor beam on and off
      if (inp.usePressed && this.useCd <= 0) { this.useCd = 0.5; saucerBeam(game, this, this.riding); }
      inp.usePressed = false;
      return;
    }
    if (this.riding && this.riding.type === 'tank' && !this.seat && inp.use) {   // in a tank: a tap fires a paint shell
      if (inp.usePressed && this.useCd <= 0) { this.useCd = 0.7; tankFire(game, this, this.riding); }
      inp.usePressed = false;
      return;
    }
    if (this.riding && (this.riding.type === 'car' || this.riding.type === 'golfcart' || this.riding.type === 'buggy' || this.riding.type === 'flycar' || this.riding.type === 'submarine') && inp.use) {   // (in a submarine: a sonar ping)
      if (inp.usePressed && this.useCd <= 0) {
        this.useCd = 0.5;
        if (this.riding.type === 'submarine') sonarPing(game, this);
        else { sfx('honk', this.x, this.y + 1, this.z); if (game.net) MP.localFx('sfx', this.x, this.y + 1, this.z, SFX_NET.indexOf('honk')); }
      }
      inp.usePressed = false;
      return;
    }
    const interactive = this.target && !this.sneaking && this.isInteractive(this.target.id);
    // Journal 3 (Declan Falls): open it
    if (hid === I.JOURNAL && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { inp.usePressed = false; inp.use = false; this.useCd = 0.3; this.swing(); openJournal(); return; }
    // a book of building plans: open it
    if (hid === I.PLAN_BOOK && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { inp.usePressed = false; inp.use = false; this.useCd = 0.3; this.swing(); openPlans(); return; }
    // a magic wand: tap to cast its spell
    if (hid === I.GHOST_TRAP && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { inp.usePressed = false; this.useCd = throwTrap(game, this); return; }
    if ((hid === I.PROTON_PACK || hid === I.GHOST_DETECTOR) && inp.use && !interactive) { if (inp.usePressed && !atGhost()) toast(hid === I.PROTON_PACK ? 'The proton pack only works where there are ghosts: in the Ghostbusters city!' : 'No ghosts to find here. Try the Ghostbusters city!', 3); inp.usePressed = false; return; }   // (the stream itself: see ghostTick)
    if (hid === I.LASER && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { inp.usePressed = false; this.useCd = fireLaser(game, this); return; }
    if (hid === I.WAND && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { inp.usePressed = false; this.useCd = castSpell(game, this); return; }
    // bows and crossbows
    const rtool = toolOf(hid);
    if (rtool && rtool.ranged && !(interactive && inp.usePressed && !this.drawT && !this.loadT)) { this.useRanged(inp, hid, rtool, dt, creative); inp.usePressed = false; return; }
    // throw an ender pearl; a fire charge lights a portal frame, or flies off as a little fireball
    if ((hid === I.ENDER_PEARL || hid === I.FIRE_CHARGE || hid === I.XP_BOTTLE) && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) {
      this.useCd = 0.6; inp.usePressed = false;
      if (hid === I.ENDER_PEARL && (this.riding || CARN.seat)) { toast('Get out first, then throw the pearl!', 3); return; }   // (it can't take you out of a seat, so it isn't used up)
      const t = this.target;
      if (hid === I.FIRE_CHARGE && t && t.face >= 0 && lightPortalAt(game, t.x + DX[t.face], t.y + DY[t.face], t.z + DZ[t.face])) sfx('portalLight', t.x + 0.5, t.y + 1, t.z + 0.5);
      else if (hid === I.ENDER_PEARL || hid === I.XP_BOTTLE) { playerShoot(game, hid === I.ENDER_PEARL ? 'pearl' : 'xpb', hid === I.ENDER_PEARL ? 24 : 16, {}); sfx('pearlThrow', this.x, this.y + 1.5, this.z); if (MP.role === 'host') MP.sfx('pearlThrow', this.x, this.y + 1.5, this.z); }
      else { playerShoot(game, 'charge', 18, {}); sfx('ghastShoot', this.x, this.y + 1.5, this.z, 0.6); if (MP.role === 'host') MP.sfx('ghastShoot', this.x, this.y + 1.5, this.z); }
      this.swing();
      if (!creative) this.consumeHeld(1);
      return;
    }
    // put a boat or a submarine on the water you are pointing at (on land, it goes on top of a block, below)
    if ((hid === I.BOAT || hid === I.SUBMARINE) && inp.use && inp.usePressed && this.useCd <= 0 && !interactive && !this.riding) {
      const type = hid === I.BOAT ? 'boat' : 'submarine', spot = waterSpot(this, type);
      if (spot && placeBoat(game, this, type, spot, creative)) { this.useCd = 0.3; inp.usePressed = false; return; }
    }
    // cast a fishing rod, or reel it in
    if (hid === I.FISHING_ROD && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) { this.swing(); useRod(game, this, creative); this.useCd = 0.3; inp.usePressed = false; return; }
    // throw a splash potion; fill a glass bottle at some water
    const pot = potionOf(hid);
    if (pot && pot.splash && inp.use && inp.usePressed && this.useCd <= 0 && !interactive) {
      this.useCd = 0.5; inp.usePressed = false;
      playerShoot(game, 'potion', 14, { pk: pot.k });
      sfx('pearlThrow', this.x, this.y + 1.5, this.z); if (MP.role === 'host') MP.sfx('pearlThrow', this.x, this.y + 1.5, this.z);
      this.swing();
      if (!creative) this.consumeHeld(1);
      return;
    }
    if (hid === I.GLASS_BOTTLE && inp.use && inp.usePressed && this.useCd <= 0 && !interactive && waterInReach(this)) {
      this.useCd = 0.3; inp.usePressed = false;
      if (!creative) this.consumeHeld(1);
      const left = this.give(potionId(0, false), 1);
      if (left) dropItem(game, this.x, this.y + 1, this.z, potionId(0, false), 1, true);
      sfx('bottleFill', this.x, this.y + 1, this.z); this.swing();
      return;
    }
    // read a book, or write in one
    if ((hid === I.WRITABLE_BOOK || hid === I.WRITTEN_BOOK) && inp.use && inp.usePressed && !interactive) { this.swing(); openBook(this.sel); inp.usePressed = false; return; }
    if (isTale(hid) && inp.use && inp.usePressed && !interactive) { this.swing(); openTale(hid); inp.usePressed = false; return; }
    // put on armor
    if (inp.use && inp.usePressed && armorOf(hid) && !interactive && this.useCd <= 0) { equipArmor(this); this.swing(); this.useCd = 0.3; inp.usePressed = false; return; }
    // use / place / eat
    const food = hid >= 256 && ITEMS[hid].food, drink = pot && !pot.splash;
    if (inp.use && (drink || (food && (this.food < 20 || creative))) && !(this.target && !this.sneaking && this.isInteractive(this.target.id))) {
      this.eatT += dt;
      this.eatSndT -= dt;
      if (this.eatSndT <= 0) { this.eatSndT = drink ? 0.3 : 0.22; sfx(drink ? 'drink' : 'eat'); }
      if (this.eatT >= 1.6) {
        this.eatT = 0;
        if (drink) {
          potionOnPlayer(this, pot.k, 1);
          if (!creative) { const s = this.inv[this.sel]; if (s.count > 1) { s.count--; this.give(I.GLASS_BOTTLE, 1); } else this.inv[this.sel] = { id: I.GLASS_BOTTLE, count: 1 }; game.ui.dirty = true; }
        } else {
          this.food = Math.min(20, this.food + ITEMS[hid].food);
          if (ITEMS[hid].poison) giveEffect(this, 'poison', ITEMS[hid].poison);   // a pufferfish!
          if (!creative) this.consumeHeld(1);
          sfx('burp');
        }
      }
    } else this.eatT = 0;
    if (inp.use && this.useCd <= 0 && (!food || (interactive && inp.usePressed && !BLOCKS[this.target.id].tnt))) {   // (with food in your hand a tap still opens doors and chests; holding on to eat doesn't)
      if (this.useBlock(hid, creative)) { this.useCd = inp.usePressed ? 0.25 : 0.22; }
      else if (inp.usePressed) this.useCd = 0.1;
    }
    inp.usePressed = false;
  }
  isInteractive(id) {
    return IS_DOOR[id] || isGarage(id) || id === B.CRAFTING_TABLE || id === B.FURNACE || id === B.FURNACE_LIT || id === B.CHEST || id === B.BED || !!(BLOCKS[id] && BLOCKS[id].tnt) ||
      id === B.LEVER || id === B.BUTTON || id === B.DISPENSER || id === B.ENCH_TABLE || id === B.SIGN || id === B.BREWING_STAND || id === B.TV || id === B.BOARD || id === B.SORTING_HAT || id === B.MONITOR;
  }
  /* bows: hold to pull back and let go to shoot (a quick tap is a quick shot); crossbows: tap to load, tap to fire */
  useRanged(inp, hid, tool, dt, creative) {
    const s = this.inv[this.sel];
    if (tool.kind === 'bow') {
      if (inp.useOnce && !this.drawT) { if (this.shotCd <= 0) { if (this.hasArrow(creative)) this.shootArrow(0.7, false, 'bow', s); else this.noArrows(); } return; }
      if (inp.use) {
        if (!this.drawT) { if (!this.hasArrow(creative)) { if (inp.usePressed) this.noArrows(); return; } sfx('bowDraw', this.x, this.y + 1.5, this.z); }
        this.drawT += dt;
        return;
      }
      if (this.drawT > 0) {
        const t = Math.min(1, this.drawT), power = (t * t + 2 * t) / 3;
        this.drawT = 0;
        if (power >= 0.12 && this.hasArrow(creative)) this.shootArrow(power, power >= 1, 'bow', s);
      }
      return;
    }
    if (hid === I.CROSSBOW_LOADED) {
      if (inp.usePressed && this.shotCd <= 0) { this.shootArrow(1, true, 'crossbow', s); s.id = I.CROSSBOW; game.ui.dirty = true; }
      return;
    }
    if (inp.use || this.loadT > 0) {   // a tap starts loading, and it finishes by itself
      if (!this.loadT) { if (!this.hasArrow(creative)) { if (inp.usePressed) this.noArrows(); return; } sfx('crossbowLoad', this.x, this.y + 1.5, this.z); }
      this.loadT += dt;
      if (this.loadT >= 1.25 - 0.25 * enchLvl(s, 'quick_charge')) {
        this.loadT = 0;
        if (!this.hasArrow(creative)) { this.noArrows(); return; }   // (the arrows were put away while it was loading)
        if (!creative) this.takeArrow();
        s.id = I.CROSSBOW_LOADED; game.ui.dirty = true; sfx('crossbowLoaded', this.x, this.y + 1.5, this.z);
      }
    }
  }
  hasArrow(creative) { return creative || this.inv.some(s => s && s.id === I.ARROW); }
  takeArrow() {
    const i = this.inv.findIndex(s => s && s.id === I.ARROW);
    if (i < 0) return;
    if (--this.inv[i].count <= 0) this.inv[i] = null;
    game.ui.dirty = true;
  }
  noArrows() { if (!this.arrowTipT || game.t - this.arrowTipT > 6) { this.arrowTipT = game.t; toast('You need arrows. Craft them from flint, a stick and a feather.', 3); } }
  /* st: the bow or crossbow, for its enchantments */
  shootArrow(power, crit, kind, st) {
    const creative = game.mode === 'creative', xbow = kind === 'crossbow', inf = !xbow && enchLvl(st, 'infinity') > 0;
    const vel = xbow ? 50 : 12 + 36 * power, pw = enchLvl(st, 'power');
    const dmg = xbow ? 9 : Math.round((2 + 4 * power) * (pw ? 1 + 0.25 * (pw + 1) : 1)) + (crit ? 2 : 0);
    const o = { dmg, crit, pickup: !creative && !inf, snd: xbow ? 'crossbowShoot' : 'bowShoot', kb: enchLvl(st, 'punch'), fire: enchLvl(st, 'flame') ? 5 : 0 };
    playerShoot(game, 'arrow', vel, o);
    if (xbow && enchLvl(st, 'multishot')) for (const off of [-0.18, 0.18]) playerShoot(game, 'arrow', vel, Object.assign({}, o, { yawOff: off, pickup: false }));
    if (!creative) { if (!xbow && !inf) this.takeArrow(); this.damageTool(1); }
    const snd = xbow ? 'crossbowShoot' : 'bowShoot';
    sfx(snd, this.x, this.y + 1.5, this.z);
    if (MP.role === 'host') MP.sfx(snd, this.x, this.y + 1.5, this.z);
    this.shotCd = xbow ? 0.3 : 0.45;
  }
  useBlock(hid, creative) {
    const t = this.target, world = game.world;
    if (!t) return false;
    if (!this.sneaking || !hid) {
      if (t.id === B.CRAFTING_TABLE) { this.swing(); game.openScreen('craft'); return true; }
      if (t.id === B.FURNACE || t.id === B.FURNACE_LIT) { this.swing(); const tile = MP.useTile(t.x, t.y, t.z, 'furnace'); if (tile) game.openScreen('furnace', tile); return true; }
      if (t.id === B.CHEST) { this.swing(); const tile = MP.useTile(t.x, t.y, t.z, 'chest'); if (tile) { sfx('chest'); game.openScreen('chest', tile); } return true; }
      if (t.id === B.BED) { game.trySleep(t.x, t.y, t.z); return true; }
      if (BLOCKS[t.id].tnt) {
        if (MP.role === 'guest') MP.send({ t: 'tnt', x: t.x, y: t.y, z: t.z });
        else igniteTNT(game, t.x, t.y, t.z);
        this.swing(); return true;
      }
      if (t.id === B.LEVER || t.id === B.BUTTON) { useSwitch(game, t.x, t.y, t.z, t.id); this.swing(); return true; }
      if (t.id === B.ENCH_TABLE) { this.swing(); openEnchant(t.x, t.y, t.z); return true; }
      if (t.id === B.BREWING_STAND) { this.swing(); const tile = MP.useTile(t.x, t.y, t.z, 'brew'); if (tile) game.openScreen('brew', tile); return true; }
      if (t.id === B.SIGN) { this.swing(); openSign(t.x, t.y, t.z); return true; }
      if (t.id === B.SORTING_HAT) { this.swing(); sortingHat(game, t.x, t.y, t.z); return true; }
      if (t.id === B.TV) { this.swing(); useTV(game, t.x, t.y, t.z); return true; }
      if (t.id === B.MONITOR) { this.swing(); useMonitor(game, t.x, t.y, t.z); return true; }
      if (t.id === B.BOARD) { this.swing(); openBoard(t.x, t.y, t.z); return true; }
      if (t.id === B.DISPENSER) { this.swing(); const tile = MP.useTile(t.x, t.y, t.z, 'dispenser'); if (tile) { sfx('chest', t.x + 0.5, t.y + 0.5, t.z + 0.5); game.openScreen('dispenser', tile); } return true; }
      if (IS_DOOR[t.id] || (isGarage(t.id) && hid !== B.GARAGE_DOOR)) { useDoor(game, this, t); this.swing(); return true; }   // (holding garage door panels, you put more up)
    }
    if (hid === I.FLINT_AND_STEEL && t.face >= 0) {
      const fx = t.x + DX[t.face], fy = t.y + DY[t.face], fz = t.z + DZ[t.face];
      this.swing();
      sfx('flint', fx + 0.5, fy + 0.5, fz + 0.5);
      const p = lightPortalAt(game, fx, fy, fz);
      if (p) sfx('portalLight', fx + 0.5, fy + 0.5, fz + 0.5);
      else if (isSpace(game.dim) && findPortalFrame(game.world, fx, fy, fz)) toast("A portal won't light out in space. Fly home in the rocket!", 4);
      else if (this.inv[this.sel] && !this.usedFlint) { this.usedFlint = true; toast('Build an obsidian frame (at least 4 wide and 5 tall), then light it inside.', 4); }
      smokeParticles(fx + 0.5, fy + 0.3, fz + 0.5, p ? 14 : 4, p ? 0.8 : 0.15, false);
      if (!creative) this.damageTool(1);
      return true;
    }
    if (hid === I.PORTAL_KIT && t.face === 2) {   // a Portal Kit: a lit portal is built where you tap
      this.swing();
      if (usePortalKit(game, this, t.x, t.y + 1, t.z) && !creative) this.consumeHeld(1);
      return true;
    }
    if (hid === I.ALIEN_EGG && t.face === 2) {   // set a Blip's egg down (on top of a block): it hatches after a little while
      const rx = t.x + 0.5, ry = t.y + 1, rz = t.z + 0.5;
      if (!boxFree(world, rx, ry, rz, 0.3, 0.6)) return false;
      placeEgg(game, this, rx, ry, rz);
      this.swing();
      if (!creative) this.consumeHeld(1);
      return true;
    }
    if (hid === I.ROBOT && t.face === 2) {   // let your robot out (on top of a block)
      const rx = t.x + 0.5, ry = t.y + 1, rz = t.z + 0.5;
      if (!boxFree(world, rx, ry, rz, 0.3, 1.15)) return false;
      placeRobot(game, this, this.inv[this.sel], rx, ry, rz);
      this.swing();
      if (!creative) this.consumeHeld(1);
      return true;
    }
    const egg = hid >= 256 && ITEMS[hid] && ITEMS[hid].egg;
    if (egg && t.face >= 0) {
      const ex = t.x + DX[t.face] + 0.5, ey = t.y + DY[t.face], ez = t.z + DZ[t.face] + 0.5;
      if (MP.role === 'guest') MP.send({ t: 'egg', m: egg, x: ex, y: ey, z: ez });
      else spawnMob(game, egg, ex, ey, ez, { home: [ex, ez] });
      this.swing();
      if (!creative) this.consumeHeld(1);
      return true;
    }
    if (hid >= 256 && ITEMS[hid] && ITEMS[hid].door && t.face >= 0) return placeDoor(game, this, hid, t, creative);
    if (hid === B.GARAGE_DOOR && t.face >= 0) return placeGarage(game, this, t, creative);
    if ((hid === I.MINECART || hid === I.TRAIN || hid === I.CAR || hid === I.BOAT || hid === I.SUBMARINE || hid === I.FLYING_CAR || hid === I.BROOM || hid === I.ROCKET || hid === I.PLANE || hid === I.JET || hid === I.AIRLINER || hid === I.GOLF_CART || hid === I.BUGGY || hid === I.SAUCER || hid === I.SANDBOARD || isTankItem(hid)) && t.face >= 0) {
      const type = hid === I.TRAIN ? 'train' : hid === I.CAR ? 'car' : hid === I.BOAT ? 'boat' : hid === I.SUBMARINE ? 'submarine' : hid === I.FLYING_CAR ? 'flycar' : hid === I.BROOM ? 'broom' : hid === I.ROCKET ? 'rocket' : hid === I.PLANE ? 'plane' : hid === I.JET ? 'jet' : hid === I.AIRLINER ? 'airliner' : hid === I.GOLF_CART ? 'golfcart' : hid === I.BUGGY ? 'buggy' : hid === I.SAUCER ? 'saucer' : hid === I.SANDBOARD ? 'sandboard' : isTankItem(hid) ? 'tank' : 'minecart';
      let vx = t.x + 0.5, vy = t.y + 1, vz = t.z + 0.5;
      if (hid === I.MINECART || hid === I.TRAIN) {
        if (t.id !== B.RAIL) { if (!this.toldRails) { this.toldRails = true; toast((hid === I.TRAIN ? 'Trains' : 'Minecarts') + ' go on rails. Put some rails down first.', 3); } return false; }
        vy = t.y + 0.0625;
      } else {
        if (t.face !== 2 && !BLOCKS[t.id].replaceable) return false;   // on top of a block
        if (BLOCKS[t.id].replaceable) vy = t.y;
        if (!boxFree(world, vx, vy, vz, VEHICLES[type].w, Math.min(VEHICLES[type].h, 1))) return false;
      }
      if (MP.role === 'guest') MP.send({ t: 'veh+', k: type, at: [r2(vx), r2(vy), r2(vz)], yaw: r2(this.yaw), c: hid - I.TANK });
      else spawnVehicle(game, type, vx, vy, vz, this.yaw, hid - I.TANK);
      sfx(type === 'boat' ? 'place_wood' : 'place_metal', vx, vy, vz); this.swing();
      if (!creative) this.consumeHeld(1);
      return true;
    }
    if (!hid || hid >= 256) return false;
    if (!lifeCan('build')) return false;   // (only grown-ups build, in the Life Cycle world)
    let px = t.x + DX[t.face], py = t.y + DY[t.face], pz = t.z + DZ[t.face];
    if (t.face < 0) return false;
    if (hid === B.FLAG) {   // a flag stands on top of a block, turned toward you
      if (t.face !== 2 && !BLOCKS[t.id].replaceable) return false;
      if (BLOCKS[t.id].replaceable && !LIQUID[t.id]) { px = t.x; py = t.y; pz = t.z; }
      const cur = world.getBlock(px, py, pz), data = Math.round(this.yaw / (Math.PI / 8)) & 15;
      if (py < 0 || py >= WH || cur === B.UNLOADED || !(cur === B.AIR || BLOCKS[cur].replaceable) || !world.canStay(px, py, pz, hid, data)) return false;
      world.setBlock(px, py, pz, hid, data, true);
      sfx('place_wood', px + 0.5, py + 0.5, pz + 0.5);
      if (game.net) MP.localFx('place', px, py, pz, hid);
      this.swing();
      if (!creative) this.consumeHeld(1);
      const fk = game.dim === 'moon' ? 'moonFlag' : 'flag_' + game.dim;
      if (isSpace(game.dim) && !game.stats[fk]) { game.stats[fk] = 1; const line = playerName() + ' put up a flag on ' + PLANETS[game.dim].name + '!'; chat(line, '#ffd24a'); sfx('levelUp'); if (game.net) MP.system(line); }
      return true;
    }
    if (hid === B.CAMERA) {   // on top of a block: on its stand, looking at you; on a side: out from the wall, looking away from it
      if (t.face === 3) return false;
      const onTop = t.face === 2 || (BLOCKS[t.id].replaceable && !LIQUID[t.id]);
      if (BLOCKS[t.id].replaceable && !LIQUID[t.id]) { px = t.x; py = t.y; pz = t.z; }
      const cur = world.getBlock(px, py, pz), data = onTop ? Math.round(this.yaw / (Math.PI / 8)) & 15 : 16 + FRONT_FACE.indexOf(t.face);
      if (py < 0 || py >= WH || cur === B.UNLOADED || !(cur === B.AIR || BLOCKS[cur].replaceable) || !world.canStay(px, py, pz, hid, data)) return false;
      world.setBlock(px, py, pz, hid, data, true);
      sfx('place_metal', px + 0.5, py + 0.5, pz + 0.5);
      if (game.net) MP.localFx('place', px, py, pz, hid);
      this.swing();
      if (!creative) this.consumeHeld(1);
      if (!game.stats.camera) { game.stats.camera = 1; toast('Camera up! Watch it on a Camera Monitor (make one from a TV and an iron ingot).', 5); }
      return true;
    }
    if (hid === B.SIGN || hid === B.BOARD) {   // on top of a block: standing, turned toward you; on a side: hung on the wall
      if (t.face === 3) return false;
      if (BLOCKS[t.id].replaceable && !LIQUID[t.id]) { px = t.x; py = t.y; pz = t.z; }
      const cur = world.getBlock(px, py, pz);
      if (py < 0 || py >= WH || cur === B.UNLOADED || !(cur === B.AIR || BLOCKS[cur].replaceable)) return false;
      const onTop = t.face === 2 || (BLOCKS[t.id].replaceable && !LIQUID[t.id]);   // (in place of tall grass, it stands)
      const data = onTop ? Math.round(this.yaw / (Math.PI / 8)) & 15 : 16 + FRONT_FACE.indexOf(t.face);
      if (!world.canStay(px, py, pz, hid, data)) return false;
      world.setBlock(px, py, pz, hid, data, true);
      sfx('place_wood', px + 0.5, py + 0.5, pz + 0.5);
      if (game.net) MP.localFx('place', px, py, pz, hid);
      this.swing();
      if (!creative) this.consumeHeld(1);
      if (hid === B.SIGN) openSign(px, py, pz); else openBoard(px, py, pz);
      return true;
    }
    if (BLOCKS[t.id].replaceable && t.id !== hid && !LIQUID[t.id]) { px = t.x; py = t.y; pz = t.z; }
    if (py < 0 || py >= WH) return false;
    const cur = world.getBlock(px, py, pz);
    if (cur === B.UNLOADED || !(cur === B.AIR || BLOCKS[cur].replaceable)) return false;
    if (SOLID[hid]) {
      const bb = BLOCKS[hid].box || [0, 0, 0, 1, 1, 1];
      const x0 = px + bb[0], y0 = py + bb[1], z0 = pz + bb[2], x1 = px + bb[3], y1 = py + bb[4], z1 = pz + bb[5];
      const hits = e => e.x + e.w > x0 && e.x - e.w < x1 && e.y + e.h > y0 && e.y < y1 && e.z + e.w > z0 && e.z - e.w < z1;
      if (hits(this)) return false;
      for (const e of game.entities) if (e.mob && !e.dead && hits(e)) return false;
    }
    let data = 0;
    if (BLOCKS[hid].facing) data = facingFromYaw(this.yaw);
    if (hid === B.DISPENSER && Math.abs(this.pitch) > 0.9) data = this.pitch < 0 ? 4 : 5;   // looking down at it: it faces up at you
    if (hid === B.DIG_TNT) data = this.pitch < -0.9 ? 5 : this.pitch > 0.9 ? 4 : (facingFromYaw(this.yaw) + 2) & 3;   // it digs the way you are looking
    if (hid === B.LEVER || hid === B.BUTTON) {   // stuck to the side you clicked
      if (t.face < 0) return false;
      data = t.face ^ 1;
      if (!world.canStay(px, py, pz, hid, data)) return false;
    } else if (hid === B.TORCH) {
      if (t.face === 3) return false;
      data = t.face === 2 ? 0 : ({ 0: 1, 1: 2, 4: 3, 5: 4 })[t.face];
      if (!world.canStay(px, py, pz, hid, data)) { data = 0; if (!world.canStay(px, py, pz, hid, 0)) return false; }
    } else if (!world.canStay(px, py, pz, hid, data)) return false;
    if (cur !== B.AIR && !LIQUID[cur]) world.setBlock(px, py, pz, B.AIR, 0, true);
    if (hid === B.RAIL) shapeRail(world, px, py, pz, this.yaw);
    else world.setBlock(px, py, pz, hid, data, true);
    if (hid === B.STATION) stationPlaced(game, px, py, pz);   // (a platform along the track, with a sign)
    if (hid === B.CHEST) world.getTile(px, py, pz, 'chest');
    if (hid === B.FURNACE) world.getTile(px, py, pz, 'furnace');
    if (hid === B.PUMPKIN || hid === B.JACK_O_LANTERN) golemBuildCheck(game, px, py, pz);   // on a T of iron blocks: an iron golem
    sfx('place_' + SOUND_OF(hid), px + 0.5, py + 0.5, pz + 0.5);
    if (game.net) MP.localFx('place', px, py, pz, hid);
    this.swing();
    if (!creative) this.consumeHeld(1);
    if (game.stats) game.stats.placed = (game.stats.placed || 0) + 1;
    return true;
  }
  breakBlock(x, y, z, drops) {
    const world = game.world, id = world.getBlock(x, y, z);
    if (!id || id === B.UNLOADED) return;
    if (MP.role === 'host' && isBoxBlock(id)) {
      const t = world.tiles.get(tileKey(x, y, z)), by = t && MP.tileUser(t, 'host');
      if (by) { toast(by + ' is using this ' + boxName(id) + '.', 2.5); return; }
    }
    const hid = this.heldId();
    let repl = B.AIR;
    if (id === B.ICE && game.mode === 'survival' && SOLID[world.getBlock(x, y - 1, z)]) repl = B.WATER;
    world.byHand = true;   // (what is in it, and what pops off it, falls for whoever dug it: see wireWorld)
    world.setBlock(x, y, z, repl, 0, true);
    world.byHand = false;
    sfx('break_' + SOUND_OF(id), x + 0.5, y + 0.5, z + 0.5);
    blockParticles(x, y, z, id, 14, true);
    if (game.net) MP.localFx('break', x, y, z, id);
    if (drops) {
      const st = this.held(), got = blockDrops(id, hid, st);
      if (MP.role === 'guest' && isBoxBlock(id)) MP.waitBox(x, y, z, id, got);   // (it drops once the host has let it go: someone may be using it)
      else for (const [did, n] of got) dropItem(game, x + 0.5, y + 0.4, z + 0.5, did, n);
      const xp = BLOCKS[id].xp;   // ores give experience (not when Silk Touch keeps the ore whole), and so does breaking a monster spawner
      if (xp && (id === B.SPAWNER || (got.length && got[0][0] !== id))) dropXp(game, x + 0.5, y + 0.5, z + 0.5, randInt(xp[0], xp[1]));
      if (id === B.SPAWNER) toast('You broke the monster spawner: no more monsters from it!', 3);
      const tool = toolOf(hid);
      if (wearsOnHit(tool) && BLOCKS[id].hardness > 0) this.damageTool(tool.kind === 'sword' ? 2 : 1);
      this.addFoodExhaust(0.1);
    }
    if (game.stats) game.stats.mined = (game.stats.mined || 0) + 1;
  }
  consumeHeld(n) {
    const s = this.inv[this.sel];
    if (!s) return;
    s.count -= n;
    if (s.count <= 0) this.inv[this.sel] = null;
    game.ui.dirty = true;
  }
  damageTool(n) {
    const s = this.inv[this.sel], tool = s && toolOf(s.id);
    if (!tool) return;
    if (unbroken(s)) return;   // Unbreaking
    s.dmg = (s.dmg || 0) + n;
    if (s.dmg >= tool.dur) { this.inv[this.sel] = null; sfx('toolBreak'); }
    game.ui.dirty = true;
  }
  /* ex: the stack it came from, for its wear and tag (enchantments, a book's pages) */
  /* how many more of id fit in the bag and hotbar (stacked as give would) */
  room(id) {
    const max = maxStack(id);
    let n = 0;
    for (let i = 0; i < 36; i++) { const s = this.inv[i]; if (!s) n += max; else if (s.id === id && !s.tag && !toolOf(id)) n += Math.max(0, max - s.count); }
    return n;
  }
  give(id, count, ex) {
    const max = maxStack(id), plain = !(ex && (ex.dmg || ex.tag));
    let left = count;
    for (const pass of [0, 1]) {
      for (let i = 0; i < 36 && left > 0; i++) {
        const s = this.inv[i];
        if (pass === 0 && plain && s && s.id === id && !s.tag && s.count < max && !toolOf(id)) { const k = Math.min(max - s.count, left); s.count += k; left -= k; }
        if (pass === 1 && !s) { const k = Math.min(max, left); this.inv[i] = plain ? { id, count: k } : cloneStack(Object.assign({}, ex, { id }), k); left -= k; }
      }
    }
    if (left !== count) game.ui.dirty = true;
    return left;
  }
  dropHeld(all) {
    const s = this.inv[this.sel];
    if (!s) return;
    const n = all ? s.count : 1;
    const [dx, dy, dz] = this.lookDir();
    const e = dropItem(game, this.x + dx * 0.3, this.y + this.eye - 0.3, this.z + dz * 0.3, s.id, n, true, s);
    if (e) { e.vx = dx * 5; e.vy = dy * 5 + 2; e.vz = dz * 5; e.thrown = 1; }   // (thrown away on purpose: your helper lets it lie)
    s.count -= n;
    if (s.count <= 0) this.inv[this.sel] = null;
    this.swing();
    game.ui.dirty = true;
  }
}
function swingCount(p) { return p.swings || 0; }

/* ---- first person hand and third person model ---- */
const _hm = M4.create();
function drawFirstPerson(pl, s, world) {
  const P = PROG.entity;
  gl.clear(gl.DEPTH_BUFFER_BIT);
  M4.perspective(R.handProj, 70 * Math.PI / 180, R.width / R.height, 0.02, 10);
  const bright = brightAt(world, pl.x, pl.y + pl.eye, pl.z, s);
  const sp = pl.swingP >= 1 ? 0 : pl.swingP, f1 = Math.sin(sp * Math.PI), f2 = Math.sin(Math.sqrt(sp) * Math.PI), f3 = Math.sin(Math.sqrt(sp) * TAU);
  const bobOn = game.settings.bobbing && !REDUCED_MOTION ? pl.bobAmt : 0;
  const bx = Math.sin(pl.bob) * 0.035 * bobOn, by = -Math.abs(Math.cos(pl.bob)) * 0.045 * bobOn;
  const eq = 1 - pl.equip;
  const eat = pl.eatT > 0 ? Math.abs(Math.sin(pl.eatT * 12)) * 0.05 : 0;
  const held = pl.held();
  gl.enable(gl.CULL_FACE);
  if (!held) {
    entityBegin(texSkins, R.handProj);
    gl.uniform2f(P.u.uFog, 100, 200); gl.uniform1f(P.u.uBright, bright);
    M4.identity(_hm);
    M4.translate(_hm, _hm, 0.64 + bx - f2 * 0.3, -0.64 + by + f3 * 0.1 - eq * 0.5, -0.4 - f1 * 0.25);
    M4.rotY(_hm, _hm, 0.32 - f2 * 0.35);
    M4.rotX(_hm, _hm, 1.72 + f2 * 0.35);
    M4.rotZ(_hm, _hm, 0.1);
    M4.scale(_hm, _hm, 1 / 16, 1 / 16, 1 / 16);
    M4.translate(_hm, _hm, 6, -22, 0);
    drawPart(playerModelFor(mySkin()).parts.rarm, _hm);
    const ch = pl.inv[ARMOR_INV + 1], ca = ch && armorOf(ch.id);
    if (ca) drawPart(MODELS[ca.model || 'armor_' + ARMOR_MATS[ca.mat] + '_1'].parts.rarm, _hm);   // a chestplate's sleeve
  } else if (held.id !== I.SHIELD) {
    entityBegin(texTiles, R.handProj);
    gl.uniform2f(P.u.uFog, 100, 200); gl.uniform1f(P.u.uBright, bright);
    M4.identity(_hm);
    if (isCubeItem(held.id)) {
      M4.translate(_hm, _hm, 0.62 + bx - f2 * 0.36, -0.5 + by + f3 * 0.14 - f1 * 0.08 - eq * 0.55, -1.12 - f1 * 0.22);
      M4.rotY(_hm, _hm, 0.72 - f2 * 0.4);
      M4.rotX(_hm, _hm, 0.14 - f1 * 0.7);
      M4.scale(_hm, _hm, 0.36 / 16, 0.36 / 16, 0.36 / 16);
      M4.translate(_hm, _hm, 0, -8, 0);
    } else {
      // pulling a bow back brings it to the middle (and it shakes a little when fully drawn); a loading crossbow tips up
      const aim = held.id === I.BOW ? Math.min(1, pl.drawT * 3) : 0, load = held.id === I.CROSSBOW && pl.loadT > 0 ? Math.sin(Math.min(1, pl.loadT / 1.25) * Math.PI) : 0;
      const shake = pl.drawT >= 1 && !REDUCED_MOTION ? Math.sin(game.t * 50) * 0.006 : 0;
      M4.translate(_hm, _hm, 0.56 + bx - f2 * 0.32 - (pl.eatT > 0 ? 0.3 : 0) - aim * 0.4, -0.5 + by + f3 * 0.12 - eq * 0.55 + eat + (pl.eatT > 0 ? 0.14 : 0) + aim * 0.1 + shake, -0.95 - f1 * 0.2 + aim * 0.15);
      M4.rotY(_hm, _hm, -0.78 + f2 * 0.25 + aim * 0.5);
      M4.rotZ(_hm, _hm, 0.32 + f1 * 0.8 + load * 0.5);
      M4.scale(_hm, _hm, 0.5 / 16, 0.5 / 16, 0.5 / 16);
      M4.translate(_hm, _hm, 0, -3, 0);
    }
    if (held.id === I.FISHING_ROD) { const m = _hm, x = 5.6, y = 13.6; R.rodTip = [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13], m[2] * x + m[6] * y + m[14]]; }   // where the line comes from
    if (isEnchanted(held)) glintOn(true);
    drawMesh(heldMesh(pl, held.id), _hm);
    if (isEnchanted(held)) glintOn(false);
  }
  // a shield: low at the side, or up in front when it is raised
  const sh = shieldHand(pl);
  if (sh) {
    entityBegin(texSkins, R.handProj);
    gl.uniform2f(P.u.uFog, 100, 200); gl.uniform1f(P.u.uBright, bright);
    const side = sh === 'main' ? 1 : -1, up = pl.blocking ? 1 : clamp(pl.blockT / 0.15, 0, 1) * 0.6, jolt = pl.blockJolt > 0 ? pl.blockJolt * 0.3 : 0;
    M4.identity(_hm);
    M4.translate(_hm, _hm, side * (0.66 - up * 0.3) + bx, -0.62 + by + up * 0.26 - (sh === 'main' ? eq * 0.5 : 0) - f1 * 0.05 * side, -0.9 + up * 0.04 + jolt);
    M4.rotY(_hm, _hm, side * (0.35 - up * 0.3));
    M4.rotX(_hm, _hm, -0.08 + up * 0.08);
    M4.scale(_hm, _hm, 0.028, 0.028, 0.028);
    gl.enable(gl.CULL_FACE);
    drawModel(MODELS.shield, _hm, null);
  }
}
/* the first time something new is in your hand, a word on how to use it */
const HELD_TIPS = {
  [I.BOW]: ['Hold Place to pull the bow back, then let go to shoot. A quick tap is a quick shot.', 'Hold the right mouse button to pull the bow back, then let go to shoot.'],
  [I.CROSSBOW]: ['Tap once to load the crossbow, then tap again to shoot.', 'Right-click once to load the crossbow, then again to shoot.'],
  [I.ENDER_PEARL]: ['Tap to throw the ender pearl. You land where it lands!', 'Right-click to throw the ender pearl. You land where it lands!'],
  [I.FIRE_CHARGE]: ['Tap to throw a fireball, or tap an obsidian frame to light a portal.', 'Right-click to throw a fireball, or right-click an obsidian frame to light a portal.'],
  [I.FISHING_ROD]: ['Tap to cast into water. When the float dips under with a splash, tap again quickly to reel in!', 'Right-click to cast into water. When the float dips under with a splash, right-click again quickly to reel in!'],
  [I.BOAT]: ['Tap some water to put the boat on it, then tap the boat to get in.', 'Right-click some water to put the boat on it, then right-click the boat to get in.'],
  [I.SUBMARINE]: ['Tap some water to put the submarine in it, then tap it to get in.', 'Right-click some water to put the submarine in it, then right-click it to get in.'],
  [I.PLAN_BOOK]: ['Tap to open the book and pick something to build.', 'Right-click to open the book and pick something to build.'],
  ...Object.fromEntries(TANK_COLORS.map((c, i) => [I.TANK + i, ['Tap the ground to put your tank down, then tap it to get in. Tap to fire paint!', 'Right-click the ground to put your tank down, then right-click it to get in. Click to fire paint!']])),
  [I.ROBOT]: ['Tap the ground to let your robot out. Tap it to change what it does; hit it to put it back in your bag.', 'Right-click the ground to let your robot out. Right-click it to change what it does; hit it to put it back in your bag.'],
  [B.CAMERA]: ['Put the camera up on a wall: it looks out from the wall. On top of a block, it looks back at you.', 'Put the camera up on a wall: it looks out from the wall. On top of a block, it looks back at you.'],
  [B.MONITOR]: ['A monitor shows what your cameras see. Tap it to switch cameras.', 'A monitor shows what your cameras see. Right-click it to switch cameras.'],
  [I.PROTON_PACK]: ['Hold to fire the proton stream at a ghost: it holds the ghost still. Then throw the trap!', 'Hold the right mouse button to fire the proton stream at a ghost: it holds the ghost still. Then throw the trap!'],
  [I.GHOST_TRAP]: ['While a ghost is held in a proton stream, tap to throw the trap under it and catch it!', 'While a ghost is held in a proton stream, right-click to throw the trap under it and catch it!'],
  [I.GHOST_DETECTOR]: ['The lights and the beeping tell you how close a ghost is: faster beeps, closer ghost!', 'The lights and the beeping tell you how close a ghost is: faster beeps, closer ghost!'],
  [I.LASER]: ['Tap to fire the laser! It only hurts monsters. The button at the top picks its colour.', 'Right-click to fire the laser! It only hurts monsters. Press F to pick its colour.'],
  [I.TRAIN]: ['Tap a railway track to put the train on it, then tap the train to get in.', 'Right-click a railway track to put the train on it, then right-click the train to get in.'],
  [I.BUGGY]: ['Tap the ground to put the rover buggy down, then tap it to get in. It is fast!', 'Right-click the ground to put the rover buggy down, then right-click it to get in. It is fast!'],
  [I.SAUCER]: ['Tap the ground to put the flying saucer down, then tap it to get in. In the air, tap for the tractor beam!', 'Right-click the ground to put the flying saucer down, then right-click it to get in. In the air, click for the tractor beam!'],
  [I.MARS_CRYSTAL]: ['A present from a Martian! A store will buy it for a good price.', 'A present from a Martian! A store will buy it for a good price.'],
  [I.ALIEN_EGG]: ['Tap the ground to set the egg down. Wait a little while, and a baby Blip hatches!', 'Right-click the ground to set the egg down. Wait a little while, and a baby Blip hatches!'],
  [I.PORTAL_KIT]: ['Tap the ground in front of you: a Nether portal is built there, already lit!', 'Right-click the ground in front of you: a Nether portal is built there, already lit!'],
  [I.SANDBOARD]: ['Tap the ground to put the sandboard down, then tap it to stand on it. Slide down the dunes!', 'Right-click the ground to put the sandboard down, then right-click it to stand on it. Slide down the dunes!'],
  [B.AIR_MAKER]: ['Put it down: it makes a bubble of air you can breathe in, and slowly turns Mars dust green.', 'Put it down: it makes a bubble of air you can breathe in, and slowly turns Mars dust green.'],
  [B.STATION]: ['Put the Train Station right beside the track: it builds a platform with a sign, and trains stop there.', 'Put the Train Station right beside the track: it builds a platform with a sign, and trains stop there.'],
  [I.WAND]: ['Tap to cast a spell! The Spell button (at the top) picks a different one.', 'Right-click to cast a spell! Press F to pick a different one.'],
  [I.SHIELD]: ['Hold Place to hide behind the shield. Put it in the slot beside your armor to use it with a sword.', 'Hold the right mouse button to hide behind the shield. Put it in the slot beside your armor to use it with a sword.'],
};
function heldTip(id) {
  const t = HELD_TIPS[id];
  if (!t || game.state !== 'playing') return;
  if (!game.tipped) game.tipped = {};
  if (game.tipped['held' + id]) return;
  game.tipped['held' + id] = 1;
  toast(game.touchOn ? t[0] : t[1], 4);
}
/* what an item looks like in the hand: a bow shows how far it is pulled back */
function heldMesh(pl, id) {
  if (id === I.BOW && pl.drawT > 0) return tileMesh('bow_pull_' + (pl.drawT < 0.65 ? 0 : pl.drawT < 0.9 ? 1 : 2));
  if (id === I.FISHING_ROD && ((pl.bobber && !pl.bobber.removed) || pl.bobberAt)) return tileMesh('fishing_rod_cast');
  return itemMesh(id);
}
const _pmB = M4.create(), _pmH = M4.create();
function playerPose(pl, t) {
  const a = Math.sin(pl.walk) * 0.8 * pl.walkAmt;
  const sp = pl.swingP >= 1 ? 0 : pl.swingP, f2 = Math.sin(Math.sqrt(sp) * Math.PI);
  const hy = ((pl.yaw - pl.bodyYaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const idle = Math.sin(t * 1.6) * 0.04;
  const sneak = pl.sneaking ? 0.35 : 0;
  const holding = pl.heldId ? pl.heldId() : pl.held;
  const ride = rideKind(pl.riding);
  const pose = {
    head: [-pl.pitch, ride ? clamp(hy, -1.3, 1.3) : hy, 0],
    body: [sneak, 0, 0],
    rarm: [-a - f2 * 1.3 - (holding ? 0.25 : 0) + idle, f2 * 0.3, 0.05 + idle],
    larm: [a - idle, 0, -0.05 - idle],
    rleg: [a, 0, 0], lleg: [-a, 0, 0],
  };
  if (ride) {   // sitting, legs out in front; hands on the wheel in the car (or the controls in a submarine); rowing a boat
    pose.rleg = [-1.4, 0.15, 0]; pose.lleg = [-1.4, -0.15, 0];
    if (ride === 'car' || ride === 'sub') { pose.rarm = [-0.95, 0.25, 0]; pose.larm = [-0.95, -0.25, 0]; }
    else if (ride === 'boat') { const p = (pl.riding && pl.riding.wheel) || 0, sw = Math.sin(p) * 0.3; pose.rarm = [-1.05 + Math.cos(p) * 0.3, 0.25 + sw, 0]; pose.larm = [-1.05 + Math.cos(p) * 0.3, -0.25 - sw, 0]; }
    else if (ride === 'board') { pose.rleg = [0, 0, 0.3]; pose.lleg = [0, 0, -0.3]; pose.rarm = [0, 0, 1.2]; pose.larm = [0, 0, -1.2]; }   // standing on a sandboard, arms out
    else if (ride === 'broom') { pose.rleg = [-0.55, 0.1, 0.12]; pose.lleg = [-0.55, -0.1, -0.12]; pose.rarm = [-1.2, -0.15, 0]; pose.larm = [-1.2, 0.15, 0]; }   // astride it, holding on in front
  }
  if (pl.drawT > 0 || pl.loadT > 0 || pl.aiming) { const up = -1.45 - pl.pitch; pose.rarm = [up, -0.1, 0]; pose.larm = [up, 0.5, 0]; }   // aiming a bow or crossbow
  const sh = shieldOf(pl);
  if (sh && pl.blocking) { if (sh === 'main') pose.rarm = [-0.95, -0.45, 0]; else pose.larm = [-0.95, 0.45, 0]; }   // holding a shield up
  return pose;
}
function drawPlayerModel(game, s, t, cam) { if (!inRocket(game.player)) drawHumanoid(game.player, playerModelFor(mySkin()), game.player.heldId(), s, t, cam); }   // (inside a rocket you can't be seen)
function drawHumanoid(pl, model, heldId, s, t, cam) {
  const P = PROG.entity, sc = model.scale * lifeScaleOf(pl);
  gl.uniform1f(P.u.uBright, brightAt(game.world, pl.x, pl.y + 1.2, pl.z, s));
  gl.uniform4fv(P.u.uTint, pl.invuln > 0.25 ? [0.8, 0.1, 0.1, 0.4] : [0, 0, 0, 0]);
  M4.identity(_pmB);
  M4.translate(_pmB, _pmB, pl.x - cam.x, pl.y - cam.y, pl.z - cam.z);
  M4.rotY(_pmB, _pmB, pl.bodyYaw + Math.PI);
  M4.scale(_pmB, _pmB, sc, sc, sc);
  const pose = playerPose(pl, t), invis = isInvisible(pl);
  pose._hs = headScaleFor(model.skin);
  if (invis && pl.inv) {   // invisible: you can just see yourself; other players see only what you wear and hold
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(P.u.uAlpha, 0.25);
    drawModel(model, _pmB, pose);
    gl.uniform1f(P.u.uAlpha, 1); gl.disable(gl.BLEND);
  } else if (!invis) drawModel(model, _pmB, pose);
  const glint = wornGlint(pl);
  if (!(pl.invuln > 0.25)) drawArmor(wornArmor(pl), _pmB, pose, t, glint);
  else drawArmor(wornArmor(pl), _pmB, pose, t, 0);
  const sh = shieldOf(pl);
  if (sh) drawShield(_pmB, pose, sh, pl.blocking);
  const held = heldId && heldId !== I.SHIELD ? { id: heldId } : null;
  if (held) {
    entityBegin(texTiles);
    gl.uniform1f(P.u.uBright, brightAt(game.world, pl.x, pl.y + 1.2, pl.z, s));
    _pmH.set(_pmB);
    M4.translate(_pmH, _pmH, -6, 22, 0);
    M4.rotX(_pmH, _pmH, pose.rarm[0]);
    M4.rotY(_pmH, _pmH, pose.rarm[1]);
    M4.translate(_pmH, _pmH, 0, -11, 1.5);
    if (isCubeItem(held.id)) { M4.rotY(_pmH, _pmH, 0.6); M4.scale(_pmH, _pmH, 0.38, 0.38, 0.38); M4.translate(_pmH, _pmH, 0, -8, 0); }
    else { M4.rotX(_pmH, _pmH, -1.2); M4.rotY(_pmH, _pmH, -Math.PI / 2); M4.scale(_pmH, _pmH, 0.6, 0.6, 0.6); M4.translate(_pmH, _pmH, 0, -3, 0); }
    if (held.id === I.FISHING_ROD) { const m = _pmH, x = 5.6, y = 13.6; pl.rodTipW = [m[0] * x + m[4] * y + m[12] + cam.x, m[1] * x + m[5] * y + m[13] + cam.y, m[2] * x + m[6] * y + m[14] + cam.z, game.t]; }   // where the line comes from
    if (glint & 16) glintOn(true);
    drawMesh(heldMesh(pl, held.id), _pmH);
    if (glint & 16) glintOn(false);
    entityBegin(texSkins);
  }
  if (pl.chute) drawChute(pl.x, pl.y, pl.z, pl.bodyYaw, s, cam);   // (floating down on a parachute)
}
