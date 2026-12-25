# What chapter 6 (branch deep-6) needs in files that are not its own

New: `src/a6.js` (already in the list of `build.mjs`), `test/six.mjs` (children of every kind, in seconds), `tools/six.mjs` (pictures inside the globes), `docs/DEEP-6-DESIGN.md`. Own files changed: `src/m6.js`. Nothing else was touched; everything runs without the changes below, but 1 to 3 are real faults with two iPads.

**1. acts.js: a star of the other way.** The easy child's feat gives the brave child its blue star, and the other way round.
- old `kit.feat = () => { if (feat) return; feat = true; two.send({ t: 'feat' }); };`
- new `kit.feat = () => { if (feat) return; feat = true; two.send({ t: 'feat', b: acts.brave ? 1 : 0 }); };`
- old `if (m.t === 'feat') { feat = true; return true; }`
- new `if (m.t === 'feat') { if (!!m.b === acts.brave) feat = true; return true; }`

**2. acts.js: a spark of the other way.** The three places are others on the brave way, so spark 1 of one child must not take away spark 1 of the other.
- old `if (!theirs) two.send({ t: 'spark', i });`
- new `if (!theirs) two.send({ t: 'spark', i, b: acts.brave ? 1 : 0 });`
- old `if (m.t === 'spark') { found(m.i | 0, true); return true; }`
- new `if (m.t === 'spark') { if (!!m.b === acts.brave) found(m.i | 0, true); return true; }`

**3. start.js: where to go on from, for both.** Nothing sets `SPK.acts.next` from `book.box.at` yet, and the message 'go' carries only the number of the chapter. Whoever builds that: send the place too (`{ t: 'go', n, k }`), check it on the other iPad (a whole number, 0 to 3 here) and set `SPK.acts.next` there before the chapter begins; and set it at every start (0 when none), or an old one stays. If only one iPad begins later, chapter 6 still ends well, but the other child sees four friends arrive at once.

**4. test/two.mjs, test/stick.mjs, test/play.mjs: longer chapters.** Their time limits (300, 300 and 400 s) are now too short.
- two.mjs old `P.now < 300` new `P.now < 700`; stick.mjs old `w.notes.t < 300` new `w.notes.t < 700`; play.mjs old `w.notes.t < 400` new `w.notes.t < 900`

**5. book.js: the picture of the feat.** `SPK.acts.about[6]` = `{ feat: ['mirror', 'Not one bonk in the glass'], brave: ['heart', 'Never miss a beat'] }`: the icon ideas are a mirror with a star, and a heart with a ring round it.

**For the storyteller (new sentences, all short, now shown as hints):** see `say(` and `say1(` in a6.js, and in m6.js: "The lamps are hiding. Fly into the ball!", "Look at the heart: which colour is next?", "Tchi! Not me yet!", "When the ring arrives: ...", "Wait for your friend!".
