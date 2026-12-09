# NIGHT-5-COLD-ENDING

Status: ready to merge

Claude (cloud line "Night 5 mends"), 9 December 2026. This card changes a rule, a number and a save: the last night has a
fifth ending, the Story Wall counts five, and the cold road's count is the store's. The design is settled on the card
(`docs/board/cards/NIGHT-5-COLD-ENDING.md`, with the director's picks of 9 December and the settled design). Three
questions with my picks are in `docs/board/questions/NIGHT-5-COLD-ENDING.md`.

**What changed.**

- *A fifth ending, "A cold night"* (`src/world/jobs/night-5-last-rule.js`, `night-5-last.js`, `src/story/scenes/night-5.js`).
  When the furnace's fire is banked into the kiln and the hearth was lost or cold at midnight, the town lives: it had one
  cold night, and the kiln holds 30 nights. That case now ends `cold-night`, with its own card ("A cold night", 30 embers,
  30 nights), its own two lines (Auntie Solder: the cold night got through; Cinder: the fire carried over from the kiln, and
  how many nights it holds), and a grey-dawn picture of the hearth lit again with Cinder, the kiln's pot and three of the
  town's people wrapped in blankets. The old ending list and the Story Wall read five (`src/story/night-5-save.js`,
  `src/screen-yard-home.js`: "Endings found: N of 5"). An older game that reads a save holding `cold-night` drops that one
  name from the discoveries the next time it writes; nothing else in the save changes.
- *"The cold town" is only a lost hearth with nothing banked*, and its count and picture match: the hearth is dead (no
  flame, no glow in the forge's mouth), the pot at Auntie's feet glows for what it holds (`potGlow`: dull red for one ember,
  brighter with more), the lines and the road's captions name the true count ("the last ember", "the town's three embers"),
  and the card counts the same number. The pot carries the whole store; handing it down at the surround leaves only
  Cinder's kept-back ember, so the store becomes 1 and every later caption and the card say so (`retellColdRoad`).
- *The step caption's "the last ember"* now says "the town's N embers" when the store holds more than one.
- *Blankets* (`src/world/story-wrap.js`, new; `story-people-view.js`, `story-people.js`). A cloth drawn over a person's own
  skeleton, fitted to the body's measured reach, with an open front, folds and two stripes at the hem. A person's placement
  can name one (`wrap: 'rust' | 'grey' | 'olive' | 'blue'`). Only the cold night uses it, on three people; the speakers never
  wear one.
- *The cold road's arrival.* The road ended on the pot's own spot, so the car sat under the pot and its damage fire (a car
  below 10% armour burns) read as a bonfire on the one ember. The car is now left behind the camera at the arrival
  (`night-5-last.js`). That showed a second fault, fixed here: the chase camera's "keep the car in sight" step in
  `src/render3d.js` ran for any Night 5 still, because their camera lives on the chapter, and swung the shot round to the
  parked car. It now leaves a chapter's own camera cut alone (`!chapter?.camera`, one condition; no sim, save or signature
  reads it).
- *Docs* (`docs/story/five-cold-nights.md`): five endings, the cold night's lines and the Story Wall's "1 of 5".
- *The scenario* (`tools/scenarios/story-night-5.mjs`): a `kiln` case that banks the fire into the kiln, with its ending,
  hearth and card asserted (hearth lit with 3 wraps for the cold night, dead with 0 for the cold town), and the Story Wall.

**Look.** Sheet and review: `docs/board/looks/night-5-cold-ending/round-1.jpg` (458,815 bytes) and `round-1-review.md`, all
five endings through the game's own steps with memory-only saves. Faults left for later are listed in the review (the
blankets' stiff drape, the cold town's card showing the car's damage fire behind it, the car's road pot staying at full heat).

**Independent review** of the save and count changes (a separate reviewer, given the diff and not my conclusions): no real
bugs in the save, the ember arithmetic or the step flow. It named two test gaps, now closed in `tools/test-night-5-last.mjs`
and `tools/test-night-5.mjs`: driving on with a pot of several embers arrives whole; a cold night can be kept as the
retelling and leaves the store at 30. One downgrade nit stands and is in the code comment: an older build drops the name
`cold-night` from the discoveries when it next writes the entry (a Story Wall discovery only; the ledger mark stays).

**Round 2 (pictures only), 9 December 2026.** The director asked for three picture fixes. The cold town's card and the
two-ember card now both stand on the arrival (Cinder and the ground pot at the Scrapdome yard) instead of a flame in the sky
and bare ground. The ground pot is now told its count (`potEmbers` on the step, `chapter.potEmbers`) and draws one glowing
lump per ember and a flame that grows with it (`src/world/ember-pot.js`, `src/world/scablands-scene.js`,
`src/world/jobs/night-5.js`, `night-5-last.js`); the glow steps from .2 for one ember to .48 for two. A pot told nothing is
unchanged. Sheet and review: `docs/board/looks/night-5-cold-ending/round-2.jpg` and `round-2-review.md`. One question, with my
pick, is at the end of the review (the card stands at the yard, not on the dead hearth). Tests: `tools/test-night-5-last.mjs`
and `tools/test-ember-pot.mjs` extended. Integration is merged in again.

**Round 3 (pictures), 9 December 2026.** The card for "The cold town" now stands at the dead hearth in Tin Town, not at the yard: a short
`cold-card` step after the arrival cuts to the hearth, with Auntie Solder and the pot as the count leaves it, and parks the car back in
Tin Town (the hearth is drawn only while the car is near it). The arrival "at the Scrapdome yard" was open ground because the yard is
drawn only for a job that says `yard: true`, and only Night 1 does; the road that ends at the yard now asks for it (`showYard` on its
steps, read in `src/world/scablands-scene.js`), so the arrival shows the wall, the container towers and the mast. It is drawn only: its
walls are not made solid. The caption's name for the place stays "the Scrapdome yard". The other three havens are unchanged and were not
checked for drawing. Sheet and review: `docs/board/looks/night-5-cold-ending/round-3.jpg` and `round-3-review.md`.

**Round 4 (hearth flame), 9 December 2026.** The director's laptop run of `story-night-5` showed the pot and the glow but no "Forge flame" at
the relit hearth of "A cold night". The cause was in the picture's own number: it named one ember (`hearthEmbers: 1`), which the forge
(`src/world/forge-look.js`) turns into a quarter fire. A quarter fire lights only the middle tongue, and the scene renames that tongue
"Hot Delivery forge fire", so the two side tongues (the ones named "Forge flame", the ones the scenario looks for) stay off until the fire
is past about one and a half embers. The other endings already name two or more. Fix: the cold night's hearth now burns two embers, driven by
the picture's own `hearthEmbers`; the forge's threshold is untouched, so no other forge changes. `tools/test-night-5-last.mjs` now expects two
embers at `last-dawn` and `last-picture`, and `tools/test-everburn-job4.mjs` checks that a quarter fire lights none of the named tongues and
a half fire lights them. Checked in the cloud with the kiln route of the scenario driver (the cold-night case, `last-dawn` and `last-picture`): before the fix
`flames` read 0 in both; after it, `{pot: true, flames: 1 (the named tongue), glow: true, wraps: 3}` in both, which is what `story-night-5`
asserts for the kiln case, and the picture shows the hearth burning behind Auntie Solder. The full `story-night-5` cannot finish in this
container (about 1.4 frames a second), so it still needs one pass on the laptop.
After round 4: the four guards pass (core 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65), as do
`test-night-5-last`, `test-night-5`, `test-everburn-job4`, `test-scablands-scene` and `npm run build`.

**Round 5 (look judge), 9 December 2026.** The pot's light follows its count (`potLight`: one ember a small dim red glow, two a little wider and
warmer, more going on to a cap below the old lamp; the scene's lamp takes an optional colour and reach). "The cold town" card is framed low and
far so the dead hearth stands in the open under the panel with Auntie Solder and the pot beside it, and the hearth is drawn as a grate of grey
ash with blackened stones and a thread of smoke when a step says `deadHearth` (`src/world/forge-look.js`, read in `src/world/scablands-scene.js`,
which also keeps it behind the result card). Tests: `tools/test-night-5-last.mjs` (light follows the count; `deadHearth` on the cold town's
picture and card, not on the cold night) and `tools/test-everburn-job4.mjs` (the ash shows only while the hearth has no fire). Sheet and review:
`docs/board/looks/night-5-cold-ending/round-5.jpg` and `round-5-review.md`. The look judge's laptop session was not reachable from here. After round 5: the four guards (core 804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65), `test-night-5-last`, `test-night-5`, `test-ember-pot`, `test-everburn-job4`, `test-scablands-scene`, `test-browser-scenarios`, `test-forge-hold-camera` (11 of 11) and `npm run build` pass.

**Closed by the look judge, 9 December 2026.** Round 5 passes and this card closes. Left for one small card
(`docs/board/cards/NIGHT-5-COLD-ENDING-LOOKS.md`, no new round here): the smoke over the dead hearth should be a thin, soft, grey wisp and the ash a
low grey heap with dark coals; the pot on "The cold town" card should be whole in the frame beside Auntie; and "A cold night" should be lit as
the grey dawn the director picked, not midday. These are looks and do not hold the merge.

**Checks**, with `origin/integration/wasteland` merged in at 3810e9c70 (docs only since the last merge):

- The four guards: all pass. Core 804 checks, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65.
  Node is 22.23.5 here, so the composition run is also the node 22 run.
- The card's own suites: `test-night-5-last` and `test-night-5` (both extended) pass.
- Older suites that name what the card changed: 35 of 36 pass (`test-arena-ui`, `test-field-battle`, `test-mission-board`,
  `test-night-1`, `test-night-2`, `test-people-motion`, `test-people-whole`, `test-save-points`, `test-scablands-scene`,
  every `test-story-*`, `test-town-hooks`, `test-town-view-art`, `test-walker-looks`, `test-yard-next`, `test-feature-flags`,
  `test-water-screens`, `test-fight-wall`, `test-open-missions`, and others). `test-walk-solids` fails on the walking
  outlines of carts and walkers; it fails the same way on a clean checkout of `origin/integration/wasteland`, so it is not
  this card's.
- `test-deep-look-zone`, `test-board`, `test-repo-hygiene` and its rules, `test-boarding` and `test-browser-scenarios`: pass.
- `npm run build`: passes.

**Checks for rounds 2 and 3**, with `origin/integration/wasteland` merged in again (one conflict, the card file, kept with the picks):
the four guards pass (core, `test-replays`, `test-combat-replays`, `test-world-composition`), and so do `test-night-5`,
`test-night-5-last`, `test-ember-pot`, `test-scablands-scene`, `test-night-1`, `test-scablands-regions`, `test-crew-motion`,
`test-braziers-walking`, every `test-story-*`, `test-board`, `test-repo-hygiene`, `test-boarding`, `test-deep-look-zone`, and
`npm run build`. `test-first-person-gear` fails here only because it reads an old commit (6c23a2a69) that this shallow clone does not
have; it is not this card's.

**Owed on the laptop.** The full `story-night-5` scenario (and its `kiln` case) could not finish in this container: it draws
about 1.4 frames a second, and the scenario's 90-second waits meet about 70 seconds per auto-advanced line. `node --check`
passes on it; the endings were taken here through a scratch driver that steps the same job. It should be run once on the
laptop before the release gate.

**Needs a hand drive.** The cold night's blankets and the relit hearth at grey dawn, and the cold town's arrival.
