# QA-ONFOOT-ROCKET

- The headless balance driver uses the active crew's RPG lock duration with the standard lock duration as fallback.
- At `fc86d005f`, Rook's lock capped at 0.6 s while the driver waited for 0.8 s. The timing was wired in `97c601f9c` and enabled by default in `31c095ba6`.
- Baseline ambush: zero launches, direct hits, or rival wrecks and −571.9 m versus clean driving. The old driver with only crew gear disabled scored one of each and +373.5 m.
- At `5d9e24ee0`, `onfoot-balance --check` passed with one launch, one direct hit, one wreck, and +380 m relative gap. The on-foot transition, weapons, and both crew gear suites passed.
- At `5d9e24ee0`, 15 lane suites passed on Node 24, including core and both replay guards. World composition hit the known Pacific Canyon mismatch (QA-WORLD-SIG-NODE-24) and passed all 65 checks on Node 22.
- Production build passed at `5d9e24ee0` with Vite dynamic-import and chunk-size warnings. Course-kit is for the laptop. First-person polish remains a night suite.
- Changed assertions and re-recorded fingerprints: none.
- **Removed:** the fixed 0.8 s trigger threshold in the QA driver.
