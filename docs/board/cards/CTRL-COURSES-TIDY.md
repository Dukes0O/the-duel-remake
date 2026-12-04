# CTRL-COURSES-TIDY

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the laptop has no room for a lane (`DISK-ROOM`), and the card's own checks need no browser. The playing and the reading on the laptop are Claude's, on `CTRL-RELEASE`.
**Order:** after `CTRL-COURSES-FOOT-HELI` (merged 4 December 2026). It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2i.

The two courses "On foot" and "The helicopter" merged behind the off switch `control-courses` on their suites and
one review, with no play. The review found the faults below. A player of ten would meet each of them, so they are
cured before the courses are released. Each item gets a test that fails without its cure. Where an item says
"check first", measure it in a test before changing anything, and say in the change note what the measurement
showed.

## On foot (`src/control-course-foot.js`, `src/control-course-view.js`)

1. **A rocket fired too early.** The launcher fires without a lock, so a player can fire during the aim step. The
   fire step passes only on a new hit. Check first what a rocket does to the standing target in the aim step
   (damage, a wreck, a target that can no longer be locked or hit). Whatever the answer, the fire step starts with a
   whole target ahead of the player and a loaded launcher.
2. **The launcher put away in the wrong step.** In the aim step and the fire step a player can press the belt
   control and put the launcher away. The line then asks for aiming or firing with nothing in the hands. When the
   launcher is not held in those two steps, the line first says to take it out, with the player's own control. The
   aim step passes only while the launcher is held.
3. **The first click of the mouse.** The first click on the picture captures the mouse and does nothing else. The
   old hint "Click the picture to capture the mouse" returns nothing when named prompts are on. Check first whether
   the course shows that hint to a keyboard-and-mouse player. If it does not, the look-up step's line begins by
   telling the player to click the picture once, and says why: the mouse then turns the view.
4. **Turn right.** The step passes on a turn either way. Count only a turn to the right.

## The helicopter (`src/control-course-flight.js`, `src/control-course-view.js`, `src/heli/heli-ui.js`)

5. **The lesson panel names a key by hand.** `LESSON_TEXT.carry.goal` reads "Hook the crate (H) ... let go (H)".
   The panel stays on the screen during the course, beside a course line that names the player's own control. On a
   wheel, a joystick or a game pad the two disagree. During a practice course the panel names no key. The released
   lesson board keeps its words.
6. **A control with no word for what it does.** The tilt line reads "Press W if you are on the ground, then press
   the up arrow key to tip the helicopter forward in the air." The nose-turn line is built the same way. Say what
   the first control does: "If the helicopter is on the ground, press W to lift off. Then ...". The carry line
   ends "Use the hook control again to let it go", which names no control. Name it.
7. **Hover.** The line says "between two and five metres above the pad" and leaves out that the lesson also wants
   the helicopter over the pad (inside the circle). Say so.
8. **The pilot's map inside practice.** The map action works whenever a helicopter session exists and the released
   switch `pilot-map` is on. In practice the map can be opened, a place can be chosen, and the autopilot step can
   then fly toward it in a world that has only the home ground. During a practice course the map does not open, no
   destination can be set and no cruise can be accepted.
9. **The money on the screen.** Check first what the helicopter's screen shows for credits, fuel bought and crash
   cost during practice. Practice costs nothing and pays nothing, so the screen shows no money during a course.
10. **The camera control on the joystick.** The line reads "press joystick button 17". The layout
    (`src/controller-layout.js`) calls that control the thumb switch. The line says "press up on the thumb switch"
    when the bound control is the layout's own, and the button's number otherwise.

## Tests (`tools/test-control-courses.mjs`)

11. The loop over every step checks only that a line is a whole sentence. Add the full expected sentence for the
    walk, look-up, aim and enter-car steps, and for the lift-off, tilt, carry and camera steps, on each of the
    three sets.
12. A test of the helicopter course that crashes, pauses, restarts the course and returns to the course list, and
    finds the player's profile and the count of save writes unchanged each time.
13. A test that a helicopter session made without `controlPractice` behaves as before: `practiceAtHome` refuses,
    and a lesson that is not open yet still cannot be started.

**Checks:** `test-control-courses`, `test-heli-lesson-core`, `test-controls-help`, `test-prompt-names`. This card
is behind an off switch (rule 23): run these, the four guards once and `npm run build`. Every older suite that
names what this card changes is brought up to date in the same card (`git grep -l` in `tools/` on the changed
files' names). A test's assertions change only because this card changed what is true, and each one is listed in
the change note.

**Not in this card:** the browser scenario `control-course-yard` and the play of both courses on each set. They
are Claude's, on `CTRL-RELEASE`.
