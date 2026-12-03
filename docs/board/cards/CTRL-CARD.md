# CTRL-CARD

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits shared screen files and has to be seen.
**Order:** after `CTRL-TWO-SETS`. It opens `CTRL-PROMPTS-CORE` and `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2f. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "there should be at least one button reserved on the steering wheel that clicking it brings
up the control menu". "I had no idea that sprinting was the shift key, because there's no controls menu." "We don't
want hotkeys always present visibly on the playing screen, because that just takes up visual space. But they should
be callable".

- One control on every set is kept for the card everywhere: H on the keyboard, one button on the wheel, one on the
  joystick. The setup screen asks for it and no other action may take it.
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
