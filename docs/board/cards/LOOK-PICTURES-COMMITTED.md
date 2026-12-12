# LOOK-PICTURES-COMMITTED

The short board entry controls current state, ownership, dependencies and locks.

On 12 December 2026 the custodian removed a merged, session-less lane, and `git worktree remove` permanently deleted the
ignored files inside it. Among them were look pictures that had been taken but never committed: the hand-walk sheet of
`WALK-SOLIDS-HAND-WALKS` and four pictures of `BOXES-ASIDE-LOOK`, both cards long closed. No copy existed anywhere, and
429 other look pictures are tracked in the repository, so these should have been committed too.

Make `tools/test-review-evidence.mjs` fail when a look sheet under `docs/board/looks/<sheet>/` has an untracked picture
of a type the repository tracks (`.jpg`), naming each file. A card's sheet is evidence: it belongs in the repository
before the card closes, not in a lane folder that is deleted later.

The custodian's own side is already mended (`docs/CUSTODIAN.md`): before removing a lane it lists the ignored files and
recycles anything that is not build output, or leaves the lane alone and tells the Director.

Checks: the review-evidence suite on a tree with an untracked look picture and on one without, the four guards, the
build.
