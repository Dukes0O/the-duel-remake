# ARCADE-JUNK-GIANT-LAPTOP

Status: ready to merge

Built on `lane/ARCADE-JUNK-GIANT-LAPTOP`, cut from `cloud/ARCADE-JUNK-GIANT` 28430a6e1 with `integration/wasteland` merged
in. The only file changed is `tools/scenarios/arcade-games.mjs`. No game file changed.

## What changed

1. **blob: and data: fetches pass the recorder.** GLTFLoader decodes each embedded texture through a `blob:` address, and
   those never leave the laptop. Every other fetch, off this origin or outside `/assets/`, is still noted and still fails
   the scene. This is the change the card's own review settled.
2. **The ten timed seconds count from the first frame of play, not from Space.** This is the span cure.
3. **Two diagnostics, no change to what passes.** A failed span now names the span, the frames sampled, the ready time and
   the recorder's start and stop. A start that times out names the launcher's phase, the frame's state, whether the
   window had focus and what the game had said. The scene's JSON also keeps `recorderStarts`, `recorderStops`,
   `sampledSpan` and `framesSampled` for each game.

Rule 18 (a changed assertion): the span window moved from "10.5 s after Space" to "10.5 s after the first frame of
play". The reason is in the next section. The `span < 9` minimum and the 55 frames-a-second floor are not changed, and
every game now has at least as many seconds of play measured as before. The director reviewed this change on 10 December
and asked for it to be recorded here as given.

## What made the span short

Junk Giant says `ready` about 2.1 s after Space (its models load and its shaders compile first; Hold the Wall takes
0.4 to 0.6 s). The scene read its sample 10.5 s after Space, so the sample ran from `ready` to that time and covered only
about 8.5 s. The logged failures on the laptop were exactly that: spans of 8.44, 8.48 and 8.49 s at 56.5 to 56.7 frames a
second, with `ready` after 2.18, 2.02 and 2.05 s and the recorder running from `ready` to 10.5 s after Space. The frame
rate was fine every time. Nothing was wrong in the game: a two-second model load before `ready` is allowed (the limit is
five seconds), and no frame was missing. The scene's own header says "ten seconds of play", so the recorder was started
for the right frames but stopped too early. It now stops 10.5 s after the first frame of play. An earlier passing run
had only passed because its sweep read landed late.

## Checks

- `arcade-games` headed on the laptop, three runs in a row, in a heavy slot on a quiet laptop (laptop clock 10 December):

  | Run | Hold the Wall | Junk Giant |
  | --- | --- | --- |
  | 03:22 | ready 0.38 s, span 10.51 s, 56.5 fps, own work 0.8 ms | ready 2.11 s, span 10.58 s, 56.7 fps, own work 2.2 ms |
  | 03:25 | ready 0.64 s, span 10.57 s, 56.6 fps, own work 1.0 ms | ready 2.15 s, span 10.63 s, 56.6 fps, own work 2.3 ms |
  | 03:28 | ready 0.66 s, span 10.62 s, 56.5 fps, own work 1.0 ms | ready 2.15 s, span 10.62 s, 56.7 fps, own work 2.5 ms |

  The 55 floor was never lowered, and Hold the Wall never fell under it when the laptop was quiet.
- `node tools/run-tests.mjs` on `core` (804 passed), `test-replays`, `test-combat-replays`, `test-world-composition`,
  the four arcade suites (`cabinet`, `games`, `hold-the-wall`, `junk-giant`), `test-feature-flags`,
  `test-preview-launcher` and `test-review-evidence`: 11 of 11 suites passed (run on this branch at 03:31).
- `npm run build`: passed.

## What is left

- **Hold the Wall's start sometimes times out.** In four earlier runs (three of them while other sessions ran browsers or
  guard suites, one starting seconds after the previous run ended) `hold-the-wall says ready` timed out after 5 s on its
  first start, before any play. It passed 1 of 2 runs back to back that way and did not happen in the last three runs on a
  quiet laptop. The cause is not known: the new start diagnostic will say whether the page was slow, the frame was
  missing or the Space never reached the launcher. It is a separate fault from the span and goes on the board as its own
  card, not held here.
- The scene could pause between runs, but that would hide the fault rather than find it.
