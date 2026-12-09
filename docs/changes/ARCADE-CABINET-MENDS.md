# ARCADE-CABINET-MENDS

Status: building (the guards and the independent review are still running)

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

On `REPLACE_HEAD` (this branch with current `integration/wasteland` merged in), all with memory-only storage:

REPLACE_CHECKS

## Independent review of the scrap change

REPLACE_REVIEW

## For later cards

- A pad cannot play a go: the games read the keyboard only. The joystick and wheel sitting on 25 December may want a
  card for pad play in the kit.
- With a pad and `controls-setup` off, the pad's pause does not reach the whole game during any talk, the cabinet's
  included (the frame skips the pad's read during a talk). Keyboard P and Escape still work. Unchanged here.
