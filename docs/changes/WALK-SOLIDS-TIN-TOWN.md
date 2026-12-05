# WALK-SOLIDS-TIN-TOWN

- Checked source `e53a5d1fa39d08bed06e91eb276cfbe66b07813c`. All six card suites, four guards, 82 other suites and the build passed. Light the Town finished 10/10 Easy seeds.
- Changed assertions cover F at all Market talks after a real walk, both 0.25 m doorway offsets in both directions, walking-band mesh coverage at the lowered Mall floor, and each shed sign hiding on entry and returning on exit. The old gate fixture settled 0.74 m away and missed Lug.
- Removed the hand-height speech check, occupied Market standing points, quarter-metre jamb rounding and initial imports of the town and Night 2 outlines and Market Day rules. Hands reach at 1.15 m and speech at 1.50 m. Car hulls keep their original geometry.
- Production JS bytes before → after, uncompressed. Entry 2,127,429 → 2,127,623. Entry plus static preloads 7,459,768 → 7,336,176. Preloaded Scablands solids 813,976 → 632,697. The gated data builds the town index when the Scablands job starts.
- Drawn/clear widths in metres. Forge and Bess each 1.400/1.375. Mall front piers 12.700/12.688, east front 10.400/10.371, north gallery entrance 10.400/10.375, gallery hall 6.400/6.375, shoe shop 10.612/10.599, staff room 3.450/3.438, staff tunnel 8.900/8.875, south lorry tunnel 7.800/7.750.
- Wash north front/west/east 7.382/7.375, 5.349/5.313, 5.348/5.313. Wash south front/west/east (unlit) 7.388/7.375, 5.354/5.313, 5.354/5.313. Lit east gaps 3.235/3.203 and 1.239/1.203. Both Pump shelters front 7.383/7.375 and west/east each 5.351/5.313.

## For Claude to review

Check the Market cast and stakes, the Mall tiles lowered 0.50 m with story choices enabled, and Bess’s west jamb. The old jamb held the walker at 0.161 m west for 1.5 s. The exact reported inside stop did not repeat. Moss yielded at 0.183 s and the walker passed him 0.333 s after contact.
## For Claude to run

With a memory save run `open-market-day`, `open-mall-road-toll`, `open-forge-shed`, `tin-town-gate-road`, `story-night-2` and `look-night-1-lamp`. Walk the board, Mall and toll, check F across the wall, and rerun the Bess approach. Run the Windows `test-full-check` junction case. Cloud passed 68 of its 69 cases and lacks `pwsh` for the junction.
