# ARCADE-JUNK-GIANT-CLIMB: climb the edges, cross on the roof, punch from the building's side, teach the keys

Status: waiting on the look judge. Round 1: `docs/board/looks/arcade-junk-giant-climb/round-1.jpg`, the punches close
at full size in `look-1.jpg`, notes in `round-1-review.md`.

The Director's request for a list of what would make Junk Giant fuller to play is answered at the end of the card,
`docs/board/cards/ARCADE-JUNK-GIANT-CLIMB.md`, under "What would make Junk Giant much fuller to play".

The Raider Run high-score oddity from the play-test (0 on a fresh go in a tab) is fixed in a round of its own, as
asked, so Codex's Raider Run line starts on top of it: `cloud/ARCADE-STANDALONE-HIGH-SCORE`, note
`docs/changes/ARCADE-STANDALONE-HIGH-SCORE.md`. The fix is in the kit only, and no Raider Run file changes.

Built by Claude (cloud), 10 December 2026, on `cloud/ARCADE-JUNK-GIANT-CLIMB`, from `origin/integration/wasteland`
7a5400b21, with integration d44b7f6e3 merged in. The card carries Kyle's notes from the play-test: the giant used only
its left hand, climbed anywhere on a building's face and moved across it, no building fell in seven minutes, and
nothing taught the keys. The design is settled on the card ("The design, settled").

## What was built

**Rules** (`arcade/games/junk-giant/rules.js`).

- A building has two holds, one beside each edge (`holdsOf`; `MONSTER.edge` 8 points outside the side). Up takes hold
  only within `MONSTER.cling` (10) of a hold, and sets him on it facing into the building (`holdAt`). In front of a
  building's middle, up does nothing.
- On a wall, left and right do nothing. At the top, up or a move into the building steps him onto the roof
  (`roofEnds`, `roofHeight`). He walks along the roof; off either end, or with down, he climbs over onto that end's
  hold. Jump leaps off a wall or a roof, away from the building's middle. Big Henny climbs the same way.
- What a punch reaches (`punchTarget`): from a hold, the edge column's window at the fist's row, then the next column
  in once that is a hole. From the roof, the top row under the fist on the side he faces, then the row below once
  that is a hole. On the street, as before.
- The first day's banner lasts up to eight seconds (`FIRST_BANNER_SECONDS`), and a punch after its first second
  starts the day. Later days keep two.
- The go counts holds taken (`stats.holds`) and roofs reached (`stats.roofs`) for the hints. The `harm` event names
  its window, so the picture can flash at it. `towerAt` is gone; nothing used it any more.

**The picture** (`monsters.js`, `scene.js`, `hud.js`).

- The giant punches with the arm on the side he faces. At a left edge that is the arm on the screen's right, at a
  right edge the arm on the screen's left; on the street, the same rule. From a roof he bends over and hammers down.
- On a roof he stands on top of the building, a little back from its front, and is posed as on the street.
- Breaking glass, dust and harm effects show at the window punched, wherever he punched from.
- The first day's banner shows a keys card: PLAYER 1 and PLAYER 2 columns for MOVE, CLIMB, PUNCH and JUMP; a line
  for a pad and a joystick (stick moves and climbs, A or the trigger punches, X or the thumb button jumps, from
  `docs/ARCADE.md`); the rule in one line (CLIMB A BUILDING AT ITS EDGE, CROSS ON ITS ROOF. EAT PEOPLE AND FOOD TO
  HEAL); and PUNCH TO START.
- Hints on the first day only, each until it is done, in a panel at the foot of the screen: CLIMB A BUILDING AT ITS
  EDGE (until a hold is taken), PUNCH THE WINDOWS IN (until a window is holed), and, while he hangs at the top of a
  wall before he has stood on a roof, AT THE TOP, PRESS UP AGAIN.

**The scripted player** (`tools/junk-giant-bot.mjs`) plays the new rules as a steady person would: from the holds,
from the roof (the top two rows, any column) and from the street. It goes for guards first. It settles within five
points of where it means to stand, because walking turns him.

## Where the card's design notes changed

- **The hand.** Kyle asked for the right hand on a left edge. He meant the hand nearest the building for a giant with
  his back to the camera. Ours faces the camera three quarters on, from round 5, so his eyes and figure read, and the
  hand nearest the building is his left. The rule built is "the arm on the building's side of the screen", which is
  what Kyle described seeing. If Kyle wants the giant turned to face the wall, with his back to the camera and his
  eyes hidden, that is a small change in `scene.js`.
- **Difficulty.** Junk Giant has no Easy, Medium or Hard setting; its days grow harder. The times below are for
  day 1, day 3 and day 6 in place of the three settings.
- **The hints.** The second hint reads PUNCH THE WINDOWS IN and lasts until a window is holed, not until the first
  punch, so a punch at the air does not end it. A third hint teaches stepping onto the roof, the one move the keys
  card cannot show.
- **Guards.** With the reach narrowed, the old scripted player died to window guards within a minute or two. The
  game's numbers did not change. The guards were answerable, from an edge, the roof or the street, and a steady
  player goes for them first.

## How long a building takes

The scripted player, its health kept up so only the time counts (40 goes each, `node tools/test-arcade-junk-giant.mjs`
holds 20 of them):

| Day | First building shaking (median) | Day cleared (median) |
| --- | --- | --- |
| 1 | 14 s | 50 s |
| 3 | 16 s | 65 s |
| 6 | 24 s | 120 s |

The card's target was about 90 seconds on Medium. Day 1 is well inside it. Playing for real, with its health running
down, the scripted player reaches day 3 in 59 of 100 goes (the suite holds 35 to 65), and its best score is 25,815
(the suite holds under 60,000).

## Checks

The suite `tools/test-arcade-junk-giant.mjs` has 216 checks (174 before). New and rewritten:

- Section 2: no hold away from an edge or in front of the middle; no sideways move or turn on a wall; up the left edge,
  onto the roof, across and down the right edge; down and a move inward at the top; leaps off a wall and a roof.
- Section 14: the reach from each hold, from the roof and from the street; the first day's longer banner and its skip.
- Section 15: the first building down on days 1, 3 and 6, every go, day 1 under 90 s.
- Section 16: the keys card at three window sizes and the hints in order.

On the branch with integration d44b7f6e3 merged in, the following pass: the arcade suites (`test-arcade-junk-giant`
216, `test-arcade-games` 604 for three games, `test-arcade-cabinet` 385, `test-arcade-raider-run` 190) and the four
guards (`core` 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65); also
`test-review-evidence` 11, `test-repo-hygiene` and `npm run build`. The merge met integration's pause fix in
`scene.js`. Both rules stand: no shadow redraw while a go is paused, and otherwise every other frame.

## The look sheet

`LOOK_SET=climb node tools/junk-giant-look.mjs` draws the look judge's list as staged goes of the Junk Giant alone,
driven by fixed inputs through the real rules: the keys and the first hints, a strip up the left edge, across the
roof and down the right edge, the two refusals, each punch close, and a building after one wall's worth of punches.
Alongside it:

- The scene's look-sheet close view (`closeUp`) now survives the frame-rate guard's change of resolution, which used
  to put the game's own view back between pictures in the slow software drawing here. Nothing changes in play.
- The tool now stops at once if its page fails to load, instead of waiting half an hour.
- `LOOK_TRACE=1` prints the page's progress.

## Frame time (the Director's addition)

At the arcade merge Junk Giant once ran at 51.9 frames a second against the `arcade-games` floor of 55, while the
laptop was busy. Measured alone, it ran at 55.0 to 56.3. Two causes, and what changed:

- **The guard stepped in too late.** The scene lowers its resolution when frames come slowly, but "slowly" meant over
  19 ms a frame (under about 52 a second), so between 52 and 55 it did nothing. It now steps in over 17.4 ms (under
  about 57.5 a second), so under load it lowers the resolution before the floor rather than after. It climbs back
  once frames come at the screen's rate again (under 16.8 ms), but not within eight seconds of a step down. The old
  climb-back test (under 15 ms) could never pass on a 60 Hz screen, so a drop used to last the whole go.
- **The shadow pass was drawn every frame.** It draws every shadow caster a second time: about 200 meshes and
  150,000 triangles, a second set of draw calls for the script to hand over. It is now drawn every other frame; the
  buildings stand still, and a mover's shadow a sixtieth of a second behind does not show. It is also redrawn at once
  after any gap, such as a look-sheet picture or a tab shown again. The people and things in the windows, behind
  glass, no longer cast shadows.

Measured with the new `tools/junk-giant-frame-cost.mjs`: day 1, scripted players, 1280 by 800 at one pixel a point,
150 timed frames after 90 to warm up, each timed to the end of its drawing. This container draws in software
(SwiftShader), so the milliseconds are about twenty times the laptop's, and only the proportions carry over:

| | Whole frame (mean) | Script's own work handing it over (mean, p95) |
| --- | --- | --- |
| Before | 365 to 380 ms | 5.0 ms, 8.6 ms |
| After | 349 to 373 ms | 4.5 ms, 11.0 ms |
| Shadows off altogether (for scale) | 225 to 235 ms (33 to 40% less) | 3.9 ms, 7.8 ms |

The HUD costs 0.2 to 0.3 ms. Plain PCF shadows in place of soft PCF save nothing. Taking the shadow lookups off the
far backdrop saves nothing. In software, the shadows' cost is almost all shading pixels, which only the guard's lower
resolution reduces; the halved shadow pass shows here as about 4%, inside the noise. On the laptop's graphics card,
drawing the casters again is a larger share, but I cannot measure that here. So the headroom this change certainly
buys is the guard's: at 57 frames a second it starts to buy time back. The frame rate itself is the laptop's to
measure:

```bash
node tools/browser-harness.mjs scenario arcade-games --headed
```

It should be run twice: alone, and with other work running as it was at the merge.

## What is left

- A hand drive at the laptop: Kyle or Gratian climbs, crosses and brings a building down on day 1.
- The headed `arcade-games` scene runs on the laptop at the merge, alone and under load. Its frame rate goes in this
  note.
