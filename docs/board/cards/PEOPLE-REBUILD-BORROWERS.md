# PEOPLE-REBUILD-BORROWERS

The short board entry controls current state, ownership, dependencies and locks.

**Cut into cards (Claude, 7 December 2026, settled before any of them is built).** This card is now the last step:
the tidying below, when the eight batch cards have merged. Night 2's people are lent to borrowers as their old
drawings (`walker-1-old` and the others in `src/world/cast.js`, `moss-town` for Nan Tallow), so
`town/story-walkers.glb`, its recipe and its rows in the list of expected failures go with the last borrower who
draws them.

- **Photographs first, by Codex.** Nobody on this list has photographs, and only Codex's picture tool makes them
  (Codex has no allowance until 11 December 2026). `PEOPLE-PHOTOS-REST` makes every set in the order below, the later
  nights' people first, and hands each batch over as it is made, so a batch can be built while the next is
  photographed.
- **Bodies by Claude, one person at a time, as on Night 2.** The people's session builds each batch with Claude
  helpers for the Blender rounds; an independent judge scores each person at talk distance and at 8 m, and a person
  is finished at 95% as seen (below). The batches share the `story-people` lock with `PEOPLE-REBUILD-LATER-NIGHTS`, so
  one builds at a time, in this order.
- **Batches by where the player meets them**, so each card's pictures in the running game come from a few scenes,
  main characters first in the order Kyle's list gives. The children (Slack, Sprat, Spanner, Jinx, Tolly) come after
  `PEOPLE-REBUILD-LATER-NIGHTS`, whose two boys settle the child's table's row for nine and ten.

| Card | People | Where the player meets them |
| --- | --- | --- |
| `PEOPLE-REBUILD-BORROWERS-1` | Captain Imre, Mr Penny, Gasket, Pim | The ships, the Dry Pump, the Bus Ring, the Rail Halt, Home Ground, Market Day |
| `PEOPLE-REBUILD-BORROWERS-2` | Old Tam, Lug, Mrs Vane, Nan Tallow | The Hermit Camp, Ratchet's gate and the Timber Road, Market Day, the Dry Pump at Tin Town and the Mall Road toll |
| `PEOPLE-REBUILD-BORROWERS-3` | Slack, Mr Crisp, Mr Pell, the Tollkeeper | Home Ground, the Dead Mall's Dry Pump, the Iron Mule, Collection Day |
| `PEOPLE-REBUILD-BORROWERS-4` | Wick, Fathom, Sprat, Kedge | Lights on the Whites |
| `PEOPLE-REBUILD-BORROWERS-5` | Tally, Sump's rider, Parrot, Miss Pell | The long haul, the Stranded Hauler, the Mall Road toll, Radio Hill's Pocket, Somebody Else's Flag |
| `PEOPLE-REBUILD-BORROWERS-6` | Chain, Dunk, Ma Clutch, Magpie | Ratchet: the gate, the armoury, the Flat Tyre, the market |
| `PEOPLE-REBUILD-BORROWERS-7` | Spanner, Tappet, Bonnet Bill, Nan Sprocket, Jinx | Ratchet: the counting house, the Works, the band, the Rows, the Rattlings |
| `PEOPLE-REBUILD-BORROWERS-8` | Agnes, Bram, Tolly | The Timber Road sawpit |

Each batch card is finished when its people wear their own bodies in every scene `CAST_STAND_INS` names for them,
their rows leave `CAST_STAND_INS`, and `tools/test-story-people.mjs` is brought up to date. People whom nobody draws
yet (Hollis, Isolde, Baron Blackiron) are not borrowers and are not on this list.

**5 December 2026 (Claude):** Old Smoke, Bo and Miss Quill are cut from this batch into
`PEOPLE-REBUILD-LATER-NIGHTS`, with Clinker's boy and the line of families, because Kyle put the story nights first.

**Builder:** Claude, the people's session (this card's tidying, and the eight batch cards). **Cloud:** no, the laptop:
each body takes rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither.
**Order:** after `PEOPLE-REBUILD-LATER-NIGHTS`, the eight batch cards in the order of the table, then this card.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

**When a person is finished (Kyle, 6 December 2026):** "95 is good. ... I just don't want endless rounds being spent
on one character when we've got many to do, and the characters will never be perfect." Each person is finished at
95% as the player sees that person, judged at the nearest distance the game shows the person (on foot in a talk,
about 2.8 m from the head). The close-up sheets still find faults, but a fault earns another round only if it shows
at that distance. By this measure Wim's head was finished at her fourth round of six, on an independent judge's
scores (`docs/board/looks/people-night-2/`).

Kyle, 3 December 2026: a named character has one body, and nobody is given another character's body because it
was convenient. `CAST_STAND_INS` in `src/world/cast.js` lists every named person who borrows one today, and where.
The batch cards above give every one of these people a body of his or her own, main characters first (`main` in
`CAST`), in the order of Kyle's list (Captain Imre, Mr Penny, Gasket, Pim, Old Tam, Lug, Mrs Vane, Nan Tallow, Slack,
Tally, Mr Crisp, Mr Pell, the Tollkeeper, Wick, and Ratchet's named townspeople), with each batch's place deciding
where a person falls in it; then the people who are not main characters. Each person is photographed first
(`PEOPLE-PHOTOS-REST`).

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
