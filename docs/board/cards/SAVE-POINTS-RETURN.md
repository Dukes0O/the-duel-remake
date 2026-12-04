# SAVE-POINTS-RETURN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits shared screen files and changes where a career opens.
**Order:** after `SAVE-POINTS-PLACES`. It opens `HARM-THROWN-OUT` and `SAVE-POINTS-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: restarting in Tin Town "gives the player the option of effectively teleporting back to Tin
Town".

A player whose last save was at a save point is offered two choices on entering the open land: "Carry on from" and
the place's name, or "Start in Tin Town". Both give back the same record. Only the place differs, and the car
comes too. One function starts the open land again from the last save; HARM-MISSION-FAILED calls it. A career
whose last save was at the hearth opens as it does today, with no question.

**Checks:** `test-save-points`, `test-open-state`, `test-open-roam-start`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent save review; SAVE-POINTS-PLAY.

## Return rules

The yard asks where to start when the same player's latest durable save has an available stop. Both choices
load that record. The chosen outing vehicle goes with the player. A missing or unavailable stop uses the
usual Tin Town arrival. Starting at a saved point counts as the same visit until the player leaves it.
Restart from the last save skips the yard choice and any settlement of unfinished work. A hearth bank and
Bess's road keep their explicit exits. The return prompt uses the existing ledger choice cue.
