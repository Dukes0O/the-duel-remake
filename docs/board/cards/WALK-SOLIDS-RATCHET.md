# WALK-SOLIDS-RATCHET

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 22:16 (Claude): `WALK-SOLIDS-HOME-GROUND` merged after two rounds (pull request 191 at
`1d01d2093`), so this card can start, in the session that built it.** Use what it built:
`tools/home-walk-checks.mjs`, the ring walk of `tools/home-fence-ring-check.mjs`, and
`tools/walk-low-headroom-check.mjs`. Its two independent reviews left these for this card, which holds the same
lock. Each needs a node test seen failing first, or one sentence in the change note saying why nothing changes:
1. `nearestFreeWalkPoint` in `src/world/scablands-solids.js` still uses a body 2.0 m tall for a walk-cell, while
   `pushOutOfSolids` is back at 2.5 m. Say whether the two are meant to differ.
2. `installHomeWalking` does nothing when `story-choices` is off. Say whether Home Ground can be walked with that
   switch off, and if it can, put its walking solids behind `home-ground` alone.
3. A person on foot at Home Ground against the parked excavator and the flatbed: the change note says vehicle
   hulls left Home's walking queries. Show in a test that he is still stopped by each.
4. The moving grid is rebuilt every tick while the player hammers, because `movingKey` uses the progress at full
   precision. Round the key to the steps at which the solids change, and measure the tick before and after.
5. Doorway checks run only at stage 4. Run them at every stage that has a doorway.
6. The filter tap's box exists only at stage 4, while the tap is drawn whenever the pipe is at step 6.
7. The time to put Home Ground's walking solids together (2.864 ms on the laptop) is only a sentence. Put a bound
   on it in a test, with room for a slower machine.
8. A cellar dug with another building in the arm's way: the arm must stop. The round 2 test proves it for a panel.
9. The change note speaks of a "0.20 m eave lift" and no code has that name. Say in this card's note what it is.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in Ratchet's own ground and the walking list.
**Order:** after `WALK-SOLIDS-HOME-GROUND`. It opens `WALK-SOLIDS-SITES`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-ratchet` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for Ratchet. Ladders and climbs keep working (`wallTownClimb` in
`src/world/open/wall-town-ground.js:272`). The reach check lists every post it cannot reach. Do not move the posts
that WALL-PEOPLE-POSTS is deciding: list them in the change note for that card.

**Checks:** `test-walk-solids`, `test-under-the-wall`, `test-home-ground`, `test-town-store`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Ratchet by day and on the creep.
