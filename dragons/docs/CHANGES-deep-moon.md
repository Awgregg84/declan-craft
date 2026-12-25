# The secret chapter (moon.js): what has to be changed elsewhere

Everything is in `dragons/src/moon.js`; it is already in the list of parts in `dragons/build.mjs`. The chapter opens and plays without any change in another file. What is left to do for others:

1. **book.js** (made by the main session): the page of the book that opens it for twelve stars: `SPK.acts.total() >= 12`, then `toFly(11)`. To go on another day: `SPK.acts.next = k` (1 clouds, 2 river, 3 star dragons, 4 comet, 5 moon, 6 blanket) before `toFly(11)`; `book.box.at.n` is 11 then, and it is taken away when the chapter has been played to its end. `book.box.moon` is there as soon as it has been played to the end (or as far as the drawing). `book.box.harp` is the most notes of the river caught in one go (of 31 or so; may be shown on the page).
2. **gear.js**: nothing. `book.box.moonfire = 1` is saved here when the dragon in the moon gives it, and the first time it is put on at once with `SPK.gear.wear('moonfire')`.
3. **book.js, `curtain` / `finish`**: chapter 11 has no picture of its own in the list of six; if a page number is looked up there, `11` must be allowed. (Tried with the present state: it opens without one.)

The arrow on the river and on the moon (start.js) and the beating ring of the stick (page.html) are already in the main state. Nothing else is needed.

After the critics: the six speakers of the chapter get their voices in `moon.js` (CAST, put into `SPK.scene.cast` when the chapter begins). An iPad nobody touches needs about 1.7 times as long as a playing child; a helper waits four seconds at every new goal, then the stick nods (`kit.nudge`), and only later comes a soft push.
