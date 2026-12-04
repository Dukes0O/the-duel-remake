# BELT-HOLDS-SWITCH

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: a browser has to prove it with pictures.
**Order:** after `BELT-HOLDS-LOOK`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. This card finishes what the review of `BELT-HOLDS-LOOK` found on 3 December 2026.

`BELT-HOLDS-LOOK` merged: with `belt` on, each of the fourteen things on the belt is seen in the glove, rises when
drawn and lowers when put away, and the rocket count and the reload are seen. The review found no change in the
hands with `belt` off. It found one check that was lost and one motion that jumps.

## Build

1. **The hands with `belt` off are checked again.** `tools/scenarios/people-stand.mjs` lost its rows for the
   launcher, the shock charge and the hand flamer with `belt` off (the hand flamer's row set up Night 2), and its
   Vesper and Cinder cases. Its `setPose` now stops when `belt` is off, so no picture checks the hands that
   players have today. Put those rows and cases back beside the new ones, each with the checks it had before
   `BELT-HOLDS-LOOK`. The scenario's default run takes both sets.
2. **One item to another.** When the player goes straight from one item to another (the bracket keys, or a number
   key with something already in the hand), the first item lowers and then the second rises. Today the model
   changes in the same frame and the pose jumps to fully lowered (`src/first-person-gear.js`, `beltPose` and
   `changeAt`).
3. **A change in the middle of a motion.** A draw begun while an item is still being put away, or the reverse,
   starts from where the hand is and does not jump. Today a put-away at 60% followed by a draw jumps to 100%
   lowered.
4. **Stays on the game's clock.** Both motions keep using the game's clock, so a pause holds them, as the gear
   test already asserts.

## Proof

- `tools/test-first-person-gear.mjs`: going from the launcher to the wrench passes through a frame with nothing
  raised and never shows two items; a draw begun 0.1 seconds into a put-away starts within 5% of the pose the hand
  was in.
- The scenario `people-stand` with both sets of rows, with a new sheet in `.evidence`.

**Checks:** `test-first-person-gear`, `test-onfoot-weapons`, `test-night-1`, and the scenario `people-stand`. This card is behind an off switch (rule 23) for its items 2 to 4; item 1 checks the game as players have it. Run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the scenario's sheet, judged at full size: the glove's fit on each item, and whether the crew's gear reads as real equipment at the size it has in the view.
