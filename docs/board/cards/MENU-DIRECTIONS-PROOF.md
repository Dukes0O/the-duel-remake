# MENU-DIRECTIONS-PROOF

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits the shared screen files and a browser has to prove it.
**Order:** after `MENU-DIRECTIONS`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2e. This card finishes what the review of `MENU-DIRECTIONS` found on 3 December 2026.

`MENU-DIRECTIONS` merged with one highlight for the keyboard, a pad and a wheel, behind `controls-setup`. Its browser
scenario `menus-by-wheel` proves the main menu, the garage, a race start, the pause card and the Instructor. The
card's own list also named the yard's panels, the team room, the story screens, the results and every conversation,
and nothing proves those yet. The review also found six faults in how a pad or wheel is read.

## The rule for Back (settled by Claude)

Back does on each screen what Escape did on that screen before `controls-setup`, and nothing more. Where Escape did
nothing, Back does nothing and the highlight stays where it is. Back never makes a choice for the player.

- On the pause card Back resumes.
- On a results screen, a campaign's end, an arena's result and every other card with no Resume button, Back does
  nothing. At the merge `backFromModal` in `src/screen-router.js` was narrowed to the Resume button for this reason:
  before, Back could leave a campaign or an arena from its results.
- At the hidden road's choice Back pauses (changed at the merge in `src/hidden-road-ui.js`).
- At "Where do you want to start?" Back cancels the question (joined at the merge with `SAVE-POINTS-RETURN`).

If a screen in the list below breaks this rule, change the screen to follow it and name the screen in the change note.

## Build

1. **A held direction repeats.** On a pad or wheel a held direction moves the highlight once, waits 0.4 seconds, then
   moves every 0.12 seconds while it is held. Confirm, Back, Next and Previous never repeat. Today
   `App._readMenuNavigation` in `src/app.js` acts only on the first frame of a press.
2. **No press is lost.** When two menu actions arrive in the same frame, today only the first in the table's order is
   used. Confirm and Back are handled first, on the highlight the player was looking at, and a direction that arrives
   in the same frame as either of them is dropped. Two directions in one frame are handled one after the other.
3. **An amount row can be left with directions alone.** On a conversation's amount row Up and Down change the amount
   (kept from `MENU-AMOUNTS`). A wheel with directions and no Next or Previous button cannot leave the row today. On
   an amount row, when nothing lies to that side within the row, Left moves to the control before it and Right moves
   to the control after it, as Previous and Next do.
4. **A resting axis is not a held button.** A menu action bound to an axis that rests past the threshold (a pedal
   that rests at one end of its travel) counts as held for ever, and held menu input blocks driving
   (`_menuInputCaptured`). Measure an axis binding from the rest position that the setup screen recorded, and if no
   rest was recorded, refuse an axis that is past the threshold at the moment of binding.
5. **A new controller reaches its setup without the keyboard.** A pad or wheel that has not been through Controller
   setup is ignored by the menus (`controllerSetup.isConfigured`). Prove in a scenario that a player holding only a
   new standard pad, and a player holding only a new wheel, each reach the guided setup and finish it. If either
   cannot, make the first press on a new controller open the guided setup.
6. **The wheel's Back button pauses.** On a wheel with no pause button bound, Back pauses a race, a walk and a
   flight. This is kept. Write it in `docs/CONTROLS.md` and show it on the Controller setup screen where Back is
   bound.

## Proof

Extend `tools/scenarios/menus-by-wheel.mjs`, or add scenarios beside it with their rows in `SCENARIO_AREAS`, so that
the pretend wheel alone works each of these, with one picture each showing where the highlight starts:

- each of the yard's panels and the way back to the yard;
- the team room;
- a story screen with a choice, the ledger and the replay question;
- a race's results and an arena's result, with Back pressed once on each and nothing leaving;
- the hidden road's choice, with Back pausing;
- a conversation with plain options, and one with an amount row, entered and left with directions alone;
- "Where do you want to start?" with `save-points` on, with Back cancelling;
- the same main-menu-to-race walk with a standard pad's default buttons and no setup beyond the guided one.

**Checks:** `test-input-contexts`, `test-controls-setup`, `test-story-talk-input`, `test-story-talk`, `test-hidden-road`, `test-yard-home`, `test-save-points`, `test-browser-scenarios`, and the scenarios `menus-by-wheel`, `menus-stay-put` and `controls-first-use`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the extended scenarios, then the pictures: judge where the highlight starts on each screen.
