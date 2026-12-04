# CTRL-CARD

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (4 December 2026)

Round 1 (`origin/codex/ctrl-card`, tip `e848a4b55`) builds the card from the table, keeps one control for it on each
set and removes the standing hints. The independent review found nothing changed on the playing screens with
`controls-setup` off. It is sent back for a wrong key choice that came from this card's own text, and for the
faults listed below. Start round 2 from current `integration/wasteland`, which holds `CTRL-SETUP-LEARNS`: join the six files the
two cards share as your round 1 note describes.

**Where it is built.** While `DISK-ROOM` is open this round is built in Codex's cloud. Claude runs the browser
scenarios and looks at the card at the merge.

### The answer to your question: the hook keeps H

This card said "H on the keyboard" everywhere, and did not see that H is the helicopter's hook and water and the
fire truck's spray. Round 1 moved those to Y. That is the wrong way round: the hook is pressed on every job, a
spoken radio line says "Hold H to let the water go", and about a dozen written prompts name H
(`src/heli/heli-ui.js`, `src/heli/heli-radio-lines.js`, `src/town/content/lines.js`, `src/town/content/jobs.js`,
`src/town/ui/town-mission-card.js`, and the Lab's `projectile-classroom.js`, `fire-classroom.js` and
`pendulum-classroom.js`). Settled by Claude:

1. **Hook, pour and spray stay on H**, with the switch on and off. Take the Y binding out.
2. **The card's kept key is the `/` key (the one marked `?`) in every activity**, and no other action may take it.
3. **In the car, on foot and on skis H also opens the card**, as it does in the released game, because H has no
   other job there. In the helicopter and the fire truck only `/` opens it. The card's own first row reads
   "Show or hide this card" and names the key or button that opens it in the activity being played.
4. The wheel's and the joystick's kept buttons are as round 1 built them.

### Faults to cure

5. **The douse step lost its control.** With the switch on the line reads "Drive up to X, face the flames and use
   the water cannon" (`src/world/jobs/steps/douse.js`, `src/world/world-hud.js`). A prompt for a step is not a
   standing hint: it names the control, taken from the table for the set in use, as the helicopter's job card
   does (`helpBindingName`). Assert it in the scenario `controls-help`, which today asserts only that "hold H" is
   absent.
6. **The card stops the game while it is up.** Today the game runs on behind a card that covers the middle of the
   road. Opening the card pauses, and closing it resumes. It closes with the control that opened it, with Esc, and
   with Back on a controller. Esc with the card up closes the card and does not open the pause card. Up and down
   (keys, a pad's direction pad, the wheel's direction pad, the joystick's thumb switch) scroll it when it is
   taller than the screen.
7. **Nothing outside the switch.** With `controls-setup` off, button 8 on a standard pad now opens help in the
   photo and digger activities, which have no help action (`_readGamepad` in `src/app.js`), and
   `src/screen-router.js` hides the card on the menu whether the switch is on or off. Put both behind the switch,
   and read the switch there with `?.` as the lines beside it do.
8. **A controller set up before this card.** It has no kept button, and nothing asks for one, because
   `setupComplete` (`src/input-setup.js`) still needs only Confirm and Back. With the switch on, a wheel or
   joystick that has no kept button is offered that one step the next time the game starts.
9. **The small-screen rule goes.** Remove `@media (max-width: 560px)` from the card's styles in `src/style.css`.
   The game is played on one laptop.
10. **The hearth's hint on Night 1.** `onFootHint` (`src/onfoot-hints.js`) now returns it only when the control is
    the keyboard's own (`control === CONTROL`). Return it for whichever control is in use, naming that control.

### Proof, added to round 1's

- `tools/test-controls-help.mjs`: H hooks, pours and sprays with the switch on; `/` opens the card in all five
  activities and H opens it in the car, on foot and on skis only; no action can be assigned to `/`.
- The scenario `controls-help`: the game's clock does not advance while the card is up; Esc closes the card and
  the pause card does not open; the douse line names a control for the keyboard and for the wheel; with the switch
  off, button 8 does nothing in photo mode.
- `git grep -n "KeyY" -- src` returns nothing.

### Joining with CTRL-SETUP-LEARNS (its review, 4 December 2026)

11. The step for the kept button is the last step of both the wheel's and the joystick's guide in
    `src/controller-layout.js`, and it cannot be passed over with Back. `controlsHelpButton` calls
    `configuredControllerKind(pad, bindings)`, not the older two-argument `controllerKind`. In
    `tools/scenarios/controls-first-use.mjs` the joystick's expected settings list every control the guide now
    learns.
12. Put back two proofs that `CTRL-SETUP-LEARNS` dropped from `tools/controls-two-sets.mjs`: after the guided
    setup the page is loaded again and the learned controls still work, and the saved settings hold the wheel's
    turn, the accelerator and the brake.
13. Two lines on the setup screen. The line shown after a control is learned names it by its place ("Saved: the
    trigger"), not by a number ("saved as button 14"). The heading over the trigger's step names the trigger, not
    "Fire weapon", because the trigger also hooks and pours.

## The card as first written

**Builder:** Codex, model Sol. **Cloud:** yes for round 2, while `DISK-ROOM` is open; Claude sees it at the merge.
**Order:** after `CTRL-TWO-SETS`. It opens `CTRL-PROMPTS-CORE` and `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2f. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "there should be at least one button reserved on the steering wheel that clicking it brings
up the control menu". "I had no idea that sprinting was the shift key, because there's no controls menu." "We don't
want hotkeys always present visibly on the playing screen, because that just takes up visual space. But they should
be callable".

- One control on every set is kept for the card everywhere: the `/` key on the keyboard (round 2; this card first
  said H, which is the helicopter's hook), one button on the wheel, one on the joystick. The setup screen asks for it and no other action may take it.
- The card is made from the table (`controlsHelp` in `src/controls-help.js:9-48` is hand-written rows today), so it
  is always complete and names the controls of the set in use. It opens in the helicopter and the fire truck too
  (`toggleHelp`, `src/app.js:2864-2867`).
- The standing hints are removed: the line "ESC PAUSE · H HELP" (`src/screen-hud.js:79`), the strip of ski keys
  (`skiControlsHelp`), the key caps on the helicopter's bar (`src/heli/heli-ui.js:292-294`) and the menu's stale
  camera tip (`src/screen-menu.js:69`).

With `controls-setup` off, the released game keeps today's help card and hints.

**Checks:** `test-controls-help`, `test-onfoot-hints`, `test-ski-view`, `test-deep-explorer`, `test-deep-story`, `test-map-view`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** call the card up in a car, on foot, in the helicopter and in the fire truck.
