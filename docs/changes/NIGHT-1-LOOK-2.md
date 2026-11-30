# NIGHT-1-LOOK-2
Night 1's result hides the whole talk layer; closing it restores a still-active conversation through CSS alone.
No race, story, save, pay or released switch-off behavior changes. No new sound event.
Code/build checks: `943f77cf4`; final look scenario: `b17fce4b9` (only its drawing-readiness wait changed).
Rule 23 set: 15/15 suites passed, jobs 2 (core, replays, combat replays, world composition, Night 1, talk, ledger, evidence, hygiene, board).
Initial set: 10 passed; evidence failed because sandboxed FFmpeg was inaccessible; four suites were not run.
Evidence rerun with installed FFmpeg and those four remaining suites: 5/5 passed. Passing suites were not repeated.
`npm run build`: passed; existing dynamic-import and chunk-size warnings.
Replay fingerprints unchanged: 306 checks/34 cases; combat 12/4; world signatures 65 checks/32 events.
Browser: memory-only `night-1-look`, port 28891, Performance/High, two captures, zero warnings/errors.
One plate before, zero during the result, one after; serialized race/story state unchanged in both qualities.
Round 2 sheet: `docs/board/looks/night-1/round-2.jpg`, 204,838 bytes; builder review alongside; Claude verdict due.
Assertions: added CSS exclusion and browser hide/restore/state checks; no existing assertion loosened.
Removed: round-1-only asset shots from the round-2 scenario, per this result-only card; round-1 recipe/sheet retained.
Final board/hygiene passed; board rerun after cleanup interrupted its fixture. Outputs recycled; waiting on Claude.
