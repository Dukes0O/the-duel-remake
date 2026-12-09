# SHOW-NIGHT-CHALLENGE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: "we should have another route to play show night, and that might be from inside the Scablands,
where someone is getting challenged to a battle in show night, and so you go up against your opponents in a friendly
rivalry, or you could even go up against your own townsfolk in a friendly rivalry too."

Show Night opens from the menu once the Wasteland's easter egg is found (`SHOW-NIGHT-EGG-LOCK`). This card adds a
second way in, from inside the open Scablands.

## The design to settle on this card, before any code

- **Who challenges him:** rivals (the Show Night rivals in `src/bowl/bowl-rivals.js`, a warlord's crew he is feuding
  with) and his own townsfolk at Home Ground, each in a friendly rivalry.
- **How a challenge reaches him:** a radio call (the calls in `docs/story/the-radio.md`), or a person in Tin Town or at
  Home Ground, in one plain sentence. Saying no costs nothing.
- **What is at stake:** bragging rights, goodwill on the radio design's ladder, a trophy that stands at Home Ground,
  scrap. Never his progress.
- **How he gets there:** whether he drives to the Bowl, and what a townsperson drives in it.
- **The build cards,** each with its suites, as the radio design's cards are written.

Build on the radio design (calls, goodwill) and on Show Night as it stands. No parallel systems.

## Checks

`node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs` for the design.
