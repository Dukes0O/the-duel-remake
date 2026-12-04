# CTRL-MACHINES-LEFT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the machines' own files, and every machine is
switched off for players.
**Order:** can start now. It follows `CTRL-MACHINES`, which Claude merged on 4 December 2026. The machines area of
`CTRL-PROMPTS-REST` changes words in the same files: whichever of the two is handed back second merges current
`integration/wasteland` first and keeps both.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow".

**For Codex's cloud:** build on `codex/ctrl-machines-left` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run a browser: list those checks
under "For Claude to run".

## What the merge left (Claude, 4 December 2026)

Claude worked the digger, the drill and the dozer by hand on the keyboard and on the pretend wheel and joystick, and
a separate reviewer read the change. All three machines work on both sets, and the controls card and the top line
name the set in use. Claude cured four faults at the merge, each with a check that failed first:

- M did not mute inside The Dig, and Space clicked a Dig button that the mouse had left focused
  (`src/machines/dig-game.js`, `keyboard`);
- with the switch `controls-setup` on, the yard's menu underneath The Dig took Tab, Space, Enter and the arrows
  (`src/screen-router.js`, `activeMenu`, and `menuNavigation.sync()` when The Dig opens and closes);
- one press of the wheel's Back closed The Dig and, one frame later, the yard as well
  (`src/app.js`, `_readMenuNavigation`).

The items below are left. Item 1 was seen in Claude's play. Items 2 to 6 were read in the code by the reviewer and
have not been seen in play, so each starts with a test that fails.

## What to build

1. **A press in the first second counts.** Twice in Claude's play a press of the wheel's Back within a second of The
   Dig opening did nothing, and the same press three seconds later closed The Dig. Find out why (a held-button guard,
   or frames lost while the models load) and say which in the change note. A button that is pressed and let go after
   The Dig's first frame acts once, however soon. The button that opened The Dig, still held, does not act.
2. **A failed opening leaves the yard working.** `startTheDig` (`src/machines/dig-game.js`) adds its layer to the page
   and takes the `machine` context before the yard's ground, sounds and views are made. If one of those steps throws,
   the caller (`src/screen-router.js`, `yard-the-dig`) shows "The machine yard could not open. Return to the yard and
   try again.", but the layer stays and the context stays `machine`. Since this merge the yard's menu takes no key
   or button while the context is `machine`, so the player would be stuck. Any failure after the layer is added
   removes the layer, gives the context back and frees the menu.
3. **The borrowed rigs keep their arrow keys and P.** In the Home Ground digger and drill rig the arrow keys moved the
   arm and the drill feed before `CTRL-MACHINES`, and P paused. The reviewer reads that neither does now. Check the
   old behaviour in `git show 4c01b0643:src/world/open/home-digger.js` and `:src/world/open/parts/home.js`, write the
   failing tests, and put both back through the `machine` context's table (no key read outside the table).
4. **A talk does not move the rig.** `stepHomeRig` (`src/world/open/parts/home.js`) now has
   `driving = !view.onFoot && !view.homeTalking`. The reviewer suspects that a talk opened while the player is seated
   lets a held key raise the mast or move the arm. While a talk is open no machine action is read.
5. **The borer's own device follows the setup screen at once.** `settings.machineDeviceId` in `dig-game.js` is read
   again only when another window changes the saved settings. A device chosen on the setup screen opened from inside
   The Dig is used as soon as the screen closes.
6. **Each machine's card is checked for its own rows again.** `tools/test-dig-yard-switches.mjs` checked each
   machine's own words and now checks three lines that every card shares. For each of the ten machines, assert the
   work rows that `machineHelpGroups` gives that machine (for the drill: "Feed the drill", "Feed harder while
   drilling", "Reverse the bit"), on the keyboard and on the wheel and joystick. `tools/test-controls-setup.mjs`
   asserts again that the arm and the bucket are bound after the old machine calibration is moved over.

## Not in this card

The words on the machines' cards and top lines that still name a key (`src/machines/plant.js` "Push into the pile
with W to fill the bucket.", the Home Ground lines that say "W, A, S and D" and "Press B"): they are in
`CTRL-PROMPTS-REST`, the machines and Home Ground area. The machines' rules, looks and saves. A wheel alone cannot
aim the excavator's arm: the second set is the wheel with the joystick, by design.

## Checks

`test-the-dig`, `test-machine-input`, `test-machine-borer`, `test-dig-yard-switches`, `test-controls-setup`,
`test-controls-help`, `test-input-contexts`, `test-home-ground`, every other suite that names a file this card
changes (`git grep -l` in `tools/`). This card is behind off switches (rule 23): run these, the four guards once and
`npm run build`. Change no older assertion unless this card changed what is true, and list each one in the change
note.

**For Claude to run:** the browser scenarios `the-dig`, `open-home-ground-digger` and `open-home-ground`, and by hand
a borrowed digger and drill rig on each set, with a talk opened while seated.
