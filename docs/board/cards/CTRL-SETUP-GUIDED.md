# CTRL-SETUP-GUIDED

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: a browser has to prove the first use.
**Order:** can start now. Nothing waits for it.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2b, "First use, with nothing set".

Found at the merge of CTRL-SETUP-SCREEN (3 December 2026). That card built what it was asked: a new controller is
offered its setup, Confirm and Back are asked for first, and a mistake is undone by using another control. After
that the screen shows a drop-down list of every action and a "Learn this control" button. The list can be changed
only with the mouse or the keyboard. A player holding only the wheel can set Steering, the list's first value,
and nothing else. Each set of controls has to be complete alone (Kyle, 3 December 2026), so the screen goes on by
itself.

## Build, behind `controls-setup`

1. **The screen goes on by itself.** After Confirm and Back it asks for the next things in turn, with no list to
   choose from:
   - a wheel: steering ("Turn the wheel all the way left, then all the way right"), accelerate, brake;
   - a joystick: the stick left and right, the stick forward and back, the twist, the slider. Today these are the
     machine's four movements (`docs/MACHINES.md` section 5);
   - a standard pad: nothing more, because its usual layout already works.
   The kind of device comes from its name (`deviceName` in `src/input-setup-view.js`). When the name says nothing,
   the screen asks one question at a time, answered with Confirm and Back: "Is this a steering wheel?", then "Is
   this a joystick?".
   The steps are one list in one place, by kind of device, so `CTRL-WHEEL-BASIC` and `CTRL-TWO-SETS` add the
   helicopter's controls and the rest to it.
2. **The player can see where they are.** The steps are listed on the screen, with a mark on each one that is set
   and the one being asked for picked out. Back skips the step being asked for. After the last step: "All set.
   Press Confirm to finish."
   The action being set stays named on the screen through all of its steps ("Setting up: Confirm"). Today the
   line "Recorded button 6" stands alone once the first instruction has gone, and the player cannot see what the
   button was recorded for.
3. **Every other action can be reached without the mouse.** After the steps the screen says "Confirm sets up more
   controls. Back finishes." It then offers one action at a time: Confirm sets it, Back goes to the next, and Back
   held for one second finishes. The drop-down list stays for the mouse.
4. **Plain words.** The screen says "button 3". A control learned in both directions is "a control that moves
   both ways", and one learned in one direction is "a pedal or slider"; neither is called an axis. The names of
   the actions come from one table of plain names ("Steer", "Accelerate", "Brake", "Boost", "Change camera",
   "Fire weapon 1"). An action with no plain name yet is not offered on the screen: today the list shows names
   made from the code, such as "Home eat1" and "Deep ping".
5. **A pedal that rests at one end.** A browser reports 0 for a control until it first moves, and many pedals rest
   at -1 or +1. The first jump from 0 to the resting end must not be taken for a press. Ask for the whole
   movement ("Press the pedal all the way down, then let it go") and learn the resting end and the far end from
   what was seen. Prove it on a pretend pedal that reports 0 and jumps to -1 when first touched.
6. **The first-use scenario goes on.** `controls-first-use`, with empty storage: on the pretend wheel alone, set
   Confirm, Back, steering, accelerate and brake, skip one step, and finish; then the same on the pretend joystick
   alone. A picture is taken at each step.

Nothing changes with the switch off. No career is read or changed, and the checks use storage held in memory.

**Checks:** `test-controls-setup`, `test-input-contexts`, `test-machine-input`, `test-browser-scenarios`. This card
is behind an off switch (rule 23): run these, the four guards once and `npm run build`. A test's assertions change
only because this card changed what is true, and each one is listed in the change note.

**For Claude to run:** the browser scenario `controls-first-use`, and a look at its pictures.
