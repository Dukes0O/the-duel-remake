# CAREER-RESTORE-REMOVE

The one-time restore of Spikey Ferns and Dukes00 (CAREER-REBUILD, released 28 October 2026) ships their careers inside the game. Once Kyle confirms both players are back and right, remove `src/career-restore-2026-10-28.js`, `src/career-restore.js`, the start-up block and notices in `src/main.js`, the `career-restore` scenario and the restore tests. Keep `tools/career-rebuild.mjs` (the recipe) only if a test still uses it, and keep the persistent storage request. Waits on Kyle's word that the careers are right (rule 18: saves).

## Claude answers

**29 November 2026.** Kyle: "the career restore was close enough, remove it." Build it as written. Removing the restore must
leave every saved career exactly as it is: nothing re-runs, nothing is reset, and the verified backups and the
persistent storage request stay. The change touches `src/main.js` (a shared file) and the save path, so it keeps the lane
tier and one independent review of the save.
