# QA-RESCUE-FINISH-FLAKY

Kind: browser scenario repair. No game feature or switch changes.

## Design before code

Keep the flight controls, route, fuel targets and every existing check. Give
this scenario one simulation clock: its existing fixed-step fast-forward.
Normal browser frames must still draw and update the UI, but must not advance
the flight between scripted steps or during screenshots. Keep the change local
to rescue-finish so other picture recipes keep their current behavior.

Checks: run the complete rescue-finish scenario three times in a row with
jobs 1, then the changed lane tier with jobs 2 and the production build.
No frame measurement is needed.

## Cause and result

Cause: two simulation clocks raced. rescue-view's `__go` advances the session
at 1/120 second per step. App also calls that same wrapped session from normal
browser frames, without an explicit step duration. Those extra calls keep the
last pilot target active between commands, burn fuel and can advance beyond
the touchdown at which the scripted landing stopped. Render and screenshot
timing therefore changed the next command's starting state.

Both unchanged runs passed, so the two reported failure messages did not recur
in this lane. A read-only observation of the second run did confirm the extra
clock: during a one-second browser timer, fuel fell from 104.58509631330618 to
103.90391339756185 kg while hovering at Summit. This is a scenario scheduling
fault; there is no evidence here of a game fault requiring a separate card.

The local menu wrapper now forwards only calls with an explicit duration.
The existing `__go` supplies that duration; App's frame loop does not. Drawing,
UI updates, real player controls and the underlying simulation stay intact.
No shared helper or game file changed.

Independent code review: no findings. The reviewer checked both call paths and
confirmed every original assertion and tolerance is unchanged.

## Checks

All browser runs used the requested command:
`node tools/run-browser-scenarios.mjs --scenarios rescue-finish --jobs 1 --output-dir <run directory>`.
Directories were below `.evidence/2026-10-28/QA-RESCUE-FINISH-FLAKY/`.

| Run | Result | Screenshots | Warnings | Errors |
| --- | --- | ---: | ---: | ---: |
| Requested `run`, unchanged | Pass | 8 | 0 | 0 |
| `baseline-2`, unchanged | Pass | 8 | 0 | 0 |
| `pass-1`, repaired | Pass | 8 | 0 | 0 |
| `pass-2`, repaired | Pass | 8 | 0 | 0 |
| `pass-3`, repaired | Pass | 8 | 0 | 0 |

The three repaired runs passed consecutively on identical scenario code.
Every report confirmed memory-only saves. No frame measurement ran.
The first sandboxed invocation stopped before the scenario because Vite could
not write its temporary config through linked node_modules. The authorized
escalated invocation of the same command built and passed.

- `node tools/run-tests.mjs --tier lane --changed --jobs 2`: 20 passed,
  0 failed, 0 not run, 496.90 seconds. Replay and world guards passed unchanged.
- `npm run build`: passed. Vite reported dynamic-import and chunk-size warnings.
- Independent code review: passed, no findings.
- `git diff --check`: passed.
- `node tools/build-status.mjs`: refreshed this lane's status snapshot.

No merge, push or release was attempted. Cockpit sync belongs to the Director
handoff because this job permits writes only in this lane.

## Changed assertions

None. Existing checks and tolerances stay in place. Race fingerprints were not
re-recorded; no game code changed.

## Removed

Removed the extra browser-frame flight stepping from this scenario only.
Recycled this task's raw browser evidence, scratch QA directory and production
build output after recording the results. No replacement game path, asset,
dependency or retained backup was added.

## Claude's review (28 October 2026, night)

Approved (rule 18 written review). Test-only change: while the scenario drives the helicopter with fixed steps, the page's own frame loop no longer also steps the flight, so screenshots and scripted steps no longer race each other. No check, tolerance or game code changed. Three passes in a row.

## 6 December 2026: the night check's failures, cured by slicing the fast-forward

The full night check of 6 December found rescue-finish failing again, now with "Runtime.evaluate timed out" and
"Page.captureScreenshot timed out" under load. The October clock fix above is in and held: alone and beside other
scenes the flight no longer races its own clock.

### Cause

The scenario fast-forwards the helicopter's simulation with one page call, `window.__go`, and some of those calls cover
up to 1500 simulated seconds. Timed alone, three such calls took 19.9 s, 17.0 s and 7.8 s. The browser harness stops
waiting for any single page call after 60 s (`tools/browser-harness.mjs`, `Runtime.evaluate`). When the laptop is busy
(the night runs several browsers at once) one long call can run past 60 s, and the next call, the picture, then also
runs into the same slow page. The game is not at fault.

### Cure

`sim` in `tools/scenarios/rescue-view.mjs` now runs the fast-forward in slices of 10 simulated seconds, one short page
call each, stopping as soon as the test holds or the seconds run out. 10 seconds is a whole number of the 60-step test
interval, so the steps taken and the moments the test is read are the same as before. No check was loosened, no timeout
raised and no step removed. Only `rescue-finish` and `rescue-view` use this function; no other suite in `tools/`
imports `rescue-view.mjs`.

### Three runs

All passed with 8 pictures, 0 warnings and 0 errors:

1. alone (`--jobs 1`), 143 s;
2. beside `heli-jobs` and `heli-first-flight` (`--jobs 3`), 229 s for the batch;
3. beside `heli-jobs` and `heli-continue` (`--jobs 3`), 203 s for the batch.

The pictures of run 1 (the avalanche hoist and the supply hook) show the helicopter, line and rescuer as the scene
intends. The failure itself did not show in these runs, so the proof is the timing against the 60 s limit, not a
failure caught and then cured.
