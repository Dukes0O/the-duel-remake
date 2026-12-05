# LAMP-EASY-RATE
The ordinary and nightly lamp checks now default to 100 fights per difficulty, with held, clock loss, smotherer loss and knockout counts. The sequential baseline took 42.131 s at 40 and 100.307 s at 100, an extra 58.176 s.
Checked `63046bbcc13211e4e3347a7ea887288f27227f75` from `358d554bc`. All four Rule 23 guards, `test-night-1.mjs` and `npm run build` passed with memory-only saves. `test-night-1-easy.mjs` (lamp only) failed the existing Easy ceiling, 73 of 100 against 70.
Each row is held / clock / smothered / KO on Easy, then Medium. Baseline and final rule 73/0/27/0 and 58/0/42/0.
Three seconds to smother gave 73/0/27/0 and 58/0/42/0. A 25-second departure delay gave 84/8/8/0 and 64/25/11/0. Three Ash Men on Easy gave 42/58/0/0 and 58/0/42/0.
**Changed assertions** None. The scripted inputs and both existing win bounds were kept.
**Removed** The implicit 40-fight default for the lamp. Explicit seed overrides still work.
## For Claude to review
Each lever was tested alone and all three missed the target. The original gameplay was restored. The measured question on this branch asks which balance lever to authorize next.
## For Claude to run
Play the lamp by hand on Easy twice.
