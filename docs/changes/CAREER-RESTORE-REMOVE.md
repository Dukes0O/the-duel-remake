# CAREER-RESTORE-REMOVE

- Kyle approved removal on 29 November; startup no longer ships or runs the October career restore.
- **Removed:** both restore modules, startup restore block/notices, browser scenario, restore/rebuild suite, recipe `--module` output and obsolete suite/path registrations; the confirmed one-time repair is finished.
- Kept career backups, backup checks, persistent storage, saved markers and the separate grant with its own identical notice.
- Kept `tools/career-rebuild.mjs`: `test-career-grant.mjs` still imports its in-memory fixture.
- Checked `eb2ac7fd6` plus this working-tree patch; final code is the same code tested.
- Required core/replay/combat/world/backup checks and affected grant/full-check/runner suites all passed in the lane run (also run as an eight-suite focused set).
- Lane: `node tools/run-tests.mjs --tier lane --changed --jobs 2 --keep-going`: 735 passed, 1 inventory error; resolved by the sole rerun below.
- `npm run build` passed with existing warnings. Final board (602 checks) and repository hygiene checks passed.
- Independent save review: no blockers; historical fixtures (1,145 checks), budget and progression passed, using memory only.
- Startup block with UI stubs: four fresh/existing and marker-present/absent cases passed; old query inert, exact bytes and existing backup retained.
- Assertions: obsolete restore suite deleted as directed; remaining assertions unchanged. Replay 306, combat replay 12 and world composition 65 checks passed with unchanged fingerprints.
- Historical night reports/run-log references remain accurate evidence; current Kogane wording updated. `README.md`: no stale restore reference; `docs/VERIFICATION.md:1523-1527` describes the retired restore and needs the release removal note.
- Salt art initially read an unstaged deleted file from `git ls-files`; staging the deletions fixed the inventory. Its sole rerun passed 39/39 with no assertion or game-code change.
