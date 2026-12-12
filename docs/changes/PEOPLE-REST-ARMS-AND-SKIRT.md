# PEOPLE-REST-ARMS-AND-SKIRT

Status: ready. The look judge passed the arms and hands at rest and the long skirt at 4. The Director split the card after round 5 (12 December): it merges with them, and the wave, the shown hands, walker-3's elbow and walker-1's cuff go on in PEOPLE-WAVE-AND-SHOWN-HANDS. For this merge the wave is round 5's and the shown hands are round 4's, each the better-scored of the rounds and both better than integration's poses (see Merge).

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

## Round 2: the hands at rest and the skirt side on (12 December 2026)

The look judge held round 1 (c/look-verdicts 7dfc5a0b9) for two faults: the fingers spread stiffly like a claw and
lay across the clothes, and side on the back leg left Walker 4's skirt at mid-thigh. The walker bodies have no finger
bones (17 bones; a hand is one bone), so the Director chose to build a relaxed, loosely closed hand into each walker
body, which also suits the carries, and to judge every carry and wave on the round 2 sheets together.

- **The skirt.** Walker 4's smock followed a leg swinging back only halfway (`follow` (1, 0.5)), so side on the thigh
  showed above the hem. It now follows both legs fully (`follow` (1, 1)). Compared with the round 1 file, only the
  skin weights changed (78 of the near body's points, 26 of the far body's).
- **The fingers.** Every walker body is rebuilt with `RELAXED_HANDS`: bent most at the knuckle and least at the tip,
  more toward the little finger, where the old bends were nearly straight on the base hand's spread. A new option of
  `add_hands`, `gather` (0.7), turns each finger toward the middle finger at its first knuckle, so the fingers lie
  together.
- **The palms.** The bodies' hands are built palm forward, and with the fingers bent the palms still faced forward,
  in front of the body (film `b2`). At rest the hand now turns at the wrist (`EASE.wrist`, 0.9 radian, mirrored by
  side, by the ease) so the palm faces the thigh. The turn never applies to a hand that holds something (a held thing
  hangs from the hand's bone) or to an arm that a wave, a carry, work or a seat poses.

| | Round 1 | Round 2 |
| --- | --- | --- |
| Finger bends, knuckle, middle, tip (index to little finger) | 8, 10, 6 to 14, 16, 9 degrees | 30, 25, 12 to 42, 32, 16 degrees |
| Thumb bends | 4, 6, 4 degrees | 8, 12, 8 degrees |
| Fingers drawn toward the middle finger | none | 0.7 of the way at the first knuckle |
| Hand turned at the wrist at rest | none | 0.9 radian, palm to the thigh |
| Walker 4's smock following the back leg | half | fully |

The rebuilt bodies, against round 1 (near and far triangles, file size; limits 6,500, 1,740 and 520,000 bytes):

| Body | Triangles | Points | Bytes |
| --- | --- | --- | --- |
| walker-1 | 6,493 and 1,687 to 6,493 and 1,686 | 3,737 and 1,132 to 3,737 and 1,127 | 505,204 to 504,760 |
| walker-2 | 6,367 and 1,687, the same | 3,671 and 1,109 to 3,672 and 1,105 | 508,444 to 508,492 |
| walker-3 | 6,213 and 1,686, the same | 3,577 and 1,122, the same | 499,424 to 499,800 |
| walker-4 | 6,423 and 1,686, the same | 3,707 and 1,115 to 3,708 and 1,116 | 501,484 to 501,644 |

Every near point that moved lies on a hand (408, 466, 422 and 450 points). The far bodies, which are thinned from the
near body after it is built, moved a few points elsewhere too (21 to 53 points, at most 7.8 cm), where the thinning
fell differently; at the far body's distance that does not show. The picture of each body was laid out again around
the new hands.

**Night 2's walk outlines.** They are cut from the drawn bodies, and walker-1 pushes a cart there, so the new hands
changed three rows of walker-1's cart outline (`test-walk-solids` stopped on it). They were cut again with
`node tools/world-outlines.mjs night-2 --write`, as earlier body changes did: at three heights the two hand spans, -0.5
to -0.25 m and 0.25 to 0.5 m, joined into one, -0.5 to 0.5 m. Nothing else in the file changed.

Pictures: the rest sheet as round 1 (`round-2.jpg`); a close sheet (`docs/board/looks/people-rest-hands-close/round-2.jpg`) with each Walker's hands at
rest at about 1 m and Walker 4 side on through one stride, a frame every 0.1 s; and a work sheet
(`docs/board/looks/people-rest-hands-at-work/round-2.jpg`) with the four walker bodies waving, hauling a sack,
carrying a bucket and showing their hands, and the three Day 4 families with their bedding. The stand draws the sack
and the bucket only for the people who carry them in the game, so on the walker bodies those rows show the carrying
arms and hands without the load. The stand makes the close views and the carries on sheets of their own
(`PEOPLE_WALK_SHEET=close` and `work`), because the 500 KB limit on a looks sheet holds four rows.

## Round 3: two hand shapes, thicker fingers, and the bedroll Walker's arms (12 December 2026)

The look judge passed the skirt in round 2 (c/look-verdicts a4c0c5c57: 4; the hem stays at the knee in all ten
side-on frames) and held the hands: the curl built into each body cupped every wave into a beckoning hand and hooked
the shown hands; the bedroll Walker's (walker-2's) hands lay on the front of the tunic; and at 1 m the fingers read
as thin, pointed claws. The Director chose two hand shapes in each body, the open one blended in by the game.

- **Two hand shapes.** Each walker body keeps the relaxed hand as its own and carries an open hand as two shape keys,
  `openL` and `openR` (glTF morph targets, stored only for the hand points: 254 to 258 a hand). The open hand is the
  same points posed nearly straight (0 to 5 degrees a joint, not drawn together); at the photographed bends of
  rounds 0 and 1 (8 to 16 degrees) a raised hand still read as cupped (film `c1`). A wave opens the waving hand
  (`openR`), and showing the hands opens both. The stand reads the shapes back from the scene after each action
  (`walk-group.json`): every waving body at `openR` 1, every body showing its hands at both 1, carries at 0. In the
  open shape the fingertips reach 2 to 2.5 cm farther from the wrist than in the relaxed one.
- **How the open shape is built.** `add_hands` in `people-story.py` poses the hand twice from the same points and
  keeps the second pose's move for each point as a point attribute, `open`. The hand is thinned after that, and the
  thinning carries the attribute with the points it keeps. `fit_rest_pose` turns the arm's points about the shoulder,
  so `people-walker.py` turns the moves with them, then writes them as the shape keys after the far body is made (the
  far body has no hand shapes).
- **Thicker, rounder fingers.** Each finger's flesh is pushed out from its bones' line by 1.3 (`thick`), the last
  joint's more toward the tip, up to half as much again (`blunt`), and past the tip it is drawn back, so the finger
  ends round.
- **The bedroll Walker's arms.** At rest that body's arms come in 0.35 radian less than the others' (`EASE_WIDE`), so the
  hands hang beside the flared tunic, not on its front.
- **A slightly smaller picture.** The shapes add about 25 KB a file, which three files had no room for. The export now
  lowers the picture's JPEG quality two steps at a time until the file fits (the Director allowed a slightly smaller
  picture): walker-1 72 to 62, walker-2 72 to 62, walker-3 72 to 66, walker-4 64 to 54.

| Body | Near triangles | Bytes (limit 520,000) | Picture quality |
| --- | --- | --- | --- |
| walker-1 | 6,493 | 504,760 to 517,620 | 72 to 62 |
| walker-2 | 6,367 | 508,492 to 517,116 | 72 to 62 |
| walker-3 | 6,213 | 499,800 to 519,680 | 72 to 66 |
| walker-4 | 6,423 | 501,644 to 518,812 | 64 to 54 |

Far triangles 1,686 or 1,687 (limit 1,740).

Pictures: `docs/board/looks/people-rest-hands-close/round-3.jpg`, the hands at rest at about 1.3 m from ahead and from
the side, without the skirt rows (`PEOPLE_WALK_SHEET=close`, `PEOPLE_WALK_CLOSE=hands`); and
`docs/board/looks/people-rest-hands-at-work/round-3.jpg`, every wave and carry on the walker bodies and the Day 4
families. The last row of the work sheet no longer sets walker-3 to rest in the middle of the others showing their
hands (the round 2 sheet's mistake).

## Round 4: the wave and the shown hands face out, and the resting thumb lies in (12 December 2026)

The look judge held round 3 (c/look-verdicts cbb377fe4): the resting hands now read as hands (3.5 at 1.3 m), but the
wave (2) and the shown hands (2.5) did not. The wave showed the camera the back of a hand with the fingers edge on and
bunched, so it read as a raised fist or cup; the shown hands faced the ground with drooping fingers and the thumb hooked
under. At rest, walker-4's right thumb and walker-2's (seen from a little behind the side) stood off the first finger
in a hook.

- **The wave, for a body with the open hand.** The elbow stands out to the side and the hand at head height, the
  fingers up and the palm toward the person waved at; the forearm turns to and fro by 0.25 radian, as before. Upper
  arm (pitch, yaw, roll) -0.81, 0.13, 0.89 (was -0.65, 0, -0.95); forearm -1.68, 0.02, 0.2 (was -1.45, 0, 0); hand 0,
  -0.15, 0.15 (was not turned). On all four bodies the waving palm lies within 14 degrees of forward (before, it faced
  up and in, square to forward), and the wrist is 0.15 m above the shoulder (0.08 m below it before).
- **Shown hands, for a body with the open hand.** Both hands are raised to the chest, the elbows low and the wrists
  bent back, the palms forward and a little up, the fingers up and out. Upper arm -0.55, 0.06, 0.01 (was -0.19, 0,
  0.42); forearm -1.72, 0.3, 0.3 (was -0.55, 0, 0); hand -0.42, -0.49, 0.3 (was not turned); the left arm mirrors
  them. A shown palm faces forward, 12 to 21 degrees up and up to 18 degrees in (it faced down and in before).
- **How the poses were found.** A script loaded each walker body's file, posed its arm as `poseBone` does (the
  standing figure's axes, the angles taken in the order yaw, pitch, roll, the elbow kept to its range) and read where
  the palm faced from the relaxed hand's curl. It reproduced what the look judge saw in round 3 before it was used.
  A first film (`d1`) showed that its first version took the angles in the wrong order; the poses here come from the
  corrected script, checked on the film. The new poses apply only to the walker bodies (`OPEN_ARMS` in
  `story-people-view.js`, chosen when the body has the open hand shape); other bodies' hands are built differently and
  keep the older poses.
- **The resting thumb.** `thumb_in` (0.55, an option of `add_hands`) turns the thumb at its first joint straight toward
  the first finger's line: from 43 or 44 degrees off it, by 23 or 24. A first try turned it only within the palm's
  plane (12 degrees of 26 or 27) and closed little of the gap, because the base thumb stands off the palm as well as
  across it.

| Body | Near triangles | Bytes (limit 520,000) | Picture quality |
| --- | --- | --- | --- |
| walker-1 | 6,491 | 517,620 to 518,044 | 62 |
| walker-2 | 6,369 | 517,116 to 517,224 | 62 |
| walker-3 | 6,211 | 519,680 to 519,716 | 66 |
| walker-4 | 6,425 | 518,812 to 518,748 | 54 |

Far triangles 1,686 or 1,687 (limit 1,740). The picture qualities are round 3's.

Pictures: `docs/board/looks/people-rest-hands-at-work/round-4.jpg`, with a close cell of walker-1's waving hand and of
the right hand shown, each at about 1.3 m (the wave's frames aim higher and toward the raised hand; the shown hands'
row is filmed from 2.5 m so both hands stay in the frame); and `docs/board/looks/people-rest-hands-close/round-4.jpg`,
the hands at rest, because the resting thumb changed.

## Round 5: elbows that keep their thickness, a hand that stays in its cuff, and open fingers apart (12 December 2026)

The look judge held round 4 (c/look-verdicts bafd931db): the wave (3) and the shown hands (3) now read, and the shown
hands stay at chest height, but the sleeve broke at the bent elbow (a dark flap on walker-1, a square box and a rod-thin
upper arm on walker-3, walker-3's left forearm squashed into a flat wedge), and in the close cell walker-1's hand sat on
the rim of its cuff over the empty inside of the sleeve. The waving fingers were held together and curled at the tips.
The resting hands rose to 4; the resting hand is unchanged in this round.

- **Gentler elbows, no turn at the elbow.** Round 4's elbows bent 93 to 95 degrees, and its shown hands turned the
  forearm 0.3 radian off the upper arm's line at the elbow. The poses were searched again (the same script, see round 4)
  with the elbow bent no more than about 75 degrees, the forearm within 0.1 of the upper arm's line, and the wrist bent
  0.2 at most each way.
  - The wave: upper arm (pitch, yaw, roll) -1.06, 0.71, 0.15 (round 4: -0.81, 0.13, 0.89); forearm -1.25, 0, 0.1
    (-1.68, 0.02, 0.2); hand -0.2, -0.17, 0.15 (0, -0.15, 0.15). The elbow stands 0.12 to 0.14 m below the shoulder
    and the wrist 0.04 to 0.06 m above it; the elbow bends 73 to 75 degrees. The wave rocks the hand at the wrist, side
    to side in the palm's plane (0.15 radian of the hand's pitch), instead of turning the forearm at the elbow by 0.25.
    The waving palm lies within 12 degrees of forward (18 as the hand rocks).
  - Shown hands: upper arm -0.66, 0.86, -0.34 (round 4: -0.55, 0.06, 0.01); forearm -1.25, 0, 0.1 (-1.72, 0.3, 0.3);
    hand -0.2, -0.07, 0.15 (-0.42, -0.49, 0.3); the left arm mirrors them. The hands stay at chest height (0.13 to
    0.16 m below the shoulder, 0.31 to 0.36 m out from it); the elbow bends 73 to 75 degrees and the wrist 12 to 15
    (round 4: 31). A shown palm faces forward, 13 to 17 degrees up and 13 to 25 degrees in; the fingers point out
    rather than up, because pointing them up needs the wrist bend that lifted the hand out of its cuff.
- **Open fingers apart and straighter.** The open shape takes back a little of the base hand's curl at the outer
  joints (index and middle -2, -5, -6 degrees; ring and little finger 0, -4, -6; thumb 0, 0, -4; round 4: 0 to 5) and
  turns each finger away from the middle finger at its first knuckle by a quarter of the base hand's spread
  (`OPEN_GATHER` -0.25; round 4: 0). The open shapes move 255 to 259 points a hand, at most 0.074 to 0.097 m.

| Body | Near triangles | Bytes (limit 520,000) | Picture quality |
| --- | --- | --- | --- |
| walker-1 | 6,491 | 518,044 to 518,048 | 62 |
| walker-2 | 6,369 | 517,224 to 517,220 | 62 |
| walker-3 | 6,211 | 519,716 to 519,720 | 66 |
| walker-4 | 6,425 | 518,748 to 518,744 | 54 |

Picture: `docs/board/looks/people-rest-hands-at-work/round-5.jpg`. The wave's row ends in walker-3's waving arm at about
1.3 m; the shown hands' row, filmed from 3 m so that both hands stay in the frame, ends in walker-3's left hand and
walker-1's right at about 1.3 m. The rest sheet is not sent again: the resting hand did not change.

## Merge: what goes to integration (12 December 2026)

After round 5 the Director took the look judge's split: this card merges with the resting hands and the skirt (both
passed at 4), and the wave, the shown hands, walker-3's elbow and walker-1's cuff go on in PEOPLE-WAVE-AND-SHOWN-HANDS,
together with the other bodies' waves. The Director asked that the wave and the shown hands be no worse than on
integration, which still has the poses from before this card with the fingers open: the look judge scored those poses
2 for the wave and 2.5 for the shown hands (round 3, the same poses with the fingers open).

- **The wave is round 5's** (look judge 3.5; round 4 3): upper arm -1.06, 0.71, 0.15; forearm -1.25, 0, 0.1; wrist
  -0.2, -0.17, 0.15, rocking 0.15.
- **The shown hands are round 4's** (look judge 3; round 5's wider pose 2.5 read as a shrug): upper arm -0.55, 0.06,
  0.01; forearm -1.72, 0.3, 0.3; wrist -0.42, -0.49, 0.3 (round 5: -0.66, 0.86, -0.34; -1.25, 0, 0.1; -0.2, -0.07,
  0.15). The bodies stay round 5's; the shown hands' row of the work sheet is filmed from 2.5 m again.
- Not in this merge, left to PEOPLE-WAVE-AND-SHOWN-HANDS: walker-3's sleeve at the elbow (his shoulders and elbows
  were set on his arms' upper edges, 4 cm outside the arm's middle on the front photograph, and his upper arms are
  1.4 to 1.9 cm thick because the arm runs into his vest there) and the cuff (its closing disc is painted in the
  wrist's skin and shows as the pink inside of an empty sleeve when the wrist bends). A first try at both, unfilmed and
  unjudged, is kept on the local branch `wip/PEOPLE-WAVE-AND-SHOWN-HANDS-r6`.

The work sheet of what merges was filmed (`.evidence/work-m1`): the four waves as in round 5, and the shown hands
raised in front of the chest, palms forward, as in round 4.
## Round 1 checks (12 December 2026)

On the lane with integration 327be815f: 57 of 58 suites passed in one run (the four guards, `test-story-people`,
`test-people-whole`, `test-people-motion`, `test-people-bodies`, `test-walker-looks`, `test-walk-solids`,
`test-crew-motion`, `test-night-1-easy`, `test-town-outposts-scene`, `test-old-smoke`, `test-feature-flags` and the
rest of the people list); the build passed; the scene `people-ground` passed. `test-scablands-drawn-feet` failed on
its timing under load (twelve river shifts 0.167 ms against 0.15; DRAWN-FEET-TIMING-UNDER-LOAD) and passed alone
(0.121 ms). The scenes `story-night-5` and `story-day-4` stopped while the browser was starting ("Runtime.evaluate
timed out", three heavy jobs running) and both passed when run again.

## Round 2 checks (12 December 2026)

The same list as round 1, 58 suites in one run: 57 passed and `test-walk-solids` stopped on walker-1's cart outline in
Night 2 (see Night 2's walk outlines above). After the outlines were cut again, `test-walk-solids` passed, with
`test-story-people`, `test-open-routines`, `test-repo-hygiene`, `test-repo-hygiene-rules`, `test-review-evidence`,
`test-board` and `test-boarding`. The build passed, and the scenes `story-night-5`, `story-day-4` and `people-ground`
passed at the first try.

## Round 3 checks (12 December 2026)

The same list as rounds 1 and 2, 58 suites in one run: 57 passed and `test-walk-solids` stopped on walker-1's cart
outline again (the bodies' hands changed). After the Night 2 outlines were cut again (one row, `["cart",-4,4,-2,-1]`
and `["cart",-4,4,1,2]` joined as `["cart",-4,4,-2,2]`), `test-walk-solids` passed (40 checks). The build passed, and
the scenes `story-night-5`, `story-day-4` and `people-ground` passed at the first try (soles within 0.2 cm of the
drawn ground). The lane stands on integration 327be815f; integration has moved since, and of the card's files only
`docs/board/board.yaml` changed there.

## Round 4 checks (12 December 2026)

The same list, 58 suites in one run, all passed, with the Night 2 outlines first cut again for the changed hands
(walker-1's cart: `["cart",-4,4,-2,2]` and `["cart",-3,4,-2,2]` each split into two spans,
and `["cart",-1,3,-2,-1]` and `["cart",-1,3,1,2]` gone). The build passed, and the scenes `story-night-5`,
`story-day-4` and `people-ground` passed at the first try (soles within 0.2 cm of the drawn ground).

## Round 5 checks (12 December 2026)

The same list, 58 suites in one run, all passed; the Night 2 outlines, cut again after the rebuild, did not change. The
build passed, and the scenes `story-night-5`, `story-day-4` and `people-ground` passed at the first try.

## Merge checks (12 December 2026)

With round 5's wave and round 4's shown hands on round 5's bodies: the same list, 58 suites in one run, all passed; the
build passed, and the scenes `story-night-5`, `story-day-4` and `people-ground` passed at the first try. The record
checks (`test-review-evidence`, `test-repo-hygiene`, `test-repo-hygiene-rules`, `test-board`, `test-boarding`,
`test-story-people`) passed.
