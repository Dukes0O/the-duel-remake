# DAY-3-SCOUT

The short board entry controls current state, ownership, dependencies and locks.

Written by DAY-3-PACE (Claude, 9 December 2026). The design, with every line and number, is on
[DAY-3-PACE](DAY-3-PACE.md) under "The answer", and the picks behind it are in [the questions
file](../questions/DAY-3-PACE.md). On Day 3's well road and road home a player drove about two minutes each behind
Bess with nothing to do (FIRST-CUT-PLAY, 8 December 2026). With this card both stretches are shorter, and an Ash scout
rides beside Bess on the well road; if he gets home, riders wait on the road home.

## What to build

1. **Shorter roads.** In `src/world/jobs/day-3.js` the well road ends 720 m along Bess's road from where she starts
   (1,200 m now). The road home starts 450 m from its end when the scout was stopped and 700 m from its end when he got
   home (1,100 m now). The mesa way's line on the forge map still starts where the well road ends. The running-board
   ride and the tow at dawn keep their own paths.
2. **The scout.** One Ash scout on the `ash-scout-bike` look waits at a post 220 m off the well road, on the side clear
   of solids, level with the 150 m mark. As Bess comes level he sets off and keeps her pace, 220 m out, to the turn,
   and the small map marks him as a rider. When the car comes within 120 m he bolts for the Ash Men's ground at 70 km/h
   (55 km/h on Easy), weaving 12 m to either side of his line every 3 s. The car stops him with a hit while closing on
   him, the rule the Everburn job's `step.scout` uses in `src/arena/modes/world-job.js`, and so does his bike's health
   reaching nothing. He gets away at 500 m from the car, or when Bess reaches the turn first; a scout who was never
   chased turns away from the road there and rides off. A stopped scout is thrown as raiders are thrown
   (`raider-flight`), and his bike rolls on for a few seconds before it falls over. Whether he was stopped is kept in
   Day 3's chapter state.
3. **The second rider.** One Ash rider in an `ash-raider-buggy`, made as `day3Riders` makes the ships road's riders,
   starts on the far side of the road from the scout. He goes for Bess's tank once the car has been more than 250 m
   from her for 5 s (10 s on Easy), and then rides, holes the tank and is driven off as every gas rider is. He comes
   at most once.
4. **The road home with the scout stopped.** The clear 450 m road, with Moss's two lines for it.
5. **The road home with the scout home.** Every step that now goes on to `road-home` goes first to a radio talk with
   Moss before Bess moves: his three lines filled from the gas she carries (units in figures, and "one ember" and "no
   embers" in words, as `day3Kiln` writes them), the paid bridge's extra line before them when the toll was paid
   (`tollPaid`), and two choices.
   - "Keep to the road. I'll keep them off her." The 700 m road with one raid of riders that comes out when Bess is
     about 300 m along: two at Watching, three at Raiding or worse, one fewer on Easy. The ships' watch marks them
     early, as it marks the ships road's riders.
   - "Take her over the plate." A straight line over open ground from the same start to the road just outside Tin
     Town's gate, clear of solids by 8 m as the gas roads are, about 600 m long. Six bumps are spaced along it. At
     each, Bess loses one unit (a bump never takes her last unit), gas splashes from her filler and she jolts; at the
     sixth her front wheels leave the ground. The bumps are moments on her path, not new ground, so no world
     signature changes. No riders come on the plate.
6. **Lines.** Moss's lines on DAY-3-PACE, word for word, on the radio. `day-3-last-road` goes and `day-3-loaded`
   stays. The objective lines are "A scout is counting Bess's gas. Stop him, or stay with her." on the well road,
   "Drive the last of the road with Bess to Tin Town." on the clear road, "Keep the riders off Bess and bring her to Tin
   Town." on the road with riders, and "Lead Bess over the plate to Tin Town's gate." on the plate.
7. **The ford's words.** In `src/story/scenes/day-3.js` the ford's known text becomes "Only with the Walkers. No riders
   at the ford. Bess will weep gas the whole way." Section 12 of `docs/story/five-cold-nights.md` takes the same words,
   and a short part on the scout and the road home in that page's manner, with Moss's lines.

## Keep

- Nothing new is saved: no ledger mark, word or promise. `settleDay3` and the replay of Day 3 see only the gas, as now.
- A wreck on the well road must not bring Bess home full without a crossing. Today nothing can wreck the car there. If
  the scout or the second rider makes it possible, the day ends as the tow does; follow DAY-3-BRIDGE-FIGHT's answer on
  the wreck.
- The crossings, the ford's lantern line and the way under the mesa do not change.
- RETIRED-EVERBURN-REMOVE keeps every part Five Cold Nights uses. If it lands first and the Everburn scout's handling
  is gone, write the scout's driving for Day 3 from the same rule, and do not bring the Everburn job back.

## Done when

- `tools/test-day-3.mjs` shows the well road's length; the scout stopped by a hit while closing and not by touching a
  car that stands still; the scout away at 500 m and at the turn; the second rider only after 5 s (10 s on Easy) more
  than 250 m from Bess, and only once; the road home's two starts; the talk only when the scout got home; Moss's
  numbers for 100, 86, 83 and 5 units, with the right ember words; the plate taking exactly six units and never the
  last one; the riders' count at each feud and on Easy; and the same ledger at the day's end for a stopped and an
  escaped scout that brought home the same gas.
- A scripted run of the ships way, once chasing and once staying, on Easy and on Medium, measures what the second
  rider and the riders at the bend cost, and the numbers are written on this card. If a quick chase costs more than
  about ten units on Medium, lengthen the second rider's wait rather than slowing the scout.
- `tools/test-day-3-mesa.mjs`, the four guards, every suite that names Day 3, and `npm run build` pass.

## Left for later

- A hand drive of each way, chasing and staying, before Kyle and Gratian play Day 3.
- Whether Old Smoke names the stopped scout on Night 5 waits for a story card; it would need a saved mark.
