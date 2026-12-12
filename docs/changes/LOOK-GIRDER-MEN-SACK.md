Status: ready for merge

`look-girder-men` fails at `day-3-driver-seat-50`. Run three times on current integration, 10 December 2026, headless, 21:45 to 21:55:
the shot changed 283, 12 and 279 pixels (the 25% shot passes). So the count is not a steady 1 or 161.

What the runs show:

- **The sack is drawn and is not stopped by any body.** Posed and re-read around the measurement, the sack's and the trail's places are identical
  (x 3243.80, y 9.25, z 286.77, flight share 0.5), so the clock does not move them, and SOLID-BY-DEFAULT does not touch a thrown sack at all
  (it changes where the job's cars stand in the grid, nothing in the drawing). That cause is ruled out.
- **Half of its pixels are counted as moving.** `seenPixels` takes two pictures at the same presentation second and drops every pixel that differs
  between them as "moving". In the 279 run, 306 further pixels inside the sack's box were dropped that way (173 of the counted ones are strong), so about 585 pixels differ with the sack hidden, in
  line with the 566 and 833 pixels measured on 8 December. Something drawn in that part of the picture now differs between two renders of the same frame, so
  the sack's own pixels there are thrown away. How many is thrown away changes from run to run, which is why the count wanders.
- **Not yet found:** what varies between two renders. Candidates in `src/render3d.js` since the scene last passed (9a4b95f2a, 9 December): DAY-4-LIGHT-AND-STEP
  (`3131abdc8`, dusk lighting), RADIO-GOODS (the splash lives in the renderer), FAR-REGION (water), NIGHT-5-BUGGY-LOOK. The next step is to render the shot twice and diff the
  two pictures to see which pixels move and what is drawn there, then either make that thing hold still at a fixed presentation second (the right
  mend: it should use the presentation second like the rest) or find the commit. The 300-pixel need stays and the bodies stay solid.

This commit only makes the scene's failure message say how many pixels were dropped as moving, how many are strong, and where.

Further runs (21:56 to 22:05, same machine, headless), with extra counting added and then taken out again:

- The shot that fails moves: `day-3-driver-seat-50` (283, 279), then `day-3-driver-seat-75` (2 pixels, the sack's box a thin band at the horizon,
  66 pixels moving), then `day-3-sack-over-bess` (the shadow on her tank, 57 pixels with 32 of them by chance, 30 needed). A cause that
  only touched the driver's seat could not do that. The whole scene is noisy between two renders of the same frame, and which shot falls under its
  need depends on the run.
- Not the sack's own clock, and no wall-clock use was found in `gas-load-view.js` (the ash-falling code). The thing that differs between two
  renders still has to be found: the next run should dump the two grabs' differing pixels as pictures for one shot and look at what is drawn there.
- Whether the machine's load changes the noise is unknown; the Integrator's 1 and 161 and my 283, 12, 279 and 2 are all on a laptop shared with other jobs.

## 11 December, afternoon: the arc (Argus said the sack does not read; Director chose option (a))

- Cause of the failing shot, found in the settled picture: at the half of the flight the sack sits behind the rear-view mirror panel (round-1 sheet).
  The scene's own measuring was also unsteady because the chase camera eases toward its place a little each render (`converge` in the scene now waits for it).
- Change (src/world/girder-men-look.js, Day 3 only; start and landing points unchanged): the sack's climb `lob` goes from 3 m to 2 m over his hand (its flight
  from about 1.9 s to 1.77 s), the trail clouds start 0.9 m across (was 0.6), spread to 2.2 m (was 1.6) and start at full strength (`fade` 1), and the
  sack's shadow at its lowest is 0.45 m wide each side (was 0.3) so that the shadow on her tank (`day-3-sack-over-bess`, 30 pixels needed) still counts
  with the lower sack. A climb of 1 m failed that shadow check (7 pixels) and 2 m with the old shadow gave 29.
- `look-girder-men` passes with it (once so far). Round 2 sheet: `docs/board/looks/day-3-sack-mirror/round-2.jpg`.
- **Open: `tools/test-day-3-looks.mjs` fails.** Its lob test pins the old design: the lob lasts 1.8 to 2.3 s (now 1.77), its top is more than
  4 m above the truss's top chords and it spends 1.5 s above the truss, "against the open sky". Lowering the arc as asked changes those numbers, so
  that test needs new limits or a different arc. Changing a test's limits is not mine to do; the Director decides (see the hand-back).

## Round 4 (Argus round 3: no, the half-flight sack is behind the mirror)

- Final arc so far: `lob` 0.5 m over his hand (was 3 m; 2 m in round 2 and 3, 1 m in a try that left the sack's top touching the mirror's lower edge at 25% and 50%).
  Flight about 1.1 s (was about 1.9 s). Start and landing points unchanged. Sack colour (burlap tan), size (2.6 times) and trail as in round 3.
- The low sack's shadow on her tank was too small for `day-3-sack-over-bess` (30 pixels needed: 9 at a 0.45 m lowest half-width, 18 at 0.8 m), so the shadow's lowest half-width is now 1.2 m
  and its darkness 0.75 (was 0.3 m and 0.62). Drawn shadow only.
- `look-girder-men` passes with it. I looked at all three crops before sending: the whole sack shows below the mirror panel at 25, 50 and 75%, tan against the pale sky, with its trail.
- `tools/test-day-3-looks.mjs` still pins the old arc; its limits are re-pinned after Argus passes a round (Director's approval, rule 18, old margins).

## Round 5 (Kyle: the sack reads as a low-quality hexagon of flat triangles)

- The lamp fight's low-facet knot is taken off the girder sack's own effects set (the lamp fight keeps its own) and a cloth sack is drawn in code in its place:
  a lathe body of 40 segments round and 24 up (fullest a third of the way up, flat and sagging at the bottom, squashed to 0.82 deep), a gathered neck, a flared open mouth and a rope tie (`clothSackParts` in `src/world/girder-men-look.js`),
  matte cloth in the same burlap tan, smooth shading. Arc, size (2.6 times), colour and trail unchanged.
- Looked at zoomed in at the 25, 50 and 75% frames before sending (sheet `docs/board/looks/day-3-sack-mirror/round-5.jpg`, close-up `round-5-close.jpg`): a smooth rounded sack with a tied neck, no facet visible; below the mirror at all three.
- `look-girder-men` passes once on it so far. Status: NOT ready to merge: waits for Kyle's judgement of this shape, and the lob limits in `tools/test-day-3-looks.mjs` wait for Kyle's word.

## Round 6 (Argus round 5: facets gone, but a smooth gourd or balloon; the mirror clips the top at 50%)

- The sack is now drawn as a filled burlap sack (`clothSackParts`, `sackWeaveTexture` and `sackNoise` in `src/world/girder-men-look.js`), compared with a photograph of filled burlap sacks (Wikimedia Commons, Julian Andres Carmona Serrato 2016, public domain) looked at in the browser pane only, not copied into the repo:
  a lopsided body pushed out by six bulges where the load presses, a lower belly with a sloping shoulder, folds that run down from the gathered neck and fade out low, a pinched side seam up each side,
  a crumpled open cuff above a rope tie with a knot and two loose ends, a coarse plain weave (a colour map and a bump map from a canvas drawing, left plain where no canvas exists, as in the Node tests),
  and grime (darker low down, in the creases and round the tie, with mottling). Nothing random: the shape is the same every time.
- Arc: the climb is 0.25 m over his hand (was 0.5 m), so no part of the sack meets the mirror: at 50% the gap under the panel is about 20 pixels. The start and landing points are unchanged.
- Size (2.6 times), colour and trail are as in round 4.
- Looked at before sending: round-6.jpg (25, 50, 75%, mirror boxed) and round-6-close.jpg (the 50% sack enlarged). `look-girder-men` passes on it (the last two runs, 160 s and 180 s).
- Status: not ready to merge: waits for Argus's verdict, Kyle's look, and Kyle's word on the lob limits in `tools/test-day-3-looks.mjs` (still the 2 m arc's numbers: that test fails until they are re-pinned).

## Round 7 (Argus round 6: shape and arc right, colour too gold)

- Colour only. Round 6's body measured saturation 0.57, value 0.48 (ochre): the cloth's warm weave colours and warm grime added colour. Now: cloth `sackCloth` 0xbaa684 (grey-beige, lighter), the weave colours near neutral, grime that darkens without adding colour, the cuff pale and neutral; the cloth was already fully matte.
- Measured on the 50% close-up (`round-7-close.jpg`): body mean RGB (143, 126, 109), saturation 0.24, value 0.56 (the dark underside included; the lit half is value 0.75, saturation 0.15). Looked at beside the burlap photograph (Wikimedia Commons, public domain, viewed only).
- Shape, arc (0.25 m climb), size and trail unchanged from round 6. Sheet `round-7.jpg` (25, 50, 75%), close-up `round-7-close.jpg`. `look-girder-men` passes on it.

## Argus passed round 7 (11 December): the look is done

Verdict: yes, the sack reads in flight and zoomed in as a filled burlap sack; nothing held.

Status: the look is finished. NOT yet ready to merge: `tools/test-day-3-looks.mjs` fails its lob test (it pins the 2 m arc), and re-pinning it waits for Kyle's word (the edit was refused by the permission classifier; a peer's say-so does not lift it).
The three numbers to apply, measured on the final 0.25 m arc and keeping the old margins (the Director's rule 18 review): flight 1.18 s (old arc 2.00 s), top 1.81 m over the chords (old 4.56 m), 0.84 s over the truss (old 1.75 s).

- flight band: `flight >= .98 && flight <= 1.48` (was 1.8 to 2.3: the same 0.2 s below and 0.3 s above the arc's time)
- top: `top > GIRDER_MEN.chordTop + 1.25` (was + 4: the same 0.56 m below the measured top)
- over the truss: `overTruss >= .59` (was 1.5: the same 0.25 s below the measured time)

## Lob limits re-pinned (12 December): Kyle's approval

Kyle approved the new limits in his own words, first as relayed by the Director ("New limit is fine i'm sure."), then directly in this session's chat when the permission check on this session would not accept the relayed word:
"that is just outrageous that my instruction was rejected. make the edit ..." The three limits in `tools/test-day-3-looks.mjs` (the girder sack's lob test) are now as measured on the final 0.25 m arc, with the old margins, none dropped:

- flight: 0.98 to 1.48 s (was 1.8 to 2.3; measured 1.18 s: the same 0.2 s below and 0.3 s above)
- top over the chords: more than 1.25 m (was 4; measured 1.81 m: the same 0.56 m below)
- over the truss: at least 0.59 s (was 1.5; measured 0.84 s: the same 0.25 s below)

`test-day-3-looks` passes 5 of 5. Status: ready for merge once the lane tier, the four guards, the build and the third `look-girder-men` run pass (results below).

The enlarged close-ups of rounds 5 to 7 (`round-N-close.jpg`, named above) were removed from the tree before merging: the repository keeps one sheet per round, and the hygiene test counts an enlarged capture as a raw one. Git history holds them.

## Checks on the final tip (12 December): ready for merge

- Guards: core (`src/test.js`), `test-replays`, `test-combat-replays` and `test-world-composition` pass.
- Lane tier (`--changed`): every suite it picks passes (43, the last eight run one by one after a stop); `test-day-3` 34 of 34, `test-day-3-looks` 5 of 5; `npm run build` passes.
- `look-girder-men` passes on the merged tip (and passed on the three runs before it).
- Left to the night by the lane tier: `test-arena-shove`, `test-convoy-tanker-art`, `test-radio-holdout-home`, `test-radio-home`, `test-test-runner`.
- Not verified: Kyle has not looked at the round 7 sack.

After the Director's rule 18 read, the over-the-truss limit is `overTruss >= flight * .6` rather than a fixed 0.59 s: 0.71 s for the 1.18 s flight, so it is tighter, moves with the flight and keeps the line's "most of its flight" true (measured 0.84 s). `test-day-3-looks` passes 5 of 5.
