# ARCADE-JUNK-GIANT-ROOF-BLOW: the punch down from the roof shows a fist coming down into the roof's edge; both hands and both feet hold the building as he climbs

Status: waiting on the look judge for round 2, the climb mend: `docs/board/looks/arcade-junk-giant-roof-blow/round-2.jpg`,
notes in `round-2-review.md`. Round 1, the blow, passed (`round-1-verdict.md`).

Built by Claude (cloud), 10 December 2026, on `cloud/ARCADE-JUNK-GIANT-ROOF-BLOW`. It is built on
`cloud/ARCADE-JUNK-GIANT-FACE-WALL` at 26a56f888, which is built on `cloud/ARCADE-JUNK-GIANT-CLIMB`. Both merge first
(with the Raider Run batch), and integration 678109077 is merged in. Merging this branch brings them with it if they have not merged yet.

Kyle chose the turn from the facing example: on a wall the giant faces it (ARCADE-JUNK-GIANT-FACE-WALL). The Director
asked for the roof blow drawn with that facing, and round 1 is redrawn on top of it. On a roof he keeps the street's
turn toward the camera, three quarters to the side he walks. That is the physical stance for this blow: he is
hammering the roof's front edge, which is in front of him and toward the camera, not a wall he climbs. So the blow's
pose is unchanged by the merge, and the pictures show it in the game as it now stands.

## What changed

The look judge scored the blow down from the roof 2/5: the giant crouched with both fists low, and nothing showed a blow
going down. The rules are unchanged: the same 180 ms punch hits the same window. Only the picture changed
(`monsters.js`):

- **The blow.** The fist on the side he faces goes up over his head (the first fifth of the blow), swings over in
  front of him, and comes down to the roof's front edge in front of him (by half way). It stays there and eases back.
  The arm is aimed at points in the giant's own space, not set by joint angles: over his head, then up in front, then
  down at the edge. So the fist lands where the window it breaks is, whichever way he faces.
- **The other arm.** As the fist comes down, the other arm swings up and back on the far side. The two arms read apart,
  one high and one low.
- **The crouch.** He bends over the blow on bent knees. Thigh and shin turn by the same angle, and the body drops by
  exactly what the legs lose in height, so his feet stay flat on the roof. Before this, a boot sank below the roof's
  edge.
- **After-images.** Four dark, fading copies of the fist show where it was 45, 90, 135 and 180 ms of the blow's own
  time before. They trace an arc from over his head down to the edge, during the swing and just after. They are hidden
  the rest of the time, cast no shadow and are compiled in the scene's warm-up with everything else.
- **Where he stands.** On a roof he now stands 5 points behind its front edge instead of 9 (`scene.js`, `ROOF_Z`), so
  the fist can reach the edge from a natural lean.
- **A bug found on the way and fixed.** The swing's middle pose was worked out only on frames that passed through the
  middle of the swing, and later frames reused the last one. So the first blow seen late (a dropped frame, or the
  first picture) traced its after-images from a hanging arm. It is worked out every frame now, and the suite checks
  that a blow first drawn late draws the same as one drawn all the way through.

The verdict's two small notes: with player 2 in, the punch hint reads PRESS SPACE OR U (`hud.js`); the raised free
arm in the wall punches stays.

## Round 2: both hands and both feet on the building as he climbs

The Director folded one mend into this card from the face-wall verdict: while he climbed, his outer hand gripped open
air about 125 px off the building and his feet hung beside it. Kyle chose the facing because it is the only way that
makes physical sense, so both hands and both feet must touch the building (the design is on the card).

- **The holds** (`monsters.js`, `CLIMB_HOLDS`). He hugs the corner. His far hand grips the front of the corner post above
  his shoulder; his near hand grips the face further in, lower; both boots stand on the face, toes in. His head leans
  out away from the building so the far hand shows past it from behind. Each limb is placed by a two-bone reach, and
  each hold is within his reach all the way through, so it never slides.
- **Climbing.** A hold stays put on the building while he rises. Every 12 points of climb each limb in turn lets go and
  takes a hold a stride higher, a hand with the opposite foot.
- **The scene** tells the giant where the corner of the building he holds is (`scene.js`). He still hangs 9 points out
  from the face (now named `WALL_GAP`) and 8 from the edge, as the rules put him.
- **What stays.** The wall punch, the turn to the wall and the blow from the roof are unchanged. The punching arm, and a
  hand holding someone to his mouth, keep their own poses.

A pose on a wall costs about 10 microseconds of script time (0.8 on the street), measured here over 20,000 poses.

## Frame time

Only during a blow, the pose costs about 47 microseconds of script time a frame (it works the arm out five times, once
for the fist and once for each after-image). Standing or punching on the street costs about 1 microsecond. Measured
here over 20,000 poses; a frame at 60 a second has 16,700 microseconds. The after-images add up to four small draws,
and only for the 0.18 s of a blow. The scene `arcade-games` (55 frames a second) is Claude's, on the laptop, and is not
run here.

## Checks

On the branch with integration 19a5fce6e merged in (and 678109077, which adds only a board card), the following pass: `test-arcade-junk-giant` (261, from 216:
section 18 is FACE-WALL's checks of which fist goes in on each edge). Round 2 adds 17 checks in section 19: in 82 poses
up each edge, climbing and mid-punch, every fist and boot not punching is within half a point of the building and none
is inside it; a held hold does not move as he climbs; a hand moves with the opposite foot; a hold retaken is a stride
higher; from behind the far fist is above his shoulder and beside his head; a hand holding someone stays at his mouth.
Switching the holds off fails the first of them (the furthest limb 25 points off). Round 1's 14 checks are mostly in
section 17, which builds and poses the giant in Node with a stand-in canvas:
- the fist goes up over his head;
- the fist lands low, in front of him, on the side he faces;
- the other fist is up and back on the far side;
- each after-image is higher the longer ago it was;
- facing left mirrors facing right;
- a blow first drawn late draws the same after-images;
- no after-images without a blow, or in a street punch;
- two hint checks (SPACE alone, SPACE OR U with player 2 in).

Putting the old swing code back fails the suite.

Also passing: `test-arcade-games` 604 for three games, `test-arcade-cabinet` 385, `test-arcade-raider-run` 190,
`test-arcade-hold-the-wall` 125, `test-review-evidence` 11, `test-repo-hygiene`, the four guards (`core` 804,
`test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65) and `npm run build`.

## Left

- The look judge's verdict on round 2 (round 1 passed).
- The scene `arcade-games` on the laptop, run headed (Claude's line).
- The holds follow the building's corner as it stands; while a building shakes, its sway is not followed.
- Big Henny on a roof now also stands 5 points behind the front edge instead of 9. No picture of her there was taken
  this round.
