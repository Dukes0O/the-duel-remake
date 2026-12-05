# PEOPLE-REBUILD-CREW

Claude picked all nine bodies. Each has three closed parts and one draw per distance, twelve actions and a 1.0000× shoulder seam. The total fell from 16,894,832 to 13,289,660 bytes. One Tusk recovery key differs by 0.0000000596. The crew adds no sound event.
The figures below give rounds/minutes, bytes and left/right hand travel in mm. Near/far triangles are 6,340/1,720 except Odessa at 5,988/1,720 and Dune at 5,770/1,720.

- **Cinder** 8/276 · 1,512,556 · 602/608. Her cheeks are soft in profile and the belt gap is broad. **Rook** 6/209 · 1,414,276 · 653/661. His nose is soft in profile and his hair lies flat behind the ear. **Nell** 6/158 · 1,400,244 · 602/591. Her right glove looks thick from the side.
- **Odessa** 6/145 · 1,441,272 · 602/602. The far belt rag bunches and loose hair merges with her jaw. **Wren** 6/141 · 1,409,868 · 598/588. The goggles merge with her hair. **Jax** 7/115 · 1,395,628 · 665/667. His hip rope looks thin in profile.
- **Tusk** 7/87 · 1,476,088 · 701/701. His beard is broad and the far shoulder plate shallow. **Dune** 6/133 then 1/1 · 1,601,752 · 668/667. Right sleeve RGB 113/109/99 became 98/91/83 beside 90/91/85 on the left. **Vesper** 4/11 then 1/31 including fixture and camera waits · 1,637,976 · 686/663. Her face went from 188/142/120 to 164/112/92 against 179/124/100 in the portrait. Her cheeks are slightly dark and fine lines remain soft.

Pale source backdrop measures 0.015 cm² on Cinder and 0.017 cm² on Dune, zero on the other seven. Clinker’s sunlit coat fell from 160/142/100 to 95/87/78. His seated drape still rounds. Dot’s apron covers the running wedge. Auntie’s coat reads 95/84/70 at the gate and 92/56/46 at the hearth. The Tin Town donor option preserves all 35 draws of the four retained residents. Seven Scablands residents keep the Rook donor.

**Checks.** The released lane at `d0dfe75d6` and repairs at `76a32aaef` covered 203 suites in round one, with Crew and Vesper still red. Round two ran all 165 named, older and affected suites. At `54a6f627a`, Crew passed 74/81, Vesper’s index mismatch exhausted the assertion printer, and the sound inventory lacked 32 open-world aliases. At `50b75eee7`, Crew passed 81/81 and Vesper 21/21, including two byte-identical private builds. At `1902ef073`, integration’s sound fix passed, all 66 remaining affected suites and the Blender fixture passed, and the production build took 1.66 s. All four guards passed. Replay fingerprints matched 306 checks across 34 cases at three frame rates.
**Changed assertions.** The former `front first-hit rays cover photographed arm contact to its outer edge` and `back first-hit rays cover photographed arm contact to its outer edge` expected cloth in the photographed gap. Each fighter now has 48 source probes across both distances and directions plus separate limits for missed cloth and covered studio. These limits can only fall. Vesper’s real 6,340/1,720 replace 4,200/1,780 below unchanged 6,500/1,740 ceilings. Her three-part, byte, aiming waist and raised-arm checks run at both distances. The standing Auntie and welding Odessa assertions follow the installed actors.
**Garment exceptions.** Released → selected misses, at near/far distance are Cinder 0/0 → 247/494, Rook 72/69 → 80/346, Nell 0/0 → 19/133, Odessa 0/0 → 252/412, Dune 0/0 → 66/134 and Jax 0/0 → 51/92. The earlier 2,870/3,114 baseline was a jointed trial. The carved eight actually missed 333/360. Every fitted studio count meets its released bound. Dune’s one extra studio pixel versus the earlier trial is column 591, row 324 of the second sheet. All coordinates are in R2.
**Removed.** The carved crew builder, two Cinder trials and their builders, Odessa’s Vesper stand-in and a redundant Night 1 loop. Both donor recipes and Vesper’s private export still have callers.

## For Claude to review

The nine game sheets are under `docs/board/looks/people-trial/`. Dune and Vesper each have 24 matched rows. Vesper’s two-thread export preserves the R1 vertex attributes and indices exactly. The full photographs, coordinates and receipts are under `.evidence/2026-12-04/PEOPLE-REBUILD-CREW/`, with the second pass in `R2/`. The governing cap decision is `0062fe7b7`.

## For Claude to run

Check all nine together on Performance at the busiest fight view with the GPU free, then check Clinker, Dot and Auntie in the four sun and shade views.
