# DAY-3-PACE: Day 3's empty roads get shorter, and an Ash scout decides the road home

Status: ready to merge

9 December 2026, Claude in a cloud session, branch `cloud/DAY-3-PACE`, cut from `lane/FIRST-CUT-PLAY` at ae143e445,
with `origin/integration/wasteland` (904728e5c) merged in. Design only: no game code, no save, no world signature
changed.

## What was written

- `docs/board/cards/DAY-3-PACE.md`: the answer, under "The answer". Both empty stretches get shorter: the well road
  from 1,200 m to 720 m, and the road home from 1,100 m to 450 m or 700 m. On the well road an Ash scout rides beside
  Bess, 220 m out. If the player stops him with a hit, the road home is short and clear. If he gets home, Moss asks on
  the radio, with the gas and embers in his words, whether to fight the riders waiting at the bend before the gate or
  take Bess over the plate beside the road, which costs six units for certain. A chase has its own price: a second
  rider comes at Bess's tank once the car has been more than 250 m from her for 5 s. Each choice is paid in gas, so
  Cinder's count at the kiln shows it. Every line is written in full, with one moment over the top on each stretch
  (the scout's flight, and Bess's front wheels leaving the ground at the plate's sixth bump).
- `docs/board/cards/DAY-3-SCOUT.md`: the one build card, with what to build, what to keep, when it is done, and what
  is left for later.
- `docs/board/questions/DAY-3-PACE.md`: nine choices, each with its pick. None needs Kyle.
- `docs/board/run-log.md`: the merge of integration kept its trim of 30 November and the three 8 December lines of
  FIRST-CUT-PLAY, in time order.

## What differs from the card

- The card offered "a rider who shadows the convoy and turns off" and "a shortcut that costs gas" as two ideas. The
  answer uses both, one on each stretch, and joins them: if the rider on the well road gets home, the shortcut is
  offered at the end. A wreck to search was not picked, and Moss's talk about the day ahead is two lines on the
  clear road home (questions 2 and 3).
- The forge map's words for the South Ford change from "No riders." to "No riders at the ford.", because riders can
  now wait on any road home (question 7).

## For the integration session

The board is not edited here. A suggested entry for the build card, beside the other Day 3 cards:

```yaml
  - id: DAY-3-SCOUT
    title: "Day 3's scout: shorter well road and road home, a scout to stop, riders at the bend or the plate"
    owner: "codex"
    model: "sol"
    cloud: "no"
    lane: "SIM"
    size: "M"
    status: "ready"
    needs: [DAY-3-BRIDGE-FIGHT]
    locks: [story-day-3]
    flag: "story-day-3"
    details: "docs/board/cards/DAY-3-SCOUT.md"
```

It needs DAY-3-BRIDGE-FIGHT because the riders at the bend are the same gas riders that box the car in on the bridge
today, and because that card settles whether the car can be wrecked. Both cards lock `story-day-3` already.
RETIRED-EVERBURN-REMOVE keeps every part Five Cold Nights uses; with this card on the board, the Everburn job's scout
rule in `src/arena/modes/world-job.js` becomes one of those parts.

## Checks

- `node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs` pass.
- The page's writing rules, checked by search on all the changed text; prose lines at most 120 characters.
- The numbers were read from the code at this commit: Bess at 30 km/h; the well road `roadLength` 1,200 m past a 36 m
  start; the road home the East Road's last 1,100 m; Cinder's ember for every 20 units (`day3Outcome`); a gas rider's
  hole every 3 s, half a unit a second for each hole (a quarter on Easy), and a stop to plug at two
  (`gas-load-rule.js`); the Everburn scout's 70 km/h (55 on Easy) and its stop on a hit while closing
  (`world-job.js`).

## Left for later

- DAY-3-SCOUT, the build.
- A hand drive of each way, chasing and staying, before Kyle and Gratian play Day 3 (on DAY-3-SCOUT's list).
- A fork chosen by driving instead of by Moss's question, if the question proves too plain (question 6).
- A saved mark for a stopped scout, for Old Smoke to name on Night 5 (question 9).
