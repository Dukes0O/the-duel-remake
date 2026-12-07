# ASH-VEHICLES: scout bike, round 1

The soot-black scout shares the accepted Home Ground TC90 geometry and rider fit. The existing Ash rider reaches both grips and pegs. Its heat-blued saddlebag pot reuses the buggy's coal, cinders and shadowless light. The pot, leather carrier and mounts are additions absent from the TC90 photograph; no new reference images were downloaded or generated. The scout and actual Ash checkpoint lead draw the bike behind `ash-vehicles`. The checkpoint uses the lightest existing class, the Sirena. Speeds, health, armour and weapons are unchanged. There is no garage, race or home-car entry.

All 113 suites passed on game commit `0bfd78223`, including the four guards, named vehicle suites and every older suite naming a changed file, with all four full long encounter suites. The build, memory-only browser checks, board and evidence checks passed. Independent review cleared the repeated-pose allocation fix. Exact mesh buffers preserved the Home Ground bike, buggy and crate geometry against `771dedb9c`. Hygiene allows exactly the requested `scout-round-1.jpg`; positive and raw-frame rejection fixtures keep that exception narrow. No assertion or size limit was loosened.

The sheet shows day/night alongside and first sight at 250 m. Quiet Performance with the scout and four buggies moving at night: median 16.7 ms, p95 16.8 ms, longest 16.9 ms; world build 377 ms, on external displays with the laptop panel off. The map timing check failed under shared load, then passed unchanged alone at 14.5 ms against 40 ms; `QA-SCABLANDS-MAP-TIMING` records the follow-up.

Removed: Dusthawk drawings for the scout and Ash checkpoint lead when `ash-vehicles` is on. The Ash bike omits the jerrycan; the Home bike keeps it. No replay fingerprints or world signatures changed. This visual change adds no event or sound cue.

## For Claude to run

- Judge `docs/board/looks/ash-vehicles/scout-round-1.jpg` against the existing TC90 reference.
- Drive the scout and actual Ash checkpoint with `ash-vehicles` enabled. The picture scenario is `ash-scout-bike`; `ASH_SCOUT_TIMING=1` selects the headed five-vehicle night sample.
- Bring current integration into this lane on the laptop and run the merge checks. This lane started at `771dedb9c` and has not merged integration. The ember hauler waits for the scout verdict.
