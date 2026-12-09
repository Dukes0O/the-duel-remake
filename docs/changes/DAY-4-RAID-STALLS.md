# DAY-4-RAID-STALLS

Built by a Sonnet session for Claude, 9 December 2026, on branch `lane/DAY-4-RAID-STALLS`. No new switch: the changes serve
Day 4's raid, Night 5's, Night 1's and the Home Ground's raid code wherever they share it, and change nothing a player is
shown except that the stalls and the hang are gone. The card is `docs/board/cards/DAY-4-RAID-STALLS.md`.

## What was wrong

Measured in the real game (visible Chrome, `tools/hand-drive.mjs raid`, a recorder in the page for frame gaps, shader links,
light changes and long frames):

1. **Light count.** Three builds each material's shader for the number of lights in view, so every time that number changed
   it compiled every visible material again (this laptop: 100 to 600 ms a program, about sixteen programs, about 2 s a
   change). Three things changed it during a raid: each ember lifted from the store had its own light, made visible while it
   was carried and hidden when it was gone (about 2 s each time, three times in one watching raid); the carried brand's
   light left with the brand whenever the fighter was knocked down, left the car or lost the flame; and the lamps' lights
   went when the job ended, so the results came up 1.6 s late (19 lights to 13). A lamp lit or put out changes only a
   light's strength, which costs nothing.
2. **The route search.** Each raider's way across the town is a search of 40 000 to 60 000 collision samples, 0.4 to 0.8 s,
   all worked in the step he arrives in (`alleyRouteSearch` through `brandAshAim`).
3. **The charcoal coat.** The grey-coat materials were made again for each man and thrown away when he left, so when the last
   charcoal man left, three dropped their shader programs and the next one to arrive compiled them again.
4. **The knock-down hang.** When a knock-down ended, `brandRecoveryPose` looked for a clear place at the hearth's front (or
   sixteen round the lamp) and threw if men stood on all of them. The throw came out of the game's frame loop, which asks
   for its next frame as its last act, so the loop ended and nothing the game does moved again (the page's own timers and
   drawing hook kept running, so it looked hung, not crashed). The error was caught in two of two hunting raids, with this
   stack: `brandRecoveryPose`, `applyBrandRequest`, `applyRequests`, `runWorldJobStep`.

The 10 s in `updateMatrixWorld` on the card was the profiler's own cost on every frame, not a stall: without it the raid
runs at 51 to 60 frames a second (46 to 57 before).

## What changed

- `src/world/ember-theft-look.js`: three lights for all embers (`EMBER_LIGHTS`), kept in the scene at nothing from the start
  of the job that holds a raid, and left there. The first three carriers take a light each; a fourth carries the glow alone.
  `src/world/scablands-scene.js` passes the raid's presence in.
- `src/world/brand-carried.js`: once a step has used the brand, a light at nothing (`stand`, added beside the brand's group by
  the scene) takes the place of the brand's own whenever the brand is not shown, so the number of lights never changes.
- `src/world/brand-lamps.js`: the same for the lamps: when they go at the end of a job, one light at nothing for each lamp
  (`stand`) takes the place of each lamp's own.
- `src/world/ash-bodies.js`: the charcoal coat materials are made once for each body and kept until the figures go.
- `src/world/jobs/brand-sites.js`: `brandAshAim` takes `options.budget`, the most collision samples it may spend on one
  call. A search under way is finished, not dropped; until it is done the man keeps his old route, or waits where he is if
  he has none (a route is only good from the place it was worked out from). The raid passes 1000
  (`RAID_ROUTE_SAMPLES_PER_STEP` in `src/arena/modes/world-job.js`: most routes are ready in 20 steps, the longest in 76,
  and each step costs about 8 ms); every other caller still works the route out at once. `brandRecoveryPose` no longer throws: wider rings come first (1.5, 2.5 and 3.5 m beyond the
  usual), and last of all he gets up on the first place.
- `src/app.js`: the loop asks for its next frame in a `finally`, so one frame that throws is reported and the next goes on.
- `tools/test-raid-stalls.mjs` (new), and `tools/scenarios/look-store-robbed.mjs` finds each ember's light by where it stands.
- `tools/test-town-raid-walking.mjs`: the check that a raider has a walking route accepts a search under way as well; every
  other check in it (135 routes, no one still for five seconds) is unchanged.

## Numbers

Gaps between two drawn frames, over three raids on the same hand drive (watching, hunting, dark; 110 to 250 s each). "Before"
is the card's measure and the same drive before the change.

| Moment | Before | After |
| --- | --- | --- |
| First raider arrives | 2.2 to 2.4 s | nothing over 100 ms |
| Each later raider arrives | 0.5 to 1 s (2 s when an ember was carried off) | nothing over 100 ms (up to 8 arrivals) |
| A lamp lit or put out | up to 17.9 s with three lamps (2 s a light change) | nothing over 100 ms |
| An ember lifted, carried over the wall | 2 s each | nothing over 100 ms |
| The raid ends, results come up, and 24 s after | 1.6 to 4.5 s | nothing over 100 ms |
| A knock-down while men stand at the hearth | the frame loop ended; the page stopped for good | he gets up; the loop goes on |
| Frames a second between the stalls | 46 to 57 | 51 to 60 |

## What is left

- **The job's start.** When the job that holds a raid begins, the lamps', brand's, flame's and embers' lights join the town's
  ten at once (10 to 22), and the first frames compile for them: 1.3 to 3.5 s on this laptop, once for each time the town is
  opened. It is before the first raider, so the card's moments are clear, but it is a stall. A card: warm the town with the
  raid's lights in view while the job's own loading is up.
- **The first sight of a story person** (Rook's "worn cloth leather and steel", at the end of the night) compiles one
  material: 160 to 500 ms. The same card can cover it.
- **Lights stay.** After the first raid the town keeps its 22 lights, at nothing, until the scene goes. The frame rate in the
  open town after a raid is the price (not measured).
- **The last check, on the final code** (one watching and one hunting raid, other sessions' tests running on the laptop):
  no error in the page, no game step over 25 ms, no shader build after the job's start except Rook's first sight (500 ms,
  hunting), and the lights swapped at the end without a link. Watching had nothing over 100 ms from the first raider to
  the results (a run of 100 ms frames when the third raider arrived). Hunting had a few frames of 117 to 217 ms (at the
  first lifted ember, one arrival, the dawn) with no game code over 25 ms and no shader build in them; they look like the
  laptop's load but were not isolated. A hand drive with the laptop quiet should confirm.
- The knock-down hang is cured by the test (`tools/test-raid-stalls.mjs`: no throw when men stand on every place), not
  seen again in the browser: the last two hunting raids had no knock-down at the hearth.
- The pictures showed the browser itself delivering no frames for 2 to 23 s, four times in all, with the page's scripts idle
  (long-frame records with 0 ms blocked). Those are the drive's window, not the game, and are not counted.
