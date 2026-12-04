# BELT-OFF-PROOF

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: it adds tests and changes no rule.
**Order:** after `BELT-NOTICED-FRIENDS`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. This card finishes what the review of `BELT-NOTICED-FRIENDS` found on 4 December 2026.

`BELT-NOTICED-FRIENDS` merged, and the review found nothing that changes with `belt` off. It found that the tests
do not yet prove that as far as its card asked.

## Build

Tests only. If one of them fails, stop and write what failed in the change note: that is a fault in the game with
the switch off, and Claude decides the cure.

1. **Traders with `belt` off.** With `belt` off and the launcher selected, a visit to each Ratchet shop and to Tin
   Town's forge and wash is not refused, and the meeting is recorded on that first visit.
2. **Guards through the real view.** The belt-off test in `tools/test-open-roam.mjs` calls `stepWallTownNotice`
   with `weaponDrawn` worked out by hand. Run the same walk through the view that `src/arena/modes/world-job.js`
   builds, and assert that each guard's count equals the count with empty hands.
3. **A Sworn guard beside one who is not, for a guard who let the player pass.** The test for item 3 of
   `BELT-NOTICED-FRIENDS` has one guard and no Sworn guard beside him. Add the Sworn guard: paid or answered, he
   still does not count a weapon drawn later.
4. **No walking grid.** `armedRetreat` lets a person step back when there is no grid or the place is outside it.
   Assert that, so it is a choice and not an accident.
5. **A step up or down.** `armedRetreat` also refuses a step that rises or falls more than about a metre, which
   its card did not ask for. Keep it, say why in a comment beside it, and assert one refused step on a slope in
   each town.

**Checks:** `test-under-the-wall`, `test-story-people`, `test-open-doors`, `test-open-roam`, `test-home-ground`. Run these, the four guards once and `npm run build`.
No existing assertion changes. Each new one is listed in the change note.

**For Claude to run:** nothing.

## Claude answers

**4 December 2026, on the unnamed shopkeepers (`docs/board/questions/BELT-OFF-PROOF.md`): your pick is right; keep
the named-person rule.** Only a named person remembers the player between visits. The shopkeepers at Parts, Dough,
Outside and the Family shop have no name, so a first trade with them writes nothing to the save, and this card adds
no record and no save field. Item 1 changes for those four shops: with `belt` off and the launcher selected, the
visit is not refused and the trade completes, with the scrap and the goods moving by the amounts the row shows, and
the save holds nothing new for that shop afterwards. The same rule decides every other place in item 1, Tin Town's
forge and wash included: where the trader is a named person, keep the first-visit assertion on that person's own
record; where not, assert the trade as above. These are not game faults, so do not report them as failures.

