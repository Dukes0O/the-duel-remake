# HARNESS-OPEN-ROAM-WAIT

The short board entry controls current state, ownership, dependencies and locks.

Seven browser scenes start open roam and advance time in the same step, before the open land is drawn, so the
advance does nothing (found while fixing OPEN-ROAM-TIN-COOK, 11 December 2026): look-home-fix-c, look-home-fix-d,
look-home-level-2, look-home-timber, open-home-holdout, open-home-keepers and open-home-sneaks. Each waits for the
open land to be drawn, as OPEN-ROAM-TIN-COOK's two scenes do, then advances the same seconds. No game code changes.

Checks: the seven scenes run in a browser and pass, test-browser-scenarios, the four guards.
