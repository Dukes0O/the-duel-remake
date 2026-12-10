# LAPTOP-TURNS-GAPS

Status: ready to merge

From the afternoon trial of LAPTOP-TURNS (10 December 2026; its findings are in `docs/board/run-log.md`). Four gaps mended in
`tools/laptop-turn.mjs` and the tools that use it:

1. **Direct starts take a turn.** `browser-harness.mjs` (started directly), `fidelity-sheet.mjs` and `build-vesper.mjs` (the Blender
   renders) take a turn that counts as a browser or graphics-card job. A child of a job that holds a turn inherits it; `--no-turn` skips it.
   A bare `blender -b ...` typed by hand has no script to hook: `docs/FACTORY.md` section 8 says to wait for a turn yourself.
2. **The queue shows.** A job waiting for a turn is listed in `status` (who, how long, why) until it starts or its process ends.
3. **A long lane tier keeps its turn while it works.** Each finished suite renews the run's turn (`renew`), so a run longer than its stated
   minutes is not freed for age while suites keep finishing; it is freed after the stated minutes plus 15 with none finishing. The runner stops
   a suite itself after 15 minutes (LANE-TIER-LONG-SUITES), so "no suite finished" means stuck.
4. **An early booking was refused as "no request 14"** while `status` listed it (14:21, twice). Likely cause, mended: the schedule file read
   as absent for an instant while another tool replaced it, and an absent file was read as an empty schedule. A file that is gone while its
   copy (`.bak`, kept at each write) exists is now read again and then from the copy. Not reproduced by hand; the same root as the 13:36 wipe
   mended in `lane/LAPTOP-TURNS-WIPE`.

Also: `status` prints which schedule file it read (WIPE).

## Checks

Passed: `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-laptop-turn` (rerun on the final code),
`test-browser-harness`, `test-hand-drive`, `test-hand-drive-walk`, `test-vesper-art`, the whole `test-test-runner` (1070 s) and `npm run build`.
Also passed: `test-review-evidence` and `test-blender-output` (they start the hooked tools inside a held turn).

## The three hooks on real work (10 December 2026, 15:26 to 15:28; `status` sampled while each ran and after)

- **browser-harness** (`smoke`, a real browser run, 40 s): during the run `status` showed `turn: browser-harness-34456 (browser) ... held 1
  of 3 (1 of 2 using a browser or the graphics card)`, next to other lines' turns (arcade-look-giant, arcade-look-raider), and showed
  `no turn held` after it ended.
- **build-vesper** (a real Blender build, 32 s): `status` showed `turn: build-vesper-29680 (browser), since 15:28 (0 min of 20)` in every
  sample (3 s apart) while Blender ran, and `freed build-vesper-29680's turn: its process 29680 is gone` then `no turn held` after.
  (The build installed a Vesper model whose bytes differ from the committed file; I restored the committed one with git. Not part of this card.)
- **fidelity-sheet** took and freed its turn too (`freed fidelity-sheet-...: its process is gone` in the next `status`), but a render of
  its own needs a captures file from an earlier browser round, so it failed within a second without Blender: I did not prove it across a
  long render. Same hook code as the other two.

A turn is freed by the next `status` or `wait` (which sweep a turn whose process is gone), not at the instant the tool exits.
