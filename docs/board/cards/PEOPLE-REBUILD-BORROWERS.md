# PEOPLE-REBUILD-BORROWERS

The short board entry controls current state, ownership, dependencies and locks.

**Waits for Claude.** Claude cuts this batch into cards of a few people each, now that `PEOPLE-REBUILD-NIGHT-2` has
merged (7 December 2026). Do not start this card: it is the list from which those cards are cut. Night 2's people
are lent to borrowers as their old drawings (`walker-1-old` and the others in `src/world/cast.js`, `moss-town` for
Nan Tallow), so `town/story-walkers.glb`, its recipe and its rows in the list of expected failures go with the last
borrower who draws them.

**5 December 2026 (Claude):** Old Smoke, Bo and Miss Quill are cut from this batch into
`PEOPLE-REBUILD-LATER-NIGHTS`, with Clinker's boy and the line of families, because Kyle put the story nights first.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: each body takes four to six rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither. A body written blind in the cloud leaves all of that looking to the laptop afterwards, so nothing is gained by splitting the card.
**Order:** the last batch, after `PEOPLE-REBUILD-NIGHT-2`.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

**When a person is finished (Kyle, 6 December 2026):** "95 is good. ... I just don't want endless rounds being spent
on one character when we've got many to do, and the characters will never be perfect." Each person is finished at
95% as the player sees that person, judged at the nearest distance the game shows the person (on foot in a talk,
about 2.8 m from the head). The close-up sheets still find faults, but a fault earns another round only if it shows
at that distance. By this measure Wim's head was finished at her fourth round of six, on an independent judge's
scores (`docs/board/looks/people-night-2/`).

Kyle, 3 December 2026: a named character has one body, and nobody is given another character's body because it
was convenient. `CAST_STAND_INS` in `src/world/cast.js` lists every named person who borrows one today, and where.
This batch gives every one of these people a body of his or her own, main characters first (`main` in `CAST`): Captain Imre, Mr Penny,
Gasket, Pim, Old Smoke, Bo, Miss Quill, Old Tam, Lug, Mrs Vane, Nan Tallow, Slack, Tally, Mr Crisp, Mr Pell, the
Tollkeeper, Wick, and Ratchet's named townspeople; then the people who are not main characters. Each person is
photographed first.

When the last borrower has a body:

- `CAST_STAND_INS` is empty and is deleted with the code that reads it;
- the folk bodies (`scablands/folk.glb`, `tools/blender/scablands-folk.py`) and every other body nobody draws
  any more are deleted;
- the `trial/` folder and the switch that reads it are deleted (`trialBody` in `src/world/story-people-view.js`
  and `src/rigged-fighter.js`, `trialHands` in `src/first-person-gear.js`, the trial rows of
  `tools/scenarios/people-stand.mjs`), and the sheets in `docs/board/looks/people-trial/` move to the camera
  stand's own folder or are deleted;
- Claude decides, body by body, whether each fixed pose on the list of expected failures (`no-joint`: the
  helicopter's people, the skiers, Brian in the Lab) needs a jointed body. That is a new card if Kyle wants it.

**Checks, when its cards start:** `test-people-bodies`, `test-story-people`, `test-blender-output`,
`test-repo-hygiene`, every older suite that names what a card changes, the four guards and `npm run build`.
