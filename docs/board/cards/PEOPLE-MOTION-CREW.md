# PEOPLE-MOTION-CREW

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: the player carrying a crate through Ratchet walked on legs that "moved in a way that are not
possible for someone that has bones". Found the same day:

- `tools/blender/crew_rig.py` (lines 119 to 130 on 8 December) bends the shin with the wrong sign,
  `rot('shin.'+suffix,-(.08+.72*max(0,-leg)))`, so the knee reaches about 35 degrees backward in the walk, the sprint,
  the jump, the crouch, getting into and out of a car and getting up. The rig bakes the movements of the crew
  (through `people-crew.py` and `crew_shell.py`) and of the Scablands folk (`scablands_folk_body.py`).
- The movements play at their own pace (`src/rigged-fighter.js` takes the clip's time from the game's clock), while
  the player moves on foot at 4.5 metres a second (`src/onfoot.js`), so the feet slide over the ground.
- Nothing poses a carry. The crate is placed from the body in `src/world/open/looks/wall-town-look.js` and the brand in
  `src/world/brand-carried.js`, and the arms swing through them.

## What to build

The limits and the way they are measured are in `tools/people-limits.mjs` and `docs/ART_LINE.md`, "A person, whole,
before any detail".

1. **Knees that bend forward.** Fix the rig so every knee bends forward in every movement, and check every other
   joint of every movement against `JOINTS` the same way, measured from where the joints are in the world. Re-export
   every body the rig bakes, and update the model hashes in `tools/test-blender-output.mjs` from the export.
2. **Movement by distance.** The walk and the run advance by the metres the body covers, divided by a stride taken
   from the person's leg (`GAIT`). The gait follows the speed: a walk up to `GAIT.walkSpeedLimit`, a run above it.
   Change no speed. A person who stands, stands; turning on the spot takes steps.
3. **A carry.** A carry pose (both hands on the grip, no arm swing, a shorter stride where needed), and the crate, the
   brand, the valve and the lamp placed from the hands' grip on every frame. WALL-KEPT-LOOK (a cloud session, branch
   `cloud/WALL-KEPT-LOOK`) is changing how the crate looks in `wall-town-look.js`: change only where the crate is
   placed, and settle any overlap at the merge.
4. **The Ash men** (`src/world/ash-bodies.js`): their stride is taken from their leg, by the same rule.
5. **`tools/test-crew-motion.mjs`:** every movement of every body the rig bakes, and the Ash men, through a whole cycle,
   frame by frame, against `JOINTS`, `GAIT.plantedSlide` at the speeds the game drives, the stride for the speed, the
   crossing limit and `CARRY_GRIP` for each carried thing. Run it on today's files first; it must fail there, and the
   change note lists those failures.
6. **The sheet:** a six-frame strip each of walk, run, carry and getting into a car, before and after, from the game
   camera, in `docs/board/looks/`, and a hand drive through Ratchet carrying a crate (`tools/hand-drive.mjs`).

## Checks

`test-crew-motion`, `test-crew-fighters`, `test-blender-output`, `test-people-bodies`, every older suite that names a
file this card changes, the browser scenes that show the crew on foot or carrying, the four guards and
`npm run build`.
