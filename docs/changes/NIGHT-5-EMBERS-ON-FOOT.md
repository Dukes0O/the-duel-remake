# NIGHT-5-EMBERS-ON-FOOT

Status: ready to merge

On foot in Night 5 the EMBERS plate stood at 70 px and covered "THE LONG COLD · STEP 3" (the race heading starts at 100 px). The plate now stands at 162 px, under "THE SCABLANDS", on foot and in a car. In a talk the game draws no heading, so there the plate and the gate's own chip stay at 70 px under the logo, as NIGHT-5-SCREENS placed them (`.in-story-talk .world-hud-tile {top:70px}`). The logo stays clear in all three. One change, in `src/world/world-hud.css`; no script, save or pay code is touched.

Pictures: `docs/board/looks/night-5-embers-on-foot/round-1.jpg` (before on foot; after on foot, in a car, in a talk) and `round-1-review.md`.

**Checks.** With current `integration/wasteland` (this branch starts from it): the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-world-hud`, `test-night-5`, `test-screen-places`, `test-browser-scenarios` and `test-repo-hygiene` pass (12 of 12), and `npm run build` passes.

**Owed on the laptop: the `story-night-5` scenario.** In this container it times out at "Timed out waiting for walk-to-gate" (the 90 s wait after the bell talk; the container renders about 1.4 fps). It times out at the same place on the unchanged `integration/wasteland` CSS (case `four`, same bundle recipe), so the cause is the container's speed, not this change. Before that wait it passed its first assertion on this branch: the hearth talk shows "EMBERS 2 The Long Cold burns two." under the logo, in the spot the scenario's own check wants. My pictures reached the same scenes (`walk-to-gate`, `gate`, `bridge-road`) with my own driver, which skips the long waits.
