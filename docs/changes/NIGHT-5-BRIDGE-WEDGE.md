# NIGHT-5-BRIDGE-WEDGE

Status: ready to merge

The laptop drive of Night 5 found two faults on the bridge road: at about 190 km/h the car went into the bridge's trusses and stuck at 0 to 4 km/h, and a marker the car had driven past gave no cue while the step would not end without it. All three things the card asks for are built, and each was tried in a real Night 5 job (the real `story-night-5` job in a real `Duel`, driven through its own inputs; no picture is involved).

## 1. A missed marker: taken in order, counted at its line

I picked the second way the card offers. Night 5's road markers (`bridge-road` and the cold road's escape) are now taken in order by `src/world/jobs/night-5-markers.js`: a marker is taken when the car comes within its radius, or when the car passes its line (the plane across the road at the marker, square to the way the road runs on to the next marker; for the last, the way it came in). A car that goes by a marker without touching it has that marker counted as it passes, so the step never waits for a marker the car is already past, and there is nothing to name or point back to. A car more than 140 m from the marker does not count it as passed (a car carried elsewhere does not skip the road). The marker drawn on the screen is always the next untaken one. `stepNight5Road` also keeps `passed` (how many were counted at the line without a touch) in its state. Tried by `tools/test-night-5-bridge.mjs`: touched, short of the line, passed with an untouched marker 60 m off, several lines at once, far away, the last marker's line, and both road steps.

## 2. The trusses keep a fast car on the deck

What I found: the bridge's two trusses are one continuous box along each edge of the deck, with no gap, so a car does not get inside them. The fault is how a touch is answered. Every tick a car touches a solid, its speed is multiplied by `1 - incoming * .94`, where `incoming` is how squarely it meets the face. A car pressed against a truss at 3 degrees loses 5 % on every tick, so after a second it is stopped, at any speed. In a real Night 5 job on the deck at 190 km/h (a Falcone F42, inputs: throttle held, steering at a fixed heading), the old rule left the car at 13, 9, 5 and 2 km/h at 12, 20, 30 and 45 degrees; boost gained 0 to 2 m, and brake (reverse) took it back 37, 34, 23 and 15 m in five seconds. That matches the reported stick; the reported "reverse did not free it" did not reproduce here, so R (below) is the way out in any case.

What is built: a sliding rail. The bridge's trusses are flagged `slides` in `src/world/scablands-solids.js`. In Night 5's job (`story-night-5` only), a car going forward that meets such a rail at under 50 degrees is turned along it and keeps nearly all its speed (a tenth of the old loss), takes a scrape and not a crash, and runs on. A steeper meeting, or a car in reverse, keeps the old rule and stops. With the new rule the same drive leaves the truss's length at 189 to 190 km/h at 3, 12, 30 and 45 degrees, on both trusses and both directions, and the car is never inside the truss (`tools/test-night-5-bridge.mjs`).

I limited the rail to Night 5's job on purpose: `tools/test-old-smoke.mjs`'s scripted "careful Medium driver" brushes the same trusses at 115 to 125 km/h on the Boneyard chase, and with the rail on everywhere that 1,500-second chase ran past its time cap and the test failed. That test is not changed, and the other jobs' bridges are as they were.

## 3. R frees a stuck car on Night 5's roads

`recoverNight5Road` (`src/arena/modes/world-job.js`, wired beside Night 1's and Day 3's in `src/app.js`) answers R on the bridge road, the cold road and the road battle: it puts the car back on the road at the last marker driven (the first marker before any is taken; on the road battle, the nearest point of Bess's route), facing along the road to the next, upright and at rest, with its armour kept. After six seconds with the accelerator held and the car under 8 km/h (a stuck car creeps at 0 to 4), the line at the top says "Press R to put the car back on the road at the last marker." On foot, paused or on another step, R does nothing for the road. Tried in the job: a car driven square into a truss and held there is offered R, R puts it on the marker's place facing along the road, at rest, with its armour as it was, and it then drives off above 20 km/h.

## What I could not do here

The hand drive at 190 km/h into both trusses is the laptop's, as is the full `story-night-5` scenario (in this container it times out at the first step it waits on, on the unchanged branch too; the same note is on NIGHT-5-EMBERS-ON-FOOT).

**Checks.** With current `integration/wasteland` merged and every file this change touches covered (the sim's contact code, the solids, the world job, the HUD, Night 5's rules): the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and 56 more suites pass (60 of 61), among them the new `test-night-5-bridge`, `test-scablands-solid` (the truss at 70 km/h, head on and at a glance, is as it was), `test-walk-solids`, `test-world-job-mode`, `test-world-hud`, every `test-night-*` and `test-day-*` suite, `test-old-smoke`, `test-browser-scenarios` and `test-repo-hygiene`, and `npm run build` passes.

The 61st, `tools/test-run-gas-medium.mjs`, never finished: it ran for 62 minutes in this container and I stopped it, so the log shows it as failed without a verdict. It is the Everburn gas run's Medium chase (like `test-everburn-easy`, noted on NIGHT-5-COLD-ENDING-POLISH), not a Night 5 drive, and every part of this change is gated to Night 5's own steps and job, so it should be unaffected; it is owed on the laptop.

After a second merge of `integration/wasteland` (batch 22's board and hand-drive tools) the four guards, `test-night-5*`, `test-scablands-solid`, `test-world-job-mode`, `test-repo-hygiene` and `npm run build` pass again (12 of 12).

The hand drive at 190 km/h into both trusses and the full `story-night-5` scenario are owed on the laptop, as above.
