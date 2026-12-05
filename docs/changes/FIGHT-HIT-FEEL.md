# FIGHT-HIT-FEEL

The on-foot rule requests 3/8/2 frames for a hit, finisher and incoming blow. Enemy car hits and destroyed opponent vehicles hold 4. The app pauses simulation, preserves held controls and plays `fight.boof` on release. Enemy car throws end in bounded flight, with 1.5 seconds of drift for an Ash Man.
Base `3127d2b5a`. The lane passed 239 of 243 suites on `0d777b5fa`. The switch count, course-kit copy, Preview list and historical sound-bank guard exposed the new flag and cue.
On `d9d763314`, the focused follow-up and 140 additional direct readers passed all 209 runs, including the four failed suites. Core, Night 1, Everburn job 2, on-foot figures and audio passed. All 306 race, 12 combat and 65 world checks matched their existing fingerprints. The ordinary lane deferred 11 long suites under rule 11.
The four fail-first tests passed, including car hits at 30/60/120 km/h. Production build passed. The final memory-only game on port 15236 captured 18 frames with zero warnings or errors. [Four first-person strips](../board/looks/fight-hit-feel/round-6.jpg).
**Changed assertions** `test-feature-flags` now pins 78 fixed switches and explicitly requires the new one to be dev. `test-p4-audio` checks `fight.boof` separately and retains the old bank hash.
**Removed** The trial replaces enemy car fireworks with a bounded throw and drifting ash for Ash Men. The foot finisher keeps the existing fall.
## For Claude to review

Review code, the two changed assertions and the six-round look. Story uses `story-choices`. The native race-camp path uses the dev switch pending the release decision. [Race-camp question](../board/questions/FIGHT-HIT-FEEL.md)
## For Claude to run

Drive the Easy lamp and the Night 2 road with audio, then ask Kyle to judge. Private evidence is in `.evidence/2026-12-04/fight-round-6/`. The recorded peaks were 0.54/0.94/0.44/0.90. Listening and controller feel await the hand drive.
The Director found one integration conflict in `tools/test-p4-audio.mjs`. Keep both existing `night.one.rider.warning` checks and the new `fight.boof` bus and layer checks. Exclude both cues from the unchanged pre-P4 fingerprint. After resolving on integration, run `test-p4-audio`, the related audio and guard checks, and `npm run build`.
