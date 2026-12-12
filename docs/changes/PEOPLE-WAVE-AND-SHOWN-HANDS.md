# PEOPLE-WAVE-AND-SHOWN-HANDS

Status: not ready: round 2 waits for the look judge.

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
6. **Other bodies that wave or show their hands** moved to `PEOPLE-OPEN-HANDS-REST` on 12 December 2026 (see Round 2).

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

## Round 2

Asked for (Argus, round 1 verdict, c/look-verdicts 13d0a96b5): the open hands read as cupped claws at 1.3 m. Open means
the fingers straight from knuckle to tip and a little apart, the palm flat, the thumb out to the side away from the first
finger. The arm poses stay.

**The work sheets showed the far bodies.** A walker body has a near level, which carries the open hand shapes (`openL`,
`openR`), and a lighter far level, which does not. `createStoryPeopleView` draws the far one when the person is more
than `FAR_LEVEL_METRES` (12 m) from the viewer the scene gives it. The walk-group stand gave the game a viewer more than
12 m from the walkers, so every work sheet, the 1.3 m close cells included, showed the far bodies, whose hands are the
relaxed hands built into the body. The stand's record proves it: in round 2's first film every near body, its open shape
at 1, was hidden. In play the viewer is the player, so the fault was in the stand, not the game. `walkShot` now draws,
in each shot, the level the game draws for a player standing at the camera (near inside 12 m), and the stand records
which body was hidden. Every earlier score of the open hand, and round 1's elbow and cuff marks, were made on the far
bodies.

The changes, all on the four walker bodies:

- **The open hand.** `OPEN_HANDS` bends each finger's three joints (-6, -4, -3) degrees (index and middle) and (-5, -4,
  -3) (ring and little finger), back at the knuckle (were (-2, -5, -6) and (0, -4, -6)); the thumb (0, -4, -4) (was
  (0, 0, -4)). `OPEN_GATHER` -0.35 (was -0.25) spreads the fingers a third again of the base hand's spread. `pose` in
  `people-story.py` takes `thumb_flat` and `thumb_out`: the walkers' open thumb is turned fully into the palm's plane
  and 15 degrees further out (`OPEN_THUMB` (1, 15)), 41 to 42 degrees from the first finger.
- **Elbow and cuff weights.** `finish_shell` takes `elbow_blend` and `cuff_follow` from a sleeve spec: the walkers'
  sleeves pass from upper arm to forearm over 14 cm (`ELBOW_BLEND` 0.07, was 0.045 each side), and the last 5 cm of each
  sleeve follows the hand 45 per cent (`CUFF_FOLLOW` 0.45, was 0). On the near bodies neither shows a difference to the
  eye from round 1; walker-3's elbow slit and walker-1's elbow flap belong to the far bodies, which a player sees only
  beyond 12 m.
- **One colour per cuff quad.** Each quad of a turned-in cuff takes the UV of the sleeve point nearest its middle (each
  corner took its own nearest point, and a quad could span the sleeve's seam).
- **The bodies.** walker-1.glb 518,936 bytes (was 516,648), picture quality 58; walker-2.glb 519,816 (was 519,384),
  quality 60; walker-3.glb 517,000 (was 516,440), quality 60; walker-4.glb 519,776 (was 517,960), quality 50. The open
  shape moves a hand point at most 0.077 to 0.100 m.

Sheet: `docs/board/looks/people-wave-and-shown-hands/round-2.jpg` and its review note. At Juno's word the work sheet
gains a fifth row: the four walker bodies' hands at rest and walker-4's long skirt side on, at 1.3 m, standing still for
3 s. PEOPLE-REST-ARMS-AND-SKIRT judged those on the far bodies; the review note says what the near bodies show, unmended.

**The other bodies that wave or show their hands moved to `PEOPLE-OPEN-HANDS-REST`** (Juno, 12 December 2026,
board `eead11bb2`): this card is now the walker bodies only. Cinder and Odessa (`people-crew.py`), Moss
(`people-moss.py`), Dot (`people-story.py`'s own build) and clinkers-boy (`people-clinkers-boy.py`) use the shared base
hand, but none is built with the open shape; the last-pot rider is the stock raider in `folk.glb`, whose hands are its
own geometry, with no finger bones.

## Round 2 checks (12 December 2026)

On the lane with integration merged in (`eead11bb2`): the same 58 suites passed in one run, the build passed, and the
scenes `story-night-5`, `story-day-4` and `people-ground` passed at the first try. The Night 2 walk outlines, cut again
with `node tools/world-outlines.mjs night-2 --write`, did not change. Before the merge the same suites, build and scenes
had passed on round 2's bodies as well.