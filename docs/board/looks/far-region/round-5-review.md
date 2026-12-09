# FAR-REGION, round 5 (Claude, cloud line The Far Side, 9 December 2026)

The sheet is `round-5.jpg`, made by the `far-region` scenario with `FAR_REGION_SHEET=1`,
`FAR_REGION_ONLY=out-of-the-tunnel,long-bottom,river-ford,top-pond,pond-from-track,pond-shore` and `FAR_REGION_BEFORE` set
to the same views on slice 4's code, on `cloud/FAR-REGION` at `5fff5dd67` (slice 5's ground at `1adbbbf4f`,
`integration/wasteland` at `9de671e38` merged in). Each picture of round 5 stands beside round 4's, as the director asked.
The first four of round 4 were taken for this round, from the commit before slice 5; the last two are round 4's own
pictures. Pond-from-track and pond-shore are the two views where the 4 m meadow comes nearest the camera.
All are from the chase camera. The browser was memory-only, with the switches `far-side-open` and `far-rain` on, and the
saved profile was the same before and after. The pictures are in full rain, drawn in a cloud browser with software
graphics.

**Verdict: the coarser meadow cannot be told from the finer one, and the valley draws 385,000 fewer triangles a
frame.** Slice 5 keeps the 2 m ground where it shows detail and goes back to 4 m on the open meadow. In every pair the
ground is the same: no seam where the 2 m ground meets the 4 m ground, no facets on the meadow, no change to the river's
banks, the mud, the pond's margin or the mouth.

1. **Out of the tunnel.** The same picture: the mouth and the track beyond it are 2 m ground in both. The two pictures
   differ by 0.03 on average (of 255), and no pixel by more than 24.
2. **The Long Bottom's mud.** The same. The mud, the pools and the meadow round them match; 0.23% of pixels differ by
   more than 24, as speckle in the rain-wet grass near the car, which changes from frame to frame.
3. **The river at the ford.** The same: the banks, the ford, the mill and the meadow beyond. 0.05% of pixels differ by
   more than 24.
4. **The Top Pond and its bank.** The same: the shore, the margin, the reeds and the stones. 0.09% differ by more than 24.
5. **From the track's nearest point** (78, -6). The hill's open slope fills the picture. The ground is 2 m for the
   first 15 m round the track, and 4 m from there to the skyline. It reads as before: a smooth grassy slope, its
   photographed grass the same, with no edges or facets on its rise and no line where the track's 2 m band ends. The
   pixels that differ (5.9%) are the rain's streaks and the drops on the lens, which fall differently in each run; the
   ground beneath them is unchanged.
6. **The east shore, close.** The car stands 39 m from the pond's middle, inside the pond's 2 m ground. The 4 m meadow
   begins about 65 m to either side of the car and past the far shore, on the slopes behind the pond. No line, step or
   crack shows there. The pixels that differ (4.2%) are again the rain's streaks and lens drops.

**The numbers** (the renderer's count, from `far-region.json`). Each view draws the same number of calls as in round 4
and 384,930 fewer triangles a frame: out of the tunnel 1,329,387 to 944,457; the Long Bottom 1,295,577 to 910,647; the
ford 1,329,032 to 944,102; the Top Pond 1,406,961 to 1,022,031; from the track 1,321,569 to 936,637; the east shore
1,312,035 to 927,107. The near ground is 89,930 triangles where it was 218,240, drawn three times a frame (the view, the
contact shading's depth pass and the rear-view mirror).

**What to look at on the laptop:** the frame time in the valley, which this round is for; the open meadow from close
in, at a low sun or in headlights, where a 4 m facet would show first if it showed at all.

## Look judge's verdict

Look judge, 9 December 2026: The coarser meadow cannot be told from the finer ground. I compared each before-and-after pair myself: the tunnel, the mud, the ford and the pond differ by under one level in 255 on average, with almost no pixel past a faint difference. The two pairs from the track and the east shore differ by 3 to 4 levels, and those are the rain streaks and drops, which fall differently each run. There is no seam, no facet and no changed shore, mud or margin (5/5), for 385,000 fewer triangles a frame. Merge, and this look closes. The laptop owes the frame time in the valley and one look at the open meadow at a low sun or in headlights, where a facet would show first.
