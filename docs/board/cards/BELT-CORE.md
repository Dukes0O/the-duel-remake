# BELT-CORE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits the shared on-foot and input files.
**Order:** after `CTRL-ACTIONS-FOOT` and `LAMP-HANDS`. It opens `BELT-NOTICED`, `BELT-HOLDS-LOOK`, `WEAPON-BOP-GUN` and `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: a weapon should not show by default. "We shouldn't default to an RPG all the time especially
since pulling a weapon out would realistically attract attention." Weapons and building tools are cycled together:
"hammer to build, wrench to repair".

Today `GEAR = {1: 'rpg', 2: 'wrench'}` and `selected: 'rpg'` (`src/onfoot-weapons.js:21` and `48`). Four separate
rules hide or lower the weapon, one for each place, and they disagree (lines 300-318 and `openWeaponLowered`).

## Build, behind a new switch `belt` (`dev`)

- **Hands are empty on foot.** One action draws, and the same action puts away.
- **One belt** holds weapons and tools: the rocket launcher, the wrench, the crew member's own gear, the hammer,
  and whatever a story hands the player (tongs, pot, brand). Previous and next move along it. 1, 2 and 3 still pick
  directly.
- **Only the thing visibly in the hand can be used**, by the function LAMP-HANDS wrote. With the hammer you build,
  with the wrench you repair, with the brand you swing. With empty hands a click does nothing.
- **The four rules become one.** The lowered and holstered cases and `openWeaponLowered` are deleted. A new weapon
  or tool is one entry: its name, how the hand holds it, and what using it does.
- **In an arena fight** the last weapon used comes out when the player leaves the car, because the player leaves
  the car there in order to fight (the arena modes of `canLeaveCar`, `src/onfoot-transition.js:20`). The three
  released arena fights on foot must play as they do today.
- **Home Ground.** Building is hold B today. It becomes: draw the hammer, then use. B stays as a shortcut that
  draws the hammer.
- **The watchtower.** Only the rocket launcher can be used up there, as today.
- **Rockets.** The count is sent for the look card to show, and the screen says where to get more.

With `belt` off, every place plays as it does today. Each test that checks today's behaviour gets its twin with
the switch on.

## Design home

`docs/ON_FOOT.md`, section "Hands", and the belt's actions in `docs/CONTROLS.md`.

**Checks:** `test-onfoot-weapons`, `test-onfoot-controls-camera`, `test-gamepad-weapons`, `test-arena-ambush-alley`, `test-arsenal-core`, `test-arsenal-runtime`, `test-crew`, `test-home-ground`, `test-night-2`, `test-open-roam`, `test-vesper-gear`, `test-feature-flags`, `test-preview-launcher`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk into Tin Town with empty hands and draw; fight one arena round and judge that it feels as it does today.

## Implementation decisions

Direct slots draw their item. Previous and next wrap, with no duplicate crew launcher.
A story tool comes out when handed over on foot. It can be stowed and drawn again until the story takes it back.
The watchtower draws the launcher on ascent and permits no other item while climbing or on top.
B draws the hammer at Home Ground. Building still takes a hold of the use control.
Draw and stow use the existing gear handling sounds. The switch-off rules stay until FOUNDATIONS-FINISH.
