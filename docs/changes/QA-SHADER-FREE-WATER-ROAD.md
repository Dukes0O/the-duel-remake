# QA-SHADER-FREE-WATER-ROAD: not reproduced; one real fault in the scene fixed, the game left as it is

Night of 6 December 2026, Sonnet helper on the laptop.

## What the card asked

Find the part of the game that frees a material while the renderer is still preparing its shader (Three's `compileAsync`
poll then throws "Cannot read properties of undefined (reading 'isReady')"), and send that release through the existing
rule (`retireObject`, `releaseWhenIdle`, `releaseWhenSettled`).

## What was tried

A scratch copy of `water-road` (deleted again) watched the whole flow in a real browser:

- every `compileAsync` call, with the full list of materials it takes (all meshes in the scene it is given, hidden ones
  too, as Three does);
- every `Material.dispose` and every removal of a material from the renderer's own records (`properties.remove`,
  `properties.dispose`), logged with its call stack whenever the material was one a preparation still held;
- the graphics card's "shader ready" answer held back for 8, then 20 seconds for each shader (a preparation that took up
  to 41 seconds, against the few hundred milliseconds of a normal run), so every moment of the flow in which a material
  might be freed happened while some preparation was open;
- the flow was run alone and beside three other scenes (four browsers at once).

Result: 85 preparations per run, none failed, and not one material that a preparation held was freed while it held it.
The game's release rule held in every path the scene walks: the menu to yard changes, the Magnus fight started and left,
the yard and menu swaps between chapters.

## What the code shows

Every release in the flow is already behind the rule:

- `retireObject` (cars, ghost, world), the retired effects (`render3d.js` near line 850), the bowl views, and the kit's
  turret, magnet and fitted pieces (`retire` in `armor-kit-meshes.js`) all take the scene out first and free their
  materials through `releaseWhenIdle`.
- The one path that frees materials directly, `createArmorKitMeshes().dispose()`, runs only from the renderer's final
  release, which itself waits for the warmup to be idle (`warmup.dispose(release)`).
- `releaseWhenIdle` frees at once when no preparation is running. That includes a preparation that is asked for but not
  yet started (it starts two frames later). This is not a gap: a preparation collects its materials only when it starts,
  and everything that was retired has already left the scene by then, so it cannot collect it.
- The one other direct use, `renderer.compile` at `render3d.js` line 874, is the synchronous form and holds nothing open.

So no free was found to send through the rule. Without a reproduction, changing game code for a guess would only add
risk (the rule has been right in every run), so the game is left as it is.

## The one real fault found: START on a busy laptop

While running the flow under a deliberately slow card, `water-road` failed once with
"Control unavailable: #start-engine", with no game fault behind it. The game keeps START off until its shader preparation
is done, and a busy laptop makes that wait long. The scenario waited for START only before the second and third tries,
not before the first.

`tools/scenarios/water-road.mjs`: the wait for START now runs before every try (the first one too), up to 120 seconds, and
it runs before the game's loop is stopped (the loop has to be running for START to come on). It waits for the real
condition and no step was removed.

## What is still open

The night's fault ("isReady" of undefined) has not been seen again, alone or under load, and the game's release rule
holds everywhere it was watched. The card stays open for one more look when the next full night shows the fault: that
night's evidence file names the moment, and the scratch watcher described above (about forty lines that wrap
`compileAsync`, `Material.dispose` and `properties.remove`) can be recreated in minutes to catch the exact material. Other
ways this error can arise that were not tested because they cannot be made to happen from the scenario: the graphics
card dropping and restoring its context while a preparation is open (Three rebuilds its records then, and the poll
finds nothing), which can happen on a heavily loaded laptop.

## Runs

With the START wait in place: `water-road` alone, three runs in a row, all passed (18 pictures, 0 warnings, 0 errors each).
Beside `look-watchtower`, `story-day-4` and `look-town-raid` at four browsers at once: 4 of 4 passed. No game file
changed, so the four guards and the build were not needed; no suite in `tools/` names the scenario file.
