# HOME-GROUND-10

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: new drawings, rules and the raid numbers), Home Ground's step 10, first half: level 2 for the fence
and the watchtower, braced with timber. Kyle's rulings of 27 November 2026 (`docs/HOME_GROUND.md` section 6, "Levels":
every building has three; level 1 tin, level 2 timber-braced, level 3 steel or brick later; the fence and the tower get
their second level first), and his direction of 28 November ("keep cooking"). Needs HOME-GROUND-FIX-C merged (same
files). Behind `home-ground`; it changes the save, so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

**Raising a level.** Once he has timber from the Sawpit (step 9), a finished tin panel or tower offers, when he faces it
with the hammer: "Press F to brace this with timber. It needs 1 bundle." (a panel) or "... It needs 6 bundles." (the
tower). The timber is set down by the piece (a panel's bundle from his store; the tower's by the flatbed, a tap as in step
3), and the builders give it a night: level 2 stands after 8 real hours, counted while the game is off. He can hammer it
himself to finish at once, in one 6-second stage for a panel and four for the tower, as with level 1.

**What level 2 does.**
- **A braced fence** panel takes three buggy rams to flatten instead of one (section 6: "a tin fence falls to one buggy,
  a timbered fence takes three"); a bike still cannot get through it. A flattened braced panel stands up with a tap, as
  now, and keeps its timber.
- **A braced tower** stands 1 m higher, and from it the launcher reaches a third further than from the ground (level 1:
  a quarter), and Finch's crossbow covers 30 m instead of 25.

**The look.** New drawings, code-drawn, gritty and real: timber posts and diagonal braces bolted across the tin sheets,
weathered grey wood with darker end grain, the tin still showing between; the tower's legs doubled with timber and
cross-braced, a timber deck and rail. Judged against photographs of braced timber fences and fire lookout towers.

**Raids stay fair:** on Easy, a ground with a braced fence still loses some raids (from the ground, without a tower,
about seven wins in ten, against six now), and the Rats' buggy does not ignore braced panels.

**The save:** the next version adds `level` to pieces and builds (absent reads as 1) and `bracing` jobs for the crew.
Older versions load unchanged after the verified backup.

**Sound cues** to name: `home.level.brace`, `home.level.done`, `home.fence.hold` (a ram that does not flatten it).

## Checks

- `tools/test-home-ground.mjs` by behaviour: offered only with timber; a panel needs 1 bundle and the tower 6; 8 real
  hours or his own hammering; a braced panel takes three rams; a braced tower's reach; Finch's 30 m; Easy rates recorded;
  a save from the previous version loads unchanged.
- The lane tier, the rule 23 guards, `node tools/combat-balance.mjs --check`, `test-world-composition`, a look sheet
  `docs/board/looks/home-ground/level-2.jpg` (500 KB at most) with the photographs, and `npm run build`. One
  independent review of the save. Claude judges the look and drives it.

## Claude answers

## Builder handoff, 28 November 2026

Step 10 is recorded in `docs/HOME_GROUND.md` section 16. The comparison sheet and builder's review are
`docs/board/looks/home-ground/level-2.jpg` and `level-2-review.md`. Claude's look verdict and hand drive remain due.
The independent save/code review approved the implementation after verifying three fixes: delivery no longer
counts idle time as work, the timber offer no longer blocks lifting a panel, and the tower's collision cache
tracks its level. It also checked historical saves, failed backups and damaged records using memory-only data.
Easy paired seeds 1–20: tin 13/20 wins, timber 14/20; the controlled method and its limits are in section 16.

Rule 18 review requested: the hygiene check now permits this card's exact `level-2.jpg` filename beside the
existing `fix-c.jpg` exception. Raw captures and size rules stay unchanged. No existing gameplay assertion changed;
new bracing tests were added, then their hammer fixture was initialized before setting its local building mode.
Tool hooks added: the existing browser-area table registers `look-home-level-2`; the hygiene allowance above.
Sound-bank and audio-catalog files are untouched. Named cues: `home.level.brace`, `home.level.done`, `home.fence.hold`.

Checks: lane on `6737eb725` passed 101/104; its three fixture/registration/placement failures passed in the
seven-suite focused run on `d88c3b04f` (Home Ground: 2,758 checks). That run also covered the three remaining
career-backup references: feature flags, Wasteland beta and Wasteland easter egg. All other suites mentioning
career-backup were in the lane run. Replay fingerprints: 306 checks across 34 cases; combat: 12 across four
encounters; world composition unchanged. The runner left arena-shove, convoy-tanker-art, first-person-cloth
and first-person-polish to the night under rule 11. No shared core file changed.

Final look capture on `d88c3b04f`: private port 27165, memory-only saves, four pictures, no warnings or errors.
The 291,449-byte sheet contains those captures. Production build passed on the same code (771,079,385 bytes;
existing chunk-size and dynamic-import warnings). No frame check is required for this hidden art round.
`node tools/combat-balance.mjs --check` passed on the same code. Final board check: 604 passed; repository placement passed.
This lane is not merged or pushed. Cockpit sync is deferred to integration because this session is restricted
to lane writes. Claude's written placement review, look verdict and drive are the remaining handoff actions.
