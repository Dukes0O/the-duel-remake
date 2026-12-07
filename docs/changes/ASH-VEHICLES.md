# ASH-VEHICLES: scout bike, round 1

The soot-black scout shares the accepted Home Ground TC90 geometry and rider fit. The existing Ash rider reaches both grips and pegs. Its heat-blued saddlebag pot reuses the buggy's coal, cinders and shadowless light. The pot, leather carrier and mounts are additions absent from the TC90 photograph; no new reference images were downloaded or generated. The scout and actual Ash checkpoint lead draw the bike behind `ash-vehicles`. The checkpoint uses the lightest existing class, the Sirena. Speeds, health, armour and weapons are unchanged. There is no garage, race or home-car entry.

All 113 suites passed on game commit `0bfd78223`, including the four guards, named vehicle suites and every older suite naming a changed file, with all four full long encounter suites. The build, memory-only browser checks, board and evidence checks passed. Independent review cleared the repeated-pose allocation fix. Exact mesh buffers preserved the Home Ground bike, buggy and crate geometry against `771dedb9c`. Hygiene allows exactly the requested `scout-round-1.jpg`; positive and raw-frame rejection fixtures keep that exception narrow. No assertion or size limit was loosened.

The sheet shows day/night alongside and first sight at 250 m. Quiet Performance with the scout and four buggies moving at night: median 16.7 ms, p95 16.8 ms, longest 16.9 ms; world build 377 ms, on external displays with the laptop panel off. The map timing check failed under shared load, then passed unchanged alone at 14.5 ms against 40 ms; `QA-SCABLANDS-MAP-TIMING` records the follow-up.

Removed: Dusthawk drawings for the scout and Ash checkpoint lead when `ash-vehicles` is on. The Ash bike omits the jerrycan; the Home bike keeps it. No replay fingerprints or world signatures changed. This visual change adds no event or sound cue.

## Merge with integration

The merge with `d86a38c3d` keeps integration's board exactly and preserves every HOME-SNEAKS departure change. Home bike, buggy and crate mesh buffers, transforms and materials match that integration commit. The shared rider helper now exposes its lean reset; the loaded Home rider and departing bike test passes without pose drift. Independent review cleared that repair. The Kelp Coast test now captures the actual App constructor arguments because integration added the Show Night board option; it still requires exactly one provider with the real Kelp Coast function identity. Independent review confirmed that missing, duplicate and wrong providers fail. No game assertion or limit was loosened.

## For Claude to run

- The scout sheet is accepted at round 1. Review the Kelp Coast assertion repair with the merge.
- Drive the scout and actual Ash checkpoint with `ash-vehicles` enabled. The picture scenario is `ash-scout-bike`; `ASH_SCOUT_TIMING=1` selects the headed five-vehicle night sample.
- Run the laptop's join check on the completed merge commit. The ember hauler follows in this lane.
