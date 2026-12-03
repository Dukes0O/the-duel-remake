# SAVE-POINTS-RULE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it changes the saved record and needs Claude's review of the design it writes.
**Order:** can start now. It opens `SAVE-POINTS-PLACES`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "there should be more than one save point ... save points at major stops and locations".
At the far end of the map it takes "like 7 minutes to just drive all the way back". After quitting, "You can restart
either from your last saved point ... or you can restart in Tin Town".

## How the game saves today

- The open land is written when an outing ends (`settleOpenWorld`, `src/world/open/open-save.js:147`, called at
  `src/app.js:1596-1602`). Scrap is paid as `world.scrap - atStart.scrap`, the difference between the outing's end
  and its start.
- At the hearth, at dusk or after dark, the day also ends: `bankOpenHearth` (`src/story/ledger-save.js:82`) settles
  the town's work and sets the day to dawn.
- Two things are written at the moment they happen. When Bess leaves on the gas run the day's outing is marked as
  used (`src/app.js:866-876`). When a delivery arrives its result is recorded (`src/app.js:1667`).

## The rule to prove

| What | Rule |
|---|---|
| Found things, scrap, the finished steps of a job | Kept from the save onward. A step and what it paid are written together or not at all |
| Earned once | In the same write, the outing's starting mark (`atStart` and `savedAtStart`) is moved forward to what was just written. Without that, scrap earned before the save point is paid again when the outing ends |
| A job in progress | It stands at its last finished step where the job can be picked up there, and otherwise at its beginning. Nothing gained inside the unfinished part is kept |
| What the game already writes at once | Stays written. A save point never gives it back and never credits it twice |
| The time of day | Kept. A save point does not end the day. The day ends only at the hearth |
| Coming back | The player gets back exactly what the record holds, at the save point or in Tin Town |

## Build, behind a new switch `save-points` (`dev`), with no place in the world and no screen yet

1. **The list.** Search every caller of `settleOpenWorld`, `settleOpenHearth`, `writeStory`, `savePlayers` and
   `spendScrap`. Write every moment at which the game writes the open land or the wallet into a table in a new page
   `docs/SAVE_POINTS.md` (added to `docs/README.md`), the trades in Ratchet among them, with the rule above.
2. **One function** in `src/world/open/open-save.js` that writes at a save point: it calls `settleOpenWorld` alone,
   with the day's seconds as they stand, and returns the new starting marks.
3. **Where the player starts again** joins the record: the save point's id. `OPEN_RECORD_VERSION` rises, with its
   migration and a fixture. A career saved today opens exactly as before, at the hearth in Tin Town.
4. **Four walked sequences**, as tests in `tools/test-save-points.mjs` on careers held in memory only:
   1. Collect a reward, pass a save point, quit, come back and finish the outing. The reward is in the wallet once.
   2. Collect a reward, pass a save point and start again from that save. The reward is still there once, and the
      part of the job after the save point is played again.
   3. Written and skipped until HARM-THROWN-OUT: thrown out, "Start in Tin Town", outside the gate.
   4. Start Bess's gas run, quit before the delivery and come back. The day's outing has been used once and no
      delivery is credited.

No real player's save is read. Stop and ask in `docs/board/questions/SAVE-POINTS-RULE.md` if a write the list
finds cannot be squared with the rule.

**Checks:** `test-save-points`, `test-open-state`, `test-home-ground`, `test-under-the-wall`, `test-mission-board`, `test-open-roam-start`, `test-open-apprentice-run`, `test-burned-camp-rescue`, `test-home-hens`, `test-feature-flags`, `test-preview-launcher`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review of the save design and the record's new shape.
