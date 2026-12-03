# LAMP-HANDS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, a shared file.
**Order:** can start now. It opens `LAMP-FIGHT-RULE`, `LAMP-PLAY`, `CTRL-ACTIONS-CAR` and `BELT-CORE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3, "Hands first". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle's play of Night 1, 3 December 2026: a click fired a flamer he could not see. There are two causes (the audit,
section 1).

- The mousedown that asks the browser for the mouse also sets `_footPointer.fire` (`src/app.js:3275-3284`). The
  click a player makes to get the mouse back after Esc therefore fires.
- Night 1 sets `holstered: true` at `src/world/jobs/night-1.js:168` and nothing reads it (`src/combat-hud.js:449`
  and `502` read Night 2's only). The rocket launcher or the flamer stays live behind the brand.

## Build

1. The mousedown that requests the pointer never sets `fire`, in every place on foot. The next click acts.
2. One rule in `src/onfoot-weapons.js`: only the thing visibly in the hand can be used. In Night 1 the brand is in
   the hand, so a click swings the brand with its cue (`brandSwingReady` in `src/world/jobs/brand-rule.js`) and
   nothing else can fire. Write the rule as one function that is given what is in the hand, because BELT-CORE later
   puts every place on it.
3. Delete `night1.holstered`.

## Do not

Change what is in the hand in Night 2, Home Ground, the open land or an arena fight. BELT-CORE does that.

## Design home

`docs/ON_FOOT.md`, section "Hands" (create the page if LAMP-WALK-SOLIDS has not merged yet).

**Checks:** `test-onfoot-weapons`, `test-onfoot-controls-camera`, `test-gamepad-weapons`, `test-night-1`, `test-arena-ambush-alley`, `test-home-ground`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** with `tools/hand-drive.mjs`, press Esc and click once in Night 1 and once in an arena fight; nothing fires on the first click.
