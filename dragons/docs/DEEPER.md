# The Seven Lamps, deeper: longer chapters, a brave way, stars, and a secret

Read `HOW-IT-FITS.md` first (rules of the code, the parts, speed limits; all of it still holds). This paper says what we are making tonight.

## Why
The story is finished, beautiful and online, and it is too short: a player who never gets lost needs 45 to 115 seconds of play for a chapter. A child of eight is through with it in one evening. A child of six must still manage everything alone, without
reading. So: **every chapter becomes a real adventure of four to six acts, with an easy way and a brave way, hidden sparks, a special feat and stars that are good for something.** "Go deep and incredible."

## What every chapter gets
1. **Acts.** About 200 to 280 seconds of play for the pretend child on the easy way (films not counted), so four to seven minutes for a real one. Four to six acts of 35 to 60 seconds. Every act brings ONE new thing and plays with it: show it where nothing can
   go wrong, let the child do it, twist it, then a small top with a laugh or a wow. Every act has another place, light, height or rhythm: a journey, not a list. Between two acts ten quiet seconds with a joke or a view. What is there now stays recognizable and its best
   moment stays the best moment, now better prepared. No padding: never more of the same, never waiting, never fetching things for their own sake.
2. **The brave way** (blue flame; `kit.brave`, chosen by each child for itself on the chapter's page). Not only faster: cheekier. The others know new tricks, the helping hand is gone, there is one more turn of the screw in every act, and it takes skill: timing, steering, watching, remembering,
   working together. An eight-year-old should need two or three tries for the hard bits and grin. A mistake costs something funny and at most the last ten to fifteen seconds, never a whole act, never tears. On the easy way everything succeeds in the end, help comes by itself as it does now. With two
   children each has its own way: **a child on the easy way must never be hindered or have to repeat something because the other one is brave** (what concerns only one dragon follows that child; what both share is only made livelier).
3. **Three lost sparks** a little off the way, in different acts, each a small discovery (behind the waterfall, inside the giant shell, where only somebody looks who is curious), other places on the brave way. `kit.sparks([...])`.
4. **One feat** for each way ("Nobody has seen you", "Not one bonk", "Catch both captains without letting go"): a picture and at most six words, in `acts.about[n]`; when it is done: `kit.feat()`.
5. **Places to go on from**: `kit.reach(k)` at the beginning of act k (1, 2, ...), and `start(from)` begins there (also the best tool for your tests: `SPK.acts.next = 3; FLYTEST.toFly(5)`).
6. **Something for each tribe**: at least twice in a chapter the tribe matters (fire, hiding and venom, breath under water and light, frost, digging, strength, seeing what comes): never a locked door, always another way or joke.
7. **Two children**: every act has something to do for both at the same time, best of all something they must do together or shout to each other. Whoever is alone gets one of the friends as a partner. If one leaves in the middle the other goes on.

## The chapters. These are ideas to start from: make them better, throw out what is weak, but keep the spirit
**1. Five Cold Lamps** (story.js; new acts in `a12.js`). New are the **Smudges**: cheeky little balls of soot with big eyes, who live in the cold haze. They find a burning lamp so nice and warm that they all crowd round it, and *pfff*, it is out; giggling they carry the flame away. (1) The first two lamps as now: learning to fly and to
breathe. (2) The third lamp burns, the Smudges come, the flame is stolen: a chase low through the wood after a flame that bobs from paw to paw, slalom between trees, a roll blows them apart, they sneeze. (3) The island lamp in the gusts: two small torches at its foot have to burn at the same moment (two children together; alone quickly one after the other), the wind
blows one out again and again: find out when it holds its breath. (4) The way up to the mountain lamp: from warm updraft to warm updraft in a spiral through thick haze, where one sees nothing, only hears the bell of the lamp and the goats. (5) The great breath up there. And the Smudges? They were only cold (as the mountain will be). They may sit round the lamp, glow like embers, and from then on they fly
as sparks round all lamps, wave, and cough in tune with the mountain.
**2. The Show-off and the Sneak** (story.js; `a12.js`). (1) Which of three rocks? Listen for the squeak in the dusk; gulls on guard sound the alarm if one comes too close. (2) The four knots as now, but after each knot the guards change their ways: sleepy; looking in turns; walking to and fro; back to back ("Now NOBODY gets past us!"). (3) Crumb is free, the alarm horn sounds: the flight home, the guards behind you with their
lanterns, through the needles, under the arch, behind the waterfall: whoever hides, hides; whoever shows off, leads them astray; Crumb on your back tells what he sees behind you. (4) They fly into their own net. "Nobody ... gets ... us ... out." Crumb decides whether to help them (he does).
**3. The Lamp Under the Sea** (m3.js, deep.js; `a3.js`). (1) The dive and the garden as now, two jellies. (2) The dark grotto: only your jellies give light, and they only shine as far as you keep them together; currents that push; sleepy eels in the holes whom one must not wake (slow!). (3) Singing crystals: they ring and light up in an order, the child swims through them in the same order, three, four, five notes; the last melody opens the giant shell.
(4) Madame Blub, longer and funnier: her arms wander, she holds the lamp tight in her sleep, turns over, takes you for her pillow; three rounds, each different. (5) The light must be carried on: three dark corners of the reef where something big and shy waits for it (the last one is a whale calf that has lost its family), and the way up with the whales, on their songs, out into the sun.
**4. The Two Captains** (m4.js, army.js; `a4.js`). (1) You fly in the red army, then in the blue one, in disguise (a ribbon round your neck, now red, now blue) and hear that both tell the same story: do as your row does (up, down, left, a roll) or your ribbon slips. (2) The Red Captain, three straps, each with another trick. (3) The Blue Captain in the clouds, hide and seek in towers of evening light, "BOO!".
(4) Both armies are still cross: the great **dance of the sky**: you show a trick, first your friends copy it, then a row, then hundreds; then somebody else shows one and you copy it: a rhythm game with the whole sky (roll, dive, climb, breath, to the music), until nobody knows any more who is red and who is blue. (5) Reunion, fire in the sky, the mountain.
**5. Left! Left! LEFT!** (m5.js, rocks.js; `a5.js`). It has the best length already; it needs contrast. (1) as now. (2) Through the thundercloud: lightning always comes after a glow in the cloud, thunder in time: fly from flash to flash. (3) One of the little ones slides off (nobody is hurt, he laughs): catch him in a free fall, down, down, past surprised goats. (4) The gorge: a rock as big as a house rolls after you, round every bend it is there again, closer;
at the last bend it stops in front of your nose, and a tiny pebble falls: "bonk". (5) The great slide as now.
**6. Hold Up the Roof** (m6.js, cave.js; `a6.js`). Every one of the seven little lamps gets its own small trial of 15 to 25 seconds in the manner of its tribe (melt the way free; a mirror maze of black glass; a tunnel of running sand; carry a stone together; a jungle of sticky threads; swim under the lake; a slide of ice): not seven times the same. Between them the roof really sinks: the hall changes. Then the heart: it beats, weakly; breathe **in time with it**,
it gets stronger, all friends join in, one after the other; the silence; the light. The rest as now.
**Secret: The Dragon in the Moon** (`moon.js`, chapter 11). In our moon a dragon lies asleep (look at it). Whoever has earned twelve stars sees them rise one night and form a road into the sky. (1) Through the clouds onto a sea of clouds in moonlight. (2) Surfing on the northern lights. (3) The seven dragons of the stars: signs whose lines are broken; fly from star to star in the right order and each comes alive, made of light, and flies along. (4) Riding a comet. (5) The moon: huge; little moon mice
who nibble at it ("so THAT is why it gets thinner"); the sleeping one, with an eyelid as big as a lake. Who lit the seven lamps the very first time, long ago? She did. She is not woken with noise but with something kind. Her gift is moonfire (silver). Then she yawns and turns over in her sleep, and that is why there is a crescent tonight. It must be the most beautiful thing in the whole game, quiet, wide, funny in small things.

## Stars, and what they are good for (made by the main session: acts.js, book.js, gear.js)
Three golden stars for every chapter (finished; all three sparks; the feat) and three blue ones for the same on the brave way: 36. They open treasures: hats, wreaths and goggles, trails of sparkles, bubbles and rainbow, other colours of fire, golden scales, a crown, wings of light, and with twelve stars the way to the moon.

## The common part: acts.js (loaded after story.js, before the chapters)
```
SPK.acts.add(n, { id, start(), step(dt, t), stop(), share() -> small data | null, heard(data, clock), news(m), alone(), base: true })
        an act of chapter n. base: true = the chapter's own step goes on underneath (else it waits). While an act is played kit.phase_, kit.clock, kit.count belong to the act; afterwards the chapter has its own back
kit.act(id, next)       called by the chapter at the place where the act belongs (on both iPads, when their story gets there); next() goes on. Whoever comes first opens it for both; whoever has had it goes straight on
kit.actDone()           the act is over (one iPad says it, the other hears it)
kit.tell(m)             a message to the same act on the other iPad -> news(m)
kit.brave, kit.braveMate          this child, the other child
kit.sparks([p | { at, r, when() }, ...three])      kit.feat()      kit.reach(k)      SPK.acts.from (as given to start(from))
SPK.acts.about[n] = { feat: ['icon idea', 'at most six words'], brave: ['icon idea', 'at most six words'] }
```
Use it where it helps; an act that belongs closely to the old part may as well be a phase of the chapter itself. The pretend child of the tests follows `ui.arrow`, holds the button that pulses (`ui.pulse('power', true)`), flaps when the goal is far: give these signs in new acts too (children need them as well), or teach the pretend child what is new.
Words: a storyteller has recorded most of the old sentences (voices.js). Keep those sentences. New ones are read by the iPad's own voice: few, short, funny, at most eight easy words, and never both voices within one film or one conversation.

## Speed, size, care
No scene above 110% of plain forest flight (software picture time, same run), script under 2 ms a picture for your part, about 10 MB of graphics memory more per chapter at most, everything built when the chapter is opened (`prepare`, `needs`) and never in the middle of play, no new objects per picture. Old iPads count. Safari: no pow() of numbers that can be below nought, no uploads after the first draw.
Nobody is ever hurt, nothing is really frightening, nobody loses. Only the seven tribe names come from books: nothing else from any book, film or game, and no copy of an existing game or level.
