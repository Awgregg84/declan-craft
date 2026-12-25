# The secret chapter (moon.js): what has to be changed elsewhere

Everything is in `dragons/src/moon.js`; it is already in the list of parts in `dragons/build.mjs`. The chapter opens and plays without any change in another file. What is left to do for others:

1. **book.js** (made by the main session): the page of the book that opens it for twelve stars: `SPK.acts.total() >= 12`, then `toFly(11)`. To go on another day: `SPK.acts.next = k` (1 clouds, 2 river, 3 star dragons, 4 comet, 5 moon, 6 blanket) before `toFly(11)`; `book.box.at.n` is 11 then, and it is taken away when the chapter has been played to its end. `book.box.moon` is there as soon as it has been played to the end (or as far as the drawing). `book.box.harp` is the most notes of the river caught in one go (of 31 or so; may be shown on the page).
2. **gear.js**: nothing. `book.box.moonfire = 1` is saved here when the dragon in the moon gives it, and the first time it is put on at once with `SPK.gear.wear('moonfire')`.
3. **book.js, `curtain` / `finish`**: chapter 11 has no picture of its own in the list of six; if a page number is looked up there, `11` must be allowed. (Tried with the present state: it opens without one.)

Two small changes in other files, done in this branch. The chapter also works without them, but a child who has lost its way then sees no arrow at the edge on the river and on the moon, and the ring of the stick does not light up when it is to draw:

4. **start.js, `point()`**: the arrow at the edge of the picture is also for the two ways of moving that this chapter brings along (on the river, and hopping on the moon).
   - old: `if (target && T.state === 'fly' && fly.s.mode === 'fly') {`
   - new: `if (target && T.state === 'fly' && (fly.s.mode === 'fly' || fly.s.mode === 'hop' || fly.s.mode === 'surf')) {`
5. **page.html, style**: `kit.ui.pulse('stick', true)` makes the ring of the stick beat in gold, like the buttons.
   - old: `#stick.rest { opacity: .8; }`
   - new: `#stick.rest { opacity: .8; } #stick.now { border-color: var(--gold); box-shadow: 0 0 0 7px var(--gold), 0 0 26px 10px rgba(255, 214, 110, .55); animation: beat .7s ease-in-out infinite alternate; }`
