# NIGHT-5-ROADS

Status: ready to merge

Claude (cloud line "Night 5 mends"), 9 December 2026. The design and the director's picks are on the card
(`docs/board/cards/NIGHT-5-ROADS.md`). No questions are open. Nothing here touches a save, money or pay.

**What changed.**

- *A shorter bridge road with a goal in sight* (`src/world/jobs/night-5.js`, `src/world/scablands-scene.js`). The road from the gate to the
  bridge is now about 1,400 m (`BRIDGE_ROAD_METRES`), cut from the old route. Clinker's pot-light shows over the bridge from far off: a
  warm halo that fades in from about 160 m to 60 m of the viewer's distance and is drawn only in Night 5's long cold view.
- *Bess falling behind* (`src/world/jobs/steps/escort.js`, `night-5-last.js`). On the road battle, when the car is more than 150 m ahead of
  Big Bess along the road, Moss says "Bess is falling behind, so get back to her before the furnace finds her." once and the marker points at
  Bess; it clears when the car is within 90 m. The behaviour is opt-in (`roadWatch` on the step), so Day 3 and the Everburn escorts are unchanged.
- *Riders on Bess*. When riders reach Bess, a line is said ("There are riders on Bess, so drive at them before they burn her down.", then
  "More riders are on Bess, so drive at them." for new groups) and the marker points at the riders (`src/arena/modes/world-job.js` carries
  who is on her).
- *The door caption*: "Follow Big Bess. Ram the glowing door, or shoot it while it glows." A test checks that the guns' reach covers a
  furnace side door (`tools/test-night-5-roads.mjs`).

**Look.** `docs/board/looks/night-5-roads/round-1.jpg` (127 KB) and `round-1-review.md`: the pot-light reads as a small warm point at 1,300 m
and 700 m; the close frames are limited by the teleported chase camera. The review says what is not shown.

**Checks**, with `origin/integration/wasteland` merged in:

- The four guards pass: core 804 checks, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65 (node 22.23.5).
- The card's own suites: `test-night-5-roads` (new) and `test-night-5` (road-length checks added) pass.
- Suites naming the changed files, run on this branch's own tree in a separate checkout with integration merged in: `test-night-5-roads`,
  `test-night-5`, `test-everburn-job4`, `test-scablands-scene`, `test-browser-scenarios` (36 of 36), `test-day-3`, `test-arena-convoy`
  and `test-ember-pot` pass with the four guards (16 of 16 files). An earlier, wider run (84 files) was cut short because I changed
  branches under it, so I did not count it.
- `npm run build` passes.

**Owed.** A hand drive of the East Road on Easy and on Medium, once 300 m ahead of Bess and once keeping behind her, and one pass of the
full `story-night-5` scenario: this container renders about 1.4 frames a second, so neither can finish here. They go on the board as a card
if the laptop finds anything; they do not hold the merge.

## Changed assertion: review (rule 18)

`tools/scenarios/story-night-5.mjs`, the road proof: it asked for 20 or more markers, which described the longer road, and was lowered to 15 at the merge of batch 10 because this card cut the bridge road to 1,400 m (17 markers). Juno, the Director, review, 9 December 2026: accepted. The card shortened the bridge road on purpose (the judge passed the shorter road), so the old count described a road that no longer exists, and the scene still drives every marker. One tightening, done in batch 11: the scene now asserts that every marker on the road's own path is driven, counted from the road's data (`step.path`), not a fixed floor, so the next change to the road cannot slip under a number.
