# WALL-PEOPLE-POSTS

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (a decision for each post, then a small change to the town's content). From WALL-PEOPLE-STEPS, merged on
2 December 2026 (pull request 147). Behind `under-the-wall` (`dev`).

With the full cast stepped in Node for 120 seconds through each change of the part of day, 48 walks to a post
ended short of it. Codex searched each one again with no limit, from where the person stopped, on the fixed walls
only. The table below is Codex's audit, word for word: 37 have a way (seven of them only with more search than
`ROUTINE_ROUTE_RULE` allows, marked with a dagger), and eleven have none: the wash-house doorway does not line up
with the search's 2 m grid, and eight posts stand inside a solid.

**What Claude decides, post by post:** move the post to clear ground beside the thing it belongs to, open the way
(a doorway widened to the grid, a door that stands open at that hour), or accept that the person stands where he or
she stops. Then the change is made in `src/world/open/content/wall-town-people.js` and the town's ground, with the
count of people who reach a post in `tools/test-open-routines.mjs` raised to the new number. For the seven that
need more search than the rule allows, prefer a waypoint on the way (a post at the corner) to a bigger budget: the
budget is what keeps a step short.

A look at the town at each change of the part of day, in the browser, comes first: the audit ran every scheduled
resident at once, and the game draws the twelve nearest.

## Codex's audit

| Ratchet’s 48 misses at their reported positions | Uncapped search result and sufficient budget (cells / collision samples, † exceeds the current total cap) |
| --- | --- |
| Dark → dawn<br>Day → dusk<br>Dusk → dark | **Dark → dawn.** `chain` → gate (0 / 22) · `spanner` → counting-house (49 / 2,390) · `tappet` → tappet-office (32 / 2,145) · `bonnet-bill` → flat-tyre (0 / 33) · `lug` → gate-yard (681 / 25,069†) · `sump` → sump-shack (74 / 6,662†) · `rattling-5` → rattlings-den (10 / 657) · `ratchet-worker-1` → buggy-line (37 / 2,388) · `ratchet-worker-2` → buggy-line (42 / 1,841) · `ratchet-worker-3` → buggy-line (44 / 2,114) · `ratchet-worker-4` → buggy-line (49 / 2,790†) · `ratchet-worker-5` → buggy-line (34 / 1,773) · `ratchet-worker-6` → buggy-line (37 / 2,135) · `ratchet-worker-7` → buggy-line (40 / 1,746) · `ratchet-worker-8` → tyre-shop (36 / 1,177) · `ratchet-stallholder-1` → market (39 / 2,004) · `ratchet-stallholder-2` → market (35 / 1,768) · `ratchet-stallholder-3` → market (31 / 1,551) · `ratchet-stallholder-4` → market (27 / 1,321) · `ratchet-stallholder-5` → market (23 / 1,112) · `ratchet-stallholder-6` → market (20 / 1,225) · `ratchet-trader-1` → market (15 / 924) · `ratchet-trader-2` → market (23 / 1,488) · `ratchet-trader-3` → market (27 / 1,847) · `ratchet-back-guard` → back-door (0 / 275) · `ratchet-stores-guard` → stores-gate (29 / 1,752) · `ratchet-lamp-guard` → gate-yard (67 / 8,705†)<br>**No route on the current grid.** `ratchet-mother-1` → wash-house (south wall at the wash-house door jambs. The opening is clear at x=50 m and the 2 m route grid misses the opening) · `ratchet-mother-2` → wash-house (south wall at the wash-house door jambs. The opening is clear at x=50 m and the 2 m route grid misses the opening) · `ratchet-mother-3` → wash-house (south wall at the wash-house door jambs. The opening is clear at x=50 m and the 2 m route grid misses the opening)<br><br>**Day → dusk.** `chain` → chain-hut (0 / 10) · `spanner` → flat-tyre (98 / 7,898†) · `tappet` → flat-tyre (38 / 2,081) · `lug` → flat-tyre (72 / 6,547†) · `ratchet-worker-2` → band (0 / 13) · `ratchet-worker-4` → flat-tyre (63 / 2,932†) · `ratchet-worker-8` → flat-tyre (58 / 1,681) · `ratchet-stallholder-6` → flat-tyre (0 / 4) · `ratchet-back-guard` → flat-tyre (0 / 4)<br>**No route on the current grid.** `sump` → house-of-doors (target intersects `ratchet/ledge-rock-east`) · `rattling-2` → home-7 (target intersects `ratchet/home-7`) · `rattling-3` → home-8 (target intersects `ratchet/home-8`) · `rattling-4` → home-9 (target intersects `ratchet/home-9`) · `rattling-5` → home-10 (target intersects `ratchet/home-10`) · `ratchet-mother-1` → home-1 (target intersects `ratchet/home-1`) · `ratchet-mother-2` → home-2 (target intersects `ratchet/home-2`) · `ratchet-mother-3` → home-3 (target intersects `ratchet/home-3`)<br><br>**Dusk → dark.** `ratchet-relief-guard` → chain-hut (0 / 10) |

**Checks:** `test-open-routines` with the raised arrival counts, `test-under-the-wall`, the `look-wall-town-people`
scenario, the four guards if a solid moves (the town is in no world signature with the switch off: prove it), rule
23's small set.

**3 December 2026, from Claude's hand play of slices 1 and 2.** Chain's gate post comes first: it decides whether a
player can get into Ratchet at all. On the second visit by day Chain stood 40 m west of `guard-gate`, out on the open
ground below the cutting (`task: walk`, never arriving), and stayed there for minutes. Pressing F at the gate opened
his talk and closed it at once with "We can talk when you come back." Moved to his post by hand, he stood and the gate
worked. The player's car was parked outside the cutting when he was first seen out there, so the car did not block
him. The rest of the way in is WALL-FIRST-VISIT (Sol) and WALL-WAY-IN-LOOK (Astra).

**4 December 2026, left by the save review of WALL-TAG-CAUGHT (merged).** Two things for Claude to decide in
Ratchet; neither damages a save.

- **A missed tag is never forgiven.** `tagMissed` is only ever set, never cleared, and it keeps the Chain's ask
  from becoming ready for good. That holds for a player who truly walked off with a borrowed tag, and also for a
  save made under the old fault (caught with a borrowed tag), which the fix does not repair. Decide whether Chain
  forgives a missed tag (for example after a number of tags brought back) and whether a save marked under the old
  fault is cleared. Clearing a mark in a saved record is a change to saved progress and needs its own review.
- **A new tag after a way out of the pen.** The gate offers a tag whenever he has none and is not in the pen. The
  review did not check whether the tunnel and the fireworks put him outside the town. If either leaves him inside
  by day, he can borrow a second tag on the same visit. Measure where each way out puts him before deciding.
