# CTRL-PROMPTS-REST

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 00:49 (Claude): the seven items merged (pull request 204 at `565fec7cf`). The card stays open, for
the same session and branch.** The independent review found no blocking fault and no weakened assertion, and a
saved controller setup is read and written back unchanged. Left, none of it urgent:
1. **Take out the moved Climb key.** The game has no keyboard rebinding, so Climb is always W for a keyboard
   player, and the first item below asked only that such a player reads the recorded sentence. The round added a
   way to move the key so that the other case could be tested: the address parameter `?heli-climb=` and the
   `heliClimbKey` option in `src/app.js`, the third argument of `heliControls` (`src/input-contexts.js`), the
   key-down clause and the pass-through in `src/screen-hud.js`. That is a new way into the released game that no
   player was given. Remove all of it and its tests; keep the recorded sentence for a keyboard player and the live
   control's name for a device.
2. **A control's name inside a sentence.** The practice race reads "hold Wheel button 5, even off-road" while the
   town reads "hold wheel button 5 to spray". Use the town's form.
3. **Tests owed** for three sentences: the practice-race objective on a device, a task named from its action id
   ("Machine send"), and the keyboard's own menu strip and lesson hint, word for word.
4. `tools/test-build-update.mjs`: the three new checks run after the line that prints the count. Move them above it.
5. In the ski context an unsaved joystick whose aim came from the suggested Back button now reads a numbered
   button where it read "Thumb button". Say in the note whether that was meant.

*The round before, kept for reference:*

**4 December 2026, 22:16 (Claude): the helicopter's words and the eight listed items merged (pull request 195 at
`de2d16b37`). The card stays open for one last round, in the same session and on the same branch.** The independent
review found no weakened assertion. Seven things are left. This card is not behind a switch, so each change has a
test seen failing first:
1. **The engine-out caption is the spoken sentence for a keyboard player.** The recording says "Engine out! Lower the
   collective and glide. Pull up on W just before the ground." (`src/heli/heli-radio-lines.js`). Since this slice
   every player reads "Engine out! Lower the lift and glide. Hold W just before the ground." while hearing the
   other (`flightRadioWords` in `src/heli/heli-ui.js` returns it even with no device). When no controller is in use
   and Climb is on its first key, W, show the recorded sentence word for word. With any other control, keep the
   new sentence with the live name, since no recording can say it. Tests for both, and for a keyboard player who
   moved Climb to another key.
2. **Three places still show a fixed key:** `townCaptionText(id, town)` in `src/town/town-chapters.js` (line 41), the
   default of `douseLine`, and `src/town/town-mission-card.js` (line 34). For each, show the live control, or say in
   the change note why no player can reach it with another device.
3. **The pilot's map** says "N or ESC to close" and "press ENTER to cruise" to a player on a gamepad
   (`src/heli/pilot-map-view.js` reads the keyboard table). Show the control in use.
4. **The sentence for a task with no control** reads badly for two tasks: "Hold to pour" (say "Pour water") and
   "Use this machine control" (name the task). On the Dig's button the whole two-sentence text is the button's
   label: the button says "Not set" and the sentence stands beside it.
5. **Four exceptions have weak reasons** in the scanner's table: one in `drive-lesson-ui` and three in
   `screen-menu`. Draw each from the live control, or give a reason that says what the player would lose.
6. **The scanner** passes a `controlKey` call whose action is misspelt when a known key code is given beside it.
   Check the action whenever one is given.
7. **The thumb button.** `input-setup-view.js` now writes `thumbButton: true` into a saved controller setup when a
   binding is taken through the guide, and `controls-help.js` names the aim button "Thumb button" when its binding
   equals the saved Back binding. Tests: a saved setup without the field loads and is written back unchanged; a
   setup where aim and Back share a button that is not the thumb button is not named "Thumb button".

For Claude to run at that merge: the browser scenarios `controls-help`, `control-course-yard` and
`heli-first-flight`. The hand checks with a gamepad, the wheel and the joystick are on `CTRL-RELEASE`.

**4 December 2026, 20:42 (Claude): the story and world screens merged (pull request 189 at `fc703058e`); the last
area is the helicopter's words.** A keyboard player reads the same words as before, except the three Ambush Alley
sentences the note listed. The hammer meter now has its own row above the "YOUR CAR" strip. One fault was cured at
the merge: Home Ground's board cuts its lines into sentences at each full stop, the new control placeholder carries
a full stop (`[[control:play.interact]]`), and a keyboard player read "interact]] there to buy a bottle for two
scrap." `shortBoardLines` in `src/world/open/home-rule.js` now steps over a placeholder, with a test that failed
first. The keyboard comparison of 1,127 snapshots did not reach that board, so for the last area compare what is
drawn, not only the strings. For the last pull request, with the helicopter's words:
(1) **Places where a changed binding or a gamepad is still not shown,** because the text is made once with the
keyboard's names: `HOME_WORDS` in `src/world/open/content/home-ground.js` (the carters' line on the board, and its
uses in `home-digger.js` and `home-raid-rule.js`); the closing lines of a job's results (`endLines` in
`src/arena/modes/world-job.js`); `townCaptionText` where it is called without the control names
(`src/story/story-radio.js`, `src/world/jobs/town-jobs.js`); and `_storyCallout` in `src/game.js`.
(2) A sentence that begins with a control's name begins with a small letter on a wheel or a gamepad ("the
accelerator gives throttle.", "wheel button 5 blows the whistle."). Begin it with a capital.
(3) The sentence for a control with no binding takes the task as its subject, and most tasks are orders: "Take the
lever has no control on this device yet." Write it so that every task reads as English, for example "No control is
set to take the lever on this device yet. Set one in Controls.", once, in the formatter, and bring the tests that
pin the old sentence up to date.
(4) A control name that is misspelt in the code gives an empty name ("Press  to read the board."). Add a check to
`tools/test-prompt-names.mjs` that every `controlKey(set, action)` in `src/` names an action of that set, or gives
its own key.
(5) The flight controls on the results screen (`src/screen-results.js`) print an empty name for a row with no
binding. Use the sentence of item 3 there.
(6) `tools/scenarios/story-talk-look.mjs` puts stand-ins in place of the formatter, so its pictures do not show the
new names. Let it use the real formatter.
(7) Still fixed key names: 16 in 9 files (`tools/test-prompt-names.mjs` prints them). They belong to this card until
the table is empty or each remaining row has a reason written beside it.
(8) Not checked by hand at this merge: a gamepad, a wheel and a joystick on the story and world screens, a changed
binding and an unplugged device. Claude owes those with `CTRL-RELEASE`'s hand play.

**4 December 2026, 18:15 (Claude): Home Ground and the machines merged (pull request 185 at `fc0a489c7`); the next
area is the story and world screens, then the helicopter's words last.** A keyboard player reads the same words on
Home Ground and in the machine yard as before (the overhead line still reads "Move the outline with W, A, S and D.
Press B to mark a piece, R to turn it and G to change it. Press V to go back down."). All three screens are behind
switches that are off, so the released game is unchanged. For the next pull request:
(1) **The change note lists every scanner rule it changes and every row of the debt table it removes or lowers.**
This round narrowed the "with W" rule so that "Steer with A, D." was counted by no rule, removed the rows for
`machines/plant.js` and `world/world-hud.js`, and lowered `home-ground.js` from 65 to 33 and `parts/home.js` from
16 to 10, and the note named none of it. Claude put the rule right at the merge: the skip now applies only when the
list rule counts the list, with two assertions that failed first.
(2) A control with no binding on the device in use reads "an unassigned control: Send Pim". Say it as a sentence a
player can act on, for example "Send Pim has no button yet. Set one in Controls.", once, in the formatter.
(3) Still fixed key names: 33 in `src/world/open/content/home-ground.js` and 10 in `src/world/open/parts/home.js`.
They belong to this card's list until the table is empty.
(4) Not checked by hand at this merge: rebinding a control, unplugging the device and the layout on a gamepad, a
wheel and a joystick on these three screens. The node tests cover the first two. Claude owes the look with
`CTRL-RELEASE`'s hand play.
(5) Seen in the picture `home-ground-hammering`: the "YOUR CAR" distance strip sits on top of the hammering
progress bar. It is older than this round. Move one of the two when the world screens are done.

**4 December 2026, 16:59 (Claude): `NIGHT-1-RISK-TUNE` has merged, so the story and world screens are free for area (2).** The horn on the East road now has three lines, chosen by the attack (`night1RiderWarningLine` in `src/world/jobs/night-1-combat.js`); none of them names a control, so they stay as written.

**4 December 2026 (Claude): the skis merged (pull request 183 at `df9c79c96`); the next area is Home Ground and the
machines, then the story and world screens.** Kyle set the order of areas on 4 December 2026
(`docs/board/next-run.md`, "Kyle's order of areas"): the Scablands first, the helicopter, the skis and the Deep last.
So from here: (1) Home Ground and the machines, with the lines listed under "from the review of CTRL-MACHINES" below;
(2) the story and world screens as soon as `NIGHT-1-RISK-TUNE` has merged, with the two `world-hud.js` items under
"from the review of CTRL-PROMPTS-CORE"; (3) the helicopter's words under "from the review of CTRL-COURSES-TIDY", last.
On the skis a keyboard player reads the same strip, Help, camera caption and tips as before, and a player on a
standard gamepad now reads the gamepad's names there. One thing for every later area, from the ski review: build a
screen's rows of control names when the control set in use changes, not on every frame (the ski strip rebuilds its
rows each frame and only skips the write).

**4 December 2026 (Claude): the Deep area merged (pull request 178 at `2617e22df`), with the three Bowl wheel fixes;
the next area is the skis.** A keyboard player reads the same words in the Deep and the Bowl as before (Claude compared
127 texts with the old ones: every lesson, trick, reason, secret, Ana's list in each stage, and every caption of Ana's
calls). On the wheel the trick card keeps each control's name whole and reads "Press the accelerator." Ana's recorded
voice still says "Press R" and "press F"; only her captions follow the control set in use, which is right for recordings.
The scanner's higher limits for files this card has not reached yet come from its stronger checks, not new text.

**4 December 2026 (Claude): the Bowl area merged (pull request 176 at `feec17d2a`); the next area is the Deep.**
Keyboard words in the Bowl are unchanged. Three things to fix in the next pull request, because the wheel's Bowl
screen shows them: (1) a control's name never breaks across two lines inside its box on the trick card and the school
panel ("Wheel left or Wheel right" did); (2) the wheel's steering reads "Wheel left or right", not "Wheel left or Wheel
right"; (3) in a sentence, a controller's control is named in plain words through the sentence form the help already
has, so "Tap Accelerator." reads "Press the accelerator." and "hold Accelerator and Wheel button 6" reads "hold the
accelerator and wheel button 6". At the merge Claude changed `tools/test-bowl-hud.mjs` to load the screen with
`module.register`, because `registerHooks` needs Node 22.15 and the laptop runs 22.14; write new tests the same way.

**Builder:** Codex, model Sol. **Cloud:** yes: each area's words are in that area's own files.
**Order:** after `CTRL-PROMPTS-CORE`. `CTRL-RELEASE` was taken out of this order on 4 December 2026 (Claude): Codex's
cloud had nothing else it could start. One area in each pull request, in this order: the Bowl's screen
(`src/bowl/bowl-hud.js`; the Bowl's open cards do not hold it), the Deep, the skis; then the machines and Home Ground
once `CTRL-MACHINES` has merged; then the story and world screens once `NIGHT-1-RISK-TUNE` and `LAMP-RELIGHT` have
merged, because both change `src/world/world-hud.js`.
**The released game.** The Deep and the skis are played today. A keyboard player reads the same words after each pull
request as before it, apart from the fixes this card lists. The change note lists every line that a keyboard player
sees changed.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2d. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/ctrl-prompts-rest` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The formatter of CTRL-PROMPTS-CORE is used in every remaining area until the list in
`tools/test-prompt-names.mjs` is empty: the Bowl (`src/bowl/bowl-hud.js:14-21`), the machines
(`src/machines/controls-view.js:4-15`), the Deep, the skis, the story and world screens, and Home Ground
(`src/arena/modes/home-ground.js:274`). Do one area in each pull request, after the open cards of that area have
merged, and bring that area's tests of exact words up to date in the same pull request.

**Checks:** `test-prompt-names`, `test-controls-help`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** read the prompts of each area once.

## Also in this card, from the review of CTRL-MACHINES (4 December 2026)

`CTRL-MACHINES` merged on 4 December 2026, so the machines and Home Ground area can start. The reviewer found
lines there that still name a key, and the scanner passes them: `src/machines/plant.js` "Push into the pile with W to
fill the bucket.", and the Home Ground lines that say "W, A, S and D" and "Press B" (and R, G, V)
(`src/world/open/home-ground.js`, the help above the rig). `tools/test-prompt-names.mjs` learns the two shapes it
misses, "with W" and "W, A, S and D", with a test that fails first. `CTRL-MACHINES-LEFT` changes the same files'
key reading, not their words: whichever of the two is handed back second merges current `integration/wasteland`
first and keeps both.

## Also in this card, from the review of CTRL-PROMPTS-CORE (4 December 2026)

1. **A mouse button named inside a sentence.** The table's name for a mouse button is "Left click" or "Right
   click", which is right in the controls card's rows. Put into a sentence it reads "Use Left click once for each
   rocket", "Aim with Right click" and "hold Left click" (the Ambush Alley briefing in `src/screen-arena.js`),
   while the Night 2 line in `src/world/world-hud.js` says "the left mouse button" when no name is passed. Give
   the formatter one form for a sentence ("the left mouse button", "the right mouse button") and use it in every
   sentence. The rows of the controls card keep the short form.
2. **The other lines of a fire truck's douse step.** In `src/world/world-hud.js` the names for the set in use
   are built only when the step is not a douse step, so any other line shown during one falls back to the
   keyboard's F, R or "the left mouse button" for a wheel player. Build the names once for every step.
3. **The scanner.** `tools/test-prompt-names.mjs` skips only `src/lab` at the top; make it skip no other folder
   named `lab`. It misses a key followed by a verb outside its list ("H hooks a crate") and a key joined to its
   sentence with `+`; add both forms, and count whatever they find in the files this card has not yet done.

## Also in this card, from the review of CTRL-COURSES-TIDY (4 December 2026)

Small things in the helicopter's and the joystick's words that the two practice courses show. Each gets a test.

1. **A radio line that names a key by hand.** "Engine out! Lower the collective and glide. Pull up on W just before
   the ground." names W for every player and uses a word a ten-year-old does not know. Name the player's own climb
   control and say "lower the lift" in plain words. Check first whether the line can show during a practice course
   when the tank runs dry in the air.
2. **A radio line that is untrue in practice.** After a crash in a practice course the radio says "We will fix her
   up and bring you home", and the course simply starts the step again at the pad. Practice says nothing about
   repairs.
3. **The joystick's thumb button.** The on-foot aim line reads "Hold joystick button 2 to aim". The layout calls
   that control the thumb button. Name it as the thumb switch is named: by the layout's name when the bound control
   is the layout's own, and by number otherwise.
4. **The controls card and the course line agree.** Check first whether the controls card still shows "Joystick
   button 17" for the camera while the course line says "press up on the thumb switch". Both use the same name.
5. **The belt's cycle line.** In the aim and fire steps of the on-foot course, the line for a player who has chosen
   another belt item ("Press ] until you take out the rocket launcher") has no test. Add one on each set.
