# SCABLANDS-LAND-REST: Tin Town at a town's size

Status: **not ready to merge**. One older suite fails on this branch: `test-scenery-fence-bounce`, 2 of 72 rams. The
cause is not in this card's code: a car under an arena shove sweeps its contacts from a stale pose, tens of metres long,
and the new west fence now stands on such a sweep's path. It is card SHOVE-STALE-SWEEP, which holds this merge.

Built by the Scablands line (cloud), 11 December 2026, on `cloud/SCABLANDS-LAND-REST` from `integration/wasteland`.
The design is on the card ("Tin Town at a town's size: the design"), settled before code and corrected while building.

**What changed.** Tin Town grows west: three stack blocks (the Gate Stacks, the West Row, the Ridge Row, 25 shacks) drawn
by the Stacks' own code as a second group with its own seed, and the open west fence the story names, 91 m out, worn,
open where the job lines and the Ridge Road's way to the gate come in. Both are solid; the walking outlines are cut
again (every old cell kept). The six old blocks and their solids hash the same as before. The gate is unchanged.

**Changed assertion.** `test-scablands-size`'s 88 m ring check names the west fence apart (88 to 92 m). Not a test:
the home strip's refusal now looks for a road, a place or a site before a solid, so "Tin Town keeps its ground in
words" still holds with the fence in the strip's way (`home-grow-rule.js`; whether a strip is refused is unchanged).

**Checks** on 6d6d97122 with integration 678109077 merged in: `test-tin-town-size` (new), the Scablands suites,
`test-walk-solids`, `test-job-solids`, `test-brand-rules`, `test-home-ground`, `test-browser-scenarios`, the four guards
(world composition unchanged) and `npm run build` pass; the lane's `test-full-check` needs `pwsh`. Look sheet:
`docs/board/looks/scablands-land-rest/round-1.jpg`. The frame check needs the laptop and is left for later, as are the
card's second strata look sheet and mending the west fence. **Removed:** nothing.
