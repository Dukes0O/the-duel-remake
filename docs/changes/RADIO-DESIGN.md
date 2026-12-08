# RADIO-DESIGN: the radio's design, and ten build cards

8 December 2026, Claude in a cloud session, branch `cloud/RADIO-DESIGN`. Design only: no game code changed.

## What was written

- `docs/story/the-radio.md`: trade (four goods as loads, seven places and what they want), trouble (who calls on the
  radio, when, and what answering or ignoring a call does), the hold-out (our own fight of growing waves, with
  pick-ups), marks on the land (lookout, beacon, outpost, mast, starting on the Rim at the land's edge), how it meets
  Five Cold Nights, Home Ground, Tin Town and the storylines, what is saved, and the build cards in order. A one-page
  summary for Kyle is at the top, with three things for him to settle.
- Ten build cards in `docs/board/cards/` and `docs/board/board.yaml`, all `claude-cloud` and `backlog`: RADIO-GOODS,
  RADIO-WANTS, RADIO-HOLDOUT-RULE, RADIO-HOLDOUT-HOME, RADIO-CALLS, RADIO-CALLS-PLACES, RADIO-LOOKOUT, RADIO-RIM,
  RADIO-OUTPOST-MAST and RADIO-MARKS-TROUBLE. Each names the files it touches, its new and older suites, and its
  review. RADIO-GOODS and RADIO-HOLDOUT-RULE, the two that could start at once, wait on Kyle until he has read the
  summary.
- The "Design" record on `docs/board/cards/RADIO-DESIGN.md`.

## What differs from the card

- The card says eighteen storylines; `docs/story/threads/` holds nineteen, and the design's table covers all nineteen.
- The design adds two optional parts to the open record (`world.open.trade`, `world.open.built`). The three cards that
  add to the save hold `save-shape` and get one independent review; nothing in this change touches a save.

## Checks

- `node tools/test-board.mjs`: passed (610 checks).
- `node tools/test-repo-hygiene.mjs`: passed (repository placement; size targets are advisory and unchanged).
- No game code changed, so the guards and `npm run build` were not run for this change.

## Removed

Nothing.
