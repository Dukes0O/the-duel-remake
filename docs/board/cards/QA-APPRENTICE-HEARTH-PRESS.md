# QA-APPRENTICE-HEARTH-PRESS

The short board entry controls current state, ownership, dependencies and locks.

Claude's card, done by a Sonnet helper on the laptop (it needs a real browser, which Codex's lane jobs cannot start).
Found by the night checks of 3 and 8 December 2026. On both nights `open-apprentice-run` timed out waiting for the line
"Shall we bank the hearth?" on night 4 at dusk. On 8 December Claude ran it alone twice, at `088e66d39` and again with
that morning's QA page fix, and it passed both times. It fails only when the laptop is busy (four browsers at once), so
under rule 3 it is an unreliable scene and holds no merge.

## What is known

- At the failure the scene recorded the game's state: the trip was running (`status: racing`, the roam step), no talk
  was open, the gas run was running with its learner (`tin-cook`) and the routines were not held. No talk opened after
  the press at the hearth.
- Since the cure of 5 December (`7d91c436b`), the scene waits until the game takes keys (`visualReady`) and then
  presses F in a separate request to the browser. The game drops a key pressed while it prepares its scene (`_simulate`
  in `src/app.js` clears the keys while `visualReady` is false). On a busy laptop the game can start preparing again
  between those two requests (the dusk light at 960 s, or a model still loading after the trip starts again), and then
  the press is lost. This is the likely gap; nobody has caught it in the act.

## To settle before the code

Press only in the same request that finds the game taking keys, and press again if no talk opens within a second or
two, as a player would. The scene must still fail if the game never offers the line at the hearth. Prove it alone,
then five times in a pool of four (`--jobs 4` with three other long scenes) on a laptop with no other heavy job.
