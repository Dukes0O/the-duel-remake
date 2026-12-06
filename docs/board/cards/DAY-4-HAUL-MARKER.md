# DAY-4-HAUL-MARKER

The short board entry controls current state, ownership, dependencies and locks.

**The fault (Claude's hand play of Day 4, 6 December 2026, real keys, memory-only save):** the girder haul's marker
follows the road's points in order and moves on only when the truck comes within 80 m of the point it shows
(`routeIndex` in `src/world/jobs/day-4-outing.js`). Two things go wrong with that rule.

1. **On the way out.** A player who leaves the road and heads for the Boneyard across the flats (the pile can be seen
   from far off, and the off-road speed limit is the only cost) leaves the marker behind: it keeps pointing back at a
   road point the truck never came within 80 m of, so the arrow points away from the pile.
2. **On the way home.** The road's last point lies just inside Tin Town's gate, at (5975, 40). The truck comes within
   80 m of it while still outside the fence, at about (5975, 120), so the marker jumps to the forge yard at (6017, 18)
   and points across the town fence. A player who follows it drives into the fence beside the gate; in the hand play
   the truck hit the fence at about 60 km/h, a girder fell off, and the truck stuck on the fence's west end for a
   minute before it reached the gate.

**The work:** first settle the rule in the change note. The intended rule: the marker shows the next road point ahead
of the truck, measured along the road (the point after the road point nearest the truck), so a truck that cuts across
the flats picks the road up again where it rejoins it; and the road's last point is passed only when the truck is
within that point's own radius (36 m), so the marker leads through the gate before it shows the yard. The pile and the
yard stay the end of the route as today. A dropped girder still takes the marker first.

**Builder:** Codex, model Sol. **Cloud:** yes: the checks need no pictures.

**Checks:** `test-day-4` with two new cases, each seen failing first on today's code: a truck off the road between
two road points gets a marker ahead of it on the road, never behind; and a loaded truck at (5975, 120) heading home
gets the gate's road point, not the yard. The suites that name `day-4-outing.js`, the four guards once and
`npm run build`.

**For Claude to run:** drive the haul by hand once more, out across the flats and home through the gate.
