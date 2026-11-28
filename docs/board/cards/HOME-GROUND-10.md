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

**28 November 2026, the three picks** (the questions file): all approved. `bracedPanels` saved in the stack and placed first, so a
lifted braced panel keeps its timber; one nullable `bracing` job on the crew's clock, a tower reserving six bundles on F, the
flatbed taking them from the shed to beside the tower, no new crew job while one is pending; each ram a separate run (the buggy
backs off and comes again), continuous contact counting once, partial damage kept on the panel until a repair or lift.
