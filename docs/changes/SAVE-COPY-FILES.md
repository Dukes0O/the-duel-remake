# SAVE-COPY-FILES

- Changed: the live preview server on 5174 keeps every career save as a file on this laptop
  (`tools/career-copy-plugin.mjs`); the game sends a complete copy after saves go quiet (`src/career-copy.js`) and offers
  the newest one when Chrome has lost the career, or **Start a new career** when there is none (`src/career-recovery.js`).
  Town saves count as saves, and a copy holds the towns. Folder and screens: `docs/OPERATIONS.md`.
- After the release: close the black game window and start the game again, or the running server keeps no copies.
- Checks: PENDING
- Review: PENDING
- Changed assertions: none. No race fingerprint re-recorded.
- Removed: nothing.
