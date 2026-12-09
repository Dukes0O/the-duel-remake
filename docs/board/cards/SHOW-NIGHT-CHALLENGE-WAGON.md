# SHOW-NIGHT-CHALLENGE-WAGON

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the Show Night challenge line, after SHOW-NIGHT-CHALLENGE-BOUT, in the same session.

Kyle, 8 December 2026: "someone is getting challenged to a battle in show night, and so you go up against your
opponents in a friendly rivalry." The design is `docs/board/cards/SHOW-NIGHT-CHALLENGE.md`, sections 2, 4 and 7. This
card makes the route from inside the Scablands: Cinder, Lug and the show's rivals challenge him, the challenge stands
on Big Mo's bill, and Big Mo's wagon takes him to the Bowl and brings him back. It adds a save point, so it gets one
independent review.

## What is settled

- **Who asks in this card:** Cinder (in Tin Town, face to face), Lug (at the Salt Mile at dusk, or at Home Ground if he
  lives there, otherwise on the bill), and the five show rivals (on the bill once he has won the night he beat them on;
  Old Bess's is also passed on by Moss in Tin Town). Each one's "ready" fact is named on the first commit, from what
  the game already keeps. A challenger who has left the land for good never asks.
- **The challenge rule,** `src/world/open/challenge-rule.js`, pure and seeded: at each banked night the named draw
  `challenge/<night>` decides whether a ready challenger asks, one night in three and for certain the first time any
  challenger is ready; it picks among those with no standing challenge who did not ask in the last two banked nights,
  favouring one he has never fought. At most one challenge stands at a time.
- **Face to face:** the challenge is the first line of the challenger's talk that banked night, answered with "You're
  on. I'll see you at the Bowl." or "Not today, thanks." Saying no costs nothing.
- **Big Mo's bill:** a challenge not heard in person that banked night, or said no to, is a mission board note (the
  board's own entries and rules, `src/story/mission-board.js`), pinned only when the board shows fewer than six notes.
  Taking it is yes, pinning it back is no, and three sittings untaken tear it down with the challenger's kind line.
  Behind `mission-board` as the board is; with the board off, a declined challenge simply ends and the challenger asks
  another day.
- **Big Mo's wagon:** a car transporter with a monster truck chained on its top deck and BIG MO'S BOWL down the side,
  parked at the foot of Tin Town's gate road beside the board, outside the gate, whenever a challenge stands. Its spot
  is measured with `land.at` and kept clear of the road and the gate's walkers. It is solid to cars and walkers.
- **A save point,** "Big Mo's wagon" (`bowl-wagon`), a new row of `src/world/open/save-point-places.js`, present only
  while a challenge stands. Arriving saves as at any save point.
- **The trip:** F at the cab door, only when `canSaveOpenArrival` says nothing is busy, leaves the open run as a
  finished run returns to the yard, with nothing left to settle, and starts the bout (`startChallengeBout` with
  `from: 'yard'`). "Back to the Scablands" leaves the Bowl to the yard and starts the open land at once with the wagon
  as its arrival (`_startOpenRoam`), so the yard and its "Carry on from" question are never seen in between. The land's
  clock is where it was when he left. A closed game or a bout left early comes back through "Carry on from Big Mo's
  wagon", with the challenge still standing.
- **The over-the-top moment of this card** is the wagon's horn as it pulls away with his car on its deck; the bout's
  own is the cannon (SHOW-NIGHT-CHALLENGE-CANNON).
- **Behind** `show-night-challenge`, and only where `story-choices`, `save-points` and `titan-bowl` are on. With
  `titan-bowl` off nobody asks, no bill is pinned, no wagon parks, and a carried note stays hidden.

## Files

New: `src/world/open/challenge-rule.js`, `src/world/open/content/challenges.js` (who asks where, their land lines and
the bill's words), `src/world/open/parts/challenge.js`, the wagon's drawing beside the other open-land looks,
`tools/test-open-challenge.mjs`, `tools/scenarios/show-night-challenge.mjs`. Changed:
`src/world/open/save-point-places.js`, `src/story/mission-board.js` (the bill as a note kind),
`src/world/open/content/talk-town.js` and the Salt Mile's talk (the asking lines), `src/world/open/parts.js` (one
line), `src/app.js` (the trip both ways, holding `busy-game-files`), `src/world/scablands-solids.js` (the wagon's solid,
holding `walk-solids`), `src/world/open/open-cues.js`, `src/sound-bank.js` (`open.wagon.horn`, an alias, holding
`sound-bank`).

## Checks

- `tools/test-open-challenge.mjs` (new): a challenger asks only when ready and only through the draw; the first ready
  night always brings one; at most one challenge stands; saying no and pinning back cost nothing; the bill is pinned
  only below six notes and is torn down after three sittings; the wagon and its save point exist only while a
  challenge stands; the trip leaves only when nothing is busy; going and coming back keep the land's clock, the outing
  car, its condition and the wallet (plus the purse); a closed game comes back to the wagon; the same seed gives the
  same challenges. Memory-only storage.
- The older suites that name what changes: `tools/test-save-points.mjs`, `tools/test-mission-board.mjs`,
  `tools/test-open-shared.mjs`, `tools/test-open-missions.mjs`, `tools/test-open-salt-mile.mjs`,
  `tools/test-open-state.mjs`, `tools/test-story-talk.mjs`, `tools/test-walk-solids.mjs`,
  `tools/test-bowl-challenge.mjs`, `tools/test-sound-bank.mjs`, `tools/test-feature-flags.mjs`.
- The four guards and `npm run build`. The browser scenes `show-night-challenge` (new), `look-mission-board`,
  `yard-home` and `bowl-challenge`.
- One independent review of the save point and the trip.
- **For Claude to run on the laptop after the merge:** Cinder's challenge in Tin Town, the wagon, a bout on Easy and
  on Medium, and back to the land, by hand. Pictures for Claude's look: the wagon at the gate road, and the bill on the
  board.

## How this lane works

- Branch `cloud/SHOW-NIGHT-CHALLENGE-WAGON` from `origin/integration/wasteland`, once the cards it needs have merged.
  Push that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/SHOW-NIGHT-CHALLENGE-WAGON.md` for each round: what was built, what differs from the card, each
  check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md`, `docs/board/cards/SHOW-NIGHT-CHALLENGE.md` and `docs/SAVE_POINTS.md` first.
  Never read or write a real player's save (checks use memory-only storage), never add network requests, accounts,
  keys or libraries, never weaken a test, never make a world signature again without a reviewed picture.
