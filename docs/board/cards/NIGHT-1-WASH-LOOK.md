# NIGHT-1-WASH-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). From Claude's hand drive of the Wash on 2 December 2026, written in full on Codex's card
NIGHT-1-RISK-TUNE, item 4. Behind `story-choices` (rule 23). Drawing only: no rule, number or save changes here.

**The fault.** Night 1's soft sand (`washDanger.sand` in `src/world/jobs/night-1.js`, 75 m around the Wash's middle,
on the river bed) is drawn as the same tan ground as the road before it. The car goes from 194 to 9 km/h with no
picture of why, and a careful driver cannot tell where the sand begins or ends.

**What to draw.** The sand is seen from 150 m: paler, rippled ground with a ragged edge that follows the rule's own
circle and the river bed, wheel ruts where others have sunk, and one half-buried wreck at its near edge. No painted
circle and no straight border (`docs/ART_LINE.md`, "Falling ash, and a warning on a deck"). The top line that names
the sand and the speed to hold is Codex's, on NIGHT-1-RISK-TUNE.

Sound: the existing `world.ground.river-soft`; no new cue.

**Checks:** the `night-1-look` scenario gains a picture of the sand from the road, on Performance and on High, with
a count of the pixels the sand changes (`drawnPixels`); a look sheet under `docs/board/looks/night-1/`; rule 23's
small set and the build.

## Claude answers

**The design, settled before code (Claude, 8 December 2026).**

- **Where it is drawn.** A new drawing file, `src/world/night-1-wash.js`, which the Scablands scene makes only while
  Night 1 runs, beside the Girder Bridge's kerbs. Night 1 is reached only with `story-choices` on, so nothing changes
  with the switch off or in any other job. The driving rule already slows a car on the Wash's soft sand in every mode
  (`riverSoftAt` in `src/world/scablands-regions.js`); drawing it outside Night 1 is a new card, not this one.
- **Its edge is the rule's edge.** The sand is a sheet laid on the drawn river bed. It covers the ground the rule
  calls soft: within `sandRadius` (75 m) of `washDanger.sand`, inside the river bed by the same wavy edge the driving
  uses, and off the road (the road is firm, and its ribbon lies over the sheet). The ragged border reaches out 0 to
  3 m past the rule's edge and never falls short of it, so a car never bogs before the sand the driver can see.
- **What it looks like.** Pale buff sand, clearly paler than the grey bed, with current ripples a hand apart near the
  car and sand waves a few metres apart that still show as faint bands from 150 m. The sand is smoother than the
  pebbled bed around it. Along the border the sand thins over darker grit, so the edge reads as a ragged dark line
  from the road. No painted ring and no straight side.
- **Ruts and holes.** Wheel ruts run from the road's up-river side into the sand, where drivers cut the corner toward
  the camp, and end in churned holes with heaped sand round them; one track shows a car dragged out backwards. The
  ruts are a picture made in code over the sheet, with no picture file.
- **The wreck.** One car half buried nose first at the near edge, on the down-river side of the road, clear of the
  line a car takes to the camp. It reuses the Rats' Nest's wrecked car shape and its rust picture, with sand drifted
  against it. It is drawing only and has no solid: a car or a walker passes through it. A solid would be a rule change
  and goes on a card if Kyle wants one.
- **Checks.** `night-1-look` gains the sand from the road, 150 m before its near edge, on Performance and on High,
  with `drawnPixels` for the sheet and a floor on the count. `tools/test-night-1.mjs` gains a check that the drawn
  sand covers every point the rule calls soft and reaches no more than 3 m past it. Rule 23's small set and the build.
  A look sheet in `docs/board/looks/night-1/` (round 4).
