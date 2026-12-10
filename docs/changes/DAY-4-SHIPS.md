# DAY-4-SHIPS

Status: ready to merge

The ships outing, mended in the four places FIRST-CUT-PLAY's hand drive found, with the director's three picks of
9 December 2026 (on the card). The step's line now says how long the pot's fire lasts, Easy's cold goes at half pace,
the road ends in sight of the three ships, Imre thanks the player on the radio before the cut, and the cut brings the
car home to Tin Town. Day 4 stays behind `story-day-4`; nothing is switched on for players. Nothing new is saved: the
outing settles through `settleDay4Ships` as before.

## What changed

- **The fire's time, said** (`src/world/jobs/day-4-outing.js`). The step's line reads "Take the pot to the ships. Its
  fire lasts about five minutes." on Medium and Hard, and "about ten minutes" on Easy. The numbers come from the rule,
  not from the text: a lump lasts 100 / (cold per second x 6) = 300 s, and the outing is kept only while both lumps are
  alight. On Easy the cold goes at half pace (`DAY_4_SHIPS_POT.easyColdFactor`, .5), so a lump lasts 600 s. The job sets
  the line and the factor when the drive starts (`prepareStep` in `src/world/jobs/day-4.js`, which now knows the
  difficulty), and `stepNight1Drive` passes a step's `coldFactor` on to the cooling (one line in
  `src/world/jobs/night-1-rule.js`; no other step has one). Medium and Hard are as built.
- **The arrival** (`src/world/jobs/day-4-outing.js`, `src/world/jobs/day-4.js`, `src/story/scenes/day-4.js`). The road
  now ends at Day 3's bend by the ships (`LAND.at('ships-in-sand', -60, 70)`), 15 m clear of every hull; it ended on the
  Good Hope's own spot before. A pot that arrives whole goes to a new step, `ships-thanks`: Imre on the radio, one line
  of one sentence ("This is the Deck Folk, reporting that two embers have come ashore at last, that the galley is warm,
  and that your name is now in the log in ink."), the camera Day 3's ships talk uses, looking at the three ships from
  the ring's edge. Then the cut to the kiln. A pot that arrives short gets no thanks (Imre's "I've logged it" comes
  after the kiln, as before).
- **The ships stand on Day 4** (`src/arena/modes/world-job.js`, `src/world/ships-solids.js`). DAY-3-LOOKS stood the
  three ships on Day 3 only. With `story-day-3` or `story-day-4` on and Deck Town off, the scenery draws them, and
  `story-day-4` loads their collision data. Day 4's job stands them, solid, as Day 3's does.
- **The car comes home with the cut** (`src/world/jobs/day-4.js`). When the ships outing ends (arrived, short, boxed in
  and handed down, or wrecked), the kiln count's stage puts the car at Tin Town's car place by the gate
  (`NIGHT_2_SITES.car`) with the player on foot at the kiln. The "YOUR CAR" pill's code is untouched; with the car at the
  gate it reads a few metres, not 7,426. Day 3's `shipsCamera` is now exported for this.

## Checks

`tools/test-day-4.mjs` is 21 tests: the step's line on all three difficulties; a 65 km/h Easy drive through the step's
own rule arrives with both lumps alight and ember left while the same drive on Medium and Hard loses a lump; the thanks
(one line, one sentence, no dashes, only for a whole pot); the road's clearance from the hulls; and two App tests, one
for the arrival (the road's waypoints in turn, the stop, Imre's thanks, the cut, the car at the gate, the player on foot)
and one for being boxed in and handing the pot down (the same cut, the car home).

The real-physics cost run (the App, a pure-pursuit autopilot at a steady speed along the road; the script is not
committed):

| | 65 km/h | 110 km/h | 125 km/h |
|---|---|---|---|
| Easy, no riders | arrives in 503 s, both lumps alight, 17 ember | | |
| Medium, no riders | loses a lump at 300 s, arrives short | loses a lump at 300 s, arrives short | arrives in 273 s, delivered |

With the riders' ambush (post at 36 percent of the road) the autopilot, which drives straight through them, is rammed
once at 65 and at 140 km/h: the ram costs 45 ember on Easy, so the 65 km/h Easy drive arrives short and the 140 km/h one
(244 s) arrives with 41 left. See the question file.

## Checks run

With current integration merged: the lane tier since the card's base with `tools/test-day-4.mjs`, `test-day-3`,
`test-day-3-looks` and `test-world-composition` added is 125 suites, 124 passed; the one failure is `test-full-check`
(`spawnSync pwsh ENOENT`, this container has no PowerShell), as on integration. The four guards (`src/test.js`,
`test-replays`, `test-combat-replays`, `test-world-composition`) and `npm run build` pass.

## What I did not run

The `story-day-4` browser scenario (it times out in this container), and the hand drive the card asks for: the road, the
arrival and the raid's first screen on the laptop. The boxed-in branch is played by the App test above, not by hand.
