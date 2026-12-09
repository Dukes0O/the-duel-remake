# NIGHT-2-OUTLINES-RECUT: the barrow keeps its handles in the pusher's hands; Night 2's carts cut again

Status: ready to merge

Built by Claude (the people's motion line), 8 December 2026, on `lane/NIGHT-2-OUTLINES-RECUT`, cut from
`integration/wasteland` at 1146b85e2. No switch: Night 2's carts and every story pusher are drawn anew.

## What changed

- **The fault under the failing check.** `tools/test-walk-solids.mjs` failed on `integration/wasteland` because the
  handcarts' outlines no longer matched `NIGHT_2_WALK_ATTACHMENTS`. Before cutting again, the four Night 2 pushers
  (walkers 1, 3, 6 and 8) were measured pushing their carts in the people view: the walk of PEOPLE-MOTION-STORY brings
  the hips down on each stride, and the hands, held out on the grips, came down with them and left the rigid grips
  by up to 12 cm.
- **The barrow is placed from the hands** (`docs/ART_LINE.md`, "Movement follows the ground"). `fitCart` notes the
  wrists' height in the push pose; `tipCart` (`src/world/story-people-view.js`) tips the barrow on its axle each
  frame by how far the wrists have come down since, so the wheels stay on the ground and the handles stay at the
  hands' height. `createHandcartView`'s update (`src/world/handcart-view.js`) takes the tip about the axle; the Ash
  wagon passes none and stays level. Standing, or letting go, the barrow rests level.
- **Measured after the change**, pushing from 1.0 to 3.5 m (after the first steps):

  | Pusher | Hands to grips | Wheels' lowest point | Grip ends ahead of the chest | Tip |
  | --- | --- | --- | --- | --- |
  | Walker 1 | 0.4 to 3.3 cm | 0.0 cm | at least 26.6 cm | up to 9.0 degrees |
  | Walker 3 | 0.3 to 4.1 cm | 0.0 cm | at least 26.4 cm | up to 8.7 degrees |
  | Walker 6 | 0.0 to 1.8 cm | 0.0 cm | at least 21.7 cm | up to 7.8 degrees |
  | Walker 8 | 0.0 to 2.6 cm | 0.0 cm | at least 23.4 cm | up to 8.0 degrees |

  Before the change, the first 1.4 m of the same push had the hands 0.1 to 12.4 cm from the grips.
- **How far the hips drop.** In a settled walk or push, each walker's hips rise and fall 9.0 to 10.0 cm per stride
  (walkers 1 and 3 9.9 to 10.0 cm, walker 6 9.0 to 9.1 cm, walker 8 9.5 to 9.6 cm), about twice the 4 to 5 cm of a
  real walk. The drop comes from the walk (`fitLegs` brings the hips down to let the legs reach both feet), not from
  pushing, and this card leaves it as it is.
- **The outlines, cut again** with `node tools/world-outlines.mjs night-2 --write` from the same level barrow. Eight
  rows were added and none removed (quarter metres, [state, z, y, first x, past-last x]):
  - walker 1: `["cart",-4,4,-2,-1]`, `["cart",-4,4,1,2]`, `["cart",-3,4,-2,-1]`, `["cart",-3,4,1,2]`. The push pose
    fits walker 1's grips at 96.6 cm, so the iron grips' tops reach just over 1.0 m behind the axle;
  - walkers 6 and 8: `["cart",-1,3,-2,-1]`, `["cart",-1,3,1,2]`. Their grips (90.2 and 94.3 cm) raise the shafts to
    0.75 m in the quarter metre just behind the axle.

  Auntie Solder's ladle's rows and every row of `NIGHT_2_WALK` already matched; the card's note that the ladle had
  moved came from the failing comparison printing the whole table.

No test's assertions changed.

## Checks

Run on this branch from PowerShell or Git Bash:

- the card's checks: `test-walk-solids` (40 passed), `test-night-2` (passed, every drive), `test-story-people`
  (passed), `test-people-motion` (passed), the story-people scene (`node tools/run-browser-scenarios.mjs --scenarios
  story-people`: passed, 5 pictures, no warnings or errors);
- every older suite naming a changed file: `test-people-whole`, `test-town-view-art` (57 checks), `test-walker-looks`
  (passed);
- the four guards (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`: 4 passed, core 804 checks, replays 306, world composition 65)
  and `npm run build` (built).

`test-story-people` failed once on this branch, with the first version of the tip (from the hips' drop): in its grip
check the pusher stands still while the distance is set by hand, the hips drop 15 cm and the wrists hardly move, so
the barrow tipped away from hands that were still on it. Following the wrists themselves put it right.

## The look

`docs/board/looks/night-2-outlines-recut/pusher-chase-camera.jpg`, with my verdict in `VERDICT.md` beside it: one
pusher at the chase camera's height (3.65 m, 5.2 m away), at a low point of a stride (left) and a high point (right).
I see no rocking seesaw at this distance and the hands rest on the handles in both; the director judges. The scene
walked the pusher by hand and measured a tip from -9 to +9 degrees; the walking measure of the four pushers gave -9
to 0, so I think the positive side comes from the scene (not chased).

## What is left

- **Dace's ladle is in no hand.** In the chase and when he is caught, the ladle with the stolen ember is placed beside
  Dace (34 cm to his right at 0.99 m, `src/world/night-2-look.js`), 43 cm from his right palm, which holds his
  lantern, and 58 cm from his left. It came before this card and does not touch the outlines. The director will make
  a card for it.
- **The hips drop 9 to 10 cm per stride** in the walk, about twice a real walk's, and the barrow tips up to 9 degrees
  to follow. If the frames read as a rocking seesaw, the next card has the elbows take up most of the drop, with the
  barrow tipping a degree or two (the director's note).
- **`test-story-people`'s grip check is loose.** It sets each pusher's distance by hand while the pusher stands, and
  takes the nearest point of any finger to the grip, so it passed while the hands left the rigid grips by 12 cm in a
  real walk. A check that walks each pusher with the cart, as this card's measure did, would catch it.
