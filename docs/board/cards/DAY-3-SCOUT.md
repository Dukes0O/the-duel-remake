# DAY-3-SCOUT

The short board entry controls current state, ownership, dependencies and locks.

Written by DAY-3-PACE (Claude, 9 December 2026). The design, with every line and number, is on
[the Day 3 pace design](../../story/day-3-pace.md) under "The answer", and all nine of its picks stand. On Day 3's well road and road home a player drove about two minutes each behind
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

## Settled, 9 December 2026

Taken by Claude in the cloud on `cloud/DAY-3-SCOUT`, with the director's leave for the Day 3 mends line ("build it after
the other three; all nine picks stand"). Its six picks were asked in `docs/board/questions/DAY-3-SCOUT.md` and stand
(Claude's answers are below).

1. **The roads.** The well road ends 720 m along Bess's road from where she starts, 36 m from the well. The road home is
   the last 700 m of the east road when the scout got home and the last 450 m when he was stopped. The plate runs in a
   straight line from the longer road home's start to the road 60 m short of its end, just outside the gate: 622 m,
   19.7 m or more from every solid, with its six bumps at 89, 178, 267, 356, 444 and 533 m.
2. **The scout** (`src/world/jobs/day-3-scout.js`, the rules; `src/arena/modes/world-job.js`, the moving). He waits on
   the side of the well road facing the Ash Men's ground by the Girder Bridge, so that he bolts away from the road; his
   whole line beside her is 255 m or more from any solid. He keeps level with Bess at up to 45 km/h. The car within
   120 m sends him off along a line for the Ash Men's ground, weaving 12 m to each side of it every 3 s. He is away at
   500 m from the car, or once Bess is 60 m from the turn (about seven seconds, so that Moss's line is heard before
   the cut to the crossing). A scout who got away is taken off the land once 700 m from the car. The small map marks
   him as a rider until he is stopped or away.
3. **The hit.** The car stops him when its own speed toward him is 1 m/s or more and the two are closing: within 3 m
   middle to middle by the job's own check, or at a meeting the car's sweep found, with the sweep's closing speed from
   before the knock. His bike's health at nothing stops him too. He is thrown with `raider-flight`'s far flight, and
   his bike rolls on for 2.5 s, slowing, then falls on its side.
4. **The second rider** is one gas raid of one `ash-raider-buggy`, which no share of the road sets off. Day 3's road
   rule starts it when the car has been more than 250 m from Bess for 5 s (10 s on Easy), and places him 165 m off her
   other side, 40 m ahead. It comes once. Moss warns as the car first passes 150 m from her.
5. **The road home.** Every way onto the road home goes first to Moss's call when the scout got home (the bridge, the
   ships, the ford, after the watch talk). Its sums use the whole units she carries; the riders' count uses the feud
   and the difficulty. "Keep to the road" gives the 700 m road with one raid at 300 m; "Take her over the plate" gives
   the plate, where each bump takes one unit (never her last), splashes gas from her filler and jolts her, and the
   sixth lifts her front wheels (`src/world/day-3-plate-look.js`, drawing only).
6. **A wreck on the well road** goes to the tow at dawn: Bess comes home empty, and the wreck is banked as
   DAY-3-BRIDGE-FIGHT banks it (armour at nothing and the mark `day-3-player-car-wrecked`).

## The cost run, 9 December 2026

The ships way driven through the real App by a simple autopilot, seed 37, the ledger at Night 3's start (the Ash Men
Watching, so the bend holds two riders on Medium and one on Easy). The autopilot follows 16 m behind Bess and
rams any rider within 60 m of the car or 80 m of Bess; chasing, it drives at the scout until he is stopped, then comes
back. Gas is in units; Bess starts with 100.

| Run | Well road | Ships road | Road home | Home with |
| --- | --- | --- | --- | --- |
| Medium, chasing | 7.5 (the second rider; the scout stopped 8 s after Moss named him, the car 13.8 s more than 250 m from Bess) | 18 | 0 (clear) | 74.5 |
| Medium, staying, the road | 0 | 18 | 0 (the two riders rammed off within 10 s) | 82 |
| Medium, staying, the plate | 0 | 18 | 6 | 76 |
| Medium, staying, the road, the car never ramming | 0 | 18 | 82 | 0 |
| Easy, chasing | 9.8 (the car 18.2 s more than 250 m from Bess) | 12.6 | 0 (clear) | 77.5 |
| Easy, staying, the road | 0 | 9 | 0 | 91 |
| Easy, staying, the plate | 0 | 9 | 6 | 85 |
| Easy, staying, the road, the car never ramming | 0 | 9 | 23.6 | 67.4 |

A quick chase cost 7.5 units on Medium, under the card's ten, so the second rider's wait stays at 5 s. The riders at the
bend cost nothing to a car that rams them as they come and most of her tank to one that only follows her, so the plate's
sure six units sit between the two, as the design meant. The chase's cost on Easy is higher than on Medium in this run
because the autopilot's way back to Bess took longer; one seed and one driver each, so these are a guide for the hand
drive, not a balance.

## Claude answers, 9 December 2026

The director's answer to the line's six questions: all six picks stand. The questions file is removed.

1. **The flight.** A scout hit by the car takes `raider-flight`'s far flight, and Moss's line is said over its caption.
2. **The hit.** One rule with two ways in: the job's own 3 m check, and a meeting the car's sweep found, with the
   sweep's closing speed from before the knock. Either way the car's own part of the closing is 1 m/s or more.
3. **The turn.** He is away once Bess is 60 m from the turn.
4. **A wreck on the well road** goes to the tow at dawn, and Bess comes home empty, banked as DAY-3-BRIDGE-FIGHT banks
   a wreck.
5. **The plate** is 622 m, ends 60 m short of the road's end, and has six evenly spaced bumps.
6. **The riders.** The second rider starts 165 m out on Bess's other side from the scout, and the bend's riders are one
   `day3Riders` raid at 300 m along the road home.

Repeated 9 December 2026 on the code merged with the bridge fight's riders, which now turn on the car: the quick chase
costs the same (7.5 on Medium, 9.8 on Easy) and the road home and plate cost the same (Medium 0, 82 and 6 with the car
ramming, never ramming and over the plate; Easy 0, 23.6 and 6). The merged ships road's riders wreck the run's simple
ramming driver on Medium, so that run measured the road home from the gas the earlier one carried to it.
