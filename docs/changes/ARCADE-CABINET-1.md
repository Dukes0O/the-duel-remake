# ARCADE-CABINET-1, round 1

Built by Claude in a cloud lane, 8 and 9 December 2026, on `cloud/ARCADE-CABINET-1`. New switch: `tin-town-arcade`
(dev, off); it needs `story-choices` for the sheds. The design is the card's (`docs/board/cards/ARCADE-CABINET-1.md`),
settled before the code, with Kyle's two notes of 8 December (the owner, and the cabinet as a launcher) settled on the
card before the code changed. The contract between cabinet and game, and how to add a game, are in `docs/ARCADE.md`.

## What was built

- **The game, Hold the Wall**, in its own folder `arcade/games/hold-the-wall/`: the rules in `rules.js` (pure, no DOM),
  the pictures and beeps in `screen.js`, the page that plays a go in `main.js` and `index.html`. Every shot is a piece of
  scrap and the cart catches it back. The folder imports only from itself and `arcade/kit/`.
- **The kit**, `arcade/kit/`: the block letters and colours, beeps made in code, the seeded dice, the link to the
  cabinet (`cabinet-link.js`, messages only from the same origin and the parent window) and a page that scales the
  224 by 288 screen to the window, reads the keys and steps the game.
- **The registry**, `arcade/registry.js`: one line per game (id, title, price, best score, how it plays, the kind of
  cabinet, its owner, its building, spot and facing). Both builds take each game's page from it through
  `tools/arcade-pages.mjs`.
- **The cabinet**, in `src/`: the price and boards in `src/arcade/cabinet-rule.js` (pure); the launcher in
  `src/arcade/cabinet-screen.js` (start screen with initials, the game in a same-origin frame, the board after); its
  screens and beeps in `cabinet-draw.js` and `cabinet-sound.js`; where each cabinet stands and its solid in
  `src/world/open/arcade-place.js`; the open land's part `src/world/open/parts/arcade.js` (prompt, payment, and the
  scrap given back for a go that never started); and the model in `src/world/open/arcade-view.js`, with Odessa's name on the marquee and
  the title page and board taking turns on its screen.
- **The hooks**: one line each in `src/world/open/parts.js`, `src/world/open/open-view.js`, `src/story/talk.js` (the
  player's initials go with the cabinet's talk) and the world HUD's prompt; a small hand-over in `src/story/talk-view.js`
  so the launcher gets the keys first; the switch in `src/feature-flags.js` and `start-preview.bat`.
- **Checks made for it**: `tools/test-arcade-cabinet.mjs` (the game's rules, price, board, the land's part, every way a
  paid go can fail to start, and the launcher's keys on a stand-in page), `tools/test-arcade-games.mjs` (every registry line and game folder against the contract), the
  browser scene `arcade-games` (each game opened by the real launcher on the check page `tools/arcade-check.html`) and
  the look scene `look-arcade-cabinet` (the cabinet in its shed, through the game's real screens).

## What differs from the card

The card was kept in step as the design moved, so it reads as built. Three small things are not on it:

- The game's top line shows the player's initials over the score instead of the word SCORE, with the wave between the
  score and HIGH. Each player sees whose go it is.
- After a go the board's foot says "A NEW HIGH SCORE!" only for the top row, and "YOU MADE THE BOARD!" for any other row.
- The cabinet's screen in the shed draws its title page and its board in turns of six seconds each.

## Removed

`src/arcade/arcade-screens.js` and `src/arcade/cabinet-controls.js` (round 1's screens and keys, before the launcher),
`endGo` in the game's rules, and the wave column of round 1's board. Nothing outside this card used them.

## Changed assertions in older suites

`tools/test-feature-flags.mjs` counts 85 switches (was 84) and lists `tin-town-arcade` with the dev switches.
`tools/test-open-shared.mjs` lists the open land's parts with `arcade` last.

## Checks

All on `cloud/ARCADE-CABINET-1` with `integration/wasteland` merged in (merge `39db28b7d`; the branch was level with it
at the end). The game's code is the same at `89f73a22d` and `3f181abd1`; the last commit changes only the look scene and
its sheet.

- The four guards (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter test-combat-replays
  --filter test-world-composition`), on `3f181abd1`: 4 passed. Replay fingerprints 306 checks, combat replays 12, world
  composition 65: every replay and world picture is the same as before.
- `tools/test-arcade-cabinet.mjs`: 251 checks passed. `tools/test-arcade-games.mjs`: 197 checks passed for 1 game.
- `test-feature-flags` (153 checks) and `test-preview-launcher` (25 checks): passed.
- The older suites that name what the card changed, 25 in all with the four above: `test-story-talk`,
  `test-story-talk-input`, `test-talk-reads-whole`, `test-story-ui`, `test-story-hooks`, `test-world-hud`,
  `test-open-shared`, `test-open-doors`, `test-open-roam`, `test-open-roam-start`, `test-screen-places`,
  `test-mission-board`, `test-home-ground`, `test-under-the-wall`, `test-town-hooks`, `test-browser-scenarios`,
  `test-browser-harness`, `test-build-update`, `test-repo-hygiene`, `test-repo-hygiene-rules` and `test-test-runner`:
  25 passed, 0 failed.
- Browser scene `look-arcade-cabinet`, on `3f181abd1`: passed, 5 pictures, 0 warnings, 0 errors. The sheet is
  `docs/board/looks/arcade-cabinet-1/round-1.jpg` (188 KB), with `round-1-review.md` beside it. Scrap in the scene: 60,
  50 paid, 60 after Escape before the go, 50 after the played go; KYL on the board with the go's score.
- Browser scene `arcade-games` (the contract, for every registry line), on the code of `89f73a22d`: passed. Hold the
  Wall was ready 0.135 s after Space, held 60 frames a second, its own work took 0.5 ms or less in 95 frames of 100,
  made no network request, paused and carried on, ended by itself after 56.2 s when left alone, scored 366, exited, and
  needed only the keyboard.
- `npm run build`, on `3f181abd1`: passed; `dist/arcade/games/hold-the-wall/index.html` and its script are built.

## Independent reviews

Two reviewers, each a separate subagent given only the diff and the card, and then the integration session's
reviewer.

**Review 1**, on the first build (`4422201ab`, before the launcher shape):

- A pad's button that is both the game's fire and the use key, held as the go closed, paid for a second go. Fixed: the
  part treats the use key as held after any word from the cabinet's talk until it is let go (checked).
- P and M could not be typed as initials. Fixed: the start screen takes every letter.
- A key held while the window lost focus stayed held, and a key already down when the go opened was ignored. Fixed in
  the kit's page: the window lost lets every key go, and a key that arrives only as repeats counts as held (checked).
- A paid go was stranded if its talk was dropped without a word. Fixed, now by giving its scrap back (below).
- A firepot could be aimed dead on, and riders who reached the wall on the same step as a cart was lost vanished. Both
  fixed in the rules (checked).

**Review 2**, on the finished launcher (`7b907cf67`):

- M during a go reached the land, where M opens the map: the map opened under the cabinet, unseen, and with
  `controls-setup` on it took the arrows, Space and Escape. Fixed: M mutes the cabinet and its game and goes no
  further (checked on a stand-in page).
- A go left waiting in the cabinet (Escape on the start screen, or a game that would not start) was lost when the outing
  ended, and its scrap stayed spent. Fixed by a change of rule: a go that never starts gives its scrap back at once,
  with the sentence "Your 10 scrap drops back out of the cabinet.", so nothing paid waits in a cabinet (checked in all
  four ways a go can fail to start, and in the look scene).
- A key let go with Ctrl down stayed held in the game. Fixed (checked).
- An Escape whose key-up was missed could swallow the next Escape. Fixed: a fresh press is the player's again (checked).
- A pause sent while the game's page was still opening could be lost. Fixed: the cabinet says pause and mute again when
  the game is ready (checked).
- The game's frame stayed loaded after its outing ended behind a pause. Fixed: the launcher puts a go away once its
  talk has been gone for 30 frames while the whole game is not paused (checked).
- The coin sound played when a waiting go opened again. Gone with the rule above: every start follows a payment.
- No faults found in the scrap within one outing (no double charge, no charge with too little, no free go), in the
  board (shape checked, scores held to 0 to 999,999, messages only from the game's own frame and origin), or with the
  switch off.

**The integration review**, on `fe09fa0f1` (a fresh reviewer for the integration session, both points checked in the
code there):

- Holding F could pay for a second go. F closed the board at the cabinet, so the land never saw it go down; its
  repeats, half a second later, reached the land as a fresh press of the use key, and 10 more scrap went on a new go.
  Fixed twice over. The launcher keeps the repeats of every key still down when a go closes (F, Space, Enter, Escape)
  until that key is let go, in place of the old Escape-only guard. The land's part lets the use key rest for one second
  of its clock after the cabinet closes, with the prompt hidden until then. Checked in that order on the stand-in page
  and in the land's flows, which wait out the rest where a new go is meant.
- Refunds grew the save. A refund was named `arcade/go/N/refund`, and a banked save folds only a trailing number, so
  every refund kept a summary row of its own. Refunds are now `arcade/refund/N` (`refundChoice` in
  `src/arcade/cabinet-rule.js`). Checked through the save's own folding: three payments and three refunds fold into two
  rows at a bank.

## For later cards

- The 3D world keeps drawing behind the cabinet while a go fills the window; it could pause its drawing then.
- Gamepad buttons other than the ones a go uses still reach the on-foot controls during a go. The joystick card
  (25 December) should route them through the cabinet as the card says.
- Quitting an outing from the pause menu while the cabinet's start screen is up may leave that go's scrap spent: the
  open land ends without a step that could give it back. Worth a look when the switch goes on.
- Before `tin-town-arcade` is turned on in the game, a card settles how a game added later waits in Preview until Claude
  has played it (the card's own note).
