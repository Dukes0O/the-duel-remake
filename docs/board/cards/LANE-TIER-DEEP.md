# LANE-TIER-DEEP

The short board entry controls current state, ownership, dependencies and locks.

SOLID-BY-DEFAULT merged on 10 December 2026 (batch 43) with every lane check green, yet `test-deep-look` failed on
integration afterwards: a comment and a test named `src/deep/deep-rocks.js`, and the lane tier never runs the Deep
suites (it reaches them only through `game.js`). The Integrator mended the import by hand (Director's rule 18 review
of one approval row).

Make the lane tier run `test-deep-look` and every `tools/test-deep-*.mjs` whenever a change names `src/deep`, in code or
in a comment, so a lane cannot pass while it breaks the Deep's guard. Keep the long-suite limit from LANE-TIER-LONG-SUITES.

Checks: `test-test-runner` with a case for a change that names `src/deep`, `test-deep-look`, the guards and the build.
