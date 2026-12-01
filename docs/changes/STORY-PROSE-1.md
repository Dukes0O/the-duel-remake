# STORY-PROSE-1: Nights 1 and 2 in plain, direct prose

Words only, to Kyle's standard of 1 December 2026 (`docs/board/decisions.md`, "Kyle played Night 1"). Every fact, choice and consequence is kept.
**Files:** `src/story/scenes/night-1.js` (all lines; the three roads gain a one-line `detail` saying what each means in play), `src/world/jobs/night-1.js` (step texts, who-you-met lines), `src/world/jobs/night-1-rule.js` and Night 1's lines in `src/world/world-hud.js` (drive callouts), `src/story/mission-board.js` (each note gains a full prose `text`, read in place of `what`; `what` stays the one sentence on the paper note; fields shortened; danger 1 reads "Low danger", not "Quiet"), `src/world/open/mission-board-view.js` (LOW), `src/story/scenes/night-2.js`, `src/world/jobs/night-2.js`, `src/story/ember-lines.js` (Hollis's note), `src/story/ledger-ui.js` (the "What people remember" page and mark lines).
**Before and after:**
- "Every bump and every knock costs the fire some heat" → "The embers lose heat the longer you take and the bumpier the road."
- "Can the pot be fed?" → "How do I keep the fire hot on the way?"
- "The fast road gets me seen ... past somebody with a cold oven." → "If I take the fast road, I'll be seen. If I take the slow road, I can stay hidden. The long road is smooth, and it goes past Dot's diner, where the oven has gone cold."
- "The yard back gate." → "The back gate of the Scrapdome yard, where Cinder is waiting."
- "Four nights of fire for a whole town. If I had your sums ..." → "Four nights of fire isn't much for a whole town. If I were you, I'd say the same thing."
- "I've banked the hearth for tonight" → "I've put tonight's ember on the hearth".
**Changed assertions (wording only, nothing loosened):** `test-night-1` (cooling warning, "You know the way through the Wash.", "Tin Town saw you defend the gate.", the last-ember line, the no-nights page line), `test-ember-lines` (Hollis's note), `test-night-2` (Night 2's time now "About 5 minutes."; three questions picked by their new words; the towed-car memory), `test-story-ledger` and scenario `story-ledger` ("That is enough for 3 nights."), scenario `story-night-2` (picks "Go to the Dead Mall.").
**Checks:** see the commit message for the suites run and the commit.
**Left for later:** the old Everburn captions in `src/story/ember-lines.js`, home-ground board briefings and open-world talk are outside this pass. `docs/story/five-cold-nights.md` sections 4 and 13 now say that the scene files hold the words as played.
**Removed:** nothing.
