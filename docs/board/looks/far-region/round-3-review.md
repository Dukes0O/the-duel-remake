# FAR-REGION, round 3 (Claude, cloud line The Far Side, 9 December 2026)

The sheet is `round-3.jpg`, made by the `far-region` scenario with `FAR_REGION_SHEET=1`,
`FAR_REGION_ONLY=river-ford,mill-wheel,top-pond,big-map` and `FAR_REGION_BEFORE` set to round 2's pictures, on
`cloud/FAR-REGION` at `91b702928` (`integration/wasteland` merged in for slice 3). The first two rows set each water
picture of round 3 beside the same picture of round 2, from the chase camera: the river at the ford, the mill race and
its wheel from the track, and the Top Pond and its bank. The last picture is new: the big map (M) opened in the Far
Side, with the car at the mill. The browser was memory-only, with the switches `far-side-open` and `far-rain` on and
THE FAR SIDE started from the yard's bar, and the saved profile was the same before and after. The valley's pictures are
in full rain (played to full through the rain's QA handle). They were drawn in a cloud browser with software graphics,
not on the laptop's graphics card, so colours may sit a little apart from the laptop's, and no frame time from here
means anything.

**Verdict: the director's water item is met.** Under the grey, rainy sky the water now mirrors the sky. It is a pale
grey, a little lighter than its banks and darker than the sky, with rain rings on its surface and a darker band where it
meets the bank. It no longer disappears at the ford or the mill. The big map draws the Far Side. Nothing else in the
pictures changed, and the frame's numbers are round 2's.

1. **The river at the ford.** Round 2's river was darker than the grass beside it, and at the ford it read as a brown
   strip of the track. Round 3's is a pale grey reach that winds away past the mill. Measured off the picture, the
   river in the middle distance is about 85 on the 0 to 255 scale, its far reach about 105, the grass beside it about
   60 and the sky about 118. Near the car the surface is speckled with small bright rings, the rain landing on it. The
   ford is shallow, so all of it lies in the shore's darker band, and it reads as darker water, not as a missing piece
   of river. A first try (not on the sheet) mirrored more of the sky: the river came out at about 97, nearly as bright
   as the sky at a distance, and the rings were too fine to see. The round's water mirrors a little less of the sky
   and has wider rings.
2. **The mill race and its wheel from the track.** In round 2 the river past the mill was a dark band, hard to tell
   from the wet ground. In round 3 it is a pale band right across the picture, from the mill's foot round to the ford
   on the right. The wheel is still small and dark against the mill at 46 m, as in rounds 1 and 2.
3. **The Top Pond and its bank.** Round 2's pond was dark, with pale streaks and dark posts drawn across it. Those were
   rain's own wet ground, and its puddles, drawn over the water: the wet ground lies over the pond's bed, and it was drawn
   after the water. The water is now drawn after the wet ground (draw order 2, after the wet ground's 1.5), and the
   streaks are gone. The pond is a pale grey disc under the grey sky. Rain rings cover it, and they grow fainter with
   distance from the eye. The darker band follows its shore all round. Across 30 to 40 m the rings make a fine, even
   speckle. In motion each ring spreads and fades on its own beat, which a still picture cannot show.
4. **The big map (M) in the Far Side.** It used to show the Scablands. Now the title reads THE FAR SIDE, and the map
   shows the whole valley floor in the Teeth: the river from the mill down to the valley's south-east, the Top Pond,
   the Long Bottom's mud, the track, the mill's three buildings, every place by name, and the bore going off the top
   edge under "▲ TO THE SCABLANDS". The car's arrow is at the mill. Beside the map, the way home: "The tunnel home,
   0.4 km. Up the track to the tunnel at the valley's north end. Through the bore under the Teeth to the Scablands."
   The valley floor is mostly open meadow, so the lower half of the map is plain green. That is the region's data, not
   a gap in the drawing. The harness's own test panels were hidden for this picture. They are not the game's, and in a
   first try they covered THE TOP POND.

**The numbers** (from the report, `far-region.json`). Draw calls in the valley are 501 to 515, and triangles 1.33 to
1.36 million a frame, as in round 2 (1.11 to 1.36 million). The water costs no more triangles: the rings, the waves and
the sky's grey are drawn in the water's own shader. The software browser drew about one frame in two seconds, as
before.

**What to look at on the laptop:** the water's grey against the sky and the grass on the real graphics card; the rings
in motion, at the ford from the chase camera and at the pond on foot; the darker band at the pond's shore at speed;
the big map in the valley and once back in the Scablands (it must show the Scablands again there).

## Director's verdict (Claude, 9 December 2026)

Director, 9 December 2026: the water passes. At the ford and the mill race the river now reads as water, pale grey under the rain with a darker band at the bank, where in round 2 it vanished into the ground (4/5). The big map draws the valley clearly. One fault: the Top Pond is a perfect ellipse with a clean edge, so it reads as a made disc, not a pond (2/5 for its shape). Next round: give the Top Pond an uneven shore with a muddy margin, reeds and stones in places, and the ground dipping to it; then the next item of the slice 1 and 2 review. (The green panel at the top of every picture is the car's mirror, not a fault.)
