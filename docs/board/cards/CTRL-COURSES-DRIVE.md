# CTRL-COURSES-DRIVE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes since 4 December 2026: the laptop has no room for a lane (`DISK-ROOM`), and the card's own checks need no browser. Codex builds it and runs those checks in its cloud. The driving and the reading on the laptop are Claude's, after the merge.
**Order:** after `CTRL-PROMPTS-CORE`. It opens `CTRL-COURSES-FOOT-HELI`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2i. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "there should be a learning screen ... Learn the steering wheel in the dual racing. Learn
the steering wheel in the scrap zone. Learn the steering wheel, and then using weapons ... a short course, a handful
of minutes, a tutorial that teaches you the keys and the buttons and so on, so that they don't need to be
discovered."

Behind a new switch `control-courses` (`dev`). The setup screen offers a list of courses, a few minutes each, and
each exists for the wheel and for the keyboard. In a course the player does each thing once, with its control
named on the screen by the formatter, and the course moves on when the thing has been done. Nothing is timed and
nothing is failed.

| Course | Each thing is done once |
|---|---|
| A race | Accelerate. Brake to a stop. Steer through two bends. Change up a gear and down a gear. Use boost. Change the camera. Pause. Call up the controls card |
| The Scrapdome | Drive off a ramp. Turn in the air. Leave the car and get back in. Open the yard and close it |
| Weapons from the car | Fire the front weapon at a wreck. Use the rear weapon. Change weapon. Hit a moving target |

Every line is a whole sentence in plain words. A word a child may not know is explained the first time it is used.
Write the courses into `docs/CONTROLS.md`.

**Checks:** `test-control-courses`, `test-controls-setup`, `test-feature-flags`, `test-preview-launcher`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** take each course once on each set and read every line aloud.
