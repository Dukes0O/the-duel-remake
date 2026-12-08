# RADIO-DESIGN: the radio's design, and fifteen build cards

8 December 2026, Claude in a cloud session, branch `cloud/RADIO-DESIGN`. Design only: no game code changed. Two
rounds: the first design and ten cards, then a revision the same day with Kyle's answers and new direction.

## Round 1

### What was written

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

### What differs from the card

- The card says eighteen storylines; `docs/story/threads/` holds nineteen, and the design's table covers all nineteen.
- The design adds two optional parts to the open record (`world.open.trade`, `world.open.built`). The three cards that
  add to the save hold `save-shape` and get one independent review; nothing in this change touches a save.

### Checks

- `node tools/test-board.mjs`: passed (610 checks).
- `node tools/test-repo-hygiene.mjs`: passed (repository placement; size targets are advisory and unchanged).
- No game code changed, so the guards and `npm run build` were not run for this change.


## Round 2: Kyle's answers

Kyle read the first summary and answered it on 8 December. What changed:

- **The Rim** (section 6.3): Kyle does not remember where he climbed. The Rim is the place on the land's edge nearest
  Tin Town that a car can climb, about a kilometre east of Tin Town on a first look at the heights (a face of about
  108 m in about 60 m, a crest about 30 m wide). The way up, across the face at an angle, is the hillside driving on
  decisions.md's "Keep these" list; nothing in the car changes. RADIO-RIM now measures the real land by driving it,
  head-on and across, before it names the site, and says whether the flatbed can climb too.
- **Calls** (section 4.3): from the first day, between Five Cold Nights' nights too, about once every 15 minutes of
  roaming free, one number (`CALL_EVERY_MINUTES`) to change after play. The rules "no calls during an act with a
  clock", "none in the first five minutes" and "three a sitting" are gone. Missions and talks still hold calls off.
- **New section 7, what goodwill pays:** good turns remembered as sentences and ledger marks; a ladder of five steps
  (Strangers, Friendly, Sworn, One of us, Family) with prices that fall to nothing, first in line when a people is
  short, and favours by particular people, among them Odessa's sand tyres and new springs (open Scablands and story
  only, race replays unchanged) and the arcade keeper's second cabinet with a completely different game.
- **New section 8, Home Ground from doing it to running it:** raids stay random, and the Road Rats' feud shortens the
  time between them and adds waves (this replaces "one raid in three is a big night"); keepers at posts by a fixed
  rule; four stages from doer to manager; four timber builds (braced gate, firing steps, gatehouse, tall tower); and
  what the forest's own cards would need.
- Old sections 7 to 12 are now 9 to 14. The summary is rewritten, and its three questions are recorded as settled.
- **Cards:** RADIO-HOLDOUT-HOME (raids by feud), RADIO-CALLS (timing), RADIO-RIM (measure first) and
  RADIO-MARKS-TROUBLE (keepers hold a raid while he is away; now needs RADIO-HOME-KEEPERS) are rewritten;
  RADIO-OUTPOST-MAST reads Hetty's spare set. Five new cards: RADIO-GOODWILL, RADIO-FORGE-UPGRADES, RADIO-ARCADE-TREAT
  (needs ARCADE-CABINET-1), RADIO-HOME-KEEPERS and RADIO-HOME-TIMBER. Fifteen cards in all, all `claude-cloud` and
  `backlog`; RADIO-GOODS and RADIO-HOLDOUT-RULE still wait on Kyle until the director has taken him the revised
  summary.

### What differs from Kyle's words

- "The forest" is not on the board: section 8.6 lists what its cards would need, as Kyle asked, and Home Ground's
  timber builds use the Timber Road's timber until then.
- Goodwill adds a count of good turns to the word. `open-scablands.md` section 17 said goodwill was the word alone;
  that page is left as it is, and section 7.2 of the radio's page says why the count is added.

### Checks

- `node tools/test-board.mjs`: passed (632 checks).
- `node tools/test-repo-hygiene.mjs`: passed (repository placement; size targets are advisory and unchanged).
- No game code changed, so the guards and `npm run build` were not run for this change.

## Removed

Nothing.
