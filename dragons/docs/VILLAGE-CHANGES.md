# "Build a village": every change outside `dragons/src/village.js`

Everything else of it is in `dragons/src/village.js` (one file, in sections). To put it into another state of the page: copy that file and make these changes.

## 1. `dragons/build.mjs`: the new part
Old: `'snow.js', 'book.js'`
New: `'snow.js', 'village.js', 'book.js'`
Why: it is joined after the other things to do in free flight and before the book, which shows its card.

## 2. `dragons/src/bay.js`: no trees where the village stands
Old (end of the list CLEAR): `[-8, 76, 14]];`
New: `[-8, 76, 14], [138, 58, 42]];`
Why: a wide clearing without trees on the flat land by the water in the east (middle 138, 58; radius 42). The ground itself is not touched. The list is read by the helpers (workers) too, so it cannot be done from village.js.

## 3. `dragons/src/core.js`: which lights matter (three small places in one row)
Old: `SPK.light = function (at, r, col, k) {`   New: `SPK.light = function (at, r, col, k, first) {`
Old: `l.c = col[2] * q; };`   New: `l.c = col[2] * q; l.f = first || 1; };`
Old: `(l.a + l.b + l.c) * l.r / (20 + d);`   New: `(l.a + l.b + l.c) * l.r * l.f / (20 + d);`
Why: only the four most important lights are used, and the seven great lamps far away (they reach 46) took all four at night, so that the village stayed dark. With a fifth value a small light close by can say that it matters more. Without it everything is as before.

## 4. `dragons/src/land.js`, `gatherGrass`: no blades of grass through ponds, floors and planks
Old: `i += thin) { const o = n * 8;`
New: `i += thin) { if (land.mown && land.mown(a[i], a[i + 2])) continue; const o = n * 8;`
Why: `land.mown(x, z)` is put there by village.js only while a village is to be seen, and is null otherwise.

## 5. `dragons/src/start.js`, `two.event`, message 'go': nobody is thrown out of building
Old: `T.fixed = false; } toFly(n, true); }`
New: `T.fixed = false; } if (n === 8 && story.which === 8 && (T.state === 'fly' || T.state === 'menu')) { story.company(); two.send({ t: 'set', n }); return; } toFly(n, true); }`
And in the row of the message 'tribe', old: `if (!story.which || T.state === 'title') story.company();`
New: `if (!story.which || story.which === 8 || T.state === 'title') story.company();`
Why: when a child comes back to the village from the book, the friend who is building there simply goes on (before, it was sent behind the curtain and began anew).

## 6. `dragons/src/photo.js`: the camera also works when one flies through the village (chapter 8)
Three places, each `!SPK.story.which` becomes `(!SPK.story.which || SPK.story.which === 8)`: in `can()` (`s === 'fly' ? ...`), in the row that hears `m.a === 'on'` (`state() === 'fly' && ...`), and in `offer()` (`(s === 'fly' && ...`).

## 7. `dragons/src/together.js`: friends can hug over the village
Old: `free = () => !SPK.story.which &&`
New: `free = () => (!SPK.story.which || SPK.story.which === 8) &&`

## 8. `dragons/test/village.mjs`: a test of its own
`node dragons/test/village.mjs` (about 10 seconds): pretend children do thousands of things, saving and loading, two pretend iPads with late, doubled and lost messages.

## What it is measured against, and what nobody has tried yet
Drawn without a graphics chip, against plain forest flight in the same run: 80 pieces 101 to 109 %, a completely full village (248 pieces) 101 to 124 %. Not tried on a real iPad: speed, sound, the two iPads over a real Wi-Fi. The residents' sentences have no recordings yet; the iPad's own voice reads them.
