# The secret chapter (moon.js): what has to be changed elsewhere

Everything is in `dragons/src/moon.js`; it is already in the list of parts in `dragons/build.mjs`. The chapter opens and plays without any change in another file. What is left to do for others:

1. **book.js** (made by the main session): the page of the book that opens it for twelve stars: `SPK.acts.total() >= 12`, then `toFly(11)`. To go on another day: `SPK.acts.next = k` (1 clouds, 2 river, 3 star dragons, 4 comet, 5 moon, 6 blanket) before `toFly(11)`; `book.box.at.n` is 11 then. `book.box.moon` is there as soon as it has been played to the end (or as far as the drawing).
2. **gear.js** (made by the main session): `book.box.moonfire = 1` is saved here when the dragon in the moon gives it. Nothing else is needed.
3. **book.js, `curtain` / `finish`**: chapter 11 has no picture of its own in the list of six; if a page number is looked up there, `11` must be allowed. (Tried with the present state: it opens without one.)
