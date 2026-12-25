# Changes outside the files of chapter 3 (a3.js, m3.js, deep.js)

1. `dragons/tools/pic.mjs` (only a tool): two settings from the environment, to photograph the later acts and the brave way.
   old: `FLYTEST.toFly(+m);`
   new: `if (process.env.FROM) SPK.acts.next = +process.env.FROM; if (process.env.BRAVE) SPK.book.box.brave = 1; FLYTEST.toFly(+m);`
2. `dragons/test/brave3.mjs` is new: chapter 3 on both ways, from every place to go on from, with children who play in their own way.
   `node dragons/test/brave3.mjs sky,sea 0,1 0,1,2,3,4,5 [passive|up|down|flat|nopress|flap|random|slow|wild]`
3. `dragons/tools/chain.mjs` (only a tool): the chapter with all its films now lasts longer than 330 seconds for a slow pair.
   old: `L.run(330, end)` new: `L.run(560, end)`;   old: `L.run(280, () => o.T.state === 'card')` new: `L.run(520, () => o.T.state === 'card')`
4. `dragons/test/two3.mjs` is new: chapter 3 for two, easy with brave, delays, and one who leaves in any act.
5. `acts.js`, `fly.js`, `story.js`, `start.js`, `build.mjs` are not changed: a3.js is already in the list of parts.

6. `dragons/tools/pic.mjs` (only a tool): the brave way now needs a chapter that was finished before.
   old: `SPK.book.box.brave = 1;` new: `SPK.book.box.brave = 1, SPK.book.done[3] = 1;`
7. `dragons/test/view3.mjs` is new: is your own dragon in every picture (both ways, both screen shapes)?   `dragons/tools/touch3.mjs` is new: thousands of wild touches on the real page.

## Wishes for acts.js (not done here, because the file belongs to somebody else)
* The feat is not the same on the two ways (easy: no eel woken, brave: no wrong note), but one child's feat gives the star to the other child too, whatever way it is on.
  old: `two.send({ t: 'feat' });` new: `two.send({ t: 'feat', b: acts.brave ? 1 : 0 });`
  old: `if (m.t === 'feat') { kit.feat(true); return true; }` new: `if (m.t === 'feat') { if ((m.b === 1) === acts.brave) kit.feat(true); return true; }`
* Lost sparks are shared by number (`found(m.i | 0, true)`), although they lie in other places on the two ways. If that is not wanted: send and compare `b` in the same way.
* `acts.begin` sets `acts.theirs = false`; a `brave` message that comes just before this iPad's own start is then lost. (Chapter 3 does not use `kit.braveMate`.)

## What deep.js offers now (used by a3.js, free for others)
* `deep.place` 0 the open sea, 1 the grotto, 2 the whale road. While it is not 0 nothing of the garden is drawn; `deep.world` (a3.js) says what is.
* `deep.make`: the tools shapes are made with (Pile, tube, lathe, ball, ribbon, single ...), the corals (MAKE, KINDS), fish (SCHOOLS), big animals (BEASTS).
* `deep.octopus.bub` (0..: how big the bubble at her nose is, -1: she blows her own), `.gold` 0..1, `.face` (a yaw she is turned to, or null).
