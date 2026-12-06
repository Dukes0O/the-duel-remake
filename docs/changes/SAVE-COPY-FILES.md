# SAVE-COPY-FILES

- Changed: the live preview server on 5174 keeps every career save as a file on this laptop
  (`tools/career-copy-plugin.mjs`); the game sends a complete copy after saves go quiet (`src/career-copy.js`) and offers
  the newest one when Chrome has lost the career, or **Start a new career** when there is none (`src/career-recovery.js`).
  Town saves count as saves, and a copy holds the towns. Folder and screens: `docs/OPERATIONS.md`.
- Changed, part 2: the live game rebuilds the two lost careers once, from Kyle's description (`src/career-rebuild-2026-12-05.js`,
  mapping table in the card), then sends a copy. CAREER-REBUILD-REMOVE deletes it after it has run.
- After the release: close the black game window and start the game again, or the running server keeps no copies.
- Checks: on this branch with `integration/wasteland` merged, the four guards, the four new suites (server 13, game 11,
  recovery 13, rebuild 9), every older suite naming career storage, backup, towns, the Deep, warlords or the Water Road
  (78 suites), and `npm run build` pass. A real browser trial on a private port: rebuild, **Load this copy**, **Start a
  new career**, each with its leftover and copy files.
- Review: three rounds by one independent reviewer, final verdict PASS. Found and fixed: the check's rules going stale in
  a running server, an older browser's career becoming the newest copy, town records missing from the leftover, a slow
  server or a full disk stopping start-up (a number in `code`, also in the 16 November grant block), and the rebuild
  lowering a figure or running twice after a failed mark.
- Changed assertions: none. No race fingerprint re-recorded.
- Removed: nothing.
