# SHOW-NIGHT-CHALLENGE-BOUT

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the Show Night challenge line, first card, after SHOW-NIGHT-EGG-LOCK has merged (both change
`src/bowl/bowl-controller.js`, and a bout asks the egg lock's one answer, `showNightAvailable()`).

Kyle, 8 December 2026: a second way to play Show Night from inside the Scablands, a friendly rivalry with opponents or
with his own townsfolk. The design is `docs/story/show-night-challenge.md`, sections 1, 5, 6 and 8. This card
makes the bout itself: one event at the Bowl against one challenger, run, settled and paid. The land's side (who asks,
the bill, the wagon and the trip) is SHOW-NIGHT-CHALLENGE-WAGON. It pays scrap and writes the ledger, so it gets one
independent review.

## What is settled

- **The challengers' table,** `src/bowl/bowl-challengers.js`: one row for each challenger in the design's section 1
  (Cinder, Lug, the five show rivals, Slack, Dace, Finch, Mr Penny), each with its name, its kind (`opponent` or
  `townsfolk`), its bout (the night whose floor it uses and the event: Freestyle, Side by Side, or Best Trick for Big
  Kettle only), its truck's paint, its way of driving (one of the arena's brains and a start delay, as in
  `BOWL_RIVALS`), its numbers for Easy, Medium and Hard (a Freestyle target and its run of tricks, or a lap target), and
  its lines for the Bowl. The show's rivals reuse their own rows and numbers in `src/bowl/bowl-show.js` and
  `src/bowl/bowl-rivals.js` and add only lines. All rows are written now, so later cards add no Bowl rows.
- **A bout is a one-event night** (`startBowlNight` with `eventIndex`, as a Turn Show go is) on that night's floor,
  with its featured tricks scoring double and its rules exactly as they are, and with the challenger in the place of
  the night's named rival: their Freestyle target and run on screen, or their truck in Side by Side's second lane, or
  Big Kettle's trick in Best Trick. A bout adds no weapon. It can start only when `showNightAvailable()` is true, never
  inside a Turn Show, and only for the active player.
- **Starting it:** `startChallengeBout(challengerId, {from})` in the controller, from the menu or the yard, as
  `startShowNight` starts a night. The land calls it from the wagon in WAGON. Until then, the suite and the scenario
  start it.
- **Levels and Easy:** the player's own level. Each townsperson's and Lug's first bout on Easy is won by the Bowl
  suites' scripted young driver at least six and at most eight times in ten (`createFreestyleDriver('child')` for
  Freestyle, the careful driver of `tools/test-bowl-rivals.mjs` for Side by Side). **Practice:** each won bout makes
  that challenger's next bout one step harder on Medium and Hard only (a Freestyle target a tenth higher, or a lap two
  percent quicker), three steps at most and never past the Show Night numbers of the rival whose event it is. The step
  is counted from the ledger's marks each time, never saved.
- **The result card** (Big Mo's, in `src/bowl/bowl-screens.js`): the event's result, Big Mo's line for a win or a loss,
  the purse if one is paid, and two buttons, "Go again" and "Back to the Scablands" (from the yard) or "Back to the
  menu" (from the menu). Each go is settled on its own. Until CANNON merges, Big Mo's first-bout line says the winner
  gets his purse and the loser gets a rematch whenever they want one, and no line mentions a cannon.
- **Settling a go,** `settleChallengeBout(profile, result)` in `src/bowl/bowl-challenge.js`, beside `settleShowNight`
  and guarded by the run's id as Show Night's purse is: in one profile write, the event's score into his Show Night
  bests (as `settleTurnGo` does, so the shared show board sees it), Big Mo's purse into `profile.wasteland.scrap` (50
  scrap the first time he beats that challenger, 15 after, at most one paid win against a challenger in a banked night,
  within the wallet's own limit), and the ledger's marks with their sentences through the open land's own `mark`
  effect: `challenge/<who>/night-<n>/won` or `/lost`, at most one of each for a challenger in a banked night. The banked
  night is read from the saved open record. A go left early pays and writes nothing. A bout opens, wins and pays no
  Show Night night.
- **Nothing new in the save,** and an older save loads unchanged. The 50 and the 15 are design numbers for Claude's
  review, named in one place in `bowl-challengers.js`.
- **Never** a word in a line, a card or a bill about leaving the arena.
- **Behind** a new switch, `show-night-challenge` (`dev`), with its line in the Preview launcher, and `titan-bowl`.

## Design

- Use the eleven challengers and event/floor pairings in the story table. Show rivals reuse existing targets, runs and paint; the other six borrow the matching rival's brain with their own targets and paint.
- Count practice from distinct banked-night win marks, capped at three. Easy never changes. Apply each step to the base target (10 percent for Freestyle, 2 percent faster for laps), capped at the floor's original rival.
- A bout is a separate single-event mode, never a Turn Show go or a full-night settlement. Use ordinary Show Night rules, without the optional insane mode, and keep scores in ordinary bests.
- Read the banked night from the saved open record at launch and verify it at settlement. Without an open record, use banked night zero. Existing ledger marks enforce the daily purse cap; the controller's run id guards repeated delivery.
- Until CANNON, both the result and the loss ledger sentence promise a rematch and mention no cannon. Reuse the Bowl's intro, event finish, win/loss and purse sound cues.
- The starting hook accepts only the active player and menu/yard origins. WAGON owns the return trip from the yard; this card returns through the existing yard hook.
- Tune the six new Easy challengers against the existing scripted drivers over ten fixed seeds. Keep the 6–8 wins requirement unchanged and document the measured results.

## Files

New: `src/bowl/bowl-challengers.js`, `src/bowl/bowl-challenge.js`, `tools/test-bowl-challenge.mjs`,
`tools/scenarios/bowl-challenge.mjs`. Changed: `src/bowl/bowl-night.js` (a challenger in place of the night's rival),
`src/bowl/bowl-rivals.js` (Side by Side reads a challenger's row), `src/bowl/bowl-controller.js` (starting, "Go again",
settling once), `src/bowl/bowl-screens.js` (Big Mo's bout card and the result card), `src/bowl/bowl-lines.js`,
`src/bowl/bowl-view.js` (the challenger's paint), `src/feature-flags.js` and the Preview launcher's switch line.

## Checks

- `tools/test-bowl-challenge.mjs` (new): every row on the table starts a bout on its night's floor with its event; the
  challenger replaces the night's rival and nothing else changes; Easy is won six to eight times in ten by the scripted
  young driver against every townsperson and Lug; the practice step rises only on Medium and Hard, stops at three and at
  the rival's own numbers; a go pays 50 the first time, 15 after, nothing twice in a banked night, nothing for a loss,
  and nothing when left early; the marks and sentences are written once; the score reaches the bests; no night is won
  or opened; no bout starts with `titan-bowl` or `show-night-challenge` off, inside a Turn Show, or for another player;
  the same seed gives the same bout. Memory-only storage.
- The older suites that name what changes: `tools/test-bowl-night.mjs`, `tools/test-bowl-rivals.mjs`,
  `tools/test-bowl-turns.mjs`, `tools/test-bowl-save.mjs`, `tools/test-bowl-show.mjs`, `tools/test-bowl-hud.mjs`,
  `tools/test-show-board.mjs`, `tools/test-story-ledger.mjs`, `tools/test-feature-flags.mjs`.
- The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and `npm run build`.
- The browser scenes `bowl-challenge` (new), `bowl-night-pay`, `bowl-rivals` and `bowl-turns`.
- One independent review of the pay and the ledger write.
- Pictures for Claude's look: Big Mo's bout card, a townsperson's truck in Side by Side, and the result card.

## How this lane works

- Branch `cloud/SHOW-NIGHT-CHALLENGE-BOUT` from `origin/integration/wasteland`, once the cards it needs have merged.
  Push that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/SHOW-NIGHT-CHALLENGE-BOUT.md` for each round: what was built, what differs from the card, each
  check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/show-night-challenge.md` first. Never read or write a
  real player's save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never
  weaken a test, never make a world signature again without a reviewed picture.

## Claude answers (the Director, 10 December 2026, to Codex's choices file)

All seven picks stand: the narrow hooks in `src/app.js`; the mark with its `tell` through `applyEffects`, with no save
change; the saved clock night for the banked night; the loan truck painted in `bowl-view.js` after the rivals' looks;
Best Trick's rounds exported, not copied; discoveries settled with the bout's one write, and nothing written for an
abandoned bout; and `test-radio-home`'s long measurements left to the full check of 11 December. The independent review of
the pay and the ledger passed (`c/review-show-night-bout`); its three notes go to SHOW-NIGHT-CHALLENGE-CANNON's builder.
