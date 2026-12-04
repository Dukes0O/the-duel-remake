# BELT-ACTS-WHEN-RAISED

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: it is a rule and its tests, with no picture to judge.
**Order:** after `BELT-HOLDS-SWITCH`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. This card finishes what the reviews of `BELT-HOLDS-SWITCH` and `WEAPON-ROCKETS-RARE` found on 4 December 2026. All of it is behind `belt`.

`BELT-HOLDS-SWITCH` merged: going from one item to another lowers the first (0.22 seconds) and then raises the
second (0.26 seconds). Only the drawing waits. The rule in `src/onfoot-weapons.js` (`stepHeldFootItem`) lets the new
item fire, swing or build from the frame it is chosen, so for almost half a second a player can fire a launcher
that is not on the screen, and a recoil, reload or swing begun in that time is never seen.

## Build (settled by Claude)

1. **An item acts once it is in the hand.** The rule owns the time a change takes: 0.22 seconds to lower what was
   held, 0.26 seconds to raise what was chosen, 0.26 seconds for a draw from empty hands, on the game's clock. Until
   that time has passed the item does not fire, swing, strike, build or reload. Putting an item away has no wait
   after it.
2. **A press during the change does nothing.** The rule already makes a newly chosen item wait until the fire
   press has been let go (`belt.waitForRelease`). Keep that: a press made or held during the change does not act,
   and the first press made after the item is in the hand does.
3. **The picture follows the rule.** `src/first-person-gear.js` reads the rule's change time, so the hands and the
   rule cannot drift apart. The two lengths are written once, in the rule.
4. **Reversals.** A change back to the first item part way through, or a put-away during a rise, takes only the
   time the hands need from where they are, as the picture already does.
5. **The wall hears a launch by its number.** In `src/arena/modes/world-job.js` Ratchet's hearing of a rocket
   compares the launch's time with the stage time exactly (`report.at === state.stageTimeSec`). It works only while
   the weapons step before the job in the same frame. Compare the launch's serial number with the last one heard,
   so a launch is heard once whatever the order.

With `belt` off nothing changes: no wait, and the hands as they are today.

## Proof

- `tools/test-onfoot-weapons.mjs`: a launcher chosen while the wrench is held does not fire for 0.48 seconds of
  game time, whether the press is tapped or held through the change, and fires on the first press made after it; a draw from empty hands waits 0.26 seconds; a pause holds the wait; with `belt` off the first press
  fires at once, as it does today.
- `tools/test-first-person-gear.mjs`: the frame on which the rule first lets the item act is a frame on which the
  item is drawn fully raised.
- `tools/test-under-the-wall.mjs`: a launch is heard once when the job steps before the weapons, and once when it
  steps after.

**Checks:** `test-onfoot-weapons`, `test-first-person-gear`, `test-combat-hud`, `test-night-1`, `test-night-2`, `test-under-the-wall`, `test-world-job-mode`, `test-arena-ambush-alley`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** nothing beyond the belt play that `FOUNDATIONS-FINISH` already holds, where the wait is judged by feel.
