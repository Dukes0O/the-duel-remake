# WALK-SOLIDS-SITES · Ridge kit

Checked `24236a3ce58942d1c6c1880388a92a1fb09af387` from the Director’s `4d120b220` claim. All 44 suites passed, including the five card checks, four guards, 37 direct readers (overlapping) and the Ridge regressions. Node 22 build passed in 7.95 s. Memory-only Easy finished nine jobs 10/10, 80/80 gas loads and 10/10 battles.
Walkers now use 405 fitted boxes from the drawn `kit.glb` at 45 m, with the Ridge’s three-quarter turn. The pennant and its stitched patch let a person through. The pole, low basalt, mast, lamps and both barricades stop one.
Seen failing first — the old grid returned all three car boxes at 18 m. On the 45 m ground the fighter walked through the pole (4.50 m) and the NPC did too (3.00 m). The old cutter had no Ridge family. A fresh cut matches exactly and dropping one box is detected. A fighter and an NPC stop at the pole and pass through the lamp gap. Both walking grids connect the Ridge roadside to both sides of the kit.
Changed assertions — added kit freshness, movement, round-trip access, car and switch-off checks. The loader fixture also proves the Ridge data stays unloaded with switches off and rejects a cold install. The kit also stays solid with its car table removed (this failed before the fix). The earlier Ratchet refusal and prepared-install assertions still pass (item 6).
Removed — active walking queries no longer use the three Ridge kit envelopes. Cars keep all three. Still on this card: Everburn well and props, Boneyard wrecks, Iron Line mast, bridge/pipe/Steps, yard, salt shelter, braziers, barricades, conditional town/Vane and Home Ground ditch/kiosk.
## For Claude to review

Check the shipping model’s position, orientation and cloth exception, and the car-only rows. Item 7’s raised eave is the front crossbeam and front roof edge in `src/world/open/looks/home-ground-look.js` (2.25 m and 2.23 m).
## For Claude to run

With memory saves, run `scablands-hills` and `scablands-solid`. In a story-choices outing walk the flagpole/lamp gap and the low basalt/cliff from the Ridge roadside and back. Inspect the kit in Blender. Keep the card open for the next family.
