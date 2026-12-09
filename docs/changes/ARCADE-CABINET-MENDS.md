# ARCADE-CABINET-MENDS

Status: building (the rerun of the look-arcade-cabinet scene on the final code is still running)

Built by Claude in a cloud lane, 9 December 2026, on `cloud/ARCADE-CABINET-MENDS`, cut from `integration/wasteland`
at `927a1b290` with round 1 of `ARCADE-CABINET-1` merged in, and with `integration/wasteland` at `f84e8ca2f` (round 1
closed there) merged in before the checks. Still behind `tin-town-arcade` (dev, off). New development switch:
`arcade-preview` (dev, off; on in Preview only). The design is on the card (`docs/board/cards/ARCADE-CABINET-MENDS.md`),
settled and committed before the code.

## What was mended

1. **Scrap kept on a quit.** The pause menu's "Home to the yard" saved the open land with a go's price taken and no go
   played (save points off). The open land is written to a save in two places, that quit and a save point, and both
   now write the world through one pure step, `withUnplayedScrap` in `src/world/open/parts/arcade.js`: a go paid for
   whose game never started has its price given back by the land's own scrap effect, as `arcade/refund/N`, in the
   copy that is saved, and the live outing is not touched. A go has started once its game has sent `ready` and the
   player has seen it playing: the launcher tells the outing through the talk (`{type: 'cabinetBegun'}`, taken by
   `talkInput` in `src/game.js`), and a started go stays spent, as it does when Escape ends it. A closed game writes
   nothing, so it comes back to the last save, which never keeps an unplayed go spent; "Restart from last save" does
   the same.
2. **The world behind the cabinet.** While a cabinet's talk is the outing's step, the whole game is not paused and the
   launcher is on the screen, `src/render3d.js` draws nothing and the window keeps the world's last picture behind the
   cabinet's backdrop. Only the talk view is told its page, so the go ends as before. The pause menu draws the world
   again.
3. **The pad during a go.** Traced first: the frame already skipped the walking and driving controls during a talk,
   and the talk's own menu handler took the menu buttons while the cabinet was up. The pad readers in `src/app.js`
   (`_readGamepad`, `_readControllerInputs`, `_readMenuNavigation`) now hold the rule themselves: while a cabinet's go
   is up the pad gives no walking or driving input, opens no help or menu under the cabinet, and starts nothing but the
   whole game's pause. A pad cannot play a go yet: the games read the keyboard only, as `docs/ARCADE.md` says.
4. **How a new game waits.** Settled in `docs/ARCADE.md` ("How a new game waits") and built: each registry line says
   `reach: 'preview'` or `'players'`. A `'preview'` game's cabinet, solid, prompt and price stand only under
   `arcade-preview`, which `start-preview.bat` turns on and the players' build never reads. A new game is added with
   `'preview'` and moves to `'players'` once Claude has played a go of it at its cabinet in Preview. Hold the Wall starts
   at `'preview'`, since the card's own line says the cabinet waits for Claude's play.

Also fixed: the sentence in `docs/ARCADE.md` and the part's comment that said nothing is lost when an outing ends.

## Checks

On `c982e48f6` (this branch with current `integration/wasteland` merged in), all with memory-only storage:

- The four guards (`node tools/run-tests.mjs --jobs 2 --filter core --filter test-replays --filter test-combat-replays
  --filter test-world-composition`): 4 passed. Core 804 checks, replays 306 (every replay byte for byte the same),
  combat replays 12, world composition 65 (no signature regenerated).
- The card's own suites: `tools/test-arcade-cabinet.mjs` 303 checks (was 264), `tools/test-arcade-games.mjs` 208 checks
  (was 197). Each mend has a check that fails with that mend switched off, tried one by one: the quit, the save point,
  each of the three pad readers, the go started (including a game that skips to its board), and `reach`.
- `test-feature-flags` 154 checks (86 named switches now, `arcade-preview` among the development ones),
  `test-preview-launcher` 25.
- Older suites that name what changed: `test-input-contexts`, `test-controls-help`, `test-gamepad-weapons`,
  `test-save-points`, `test-home-sneaks-2`, `test-open-roam`, `test-open-state`, `test-world-job-mode`,
  `test-story-talk`, `test-story-talk-input`, `test-talk-reads-whole`, `test-world-hud`, `test-browser-scenarios`, and
  the three suites the merge taught to copy `arcade/` (`test-course-kit`, `test-earned-cars-ui`, `test-medals`): all
  passed.
- Browser scene `arcade-games`: passed (ready in 0.13 s, 60 frames a second, the game's own work 0.5 ms in 95 frames of
  100, no network, pauses, ends alone, exits, keyboard only). Its check page passes no `begun`, so the review's fix
  below does not touch its path.
- Browser scene `look-arcade-cabinet`, now with `arcade-preview` in its switches: passed. Scrap 60, 50 paid, 60 back
  after Escape on the start screen, 50 after a played go. During the go the world drew no frame (the renderer's count
  stayed at REPLACE_ATGO while the go's score went from REPLACE_SCORES), and the pause menu drew it again (REPLACE_PAUSED).
- `npm run build`: passed.

## Independent review of the scrap change

One reviewer, a separate subagent given the card, the diff and the save code, on `c881c955f` with integration merged
in. It ran the suite and its own memory-only sequence script.

- **No scrap duplicated.** Checked: a save point while a go waits, then the go played, then another save (50, then
  40); a save point on the very tick a go is paid; the cabinet's own refund after such a save (logged once); one go
  played and a second waiting; "Restart from last save" (a new outing, so the started mark resets, and go numbers skip
  those already saved); a second refund under the same id (adds nothing).
- **No scrap lost.** Only the pause menu's quit and a save point write the live outing, and both use the refunded copy;
  that covers the bank exit, the exile camp save and the other exits. Story-chapter writes never save the outing the
  arcade runs in. Nothing saves when the game closes.
- **The live outing is not changed** by `withUnplayedScrap`: the effects work on copies.
- **One small risk, fixed.** A game that sends `over` before `ready`, or both in one frame, skips the play phase and
  goes straight to the board as a played go, so the outing was never told the go had started; a quit during the board
  would then give back a played go's price. The launcher now tells the outing from the board too (and from a go ended
  as played), never for a go left before it started. Checked both ways (`c982e48f6`).
- Two notes, not new and left as they are: with save points on, a quit saves nothing, so a go paid after the last save
  point comes back like every other spend since that save; and a go's screen that came back after its outing had
  ended would reopen on its start screen, which cannot happen while the land is held.

## For later cards

- A pad cannot play a go: the games read the keyboard only. The joystick and wheel sitting on 25 December may want a
  card for pad play in the kit.
- With a pad and `controls-setup` off, the pad's pause does not reach the whole game during any talk, the cabinet's
  included (the frame skips the pad's read during a talk). Keyboard P and Escape still work. Unchanged here.
