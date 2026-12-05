# WALL-PEOPLE-POSTS

The short board entry controls current state, ownership, dependencies and locks.

**01:38, 5 December 2026 (Claude): what `WALK-SOLIDS-RATCHET` found, now that Ratchet is solid (pull request 208).**
Its builder asked whether to move people or rebuild rooms round them. **Claude's answer: the people move.** A
stallholder stands behind the counter at a place a walker's body fits, and a sleeper gets a bed that can be
reached. No room or fitting is rebuilt for a post. The reach check from the outer gate
(`tools/ratchet-reach-check.mjs`) lists 84 exact stands it cannot reach, of which 51 have a usable approach. This
card settles the rest:
- **No approach at all:** the six market stallholders (their posts are inside the counters) and 27 sleeping
  places inside closed homes: Rattlings 1 to 5, mothers 1 to 3, workers 1 to 8, the back guard, Spanner, Tappet,
  Bonnet Bill and Lug.
- **Speech works but the stand is missed:** Ma and workers 1 and 3; Chain and the relief at the hut; Bonnet Bill
  and stallholder 6 at the band; the stores and lamp guards at (14, 18); the three-lamp patrol at (-28.8, 29),
  (13.2, 29), (15.2, 18) and (54.2, 20).
- **Already moved by that card, so check them against your own list:** the shop points of `parts` and `dough`
  (z -9 to -10 in `src/world/open/content/wall-town-trade.js`; the stallholders themselves are still at -9), the
  lamp guards' patrol points (`wall-town-notice-rule.js`) and the guards' escort route
  (`wall-town-people-rule.js`).

When a post moves, the expected list in the reach check gets shorter in the same change.

**A check of this card that fails today:** the browser scenario `look-wall-town-people` times out on a screenshot on
integration, before and after the solids merged (run alone on the laptop, 5 December, 01:20). Find why and cure it
in this card, since it is this card's own check.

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

**4 December 2026, left by the merge of WALL-FIRST-VISIT and WALL-WAY-IN-LOOK.** Both are in the game behind
`under-the-wall`. The suites, the build, the browser pictures and an independent save review passed; nobody has
played them by hand yet.

- **Hand play owed by Claude, before the switch is turned on for anyone:** slices 1 and 2 from the eggs and the
  gate through selling, the Works, the Stores, an ask, a bell and the escape; the walk from Chain to the bell post
  by day and at dusk for the art verdict; Chain at his post.
- **The drawn chain and the solid differ in height at the posts.** The drawing follows the rising banks (the chain
  hangs 1.16 m above the ground at each post), and the solid is one box 1.12 m tall from the ground at the middle,
  so the drawn ends sit 0.42 m (hut side) and 0.53 m (far side) above the solid's top. A walker cannot climb it, so
  nothing is wrong in play; look at it during the walk and raise the solid only if a car or a thrown thing passes
  over a chain that looks shut.
- **Left by the save review, none of them damage to a save:**
  - A save made in the middle of the dark creep under the older code shows Finch's line about the grating again on
    every load until the player goes down the drain.
  - While `notice.caught` is set, a tag that is not brought back is not counted as missed. The review did not
    find where `caught` is cleared; if it stays set for the rest of a visit, a tag bought again later in that
    visit could be kept without the mark. Trace it together with the two tag decisions above.
  - The chain's solid is rebuilt the moment dusk falls or the bell starts. A walker standing in the 1 m gap at that
    moment may be inside the new solid. Try it by hand at dusk.
  - The ransom puts the car back with the road-snapping placement, so "at his home gate" is near, not exact. The
    review did not check a wrecked car or one already at home.
  - Two checks cover less than before: the escort is now tested only by day, and one assertion now forbids only
    talk requests that start with `ratchet/` (the gate's solid request made the wider form untrue).
