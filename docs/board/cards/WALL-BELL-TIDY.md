# WALL-BELL-TIDY

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). What the independent save review of WALL-BELL-CREEP left (pull request 150,
merged on 3 December 2026). Neither fault costs the player anything, so neither held that merge. Behind
`under-the-wall` (`dev`), with `home-ground`. It touches saved state, so it keeps one independent review, which
Claude arranges at the merge.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-bell-tidy` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane. The cloud's Node 24 fails
`tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any base: run those two under `npx node@22`.
Never pause for an answer: write a question to `docs/board/questions/WALL-BELL-TIDY.md`, push it and carry on with
your pick.

## The two faults

**A step with no position clears a saved creep.**

- Inputs, through the real visit step: a version 5 town record with `bell.pen.stage` at `creep` and 200 seconds left
  on the bell, loaded inside Ratchet; a first step with `onFoot: true` and no fighter position, or `onFoot: false`
  and no `carPosition`.
- What happens: `stepWallTownNotice` counts him as outside, sets the saved pen to null and writes it. The next step
  inside finds no bell and no creep.
- What should happen: a step with no position leaves the saved creep as it is. The game's own view always gives a
  position (`src/arena/modes/world-job.js`, where the visit's view is built), so this is a guard of one line with a
  check, not a change to play.

**A load inside the town after a catch forgets that he was caught and counts one more visit.**

- Inputs: caught, "say nothing", let the bell stop, save and load at the creep's place, walk out.
- What happens: the lamps end at 2 and the visits at 5. Without the load, the lamps end at 3 and the visits at 4.
  The load resets `departure.caught` and `departure.noticed`.
- What should happen: a load inside the town carries `caught` and `noticed` and does not count a new visit, so the
  same walk gives the same lamps and the same count with or without a load.

## Settled by Claude, and not part of this card

Leaving the town by any way ends the creep, and with it the rule that a second catch is ransom only. That already
held for the drain, the wall, the bed and a vehicle, and it now holds for walking out. It stays.

## Checks

A check for each fault, failing first, through the people part's own step with a memory-only save and load. Add the
two cases the review found untested: he leaves on foot by a way out while the bell still rings, and he leaves in a
car. Then `test-under-the-wall`, `test-home-ground`, `test-open-state`, `test-town-store`, every other suite that
names what changed (`git grep -l` in `tools/` on the changed files' names), the four guards once and
`npm run build`. A test's assertions change only because this card changed what is true, and each is listed.

**For Claude to run:** the `look-wall-town-people` browser scenario; the independent save review.
