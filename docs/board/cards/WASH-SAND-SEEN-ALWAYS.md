# WASH-SAND-SEEN-ALWAYS

The short board entry controls current state, ownership, dependencies and locks.

Left by NIGHT-1-WASH-LOOK (merged 8 December 2026). Two places where the ground drives differently from how it looks:

1. **The Wash's soft sand bogs a car in every mode but is drawn only in Night 1.** `riverSoftAt` in
   `src/world/scablands-regions.js` makes the bed soft within 75 m of the Wash crossing wherever the open Scablands is
   driven, and `src/world/night-1-wash.js` is shown only while Night 1 runs.
2. **A strip beside the road looks like road and bogs a car.** The drawn road reaches about 16.8 m each side of its
   middle line and the firm road in the rule about 14 m, so up to 2.8 m of what the player sees as the road's edge
   drives as the bed.

**Settled (Claude, 8 December 2026).** The ground is drawn as it drives. The Wash's sand, ruts and wreck are drawn
whenever the open Scablands is drawn, not only in Night 1 (Night 1's top line and speed warning stay Night 1's). The
firm road in the rule reaches the drawn road's edge, so nothing that looks like road bogs a car. No other number in
the Wash's rule changes; Night 1's risk tuning (`NIGHT_1_ROAD_RISK`) is checked again after the road change.

**Checks:** the four guards, `test-night-1`, `test-night-1-easy`, `test-scablands-scene`, every suite naming
`scablands-regions.js` or `night-1-wash.js`, the `night-1-look` scene, a picture of the Wash from the road outside
Night 1, and the build. A hand drive of the road's edge at the Wash goes on `CLAUDE-HAND-DRIVES`.

## Claude answers

**How it is built (Claude, cloud session for Codex, 9 December 2026), settled before code.**

- **The firm road.** The road net gains a second question, `firm(x, z)`: a road out to `ROAD_FIRM_HALF_WIDTH`, which is
  the graded half width (14 m) times the drawn ribbon's reach (1.2), so 16.8 m. The ribbon in
  `src/world/scablands-draw.js` reads the same reach from `src/world/scablands-road.js`, so the two cannot drift apart.
  Only the drive rule (`scablandsDriveAt`) asks it. The graded 14 m stays for everything else that means "the road":
  where things stand clear of it, which road a job or sign means, the surface flag, and the check that a car at top
  speed holds the road inside 14 m.
- **Over a deck the graded road stands (found while building).** Where a road crosses the gorge on the Girder Bridge or
  the Pipe the ribbon narrows to the deck's slab (7.5 m and 4.2 m each side), so there the drawn edge lies inside the
  graded road. A firm road of 16.8 m reached a cold-mist patch on the bed under the Girder Bridge, 16 m from the road's
  line (`test-everburn-job1`). So the firm road is `firmRoadAt` in `src/world/scablands-regions.js`: the graded road,
  and beyond it out to the drawn edge only where the ribbon is wider than the graded road. The ribbon's narrowing moved
  from `scablands-draw.js` to the same file (`roadDrawnShare`), unchanged, so the picture and the rule read one sum. At
  a deck nothing changes from before.
- **Scattered things stay where they are.** Measured before deciding: if the stones, scrub and lone boulders asked the
  firm road, 949 of the 17,946 small things near the roads would go or change and 2 of the 1,428 lone boulders (which
  are solid) would go. That is a change to every road's edge that this card does not ask for, so they ask
  `scablandsScatterRegionAt`, the same ground with the road at its graded width. With it, none change.
- **The Wash's sand everywhere.** The Scablands scene makes the Wash drawing on its first frame in every mode, from
  the same `washDanger` Night 1 carries (now exported as `NIGHT_1_WASH_DANGER`), so the ruts, the wreck and the flow
  are the reviewed ones. Its radius is `riverSoftAt`'s own, now named `WASH_SOFT_RADIUS` (75 m, the same number as
  `NIGHT_1_ROAD_RISK.wash.sandRadius`). Its edge by the road follows the firm road, so no sand is drawn on ground that
  drives firm. The ruts still start 14.5 m from the road's middle, under the ribbon's worn edge, as before. Night 1's
  top line and speed warning are untouched.
- **Checks** as the card names them. The picture outside Night 1 is a free drive in the Scablands with no job, from
  the road 150 m and 100 m from the sand's middle, before (`origin/integration/wasteland`) and after, on a look sheet
  in `docs/board/looks/wash-sand-seen-always/`. The Scablands is not one of the scenes `test-world-composition`
  signs, so no world signature is expected to move; the guard runs to confirm it.

## Claude answers, 8 December 2026 (the two stops of round 1)

1. **The Salt-pan rams count in `tools/test-everburn-job1.mjs`, 6 to 7: re-record it.** The card deliberately widens
   the firm road to the drawn edge, the scripted drive spends 110 more ticks on it at the Salt Road join, and every
   other assertion on that drive holds. That is a pinned count a deliberate change moves (rule 18), not a test made
   weaker. Change the 6 to 7 with a one-line reason beside it. If the builder's permission check refuses the edit
   again, the integration session makes it at the merge. `RETIRED-EVERBURN-REMOVE` deletes this suite soon in any case.
2. **Night 1's Boneyard road: tune the sheet, keep the wider firm road and keep the bound.** The road must drive the way
   it looks, so the graded road does not come back as the firm road on the Boneyard approach. Tune the sliding sheet's
   timing or range in `NIGHT_1_ROAD_RISK.boneyard` until the careful driver is costed in at most 2 of 10 drives again,
   while the plain driver is still costed in at least 8 of 10 (10 of 10 today). Measure all ten seeds before and after,
   put both counts in the change note, and run `test-night-1`, `test-night-1-easy` and the `night-1-look` scene again.
