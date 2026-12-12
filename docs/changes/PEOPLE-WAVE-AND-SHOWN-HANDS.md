# PEOPLE-WAVE-AND-SHOWN-HANDS

Status: not ready: round 1 waits for the look judge.

Split from PEOPLE-REST-ARMS-AND-SKIRT on 12 December 2026, after that card's round 5 (look verdict 5c46075e5 on
`c/look-verdicts`). Integration has round 5's wave (scored 3.5) and round 4's shown hands (scored 3). The look judge
held three faults that lie in the bodies, not in the angles: walker-3's sleeve at a bent elbow (a thin rod and a box
when waving, a dark wedge when showing the hands), the pink inside of walker-1's cuff on a shown hand, and round 5's
shown hands, which read as a shrug at 3 m.

## What makes the faults (read in the code before changing it)

- **Walker-3's elbow.** `limb` in `tools/blender/people-story.py` builds each sleeve ring from the front photograph's
  mask, measuring across the bone line. Walker-3's shoulder and elbow joints sat on the arm's upper edge, about 30
  pixels (4 cm) outside the arm's middle, so the elbow bent about a point on the sleeve's surface. Where the arm runs
  into the body the mask shows only one edge, and that reach was taken as the half width: a rod 1.4 to 1.9 cm thick.
- **Walker-1's cuff.** `light_caps` in `tools/blender/people-walker.py` paints the cuff cap at the sleeve's end with the
  hand's skin, taken from the hand near the wrist. With the wrist bent, the cap shows as a pink disc inside the sleeve.

## The design (settled before the code)

1. **Walker-3's joints on the arm's middle.** Shoulders at (378, 343) and (637, 343), elbows at (264, 540) and
   (747, 541) on the front photograph (were (365, 335), (650, 335), (240, 525) and (772, 525)), measured from the
   arm's two edges on the mask.
2. **One-edged rings take the arm's own width.** A sleeve spec may set `one_edge`. A ring that finds only one edge
   keeps that outer edge and takes the median half width of the sleeve's two-edged rings, times `one_edge`. Walker-3
   sets it to 1.
3. **Cuffs turned in, with a dark middle.** Every walker sleeve's cuff cap is now 0.6 of the ring and set 1.5 cm in
   (`CUFF`, was 0.86 and 1 cm), and its ring of quads takes the sleeve's own colour (the nearest sleeve point's UV).
   Only the small middle keeps the dark patch.
4. **Shown hands at round 4's place.** `OPEN_ARMS.show` in `src/world/story-people-view.js` stays as integration has
   it (round 4's pose: upper [-0.55, 0.06, 0.01], forearm [-1.72, 0.3, 0.3], hand [-0.42, -0.49, 0.3]). A gentler
   wrist in the same place was tried in round 1 and not kept (see Round 1).
5. **The wave is unchanged** (round 5 of the earlier card): its faults were walker-3's sleeve.
6. **Other bodies that wave or show their hands** (clinkers-boy, the last-pot rider and the rest) come in a later round,
   once the walker bodies pass, within the skinned-arm limits in `docs/ART_LINE.md`.

## Round 1

Sheet: `docs/board/looks/people-wave-and-shown-hands/round-1.jpg` and its review note, the same work sheet as
PEOPLE-REST-ARMS-AND-SKIRT round 5 with the same three close cells.

- **Walker-3's elbow.** On the wave and on the shown left hand the sleeve keeps its thickness through the bend: no thin
  rod, no box, no dark wedge. Sleeve rings now built with one edge: 19 on the left sleeve and 14 on the right, at a half
  width of 0.056 to 0.057 m (they were 0.014 to 0.019 m).
- **Walker-1's cuff.** The cuff shows the sleeve's own cloth turned in, with a dark middle; no pink disc.
- **Shown hands.** A gentler wrist in round 4's place (upper [-0.56, 0.48, -0.17], forearm [-1.63, 0.1, 0.1], hand
  [-0.25, -0.14, 0.15]) put the wrist and elbow where round 4's are (the wrist 0.27 to 0.31 m out from the shoulder,
  0.09 to 0.13 m below it, the elbow bent 90 to 93 degrees) and bent the wrist 16 to 18 degrees instead of 32 to 35.
  But it turned the fingers out to the side (their sideways share 0.68 to 0.77, was 0.56 to 0.62), which reads as the
  shrug did. With the mended cuffs round 4's own wrist shows no gap, so round 4's pose stays, unchanged.
- **The rest sheet** (walker-2, walker-4 and walker-5 walking, stopping and at rest, and the long skirt) is unchanged
  to the eye. Walker-3 at rest shows in the work sheet's carry rows, the resting arm hanging as before.
- **The bodies.** walker-1.glb 516,648 bytes (was 518,048), walker-2.glb 519,384 (was 517,220), walker-3.glb 516,440
  (was 519,720), walker-4.glb 517,960 (was 518,744).

## Round 1 checks (12 December 2026)

The Night 2 walk outlines, cut again with `node tools/world-outlines.mjs night-2 --write`, did not change. The same 58
suites as PEOPLE-REST-ARMS-AND-SKIRT (the four guards, the people, walk-solids and story suites) passed in one run;
the build passed, and the scenes `story-night-5`, `story-day-4` and `people-ground` passed at the first try.
