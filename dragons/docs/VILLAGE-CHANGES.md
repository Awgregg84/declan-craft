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
