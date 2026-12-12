# ARENA-SHOVE-SCENE-BASE

The short board entry controls current state, ownership, dependencies and locks.

The arena-shove browser scene compares the integrated source with itself, so it fails on any merge that changes `src`
(integrator, batch 69, 12 December 2026). Give it a mode that compares the branch against a named base commit (by
default the merge base with `integration/wasteland`), so it can run on a merge. Do not loosen what it compares.

Checks: the scene on a branch that changes `src` and on one that does not, test-arena-shove, the four guards and
`npm run build`.
