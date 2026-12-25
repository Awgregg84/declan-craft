# Changes outside the files of chapter 4 that would help it

1. `dragons/src/start.js`, `toFly`: when a child goes on from a later place with a friend, the friend should begin there too.
   old: `two.send({ t: 'go', n: n || 0 });`
   new: `two.send({ t: 'go', n: n || 0, k: SPK.acts ? SPK.acts.next : 0 });`
   and where `m.t === 'go'` is heard, before `toFly(n, true)`: `if (SPK.acts) SPK.acts.next = m.k | 0;`
   why: else the other iPad begins at the beginning. (Chapter 4 already helps itself without this: it tells the other iPad for the first seconds, `news({ t: 'from4' })` in m4.js. Both together do no harm.)
2. `dragons/tools/bot.js` (and `test/bot.js`): nothing has to change. The acts of chapter 4 give the pretend child the signs it knows (`ui.arrow`, `ui.pulse`).
