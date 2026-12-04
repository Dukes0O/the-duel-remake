# CTRL-COURSES-FOOT-HELI

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes since 4 December 2026: the laptop has no room for a lane (`DISK-ROOM`), and the card's own checks need no browser. Codex builds it and runs those checks in its cloud. The playing and the reading on the laptop are Claude's, after the merge.
**Order:** after `CTRL-COURSES-DRIVE`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2i. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Two more courses, built as CTRL-COURSES-DRIVE built its three.

| Course | Each thing is done once |
|---|---|
| On foot | Walk. Sprint. Turn and look up and down. Sidestep. Jump. Use a thing with F. Fire at a target. Aim. Get into the car |
| The helicopter | The four flying lessons that exist become this course: lift, tilt, turn the nose, hook a load, pour, autopilot, camera |

On the wheel and joystick the pedals are the legs and the stick aims, as `docs/CONTROLS.md` lays out. When
BELT-CORE has merged, drawing and putting away join the course on foot.

**Checks:** `test-control-courses`, `test-heli-lesson-core`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** take each course once on each set.

## Also in this card, from the review of CTRL-COURSES-DRIVE (4 December 2026)

The three driving courses merged with these small faults. They stand in the files this card works in. Each gets a
test.

1. **A standard game pad's names inside a sentence.** The sentence form was built for the keyboard and the wheel.
   On a game pad it reads "Press Left stick to follow the first bend", "Press Left stick press" and "Press Back to
   pause the game". A stick is pushed: "push the left stick to the right". A stick pressed in is "press the left
   stick in". A button takes its article where English wants one: "press the Back button", "press LB". Test every
   step of every course on a standard game pad as well as on the keyboard and the wheel.
2. **The wheel's gear change.** Any wheel button bound to changing gear is called "the right paddle" or "the left
   paddle". Say "pull the right paddle" only when the bound control is that paddle in the wheel's layout
   (`src/controller-layout.js`); any other button is "press wheel button N".
3. **Turning in the air, on the keyboard.** The line reads "Press the right arrow key or D while the car is in the
   air." and never says what the key does. It says that the key turns the car to the right. The wheel's line
   already says so.
4. **A gear, in plain words.** "A gear changes how fast the car can go at a given engine speed" is hard for a
   ten-year-old. Say what a gear does for the driver: a low gear pulls hard from a stop, a high gear lets the car
   go fast.
5. **A missing control, named as what it does.** "This gamepad has no brake pedal yet" names a part the pad does
   not have. Name the action: "This gamepad has no control for braking yet." When the kind of controller is not
   known the sentence says "controller", never "keyboard".
6. **The real pause screen in the tests.** The yard step is tested through a stand-in menu. Drive it through the
   real screen router: the pause screen's own button taken with confirm, and the yard closed with Back.
7. **The same forms for this card's two courses**, on foot and in the helicopter, on all three sets.
