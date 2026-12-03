# LAMP-REACH

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares Night 1's files with the other lamp cards.
**Order:** after `LAMP-WALK-SOLIDS`. It opens `LAMP-FIGHT-RULE` and `LAMP-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

A way round a wall can exist on a map while a person still cannot use the place. Today `stepReach`
(`src/world/jobs/steps/reach.js`) and every F prompt judge distance alone, so a lamp can be lit through a wall. The
townspeople were made passable on 1 December 2026 to keep the footpaths clear.

## Build

1. **F needs a clear line.** Wherever a Night 1 step judges that the player is near enough to use a thing (the lamp,
   the oven, the hearth, the pot, a person to talk to), it also needs a clear straight line on the walking grid from
   the player to the thing. Write one shared function and use it in `stepReach` and in the steps' own nearness
   checks.
2. **A reach check for the job.** A test starts a walker where each step puts the player and fills outward over the
   walking grid. Every spot the player is asked to reach, talk at or press F at must be filled, and must have a
   clear line from a filled place. It replaces the partial fill in `tools/test-night-1.mjs` near line 695. A spot the
   check cannot reach is moved to the nearest place that can be reached, and each move is listed in the change note.
3. **Paths.** Every fixed path of a story person or an Ash Man in Night 1 is walked on the grid. A path that crosses
   a solid thing is moved.
4. **People are solid to a walker again.** The `setStoryPeople` and `setTownPeople` rows of
   `src/world/scablands-solids.js` join the walker's obstacles. A friendly person who is within about a metre of the
   player and in the way steps to the nearest free place off the player's line, and goes back afterwards. Opponents
   never step aside. Hens, goats and dogs stay passable and scatter.
5. **Proofs 2 and 3 of three, as tests.** From behind a wall, F does nothing at the lamp. A villager who has stopped
   in a doorway steps aside, and the walker is through within two seconds.

## Do not

Change another night or place. Each adopts this rule in its own WALK-SOLIDS card.

## Design home

`docs/ON_FOOT.md`, sections "Using a thing" and "People in the way".

**Checks:** `test-night-1`, `test-night-1-easy`, `test-story-people`, `test-onfoot`, `test-world-job-mode`, `test-walk-solids`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the three proofs by hand in the real game (LAMP-PLAY).
