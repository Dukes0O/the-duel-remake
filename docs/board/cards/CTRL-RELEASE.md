# CTRL-RELEASE

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `CTRL-SETUP-LEARNS`, `CTRL-CARD`, `CTRL-PROMPTS-CORE`, `CTRL-COURSES-TIDY`, `MENU-DIRECTIONS`, `LESSON-PASS-YOUR-TURN` and `LESSON-EITHER-SET`. It opens `CTRL-HARDWARE-SITTING` and `LAB-EITHER-SET`. `CTRL-MACHINES` and `CTRL-TOWN-BUILDER` no longer wait for it (4 December 2026): they change only parts that are switched off for players. `CTRL-PROMPTS-REST` no longer waits for it either (4 December 2026): it is built one area at a time, and a keyboard player reads the same words as before.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "By Christmas" and "Proved when". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Before 25 December 2026. Claude does all of this twice, once on the keyboard and mouse alone and once on the
pretend wheel and joystick alone: starts at the menu with no saved settings, sets up the controls, undoes one
mistaken choice, drives Brian's Hairpin Lesson and tries it again, then plays a race, a fight on foot, a helicopter
job and a trade in Ratchet. Then the release with its full checks, with `controls-setup` and `control-courses`
switched on. The Release Manager corrects the README's controls table.

Found at the merges of 3 December 2026, to judge in the same play:

- from LESSON-EITHER-SET: Back during a lesson run drops the run and returns to the briefing, as Escape does. On a
  pad that is one press of B. Judge whether that is too easy to do by accident in the middle of a run;
- from MENU-DIRECTIONS-REST: the dispatch board and the pilot's map are opened from the helicopter's pause card.
  Take a job and set a destination that way with the pretend joystick alone. With the map open in flight the
  directions still fly the helicopter (changed at the merge). Watch whether the board closes by itself when its
  last job is taken. Pick a ready name for a new player, for your ground and for a hen;
- from CTRL-WHEEL-BASIC: drive one lap with the pretend wheel and pedals, and fly one job with the pretend
  joystick. Until CTRL-WHEEL-REST the slider takes Assisted flight's held height away. The measured steering: at
  65 mph a full turn of the wheel reaches the car 63% after 42 ms and 95% after 125 ms, which is the car's own
  smoothing and is left as it is until the sitting with the real wheel.
- from MENU-DIRECTIONS-PROOF: hold a direction on the pretend wheel in the garage's long list and judge the pace
  (one move, 0.4 seconds, then a move every 0.12 seconds; only a unit test has held a direction). Hold a pedal down
  while the main menu opens, then bind a menu action to that pedal: the review doubted that the pedal's rest is
  read correctly when it is held at that moment. The team room opens with the highlight on its close button, so
  one Confirm closes it again: judge whether the highlight should start in the room's own list. On the checking
  page a talk's line with no choices puts the highlight on that page's own panel: look for a stray highlight in
  the real preview. Back on the mission board now pauses, as Escape did. Left or Right at the end of a
  conversation's amount row goes round to the far end of the screen's controls, as Next and Previous do.
- from CTRL-WHEEL-REST: fly one Assisted job with the pretend joystick's slider alone (take off, hold height with
  the slider in its middle band, land), and in Real flight let go of W with the slider low: the lift moves to the
  slider's place within 0.15 seconds, and the review doubted that this reads as smooth. A wheel set up before
  this card is known as a wheel only by its name ("wheel" or "T128"); any other wheel steers as a stick until its
  owner goes through Controller setup again. Press the brake only a little past its rest at a stop and see that
  reverse is still chosen (the test holds it to the floor).
- from CTRL-TWO-SETS: its two scripted plays pass, and they advance the game's frames by hand with every control
  already assigned. With the real wheel and joystick (or the pretend pair on the game's own frame loop): a full
  accelerator sprints, so see what happens on leaving the car with the pedal still down; a pedal near its rest
  must not make the walker creep; the trigger is both the hook and, held, the pour; a controller that already
  holds a digger profile now also flies and walks with those movements, so try one. Lab walking and the town
  builder are not part of that card: they are LAB-EITHER-SET and CTRL-TOWN-BUILDER.
- from CTRL-SETUP-LEARNS (merged 4 December 2026 with no browser run by Claude, because the disk had no room): run
  `controls-two-sets-wheel` and `controls-first-use` and read the picture of each setup step for wording a player
  with no keyboard can follow. In play with the pair: a joystick alone has no control to reel, to answer the radio,
  to open the map or to accept cruise sooner, so decide whether its base buttons take them; passing over the
  trigger's step takes two presses of Back; the digger has a Pause button on the joystick's base but is not in the
  setup's list of activities checked for Pause (that belongs to CTRL-MACHINES).
- from CTRL-CARD (merged 4 December 2026 on its suites and a review, with no browser run by Codex or by Claude,
  because Codex's cloud has no browser and the laptop's disk had no room): run `controls-help`,
  `controls-first-use`, `controls-two-sets-keyboard`, `controls-two-sets-wheel`, `menus-by-wheel`,
  `menus-by-wheel-rest`, `drive-lesson-either-set`, `ski-view` and `town-fire-save`. The scenario
  `controls-help` is new and has never been run. Then open the card by hand in a car, on foot, on skis, in
  flight and in the fire truck, on the keyboard and on the pair, and take a picture of each. Things to judge in
  that play: on foot the card releases the mouse and closing it does not take the mouse back, so the player clicks
  to look around again, as after a pause; a key held while the card opens does nothing after it closes until it
  is pressed again; in the Bowl, see that the Bowl's own paused screens do not stand over the card and that its
  TRICK CARD button still opens the trick card; Ctrl with H or with / also opens the card.
- from CTRL-PROMPTS-CORE (merged 4 December 2026 on its suites and a review, with no browser run): run
  `controls-help`, `arena-ambush-alley`, `onfoot-controls-camera`, `heli-jobs` and `town-fire-save`. The
  new part of `controls-help` reloads the page and goes on without adding the player again, so see that it
  really runs to its end. Then read the prompts of the car, on foot and the helicopter on each set. Things to
  judge in that play: a prompt takes the names of the set last played with, and a pedal or stick that reads 0.04
  off its rest counts as play, so see that a wheel left alone does not take the names from a keyboard player; a
  click anywhere gives the keyboard's names until the next controller input; the Scrapdome's panel is drawn again
  when the set changes, so see that a list being scrolled is not thrown back to its top; with the switch on, the
  standing line "Esc frees the mouse" is gone for a keyboard player as every standing key hint is, so see that the
  controls card tells him how to free the mouse; on a standard game pad the fire truck sprays from B (Claude moved
  it from the direction pad at the merge, because the left thumb steers), so see that B does nothing else in the
  truck.
- from CTRL-COURSES-DRIVE (merged 4 December 2026 after two rounds, on its suites and two reviews, with no browser
  run): take each of the three courses once on the keyboard and once on the wheel with `control-courses` and
  `controls-setup` on and memory-only saves, and read every line aloud. Things to look at: the line of the course
  was moved in front of the picture, so see that it covers nothing the player needs and can be read against the
  road and the arena; the line is hidden while the controls card is up, so see that the card itself tells the
  player how to close it; after "Return to the course list" look at the menu behind the setup for anything left of
  the road or the arena; a course marks itself "(Done)" for the sitting; the Star Shield's five seconds are long
  enough to be seen; a click of the mouse during a course gives the keyboard's names until the wheel is used again.
- from CTRL-COURSES-FOOT-HELI (merged 4 December 2026 on its suites and one review, with no browser run): run the
  scenario `control-course-yard` (it has never run; it takes the real pause screen with Confirm and closes the yard
  with Back) and `node tools/test-course-kit.mjs`. Take "On foot" and "The helicopter" once on the keyboard and
  mouse, once on the wheel and joystick and once on a standard game pad, with memory-only saves, and read every
  line aloud. Things to look at: the supply box is a pickup of the kind "armor" and its line speaks of rockets, so
  see that the box on the ground looks like a box of supplies; the target car stands 17 m ahead; the helicopter's
  lesson panel stays beside the course line; after "Return to the course list" the helicopter's camera, log and
  map are as they were. At the merge Claude corrected the joystick's look line (forward looks up, back looks
  down), so try both on the real stick at `CTRL-HARDWARE-SITTING`. A paddle step in controller setup stores the
  name "paddle" for whatever button was pressed, so a player who pressed another button there reads "pull the
  right paddle" afterwards: judge whether that needs a cure. **Release order:** the on-foot course teaches the
  belt (`belt` is on inside the course). The released game has `belt` off, so the on-foot course is released
  with the belt or after it, never before. `CTRL-COURSES-TIDY` cured the other faults the review found.
- from CTRL-COURSES-TIDY (merged 4 December 2026 on its suites and one review, with no browser run): run the
  scenario `controls-first-use` again, which now expects the joystick's thumb switch to be stored by name. In the
  play of the two courses, look at these: the look-up line on the keyboard keeps its first sentence ("Click the
  picture once so the mouse can turn the view.") after the mouse is captured; when another belt item is chosen the
  aim line reads "Press ] until you take out the rocket launcher", so judge whether a ten-year-old finds that key;
  the helicopter's edge line ("This is the edge of the practice area. Turn back toward the pad.") shows in time;
  during practice the screen shows no credits, no fuel bought and no crash cost; the map does not open. At the
  merge Claude made "Restart the course", clicked with the mouse, keep the controller the course was started on.

## The browser scenarios named above ran on 4 December 2026

Once the disk had room, Claude ran every scenario the notes above name, on `integration/wasteland` at
`5cbf9aba8` with memory-only saves: `controls-help`, `controls-first-use`, `controls-two-sets-keyboard`,
`controls-two-sets-wheel`, `menus-by-wheel`, `menus-by-wheel-rest`, `drive-lesson-either-set`, `ski-view`,
`town-fire-save`, `arena-ambush-alley`, `onfoot-controls-camera`, `heli-jobs` and `control-course-yard`. All
thirteen pass. Two needed a correction to the scenario first, and neither fault was in the game: the two
`controls-two-sets` plays expected two rockets left after one shot (the belt carries two, so one is left), and
`controls-help` asked for the game and for the temporary-saves notice right after a page load, before the page
had made them.

Still owed from the notes above: every hand play, every reading of the lines aloud, and every "see that" and
"judge" item. A scenario that passes says nothing about those.
