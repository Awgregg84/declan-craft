# "Build a village": every change outside `dragons/src/village.js`

Everything else of it is in `dragons/src/village.js` (one file, in sections). To put it into another state of the page: copy that file and make these changes.

The village is chapter number 18 (`V.N`; 8 is hide and seek). These are the texts against the state of `dragon-work` it was last merged with (34c9b83).

## 1. `dragons/build.mjs`
Nothing to do any more: 'village.js' is in its list already.

## 2. `dragons/src/bay.js`: no trees where the village stands
Old (end of the list CLEAR): `[-8, 76, 14]];`
New: `[-8, 76, 14], [138, 58, 42]];`
Why: a wide clearing without trees on the flat land by the water in the east (middle 138, 58; radius 42). The ground itself is not touched. The list is read by the helpers (workers) too, so it cannot be done from village.js.

## 3. `dragons/src/core.js`: which lights matter (three small places in one row)
Old: `SPK.light = function (at, r, col, k) {`   New: `SPK.light = function (at, r, col, k, first) {`
Old: `l.c = col[2] * q; }`   New: `l.c = col[2] * q; l.f = first || 1; }`
Old: `(l.a + l.b + l.c) * l.r / (20 + d);`   New: `(l.a + l.b + l.c) * l.r * l.f / (20 + d);`
Why: only the four most important lights are used, and the seven great lamps far away (they reach 46) took all four at night, so that the village stayed dark. With a fifth value a small light close by can say that it matters more. Without it everything is as before.

## 4. `dragons/src/land.js`, `gatherGrass`: no blades of grass through ponds, floors and planks
Old: `i += thin) { const o = n * 8;`
New: `i += thin) { if (land.mown && land.mown(a[i], a[i + 2])) continue; const o = n * 8;`
Why: `land.mown(x, z)` is put there by village.js only while a village is to be seen, and is null otherwise.

## 5. `dragons/src/start.js`, `two.event`: nobody is thrown out of building
Message 'tribe', old: `if (!story.which || T.state === 'title') story.company(); gift(); }`
New: `if (!story.which || story.which === 18 || T.state === 'title') story.company(); gift(); }`
Message 'go', old: `story.crowd(false); T.fixed = false; } if (m.h) book`
New: `story.crowd(false); T.fixed = false; } if (n === 18 && story.which === 18 && (T.state === 'fly' || T.state === 'menu')) { story.company(); two.send({ t: 'set', n }); return; } if (m.h) book`
Why: when a child comes back to the village from the book, the friend who is building there simply goes on (and sees it with the dragon it has now).

## 6. `dragons/src/photo.js`: the camera also works when one flies through the village
In `can()`, old: `s === 'fly' ? !SPK.story.which && S.mode === 'fly'`   New: `s === 'fly' ? (!SPK.story.which || SPK.story.which === 18) && S.mode === 'fly'`
Where it hears the friend, old: `state() === 'fly' && !SPK.story.which && S.t`   New: `state() === 'fly' && (!SPK.story.which || SPK.story.which === 18) && S.t`
Where the buttons are shown, old: `(s === 'fly' && !SPK.story.which)`   New: `(s === 'fly' && (!SPK.story.which || (SPK.story.which === 18 && S.mode === 'fly')))`

## 7. `dragons/src/together.js`: friends can hug over the village
Old: `free = () => !SPK.story.which &&`   New: `free = () => (!SPK.story.which || SPK.story.which === 18) &&`

## 8. `dragons/test/village.mjs`: a test of its own
`node dragons/test/village.mjs` (about 10 seconds): pretend children do thousands of things, saving and loading, two pretend iPads with late, doubled and lost messages.

## 9. THE HOME, `dragons/src/start.js`, `card()`: the golden button "Home!" on an end card
Before the line `for (const [d, n] of buttons) { const b = document.createElement('button'); b.dataset.do = d;` one new line:
`    if (SPK.village && SPK.village.card) buttons = SPK.village.card(buttons);   /* (a friend waits at home with a parcel) */`
Why: `V.card` puts `['m18', 'Home!']` first when this chapter is finished and a parcel waits, and gives the buttons back as they are otherwise. The click needs nothing new (m18 opens chapter 18).

## 10. THE HOME, `dragons/src/book.js`, `book.button`: a little house for it
Old: `book.button = (d, n) => icon(`
New: `` book.button = (d, n) => (d === 'm18' && SPK.village && SPK.village.home ? `<i class="ic">${SPK.village.home.icon}</i>` : icon( ``
and at the end of the same line, old: `: d === 'on' ? 'wing' : 'undo') +`   New: `: d === 'on' ? 'wing' : 'undo')) +`

## 11. THE HOME: what is remembered, and what the other chapters need
`box.build.o`: a bit for each chapter whose present has been put down (written in the same moment as the piece itself). It stays when the book starts from the beginning, because `box.build` stays: nothing comes twice. A parcel waits when `SPK.book.done[n]` is set (for the moon, 11, also when `box.moonfire` is) and the bit is not. So 11 and 12 bring their friends by themselves as soon as those chapters exist.

## 12. THE HOME: the book opens in front of the village (a commit of its own, so it can be left out alone)
As soon as something is standing in the village and one child plays alone, the dragon of the title stands on open grass in front of it (`V.door` in village.js finds the place; null: the old meadow). `fly.stand(true)` is the title, a plain `fly.stand()` is everything else: chapters, free flight and two players begin exactly where they did. On this title a finger turns the dragon and not the camera (which would fly through the houses). Leaving it always takes the page turn behind which the land of the meadow is made ready.

`book.js` old: ``&& !paint, M = fly.middle, my = ``
`book.js` new: ``&& !paint, M = fly.front || fly.middle, my = ``

`book.js` old: ``) => byHand && S.mode !== 'stand';``
`book.js` new: ``) => byHand && (S.mode !== 'stand';``

`book.js` old: ``=> byHand && S.mode !== 'stand';``
`book.js` new: ``=> byHand && S.mode !== 'stand' || fly.astray());``

`fly.js` line gone: ``fly.stand = function () {``

`fly.js` new line: ``/* front: behind the open book your dragon stands before the village the child has built (V.door), as soon as there is one. title: for the book. Everything else begins on the meadow, as always */``

`fly.js` line gone: ``const y = fly.floor(HOME[0], HOME[1]); Object.assign(S, { mode: 'stand', x: HOME[0], z: HOME[1], y, yaw: Math.PI - 0.62, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, clock: 0, windy: 0, lift: 0, push: 0, breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false, air: 1, dip: 0, whirl: 0, whirlT: 9 }); fly.wet = false; C.shake = C.side = C.p = C.q = 0; S.round = S.side = S.idle = 0; fly.anchor = fly.stage = fly.goal = null; upT = 0;``

`fly.js` new line: ``fly.front = null; const door = () => { try { return SPK.village && SPK.village.door ? SPK.village.door() : null; } catch (e) { return null; } }; fly.astray = () => { const p = door() || HOME; return Math.hypot(S.x - p[0], S.z - p[1]) > 12; };``

`fly.js` new line: ``fly.stand = function (title) {``

`fly.js` new line: ``fly.front = title ? door() : null; const [hx, hz] = fly.front || HOME, y = fly.floor(hx, hz); Object.assign(S, { mode: 'stand', x: hx, z: hz, y, yaw: Math.PI - 0.62, pitch: 0, roll: 0, turn: 0, speed: 0, slow: 0, flap: 0, glide: 0, fold: 1, legs: 0, clock: 0, windy: 0, lift: 0, push: 0, breath: 0, jaw: 0, hide: 0, aim: null, aimYaw: 0, aimPitch: 0, park: 0, spin: 0, near: false, brake: 0, admire: 0, hang: false, air: 1, dip: 0, whirl: 0, whirlT: 9 }); fly.wet = false; C.shake = C.side = C.p = C.q = 0; S.round = S.side = S.idle = 0; fly.anchor = fly.stage = fly.goal = null; upT = 0;``

`fly.js` old: `` => { const a = 0.30 * ``
`fly.js` new: `` => { const F = fly.front, M = F || MIDDLE, a = 0.30 * ``

`fly.js` old: ``S.t * 0.13) + O.yaw, R = 12.8 ``
`fly.js` new: ``S.t * 0.13) + (F ? 0 : O.yaw); R = 12.8 ``

`fly.js` old: ``0.13) + O.yaw, R = 12.8 * ``
`fly.js` new: ``0.13) + O.yaw, if (F) S.yaw = Math.PI - 0.62 - O.yaw; /* (before the village a finger turns the dragon, not the camera: that would fly through the houses) */ const R = 12.8 * ``

`fly.js` old: ``, g = fly.floor(MIDDLE[0], MIDDLE[1]), ``
`fly.js` new: ``, g = fly.floor(M[0], MIDDLE[1]), ``

`fly.js` old: ``g = fly.floor(MIDDLE[0], MIDDLE[1]), k = ``
`fly.js` new: ``g = fly.floor(MIDDLE[0], M[1]), k = ``

`fly.js` old: ``MIDDLE[1]), k = [MIDDLE[0] - 0.8, g ``
`fly.js` new: ``MIDDLE[1]), k = [M[0] - 0.8, g ``

`fly.js` old: `` g + 2.35, MIDDLE[1]], pos = [k[0] ``
`fly.js` new: `` g + 2.35, M[1]], pos = [k[0] ``

`scene.js` old: ``S.mode === 'film') fly.stand(); back = ``
`scene.js` new: ``S.mode === 'film') fly.stand(home); back = ``

`start.js` old: ``return; } fly.stand(); T.state = ``
`start.js` new: ``return; } fly.stand(true); T.state = ``

`start.js` line gone: ``async function homeward() { const my = ++turning; await turn('home'); if (my !== turning) return; fly.stand(); fly.look(0, cssW() / cssH()); const t0 = secs(), was = T.scale === 0.1 ? 0 : T.scale; T.scale = 0.1; while (secs() - t0 < 4 && my === turning) { picture(0.02); land.pump(14); if (land.settled()) break; await breathe(); } T.scale = was; if (my !== turning) return; curtain(false); toTitle(true); }``

`start.js` new line: ``const raise = async () => { for (let i = 0; i < 400 && fly.front; i++) { try { if (SPK.village.buildStep()) return; } catch (e) { SPK.notes.push('village at the title ' + e.message); return; } await breathe(); } };   // (the shapes of the village, before anybody sees it. Whatever goes wrong with them: the book opens all the same)``

`start.js` new line: ``async function homeward() { const my = ++turning; await turn('home'); if (my !== turning) return; fly.stand(true); await raise(); if (my !== turning) return; fly.look(0, cssW() / cssH()); const t0 = secs(), was = T.scale === 0.1 ? 0 : T.scale; T.scale = 0.1; while (secs() - t0 < 4 && my === turning) { picture(0.02); land.pump(14); if (land.settled()) break; await breathe(); } T.scale = was; if (my !== turning) return; curtain(false); toTitle(true); }``

`start.js` old: ``if (!todo.length && !relit && place === SPK.place ``
`start.js` new: ``if (!todo.length && !relit && !fly.front && place === SPK.place ``

`start.js` old: `` 0); fly.stand(); if (``
`start.js` new: `` 0); fly.stand(n === 'home'); if (``

`start.js` old: ``'room'; page = 'start'; stay();``
`start.js` new: ``'room'; page = 'start'; if (fly.front) fly.stand(); stay();``

`start.js` old: ``T.scale = was; fly.stand(); wait()``
`start.js` new: ``T.scale = was; fly.stand(true); wait()``

`start.js` old: ``story.furnish(); fly.stand(); size()``
`start.js` new: ``story.furnish(); fly.stand(true); size()``

`start.js` old: ``    if (tested)``
`start.js` new: ``    await raise(); if (tested)``

## What it is measured against, and what nobody has tried yet
Drawn without a graphics chip, against plain forest flight in the same run: 80 pieces 101 to 109 %, a completely full village (248 pieces) 101 to 124 %. Not tried on a real iPad: speed, sound, the two iPads over a real Wi-Fi. The residents' sentences have no recordings yet; the iPad's own voice reads them.
