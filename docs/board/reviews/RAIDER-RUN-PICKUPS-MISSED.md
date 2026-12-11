# Review: RAIDER-RUN-PICKUPS-MISSED (0f61244e3, code 37946041b, against aeeb06318)

Independent review, 11 December 2026, by Claude (Sonnet 5.5). Read the card's own commits (`521d726a8`, `37946041b`: `arcade/games/raider-run/rules.js`
and `tools/test-arcade-raider-run.mjs`) and ran `node tools/test-arcade-raider-run.mjs` on 0f61244e3 (677 checks passed). No browser run.

**Verdict: PASS.** No fault found that holds the merge. Two notes for the next card, neither a blocker.

Crate collection across the car's body (`pickupContact`):

- **The sweep is right.** The crate's ring (radius 15) is swept relative to the car's box (14 by 14 points) over one step. The relative
  move is `before.x - car.x` across and `(pickup.y - previousY) - (car.y - before.y)` down, which is the crate's move minus the
  car's. The rounded contact shape is two expanded rectangles plus four corner circles, which is exactly the box widened by the ring. The slab
  test handles a move of zero on one axis, and a crate already inside the shape returns 0 before the sweep. The corner circles take the near root and
  keep it only for 0 to 1, which is right because a start inside a circle was already caught as contact.
- **A fast car cannot step over a crate** and a still car now collects one (the old code needed the car to be moving). The tests drive
  the footprint through, across and beside the ring (beside takes nothing and leaves the crate), a car held still at the field's edge, and a
  corner tangent between two step endpoints.
- **Who takes it.** The earliest touch in the step wins, and a tie goes to player 1. A wrecked driver and an unjoined second driver cannot
  collect. Only the collector gets the level, the event and the cue. `carPaths` is filled in `stepPlay` after joins and before the
  stage can change (`clearStage` runs after the crate loop and does not replace the cars), so no car in the crate loop lacks a start point.
- **Note 1 (feel, not a fault).** The contact box is 14 points each side plus the 15-point ring, about 29 points out from the car's centre, while
  the damage box stays 5. A crate now collects from well beside the drawn car. That matches what Kyle saw (crates not picked up) and the card's
  comment about the roof and side guns, but a hand drive should confirm it reads as touching and not as a magnet.

The 150-second end for a go nobody controls:

- **What it does.** `go.unattended` starts true. Any driver input of `dx`, `dy`, `special`, `join`, up/down/left/right, `buy` or `ride` clears it for good.
  While it is still true and powerUps are on, the go ends at `go.seconds >= 150`, with a final `keep` and one `gameOver` event, and nothing after.
- **The clock starts at the first game step.** In the page, the player-count menu (up to 12 s) runs before `stepGo`, and the wait/hold phase
  before the first step does not count, so a player who walks up to the cabinet late does not lose time to the menu.
- **Garage and play both count the key presses** that matter (`buy`, `ride`, moves), so a player who only browses the garage is attended.
  Holding fire alone does not count (`special` is a press, not a hold), but the car does not need fire to shoot, so a player who only
  holds fire is not a real case.
- **Note 2.** The ending's `keep` saves whatever the idle go earned in 150 seconds (stars from drifting crates and cleared early stages),
  as any go end does. If the Director wants an unattended go to keep nothing, that is a one-line change and a new decision, not part of this card.
- `unattended` is a go field, not progress, so the saved record's size and shape are unchanged.

Checked by reading and by the card's own suite only; a hand go on the cabinet with a held-still car, and a late walk-up, were not driven.
