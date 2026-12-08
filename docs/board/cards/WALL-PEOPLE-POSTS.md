# WALL-PEOPLE-POSTS

The short board entry controls current state, ownership, dependencies and locks.

**8 December 2026 (Claude, cloud session, branch `cloud/WALL-PEOPLE-POSTS`): the card is built.** The short change note
is `docs/changes/WALL-PEOPLE-POSTS.md`; this is the full record of each post.

**Decisions, and why.** Claude made each choice that Claude's ruling of 5 December (below) points to, and nothing here
waits for Kyle.
- **The stallholders stand in front of their counters, not behind them.** Behind each counter there is only half a metre
  before the back of the stall row, too narrow for a walker's body, and under the ruling no fitting is rebuilt. Each
  stallholder stands on the street side at the middle of his or her own counter, facing the street.
- **Homes 1 to 3 and 6 to 10 are closed shells, so their people sleep outside them,** on the street side, two beds each
  side of the roof ladder, 2 m apart. The Rattlings sleep in their own den.
- **For the long searches Claude chose corners on the way, as the card prefers, not a bigger search allowance.**
- **Two faults outside the card's list are fixed here,** because without the first nobody in Ratchet could be seen in
  the card's pictures, and with the second a guard walked through a lean-to at night. Since 5 December the stores guard
  and the lamp guard have been on the cast list by name, so that nobody can hurt them, with no body given to either.
  From then on the game drew nobody in Ratchet while either guard was among the twelve nearest people (the pictures
  taken on integration before this change show an empty street). Each guard now wears the Road Rat body named in his
  row, as a listed stand-in until he has a body of his own (that body is on PEOPLE-REBUILD-OWN-BODIES), and
  `test-story-people` now checks every Ratchet row with a cast entry. No new role stands on an old shared figure: both
  guards wore this body before. The guards also walked their night round straight through the first lean-to in the Rats'
  Nest; they now pass east of it.

**Where each person now stands** (metres from the Nest centre; "home 6 + 2.6" means 2.6 m east of the middle of home 6,
at z -24.4, on the street side):
- **Chain:** sleeps at (-32.8, 36.45) along the south wall of his hut, facing in (was (-35, 35), beyond the road
  hatch's inside sill ramp, where he stalled on his way in from the door). His dusk post on the hut floor is unchanged;
  the reach check now measures it on the floor.
- **Ma Clutch:** cooks at (164, -16.9) beside the table that covers her old spot (164, -18), and sleeps at (162, -24) in
  the Flat Tyre (was in that table).
- **Spanner, Tappet, Bonnet Bill, Lug and the back guard:** sleep at the first bed (home - 4.6) of homes 6, 7, 8, 9 and
  10 (were inside the closed homes at z -28). **Bonnet Bill** stands by the band at (157, -13.5) (was -13).
- **Rattlings 1 to 5:** sit at dusk on the doorstep of homes 6 to 10 (home - 2.6) and sleep in their den, 3.6 m up, at
  (56 to 62, -41) (were inside homes 6 to 10).
- **Workers 1 to 7:** inspect beside a buggy on the line, never inside its frame: (124.6, -60), (130, -60), (134.6,
  -60), (144, -60), (123, -55), (130, -55), (137, -55). **Workers 1 to 5** sleep at the third bed (home + 2.6) of homes
  6 to 10, **workers 6 to 8** at the fourth bed (home + 4.6) of homes 9, 7 and 8.
- **Stallholders 1 to 6:** stand at x 84.5, 89, 95.5, 107, 115 and 123, z -10.5, facing the street (were inside the
  counters at z -9). **Stallholder 6** drinks at bar seat 18 (seat 17 lies in a table). **Stallholders 1 to 5** sleep at
  the second bed (home - 2.6) of homes 6 to 10, **stallholder 6** at the fourth bed of home 6.
- **Mothers 1 to 3:** sit at dusk and sleep at (-44.6, -61.4), (-28.6, -61.4) and (-12.6, -61.4), beside the ladders of
  homes 1 to 3 (were inside at z -65).
- **The back guard** drinks at bar seat 19: seat 20 is worker 1's place by the band.
- **The stores and lamp guards' night round** goes from (11, 18) by (11.5, -4), (16, -6) and (16, -15) to (32, -16) and
  back the same way (was straight from (11, 18) to (14, -16)). The way is as long as before, so the guards keep to the
  round's times, and the lamp guard, a step to the side at three lamps, keeps off the Nest's bank.
- **Every post with no height of its own** stands on the floor that a walker on the ground there steps onto (Chain's hut
  floor sits a step above the bank under it), and the reach check measures each person where the game draws him. Every
  person's post now passes the reach check from the outer gate, so no person is left on its list of expected misses.

**How people get there.** The route search checks only the lines of a 2 m grid, and the doors of the wash-house, Chain's
hut and the counting house fall between them; it checks the Stores yard's one gate only after many failed tries. A
resident leaving a room or the Stores yard now makes for its door or gate first, and one bound for a room or the yard
makes for its door or gate before going in. Between the gate side and the town a walker follows seven corners round the
sunken Rats' Nest, past its drain pit and two lean-tos: (-30, 29), (10.5, 29), (11, 18), (11.5, -4), (17, -6), (17,
-15), (32, -16). No room was rebuilt.

**People at their post 120 s after each change of the part of day** (the full cast walked for 120 s in Node, on
integration just before this card, then now): dark to dawn 23, then 34; dawn to day 40, then 40; day to dusk 23, then
36; dusk to dark 39, then 39; dusk to day 22, then 32. The raised counts are in `tools/test-open-routines.mjs`, with the
reason in its comment (rule 18). In each step the search still runs at most twice and checks at most 200 grid points.

**The `look-wall-town-people` timeout, found and cured.** After 2951e467a (night check of 6 December) the scenario
passed, but only because, with the guards' fault above, the game drew nobody in Ratchet in any picture. With the people
drawn again it timed out at its Rows picture by dusk, every time. Claude recorded the browser's work and found why: on
the first frame with bodies the page had not drawn before, the game built their shaders, and the cloud browser, which
has no graphics card, drew nothing for 19 s while it did so; a screenshot may take only 20 s. The scenario now takes
each picture once every people drawing has built its figures, the town has stepped twice and two frames have been drawn.
No assertion changed. It passes with all 30 pictures, WALL-KEPT-LOOK's close pictures included.

**Pictures.** Claude looked at each moved person in the browser as the player sees them: the stalls by day, Ma at the
bar, the band at dusk, the Rows asleep from the street and from above, the Rattlings' den, mother 2 at dusk and by
night, and Chain's hut at dusk and by night. Mother 2 sits behind a hanging blanket when seen from the street.

**What passed:** on this branch with integration merged in (at 005c06190): the four guards (`core`, `test-replays`,
`test-combat-replays`, `test-world-composition`); the card's own `test-open-routines` and `test-under-the-wall`, whose
reach check from the outer gate passes for every post; every older suite that names a changed file (`test-story-people`,
`test-open-roam`, `test-open-roam-start`, `test-wall-room-dress`, `test-site-reach`, `test-home-ground`, `test-night-5`,
`test-night-5-last`, `test-open-state`, `test-open-threads`, `test-open-missions`, `test-open-ash-wagon`,
`test-open-dog-came-back`, `test-open-long-haul`, `test-open-mall-road-toll`, `test-open-night-mail`,
`test-open-rolling-roadblock`, `test-open-salt-mile`, `test-open-somebody-elses-flag`, `test-open-the-beacon` and
`test-browser-scenarios`) and `test-people-whole`, 28 suites in all with none failed; `npm run build`; and the
`look-wall-town-people` scenario (30 pictures). `test-people-whole` is the new check of every body a player can meet;
the guards' Road Rat body is already on its list with PEOPLE-REBUILD-OWN-BODIES. Since 5156489d6 integration's copy also
checks that at most 56 people stand on the old figures; the two guard rows make 58, and the laptop session raises that
number at the merge. No solid, room or fitting moved, so no world signature changed. No frame check was run.

**Left for the laptop:**
- **Chain and the relief guard cannot walk between the gate yard and the hut.** The route search plans at the yard's
  height, and the hut's ramp meets a bank face too steep to climb. The game draws each of them at his post when the
  player first sees him or waits, so the gate and the hut work, but a player who watches at the change to dusk sees
  Chain stop below the bank. A card: a way up the bank that the search can find.
- **Still walking at 120 s:** Lug, the lamp guard and two outside traders on the corners (a longer trace shows them
  arriving at about 210 s); Sump, going to and from the House of Doors up on the ledge; Rattling 1, who is up on the
  rooftop planks when dusk comes, and no walker in the town climbs down a ladder.
- **Crowds at doors:** the mothers at the wash-house and the drinkers at the Flat Tyre crowd at the door, and some
  arrive late; the back guard, a broad figure, can stall off-centre in the Flat Tyre's street door at the change from
  dusk to day.
- **Searches:** Claude counted 756 searches in the whole cast's 120 s after dusk turns to day (205 before this card),
  every step within its allowance.
- **A short pause when new people first come into view:** the game builds the drawing for each new mix of bodies on the
  first frame that shows them, and the cloud browser drew nothing for 19 s meanwhile. The laptop's graphics card builds
  it far faster, but a player may see a short stop on first walking into the Rows by dusk. Worth a look during the hand
  walk.
- **Seen in passing, from before this card:** in the egg-sale picture at the Flat Tyre the player lies face down on the
  floor beside Ma Clutch, in the picture taken on integration before this card too.
- **Hand walks owed by Claude** (unchanged from the notes below): slices 1 and 2, Chain at his post, the chain's solid
  height, the dusk gap and the ransom. Claude left the two tag decisions and the old save mark untouched, because Kyle
  asks for an independent review of any change that touches a save.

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
