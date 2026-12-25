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

## What it is measured against, and what nobody has tried yet
Drawn without a graphics chip, against plain forest flight in the same run: 80 pieces 101 to 109 %, a completely full village (248 pieces) 101 to 124 %. Not tried on a real iPad: speed, sound, the two iPads over a real Wi-Fi. The residents' sentences have no recordings yet; the iPad's own voice reads them.
