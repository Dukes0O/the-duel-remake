# SHOW-NIGHT-CHALLENGE-RADIO

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the Show Night challenge line, after SHOW-NIGHT-CHALLENGE-WAGON, and only once the radio's RADIO-CALLS and
RADIO-GOODWILL have merged.

The design is `docs/board/cards/SHOW-NIGHT-CHALLENGE.md`, sections 2 and 4, and the radio's design,
`docs/story/the-radio.md`, sections 4 and 7. This card joins the challenge to the radio through facts: a standing
challenge can be heard on Tin Town's set, a bout with a Tin Town challenger counts as a good turn, and the wagon will
not take a load.

## What is settled

- **A challenge on the radio:** while a challenge stands and he is within 4 km of Tin Town, Tin Town's set may carry
  it, spoken by whoever is at Tin Town ("This is Moss at Tin Town. Big Mo's wagon is outside the gate, and Lug says
  he'll race you tonight if you dare."). It is answered with the challenge's two lines: yes takes the note, no leaves
  it on the board. A challenge call is not trouble: it holds no clock, makes no promise and costs nothing either way. It
  takes its turn in the radio's one-call-at-a-time rule and the 15-minute spacing, as one row of the radio's content
  (`src/world/open/content/radio-calls.js`), so the radio is never busier because of it. The radio's tables name the
  fact of a standing challenge, never this line's files.
- **A good turn:** a bout fought with a Tin Town challenger (Cinder), won or lost, is a good turn for Tin Town, at most
  once a banked night, with the sentence "You gave Tin Town a night to talk about at the Bowl." It is read by fact from
  the `challenge/` marks by RADIO-GOODWILL's good-turn rule. No other bout feeds the ladder.
- **No load to the Bowl:** the wagon refuses a car or flatbed carrying a load, with Big Mo's line, "You can't bring
  that load to the Bowl, so leave it somewhere safe and come back."
- **Behind** `show-night-challenge` and `scablands-radio`, with the line's other switches.

## Files

Changed: `src/world/open/content/radio-calls.js` (the challenge row), `src/world/open/radio-rule.js` (a call that holds
no clock), `src/world/open/goodwill-rule.js` or RADIO-GOODWILL's ladder file (the good turn, read by fact),
`src/world/open/parts/challenge.js` (the load refusal). The exact files are named on the first commit, after the
radio's cards have merged.

## Checks

- `tools/test-open-challenge.mjs` and `tools/test-radio-calls.mjs`: a challenge call comes only while one stands and
  within reach, never while a trouble call is alive, and never brings the next trouble call nearer; both answers cost
  nothing; a Tin Town bout writes one good turn a banked night and no other bout writes any; a loaded car is refused at
  the wagon and nothing is lost.
- The older suites that name what changes: `tools/test-radio-goodwill.mjs`, `tools/test-radio-trade.mjs`,
  `tools/test-mission-board.mjs`, `tools/test-sound-bank.mjs`.
- The four guards and `npm run build`.

## How this lane works

- Branch `cloud/SHOW-NIGHT-CHALLENGE-RADIO` from `origin/integration/wasteland`, once the cards it needs have merged.
  Push that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/SHOW-NIGHT-CHALLENGE-RADIO.md` for each round: what was built, what differs from the card, each
  check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md`, `docs/board/cards/SHOW-NIGHT-CHALLENGE.md` and `docs/story/the-radio.md`
  first. Never read or write a real player's save (checks use memory-only storage), never add network requests,
  accounts, keys or libraries, never weaken a test, never make a world signature again without a reviewed picture.
