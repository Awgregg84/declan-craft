# Chapter 6, second round (after the critics): simpler

**Done, rules 1 and 2 in every globe.** One language of signs: golden light, the button that pulses, the nodding stick; never two controls at once, no arrow in the globes. At the first goal the sign comes after about one second, later after four; the soft push never before four seconds; both clocks begin again at every new goal. Seconds a globe takes, playing child / iPad nobody touches: sky 13.6/36, night 22.4/49, sand 11.4/22, mud 15/46, rain 13/38, sea 15/30, ice 20.5/34 (ice for an IceWing 19.2/29.8). Whole chapter 256/453 s.
* Black glass: before the doors it waits for the child. The star 'Not one bonk in the glass' only without help (an untouched iPad would have won it).
* Ice: whoever leans is quick, whoever does nothing slides slowly.

**Done, all [1].** Sea new (ribbed shell, round corals, fish with eyes, dark wall, light from above). Chimney: steam, stones fly outwards. 'All together! HOLD!' alone. The child in the hall knocks at the ball (kit.wave), it gets easy inside, 40 s at most: in the pairs I ran nobody waited more than about 20 s with all seven lamps lit. The brave way: the right ball answers every heartbeat, light and arrow after 8 s: 310 s instead of 410 for a child that plays well, about 510 to 535 for the clumsy one.

**Done, [2]/[3] that were cheap.** Four seconds to choose a globe, the cold balls gleam in turn; the heart sentence only when nobody speaks; 'Fly through the EMPTY door!' (easy); the wish with two children sooner; crystals instead of door frames; streaks in the ice; American words; two sentences in the sea and half of two others are gone.

**Left, on purpose.** The crack that runs in the lids and the ball that rolls away (more to explain), Crumb's 'Which one?' (more words), warmer mud and sand, a brighter first look into the hall, a longer look at the POP.

**Tested.** All 7 tribes x 6 kinds of children (42 of 42), odd ones (up, hold, left, tap), from places 1, 2, 3, fifteen pairs (delays 60 to 350 ms, easy with brave, untouched, leaving at five moments), two real pages twice, chapter 4 again, a real browser without GL or page errors; every globe is drawn faster than free flight. A child who steers wildly needs longest (about 450 s; mud 72 to 84 s).
**Not tested.** A real iPad, real voices, a child leaving in every single globe.

**Please keep** the line in help.js described as number 6 in CHANGES-deep-6.md: without it chapters 4 and 6 lose the ring of light, also at the great light.

---

# Report: chapter 6, "Hold Up the Roof", deep version (branch deep-6, dragon-work 34c9b83 merged in)

**There is.** New `a6.js`, hooks in `m6.js`, `cave.js` untouched. Seven globes, each a world with its own control and camera: ice (belly slide through a tube, over the ceiling), night (black glass: fly where you are not), rain (sling of glue), sea (bubbles lift the shell), sky (chimney with lids, you are the cork), mud (crane game with scales), sand (an hourglass that turns over). The roof sinks after lamps 2, 4 and 6. The heart in time with its beat, seven friends, silence, the great light as before. Endings unchanged.
**Brave.** The heart's colour says which lamp comes next, a harder form of every globe, a limping beat; after about 48 s in one globe the easy form comes quietly.
**Sparks** three for each way. **Feats** "Not one bonk in the glass" and "Never miss a beat". **Go on from** 1, 2, 3: two lamps, four lamps, the heart.

**Time** (rules simulator, without films, with about 20 s for choosing the ending): easy 235 s for a child who understands, 270 to 280 s for the usual pretend child, about 385 s for one who does nothing; brave about 410 s; two children 195 to 200 s.

**Checked before the merge:** all seven tribes easy, brave and with random touches; stick up, down, flat, always Flap, tapping, always left; starts from 1 to 3; connected real pages with menu, sleep, a lost line and one child leaving; software picture time about 25 to 65 % of forest flight, script under 1 ms; pictures of an upright iPad. **After the merge:** three tribes again, two children, connected pages (both to the end; one leaving), chapters 1 to 5 (35 of 35), a real browser without GL or page errors. Every spark was reached and both feats earned. Three fresh reviewers; what they found in these files is repaired.

**Not checked:** a real iPad or Safari; nobody has listened to the new sounds; one child leaving was tried at a few moments, not in every globe.
**Weak:** sea, sky, mud and sand are simpler than ice, night and rain; new sentences are hints and not recorded; two children who split up see only three or four worlds each.
**To do elsewhere:** `CHANGES-deep-6.md` (1 and 2, in acts.js, are real faults with one easy and one brave child; 4 is about time limits of tests).
