# DAY-4-SCREENS

Status: ready to merge

Three of Day 4's screens as the player meets them, mended as FIRST-CUT-PLAY's hand drive found them (sheet tiles 6, 7 and
9): the rule's choices no longer cover the people talking, the crane's lines name keys and describe the swing, and the
raised tower stands under its hook in the middle of the picture with the watchers apart. Day 4 stays behind `story-day-4`;
nothing is switched on for players, nothing is saved, and no rule changes. Item 4 of the card (the leading marker) is right
as it is; no change.

## What changed

- **The rule's speakers** (`src/world/jobs/day-4.js`). The rule's choices open over the screen from a third of the way
  across to its right edge (`src/story/talk-view.css`). The hearth camera, shared by the rule, its reply and the raid's
  announcement, now looks across the hearth (a 52 degree view aimed 3.35 m east and 2.6 m south of the hearth's talking
  place), so that Auntie Solder, who speaks, stands about 27 percent of the way across and Cinder about 15, both with their
  heads and feet inside the left third. Cinder stands 0.8 m left of the talking place, not 2 m, so that the two share that
  third. Nothing in the talk panel's CSS changed, so every other scene's choices lie as they did.
- **The crane's lines** (`src/world/jobs/day-4-outing.js`, `src/world/world-hud.js`). The three lines now name the keys
  from the player's own bindings, read as the car's interact, steer-right and throttle, as Mabel's cut reads its own: on the
  keyboard "Press F to hook the tower frame.", "Hold → to swing the frame to the right, over its footings. The swing takes
  about three seconds, and the frame stays where it stops.", "Hold ↑ / W to raise the frame. It takes about four seconds,
  and then it has to stand for three."; with a pad or a wheel the line names its button or pedal. With no name to give, the
  lines name the controls and no key (the fallback). The three times are the rule's own: the swing is 2.6 s of steering right,
  the lift 4.2 s of throttle, the hold 3 s (`DAY_4_CRANE_SWING_SECONDS`, `DAY_4_CRANE_LIFT_SECONDS`).
- **The tower and the watchers** (`src/world/jobs/day-4-outing.js`). The hook already ran out to hang over the standing
  tower's top; what the sheet shows is the picture's composition. The crane's camera now looks between the standing tower and
  the crane's mast (aimed at 6015.7, 4.6, 1.7), so that the tower stands 45 percent of the way across, with the mast at 65 and the
  hook between, where it stood at 36 beside the screen's map with the mast at 55. The three watchers, who stood 1 percent
  apart in a line the camera looked along, stand in a row across the view at 73, 81 and 86 percent, 3.4 to 3.8 m apart on the
  ground, south of the sector the crane's arm sweeps, so that none stands in its way.

## Checks

`tools/test-day-4.mjs` has three new tests: the crane's lines (the keys and the three times, the no-name fallback naming no
key, and the hud reading the names from the car's bindings); the tower's composition (the tower 40 to 52 percent across with
its top over its foot, the mast 12 to 25 percent to its right, the watchers 4 or more percent apart, each in plain view and
outside the arm's sweep); and the hearth (the rule, its reply and the raid's announcement look the same way, and the two
who speak stand in the left third, head and feet). The older test that the watchers stand clear of the finished tower's legs
still passes.

With current integration merged: the lane tier since the card's base, with `tools/test-day-4.mjs`, `test-world-composition`,
`test-prompt-names` and `test-day-3-screens` added, is 64 suites, 63 passed; the one failure is `test-full-check`
(`spawnSync pwsh ENOENT`, this container has no PowerShell), as on integration. The four guards (`src/test.js`, `test-replays`,
`test-combat-replays`, `test-world-composition`) and `npm run build` pass. A trial merge with `cloud/DAY-4-SHIPS` is clean
and `tools/test-day-4.mjs` passes on it (24 tests); the new tests stand at the end of the file so the two cards merge
beside each other.

## What I did not run

The `story-day-4` browser scenario (it times out in this container), and the hand drive the card asks for. The rule scene, the
crane and the standing tower are worked out from the cameras' own projection, not seen; the laptop's hand drive should look at
all three.
