# WALK-SOLIDS-TIN-TOWN

The short board entry controls current state, ownership, dependencies and locks.

**Back to Codex, round 2 (4 December 2026).** Claude merged `4759a625c` on a check branch. A separate reviewer found
the cars' solids unchanged, the outline file held to the drawing by `test-walk-solids`, no save or pay code touched
and no assertion loosened. 24 suites and the build's suites passed, and the scenarios `open-forge-shed`,
`open-mall-road-toll`, `story-night-2`, `look-night-1-lamp` and `tin-town-gate-road` passed. It is not merged, for
the first two items below.

1. **Market Day stops at the rider.** The browser scenario `open-market-day` fails on the branch and passes on
   `integration/wasteland`. At the beat `rider` it puts the walker at `MARKET_PLACES.gate` (5977.15, 52.6) and
   presses the use key. The walker ends at (5977.2, 51.9), 0.7 m from that point, and no talk opens ("Timed out
   waiting for optionReady", beat `rider`, mission `market-day/day`). The likely cause is the new `arrived()` in
   `src/world/open/market-day-rule.js`, which now needs a clear hand line to the speaker, while the rider talks
   across the fence. Claude's ruling: **speech needs a clear line of sight at head height (1.5 m), and only the use
   of a thing needs the hand line.** A wall stops a talk. A fence, a counter, a handcart or a bench does not. Every
   standing point a story names (`MARKET_PLACES` and the like) must be free ground for a walker. Add a test in
   `tools/` that walks to each Market Day beat's standing point with the walking grid on and opens its talk, so
   that a cloud run catches this without a browser.
2. **The doorways are too narrow.** Both service sheds have doors drawn 1.4 m wide (`door.width` in
   `src/world/open/content/buildings.js`). The measured boxes leave 0.99 m: at Bess's shed the wall boxes
   `town-walk-5` and `town-walk-27` leave the opening from x 6025.51 to 6026.50, because every quarter-metre cell
   the wall touches is solid. The walker is 0.68 m wide (`radius: .34` in `src/onfoot.js`), so he fits only within
   0.15 m either side of the door's centre line; before this card he had 0.36 m. In Claude's hand walk a walker who
   came straight at the forge door half a metre off its centre stopped against the wall and did not go in. Cut the
   cells at each side of an opening to the drawn edge (a finer step across, or exact spans at the jambs), so that
   the clear width of every doorway a walker can enter is within 0.1 m of the drawn width: both sheds, the Mall's
   entrances, the shop, the staff room and the gallery, and Night 2's shelters if they are affected. List each
   doorway's drawn width and clear width in the change note. Add a test that walks straight through each doorway
   0.25 m either side of its centre.
3. **A stop just inside Bess's door.** From 0.15 m west of the door's centre and 0.42 m south of the south wall,
   walking north at walking pace, the walker stopped 0.1 m inside the wall line for the whole 1.5 seconds of the
   hold, with Moss standing 1.4 m ahead. A second try a few seconds later went in. Find the cause. If it is Moss
   stepping aside, he steps aside within half a second.
4. **What the released game downloads.** `src/world/scablands-solids.js` now imports
   `src/world/tin-town-walk-outlines.js` (about 67 KB) and `src/world/tin-town-walk.js`, which imports Market Day's
   rule and its story content, and `course.js`, `onfoot.js` and `render3d.js` import that file. So all of it loads
   with the game's first chunk, though only play behind `story-choices` reads it. Hand the measured town to the grid
   from the code that already loads the Scablands, as `setWalkingCamp` is handed Night 2's, and do the same for
   `night-2-walk-outlines.js`. Write the first chunk's size before and after in the change note. Build the measured
   town when the Scablands loads, not at the first walking query.
5. **The sign over a shed's door hides the people inside.** This is older than this card and small, and the same
   files are open. From the chase camera inside either shed the FORGE or WASH sign covers the walker and the keeper
   from the knees up (the scenario's own sheet shows it). While the walker is inside a shed, hide its door sign as
   its roof is already hidden.

A cloud cannot run a browser, so list these under "For Claude to run" each round: `open-market-day`,
`open-mall-road-toll`, `open-forge-shed`, `tin-town-gate-road`, `story-night-2`, `look-night-1-lamp`.

What Claude walked by hand on the merge, on foot in the open town with a memory-only player: the forge's doorway let
the walker in; the cot, the back furniture and Odessa stopped him, at a walk and at a sprint; the wash shed let him
in at the second try; the use key opened Moss's service from inside. Not walked yet: the market, the board, the
Mall's entrances, gallery, shop and staff room, the toll with its pole up and down, and the use key from both sides
of a wall (the suites cover that last one). Claude walks those on round 2.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in the town's own tables and the walking list.
**Order:** after `WALK-SOLIDS-NIGHT-2`. It opens `WALK-SOLIDS-HOME-GROUND`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-tin-town` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for Tin Town, the Mall road and every room a person can enter.

- A thing drawn by code, such as the "Closed tonight" sign, is built by the tool and measured.
- Furniture becomes solid, so each room's doorway and floor space pass the doorway proof and the reach check.
- The town's hand-written tables for walkers in `src/world/scablands-solids.js` (`setTown`, `setCamp` and the rest)
  are deleted as each is replaced. The cars' share stays.
- The coverage tests that work at 1.1 m (`tools/test-scablands-solid.mjs:440` and `790`,
  `tools/test-scablands-scene.mjs:181`) move to the walker's band of 0.2 m to 2.0 m.

**Checks:** `test-walk-solids`, `test-scablands-solid`, `test-scablands-scene`, `test-open-doors`, `test-open-market-day`, `test-story-people`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Tin Town, the Mall and each room.

## Claude answers

**4 December 2026, round 1 reviewed.** Not merged: Market Day's rider cannot be spoken to, and the doorways are 0.99 m clear where they are drawn 1.4 m. The five items are in the note at the head of this card.
