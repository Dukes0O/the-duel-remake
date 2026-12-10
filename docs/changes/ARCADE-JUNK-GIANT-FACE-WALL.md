# ARCADE-JUNK-GIANT-FACE-WALL: on a wall the giant faces it, his right fist in on a left edge and his left on a right edge

Status: waiting on the look judge. Round 1: `docs/board/looks/arcade-junk-giant-face-wall/round-1.jpg`, notes in
`round-1-review.md`.

Built by Claude (cloud), 10 December 2026, on `cloud/ARCADE-JUNK-GIANT-FACE-WALL`. It is built on
`cloud/ARCADE-JUNK-GIANT-CLIMB`, which this card needs and which merges first, with integration fef4c9223 merged in.

## What changed

Kyle, shown the facing example, chose the giant turned to face the wall: "this is the only way that makes any sense".
The game draws him so itself (`monsters.js`, `scene.js`), and the rules are unchanged.

- **His turn.** `giantYaw(facing, wall)` gives his turn. On a wall he turns from side-on away from the camera by
  `GIANT_TURN.wall` (1.05 radians, the same three quarters as before, now from behind), so he faces the wall. On the
  street and on a roof he turns towards the camera as before.
- **The fist.** `punchingArm(facing, wall)` gives the arm that punches: the one nearest the building. That is his right
  on a building's left edge and his left on its right edge. On the street and on a roof it is the arm on the side he
  faces, as before. In the punch his chest turns from where he looks back to side-on, so the fist drives into the edge
  column. On the street this works out to exactly the old twist.
- **The climb.** On a wall his chest leans in to the wall instead of back from it, so he reads as a climber from behind.
  The arms gripping above in turn and the knees bent in are unchanged.
- **Turning.** Between the street (or the roof) and a wall he now turns through most of a half turn, so the scene turns
  him at 16 radians a second (about a tenth of a second), not in one frame. He turns through side-on, as a climber
  would. After a gap (a new go, or a picture for a look sheet) he is set at once.
- **His eyes.** They face the wall now. A little of their ember glow still shows past his head; that is kept on purpose.
  It marks where his eyes are and keeps him the same giant as on the street. Nothing was added for it: it is the glow
  the eyes already had.
- **The street and the roof** keep the turn towards the camera. On the roof the edge he hammers is the front one, the
  camera's side, so facing that way is the physical one there too.

## Checks

On the branch with integration fef4c9223 merged in, the following pass: `test-arcade-junk-giant` (228, from 216). Its
new section 17 builds and poses the giant in Node, turned as the scene turns him, and checks:
- on each edge, which arm punches (his right on the left edge, his left on the right edge);
- that he faces the wall (his eyes on the far side of his head from the camera);
- that, mid-punch, that fist goes into the building, beyond his middle and the other fist;
- that, climbing, both hands grip above;
- that on the street he still turns towards the camera and punches with the arm on the side he faces.

The old facing fails it.

Also passing: `test-arcade-games` 604 for three games, `test-arcade-cabinet` 385, `test-arcade-raider-run` 190,
`test-arcade-hold-the-wall` 125, `test-review-evidence` 11, `test-repo-hygiene`, the four guards (`core` 804,
`test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65) and `npm run build`.

## Left

- The look judge's verdict.
- The scene `arcade-games` on the laptop, run headed (Claude's line). The turn changes no draw or shadow work.
- ARCADE-JUNK-GIANT-ROOF-BLOW comes next, on top of this, with its sheet redrawn.
