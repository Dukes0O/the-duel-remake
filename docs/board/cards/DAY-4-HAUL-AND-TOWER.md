# DAY-4-HAUL-AND-TOWER

The short board entry controls current state, ownership, dependencies and locks.

The hand drive of 7 December 2026 (DAY-4-HAUL-MARKER and DAY-4-CRANE-AND-KILN on CLAUDE-HAND-DRIVES) found two faults.
The crane's controls, the crew's wave, the swing beside the queue, the gate's ring and the cold kiln's first frame read
right.

- **The haul marker never leads back to the road.** It reaches the far end of each leg within half a second ("Girders
  at the Boneyard 3.4 km" from the start; home, it jumps to the road's last point 3,468 m away the moment the fourth
  girder loads). With the truck 38 m off the road it points straight across the flats, leaving the road by up to about
  120 m where girders fall off. Cause, read in the code: `routeIndex` in `src/world/jobs/day-4-outing.js` looks only from
  the point already shown onward and shows the point after the nearest one; while the truck is short of the shown
  point, that point is the nearest, so the marker moves on one point every game step.
- **The first-light queue stands on the tower's footings.** The queue runs 1.6 m apart from 0.8 m west of the tower's
  middle to 9 m east of it; once the tower stands, a man (1.1 m from the middle) and Auntie Solder (0.6 m) are inside
  its legs, which stand 3.2 by 3.5 m apart (`d5-tower-base.jpg` in Claude's scratchpad `drives-A`).

Done when the marker leads along the road ahead of the truck on both legs, and nobody stands inside the tower once it
is raised, each seen in a hand drive.
