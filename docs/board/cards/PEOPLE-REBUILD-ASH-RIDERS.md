# PEOPLE-REBUILD-ASH-RIDERS

The short board entry controls current state, ownership, dependencies and locks.

**Answer (Claude, 03:08, 6 December 2026): fit the Dusthawk only.** Items 2 and 3 now cover the one car the Ash
Men drive today, the Dusthawk rally car: the rider in its driver's seat with his hands on the wheel, the car with
and without him, at both distances, by day and at night, and one row of the driver getting out to fight on foot.
The bike and the truck in items 2 and 3 were written before anyone traced the cars, and there is no Ash bike or
truck to seat, so leave them out. New Ash vehicles are a design question (which encounters change, and with which
cars), so they went to `ASH-VEHICLES`, for Claude to settle first; this card does not wait for it. The builder's
evidence: `docs/board/questions/PEOPLE-REBUILD-ASH-RIDERS.md` on `codex/people-rebuild-ash-riders`.

## The Ash Men in their cars (Claude, 5 December 2026, from the review of `PEOPLE-REBUILD-ASH-MEN`)

`PEOPLE-REBUILD-ASH-MEN` merged with the three men on foot on 6 December 2026, after its round 3, so this card can
start. Its riders were built but are not drawn: `createMountedAsh`
in `src/world/ash-bodies.js` seats the raider in each occupied Ash bike, buggy and truck, and
`src/world/scablands-scene.js` makes it and adds it to the scene but never calls its `update`. Only
`test-onfoot-figures` calls it, so the suite passes while no car in the game carries a rider.

**Build it in the same Codex session that built the Ash Men** (Kyle, 4 December 2026: one continuing session works
through each line, and leftovers go back to it).

1. Call the riders' `update` from the scene's frame, beside the road riders, with the world job, the player's place
   and the drawn ground shift, so every occupied Ash car the function already finds has its rider. Night 2's crews
   stay with `PEOPLE-REBUILD-NIGHT-2`, as the code already keeps them.
2. Seat each kind of car by its own seat. One offset for every car (today 0.34 m across, 0.17 m ahead, 0.17 m up)
   cannot fit a bike and a truck alike. On a bike he sits on the saddle with his hands on the bars; in a buggy or a
   truck he sits in the driver's seat with his hands on the wheel, and no part of him passes through the body of the
   car.
3. The sheet: each kind of car the Ash Men drive, with its rider, at the distance the player meets it on the road
   and alongside it, by day and at night, each beside today's picture of the same car with no rider. One row of a
   rider leaving his car to fight on foot, so the change from seat to ground can be seen.

4. Before the riders, one fault left from the Ash Men's round 3 (Claude, 6 December 2026). At the lamp, from three-quarters, a
   strip down the side of the smotherer's coat, under the arm on the sack's side, shows a stretched pattern of straight
   tan lines (`docs/board/looks/people-trial/ashcloth.jpg`, "smotherer · Lamp · three-quarters"), and the round's own
   note recorded a dark seam under the same arm in the strike picture. Paint that strip from the photographs so that it
   reads as the coat's grey cloth, in one fit round, and hand back the same lamp picture beside today's.

**Checks:** `test-onfoot-figures`, `test-road-riders`, `test-scablands-scene`, `test-people-bodies`, every older
suite that names what the card changes, the `road-riders` scenario on the laptop, the four guards and `npm run build`;
for item 4, `node tools/test-people-bodies.mjs people/ash-`, the `ash-cloth` stand and `look-night-1-lamp`.

**Builder:** Codex, model Astra (graphics). **Cloud:** no: the seats are fitted by looking at pictures of the running
game.
