# QA-FURNACE-SEAT

The short board entry controls current state, ownership, dependencies and locks.

The night check of 7 December 2026 (`e49b13a21`) failed `look-furnace-open`, and the scene failed the same way when Claude ran it again: Old Smoke's hip sits 0.217 m above the furnace rig's step, where the scene allows 0.05 to 0.2 m (`tools/scenarios/look-furnace-open.mjs`, the check "Old Smoke sits on the step"). The Everburn is behind `story-everburn`, off for players, so this held no release.

First measure which change raised him (the Ash men's rebuild and the shared people stand are the likely ones; measure, do not guess), then seat him on the step. Done when the scene passes and its picture shows him seated on the step.
