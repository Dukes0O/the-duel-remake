# SHOW-NIGHT-CHALLENGE-CANNON

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the Show Night challenge line, after SHOW-NIGHT-CHALLENGE-BOUT. It can run beside
SHOW-NIGHT-CHALLENGE-WAGON, because the two hold no lock in common.

Kyle, 29 November 2026: every new mechanic gets one surprising or comically exaggerated moment, a challenge needs a
visible risk and a reward, and people fly comically far. The design is `docs/board/cards/SHOW-NIGHT-CHALLENGE.md`,
section 6. This card makes the bout's moment: the loser of every bout, the player included, goes out of Big Mo's
forfeit cannon into a heap of tyres.

## What is settled

- **The cannon:** a red-and-gold circus cannon on Big Mo's booth on top of the Spine, drawn in code in its own file and
  placed on the booth from the course's data (`bowlLayout`), so `src/bowl/bowl-course.js` does not change. It is present
  only in a bout. It is drawn, not solid: the Spine's own solid already covers the booth, and no floor, wall or ramp
  moves.
- **The forfeit:** when a bout's event ends, before the result card, the loser climbs in, Big Mo lights the fuse, and
  the loser sails the length of the Jump Straight, arms and legs out, into a heap of old tyres at the open end, which
  bounces them once. They climb out, wave and walk off. About six seconds; Space skips it after the first second.
- **Who flies:** each challenger in the one body the game assigns them (`src/world/cast.js`), and the player in his own
  driver's body. A show rival has no body, so Big Mo fires its helmet instead, with his line: "Old Bess has a bad back,
  so she's sending her helmet instead."
- **The camera:** if the challenger lost, from the player's truck; if the player lost, from the stands, watching his
  driver go. It returns to the result card.
- **The secret stays kept:** the flight lands on the floor, never in the stands or beyond, and shows no gate.
- **Nobody is hurt,** and nothing about the flight is saved or changes a result, a score or the pay.
- **Lines:** Big Mo's first-bout line becomes "Here's how a friendly rivalry works. The winner gets my purse, and the
  loser goes out of my cannon into the tyres." His result lines name the cannon, as the design's section 6 writes them.
- **Behind** `show-night-challenge` and `titan-bowl`.

## Files

New: `src/bowl/bowl-cannon.js` (the flight, pure, from the event's end) and `src/bowl/bowl-cannon-view.js` (the cannon
and the tyre heap). Changed: `src/bowl/bowl-night.js` (the forfeit between the event's end and the result card),
`src/bowl/bowl-camera.js`, `src/bowl/bowl-lines.js` (the lines and the cue names), `src/sound-bank.js`
(`bowl.cannon.fuse`, `bowl.cannon.boom`, `bowl.cannon.tyres`, aliases of sounds the game has, holding `sound-bank`).
New suite cases in `tools/test-bowl-challenge.mjs`.

## Checks

- `tools/test-bowl-challenge.mjs`: the loser flies, never the winner; a show rival's helmet flies; the flight lands
  inside the floor every time; Space skips it after a second; the result, score, purse and marks are the same with and
  without the flight.
- The older suites that name what changes: `tools/test-bowl-night.mjs`, `tools/test-bowl-camera.mjs`,
  `tools/test-bowl-course.mjs`, `tools/test-bowl-out.mjs`, `tools/test-bowl-sound.mjs`, `tools/test-sound-bank.mjs`.
- The four guards and `npm run build`. The browser scene `bowl-challenge`, with the flight both ways.
- Pictures for Claude's look: the cannon on the booth, a challenger in the air, the player's driver in the air, and a
  helmet in the air.

## How this lane works

- Branch `cloud/SHOW-NIGHT-CHALLENGE-CANNON` from `origin/integration/wasteland`, once the cards it needs have merged.
  Push that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/SHOW-NIGHT-CHALLENGE-CANNON.md` for each round: what was built, what differs from the card, each
  check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/board/cards/SHOW-NIGHT-CHALLENGE.md` first. Never read or write a
  real player's save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never
  weaken a test, never make a world signature again without a reviewed picture.
