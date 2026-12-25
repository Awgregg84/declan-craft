# Changes outside a5.js, m5.js and rocks.js (chapter 5)

Only tests and tools; nothing in the page itself outside our own files. All of them are on the branch deep-5 and can be taken over as they are.

1. `dragons/test/world.mjs`, in `start`, after `notes.t = 0; notes.card = null;`: `if (process.env.NEXT) SPK.acts.next = +process.env.NEXT; if (process.env.BRAVE) { SPK.book.box.brave = 1; SPK.acts.test = true; }`  (tests can begin at a later part, and go the brave way)
2. `dragons/test/stand/book.js`: `SPK.book = { done: {},` -> `SPK.book = { box: {}, save() { /* nothing is kept */ }, done: {},`  (acts.js asks for both)
3. `dragons/tools/pic.mjs` before `FLYTEST.toFly(+m);` and `dragons/tools/shoot.mjs` before `FLYTEST.toFly(chapter);`: the same two `if`s as in 1.
4. The three pretend children (`dragons/test/bot.js`, `dragons/tools/bot.js`: `think`; `dragons/test/world.mjs`: `child`): they remember `SPK.a5.want` together with the arrow, and in chapter 5 they do what it says (`{ x, y, power, slow, flap }`: what a good child would do now), with their usual delay. Without this they do not follow the shouts, and get bonked. See the lines with `five`.
5. New: `dragons/test/five.mjs` (chapter 5 by children of every kind: solo, kinds, wild, two, obey, leave), `dragons/tools/duo.mjs` (pictures with a friend beside you).
6. Good to know for others: `together.js` (`good`) refuses places above y = 500, so a stage in the sky must lie lower, or the friend is not seen. The stages of chapter 5 lie at about y = 330 to 420.
7. Sentences worth recording later (now read by the iPad's own voice): "Look! No claws!", "Was that Pip?", "AGAIN!", "NO!", "One ... two ... three ...", "It found us!", "I meant the OTHER left.", "I found a goat.", "In here we are safe!", "There is a rock.", "Bigger rock.", "It is gone.", "Good night.", "Oh. Bigger."
8. New: `dragons/test/slow5.mjs`: seconds for each part, a playing child beside an iPad nobody touches.
