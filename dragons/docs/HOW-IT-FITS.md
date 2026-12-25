# How the dragon story is put together

Working notes for whoever builds on it. They were written while it was being made, for several builders at once, so they speak of "your part" and of folders that begin with `M/`: those were on
the first builders' machine. Here the same things are: sources in `dragons/src/`, the page is put together by `node build.mjs` (order of the parts: PARTS in `dragons/build.mjs`), tests without pictures in `dragons/test/`
(`CH=3 node dragons/test/play.mjs sky3,rain3`, `CH=3 node dragons/test/two.mjs sky-rain3`), pictures and whole play-throughs of the real page without a browser in `dragons/tools/` (`npm install` there once; it draws with
Mesa: `apt-get install -y libegl1 libgles2 libgl1-mesa-dri python3-pil`):

    node build.mjs && node dragons/tools/pic.mjs 3 sky look "dive=SPK.fly.wet | later=5"        pictures: dragons/tools/out/look-dive.png ...
    node dragons/tools/lines.mjs all "1sky,2rain,3sea"                                          plays whole chapters in seconds and lists everything that is said



---------- 1. The rules for the code ----------

# Two dragon missions on a test page: what we are making, and the rules for every part

This is a home-made dragon game for young children. There is already a finished test page: you fly one of
seven smooth dragons over a smooth bay on an iPad. It looks very good (see `out/base-fly.png`, `out/base-back.png`) and we now
add two missions to it. It is a home-made fan test in the spirit of a series of dragon books: only the seven tribe NAMES come
from the books. Everything else (characters, places, story, look) must be our own.

**Mission 1, "Five Cold Lamps".** Great stone lamps round the bay went out one night. Fly round and breathe fire into five of
them; dark haze rolls off the land with each one; when the fifth burns, the mountain gives a small, funny cough. "What was THAT?"
SkyWings, NightWings, SandWings and MudWings breathe fire. RainWings, SeaWings and IceWings have no fire (that is how it is with these tribes, and
children notice), so they carry a burning branch in their claws and light the lamps with that.

**Mission 2, "The Show-off and the Sneak".** A baby dragon (his name is Crumb) is caught in a rope net in a nest on top of a tall sea rock. Two
grumpy guards sit on two rocks beside it and swing lanterns that they hold in their mouths. A RainWing is the sneak: it fades into the
background (camouflage) when a lantern's beam comes by, melts the four knots of the net with venom, and flies Crumb home on its
back. Any other tribe is the show-off: it loops, roars and breathes fire (or frost, or flashes its stripes) so that both beams follow it,
while a friendly RainWing does the sneaking. Alone, a friendly dragon does the other job.

Nobody is ever hurt: no blood, no dead bodies, no "You died". Caught = a funny tumble. Beaten = goes home in a huff.

## Where things are

Everything is in `M/` ("M"). The page is plain JavaScript and WebGL2 without any library: `M/src/*.js`, joined
in this order: `core.js, bay.js, land.js, dragon.js, breath.js, things.js, sound.js, fly.js, story.js, start.js` + `page.html`.

* **Work in your own copy**: `cp -r M/src M/w-<yourname>/src` first, change ONLY the file(s) you own there, build with
  `node M/build.mjs M/w-<yourname>` (makes `w-<yourname>/dist/page.html`). When finished, copy your own file(s) back to `M/src/`. Never edit anybody
  else's file, anything outside `M`. If you need a change in someone else's file, say so in your answer.
* `breath.js`, `things.js`, `sound.js`, `story.js` are only stand-ins in the copy you get; other people are writing the real ones at the same time, against the
  agreement below. So do not rely on another part looking like anything yet.
* **Pictures**: `node M/shot.mjs M/w-<yourname> <scene.js> [prefix]` opens the page in a browser and saves pictures in `w-<yourname>/out/`. Read the top of `shot.mjs`; an example scene is `M/out/scene0.js`. A
  scene can place the camera itself, e.g. by replacing `SPK.fly.look` with a function that gives back `{ pos, at, fov, roll, snap: true }`. A run takes about 10 to 20 seconds, on a slow
  software renderer. Look at your pictures with the Read tool, judge them like a strict art director, improve, look again; several rounds. Put many small views in few runs.
* **At most two browsers run at once** on this machine; `lib.mjs` already waits for a free slot, so just be patient, never start a browser any other way, and never run
  something heavy in the background. Stop only programs you started yourself.
* `core.js` is worth reading first (400 short lines): the shared shader text (`lit`, `shadowAt`, `air`, `finish`, noise), `SPK.program(vs, fs)`, `SPK.use(P)`, `SPK.bindNoise`, the passes.

## Rules for the code (learnt the hard way; every one of them matters)

1. **Plain ASCII only**, also in comments. No web addresses, no network, no storage, no library, no `eval`. Not a word of real names or of the books' characters or places.
2. The page's own style: each file is one `(function () { 'use strict'; const SPK = window.SPK; ... })();`, compact but readable, with short comments in plain English that say WHY.
3. **All handing over of data comes before the first thing is drawn.** `ready()` works things out and uploads (bufferSubData / texSubImage2D); `draw()` only sets uniforms and draws. An upload in the
   middle of a picture makes Safari on iPads stop and restart the drawing step, which costs a lot. Never write into a buffer the chip may still be reading: keep three copies and take turns.
4. No `flat` varyings, no uniform arrays, no geometry tricks, no `gl_FragDepth`, no reading of the depth or the picture drawn so far, no extra framebuffers while a picture is being drawn, no `getError`/`readPixels` per picture.
5. `pow()` of a number that might be a hair below zero gives black or white dots in Safari: clamp first. No division by something that can be 0. No NaN, ever.
6. **Cheap.** Older iPads must hold 60 (at least 30) pictures a second and the page already uses a good half of the time. Fragment work counts most: keep see-through things small on the screen and simple; no loops of noise per dot. Few draw calls. No memory
   made anew for every picture (no new arrays or objects per frame in hot loops): Safari would stutter when it tidies up.
7. Programs are compiled and meshes are made in `build()`/`prepare()`, while the page is loading, never in the middle of flying.
8. The state you may count on when `draw()` is called: depth test on (LEQUAL), depth mask on, cull face on (BACK, CCW), blend off, texture unit 0 active, no vertex array bound. **Leave it exactly like that.** Texture units 14 and 15 are taken (bones, shadow map); use 1 to 8 and set them yourself.
9. Everything is drawn relative to the camera: the vertex shader gets world places minus `uCam` (`SPK.cam`), and `uVP` takes it from there. `SPK.pass` is `'shadow'` while the shadow map is drawn (then only depth matters, use a very simple program) and `'main'` otherwise.
10. Colours are worked out in linear light and end with `outColor = vec4(finish(air(c, vRp)), 1.0)`; `finish` is exposure, a film curve and the step to screen colours.
11. Sizes: y is up; yaw 0 looks along -z; `SPK.fly.s` is the player. A dragon is about 9.5 long, 12.6 across the open wings, 2 to 3.5 high when standing. The sea is at y = 28.9. Home (the start) is at x 30, z -10. `SPK.land.H(x, z) + 1` is the height of the ground.
12. The sun stands still (its direction is `SPK.E.sun`); its colour and the haze change during a mission.

## The agreement: what each part offers

### dragon.js (many dragons)
```
SPK.dragon.make({ tribe, light, baby }) -> d   a dragon: { tribe, light, baby, pose: {...}, hide: 0..1, flash: 0..1, warm: 0..1, shown: true }
                                               tribe, pose, hide, flash, warm, shown may be changed at any time by whoever holds it
SPK.dragon.prepare(tribe, { light, baby })     makes the body and compiles the programs ahead of time
SPK.dragon.ready(d)                            works out bones and wings from d.pose and hands them over (once per picture, before anything is drawn)
SPK.dragon.draw(d)                             draws it in the present pass (shadow or main); solid
SPK.dragon.drawHidden(d)                       draws a (partly) faded one, after the land, the sky and the sea
SPK.dragon.spot(d, name) -> { p, f, u }        world place, forwards, up. names: 'mouth' (between the lips, f = the way breath comes out), 'head' (between the eyes), 'back' (where a rider sits), 'claws' (between the front claws, tucked in flight)
SPK.dragon.drop(d)                             gives its memory back
```
pose values: `x y z yaw pitch roll flap(0..1 round) glide(0..1) fold(0 open, 1 folded) legs(0 standing, 1 tucked for flight) walk walkAmt turn(-1..1) t lookYaw lookPitch jaw(0..1) scale`.

### breath.js (everything see-through)
```
SPK.fx.build()                                  while loading
SPK.fx.clear()                                  forget everything at once (a mission starts or stops)
SPK.fx.stream(kind, at, dir, aim, dt, power)    a breath: called every picture while it lasts. kind 'fire' | 'frost' | 'venom'. at: world place of the mouth, dir: unit, forwards. aim: [x, y, z] or null: the stream bends
                                                gently so that it arrives there. power 0..1 (how strongly; default 1). Reaches about 26. For venom: single drops that fly in an arc, not a jet
SPK.fx.burst(kind, at, o)                       something that happens once. o: { size: 1, n, dir, color } (all may be missing). kinds: 'catch' (a lamp catches fire), 'spark', 'smoke', 'steam', 'dust', 'splash', 'snow', 'drip' (venom sizzling on a rope), 'pop' (a knot bursts), 'poof' (a
                                                puff of soft coloured light when a RainWing fades in or out), 'heart' (little hearts), 'star', 'wind' (a gust from a wing beat), 'cough' (the mountain coughs: a big soft ring and puff of grey-brown dust), 'huff' (a small cross grey cloud from a guard's nose)
SPK.fx.flame(at, size, power)                   a flame that burns during this picture (call again for every picture). size 1 = a torch, 5 = a great lamp's flame, as tall as a tree
SPK.fx.glow(at, radius, color, power)           a soft halo during this picture
SPK.fx.beam(at, height, radius, color, power)   a tall soft column of light standing on `at` during this picture: marks a place from far away
SPK.fx.cone(at, dir, length, halfAngle, color, power)   the light cone of a guard's lantern during this picture
SPK.fx.trail(points, color, power)              little lights drifting along a path of 2 to 12 world points during this picture, showing the way
SPK.fx.ready(dt)   SPK.fx.draw()                once per picture; draw() is called after the sea, so only see-through things
```
color: [r, g, b] linear, 0..1 or more. Things "during this picture" are collected until `ready()`, drawn by `draw()`, and forgotten.

### things.js (solid things that stand about)
```
SPK.things.build()
SPK.things.add(kind, at, o) -> t       t = { kind, at: [x, y, z], yaw: 0, shown: true, ... } and stays in the picture until removed; its values may be changed at any time
SPK.things.remove(t)   SPK.things.clear()   SPK.things.ready(dt)   SPK.things.draw()  (called in the shadow pass and in the main pass)
SPK.things.BOWL                        how high above `at` the foot of a lamp's flame is
SPK.things.knot(net, i) -> [x, y, z]   where knot i (0..3) of a net is
```
kinds: `'lamp'` (`lit` 0..1), `'perch'` (`r`), `'nest'`, `'net'` (`melt: [0,0,0,0]`, `gone` 0..1), `'lantern'` (`dir`, `glow` 0..1; `at` = the top of its ring), `'branch'` (`dir`), `'crack'` (`open` 0..1), `'flock'` (`r`, `n`, `scatter` 0..1).

### sound.js
```
SPK.sound.wake()              called inside a tap: starts the audio (iPads only allow it there). Safe to call again and again
SPK.sound.on                  true/false, may be changed at any time
SPK.sound.play(name, o)       one sound. o: { at: [x, y, z] (world place: quieter and duller far away, left or right), n: number, loud: 1 }
SPK.sound.step(o)             every picture: { dt, speed (0..34), beat (flap 0..1 round), effort (0..1 how hard the wings work), breath: null | 'fire' | 'frost' | 'venom', hide: 0..1, flame: how near the nearest burning lamp is 0..1, high: 0..1, still: true while resting }
SPK.sound.mood(name)          very quiet background: 'gloom' | 'hope' | 'sneak' | '' (none)
SPK.sound.stop()              silence at once (page hidden, menu)
```


---------- 2. The parts and what each of them offers ----------

# The Seven Lamps: the big version. What we are making, and how the parts fit together

Read `BRIEF.md` first (the rules for the code, learnt the hard way: all of them still hold; the parts it describes exist and are finished).
This file is about the big version. Everything is in `M/` ("M").

The goal: something children will remember. It is a smooth 3D dragon
adventure on two iPads, in Safari, one page, no library. Two missions, two-player mode and a beautiful bay exist and are online. Tonight we add the rest of the
story, the sea, the night, the inside of the mountain, a sky full of dragons, music and a storybook. You make ONE part of it, about a dozen others make the others at the same time.

**What "incredible" means here:** moments that make a child say "WOW" out loud and call the others. Big, clear pictures (one main thing, strong light, depth, movement everywhere), things that react to the child, warmth and
humour. Not: more buttons, more text, more systems. When in doubt make one moment perfect instead of three fair ones.

## The story (all of it is ours; only the seven tribe NAMES come from books. No name, place, character or plot of any book, never)

Seven great lamps kept the dragon lands bright and warm. In one night all seven went out. Every tribe blamed the others, and a war began.

1. **Five Cold Lamps** (done). The child lights five of them round the bay. When the fifth burns, the mountain gives a small, funny cough. "What was THAT?"
2. **The Show-off and the Sneak** (done). A baby dragon, **Crumb** (a pale blue IceWing baby), is freed from a net on a sea rock, past two grumpy guards with lanterns.
3. **The Lamp Under the Sea.** The sixth lamp stands on the sea floor, in the dark. You dive in (the first big WOW: from bright day through the surface into the reef), follow the coral canyon down, wake five sleepy **glow-jellies** that then
   follow you like ducklings, and find the lamp: a huge, sleepy **octopus** sits on it like a hat. Tickle it until it giggles, turns all colours and floats off. The jellies swirl into the bowl, the lamp burns blue-green, light runs over the whole reef, and a family of whales passes overhead, singing.
4. **The Two Captains.** Sunset. Two armies of dragons, red ribbons and blue ribbons, circle over the bay. "You put out our lamps!" "No, YOU did!" The child chases the two masked captains through the crowd and loosens their masks (hold the power button close behind them). The masks
   fall: they are best friends from when they were small, **Rumble** (a big MudWing) and **Tumble** (a small SandWing). "Rumble?!" "Tumble?! You still owe me a fish!" Hug, hearts, both armies breathe their fire into the evening sky like fireworks, the first stars come out. Then the ground shakes: it was never the tribes. **It was the mountain.** It coughed, and blew the lamps out.
5. **Left! Left! LEFT!** Night, storm, lightning. The mountain shakes and rocks fall. On its ledges sit five little ones who cannot fly yet. Only NightWings can see where a rock will land. One flies, the other shouts. (Alone: the NightWing **Button** flies ahead and shouts "LEFT!", "RIGHT!", "UP!".) The little ones hop on, one after the other, until your back is full.
6. **Hold Up the Roof.** Inside the mountain: a huge crystal hall, dark. The mountain is not angry. It is **cold**: the seventh lamp, its heart, went out first, and it has caught a cold. The roof is coming down. Seven little lamps call the seven tribes: with each one you light, a friend from the earlier chapters flies in and holds up a part of the roof
   in its tribe's own way (IceWing: a pillar of ice; MudWing: carries a boulder on its back; SandWing: digs a prop out of the sand; SeaWing: waterfall; SkyWing and NightWing: melt the crack shut; RainWing: sticky venom glue). Then everybody breathes on the heart at once. Light runs through every crystal of the hall (the biggest WOW of all). The mountain sighs, warm at last, and snores.
   **The ending the child chooses:** two crystals: "A home for everybody" (a village of nests and lanterns grows round the meadow where you start) or "A light for everybody" (the mountain glows from now on, and northern lights dance over the bay every night). Then all friends fly over the bay together at dawn, and the song.

Nobody is ever hurt: no blood, no dead bodies, no "You died", no weapons. Whoever is hit tumbles through the air and laughs or grumbles; whoever is beaten goes home in a huff. Nothing in it is really frightening for a six-year-old: even the storm has something funny in it.
Seven names for the computer's dragons: RainWing **Pickle**, SkyWing **Waffle**, NightWing **Button**, SeaWing **Noodle**, IceWing **Snowball** (grown-up), MudWing **Rumble**, SandWing **Tumble**; the two guards of chapter 2 are **Bramble** and **Thud**. The mountain is **Old Grumbler**. The octopus is **Madame Blub**.

**One player or two.** Every chapter works alone and for two children on two iPads (each flies its own dragon, any of the seven tribes, also twice the same). With two, each has a job; alone (or when a job is not taken) one of the computer's dragons does the other one.
**What each tribe can do:** SkyWing, NightWing, SandWing, MudWing breathe fire (only these four). RainWing hides and spits venom that melts ropes, straps and locks, never dragons. IceWing breathes frost (freezes rocks in the air, makes ice). SeaWing breathes water and lights up its stripes. MudWing is strong enough to catch boulders. NightWing sees where rocks will land. SandWing digs.
Whoever has no fire carries a burning branch where fire is needed (exists: `kit.carry`).

## What is there already

* `M/w-big/src/`: the page's sources, joined in the order of `PARTS` in `M/w-big/build.mjs`. Finished parts: `core, bay, land, dragon, breath (SPK.fx), things, sound, net, fly, together, story (chapters 1 and 2 and the shared toolbox), start`. New parts are **stand-ins** (small files that do nothing much, but have the right names): `sky, deep, army, rocks, cave, life, music, scene, m3, m4, m5, m6, book`.
* `start.js` already calls every new part at the right moment (`picture()`, `tick()`, `turn()`): read those three functions. `SPK.place` is `'bay'` or `'cave'`. A chapter names what it `needs` (built when it is first opened, behind a curtain), its `place` and its `hour`.
* `fly.js` can already dive (push down close above deep water), swim, leap out, hold its breath (`S.air` 1..0, SeaWings need none, whoever runs out pops up by itself), bounce off cave walls, roll (Flap twice). Its state is `SPK.fly.s` ("S"); `fly.wet` = under water. The sea's surface is at y = 28.9.
* **Real light**: `SPK.light(at, reach, colour, strength)`, called for every picture, makes a flame, a crystal, a jelly really light up land, trees, dragons and things near it. The four most important ones are used. Lamps, fire breath and burning branches do it already. By day they hardly show; at night, in the sea and in the cave they make the picture. `M/out/night1.png` shows it. Use it.
* `lit()`, `shadowAt()`, `air()`, `finish()`, noise: the shared shader text in `core.js`. Every solid thing goes through them, so that everything lies in the same light.
* Pictures of what it looks like now: `M/out/z1.png`, `z2.png`, `two-play.png`, `y1.png`, `night1.png`.

## How to work

* **Your own copy:** `mkdir -p M/b-<yourname> && cp -r M/w-big/src M/b-<yourname>/`, change ONLY the file(s) you own, build with `node M/w-big/build.mjs M/b-<yourname>` (makes `b-<yourname>/dist/page.html`).
* **Hand in early and often:** as soon as something works well (first time after about 45 minutes), copy your own file(s) to `M/w-big/src/`, and again whenever it got better. `M/w-big` must always build and run: check before you copy. Take the others' newest files from there now and then (`cp M/w-big/src/<theirs>.js M/b-<you>/src/`). Never edit anybody else's file, or anything outside M. If you need something from another part, say so in your answer, and work with the stand-in until then.
* **Pictures** (WebGL works here only with slow software graphics; about 0.3 to 0.6 s a picture): `node M/shot.mjs M/b-<you> <scene.js> [prefix]` for scenes you set up yourself (read the top of `shot.mjs`; examples `M/out/scene0.js`, `M/out/night1.js`; `SPK.fly.look` can be replaced to put the camera anywhere), and `PAGE=M/b-<you>/dist/page.html node M/film2.mjs <chapter 0..6> <tribe> <prefix> "<name>=<condition> | ..."` to play a chapter with a pretend child and photograph moments (in a condition `S` is your dragon, `G` is `SPK.story`; a number means so many seconds on). `M/sheet.py <out.png> <columns> <width> <files...>` puts pictures side by side. **Look at your pictures with the Read tool, judge them like a strict art director, improve, look again: many rounds.** Put many small views (say 500x340) into one run. Also look at an upright iPad (820x1180) once.
* **Pictures without a browser (new, use this first):** `PAGE=M/b-<you>/dist/page.html node M/quick/pic.mjs <chapter 0..6> <tribe> <prefix> "<name>=<condition or seconds> | ..."` takes the same moments as film2.mjs, runs the real page in Node and draws it with Mesa: about 20 s to open and 1 s for each picture on a quiet machine, no waiting for a browser place. (SIZE=820x1180 for an upright iPad, LEVEL=0..3 for the quality.) It shows the 3D picture exactly, but not the buttons, bubbles and texts that lie over it: for those use film2.mjs. `M/quick/page.mjs` is the part you can use in scripts of your own (openPage, shot, draw).
* **Rules without pictures, in a second** (Node only): `CH=3 SRC=M/b-<you>/src/ node M/sim/play3.mjs sky3,rain3` plays a chapter with a pretend child, `CH=3 SRC=... node M/sim/two3.mjs sky-rain3` plays it with two over a slow line. `sim/world3.mjs` uses the stand-ins in `M/stand/` for everything that draws.
* **The machine is shared by about fifteen of you and has 4 cores.** At most two browsers run at once; `lib.mjs` waits for a free slot by itself, so be patient, plan your runs, never start a browser another way, keep every run under a minute and a half, nothing heavy in the background, and stop only what you started yourself.
* **Time:** hand in the finished part within about two and a half hours. A smaller thing that is perfect and handed in beats a bigger one that is not.

## Speed (the thing that can still ruin everything: old iPads)

* Plain flight over the forest is the measure: 100%. No scene of yours may cost more than about 110% of that (software picture time, measured in the same run; `M/bench.mjs` shows how: whole pictures with `T.wait()`), and script no more than about 1.5 ms a picture for your part. Where the forest, grass and sea are not drawn (under water, in the cave) you have their share to spend.
* Full-screen see-through layers are the most expensive thing there is: at most one, cheap. Many small sprites are fine, few big ones too.
* Everything repeated is drawn with instancing: few draw calls (a part should need no more than about 5 to 10). Things far away or behind the camera are not drawn (work it out per group, on the script side).
* `SPK.Q` is the quality level (`Q.detail`, `Q.grass`, `Q.noShadow` ...): on the lowest one draw about half as many small things.
* Memory: a part may use about 10 MB of textures and buffers at most. Textures are painted by script or by the graphics chip while loading.
* `build()` must not take more than about 0.4 s here (split it into steps if you must: `build()` may also be a function that has a list `build.steps`).
* No new arrays or objects for every picture in anything that runs all the time.

## The agreement: what each new part offers. (Keep to the names. You may offer more; say so in your answer)

### sky.js  (SPK.sky): the light of the hour
```
sky.build()                 while loading
sky.set(name, secs)         'noon' (exactly as now) 'gold' (late afternoon) 'sunset' 'night' (moon, a sky full of stars, still easy to see by) 'storm' (night, racing clouds, rain, lightning) 'dawn' 'cave' (light inside the mountain: nearly none from above). Glides there in secs (0: at once)
sky.name, sky.sun(name)     the direction of the sun or moon at that hour, a unit vector, always the same one for an hour (the land is lit anew behind the curtain when it changes, so within a chapter only hours with the same direction may follow each other smoothly: sunset -> night and storm -> dawn must share one)
sky.murk 0..1               the haze while the lamps are out (set by the story; at noon it must look exactly as now, see the stand-in)
sky.aurora 0..1, sky.rain 0..1, sky.stars 0..1 extra, sky.wind   may be set at any time and are followed softly
sky.flash(k, at)            lightning: the land lights up for a moment, a bolt stands in the sky (at: optional world place)
sky.step(dt)                once a picture: works out SPK.E completely anew (sun, sunCol, zen, hor, gnd, air[4], expo): others change it afterwards for this picture only
sky.draw()                  the sky itself, after the land; sky.over() rain and the like, last of all
```
### deep.js  (SPK.deep): under the sea
```
deep.build()  deep.step(dt)  -> deep.under: 1 when the camera is under water, else 0
deep.light(E)               the light under water (called after sky.step, only when under)
deep.ready(dt) draw() back() clear()     solid things; the water far away and the surface seen from below; light shafts, bubbles
deep.tops(x, z)             how much higher than the sea floor something solid stands there (rocks, big corals), for swimming over it
deep.puff(at, dir, dt, kind)   breathing out under water: 'fire' gives a comical cloud of bubbles, 'frost' a trail of ice crystals, 'flash' a pulse of light
deep.PATH                   6 to 10 places [x, y, z], from the surface down through the coral canyon to the lamp
deep.LAMP                   [x, y, z]: the foot of the sunken lamp (the chapter puts things.add('lamp', ...) there), in the dark part
deep.JELLIES                five places where the glow-jellies sleep; deep.jelly[i] = { at: [x, y, z], awake: 0..1, glow: 0..1, shown }  (moved by the chapter)
deep.SPRINGS                places where air bubbles rise: whoever swims through one gets its breath back
deep.octopus = { at, sit: 1..0 (1: on the lamp like a hat), laugh: 0..1, look: [x, y, z] | null, shown }     Madame Blub; the chapter says what she does, deep.js makes it funny and beautiful
deep.whales = { t: 0..1, shown }    the family passes overhead while t runs from 0 to 1
deep.glow 0..1              the light of the burning lamp running over the reef, outwards from the lamp
deep.dark(x, y, z)          0 light .. 1 pitch dark there (before the lamp burns)
deep.clean()                a chapter stops: jellies asleep, octopus on the lamp, glow as it should be (1 when chapter 3 has been finished: SPK.book.done[3])
```
The deep part of the sea lies in the south: middle about x 70, z 285, about 110 wide, 55 to 65 deep; the way in is over open water around x 60, z 185.
### army.js  (SPK.army): dozens of dragons in the sky, cheap, but clearly the same dragons
```
army.build()
a = army.add({ n: 40, side: 0 red | 1 blue ribbons | -1 none, at: [x, y, z], r: 45, tribes: ['sky', ...] or all, mood: 'circle' })     army.remove(a)  army.clear()
a.at, a.r, a.mood, a.to may change at any time; the crowd follows softly.  moods: 'circle' (wheeling round the middle, in layers), 'rows' (facing a.to, hovering, wings beating), 'charge' (streaming towards a.to), 'scatter', 'cheer' (wild happy loops), 'fly' (a long loose stream along with a.at, all facing a.yaw), 'land' (sitting on the ground round a.at)
a.fire 0..1                 how many of them breathe fire just now, upwards into the sky; a.lights 0..1: small lanterns at night; a.noise is up to sound
army.ready(dt) draw() (also called in the shadow pass) count()   army.near(at) -> the nearest one's place, for things that react to them
```
### rocks.js  (SPK.rocks): falling rocks, ledges, ice
```
r = rocks.fall({ from, to, secs, size: 1..5, kind: 'stone' | 'crystal', land: f(r) })     falls in a curve, turning, with a tail of dust; r.at now; r.done
rocks.seer = true           rings of violet light show where each rock will land, closing as it comes (NightWings see them)
rocks.freeze(r)  caught in ice in mid-air, hangs for a moment, crumbles to snow;  rocks.catch(r, f) f() -> the place where a MudWing holds it, then rocks.toss(r, dir);  rocks.smash(r) bursts into pebbles
rocks.quake 0..1            pebbles and dust run down the mountain near the camera
l = rocks.ledge(at, yaw)    a ledge that sticks out of the rock with a little nest of twigs; l.seat = where a little one sits      rocks.unledge(l)
p = rocks.ice({ a, b, r, grow: 0..1, melt: 0..1 })     a pillar or bridge of ice between two places, grows from a to b
rocks.dust(at, size)   rocks.step(dt) ready(dt) draw() clear()
```
### cave.js  (SPK.cave): inside the mountain
```
cave.build()   cave.mid [4000, 0]   cave.R about 95 (it is a hall about 190 wide and up to 70 high, with side niches, galleries, a black mirror lake, waterfalls, crystals as big as trees)
cave.floor(x, z)  cave.roof(x, z)  cave.wall(x, z) -> null or [push x, push z] when that place is inside rock (walls, pillars)
cave.gate { at, yaw }       where you come in
cave.spots[7] = { tribe, at: foot of its little lamp, bowl: where the flame burns, hold: where the helper stands, yaw }       in the order sky, night, sand, mud, rain, sea, ice, round the hall
cave.heart { at, bowl }     the seventh great lamp, in the middle: a bowl of crystal
cave.glow[7] 0..1           the crystals of station i shine in the colour of its tribe;  cave.light 0..1: the heart's light running through every crystal of the hall, from the middle outwards;  cave.mend[7] 0..1: how far the roof over station i is held up again
cave.sag 0..1  the roof comes down (dust, cracks, up to about 12 lower; roof() follows);  cave.shake 0..1;  cave.warm 0..1 the whole hall is warm and golden: the end
cave.ready(dt) draw() (also in the shadow pass: the light comes from above) clear()
```
### life.js  (SPK.life): everything that lives in the bay
```
life.build() step(dt) ready(dt) draw() clear() clean()       gulls, fish that jump, dolphins, a whale's back and tail far out, butterflies on the meadow, goats that run and look up, fireflies at night, waterfalls, foam and spray where you fly low over the sea
life.village 0..1           nests, huts, lanterns and flags round the meadow at (30, -10) (after the ending "A home for everybody")
life.friends = [{ tribe, name, baby? }, ...]    who lives there now; they sit, stretch, wave a wing, look at you (made with SPK.dragon.make, light: 1; only when you are near; at most four at a time)
```
### dragon.js additions (SPK.dragon)
```
d.look = null | { body, second, belly, wing, horn, pattern: 0..5 }      a dragon's own colours ([r, g, b] linear or null = the tribe's) and pattern (plain, stripes, spots, freckles, flames, stars)
pose.mood                   'calm' | 'happy' | 'cross' | 'sad' | 'surprised' | 'sleepy' | 'asleep' and pose.moodK 0..1: brows, eyelids, corners of the mouth, ears: readable from 15 blocks away
pose.hug 0..1   neck bent forward and down, wings half round somebody;   pose.cheer 0..1   rearing, wings up;   pose.sit exists
d.mask null | 'red' | 'blue'    a big painted wooden mask over the face; d.loose 0..1 it slips and wobbles; SPK.dragon.toss(d) it comes off and spins away (drawn by dragon.js until it is gone)
d.ribbon null | 'red' | 'blue'  a long scarf round the neck that streams behind
```
### scene.js  (SPK.scene): little films, speech, the storyteller
```
scene.play({ shots: [ { secs, cam: (t, u) => ({ pos, at, fov, roll }), start(), step(t, dt), say: [who, text] or a list of [at second, who, text] } ... ], keep }, done)     black bars slide in, the buttons go away, a small "Skip" stays. Your own chapter's step() goes on running, S.mode is 'film' (put your dragon where you want it), afterwards the camera glides back and done() is called. (The camera's `aspect` is passed as third argument of cam: on an upright iPad step back)
scene.on   scene.look(dt, aspect)   scene.step(dt)   scene.skip()   scene.stop()
scene.path([[x, y, z], ...])(u) a smooth way through places;   scene.orbit(at, radius, height, from, to)(u)
scene.say(who, text, secs)      somebody speaks: name and words in a bubble at the bottom, read aloud. who '' = the storyteller
scene.voice.say(text, who)      reads aloud: a recorded line if there is one for exactly this text, else the iPad's own voice; scene.voice.on
```
### music.js (SPK.music) and sound.js
```
music.wake() (in a tap)  music.play(name)  crossfades: 'title' 'bay' 'lamps' 'sneak' 'deep' 'battle' 'friends' 'storm' 'cave' 'heart' 'end' or ''   music.duck(secs)  music.step(dt)  music.stop()  music.on
sound.play(name, { at, n, loud }): new names: 'splash' 'leap' 'bubbles' 'jelly' (n: 0..4, a rising chime) 'tickle' (n) 'whale' 'octopus' 'mask' 'gasp' 'hug' 'crowd' 'crowdcheer' 'firework' 'thunder' (n: 0 near, 1 far) 'rumble' 'rockfall' 'crash' 'freeze' 'catchrock' 'left' 'right' 'up' (a dragon's shout, not a word) 'crystal' (n: 0..6) 'prop' 'heart' 'sigh' 'snore' 'page' 'star'
```
### chapters m3.js to m6.js
```
SPK.chapters[n] = { name, short, needs: ['deep'], place: 'bay' | 'cave', hour: 'noon', prepare: [functions run behind the curtain], begin() (put the dragon where the chapter starts, if not at home), start(), step(dt, clock), stop(),
   job(tribe, friendTribe | null) -> a few words for the button ("You wake the jellies"),
   share() -> small object sent to the other iPad 20 times a second, heard(w, clock), news(m) (something that happened once on the other iPad: kit.send(m)), alone() (the other child has gone: the computer takes over its job), more() ("Fly on" after the end) }
```
`SPK.kit` is the toolbox (end of `story.js`): `S, fly, fx, things, sound, dragon, two, ui, mate` (the other child's dragon: `mate.n` = where it is and what it does, `mate.tribe`, `mate.d`), `clock, at(t, dt)` (true once, when the clock passes t), `phase(p)` and `phase_`, `count`, `lead(to, dt, colour, beam)` (little lights and the arrow that show the way), `held` (how long you have been breathing),
`pilot, steer, put` (dragons that the computer flies: see `pal()` in story.js), `add(options)` (a dragon in the picture; gone by itself when the chapter stops), `leave(d)`, `thing(kind, at, options)` (the same for things), `carry`, `wave(at)` (a ring of light over the land), `mood, murk, send, finish(head, text, buttons)` (the end card, and the chapter is ticked off in the storybook).
`ui`: `say(text, ms)`, `marks(kind, done, all)`, `arrow(place)`, `pulse('power' | 'slow' | 'flap', on)` (a ring round the button that should be pressed now), `quiet(on)`, `card(...)`, `air(v)`.
Read chapter 2 in `story.js` (`startNet` to `stepNet`, `pal`, `share`, `heard`, `news`): it shows how two iPads stay in step: each iPad flies its own dragon and decides what happens to it; the one that opened the room (`two.host`) decides what the computer's dragons and the world do; things that add up (lamps, knots) are told to each other and are safe to hear twice.
**Every chapter:** a film of 10 to 20 seconds at the start and at the end (`scene.play`; everything must also work when it is skipped at once), 2 to 4 minutes of play, one clear thing to do at a time, always the little lights to the next place, the button to press pulses, never a dead end, nobody can lose; a slow or clumsy child gets there too (it gets quietly easier). A six-year-old who cannot read must be able to follow: say every important thing with a picture, a light, a sound or an arrow as well. Texts: at most about eight easy words.
### book.js and page.html: the storybook
The title: a storybook with six chapters (pictures, not words, lead), what is finished has a burning lamp; colours for your dragon; hour of the day for free flight; sound, music, storyteller on or off; play together; the grown-ups' corner (speed check, notes). `SPK.book = { done: {1: 1, ...}, finish(n), choice: '' | 'home' | 'light', look (own colours per tribe), ... }`, kept on the iPad (localStorage, with try/catch; nothing personal).


---------- 3. Things to do in free flight ----------

# The second round: what is new since BRIEF2.md

All parts of BRIEF2.md exist now and fit together: the six chapters play from beginning to end in the real page, alone and for two. The story comes first and must stay the best thing in it.
New in this round: **things to do in free flight** ("Just fly"), so that the children have a reason to come back when the story is over.

## The agreement for things to do in free flight
Every one is a file of its own (`rings.js`, `finds.js`, `photo.js`, `snow.js`; stand-ins are there, they are joined after m6.js and before book.js) and adds itself:
```
SPK.extras.push({
  id: 'rings', name: 'Ring race' (2 or 3 words), line: 'Fly through the golden rings' (at most 8 words, read aloud),
  art: '<svg ...>' (a small painted scene in the style of SPK.art in book.js, viewBox 0 0 160 110),
  n: 7                      it is opened like a chapter: T.toFly(7) -> SPK.chapters[7] (an ordinary chapter object with hour, start, step, stop, share, heard, news, alone, more ...; it lights no lamp in the book)
  or hour: 'snow'           it is one more hour of the day for free flight (chapter 0)
  or page: f(el)            it is a page of the book itself; f fills the element (once, when the page is opened)
  badge: f() -> '5 of 14' or ''        a few signs on its card
  step(dt) ready(dt) draw(wet) clear(wet) cast() news(m)      called by start.js for every picture (all optional; each must return at once when it has nothing to do: free flight is `!SPK.story.which` and `FLYTEST.state === 'fly'`)
})
```
* To the other iPad: `SPK.two.send({ t: 'x', id: '<your id>', ... })` arrives there in your `news(m)`. (Chapters use kit.send as before.)
* To remember something: `SPK.book.box.<your id> = small plain data; SPK.book.save()`. It stays on this iPad.
* Everything else as in BRIEF2.md: light, sound, SPK.kit, budgets (no scene above 110% of forest flight, script well under 1 ms, no new objects per picture, few draw calls), nothing in the way of the story, two children everywhere, no losing, nobody hurt. No DOM at load time without `typeof document` (the simulators have none); buttons of your own are made by script, look like the others (page.html) and stay clear of thumbs and of the other buttons.
* The storybook page "Just fly" (director d0) shows the hours of the day and below them (or beside them) the cards of SPK.extras.

## Tools and tests that are here (all from the root of the repository, after `node build.mjs`)
* `cd dragons/tools && npm install` once; pictures need Mesa: `apt-get install -y libegl1 libgles2 libgl1-mesa-dri python3-pil`.
* `node dragons/tools/pic.mjs <chapter> <tribe> <prefix> "<name>=<condition or seconds> | ..."`: the real page without a browser, played by a pretend child, photographed at these moments (no "|" inside a condition). `node dragons/tools/sheet.py`: pictures side by side. PAGE=<html> takes another page.
* `dragons/tools/shoot.mjs`: a camera of your own, dragons and light placed by hand (its head explains it).
* `node dragons/tools/lines.mjs <name> "1sky,2rain"`: the real page without drawing, a whole chapter in seconds, and every sentence that is said.
* `node dragons/tools/chain.mjs "3:w,4:s" sky rain`: two whole real pages with a pretend line between them, with trouble of every kind (its head explains it).
* `CH=3 node dragons/test/play.mjs sky3,rain3`, `CH=3 node dragons/test/two.mjs sky-rain3`, `CH=3 node dragons/test/stick.mjs up,flat,down,tap,flap sky,rain`: the rules only (everything that draws is a stand-in, `dragons/test/stand/`), in a second: alone, for two, children who play in their own way.
* `node dragons/test/pages.mjs "1,5" sky rain`: two real pages in a browser over a real connection (needs `cd tools && npm install`).
* Parts are joined in the order of the list in `dragons/build.mjs`; files that do not exist yet are left out, so a new part only has to have the right name.
* Several test runs at once share the processor by group: `echo 9 > /proc/self/autogroup` lets a run step back.
