# HAND-DRIVE-WALK-ROUTE

The hand-drive tool now walks on foot to a place and goes round the buildings and props the game draws as solid.

## What changed

- `tools/hand-drive.mjs` has two new steps: `walk:<place>[:radius[:picture]]` and `route:<place>`. A place is `marker` (the job's
  marker), `step` (the current step's place), `person:<id>` (a story person), or `x,z` in metres. `route:` prints the points a walk
  would go through and moves nothing. `walk:` presses W and the two turn arrows, in short bursts, as a player does, and stops when it
  is within the radius (default 1.2 m), when the job's step moves on, or with a reason when no way is found or the player stops
  getting anywhere (a talk is up, or a shape the outlines do not show). The game keeps running through a walk and is paused again at
  its end.
- `tools/hand-drive-walk.mjs` (new): the page reader (the player's place and facing, the place asked for, and the walking solids in
  a box, from the game's own walking grid, so open doors, people and the job's drawn buildings all count), the route search (cells
  of half a metre, each move checked with the fighter's own sweep from `src/collision.js`, a body margin of 0.25 m tried first and
  the true body last so a narrow doorway is still found, then pulled straight), and the choice of each burst of keys.
- `tools/test-hand-drive-walk.mjs` (new): the search on drawn boxes (a wall with a gap, a doorway only the true body fits, a house,
  a walled-in target, a target inside a building), the key choice, the page reader on a stand-in page, and the real walks.

## Checks

- On the game's own walking outlines, with the fighter moved only by the keys the tool would press (`stepFighter` at 120 Hz, never
  placed): Night 5's hearth to its gate marker (a straight walk of 25 s ends 29 m short of it; the route arrives and the step moves
  on, in 35 bursts); Tin Town's square to the forge ring, the Day 3 forge talk place and the forge hearth; the gate and back; and a
  walk to a story person.
- By hand, in the visible Chrome of the tool on a private port, in the town raid scene: `walk:5980,12`, `walk:6013,10`, `walk:5974,69`
  and `walk:person:cinder:2.5` each arrived by real key presses with no placing.
- `route:person:nobody` and `route:marker` with no marker say what is missing; a place 832 m away is searched in one go.

## Not done

- The search is flat: it takes the fighter's height for every cell, so a stair, a ramp or an upper floor is not routed.
- No code names a "forge door". The forge was walked to as the places the crane, the Day 3 talk and the hearth stand.
- A solid the walking outlines do not hold (something only the camera draws) cannot be seen by the search; the tool stops after
  three tries at a new route and names where the player stands.
