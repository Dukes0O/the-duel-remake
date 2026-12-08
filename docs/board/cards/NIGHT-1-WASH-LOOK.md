# NIGHT-1-WASH-LOOK

The short board entry controls current state, ownership, dependencies and locks.

## Change note (Claude, cloud session, 8 December 2026)

**Decisions made here, and why.**

- The pictures stand 150 m and 100 m from the sand's middle, not 150 m before its near edge as the design first said.
  From farther back the gorge's near bank hides the river bed, so no drawing on the bed can be seen there; the top
  line already names the sand from 225 m of its middle. The design's checks line below now says so.
- The sand's outline is the rule's own: a 75 m circle cut by the river bed and the road, with a ragged border 0.6 to
  3 m wide outside it. From straight overhead it therefore reads as a round patch. The chase camera never sees it from
  there, and any other shape would show sand where the car does not sink, or hide sand where it does.
- The wreck has no solid. A solid would be a rule change, which this card may not make.
- The whole `night-1-look` scenario cannot run in the cloud: its first picture waits for the shader warm-up, which the
  cloud's software browser never finishes. A throwaway copy that went straight to the new Wash views passed here,
  with the counts below. The laptop runs the whole scenario.

**What changed.**

- `src/world/night-1-wash.js` (new): the sand sheet and its look (pale buff sand, current ripples, sand waves, damp
  hollows, grit along a ragged dark border); wheel ruts and churned holes, a picture made in code; and the
  half-buried wreck with sand drifted against it, from the Rats' Nest wreck's shape and rust picture.
- `src/world/scablands-scene.js`: makes the Wash drawing while Night 1 runs, hides it otherwise and frees it at the end.
- `tools/test-night-1.mjs`: the drawn sand covers every point the rule calls soft (over 10,000 sample points), reaches
  no more than 3 m past it, and holds the wreck.
- `tools/scenarios/night-1-look.mjs`: the sand from the road, 150 m and 100 m from its middle, on Performance and
  High, each with a `drawnPixels` count of the chase camera's own picture (it fails under 4,000 and 25,000).
  `tools/run-browser-scenarios.mjs`: that scenario's area names the new file.
- `tools/art/night-1-sheet.py`: round 4, with Liberation Sans where Arial is missing.
- Look sheet `docs/board/looks/night-1/round-4.jpg` and `round-4-review.md`; rule 5's short note
  `docs/changes/NIGHT-1-WASH-LOOK.md`.

**The pictures** (`round-4.jpg`). From 150 m the pale sand shows beside the road where the bed opens out (about 7,900
pixels changed); from 100 m it lies on both sides (about 51,500), on both settings, with none changed by chance. It is
paler and smoother than the pebbled bed, with faint bands of sand waves and a ragged dark border. On the left the ruts
end in three dark holes; on the right the wreck is a dark lump from the road, and its rust shows from close by.

**What passed**, on the branch merged with current `integration/wasteland` (b3172d4de): `core` (804 checks),
`test-replays`, `test-combat-replays`, `test-world-composition`, `test-night-1`, `test-night-1-easy`,
`test-scablands-scene`, `test-browser-scenarios`, `test-deep-look` and `test-deep-look-zone`, the seventeen other
suites that name `src/world/scablands-scene.js` (the Everburn, field battle, Night 2, old smoke, road riders, run gas,
Scablands, site ground and tunnels suites), and `npm run build`. `test-full-check` passes but for one test, which
makes a Windows folder link with PowerShell; this Linux machine has none, and the test does not touch the Wash.

**Left, as cards for the laptop.**

- The whole `night-1-look` scenario on the laptop, and a hand drive of the Wash in its own browser (CLAUDE-HAND-DRIVES).
- The driving rule bogs a car on the Wash's soft sand in every mode (`riverSoftAt`), and the sand is drawn only in
  Night 1. A card to draw it everywhere the rule applies, or to keep the rule to Night 1.
- The drawn road reaches about 16.8 m each side of its middle line and the firm road in the rule 14 m, so a strip up
  to 2.8 m wide beside the road looks like the road's edge and bogs a car.
- A solid for the wreck is a rule change; it needs a card only if a drive shows a car passing through it.

## The card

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
- **Checks.** `night-1-look` gains the sand from the road, 150 m and 100 m from its middle (see the change note), on
  Performance and on High, with `drawnPixels` for the sheet and a floor on the count. `tools/test-night-1.mjs` gains a check that the drawn
  sand covers every point the rule calls soft and reaches no more than 3 m past it. Rule 23's small set and the build.
  A look sheet in `docs/board/looks/night-1/` (round 4).
