# VEHICLE-LOAD-NO-HANG

Status: ready to merge

A car model that fails to load no longer freezes the game. The game tries the model once more, and if that try fails
too, the car is drawn as a plain stand-in body and the race goes on, with the failure written to the console. Found by
the play-tester on 10 December 2026 (`docs/changes/PLAY-TEST-OWED.md` section 14 on `lane/PLAY-TEST-OWED`, 21c05ca1e):
with the Falcone Heritage's model missing, the Salt Mile and the Home raid stood behind "PREPARING THE ROAD" for good.

## The fault

The renderer asks `prepareVehicle` (`src/render3d.js`) for every car it draws, every frame: the player's car, the rival,
the other racers and a job's cars. When a model's load failed, `prepareVehicle` never tried it again and kept holding
the first frame, so the countdown and the clock stood still. The menu's readiness line reads the player's own car, which
was ready, so it said "PREPARING THE ROAD" when the car it was waiting for was someone else's. There was no message and
no way on.

## The design question, settled before the code

The card asks for one retry, then "a plain stand-in body for that vehicle (or the class's other model)". Three choices
were open, and I took the one closest to the card.

The stand-in is the game's plain sedan (`createVehicle` in `src/vehicles.js`), the body the road's traffic and the
police already use, in the stood-in car's own colours (or the rival's paint). It is a whole car with its wheels, size,
brake lights and damage, so nothing that drives or dents a car has to know it is a stand-in. It keeps the car's key, so
sockets, armour kits and paint are looked up for the car it stands in for. "The class's other model" was not taken,
because the Heritage and the Aurora share one model file, so the class's other model fails with it.

The stand-in is for every car but the player's own. The player's own car already has a message and a way on: after its
one retry it shows "The car couldn't load." with the RETRY CAR button (`src/screen-readiness.js`), and
`tools/test-render-readiness-ui.mjs` holds that path. Drawing the player's own car as a sedan would hide that the car the
player chose is missing, so that path stays, and now comes after one automatic retry.

The retry is once per model for the session, not once per race. A model that has failed twice is not asked for again
by itself, so a later race does not wait on it again. RETRY CAR starts a model over, so a hand retry tries it once more.

The failure goes to the console as a warning, once per model, with the reason the loader gave (for example
`fetch for "/assets/models/car-concept.glb" responded with 404: Not Found`). It is a warning and not an error because
the game handled it and went on. A real missing file still shows in the browser's own log as a failed request, so the
night's browser checks still catch a file that is missing from a build.

The old line in `src/vehicle-assets.js` ("A pending or failed import never substitutes an earlier coupe silhouette")
stays true: the loader still returns no body for a pending or failed model. Only the renderer draws a stand-in, only
after two failed tries, and never for the player's own car.

## What changed

- `src/vehicle-load-gate.js` (new): the rule. `prepare(key, {finish, retry, standIn})` gives the model's status after
  this frame's work (`idle`, `loading`, `ready`, `error` or `stand-in`), starts the one retry, and writes the console
  line. `body(key, appearance)` gives the car's own model when it is ready and the stand-in otherwise.
- `src/render3d.js`: `prepareVehicle` asks the gate. The rival, the other racers and a job's cars ask with
  `standIn: true`; a stand-in returns before the first frame is held. The rival, the other racers and the job cars are
  built through `vehicleBody`. The player's car and its ghost are still built straight from the loader. The host's
  `data-vehicle-stand-ins` lists the models drawn as stand-ins.
- `src/vehicle-assets.js`: each loader keeps the reason its last load failed, and `error(key)` gives it.
- `tools/test-vehicle-load-no-hang.mjs` (new suite) and `tools/scenarios/vehicle-load-no-hang.mjs` (new browser
  scenario). The scenario's area in `tools/run-browser-scenarios.mjs` names the renderer, the gate, the loader, the
  licensed model's loader and the readiness controller, so a night runs it when one of those changes.

## The checks that fail on the old code

The browser scenario answers every request for the Heritage's model file with "404 Not Found" inside the page (no real
request goes out, and the QA menu keeps saves in memory), then starts an ordinary race on the first course in the
Falcone F42 against a Heritage rival. It waits for the veil to lift, the countdown to end and another second on the race
clock, and checks that the rival is a stand-in, that the model was asked for twice, and that the console has the one
warning. On the old code (`origin/integration/wasteland` at 72ec826fb) it failed as the play-tester saw it:

> Timed out waiting for veil lifted and the race running with the rival model missing. The page showed
> {"status":"countdown","clock":0,"rival":"falcone_heritage","veilHidden":false,"errorHidden":true,"standIns":"","tries":1,
> "veil":"PREPARING THE ROAD","countdown":3}.

With the change it passes: "Race ran with the Heritage model missing: clock 0.2 s to 1.4 s, 2 tries, stand-ins
"falcone_heritage"". Its picture shows the race under way ("GO. MAKE IT COUNT.") with the grey sedan in the rear view.
The scenario waits on the game's own clock rather than real time, because the cloud's software drawing runs the game at
about a tenth of its speed.

The node suite (93 checks) drives the gate with the real loader and a model file that fails: one load, one retry, then
the stand-in, one console line with the reason, and no more loads. It checks that the player's own car stays an error
after its retry and that the real readiness controller then shows "The car couldn't load." and RETRY CAR, and that a
hand retry loads the car. It checks that the renderer is wired to the gate, and that the scenario's fault answers only
the model's file. It fails on the old renderer ("the renderer makes one gate over its vehicle assets"), and with the
retry taken out of the gate it fails at "the frame after the failure starts the one retry and waits".

## Changed assertions

None. No existing test's assertion changed.

## Checks

Run in the cloud on this branch. The code checked is the same with current `integration/wasteland` (05333121f) merged
in, because integration's only commit since the branch point changes board cards and no code.

- The four guards pass: `core` (`src/test.js`), `test-replays` (306 checks), `test-combat-replays` and
  `test-world-composition` (65 checks).
- The card's own suite, `tools/test-vehicle-load-no-hang.mjs`, passes (93 checks), and the card's browser scenario,
  `vehicle-load-no-hang`, passes (above).
- The lane tier (`--tier lane --since origin/integration/wasteland`): 70 of 72 pass. `test-full-check` fails because
  its Windows copy test needs `pwsh`, which this container does not have (the same as on integration).
  `test-course-kit` failed once because a browser run I started at the same time rebuilt `.qa-dist` under its fixture;
  run alone, it passes. The suites that name what changed pass among them: `test-vehicle-assets`,
  `test-menu-first-frame`, `test-frame-metrics`, `test-vehicle-grounding`, `test-vehicle-sockets`,
  `test-vehicle-paint`, `test-wasteland-vehicles`, `test-skyline-vehicle` and `test-sirena-car`.
- The suites the lane tier leaves to the night pass when run here: `test-arena-shove`, `test-radio-home`,
  `test-radio-holdout-home` and `test-test-runner`. `test-convoy-tanker-art` reads the laptop's art library, so it
  waits for the night. `test-render-readiness-ui` and `test-crash-presentation` pass too.
- `npm run build` passes.
- Browser `smoke` times out waiting for the race to start, and it times out the same way on clean integration
  (72ec826fb) in this container: the cloud's software drawing runs the game at about a tenth of its speed, and smoke
  allows 20 seconds of real time. In its place, a race against a Heritage rival whose model loads was run on this
  branch with waits on the game's clock: the race ran, the rival was the real model, nothing stood in and the console
  had no warning.

No save, money or pay is touched, so the change needs no independent review.

## What is left (for the board)

- Other files that hold the picture the same way when they fail to load, with no message: the convoy raid's tanker
  (`prepareTanker` in `src/render3d.js`), the yeti on the Summit Run and the yeti roof, and the roof looks
  (`roadRoof.select`). None of them is a car drawn by `prepareVehicle`, so they are outside this card. Each could follow
  the same rule: one retry, then go on without it or with a stand-in, and a line in the console.
- A car drawn as a stand-in stays a stand-in until its body is rebuilt (the next race or job), even if its model loads
  later through the player's own RETRY CAR.
