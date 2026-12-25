# Changes outside the files of chapter 4

None is needed: chapter 4 runs with the shared files as they are on `dragon-work` (merged here).
* `start.js` already hands the starting place on to the friend (`k` in the message 'go'). Chapter 4 also asks for it itself (`from4` in m4.js); both together do no harm.
* Chapter 4 puts a small style element into the page itself (`stick-ways`): the thumb stick shows the way (classes `go-up`, `go-down`, `go-left`, `go-right`). It could be used by other chapters: see `nudge()` in a4.js.
* `SPK.signs4` (signs of light, rainbow band), `SPK.drums4` (drums that keep time with the music) and `SPK.clouds4` (towers of cloud) in a4.js, and the mood 'dance' in army.js may be used by others (their heads explain them).
* Storyteller: these new sentences are read by the iPad's own voice until somebody records them: `node dragons/tools/lines.mjs all "4sky"` lists them.
* New tests: `dragons/test/solo4.mjs` (children who play in their own way, BRAVE=1, FROM=0..4), `dragons/test/duo4.mjs` (two of them, one may leave), `dragons/test/rhythm4.mjs` (children with more or less sense of rhythm in the dance).
