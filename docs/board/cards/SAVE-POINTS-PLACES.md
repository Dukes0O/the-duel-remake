# SAVE-POINTS-PLACES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, a shared file, and changes saves.
**Order:** after `SAVE-POINTS-RULE`. It opens `SAVE-POINTS-RETURN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Save points stand at the major stops (Claude's list): Home Ground, Ratchet's gate, each outpost, each camp the
player has found, and the far end of each road. The places are data, one row each, so a new place names its own.

- Arriving at one, on foot or in the car, saves the game once for that arrival. A small notice reads "Saved at"
  and the place's name, and a cue plays. There is no menu.
- The write uses the function of SAVE-POINTS-RULE. After a good write the running outing's starting marks are
  replaced (`job.definition.open.world` and `job.savedOpenAtStart`, read at `src/app.js:1596`), so nothing is paid
  twice at the outing's end.
- No save is made during a fight, or inside a step that the rule of `docs/SAVE_POINTS.md` leaves unfinished.
- The time of day is kept.

**Checks:** `test-save-points`, `test-open-state`, `test-open-roam`, `test-open-roam-start`, `test-home-ground`, `test-under-the-wall`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent save review; drive to two save points and look at the notice.
