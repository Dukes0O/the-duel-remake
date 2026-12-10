# PEOPLE-MOTION-HOME-SHEET: Home Ground's builders hold the tin sheet and the hammer in their palms

Status: ready to merge

Built by Claude (the people's motion line), 9 December 2026, on `lane/PEOPLE-MOTION-HOME-SHEET`, cut from
`lane/CREW-BOOT-SOLES` (so it carries that card's and NIGHT-2-OUTLINES-RECUT's commits) and merged with
`integration/wasteland` at f0f6ec516. The Home Ground look is behind its own switch; nothing else is switched.

## What changed

- `src/world/open/looks/home-ground-look.js` placed Rook's three tin sheets at the midpoint of the two hand bones
  and Wren's hammer at her right hand bone, which sit at the wrists. The two props and their placement now live in
  `src/world/open/looks/home-crew-props.js` (`createHomeCrewProp`, `placeCrewProp`), and the look calls them.
  The sheet builder is passed in, because only the ground look may import the hens' file
  (`tools/test-home-hens-look.mjs` checks that).
- `src/world/story-people-view.js` has a new `palm(id, side, out)` on the view: a palm's world position, from the
  same socket (`handSocket`, the middle of the drawn hand's own points) the sack and the bucket use. Null while the
  person is not drawn. Nothing else in the view changed.
- Placement: the sheets at the midpoint of the two palms, the hammer at the right palm, with the same turn as before
  (the stroke's lift and the builder's yaw). Both props look as they were drawn.
- `tools/test-people-motion.mjs` holds the two movements to `CARRY_GRIP` (3 cm) with the look's own props:
  `home-carry-sheet` is now Rook's (both palms, standing 3.2 s; the old entry measured Wren's body without a prop) and
  `home-hammer` is Wren's (right palm, through 3.5 s of strokes). **On the code before the card they fail**: the
  sheet's grip was 6.5 cm and the hammer's 10.9 cm. After: 0.7 cm and 1.6 cm.

## Checks

Run from PowerShell on this branch (with `integration/wasteland` merged in):

- the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and the suites that name
  the changed files: `test-people-motion` (with the two new movements), `test-story-people`, `test-people-whole`,
  `test-home-ground`, `test-home-hens-look`, `test-town-hooks`, `test-town-ui`, `test-feature-flags`,
  `test-preview-launcher`: one `tools/run-tests.mjs` run, 13 passed, 0 failed;
- `npm run build`: built;
- the Home Ground browser scenes `open-home-ground` (7 pictures), `open-home-ground-digger` and `look-home-hens`
  (9 pictures): 3 of 3 passed, no warnings or errors.

- `tools/test-people-motion.mjs` also holds every figure's legs to their own length (asked for by the look judge, who
  saw legs that looked stretched in the look's pictures): each frame, an ankle's distance from its hip may not exceed
  the body's standing distance by more than 3 percent. Result for every story and town figure, in every movement
  including Rook's sheet carrying and Wren's hammering: at most 1.010 times standing (walk and talk 1.010, run 1.005,
  home-carry-sheet 1.000, home-hammer 1.003). So the legs are not stretched in the game's own figure; the long legs in
  the look's pictures came from the scene, which set the builders' rows by hand (positions jumped between frames, so
  the feet had been planted somewhere else). A picture from the walking camera on the game's real path to the site has
  not been taken.

## The look

`docs/board/looks/people-motion-home-sheet/builders-before-after.jpg` with `VERDICT.md` beside it: Rook and Wren from
3.65 m up, four moments of the stroke, before (top) and after (bottom). The hammer's handle was a hand's length from
Wren's fists and now sits in them. The scene set the builders' rows by hand (see VERDICT.md).

## What is left

- The sheets' size and orientation in Rook's hands, and the hammer's grip along its handle, are as before; only
  where the props are placed changed. Rook's stack stands upright between his hands; a look from the game's walking
  camera while he is carrying it to the site has not been made.
