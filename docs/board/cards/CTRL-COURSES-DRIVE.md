# CTRL-COURSES-DRIVE

## Back to Codex, round 2 (4 December 2026)

Round 1 (tip 4eb1e1152, pull request 166) is not merged. What it does well: nothing changes with either switch
off, nothing reaches a save, every step is judged from the game's own state, a missed bend or ramp puts the car
back, and the test drives the real game. Its 40 suites, the four guards and the build pass on the laptop. Build
round 2 on the same branch. Each item gets a test.

1. **The weapons course teaches a control the game does not have.** In the game each of the four weapon controls
   fires the weapon in its own place (`src/app.js`, the `weapon:` branch; the controls card calls them "Fire
   weapon 1" to "Fire weapon 4"). Nothing is ever switched. The course says "switch to the rear weapon" and "switch
   from oil back to the front crossbow", keeps a `selectedWeapon` of its own, and makes the fourth control do
   nothing but change it. A child who learns that will press the wrong thing in a fight. This came from the card's
   own row ("Change weapon"), which Claude wrote badly. The course is now:
   - **Fire the front weapon at a wreck.** As now, with the crossbow in the third place.
   - **Use the rear weapon.** The practice car has an oil slick fitted in the second place, and the sentence says
     so: the player learns that a place can hold a different weapon. Pressing its control drops the oil.
   - **Every weapon has its own control.** This replaces "change weapon". The sentence says that each weapon has
     its own control and that nothing is switched, and asks for the weapon in the fourth place, the Star Shield,
     saying in plain words what it does (read that from the weapon's own code, do not guess). The step is done
     when that weapon has really fired.
   - **Hit a moving target.** As now, with the crossbow.
   Remove `selectedWeapon`. In the course a weapon control always fires its weapon, as in the game, whatever the
   step. The first weapon control (the UFO Jump) also fires if pressed; no step asks for it.
2. **A set with no control for a step.** `named()` falls back to the keyboard's name, so a wheel player with no
   button for the camera is told "Press C", and with no name at all the sentence reads "Press  to". Never name a
   key to a player who is holding a controller, and never print an empty name. When the set in use has no control
   for a step, the course says so in a whole sentence that names the thing ("This wheel has no button for the
   camera yet. You can give it one in the setup."), and the step is passed with the confirm control. The course
   never stops on such a step.
3. **Names inside a sentence.** On the wheel the lines read "Use Accelerator to speed up" and "use Wheel to
   follow the first bend". A name inside a sentence reads as English: "press the accelerator", "press the brake
   pedal", "turn the wheel to the right", "pull the right paddle", "press wheel button 4". Give the formatter a
   form for a sentence and keep the short form for the rows of the controls card. `CTRL-PROMPTS-REST` asks for
   the same form for mouse buttons, so build it once here in a way that card can use.
4. **Steps that pass without the thing being done.**
   - The ramp: the car starts at 24 mph aimed at the ramp, so the step may pass with no control touched. The run
     counts only if the accelerator was used on it.
   - The wreck and the moving target: only a hit by the weapon the sentence names counts.
5. **The parked car.** In the weapons course the accelerator and the steering do nothing, and no line says so.
   The first line of that course says the car is parked for this course.
6. **Words.**
   - "Stay near the car, let go, then hold ..." does not say what to let go of. Name the control.
   - A gear is explained the first time: what it is, in one plain sentence, before "go up a gear".
   - The pause step teaches both halves: pause, and the same control again to return. The next step then opens
     the controls card, which is explained the first time as the card that lists every control, and closes it
     again. Remove "Return to the road if the game is paused".
   - "Course paused" and "Course complete" may stay as headings.
7. **Coming back from a course.** "Return to setup" opens the setup at its first page, and a wheel player has to
   walk to the course list again. It opens at the list of courses, with the course just taken marked as done for
   this sitting. Nothing is saved for that.
8. **Tests.** Add to `tools/test-control-courses.mjs`:
   - the sentence of every step, on the keyboard and on the wheel, read from the screen's own model;
   - a set with one control missing: the sentence of item 2, and the step passed with confirm;
   - no profile and no save changes during and after each of the three courses (round 1 checks the race only);
   - the yard step through the real pause screen: its button pressed with confirm, and closed with Back;
   - after `endControlCourse`, the menu's state as the renderer reads it (the event it listens for is emitted).

**For Claude to run, after the merge:** each course once on each set, every line read aloud, and a look at the
menu behind the setup after leaving a course.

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
| Weapons from the car | Fire the front weapon at a wreck. Use the rear weapon. Fire a third weapon with its own control (nothing is switched). Hit a moving target |

Every line is a whole sentence in plain words. A word a child may not know is explained the first time it is used.
Write the courses into `docs/CONTROLS.md`.

**Checks:** `test-control-courses`, `test-controls-setup`, `test-feature-flags`, `test-preview-launcher`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** take each course once on each set and read every line aloud.
