# WALK-SOLIDS-OPEN-LAND

The short board entry controls current state, ownership, dependencies and locks.

**Why:** `WALK-SOLIDS-SITES` gave a walker the drawn shape of every site family on its list, and closed on
6 December 2026. Its builder read the code and found the open land's own solids that no walking family replaces. A
walker still meets these as plain hand-written boxes, because their ids have no walking replacement:

- the missions' lookouts, trucks and convoys;
- the buildings' walls in the open missions;
- the Dry Pump's solids;
- the pocket wrecks;
- the flag in Somebody Else's Flag;
- the toll gate on the mall road;
- the stopped hauler;
- the mule defences;
- at Home Ground, the sawpit, the raid-out yard and the wire.

Until this card is done, the line "no hand-written table for walkers is left anywhere" is not true.

**The work:** first, sweep the open land the way `WALK-SOLIDS-SITES` did (250 m tiles over an open roam and over each
open mission, with walking on) and list in the change note every solid that still reaches a walker as a hand-written
box. Then give each one the same recipe as the site families: the walker's shape comes from the drawing the game shows,
through the one outline tool; cars keep their boxes; and the hand-written box is removed for walkers. Where a thing is
drawn as a plain box, the change note says so and the walker's cut is that box (as with Night 1's kerbs).

**Builder:** Codex, model Astra. **Cloud:** no: the sweep and the scenes need the laptop's browser.
**Order:** the lock `walk-solids` is free since `WALK-SOLIDS-SITES` closed.

**Checks:** `test-walk-solids`, `test-scablands-solid`, `test-open-sites`, `test-open-missions`, `test-home-ground`, the
suite of each open mission whose solids change, the four guards once and `npm run build`. Every older suite that names
a changed file is brought up to date in the same card (`git grep -l` in `tools/` on the changed files' names). Each
new test is seen failing first, and the change note says so.

**For Claude to run:** walk by hand to a mission lookout, the toll gate, the Dry Pump and Home Ground's sawpit.
