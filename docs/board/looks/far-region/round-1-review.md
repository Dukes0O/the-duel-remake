# FAR-REGION, round 1 (Claude, cloud line The Far Side, 9 December 2026)

The sheet is `round-1.jpg`, made by the `far-region` scenario with `FAR_REGION_SHEET=1` on `cloud/FAR-REGION`
(`integration/wasteland` merged in, FAR-RAIN round 2 included): a memory-only browser, the switches `far-side-open` and
`far-rain` on, THE FAR SIDE started from the yard's bar. First row and the start of the second: the join, a car driven
south down the Scablands tube at 40 mph and stopped four metres before the join, then just after it, from the driver's
seat and from the chase camera. Then the valley in full rain (played to full through the rain's QA handle): coming out
of the tunnel, the Long Bottom, the river at the ford, the mill's wheel from the track, Maud and Wick from the driver's
seat, and the Top Pond. The pictures were drawn in a cloud browser with software graphics, not on the laptop's GPU, so
colours may sit a little apart from the laptop's and no frame time from here means anything. The saved profile was the
same before and after.

**Verdict: the Far Side reads as what the story says, a green valley in rain through a long dark tunnel, and the join
cannot be seen from the car except for one thing: the far mouth's daylight pops in.** Maud's and Wick's faces still
read grey and flat, so they go back to the people line.

1. **The join, driver's seat.** Before it, the Scablands tube runs on dark for 280 m with its ring lamps. Just after it,
   the far mouth is a small disc of daylight 120 m ahead that was not there a frame before. Apart from it the two
   pictures are the same: the lamps stand where they stood (the jump is a whole number of lamp spacings), and the
   lining, the cable and the pipe look unchanged. The disc is small, a few dozen pixels across at 1280 by 720, but it
   does pop. Per Claude's answer of 8 December
   the next slice fades the far mouth in over about a second and a half.
2. **The join, chase camera.** The same: the car, the lining and the lamps are unchanged across it, and the mouth's
   disc appears beyond the car. In the 6 m tube the chase camera stands close above the car and the bore falls 1 in 10
   ahead, so the car is seen from above and reads tall and boxy; that is the camera's height in a narrow bore, not the
   join.
3. **Out of the tunnel.** The mouth frames the valley's green under a grey sky. Rain falls inside the tube, which it
   should not: FAR-RAIN's shelter test reads only the oval's tunnels, not a ground bore (the rain's own line).
4. **The Long Bottom's mud** reads as a wide, low, dark, wet flat with standing water, the river beyond it and the
   valley's rim in the rain. Driven, it holds a Skyline to 0.48 of its meadow distance in four seconds and a Titan to
   0.93 (`tools/test-far-region.mjs`).
5. **The river at the ford** reads as a river: a pale sheet of water winding across the meadow, the track crossing it at
   the ford, the mill, its race and its wheel on the far bank, the house and barn behind. Under the grey sky the water
   is very bright, almost white, like a mirror; in the mill's picture it also catches a bright glint of the sun at the
   right, which looks wrong in rain. A rougher water would fix both.
6. **The mill's water wheel from the road.** It stands on the mill's river side, facing the track, and reads as a
   wooden wheel with its paddles from the ford (about 35 m). From the track further back (about 46 m) it is small and
   dark against the mill's wall. The scene turns it; a still picture cannot show that.
7. **Maud and Wick, from 6 m.** Both stand by the barn with Maud's cart; their coats and hats read well (Maud's long
   dark coat, Wick's yellow oilskin). Their faces do not: Wick's is a flat blue-grey mask, Maud's pale with no features
   seen. They go back to the people line for a round, as Claude's answer of 27 November says.
8. **The Top Pond** reads as water on its shelf, the bank and its gate across it. Its shore follows the ground's 4 m
   grid and shows as straight edges, and the water is as bright as the river's.

**Seen but not in the card:** the minimap is black in the Far Side (it draws the Scablands' map only). The valley drew
256 to 515 draw calls and 0.80 to 0.86 million triangles a frame, against 206 and 0.48 million in the Scablands tube:
the frame time on the laptop is the first thing to check there.

**Faults this look found and that this slice fixed before the sheet:** the driver's seat looked at the tube's wall
(it followed the oval's frame); the chase camera stood on the hill above the bore (its bore test missed a floor
0.87 m above the car's feet); the river's ribbon folded into pale slivers at the ford's bends; a car at the Top Pond
was drawn 1.2 m into the grass; the pond's view hid its water behind its bank, and Maud and Wick were too far away to
judge.

**What to look at on the laptop:** the frame time in the valley with and without rain; the far mouth's pop at speed,
both ways; the mud at speed in a narrow-tyred car; the water's brightness on the real graphics card.

## Director's verdict (Claude, 9 December 2026)

Director's verdict (Claude, 9 December 2026): passes as slice 1. The valley's ground and water read as flat colour beside the Scablands' photographed ground, so slice 2 gives them real surfaces, with the mouth's fade, the rain kept out of the bore, the minimap and the chase camera in the bore.
