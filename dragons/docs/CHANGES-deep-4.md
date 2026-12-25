# Changes outside the files of chapter 4

None is needed: chapter 4 runs with the shared files as they are on `dragon-work` (merged here).
* `start.js` already hands the starting place on to the friend (`k` in the message 'go'). Chapter 4 also asks for it itself (`from4` in m4.js); both together do no harm.
* The nodding stick is now the shared `kit.nudge` of help.js; chapter 4 no longer has one of its own.
* `SPK.signs4` (signs of light, rainbow band), `SPK.drums4` (drums that keep time with the music) and `SPK.clouds4` (towers of cloud) in a4.js, and the mood 'dance' in army.js may be used by others (their heads explain them).
* Storyteller: these new sentences are read by the iPad's own voice until somebody records them: `node dragons/tools/lines.mjs all "4sky"` lists them.
* New tests: `dragons/test/solo4.mjs` (children who play in their own way, BRAVE=1, FROM=0..4), `dragons/test/duo4.mjs` (two of them, one may leave), `dragons/test/rhythm4.mjs` (children with more or less sense of rhythm in the dance).

## Second round (after CRITICS.md)
Seconds for each part on the easy way, pretend child / iPad nobody touches: row 44 / 68, Red Captain's three straps 17 / 26, 8 / 14, 9 / 17, Blue Captain's 9 / 15, 11 / 36, 19 / 36, dance 78 / 78, party 15 / 26, everything 210 / 320. In the dance the clock rules: there the sky copies the first steps, joins in fully and breathes fire ONLY if the child does it.
* Rule one: help counts the seconds without a thumb anew for every new goal (`X.idle`, `soft()`): 4 s nothing, then the push. In the row the next order waits until you are in your place (8 s at most).
* Rule two: no arrows for up, down, left and right any more; the stick nods, a button pulses. Round the tower of cloud light, sign and friend lead the OTHER way round.
* Rule four: while the friend hides from the Blue Captain, `kit.wave` lures him: 11 s instead of 44 s when the hiding child is brave.
* For the main session: help.js gives `kit.wave` a new meaning. The old one (a ring of light over the land, story.js) was used by m4.js only, which now has its own. And `kit.wave` wants a fresh press: a child who already holds the button when waiting begins never helps. Chapter 4 counts a held button itself (2.5 s); perhaps help.js should do that for all.
* Left out on purpose: the great STOP in the dance (a new rule to explain), soft feet for the cloud towers, fewer dragons on 'Light'.
