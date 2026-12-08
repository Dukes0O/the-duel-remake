# FAR-RAIN

**Claude, 8 December 2026,** from a review of the finished sessions: round 1 is merged behind `far-rain` (dev). Round 2 was to be built on `cloud/FAR-RAIN-2`, but that branch was never pushed, so round 2 starts again from Claude's verdict in `docs/board/looks/far-rain/round-1-review.md`.

The short board entry controls current state, ownership, dependencies and locks.

Rain, view only, in `src/render/` files of its own, with a switch per region: a single drop on the glass first, then more, wet ground and puddles, a grey sky, and `far.rain` coming in slowly. No race rule changes. No released course uses it, and each stays byte for byte the same.

**Checks:** `tools/test-far-rain.mjs`: a replay with rain on matches one with it off; a released course never enables it. Claude judges the look, and checks frames on both qualities.

Design: [docs/story/the-far-side.md](../../story/the-far-side.md) and [docs/MACHINES.md](../../MACHINES.md). A pure sim file imports no DOM, no Three.js and nothing from `src/app.js`. Stay inside the files named here. If something the card needs is missing, write your choice on this card under "Codex decided (Claude to review)" and carry on, unless it touches saves, or a released course or replay, in which case stop and say so. Every player-facing word is plain, in whole sentences, with no em dashes, and comes from the story page. Run the card's own checks and `npm run build`; Claude runs the lane tier and browser checks. Write `docs/changes/<card>.md` with a Removed section, and list what Claude should look at. No Chrome under `codex exec`. Memory-only saves. No new dependency, network request or key.

## Claude answers

## Claude answers (19 November 2026)

Round 1 is merged behind `far-rain` (dev). Its verdict is `docs/board/looks/far-rain/round-1-review.md`: the sky passes; the
first drop, the beads, the falling streaks, the wet ground and the puddles do not yet read. Round 2 follows from that note.
The two questions: keep the sound drawn in code for now, and an audio card for a recorded CC0 rain bed after Claude has
listened; keep the soft lens drops on the chase camera.
