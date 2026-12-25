# Changes outside the files of chapters 1 and 2 (branch deep-1-2)

Each is small enough to be typed in elsewhere: file, why, exact old lines, exact new lines (only the piece of a long line that changes is shown, with a little of what stands round it).

## dragons/src/acts.js

Why: two children on different ways: a feat and a spark only count for the other one when both are on the same way; and whoever hears 'I am brave' answers once, because the first word could come before the other page had begun. And the flower of light round a found spark is smaller: it hid the dragon

Old:
```
    if (m.t === 'spark') { found(m.i | 0, true); return true; } if (m.t === 'brave') { acts.theirs = !!m.v; return true; } if (m.t === 'feat') { kit.feat(true); return true; }
```
New:
```
    if (m.t === 'spark') { if (m.b === undefined || !!m.b === acts.brave) found(m.i | 0, true); return true; } if (m.t === 'brave') { acts.theirs = !!m.v; if (!m.again) two.send({ t: 'brave', v: acts.brave ? 1 : 0, again: 1 }); return true; } if (m.t === 'feat') { if (m.b === undefined || !!m.b === acts.brave) kit.feat(true); return true; }
```

Old:
```
Left, at = q.pos; fx.burst('catch', at, { size: 0.6 }); fx.burst('star', at, { size: 1.3, n: 14 }); fx.burst('spark', at, { size: 1.2, n: 12 }); sound.play('crystal', { n: 4 + (3 - left) * 3, loud: 0.6 }); if (!theirs) two.send({ t: 'spark', i });
```
New:
```
Left, at = q.pos; fx.burst('catch', at, { size: 0.2 }); fx.burst('star', at, { size: 1.3, n: 14 }); fx.burst('spark', at, { size: 1.2, n: 12 }); sound.play('crystal', { n: 4 + (3 - left) * 3, loud: 0.6 }); if (!theirs) two.send({ t: 'spark', i, b: acts.brave ? 1 : 0 });
```

Old:
```
 = true; if (theirs !== true) two.send({ t: 'feat' }); if (over && over === story.which) acts.finish
```
New:
```
 = true; if (theirs !== true) two.send({ t: 'feat', b: acts.brave ? 1 : 0 }); if (over && over === story.which) acts.finish
```

## dragons/src/bay.js

Why: a lane through the island's wood (no tree stands on it, and it counts as open ground), for the chase in chapter 1. Nothing else of the land changes: the dice are thrown as before

Old:
```
  const open = (x, z) => { let o = 0; for (const c of CLEAR) { const d = Math.hypot(x - c[0], z - c[1]); if (d < c[2]) o = Math.max(o, 1 - sst(c[2] * 0.6, c[2], d)); } return o; };
```
New:
```
  /* a lane through the wood on the island: no tree stands on it, and whoever flies there may fly low between the trunks (chapter 1) */
  const LANE = [[-38, 157], [-53, 160], [-68, 171], [-86, 176], [-106, 176], [-126, 178], [-138, 190], [-136, 206], [-122, 216], [-104, 217], [-86, 211], [-69, 206], [-54, 198], [-42, 187], [-31, 174], [-29, 163], [-38, 157]], WIDE = 9.5;
  const lane = (x, z) => { if (x > -20 || x < -152 || z < 148 || z > 232) return 99; let b = 1e9; for (let i = 0; i < LANE.length - 1; i++) { const p = LANE[i], q = LANE[i + 1], ux = q[0] - p[0], uz = q[1] - p[1], t = c01(((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz)), dx = x - p[0] - ux * t, dz = z - p[1] - uz * t; b = Math.min(b, dx * dx + dz * dz); } return Math.sqrt(b); };
  const open = (x, z) => { let o = 0; for (const c of CLEAR) { const d = Math.hypot(x - c[0], z - c[1]); if (d < c[2]) o = Math.max(o, 1 - sst(c[2] * 0.6, c[2], d)); } return Math.max(o, 1 - sst(WIDE * 0.8, WIDE * 1.5, lane(x, z))); };
```

Old:
```
R.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
```
New:
```
R.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]) || lane(x, z) < WIDE) continue;
```

Old:
```
, open, kindOf, tile, trees, grass, rows, N, WAY, HEADS, SPIRES, POOL, FOOT };
```
New:
```
, open, kindOf, tile, trees, grass, rows, N, WAY, LANE, HEADS, SPIRES, POOL, FOOT };
```

## dragons/src/fly.js

Why: the wind that turns you round at the edge of the world may be nearer for a while: fly.room = [x, z, how far], or null for the usual edge. Chapter 2 uses it, so that a child who steers anywhere does not lose the nest (before: 4 of 20 random children finished, now 8 of 8)

Old:
```
.8, -9.8], [24.8, -11.2]], HOME = MIDDLE.slice(), MID = [0, -110], ROOM = 520, TOP = 185;
```
New:
```
.8, -9.8], [24.8, -11.2]], HOME = MIDDLE.slice(), WORLD = [0, -110, 520], TOP = 185;
```

Old:
```
    S.windy = 0; whirl(dt); const mx = S.x - MID[0], mz = S.z - MID[1], out = cave() ? -1 : Math.hypot(mx, mz) - ROOM, wall = cave() ? SPK.cave.wall(S.x, S.z) : null;
```
New:
```
    S.windy = 0; whirl(dt); const room = fly.room || WORLD, mx = S.x - room[0], mz = S.z - room[1], out = cave() ? -1 : Math.hypot(mx, mz) - room[2], wall = cave() ? SPK.cave.wall(S.x, S.z) : null;
```

Old:
```
p((fly.goal[1] + 2 - S.y) / 12, -0.8, 0.8); const mx = S.x - MID[0], mz = S.z - MID[1], out = Math.hypot(mx, mz) - ROOM; S.windy = 0; if (out > 0) { S.windy = clamp(out 
```
New:
```
p((fly.goal[1] + 2 - S.y) / 12, -0.8, 0.8); const room = fly.room || WORLD, mx = S.x - room[0], mz = S.z - room[1], out = Math.hypot(mx, mz) - room[2]; S.windy = 0; if (out > 0) { S.windy = clamp(out 
```

## dragons/src/scene.js

Why: the Smudges and the goats have a face, a name colour and a voice in the speech bubble

Old:
```
 '#b3261e'], maskblue: ['Blue Captain', '#1f5cab'] };
```
New:
```
 '#b3261e'], maskblue: ['Blue Captain', '#1f5cab'], smudge: ['Smudges', '#4a3a50'], goat: ['Goat', '#7a5a34'] };
```

Old:
```
    'Red Captain': { tribe: 'maskred', pitch: 0.62, ra
```
New:
```
    Smudges: { tribe: 'smudge', pitch: 1.9, rate: 1.12 }, Smudge: { tribe: 'smudge', pitch: 1.9, rate: 1.12 }, Goat: { tribe: 'goat', pitch: 0.8, rate: 0.9, deep: 1 }, 'Red Captain': { tribe: 'maskred', pitch: 0.62, ra
```

New lines, straight after this one:
```
      <g class="sc-jaw"><path d="M31 70 Q50 79 69 70 Q66 84 50 87 Q34 84 31 70Z" fill="#2a1512"/><path d="M33 71.5 l5 6 4-4.2 4 5.4 4-5 4 5 4-5.4 4 4.200 5-6 Q5
```
```
  /* a goat, chewing */
  FACES.goat = () => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M33 34 C20 28 12 16 16 3 C24 13 34 17 42 25ZM67 34 C80 28 88 16 84 3 C76 13 66 17 58 25Z" fill="#8a7358" stroke="#5c4a36" stroke-width="1.6"/><path d="M30 45 C18 38 8 41 4 49 C12 57 23 57 31 53ZM70 45 C82 38 92 41 96 49 C88 57 77 57 69 53Z" fill="#e9dcc6"/><path d="M28 49 C15 45 10 47 8 50 C15 54 22 54 29 52ZM72 49 C85 45 90 47 92 50 C85 54 78 54 71 52Z" fill="#e8a99a"/><path d="M28 42 C30 24 70 24 72 42 C73 56 68 70 63 80 C58 90 42 90 37 80 C32 70 27 56 28 42Z" fill="#fbf5ea"/><path d="M36 30 C40 18 46 24 50 17 C54 24 60 18 64 30 C58 36 42 36 36 30Z" fill="#e6d6bb"/>
      <ellipse cx="38.5" cy="48" rx="7.6" ry="7.2" fill="#f2c94c" stroke="#6a5030" stroke-width="1.4"/><ellipse cx="61.5" cy="48" rx="7.6" ry="7.2" fill="#f2c94c" stroke="#6a5030" stroke-width="1.4"/><rect x="33.5" y="46" width="10" height="4.2" rx="2" fill="#1c1410"/><rect x="56.5" y="46" width="10" height="4.2" rx="2" fill="#1c1410"/><path d="M30 43 Q38 37 46.5 44 L46 41 Q38 34 30 41ZM70 43 Q62 37 53.5 44 L54 41 Q62 34 70 41Z" fill="#cbb896"/>
      <ellipse cx="50" cy="70" rx="13" ry="10" fill="#f3d9c8"/><path d="M44 66 Q50 71 56 66 Q54 72 50 72 Q46 72 44 66Z" fill="#7a4a42"/><g class="sc-jaw"><path d="M41 76 Q50 82 59 76 Q57 86 50 86 Q43 86 41 76Z" fill="#6d2a2a"/><path d="M44 85 Q50 101 56 85 Q50 89 44 85Z" fill="#e6d6bb"/></g><path d="M57 79 Q68 74 75 81 M61 78 Q66 70 72 71" stroke="#5a9a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="76" cy="82" r="3.2" fill="#fff"/><circle cx="76" cy="82" r="1.3" fill="#ffd23a"/></svg>`;
  /* the Smudges (a12.js): soot with eyes */
  FACES.smudge = () => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="scs" cx=".42" cy=".3" r=".9"><stop offset="0" stop-color="#6d6070"/><stop offset=".55" stop-color="#352c38"/><stop offset="1" stop-color="#17121a"/></radialGradient><radialGradient id="sct" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#ffd76a"/><stop offset="1" stop-color="#c96a12"/></radialGradient></defs><path d="M52 26 C44 14 52 4 62 6 C70 8 70 17 63 17 C59 17 60 12 62 12 C57 10 54 16 59 26Z" fill="#4a3f4e"/><path d="M50 22 L57 16 L62 23 L72 20 L73 29 L84 30 L82 40 L92 45 L87 54 L94 63 L85 69 L88 79 L77 81 L75 91 L64 88 L57 96 L50 90 L42 96 L36 88 L25 91 L23 81 L12 79 L15 69 L6 63 L13 54 L8 45 L18 40 L16 30 L27 29 L28 20 L38 23 L43 16Z" fill="url(#scs)"/>
      <ellipse cx="24" cy="68" rx="9" ry="6" fill="#d8574a" opacity=".6"/><ellipse cx="76" cy="68" rx="9" ry="6" fill="#d8574a" opacity=".6"/><g><circle cx="35" cy="51" r="16.5" fill="#fffaf0"/><circle cx="65" cy="51" r="16.5" fill="#fffaf0"/><circle cx="38" cy="52" r="11.5" fill="url(#sct)"/><circle cx="62" cy="52" r="11.5" fill="url(#sct)"/><circle cx="39" cy="53" r="7" fill="#17101a"/><circle cx="61" cy="53" r="7" fill="#17101a"/><circle cx="35.5" cy="48.5" r="3.2" fill="#fff"/><circle cx="57.5" cy="48.5" r="3.2" fill="#fff"/></g><g class="sc-jaw"><path d="M41 73 Q50 77 59 73 Q57 84 50 84 Q43 84 41 73Z" fill="#6d1f2a"/><path d="M45 80 Q50 77 55 80 Q50 85 45 80Z" fill="#ff8a8a"/></g></svg>`;
```

Old:
```
'#ffd98a', maskred: '#ff9a80', maskblue: '#93c4ff' }[k] || '#ffc65a');
```
New:
```
'#ffd98a', maskred: '#ff9a80', maskblue: '#93c4ff', smudge: '#ffb070', goat: '#bfe08a' }[k] || '#ffc65a');
```

Old:
```
gin: 50px 62px; } #sc-talk.hill .sc-jaw, #sc-talk.blub .sc-jaw, #sc-talk.maskred .sc-jaw, #sc-talk.maskblue .sc-jaw { transform-origin: 50px 82px; } #sc-talk .sc-flame { transform-origin: 50px 78px; animation: sc-flame 1.1s ease-in-out infinite alternate; } #sc-talk.on .sc-jaw { animation: sc-jaw .19s ease-in-out infinite alternate; } #sc-talk.hill.on .sc-jaw, #sc-talk.blub.on .sc-jaw, #sc-talk.ma
```
New:
```
gin: 50px 62px; } #sc-talk.hill .sc-jaw, #sc-talk.smudge .sc-jaw, #sc-talk.goat .sc-jaw, #sc-talk.blub .sc-jaw, #sc-talk.maskred .sc-jaw, #sc-talk.maskblue .sc-jaw { transform-origin: 50px 82px; } #sc-talk .sc-flame { transform-origin: 50px 78px; animation: sc-flame 1.1s ease-in-out infinite alternate; } #sc-talk.on .sc-jaw { animation: sc-jaw .19s ease-in-out infinite alternate; } #sc-talk.hill.on .sc-jaw, #sc-talk.smudge.on .sc-jaw, #sc-talk.goat.on .sc-jaw, #sc-talk.blub.on .sc-jaw, #sc-talk.ma
```

## dragons/src/stars.js

Why: pictures for the feats of chapters 1 and 2: a toadstool and a lantern

New lines, straight after this one:
```
  const WAY = {
```
```
    toadstool: () => p('M18 27C18 34 17 40 15 45H33C31 40 30 34 30 27Z', '#fff1d8', 'stroke="#7a4a2a" stroke-width="2.6" stroke-linejoin="round"') + p('M3 27C3 12 13 4 24 4C35 4 45 12 45 27C45 31 3 31 3 27Z', '#d8301c', 'stroke="#6a140c" stroke-width="3" stroke-linejoin="round"') + egg(16, 15, 4, 3.6, '#fff6e2') + egg(30, 12, 3.4, 3, '#fff6e2') + egg(35, 22, 3.8, 3.4, '#fff6e2') + egg(22, 24, 3, 2.6, '#fff6e2') + egg(9, 23, 2.4, 2.6, '#fff6e2'),
    lantern: () => p('M14 11C14 0 34 0 34 11', 'none', 'stroke="#4a3324" stroke-width="3.6" stroke-linecap="round"') + p('M12 17L18 9H30L36 17Z', '#7c4719') + p('M13 17H35L37 40H11Z', '#ffe08a', 'stroke="#4a3324" stroke-width="3" stroke-linejoin="round"') + p('M24 20C28 26 31 28 31 33C31 37 28 39 24 39C20 39 17 37 17 33C17 28 22 26 24 20Z', '#ff8a1c') + p('M9 40H39V46H9Z', '#7c4719'),
```

## dragons/test/world.mjs

Why: the pretend child taps Flap when the Flap button pulses

Old:
```
 w.dt; I.power = hold > 0 && !slow; I.slow = slow;
```
New:
```
 w.dt; I.power = hold > 0 && !slow; I.slow = slow; if (notes.pulse.flap) I.flap = notes.t * 3 % 1 < 0.4;   // (the Flap button pulses: tap, tap)
```

## dragons/tools/bot.js

Why: the same for the pretend child of the real page

Old:
```
-= dt; I.power = hold > 0 && !slow; I.slow = slow;
```
New:
```
-= dt; I.power = hold > 0 && !slow; I.slow = slow; if (seen.pulse.flap) I.flap = seen.t * 3 % 1 < 0.4;
```
