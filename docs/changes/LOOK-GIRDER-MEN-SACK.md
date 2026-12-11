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
