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
