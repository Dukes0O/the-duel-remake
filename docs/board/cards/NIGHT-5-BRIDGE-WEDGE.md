# NIGHT-5-BRIDGE-WEDGE

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from FIRST-CUT-PLAY's hand drive of Night 5
(`docs/changes/FIRST-CUT-PLAY.md` on `lane/DAY-4-RAID-STALLS`, round 4, Night 5). It stops a player from finishing
Night 5, so it comes before the Night 5 line's other cards.

## The faults

1. **A missed marker gives no cue.** Driving past a bridge-road marker without touching it says nothing. The step
   cannot end until that marker is driven back to, and the player isn't told.
2. **The car wedges in the trusses.** Arriving at about 190 km/h, the car went into the bridge's girder trusses and
   stuck at 0 to 4 km/h. Reverse, boost and R (reset) did not free it.

## What to build

1. When a marker is passed and missed, the radio or the screen says so once, and a marker on the screen points back to
   it. Better still, take the road's markers in order, so a missed one is counted as the car passes its line. Pick one,
   and say which in the note.
2. The trusses keep a car on the road deck: a solid along the deck's edges that a car slides along, at any speed the
   car can reach, rather than gaps a car can enter.
3. R (reset) frees a stuck car anywhere on Night 5's roads: it puts the car back on the road at the last marker
   driven, facing along the road.

## Done when

A drive on the laptop at 190 km/h into the trusses on both sides slides along them without sticking. A missed marker is
named and pointed at. R from a stuck car puts it back on the road. story-night-5's scenes, the four guards and the build
pass, and the change note says how each was tried.
