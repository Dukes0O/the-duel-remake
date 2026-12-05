# HARM-THROWN-OUT

The short board entry controls current state, ownership, dependencies and locks.

**13:38, 5 December 2026 (Claude): `HARM-MISSION-FAILED` is merged and closed.** Its review left one small thing
for this card's first hand-over, in the same session. The restart after a failed mission has no test for these
kinds of job: with `save-points` off, Night 2, a gas run, a town job, an Ember job and open roaming; with
`save-points` on, the Town Drive and an Ember job. Add one test of each to `tools/test-open-state.mjs` or
`tools/test-town-hooks.mjs`, beside the ones round 2 wrote: where the player stands, and that nothing from the
failed run is kept.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it adds to the saved record and depends on a design Claude has yet to write.
**Order:** after `HARM-EXILE-DESIGN` and `SAVE-POINTS-RETURN`. It opens `HARM-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4d. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Build what HARM-EXILE-DESIGN writes into `docs/ON_FOOT.md`. The parts already fixed by the plan: the second
killing of one of your own shuts Tin Town's gate to the player; the player saves and ends the day at a camp outside
the gate; "Start in Tin Town" puts a player who has been thrown out outside the gate; the amends can be completed
from outside; being thrown out is part of the open land's one record. The third walked sequence of
SAVE-POINTS-RULE becomes a test here.

**Checks:** `test-open-state`, `test-story-people`, `test-save-points`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review of the saved record; HARM-PLAY.
