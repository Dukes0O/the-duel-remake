# RETIRED-METHODS-AUDIT

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026. Marigold was rebuilt over ten rounds and still came out with arms like tubes and no hands. Her
builder had borrowed an old body: the donor figure `walker-b` in `town/story-walkers.glb`, through
`tools/blender/open-figures-2.py`. Kyle had chosen the jointed base body for every person on 4 December
(`docs/ART_LINE.md`, "A person on a jointed base body"). The old recipe was still there to borrow from, so the session
spent its time repairing faults that the current way would never have made. Kyle asked for a list of what "has the
potential to interfere with our revised methods", so that he can decide what code to remove and what files to delete.

An old thing is not retired because of its age. A thing is retired when a newer chosen way does the same job.

## What the audit does

1. Lists each job the project has chosen a way to do, with that way and its source (the register).
2. Finds every other way of doing each job that still exists: builders, game code, asset files, stand-in lists,
   fallbacks, settled switches, doc sections and worked examples, and tests that hold an old output in place.
3. Traces each one: what the game loads, which data row names it, which builder borrows from it, which tool or test
   alone runs it, or nothing.
4. Says whether a builder working today could land on it, with the evidence.
5. Names what must stay (old-save loading, "Keep these", features players use until their replacement is live,
   credits for shipped assets) with its guard.

Each finding is one of: donor, competing, teaching, pinning, dead or current, with a recommendation (delete now; move
its users first, then delete, with the card that would do it; rewrite the doc; or keep) and the size it would free.

## What it delivers

`docs/board/audits/retired-methods.md`: the register, the findings most urgent first, the proposed cards in the board's
form (not added to the board), and what was checked and found clean. It recommends; it deletes nothing.

## Checks

`node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs` (docs and board only). No browser scenes, Blender
runs, builds or frame checks.
