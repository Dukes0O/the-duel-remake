# BELT-OFF-PROOF
Checked code at `606887fe9ea42c24f7afe9fa523eb34e1e1db3dc` with memory saves and Node 22 for the suites. Earlier passes carry forward because only test fixtures and docs changed.
Passed `core` (804), `test-replays` (306), `test-combat-replays` (12), `test-world-composition` (65) and `npm run build`.
Passed `test-story-people`, `test-open-doors`, `test-open-roam`, `test-home-ground`, `test-open-market-day`, `test-open-roam-start`, `test-open-routines`, `test-world-job-mode`, `test-open-shared` and `test-open-state`.
`test-under-the-wall` failed four new assertions. All seven shops opened and traded with the belt off. Parts, Dough, Outside and Family recorded no customer memory.
**Changed assertions.** No existing assertions changed. Added first-meeting checks for Ratchet shops and the Tin Town forge and wash, plus the three guards' counts through the world-job view with a drawn-weapon control.
Added the paired guard checks after a bribe or correct answer, retreat checks without grid coverage, and slope refusals uphill in Ratchet and downhill in Tin Town. The retreat comment explains the on-foot grade limit.
**Removed.** None.

## For Claude to review
Resolve the [unnamed shopkeepers' memory question](../board/questions/BELT-OFF-PROOF.md). The mixed-group test uses a Works guard fixture because the live guards all belong to Sump.

## For Claude to run
No additional checks are assigned by the card. Cloud verification used Node and the production build.
