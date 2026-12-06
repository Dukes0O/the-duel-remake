# HOME-SNEAKS

The short board entry controls current state, ownership, dependencies and locks.

**What to build (Claude, 05:24, 6 December 2026):** the section “Sneaks at the greenhouse” in `docs/HOME_GROUND.md`
(section 9), as written: a sneak on foot in real raids while a greenhouse stands, the four ways in, ripe food taken
from up to two pots and given back by a felled sneak's sack, the greenhouse latch and the lamp as seconds-builds, the
sneak's row in the shared fight table, the player knocked out during a raid, and nothing changed in a raid's win, loss,
cost or wrecks. The dog is not built here.

Settle in the change note before the code: where the sneak's path is planned (the raid's existing paths, the walking
solids and the fence pieces), the lamp's and the latch's places in the home record and its version, and the lookout's
voice when Hetty's mast does not stand.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it changes the saved home record and is judged in
pictures of the running game.

**Checks:** `test-home-ground` with a case for each way in (open gate, fallen panel, tin climb, giving up at walls),
for each stopper (the latch's 25 seconds, the lamp's lit ground with a manned tower), for the food (two pots at most,
the plant kept and back to leaves, the sack given back by F, food lost beyond 60 m), for the knock-out and for a raid
whose result is the same with and without a sneak; each seen failing first. A version upgrade that keeps every
older piece, with the verified backup, on a career held in memory. A browser scenario with frames of a sneak climbing
tin at dusk, a sneak at the latch, and a sneak turned away by lamplight. A scripted Medium raid played both ways (the
player stays at the fence; the player guards the greenhouse) with what each kept. Every older suite that names a
changed file (`git grep -l` in `tools/`), the four guards once and `npm run build`.

**For Claude to run:** one independent review of the home record; a raid at Home Ground by hand at dusk, both ways.
