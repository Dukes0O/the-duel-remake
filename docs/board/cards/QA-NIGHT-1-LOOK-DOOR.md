# QA-NIGHT-1-LOOK-DOOR

The short board entry controls current state, ownership, dependencies and locks.

The night check of 7 December 2026 (`e49b13a21`) failed `night-1-look`, and the scene failed the same way when Claude ran it again: at 40 m neither the opaque door specimen nor the scavengers' cart beside it draws a single pixel (`tools/scenarios/night-1-look.mjs`, the check "The opaque door at 40 m"), so the camera no longer sees where the scene places them. Night 1 is behind `story-choices`, off for players, so this held no release.

First measure where the camera looks and where the door and the cart stand, then fix whichever moved. Done when the scene passes with both in view.
