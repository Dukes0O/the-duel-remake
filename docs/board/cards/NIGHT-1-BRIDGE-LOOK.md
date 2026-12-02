# NIGHT-1-BRIDGE-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). From Claude's hand drive of NIGHT-1-COMBAT at its merge and from Kyle, 2 December 2026, on a
picture of that drive: "raining ash shouldn't have clean crisp edges." Behind `story-choices` (rule 23). Drawing only:
no rule, number or save changes here.

What the drive measured on the Girder Bridge (Easy, visible Chrome, real keys, the car at 45 to 60 km/h):

1. **The falling ash is a box.** `createAshFall` in `src/world/scablands-scene.js` draws a grey block with flat sides
   and a straight top. Ash that men tip from a truss falls as a ragged curtain: thick in the middle, thinning to
   nothing at its sides, drifting with the wind, with a spreading cloud where it lands. No straight edge anywhere.
2. **The one-second warning is never seen.** NIGHT-1-COMBAT added a patch on the deck for the second before each
   fall (`createDeckAshWarning` in `src/world/night-1-bridge.js`). The patch is in the scene and switched on (measured:
   visible, 47 m by 14 m, at the deck's height, under the car at 14.0 s), and no pixel of it reaches the screen; with
   its depth test switched off it fills the deck. Something of the bridge that writes depth lies over it. I took two
   falls in four seconds (98 to 73 to 47 heat) and saw neither coming. The player must see where the next fall will
   land for a full second: thin ash already sifting down over that stretch and a pale dusting spreading on the planks,
   which reads as ash and not as a painted rectangle.
3. **One second, 47 metres.** Each stretch is 32 to 51 m long and the falls step along the deck at about 90 km/h. A
   car in the middle of a stretch at 60 km/h needs 1.5 s to leave it. Drawing cannot cure that: the rule change is
   Codex's card NIGHT-1-RISK-TUNE, item 3 (shorter stretches, a 1.5 second warning). This card draws whatever stretch
   the rule gives it.
4. **Cinder's radio line covers the deck.** Her warning is three lines of large type across the middle of the picture
   for the first seconds on the bridge, over the very planks he is told to watch. On the bridge it shows as one short
   line, and not over the road ahead.
5. **The two ash banks** read as low grey rubble against a grey deck. Each must read as a solid heap from 80 m, with
   its open side plain to see (the card NIGHT-1-COMBAT, item 9): a pale heap as high as the car's roof, darker at its
   foot, with a lit ash-covered plank or drum at the open side's edge.

Sound: the existing `world.bridge.ash`; no new cue.

**Checks:** the `night-1-look` scenario gains a picture of the deck in the warning second and one in the fall, on
High and on Performance; a look sheet `docs/board/looks/night-1/round-<n>.jpg` with its note; a pixel count in the
scenario proves the warning is on the screen (no test of drawing existed, which is how item 2 passed its checks);
rule 23's small set and the build.

## Claude answers
