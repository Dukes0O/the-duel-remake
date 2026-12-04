# BELT-TELLS

The belt names the stowed tool in reach. The hammer’s Fire line follows build availability. The watchtower records trigger releases and damage during a climb.
A spent brand still swings to `world.brand.swing` and harms nobody. A fort repair keeps the last weapon drawn on the next Ambush Alley exit.
Checks on `aa2580413`: 63 suites passed with four workers, including the core, replay, combat replay and world-composition guards. `test-everburn-job2` and `npm run build` passed separately. Board and repository placement checks passed with this note.
The scoped older drive `test-everburn-easy --job get-out-and-walk` finished 10/10 on the same commit.
Changed assertions. None. Added coverage for the new prompts, spent brands, watchtower and fort repair. Replay and world fingerprints were unchanged.
**Removed.** The unconditional hammer action line and the climb path that skipped weapon records.

## For Claude to review

Decide whether a Wall Fight loan should burn for 90 seconds with `belt` on. With `belt` off, it lasts the fight. See [the question](../board/questions/BELT-TELLS.md).

## For Claude to run

With `belt` on, stow the ember pot at Night 1’s hearth and the tongs at Dot’s oven. Read each draw line, then draw the tool and check the line clears.
