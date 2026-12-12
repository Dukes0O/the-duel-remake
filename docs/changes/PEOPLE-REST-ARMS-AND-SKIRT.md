# PEOPLE-REST-ARMS-AND-SKIRT

Status: ready to merge, round 1 as a step (the Director, 12 December: every part is better than before). The look judge held round 1 for a round 2 (c/look-verdicts 7dfc5a0b9, round-1-verdict.md): the hands at rest and the skirt side on. The card stays open for round 2.

Argus, the look judge, passing PEOPLE-WALK-NATURAL round 2 on 11 December 2026: once stopped, all three Walkers stand
with their arms straight down at their sides, "like standing to attention"; and in mid-stride the far leg of the
Walker in the long skirt shows through the split at the front of the skirt. Both were in the before sheet too.

## What makes the straight arms and the open skirt (read in the code before changing it)

- **The arms.** `poseStoryPerson` in `src/world/story-people-view.js` sets each upper arm's pitch from the walk's
  stride (`stride`, measured from where the feet are, times the gait's `motion`) and each forearm at a fixed 0.09
  radian bend (5 degrees). When a person stands, the stride falls to nothing as the last foot comes down, so the arms
  come to hang straight down on the frame the feet finish, with the elbows all but locked.
- **The skirt.** Walker 4's smock is built by `tools/blender/people-walker.py` on the shared builder
  `tools/blender/people-story.py`. Its spec has `'slits': {'front': 880}`, a real slit up the front from photograph row
  880 to the hem, as the reference photograph shows (a dark underskirt shows in it). In `finish_shell` each edge of a
  slit is weighted wholly to its own thigh (`left` set to 1 on one edge and 0 on the other), and below the knee the
  share passes to the shin (`drape_over_knees`, 0.84). So in a stride the two halves of the front part by the whole
  distance between the legs, and through the gap the far leg shows from the thigh down. Real cloth parts only as far as
  the leading leg pushes it; the rest of the time the two edges lap.

## The design (settled before the code)

1. **Arms at ease.** A standing person carries each forearm bent at the elbow (0.24 to 0.38 radian, from the person's
   id) and the upper arm a little forward (up to 0.05 radian) and in to the side (0.12 radian, as built), so the hands
   hang over the front of the thighs, and
   the forearms turned (0.25 radian, as built) so the palms face the thighs. The ease comes in over
   about half a second as the walk stops (its own blend, at 4 a second, after the gait's `motion`), and goes as a walk
   starts. It is not added while the person sits, sleeps, pushes a cart or runs, nor where a carry, a wave, a task or a
   family's bedding poses the arms (those poses are set after it and replace it).
2. **The swing dies away.** Each person's arm swing is a pendulum (built at 6 radians a second, damped by 0.45)
   that follows the stride exactly while the person walks and is let go as the walk ends, so the arms settle instead of
   stopping on the frame the feet do (as built they come to rest within 0.65 s, with no swing back; see below).
3. **The walk's arms.** While walking the elbow bends a little more on the forward swing (up to 0.2 radian more),
   as people's do; the walk's arm habit (`walkHabit`, 0.8 to 1.2 of the usual swing) is kept as it is.
4. **The skirt's slit laps.** A new key in the shared builder, `slit_part`: the share of the gap between the legs by
   which a slit opens (1, every body until now: each edge goes wholly with its own leg). Walker 4's smock takes 0.35:
   each edge of its slit goes 0.675 with its own leg and 0.325 with the other, and the cloth beside the slit eases from
   that to its usual weights over twice the `vent` width, so the slit opens about a third of the legs' spread, as far as
   a leg pushes it, and the dark underskirt painted at the slit shows in the gap. Walker 4's body (`walker-4.glb`, worn
   by Walkers 4 and 8 and the Day 4 family's mother) is rebuilt in Blender; every other body keeps its slits as they
   are. The rebuild changes only the weights: the points, the picture and the picture positions are compared with the
   old file before it is committed.

## What was built, and what changed on the way

The design above was built, with these changes found by filming the stand (eight films, `a1` to `a8`):

- **The arms jumped at every footfall.** The stride the arms, hips and chest follow was counted from where each foot
  last stood, so a foot in the air counted where it had left the ground until it landed: the hands jumped from one end
  of their swing to the other in one frame (0.27 to 0.30 m in a twentieth of a second, all three Walkers, the before
  film). It was in the game since PEOPLE-MOTION-STORY, unseen in still pictures. A foot in the air now counts where it
  is drawn in its swing, as `fitLegs` places it.
- **The arms were thrown across at the stop.** The stride was counted against the step of the moment, which falls to
  almost nothing as a walk ends, so feet 5 cm apart read as a full stride the other way. It is now counted against the
  person's usual step, never less (a run keeps its own), so the arms also swing less as the last steps shorten.
- **The pendulum.** Released as the stop begins (held by the cube of `motion`), at 6 radians a second damped 0.45. With
  the two faults above gone, the arms come down with the shortening steps and settle within 0.4 to 0.65 s of the stop,
  with no swing back past rest; a swing back was tried and threw the arms right across (films `a3`, `a4`).
- **The forearm turn** is about the upright, not the forearm's length, so the same turn on both arms bent one elbow 12
  degrees more than the other (films `a2` to `a6`). It is mirrored for the left arm, and at 0.25 radian, not 0.5: at
  0.5 the hands met in front of the body (film `a7`). A turn of +0.2 left the palms facing forward (film `a1`).
- **Arms in.** The bodies are built with the arms about 15 degrees out, and at rest the arms stood out from the body
  (film `a1`); at rest they now come in by 0.12 radian.

Measured on the stand (`walk-group.json`, every frame, all three Walkers):

| | Before | After |
| --- | --- | --- |
| Most a hand moves in one frame (0.05 s) while walking | 0.27, 0.30, 0.27 m | 0.11, 0.10, 0.07 m |
| Elbow bend at rest | 12 to 15 degrees | 27 to 31 degrees, the same on both arms |
| Hands ahead of the hips at rest | 0.03 to 0.04 m | 0.10 to 0.15 m |
| Arms settled (within 1 cm) after the stop | on the stop's frame | 0.40 to 0.65 s |
| Elbow bend walking | 12 to 15 degrees | 12 to 24 degrees, more on the forward swing |

**The skirt.** Walker 4's body was rebuilt in Blender with `slit_part` 0.35. Compared with the old file: the points,
normals, both sets of picture positions, the garment mark, the triangles and the picture are the same; only the skin
weights differ, at 45 of the near body's 3,707 points. The far body has one point more (1,115 against 1,114), where
the new weights split a seam; 1,686 triangles, within its 1,740. The file is 501,484 bytes, within 520,000.

Pictures for the look judge: the camera stand `tools/scenarios/people-stand/walk-group.mjs` with a new sheet
(`PEOPLE_WALK_SHEET=rest`): one Walker through a step a frame every 0.1 s, side on (the arms swing, not jump); the
stop and the arms settling (0 to 1.2 s); the three at rest, near, from ahead; and Walker 4 in mid-stride, near, three-
quarter and side on, over two strides. Shots of one person draw that person alone. The sheet is
`docs/board/looks/people-rest-arms-and-skirt/round-0.jpg` (before) and `round-1.jpg` (after).

Checks: `test-people-motion`, `test-story-people`, `test-people-whole`, `test-walk-solids`, `test-walker-looks`,
`test-people-bodies`, the scenes `story-day-4`, `story-night-5` and `people-ground`, the four guards and the build.

## Round 1 checks (12 December 2026)

On the lane with integration 327be815f: 57 of 58 suites passed in one run (the four guards, `test-story-people`,
`test-people-whole`, `test-people-motion`, `test-people-bodies`, `test-walker-looks`, `test-walk-solids`,
`test-crew-motion`, `test-night-1-easy`, `test-town-outposts-scene`, `test-old-smoke`, `test-feature-flags` and the
rest of the people list); the build passed; the scene `people-ground` passed. `test-scablands-drawn-feet` failed on
its timing under load (twelve river shifts 0.167 ms against 0.15; DRAWN-FEET-TIMING-UNDER-LOAD) and passed alone
(0.121 ms). The scenes `story-night-5` and `story-day-4` stopped while the browser was starting ("Runtime.evaluate
timed out", three heavy jobs running) and both passed when run again.
