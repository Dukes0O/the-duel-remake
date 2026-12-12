# HUD-BOXES-OVERLAP-2

The short board entry controls current state, ownership, dependencies and locks.

Found by hand on 11 December 2026 (BOXES-ASIDE-LOOK, section 21 of `docs/changes/PLAY-TEST-OWED.md` on lane/PLAY-TEST-OWED
3732e41fd):

1. **In an arena, the airborne "HEIGHT ABOVE GROUND" box lies over the bottom of the standings table on every jump.**
   Move it clear of the standings, keeping it near the speed number where the eye already is.
2. **On foot, the "Click the picture to capture the mouse" hint is half hidden behind the weapon box.** Move the hint
   clear of every on-foot box.
3. **The SEEN bar is dead code.** EVERBURN-REMOVE-LEFTOVERS removed job 1 and the code that wrote
   `worldJob.skylineSight`, so the SEEN bar's model, box and style in `world-hud.js` and `stepGlassSeen` can never
   show. Remove them and any test that only checks them.

Checks: the HUD suites, the browser scenes that show the arena jump and on-foot play with a picture of each, the four
guards and the build.
