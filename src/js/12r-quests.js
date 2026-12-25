/* ===================== Quests (the eighth wish list) ===================== */
// Villagers, Martians and Hogwarts students sometimes have something they would like help with: an exclamation mark
// floats over their heads. Tap one and it asks: bring some things, dig a while, see off some monsters (when there
// are any), or, on Mars, find some ruins or finish a race. You have one quest at a time, shown at the top left; when
// it is done, go back to anyone of the same kind (any villager, any Martian, any student: a question mark shows who)
// for the reward: emeralds and coins every time, and something better as well (tools, a sword, a bow, armour, a
// diamond; and every fifth quest something enchanted). Each player has their own quests.
const QUEST_KINDS = { villager: 'a villager', martian: 'a Martian', student: 'a student' };
const QUEST_FETCH = () => ({
  villager: [[B.OAK_LOG, 8], [B.COBBLE, 16], [I.COAL, 6], [I.IRON_INGOT, 3], [I.APPLE, 3], [I.BREAD, 3], [I.COD, 3], [B.DANDELION, 4], [I.LEATHER, 2], [I.FEATHER, 4], [B.PUMPKIN, 2], [B.SUGAR_CANE, 6], [B.WOOL, 4]],
  martian: [[B.OAK_LOG, 6], [B.GLASS, 6], [I.BOOK, 1], [B.WOOL, 4], [B.TORCH, 8], [I.COAL, 5], [I.MARS_CRYSTAL, 3], [B.OAK_SAPLING, 2]],
  student: [[I.BOOK, 2], [I.PAPER, 4], [I.FEATHER, 3], [I.GLASS_BOTTLE, 2], [B.TORCH, 6], [I.APPLE, 3], [B.POPPY, 3]],
});
/* what can't be had in this world: there are no hens, cows or shops at Hogwarts, and Earth can't be reached from the Mars
   world (where the things from Earth are all in your base, which some older worlds don't have) */
function questNever(id) {
  if (game.mode === 'creative') return false;
  if (game.mapId === 'hogwarts') return [I.FEATHER, I.LEATHER, I.BOOK].includes(id);
  if (game.mapId === 'marsworld') return id === I.BOOK || (game.overVB.includes('mbase') && [B.OAK_LOG, B.OAK_SAPLING, B.GLASS, B.TORCH, I.COAL].includes(id));
  return false;
}
/* are there ancient ruins left to find? (some older Mars worlds don't have all five) */
const ruinsLeft = () => [0, 1, 2, 3, 4].some(k => !((game.stats.ruins | 0) & (1 << k)) && !game.overVB.includes('mruin' + k));
/* a quest taken earlier that can't be finished here is swapped for one that can (the reward stays) */
function questMend(q) {
  if (questDone(q)) return;
  if (q.k === 'fetch' && questNever(q.id)) { const l = QUEST_FETCH()[q.g].filter(f => !questNever(f[0])); [q.id, q.n] = l[randInt(0, l.length - 1)]; }
  else if (q.k === 'ruin' && !ruinsLeft()) { q.k = 'race'; q.n = 1; q.b = game.stats.races | 0; }
  else return;
  toast('There are none of those left to find here, so your quest is now: ' + questTask(q).replace('bring me', 'bring') + '.', 5);
  if (MP.role === 'guest') MP.sendSave();
}
/* why they ask: [what they say, the things it fits (none given: any thing), it fits digging and the rest as well] */
const QUEST_WHY = () => ({
  villager: [['My roof needs mending.', [B.OAK_LOG, B.COBBLE]], ['I am baking for the whole village.', [I.APPLE, I.BREAD, B.PUMPKIN, B.SUGAR_CANE]], ['The winter is coming.', null, true], ['My workshop has run out.', [B.OAK_LOG, B.COBBLE, I.COAL, I.IRON_INGOT, I.LEATHER, I.FEATHER, B.WOOL]]],
  martian: [['We have none of those on Mars!', [B.OAK_LOG, I.BOOK, I.COAL, B.TORCH, B.OAK_SAPLING]], ['It is for my collection.'], ['My dome needs brightening up.', [B.GLASS, B.WOOL, B.TORCH, I.MARS_CRYSTAL, B.OAK_SAPLING]]],
  student: [['It is for my homework.', null, true], ['Professor will be cross if I forget.', null, true], ['It is for a potion.', [I.FEATHER, I.GLASS_BOTTLE, I.APPLE, B.POPPY]]],
});
function questWhy(q) {
  const l = QUEST_WHY()[q.g].filter(w => (q.k === 'fetch' ? !w[1] || w[1].includes(q.id) : w[2]));
  return l.length ? l[randInt(0, l.length - 1)][0] : '';
}
const plural = (id, n) => { const t = itemName(id); return n + ' ' + (n < 2 || /(s|Coal|Bread|Leather|Paper|Wool|Cod|Cobblestone)$/.test(t) ? t : /[^aeiou]y$/.test(t) ? t.slice(0, -1) + 'ies' : t + (/(ch|sh|x)$/.test(t) ? 'es' : 's')); };
const questBits = n => { let c = 0; for (let v = n | 0; v; v >>= 1) c += v & 1; return c; };
/* who can give quests (and take them back): 'villager', 'martian', 'student', or null */
function questGiver(e) {
  if (!e || e.dead || e.removed) return null;
  if (e.type === 'villager') return e.prof === 'shopkeeper' || e.prof === 'carnie' || e.caretaker ? null : 'villager';
  if (e.type === 'martian') return e.marshal !== undefined ? null : 'martian';
  return e.type === 'student' ? 'student' : null;
}
/* has this one something to ask? (about half of them, the same ones every time) */
const questHasOffer = e => { const g = questGiver(e); return !!g && ((g === 'villager' ? (e.vseed | 0) : (e.variant | 0) + (e.homeK | 0) + (e.nid | 0)) % 2 === 0); };
/* has a tap on this one something to do with a quest: one to ask, or yours to take back? */
const questWants = e => { const g = questGiver(e), q = game.stats.quest; return !!g && (q ? q.g === g : questHasOffer(e)); };
/* make up a quest for this giver (the same one, until it is taken or the world is left) */
function questOffer(e) {
  if (e.questOffer) return e.questOffer;
  const g = questGiver(e), S = game.stats, done = S.quests | 0, opts = [];
  for (const f of QUEST_FETCH()[g]) if (!questNever(f[0])) opts.push({ k: 'fetch', id: f[0], n: f[1] });
  opts.push({ k: 'mine', n: 20 + 10 * randInt(0, 2) });
  if (difficulty() > 0 && game.mode === 'survival' && MP.role !== 'guest' && game.mapId !== 'marsworld' && game.mapId !== 'ghost' && game.mapId !== 'life') opts.push({ k: 'defeat', n: randInt(2, 4) }, { k: 'defeat', n: randInt(3, 5) });
  if (g === 'martian') { if (ruinsLeft()) opts.push({ k: 'ruin', n: 1 }, { k: 'ruin', n: 1 }); opts.push({ k: 'race', n: 1 }, { k: 'race', n: 1 }); }
  const q = Object.assign({ g }, opts[randInt(0, opts.length - 1)]);
  q.why = questWhy(q);
  q.r = questReward(done + 1);
  return (e.questOffer = q);
}
/* the reward for your n-th quest: [[item, how many, enchantments]...] */
function questReward(n) {
  const r = [[I.EMERALD, randInt(1, 3)], [I.COIN, randInt(8, 20)]];
  const ench = (id, e) => [id, 1, e];
  if (n % 5 === 0) r.push([ench(toolId(3, 3), [['sharpness', 3], ['knockback', 1]]), ench(I.BOW, [['power', 3]]), ench(armorId(3, 1), [['protection', 2]]), ench(toolId(3, 0), [['unbreaking', 2]]), ench(armorId(3, 0), [['protection', 2]])][(n / 5 - 1) % 5]);
  else if (n > 3 && n % 2 === 0) r.push([[I.DIAMOND, randInt(1, 2)], [armorId(2, randInt(0, 3)), 1], [toolId(2, 3), 1, [['sharpness', 2]]], [I.GOLD_INGOT, randInt(3, 5)]][randInt(0, 3)]);
  else r.push([[toolId(2, 3), 1], [I.BOW, 1], [toolId(2, 0), 1], [I.SHIELD, 1], [armorId(2, 0), 1], [I.ARROW, 24], [I.IRON_INGOT, 4]][randInt(0, 6)]);
  return r;
}
const questRewardText = r => r.map(([id, n, e]) => (e ? 'an enchanted ' + itemName(id) : n > 1 ? plural(id, n) : (/^[AEIOU]/.test(itemName(id)) ? 'an ' : 'a ') + itemName(id))).join(', ').replace(/, ([^,]*)$/, ' and $1');
function questTask(q) {
  return q.k === 'fetch' ? 'bring me ' + plural(q.id, q.n) : q.k === 'mine' ? 'dig ' + q.n + ' blocks (anything will do)' : q.k === 'defeat' ? 'see off ' + q.n + ' monsters' : q.k === 'ruin' ? 'find some ancient ruins you have not found yet' : 'finish a race at one of the tracks';
}
/* how far along: [done so far, out of] */
function questProgress(q) {
  const S = game.stats, pl = game.player;
  const v = q.k === 'fetch' ? countItem(pl, q.id) : q.k === 'mine' ? (S.mined | 0) - (q.b | 0) : q.k === 'defeat' ? (S.kills | 0) - (q.b | 0) : q.k === 'ruin' ? questBits(S.ruins) - (q.b | 0) : (S.races | 0) - (q.b | 0);
  return [clamp(v, 0, q.n), q.n];
}
const questDone = q => { const p = questProgress(q); return p[0] >= p[1]; };
/* something went that was no monster, or not your doing: the quest's count starts one later, so it makes no difference
   (counted this way round, a quest saved by an older version goes on just as it was) */
function questNoFoe() { const q = game.stats.quest; if (q && q.k === 'defeat') q.b = (q.b | 0) + 1; }
/* a quest read back from a save: only what a quest can be */
function questClean(q) {
  if (!q || typeof q !== 'object' || !QUEST_KINDS[q.g] || !['fetch', 'mine', 'defeat', 'ruin', 'race'].includes(q.k)) return null;
  const n = clamp(q.n | 0, 1, 99), r = (Array.isArray(q.r) ? q.r : []).slice(0, 4).filter(x => Array.isArray(x) && itemDef(x[0] | 0)).map(x => [x[0] | 0, clamp(x[1] | 0, 1, 64), Array.isArray(x[2]) ? x[2].slice(0, 3).filter(e => Array.isArray(e) && typeof e[0] === 'string' && ENCH[e[0]]).map(e => [e[0], clamp(e[1] | 0, 1, 5)]) : undefined]);
  if (q.k === 'fetch' && !itemDef(q.id | 0)) return null;
  return { g: q.g, k: q.k, id: q.id | 0, n, b: q.b | 0, r, why: '' };
}
/* a guest's quest, for the host to keep: their counters start again at 0 each time they join, so it is written down
   as counted from 0 as well (b goes below 0: what has been done so far) */
const QUEST_COUNT = { mine: 'mined', defeat: 'kills', race: 'races' };
function questSaved() {
  const S = game.stats, q = S.quest;
  return q ? JSON.stringify(QUEST_COUNT[q.k] ? Object.assign({}, q, { b: (q.b | 0) - (S[QUEST_COUNT[q.k]] | 0) }) : q) : '';
}
function questBack(text) {
  const q = questClean(JSON.parse(text || 'null'));
  if (q && QUEST_COUNT[q.k]) q.b = Math.min(0, q.b);   // (kept by an older version: how far they were is not known, so it counts from now)
  return q;
}
function questTake(q) {
  const S = game.stats;
  q.b = q.k === 'mine' ? S.mined | 0 : q.k === 'defeat' ? S.kills | 0 : q.k === 'ruin' ? questBits(S.ruins) : q.k === 'race' ? S.races | 0 : 0;
  S.quest = { g: q.g, k: q.k, id: q.id | 0, n: q.n, b: q.b, r: q.r };
  QUESTS.told = false;
  sfx('questTake');
  toast('Quest: ' + questTask(q).replace('bring me', 'bring') + '. Then come back to ' + QUEST_KINDS[q.g] + '.', 5);
  if (MP.role === 'guest') MP.sendSave();
}
function questFinish(e) {
  const S = game.stats, q = S.quest, pl = game.player;
  if (!q || !questDone(q)) return false;
  if (q.k === 'fetch') takeItem(pl, q.id, q.n);
  for (const [id, n, en] of q.r) { const ex = en && en.length ? { tag: { ench: en.map(x => x.slice()) } } : undefined, left = pl.give(id, n, ex); if (left > 0) dropItem(game, pl.x, pl.y + 1, pl.z, id, left, false, ex); }
  S.quest = null; S.quests = (S.quests | 0) + 1;
  ui.dirty = true;
  bigText('Quest done!', 2); sfx('levelUpBig'); partyEffect(e.x, e.y + 1.5, e.z);
  chat('Quest done! You got ' + questRewardText(q.r) + '. (' + S.quests + ' quest' + (S.quests > 1 ? 's' : '') + ' so far.)', '#ffd24a');
  if (typeof buddyXp === 'function' && buddyOut()) buddyXp(15);
  for (const m of game.entities) if (m.questOffer) m.questOffer = null;   // (new things to ask, next time)
  if (MP.role === 'guest') MP.sendSave();
  return true;
}

/* ---- talking to someone about a quest. Returns false when there is nothing to say (the tap does what it always did) ---- */
function questTalk(e, also) {
  const g = questGiver(e), S = game.stats, q = S.quest;
  if (!questWants(e)) return false;
  const root = el('quest-talk') || document.body.appendChild(h('div', { id: 'quest-talk', class: 'planet-pick', role: 'dialog', 'aria-label': 'Quest' }));
  root.textContent = '';
  const box = h('div', { class: 'panel' }), who = g === 'villager' ? 'The ' + (e.prof || 'villager') : g === 'martian' ? 'The Martian' : 'The student';
  const close = () => { root.hidden = true; game.uiOpen = false; if (!game.touchOn && !game.dragLook) game.requestPointer(); };
  const btn = (text, cls, id, fn) => { const b = h('button', { type: 'button', class: cls, id, text }); b.addEventListener('click', () => { sfx('click'); close(); fn && fn(); }); box.appendChild(b); return b; };
  box.appendChild(h('h3', { text: who + ' says:' }));
  if (!q) {
    const o = questOffer(e);
    box.appendChild(h('p', { class: 'race-info', id: 'quest-text', text: 'Hello, ' + playerName() + '! Could you help me? Please ' + questTask(o) + '.' + (o.why ? ' ' + o.why : '') }));
    box.appendChild(h('p', { class: 'race-info', id: 'quest-reward', text: 'Your reward: ' + questRewardText(o.r) + '.' }));
    btn("I'll do it!", 'planet-btn race-go', 'quest-yes', () => { questTake(o); e.questOffer = null; });
    btn('Not now', 'planet-cancel', 'quest-no');
  } else if (questDone(q)) {
    box.appendChild(h('p', { class: 'race-info', id: 'quest-text', text: 'You did it, ' + playerName() + '! Thank you so much. Here is your reward: ' + questRewardText(q.r) + '.' }));
    btn('Hooray!', 'planet-btn race-go', 'quest-yes', () => questFinish(e));
  } else {
    const p = questProgress(q);
    box.appendChild(h('p', { class: 'race-info', id: 'quest-text', text: 'How is it going? Remember: ' + questTask(q) + '. (' + p[0] + ' of ' + p[1] + ' so far.)' }));
    btn('I am on it!', 'planet-btn race-go', 'quest-yes');
    btn('Give up this quest', 'planet-cancel', 'quest-drop', () => { S.quest = null; toast('Quest given up. There are always more!', 3); if (MP.role === 'guest') MP.sendSave(); });
  }
  if (also) btn(also[0], 'planet-cancel', 'quest-also', also[1]);
  root.appendChild(box);
  root.hidden = false;
  game.releasePointer();
  game.uiOpen = true;
  sfx(g === 'villager' ? 'villagerSay' : g === 'martian' ? 'martianHi' : 'studentHi', e.x, e.y + 1.5, e.z);
  return true;
}

/* ---- every frame: the quest at the top left, and the marks over people's heads ---- */
const QUESTS = { told: false, seen: null, markT: 0, marks: [] };
function questTick(game, dt) {
  const S = game.stats, q = S.quest, pl = game.player;
  let d = el('quest-hud');
  if (q && q !== QUESTS.seen && game.state === 'playing') { QUESTS.seen = q; questMend(q); }   // (one just read back from a save, or just taken)
  if (!d) { d = h('div', { id: 'quest-hud', role: 'status' }); el('hud-left').prepend(d); }
  if (!q || game.state !== 'playing') { if (!d.hidden) d.hidden = true; }
  else {
    const p = questProgress(q), done = p[0] >= p[1], text = done ? 'Quest done! Go back to ' + QUEST_KINDS[q.g] + ' for your reward.' : 'Quest: ' + questTask(q).replace('bring me', 'bring') + ' (' + p[0] + ' of ' + p[1] + ')';
    if (d.textContent !== text) d.textContent = text;
    if (d.hidden) d.hidden = false;
    d.classList.toggle('done', done);
    if (done && !QUESTS.told) { QUESTS.told = true; toast('Quest done! Go back to ' + QUEST_KINDS[q.g] + ' for your reward.', 4); sfx('questTake'); }
    if (!done) QUESTS.told = false;
  }
  // "!" over those with something to ask (when you have no quest), "?" over those who can take yours back
  if ((QUESTS.markT -= dt) <= 0) {
    QUESTS.markT = 0.4;
    const list = [];
    if (game.state === 'playing') for (const e of game.entities) {
      const g = questGiver(e);
      if (!g || (q ? q.g !== g : !questHasOffer(e))) continue;
      const dd = Math.hypot(e.x - pl.x, e.y - pl.y, e.z - pl.z);
      if (dd < 26) list.push([dd, e]);
    }
    list.sort((a, b) => a[0] - b[0]);
    QUESTS.marks = list.slice(0, 8).map(x => x[1]);
  }
  const box = el('quest-marks') || el('hud').appendChild(h('div', { id: 'quest-marks', 'aria-hidden': 'true' }));
  const W = window.innerWidth, H = window.innerHeight, cam = R.cam, m = R.vp, ready = !!q && questDone(q);
  while (box.children.length < QUESTS.marks.length) box.appendChild(h('div', { class: 'quest-mark' }));
  for (let i = 0; i < box.children.length; i++) {
    const t = box.children[i], e = QUESTS.marks[i];
    if (!e || e.removed || !cam || !m || game.state !== 'playing' || game.uiOpen) { t.style.display = 'none'; continue; }
    const x = e.x - cam.x, y = e.y + e.h + 0.55 + Math.sin(game.t * 3 + i) * 0.06 - cam.y, z = e.z - cam.z, cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0.1) { t.style.display = 'none'; continue; }
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const text = q ? '?' : '!';
    if (t.textContent !== text) t.textContent = text;
    t.classList.toggle('ready', ready);
    t.style.display = '';
    t.style.transform = 'translate(' + Math.round((cx / cw * 0.5 + 0.5) * W) + 'px,' + Math.round((1 - (cy / cw * 0.5 + 0.5)) * H) + 'px) translate(-50%, -100%) scale(' + clamp(9 / cw, 0.55, 1.5).toFixed(2) + ')';
  }
}
