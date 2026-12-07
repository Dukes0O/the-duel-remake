# Game and scene architecture

Keep the current Three.js game and its deterministic simulation. Extend the scenery through small visual modules, not a second engine or a new entity framework. This refactor separates scene construction, animation, lighting and resource cleanup while preserving the current tracks and vehicle designs.

## Ownership

| Module | Owns | Boundary |
| --- | --- | --- |
| `config.js`, `course.js` | Event definitions, seeded routes, surfaces and physical features | One source for visible and collidable track geometry |
| `game.js`, `collision.js` | Driving, damage, race state and contacts | The renderer must not change simulation state |
| `npc-yielding.js` | Shared NPC stopping plan, contact envelope and responsibility | Traffic, rival and police callers preserve player-caused impacts and police catches |
| `progression.js`, `leaderboard.js` | Careers, rewards, records and local players | Scene changes must not change saves or settlement rules |
| `app.js` | Input, audio, fixed-step simulation and menus | Coordinates gameplay; does not build scenery |
| `profile-store.js` | Durable player registry reads, owner snapshots and writes | Each mode owns settlement and its result |
| `src/bowl/bowl-controller.js` | Show Night, Turn Show, and pending Trick School and discovery records | Uses a named host object for App services and profile writes |
| `src/lessons/drive-lesson-controller.js` | Driving lesson preparation, runs, results and radio timing | Uses a named App host for race setup, profile writes and story callbacks |
| `keyboard-steering.js` | Brief-keypress shaping and held-direction history | Keyboard only; raw physics, gamepad and autopilot inputs bypass it |
| `world.js` | Ordered scene composition and graph disposal | Calls feature builders in a stable order |
| `world-surfaces.js` | Terrain, road and shoulder meshes and surface textures | Samples the existing course geometry |
| `world-props.js` | Road furniture, stations, harbor, coast structures and finish | Uses course features and existing mesh factories |
| `harbor-detail.js` | Batched crane frames, braces, hoists and cabins | Reuses existing decorative positions and bounds; no new colliders or lights |
| Feature modules such as `landscape-detail.js`, `coastal-water.js`, `checkpoint-gates.js` | One visual feature each | Own their meshes, uniforms and visual state |
| `scene-systems.js` | Per-world animation, simulation-state synchronization and cleanup hooks | Explicit callbacks instead of chained `userData` handlers |
| `scene-lighting.js` | Sky, environment maps, global/local lights and headlights | Owns asynchronous lighting loads and their GPU resources |
| `render3d.js` | Frame orchestration, vehicle views, cameras, post-processing and readiness | Reads state, calls visual systems, draws a frame |
| `scene-presentation.js`, `render-quality.js` | Direct Performance rendering and High's composed effects | Same scene/shadows; only High resizes and uses the effect targets |
| `adaptive-resolution.js` | Bounded, slow-changing Performance render scale | Learn from visible driving frames, never loading/paused intervals; no gameplay or save writes |
| `pacific-coast.js`, `coast-lighthouse.js` | Pacific-only shoreline rocks, surf and lighthouse shell | No route RNG, feature-list, collider or terrain changes |
| `frame-metrics.js` | Bounded frame-interval and CPU-render summaries | CPU submission time is not GPU time; keep load and hidden gaps separate |
| `render-warmup.js` | Structural shader preparation and safe retirement | Gate world/car/quality changes, never transient race activity; only presentation releases the clock |
| `phase-diagnostics.js`, QA profiling tools | Explicit, bounded CPU/GPU attribution | No normal-play capture, synchronous GPU waits or saved-player access |
| `build-version.js`, `build-update.js` | Immutable build identity and menu-only update checks | No player storage access; only an explicit, live-state-guarded reload |

## Add a track effect

1. Put the feature in a focused module. Build it from course data and attach its meshes to the world. Add the builder once in `buildEnvironment`, preserving the order of seeded random calls.
2. For animated features, register one system with `registerSceneSystem(world, {animate, sync, dispose})`. Only supply callbacks the feature needs.
   - `animate(seconds)` receives the ambient visual clock used by water, wind and glow effects.
   - `sync(state, dt)` reads the simulation clock and state. Use it for paused/resettable events such as cactus falls, crushes and passed gates.
   - `dispose()` releases private resources that are not owned by the scene graph. Hooks run once, in reverse registration order.
3. Keep shader time in shared uniform objects. Do not register a new callback inside `onBeforeCompile`: a material can compile more than once.
4. Let `disposeTree` release graph-owned geometry, materials and textures. Cached shared assets remain marked `userData.sharedAsset`. Do not give one resource two disposal owners.
5. For asynchronous work, stop accepting results when a scene is retired. Release late source results without creating new GPU resources. Keep actual renderer disposal deferred until pending shader preparation completes.
6. Test pause, reset, route switches and disposal. Check appearance and browser errors as well as headless data. If a feature changes physical terrain or course layout, update the shared course source and record compatibility; never disguise a physics change as decoration.

Static features need no registered system. The registry is a small lifecycle helper, not an entity/component framework. Component-local handlers may remain inside feature modules; the renderer uses only the shared world interface.

## Tests and safe visual checks

`npm test` runs the original suites in their established order, then discovers additional `tools/test-*.mjs` files. Missing original suites are an error. Use `node tools/run-tests.mjs --list` to see the plan and `node tools/run-tests.mjs --filter scene --filter world` for focused work. Direct calls also avoid PowerShell/npm argument forwarding differences. `--filter core` selects the simulation suite.

By default the core suite includes its expensive campaign matrix. For a quicker complete regression pass in PowerShell:

```powershell
$env:DUEL_SKIP_CAMPAIGNS='1'
npm test
Remove-Item Env:DUEL_SKIP_CAMPAIGNS
```

Always report that skip. Do not describe the result as a new full campaign-matrix run.

App-based QA pages install `tools/qa-storage.js` before importing the App. Their players, balances and settings live only in page memory and disappear on reload. The helper fails closed if it cannot isolate storage. It never reads or copies real careers. The vehicle-only showroom does not create an App or use saves.

Use `tools/menu-check.html` → **Start driving performance sample** → **Measure frame pacing** for actual production HUD and mirror costs. The scene-only visual page does not load production mirror-frame styling. Reports include the browser's exposed GPU, active pipeline, start/end resolution scale and mirror availability. Compare identical scene/view/quality settings, keep other heavy tests idle, and do not confuse GPU pass time with whole-frame delivery or startup time.

`test-world-composition.mjs` preserves pre-refactor geometry, material, texture, instance and object-order signatures for all nine events. These are change detectors, not values to regenerate blindly. An intentional art revision needs a reviewed visual difference and matching physical/clearance checks before changing its expected signatures.

## Current showcase and next graphics work

The first bounded pass uses these interfaces for Pacific Canyon's rocky shoreline, surf and lighthouse. It also adds repeatable frame samples and removes unused tire-plane sampling during clean driving. See [the showcase and measurement notes](COAST_SHOWCASE.md). The follow-up [performance pass](PERFORMANCE_PASS.md) prepares shaders, removes duplicate shadows and groups existing architectural detail into spatial batches. Per-instance equality tests guard the intentional grouping-signature changes; no further art revision is part of that pass.

The night-city follow-up refines existing harbor cranes with two instanced material draws per crane and repairs warehouse material selection after spatial batching. Wall cells are identified by their part metadata, not by matching the total building count; palette colours retain their original building order. Only the three city-event composition signatures change. Existing buildings still obscure some crane views; this is a detail pass, not a new harbor layout.

The architecture now has clear homes for richer scenes. Build the next improvements in bounded passes:

1. Measure draw calls, triangles, shader count, first-frame time and frame times on dense city, mountain and stadium views in both quality modes. Establish budgets before adding detail.
2. Enrich biome transitions, shoreline motion and trackside activity in feature modules. Keep collision-critical landmarks in course data; use spatial batches for repeated decorative meshes.
3. Prototype weather and visibility as a visual system coordinated with the lighting controller. Keep gameplay effects separate and explicit if they are later wanted.
4. Author memorable track sections using course feature data: set-piece structures, vista framing and lighting transitions. Test approach, passage and exit at driving speed, not only a static screenshot.

Future weather and set-piece work remains separate. Loading measurements improve, but a general frame-rate or hitch-free guarantee is not supported by the short samples. Vehicle designs, terrain shape, route versions, account data and save formats remain unchanged. The separate handling follow-up changes keyboard taps and NPC yielding, not these scene boundaries.

## CPU tactical UFO pickups

Physical CPU UFO pickups and safe jumps are implemented (BUG-07, merged
`c15026d`). Easy ignores pickups. Medium and Hard acquire charges only through
swept contact in `combat-pickups.js`; each rival owns its inventory and used-lap
history. The AI in `combat-ai.js` holds the charge until its existing incoming
player-crossbow threat check passes, including reaction time, forward cone,
closing path and height. This is defensive use, not immediate use on collection
or defense against every weapon. It does not reset the scheduled attack timer,
shot seed or alternating CPU turn.

`ufoDestination(duel, actor)` in `combat-weapons.js` uses that actor's lap,
checkpoint, vehicle footprint and position. CPU jumps use stock range, begin
after the actor's first checkpoint and are limited to one successful jump per
validated lap. The scan preserves road, solid-obstacle, occupied-landing,
checkpoint and finish margins; the player also counts as an occupied landing.
A blocked attempt preserves the charge and pose. A success relocates only that
rival, clears transient movement/contact state, clamps speed to its driving
surface and refreshes route metadata. The jumping rival alone receives the
normal short UFO protection and contact cooldown. It gives no checkpoint, lap
or saved reward. Departure/arrival bursts and indexed `cpuPickupUsed`/`weaponFired`
events identify the jump; no player-only landing callout is emitted.

The independent checks are `tools/test-cpu-pickups.mjs`,
`tools/test-cpu-ufo.mjs` and `tools/test-ufo-landing.mjs`. They cover physical
pickup and safe use, actor isolation, blocked landings, defensive threat policy
and common-time behavior. The old test that required CPU UFO exclusion was
replaced by physical pickup and safe-use assertions when the feature landed.
The policy decision and rejected immediate-use balance results remain in
`docs/board/decisions.md` under "CPU UFO is a defensive AI action". Current
balance and exact-commit gate results belong in STATUS and the run log; the old
preparation notes are no longer instructions.

## Where things stand on the screen

Kyle asked on 7 December 2026 that information boxes stop covering the player's view (FOOT-BOXES-ASIDE). Every box
on a play screen has one of three places:

1. **In the world, beside what it measures.** A health bar stands over the person or car it measures and moves with
   it, so the player can see whose health it is.
2. **In the middle, only what asks for the player's attention.** The aiming mark and the hit marks, spoken and story
   lines, talk and choices, title and result cards, the countdown, the objective banner the player must act on now,
   and maps or menus the player opens.
3. **At the edges, everything else.** On foot (races, arenas, world jobs, the Night stories, the Everburn and Home
   Ground share one layer in `src/combat-hud.js`) the way column stands at the right edge under the map key: the lamp
   bar, then the story's routes, then YOUR CAR, each row with an arrow that turns as the compass needle does. The
   hands column stands in the lower right corner, where the speed readout stands in the car: the prompt about what is
   held ("HOLD FIRE TO BURN"), then the equipment panel. The reward line stands above the hands column. Both columns go
   while the big map is open, which lists the ways itself.

A route's target gets no extra mark in the view: the small map already rings it, and a mark on a far target would
stand in the middle.

Kyle then asked for the same on every screen (BOXES-ASIDE-ALL). In the car the right edge holds the clock, the
placing and the standings, so in races and arenas the way column (the way to the depot in a fuel run, and YOUR CAR on
foot) stands at the upper left under the course heading, in the car and on foot alike; it stands at the right edge
only while the Scablands map, with its compass and map key, shows. The car's reward line stands just above the speed
readout. In the Scablands the job bars and the
seen bar stand at the upper left under the heading; on Home Ground the ground's prompt and its hammer bar stand in the
lower right over the hands column, and the burst gauge at the lower left over the health strip. In the helicopter brief
notices stand in the strip along the top edge and the hook prompt in the lower right, just above the instrument bar. In
the Deep a ticked goal shows at the right edge above the logging ring.

`tools/test-screen-places.mjs` reads every stylesheet and fails on a centred box it does not know. A new box goes to an
edge; one that asks for attention is named in that check's list with its kind (aim, spoken, choice, card, opened,
objective, callout, top, bottom, world, lesson, mirror, not-play), and a top or bottom strip must stand within 15% of
the screen's height from its edge.
