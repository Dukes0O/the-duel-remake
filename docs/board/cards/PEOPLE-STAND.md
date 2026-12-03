# PEOPLE-STAND

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it makes pictures in a browser on the laptop.
**Order:** can start now. It opens `PEOPLE-FIRST-SHEET` and `PEOPLE-TRIAL`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 5. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: Clinker has a strip of pale backdrop beside his body, Cinder's whole body bends when she
raises an arm, and the hands that carry the fire pot do not look like hands. Every one of these was missed because
each body was judged from one still picture taken at a distance.

## Build

A browser scenario under `tools/scenarios/` with its row in `SCENARIO_AREAS`. It changes nothing a player sees. For
a named person, or for the whole cast list, it photographs in the real game, with the game's own light:

- the person at talking distance, at rest, from the front and from both sides;
- a strip of frames through every movement the person has (turning, walking, raising an arm, talking, falling);
- the player's own view of each thing that is picked up and carried (the pot, the tongs, the brand, each weapon).

The sheets go to `docs/board/looks/people/`, with one current sheet for each character and the old one replaced.
The first strips are Clinker turning, Cinder raising her arm, and the pot picked up and carried. No verdict is
written by this card: the pictures are for Claude and Kyle to judge.

**Checks:** `test-story-people`, `test-crew-fighters`, `test-onfoot-figures`, `test-review-evidence`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** read the first strips (Clinker turning, Cinder raising her arm, the pot picked up and carried) and send them to Kyle.
