# Chapter 5, deep: "Left! Left! LEFT!"  (design)

What was changed on the way from this paper to the game (a5.js, m5.js), after children's critics had been at it:
* The heart of the gorge is LURE AND DUCK: a tree, a curtain of ice and a plug of snow bar the way; you wait for the rock, duck under it (stick down or the big button), and it smashes the way open.
* No white flashes: lightning swells and fades (SPK.sky.gentle: softer still). In the fall both children look down, so left is the same for both; only what is announced differs. In the gorge only UP and DOWN are shouted across.
* In the old ride any two children see every other rock each (violet eyes, the big button is the arrow) and shout it to the other one.
* Every act runs by its clock (A.t, the same on both iPads); a call that is not made comes by itself, in time (`late` in A.cue, LATE in the core). Whoever does what is shouted within 0.75 seconds is never hit, also on the brave way; `node dragons/test/five.mjs obey` proves it.
* The best thing in every act waits for the child's own hand (A.gate in the core: slow motion, then the nodding stick or the pulsing button, after 5 seconds soft help, after 8 it goes on by itself): the holes in the clouds, SNAP - catching Pip with the big button -, ducking under the rock, the bell. At the ledges a heart on the big button calls the little ones.
* Feats: easy: the goat's bell four times (kept in book.box.m5.g; then your dragon gets a red scarf on the meadow). Brave: five parts without a bonk (box.m5.c), not necessarily in one flight.
* a5.js is one file made of five blocks: the shared core (SPK.a5), cloud, fall, gorge, and two last lines. To begin at a part: `SPK.acts.next = 1..5` (tests: NEXT=2, BRAVE=1).

The heart: two children on a sofa who shout at each other. In every act each of them sees something that the other one cannot see. Alone: Button shouts, and the little ones on your back see things too.
Contrast: ride (wet, windy, rocks) - cloud (black, then blinding, thunder) - on top (silence, moon) - fall (depth) - ride (close to the wall) - gorge (narrow, something huge behind you) - silence, "bonk" - the whole mountain - dawn.
One new verb for each act: DODGE sideways - REMEMBER what the flash showed - FALL and catch - RUN and duck - FLAP.

## The little ones: each has one joke, in every act
* **Pip** (sand, neck): a daredevil. Arms up, "Again!" after everything terrible.
* **Dumpling** (mud, middle, fat): hungry. Counts, and everything looks like food. "It looks like a cake."
* **Snooze** (rain, hips, sits backwards): sleeps; is the only one who looks BACK, and reports disasters calmly. "There is a rock." "Bigger rock."
* **Bubble** (sea, on your head): "I can see everything!" and covers your eyes.
* **Spark** (sky, the smallest, on the tail): is sure that SHE does the flying. "I am pushing!"
* **The goat** with the red scarf and the bell: in every act it is already there, chewing, unimpressed: on a rock, in a flash of lightning on top of a cloud, on every ledge of the fall, on top of the big rock, on the meadow. Fly close by it and its bell rings. Nobody ever explains it.

## The course (easy way, pretend child, seconds of play)
**1 The ledges (62 s, as now):** three rocks, Pip, two rocks, Dumpling, Button finds a wall, a boulder, Snooze (ROAR).
**2 The thundercloud (45 s).** A gust lifts everybody up into the black cloud; white, then black. Only the lantern. Quiet. "Who turned off the light?" We are in a long hall of black cloud, with towers.
 Five walls of cloud stand across the way, each has ONE hole (left, right, up, left, right).
 * Something in the cloud begins to glow, a hum rises (2 s), FLASH: for a moment the whole hall is bright: there is the hole! Then dark again. Dumpling counts "One ... two ... three ..." BOOM. Fly to where the hole WAS. The next time the thunder needs only "One ... two", then "One ...", then it comes at once: the storm comes nearer. The BOOM gives you a push.
 * Missed: the cloud is soft: a muffled "pfff", and you come out with a white wig and a beard, and so do all on your back. Bleating. (Falls off after a few seconds.)
 * Easy: the rim of the hole keeps glowing softly, little lights lead there. Your own breath lights the hall up again (fire, stripes of a SeaWing, frost glitters ...). A NightWing sees the hole all the time in violet.
 * Alone: Button shouts. At the fourth wall he is wrong, flies into the cloud himself, comes out as a sheep: "The OTHER left!" (in time for you).
 * Two: the flash shows each hole to only ONE of the two (in turns; the other one is blinded: all white). Who sees it shouts; the big button is the arrow. NightWing: sees all of them.
 * Brave: no glowing rim, dark sooner; one flash shows two walls (remember both!); "Not left!"; the hole wanders.
 * Top: the last flash stands still, everything shines, and we shoot out of the top of the cloud: silence. Moon, stars, a white sea of clouds.
**3 The free fall (42 s).** Silence. Pip: "Look! No hands!" He slides down your wing like a slide. "Wheeee ..." (smaller and smaller). A pause. "... Was that Pip?" Everybody dives after him.
 A chimney of rock, a thousand steps deep, moonlight down one side, at the bottom something glitters. You look DOWN: Pip far below, turning somersaults, laughing. The stick moves you in all four directions, holding the power button folds the wings: faster.
 * Ledges stick out of the wall, now left, now right, one with a goat on it (always the same goat), a bush, a waterfall that falls along with you.  Touching: "boing" on snow or bush: you lose a little.
 * Alone: Button falls on his BACK in front of you, looks up and shouts what comes from above behind you (heaps of snow): "SNOW! LEFT!" - and does not see the ledges behind himself. Bonk. "I found a goat."
 * Two: one falls looking DOWN (sees ledges and Pip), the other falls on its back looking UP (sees the snow above the friend, but not what is under itself). Each must shout for the other. In the middle a gust turns both round: roles swapped.
 * Three grips: first Pip opens his little wings, "pop", shoots up past you, falls past you again: "Hi!" Second: he bounces off the goat's bush. Third: caught. All hug. "AGAIN!" - all together: "NO!" - Wings open just above the lake, spray, out.
 * Brave: two ledges at once with a gap, snow and ledge together, Pip dodges cheekily.
**4 The ledges again (28 s, as now):** Bubble on the head, Spark on the tail, LEFT! LEFT! LEEEFT! along the wall.
**5 The gorge (50 s).** "In here! Here we are safe!" A crack in the mountain, narrow, high, quiet, blue ice on the walls. Echo: "Safe! ... safe ... afe." Snooze, backwards, opens one eye: "There is a rock." It is as big as a house, fills the gorge, and rolls.
 * Bends: steer into them ("LEFT!"), or you scrape along the wall and it comes closer. A fallen tree: UP! A stone arch: DOWN! The rock jumps: DOWN!, it flies over you and is behind you again after the next bend. A plug of snow: your breath opens it (every tribe in its way; whoever does nothing goes through it head first and wears a hat of snow).
 * The fork: you go left, the rock goes right. Silence. "It is gone." - "Good night." - and it breaks out of the wall, closer than ever.
 * Alone: you look ahead; three short looks back over Snooze's sleepy face: the rock, bigger each time. "Bigger rock."  Two: one looks AHEAD (trees, arches), the other looks BACK (when the rock jumps). Both must be told by the other: only UP and DOWN are shouted across, so nothing is ever the wrong way round. After the fork they swap.
 * The end: a dead end. The rock comes round the last bend, slows down, rolls, rolls ... stops in front of your nose. Tock. Silence. A tiny pebble falls on its head: "bonk". The goat stands on top. "Meh." The pebble rolls on, tick, tick, tick, into a crack. Silence. And then
**6 The great slide (13 s, as now)**, swallowed, dawn, meadow, heap, film. Brave: the boulders that overtake you must be dodged, two at once.

Helping hand on the easy way: whoever is late is drawn softly to the right side, a little more after each mistake; nothing ever has to be repeated. Brave: no help; a mistake costs a wig, a snow hat, a tumble.
Brave shouts in 1, 4: later; "Not left!" (arrow crossed out, any other side is right); UP and sideways together; rocks that split in the air in front of you (the shout tells the side that stays free). Whoever does what is shouted in time is never hit.
Feat, easy: ring the goat's bell in all five places. Brave: not one bonk.
Sparks: (easy) 1 high above the way in the first ride, 2 behind a tower in the cloud, 3 on top of the fallen tree in the gorge. (brave) 1 out over the abyss, 2 under the goat's ledge in the fall, 3 in the wrong branch of the fork.
Go on from: 1 cloud, 2 fall, 3 ledges again, 4 gorge, 5 slide.
