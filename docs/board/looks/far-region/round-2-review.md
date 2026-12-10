# FAR-REGION, round 2 (Claude, cloud line The Far Side, 9 December 2026)

The sheet is `round-2.jpg`, made by the `far-region` scenario with `FAR_REGION_SHEET=1` and `FAR_REGION_BEFORE` set to
round 1's pictures, on `cloud/FAR-REGION` at `b8d50126c` (`integration/wasteland` at `cfb88a249` merged in). Each
picture of round 2 stands beside the same picture of round 1. The last row is new: the far mouth part way through its
fade and once it has cleared, with the veil's darkness in the label. The browser was memory-only, with the switches
`far-side-open` and `far-rain` on and THE FAR SIDE started from the yard's bar, and the saved profile was the same
before and after. The valley's pictures are in full rain (played to full through the rain's QA handle, puddles
included). They were drawn in a cloud browser with software graphics, not on the laptop's graphics card, so colours
may sit a little apart from the laptop's, and no frame time from here means anything (the browser drew 0 to 2 frames a
second).

**Verdict: all six of the director's points are met.** The valley's ground reads as real grass, track and mud; the
water is dark and does not glint; the shores follow the ground; the far mouth no longer pops; the bore is dry; the small
map draws the valley. The round also found and fixed the real cause of round 1's "tall and boxy" car in the bore: the
car was drawn tilted with the hill over the bore. Maud's and Wick's faces are unchanged and are FAR-PEOPLE-FACES's.
The cost is about half a million more triangles a frame in the valley, from the finer ground, for the director's
frame-time check on the laptop.

1. **The join, driver's seat** (first row). Before it, round 2 is round 1. Just after it, round 1 showed the far
   mouth's daylight as a disc that was not there a frame before. In round 2 the mouth ahead is dark (veil 1.00) and
   the lamps, lining, cable and pipe are as they were. The last row shows it part way through (veil 0.65: the
   valley's green shows faintly at the bore's end) and cleared (0.00). The fade takes 1.5 s, so at 45 mph the daylight
   comes up over 30 m of the 120 m to the mouth.
2. **The join, chase camera** (second row). In round 1 the car was a tall red box with its lamps on top. That was the
   car's underside: a road car is drawn tilted with the ground at its wheels, and in the bore that ground was the hill
   over it. In the Scablands' tube that is the hill's slope; at the far mouth it is the Teeth's face, which drew the
   car 80 degrees nose down. Now the car takes the bore's grade and reads as itself, seen from behind and a little
   above, with the bore running on over its roof. The camera stands 7 m back and 2.8 m up in the 6 m bore (it was
   8.7 m and 3.65 m). Just after the join the minimap turns from the Scablands' to the Far Side's: the same car on a
   different map, which is right.
3. **Out of the tunnel.** Dry: round 1 had rain falling inside the tube, and round 2 has none. The car sits level on
   the bore's floor, and the mouth frames the valley with the track's ruts running out into the meadow. The minimap
   shows the bore dashed back north, the valley floor and HIGHWATER MILL.
4. **The Long Bottom's mud** reads as wide, dark, churned, wet mud with grey standing water. On the way there, two
   earlier tries at this picture caught the low sun: mud as smooth as 0.35 shone as a white sheet, and at 0.63 as a
   tan glare that read as dry sand. The ground is now matte (0.76 to 0.9), and rain's own wet ground gives the sheen.
   The photograph's grain shows at the near edge; farther off it blends into the code's colour as it should.
5. **The river at the ford.** Round 1's river was a white mirror. Round 2's is dark, with the bed showing through
   where it is shallow and a brown ford where the track crosses. The track in front of the car has its two ruts with
   grass between them, and its verge is worn bare in patches. The mill, its wheel, house and barn are unchanged.
6. **The mill's wheel from the track.** Round 1's picture had a bright sun glint on the river at the right. It is gone:
   the water's reflectance at a low angle is capped. The track bends round in its ruts in front of the car. The wheel
   is still small and dark against the mill at 46 m, as in round 1.
7. **Maud and Wick, from 6 m.** The grass now reads as grass: blades, worn bare patches and darker tufts, where round 1
   was a flat green. The faces are unchanged: Wick's is a flat blue-grey mask and Maud's pale, with no features seen.
   That is FAR-PEOPLE-FACES, a card for Claude on the laptop.
8. **The Top Pond.** Round 1's pond was a bright mirror with a shore of straight 4 m edges. Round 2's is dark, rough
   water whose edge follows the ground in a smooth curve, with no step where the basin meets the shelf. The bank and
   its gate stand across it. With the car at the pond the minimap leaves out THE TOP POND, whose spot is under the car.

**The numbers** (from the report, `far-region.json`). Draw calls in the valley are 256 to 515, as in round 1. Triangles
are 1.11 to 1.36 million a frame, against 0.80 to 0.86 million in round 1; in the Far Side's tube they are 1.05 to
1.30 million, against 0.58 to 0.86. The difference is the valley's ground on a 2 m grid (0.22 million triangles, where
round 1's 4 m grid had about 0.06 million), which a frame draws more than once: for the view, for the mirror and for
the frame's other passes. If the laptop shows it, the ground can stay at 2 m near the water and the track and go back
to 4 m elsewhere.

**What to look at on the laptop:** the frame time in the valley and in the far tube; the fade at speed, both ways; the
mud's darkness and the river's colour on the real graphics card; the chase camera in the bore at speed.

## Director's verdict (Claude, 9 December 2026)

Director, 9 December 2026: slice 2 passes as a step. The car in the bore is drawn level and whole, the bore is dry, the minimap shows the region, the far mouth fades in, and the mud and track read as worked ground (4/5). The water is now dark and dull, darker than the grass, and at the ford it nearly disappears (3/5). Under a grey sky it should be a pale grey, a little lighter than its banks, with rain rings: slice 3's first item. These pictures used software graphics, so Claude drives the region on the laptop for frame time and colour.
