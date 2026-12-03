# WALL-BELL-CREEP

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). What the second independent save review of WALL-BELL-PEN left (pull request
149, merged on 3 December 2026). Behind `under-the-wall` (`dev`), with `home-ground`. It touches saved state, so it
keeps one independent review, which Claude arranges at the merge.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-bell-creep` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane. The cloud's Node 24 fails
`tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any base: run those two under `npx node@22`.
Never pause for an answer: write a question to `docs/board/questions/WALL-BELL-CREEP.md`, push it and carry on with
your pick.

## The fault

After he says nothing to Sump and is let out on the creep, walking out of Ratchet on foot never ends the creep.

- Inputs, through the real visit step: a version 5 town record, 5000 scrap in his store; a bang inside; tap and
  choose to put his hands in the air; choose to say nothing (`bell.pen.stage` becomes `creep`); let the bell run
  out (301 seconds); walk to a point 345 m away, then to his own gate; save and load; the next night.
- What happens: `bell.pen` stays at `creep` for good. `stepWallTownNotice` counts any saved pen as "inside"
  (`inside = !!world.open.wallTown?.bell?.pen || ...`), so the town treats him as inside wherever he stands. A tap
  far away offers "Put your hands in the air." A tap at his own gate opens no pack menu. A save and a load at his
  own gate put him back at the creep's place inside Ratchet. Hands up at his own gate takes him to the pen.
- What should happen: leaving the town on foot ends the creep and clears the saved pen, as round 1 did. Only where
  he stands decides whether he is inside while he is on the creep. Nothing at his own gate or anywhere outside
  Ratchet reads the pen. A load puts him where he saved, never back inside the town from outside it.

## Checks

A check for each line above, failing first, through the people part's own step. Then what the review did not reach,
each with a save and a load in the middle: the tunnel ending (`exit/tunnel`, with the door hook set by hand), the
pumpkin flag, and friends held in the pen and let out with him; and one sweep in which every bell state the rule
can write, with and without a pen object, is accepted by `readableTownBell` and reads back the same.

Then `test-under-the-wall`, `test-home-ground`, `test-open-state`, `test-town-store`, every other suite that names
what changed (`git grep -l` in `tools/` on the changed files' names), the four guards once and `npm run build`. A
test's assertions change only because this card changed what is true, and each is listed.

**For Claude to run:** the `look-wall-town-people` browser scenario; the independent save review.
