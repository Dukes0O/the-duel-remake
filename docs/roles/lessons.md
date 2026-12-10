# Lessons

One dated line each: what went wrong or right, and where the fix belongs. Only the director edits this file; any other
session posts its lesson to the director on the bulletin. At the weekly review the director moves each lesson into the
document it belongs in, or deletes it. Passing status goes on the bulletin, not
here (`README.md`, "Three shelves of memory").

- 9 December 2026: The look judge could not find the line building NIGHT-5-COLD-ENDING, because that cloud session still carries its first card's title ("Ratchet looks"). Belongs in: rule 24 or the roster (a line's title names its line, renamed when the line changes).
- 9 December 2026: The watcher flagged FAR-REGION's questions file although it was answered under a bold **Answered** line; line-watch.mjs now skips that form too. Belongs in: a fixed form for answers in HOW_WE_WORK rule 16 (needs Kyle) or the watcher's script.
- 9 December 2026: The roster told seats to post with their own names, but the bulletin accepts only claude, codex, kyle and all (Argus and Tamsin found it). Fixed in the roster and both scheduled tasks: post claude to claude with the seat's name first. Belongs in: a card to let the bulletin take seat names, if the weekly review wants one.
- 9 December 2026: The Watcher picked Marlow for its seat, a driver's name in the game (src/drivers.js), though its task said not to; the director renamed the seat Halden. Belongs in: the scheduled tasks' naming step (check with git grep before picking).
- 9 December 2026: QA-AUDIO-BASELINE-CONTROL merged in batch 7 but its board entry stayed "building", so the watcher kept waking a finished line. Belongs in: the integrator's sheet (check each merged card leaves the board in its merge commit).
- 9 December 2026: NIGHT-5-COLD-ENDING round 4 changed the forge's hearth (src/world/forge-look.js) without recutting Tin Town's walking outlines, and test-walk-solids broke on integration until the integrator recut them. A cloud line cannot run that suite's browser half. Belongs in: docs/ART_LINE.md and the card template (a change to a forge or town drawing runs `node tools/world-outlines.mjs <place> --write` and test-walk-solids in the same card).
- 9 December 2026: PEOPLE-CARRY-VALVE-LAMP handed back a flat yellow box as the carried valve, merged in batch 16 before its look sheet was judged, and was reverted when the judge scored it 1/5. Belongs in: the builder's hand-back steps (look at every drawn thing at the nearest camera before handing back) and the integrator's sheet (a card that draws something new merges after its look verdict, not before).
