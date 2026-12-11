Status: in progress (cause narrowed, not mended; a second browser hour is needed)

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
