# GAS-RUN-OFFER: a new save is offered the gas run by banking Night 2

Status: ready to merge

Card `docs/board/cards/GAS-RUN-OFFER.md`. The director settled the moment on 9 December 2026: Night 2 banked, where Cinder says Big Bess goes for gas at first light.

**Changed:** `gasRunAvailable` (`src/story/story-controller.js`) now needs the `scablands-runs` switch and the Hidden Road gate, and then either Night 2 banked in the save (`night2Banked(savedLedger(profile))`) or all six Everburn jobs marked (an older save keeps its offer). The `run` and `battle` writers in `src/story/ember-save.js` no longer refuse a save without the six marks, because the offer already decides whether a run may start; without this an arrived run would have counted for no new save. Nothing in a save is renamed, moved or removed, and no mark is added to a new save beyond the feud and run count a run itself writes.

**Released game:** `scablands-runs` is `dev`, so no released player sees a change.

**New suite:** `tools/test-gas-run-offer.mjs` (21 checks, memory-only profiles): new save not offered with no ledger or with Night 2 only begun, offered once banked, still behind its switch and the gate; older save offered with six marks, not with five, none or the note only; a run and a battle ending count for a new save (feud and run count move, no job mark written) and for an older save as before.

**Changed assertions (rule 18):** none removed. See the end of this note for the checks.

**Left:** the offer reaches the open land's own exits (`routineRoads` in `src/app.js` already waited for Night 2 banked); nothing was driven by hand here.
