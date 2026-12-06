# ASH-VEHICLES: scout bike, round 1

The scout shares the accepted Home Ground TC90 frame, tank, wheels and rider-fit function. Its soot-black finish has ash in the seams, stitched leather and a heat-blued saddlebag pot. The pot uses the buggy's coal, cinders and short shadowless light. The pot, leather carrier and mounts are additions not shown in the TC90 photograph. No images were downloaded or generated.

The existing Ash raider sits on the saddle with both gloves at the grips and boots at the pegs. The scout and actual Ash checkpoint lead use the bike behind `ash-vehicles`. The checkpoint uses the Sirena's lightest existing physics class. Speeds, health, armour and weapons are unchanged. The bike has no garage, race or home-car entry.

Checks and pictures are in progress. Independent code review found no remaining fault after the repeated-pose allocation fix. Exact mesh-buffer comparison against `771dedb9c` preserved all Home Ground bike, buggy and crate geometry. The new test checks shared wheels, grounding, routing, unchanged checkpoint rules, glove and boot contact, and repeated-pose stability.

Removed: the scout's Dusthawk drawing when the switch is on. The Ash bike omits the Home bike's jerrycan; the Home bike keeps it. No replay fingerprints or world signatures were changed. No existing test assertion was loosened. This visual change adds no event or sound cue.

## For Claude to run

Judge `scout-round-1.jpg`, then drive the scout and an Ash checkpoint with `ash-vehicles` enabled. The picture scenario is `ash-scout-bike`; `ASH_SCOUT_TIMING=1` selects the headed five-vehicle night sample. Integration advanced after this lane started at `771dedb9c`; bring it current and run the merge checks on the laptop. The ember hauler waits for the scout's verdict.
