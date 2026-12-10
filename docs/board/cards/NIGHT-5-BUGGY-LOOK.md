# NIGHT-5-BUGGY-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Night 5 with `ash-vehicles` on (9 December 2026, Easy), for the
`CLAUDE-HAND-DRIVES` item ASH-VEHICLES. The pictures are on `docs/board/looks/first-cut-play/round-3.jpg`.

## What a player meets

With the switch on, two raider buggies wait beside the East Road 560 m from its start, one on each side of the road and
about 10 m off it. Their firepots glow and can be seen from about 35 m at night: from the road they read as two small fires
with a car shape behind each, which is what the scene wants (sheet tile 12). With the switch off the same riders are white
Dusthawk rally cars with a row of lamps, so the switch is needed for the night scene to look as drawn.

Two things stop the close look from reading right (tile 13, 9 m from one buggy):

1. **No driver can be seen.** In the seat where a driver should sit there is only the firepot. The ASH-VEHICLES fix note says
   the buggies wait with their drivers seated, so either the driver is missing or he is hidden behind the pot.
2. **The wheels on one side hang in the air.** The buggy's centre was measured at the ground's height (0.001 m in both
   buggies), but the verge slopes and the buggy stays level, so the wheels on the high side stand clear of the ground.
   The actor carries no pitch or roll to follow the slope.

## What to do

Seat a driver (or say in the change note that the buggies are empty until the furnace comes out), give the buggy a pitch and
roll that follow the ground under its four wheels, then take pictures at 5, 10 and 20 m from the road in the dark and in the
firepot's light.

## Done when

Pictures at the three distances show a driver in the seat and four wheels on the ground, and the `ash-vehicles` switch can be
judged from them. `tools/test-night-5-last.mjs`, the suites naming the files changed, the four guards and the build pass.
