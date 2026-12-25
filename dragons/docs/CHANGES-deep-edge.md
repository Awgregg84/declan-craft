# The winter tale (edge.js, chapter 12): what is there, and what has to be changed elsewhere

Everything is in `dragons/src/edge.js`. With the common state of 02:40 (book, stars, brave way and `book.finish(12)` know the number 12 already) it opens and plays without any change in another file.

## Changes in other files
1. **life.js** (nice to have). The small school of fish that jumps out of the water in front of a dragon also jumps through the ice floe in the film where the two old friends meet. The chapter switches it off if it can reach it.
   old: `  life.seats = HOUSES; life.guests = guests; life.dolphins = dolphins;`
   new: `  life.seats = HOUSES; life.guests = guests; life.school = school; life.dolphins = dolphins;`
2. **tools/chain.mjs** (only the test). Two children who watch every film to its end need about 430 seconds for this chapter; the test gives up after 330 and then says BAD.
   old: `ok = await L.run(330, end)`   new: `ok = await L.run(n === 12 ? 620 : 330, end)`
   and for the child who goes on alone, in the line above it: old `280, () => o.T.state ==`   new `n === 12 ? 620 : 280, () => o.T.state ==`

3. **help.js** (IMPORTANT, a clash of names). `kit.wave(place)` was there before: a ring of light that runs over the land (story.js). Its new meaning `kit.wave(dt)` has taken the old one away. m4.js still calls it with a place (`kit.wave(A)`, `kit.wave(M)`): alone the ring of light is missing, and with two children `told` becomes NaN, so that 'Help your friend! Press!' is never said again. The winter tale calls `kit.ripple` if it is there and does without if not.
   old: `  Object.defineProperty(kit, 'hint', { get: () => hintT > 0 });`
   new: `  Object.defineProperty(kit, 'hint', { get: () => hintT > 0 }); kit.ripple = kit.wave;`
   old: `    if (!kit.mate) return; if (on <= 0)`
   new: `    if (dt && dt.length) { kit.ripple(dt); return; } if (!kit.mate) return; if (on <= 0)`

## What this file does to the common parts (all of it by itself)
* The grey world: when it is loaded it puts a few lines into the shared shader text (`SPK.GLSL_FS`: `ring` and `finish`) and hands its numbers over in `SPK.use`. As long as nothing is grey that is one comparison for each dot. If core.js changes these two functions, look for `cut(` in edge.js: it changes nothing when it does not find its places (then the world without you simply keeps its colours).
* Places of its own (the wind, the edge, the storm at sea, the room at home) take the place of `SPK.cave`, as in moon.js; both files can live side by side.
* While the chapter runs `fly.look` is wrapped (two cameras of its own), `fly.gift` is 'none' where the round button means a warm puff or a call, `SPK.snow` is 1, `life.quiet` 0.7. `stop()` puts all of it back.
* `SPK.sound.stop` is wrapped, so that the few long tones of this chapter fall silent together with the rest.

## The acts, for tests
`SPK.acts.next = k` before `toFly(12)`: 1 the river of the wind, 2 the bay without you, 3 the way home, 4 together. `SPK.chapters[12].peek()` shows everything; `peek().go(r)` jumps to one of the twenty steps
(0 home, 1 string, 2 wool, 3 ride, 4 asked, 5 wind, 6 edge, 7 fog, 8 gulls, 9 net, 10 wall, 11 window, 12 plate, 13 back, 14 storm, 15 lights, 16 dot, 17 hug, 18 together, 19 end; 0, 4, 6, 7, 12, 13, 17 and 19 are films).
Feat: easy, press Flap yourself on all five waves; brave, wake all twelve stars of the wind.
