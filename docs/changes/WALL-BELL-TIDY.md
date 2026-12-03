# WALL-BELL-TIDY

- A positionless people step preserves the saved Ratchet creep and its bell time.
- Loading a creep inside Ratchet resumes the saved departure state and keeps the visit count.
- Memory-only regressions cover missing fighter/car positions, caught reload parity, the ringing drain exit, and driving out.
- On `93e42fa63` plus the new tests, both position cases and reload parity failed as expected.
- On `2abff6305`, the Cloud lane passed 54 suites, including all four guards. Town Store and Deep Look Zone also passed on Node 22.
- `npm run build` passed on `2abff6305`. Existing assertions and fingerprints were retained.
- For Claude to run — `look-wall-town-people`, independent save review, and laptop merge checks.
- **Removed** — nothing.
