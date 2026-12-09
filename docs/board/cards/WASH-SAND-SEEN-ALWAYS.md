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
