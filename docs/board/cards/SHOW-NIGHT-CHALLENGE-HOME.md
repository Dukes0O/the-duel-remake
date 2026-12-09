# SHOW-NIGHT-CHALLENGE-HOME

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the Show Night challenge line, after SHOW-NIGHT-CHALLENGE-WAGON, in the same session.

Kyle, 8 December 2026: "or you could even go up against your own townsfolk in a friendly rivalry too." The design is
`docs/board/cards/SHOW-NIGHT-CHALLENGE.md`, sections 1, 2 and 6. This card brings the people who live at Home Ground
into it: Slack, Dace, Finch and Mr Penny challenge him, his own people fill a block of the stands, and the pennants of
everybody he beats hang on a trophy board by his gate.

## What is settled

- **Who asks:** Slack, Dace, Finch and Mr Penny, each once they live in their finished hut (`hasHomeFolk` in
  `src/world/open/content/home-folk.js`), face to face at Home Ground as the first line of their talk, through the
  challenge rule WAGON built. Their Bowl rows already exist (BOUT). Lug, if he lives at Home Ground, asks there too.
- **The home crowd:** in a bout with a Home Ground challenger, one block of the stands behind the Jump Straight fills
  with the people who live at his ground, under a bedsheet banner with his ground's name (`home.name`) painted in big
  letters. Big Mo calls it before the bout: "All the way from G-Town, it's the home crowd!" with the ground's own name.
  They cheer each trick he lands and the challenger's too. They sit in seats the crowd already uses and do what the
  crowd already does when a truck lands among them. Each person is drawn in their own assigned body
  (`src/world/cast.js`); nobody is given another's.
- **The trophy board:** a riveted tin board beside his gate, next to the news and order boards, with the pennant of every
  challenger he has beaten (any challenger, the show's rivals and Lug included), in their truck's colours with their
  name stitched on, and a small tin cup over a pennant once he has beaten that challenger three times. F at the board
  reads one sentence for each pennant ("You beat Dace at the Bowl twice."). It is worked out from the ledger's
  `challenge/` marks every time it is drawn, so Home Ground's record does not change, and pennants won before the gate
  was hung appear when it is. It is solid to walkers and cars.
- **The over-the-top moment of this card:** the banner. When he wins a Home Ground bout, the home crowd throws its hats,
  and Slack's hens, brought along in a crate, flap out over the front row, drawn with Home Ground's own hen bodies.
- **Behind** `show-night-challenge` and `home-ground`, with the line's other switches.

## Files

Changed: `src/world/open/content/challenges.js` (the four askers' land lines), the talk table that holds Home Ground's
folk, `src/bowl/bowl-stadium.js` (the home crowd's block and banner), `src/bowl/bowl-night.js` or the bout's own file
for who sits there, `src/world/open/parts/home.js` (the trophy board), a new `src/world/open/home-trophy-rule.js` (the
pennants from the marks), `src/world/scablands-solids.js` and Home Ground's walking outline (the board's solid, holding
`walk-solids`), `src/world/open/open-cues.js`, `src/sound-bank.js` (`home.trophy.hang`, an alias, holding
`sound-bank`).

## Checks

- `tools/test-open-challenge.mjs`: each of the four asks only once living in a finished hut; their bouts start with the
  home crowd and without it for everybody else; the trophy board shows exactly the challengers beaten, with a cup at
  three, from the marks alone; Home Ground's record is byte for byte the same before and after.
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-walk-solids.mjs`,
  `tools/test-bowl-challenge.mjs`, `tools/test-bowl-night.mjs`, `tools/test-sound-bank.mjs`.
- The four guards and `npm run build`. The browser scenes `open-home-ground`, `home-fence-ring` and `bowl-challenge`.
- **For Claude to run on the laptop after the merge:** Dace's challenge at Home Ground, the bout with the home crowd,
  and the pennant going up, by hand. Pictures for Claude's look: the home crowd and its banner, and the trophy board
  with three pennants and a cup.

## How this lane works

- Branch `cloud/SHOW-NIGHT-CHALLENGE-HOME` from `origin/integration/wasteland`, once the cards it needs have merged.
  Push that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/SHOW-NIGHT-CHALLENGE-HOME.md` for each round: what was built, what differs from the card, each
  check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md`, `docs/board/cards/SHOW-NIGHT-CHALLENGE.md` and `docs/HOME_GROUND.md` first.
  Never read or write a real player's save (checks use memory-only storage), never add network requests, accounts,
  keys or libraries, never weaken a test, never make a world signature again without a reviewed picture.
